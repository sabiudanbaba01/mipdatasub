
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS wallet_balance numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS pin_hash text;

-- Atomic transfer between two users; runs as definer so RLS doesn't block cross-user updates.
CREATE OR REPLACE FUNCTION public.wallet_transfer(
  _from uuid,
  _to uuid,
  _amount numeric,
  _ref text,
  _note text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bal numeric;
  tx_out uuid;
  tx_in uuid;
BEGIN
  IF _amount <= 0 THEN RAISE EXCEPTION 'Amount must be positive'; END IF;
  IF _from = _to THEN RAISE EXCEPTION 'Cannot transfer to yourself'; END IF;

  SELECT wallet_balance INTO bal FROM public.profiles WHERE id = _from FOR UPDATE;
  IF bal IS NULL THEN RAISE EXCEPTION 'Sender not found'; END IF;
  IF bal < _amount THEN RAISE EXCEPTION 'Insufficient balance'; END IF;

  PERFORM 1 FROM public.profiles WHERE id = _to FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Recipient not found'; END IF;

  UPDATE public.profiles SET wallet_balance = wallet_balance - _amount WHERE id = _from;
  UPDATE public.profiles SET wallet_balance = wallet_balance + _amount WHERE id = _to;

  INSERT INTO public.transactions(user_id, type, amount, status, reference, meta)
    VALUES (_from, 'transfer_out', _amount, 'success', _ref, jsonb_build_object('to', _to, 'note', _note))
    RETURNING id INTO tx_out;
  INSERT INTO public.transactions(user_id, type, amount, status, reference, meta)
    VALUES (_to, 'transfer_in', _amount, 'success', _ref || '-in', jsonb_build_object('from', _from, 'note', _note))
    RETURNING id INTO tx_in;

  RETURN jsonb_build_object('out', tx_out, 'in', tx_in);
END;
$$;

REVOKE ALL ON FUNCTION public.wallet_transfer(uuid, uuid, numeric, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.wallet_transfer(uuid, uuid, numeric, text, text) TO service_role;

-- Debit wallet for a service purchase (airtime/data/etc), creates transaction
CREATE OR REPLACE FUNCTION public.wallet_debit(
  _user uuid,
  _amount numeric,
  _type text,
  _ref text,
  _meta jsonb
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bal numeric;
  tx uuid;
BEGIN
  IF _amount <= 0 THEN RAISE EXCEPTION 'Amount must be positive'; END IF;
  SELECT wallet_balance INTO bal FROM public.profiles WHERE id = _user FOR UPDATE;
  IF bal IS NULL THEN RAISE EXCEPTION 'User not found'; END IF;
  IF bal < _amount THEN RAISE EXCEPTION 'Insufficient balance'; END IF;
  UPDATE public.profiles SET wallet_balance = wallet_balance - _amount WHERE id = _user;
  INSERT INTO public.transactions(user_id, type, amount, status, reference, meta)
    VALUES (_user, _type, _amount, 'success', _ref, COALESCE(_meta, '{}'::jsonb))
    RETURNING id INTO tx;
  RETURN tx;
END;
$$;

REVOKE ALL ON FUNCTION public.wallet_debit(uuid, numeric, text, text, jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.wallet_debit(uuid, numeric, text, text, jsonb) TO service_role;

-- Credit wallet (e.g. demo fund)
CREATE OR REPLACE FUNCTION public.wallet_credit(
  _user uuid,
  _amount numeric,
  _type text,
  _ref text,
  _meta jsonb
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE tx uuid;
BEGIN
  IF _amount <= 0 THEN RAISE EXCEPTION 'Amount must be positive'; END IF;
  UPDATE public.profiles SET wallet_balance = wallet_balance + _amount WHERE id = _user;
  INSERT INTO public.transactions(user_id, type, amount, status, reference, meta)
    VALUES (_user, _type, _amount, 'success', _ref, COALESCE(_meta, '{}'::jsonb))
    RETURNING id INTO tx;
  RETURN tx;
END;
$$;

REVOKE ALL ON FUNCTION public.wallet_credit(uuid, numeric, text, text, jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.wallet_credit(uuid, numeric, text, text, jsonb) TO service_role;
