
REVOKE EXECUTE ON FUNCTION public.wallet_transfer(uuid, uuid, numeric, text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.wallet_debit(uuid, numeric, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.wallet_credit(uuid, numeric, text, text, jsonb) FROM PUBLIC, anon, authenticated;
