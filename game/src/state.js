// Match state and rules for Orbital Duel. Pure logic, no DOM:
// the renderer reads this, the AI plans against it, tests drive it.
import { buildDeck, lanePower } from './cards.js';

export const MAX_ROUNDS = 6;
export const START_LIFE = 20;
export const HAND_SIZE = 5;

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function newMatch(seed = Date.now() % 2147483647) {
  const rng = seededRng(seed);
  const state = {
    seed,
    rng,
    phase: 'title', // title | play | foe | resolve | over
    round: 1,
    hero: { life: START_LIFE, stars: 0, hand: [], deck: buildDeck(rng), energy: 3 },
    foe: { life: START_LIFE, stars: 0, hand: [], deck: buildDeck(rng), energy: 3 },
    lanes: [0, 1, 2].map(() => ({ hero: null, foe: null, heroFirst: false, result: null })),
    selected: null,
    log: ['Vesper shuffles a deck of eclipses.'],
    winner: null,
    difficulty: 'duel',
    stats: { played: 0, lanesWon: 0, damageDealt: 0 },
  };
  drawUp(state.hero);
  drawUp(state.foe);
  return state;
}

export function energyForRound(round) {
  return Math.min(6, 2 + round);
}

// Constellation combo: one suit across all three lanes empowers each card.
export function constellationSuit(state, sideName) {
  const cards = state.lanes.map((lane) => lane[sideName]);
  if (cards.some((card) => !card)) return null;
  return cards.every((card) => card.suit === cards[0].suit) ? cards[0].suit : null;
}

export function effectivePower(state, sideName, laneIndex) {
  const lane = state.lanes[laneIndex];
  const card = lane[sideName];
  if (!card) return 0;
  const opposing = lane[sideName === 'hero' ? 'foe' : 'hero'];
  const playedFirst = sideName === 'hero' ? lane.heroFirst : !lane.heroFirst && Boolean(lane.foe);
  let power = lanePower(card, opposing, playedFirst);
  if (constellationSuit(state, sideName) === card.suit) power += 2;
  return power;
}

export function drawUp(side) {
  while (side.hand.length < HAND_SIZE && side.deck.length > 0) {
    side.hand.push(side.deck.pop());
  }
}

export function startRound(state) {
  state.lanes = [0, 1, 2].map(() => ({ hero: null, foe: null, heroFirst: false, result: null }));
  state.hero.energy = energyForRound(state.round);
  state.foe.energy = energyForRound(state.round) + (state.difficulty === 'eclipse' && state.round >= 4 ? 1 : 0);
  drawUp(state.hero);
  drawUp(state.foe);
  state.selected = null;
  state.phase = 'play';
}

export function canPlay(state, sideName, card, laneIndex) {
  const side = state[sideName];
  const lane = state.lanes[laneIndex];
  return Boolean(card) && !lane[sideName] && card.cost <= side.energy && side.hand.includes(card);
}

export function playCard(state, sideName, card, laneIndex) {
  if (!canPlay(state, sideName, card, laneIndex)) return false;
  const side = state[sideName];
  const lane = state.lanes[laneIndex];
  side.hand = side.hand.filter((c) => c !== card);
  side.energy -= card.cost;
  lane[sideName] = card;
  if (sideName === 'hero') {
    lane.heroFirst = !lane.foe;
    state.stats.played++;
    state.selected = null;
  }
  if (card.suit === 'comet' && side.deck.length > 0 && side.hand.length < 7) {
    side.hand.push(side.deck.pop());
    pushLog(state, `${sideName === 'hero' ? 'Your' : "Vesper's"} Comet draws a card.`);
  }
  return true;
}

export function pushLog(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 5);
}

export function resolveLanes(state) {
  const events = [];
  state.lanes.forEach((lane, i) => {
    const heroPower = effectivePower(state, 'hero', i);
    const foePower = effectivePower(state, 'foe', i);
    lane.heroPower = heroPower;
    lane.foePower = foePower;
    if (!lane.hero && !lane.foe) { lane.result = 'empty'; return; }
    if (heroPower === foePower) {
      lane.result = 'tie';
      events.push(`Lane ${i + 1} locks at ${heroPower}–${foePower}. No star.`);
      return;
    }
    const heroWins = heroPower > foePower;
    const damage = Math.abs(heroPower - foePower);
    lane.result = heroWins ? 'hero' : 'foe';
    if (heroWins) {
      state.foe.life -= damage;
      state.hero.stars++;
      state.stats.lanesWon++;
      state.stats.damageDealt += damage;
      applyWinTrait(state, 'hero', lane.hero);
      events.push(`Lane ${i + 1}: ${heroPower}–${foePower}. Vesper takes ${damage}. ★`);
    } else {
      state.hero.life -= damage;
      state.foe.stars++;
      applyWinTrait(state, 'foe', lane.foe);
      events.push(`Lane ${i + 1}: ${heroPower}–${foePower}. You take ${damage}. ☆`);
    }
  });
  events.forEach((line) => pushLog(state, line));
  return events;
}

function applyWinTrait(state, sideName, card) {
  if (!card) return;
  const me = state[sideName];
  const other = state[sideName === 'hero' ? 'foe' : 'hero'];
  if (card.suit === 'moon') me.life = Math.min(START_LIFE, me.life + 1);
  if (card.suit === 'void') other.life -= 1;
}

export function matchWinner(state) {
  if (state.foe.life <= 0 && state.hero.life > 0) return 'hero';
  if (state.hero.life <= 0 && state.foe.life > 0) return 'foe';
  if (state.hero.life <= 0 && state.foe.life <= 0) {
    return state.hero.stars >= state.foe.stars ? 'hero' : 'foe';
  }
  if (state.round > MAX_ROUNDS) {
    if (state.hero.stars !== state.foe.stars) return state.hero.stars > state.foe.stars ? 'hero' : 'foe';
    return state.hero.life >= state.foe.life ? 'hero' : 'foe';
  }
  return null;
}
