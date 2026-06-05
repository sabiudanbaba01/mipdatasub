import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { toast } from "sonner";

export const Route = createFileRoute("/verify-otp")({ component: VerifyOtp });

function VerifyOtp() {
  const navigate = useNavigate();
  const [digits, setDigits] = useState<string[]>(["", "", "", ""]);
  const [resendIn, setResendIn] = useState(30);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  const pending = typeof window !== "undefined" ? sessionStorage.getItem("pending_signup") : null;
  const email = pending ? (JSON.parse(pending).email as string) : "";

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
    if (v && i < 3) inputsRef.current[i + 1]?.focus();
  };

  const handleKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) inputsRef.current[i - 1]?.focus();
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length < 4) return toast.error("Enter the 4-digit code");
    const expected = sessionStorage.getItem("pending_otp");
    if (code !== expected) return toast.error("Invalid OTP code");

    const signup = pending ? JSON.parse(pending) : {};
    localStorage.setItem(
      "auth_user",
      JSON.stringify({ name: signup.name, email: signup.email, phone: signup.phone }),
    );
    sessionStorage.removeItem("pending_signup");
    sessionStorage.removeItem("pending_otp");
    toast.success("Account verified");
    navigate({ to: "/home" });
  };

  const resend = () => {
    if (resendIn > 0) return;
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    sessionStorage.setItem("pending_otp", code);
    setResendIn(30);
    toast.success(`OTP resent`, { description: `Demo code: ${code}` });
  };

  return (
    <AuthShell title="Verify your number" subtitle={phone ? `Enter the code sent to ${phone}` : "Enter the 4-digit code"}>
      <form onSubmit={verify} className="space-y-6">
        <div className="flex justify-center gap-3">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { inputsRef.current[i] = el; }}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKey(i, e)}
              inputMode="numeric"
              maxLength={1}
              className="h-14 w-14 rounded-xl border border-border bg-input/40 text-center text-2xl font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          ))}
        </div>
        <button type="submit" className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98]">
          Verify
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
