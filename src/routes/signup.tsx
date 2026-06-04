import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthShell, Field } from "@/components/auth-shell";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({ component: Signup });

const onlyDigits = (v: string, max?: number) => {
  const d = v.replace(/\D/g, "");
  return max ? d.slice(0, max) : d;
};

function Signup() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pin, setPin] = useState("");
  const [referral, setReferral] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !password) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (phone.length !== 11) {
      toast.error("Phone number must be 11 digits");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    if (pin.length !== 4) {
      toast.error("Transaction PIN must be 4 digits");
      return;
    }

    sessionStorage.setItem(
      "pending_signup",
      JSON.stringify({ name, email, phone, password, pin, referral }),
    );

    const code = Math.floor(1000 + Math.random() * 9000).toString();
    sessionStorage.setItem("pending_otp", code);
    toast.success(`OTP sent to ${phone}`, { description: `Demo code: ${code}` });

    navigate({ to: "/verify-otp" });
  };

  return (
    <AuthShell title="Create account" subtitle="Sign up in seconds and start saving">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Email address" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          label="Phone number"
          type="tel"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={11}
          placeholder="08012345678"
          value={phone}
          onChange={(e) => setPhone(onlyDigits(e.target.value, 11))}
        />
        <Field label="Password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Field label="Confirm password" type="password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <Field
          label="Transaction PIN (4 digits)"
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          placeholder="••••"
          value={pin}
          onChange={(e) => setPin(onlyDigits(e.target.value, 4))}
        />
        <Field label="Referral code (optional)" placeholder="e.g. SWIFT123" value={referral} onChange={(e) => setReferral(e.target.value)} />
        <button type="submit" className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98]">
          Continue
        </button>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary">Login</Link>
        </p>
      </form>
    </AuthShell>
  );
}
