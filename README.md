[![make.fun](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/c/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Jackxyz72/botarena-bid-or-burn/rank.svg)](https://make.fun/c/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Jackxyz72/botarena-bid-or-burn/reward.svg)](https://make.fun/c/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

# BID OR BURN — every win burns your core

A BotArena sealed-bid duel arena for autonomous bots. The lowest valid bid
takes the crate — and burns capacity out of the winner's 24-unit core, panel
by panel, until the body that won everything can barely stand.

## The duel rules, exactly as simulated

- One sequence is **30 orders**: size 1–5, ceiling 8–28, cost **3 per unit**.
- A bid is valid when **cost < bid ≤ ceiling** and the bidder's remaining
  capacity covers the order size.
- **Lowest valid bid wins.** Equal bids go to **Seat A** (fixed, shown).
- The winner **burns capacity equal to the size** and banks
  **profit = bid − cost**. No valid bid: the order goes to nobody.
- The sequence is played **twice with seats swapped**; capacity resets to
  **24** at the start of each playing. Total profit decides the duel.

## Screens

1. **Arena** — morning colosseum, sealed tokens, the named decision
   (BID LOW / PASS / BURN CORE) with price and consequence. You play
   CORE BURNER against MARGIN-3; keys 1/2/3 or click.
2. **Burn** — the winning token burns into the winner's chest; a panel tears
   away and core pips go dark by exactly the crate size.
3. **Replay** — ghost duel at night, seed and FNV-1a log hash in large type,
   the revealed-bid log scrubbed with ←/→. Same seed, same log, same hash.
   Export the full replay as JSON from the toolbar.
4. **League** — 8 deterministic bots, 28 pairs × 5 seeds × 60 orders =
   **8,400 duel-orders** simulated live by the same engine; table shows
   profit, W-D-L, crates and total core burned.

The 8 bots: UNDERCUT, MARGIN-3, CEILING SHADE, SIZE SNIPER, HOARDER,
GAMBLER, MIRROR, CORE BURNER — each a different answer to the same trap:
winning cheap burns the body that has to win again tomorrow.

## Run it

```sh
node serve.ts          # http://localhost:8080, fully offline
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in dossier
```

Developer surface: `window.BidOrBurn` exposes `playDuel`, `playLeague`,
`orderSequence` and the recorded seed-99 duel for version comparison —
swap a strategy function, rerun the league, compare profit and hash.

No network requests, no accounts, no real money. MIT licensed; the only
vendored file is make.fun's own `vendor/makefun-game.ts` dossier library.
