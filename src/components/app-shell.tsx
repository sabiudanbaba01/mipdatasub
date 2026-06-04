import { Link, useLocation } from "@tanstack/react-router";
import { Home, Receipt, Plus, Wallet, User } from "lucide-react";

export function TabBar() {
  const { pathname } = useLocation();
  const Tab = ({ to, icon: Icon, label }: { to: string; icon: typeof Home; label: string }) => {
    const active = pathname === to;
    return (
      <Link to={to} className="flex flex-1 flex-col items-center gap-1 py-1">
        <Icon className={`h-5 w-5 ${active ? "text-primary" : "text-muted-foreground"}`} strokeWidth={active ? 2.5 : 2} />
        <span className={`text-[11px] ${active ? "font-semibold text-primary" : "text-muted-foreground"}`}>{label}</span>
      </Link>
    );
  };

  return (
    <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-border bg-card/95 backdrop-blur">
      <div className="relative flex items-center px-2 pb-3 pt-2">
        <Tab to="/home" icon={Home} label="Home" />
        <Tab to="/transactions" icon={Receipt} label="Transactions" />
        <div className="flex flex-1 justify-center">
          <Link
            to="/buy-data"
            className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl shadow-primary/40"
          >
            <Plus className="h-6 w-6" strokeWidth={2.5} />
          </Link>
        </div>
        <Tab to="/wallet" icon={Wallet} label="Wallet" />
        <Tab to="/profile" icon={User} label="Profile" />
      </div>
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-screen max-w-[480px] bg-background pb-24">
      {children}
      <TabBar />
    </div>
  );
}
