import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Plus, Send, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { fundWalletDemo, getMyWallet } from "@/lib/wallet.functions";

export const Route = createFileRoute("/wallet")({ component: WalletPage });

function WalletPage() {
  const walletFn = useServerFn(getMyWallet);
  const fundFn = useServerFn(fundWalletDemo);
  const { data: wallet, refetch } = useQuery({ queryKey: ["wallet"], queryFn: () => walletFn() });
  const [fundOpen, setFundOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const amt = Number(amount);
    if (!amt || amt < 50) return toast.error("Enter at least ₦50");
    setBusy(true);
    try {
      await fundFn({ data: { amount: amt } });
      toast.success(`Wallet funded with ₦${amt.toLocaleString()}`);
      setFundOpen(false); setAmount("");
      refetch();
    } catch (e: any) { toast.error(e?.message || "Funding failed"); }
    finally { setBusy(false); }
  };

  return (
    <AppShell>
      <PageHeader title="Wallet" />
      <div className="px-5 pt-6">
        <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-white shadow-xl shadow-primary/30">
          <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
          <p className="text-xs text-white/80">Available Balance</p>
          <p className="mt-1 text-3xl font-bold">₦{(wallet?.balance ?? 0).toLocaleString()}</p>
          <div className="mt-6 flex gap-3">
            <button onClick={() => setFundOpen(true)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2.5 text-sm font-medium backdrop-blur">
              <Plus className="h-4 w-4" /> Fund
            </button>
            <Link to="/transfer" className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2.5 text-sm font-medium backdrop-blur">
              <Send className="h-4 w-4" /> Send
            </Link>
          </div>
        </div>

        {!wallet?.hasPin && (
          <div className="mt-5 rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-sm">
            <p className="font-semibold">Set up your transaction PIN</p>
            <p className="mt-1 text-xs text-muted-foreground">Required to send money or buy airtime.</p>
            <Link to="/profile" className="mt-2 inline-block text-xs font-semibold text-primary">Go to Profile →</Link>
          </div>
        )}

        <Link to="/transactions" className="mt-6 block text-center text-sm font-semibold text-primary">View transaction history →</Link>
      </div>

      {fundOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-[480px] rounded-t-3xl bg-card p-6 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Fund Wallet</h3>
              <button onClick={() => setFundOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Demo top-up — instant.</p>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 7))}
              inputMode="numeric"
              placeholder="₦ 0"
              className="mt-4 w-full rounded-xl border border-border bg-background px-4 py-3 text-lg font-bold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[1000, 5000, 10000].map((q) => (
                <button key={q} onClick={() => setAmount(String(q))} className="rounded-lg border border-border bg-card py-2 text-sm font-medium">
                  ₦{q.toLocaleString()}
                </button>
              ))}
            </div>
            <button disabled={busy} onClick={submit} className="mt-5 w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-50">
              {busy ? "Funding…" : "Fund Wallet"}
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
