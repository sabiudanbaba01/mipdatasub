import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Bell, Eye, EyeOff, Plus, Send, Smartphone, Wifi, Tv, Lightbulb, Gift } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { getMyWallet } from "@/lib/wallet.functions";

export const Route = createFileRoute("/home")({ component: HomePage });

function HomePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<{ name: string } | null>(null);
  const [hidden, setHidden] = useState(false);
  const walletFn = useServerFn(getMyWallet);
  const { data: wallet } = useQuery({ queryKey: ["wallet"], queryFn: () => walletFn() });

  useEffect(() => {
    const raw = localStorage.getItem("auth_user");
    if (!raw) navigate({ to: "/login" });
    else setUser(JSON.parse(raw));
  }, [navigate]);

  const firstName = (wallet?.name || user?.name || "there").split(" ")[0];

  return (
    <AppShell>
      <header className="relative overflow-hidden bg-brand-navy px-5 pt-12 pb-20 text-white">
        <div className="absolute -top-20 -right-10 h-56 w-56 rounded-full bg-primary/30 blur-3xl" />
        <div className="relative z-10 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">Welcome {firstName} 👋</h1>
            <p className="mt-1 text-sm text-white/70">Welcome back!</p>
          </div>
          <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur">
            <Bell className="h-5 w-5" />
          </button>
        </div>

        <div className="relative z-10 mt-6 rounded-2xl bg-primary/90 p-5 shadow-xl shadow-primary/30">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-white/80">Wallet Balance</p>
              <p className="mt-1 text-3xl font-bold tracking-tight">
                {hidden ? "₦ ••••••" : `₦${(wallet?.balance ?? 0).toLocaleString()}`}
              </p>
            </div>
            <button onClick={() => setHidden((h) => !h)} className="text-white/90">
              {hidden ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          <div className="mt-5 flex gap-3">
            <Link to="/wallet" className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2.5 text-sm font-medium backdrop-blur transition active:scale-95">
              <Plus className="h-4 w-4" /> Fund
            </Link>
            <Link to="/transfer" className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 py-2.5 text-sm font-medium backdrop-blur transition active:scale-95">
              <Send className="h-4 w-4" /> Send
            </Link>
          </div>
        </div>
      </header>

      <section className="-mt-10 rounded-t-3xl bg-card px-5 pt-6">
        <h2 className="text-lg font-bold">What would you like to do?</h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <ServiceTile to="/buy-airtime" tone="bg-tile-blue" icon={Smartphone} title="Airtime" desc="Buy airtime for any network" iconColor="text-primary" />
          <ServiceTile to="/buy-data" tone="bg-tile-green" icon={Wifi} title="Data" desc="Buy data bundles instantly" iconColor="text-emerald-600" />
          <ServiceTile to="/cable-tv" tone="bg-tile-purple" icon={Tv} title="Cable TV" desc="Subscribe and renew plans" iconColor="text-violet-600" />
          <ServiceTile to="/electricity" tone="bg-tile-orange" icon={Lightbulb} title="Electricity" desc="Buy electricity tokens" iconColor="text-orange-500" />
          <ServiceTile to="/verify" tone="bg-tile-blue" icon={BadgeCheck} title="Verify NIN" desc="NIN, phone and bio-data lookup" iconColor="text-primary" />
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl bg-brand-navy p-5 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1">
              <h3 className="text-lg font-bold leading-tight">Enjoy amazing discounts</h3>
              <p className="mt-1 text-xs text-white/70">Save more on data and airtime.</p>
              <button className="mt-3 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand-navy">
                View Deals
              </button>
            </div>
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/20">
              <Gift className="h-12 w-12 text-orange-300" strokeWidth={1.5} />
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

function ServiceTile({
  to, tone, icon: Icon, title, desc, iconColor,
}: { to: string; tone: string; icon: typeof Bell; title: string; desc: string; iconColor: string }) {
  return (
    <Link to={to} className={`flex flex-col gap-3 rounded-2xl ${tone} p-4 transition active:scale-[0.97]`}>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/70">
        <Icon className={`h-5 w-5 ${iconColor}`} />
      </div>
      <div>
        <p className="text-base font-bold text-foreground">{title}</p>
        <p className="mt-0.5 text-xs leading-tight text-muted-foreground">{desc}</p>
      </div>
    </Link>
  );
}
