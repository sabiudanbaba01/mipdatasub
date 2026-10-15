import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Smartphone, ContactRound } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { PinDialog } from "@/components/pin-dialog";
import { buyAirtime, getMyWallet } from "@/lib/wallet.functions";

export const Route = createFileRoute("/buy-airtime")({ component: BuyAirtime });

const networks = [
  { id: "mtn" as const, name: "MTN", color: "bg-yellow-400 text-black" },
  { id: "airtel" as const, name: "Airtel", color: "bg-red-500 text-white" },
  { id: "glo" as const, name: "Glo", color: "bg-green-500 text-white" },
  { id: "9mobile" as const, name: "9mobile", color: "bg-emerald-700 text-white" },
];
const quick = [100, 200, 500, 1000, 2000, 5000];

function BuyAirtime() {
  const navigate = useNavigate();
  const [network, setNetwork] = useState<typeof networks[number]["id"]>("mtn");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [pinOpen, setPinOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const walletFn = useServerFn(getMyWallet);
  const buyFn = useServerFn(buyAirtime);
  const { data: wallet, refetch } = useQuery({ queryKey: ["wallet"], queryFn: () => walletFn() });

  const amt = Number(amount);
  const valid = /^\d{11}$/.test(phone) && amt >= 50;

  const confirm = async (pin: string) => {
    setBusy(true);
    try {
      const res = await buyFn({ data: { network, phone, amount: amt, pin } });
      if (res.status === "pending") toast.info("Airtime is processing — check your receipt shortly");
      else toast.success("Airtime purchase successful");
      setPinOpen(false);
      refetch();
      navigate({ to: "/receipt/$id", params: { id: res.txId as string } });
    } catch (e: any) {
      toast.error(e?.message || "Purchase failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <PageHeader title="Buy Airtime" />
      <div className="px-5 pt-5">
        <div className="relative overflow-hidden rounded-2xl bg-brand-navy p-5 text-white">
          <div className="absolute -right-4 -top-4 h-32 w-32 rounded-full bg-primary/30 blur-2xl" />
          <div className="relative">
            <p className="text-xs text-white/70">Wallet Balance</p>
            <p className="mt-1 text-2xl font-bold">₦{(wallet?.balance ?? 0).toLocaleString()}</p>
            <div className="mt-3 flex items-center gap-2 text-white/80">
              <Smartphone className="h-4 w-4" />
              <span className="text-xs">Top up any Nigerian number instantly</span>
            </div>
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
            maxLength={11}
            placeholder="08012345678"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <ContactRound className="h-5 w-5 text-primary" />
        </div>

        <h3 className="mt-6 text-sm font-semibold">Amount</h3>
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          placeholder="₦ 0"
          className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-lg font-bold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {quick.map((q) => (
            <button
              key={q}
              onClick={() => setAmount(String(q))}
              className={`rounded-lg border py-2 text-sm font-medium ${Number(amount) === q ? "border-primary bg-primary/10 text-primary" : "border-border bg-card"}`}
            >
              ₦{q.toLocaleString()}
            </button>
          ))}
        </div>

        <button
          disabled={!valid}
          onClick={() => setPinOpen(true)}
          className="mt-6 w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98] disabled:opacity-50"
        >
          Buy Now
        </button>
      </div>

      <PinDialog
        open={pinOpen}
        title="Confirm Airtime Purchase"
        description={`₦${amt || 0} to ${phone || "—"} on ${network.toUpperCase()}`}
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
        loading={busy}
      />
    </AppShell>
  );
}
