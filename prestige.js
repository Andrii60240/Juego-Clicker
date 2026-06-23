/* ═══════════════════════════════════════════════════════
   prestige.js — Juego Clicker
   Responsibilities:
     - RESEARCH definitions
     - getResearchBonus()
     - calcPrestigeReward()
     - doPrestige()
     - renderResearch() / buyResearch()
     - updatePrestigeUI()  — called from game.js updateUI()
   Dependencies: i18n.js (STRINGS), save.js (STATE, formatNum),
                 game.js (showToast, updateUI, getPrestigeMult),
                 upgrades.js (renderUpgrades),
                 cards.js (grantCard),
                 achievements.js (checkAchievements)
═══════════════════════════════════════════════════════ */

// ── RESEARCH DEFINITIONS ──────────────────────────────
// Fields:
//   id      – unique key, stored in STATE.researchBought
//   icon    – display emoji
//   name/desc – pulled from STRINGS.research[id] (i18n.js)
//   cost    – Research Points (RP) to buy
//   effect  – string key used by getResearchBonus()
//   val     – bonus magnitude
// RP source: +1 per prestige.
const RESEARCH = [
  {id:'rs1', icon:'⚡',name:STRINGS.research.rs1.name, desc:STRINGS.research.rs1.desc, cost:1, effect:'click_pct',  val:0.10},
  {id:'rs2', icon:'🔄',name:STRINGS.research.rs2.name, desc:STRINGS.research.rs2.desc, cost:1, effect:'idle_pct',   val:0.10},
  {id:'rs3', icon:'💥',name:STRINGS.research.rs3.name, desc:STRINGS.research.rs3.desc, cost:2, effect:'crit_chance',val:0.05},
  {id:'rs4', icon:'⚡',name:STRINGS.research.rs4.name, desc:STRINGS.research.rs4.desc, cost:2, effect:'crit_mult',  val:5},
  {id:'rs5', icon:'🎁',name:STRINGS.research.rs5.name, desc:STRINGS.research.rs5.desc, cost:1, effect:'event_bonus',val:0.25},
  {id:'rs6', icon:'🌐',name:STRINGS.research.rs6.name, desc:STRINGS.research.rs6.desc, cost:3, effect:'global_pct', val:0.15},
  {id:'rs7', icon:'⏰',name:STRINGS.research.rs7.name, desc:STRINGS.research.rs7.desc, cost:2, effect:'tick_speed', val:0.20},
  {id:'rs8', icon:'🎯',name:STRINGS.research.rs8.name, desc:STRINGS.research.rs8.desc, cost:2, effect:'click_pct',  val:0.10},
  {id:'rs9', icon:'💎',name:STRINGS.research.rs9.name, desc:STRINGS.research.rs9.desc, cost:4, effect:'global_pct', val:0.20},
  {id:'rs10',icon:'🧬',name:STRINGS.research.rs10.name,desc:STRINGS.research.rs10.desc,cost:3, effect:'idle_pct',   val:0.15},
];

// ── RESEARCH BONUS ────────────────────────────────────
/**
 * Sums the `val` of all bought researches with a given effect key.
 * Called by game.js stat functions.
 * Examples:
 *   getResearchBonus('click_pct')  → 0.20  (if rs1 + rs8 both bought)
 *   getResearchBonus('crit_mult')  → 5     (if rs4 bought)
 */
function getResearchBonus(effect) {
  return RESEARCH
    .filter(r => r.effect === effect && STATE.researchBought[r.id])
    .reduce((sum, r) => sum + r.val, 0);
}

// ── PRESTIGE CONSTANTS ────────────────────────────────
const PRESTIGE_MIN = 1_000_000; // minimum totalEarned to allow prestige

// ── PRESTIGE REWARD ───────────────────────────────────
/**
 * How many stars the player earns for prestiging now.
 * Formula: floor(log₂(totalEarned / 100 000))
 * Examples: 1M → 3★,  2M → 4★,  4M → 5★,  10M → 6★
 * Returns 0 if below PRESTIGE_MIN.
 */
function calcPrestigeReward() {
  if (STATE.totalEarned < PRESTIGE_MIN) return 0;
  return Math.max(1, Math.floor(Math.log2(STATE.totalEarned / 100_000)));
}

// ── DO PRESTIGE ───────────────────────────────────────
function doPrestige() {
  const reward = calcPrestigeReward();
  if (reward <= 0) return;

  STATE.prestigeCount++;
  STATE.prestigeStars  += reward;
  STATE.researchPoints += 1;           // +1 RP per prestige
  STATE.lifetimeEarned += STATE.totalEarned;

  // Reset run-specific state
  STATE.resources     = 0;
  STATE.totalEarned   = 0;
  STATE.upgradeLevels = {};

  // Reward: one random card drop
  grantCard();

  // Persist and refresh
  saveGame();
  updateUI();
  renderUpgrades();
  renderResearch();
  // Force upgrade list rebuild (unlockAt checks against totalEarned)
  // (re-exported via upgrades.js private var reset)
  if (typeof _visibleIds !== 'undefined') { /* upgrades.js resets internally */ }

  // Show research section after first prestige
  document.getElementById('researchSection').style.display = 'block';

  showToast('🌟', `${STRINGS.prestige.toastPrefix}${reward}★${STRINGS.prestige.toastMid}${getPrestigeMult().toFixed(2)}`, 'rank-toast');
  checkAchievements();
}

// ── PRESTIGE UI UPDATE ────────────────────────────────
/**
 * Called from game.js updateUI() — keeps prestige panel in sync.
 */
function updatePrestigeUI() {
  const prestRew = calcPrestigeReward();
  const stars    = STATE.prestigeStars;
  const mult     = getPrestigeMult();

  // Prestige bar (top of page)
  const bar = document.getElementById('prestigeBar');
  if (stars > 0 || STATE.prestigeCount > 0) {
    bar.style.display = 'flex';
    document.getElementById('prestigeCount').textContent = stars;
    document.getElementById('prestigeMult').textContent  = '×' + mult.toFixed(2);
    document.getElementById('achBonusDisplay').textContent = '+' + getAchievementBonus() + '%';
  }

  // Progress bar toward first prestige
  const pw = document.getElementById('prestigeProgressWrap');
  if (STATE.prestigeCount === 0) {
    pw.style.display = 'block';
    document.getElementById('prestigeProgress').style.width =
      Math.min(100, (STATE.totalEarned / PRESTIGE_MIN) * 100) + '%';
  } else {
    pw.style.display = 'none';
  }

  // Prestige panel fields
  document.getElementById('prestigeRewardDisplay').textContent = prestRew > 0 ? '+' + prestRew : '0';
  document.getElementById('prestigeBtn').disabled = prestRew <= 0;

  const warn    = document.getElementById('prestigeWarn');
  const formula = document.getElementById('prestigeFormulaEl');
  if (STATE.totalEarned < PRESTIGE_MIN) {
    warn.textContent    = STRINGS.prestige.formulaRemainingPrefix + formatNum(PRESTIGE_MIN - STATE.totalEarned);
    formula.textContent = STRINGS.prestige.formulaNeedPrefix;
  } else {
    warn.textContent    = `${STRINGS.prestige.formulaReadyPrefix}${prestRew}${STRINGS.prestige.formulaReadyMid1}${prestRew * 10}${STRINGS.prestige.formulaReadyMid2}`;
    formula.textContent = STRINGS.prestige.formulaCalc(formatNum(STATE.totalEarned), prestRew);
  }

  // Perk display
  document.getElementById('perkMult').textContent = '×' + mult.toFixed(2);
  const cb = getCardBonus();
  document.getElementById('perkCards').textContent = '+' + Math.round((cb.clickMult + cb.idleMult) / 2 * 100) + '%';
  document.getElementById('perkAch').textContent   = '+' + getAchievementBonus() + '%';

  // History block
  if (STATE.prestigeCount > 0) {
    document.getElementById('prestigeHistory').style.display = 'flex';
    document.getElementById('histCount').textContent = STATE.prestigeCount;
    document.getElementById('histStars').textContent = stars;
    document.getElementById('histRP').textContent    = STATE.researchPoints;
  }

  // Research section visibility
  if (STATE.prestigeCount > 0 || STATE.researchPoints > 0)
    document.getElementById('researchSection').style.display = 'block';

  // RP counter inside research section
  const rpEl = document.getElementById('rpDisplay');
  if (rpEl) rpEl.textContent = STATE.researchPoints + STRINGS.researchUi.rpSuffix;
}

// ── RESEARCH RENDER ───────────────────────────────────
function renderResearch() {
  const list = document.getElementById('researchList');
  list.innerHTML = '';

  const rpEl = document.getElementById('rpDisplay');
  if (rpEl) rpEl.textContent = STATE.researchPoints + STRINGS.researchUi.rpSuffix;

  for (const res of RESEARCH) {
    const done      = !!STATE.researchBought[res.id];
    const canAfford = STATE.researchPoints >= res.cost;

    const card = document.createElement('div');
    card.className = 'research-card ' + (done ? 'researched' : canAfford ? 'can-research' : '');
    card.innerHTML = `
      <div class="research-icon">${res.icon}</div>
      <div class="research-info">
        <div class="research-name">${res.name}</div>
        <div class="research-desc">${res.desc}</div>
      </div>
      <div class="research-right">
        <div class="research-cost">${done ? '✅' : res.cost + STRINGS.researchUi.rpSuffix}</div>
        <div class="research-status">${done ? STRINGS.researchUi.researchedLabel : STRINGS.researchUi.researchAction}</div>
      </div>
    `;
    if (!done) card.addEventListener('click', () => buyResearch(res.id));
    list.appendChild(card);
  }
}

// ── BUY RESEARCH ─────────────────────────────────────
function buyResearch(id) {
  const res = RESEARCH.find(r => r.id === id);
  if (!res || STATE.researchBought[id]) return;
  if (STATE.researchPoints < res.cost) return;

  STATE.researchPoints    -= res.cost;
  STATE.researchBought[id] = true;

  renderResearch();
  updateUI();
  showToast(res.icon, STRINGS.researchUi.toastPrefix + res.name + STRINGS.researchUi.toastSuffix, 'rank-toast');
}