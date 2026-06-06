import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/verify-otp")({ component: VerifyOtp });

const OTP_LEN = 6;

function VerifyOtp() {
  const navigate = useNavigate();
  const [digits, setDigits] = useState<string[]>(Array(OTP_LEN).fill(""));
  const [resendIn, setResendIn] = useState(30);
  const [loading, setLoading] = useState(false);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  const pending = typeof window !== "undefined" ? sessionStorage.getItem("pending_signup") : null;
  const signup = pending ? JSON.parse(pending) : {};
  const email = (signup.email as string) || "";

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const handleChange = (i: number, val: string) => {
    const v = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (v && i < OTP_LEN - 1) inputsRef.current[i + 1]?.focus();
  };

  const handleKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) inputsRef.current[i - 1]?.focus();
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length < OTP_LEN) return toast.error(`Enter the ${OTP_LEN}-digit code`);
    if (!email) return toast.error("Missing email. Please sign up again.");

    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    setLoading(false);
    if (error) return toast.error(error.message);

    localStorage.setItem(
      "auth_user",
      JSON.stringify({ name: signup.name, email: signup.email, phone: signup.phone }),
    );
    localStorage.setItem(
      "saved_user",
      JSON.stringify({ name: signup.name, identifier: signup.email }),
    );
    sessionStorage.removeItem("pending_signup");
    toast.success("Account verified");
    navigate({ to: "/home" });
  };

  const resend = async () => {
    if (resendIn > 0 || !email) return;
    const { error } = await supabase.auth.resend({ type: "signup", email });
    if (error) return toast.error(error.message);
    setResendIn(30);
    toast.success("OTP resent");
  };

  return (
    <AuthShell title="Verify your email" subtitle={email ? `Enter the code sent to ${email}` : `Enter the ${OTP_LEN}-digit code`}>
      <form onSubmit={verify} className="space-y-6">
        <div className="flex justify-center gap-2">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { inputsRef.current[i] = el; }}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKey(i, e)}
              inputMode="numeric"
              maxLength={1}
              className="h-12 w-10 rounded-xl border border-border bg-input/40 text-center text-xl font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          ))}
        </div>
        <button type="submit" disabled={loading} className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98] disabled:opacity-60">
          {loading ? "Verifying..." : "Verify"}
        </button>
        <p className="text-center text-sm text-muted-foreground">
          Didn't get the code?{" "}
          <button type="button" onClick={resend} disabled={resendIn > 0} className="font-semibold text-primary disabled:opacity-50">
            {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend"}
          </button>
        </p>
      </form>
    </AuthShell>
  );
}
