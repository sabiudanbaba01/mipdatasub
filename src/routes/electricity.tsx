import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";

export const Route = createFileRoute("/electricity")({ component: () => (
  <AppShell>
    <PageHeader title="Electricity" />
    <div className="px-5 pt-10 text-center text-sm text-muted-foreground">Electricity tokens coming soon.</div>
  </AppShell>
) });
