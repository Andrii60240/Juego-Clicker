/* ═══════════════════════════════════════════════════════
   game.js — Juego Clicker
   Responsibilities:
     - Stat calculators (getPerSec, getClickValue, multipliers)
     - Random events system
     - Critical click system
     - Rank system
     - doClick(), addResources()
     - gameTick() — main loop
     - updateUI() — full UI refresh
     - switchTab(), showToast()
     - window.onload init
   Dependencies (must load before this file):
     i18n.js, save.js, upgrades.js, achievements.js, cards.js, prestige.js
═══════════════════════════════════════════════════════ */

// ═══════════════════════════════════════════════════════
// RANKS
// Names pulled from STRINGS.ranks (i18n.js). Thresholds are
// pure game balance and are completely unchanged.
// ═══════════════════════════════════════════════════════
const RANKS = [
  { name:STRINGS.ranks.novice,     icon:'🌱', threshold:0        },
  { name:STRINGS.ranks.enthusiast, icon:'⚡', threshold:500       },
  { name:STRINGS.ranks.specialist, icon:'🔋', threshold:10000     },
  { name:STRINGS.ranks.expert,     icon:'🌀', threshold:100000    },
  { name:STRINGS.ranks.magnate,    icon:'🏭', threshold:1000000   },
  { name:STRINGS.ranks.legend,     icon:'💎', threshold:10000000  },
  { name:STRINGS.ranks.absolute,   icon:'✨', threshold:1e9       },
];

function getCurrentRank(earned) {
  let r = RANKS[0];
  for (const rk of RANKS) {
    if (earned >= rk.threshold) r = rk;
    else break;
  }
  return r;
}

// ═══════════════════════════════════════════════════════
// STAT CALCULATORS
// All income multipliers stack here. Every modifier in
// the game flows through these functions so the balance
// has a single place to audit.
// ═══════════════════════════════════════════════════════

// ── Upgrade-level helpers (shortcuts) ─────────────────
function totalClickLevels() {
  return ['c1','c2','c3','c4','c5'].reduce((s, id) => s + getLevel(id), 0);
}
function totalPassiveLevels() {
  return ['p1','p2','p3','p4','p5','p6'].reduce((s, id) => s + getLevel(id), 0);
}

// ── Multipliers ────────────────────────────────────────

/** Global efficiency from g1–g4 + research global_pct. Additive stack. */
function getGlobalEffMult() {
  const g = getLevel('g1')*0.15 + getLevel('g2')*0.20
          + getLevel('g3')*0.25 + getLevel('g4')*0.30;
  return 1 + g + getResearchBonus('global_pct');
}

/** Prestige star bonus: each star = +10% to all income. */
function getPrestigeMult() {
  return 1 + STATE.prestigeStars * 0.10;
}

/** s3 upgrade + research tick_speed bonus. */
function getAccelerationMult() {
  return (1 + getLevel('s3') * 0.10) * (1 + getResearchBonus('tick_speed'));
}

/** s4 network: each passive level contributes ×1.02 per s4 level. */
function getNetworkMult() {
  const s4 = getLevel('s4');
  if (!s4) return 1;
  return Math.pow(1 + s4 * 0.02, totalPassiveLevels());
}

/** 1 + achievement bonus% + research click_pct. */
function getCardClickMult() {
  return 1 + getCardBonus().clickMult + getResearchBonus('click_pct');
}

/** 1 + idle card bonus + research idle_pct. */
function getCardIdleMult() {
  return 1 + getCardBonus().idleMult + getResearchBonus('idle_pct');
}

/** 1 + total achievement bonus / 100. */
function getAchMult() {
  return 1 + getAchievementBonus() / 100;
}

// ── Per-second passive income ──────────────────────────
function getPerSec() {
  // Flat contributions from passive upgrade levels
  const base = getLevel('p1')*0.3  + getLevel('p2')*1.5
             + getLevel('p3')*8    + getLevel('p4')*40
             + getLevel('p5')*200  + getLevel('p6')*1000;

  // s2: each click upgrade level adds +2% to passive per s2 level
  const s2 = 1 + getLevel('s2') * 0.02 * totalClickLevels();

  // s5: each prestige star adds +1% per s5 level
  const s5 = 1 + getLevel('s5') * STATE.prestigeStars * 0.01;

  return base * s2 * s5
    * getGlobalEffMult()
    * getPrestigeMult()
    * getAccelerationMult()
    * getNetworkMult()
    * getCardIdleMult()
    * getAchMult()
    * getEventMult();
}

// ── Click value ────────────────────────────────────────
function getClickValue(isCrit) {
  // Flat click upgrades
  const flat = 1
    + getLevel('c1')
    + getLevel('c2') * 3
    + getLevel('c3') * 10
    + getLevel('c4') * 50
    + getLevel('c5') * 200;

  // s1 synergy: click gains % of passive income
  const withS1 = flat + getPerSec() * getLevel('s1') * 0.05;

  // s5 star bonus to click
  const s5 = 1 + getLevel('s5') * STATE.prestigeStars * 0.01;

  const base = withS1 * s5
    * getGlobalEffMult()
    * getPrestigeMult()
    * getCardClickMult()
    * getAchMult()
    * getEventMult();

  return isCrit ? base * getCritMult() : base;
}

// ═══════════════════════════════════════════════════════
// CRITICAL CLICKS
// ═══════════════════════════════════════════════════════
function getCritChance() { return 0.05 + getResearchBonus('crit_chance'); }
function getCritMult()   { return 10   + getResearchBonus('crit_mult');   }

let _critCooldown = false;

/** Returns true if this click is a critical hit. */
function checkCrit() {
  if (_critCooldown) return false;
  if (Math.random() < getCritChance()) {
    _critCooldown = true;
    setTimeout(() => { _critCooldown = false; }, 200);
    return true;
  }
  return false;
}

function showCritEffect() {
  const el = document.getElementById('critOverlay');
  el.classList.remove('show');
  void el.offsetWidth; // reflow to restart animation
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 800);
  STATE._gotCrit = true;
  checkAchievements();
}

// ═══════════════════════════════════════════════════════
// RANDOM EVENTS
// name/desc pulled from STRINGS.events[id] (i18n.js).
// duration/effect/val are pure game balance — unchanged.
// ═══════════════════════════════════════════════════════
const EVENTS = [
  { id:'ev1', icon:'⚡',  name:STRINGS.events.ev1.name, desc:STRINGS.events.ev1.desc, duration:30, effect:'income_mult',  val:5   },
  { id:'ev2', icon:'🌟',  name:STRINGS.events.ev2.name, desc:STRINGS.events.ev2.desc, duration:60, effect:'income_mult',  val:1.5 },
  { id:'ev3', icon:'🎁',  name:STRINGS.events.ev3.name, desc:STRINGS.events.ev3.desc, duration:0,  effect:'instant_bonus',val:0   },
  { id:'ev4', icon:'👆',  name:STRINGS.events.ev4.name, desc:STRINGS.events.ev4.desc, duration:0,  effect:'golden_click', val:100 },
  { id:'ev5', icon:'🔮',  name:STRINGS.events.ev5.name, desc:STRINGS.events.ev5.desc, duration:45, effect:'income_mult',  val:3   },
  { id:'ev6', icon:'💫',  name:STRINGS.events.ev6.name, desc:STRINGS.events.ev6.desc, duration:45, effect:'income_mult',  val:2   },
];

let _activeEvent  = null;  // { def, endsAt, mult }
let _nextEventAt  = 0;     // timestamp when next event fires
let _goldenClick  = false; // golden click pending

function scheduleNextEvent() {
  // Next event in 2–5 minutes
  _nextEventAt = Date.now() + (120 + Math.random() * 180) * 1000;
}

function triggerRandomEvent() {
  const ev = EVENTS[Math.floor(Math.random() * EVENTS.length)];
  STATE._gotEvent = true;

  const eventBonus = 1 + getResearchBonus('event_bonus');

  if (ev.effect === 'instant_bonus') {
    const bonus = getPerSec() * 60 * eventBonus;
    addResources(bonus);
    showToast(ev.icon, ev.name + '!' + ' +' + formatNum(bonus) + STRINGS.toasts.eventPowerSuffix, 'event-toast');
    _spawnEventFloater('+' + formatNum(bonus));

  } else if (ev.effect === 'golden_click') {
    _goldenClick = true;
    document.getElementById('clickBtn').classList.add('golden-ready');
    showToast(ev.icon, ev.name + '! ' + ev.desc, 'event-toast');

  } else if (ev.effect === 'income_mult') {
    _activeEvent = { def: ev, endsAt: Date.now() + ev.duration * 1000, mult: ev.val * eventBonus };
    showToast(ev.icon, ev.name + '! ' + ev.desc, 'event-toast');
    document.getElementById('eventBanner').style.display = 'block';
    document.getElementById('eventBannerIcon').textContent = ev.icon;
    document.getElementById('eventBannerText').textContent = ev.name + ': ' + ev.desc;
  }

  scheduleNextEvent();
  checkAchievements();
}

/** Returns the current event income multiplier (1 if none active). */
function getEventMult() {
  if (!_activeEvent) return 1;
  if (Date.now() >= _activeEvent.endsAt) {
    _activeEvent = null;
    document.getElementById('eventBanner').style.display = 'none';
    return 1;
  }
  return _activeEvent.mult;
}

function _spawnEventFloater(text) {
  const r  = document.getElementById('clickBtn').getBoundingClientRect();
  const el = document.createElement('div');
  el.className  = 'floater event-bonus';
  el.textContent = text;
  el.style.left = (r.left + r.width / 2 - 30) + 'px';
  el.style.top  = (r.top  + r.height / 2)      + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

// ═══════════════════════════════════════════════════════
// CLICK HANDLER
// ═══════════════════════════════════════════════════════
function doClick(evt) {
  STATE.totalClicks++;

  if (_goldenClick) {
    // Consume golden click
    const val = getClickValue(false) * 100;
    addResources(val);
    _goldenClick = false;
    document.getElementById('clickBtn').classList.remove('golden-ready');
    spawnFloater(evt, '×100! +' + formatNum(val, 1), 'crit');
    showToast('🌟', STRINGS.toasts.goldenClickPrefix + formatNum(val), 'crit-toast');

  } else {
    const isCrit = checkCrit();
    const val    = getClickValue(isCrit);
    addResources(val);
    if (isCrit) {
      showCritEffect();
      spawnFloater(evt, STRINGS.toasts.critPrefix + formatNum(val, 1), 'crit');
    } else {
      spawnFloater(evt, '+' + formatNum(val, 1), '');
    }
  }

  // Button pulse animation
  const btn = document.getElementById('clickBtn');
  btn.classList.remove('pulse');
  void btn.offsetWidth;
  btn.classList.add('pulse');

  checkAchievements();
}

/** Spawns a floating damage number at the click position. */
function spawnFloater(evt, text, cls) {
  const el = document.createElement('div');
  el.className  = 'floater' + (cls ? ' ' + cls : '');
  el.textContent = text;

  let x, y;
  if (evt && evt.clientX) {
    x = evt.clientX;
    y = evt.clientY;
  } else {
    const r = document.getElementById('clickBtn').getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top  + r.height / 2;
  }
  el.style.left = (x + (Math.random() * 50 - 25)) + 'px';
  el.style.top  = (y - 10) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

// ── Resources helper ───────────────────────────────────
function addResources(amount) {
  STATE.resources   += amount;
  STATE.totalEarned += amount;
}

// ═══════════════════════════════════════════════════════
// GAME LOOP  (10 fps via 100 ms interval)
// ═══════════════════════════════════════════════════════
function gameTick() {
  const now = Date.now();
  const dt  = Math.min((now - STATE.lastTick) / 1000, 10); // cap at 10s
  STATE.lastTick = now;
  STATE.playtimeSeconds = (STATE.playtimeSeconds || 0) + dt;

  // Passive income
  const ps = getPerSec();
  if (ps > 0) addResources(ps * dt);

  // Random events
  if (_nextEventAt > 0 && now >= _nextEventAt) triggerRandomEvent();

  // Auto-save every 10 seconds
  if (now - STATE.lastSave > 10000) {
    saveGame();
    STATE.lastSave = now;
  }

  updateUI();
  checkAchievements();
}

// ═══════════════════════════════════════════════════════
// RANK SYSTEM
// ═══════════════════════════════════════════════════════
function checkRank() {
  const total   = (STATE.lifetimeEarned || 0) + STATE.totalEarned;
  const newRank = getCurrentRank(total);
  const newIdx  = RANKS.indexOf(newRank);

  if (newIdx > (STATE.rankIndex || 0)) {
    STATE.rankIndex = newIdx;

    // Show rank-up overlay
    document.getElementById('rankOverlayIcon').textContent = newRank.icon;
    document.getElementById('rankOverlayName').textContent = newRank.name;
    document.getElementById('rankOverlaySub').textContent  = STRINGS.rankOverlay.subtitlePrefix + newRank.name + STRINGS.rankOverlay.subtitleSuffix;
    document.getElementById('rankOverlay').classList.add('show');

    // Flash the badge
    const badge = document.getElementById('rankBadge');
    badge.classList.remove('rank-up');
    void badge.offsetWidth;
    badge.classList.add('rank-up');
  }

  document.getElementById('rankBadge').textContent = newRank.icon + ' ' + newRank.name;
}

function closeRankOverlay() {
  document.getElementById('rankOverlay').classList.remove('show');
}

// ═══════════════════════════════════════════════════════
// UI UPDATE  (called every tick from gameTick)
// ═══════════════════════════════════════════════════════
let _prevRes = -1;

function updateUI() {
  const res = STATE.resources;
  const ps  = getPerSec();
  const pc  = getClickValue(false);

  // ── Resource counter ─────────────────────────────────
  if (Math.abs(res - _prevRes) > 0.005) {
    document.getElementById('resDisplay').textContent = formatNum(res);
    _prevRes = res;
  }
  document.getElementById('psDisplay').textContent = formatNum(ps, 1) + STRINGS.stats.perSecSuffix;
  document.getElementById('pcDisplay').textContent = STRINGS.stats.perClickPrefix + formatNum(pc, 1) + STRINGS.stats.perClickSuffix;
  document.getElementById('critChanceLabel').textContent =
    STRINGS.clickButton.critPrefix + Math.round(getCritChance() * 100) + '% ×' + getCritMult();

  // ── Prestige panel (delegated to prestige.js) ─────────
  updatePrestigeUI();

  // ── Active event banner timer ─────────────────────────
  if (_activeEvent) {
    const sec = Math.max(0, Math.ceil((_activeEvent.endsAt - Date.now()) / 1000));
    document.getElementById('eventBannerTimer').textContent = sec + STRINGS.eventBanner.secondsSuffix;
    if (sec === 0) {
      _activeEvent = null;
      document.getElementById('eventBanner').style.display = 'none';
    }
  }

  // ── Achievement bonus display ─────────────────────────
  document.getElementById('achBonusVal').textContent = '+' + getAchievementBonus() + '%';

  // ── Upgrade card affordability (live update) ──────────
  document.querySelectorAll('[data-upg-id]').forEach(card => {
    const id   = card.dataset.upgId;
    const upg  = UPGRADES.find(u => u.id === id);
    const lvl  = getLevel(id);
    const cost = getUpgradeCost(upg);

    card.querySelector('.upgrade-cost').textContent  = cost === Infinity ? '—' : formatNum(cost);
    card.querySelector('.upgrade-level').textContent = STRINGS.upgradeCard.levelPrefix + lvl + '/' + upg.maxLevel;

    if      (lvl >= upg.maxLevel)  card.className = 'upgrade-card maxed';
    else if (res >= cost)          card.className = 'upgrade-card can-afford';
    else                           card.className = 'upgrade-card cant-afford';
  });

  checkRank();
}

// ═══════════════════════════════════════════════════════
// TOAST QUEUE
// Shows notifications one at a time (no stacking overlap).
// ═══════════════════════════════════════════════════════
let _toastTimer = null;
let _toastQueue = [];

function showToast(icon, msg, cls) {
  _toastQueue.push({ icon, msg, cls });
  if (_toastQueue.length === 1) _flushToast();
}

function _flushToast() {
  if (!_toastQueue.length) return;
  const { icon, msg, cls } = _toastQueue[0];
  const t = document.getElementById('toast');
  t.className = 'toast' + (cls ? ' ' + cls : '');
  document.getElementById('toastIcon').textContent = icon;
  document.getElementById('toastMsg').textContent  = msg;
  t.classList.add('show');
  if (_toastTimer) clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    t.classList.remove('show');
    _toastQueue.shift();
    setTimeout(_flushToast, 350);
  }, 3200);
}

// ═══════════════════════════════════════════════════════
// TABS
// ═══════════════════════════════════════════════════════
function switchTab(name, btn) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.panel-section').forEach(p => p.classList.remove('visible'));
  btn.classList.add('active');

  const panelId = 'tab' + name.charAt(0).toUpperCase() + name.slice(1);
  document.getElementById(panelId).classList.add('visible');

  // Clear notification badges when the player visits the tab
  if (name === 'achievements') {
    const b = document.getElementById('achTabBadge');
    b.classList.remove('visible');
    _achNewCount = 0;
  }
  if (name === 'cards') {
    document.getElementById('cardTabBadge').classList.remove('visible');
  }
  if (name === 'prestige') {
    renderResearch();
  }
}

// ═══════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════
let _unlockCheckInterval = null;

window.addEventListener('load', () => {
  // 1. Restore save (or start fresh)
  loadGame();

  // 2. Initial renders
  renderUpgrades();
  renderAchievements();
  renderCards();

  if (STATE.prestigeCount > 0 || STATE.researchPoints > 0) {
    document.getElementById('researchSection').style.display = 'block';
    renderResearch();
  }

  // 3. First full UI pass
  updateUI();
  checkAchievements();

  // 4. Schedule first random event
  scheduleNextEvent();

  // 5. Start loops
  setInterval(gameTick, 100);                          // main loop, 10 fps

  _unlockCheckInterval = setInterval(() => {
    // Force upgrade list rebuild every 2 s so newly reachable
    // upgrades appear without waiting for a click.
    if (typeof _visibleIds !== 'undefined') {
      // Poke upgrades.js to re-evaluate visibility
      const marker = document.getElementById('upgradesList');
      if (marker) {
        // Reset upgrades.js cache via a tiny trick:
        // overwrite the module-level sentinel so renderUpgrades runs
        window._forceUpgradeRender && window._forceUpgradeRender();
      }
    }
  }, 2000);

  setInterval(saveGame, 10000);                        // auto-save

  // 6. PWA service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .catch(e => console.warn('[PWA] SW registration failed:', e));
  }
});

// Save on exit
window.addEventListener('beforeunload', saveGame);
window.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });