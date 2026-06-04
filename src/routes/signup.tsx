import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthShell, Field } from "@/components/auth-shell";

export const Route = createFileRoute("/signup")({ component: Signup });

function Signup() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) return;
    localStorage.setItem("auth_user", JSON.stringify({ name, email, phone }));
    navigate({ to: "/home" });
  };

  return (
    <AuthShell title="Create account" subtitle="Sign up in seconds and start saving">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Email address" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Phone number" placeholder="080 1234 5678" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Field label="Password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98]">
          Create account
        </button>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary">Login</Link>
        </p>
      </form>
    </AuthShell>
  );
}
