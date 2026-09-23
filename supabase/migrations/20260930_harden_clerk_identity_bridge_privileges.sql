-- Migration: 20260930_harden_clerk_identity_bridge_privileges.sql
-- Description: Restrict execute privileges on public.current_user_profile_id() to authenticated and service_role.
-- Phase: 3A Hardening (Principle of Least Privilege)
-- Safety: Additive hardening; removes PUBLIC and anon execution surface.

-- 1. Revoke default and explicit execution permissions from PUBLIC and anon
REVOKE EXECUTE ON FUNCTION public.current_user_profile_id() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.current_user_profile_id() FROM anon;

-- 2. Explicitly grant execution permissions strictly to authenticated users and service_role
GRANT EXECUTE ON FUNCTION public.current_user_profile_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_profile_id() TO service_role;
