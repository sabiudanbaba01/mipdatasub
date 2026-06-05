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
        <img src={logo} alt="MIPDATASUB" className="h-24 w-24 rounded-3xl shadow-2xl shadow-primary/40" />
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
