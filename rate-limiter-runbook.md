# Runbook: In-memory per-client state in the edge gateway

(Sample guideline written for testing Traceline - not a record of a real past incident.)

## Principles
- Any map keyed by client identity (ip, api key, session) must have a bounded size. Clients you will never see again must not stay in memory.
- A token bucket that has been idle long enough to refill completely behaves exactly like a brand-new bucket, so it is safe to forget it.
- Track the size of every per-client map as a metric and alert when it grows without a matching rise in legitimate users.

## Verification checklist
1. Create many unique keys, advance the clock past the refill window, and confirm the tracked key count falls back to near zero.
2. Confirm a client that is still being rate limited stays limited after cleanup runs.
