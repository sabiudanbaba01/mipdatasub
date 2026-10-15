import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Rocket, ContactRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { PinDialog } from "@/components/pin-dialog";
import { buyData, getMyWallet, listDataPlans } from "@/lib/wallet.functions";

export const Route = createFileRoute("/buy-data")({
  head: () => ({
    meta: [
      { title: "Buy Data — MIPDATASUB" },
      { name: "description", content: "Buy MTN, Airtel, Glo and 9mobile data bundles instantly from your wallet." },
      { property: "og:title", content: "Buy Data — MIPDATASUB" },
      { property: "og:description", content: "Buy data bundles instantly from your MIPDATASUB wallet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BuyData,
});

const networks = [
  { id: "mtn" as const, name: "MTN", color: "bg-yellow-400 text-black" },
  { id: "airtel" as const, name: "Airtel", color: "bg-red-500 text-white" },
  { id: "glo" as const, name: "Glo", color: "bg-green-500 text-white" },
  { id: "9mobile" as const, name: "9mobile", color: "bg-emerald-700 text-white" },
];
type Net = (typeof networks)[number]["id"];

function BuyData() {
  const navigate = useNavigate();
  const [hasSession, setHasSession] = useState(false);
  const [network, setNetwork] = useState<Net>("mtn");
  const [phone, setPhone] = useState("");
  const [selected, setSelected] = useState<string>("");
  const [pinOpen, setPinOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    import("@/integrations/supabase/client").then(({ supabase }) =>
      supabase.auth.getSession().then(({ data }) => setHasSession(!!data.session)),
    );
  }, []);

  const walletFn = useServerFn(getMyWallet);
  const plansFn = useServerFn(listDataPlans);
  const buyFn = useServerFn(buyData);
  const { data: wallet, refetch } = useQuery({ queryKey: ["wallet"], queryFn: () => walletFn(), enabled: hasSession });
  const plansQ = useQuery({
    queryKey: ["data-plans", network],
    queryFn: () => plansFn({ data: { network } }),
    enabled: hasSession,
    staleTime: 5 * 60 * 1000,
  });
  const plans = plansQ.data?.plans ?? [];
  const plan = plans.find((p) => p.code === selected);
  const valid = /^\d{11}$/.test(phone) && !!plan;

  const confirm = async (pin: string) => {
    if (!plan) return;
    setBusy(true);
    try {
      const res = await buyFn({ data: { network, phone, variationCode: plan.code, pin } });
      if (res.status === "pending") toast.info("Data is processing — check your receipt shortly");
      else toast.success("Data purchase successful");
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
      <PageHeader title="Buy Data" />
      <div className="px-5 pt-5">
        <div className="relative overflow-hidden rounded-2xl bg-brand-navy p-5 text-white">
          <div className="absolute -right-4 -top-4 h-32 w-32 rounded-full bg-primary/30 blur-2xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex-1">
              <p className="text-xs text-white/70">Wallet Balance</p>
              <p className="mt-1 text-2xl font-bold">₦{(wallet?.balance ?? 0).toLocaleString()}</p>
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
                onClick={() => { setNetwork(n.id); setSelected(""); }}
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

        <h3 className="mt-6 text-sm font-semibold">Select Plan</h3>
        <div className="mt-3 space-y-3">
          {plansQ.isLoading && (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading plans…
            </div>
          )}
          {plansQ.isError && (
            <p className="rounded-xl border border-border bg-card p-4 text-center text-sm text-muted-foreground">
              {(plansQ.error as Error)?.message || "Could not load plans"}
            </p>
          )}
          {!plansQ.isLoading && !plansQ.isError && plans.length === 0 && hasSession && (
            <p className="py-4 text-center text-sm text-muted-foreground">No plans available right now.</p>
          )}
          {plans.map((p) => {
            const active = selected === p.code;
            return (
              <button
                key={p.code}
                onClick={() => setSelected(p.code)}
                className={`flex w-full items-center gap-3 rounded-xl border p-4 transition ${active ? "border-primary bg-primary/5" : "border-border bg-card"}`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${active ? "border-primary" : "border-border"}`}>
                  {active && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                </span>
                <p className="flex-1 text-left text-sm font-semibold">{p.name}</p>
                <p className="text-sm font-bold">₦{p.amount.toLocaleString()}</p>
              </button>
            );
          })}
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
        title="Confirm Data Purchase"
        description={plan ? `${plan.name} (₦${plan.amount.toLocaleString()}) to ${phone}` : ""}
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
        loading={busy}
      />
    </AppShell>
  );
}
