import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { scryptSync, randomBytes, timingSafeEqual } from "crypto";

function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = scryptSync(pin, salt, 32).toString("hex");
  return `${salt}:${buf}`;
}
function verifyPinHash(pin: string, stored: string) {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const got = scryptSync(pin, salt, 32);
  const exp = Buffer.from(expected, "hex");
  return got.length === exp.length && timingSafeEqual(got, exp);
}

async function loadProfile(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, wallet_balance, pin_hash, status")
    .eq("id", userId)
    .single();
  if (error) throw new Error("Unable to load your account");
  if (data.status && data.status !== "active") throw new Error("Your account is suspended. Please contact support.");
  return data;
}

export const getMyWallet = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const p = await loadProfile(supabase, userId);
    return {
      balance: Number(p.wallet_balance ?? 0),
      hasPin: !!p.pin_hash,
      name: p.full_name,
      email: p.email,
      phone: p.phone,
    };
  });

const SetPinSchema = z.object({
  newPin: z.string().regex(/^\d{4}$/),
  currentPin: z.string().regex(/^\d{4}$/).optional(),
  password: z.string().optional(),
});

export const setPin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => SetPinSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const p = await loadProfile(supabase, userId);
    if (p.pin_hash) {
      // verify either current PIN or password
      if (data.currentPin && verifyPinHash(data.currentPin, p.pin_hash)) {
        // ok
      } else if (data.password) {
        const { error } = await supabase.auth.signInWithPassword({ email: p.email, password: data.password });
        if (error) throw new Error("Password is incorrect");
      } else {
        throw new Error("Current PIN or password is required");
      }
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ pin_hash: hashPin(data.newPin) })
      .eq("id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

async function requirePin(supabase: any, userId: string, pin: string) {
  const p = await loadProfile(supabase, userId);
  if (!p.pin_hash) throw new Error("Set your transaction PIN in Profile first");
  if (!verifyPinHash(pin, p.pin_hash)) throw new Error("Incorrect transaction PIN");
}

const FundSchema = z.object({ amount: z.number().positive().max(1_000_000) });
export const fundWalletDemo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => FundSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // No payment gateway is connected yet: only admins may credit wallets directly.
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (!isAdmin) throw new Error("Online wallet funding is not available yet. Please contact support to fund your wallet.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: txId, error } = await supabaseAdmin.rpc("wallet_credit", {
      _user: userId,
      _amount: data.amount,
      _type: "wallet_funding",
      _ref: `FUND-${Date.now()}`,
      _meta: { source: "demo" },
    });
    if (error) throw new Error(error.message);
    return { txId };
  });

const AirtimeSchema = z.object({
  network: z.enum(["mtn", "airtel", "glo", "9mobile"]),
  phone: z.string().regex(/^\d{11}$/),
  amount: z.number().int().positive().min(50).max(50000),
  pin: z.string().regex(/^\d{4}$/),
});
export const buyAirtime = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => AirtimeSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requirePin(supabase, userId, data.pin);
    const { vtpassAirtime, vtpassRequestId } = await import("@/lib/vtpass.server");
    const ref = vtpassRequestId();
    return await debitAndFulfil(userId, data.amount, "airtime", ref,
      { network: data.network, phone: data.phone, provider: "vtpass" },
      () => vtpassAirtime(data.network, data.phone, data.amount, ref));
  });

export const listDataPlans = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ network: z.enum(["mtn", "airtel", "glo", "9mobile"]) }).parse(d))
  .handler(async ({ data }) => {
    const { vtpassDataPlans } = await import("@/lib/vtpass.server");
    return { plans: await vtpassDataPlans(data.network) };
  });

const DataSchema = z.object({
  network: z.enum(["mtn", "airtel", "glo", "9mobile"]),
  phone: z.string().regex(/^\d{11}$/),
  variationCode: z.string().min(1).max(100),
  pin: z.string().regex(/^\d{4}$/),
});
export const buyData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => DataSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requirePin(supabase, userId, data.pin);
    const { vtpassData, vtpassDataPlans, vtpassRequestId } = await import("@/lib/vtpass.server");
    // Price comes from the provider, never from the browser.
    const plan = (await vtpassDataPlans(data.network)).find((p) => p.code === data.variationCode);
    if (!plan || !(plan.amount > 0)) throw new Error("Selected plan is no longer available");
    const ref = vtpassRequestId();
    return await debitAndFulfil(userId, plan.amount, "data", ref,
      { network: data.network, phone: data.phone, plan: plan.name, provider: "vtpass" },
      () => vtpassData(data.network, data.phone, plan.code, plan.amount, ref));
  });

async function debitAndFulfil(
  userId: string, amount: number, type: string, ref: string, meta: Record<string, unknown>,
  call: () => Promise<{ status: "success" | "pending" | "failed"; message: string; raw: any }>,
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: txId, error } = await supabaseAdmin.rpc("wallet_debit", {
    _user: userId, _amount: amount, _type: type, _ref: ref, _meta: meta as any,
  });
  if (error) throw new Error(error.message.includes("Insufficient") ? "Insufficient wallet balance" : error.message);

  const result = await call();
  const providerRef = result.raw?.content?.transactions?.transactionId ?? null;
  await supabaseAdmin.from("transactions")
    .update({ status: result.status, meta: { ...meta, provider_ref: providerRef, provider_message: result.message } as any })
    .eq("id", txId as string);

  if (result.status === "failed") {
    await supabaseAdmin.rpc("wallet_credit", {
      _user: userId, _amount: amount, _type: "refund", _ref: `RF-${ref}`, _meta: { original: ref } as any,
    });
    throw new Error(`Purchase failed: ${result.message}. Your wallet has been refunded.`);
  }
  return { txId, reference: ref, status: result.status };
}

const TransferSchema = z.object({
  recipient: z.string().min(3).max(200), // email or phone
  amount: z.number().positive().max(1_000_000),
  note: z.string().max(140).optional().default(""),
  pin: z.string().regex(/^\d{4}$/),
});
export const transferToUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => TransferSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requirePin(supabase, userId, data.pin);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const isEmail = data.recipient.includes("@");
    const q = supabaseAdmin
      .from("profiles")
      .select("id, full_name, email, phone")
      .eq(isEmail ? "email" : "phone", data.recipient.trim())
      .maybeSingle();
    const { data: recipient, error: rErr } = await q;
    if (rErr) throw new Error(rErr.message);
    if (!recipient) throw new Error("Recipient not found");
    if (recipient.id === userId) throw new Error("Cannot transfer to yourself");

    const ref = `TRF-${Date.now()}`;
    const { data: ids, error } = await supabaseAdmin.rpc("wallet_transfer", {
      _from: userId,
      _to: recipient.id,
      _amount: data.amount,
      _ref: ref,
      _note: data.note ?? "",
    });
    if (error) throw new Error(error.message);
    const first = (recipient.full_name ?? "").trim().split(/\s+/)[0] || "recipient";
    return { reference: ref, txId: (ids as any)?.out, recipient: { name: first } };
  });

export const listMyTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("transactions")
      .select("id, type, amount, status, reference, meta, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return { transactions: data ?? [] };
  });

export const getTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: tx, error } = await supabase
      .from("transactions")
      .select("id, type, amount, status, reference, meta, created_at, user_id")
      .eq("id", data.id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!tx) throw new Error("Receipt not found");
    return { transaction: tx };
  });
