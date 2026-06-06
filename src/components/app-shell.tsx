import { Link, useLocation } from "@tanstack/react-router";
import { Home, Receipt, User, Settings } from "lucide-react";

const TABS = [
  { to: "/home", icon: Home, label: "Home" },
  { to: "/transactions", icon: Receipt, label: "Activity" },
  { to: "/settings", icon: Settings, label: "Settings" },
  { to: "/profile", icon: User, label: "Profile" },
] as const;

export function TabBar() {
  const { pathname } = useLocation();

  return (
    <nav className="pointer-events-none fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 px-4 pb-5">
      <div className="pointer-events-auto relative mx-auto flex items-center justify-around rounded-full border border-white/30 bg-white/60 px-2 py-1.5 shadow-[0_8px_32px_-8px_rgba(0,0,0,0.25)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-black/40">
        <span className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/40 to-transparent dark:from-white/10" />
        {TABS.map(({ to, icon: Icon, label }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`relative z-10 flex flex-1 flex-col items-center gap-0.5 rounded-full px-3 py-2 transition-all duration-300 ${
                active ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30" : "text-muted-foreground"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.6 : 2} />
              <span className={`text-[10px] ${active ? "font-semibold" : "font-medium"}`}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-screen max-w-[480px] bg-background pb-28">
      {children}
      <TabBar />
    </div>
  );
}
