import type { ReactNode } from "react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="relative h-56 overflow-hidden bg-brand-navy">
        <div className="absolute -top-20 -right-16 h-64 w-64 rounded-full bg-primary/30 blur-3xl" />
        <div className="absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative z-10 flex h-full flex-col justify-end px-6 pb-8 text-white">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-white/70">{subtitle}</p>
        </div>
      </div>
      <div className="-mt-6 rounded-t-3xl bg-card px-6 pt-8 pb-12">{children}</div>
    </div>
  );
}

export function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-foreground">{label}</span>
      <input
        {...props}
        className="w-full rounded-xl border border-border bg-input/40 px-4 py-3 text-sm outline-none transition focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );
}
