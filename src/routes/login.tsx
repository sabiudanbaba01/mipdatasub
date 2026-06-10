import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, User, Lock, Wifi, Phone, Zap, Check } from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/logo.png";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/login")({ component: Login });

type SavedUser = { name: string; identifier: string };

function Login() {
  const navigate = useNavigate();
  const [saved, setSaved] = useState<SavedUser | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem("saved_user");
    if (raw) {
      const s = JSON.parse(raw) as SavedUser;
      setSaved(s);
      setIdentifier(s.identifier);
    }
  }, []);

  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = (saved?.identifier || identifier).trim();
    if (!id || !password) return toast.error("Please enter your email and password");
    const isEmail = id.includes("@");
    if (!isEmail) return toast.error("Please use your email address to sign in");
    if (password.length < 6) return toast.error("Password must be at least 6 characters");

    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: id, password });
    setLoading(false);
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("invalid login") || msg.includes("invalid credentials"))
        return toast.error("Incorrect email or password");
      if (msg.includes("email not confirmed"))
        return toast.error("Please verify your email before logging in");
      if (msg.includes("too many"))
        return toast.error("Too many attempts. Please wait a moment and try again");
      return toast.error(error.message);
    }
    const meta = (data.user?.user_metadata ?? {}) as { full_name?: string; phone?: string };
    const name = saved?.name || meta.full_name || "there";
    const user = { name, phone: meta.phone || "", email: id };
    localStorage.setItem("auth_user", JSON.stringify(user));
    localStorage.setItem("saved_user", JSON.stringify({ name, identifier: id }));
    toast.success(`Welcome back, ${name}!`);
    navigate({ to: "/home" });
  };

  const useDifferent = () => {
    localStorage.removeItem("saved_user");
    setSaved(null);
    setIdentifier("");
    setPassword("");
  };


  return (
    <div className="min-h-screen bg-brand-navy">
      {/* Hero */}
      <div className="relative overflow-hidden px-6 pt-12 pb-10 text-white">
        <div className="absolute -top-20 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute top-10 left-6 grid grid-cols-6 gap-1.5 opacity-30">
          {Array.from({ length: 30 }).map((_, i) => (
            <span key={i} className="h-1 w-1 rounded-full bg-white/60" />
          ))}
        </div>
        <div className="relative flex flex-col items-center">
          <img src={logo} alt="MIPDATASUB" className="h-20 w-20 rounded-2xl shadow-xl shadow-primary/40" />
          <h1 className="mt-3 text-3xl font-bold tracking-tight">MIPDATASUB</h1>
          <p className="mt-1 text-sm text-white/70">Data. Airtime. Simplified.</p>

          {/* Tiles illustration */}
          <div className="relative mt-8 flex items-end justify-center gap-3">
            <div className="flex h-20 w-20 -rotate-6 flex-col items-center justify-center rounded-2xl bg-[oklch(0.6_0.2_250)] text-white shadow-xl">
              <Wifi className="h-6 w-6" />
              <span className="mt-1 text-[10px] font-bold tracking-wider">DATA</span>
            </div>
            <div className="-mb-4 flex h-24 w-20 flex-col items-center justify-center rounded-2xl bg-white shadow-xl">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary">
                <Check className="h-5 w-5 text-white" strokeWidth={3} />
              </div>
            </div>
            <div className="flex h-20 w-20 rotate-6 flex-col items-center justify-center rounded-2xl bg-[oklch(0.65_0.17_155)] text-white shadow-xl">
              <Phone className="h-6 w-6" />
              <span className="mt-1 text-[10px] font-bold tracking-wider">AIRTIME</span>
            </div>
          </div>
          <div className="mt-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[oklch(0.78_0.17_70)] shadow-xl">
            <Zap className="h-6 w-6 text-white" fill="white" />
          </div>
        </div>
      </div>

      {/* Card */}
      <div className="rounded-t-3xl bg-card px-6 pt-8 pb-10">
        <h2 className="text-center text-2xl font-bold text-foreground">
          {saved ? `Welcome back, ${saved.name}` : "Welcome Back"}
        </h2>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          {saved ? "Enter your password to continue" : "Login to continue to your account"}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {!saved && (
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-foreground">Email or Phone Number</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter email or phone number"
                  className="w-full rounded-xl border border-border bg-background px-10 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          )}


          <div>
            <label className="mb-1.5 block text-sm font-semibold text-foreground">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-border bg-background px-10 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <button type="button" onClick={() => setShowPwd((s) => !s)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-1.5 flex justify-between">
              {saved ? (
                <button type="button" onClick={useDifferent} className="text-xs font-semibold text-muted-foreground">Use a different account</button>
              ) : <span />}
              <button type="button" className="text-xs font-semibold text-primary">Forgot password?</button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98] disabled:opacity-60">
            {loading ? "Logging in..." : "Login"}
          </button>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">or continue with</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <button type="button" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-background text-sm font-semibold transition active:scale-[0.97]">
            <span className="text-[oklch(0.6_0.22_30)] text-lg font-bold">G</span>
            <span>Continue with Google</span>
          </button>

          <p className="pt-2 text-center text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/signup" className="font-semibold text-primary">Sign up</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
