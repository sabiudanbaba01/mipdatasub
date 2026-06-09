import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, XCircle, Clock, Download, ArrowLeft, Share2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { getTransaction } from "@/lib/wallet.functions";

export const Route = createFileRoute("/receipt/$id")({ component: ReceiptPage });

function ReceiptPage() {
  const { id } = Route.useParams();
  const fn = useServerFn(getTransaction);
  const { data, isLoading, error } = useQuery({
    queryKey: ["tx", id],
    queryFn: () => fn({ data: { id } }),
  });

  const tx = data?.transaction;

  const share = async () => {
    if (!tx) return;
    const text = `Receipt ${tx.reference}\n${tx.type.toUpperCase()} • ₦${Number(tx.amount).toLocaleString()}\nStatus: ${tx.status}\nDate: ${new Date(tx.created_at).toLocaleString()}`;
    try {
      if (navigator.share) await navigator.share({ title: "Receipt", text });
      else { await navigator.clipboard.writeText(text); toast.success("Receipt copied"); }
    } catch {}
  };

  const download = () => {
    if (!tx) return;
    const lines = [
      "===== TRANSACTION RECEIPT =====",
      `Reference : ${tx.reference}`,
      `Type      : ${tx.type}`,
      `Amount    : ₦${Number(tx.amount).toLocaleString()}`,
      `Status    : ${tx.status}`,
      `Date      : ${new Date(tx.created_at).toLocaleString()}`,
      "",
      "Details:",
      ...Object.entries(tx.meta || {}).map(([k, v]) => `  ${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`),
    ].join("\n");
    const blob = new Blob([lines], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `receipt-${tx.reference}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <AppShell>
      <header className="relative overflow-hidden bg-brand-navy px-5 pb-16 pt-12 text-white">
        <div className="absolute -top-20 -right-10 h-56 w-56 rounded-full bg-primary/30 blur-3xl" />
        <Link to="/transactions" className="relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 backdrop-blur">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="relative z-10 mt-4 flex flex-col items-center">
          <StatusBadge status={tx?.status} />
          <p className="mt-3 text-sm text-white/70">{labelFor(tx?.type) || "Transaction"}</p>
          <p className="mt-1 text-3xl font-bold">₦{Number(tx?.amount ?? 0).toLocaleString()}</p>
        </div>
      </header>

      <section className="-mt-10 rounded-t-3xl bg-card px-5 pt-6">
        {isLoading && <p className="text-center text-sm text-muted-foreground">Loading…</p>}
        {error && <p className="text-center text-sm text-destructive">{(error as Error).message}</p>}
        {tx && (
          <>
            <div className="space-y-2 rounded-2xl bg-background p-4">
              <Row label="Reference" value={tx.reference} />
              <Row label="Date" value={new Date(tx.created_at).toLocaleString()} />
              <Row label="Status" value={tx.status} />
              <Row label="Type" value={tx.type} />
              {Object.entries(tx.meta || {}).map(([k, v]) => (
                <Row key={k} label={pretty(k)} value={typeof v === "object" ? JSON.stringify(v) : String(v)} />
              ))}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button onClick={share} className="flex items-center justify-center gap-2 rounded-xl border border-border bg-background py-3 text-sm font-semibold">
                <Share2 className="h-4 w-4" /> Share
              </button>
              <button onClick={download} className="flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground">
                <Download className="h-4 w-4" /> Download
              </button>
            </div>
          </>
        )}
      </section>
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/50 py-2 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="max-w-[60%] break-words text-right text-sm font-medium">{value}</span>
    </div>
  );
}

function StatusBadge({ status }: { status?: string }) {
  const s = status || "pending";
  const map = {
    success: { Icon: CheckCircle2, color: "text-emerald-300", bg: "bg-emerald-500/20" },
    pending: { Icon: Clock, color: "text-yellow-300", bg: "bg-yellow-500/20" },
    failed: { Icon: XCircle, color: "text-red-300", bg: "bg-red-500/20" },
  } as const;
  const v = (map as any)[s] || map.pending;
  return (
    <div className={`flex h-16 w-16 items-center justify-center rounded-full ${v.bg}`}>
      <v.Icon className={`h-9 w-9 ${v.color}`} />
    </div>
  );
}

function labelFor(t?: string) {
  if (!t) return "";
  return ({ airtime: "Airtime Purchase", data: "Data Purchase", transfer_out: "Money Sent", transfer_in: "Money Received", wallet_funding: "Wallet Funding" } as Record<string, string>)[t] || t;
}
function pretty(k: string) { return k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); }
