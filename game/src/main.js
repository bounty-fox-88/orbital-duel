// Orbital Duel entry point: wires state, AI, renderer, input and sound,
// and provides deterministic ?shot= states for real screenshot renders.
import { newMatch, startRound, playCard, resolveLanes, matchWinner, pushLog, MAX_ROUNDS } from './state.js';
import { chooseFoePlays } from './ai.js';
import { render, showOverlay, hideOverlay, endOverlay } from './render.js';
import * as sfx from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || 20261218;
let state = newMatch(seed);
let busy = false;

function draw() {
  render(state, { onCard: selectCard, onLane: chooseLane });
}

function selectCard(card) {
  if (state.phase !== 'play' || busy) return;
  if (card.cost > state.hero.energy) {
    pushLog(state, `Not enough energy for ${card.name} (cost ${card.cost}).`);
    draw();
    return;
  }
  state.selected = state.selected === card ? null : card;
  sfx.soundSelect();
  draw();
}

function chooseLane(index) {
  if (state.phase !== 'play' || busy || !state.selected) return;
  const card = state.selected;
  if (playCard(state, 'hero', card, index)) {
    state.lanes[index].freshHero = true;
    pushLog(state, `You play ${card.name} into Orbit ${['I', 'II', 'III'][index]}.`);
    sfx.soundPlay();
    draw();
    setTimeout(() => { state.lanes[index].freshHero = false; }, 450);
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function endTurn() {
  if (state.phase !== 'play' || busy) return;
  busy = true;
  state.phase = 'foe';
  state.selected = null;
  draw();
  await wait(650);
  for (const play of chooseFoePlays(state)) {
    if (playCard(state, 'foe', play.card, play.lane)) {
      state.lanes[play.lane].freshFoe = true;
      pushLog(state, `Vesper answers with ${play.card.name}.`);
      sfx.soundFoePlay();
      draw();
      await wait(620);
      state.lanes[play.lane].freshFoe = false;
    }
  }
  state.phase = 'resolve';
  draw();
  await wait(700);
  const before = { hero: state.hero.stars, foe: state.foe.stars };
  resolveLanes(state);
  if (state.hero.stars > before.hero) sfx.soundLaneWon();
  if (state.foe.stars > before.foe) sfx.soundLaneLost();
  draw();
  await wait(1500);

  const winner = matchWinner(state);
  if (winner || state.round >= MAX_ROUNDS) {
    state.round = Math.min(state.round, MAX_ROUNDS);
    finish(winner || matchWinner({ ...state, round: MAX_ROUNDS + 1 }));
  } else {
    state.round++;
    startRound(state);
    pushLog(state, `Round ${state.round}. The orbits realign.`);
    draw();
  }
  busy = false;
}

function finish(winner) {
  state.phase = 'over';
  state.winner = winner;
  draw();
  showOverlay(endOverlay(state, winner === 'hero'));
  if (winner === 'hero') sfx.soundWin(); else sfx.soundLoss();
  document.getElementById('again').addEventListener('click', restart);
}

function begin() {
  if (state.difficulty === 'story') state.foe.life = 16;
  if (state.difficulty === 'eclipse') state.foe.life = 24;
  hideOverlay();
  state.round = 1;
  startRound(state);
  pushLog(state, 'Round 1. Vesper is watching your hand.');
  draw();
}

function restart() {
  const difficulty = state.difficulty;
  state = newMatch((Date.now() % 2147483647) || seed);
  state.difficulty = difficulty;
  busy = false;
  begin();
}

document.querySelectorAll('[data-difficulty]').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-difficulty]').forEach((b) => b.classList.toggle('chosen', b === button));
    state.difficulty = button.dataset.difficulty;
    sfx.soundSelect();
  });
});
document.getElementById('start').addEventListener('click', begin);
document.getElementById('end-turn').addEventListener('click', endTurn);
document.getElementById('restart').addEventListener('click', restart);
document.getElementById('mute').addEventListener('click', (event) => {
  event.currentTarget.innerHTML = sfx.toggleMute() ? 'Sound off <kbd>M</kbd>' : 'Sound on <kbd>M</kbd>';
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'enter' && state.phase === 'title') begin();
  else if (key === 'enter' && state.phase === 'over') restart();
  else if (key === ' ' && state.phase === 'play') { event.preventDefault(); endTurn(); }
  else if (key === 'r' && state.phase !== 'title') restart();
  else if (key === 'm') document.getElementById('mute').click();
  else if (['1', '2', '3', '4', '5'].includes(key)) {
    const card = state.hero.hand[Number(key) - 1];
    if (card) selectCard(card);
  } else if (['q', 'w', 'e'].includes(key)) {
    chooseLane(['q', 'w', 'e'].indexOf(key));
  }
});

// Deterministic screenshot states: real game state, arranged mid-duel so
// the table, both hands, life totals and end screens render honestly.
function arrangeShot() {
  if (!shot) return;
  if (shot === 'title') { draw(); return; }
  begin();
  if (shot === 'table') {
    state.round = 3;
    state.hero.life = 14;
    state.foe.life = 11;
    state.hero.stars = 2;
    state.foe.stars = 1;
    state.hero.energy = 6; state.foe.energy = 6;
    const heroCards = [...state.hero.hand].sort((a, b) => b.value - a.value);
    const foeCards = [...state.foe.hand].sort((a, b) => b.value - a.value);
    playCard(state, 'hero', heroCards[0], 0);
    playCard(state, 'foe', foeCards[1], 0);
    playCard(state, 'hero', heroCards[2], 1);
    state.selected = state.hero.hand.find((c) => c.cost <= state.hero.energy) || null;
    state.hero.energy = 2;
    pushLog(state, 'Orbit I is contested. One lane still waits.');
    draw();
  } else if (shot === 'win' || shot === 'loss') {
    const won = shot === 'win';
    state.round = 6;
    state.hero.life = won ? 9 : 0;
    state.foe.life = won ? 0 : 8;
    state.hero.stars = won ? 5 : 2;
    state.foe.stars = won ? 2 : 5;
    state.stats = { played: 13, lanesWon: won ? 5 : 2, damageDealt: won ? 21 : 9 };
    finish(won ? 'hero' : 'foe');
  }
}

draw();
arrangeShot();
