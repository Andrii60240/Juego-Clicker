/* ═══════════════════════════════════════════════════════
   save.js — Потужність
   Responsibilities:
     - Central STATE object (single source of truth)
     - Number formatter
     - saveGame() / loadGame()
   Dependencies: none (loaded first)
═══════════════════════════════════════════════════════ */

// ── SAVE VERSION ─────────────────────────────────────
// Bump this when STATE shape changes incompatibly.
// loadGame() handles migration from the previous version.
const SAVE_VERSION = 4;
const SAVE_KEY     = 'potuzhnist_save';

// ── STATE ─────────────────────────────────────────────
// One object. Every module reads/writes this directly.
// Never replace the object reference — mutate in place.
const STATE = {
  // Core economy
  resources:           0,
  totalEarned:         0,   // earned this prestige run
  lifetimeEarned:      0,   // all-time (survives prestige)

  // Prestige
  prestigeCount:       0,
  prestigeStars:       0,
  researchPoints:      0,
  researchBought:      {},  // { researchId: true }

  // Upgrades
  upgradeLevels:       {},  // { upgradeId: level }

  // Stats for achievements / ranks
  totalClicks:         0,
  totalUpgradesBought: 0,
  playtimeSeconds:     0,
  rankIndex:           0,

  // Systems
  achievements:        {},  // { achId: true }
  cards:               {},  // { cardId: count }

  // Flags (set at runtime, persisted for achievement checks)
  _gotCrit:            false,
  _gotEvent:           false,

  // Internal
  lastTick:            Date.now(),
  lastSave:            Date.now(),
  version:             SAVE_VERSION,
};

// ── NUMBER FORMATTER ──────────────────────────────────
const _SFX = [
  {v:1e18,s:'Qi'},{v:1e15,s:'Qa'},{v:1e12,s:'T'},
  {v:1e9,s:'B'},{v:1e6,s:'M'},{v:1e3,s:'K'},
];

/**
 * formatNum(n, dec?)
 * Converts a number to a short string: 1500 → "1.50K", 2e6 → "2.00M"
 * dec: forced decimal places (optional; auto if omitted)
 */
function formatNum(n, dec) {
  if (!isFinite(n) || isNaN(n)) return '0';
  if (n < 0) return '-' + formatNum(-n, dec);
  for (const {v, s} of _SFX) {
    if (n >= v) {
      const d = dec !== undefined ? dec : (n >= v * 100 ? 1 : 2);
      return (n / v).toFixed(d) + s;
    }
  }
  return dec !== undefined ? n.toFixed(dec) : String(Math.floor(n));
}

// ── SAVE ─────────────────────────────────────────────
function saveGame() {
  try {
    STATE.lastSave = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(STATE));
  } catch (e) {
    // Storage quota exceeded or private mode — fail silently
  }
}

// ── LOAD ─────────────────────────────────────────────
/**
 * Returns true if a save was found and loaded.
 * Handles migration from version 3 → 4.
 */
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);

    // ── Migration: v3 → v4 ───────────────────────────
    // v4 added: achievements, cards, research, rank,
    //           totalClicks, totalUpgradesBought, playtimeSeconds
    if (saved.version === 3) {
      Object.assign(STATE, saved);
      STATE.version             = SAVE_VERSION;
      STATE.totalClicks         = 0;
      STATE.totalUpgradesBought = 0;
      STATE.playtimeSeconds     = 0;
      STATE.achievements        = {};
      STATE.cards               = {};
      STATE.researchBought      = {};
      STATE.researchPoints      = 0;
      STATE.rankIndex           = 0;
      STATE._gotCrit            = false;
      STATE._gotEvent           = false;
      STATE.lastTick            = Date.now();
      // showToast is defined in game.js; defer so it exists
      setTimeout(() => showToast('⬆️', 'Збереження оновлено до v4! Прогрес збережено.', 'rank-toast'), 100);
      return true;
    }

    // ── Unknown / incompatible version ───────────────
    if (saved.version !== SAVE_VERSION) {
      localStorage.removeItem(SAVE_KEY);
      return false;
    }

    // ── Normal load ──────────────────────────────────
    Object.assign(STATE, saved);
    STATE.lastTick = Date.now();

    // Offline income (capped at 4 hours)
    const offSec = Math.min((Date.now() - (saved.lastSave || Date.now())) / 1000, 14400);
    if (offSec > 15) {
      // getPerSec() is defined in game.js; safe because loadGame
      // is called after all scripts are parsed.
      const earned = getPerSec() * offSec;
      if (earned > 0) {
        addResources(earned);
        setTimeout(() => showToast('⏳', 'Офлайн: +' + formatNum(earned) + ' за ' + Math.floor(offSec / 60) + ' хв'), 100);
      }
    }
    return true;
  } catch (e) {
    return false;
  }
}