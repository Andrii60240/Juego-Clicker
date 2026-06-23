/* ═══════════════════════════════════════════════════════
   i18n.js — Juego Clicker
   Centralized UI text — Spanish (es) only.

   PURPOSE: every user-facing string in the game lives here,
   in one object (STRINGS). No other file should contain a
   hardcoded UI string — they reference STRINGS.* instead.
   This makes the game single-language by construction and
   gives a single place to audit for leftover text in any
   other language.

   This file does NOT change game logic, balance, or IDs.
   Internal keys (upgrade ids, achievement ids, card ids,
   research ids, STATE field names) are untouched — only the
   text shown to the player is centralized and translated.

   Must load FIRST (before upgrades.js, achievements.js,
   cards.js, prestige.js, game.js, tutorial.js) since all of
   them read from STRINGS at file-parse time when building
   their data arrays.
═══════════════════════════════════════════════════════ */

const STRINGS = {

  // ── META / DOCUMENT ──────────────────────────────────
  meta: {
    pageTitle: 'Juego Clicker',
    appleTitle: 'Juego Clicker',
  },

  // ── HEADER ────────────────────────────────────────────
  header: {
    gameTitle: '⚡ Juego Clicker',
  },

  // ── RANKS (game.js RANKS array) ──────────────────────
  ranks: {
    novice:    'Novato',
    enthusiast:'Entusiasta',
    specialist:'Especialista',
    expert:    'Experto',
    magnate:   'Magnate',
    legend:    'Leyenda',
    absolute:  'Potencia Absoluta',
  },

  // ── RESOURCE / STATS PANEL ───────────────────────────
  stats: {
    resourceLabel: 'Potencia',
    perSecLabel: 'Pasivo',
    perSecSuffix: '/s',
    perClickPrefix: '+',
    perClickSuffix: '/clic',
    starsLabel: 'Estrellas',
    achievementsShort: 'Logros',
    multiplierLabel: 'Multiplicador',
  },

  // ── EVENT BANNER ──────────────────────────────────────
  eventBanner: {
    defaultText: '¡Evento activo!',
    secondsSuffix: 's',
  },

  // ── CLICK BUTTON ──────────────────────────────────────
  clickButton: {
    label: 'CLIC',
    critPrefix: '⚡ crítico ',
  },

  // ── TABS ──────────────────────────────────────────────
  tabs: {
    upgrades: 'Mejoras',
    achievements: 'Logros',
    cards: 'Cartas',
    prestige: 'Prestigio',
  },

  // ── UPGRADE CATEGORIES (upgrades.js CAT_LABELS) ──────
  upgradeCategories: {
    click:   'Clic',
    passive: 'Ingreso pasivo',
    global:  'Multiplicadores globales',
    special: 'Especiales',
  },

  // ── UPGRADES (upgrades.js UPGRADES array: name/desc) ─
  upgrades: {
    c1: { name: 'Dedo entrenado',      desc: '+1 a cada clic' },
    c2: { name: 'Chispa',              desc: '+3 a cada clic' },
    c3: { name: 'Golpe cargado',       desc: '+10 a cada clic' },
    c4: { name: 'Relámpago',           desc: '+50 a cada clic' },
    c5: { name: 'Tormenta',            desc: '+200 a cada clic' },
    p1: { name: 'Ionizador',           desc: '+0.3/s de ingreso pasivo' },
    p2: { name: 'Vórtice',             desc: '+1.5/s de ingreso pasivo' },
    p3: { name: 'Generador',           desc: '+8/s de ingreso pasivo' },
    p4: { name: 'Turbina',             desc: '+40/s de ingreso pasivo' },
    p5: { name: 'Reactor',             desc: '+200/s de ingreso pasivo' },
    p6: { name: 'Matriz',              desc: '+1000/s de ingreso pasivo' },
    g1: { name: 'Eficiencia I',        desc: '+15% a todas las fuentes' },
    g2: { name: 'Eficiencia II',       desc: '+20% a todas las fuentes' },
    g3: { name: 'Eficiencia III',      desc: '+25% a todas las fuentes' },
    g4: { name: 'Eficiencia IV',       desc: '+30% a todas las fuentes' },
    s1: { name: 'Sinergia de clic',    desc: 'El clic gana +5% del pasivo' },
    s2: { name: 'Interés compuesto',   desc: 'Niveles de clic +2% al pasivo' },
    s3: { name: 'Aceleración',         desc: 'Pasivo ×(1+0.1×nivel)' },
    s4: { name: 'Red',                 desc: 'Niveles pasivos ×1.02 a todo' },
    s5: { name: 'Reacción en cadena',  desc: 'Estrellas +1% a clic/pasivo' },
  },

  // ── UPGRADE CARD UI (badges, locked teaser, level text) ─
  upgradeCard: {
    maxedBadge: 'MÁX',
    levelPrefix: 'Niv.',
    lockedUnlockPrefix: 'Se desbloquea con ',
    lockedUnlockSuffix: ' acumulado',
  },

  // ── ACHIEVEMENTS (achievements.js ACHIEVEMENTS array) ─
  achievements: {
    cl1: { name: 'Primer clic',         desc: 'Haz 1 clic' },
    cl2: { name: '10 clics',            desc: 'Haz 10 clics' },
    cl3: { name: '100 clics',           desc: 'Haz 100 clics' },
    cl4: { name: '1.000 clics',         desc: 'Haz 1.000 clics' },
    cl5: { name: '10.000 clics',        desc: 'Haz 10.000 clics' },
    cl6: { name: '100.000 clics',       desc: 'Haz 100.000 clics' },
    re1: { name: 'Primera Potencia',    desc: 'Acumula 100' },
    re2: { name: 'Arroyo',              desc: 'Acumula 1.000' },
    re3: { name: 'Torbellino de fuerza',desc: 'Acumula 10.000' },
    re4: { name: 'Carga',               desc: 'Acumula 100.000' },
    re5: { name: 'Millón de voltios',   desc: 'Acumula 1.000.000' },
    re6: { name: 'Explosión de fuerza', desc: 'Acumula 10.000.000' },
    re7: { name: 'Flujo de Potencia',   desc: 'Acumula 100.000.000' },
    up1: { name: 'Primera mejora',      desc: 'Compra 1 mejora' },
    up2: { name: 'Técnico',             desc: 'Compra 10 mejoras' },
    up3: { name: 'Ingeniero',           desc: 'Compra 50 mejoras' },
    up4: { name: 'Arquitecto',          desc: 'Compra 150 mejoras' },
    up5: { name: 'Maestro de sistemas', desc: 'Compra 300 mejoras' },
    pr1: { name: 'Primer Prestigio',    desc: 'Haz tu primer reinicio' },
    pr2: { name: 'Veterano',            desc: 'Haz 3 reinicios' },
    pr3: { name: 'Leyenda',             desc: 'Haz 7 reinicios' },
    pr4: { name: '10 Estrellas',        desc: 'Acumula 10 estrellas' },
    pr5: { name: '30 Estrellas',        desc: 'Acumula 30 estrellas' },
    tm1: { name: 'Primeros 5 minutos',  desc: 'Juega 5 minutos' },
    tm2: { name: 'Hora de Potencia',    desc: 'Juega 1 hora' },
    tm3: { name: 'Verdadero fan',       desc: 'Juega 5 horas' },
    sp1: { name: 'Momento crítico',     desc: 'Consigue un clic crítico' },
    sp2: { name: 'La suerte sonríe',    desc: 'Consigue un evento aleatorio' },
    sp3: { name: 'Primera carta',       desc: 'Consigue cualquier carta' },
    sp4: { name: 'Coleccionista',       desc: 'Consigue 5 cartas distintas' },
  },

  // ── ACHIEVEMENTS TAB UI ───────────────────────────────
  achievementsTab: {
    bonusBarLabel: 'Bono total de logros',
    bonusSuffix: '% ingresos',
    toastPrefix: 'Logro: "',
    toastMiddle: '" (+',
    toastSuffix: '% ingresos)',
  },

  // ── CARDS (cards.js CARD_DEFS array) ─────────────────
  cards: {
    c_spark:   { name: 'Chispa',     effect: '+2% a los clics' },
    c_pulse:   { name: 'Pulso',      effect: '+2% al pasivo' },
    c_focus:   { name: 'Foco',       effect: '+1% a todo' },
    c_static:  { name: 'Estática',   effect: '+3% a los clics' },
    r_storm:   { name: 'Tormenta',   effect: '+5% a los clics' },
    r_reactor: { name: 'Reactor',    effect: '+5% al pasivo' },
    r_surge:   { name: 'Oleada',     effect: '+3% a todo' },
    e_nova:    { name: 'Nova',       effect: '+10% a los clics' },
    e_matrix:  { name: 'Matriz',     effect: '+10% al pasivo' },
    e_synergy: { name: 'Sinergia',   effect: '+6% a todo' },
    l_omega:   { name: 'Omega',      effect: '+20% a todo' },
    l_apex:    { name: 'Ápex',       effect: '+15% clic +5% pasivo' },
  },

  // ── CARD RARITIES (cards.js RARITY_N) ────────────────
  rarities: {
    common:    'Común',
    rare:      'Rara',
    epic:      'Épica',
    legendary: 'Legendaria',
  },

  // ── CARDS TAB UI ──────────────────────────────────────
  cardsTab: {
    title: 'Colección de cartas',
    countSuffix: ' cartas',
    notOwnedLabel: 'Aún no conseguida',
    toastPrefix: 'Carta: "',
    toastMiddle1: '" (',
    toastMiddle2: ') — ',
  },

  // ── RESEARCH (prestige.js RESEARCH array) ────────────
  research: {
    rs1:  { name: 'Teoría del clic',          desc: '+10% a los clics' },
    rs2:  { name: 'Teoría pasiva',            desc: '+10% al ingreso pasivo' },
    rs3:  { name: 'Teoría de la crítica',     desc: '+5% probabilidad de clic crítico' },
    rs4:  { name: 'Crítico potente',          desc: 'Multiplicador crítico ×15' },
    rs5:  { name: 'Teoría de eventos',        desc: '+25% a las recompensas de eventos' },
    rs6:  { name: 'Sinergia de sistemas',     desc: '+15% a todos los ingresos' },
    rs7:  { name: 'Eficiencia temporal',      desc: 'El pasivo se acumula un 20% más rápido' },
    rs8:  { name: 'Golpe certero',            desc: '+10% a los clics' },
    rs9:  { name: 'Cristalización',           desc: '+20% a todos los ingresos' },
    rs10: { name: 'Cadena de ADN',            desc: '+15% al ingreso pasivo' },
  },

  // ── RESEARCH UI ───────────────────────────────────────
  researchUi: {
    sectionTitle: 'Investigación',
    pointsLabel: 'Puntos de investigación',
    rpSuffix: ' PI',
    researchedLabel: 'Investigado',
    researchAction: 'Investigar',
    toastPrefix: 'Investigado: ',
    toastSuffix: '!',
  },

  // ── PRESTIGE PANEL ────────────────────────────────────
  prestige: {
    previewTitle: 'Al reiniciar obtendrás',
    rewardLabel: '★ Estrellas + 1 Punto de Investigación',
    formulaNeedPrefix: 'Necesitas acumular 1M en esta partida',
    formulaRemainingPrefix: 'Faltan: ',
    formulaReadyPrefix: 'Obtendrás ',
    formulaReadyMid1: '★ + 1 PI (+',
    formulaReadyMid2: '% a los ingresos)',
    formulaCalc: (totalFormatted, reward) => `log₂(${totalFormatted}/100K) = ${reward}★`,
    perksTitle: 'Bonos de estrellas y sistemas',
    perkStars: 'Multiplicador de estrellas',
    perkCards: 'Bono de cartas',
    perkAchievements: 'Bono de logros',
    historyResets: 'Reinicios',
    historyStars: 'Estrellas',
    historyRp: 'PI',
    buttonLabel: '🌟 Reiniciar progreso',
    toastPrefix: '¡Reinicio! +',
    toastMid: '★ +1 PI. Multiplicador ×',
  },

  // ── TOASTS (generic, non-list-based) ─────────────────
  toasts: {
    eventPowerSuffix: ' Potencia!',
    goldenClickPrefix: '¡CLIC DORADO! +',
    critPrefix: '⚡CRÍTICO! +',
    offlinePrefix: 'Sin conexión: +',
    offlineMid: ' en ',
    offlineSuffix: ' min',
    saveUpgraded: 'Partida actualizada. ¡Tu progreso está a salvo!',
    tutorialFinish: '¡Tutorial completado! ¡Buena suerte en tu camino hacia la Potencia Absoluta!',
    tutorialFinishBonusPrefix: ' (+',
    tutorialFinishBonusSuffix: ' de bono)',
  },

  // ── RANDOM EVENTS (game.js EVENTS array) ─────────────
  events: {
    ev1: { name: 'Emisión de Potencia', desc: '¡×5 ingresos durante 30 s!' },
    ev2: { name: 'Inspiración',         desc: '¡+50% ingresos durante 60 s!' },
    ev3: { name: 'Regalo',              desc: '¡Bono instantáneo!' },
    ev4: { name: 'Clic dorado',         desc: '¡El próximo clic ×100!' },
    ev5: { name: 'Oleada mística',      desc: '¡×3 ingresos durante 45 s!' },
    ev6: { name: 'Lluvia de estrellas', desc: '¡+100% ingresos durante 45 s!' },
  },

  // ── RANK-UP OVERLAY ───────────────────────────────────
  rankOverlay: {
    label: '¡Nuevo rango!',
    title: 'Rango',
    subtitle: '¡Hola!',
    subtitlePrefix: '¡Has alcanzado el rango ',
    subtitleSuffix: '!',
    closeButton: 'CONTINUAR',
  },

  // ── CRITICAL CLICK OVERLAY ────────────────────────────
  critOverlay: {
    text: '⚡ POTENCIA CRÍTICA ⚡',
  },

  // ── TOAST DEFAULT TEXT ────────────────────────────────
  toastDefault: {
    icon: '🎉',
    msg: '¡Evento!',
  },

  // ── TUTORIAL ──────────────────────────────────────────
  tutorial: {
    stepPrefix: 'Paso ',
    stepMiddle: ' / ',
    skipButton: 'Omitir tutorial',
    nextButton: 'Siguiente',
    step1: {
      msg: 'Toca la fuente de Potencia para conseguir tus primeros puntos.',
    },
    step2: {
      msg: '¡Genial! Ahora compra tu primera mejora.',
      goal: 'Compra cualquier mejora de la lista de abajo',
    },
    step3: {
      msg: 'Las mejoras te hacen más fuerte. Sigue acumulando Potencia.',
    },
    step4: {
      msg: 'No olvides los logros. Te dan bonos útiles.',
      goal: 'Abre la pestaña "Logros"',
    },
    step5: {
      msg: 'Las cartas dan mejoras permanentes. Consigue todas las que puedas.',
      goal: 'Abre la pestaña "Cartas"',
    },
    step6: {
      msg: 'Cuando el progreso se ralentice, usa el Prestigio para conseguir bonos permanentes.',
      goal: 'Abre la pestaña "Prestigio"',
    },
  },
};