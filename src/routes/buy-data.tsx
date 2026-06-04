import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Rocket, ContactRound } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";

export const Route = createFileRoute("/buy-data")({ component: BuyData });

const networks = [
  { id: "mtn", name: "MTN", color: "bg-yellow-400 text-black" },
  { id: "airtel", name: "Airtel", color: "bg-red-500 text-white" },
  { id: "glo", name: "Glo", color: "bg-green-500 text-white" },
  { id: "9mobile", name: "9mobile", color: "bg-emerald-700 text-white" },
];

const plans = [
  { id: "1", size: "1GB – 1 Day", validity: "Valid for 24 hours", price: "₦200.00" },
  { id: "2", size: "2GB – 7 Days", validity: "Valid for 7 days", price: "₦500.00" },
  { id: "3", size: "5GB – 30 Days", validity: "Valid for 30 days", price: "₦1,000.00" },
  { id: "4", size: "10GB – 30 Days", validity: "Valid for 30 days", price: "₦1,800.00" },
];

function BuyData() {
  const [network, setNetwork] = useState("mtn");
  const [phone, setPhone] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("1");

  return (
    <AppShell>
      <PageHeader title="Buy Data" />
      <div className="px-5 pt-5">
        <div className="relative overflow-hidden rounded-2xl bg-brand-navy p-5 text-white">
          <div className="absolute -right-4 -top-4 h-32 w-32 rounded-full bg-primary/30 blur-2xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex-1">
              <h2 className="text-xl font-bold leading-tight">Stay connected everywhere</h2>
              <p className="mt-1 text-xs text-white/70">Get the best data bundles at unbeatable prices.</p>
            </div>
            <Rocket className="h-14 w-14 text-orange-300" strokeWidth={1.5} />
          </div>
        </div>

        <h3 className="mt-6 text-sm font-semibold">Select Network</h3>
        <div className="mt-3 grid grid-cols-4 gap-3">
          {networks.map((n) => {
            const active = network === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setNetwork(n.id)}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition ${active ? "border-primary bg-primary/5" : "border-border bg-card"}`}
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-full text-[10px] font-bold ${n.color}`}>
                  {n.name.slice(0, 3).toUpperCase()}
                </div>
                <span className="text-xs font-medium">{n.name}</span>
              </button>
            );
          })}
        </div>

        <h3 className="mt-6 text-sm font-semibold">Phone Number</h3>
        <div className="mt-2 flex items-center gap-2 rounded-xl border border-border bg-input/40 px-4 py-3">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={11}
            placeholder="08012345678"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <ContactRound className="h-5 w-5 text-primary" />
        </div>

        <h3 className="mt-6 text-sm font-semibold">Select Plan</h3>
        <div className="mt-3 space-y-3">
          {plans.map((p) => {
            const active = selectedPlan === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setSelectedPlan(p.id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-4 transition ${active ? "border-primary bg-primary/5" : "border-border bg-card"}`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${active ? "border-primary" : "border-border"}`}>
                  {active && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                </span>
                <div className="flex-1 text-left">
                  <p className="text-sm font-semibold">{p.size}</p>
                  <p className="text-xs text-muted-foreground">{p.validity}</p>
                </div>
                <p className="text-sm font-bold">{p.price}</p>
              </button>
            );
          })}
        </div>

        <button className="mt-6 w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98]">
          Buy Now
        </button>
      </div>
    </AppShell>
  );
}
