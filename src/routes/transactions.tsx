import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Wifi, Phone, Wallet, Send, ArrowDownLeft, Receipt as ReceiptIcon } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { listMyTransactions } from "@/lib/wallet.functions";

export const Route = createFileRoute("/transactions")({ component: Transactions });

const tabs = ["All", "Airtime", "Data", "Wallet", "Transfers"] as const;

const iconFor = (type: string) => {
  switch (type) {
    case "data": return { Icon: Wifi, bg: "bg-emerald-50", color: "text-emerald-600" };
    case "airtime": return { Icon: Phone, bg: "bg-red-50", color: "text-red-500" };
    case "wallet_funding": return { Icon: Wallet, bg: "bg-emerald-50", color: "text-emerald-600" };
    case "transfer_out": return { Icon: Send, bg: "bg-blue-50", color: "text-blue-600" };
    case "transfer_in": return { Icon: ArrowDownLeft, bg: "bg-emerald-50", color: "text-emerald-600" };
    default: return { Icon: ReceiptIcon, bg: "bg-muted", color: "text-muted-foreground" };
  }
};

const titleFor = (type: string) =>
  ({
    data: "Data Purchase",
    airtime: "Airtime Purchase",
    wallet_funding: "Wallet Funding",
    transfer_out: "Money Sent",
    transfer_in: "Money Received",
  } as Record<string, string>)[type] || type;

function Transactions() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");
  const fn = useServerFn(listMyTransactions);
  const { data, isLoading } = useQuery({ queryKey: ["transactions"], queryFn: () => fn() });
  const txs = data?.transactions ?? [];

  const filtered = txs.filter((t: any) => {
    if (tab === "All") return true;
    if (tab === "Airtime") return t.type === "airtime";
    if (tab === "Data") return t.type === "data";
    if (tab === "Wallet") return t.type === "wallet_funding";
    if (tab === "Transfers") return t.type === "transfer_in" || t.type === "transfer_out";
    return false;
  });

  return (
    <AppShell>
      <header className="px-5 pt-12 pb-4">
        <h1 className="text-2xl font-bold">Transactions</h1>
        <div className="mt-4 flex gap-2 overflow-x-auto">
          {tabs.map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </header>

      <div className="px-5">
        {isLoading && <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>}
        {!isLoading && filtered.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">No transactions yet</p>
        )}
        <div className="space-y-2">
          {filtered.map((t: any) => {
            const meta = iconFor(t.type);
            const positive = t.type === "transfer_in" || t.type === "wallet_funding";
            const amt = Number(t.amount).toLocaleString();
            return (
              <Link
                key={t.id}
                to="/receipt/$id"
                params={{ id: t.id }}
                className="flex items-center gap-3 rounded-xl bg-card p-3 transition active:scale-[0.98]"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${meta.bg}`}>
                  <meta.Icon className={`h-5 w-5 ${meta.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{titleFor(t.type)}</p>
                  <p className="truncate text-xs text-muted-foreground">{t.reference}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${positive ? "text-emerald-600" : "text-foreground"}`}>
                    {positive ? "+" : "-"} ₦{amt}
                  </p>
                  <p className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleDateString()}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
