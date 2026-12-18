// DOM renderer: builds card elements, lanes, HUD and overlays from state.
// Cards are pure CSS/SVG-free art: suit glyph, value, cost pips and trait.
import { SUITS } from './cards.js';
import { effectivePower, constellationSuit } from './state.js';

const $ = (id) => document.getElementById(id);

export function cardElement(card, options = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `card suit-${card.suit}${options.small ? ' small' : ''}${options.selected ? ' selected' : ''}${options.disabled ? ' disabled' : ''}${options.fresh ? ' fresh' : ''}`;
  el.dataset.cardId = String(card.id);
  const suit = SUITS[card.suit];
  el.innerHTML = `
    <span class="card-top"><b class="card-value">${card.value}</b><span class="card-glyph">${suit.glyph}</span></span>
    <span class="card-art" aria-hidden="true"><i>${suit.glyph}</i></span>
    <span class="card-name">${card.name}</span>
    <span class="card-trait">${suit.trait}</span>
    <span class="card-cost" title="Energy cost">${'◆'.repeat(card.cost)}<small>${card.cost}</small></span>`;
  el.setAttribute('aria-label', `${card.name}, value ${card.value}, cost ${card.cost}. ${suit.trait}`);
  return el;
}

function emptySlot(label) {
  const el = document.createElement('div');
  el.className = 'slot-empty';
  el.textContent = label;
  return el;
}

export function render(state, handlers) {
  $('foe-life').textContent = String(Math.max(0, state.foe.life));
  $('hero-life').textContent = String(Math.max(0, state.hero.life));
  $('foe-life-fill').style.width = `${Math.max(0, Math.min(100, state.foe.life * 5))}%`;
  $('hero-life-fill').style.width = `${Math.max(0, Math.min(100, state.hero.life * 5))}%`;
  $('foe-stars').textContent = '★'.repeat(state.foe.stars) + '☆'.repeat(Math.max(0, 3 - state.foe.stars));
  $('hero-stars').textContent = '★'.repeat(state.hero.stars) + '☆'.repeat(Math.max(0, 3 - state.hero.stars));
  $('round-label').textContent = `ROUND ${Math.min(state.round, 6)} / 6`;
  $('energy-label').textContent = `${'◆'.repeat(state.hero.energy)}${'◇'.repeat(Math.max(0, 6 - state.hero.energy))} energy`;
  $('phase-label').textContent =
    state.phase === 'play' ? 'Your move — pick a card, then a lane' :
    state.phase === 'foe' ? 'Vesper is answering…' :
    state.phase === 'resolve' ? 'The lanes resolve…' :
    state.phase === 'over' ? 'The duel is decided' : 'The table awaits';

  const foeHand = $('foe-hand');
  foeHand.replaceChildren(...state.foe.hand.map((card) => {
    const el = cardElement(card, { small: true, disabled: true });
    el.tabIndex = -1;
    return el;
  }));

  const heroHand = $('hero-hand');
  heroHand.replaceChildren(...state.hero.hand.map((card, index) => {
    const el = cardElement(card, {
      selected: state.selected === card,
      disabled: state.phase !== 'play' || card.cost > state.hero.energy,
    });
    el.title = `Key ${index + 1}`;
    el.addEventListener('click', () => handlers.onCard(card));
    return el;
  }));

  const table = $('table');
  table.replaceChildren(...state.lanes.map((lane, i) => {
    const laneEl = document.createElement('section');
    laneEl.className = `lane${lane.result ? ` result-${lane.result}` : ''}${state.selected && !lane.hero && state.phase === 'play' ? ' inviting' : ''}${constellationSuit(state, 'hero') || constellationSuit(state, 'foe') ? ' constellation' : ''}`;
    const heroPower = effectivePower(state, 'hero', i);
    const foePower = effectivePower(state, 'foe', i);
    laneEl.innerHTML = `
      <div class="lane-head"><span>ORBIT ${['I', 'II', 'III'][i]}</span><kbd>${'QWE'[i]}</kbd></div>
      <div class="lane-side foe-side"></div>
      <div class="lane-vs"><span class="power foe-power">${lane.foe ? foePower : '·'}</span><b>VS</b><span class="power hero-power">${lane.hero ? heroPower : '·'}</span></div>
      <div class="lane-side hero-side"></div>`;
    const foeSide = laneEl.querySelector('.foe-side');
    const heroSide = laneEl.querySelector('.hero-side');
    foeSide.append(lane.foe ? cardElement(lane.foe, { small: true, disabled: true, fresh: lane.freshFoe }) : emptySlot('Vesper'));
    heroSide.append(lane.hero ? cardElement(lane.hero, { small: true, disabled: true, fresh: lane.freshHero }) : emptySlot('play here'));
    if (lane.result === 'hero' || lane.result === 'foe') {
      const floater = document.createElement('div');
      const damage = Math.abs(heroPower - foePower);
      floater.className = `floater ${lane.result === 'hero' ? 'good' : 'bad'}`;
      floater.textContent = lane.result === 'hero' ? `★ −${damage}` : `☆ −${damage}`;
      laneEl.append(floater);
    }
    laneEl.addEventListener('click', () => handlers.onLane(i));
    return laneEl;
  }));

  $('log').replaceChildren(...state.log.map((line) => {
    const p = document.createElement('p');
    p.textContent = line;
    return p;
  }));
  $('end-turn').disabled = state.phase !== 'play';
  const coach = $('coach');
  if (coach) {
    coach.textContent =
      state.phase === 'play' && state.round === 1 ? 'Coach: pick a card whose suit beats the one Vesper threatens, then click a lane.' :
      state.phase === 'play' && constellationSuit(state, 'hero') ? 'Coach: constellation lit — every lane of yours is +2.' :
      state.phase === 'play' ? 'Coach: cheap counters win stars; save 8s and 9s for the final rounds.' :
      state.phase === 'foe' ? 'Coach: watch which lanes Vesper steals — that is her habit to counter.' :
      'Coach: stars decide round 6; life decides everything sooner.';
  }
}

export function showOverlay(html) {
  const overlay = $('overlay');
  overlay.innerHTML = html;
  overlay.classList.add('show');
}

export function hideOverlay() {
  $('overlay').classList.remove('show');
}

export function endOverlay(state, won) {
  const title = won ? 'THE STARS<br><span>ARE YOURS</span>' : 'THE ECLIPSE<br><span>TAKES THE TABLE</span>';
  const line = won
    ? 'Vesper folds her chart of shadows. Somewhere above you, a small moon rusts a little brighter.'
    : 'Vesper inks your name into the dark margin of her chart. The lanes will turn again — read her hand, and answer.';
  return `
    <div class="overlay-card ${won ? 'won' : 'lost'}">
      <div class="orbit-ring" aria-hidden="true"><i></i></div>
      <p class="eyebrow">${won ? 'VICTORY' : 'DEFEAT'} · ROUND ${Math.min(state.round, 6)} OF 6</p>
      <h1>${title}</h1>
      <p class="tagline">${line}</p>
      <div class="final-score">
        <span>You <b>${Math.max(0, state.hero.life)} life · ${state.hero.stars}★</b></span>
        <span>Vesper <b>${Math.max(0, state.foe.life)} life · ${state.foe.stars}★</b></span>
      </div>
      <button id="again" type="button">Duel again <kbd>Enter</kbd></button>
      <p class="overlay-keys">${state.stats.played} cards played · ${state.stats.lanesWon} lanes won · ${state.stats.damageDealt} damage dealt</p>
    </div>`;
}
