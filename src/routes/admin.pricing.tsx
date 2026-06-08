import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { listPrices, upsertPrice, deletePrice } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/pricing")({ component: PricingPage });

type Price = {
  id?: string;
  service: "data" | "airtime" | "cable" | "electricity";
  network: string | null;
  name: string;
  code: string | null;
  cost: number;
  price: number;
  active: boolean;
};

const SERVICES = ["data", "airtime", "cable", "electricity"] as const;
const EMPTY: Price = { service: "data", network: "", name: "", code: "", cost: 0, price: 0, active: true };

function PricingPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "prices"], queryFn: () => listPrices() });
  const [tab, setTab] = useState<typeof SERVICES[number]>("data");
  const [editing, setEditing] = useState<Price | null>(null);

  const filtered = useMemo(() => (data ?? []).filter((p: any) => p.service === tab), [data, tab]);

  const saveMut = useMutation({
    mutationFn: (v: Price) => upsertPrice({ data: { ...v, network: v.network || null, code: v.code || null } as any }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "prices"] }); toast.success("Saved"); setEditing(null); },
    onError: (e: any) => toast.error(e.message),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => deletePrice({ data: { id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "prices"] }); toast.success("Deleted"); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">Service pricing</h2>
        <button
          onClick={() => setEditing({ ...EMPTY, service: tab })}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> New plan
        </button>
      </div>

      <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
        {SERVICES.map(s => (
          <button
            key={s}
            onClick={() => setTab(s)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium capitalize transition ${tab === s ? "bg-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Network</th>
                <th className="px-4 py-3 text-left">Plan</th>
                <th className="px-4 py-3 text-left">Code</th>
                <th className="px-4 py-3 text-right">Cost</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Margin</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-400">Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-400">No {tab} plans yet.</td></tr>
              ) : filtered.map((p: any) => (
                <tr key={p.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3">{p.network || "—"}</td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.code || "—"}</td>
                  <td className="px-4 py-3 text-right">₦{Number(p.cost).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-semibold">₦{Number(p.price).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-emerald-600">₦{(Number(p.price) - Number(p.cost)).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${p.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {p.active ? "active" : "disabled"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => setEditing(p)} className="rounded-md border border-slate-200 p-1.5 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={() => { if (confirm("Delete plan?")) delMut.mutate(p.id); }} className="rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && <PriceModal initial={editing} onClose={() => setEditing(null)} onSave={(v) => saveMut.mutate(v)} saving={saveMut.isPending} />}
    </div>
  );
}

function PriceModal({ initial, onClose, onSave, saving }: { initial: Price; onClose: () => void; onSave: (v: Price) => void; saving: boolean }) {
  const [form, setForm] = useState<Price>(initial);
  const set = <K extends keyof Price>(k: K, v: Price[K]) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{initial.id ? "Edit plan" : "New plan"}</h3>
          <button onClick={onClose}><X className="h-5 w-5 text-slate-400" /></button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim()) return toast.error("Name required");
            onSave(form);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Service">
              <select value={form.service} onChange={(e) => set("service", e.target.value as any)} className="input">
                {SERVICES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Network">
              <input value={form.network ?? ""} onChange={(e) => set("network", e.target.value)} className="input" placeholder="MTN, DSTV…" />
            </Field>
          </div>
          <Field label="Plan name"><input value={form.name} onChange={(e) => set("name", e.target.value)} className="input" /></Field>
          <Field label="Code (optional)"><input value={form.code ?? ""} onChange={(e) => set("code", e.target.value)} className="input" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cost (₦)"><input type="number" min={0} step="0.01" value={form.cost} onChange={(e) => set("cost", Number(e.target.value))} className="input" /></Field>
            <Field label="Price (₦)"><input type="number" min={0} step="0.01" value={form.price} onChange={(e) => set("price", Number(e.target.value))} className="input" /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} />
            Active
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">{saving ? "Saving…" : "Save"}</button>
          </div>
        </form>
        <style>{`.input{width:100%;border:1px solid #e2e8f0;border-radius:0.5rem;padding:0.5rem 0.75rem;font-size:0.875rem;outline:none;background:white}.input:focus{border-color:hsl(var(--primary));box-shadow:0 0 0 2px hsl(var(--primary)/.2)}`}</style>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      {children}
    </label>
  );
}
