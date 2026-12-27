// BID OR BURN — playable shell. You are CORE BURNER against MARGIN-3:
// bid low and win the crate, but every win burns capacity out of your
// 24-unit core. Screens: 1 arena decision, 2 burn reveal, 3 replay ghost,
// 4 league table. Keys 1/2/3 choose a bid, arrows scrub the replay.

import { BOTS, botById, orderSequence, playOrder, playDuel, playLeague,
  START_CAPACITY } from './engine.js';
import { SCENES, W, H } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.has('shot');

const hero = botById('burner');
const rival = botById('margin');
const league = playLeague();
const SEED = 99;
const recordedDuel = playDuel(SEED, hero, rival);

// ---- view models for the four shots, all numbers from the recorded duel
function totalsUpTo(log, idx) {
  let pa = 0, pb = 0, ca = 0, cb = 0;
  for (let i = 0; i <= idx; i++) {
    const r = log[i];
    const aIsHero = r.seatA === hero.id;
    if (r.winner === 'A') { if (aIsHero) { pa += r.profit; ca++; } else { pb += r.profit; cb++; } }
    if (r.winner === 'B') { if (aIsHero) { pb += r.profit; cb++; } else { pa += r.profit; ca++; } }
  }
  return { pa, pb, ca, cb };
}

function shotView(n) {
  const log = recordedDuel.log;
  const base = { aBot: hero, bBot: rival, league, seed: SEED, hash: recordedDuel.hash };
  if (n === 1) { // before order #10: sealed bids, decision open
    const prev = log[8], t = totalsUpTo(log, 8);
    return { ...base, order: log[9], capA: prev.capA, capB: prev.capB,
      profitA: t.pa, profitB: t.pb, chosen: 2, playing: 1,
      roundLabel: 'PLAYING 1 · ORDER 10/30' };
  }
  if (n === 2) { // order #10 revealed: 7 beats 10, core 20 -> 18
    const r = log[9], t = totalsUpTo(log, 9);
    return { ...base, order: r, capA: r.capA, capB: r.capB, capBefore: log[8].capA,
      profitA: t.pa, profitB: t.pb, bidA: r.bidA, bidB: r.bidB,
      profitGain: r.profit, cratesA: t.ca, playing: 1,
      roundLabel: 'PLAYING 1 · ORDER 10/30' };
  }
  if (n === 3) { // replay ghost at order #14 with the log on record
    const r = log[13], t = totalsUpTo(log, 13);
    return { ...base, order: r, capA: r.capA, capB: r.capB,
      profitA: t.pa, profitB: t.pb, playing: 1, logRows: log.slice(10, 14),
      roundLabel: 'REPLAY · ORDER 14/60' };
  }
  const last = log[59], t = totalsUpTo(log, 59);
  return { ...base, order: last, capA: last.capB, capB: last.capA,
    profitA: t.pa, profitB: t.pb, cratesA: t.ca, cratesB: t.cb, playing: 2,
    roundLabel: 'FINAL · 60/60 ORDERS' };
}

// ---- live play state
const play = {
  screen: 1, seed: SEED, orders: orderSequence(SEED), idx: 0, playing: 1,
  capHero: START_CAPACITY, capRival: START_CAPACITY,
  profitHero: 0, profitRival: 0, cratesHero: 0, last: null, chosen: -1,
  replayIdx: 13, muted: false, finished: false,
};

function currentOrder() { return play.orders[play.idx]; }

function liveView() {
  const o = currentOrder();
  const heroSeatA = play.playing === 1;
  return { aBot: hero, bBot: rival, league, seed: play.seed,
    hash: recordedDuel.hash, order: o, capA: play.capHero, capB: play.capRival,
    profitA: play.profitHero, profitB: play.profitRival, chosen: play.chosen,
    playing: play.playing,
    roundLabel: `PLAYING ${play.playing} · ORDER ${play.idx + 1}/30${heroSeatA ? '' : ' · SEATS SWAPPED'}` };
}

function choose(option) {
  if (play.finished || play.screen !== 1) return;
  const o = currentOrder();
  const myBid = option === 0 ? o.cost + 4 : option === 1 ? null : o.cost + 1;
  const rivalBid = rival.bid(o, play.capRival, play.idx, null);
  const heroSeatA = play.playing === 1;
  const r = heroSeatA
    ? playOrder(o, myBid, rivalBid, play.capHero, play.capRival)
    : playOrder(o, rivalBid, myBid, play.capRival, play.capHero);
  const heroWon = (heroSeatA && r.winner === 'A') || (!heroSeatA && r.winner === 'B');
  const rivalWon = r.winner && !heroWon;
  const capBefore = play.capHero;
  if (heroWon) { play.capHero -= r.burn; play.profitHero += r.profit; play.cratesHero++; }
  if (rivalWon) { play.capRival -= r.burn; play.profitRival += r.profit; }
  play.last = { ...r, heroWon, rivalWon, capBefore,
    bidHero: heroSeatA ? r.bidA : r.bidB, bidRival: heroSeatA ? r.bidB : r.bidA };
  play.chosen = option;
  play.screen = 2;
  sound(heroWon ? 'burn' : rivalWon ? 'clank' : 'pass');
  draw();
}

function advance() {
  play.idx++;
  play.chosen = -1;
  if (play.idx >= 30 && play.playing === 1) {
    play.playing = 2; play.idx = 0;
    play.capHero = START_CAPACITY; play.capRival = START_CAPACITY;
    play.screen = 1;
  } else if (play.idx >= 30) {
    play.finished = true; play.screen = 4;
  } else play.screen = 1;
  draw();
}

function burnView() {
  const v = liveView(), r = play.last;
  return { ...v, order: r, capBefore: r.capBefore,
    bidA: r.bidHero ?? 'pass', bidB: r.bidRival ?? 'pass',
    profitGain: r.heroWon ? r.profit : 0, cratesA: play.cratesHero };
}

function replayView() {
  const log = recordedDuel.log;
  const r = log[play.replayIdx];
  const t = totalsUpTo(log, play.replayIdx);
  const aIsHero = r.seatA === hero.id;
  const start = Math.max(0, Math.min(play.replayIdx - 3, 56));
  return { aBot: hero, bBot: rival, league, seed: SEED, hash: recordedDuel.hash,
    order: r, capA: aIsHero ? r.capA : r.capB, capB: aIsHero ? r.capB : r.capA,
    profitA: t.pa, profitB: t.pb, playing: r.playing,
    logRows: log.slice(start, start + 4),
    roundLabel: `REPLAY · ORDER ${play.replayIdx + 1}/60` };
}

function leagueView() {
  const v = shotView(4);
  if (!play.finished) return v;
  return { ...v, capA: play.capHero, capB: play.capRival,
    profitA: play.profitHero, profitB: play.profitRival,
    cratesA: play.cratesHero, cratesB: 0, roundLabel: 'YOUR DUEL · FINAL' };
}

function draw() {
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  const n = play.screen;
  const view = shotMode ? shotView(n)
    : n === 1 ? liveView() : n === 2 ? burnView()
    : n === 3 ? replayView() : leagueView();
  SCENES[n - 1](ctx, view);
  document.querySelectorAll('[data-screen]').forEach((b) =>
    b.classList.toggle('on', Number(b.dataset.screen) === n));
  const status = document.getElementById('status');
  if (status) {
    status.textContent = play.finished
      ? `Duel over: profit ${play.profitHero}–${play.profitRival}. Press R to run it again.`
      : n === 2 && play.last
        ? play.last.heroWon
          ? `You won crate #${play.last.n}: +${play.last.profit} profit, core burned to ${play.capHero}/24. Space for the next order.`
          : play.last.rivalWon
            ? `${rival.name} took crate #${play.last.n} and burned its own core. Space for the next order.`
            : `No valid bid — crate #${play.last.n} goes to nobody. Space for the next order.`
        : `Order ${play.idx + 1}/30, playing ${play.playing}: size ${currentOrder().size}, ceiling ${currentOrder().ceiling}, cost ${currentOrder().cost}. Keys 1/2/3 bid.`;
  }
}

// ---- sound: small original WebAudio clanks and burns, M mutes
let audio = null;
function sound(kind) {
  if (play.muted || shotMode) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.connect(gain); gain.connect(audio.destination);
    if (kind === 'burn') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.45); }
    else if (kind === 'clank') { osc.type = 'square'; osc.frequency.setValueAtTime(640, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.18); }
    else { osc.type = 'sine'; osc.frequency.setValueAtTime(330, t); }
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.start(t); osc.stop(t + 0.5);
  } catch { /* audio is decoration; the duel never depends on it */ }
}

// ---- input
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * W;
  const y = ((e.clientY - rect.top) / rect.height) * H;
  if (play.screen === 1 && y > H - 142 && y < H - 54) {
    const bw = 252, gap = 18, x0 = (W - (bw * 3 + gap * 2)) / 2;
    const i = Math.floor((x - x0) / (bw + gap));
    if (i >= 0 && i < 3) choose(i);
  } else if (play.screen === 2) advance();
});

window.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '3' && play.screen === 1) choose(Number(e.key) - 1);
  else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (play.screen === 2) advance();
  } else if (e.key === 'ArrowRight' && play.screen === 3) {
    play.replayIdx = Math.min(59, play.replayIdx + 1); draw();
  } else if (e.key === 'ArrowLeft' && play.screen === 3) {
    play.replayIdx = Math.max(0, play.replayIdx - 1); draw();
  } else if (e.key.toLowerCase() === 'm') { play.muted = !play.muted; }
  else if (e.key.toLowerCase() === 'r') { location.reload(); }
});

document.querySelectorAll('[data-screen]').forEach((b) =>
  b.addEventListener('click', () => { play.screen = Number(b.dataset.screen); draw(); }));
document.getElementById('next')?.addEventListener('click', () => {
  if (play.screen === 2) advance();
});
document.getElementById('export')?.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(
    { game: 'BID OR BURN', seed: SEED, hash: recordedDuel.hash,
      totals: recordedDuel.totals, log: recordedDuel.log }, null, 2)],
    { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `bid-or-burn-seed-${SEED}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

// Developer surface: the same engine the screenshots use, for version checks.
window.BidOrBurn = { BOTS, playDuel, playLeague, orderSequence, recordedDuel, league };

if (shotMode) {
  play.screen = Math.min(4, Math.max(1, Number(params.get('shot')) || 1));
  for (const el of document.querySelectorAll('header, nav, footer')) el.style.display = 'none';
  canvas.style.width = '1280px';
  document.body.style.background = '#000';
}
draw();
