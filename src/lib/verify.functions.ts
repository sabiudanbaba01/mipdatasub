import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const VERIFY_FEES = { nin: 150, phone: 200, demo: 250 } as const;
export type VerifyKind = keyof typeof VERIFY_FEES;

const NinSchema = z.object({
  number: z.string().regex(/^\d{11}$/, "NIN must be 11 digits"),
  premium: z.boolean().optional().default(false),
  pin: z.string().regex(/^\d{4}$/),
});

const PhoneSchema = z.object({
  number: z.string().regex(/^\d{11}$/, "Phone must be 11 digits"),
  premium: z.boolean().optional().default(false),
  pin: z.string().regex(/^\d{4}$/),
});

const DemoSchema = z.object({
  firstname: z.string().min(2).max(60),
  lastname: z.string().min(2).max(60),
  gender: z.enum(["m", "f"]),
  dob: z.string().regex(/^\d{2}-\d{2}-\d{4}$/, "Date of birth must be DD-MM-YYYY"),
  premium: z.boolean().optional().default(false),
  pin: z.string().regex(/^\d{4}$/),
});

async function runVerification(
  ctx: { supabase: any; userId: string },
  kind: VerifyKind,
  pin: string,
  path: string,
  body: Record<string, unknown>,
  meta: Record<string, unknown>,
) {
  const { verifyUserPin } = await import("@/lib/security.server");
  await verifyUserPin(ctx.supabase, ctx.userId, pin);

  const { bingooRequest, slimIdentity } = await import("@/lib/bingoo.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const amount = VERIFY_FEES[kind];
  const reference = `VER-${kind.toUpperCase()}-${Date.now()}`;

  // Charge first so we never fulfil for free; refund if the provider fails.
  const { data: txId, error } = await supabaseAdmin.rpc("wallet_debit", {
    _user: ctx.userId,
    _amount: amount,
    _type: "other",
    _ref: reference,
    _meta: { service: `verification_${kind}`, provider: "bingoo", ...meta },
  });
  if (error) throw new Error(error.message);

  try {
    const res = await bingooRequest<any>(path, { method: "POST", body });
    const identity = slimIdentity(res?.data);
    await supabaseAdmin
      .from("transactions")
      .update({
        status: "success",
        meta: {
          service: `verification_${kind}`,
          provider: "bingoo",
          ...meta,
          reportID: res?.reportID ?? null,
          name: [identity?.firstname, identity?.middlename, identity?.surname].filter(Boolean).join(" "),
        },
      })
      .eq("id", txId as string);
    return { txId, reference, amount, identity, reportID: res?.reportID ?? null, message: res?.message ?? "Verified" };
  } catch (e: any) {
    await supabaseAdmin.rpc("wallet_credit", {
      _user: ctx.userId,
      _amount: amount,
      _type: "refund",
      _ref: `${reference}-RF`,
      _meta: { service: `verification_${kind}`, reason: e?.message ?? "provider error" },
    });
    await supabaseAdmin
      .from("transactions")
      .update({ status: "failed" })
      .eq("id", txId as string);
    throw new Error(e?.message || "Verification failed — you were refunded");
  }
}

export const verifyByNin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => NinSchema.parse(d))
  .handler(async ({ data, context }) =>
    runVerification(
      context as any,
      "nin",
      data.pin,
      "/nin",
      { number: data.number, type: data.premium ? "prem" : "nonprem" },
      { query: data.number, kind: "nin" },
    ),
  );

export const verifyByPhone = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => PhoneSchema.parse(d))
  .handler(async ({ data, context }) =>
    runVerification(
      context as any,
      "phone",
      data.pin,
      "/phone",
      { number: data.number, type: data.premium ? "prem" : "nonprem" },
      { query: data.number, kind: "phone" },
    ),
  );

export const verifyByDemographic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => DemoSchema.parse(d))
  .handler(async ({ data, context }) =>
    runVerification(
      context as any,
      "demo",
      data.pin,
      "/demo",
      {
        firstname: data.firstname,
        lastname: data.lastname,
        gender: data.gender,
        dob: data.dob,
        type: data.premium ? "prem" : "nonprem",
      },
      { query: `${data.firstname} ${data.lastname}`, kind: "demo" },
    ),
  );

/** Admin-only: provider account + API wallet balance. */
export const getProviderStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const { bingooRequest } = await import("@/lib/bingoo.server");
    try {
      const [wallet, profile] = await Promise.all([
        bingooRequest<any>("/user/wallet"),
        bingooRequest<any>("/user"),
      ]);
      return {
        connected: true,
        balance: Number(wallet?.balance ?? 0),
        account: profile?.data ?? null,
        error: null as string | null,
      };
    } catch (e: any) {
      return { connected: false, balance: 0, account: null, error: e?.message ?? "Not connected" };
    }
  });
