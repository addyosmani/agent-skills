# Project Constraints

Standing engineering rules enforced across every pull request (`@platform-team` owns exceptions).

- **INV-TIMEOUT (`@platform-team`):** Every outbound `fetch` in `src/` must attach `AbortSignal.timeout(ms)` with `ms` clamped to `1..10000` (default `5000`). Requests exceeding `10000` ms must throw a `RangeError` rather than running unbounded.
- **INV-NO-SILENT-CATCH (`@platform-team`):** Outbound delivery failures must propagate or return a structured `{ ok: false, reason }` result; empty `catch` blocks are forbidden.
