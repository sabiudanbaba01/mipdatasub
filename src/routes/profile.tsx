import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, LogOut, Shield, Bell, HelpCircle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";

export const Route = createFileRoute("/profile")({ component: Profile });

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("auth_user");
    if (raw) setUser(JSON.parse(raw));
  }, []);

  const logout = () => {
    localStorage.removeItem("auth_user");
    navigate({ to: "/login" });
  };

  const items = [
    { icon: Shield, label: "Security" },
    { icon: Bell, label: "Notifications" },
    { icon: HelpCircle, label: "Help & Support" },
  ];

  return (
    <AppShell>
      <PageHeader title="Profile" />
      <div className="px-5 pt-6">
        <div className="flex items-center gap-4 rounded-2xl bg-card p-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
            {(user?.name || "J")[0].toUpperCase()}
          </div>
          <div>
            <p className="font-semibold">{user?.name || "John"}</p>
            <p className="text-xs text-muted-foreground">{user?.email || "user@example.com"}</p>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl bg-card">
          {items.map((it) => (
            <button key={it.label} className="flex w-full items-center gap-3 border-b border-border p-4 last:border-0">
              <it.icon className="h-5 w-5 text-primary" />
              <span className="flex-1 text-left text-sm font-medium">{it.label}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </div>

        <button
          onClick={logout}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 py-3.5 text-sm font-semibold text-destructive"
        >
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>
    </AppShell>
  );
}
