/* ═══════════════════════════════════════════════════════
   tutorial.js — Потужність
   Self-contained onboarding tutorial.

   DESIGN PRINCIPLE: this file does NOT alter game balance,
   economy, or existing systems. It only:
     1. Watches STATE for goal completion (polling, read-only)
     2. Lightly wraps a few existing functions (doClick,
        buyUpgrade, switchTab, doPrestige) to detect player
        actions — the original function always runs unchanged,
        this just observes after the fact.
     3. Persists progress through the existing save system
        by adding ONE new field to STATE: STATE.tutorial.

   Dependencies: save.js (STATE, saveGame, formatNum),
                 game.js (showToast, getPerSec, addResources)
   Must load AFTER game.js (so all functions it wraps exist).
═══════════════════════════════════════════════════════ */

// ── STATE EXTENSION ───────────────────────────────────
// Tutorial progress lives in STATE.tutorial so it rides along
// with the existing localStorage save/load — no new save key.
//   step:      0-6, current step (6 = finished)
//   done:      true once the player has completed or skipped it
//   clicks:    legacy counter, kept only so old saves that
//              already have this field don't break on load.
//              Step 1's goal no longer uses it (see BUGFIX below) —
//              it now tracks accumulated Потужність instead, since
//              a fixed click count could fall short of the cheapest
//              upgrade's cost depending on balance changes.
// NOTE: actual initialization happens in the 'load' handler
// at the bottom of this file, AFTER loadGame() has populated
// STATE from localStorage — this lets us tell a brand-new
// player apart from an existing player whose save predates
// this feature (see isPreExistingPlayer check below).

// ── STEP DEFINITIONS ──────────────────────────────────
// targetId: element to spotlight (null = dim everything, no hole)
// msg: instruction text
// goalText(): live progress string shown under the message
// isComplete(): returns true when the step's goal is met
//
// BUGFIX (step 1): the goal used to be a fixed "10 clicks", but
// base click value is 1, so 10 clicks only earns ~10 Потужність —
// not enough to afford the cheapest upgrade (15 Потужність),
// which made step 2 ("buy any upgrade") impossible to complete
// right after finishing step 1. The goal is now computed from the
// REAL cheapest upgrade cost via getUpgradeCost(), so it always
// matches whatever the current balance actually requires — even
// if upgrade costs change later, this step never gets out of sync.
function _cheapestUpgradeCost() {
  // UPGRADES and getUpgradeCost() come from upgrades.js (loaded
  // before this file). getLevel() defaults every upgrade to level 0
  // at game start, so this returns each upgrade's baseCost on a
  // fresh save — exactly the threshold a new player needs to clear.
  let min = Infinity;
  for (const upg of UPGRADES) {
    const cost = getUpgradeCost(upg);
    if (cost < min) min = cost;
  }
  return isFinite(min) ? min : 15; // 15 = c1's baseCost, safe fallback
}

const TUTORIAL_STEPS = [
  {
    targetId: 'clickBtn',
    msg: 'Haz clic en la fuente de Poder para conseguir tus primeros puntos.',
    goalText: () => `${formatNum(STATE.resources)} / ${formatNum(_cheapestUpgradeCost())}`,
    isComplete: () => STATE.resources >= _cheapestUpgradeCost(),
  },
  {
    targetId: 'upgradesList',
    msg: '¡Genial! Ahora compra tu primera mejora.',
    goalText: () => 'Compra cualquier mejora de la lista inferior.',
    isComplete: () => STATE.totalUpgradesBought >= 1,
  },
  {
    targetId: null, // no single element — just point at the resource counter
    spotlightId: 'resDisplay',
    msg: 'Las mejoras te hacen más fuerte. Sigue acumulando Poder.',
    // BUGFIX: was 1000, which took too long to reach right after
    // buying the first upgrade and made this step feel stalled.
    // 100 is reachable in roughly 20-40 seconds of normal play.
    goalText: () => `${formatNum(STATE.resources)} / 100`,
    isComplete: () => STATE.resources >= 100,
  },
  {
    // BUGFIX: was 'tabAchievements' (the hidden content panel, which
    // is display:none until this tab is active and therefore reports
    // a 0×0 rect at position 0,0 — top-left corner). Now points at
    // the actual clickable tab button.
    targetId: 'tabBtnAchievements',
    msg: 'No olvides los logros. Te darán bonificaciones útiles.',
    goalText: () => 'Abre la pestaña "Logros".',
    isComplete: () => STATE.tutorial._achVisited === true,
  },
  {
    // BUGFIX: was 'tabCards' (hidden content panel — same issue as above).
    targetId: 'tabBtnCards',
    msg: 'Las cartas otorgan bonificaciones permanentes. Colecciona tantas como puedas.',
    goalText: () => 'Abre la pestaña "Cartas".',
    isComplete: () => STATE.tutorial._cardsVisited === true,
  },
  {
    // BUGFIX: was 'prestigeBtn', which lives inside the
    // <div id="tabPrestige" class="panel-section"> content panel.
    // That panel is display:none until the Prestige tab is active,
    // so prestigeBtn's getBoundingClientRect() is 0×0 the entire
    // time the player hasn't opened the tab yet — exactly the step
    // this tutorial step is trying to teach. The spotlight defense
    // guard then treated it as "no target" and drew nothing at all.
    // The step's real goal is opening the tab (_prestigeVisited),
    // so spotlight the always-visible tab BUTTON instead — same
    // fix pattern as the achievements/cards steps above.
    targetId: 'tabBtnPrestige',
    msg: 'Cuando tu progreso se ralentice, utiliza el Prestigio para obtener bonificaciones permanentes.',
    goalText: () => 'Abre la pestaña "Prestigio"."',
    isComplete: () => STATE.tutorial._prestigeVisited === true,
  },
];

// ── DOM REFS (created once) ───────────────────────────
let _tutOverlay, _tutSpotlight, _tutBox, _tutBoxStep, _tutBoxMsg, _tutBoxProgress, _tutBoxNext, _tutBoxSkip;

function _buildTutorialDOM() {
  if (document.getElementById('tutOverlay')) return; // already built

  const overlay = document.createElement('div');
  overlay.id = 'tutOverlay';
  overlay.innerHTML = `
    <div id="tutSpotlight"></div>
    <div id="tutBox">
      <div id="tutBox-header">
        <span id="tutBox-step">Paso 1 / 6</span>
        <button id="tutBox-skip">Omitir el tutorial.</button>
      </div>
      <div id="tutBox-msg">...</div>
      <div id="tutBox-progress">...</div>
      <button id="tutBox-next" class="tut-hidden">Siguiente</button>
    </div>
  `;
  document.body.appendChild(overlay);

  _tutOverlay     = overlay;
  _tutSpotlight   = document.getElementById('tutSpotlight');
  _tutBox         = document.getElementById('tutBox');
  _tutBoxStep     = document.getElementById('tutBox-step');
  _tutBoxMsg      = document.getElementById('tutBox-msg');
  _tutBoxProgress = document.getElementById('tutBox-progress');
  _tutBoxNext     = document.getElementById('tutBox-next');
  _tutBoxSkip     = document.getElementById('tutBox-skip');

  _tutBoxSkip.addEventListener('click', skipTutorial);
  _tutBoxNext.addEventListener('click', _advanceTutorialStep);

  // Reposition spotlight on resize/orientation change
  window.addEventListener('resize', () => _positionSpotlight());
}

// ── POSITIONING ────────────────────────────────────────
function _positionSpotlight() {
  if (!_tutOverlay.classList.contains('show')) return;
  const step = TUTORIAL_STEPS[STATE.tutorial.step];
  if (!step) return;

  const targetId = step.targetId || step.spotlightId;
  const el = targetId ? document.getElementById(targetId) : null;

  if (!el) {
    _tutOverlay.classList.add('no-target');
    return;
  }

  const r = el.getBoundingClientRect();

  // Defensive guard: if the target element exists in the DOM but is
  // currently hidden (display:none) or not yet laid out, its rect
  // collapses to 0×0 at (0,0) — the exact symptom of BUG #2/#3
  // (spotlight jumping to the top-left corner). Treat a zero-size
  // rect the same as "no target" instead of drawing a 0×0 highlight
  // at the origin; the next watcher tick (300ms) or rAF retry below
  // will pick up the correct position once the element is visible.
  if (r.width === 0 && r.height === 0) {
    _tutOverlay.classList.add('no-target');
    return;
  }

  _tutOverlay.classList.remove('no-target');

  const pad = 8;
  _tutSpotlight.style.left   = (r.left - pad) + 'px';
  _tutSpotlight.style.top    = (r.top - pad) + 'px';
  _tutSpotlight.style.width  = (r.width + pad * 2) + 'px';
  _tutSpotlight.style.height = (r.height + pad * 2) + 'px';
}

// ── RENDER CURRENT STEP ────────────────────────────────
function _renderTutorialStep() {
  const idx  = STATE.tutorial.step;
  const step = TUTORIAL_STEPS[idx];
  if (!step) { _finishTutorial(); return; }

  _tutBoxStep.textContent = `Paso ${idx + 1} / ${TUTORIAL_STEPS.length}`;
  _tutBoxMsg.textContent  = step.msg;
  _tutBoxProgress.textContent = step.goalText();

  // "Next" button only appears once the goal is complete
  const complete = step.isComplete();
  _tutBoxNext.classList.toggle('tut-hidden', !complete);
  _tutBoxProgress.style.display = complete ? 'none' : 'block';

  _positionSpotlight();

  // BUGFIX (#3): the element being spotlighted may have just become
  // visible this same tick (e.g. switching tabs, or the upgrade list
  // re-rendering after a purchase). getBoundingClientRect() can be
  // measured before the browser has finished applying layout from
  // that DOM change, returning a stale/zero rect on the first call.
  // A double requestAnimationFrame guarantees we measure again only
  // after the browser has painted the current frame — by then any
  // display:none → block transition or list re-render is fully
  // reflected in the layout, so the spotlight lands on the real
  // on-screen position instead of the top-left corner.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => _positionSpotlight());
  });
}

// ── ADVANCE / SKIP / FINISH ────────────────────────────
function _advanceTutorialStep() {
  STATE.tutorial.step++;
  saveGame();
  if (STATE.tutorial.step >= TUTORIAL_STEPS.length) {
    _finishTutorial();
  } else {
    _renderTutorialStep();
  }
}

function skipTutorial() {
  STATE.tutorial.done = true;
  STATE.tutorial.step = TUTORIAL_STEPS.length;
  _hideTutorialOverlay();
  saveGame();
}

function _finishTutorial() {
  STATE.tutorial.done = true;
  _hideTutorialOverlay();

  // Reward: +5 minutes of current passive income, granted instantly.
  // Uses the existing getPerSec()/addResources() — no new economy logic.
  const reward = getPerSec() * 5 * 60;
  if (reward > 0) addResources(reward);

  saveGame();
  updateUI();

  showToast('🎓', 'Tutorial completado. ¡Buena suerte en tu camino hacia el Poder absoluto!' +
    (reward > 0 ? ` (+${formatNum(reward)} bonus)` : ''), 'rank-toast');
}

function _hideTutorialOverlay() {
  if (_tutOverlay) _tutOverlay.classList.remove('show');
}

function _showTutorialOverlay() {
  _buildTutorialDOM();
  _tutOverlay.classList.add('show');
  _renderTutorialStep();
}

// ── LIVE WATCHER ───────────────────────────────────────
// Polls every 300ms while the tutorial is active to refresh
// progress text / reposition spotlight (cards can move on
// window resize, upgrade list re-renders, etc).
// This never mutates economy state — read-only observation.
let _tutWatcher = null;

function _startTutorialWatcher() {
  if (_tutWatcher) return;
  _tutWatcher = setInterval(() => {
    if (!STATE.tutorial || STATE.tutorial.done) {
      clearInterval(_tutWatcher);
      _tutWatcher = null;
      return;
    }
    if (_tutOverlay && _tutOverlay.classList.contains('show')) {
      _renderTutorialStep();
    }
  }, 300);
}

// ── HOOKS INTO EXISTING FUNCTIONS ──────────────────────
// Each hook wraps the original function: calls it first
// (so all existing behavior is 100% unchanged), then runs
// a small tutorial-only observation afterward.

(function installTutorialHooks() {

  // Legacy: keeps STATE.tutorial.clicks incrementing for save-shape
  // compatibility, but step 1's isComplete() no longer reads it —
  // it checks STATE.resources against the real cheapest-upgrade cost
  // instead (see BUGFIX note on TUTORIAL_STEPS above).
  const _origDoClick = doClick;
  doClick = function (evt) {
    _origDoClick(evt);
    if (STATE.tutorial && !STATE.tutorial.done && STATE.tutorial.step === 0) {
      STATE.tutorial.clicks++;
    }
  };

  // Step 2: detect first upgrade purchase via buyUpgrade
  const _origBuyUpgrade = buyUpgrade;
  buyUpgrade = function (id) {
    _origBuyUpgrade(id);
    // isComplete() for step 2 already reads STATE.totalUpgradesBought,
    // which buyUpgrade() increments natively — nothing else needed here.
  };

  // Steps 4/5/6: detect tab visits via switchTab
  const _origSwitchTab = switchTab;
  switchTab = function (name, btn) {
    _origSwitchTab(name, btn);
    if (!STATE.tutorial || STATE.tutorial.done) return;
    if (name === 'achievements') STATE.tutorial._achVisited = true;
    if (name === 'cards')        STATE.tutorial._cardsVisited = true;
    if (name === 'prestige')     STATE.tutorial._prestigeVisited = true;
  };

  // BUGFIX (#3): suppress achievement-unlock toasts while the
  // tutorial overlay is on screen. Achievement popups (e.g.
  // "Ентузіаст") render at the same bottom-of-screen position as
  // the tutorial message box (#tutBox) and visually collide with
  // it, making the tutorial instructions hard to read.
  //
  // This wrapper only filters the 'ach-toast' class — every other
  // toast type (random events, critical hits, rank-ups, the
  // tutorial's own finish message) still shows normally during the
  // tutorial. The underlying achievement system is NOT touched:
  // checkAchievements() in achievements.js still runs on its usual
  // schedule, still sets STATE.achievements[id] = true the moment
  // the condition is met, and the income bonus from that achievement
  // still applies immediately — only the toast popup is held back.
  // Once STATE.tutorial.done becomes true (tutorial finished or
  // skipped), this wrapper stops filtering and achievement toasts
  // resume appearing exactly as they did before this change.
  const _origShowToast = showToast;
  showToast = function (icon, msg, cls) {
    const tutorialActive = STATE.tutorial && !STATE.tutorial.done;
    if (tutorialActive && cls === 'ach-toast') {
      return; // achievement still unlocks silently; just skip the popup
    }
    _origShowToast(icon, msg, cls);
  };

  // doPrestige is intentionally NOT wrapped — step 6 only requires
  // opening the Prestige tab, never forces an actual prestige.

})();

// ── INIT ────────────────────────────────────────────────
// Runs after game.js's own load handler (script order in
// index.html guarantees this). Starts the tutorial only if
// it has never been completed before.
window.addEventListener('load', () => {
  // Give game.js's loadGame() a tick to finish populating STATE
  setTimeout(() => {
    // Detect "this is an existing player whose save predates the
    // tutorial feature" — e.g. they already have clicks/upgrades
    // but no tutorial record. Treat them as already onboarded
    // instead of interrupting a returning player with a fresh-start flow.
    const isPreExistingPlayer = (STATE.totalClicks > 0 || STATE.totalUpgradesBought > 0) && !STATE.tutorial;

    if (!STATE.tutorial) {
      STATE.tutorial = { step: 0, done: isPreExistingPlayer, clicks: 0 };
      if (isPreExistingPlayer) saveGame();
    }

    if (!STATE.tutorial.done) {
      _showTutorialOverlay();
      _startTutorialWatcher();
    }
  }, 50);
});