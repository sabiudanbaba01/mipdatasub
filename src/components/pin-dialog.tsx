import { useEffect, useState } from "react";
import { X } from "lucide-react";

export function PinDialog({
  open,
  title = "Enter Transaction PIN",
  description,
  onCancel,
  onConfirm,
  loading,
}: {
  open: boolean;
  title?: string;
  description?: string;
  onCancel: () => void;
  onConfirm: (pin: string) => void;
  loading?: boolean;
}) {
  const [pin, setPin] = useState("");
  useEffect(() => { if (!open) setPin(""); }, [open]);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-[480px] rounded-t-3xl bg-card p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onCancel} className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}

        <div className="mx-auto mt-6 flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`h-4 w-4 rounded-full border-2 ${pin.length > i ? "border-primary bg-primary" : "border-border"}`} />
          ))}
        </div>

        <input
          autoFocus
          inputMode="numeric"
          maxLength={4}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
          className="mt-4 w-full rounded-xl border border-border bg-background px-4 py-3 text-center text-lg tracking-[0.6em] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          placeholder="••••"
        />

        <button
          disabled={loading || pin.length !== 4}
          onClick={() => onConfirm(pin)}
          className="mt-5 w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? "Processing…" : "Confirm"}
        </button>
      </div>
    </div>
  );
}
