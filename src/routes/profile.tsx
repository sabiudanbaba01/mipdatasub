import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, LogOut, Lock, KeyRound, Shield, Bell, HelpCircle, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { getMyWallet, setPin } from "@/lib/wallet.functions";

export const Route = createFileRoute("/profile")({ component: Profile });

type Panel = "menu" | "change-password" | "reset-password" | "change-pin" | "reset-pin";

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [panel, setPanel] = useState<Panel>("menu");

  useEffect(() => {
    const raw = localStorage.getItem("auth_user");
    if (raw) setUser(JSON.parse(raw));
  }, []);

  const logout = () => {
    localStorage.removeItem("auth_user");
    navigate({ to: "/login" });
  };

  const titles: Record<Panel, string> = {
    menu: "Profile",
    "change-password": "Change Password",
    "reset-password": "Reset Password",
    "change-pin": "Change Transaction PIN",
    "reset-pin": "Reset Transaction PIN",
  };

  return (
    <AppShell>
      <header className="relative overflow-hidden bg-brand-navy px-5 pb-12 pt-12 text-white">
        <div className="absolute -top-20 -right-10 h-56 w-56 rounded-full bg-primary/30 blur-3xl" />
        <div className="relative z-10 flex items-center gap-3">
          {panel !== "menu" && (
            <button onClick={() => setPanel("menu")} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 backdrop-blur">
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <h1 className="text-2xl font-bold">{titles[panel]}</h1>
        </div>

        {panel === "menu" && (
          <div className="relative z-10 mt-6 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
              {(user?.name || "J")[0].toUpperCase()}
            </div>
            <div>
              <p className="font-semibold">{user?.name || "John"}</p>
              <p className="text-xs text-white/70">{user?.email || "user@example.com"}</p>
            </div>
          </div>
        )}
      </header>

      <section className="-mt-6 rounded-t-3xl bg-card px-5 pt-6">
        {panel === "menu" && <Menu onPick={setPanel} onLogout={logout} />}
        {panel === "change-password" && <ChangePassword onDone={() => setPanel("menu")} />}
        {panel === "reset-password" && <ResetPassword onDone={() => setPanel("menu")} />}
        {panel === "change-pin" && <ChangePin onDone={() => setPanel("menu")} />}
        {panel === "reset-pin" && <ResetPin onDone={() => setPanel("menu")} />}
      </section>
    </AppShell>
  );
}

function Row({ icon: Icon, label, desc, onClick }: { icon: typeof Lock; label: string; desc: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 border-b border-border p-4 text-left last:border-0">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </button>
  );
}

function Menu({ onPick, onLogout }: { onPick: (p: Panel) => void; onLogout: () => void }) {
  return (
    <>
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Password</h2>
      <div className="overflow-hidden rounded-2xl bg-background">
        <Row icon={Lock} label="Change Password" desc="Update your account password" onClick={() => onPick("change-password")} />
        <Row icon={KeyRound} label="Reset Password" desc="Send a reset link to your email" onClick={() => onPick("reset-password")} />
      </div>

      <h2 className="mb-3 mt-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Transaction PIN</h2>
      <div className="overflow-hidden rounded-2xl bg-background">
        <Row icon={Lock} label="Change PIN" desc="Update your 4-digit transaction PIN" onClick={() => onPick("change-pin")} />
        <Row icon={KeyRound} label="Reset PIN" desc="Reset PIN using your password" onClick={() => onPick("reset-pin")} />
      </div>

      <h2 className="mb-3 mt-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">More</h2>
      <div className="overflow-hidden rounded-2xl bg-background">
        <Row icon={Shield} label="Security" desc="Two-factor and devices" onClick={() => toast("Coming soon")} />
        <Row icon={Bell} label="Notifications" desc="Manage alerts" onClick={() => toast("Coming soon")} />
        <Row icon={HelpCircle} label="Help & Support" desc="Get assistance" onClick={() => toast("Coming soon")} />
      </div>

      <button
        onClick={onLogout}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 py-3.5 text-sm font-semibold text-destructive"
      >
        <LogOut className="h-4 w-4" /> Log out
      </button>
    </>
  );
}

function Field({ label, value, onChange, type = "password", placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  const [show, setShow] = useState(false);
  const isPwd = type === "password";
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold">{label}</label>
      <div className="relative">
        <input
          type={isPwd && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        {isPwd && (
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

function Submit({ children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98]">
      {children}
    </button>
  );
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 6) return toast.error("Password must be at least 6 characters");
    if (next !== confirm) return toast.error("Passwords don't match");
    const raw = localStorage.getItem("auth_user");
    const email = raw ? (JSON.parse(raw).email as string) : "";
    if (!email) return toast.error("Not signed in");
    const { error: signErr } = await supabase.auth.signInWithPassword({ email, password: current });
    if (signErr) return toast.error("Current password is incorrect");
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) return toast.error(error.message);
    toast.success("Password updated");
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Current Password" value={current} onChange={setCurrent} />
      <Field label="New Password" value={next} onChange={setNext} />
      <Field label="Confirm New Password" value={confirm} onChange={setConfirm} />
      <Submit type="submit">Update Password</Submit>
    </form>
  );
}

function ResetPassword({ onDone }: { onDone: () => void }) {
  const raw = typeof window !== "undefined" ? localStorage.getItem("auth_user") : null;
  const [email, setEmail] = useState(raw ? (JSON.parse(raw).email as string) || "" : "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return toast.error("Enter your email");
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) return toast.error(error.message);
    toast.success("Reset link sent to your email");
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-muted-foreground">We'll email you a secure link to reset your password.</p>
      <Field label="Email" value={email} onChange={setEmail} type="email" placeholder="you@example.com" />
      <Submit type="submit">Send Reset Link</Submit>
    </form>
  );
}

function PinField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold">{label}</label>
      <input
        inputMode="numeric"
        maxLength={4}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-center text-lg tracking-[0.6em] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        placeholder="••••"
      />
    </div>
  );
}

function ChangePin({ onDone }: { onDone: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const setPinFn = useServerFn(setPin);
  const walletFn = useServerFn(getMyWallet);
  const { data: wallet } = useQuery({ queryKey: ["wallet"], queryFn: () => walletFn() });
  const hasPin = !!wallet?.hasPin;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(next)) return toast.error("PIN must be 4 digits");
    if (next !== confirm) return toast.error("PINs don't match");
    if (hasPin && !/^\d{4}$/.test(current)) return toast.error("Enter your current PIN");
    setBusy(true);
    try {
      await setPinFn({ data: { newPin: next, ...(hasPin ? { currentPin: current } : {}) } });
      toast.success(hasPin ? "Transaction PIN updated" : "Transaction PIN set");
      onDone();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update PIN");
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {hasPin && <PinField label="Current PIN" value={current} onChange={setCurrent} />}
      {!hasPin && <p className="text-sm text-muted-foreground">Create a 4-digit PIN to secure transactions.</p>}
      <PinField label="New PIN" value={next} onChange={setNext} />
      <PinField label="Confirm New PIN" value={confirm} onChange={setConfirm} />
      <Submit type="submit" disabled={busy}>{busy ? "Saving…" : hasPin ? "Update PIN" : "Set PIN"}</Submit>
    </form>
  );
}

function ResetPin({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const setPinFn = useServerFn(setPin);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(next)) return toast.error("PIN must be 4 digits");
    if (next !== confirm) return toast.error("PINs don't match");
    setBusy(true);
    try {
      await setPinFn({ data: { newPin: next, password } });
      toast.success("Transaction PIN reset");
      onDone();
    } catch (err: any) {
      toast.error(err?.message || "Failed to reset PIN");
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-muted-foreground">Verify your password to set a new transaction PIN.</p>
      <Field label="Account Password" value={password} onChange={setPassword} />
      <PinField label="New PIN" value={next} onChange={setNext} />
      <PinField label="Confirm New PIN" value={confirm} onChange={setConfirm} />
      <Submit type="submit" disabled={busy}>{busy ? "Saving…" : "Reset PIN"}</Submit>
    </form>
  );
}
