import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";

export const Route = createFileRoute("/buy-airtime")({ component: () => (
  <AppShell>
    <PageHeader title="Buy Airtime" />
    <div className="px-5 pt-10 text-center text-sm text-muted-foreground">Airtime purchase coming soon.</div>
  </AppShell>
) });
