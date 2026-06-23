/* ═══════════════════════════════════════════════════════
   cards.js — Juego Clicker
   Responsibilities:
     - CARD_DEFS data array (12 cards, 4 rarities)
     - rollCard()     — weighted random pick
     - grantCard()    — add card to STATE, show toast
     - getCardBonus() — sum of equipped card bonuses
     - renderCards()  — rebuild collection tab DOM
   Dependencies: i18n.js (STRINGS), save.js (STATE, formatNum),
                 game.js (showToast)
═══════════════════════════════════════════════════════ */

// ── CARD DEFINITIONS ──────────────────────────────────
// Fields:
//   id         – unique key, stored in STATE.cards
//   rarity     – 'common' | 'rare' | 'epic' | 'legendary'
//   icon       – display emoji
//   name/effect – pulled from STRINGS.cards[id] (i18n.js)
//   clickMult  – additive bonus to click income (0.05 = +5%)
//   idleMult   – additive bonus to passive income
// Cards stack: owning 2 copies doubles the bonus.
const CARD_DEFS = [
  // Common (60% drop weight)
  {id:'c_spark',  rarity:'common',   icon:'⚡',name:STRINGS.cards.c_spark.name,  effect:STRINGS.cards.c_spark.effect,  clickMult:0.02,idleMult:0},
  {id:'c_pulse',  rarity:'common',   icon:'🔄',name:STRINGS.cards.c_pulse.name,  effect:STRINGS.cards.c_pulse.effect,  clickMult:0,   idleMult:0.02},
  {id:'c_focus',  rarity:'common',   icon:'🎯',name:STRINGS.cards.c_focus.name,  effect:STRINGS.cards.c_focus.effect,  clickMult:0.01,idleMult:0.01},
  {id:'c_static', rarity:'common',   icon:'📡',name:STRINGS.cards.c_static.name, effect:STRINGS.cards.c_static.effect, clickMult:0.03,idleMult:0},

  // Rare (28% drop weight)
  {id:'r_storm',  rarity:'rare',     icon:'🌩️',name:STRINGS.cards.r_storm.name,  effect:STRINGS.cards.r_storm.effect,  clickMult:0.05,idleMult:0},
  {id:'r_reactor',rarity:'rare',     icon:'⚙️',name:STRINGS.cards.r_reactor.name,effect:STRINGS.cards.r_reactor.effect,clickMult:0,   idleMult:0.05},
  {id:'r_surge',  rarity:'rare',     icon:'🌊',name:STRINGS.cards.r_surge.name,  effect:STRINGS.cards.r_surge.effect,  clickMult:0.03,idleMult:0.03},

  // Epic (10% drop weight)
  {id:'e_nova',   rarity:'epic',     icon:'💫',name:STRINGS.cards.e_nova.name,   effect:STRINGS.cards.e_nova.effect,   clickMult:0.10,idleMult:0},
  {id:'e_matrix', rarity:'epic',     icon:'🌐',name:STRINGS.cards.e_matrix.name, effect:STRINGS.cards.e_matrix.effect, clickMult:0,   idleMult:0.10},
  {id:'e_synergy',rarity:'epic',     icon:'🧬',name:STRINGS.cards.e_synergy.name,effect:STRINGS.cards.e_synergy.effect,clickMult:0.06,idleMult:0.06},

  // Legendary (2% drop weight)
  {id:'l_omega',  rarity:'legendary',icon:'✨',name:STRINGS.cards.l_omega.name,  effect:STRINGS.cards.l_omega.effect,  clickMult:0.20,idleMult:0.20},
  {id:'l_apex',   rarity:'legendary',icon:'👑',name:STRINGS.cards.l_apex.name,   effect:STRINGS.cards.l_apex.effect,   clickMult:0.15,idleMult:0.05},
];

// ── DROP WEIGHTS & DISPLAY NAMES ──────────────────────
// RARITY_W (weights) is pure game balance — untouched.
// RARITY_N (display names) now reads from STRINGS.rarities.
const RARITY_W = { common:60, rare:28, epic:10, legendary:2 };
const RARITY_N = {
  common:    STRINGS.rarities.common,
  rare:      STRINGS.rarities.rare,
  epic:      STRINGS.rarities.epic,
  legendary: STRINGS.rarities.legendary,
};

// ── ROLL ─────────────────────────────────────────────
/**
 * Picks a random card id using RARITY_W weights.
 * Each rarity has W entries in the pool; uniform pick = weighted result.
 */
function rollCard() {
  const pool = [];
  for (const def of CARD_DEFS) {
    for (let i = 0; i < RARITY_W[def.rarity]; i++) pool.push(def.id);
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

// ── GRANT ────────────────────────────────────────────
/**
 * Awards one card drop (called on prestige, events, achievements).
 * Updates STATE, shows a toast, refreshes the collection DOM,
 * and sets the tab badge.
 */
function grantCard() {
  const id  = rollCard();
  STATE.cards[id] = (STATE.cards[id] || 0) + 1;

  const def = CARD_DEFS.find(c => c.id === id);
  showToast(def.icon, `${STRINGS.cardsTab.toastPrefix}${def.name}${STRINGS.cardsTab.toastMiddle1}${RARITY_N[def.rarity]}${STRINGS.cardsTab.toastMiddle2}${def.effect}`, 'event-toast');

  renderCards();

  const badge = document.getElementById('cardTabBadge');
  badge.textContent = '!';
  badge.classList.add('visible');
}

// ── BONUS GETTER ──────────────────────────────────────
/**
 * Returns { clickMult, idleMult } — additive totals across all
 * owned cards (stacks with copy count).
 * Used by game.js: getCardClickMult(), getCardIdleMult()
 */
function getCardBonus() {
  let cm = 0, im = 0;
  for (const [id, cnt] of Object.entries(STATE.cards)) {
    const def = CARD_DEFS.find(c => c.id === id);
    if (def) { cm += def.clickMult * cnt; im += def.idleMult * cnt; }
  }
  return { clickMult: cm, idleMult: im };
}

// ── RENDER ────────────────────────────────────────────
function renderCards() {
  // Summary counts by rarity
  const ownedCount = Object.values(STATE.cards).reduce((s, v) => s + v, 0);
  document.getElementById('cardCountDisplay').textContent = ownedCount + STRINGS.cardsTab.countSuffix;

  const counts = { common:0, rare:0, epic:0, legendary:0 };
  for (const [id, cnt] of Object.entries(STATE.cards)) {
    const def = CARD_DEFS.find(c => c.id === id);
    if (def) counts[def.rarity] += cnt;
  }

  const colorMap = {
    common:    'var(--text2)',
    rare:      'var(--cyan)',
    epic:      'var(--accent2)',
    legendary: 'var(--gold)',
  };

  document.getElementById('cardSummary').innerHTML = Object.entries(counts)
    .map(([r, c]) => `<div><span class="cards-summary-val" style="color:${colorMap[r]}">${c}</span>${RARITY_N[r]}</div>`)
    .join('');

  // Card grid
  const grid = document.getElementById('cardGrid');
  grid.innerHTML = '';

  for (const def of CARD_DEFS) {
    const cnt  = STATE.cards[def.id] || 0;
    const item = document.createElement('div');
    item.className = `card-item rarity-${def.rarity}${cnt === 0 ? ' locked-card' : ''}`;
    item.innerHTML = `
      <div class="card-rarity-tag">${RARITY_N[def.rarity]}</div>
      <div class="card-icon">${def.icon}</div>
      <div class="card-name">${def.name}</div>
      <div class="card-effect">${def.effect}</div>
      ${cnt > 0
        ? `<div class="card-effect" style="color:var(--accent2);margin-top:4px">×${cnt}</div>`
        : `<div class="card-lock-label">${STRINGS.cardsTab.notOwnedLabel}</div>`}
    `;
    grid.appendChild(item);
  }
}