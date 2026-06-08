import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { listTransactions, updateTransactionStatus } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/transactions")({ component: TxPage });

const fmtNaira = (n: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(n);

const STATUS = ["", "pending", "success", "failed", "refunded"];
const TYPES = ["", "data", "airtime", "cable", "electricity", "wallet"];

function TxPage() {
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "tx", status, type, debounced],
    queryFn: () => listTransactions({ data: { status: status || undefined, type: type || undefined, search: debounced || undefined } }),
  });

  const mut = useMutation({
    mutationFn: (v: { id: string; status: "success" | "failed" | "refunded" | "pending" }) => updateTransactionStatus({ data: v }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "tx"] }); toast.success("Updated"); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">Transactions</h2>
        <div className="flex flex-wrap gap-2">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
            {STATUS.map(s => <option key={s} value={s}>{s ? s : "All status"}</option>)}
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
            {TYPES.map(s => <option key={s} value={s}>{s ? s : "All types"}</option>)}
          </select>
          <form onSubmit={(e) => { e.preventDefault(); setDebounced(search); }} className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Reference…"
              className="w-48 rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </form>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Reference</th>
                <th className="px-4 py-3 text-left">User</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">Loading…</td></tr>
              ) : (data ?? []).length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">No transactions.</td></tr>
              ) : (data ?? []).map((t: any) => (
                <tr key={t.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-mono text-xs">{t.reference.slice(0, 12)}…</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{t.user?.full_name || "—"}</div>
                    <div className="text-xs text-slate-500">{t.user?.email || ""}</div>
                  </td>
                  <td className="px-4 py-3 capitalize">{t.type}</td>
                  <td className="px-4 py-3 text-right font-semibold">{fmtNaira(Number(t.amount))}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      t.status === "success" ? "bg-emerald-100 text-emerald-700"
                      : t.status === "pending" ? "bg-amber-100 text-amber-700"
                      : t.status === "refunded" ? "bg-blue-100 text-blue-700"
                      : "bg-red-100 text-red-700"
                    }`}>{t.status}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(t.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {t.status !== "success" && (
                        <button onClick={() => mut.mutate({ id: t.id, status: "success" })} className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50">Approve</button>
                      )}
                      {t.status === "success" && (
                        <button onClick={() => mut.mutate({ id: t.id, status: "refunded" })} className="rounded-md bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700">Refund</button>
                      )}
                      {t.status === "pending" && (
                        <button onClick={() => mut.mutate({ id: t.id, status: "failed" })} className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700">Fail</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
