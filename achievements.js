/* ═══════════════════════════════════════════════════════
   achievements.js — Juego Clicker
   Responsibilities:
     - ACHIEVEMENTS data array (30 entries)
     - checkAchievements() — unlock logic, toasts, badges
     - renderAchievements() — DOM rebuild
     - getAchievementBonus() — sum of all unlocked bonuses
   Dependencies: i18n.js (STRINGS), save.js (STATE, formatNum),
                 game.js (showToast)
═══════════════════════════════════════════════════════ */

// ── DATA ─────────────────────────────────────────────
// Fields:
//   id     – unique key, stored in STATE.achievements
//   cat    – display grouping (not used for logic)
//   icon   – emoji
//   name/desc – pulled from STRINGS.achievements[id] (i18n.js)
//   bonus  – permanent % income bonus when unlocked
//   check  – (STATE) => boolean — unlock condition
const ACHIEVEMENTS = [
  // Clicks
  {id:'cl1',cat:'click',   icon:'👆',name:STRINGS.achievements.cl1.name,desc:STRINGS.achievements.cl1.desc,bonus:1, check:s=>s.totalClicks>=1},
  {id:'cl2',cat:'click',   icon:'👆',name:STRINGS.achievements.cl2.name,desc:STRINGS.achievements.cl2.desc,bonus:1, check:s=>s.totalClicks>=10},
  {id:'cl3',cat:'click',   icon:'⚡', name:STRINGS.achievements.cl3.name,desc:STRINGS.achievements.cl3.desc,bonus:1, check:s=>s.totalClicks>=100},
  {id:'cl4',cat:'click',   icon:'🔋',name:STRINGS.achievements.cl4.name,desc:STRINGS.achievements.cl4.desc,bonus:2, check:s=>s.totalClicks>=1000},
  {id:'cl5',cat:'click',   icon:'⚡', name:STRINGS.achievements.cl5.name,desc:STRINGS.achievements.cl5.desc,bonus:3, check:s=>s.totalClicks>=10000},
  {id:'cl6',cat:'click',   icon:'🌩️',name:STRINGS.achievements.cl6.name,desc:STRINGS.achievements.cl6.desc,bonus:5, check:s=>s.totalClicks>=100000},

  // Resources earned (this run)
  {id:'re1',cat:'resource',icon:'💧',name:STRINGS.achievements.re1.name,desc:STRINGS.achievements.re1.desc,bonus:1, check:s=>s.totalEarned>=100},
  {id:'re2',cat:'resource',icon:'🌊',name:STRINGS.achievements.re2.name,desc:STRINGS.achievements.re2.desc,bonus:1, check:s=>s.totalEarned>=1000},
  {id:'re3',cat:'resource',icon:'🌀',name:STRINGS.achievements.re3.name,desc:STRINGS.achievements.re3.desc,bonus:1, check:s=>s.totalEarned>=10000},
  {id:'re4',cat:'resource',icon:'⚡', name:STRINGS.achievements.re4.name,desc:STRINGS.achievements.re4.desc,bonus:2, check:s=>s.totalEarned>=100000},
  {id:'re5',cat:'resource',icon:'🌩️',name:STRINGS.achievements.re5.name,desc:STRINGS.achievements.re5.desc,bonus:3, check:s=>s.totalEarned>=1000000},
  {id:'re6',cat:'resource',icon:'💥',name:STRINGS.achievements.re6.name,desc:STRINGS.achievements.re6.desc,bonus:5, check:s=>s.totalEarned>=10000000},
  {id:'re7',cat:'resource',icon:'🔮',name:STRINGS.achievements.re7.name,desc:STRINGS.achievements.re7.desc,bonus:8, check:s=>s.totalEarned>=100000000},

  // Upgrades bought (lifetime)
  {id:'up1',cat:'upgrade', icon:'🛠️',name:STRINGS.achievements.up1.name,desc:STRINGS.achievements.up1.desc,bonus:1, check:s=>s.totalUpgradesBought>=1},
  {id:'up2',cat:'upgrade', icon:'⚙️',name:STRINGS.achievements.up2.name,desc:STRINGS.achievements.up2.desc,bonus:1, check:s=>s.totalUpgradesBought>=10},
  {id:'up3',cat:'upgrade', icon:'🔬',name:STRINGS.achievements.up3.name,desc:STRINGS.achievements.up3.desc,bonus:2, check:s=>s.totalUpgradesBought>=50},
  {id:'up4',cat:'upgrade', icon:'🏭',name:STRINGS.achievements.up4.name,desc:STRINGS.achievements.up4.desc,bonus:3, check:s=>s.totalUpgradesBought>=150},
  {id:'up5',cat:'upgrade', icon:'💎',name:STRINGS.achievements.up5.name,desc:STRINGS.achievements.up5.desc,bonus:5, check:s=>s.totalUpgradesBought>=300},

  // Prestige
  {id:'pr1',cat:'prestige',icon:'🌟',name:STRINGS.achievements.pr1.name,desc:STRINGS.achievements.pr1.desc,bonus:3, check:s=>s.prestigeCount>=1},
  {id:'pr2',cat:'prestige',icon:'✨',name:STRINGS.achievements.pr2.name,desc:STRINGS.achievements.pr2.desc,bonus:5, check:s=>s.prestigeCount>=3},
  {id:'pr3',cat:'prestige',icon:'💫',name:STRINGS.achievements.pr3.name,desc:STRINGS.achievements.pr3.desc,bonus:8, check:s=>s.prestigeCount>=7},
  {id:'pr4',cat:'prestige',icon:'🌌',name:STRINGS.achievements.pr4.name,desc:STRINGS.achievements.pr4.desc,bonus:5, check:s=>s.prestigeStars>=10},
  {id:'pr5',cat:'prestige',icon:'⭐',name:STRINGS.achievements.pr5.name,desc:STRINGS.achievements.pr5.desc,bonus:8, check:s=>s.prestigeStars>=30},

  // Playtime
  {id:'tm1',cat:'time',    icon:'⏱️',name:STRINGS.achievements.tm1.name,desc:STRINGS.achievements.tm1.desc,bonus:1, check:s=>s.playtimeSeconds>=300},
  {id:'tm2',cat:'time',    icon:'⏰',name:STRINGS.achievements.tm2.name,desc:STRINGS.achievements.tm2.desc,bonus:3, check:s=>s.playtimeSeconds>=3600},
  {id:'tm3',cat:'time',    icon:'🕰️',name:STRINGS.achievements.tm3.name,desc:STRINGS.achievements.tm3.desc,bonus:5, check:s=>s.playtimeSeconds>=18000},

  // Special
  {id:'sp1',cat:'special', icon:'💥',name:STRINGS.achievements.sp1.name,desc:STRINGS.achievements.sp1.desc,bonus:2, check:s=>s._gotCrit},
  {id:'sp2',cat:'special', icon:'🎁',name:STRINGS.achievements.sp2.name,desc:STRINGS.achievements.sp2.desc,bonus:2, check:s=>s._gotEvent},
  {id:'sp3',cat:'special', icon:'🃏',name:STRINGS.achievements.sp3.name,desc:STRINGS.achievements.sp3.desc,bonus:2, check:s=>Object.keys(s.cards).length>=1},
  {id:'sp4',cat:'special', icon:'👑',name:STRINGS.achievements.sp4.name,desc:STRINGS.achievements.sp4.desc,bonus:5, check:s=>Object.keys(s.cards).length>=5},
];

// ── BONUS GETTER ──────────────────────────────────────
/**
 * Returns the sum of all unlocked achievement bonuses (in %).
 * e.g. 3 achievements unlocked with bonus 1,2,3 → returns 6.
 * Used by game.js as: getAchMult() = 1 + getAchievementBonus()/100
 */
function getAchievementBonus() {
  return ACHIEVEMENTS
    .filter(a => STATE.achievements[a.id])
    .reduce((sum, a) => sum + a.bonus, 0);
}

// ── CHECK ─────────────────────────────────────────────
let _achNewCount = 0; // count of new unlocks since last tab visit

function checkAchievements() {
  let anyNew = false;

  for (const a of ACHIEVEMENTS) {
    if (!STATE.achievements[a.id] && a.check(STATE)) {
      STATE.achievements[a.id] = true;
      anyNew = true;
      _achNewCount++;

      // Toast notification
      showToast(a.icon, `${STRINGS.achievementsTab.toastPrefix}${a.name}${STRINGS.achievementsTab.toastMiddle}${a.bonus}${STRINGS.achievementsTab.toastSuffix}`, 'ach-toast');

      // Animate the card if it's currently visible in the DOM
      setTimeout(() => {
        const el = document.getElementById('ach_' + a.id);
        if (!el) return;
        el.classList.add('just-unlocked', 'unlocked');
        el.classList.remove('locked');
        setTimeout(() => el.classList.remove('just-unlocked'), 500);
      }, 50);
    }
  }

  if (anyNew) {
    // Update tab badge
    const badge = document.getElementById('achTabBadge');
    badge.textContent = _achNewCount;
    badge.classList.add('visible');
    renderAchievements();
  }
}

// ── RENDER ────────────────────────────────────────────
function renderAchievements() {
  const unlocked = Object.keys(STATE.achievements).length;
  document.getElementById('achCountDisplay').textContent = unlocked + ' / ' + ACHIEVEMENTS.length;

  const bonusPct = getAchievementBonus();
  document.getElementById('achBonusVal').textContent    = '+' + bonusPct + '%';
  document.getElementById('achBonusDisplay').textContent = '+' + bonusPct + '%';

  const grid = document.getElementById('achGrid');
  grid.innerHTML = '';

  for (const a of ACHIEVEMENTS) {
    const done = !!STATE.achievements[a.id];
    const card = document.createElement('div');
    card.className = 'ach-card ' + (done ? 'unlocked' : 'locked');
    card.id = 'ach_' + a.id;
    card.innerHTML = `
      <div class="ach-card-icon">${a.icon}</div>
      <div class="ach-card-name">${a.name}</div>
      <div class="ach-card-desc">${a.desc}</div>
      <div class="ach-card-bonus">+${a.bonus}${STRINGS.achievementsTab.bonusSuffix}</div>
      <div class="ach-card-check">✅</div>
    `;
    grid.appendChild(card);
  }
}