/* ═══════════════════════════════════════════════════════
   upgrades.js — Juego Clicker
   Responsibilities:
     - UPGRADES data array
     - Upgrade cost / visibility helpers
     - renderUpgrades()
     - buyUpgrade()
   Dependencies: i18n.js (STRINGS), save.js (STATE, formatNum),
     game.js (updateUI, checkAchievements, addResources)
═══════════════════════════════════════════════════════ */

// ── WORLDS CONFIG ────────────────────────────────────
// Extensible: each world will eventually own its own
// upgrade list, economy config, and background theme.
// Currently only 'base' exists.
const WORLDS = {
  base: { id: 'base', name: 'Inicio', icon: '⚡', unlockAt: 0 },
  // Future: nuclear: { id:'nuclear', name:'Núcleo', icon:'☢️', unlockAt:1e9 }
};

// ── UPGRADES DATA ────────────────────────────────────
// Fields:
//   id         – unique key, referenced in STATE.upgradeLevels
//   cat        – 'click' | 'passive' | 'global' | 'special'
//   icon       – display emoji
//   name/desc  – pulled from STRINGS.upgrades[id] (i18n.js) —
//                no hardcoded UI text lives in this file anymore
//   baseCost   – cost at level 0
//   growthRate – cost multiplier per level (1.18 = +18%/lvl)
//   maxLevel   – hard cap
//   unlockAt   – totalEarned threshold to show this upgrade
const UPGRADES = [
  // ── Click ──────────────────────────────────────────
  {id:'c1',cat:'click', icon:'👆',name:STRINGS.upgrades.c1.name,desc:STRINGS.upgrades.c1.desc,baseCost:15,     growthRate:1.18,maxLevel:30,unlockAt:0},
  {id:'c2',cat:'click', icon:'⚡', name:STRINGS.upgrades.c2.name,desc:STRINGS.upgrades.c2.desc,baseCost:120,    growthRate:1.18,maxLevel:25,unlockAt:80},
  {id:'c3',cat:'click', icon:'🔋',name:STRINGS.upgrades.c3.name,desc:STRINGS.upgrades.c3.desc,baseCost:800,    growthRate:1.18,maxLevel:20,unlockAt:500},
  {id:'c4',cat:'click', icon:'⚡',name:STRINGS.upgrades.c4.name,desc:STRINGS.upgrades.c4.desc,baseCost:8000,   growthRate:1.18,maxLevel:15,unlockAt:5000},
  {id:'c5',cat:'click', icon:'🌩️',name:STRINGS.upgrades.c5.name,desc:STRINGS.upgrades.c5.desc,baseCost:80000,  growthRate:1.18,maxLevel:10,unlockAt:50000},

  // ── Passive ────────────────────────────────────────
  {id:'p1',cat:'passive',icon:'🔄',name:STRINGS.upgrades.p1.name,desc:STRINGS.upgrades.p1.desc,baseCost:60,     growthRate:1.18,maxLevel:30,unlockAt:40},
  {id:'p2',cat:'passive',icon:'🌀',name:STRINGS.upgrades.p2.name,desc:STRINGS.upgrades.p2.desc,baseCost:400,    growthRate:1.18,maxLevel:25,unlockAt:300},
  {id:'p3',cat:'passive',icon:'🏭',name:STRINGS.upgrades.p3.name,desc:STRINGS.upgrades.p3.desc,baseCost:3000,   growthRate:1.18,maxLevel:20,unlockAt:2000},
  {id:'p4',cat:'passive',icon:'⚙️',name:STRINGS.upgrades.p4.name,desc:STRINGS.upgrades.p4.desc,baseCost:25000,  growthRate:1.18,maxLevel:15,unlockAt:15000},
  {id:'p5',cat:'passive',icon:'🔬',name:STRINGS.upgrades.p5.name,desc:STRINGS.upgrades.p5.desc,baseCost:250000, growthRate:1.18,maxLevel:12,unlockAt:150000},
  {id:'p6',cat:'passive',icon:'🛸',name:STRINGS.upgrades.p6.name,desc:STRINGS.upgrades.p6.desc,baseCost:2500000,growthRate:1.18,maxLevel:10,unlockAt:1500000},

  // ── Global multipliers ─────────────────────────────
  {id:'g1',cat:'global', icon:'💡',name:STRINGS.upgrades.g1.name,desc:STRINGS.upgrades.g1.desc,baseCost:200,    growthRate:1.22,maxLevel:10,unlockAt:150},
  {id:'g2',cat:'global', icon:'💎',name:STRINGS.upgrades.g2.name,desc:STRINGS.upgrades.g2.desc,baseCost:5000,   growthRate:1.22,maxLevel:10,unlockAt:3000},
  {id:'g3',cat:'global', icon:'🔮',name:STRINGS.upgrades.g3.name,desc:STRINGS.upgrades.g3.desc,baseCost:100000, growthRate:1.22,maxLevel:8, unlockAt:60000},
  {id:'g4',cat:'global', icon:'✨',name:STRINGS.upgrades.g4.name,desc:STRINGS.upgrades.g4.desc,baseCost:2000000,growthRate:1.22,maxLevel:6, unlockAt:1000000},

  // ── Special / synergy ──────────────────────────────
  {id:'s1',cat:'special',icon:'🎯',name:STRINGS.upgrades.s1.name,desc:STRINGS.upgrades.s1.desc,baseCost:1500,   growthRate:1.20,maxLevel:10,unlockAt:1000},
  {id:'s2',cat:'special',icon:'📈',name:STRINGS.upgrades.s2.name,desc:STRINGS.upgrades.s2.desc,baseCost:12000,  growthRate:1.20,maxLevel:5, unlockAt:8000},
  {id:'s3',cat:'special',icon:'⏱️',name:STRINGS.upgrades.s3.name,desc:STRINGS.upgrades.s3.desc,baseCost:50000,  growthRate:1.22,maxLevel:5, unlockAt:30000},
  {id:'s4',cat:'special',icon:'🌐',name:STRINGS.upgrades.s4.name,desc:STRINGS.upgrades.s4.desc,baseCost:400000, growthRate:1.22,maxLevel:5, unlockAt:200000},
  {id:'s5',cat:'special',icon:'🧬',name:STRINGS.upgrades.s5.name,desc:STRINGS.upgrades.s5.desc,baseCost:5000000,growthRate:1.25,maxLevel:3, unlockAt:3000000},
];

// CAT_LABELS now reads from the centralized STRINGS object
// (i18n.js) instead of hardcoding Ukrainian text here.
const CAT_LABELS = {
  click:   STRINGS.upgradeCategories.click,
  passive: STRINGS.upgradeCategories.passive,
  global:  STRINGS.upgradeCategories.global,
  special: STRINGS.upgradeCategories.special,
};

// ── HELPERS ───────────────────────────────────────────
/** Current level of an upgrade (0 if never bought). */
function getLevel(id) { return STATE.upgradeLevels[id] || 0; }

/** Cost to buy the next level. Returns Infinity if maxed. */
function getUpgradeCost(upg) {
  const lvl = getLevel(upg.id);
  if (lvl >= upg.maxLevel) return Infinity;
  return Math.floor(upg.baseCost * Math.pow(upg.growthRate, lvl));
}

/** Whether this upgrade is visible to the player yet. */
function isVisible(upg) { return STATE.totalEarned >= upg.unlockAt; }

// ── RENDER ────────────────────────────────────────────
let _visibleIds = '';

/**
 * Rebuilds the upgrades list DOM only when the set of
 * visible upgrades changes (cheap check on every 2-second tick).
 */
function renderUpgrades() {
  const nowV = UPGRADES.filter(isVisible).map(u => u.id).join(',');
  if (nowV === _visibleIds) return;
  _visibleIds = nowV;

  const container = document.getElementById('upgradesList');
  container.innerHTML = '';

  ['click', 'passive', 'global', 'special'].forEach(cat => {
    const catU   = UPGRADES.filter(u => u.cat === cat);
    const vis    = catU.filter(isVisible);
    const nextL  = catU.find(u => !isVisible(u));

    if (vis.length === 0 && !nextL) return;

    // Category header
    const hdr = document.createElement('div');
    hdr.className   = 'upg-category';
    hdr.textContent = CAT_LABELS[cat];
    container.appendChild(hdr);

    // Visible upgrade cards
    vis.forEach(upg => {
      const lvl     = getLevel(upg.id);
      const cost    = getUpgradeCost(upg);
      const maxed   = lvl >= upg.maxLevel;
      const canA    = STATE.resources >= cost;

      const card = document.createElement('div');
      card.className      = 'upgrade-card ' + (maxed ? 'maxed' : canA ? 'can-afford' : 'cant-afford');
      card.dataset.upgId  = upg.id;
      card.innerHTML = `
        <div class="upgrade-icon">${upg.icon}</div>
        <div class="upgrade-info">
          <div class="upgrade-name">${upg.name}</div>
          <div class="upgrade-desc">${upg.desc}</div>
        </div>
        <div class="upgrade-right">
          <div class="upgrade-cost">${maxed ? '—' : formatNum(cost)}</div>
          <div class="upgrade-level">${STRINGS.upgradeCard.levelPrefix}${lvl}/${upg.maxLevel}</div>
        </div>
        <div class="upgrade-badge badge-maxed">${STRINGS.upgradeCard.maxedBadge}</div>
      `;
      if (!maxed) card.addEventListener('click', () => buyUpgrade(upg.id));
      container.appendChild(card);
    });

    // "Next locked" teaser row
    if (nextL) {
      const locked = document.createElement('div');
      locked.className = 'upgrade-locked';
      locked.innerHTML = `
        <div class="upgrade-locked-icon">🔒</div>
        <div>
          <div class="upgrade-locked-text">${nextL.name}</div>
          <div class="upgrade-locked-req">${STRINGS.upgradeCard.lockedUnlockPrefix}${formatNum(nextL.unlockAt)}${STRINGS.upgradeCard.lockedUnlockSuffix}</div>
        </div>
      `;
      container.appendChild(locked);
    }
  });
}

// ── BUY ───────────────────────────────────────────────
function buyUpgrade(id) {
  const upg  = UPGRADES.find(u => u.id === id);
  const cost = getUpgradeCost(upg);
  if (getLevel(id) >= upg.maxLevel || STATE.resources < cost) return;

  STATE.resources     -= cost;
  STATE.upgradeLevels[id] = (STATE.upgradeLevels[id] || 0) + 1;
  STATE.totalUpgradesBought = (STATE.totalUpgradesBought || 0) + 1;

  // Flash animation on the card
  const card = document.querySelector(`[data-upg-id="${id}"]`);
  if (card) {
    card.classList.add('just-bought');
    setTimeout(() => card.classList.remove('just-bought'), 380);
  }

  _visibleIds = ''; // force re-render (new unlocks may appear)
  renderUpgrades();
  updateUI();
  checkAchievements();
}