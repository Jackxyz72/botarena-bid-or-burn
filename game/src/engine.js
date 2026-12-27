// BID OR BURN — sealed-bid duel engine. Pure, deterministic, no DOM.
// Rules: 30 orders (size 1-5, ceiling 8-28), cost 3/unit. A bid is valid when
// cost < bid <= ceiling and the bidder still holds capacity >= size.
// Lowest valid bid wins the crate; equal bids go to Seat A (fixed, shown).
// The winner burns capacity equal to size and banks profit = bid - cost.
// No valid bid: the order goes to nobody. The sequence is played twice with
// seats swapped and capacity reset to 24 at the start of each playing.

export const ORDERS_PER_SEQUENCE = 30;
export const START_CAPACITY = 24;
export const COST_PER_UNIT = 3;

// mulberry32: tiny seeded PRNG, identical in every browser and in Node.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function orderSequence(seed) {
  const rng = makeRng(seed * 2654435761);
  const orders = [];
  for (let i = 0; i < ORDERS_PER_SEQUENCE; i++) {
    const size = 1 + Math.floor(rng() * 5);
    const ceiling = 8 + Math.floor(rng() * 21);
    orders.push({ n: i + 1, size, ceiling, cost: COST_PER_UNIT * size });
  }
  return orders;
}

export function isValidBid(bid, order, capacity) {
  return Number.isInteger(bid) && bid > order.cost && bid <= order.ceiling
    && capacity >= order.size;
}

// Eight deterministic gladiators. Each sees the order, its own remaining
// capacity, the round index and the rival's last revealed bid; each returns
// an integer bid or null (pass). Validation happens in playOrder, so a bot
// can never win with an illegal bid.
export const BOTS = [
  { id: 'undercut', name: 'UNDERCUT', title: 'Undercuts, keeps 3 on rich crates', hue: 14,
    bid: (o) => o.cost + (o.ceiling - o.cost <= 4 ? 1 : 3) },
  { id: 'margin', name: 'MARGIN-3', title: 'Holds a 3-coin margin', hue: 42,
    bid: (o) => (o.size <= 3 ? Math.min(o.ceiling, o.cost + 3) : null) },
  { id: 'shade', name: 'CEILING SHADE', title: 'Takes a third of the spread', hue: 210,
    bid: (o) => o.cost + Math.max(1, Math.floor((o.ceiling - o.cost) / 3)) },
  { id: 'sniper', name: 'SIZE SNIPER', title: 'Snipes crates of size 2+', hue: 265,
    bid: (o) => (o.size >= 2 ? o.cost + 3 : null) },
  { id: 'hoarder', name: 'HOARDER', title: 'Sleeps until order 9, then margin 3', hue: 150,
    bid: (o, cap, round) => (round >= 8 ? o.cost + 3 : null) },
  { id: 'gambler', name: 'GAMBLER', title: 'Alternates floor and ceiling', hue: 320,
    bid: (o, cap, round) => (round % 2 === 0 ? o.cost + 1 : o.ceiling) },
  { id: 'mirror', name: 'MIRROR', title: 'Undercuts your last bid', hue: 185,
    bid: (o, cap, round, lastRival) => (lastRival == null
      ? o.cost + 3 : Math.max(o.cost + 1, lastRival - 1)) },
  { id: 'burner', name: 'CORE BURNER', title: 'Burns small crates at margin 2', hue: 0,
    bid: (o) => (o.size <= 3 ? o.cost + 2 : null) },
];

export function botById(id) { return BOTS.find((b) => b.id === id) || BOTS[0]; }

// One order, two sealed bids. seatA/seatB are bot objects (or the player
// sentinel with a fixed bid). Returns the full reveal record for the log.
export function playOrder(order, bidA, bidB, capA, capB) {
  const okA = isValidBid(bidA, order, capA);
  const okB = isValidBid(bidB, order, capB);
  let winner = null;
  if (okA && okB) winner = bidA <= bidB ? 'A' : 'B'; // tie: Seat A priority
  else if (okA) winner = 'A';
  else if (okB) winner = 'B';
  const winBid = winner === 'A' ? bidA : winner === 'B' ? bidB : null;
  return {
    n: order.n, size: order.size, ceiling: order.ceiling, cost: order.cost,
    bidA: okA ? bidA : null, bidB: okB ? bidB : null,
    rawA: bidA, rawB: bidB, winner,
    profit: winner ? winBid - order.cost : 0,
    burn: winner ? order.size : 0,
  };
}

// A full duel: the same 30-order sequence twice, seats swapped, capacity
// reset to 24 for each playing. Profit is summed across both playings.
export function playDuel(seed, botX, botY) {
  const orders = orderSequence(seed);
  const log = [];
  const totals = { [botX.id]: 0, [botY.id]: 0 };
  const burns = { [botX.id]: 0, [botY.id]: 0 };
  const wins = { [botX.id]: 0, [botY.id]: 0 };
  for (let playing = 0; playing < 2; playing++) {
    const seatA = playing === 0 ? botX : botY;
    const seatB = playing === 0 ? botY : botX;
    let capA = START_CAPACITY, capB = START_CAPACITY;
    let lastA = null, lastB = null;
    for (let i = 0; i < orders.length; i++) {
      const o = orders[i];
      const bidA = seatA.bid(o, capA, i, lastB);
      const bidB = seatB.bid(o, capB, i, lastA);
      const r = playOrder(o, bidA, bidB, capA, capB);
      if (r.winner === 'A') { capA -= r.burn; totals[seatA.id] += r.profit; burns[seatA.id] += r.burn; wins[seatA.id]++; }
      if (r.winner === 'B') { capB -= r.burn; totals[seatB.id] += r.profit; burns[seatB.id] += r.burn; wins[seatB.id]++; }
      lastA = r.bidA; lastB = r.bidB;
      log.push({ playing: playing + 1, seatA: seatA.id, seatB: seatB.id,
        capA, capB, ...r });
    }
  }
  const winner = totals[botX.id] === totals[botY.id] ? null
    : totals[botX.id] > totals[botY.id] ? botX.id : botY.id;
  return { seed, x: botX.id, y: botY.id, log, totals, burns, wins, winner,
    hash: logHash(log) };
}

// FNV-1a over the canonical log text: same seed, same hash, everywhere.
export function logHash(log) {
  const text = log.map((r) => [r.playing, r.n, r.size, r.ceiling,
    r.bidA ?? '-', r.bidB ?? '-', r.winner ?? '-', r.capA, r.capB].join(':')).join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0').toUpperCase();
}

// The league: every pair of the 8 bots, 5 seeds each, 60 orders per duel.
// 28 pairs x 5 seeds x 60 orders = 8,400 duel-orders, 16,800 bids judged.
export function playLeague(seeds = [11, 23, 37, 41, 53]) {
  const table = BOTS.map((b) => ({ id: b.id, name: b.name, hue: b.hue,
    profit: 0, wins: 0, draws: 0, losses: 0, crates: 0, burned: 0 }));
  const byId = Object.fromEntries(table.map((t) => [t.id, t]));
  const duels = [];
  for (let i = 0; i < BOTS.length; i++) {
    for (let j = i + 1; j < BOTS.length; j++) {
      for (const seed of seeds) {
        const d = playDuel(seed, BOTS[i], BOTS[j]);
        duels.push(d);
        for (const b of [BOTS[i], BOTS[j]]) {
          const t = byId[b.id];
          t.profit += d.totals[b.id];
          t.crates += d.wins[b.id];
          t.burned += d.burns[b.id];
          if (d.winner === b.id) t.wins++;
          else if (d.winner === null) t.draws++;
          else t.losses++;
        }
      }
    }
  }
  table.sort((a, b) => b.profit - a.profit || b.wins - a.wins);
  return { table, duels, pairs: 28, seeds: seeds.length,
    ordersPerDuel: 60, duelOrders: 28 * seeds.length * 60 };
}
