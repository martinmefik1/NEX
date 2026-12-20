alter table public.nex_pair_requests
  add column if not exists pc_public_key jsonb,
  add column if not exists sealed_session jsonb;
-- This service-only table remains protected by existing RLS and grants.
