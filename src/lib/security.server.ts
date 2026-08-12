import { scryptSync, timingSafeEqual } from "crypto";

export function verifyPinHash(pin: string, stored: string) {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const got = scryptSync(pin, salt, 32);
  const exp = Buffer.from(expected, "hex");
  return got.length === exp.length && timingSafeEqual(got, exp);
}

/** Throws if the user has no PIN set or the PIN is wrong. */
export async function verifyUserPin(supabase: any, userId: string, pin: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("pin_hash")
    .eq("id", userId)
    .single();
  if (error) throw new Error(error.message);
  if (!data?.pin_hash) throw new Error("Set your transaction PIN in Profile first");
  if (!verifyPinHash(pin, data.pin_hash)) throw new Error("Incorrect transaction PIN");
}
