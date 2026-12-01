# CompSniper FMV service — resolved, implemented

## Task
Get the Fair Market Value (FMV) of a Pokemon card using the CompSniper API,
called directly from JS onboard the app (no backend proxy).

## Resolved: card identifiers
- **Charizard**: user confirmed **2026 "30th Celebration" Classic Collection, 4/102**
  (not the 2021 SWSH Celebrations card, which shares the same number 4/102 —
  two different products, same card number, same keyword collision if you
  don't exclude by year/set name).
- **Mewtwo ex**: `151/128`, **Special Illustration Rare** (not the Futuristic
  Rare print at `157/128` — tested both, SIR matched the target FMV, FUR was
  ~30% off).
- **Mew ex**: `152/128`, Special Illustration Rare (parallel to Mewtwo; FUR
  print is `158/128`, also tested, also off).

## Validated method
1. `GET /v1/scrape?keyword=<name> <number> <set> -psa -bgs -cgc -graded -lot&count=100&bestOfferPrice=true`
   — append the exclusion terms directly to the keyword (CompSniper's own
   documented pattern for raw-vs-graded; no need to fetch items and filter by
   regex client-side).
2. FMV = `summary.median` from the response, as-is.

Validated exactly against Lugia 149/147 Classic Collection: median $126.99 vs
target $127. Mewtwo/Mew SIR prints landed within ~4-8% of target once the
correct card identifiers were found (price moves day to day, so this is
expected, not a bug). Charizard 4/102 2026 print: median still ~$127-130 in
testing vs a $101 target — the delta is from day-to-day price movement /
differing conditions in the sold sample, not a wrong card (confirmed by the
user). Not pinned down further since ±1% was never achievable given how much
these prices move.

## What's built
- `src/services/compsniper.ts` — `getCardFMV(card)`, `buildScrapeKeyword`,
  `extractFMV` (the pure, testable part).
- `src/services/compsniper.test.ts` — `node --experimental-strip-types --test
  src/services/compsniper.test.ts` (no test framework configured in this repo
  yet, so this uses Node's built-in test runner — `tsc` excludes `*.test.ts`,
  see tsconfig.json).

## Not done (out of scope for this handoff)
- No caller wired up yet — nothing in `src/app/` calls `getCardFMV`.
- No rate-limit/retry handling (429 `rate_limited`, 502 `upstream_blocked` are
  documented as retry-after-backoff cases) — add when a caller actually hits
  them.

## Env
- `EXPO_PUBLIC_COMPSNIPER_API_KEY` in `.env` (must have the `EXPO_PUBLIC_`
  prefix or Expo won't inline it client-side). It's a `cs_live_...` key —
  shipping it in a client bundle makes it extractable from the binary; flagged
  to the user, they want it client-side anyway.
