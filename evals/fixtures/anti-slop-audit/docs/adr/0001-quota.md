# ADR 0001: Monthly character quota

Status: Accepted

The translate handler reads the caller's usage for the month, compares it with the role's quota from the organisation plan, calls the provider, then records usage.

## Not built yet

- Reservation: concurrent requests from one user can each pass the check and together overspend the quota. Tracked in issue #12.
