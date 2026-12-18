// Vesper's brain: a readable counter-player. She scores every legal
// placement against the card already in the lane (suit bonus included),
// takes winning lanes cheaply, contests ties, and dumps power into
// empty lanes only when it cannot be answered cheaply.
import { lanePower } from './cards.js';

function placementScore(state, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  const mine = lanePower(card, lane.hero, !lane.hero);
  const theirs = lanePower(lane.hero, card, lane.heroFirst);
  const margin = mine - theirs;
  let score = margin * 3 - card.cost;
  if (lane.hero && margin > 0) score += 6;          // steal a contested lane
  if (lane.hero && margin === 0) score += 2;        // deny the star
  if (!lane.hero) score += card.value * 0.6;        // claim empty sky
  if (card.suit === 'comet') score += 1.5;          // card draw is value
  if (card.suit === 'void' && margin > 0) score += 1;
  if (card.suit === 'moon' && margin > 0) score += 1;
  // Save the biggest card for the last round unless it wins now.
  if (state.round < 6 && card.value >= 8 && margin <= 1) score -= 3;
  return score;
}

export function chooseFoePlays(state) {
  const noise = state.difficulty === 'story' ? 9 : state.difficulty === 'eclipse' ? 0 : 1.2;
  const plays = [];
  const hand = [...state.foe.hand];
  let energy = state.foe.energy;
  const takenLanes = new Set(state.lanes.map((l, i) => (l.foe ? i : -1)).filter((i) => i >= 0));
  for (;;) {
    let best = null;
    for (const card of hand) {
      if (card.cost > energy) continue;
      for (let lane = 0; lane < 3; lane++) {
        if (takenLanes.has(lane)) continue;
        const score = placementScore(state, card, lane) + (noise ? (state.rng() - 0.5) * noise : 0);
        if (!best || score > best.score) best = { card, lane, score };
      }
    }
    if (!best || best.score <= -2) break;
    plays.push(best);
    energy -= best.card.cost;
    takenLanes.add(best.lane);
    hand.splice(hand.indexOf(best.card), 1);
    if (takenLanes.size >= 3) break;
  }
  return plays;
}
