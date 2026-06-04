import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthShell, Field } from "@/components/auth-shell";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({ component: Signup });

function Signup() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [referral, setReferral] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !password) {
      toast.error("Please fill in all required fields");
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

    // Stash pending signup; complete on OTP verify
    sessionStorage.setItem(
      "pending_signup",
      JSON.stringify({ name, email, phone, password, referral }),
    );

    // Simulate sending OTP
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
        <Field label="Phone number" type="tel" inputMode="tel" placeholder="080 1234 5678" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Field label="Password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Field label="Confirm password" type="password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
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
