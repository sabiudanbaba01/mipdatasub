import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, User, Mail, Phone, Lock, Eye, EyeOff, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/signup")({ component: Signup });

const onlyDigits = (v: string, max?: number) => {
  const d = v.replace(/\D/g, "");
  return max ? d.slice(0, max) : d;
};

function Stepper() {
  const steps = [
    { n: 1, label: "Account", active: true },
    { n: 2, label: "Verify", active: false },
    { n: 3, label: "Done", active: false },
  ];
  return (
    <div className="mx-auto mt-6 flex max-w-xs items-center">
      {steps.map((s, i) => (
        <div key={s.n} className="flex flex-1 items-center">
          <div className="flex flex-col items-center">
            <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${s.active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              {s.n}
            </div>
            <span className={`mt-1.5 text-xs ${s.active ? "font-semibold text-primary" : "text-muted-foreground"}`}>{s.label}</span>
          </div>
          {i < steps.length - 1 && <div className="mx-2 mb-5 h-px flex-1 bg-border" />}
        </div>
      ))}
    </div>
  );
}

function InputRow({
  label, icon: Icon, eye, ...props
}: { label: string; icon: React.ElementType; eye?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  const type = eye ? (show ? "text" : "password") : props.type;
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-foreground">{label}</label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          {...props}
          type={type}
          className="w-full rounded-xl border border-border bg-background px-10 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        {eye && (
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

function Signup() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pin, setPin] = useState("");
  const [referral, setReferral] = useState("");
  const [agree, setAgree] = useState(true);

  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Please enter your full name");
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) return toast.error("Please enter a valid email address");
    if (phone.length !== 11) return toast.error("Phone number must be 11 digits");
    if (password.length < 6 || !/\d/.test(password)) return toast.error("Password must be at least 6 characters and include a number");
    if (password !== confirm) return toast.error("Passwords do not match");
    if (pin.length !== 4) return toast.error("Transaction PIN must be 4 digits");
    if (!agree) return toast.error("Please accept the Terms & Privacy Policy");

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, phone, pin, referral },
        emailRedirectTo: `${window.location.origin}/home`,
      },
    });
    setLoading(false);
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("already") || msg.includes("registered") || msg.includes("exists"))
        return toast.error("An account with this email already exists. Please log in instead.");
      if (msg.includes("password"))
        return toast.error("Password is too weak. Try a stronger one.");
      if (msg.includes("invalid") && msg.includes("email"))
        return toast.error("That email address looks invalid");
      if (msg.includes("rate") || msg.includes("too many"))
        return toast.error("Too many attempts. Please wait a moment and try again");
      return toast.error(error.message);
    }

    // Auto-confirm is enabled → user is signed in immediately
    if (data.session) {
      localStorage.setItem("auth_user", JSON.stringify({ name, email, phone }));
      localStorage.setItem("saved_user", JSON.stringify({ name, identifier: email }));
      toast.success(`Welcome, ${name}! Your account is ready.`);
      navigate({ to: "/home" });
    } else {
      sessionStorage.setItem("pending_signup", JSON.stringify({ name, email, phone, password, pin, referral }));
      toast.success(`We sent a verification code to ${email}`);
      navigate({ to: "/verify-otp" });
    }
  };

  return (
    <div className="min-h-screen bg-background px-6 pt-6 pb-10">
      <div className="flex items-center justify-between">
        <button onClick={() => history.back()} className="flex h-9 w-9 items-center justify-center rounded-full text-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Link to="/login" className="text-sm font-semibold text-primary">Login</Link>
      </div>

      <div className="mt-4 text-center">
        <h1 className="text-2xl font-bold text-foreground">Create Account</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign up to get started</p>
      </div>

      <Stepper />

      <form onSubmit={submit} className="mt-6 space-y-4">
        <InputRow label="Full Name" icon={User} placeholder="Enter your full name" value={name} onChange={(e) => setName(e.target.value)} />
        <InputRow label="Email Address" icon={Mail} type="email" placeholder="Enter your email address" value={email} onChange={(e) => setEmail(e.target.value)} />
        <InputRow
          label="Phone Number" icon={Phone} type="tel" inputMode="numeric" pattern="[0-9]*" maxLength={11}
          placeholder="080 1234 5678" value={phone}
          onChange={(e) => setPhone(onlyDigits(e.target.value, 11))}
        />
        <div>
          <InputRow label="Password" icon={Lock} eye placeholder="Create a password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <p className="mt-1 text-xs text-muted-foreground">Min. 6 characters with a number</p>
        </div>
        <InputRow label="Confirm Password" icon={Lock} eye placeholder="Confirm your password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <InputRow
          label="Transaction PIN" icon={Lock} eye
          inputMode="numeric" pattern="[0-9]*" maxLength={4}
          placeholder="4-digit PIN" value={pin}
          onChange={(e) => setPin(onlyDigits(e.target.value, 4))}
        />
        <InputRow label="Referral Code (optional)" icon={User} placeholder="e.g. MIP123" value={referral} onChange={(e) => setReferral(e.target.value)} />

        <label className="flex items-start gap-3 pt-1">
          <button
            type="button"
            onClick={() => setAgree((a) => !a)}
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${agree ? "border-primary bg-primary" : "border-border bg-background"}`}
            aria-pressed={agree}
          >
            {agree && <Check className="h-3.5 w-3.5 text-primary-foreground" strokeWidth={3} />}
          </button>
          <span className="text-sm text-muted-foreground">
            I agree to the <span className="font-semibold text-primary">Terms & Conditions</span> and <span className="font-semibold text-primary">Privacy Policy</span>
          </span>
        </label>

        <button type="submit" disabled={loading} className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98] disabled:opacity-60">
          {loading ? "Creating account..." : "Create Account"}
        </button>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary">Login</Link>
        </p>
      </form>
    </div>
  );
}
