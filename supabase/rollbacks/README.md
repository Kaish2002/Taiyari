# Rollback scripts

Manual rollback scripts live here, **outside** `supabase/migrations/`, so that
`supabase db push` / `supabase migration up` can never apply them by accident.

Run one only when deliberately rolling back, from the Supabase SQL editor.
