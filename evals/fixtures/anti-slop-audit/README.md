# lingo-api

Hosted translation API for organisations. Each organisation has members with one or more roles (`owner`, `editor`, `viewer`), a monthly character quota per role, optional prepaid credit packs, and a per-model price list. Usage is stored per request and reported to organisation owners in piastres.

- `src/` Node service (Express-style handlers).
- `db/schema.sql` Postgres schema, row-level security and triggers.
- `docs/adr/` decisions.
