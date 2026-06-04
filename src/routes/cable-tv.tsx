import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";

export const Route = createFileRoute("/cable-tv")({ component: () => (
  <AppShell>
    <PageHeader title="Cable TV" />
    <div className="px-5 pt-10 text-center text-sm text-muted-foreground">Cable TV subscriptions coming soon.</div>
  </AppShell>
) });
