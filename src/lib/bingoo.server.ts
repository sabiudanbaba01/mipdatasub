import process from "node:process";

const BASE = "https://bingoo.ng/api/v1";

export function getBingooKey() {
  const key = process.env["BINGOO_API_KEY"];
  if (!key) throw new Error("Verification service is not configured yet");
  return key;
}

export async function bingooRequest<T = any>(
  path: string,
  init?: { method?: "GET" | "POST"; body?: unknown },
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${getBingooKey()}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    ...(init?.body ? { body: JSON.stringify(init.body) } : {}),
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // non-JSON response
  }

  if (!res.ok) {
    const msg = json?.message || json?.error || `Provider error (${res.status})`;
    throw new Error(typeof msg === "string" ? msg : "Provider error");
  }
  if (json && (json.status === false || json.status === "failed" || json.status === "error")) {
    throw new Error(json.message || "Verification failed");
  }
  return json as T;
}

/** Strip large/base64 fields before storing or returning to the client. */
export function slimIdentity(data: Record<string, any> | null | undefined): Record<string, any> | null {
  if (!data) return null;
  const { photo, signature: _signature, ...rest } = data;
  return { ...rest, hasPhoto: !!photo, photo: typeof photo === "string" ? photo : null };
}
