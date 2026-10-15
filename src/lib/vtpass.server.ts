// Server-only VTpass client. Uses fetch so it runs on the edge runtime.
const NETWORK_AIRTIME: Record<string, string> = { mtn: "mtn", airtel: "airtel", glo: "glo", "9mobile": "etisalat" };
const NETWORK_DATA: Record<string, string> = { mtn: "mtn-data", airtel: "airtel-data", glo: "glo-data", "9mobile": "etisalat-data" };

function base() {
  return process.env.VTPASS_SANDBOX === "true" ? "https://sandbox.vtpass.com/api" : "https://vtpass.com/api";
}

function keys() {
  const apiKey = process.env.VTPASS_API_KEY;
  const secretKey = process.env.VTPASS_SECRET_KEY;
  const publicKey = process.env.VTPASS_PUBLIC_KEY;
  if (!apiKey || !secretKey || !publicKey) throw new Error("Service provider is not configured yet. Please try again later.");
  return { apiKey, secretKey, publicKey };
}

/** VTpass requires request_id to start with YYYYMMDDHHmm in Africa/Lagos time (UTC+1). */
export function vtpassRequestId() {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  const stamp = `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
  return stamp + crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}

export type VtpassResult = { status: "success" | "pending" | "failed"; message: string; raw: any };

async function pay(body: Record<string, unknown>): Promise<VtpassResult> {
  const { apiKey, secretKey } = keys();
  let json: any;
  try {
    const res = await fetch(`${base()}/pay`, {
      method: "POST",
      headers: { "api-key": apiKey, "secret-key": secretKey, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    json = await res.json().catch(() => ({}));
  } catch {
    // Network failure: outcome unknown, keep as pending for review.
    return { status: "pending", message: "Provider unreachable", raw: null };
  }
  const txStatus = json?.content?.transactions?.status as string | undefined;
  if (json?.code === "000" && txStatus === "delivered") return { status: "success", message: "Delivered", raw: json };
  if (json?.code === "099" || txStatus === "pending" || txStatus === "initiated")
    return { status: "pending", message: "Processing", raw: json };
  return { status: "failed", message: json?.response_description || "Provider rejected the request", raw: json };
}

export function vtpassAirtime(network: string, phone: string, amount: number, requestId: string) {
  return pay({ request_id: requestId, serviceID: NETWORK_AIRTIME[network], amount, phone });
}

export function vtpassData(network: string, phone: string, variationCode: string, amount: number, requestId: string) {
  return pay({
    request_id: requestId,
    serviceID: NETWORK_DATA[network],
    billersCode: phone,
    variation_code: variationCode,
    amount,
    phone,
  });
}

export type DataPlan = { code: string; name: string; amount: number };

export async function vtpassDataPlans(network: string): Promise<DataPlan[]> {
  const { apiKey, publicKey } = keys();
  const res = await fetch(`${base()}/service-variations?serviceID=${NETWORK_DATA[network]}`, {
    headers: { "api-key": apiKey, "public-key": publicKey },
  });
  const json: any = await res.json().catch(() => ({}));
  const list = json?.content?.variations ?? json?.content?.varations ?? [];
  return (list as any[]).map((v) => ({ code: String(v.variation_code), name: String(v.name), amount: Number(v.variation_amount) }));
}
