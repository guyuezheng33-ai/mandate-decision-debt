# P2 HIT · date gate (prepared, not faked)

Status as of **2026-11-28**: the P2 "hit" assertion is prepared and **honestly FAILs** today.
It cannot pass before the date gate opens. No threshold or timestamp was altered to force a hit.

## Trigger condition (all must hold)

1. `MDEMO-2` server-side `editedAt = 2026-11-23T09:16:22.636Z` (verified live, D1).
2. `profiles.js` `driftDays = 14` for software/launch (unchanged; verified 14/14/30 this round).
3. Therefore the earliest possible P2 hit date is **2026-12-07** (`2026-11-23 + 14 days`).
4. A P2 hit also requires `MOBL-57` to receive a **non-review update** that advances `asOf`
   past the edited record, so the gap `lastEdit − workStart` is measurable and unconfirmed.

## Command (run on/after 2026-12-07, after a real MOBL-57 update)

```bash
P2_ASSERT=hit node scripts/real-audit.js
```

Acceptance when the gate opens: ≥1 P2 hit whose `decidedAt` equals the record's real
server-side `editedAt` (not a fabricated date).

## This round's real output (2026-11-28, gate not open)

```
P2_ASSERT failed: no P2 hit (drift must be >= threshold days old and unconfirmed)
exit=1
```

## Anti-fake rule (hard)

Changing `driftDays`, hand-editing `asOf`, or editing `editedAt` to manufacture a hit is an
immediate FAIL and must be rolled back. The `judged` mode (`P2_ASSERT=judged`) already passes
today and proves `decidedAt` is the real `editedAt`; `hit` is a separate, date-gated assertion.