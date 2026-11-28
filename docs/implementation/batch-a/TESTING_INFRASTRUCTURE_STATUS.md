# Batch A — Testing Infrastructure Status

**Date:** 2026-11-29  
**Branch:** `fix/batch-a-emergency-security`

## 1. Local PostgreSQL / Supabase CLI Environment

| Tool | Status | Path / Notes |
| --- | --- | --- |
| Supabase CLI | Installed (`2.117.0`) | `/opt/homebrew/bin/supabase` |
| `supabase/config.toml` | **Missing** | Project has not been initialized with `supabase init` |
| Docker / Podman / Colima / OrbStack | **Missing** | `docker not found` (`DOCKER_RUNNING=false`) |
| Local PostgreSQL (`postgres`, `psql`, `initdb`, `pg_ctl`) | **Missing** | Not installed on host |
| Available Disk Space | **2.0 GiB free** | `200Gi / 228Gi` used (100% capacity on `/System/Volumes/Data`) |
| Environment Files | Present | `.env.example` and `.env.local` exist (secrets not exposed) |

**Impact:** `supabase start` cannot run locally without Docker Desktop (or OrbStack/Colima) and sufficient free disk space. No local PostgreSQL instance is available for running migrations `2026112901`–`2026112905` or the 14 real PostgreSQL authorization tests.

## 2. Remote Supabase Projects

| Role | Project ID | Name | Region | Postgres | Status |
| --- | --- | --- | --- | --- | --- |
| Production (DO NOT MUTATE) | `fgeynvegdligvuqwprks` | `taiyari` | `ap-northeast-1` | `17.6.1.166` | `ACTIVE_HEALTHY` |
| Existing Inactive Project | `rauydmmkezymesblrojo` | `Kaish2002's Project` | `ap-northeast-2` | `17.6.1.155` | `INACTIVE` |

### Assessment of `rauydmmkezymesblrojo`
- **Organization:** `yipubohrsigoaxywsebp` (`Kaish2002`), plan `free` (`tier_free`).
- **Billing / Charges:** Under Supabase Free tier, an organization may run up to 2 active free-tier projects at \$0/month. Currently only 1 project (`fgeynvegdligvuqwprks`) is active, so restoring a paused free-tier project normally incurs **\$0** unless the organization upgrades to Pro or exceeds free-tier quotas.
- **Why it was NOT restored automatically:**
  1. Its name (`Kaish2002's Project`), region (`ap-northeast-2`), and Postgres patch (`17.6.1.155` vs production `17.6.1.166`) differ from `taiyari` (`ap-northeast-1`), and its schema parity with TaiyariBook is unverified.
  2. Restoring or repurposing an inactive project without explicit owner confirmation risks altering unrelated historical data.

## 3. Manual Steps Required to Unblock Isolated DB Testing

Choose **one** of the following paths:

### Path 1 — Restore or Create a Remote Supabase Staging Project
1. Open the Supabase Dashboard for organization `Kaish2002` (`yipubohrsigoaxywsebp`).
2. Either **Restore** project `rauydmmkezymesblrojo` (after confirming it contains no unrelated data you need to preserve) OR click **New Project** (Free tier, `ap-northeast-1`) to create a clean staging project.
3. Apply the baseline schema migrations from `supabase/migrations/` (excluding `supabase/recovery/`) to the staging project.
4. Confirm the target project ref is **not** `fgeynvegdligvuqwprks`, then apply `2026112901`–`2026112905` and run the 14 PostgreSQL authorization tests.

### Path 2 — Local Ephemeral Supabase Stack (Zero Cloud Changes)
1. Install Docker Desktop on macOS and start the Docker daemon.
2. Run `supabase start` in `/Users/altaf/Documents/amu/Taiyarii`.
3. Run `supabase db reset` to apply all migrations in `supabase/migrations/` cleanly and execute the 14 PostgreSQL authorization tests against `localhost:54322`.
