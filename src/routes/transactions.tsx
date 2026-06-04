import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Wifi, Phone, Wallet, SlidersHorizontal } from "lucide-react";
import { AppShell } from "@/components/app-shell";

export const Route = createFileRoute("/transactions")({ component: Transactions });

const tabs = ["All", "Airtime", "Data", "Wallet", "Other"] as const;

type Tx = {
  id: string;
  type: "data" | "airtime" | "wallet";
  title: string;
  sub: string;
  amount: string;
  time: string;
  positive?: boolean;
  day: "Today" | "Yesterday";
};

const txs: Tx[] = [
  { id: "1", type: "data", title: "Data Purchase", sub: "MTN – 1GB", amount: "- ₦200.00", time: "10:24 AM", day: "Today" },
  { id: "2", type: "airtime", title: "Airtime Purchase", sub: "Airtel - 08012345678", amount: "- ₦100.00", time: "09:15 AM", day: "Today" },
  { id: "3", type: "wallet", title: "Wallet Funding", sub: "Paystack", amount: "+ ₦5,000.00", time: "08:40 AM", positive: true, day: "Today" },
  { id: "4", type: "data", title: "Data Purchase", sub: "Glo – 2GB", amount: "- ₦500.00", time: "06:30 PM", day: "Yesterday" },
  { id: "5", type: "airtime", title: "Airtime Purchase", sub: "MTN - 08123456789", amount: "- ₦200.00", time: "05:20 PM", day: "Yesterday" },
];

const icons = {
  data: { Icon: Wifi, bg: "bg-emerald-50", color: "text-emerald-600" },
  airtime: { Icon: Phone, bg: "bg-red-50", color: "text-red-500" },
  wallet: { Icon: Wallet, bg: "bg-emerald-50", color: "text-emerald-600" },
} as const;

function Transactions() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");

  const filtered = txs.filter((t) => {
    if (tab === "All") return true;
    if (tab === "Airtime") return t.type === "airtime";
    if (tab === "Data") return t.type === "data";
    if (tab === "Wallet") return t.type === "wallet";
    return false;
  });

  const grouped = filtered.reduce<Record<string, Tx[]>>((acc, t) => {
    (acc[t.day] ||= []).push(t);
    return acc;
  }, {});

  return (
    <AppShell>
      <header className="px-5 pt-12 pb-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Transactions</h1>
          <button className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted">
            <SlidersHorizontal className="h-5 w-5" />
          </button>
        </div>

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
        {Object.entries(grouped).map(([day, list]) => (
          <div key={day} className="mb-6">
            <p className="mb-2 text-sm font-semibold text-muted-foreground">{day}</p>
            <div className="space-y-2">
              {list.map((t) => {
                const meta = icons[t.type];
                return (
                  <div key={t.id} className="flex items-center gap-3 rounded-xl bg-card p-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full ${meta.bg}`}>
                      <meta.Icon className={`h-5 w-5 ${meta.color}`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{t.title}</p>
                      <p className="text-xs text-muted-foreground">{t.sub}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${t.positive ? "text-emerald-600" : "text-foreground"}`}>{t.amount}</p>
                      <p className="text-xs text-muted-foreground">{t.time}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
