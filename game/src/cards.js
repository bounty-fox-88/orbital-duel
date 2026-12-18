// Card definitions for Orbital Duel: four suits in a beating cycle,
// values 1-9, an energy cost, and one readable trait per suit.
export const SUITS = {
  star:  { name: 'Star',  glyph: '★', beats: 'moon',  trait: 'First light: +1 if played into an empty lane' },
  moon:  { name: 'Moon',  glyph: '☾', beats: 'comet', trait: 'Tide mend: heal 1 when this lane is won' },
  comet: { name: 'Comet', glyph: '☄', beats: 'void',  trait: 'Tailwind: draw a card when played' },
  void:  { name: 'Void',  glyph: '◉', beats: 'star',  trait: 'Event horizon: drain 1 when this lane is won' },
};

const EPITHETS = {
  star: ['Ember', 'Lantern', 'Signal', 'Beacon', 'Aurora', 'Crown', 'Flare', 'Zenith', 'Supernova'],
  moon: ['Pebble', 'Crescent', 'Tide', 'Mirror', 'Eclipse', 'Harbour', 'Rust', 'Perigee', 'Full Moon'],
  comet: ['Spark', 'Streak', 'Visitor', 'Tail', 'Wanderer', 'Sling', 'Return', 'Perihelion', 'Great Comet'],
  void: ['Whisper', 'Shadow', 'Hollow', 'Silence', 'Umbra', 'Abyss', 'Horizon', 'Singularity', 'The Unseen'],
};

let nextId = 1;

export function makeCard(suit, value) {
  return {
    id: nextId++,
    suit,
    value,
    cost: Math.ceil(value / 3),
    name: `${EPITHETS[suit][value - 1]} ${SUITS[suit].name}`,
  };
}

export function buildDeck(rng) {
  const deck = [];
  for (const suit of Object.keys(SUITS)) {
    for (let value = 1; value <= 9; value++) deck.push(makeCard(suit, value));
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function suitBonus(card, opposing) {
  if (!card || !opposing) return 0;
  return SUITS[card.suit].beats === opposing.suit ? 2 : 0;
}

export function lanePower(card, opposing, playedFirst) {
  if (!card) return 0;
  let power = card.value + suitBonus(card, opposing);
  if (card.suit === 'star' && playedFirst) power += 1;
  return power;
}
