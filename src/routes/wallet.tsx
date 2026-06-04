import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";

export const Route = createFileRoute("/wallet")({ component: WalletPage });

function WalletPage() {
  return (
    <AppShell>
      <PageHeader title="Wallet" />
      <div className="px-5 pt-6">
        <div className="rounded-2xl bg-primary p-6 text-white shadow-xl shadow-primary/30">
          <p className="text-xs text-white/80">Available Balance</p>
          <p className="mt-1 text-3xl font-bold">₦25,680.00</p>
          <div className="mt-6 flex gap-3">
            <button className="flex-1 rounded-xl bg-white/15 py-2.5 text-sm font-medium backdrop-blur">Fund</button>
            <button className="flex-1 rounded-xl bg-white/15 py-2.5 text-sm font-medium backdrop-blur">Withdraw</button>
          </div>
        </div>
        <p className="mt-8 text-center text-sm text-muted-foreground">Wallet activity coming soon.</p>
      </div>
    </AppShell>
  );
}
