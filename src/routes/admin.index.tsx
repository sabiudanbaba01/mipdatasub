import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Users, Receipt, TrendingUp, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { getDashboardStats } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/")({ component: Dashboard, ssr: false });

const fmtNaira = (n: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);

function Dashboard() {
  const [hasSession, setHasSession] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setHasSession(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setHasSession(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => getDashboardStats(),
    enabled: hasSession,
  });

  if (isLoading || !data) {
    return <div className="grid gap-4 md:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => (
      <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
    ))}</div>;
  }

  const stats = [
    { label: "Total Users", value: data.totalUsers.toLocaleString(), icon: Users, color: "bg-blue-500/10 text-blue-600" },
    { label: "New (30d)", value: data.newUsers30d.toLocaleString(), icon: TrendingUp, color: "bg-emerald-500/10 text-emerald-600" },
    { label: "Revenue (30d)", value: fmtNaira(data.revenue30d), icon: Receipt, color: "bg-violet-500/10 text-violet-600" },
    { label: "Transactions (30d)", value: data.txCounts.total.toLocaleString(), icon: Receipt, color: "bg-amber-500/10 text-amber-600" },
  ];

  const maxVal = Math.max(1, ...data.series.map(s => s.total));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(s => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{s.label}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{s.value}</p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.color}`}>
                <s.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Revenue · last 30 days</h2>
            <span className="text-xs text-slate-500">{fmtNaira(data.revenue30d)}</span>
          </div>
          {data.series.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No successful transactions yet.</p>
          ) : (
            <div className="flex h-48 items-end gap-1.5">
              {data.series.map(p => (
                <div key={p.date} className="group flex flex-1 flex-col items-center">
                  <div className="relative w-full rounded-t bg-gradient-to-t from-primary to-primary/60 transition hover:opacity-80" style={{ height: `${(p.total / maxVal) * 100}%` }}>
                    <div className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-white group-hover:block">
                      {fmtNaira(p.total)}
                    </div>
                  </div>
                  <span className="mt-1 text-[9px] text-slate-400">{p.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold">Transaction status</h2>
          <div className="space-y-3">
            <StatusRow icon={CheckCircle2} color="text-emerald-600" label="Successful" value={data.txCounts.success} />
            <StatusRow icon={Clock} color="text-amber-600" label="Pending" value={data.txCounts.pending} />
            <StatusRow icon={AlertCircle} color="text-red-600" label="Failed" value={data.txCounts.failed} />
          </div>
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">By service</h3>
            {data.types.length === 0 ? <p className="text-xs text-slate-400">No data.</p> : data.types.map(t => (
              <div key={t.type} className="flex items-center justify-between py-1 text-sm">
                <span className="capitalize text-slate-700">{t.type}</span>
                <span className="font-semibold">{t.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusRow({ icon: Icon, color, label, value }: { icon: any; color: string; label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-sm text-slate-700">
        <Icon className={`h-4 w-4 ${color}`} /> {label}
      </span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
