import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthShell, Field } from "@/components/auth-shell";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    localStorage.setItem("auth_user", JSON.stringify({ name: email.split("@")[0] || "John", email }));
    navigate({ to: "/home" });
  };

  return (
    <AuthShell title="Welcome back 👋" subtitle="Login to continue managing your wallet">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email address" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="flex justify-end">
          <button type="button" className="text-sm font-medium text-primary">Forgot password?</button>
        </div>
        <button type="submit" className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98]">
          Login
        </button>
        <p className="text-center text-sm text-muted-foreground">
          Don't have an account?{" "}
          <Link to="/signup" className="font-semibold text-primary">Sign up</Link>
        </p>
      </form>
    </AuthShell>
  );
}
