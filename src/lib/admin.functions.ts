import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin access required");
}

export const getMyRole = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const roles = (data ?? []).map((r: any) => r.role);
    return { userId, roles, isAdmin: roles.includes("admin") };
  });

export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const [users, profiles, tx, recent] = await Promise.all([
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", since),
      supabaseAdmin.from("transactions").select("amount, status, created_at, type").gte("created_at", since),
      supabaseAdmin.from("transactions").select("amount, status, created_at, type").order("created_at", { ascending: false }).limit(7),
    ]);
    const txs = tx.data ?? [];
    const revenue = txs.filter(t => t.status === "success").reduce((s, t) => s + Number(t.amount), 0);
    const pending = txs.filter(t => t.status === "pending").length;
    const failed = txs.filter(t => t.status === "failed").length;
    const success = txs.filter(t => t.status === "success").length;

    // group by day for chart
    const byDay = new Map<string, number>();
    for (const t of txs) {
      if (t.status !== "success") continue;
      const d = new Date(t.created_at).toISOString().slice(0, 10);
      byDay.set(d, (byDay.get(d) ?? 0) + Number(t.amount));
    }
    const series = Array.from(byDay.entries()).sort().map(([date, total]) => ({ date, total }));

    // group by type
    const byType = new Map<string, number>();
    for (const t of txs) byType.set(t.type, (byType.get(t.type) ?? 0) + 1);
    const types = Array.from(byType.entries()).map(([type, count]) => ({ type, count }));

    return {
      totalUsers: users.count ?? 0,
      newUsers30d: profiles.count ?? 0,
      revenue30d: revenue,
      txCounts: { success, pending, failed, total: txs.length },
      series,
      types,
      recent: recent.data ?? [],
    };
  });

export const listUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { search?: string }) => z.object({ search: z.string().max(120).optional() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let q = supabaseAdmin.from("profiles").select("id, full_name, email, phone, status, created_at").order("created_at", { ascending: false }).limit(200);
    const clean = (data.search ?? "").replace(/[^a-zA-Z0-9@._+\- ]/g, "").trim();
    if (clean) {
      const s = `"%${clean}%"`;
      q = q.or(`full_name.ilike.${s},email.ilike.${s},phone.ilike.${s}`);
    }
    const { data: profiles, error } = await q;
    if (error) throw new Error(error.message);
    const { data: roles } = await supabaseAdmin.from("user_roles").select("user_id, role");
    const roleMap = new Map<string, string[]>();
    for (const r of roles ?? []) {
      const list = roleMap.get(r.user_id) ?? [];
      list.push(r.role);
      roleMap.set(r.user_id, list);
    }
    return (profiles ?? []).map(p => ({ ...p, roles: roleMap.get(p.id) ?? [] }));
  });

export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string; role: "admin" | "user"; grant: boolean }) =>
    z.object({ userId: z.string().uuid(), role: z.enum(["admin", "user"]), grant: z.boolean() }).parse(d)
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.grant) {
      const { error } = await supabaseAdmin.from("user_roles").upsert({ user_id: data.userId, role: data.role }, { onConflict: "user_id,role" });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.from("user_roles").delete().eq("user_id", data.userId).eq("role", data.role);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const setUserStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string; status: "active" | "suspended" }) =>
    z.object({ userId: z.string().uuid(), status: z.enum(["active", "suspended"]) }).parse(d)
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("profiles").update({ status: data.status }).eq("id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { status?: string; type?: string; search?: string }) =>
    z.object({
      status: z.string().max(20).optional(),
      type: z.string().max(20).optional(),
      search: z.string().max(120).optional(),
    }).parse(d)
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let q = supabaseAdmin.from("transactions").select("id, user_id, type, amount, status, reference, meta, created_at").order("created_at", { ascending: false }).limit(200);
    if (data.status) q = q.eq("status", data.status);
    if (data.type) q = q.eq("type", data.type);
    if (data.search) q = q.ilike("reference", `%${data.search}%`);
    const { data: txs, error } = await q;
    if (error) throw new Error(error.message);
    const ids = Array.from(new Set((txs ?? []).map(t => t.user_id)));
    const { data: profs } = ids.length
      ? await supabaseAdmin.from("profiles").select("id, full_name, email").in("id", ids)
      : { data: [] as any[] };
    const map = new Map((profs ?? []).map((p: any) => [p.id, p]));
    return (txs ?? []).map(t => ({ ...t, user: map.get(t.user_id) ?? null }));
  });

export const updateTransactionStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; status: "pending" | "success" | "failed" | "refunded" }) =>
    z.object({ id: z.string().uuid(), status: z.enum(["pending", "success", "failed", "refunded"]) }).parse(d)
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("transactions").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listPrices = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("service_prices").select("*").order("service").order("network").order("name");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const priceSchema = z.object({
  id: z.string().uuid().optional(),
  service: z.enum(["data", "airtime", "cable", "electricity"]),
  network: z.string().max(60).nullable().optional(),
  name: z.string().min(1).max(120),
  code: z.string().max(60).nullable().optional(),
  cost: z.number().min(0).max(10_000_000),
  price: z.number().min(0).max(10_000_000),
  active: z.boolean(),
});

export const upsertPrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => priceSchema.parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("service_prices").upsert(data as any);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deletePrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("service_prices").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
