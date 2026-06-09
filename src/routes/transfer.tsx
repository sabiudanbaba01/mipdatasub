import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { PinDialog } from "@/components/pin-dialog";
import { getMyWallet, transferToUser } from "@/lib/wallet.functions";

export const Route = createFileRoute("/transfer")({ component: TransferPage });

function TransferPage() {
  const navigate = useNavigate();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [pinOpen, setPinOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const walletFn = useServerFn(getMyWallet);
  const transferFn = useServerFn(transferToUser);
  const { data: wallet, refetch } = useQuery({ queryKey: ["wallet"], queryFn: () => walletFn() });

  const amt = Number(amount);
  const valid = recipient.trim().length >= 3 && amt > 0 && amt <= (wallet?.balance ?? 0);

  const confirm = async (pin: string) => {
    setBusy(true);
    try {
      const res = await transferFn({ data: { recipient: recipient.trim(), amount: amt, note, pin } });
      toast.success(`Sent ₦${amt.toLocaleString()}${res.recipient?.name ? ` to ${res.recipient.name}` : ""}`);
      setPinOpen(false);
      refetch();
      navigate({ to: "/receipt/$id", params: { id: res.txId as string } });
    } catch (e: any) {
      toast.error(e?.message || "Transfer failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <PageHeader title="Send Money" />
      <div className="px-5 pt-5">
        <div className="relative overflow-hidden rounded-2xl bg-brand-navy p-5 text-white">
          <div className="absolute -right-4 -top-4 h-32 w-32 rounded-full bg-primary/30 blur-2xl" />
          <div className="relative">
            <p className="text-xs text-white/70">Available Balance</p>
            <p className="mt-1 text-2xl font-bold">₦{(wallet?.balance ?? 0).toLocaleString()}</p>
            <div className="mt-3 flex items-center gap-2 text-white/80">
              <Send className="h-4 w-4" />
              <span className="text-xs">Send to any user by email or phone</span>
            </div>
          </div>
        </div>

        <h3 className="mt-6 text-sm font-semibold">Recipient (email or phone)</h3>
        <input
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="friend@example.com or 08012345678"
          className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        <h3 className="mt-5 text-sm font-semibold">Amount</h3>
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, "").slice(0, 9))}
          inputMode="decimal"
          placeholder="₦ 0"
          className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-lg font-bold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        <h3 className="mt-5 text-sm font-semibold">Note (optional)</h3>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 140))}
          placeholder="What's it for?"
          className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        <button
          disabled={!valid}
          onClick={() => setPinOpen(true)}
          className="mt-6 w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98] disabled:opacity-50"
        >
          Send ₦{amt ? amt.toLocaleString() : "0"}
        </button>
      </div>

      <PinDialog
        open={pinOpen}
        title="Confirm Transfer"
        description={`Send ₦${amt || 0} to ${recipient || "—"}`}
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
        loading={busy}
      />
    </AppShell>
  );
}
