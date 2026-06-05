import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import logo from "@/assets/logo.png";

export const Route = createFileRoute("/")({
  component: Splash,
});

function Splash() {
  const navigate = useNavigate();
  useEffect(() => {
    const isAuthed = typeof window !== "undefined" && localStorage.getItem("auth_user");
    const t = setTimeout(() => {
      navigate({ to: isAuthed ? "/home" : "/login" });
    }, 1800);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-navy text-white">
      <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-700">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-primary shadow-2xl shadow-primary/40">
          <svg viewBox="0 0 24 24" fill="none" className="h-10 w-10 text-white">
            <path d="M3 7l9-4 9 4-9 4-9-4z" fill="currentColor" opacity="0.9"/>
            <path d="M3 12l9 4 9-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <path d="M3 17l9 4 9-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>
          </svg>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">MIPDATASUB</h1>
        <p className="text-sm text-white/70">Airtime · Data · Bills</p>
      </div>
      <div className="absolute bottom-12 flex gap-1.5">
        <span className="h-2 w-2 animate-pulse rounded-full bg-white/80" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-white/60 [animation-delay:150ms]" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-white/40 [animation-delay:300ms]" />
      </div>
    </div>
  );
}
