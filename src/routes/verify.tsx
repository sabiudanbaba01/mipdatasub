import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, IdCard, Phone, UserSearch } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { PinDialog } from "@/components/pin-dialog";
import { getMyWallet } from "@/lib/wallet.functions";
import { verifyByNin, verifyByPhone, verifyByDemographic, VERIFY_FEES } from "@/lib/verify.functions";

export const Route = createFileRoute("/verify")({
  head: () => ({
    meta: [
      { title: "Verify Identity (NIN) — MIPDATASUB" },
      { name: "description", content: "Verify a NIN, look up the NIN linked to a phone number, or search by bio-data — instantly from your MIPDATASUB wallet." },
      { property: "og:title", content: "Verify Identity (NIN) — MIPDATASUB" },
      { property: "og:description", content: "Instant NIN, phone and demographic identity verification funded by your wallet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VerifyPage,
});

type Tab = "nin" | "phone" | "demo";

const tabs: { id: Tab; label: string; icon: typeof IdCard }[] = [
  { id: "nin", label: "NIN", icon: IdCard },
  { id: "phone", label: "Phone", icon: Phone },
  { id: "demo", label: "Bio-data", icon: UserSearch },
];

const field =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

function VerifyPage() {
  const [tab, setTab] = useState<Tab>("nin");
  const [nin, setNin] = useState("");
  const [phone, setPhone] = useState("");
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [gender, setGender] = useState<"m" | "f">("m");
  const [dob, setDob] = useState("");
  const [premium, setPremium] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ identity: Record<string, any> | null; reportID: string | null } | null>(null);

  const walletFn = useServerFn(getMyWallet);
  const ninFn = useServerFn(verifyByNin);
  const phoneFn = useServerFn(verifyByPhone);
  const demoFn = useServerFn(verifyByDemographic);
  const { data: wallet, refetch } = useQuery({ queryKey: ["wallet"], queryFn: () => walletFn() });

  const fee = VERIFY_FEES[tab];
  const valid =
    tab === "nin"
      ? /^\d{11}$/.test(nin)
      : tab === "phone"
        ? /^\d{11}$/.test(phone)
        : firstname.trim().length > 1 && lastname.trim().length > 1 && /^\d{2}-\d{2}-\d{4}$/.test(dob);

  const confirm = async (pin: string) => {
    setBusy(true);
    try {
      const res =
        tab === "nin"
          ? await ninFn({ data: { number: nin, premium, pin } })
          : tab === "phone"
            ? await phoneFn({ data: { number: phone, premium, pin } })
            : await demoFn({ data: { firstname, lastname, gender, dob, premium, pin } });
      setResult({ identity: res.identity, reportID: res.reportID });
      setPinOpen(false);
      refetch();
      toast.success(res.message || "Verified successfully");
    } catch (e: any) {
      toast.error(e?.message || "Verification failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <PageHeader title="Verify Identity" />
      <div className="px-5 pt-5">
        <div className="relative overflow-hidden rounded-2xl bg-brand-navy p-5 text-white">
          <div className="absolute -right-4 -top-4 h-32 w-32 rounded-full bg-primary/30 blur-2xl" />
          <div className="relative flex items-end justify-between">
            <div>
              <p className="text-xs text-white/70">Wallet Balance</p>
              <p className="mt-1 text-2xl font-bold">₦{(wallet?.balance ?? 0).toLocaleString()}</p>
            </div>
            <p className="text-xs text-white/70">Fee ₦{fee.toLocaleString()}</p>
          </div>
        </div>

        <div className="mt-5 flex gap-2 rounded-2xl bg-muted p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => { setTab(t.id); setResult(null); }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${
                tab === t.id ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {tab === "nin" && (
            <input
              inputMode="numeric"
              maxLength={11}
              placeholder="11-digit NIN"
              value={nin}
              onChange={(e) => setNin(e.target.value.replace(/\D/g, "").slice(0, 11))}
              className={field}
            />
          )}
          {tab === "phone" && (
            <input
              inputMode="numeric"
              maxLength={11}
              placeholder="11-digit phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))}
              className={field}
            />
          )}
          {tab === "demo" && (
            <>
              <input placeholder="First name" value={firstname} onChange={(e) => setFirstname(e.target.value)} className={field} />
              <input placeholder="Surname" value={lastname} onChange={(e) => setLastname(e.target.value)} className={field} />
              <div className="flex gap-3">
                <select value={gender} onChange={(e) => setGender(e.target.value as "m" | "f")} className={field}>
                  <option value="m">Male</option>
                  <option value="f">Female</option>
                </select>
                <input
                  placeholder="DD-MM-YYYY"
                  value={dob}
                  onChange={(e) => setDob(e.target.value.replace(/[^\d-]/g, "").slice(0, 10))}
                  className={field}
                />
              </div>
            </>
          )}

          <label className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm">
            <span>Premium lookup <span className="text-muted-foreground">(more complete record)</span></span>
            <input type="checkbox" checked={premium} onChange={(e) => setPremium(e.target.checked)} className="h-4 w-4 accent-primary" />
          </label>

          <button
            disabled={!valid}
            onClick={() => setPinOpen(true)}
            className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98] disabled:opacity-50"
          >
            Verify — ₦{fee.toLocaleString()}
          </button>
        </div>

        {result && (
          <div className="mt-6 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <BadgeCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="text-sm font-bold">Verification result</h2>
            </div>
            {result.identity?.photo && (
              <img
                src={result.identity.photo}
                alt="Verified identity passport photograph"
                className="mt-4 h-24 w-24 rounded-xl object-cover"
                loading="lazy"
              />
            )}
            <dl className="mt-4 space-y-2 text-sm">
              {Object.entries(result.identity ?? {})
                .filter(([k, v]) => !["photo", "hasPhoto"].includes(k) && typeof v !== "object" && v !== null && v !== "")
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-border/60 pb-2">
                    <dt className="capitalize text-muted-foreground">{k.replace(/_/g, " ")}</dt>
                    <dd className="text-right font-medium">{String(v)}</dd>
                  </div>
                ))}
            </dl>
            {result.reportID && <p className="mt-3 text-xs text-muted-foreground">Report ID: {result.reportID}</p>}
          </div>
        )}
      </div>

      <PinDialog
        open={pinOpen}
        description={`Confirm ₦${fee.toLocaleString()} verification fee`}
        loading={busy}
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
      />
    </AppShell>
  );
}
