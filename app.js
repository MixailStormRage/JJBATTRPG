/**
 * 「Bizarre Adventures D6」 — Интерактивный лист персонажа (v0.9)
 * Включает точный генератор колеса статов из spooky-ghostwriter.tumblr.com/jojo/standmaker
 * и полную автоматизацию правил из книги Жожо Ru v0.3.pdf.
 */

// ==================== CONSTANTS & RULES TABLES ====================

const CAMPAIGN_LEVELS = {
  'Sad': { user: 12, stand: 12 },
  'Minion': { user: 15, stand: 18 },
  'Low': { user: 17, stand: 20 },
  'Medium-Low': { user: 19, stand: 23 },
  'Medium': { user: 21, stand: 25 },
  'Medium-High': { user: 22, stand: 27 },
  'High': { user: 23, stand: 30 },
  'Fabulous': { user: 24, stand: 32 },
  'Over Heaven': { user: 26, stand: 40 },
};

// Индексы рангов: 0 = Ø (NONE), 1 = E, 2 = D, 3 = C, 4 = B, 5 = A, 6 = S, 7 = ∞
const RANKS_META = [
  { idx: 0, label: 'Ø', chartText: 'NONE', dice: 0, cost: -1, resPoints: 0, moveMult: 0, rangeText: '0 м (На себя)' },
  { idx: 1, label: 'E', chartText: 'E',    dice: 1, cost: 1,  resPoints: 1, moveMult: 2, rangeText: '2 м (Отзыв: 1 м)' },
  { idx: 2, label: 'D', chartText: 'D',    dice: 2, cost: 2,  resPoints: 2, moveMult: 4, rangeText: '6 м (Отзыв: 3 м)' },
  { idx: 3, label: 'C', chartText: 'C',    dice: 3, cost: 3,  resPoints: 3, moveMult: 6, rangeText: '12 м (Отзыв: 6 м)' },
  { idx: 4, label: 'B', chartText: 'B',    dice: 4, cost: 4,  resPoints: 4, moveMult: 8, rangeText: '24 м (Отзыв: 12 м)' },
  { idx: 5, label: 'A', chartText: 'A',    dice: 5, cost: 5,  resPoints: 5, moveMult: 10, rangeText: '48 м (Отзыв: 24 м)' },
  { idx: 6, label: 'S', chartText: 'S',    dice: 7, cost: 6,  resPoints: 7, moveMult: 14, rangeText: 'Всё игровое поле' },
  { idx: 7, label: '∞', chartText: '∞',    dice: 10, cost: 0, resPoints: 10, moveMult: 20, rangeText: 'Весь мир' },
];

const USER_STATS_DEF = [
  { key: 'body',     name: 'Body — Тело',         sub: 'Сила, выносливость, скорость' },
  { key: 'wit',      name: 'Wit — Смекалка',      sub: 'Рефлексы, интуиция, хитрость' },
  { key: 'reason',   name: 'Reason — Рассудок',   sub: 'Дедукция, знания, расчёт' },
  { key: 'menacing', name: 'Menacing — Устрашение', sub: 'Харизма, воля, эмпатия' },
  { key: 'pluck',    name: 'Pluck — Отвага',      sub: 'Боевой дух, решимость' },
  { key: 'luck',     name: 'Luck — Удача',        sub: 'Ресурс торга и Гамбитов', isResource: true },
];

const STAND_STATS_DEF = [
  { key: 'power',      name: 'Power — Мощь',       sub: 'Разрушительная сила' },
  { key: 'speed',      name: 'Speed — Скорость',   sub: 'Проворство и реакция' },
  { key: 'range',      name: 'Range — Дальность',  sub: 'Дистанция / Материя / Контроль', isRange: true },
  { key: 'durability', name: 'Durability — Стойкость', sub: 'Защита и выносливость' },
  { key: 'precision',  name: 'Precision — Точность', sub: 'Меткость и фокус' },
  { key: 'learning',   name: 'Learning — Обучение', sub: 'Потенциал и развитие', isResource: true },
];

const INDEP_STATS_DEF = [
  { key: 'wit',      name: 'Wit Стенда',      sub: 'Смекалка и реакция Стенда' },
  { key: 'reason',   name: 'Reason Стенда',   sub: 'Рассудок и логика Стенда' },
  { key: 'menacing', name: 'Menacing Стенда', sub: 'Устрашение и воля Стенда' },
  { key: 'pluck',    name: 'Pluck Стенда',    sub: 'Отвага Стенда' },
];

const SPECIES_INFO = {
  human:  { userCost: 0, standCost: 0, text: '' },
  freak1: { userCost: 1, standCost: 0, text: '<strong>Freak (Малозначительная особенность — 1 очко Юзера):</strong> Незаметная природная особенность, пока вы о ней не скажете (напр., острый нюх Юи Фунгами, глаз Мс. Робинсон).' },
  freak2: { userCost: 2, standCost: 0, text: '<strong>Freak (Заметная особенность / Пришелец — 2 очка Юзера):</strong> Небольшая мутация, физическая особенность (присоски, живые волосы Бруфорда) или уникальная биология пришельца.' },
  freak3: { userCost: 3, standCost: 0, text: '<strong>Freak (Сверхъестественная способность — 3 очка Юзера):</strong> Нематериальный дар (гадание по ладони, психическая связь, общение с духами).' },
  ghost:  { userCost: 2, standCost: 0, text: '<strong>Ghost (Призрак — 2 очка Юзера):</strong> Находится на уровне неосязаемости Стендов. Животные и Стенд-юзеры видят вас; обычные люди слышат лишь шёпот. Случайное касание живого существа отрывает часть тела призрака навсегда (+1 Hit). Вход в занятую комнату — только по приглашению.' },
  animal: { userCost: 8, standCost: 8, sTarget: 'stand', text: '<strong>Animal (Животное — 8 очков Юзера + 8 очков Стенда):</strong> Люди слышат лишь крики животного, другие животные понимают вас свободно. Вы видите призраков. <strong>Бонус:</strong> Повысьте 1 показатель Стенда до ранга S!' },
  pillar: { userCost: 10, standCost: 10, sTarget: 'user', text: '<strong>Pillar Man (Человек из колонны — 10 очков Юзера + 10 очков Стенда):</strong> Сверхчеловек, проживший тысячелетия. Доступна каменная форма для спячки. Уязвимость: Хамон и солнечный свет наносят Hit с тяжестью 9 и убивают при 0 ХП. <strong>Бонус:</strong> Повысьте 1 показатель Юзера до ранга S!' },
};

const STAND_ARCHETYPES = [
  { id: 'natural',     name: 'Natural (Природный) ✊',     cost: 0, desc: 'Гуманоидная или животная физиология' },
  { id: 'artificial',  name: 'Artificial (Искусств.) 🤖', cost: 0, desc: 'Механическое или абстрактное тело' },
  { id: 'object',      name: 'Object (Объект) 🎁',        cost: 0, desc: 'Призываемый предмет-инструмент' },
  { id: 'bound',       name: 'Bound (Привязанный) 🧷',    cost: 0, desc: 'Ассимилирован с реальным предметом (виден обычным людям)' },
  { id: 'wearable',    name: 'Wearable (Носимый) 🥽',     cost: 0, desc: 'Костюм или аксессуар на Юзере' },
  { id: 'swarm',       name: 'Swarm (Рой) 🐝',            cost: 2, costLabel: '2 очка', desc: 'Множество единиц; гибель одной не вредит Юзеру' },
  { id: 'integrated',  name: 'Integrated (Интегрир.) ⚙️', cost: -2, costLabel: '+2 в пул', desc: 'Часть тела Юзера без отдельного проявления (+2 очка Стенда)' },
  { id: 'automatic',   name: 'Automatic (Автомат.) 📢',   cost: 0, costLabel: 'Без контр.', desc: 'Действует по условию без прямого контроля Юзера' },
  { id: 'detached',    name: 'Detached (Обособл.) 🔕',    cost: 3, costLabel: '3 очка', desc: 'Не делит урон и чувства с Юзером; деактивируется при Hit' },
  { id: 'independent', name: 'Independent (Независ.) 👺', cost: 0, costLabel: 'Learn ×2', desc: 'Собственный разум и статы Юзера; Learning стоит вдвое дороже' },
  { id: 'act',         name: 'Act (Акт) 🎭',              cost: 0, costLabel: 'Мин. Learn B', desc: 'Несколько форм (Act 1–4) со своими статами; смена Акта = 2 Learning' },
];

const HAMON_RANGE_DESC = [
  'Ø: Только на себя',
  'E: Органика (кожа, свежая еда, масло, травы, слюна) • 2 м',
  'D: Проводимая/жидкая материя (вода, медный провод, углерод) • 6 м',
  'C: Неорганика/цельная материя (камень, стекло, сталь, бумага) • 12 м',
  'B: Абстрактная материя (свет, звук, плазма, радиация — через Овердрайв) • 24 м',
  'A: Микромир (молекулы, атомы, электроны, бактерии — через Овердрайв) • 48 м',
  'S: Эзотерическая материя (тёмная материя, гравитоны, струны) • Поле',
  '∞: Изоляционная и газообразная материя (резина, свинец, воздух) • Мир',
];

const VAMPIRE_RANGE_DESC = [
  'Ø: Нет особого контроля телом',
  'E: Контроль кровеносной системы (Пиллармен: +мышечная)',
  'D: +1 контролируемая система органов (Пиллармен: +2)',
  'C: +2 контролируемые системы органов (Пиллармен: +4)',
  'B: +3 контролируемые системы органов (Пиллармен: +6)',
  'A: +4 контролируемые системы органов (Пиллармен: +8)',
  'S: +5 контролируемых систем органов (Пиллармен: +10)',
  '∞: Контроль каждой клетки (Пиллармен: Ультимативная форма Карса)',
];

const CYBORG_RANGE_DESC = [
  'Ø: Халтура (Дебафф −2 очка; выведение из строя даёт апгрейд)',
  'E: Мусор (−1 очко, активно мешает киборгу)',
  'D: Китайская подделка (0 очков, есть и плюсы, и минусы)',
  'C: Б/У (Эксперим. апгрейды до 1 очка)',
  'B: SOTA (Эксперим. апгрейды до 2 очков)',
  'A: Чёрный рынок / Зона 51 (Эксперим. апгрейды до 3 очков)',
  'S: Киберпанк (Эксперим. апгрейды до 4 очков)',
  '∞: Далёкое будущее (Эксперим. апгрейды до 5 очков)',
];

// ==================== SPOOKY-GHOSTWRITER RADAR CHART COORDINATES ====================
// Извлечено напрямую через DevTools с https://spooky-ghostwriter.tumblr.com/jojo/standmaker
const CHART_COORDS = {
  PowerX:      [149, 149, 149, 149, 149, 149, 149],
  PowerY:      [149, 138, 124, 110,  95,  82,  70],
  SpeedX:      [149, 161, 173, 186, 197, 209, 220],
  SpeedY:      [149, 145, 138, 131, 124, 117, 111],
  RangeX:      [149, 161, 173, 186, 197, 209, 220],
  RangeY:      [149, 159, 166, 172, 179, 187, 191],
  DurabilityX: [149, 149, 149, 149, 149, 149, 149],
  DurabilityY: [149, 166, 179, 192, 207, 220, 232],
  PrecisionX:  [149, 137, 126, 114, 100,  89,  79],
  PrecisionY:  [149, 159, 166, 172, 179, 187, 191],
  PotentialX:  [149, 137, 126, 114, 100,  89,  79],
  PotentialY:  [149, 145, 138, 131, 124, 117, 111],
  PowerTextPos:      [140, 60],
  SpeedTextPos:      [224, 105],
  RangeTextPos:      [224, 210],
  DurabilityTextPos: [140, 255],
  PrecisionTextPos:  [57, 210],
  PotentialTextPos:  [57, 105],
  NONE_MODIFIERS:    [-5, -8, -10, -10, -10, -10],
};

// ==================== APPLICATION STATE ====================

function createDefaultActData(nameSuffix = '') {
  return {
    stats: { power: 1, speed: 1, range: 1, durability: 1, precision: 1, learning: 1 },
    abilities: [
      { id: Date.now(), kind: 'ability', name: nameSuffix ? `Способность ${nameSuffix}` : 'Основная Способность', cost: 0, desc: '' }
    ],
  };
}

let state = {
  gmMode: false,
  campaignLevel: 'Medium-Low',
  customUserBase: 19,
  customStandBase: 23,
  poolShift: 0, // -2..+2 (положительное = из Юзера в Стенд, отрицательное = из Стенда в Юзера)
  poolSwap: false,
  bonusUserPts: 0,
  bonusStandPts: 0,

  user: {
    name: '',
    species: 'human',
    speciesSStat: 'body',
    traits: '',
    speciesDesc: '',
    bio: '',
    items: '',
    itemsCost: 0,
    hpMax: 2,
    hpCurrent: 2,
    darkDetermination: false,
    avatar: '',
    stats: { body: 3, wit: 3, reason: 3, menacing: 3, pluck: 3, luck: 3 },
    luckTempSpent: 0,
    luckBurned: 0,
    radarColor: '#9333ea',
    radarTransparent: true,
    radarPart5Coin: true,
    radarSToQuestion: false,
  },

  stand: {
    name: '',
    avatar: '',
    powerSource: 'stand', // stand | hamon | vampire | cyborg | hybrid
    secondarySource: 'hamon',
    archetypes: ['natural'],
    actMax: 2,
    currentAct: 1,
    acts: {
      1: createDefaultActData('Act 1'),
      2: createDefaultActData('Act 2'),
      3: createDefaultActData('Act 3'),
      4: createDefaultActData('Act 4'),
    },
    indepStats: { wit: 1, reason: 1, menacing: 1, pluck: 1 },
    learningBurned: 0,
    learningTempCurrent: 3,
    fightsCount: 0,
    design: '',
    radarColor: '#e11d48',
    radarTransparent: true,
    radarPart5Coin: true,
    radarSToQuestion: false,
  },

  combat: {
    hits: [],
    gambits: [],
    lastRoll: null,
  },
  textareaHeights: {},
};

let abilityResizeObservers = [];

function observeTextareaResize(textarea, getSavedHeight, setSavedHeight) {
  const syncHeight = () => {
    if (!textarea.style.height) return;
    const h = Math.round(parseFloat(textarea.style.height));
    if (!Number.isFinite(h) || h < 32) return;
    if (h !== getSavedHeight()) {
      setSavedHeight(h);
      saveStateToStorage();
    }
  };
  textarea.addEventListener('pointerup', syncHeight);
  textarea.addEventListener('mouseup', syncHeight);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(syncHeight);
    ro.observe(textarea);
    return ro;
  }
  return null;
}

// ==================== INITIALIZATION ====================

window.addEventListener('DOMContentLoaded', () => {
  loadStateFromStorage();
  initTabs();
  initControls();
  renderAll();

  // Redraw canvas once images finish loading
  ['stats', 'coin', 'stats_noring'].forEach(id => {
    const imgEl = document.getElementById(id);
    if (imgEl) {
      imgEl.addEventListener('load', () => {
        drawStandRadarChart();
        drawUserRadarChart();
      });
    }
  });
});

function saveStateToStorage() {
  try {
    localStorage.setItem('jojo_d6_character_sheet_v1', JSON.stringify(state));
  } catch (e) {
    console.warn('Could not save state to localStorage', e);
  }
}

function loadStateFromStorage() {
  try {
    const raw = localStorage.getItem('jojo_d6_character_sheet_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      state = Object.assign(state, parsed);
      state.gmMode = Boolean(state.gmMode);
      state.user = Object.assign({
        avatar: '',
        radarColor: '#9333ea',
        radarTransparent: true,
        radarPart5Coin: true,
        radarSToQuestion: false,
      }, state.user);
      state.stand = Object.assign({
        avatar: '',
      }, state.stand);
      state.textareaHeights = state.textareaHeights || {};
    } else {
      // Load Wendell Sanders example by default on first visit so sheet looks alive and clear
      loadWendellExample(false);
    }
  } catch (e) {
    console.warn('Could not load state from localStorage', e);
  }
}

// ==================== EXAMPLE CHARACTER (WENDELL SANDERS FROM PDF) ====================

function loadWendellExample(save = true) {
  state.campaignLevel = 'Medium-Low';
  state.poolShift = 0;
  state.poolSwap = false;
  state.bonusUserPts = 0;
  state.bonusStandPts = 0;
  state.textareaHeights = {};

  state.user = {
    name: 'Венделл Сандерс',
    species: 'human',
    speciesSStat: 'body',
    traits: 'Бдительный взгляд никогда не отдыхает; слишком быстро хватается за оружие; ищет смысл жизни.',
    speciesDesc: 'Обычный человек, пробудивший Стенд от Стрелы.',
    bio: 'Ожиревший затворник, Венделл жил жизнью отаку, наблюдая, как время утекает прямо перед его глазами. Изо дня в день провоцируя незнакомцев в интернете, он постепенно перестал различать искренние чувства и иронию.\nВ конце концов он заколол себя Та самой Стрелой и получил собственного Стенда. Получив новый смысл жизни, Венделл путешествует по миру в поисках самого себя.',
    items: 'Ноутбук, модное пальто, катана',
    itemsCost: 1,
    hpMax: 2,
    hpCurrent: 2,
    darkDetermination: false,
    avatar: '',
    stats: {
      body: 4,     // B (4d6) - 4 очка
      wit: 2,      // D (2d6) - 2 очка
      reason: 3,   // C (3d6) - 3 очка
      menacing: 5, // A (5d6) - 5 очков
      pluck: 1,    // E (1d6) - 1 очко
      luck: 2,     // D (2 ранга) - 2 очка
    },
    luckTempSpent: 0,
    luckBurned: 0,
    radarColor: '#9333ea',
    radarTransparent: true,
    radarPart5Coin: true,
    radarSToQuestion: false,
  };

  state.stand = {
    name: 'Power Of Wings',
    avatar: '',
    powerSource: 'stand',
    secondarySource: 'hamon',
    archetypes: ['natural'],
    actMax: 2,
    currentAct: 1,
    acts: {
      1: {
        stats: {
          power: 5,      // A (5d6) - 5 очков
          speed: 2,      // D (2d6) - 2 очка
          range: 2,      // D (6 м) - 2 очка
          durability: 3, // C (3d6) - 3 очка
          precision: 1,  // E (1d6) - 1 очко
          learning: 4,   // B (4 ранга) - 4 очка
        },
        abilities: [
          {
            id: 1,
            kind: 'ability',
            name: '「On The Chainwax」',
            cost: 4,
            desc: 'Снижает эффективность всего, чего касается. При том же количестве энергии наружу выделяется меньше энергии (автомобиль едет 40 миль/ч вместо 60, падает кровяное давление, отключается электроника, ослабевают удары врага).'
          },
          {
            id: 2,
            kind: 'property',
            name: 'Bouncy — Пружинистый',
            cost: 2,
            desc: 'Стенд похож на эластичную резину. При ударе о поверхность он отскакивает на определённое расстояние, сохраняя контролируемый импульс.'
          }
        ]
      },
      2: createDefaultActData('Act 2'),
      3: createDefaultActData('Act 3'),
      4: createDefaultActData('Act 4'),
    },
    indepStats: { wit: 1, reason: 1, menacing: 1, pluck: 1 },
    learningBurned: 0,
    learningTempCurrent: 4,
    fightsCount: 0,
    design: 'Принимает гуманоидную форму, отягощённую золотыми цепными часами. Поверхность тела образует узор из похожих на жабры складок. На спине большая рукоятка, соединённая с меньшими рукоятками. На шее носит галстук, к концу которого привязан чемодан.',
    radarColor: '#e11d48',
    radarTransparent: true,
    radarPart5Coin: true,
    radarSToQuestion: false,
  };

  state.combat = {
    hits: [],
    gambits: [
      {
        id: 101,
        bonusType: 'Flashback',
        stake: 2,
        trigger: 'Если любой источник огня коснётся песка',
        result: 'Я заранее заложил в песок горючие соли — происходит воспламенение!',
        revealed: false,
      }
    ],
    lastRoll: null,
  };

  if (save) {
    saveStateToStorage();
    renderAll();
  }
}

// ==================== TABS & UI EVENTS ====================

function initTabs() {
  const btns = document.querySelectorAll('.tab-btn[data-tab]');
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const panel = document.getElementById(btn.dataset.tab);
      if (panel) panel.classList.add('active');
    });
  });

  const jumpBtn = document.getElementById('btn-jump-combat');
  if (jumpBtn) {
    jumpBtn.addEventListener('click', () => {
      const charTabBtn = document.querySelector('.tab-btn[data-tab="tab-character"]');
      if (charTabBtn && !charTabBtn.classList.contains('active')) {
        charTabBtn.click();
      }
      const combatSec = document.getElementById('combat-section');
      if (combatSec) {
        combatSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }
}

function resizeImageFileToDataUrl(file, maxSize = 420) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        let dataUrl = canvas.toDataURL('image/webp', 0.85);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        }
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Не удалось декодировать изображение'));
      img.src = ev.target.result;
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsDataURL(file);
  });
}

function getActiveActObj() {
  const actNum = state.stand.archetypes.includes('act') ? state.stand.currentAct : 1;
  if (!state.stand.acts[actNum]) {
    state.stand.acts[actNum] = createDefaultActData(`Act ${actNum}`);
  }
  return state.stand.acts[actNum];
}

function initControls() {
  // Campaign bar
  document.getElementById('power-level-select').addEventListener('change', e => {
    state.campaignLevel = e.target.value;
    saveAndRender();
  });

  document.getElementById('custom-user-base').addEventListener('input', e => {
    state.customUserBase = parseInt(e.target.value) || 0;
    saveAndRender();
  });

  document.getElementById('custom-stand-base').addEventListener('input', e => {
    state.customStandBase = parseInt(e.target.value) || 0;
    saveAndRender();
  });

  document.getElementById('btn-shift-stand').addEventListener('click', () => {
    if (state.gmMode || state.poolShift < 2) {
      state.poolShift++;
      saveAndRender();
    }
  });

  document.getElementById('btn-shift-user').addEventListener('click', () => {
    if (state.gmMode || state.poolShift > -2) {
      state.poolShift--;
      saveAndRender();
    }
  });

  document.getElementById('pool-swap-check').addEventListener('change', e => {
    state.poolSwap = e.target.checked;
    saveAndRender();
  });

  document.getElementById('bonus-user-pts').addEventListener('input', e => {
    state.bonusUserPts = parseInt(e.target.value) || 0;
    saveAndRender();
  });

  document.getElementById('bonus-stand-pts').addEventListener('input', e => {
    state.bonusStandPts = parseInt(e.target.value) || 0;
    saveAndRender();
  });

  // Header buttons
  document.getElementById('btn-gm-mode').addEventListener('click', () => {
    state.gmMode = !state.gmMode;
    saveAndRender();
  });

  document.getElementById('btn-load-example').addEventListener('click', () => {
    loadWendellExample(true);
  });

  document.getElementById('btn-reset-all').addEventListener('click', () => {
    state.user.name = '';
    state.user.species = 'human';
    state.user.traits = '';
    state.user.speciesDesc = '';
    state.user.bio = '';
    state.user.items = '';
    state.user.itemsCost = 0;
    state.user.stats = { body: 1, wit: 1, reason: 1, menacing: 1, pluck: 1, luck: 1 };
    state.user.luckTempSpent = 0;
    state.user.luckBurned = 0;
    state.user.hpCurrent = state.user.hpMax;
    state.user.darkDetermination = false;
    state.user.avatar = '';

    state.stand.name = '';
    state.stand.avatar = '';
    state.stand.archetypes = ['natural'];
    state.stand.acts[1] = createDefaultActData();
    state.stand.design = '';
    state.stand.learningBurned = 0;
    state.combat.hits = [];
    state.combat.gambits = [];
    state.textareaHeights = {};
    saveAndRender();
  });

  document.getElementById('btn-export-json').addEventListener('click', () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
    const a = document.createElement('a');
    const safeName = (state.user.name || 'jojo_character').replace(/\s+/g, '_');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', `${safeName}_sheet.json`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  document.getElementById('input-import-json').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const imported = JSON.parse(ev.target.result);
        state = Object.assign(state, imported);
        saveAndRender();
      } catch (err) {
        alert('Ошибка чтения JSON файла персонажа.');
      }
    };
    reader.readAsText(file);
  });

  // User & Stand Avatar uploads
  document.getElementById('input-user-avatar').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      state.user.avatar = await resizeImageFileToDataUrl(file);
      saveAndRender();
    } catch (err) {
      alert('Не удалось загрузить изображение Юзера.');
    } finally {
      e.target.value = '';
    }
  });

  document.getElementById('btn-clear-user-avatar').addEventListener('click', () => {
    state.user.avatar = '';
    saveAndRender();
  });

  document.getElementById('input-stand-avatar').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      state.stand.avatar = await resizeImageFileToDataUrl(file);
      saveAndRender();
    } catch (err) {
      alert('Не удалось загрузить изображение Стенда.');
    } finally {
      e.target.value = '';
    }
  });

  document.getElementById('btn-clear-stand-avatar').addEventListener('click', () => {
    state.stand.avatar = '';
    saveAndRender();
  });

  // User basic fields
  document.getElementById('user-name').addEventListener('input', e => {
    state.user.name = e.target.value;
    saveStateToStorage();
  });

  document.getElementById('user-species').addEventListener('change', e => {
    state.user.species = e.target.value;
    if (state.user.species === 'animal') {
      state.user.speciesSStat = 'power';
      getActiveActObj().stats.power = 6; // S
    } else if (state.user.species === 'pillar') {
      state.user.speciesSStat = 'body';
      state.user.stats.body = 6; // S
    }
    saveAndRender();
  });

  document.getElementById('species-s-stat').addEventListener('change', e => {
    state.user.speciesSStat = e.target.value;
    if (state.user.species === 'animal') {
      getActiveActObj().stats[e.target.value] = 6;
    } else if (state.user.species === 'pillar') {
      state.user.stats[e.target.value] = 6;
    }
    saveAndRender();
  });

  // HP Controls
  document.getElementById('hp-max-select').addEventListener('change', e => {
    state.user.hpMax = parseInt(e.target.value) || 2;
    state.user.hpCurrent = state.user.hpMax;
    state.user.darkDetermination = false;
    saveAndRender();
  });

  document.getElementById('btn-hp-minus').addEventListener('click', () => {
    if (state.user.hpCurrent > -2) {
      state.user.hpCurrent--;
      saveAndRender();
    }
  });

  document.getElementById('btn-hp-plus').addEventListener('click', () => {
    if (state.user.darkDetermination) return; // Тёмная решимость не исцеляется
    if (state.user.hpCurrent < state.user.hpMax) {
      state.user.hpCurrent++;
      saveAndRender();
    }
  });

  document.getElementById('btn-dark-determination').addEventListener('click', () => {
    if (state.user.darkDetermination) {
      state.user.darkDetermination = false;
      if (state.user.hpCurrent < 0) {
        state.user.hpCurrent = Math.max(0, state.user.hpMax - state.combat.hits.length);
      }
    } else {
      state.user.darkDetermination = true;
      state.user.hpCurrent = -1;
    }
    saveAndRender();
  });

  // Luck Resource Controls
  document.getElementById('luck-temp-minus').addEventListener('click', () => {
    const maxTemp = RANKS_META[state.user.stats.luck].resPoints;
    if (state.user.luckTempSpent < maxTemp) {
      state.user.luckTempSpent++;
      saveAndRender();
    }
  });

  document.getElementById('luck-temp-plus').addEventListener('click', () => {
    if (state.user.luckTempSpent > 0) {
      state.user.luckTempSpent--;
      saveAndRender();
    }
  });

  document.getElementById('btn-restore-temp-luck').addEventListener('click', () => {
    state.user.luckTempSpent = 0;
    saveAndRender();
  });

  document.getElementById('btn-burn-luck').addEventListener('click', () => {
    const maxBurn = state.user.stats.luck;
    if (state.user.luckBurned < maxBurn) {
      state.user.luckBurned++;
      saveAndRender();
    }
  });

  document.getElementById('btn-unburn-luck').addEventListener('click', () => {
    if (state.user.luckBurned > 0) {
      state.user.luckBurned--;
      saveAndRender();
    }
  });

  document.getElementById('btn-resource-persist').addEventListener('click', triggerPersistLuck);

  // Bio & Items
  document.getElementById('user-traits').addEventListener('input', e => {
    state.user.traits = e.target.value;
    saveStateToStorage();
  });
  document.getElementById('user-species-desc').addEventListener('input', e => {
    state.user.speciesDesc = e.target.value;
    saveStateToStorage();
  });
  document.getElementById('user-bio').addEventListener('input', e => {
    state.user.bio = e.target.value;
    saveStateToStorage();
  });
  document.getElementById('user-items').addEventListener('input', e => {
    state.user.items = e.target.value;
    saveStateToStorage();
  });
  document.getElementById('user-items-cost').addEventListener('input', e => {
    state.user.itemsCost = parseInt(e.target.value) || 0;
    saveAndRender();
  });

  // Persist manual vertical resize for static textareas
  ['user-traits', 'user-species-desc', 'user-bio', 'stand-design'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      observeTextareaResize(
        el,
        () => state.textareaHeights[id],
        h => { state.textareaHeights[id] = h; }
      );
    }
  });

  // Stand & Power Source Controls
  document.getElementById('power-source-type').addEventListener('change', e => {
    state.stand.powerSource = e.target.value;
    const learnRank = getActiveActObj().stats.learning;
    state.stand.learningTempCurrent = RANKS_META[learnRank].resPoints;
    saveAndRender();
  });

  document.getElementById('secondary-power-type').addEventListener('change', e => {
    state.stand.secondarySource = e.target.value;
    saveAndRender();
  });

  document.getElementById('stand-name').addEventListener('input', e => {
    state.stand.name = e.target.value;
    saveStateToStorage();
  });

  document.getElementById('stand-design').addEventListener('input', e => {
    state.stand.design = e.target.value;
    saveStateToStorage();
  });

  // Act Stand Controls
  document.getElementById('act-max-select').addEventListener('change', e => {
    state.stand.actMax = parseInt(e.target.value) || 2;
    if (state.stand.currentAct > state.stand.actMax) {
      state.stand.currentAct = 1;
    }
    saveAndRender();
  });

  document.querySelectorAll('.act-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.stand.currentAct = parseInt(btn.dataset.act) || 1;
      saveAndRender();
    });
  });

  // Stand Randomizer Buttons (Spooky-Ghostwriter style)
  document.getElementById('btn-rand-ea').addEventListener('click', () => {
    const actObj = getActiveActObj();
    STAND_STATS_DEF.forEach(s => {
      actObj.stats[s.key] = Math.floor(Math.random() * 5) + 1; // 1 (E) .. 5 (A)
    });
    saveAndRender();
  });

  document.getElementById('btn-rand-full').addEventListener('click', () => {
    const actObj = getActiveActObj();
    STAND_STATS_DEF.forEach(s => {
      actObj.stats[s.key] = Math.floor(Math.random() * 8); // 0 (Ø) .. 7 (∞)
    });
    saveAndRender();
  });

  // Radar Chart Controls
  document.getElementById('colour_radar').addEventListener('input', e => {
    state.stand.radarColor = e.target.value;
    saveStateToStorage();
    drawStandRadarChart();
  });

  document.getElementById('transparent_colour').addEventListener('change', e => {
    state.stand.radarTransparent = e.target.checked;
    saveStateToStorage();
    drawStandRadarChart();
  });

  document.getElementById('part5_coin').addEventListener('change', e => {
    state.stand.radarPart5Coin = e.target.checked;
    saveStateToStorage();
    drawStandRadarChart();
  });

  document.getElementById('sToQuestionmark').addEventListener('change', e => {
    state.stand.radarSToQuestion = e.target.checked;
    saveStateToStorage();
    drawStandRadarChart();
  });

  document.getElementById('btn-download-chart').addEventListener('click', () => {
    const canvas = document.getElementById('myCanvas');
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(state.stand.name || 'stand_stats').replace(/\s+/g, '_')}_wheel.png`;
    a.click();
  });

  // User Randomizer & Radar Chart Controls
  document.getElementById('btn-user-rand-ea').addEventListener('click', () => {
    USER_STATS_DEF.forEach(s => {
      state.user.stats[s.key] = Math.floor(Math.random() * 5) + 1;
    });
    saveAndRender();
  });

  document.getElementById('btn-user-rand-full').addEventListener('click', () => {
    USER_STATS_DEF.forEach(s => {
      state.user.stats[s.key] = Math.floor(Math.random() * 8);
    });
    saveAndRender();
  });

  document.getElementById('user_colour_radar').addEventListener('input', e => {
    state.user.radarColor = e.target.value;
    saveStateToStorage();
    drawUserRadarChart();
  });

  document.getElementById('user_transparent_colour').addEventListener('change', e => {
    state.user.radarTransparent = e.target.checked;
    saveStateToStorage();
    drawUserRadarChart();
  });

  document.getElementById('user_part5_coin').addEventListener('change', e => {
    state.user.radarPart5Coin = e.target.checked;
    saveStateToStorage();
    drawUserRadarChart();
  });

  document.getElementById('user_sToQuestionmark').addEventListener('change', e => {
    state.user.radarSToQuestion = e.target.checked;
    saveStateToStorage();
    drawUserRadarChart();
  });

  document.getElementById('btn-download-user-chart').addEventListener('click', () => {
    const canvas = document.getElementById('userCanvas');
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(state.user.name || 'user_stats').replace(/\s+/g, '_')}_wheel.png`;
    a.click();
  });

  // Learning Trackers
  document.getElementById('btn-burn-learning').addEventListener('click', () => {
    const learnRank = getActiveActObj().stats.learning;
    if (state.stand.learningBurned < learnRank) {
      state.stand.learningBurned++;
      saveAndRender();
    }
  });

  document.getElementById('btn-unburn-learning').addEventListener('click', () => {
    if (state.stand.learningBurned > 0) {
      state.stand.learningBurned--;
      saveAndRender();
    }
  });

  document.getElementById('learning-temp-minus').addEventListener('click', () => {
    if (state.stand.learningTempCurrent > 0) {
      state.stand.learningTempCurrent--;
      saveAndRender();
    }
  });

  document.getElementById('learning-temp-plus').addEventListener('click', () => {
    const maxL = RANKS_META[getActiveActObj().stats.learning].resPoints;
    if (state.stand.learningTempCurrent < maxL) {
      state.stand.learningTempCurrent++;
      saveAndRender();
    }
  });

  document.getElementById('fights-minus').addEventListener('click', () => {
    if (state.stand.fightsCount > 0) {
      state.stand.fightsCount--;
      saveAndRender();
    }
  });

  document.getElementById('fights-plus').addEventListener('click', () => {
    state.stand.fightsCount++;
    saveAndRender();
  });

  document.getElementById('fights-reset').addEventListener('click', () => {
    state.stand.fightsCount = 0;
    saveAndRender();
  });

  document.querySelectorAll('.learning-unlocks-bar .btn-unlock[data-cost]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cost = parseInt(btn.dataset.cost) || 1;
      const typeName = btn.dataset.type;
      const actObj = getActiveActObj();
      const availPerm = Math.max(0, RANKS_META[actObj.stats.learning].resPoints - state.stand.learningBurned);
      if (availPerm < cost) {
        alert(`Недостаточно постоянных очков Learning! Нужно ${cost}, доступно ${availPerm}.`);
        return;
      }
      state.stand.learningBurned += cost;
      state.stand.fightsCount = 0;
      actObj.abilities.push({
        id: Date.now(),
        kind: 'ability',
        name: `[${typeName}] Новая способность`,
        cost: 0, // Открыто через Learning в ходе кампании
        desc: `Изучено за ${cost} пост. Learning.`
      });
      saveAndRender();
    });
  });

  // Add Ability / Property
  document.getElementById('btn-add-ability').addEventListener('click', () => {
    getActiveActObj().abilities.push({
      id: Date.now(),
      kind: 'ability',
      name: 'Новая Способность',
      cost: 2,
      desc: ''
    });
    saveAndRender();
  });

  document.getElementById('btn-add-property').addEventListener('click', () => {
    getActiveActObj().abilities.push({
      id: Date.now(),
      kind: 'property',
      name: 'Особое Свойство (Property)',
      cost: 3,
      desc: ''
    });
    saveAndRender();
  });

  // ==================== COMBAT & DICE ROLLER EVENTS ====================
  document.querySelectorAll('input[name="roll-mode"]').forEach(radio => {
    radio.addEventListener('change', () => {
      document.querySelectorAll('.mode-radio').forEach(l => l.classList.remove('active'));
      radio.closest('.mode-radio').classList.add('active');
      updateDiceRollerUI();
    });
  });

  ['roll-stat-1', 'roll-stat-2', 'roll-extra-dice', 'roll-dc', 'adv-hype', 'adv-tactic', 'adv-conviction', 'adv-luck-bonus', 'adv-learning-bonus'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', updateDiceRollerUI);
      el.addEventListener('input', updateDiceRollerUI);
    }
  });

  document.getElementById('btn-execute-roll').addEventListener('click', executeDiceRoll);

  // Post-roll buttons
  document.getElementById('btn-post-mulligan').addEventListener('click', () => {
    const availLuck = getAvailableTempLuck();
    if (availLuck < 4) {
      alert('Недостаточно временных очков Удачи для Mulligan (нужно 4)!');
      return;
    }
    state.user.luckTempSpent += 4;
    const luckAdvInput = document.getElementById('adv-luck-bonus');
    luckAdvInput.value = Math.min(3, (parseInt(luckAdvInput.value) || 0) + 1);
    saveAndRender();
    recalculateLastRollOutcome();
  });

  document.getElementById('btn-post-persist').addEventListener('click', triggerPersistLuck);

  document.getElementById('btn-apply-hit-to-me').addEventListener('click', () => {
    if (!state.combat.lastRoll) return;
    const diff = Math.abs(state.combat.lastRoll.diff) || 1;
    addInjuryHit(`Ранение от проверки (Разница ${state.combat.lastRoll.diff})`, diff);
  });

  // Hits & Injuries
  document.getElementById('btn-add-hit').addEventListener('click', () => {
    const descEl = document.getElementById('new-hit-desc');
    const sevEl = document.getElementById('new-hit-severity');
    const desc = descEl.value.trim() || 'Боевое ранение (Hit)';
    const sev = parseInt(sevEl.value) || 1;
    addInjuryHit(desc, sev);
    descEl.value = '';
  });

  // Quick Luck Moves
  document.querySelectorAll('.luck-action-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.luckPerm === 'true') {
        triggerPersistLuck();
        return;
      }
      const cost = parseInt(btn.dataset.luckCost) || 1;
      const name = btn.dataset.luckName;
      const avail = getAvailableTempLuck();
      if (avail < cost) {
        alert(`Недостаточно доступной временной Удачи для ${name}! Нужно ${cost}, доступно ${avail}.`);
        return;
      }
      state.user.luckTempSpent += cost;
      if (cost === 2 || cost === 4) {
        const luckAdvInput = document.getElementById('adv-luck-bonus');
        luckAdvInput.value = Math.min(3, (parseInt(luckAdvInput.value) || 0) + 1);
      }
      saveAndRender();
    });
  });

  // Gambits
  document.getElementById('btn-place-gambit').addEventListener('click', () => {
    const sel = document.getElementById('gambit-bonus-type');
    const opt = sel.options[sel.selectedIndex];
    const bonusType = sel.value;
    const stake = parseInt(opt.dataset.stake) || 1;
    const trigger = document.getElementById('gambit-trigger').value.trim();
    const result = document.getElementById('gambit-result').value.trim();

    if (!trigger) {
      alert('Укажите Условие (Trigger) Гамбита!');
      return;
    }
    const avail = getAvailableTempLuck();
    if (avail < stake) {
      alert(`Недостаточно свободной Удачи для ставки Гамбита! Требуется ставка: ${stake}, доступно: ${avail}.`);
      return;
    }

    state.combat.gambits.push({
      id: Date.now(),
      bonusType,
      stake,
      trigger,
      result: result || `Активация бонуса ${bonusType}`,
      revealed: false,
    });

    document.getElementById('gambit-trigger').value = '';
    document.getElementById('gambit-result').value = '';
    saveAndRender();
  });
}

function triggerPersistLuck() {
  const availPermLuck = Math.max(0, state.user.stats.luck - state.user.luckBurned);
  if (availPermLuck < 2) {
    alert(`Недостаточно постоянных рангов Удачи для Persist (нужно сжечь 2 постоянных ранга, доступно ${availPermLuck})!`);
    return;
  }
  state.user.luckBurned += 2;
  if (state.combat.lastRoll) {
    state.combat.lastRoll.persisted = true;
  }
  saveAndRender();
  recalculateLastRollOutcome();
}

function saveAndRender() {
  saveStateToStorage();
  renderAll();
}

// ==================== POOL & COST CALCULATIONS ====================

function getStakedLuckTotal() {
  return state.combat.gambits
    .filter(g => !g.revealed)
    .reduce((acc, g) => acc + g.stake, 0);
}

function getAvailableTempLuck() {
  const maxTemp = RANKS_META[state.user.stats.luck].resPoints;
  const staked = getStakedLuckTotal();
  return Math.max(0, maxTemp - state.user.luckTempSpent - staked);
}

function calculatePools() {
  let baseUser = state.customUserBase;
  let baseStand = state.customStandBase;
  if (state.campaignLevel !== 'Custom' && CAMPAIGN_LEVELS[state.campaignLevel]) {
    baseUser = CAMPAIGN_LEVELS[state.campaignLevel].user;
    baseStand = CAMPAIGN_LEVELS[state.campaignLevel].stand;
  }

  if (state.poolSwap) {
    const tmp = baseUser;
    baseUser = baseStand;
    baseStand = tmp;
  }

  let userTotal = baseUser - state.poolShift + (state.bonusUserPts || 0);
  let standTotal = baseStand + state.poolShift + (state.bonusStandPts || 0);

  // Integrated stand gives +2 to Stand pool (or cost -2)
  if (state.stand.archetypes.includes('integrated')) {
    standTotal += 2;
  }

  // Act Stand scales total Stand pool per Act (2 acts -> ceil(3/4), 3 acts -> ceil(2/3), Act 4 -> ceil(4/3))
  if (state.stand.archetypes.includes('act')) {
    const maxA = state.stand.actMax;
    if (state.stand.currentAct === 4 || maxA === 4) {
      standTotal = Math.ceil((standTotal * 4) / 3);
    } else if (maxA === 2) {
      standTotal = Math.ceil((standTotal * 3) / 4);
    } else if (maxA === 3) {
      standTotal = Math.ceil((standTotal * 2) / 3);
    }
  }

  // User Spent
  const spInfo = SPECIES_INFO[state.user.species] || SPECIES_INFO.human;
  let userSpent = spInfo.userCost + (state.user.itemsCost || 0);

  USER_STATS_DEF.forEach(s => {
    const r = state.user.stats[s.key];
    // If Pillar Man boosted this stat to S (6), it was boosted by the species feature
    if (state.user.species === 'pillar' && state.user.speciesSStat === s.key && r === 6) {
      // Pillar Man 10 pts covers raising one stat to S
      return;
    }
    if (r === 0) {
      // По правилам: ранг Ø стоит 0 очков и даёт +1 к пулу статов Юзера
      userTotal += 1;
    } else {
      userSpent += RANKS_META[r].cost;
    }
  });

  // Stand Spent (for current Act)
  let standSpent = spInfo.standCost;
  STAND_ARCHETYPES.forEach(arch => {
    if (arch.id !== 'integrated' && state.stand.archetypes.includes(arch.id)) {
      standSpent += arch.cost;
    }
  });

  const actObj = getActiveActObj();
  const isIndep = state.stand.archetypes.includes('independent');

  STAND_STATS_DEF.forEach(s => {
    const r = actObj.stats[s.key];
    if (state.user.species === 'animal' && state.user.speciesSStat === s.key && r === 6) {
      return;
    }
    if (r === 0) {
      // По правилам: ранг Ø стоит 0 очков и даёт +1 к пулу статов Стенда
      standTotal += 1;
    } else {
      let c = RANKS_META[r].cost;
      // Independent: Learning costs 2x for the corresponding rank
      if (isIndep && s.key === 'learning' && c > 0) {
        c *= 2;
      }
      standSpent += c;
    }
  });

  let abilityPointsOnly = 0;
  actObj.abilities.forEach(ab => {
    const c = parseInt(ab.cost) || 0;
    standSpent += c;
    if (ab.kind === 'ability' && c > 0) {
      abilityPointsOnly += c;
    }
  });

  // Independent Stand Mental Pool: Learning Ranks * 3/2
  const learnRankIdx = actObj.stats.learning;
  let indepTotal = Math.floor((RANKS_META[learnRankIdx].resPoints * 3) / 2);
  let indepSpent = 0;
  INDEP_STATS_DEF.forEach(s => {
    const r = state.stand.indepStats[s.key];
    if (r === 0) {
      indepTotal += 1;
    } else {
      indepSpent += RANKS_META[r].cost;
    }
  });

  return {
    userTotal,
    userSpent,
    standTotal,
    standSpent,
    abilityPointsOnly,
    indepTotal,
    indepSpent,
  };
}

// ==================== RENDERING FUNCTIONS ====================

function renderAvatarSlot(imgId, placeholderId, clearBtnId, dataUrl) {
  const img = document.getElementById(imgId);
  const placeholder = document.getElementById(placeholderId);
  const clearBtn = document.getElementById(clearBtnId);
  const frame = img ? img.closest('.avatar-frame') : null;
  const hasImg = Boolean(dataUrl);

  if (img) {
    img.src = hasImg ? dataUrl : '';
    img.hidden = !hasImg;
  }
  if (placeholder) placeholder.hidden = hasImg;
  if (clearBtn) clearBtn.hidden = !hasImg;
  if (frame) frame.classList.toggle('has-image', hasImg);
}

function renderAll() {
  const pools = calculatePools();

  // Master (GM) Mode UI
  const gmBtn = document.getElementById('btn-gm-mode');
  if (gmBtn) {
    gmBtn.classList.toggle('active', state.gmMode);
    gmBtn.textContent = state.gmMode ? '👑 Режим ДМа: ВКЛ' : '👑 Режим ДМа: ВЫКЛ';
  }
  document.body.classList.toggle('gm-mode-active', state.gmMode);

  // Header & Campaign Bar
  document.getElementById('power-level-select').value = state.campaignLevel;
  document.getElementById('custom-pools-wrap').style.display = state.campaignLevel === 'Custom' ? 'flex' : 'none';
  document.getElementById('custom-user-base').value = state.customUserBase;
  document.getElementById('custom-stand-base').value = state.customStandBase;

  const shiftLabel = state.poolShift === 0 ? '0' : (state.poolShift > 0 ? `+${state.poolShift} в Стенд` : `+${Math.abs(state.poolShift)} в Юзер`);
  document.getElementById('pool-shift-label').textContent = shiftLabel;
  document.getElementById('pool-swap-check').checked = state.poolSwap;
  document.getElementById('bonus-user-pts').value = state.bonusUserPts;
  document.getElementById('bonus-stand-pts').value = state.bonusStandPts;

  // Pool Summary Pills
  const userPill = document.getElementById('user-pool-pill');
  document.getElementById('user-spent').textContent = pools.userSpent;
  document.getElementById('user-total').textContent = pools.userTotal;
  userPill.classList.toggle('over-budget', !state.gmMode && pools.userSpent > pools.userTotal);
  userPill.classList.toggle('exact-budget', pools.userSpent === pools.userTotal);

  const standPill = document.getElementById('stand-pool-pill');
  document.getElementById('stand-spent').textContent = pools.standSpent;
  document.getElementById('stand-total').textContent = pools.standTotal;
  standPill.classList.toggle('over-budget', !state.gmMode && pools.standSpent > pools.standTotal);
  standPill.classList.toggle('exact-budget', pools.standSpent === pools.standTotal);

  const isIndep = state.stand.archetypes.includes('independent');
  const indepPill = document.getElementById('indep-pool-pill');
  indepPill.style.display = isIndep ? 'flex' : 'none';
  if (isIndep) {
    document.getElementById('indep-spent').textContent = pools.indepSpent;
    document.getElementById('indep-total').textContent = pools.indepTotal;
    indepPill.classList.toggle('over-budget', !state.gmMode && pools.indepSpent > pools.indepTotal);
  }

  // User Fields
  document.getElementById('user-name').value = state.user.name;
  document.getElementById('user-species').value = state.user.species;
  renderAvatarSlot('user-avatar-img', 'user-avatar-placeholder', 'btn-clear-user-avatar', state.user.avatar);
  renderAvatarSlot('stand-avatar-img', 'stand-avatar-placeholder', 'btn-clear-stand-avatar', state.stand.avatar);
  document.getElementById('user-traits').value = state.user.traits;
  document.getElementById('user-species-desc').value = state.user.speciesDesc;
  document.getElementById('user-bio').value = state.user.bio;
  document.getElementById('user-items').value = state.user.items;
  document.getElementById('user-items-cost').value = state.user.itemsCost;

  // Restore saved heights for static textareas
  ['user-traits', 'user-species-desc', 'user-bio', 'stand-design'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.style.height = state.textareaHeights?.[id] ? `${state.textareaHeights[id]}px` : '';
    }
  });

  // Species Info Banner & S-Bonus Selector
  const spInfo = SPECIES_INFO[state.user.species] || SPECIES_INFO.human;
  const spBanner = document.getElementById('species-info-box');
  if (spInfo.text) {
    spBanner.style.display = 'block';
    spBanner.innerHTML = spInfo.text;
  } else {
    spBanner.style.display = 'none';
  }

  const sWrap = document.getElementById('species-s-selector-wrap');
  const sSelect = document.getElementById('species-s-stat');
  if (spInfo.sTarget) {
    sWrap.style.display = 'flex';
    const list = spInfo.sTarget === 'stand' ? STAND_STATS_DEF : USER_STATS_DEF;
    document.getElementById('species-s-label').textContent =
      spInfo.sTarget === 'stand' ? 'Бонус Животного (Повысить стат Стенда до S):' : 'Бонус Пиллармена (Повысить стат Юзера до S):';
    sSelect.innerHTML = list.map(st => `<option value="${st.key}" ${state.user.speciesSStat === st.key ? 'selected' : ''}>${st.name}</option>`).join('');
  } else {
    sWrap.style.display = 'none';
  }

  // HP & Movement Vitals
  document.getElementById('hp-max-select').value = state.user.hpMax;
  document.getElementById('hp-current-display').textContent = `${state.user.hpCurrent} / ${state.user.hpMax}`;
  const darkBtn = document.getElementById('btn-dark-determination');
  if (darkBtn) {
    darkBtn.classList.toggle('active', state.user.darkDetermination);
    darkBtn.textContent = state.user.darkDetermination
      ? '✕ Снять Тёмную решимость'
      : '🔥 Тёмная решимость';
    darkBtn.title = state.user.darkDetermination
      ? 'Нажмите, чтобы отключить Тёмную решимость (после боя или цели)'
      : 'Тёмная решимость: Подняться при 0 ХП на ХП = -1 (исцеление заблокировано)';
  }
  const hpPlusBtn = document.getElementById('btn-hp-plus');
  if (hpPlusBtn) {
    hpPlusBtn.disabled = state.user.darkDetermination;
    hpPlusBtn.title = state.user.darkDetermination
      ? 'Исцеление заблокировано во время Тёмной решимости — сначала снимите её'
      : 'Восстановить +1 ХП';
  }
  const hpBadge = document.getElementById('hp-status-badge');
  hpBadge.className = 'hp-status-badge';
  const isVampire = state.stand.powerSource === 'vampire' || (state.stand.powerSource === 'hybrid' && state.stand.secondarySource === 'vampire');

  if (state.user.hpCurrent <= -2) {
    hpBadge.textContent = '💀 СМЕРТЬ (ХП = −2)';
    hpBadge.classList.add('status-dead');
  } else if (state.user.darkDetermination || state.user.hpCurrent === -1) {
    hpBadge.textContent = isVampire ? '🧛 В бою (Вампир не падает при −1 ХП)' : '🔥 ТЁМНАЯ РЕШИМОСТЬ (ХП = −1, след. Hit смертелен!)';
    hpBadge.classList.add('status-dark');
  } else if (state.user.hpCurrent === 0) {
    hpBadge.textContent = isVampire ? '🧛 В бою (Вампир не выходит из строя при 0 ХП!)' : '⚠️ ВЫВЕДЕН ИЗ СТРОЯ (Эффект Спидвагона)';
    hpBadge.classList.add('status-down');
  } else {
    hpBadge.textContent = `В строю (Активных ран: ${state.combat.hits.length})`;
  }

  const bodyRank = RANKS_META[state.user.stats.body];
  const tiles = bodyRank.moveMult;
  const meters = tiles * 2;
  const sprintTiles = Math.floor(tiles * 1.5 * 10) / 10;
  const sprintMeters = sprintTiles * 2;
  document.getElementById('user-move-display').textContent = `${meters} м (${tiles} кл.)`;
  document.getElementById('user-sprint-display').textContent = `Бег (×1.5): ${sprintMeters} м (${sprintTiles} кл.)`;

  // Render User Stats Table
  renderStatsList('user-stats-list', USER_STATS_DEF, state.user.stats, (key, rankIdx) => {
    state.user.stats[key] = rankIdx;
    saveAndRender();
  }, 'user');

  // Luck Resource Box
  const effectiveLuckIdx = Math.max(0, state.user.stats.luck - state.user.luckBurned);
  const maxTempLuck = RANKS_META[state.user.stats.luck].resPoints; // Временный пул считается от исходного ранга!
  const stakedLuck = getStakedLuckTotal();
  const availLuck = getAvailableTempLuck();

  document.getElementById('luck-temp-val').textContent = `${maxTempLuck - state.user.luckTempSpent} / ${maxTempLuck}`;
  document.getElementById('luck-staked-val').textContent = stakedLuck;
  document.getElementById('luck-avail-val').textContent = availLuck;
  document.getElementById('luck-burned-badge').textContent = `Пост. ранг: ${RANKS_META[effectiveLuckIdx].label} (Сожжено: ${state.user.luckBurned})`;

  // Stand / Power Source Section
  document.getElementById('power-source-type').value = state.stand.powerSource;
  document.getElementById('hybrid-secondary-box').style.display = state.stand.powerSource === 'hybrid' ? 'flex' : 'none';
  document.getElementById('secondary-power-type').value = state.stand.secondarySource;
  document.getElementById('stand-name').value = state.stand.name;
  document.getElementById('stand-design').value = state.stand.design;

  renderPowerSourceContext();
  renderStandArchetypes();

  // Render Stand Stats Table
  const actObj = getActiveActObj();
  renderStatsList('stand-stats-list', STAND_STATS_DEF, actObj.stats, (key, rankIdx) => {
    actObj.stats[key] = rankIdx;
    if (key === 'learning') {
      state.stand.learningTempCurrent = RANKS_META[rankIdx].resPoints;
    }
    saveAndRender();
  }, 'stand');

  // Stand Range & Movement Computed Bar
  renderStandRangeAndMove(actObj.stats);

  // Independent Stand Mental Stats
  const indepSec = document.getElementById('independent-stats-section');
  indepSec.style.display = isIndep ? 'block' : 'none';
  if (isIndep) {
    renderStatsList('indep-stats-list', INDEP_STATS_DEF, state.stand.indepStats, (key, rankIdx) => {
      state.stand.indepStats[key] = rankIdx;
      saveAndRender();
    }, 'indep');
  }

  // Learning Resource Box
  const learnRankIdx = actObj.stats.learning;
  const maxPermLearn = RANKS_META[learnRankIdx].resPoints;
  const availPermLearn = Math.max(0, maxPermLearn - state.stand.learningBurned);
  document.getElementById('learning-perm-avail').textContent = `${availPermLearn} (Ранг ${RANKS_META[Math.max(0, learnRankIdx - state.stand.learningBurned)].label})`;
  document.getElementById('learning-burned-badge').textContent = state.stand.learningBurned;
  document.getElementById('fights-count-val').textContent = state.stand.fightsCount;

  const usesTempLearning = state.stand.powerSource !== 'stand';
  const tempLearnItem = document.getElementById('temp-learning-item');
  tempLearnItem.style.display = usesTempLearning ? 'flex' : 'none';
  if (usesTempLearning) {
    document.getElementById('learning-temp-val').textContent = `${state.stand.learningTempCurrent} / ${maxPermLearn}`;
  }

  // Abilities & Properties
  const abTitle = document.getElementById('abilities-section-title');
  const capBadge = document.getElementById('ability-cap-badge');
  if (state.gmMode) {
    if (abTitle) abTitle.textContent = 'Способности и Свойства (👑 Режим ДМа — без ограничений)';
    capBadge.textContent = `Очки способностей: ${pools.abilityPointsOnly} (∞ • ДМ)`;
    capBadge.style.borderColor = '#d4af37';
  } else {
    if (abTitle) abTitle.textContent = 'Способности и Свойства (Макс. 6 очков на осн. способность)';
    capBadge.textContent = `Очки осн. способностей: ${pools.abilityPointsOnly} / 6`;
    capBadge.style.borderColor = pools.abilityPointsOnly > 6 ? '#e11d48' : '#d4af37';
  }
  renderAbilitiesList(actObj.abilities);

  // Sync Radar Controls & Draw Canvases
  document.getElementById('colour_radar').value = state.stand.radarColor;
  document.getElementById('transparent_colour').checked = state.stand.radarTransparent;
  document.getElementById('part5_coin').checked = state.stand.radarPart5Coin;
  document.getElementById('sToQuestionmark').checked = state.stand.radarSToQuestion;
  drawStandRadarChart();

  document.getElementById('user_colour_radar').value = state.user.radarColor || '#9333ea';
  document.getElementById('user_transparent_colour').checked = state.user.radarTransparent !== false;
  document.getElementById('user_part5_coin').checked = state.user.radarPart5Coin !== false;
  document.getElementById('user_sToQuestionmark').checked = !!state.user.radarSToQuestion;
  drawUserRadarChart();

  // Combat Tab Lists & Roller Selectors
  populateRollerSelects();
  updateDiceRollerUI();
  renderHitsList();
  renderGambitsList();
}

function renderStatsList(containerId, statsDef, statsValues, onSelectRank, groupType) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  const isIndep = state.stand.archetypes.includes('independent');

  statsDef.forEach(s => {
    const currentRank = statsValues[s.key] ?? 3;
    const rMeta = RANKS_META[currentRank];

    const row = document.createElement('div');
    row.className = 'stat-row';

    // Left column: Name & sub
    const nameCol = document.createElement('div');
    nameCol.className = 'stat-name-col';
    nameCol.innerHTML = `<strong>${s.name}</strong><span>${s.sub}</span>`;

    // Middle column: Rank buttons Ø E D C B A S ∞
    const pillsCol = document.createElement('div');
    pillsCol.className = 'rank-pills';
    RANKS_META.forEach(rm => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rank-btn' + (rm.idx === currentRank ? ' active' : '');
      btn.dataset.rank = rm.idx;
      btn.textContent = rm.label;
      btn.title = rm.idx === 0
        ? 'Ранг Ø (авто-провал): 0 очков + 1 бонусное очко в пул статов'
        : (rm.idx === 6 ? 'Ранг S (7d6): по виду или со способностью с дебаффом' : (rm.idx === 7 ? 'Ранг ∞ (10d6): нельзя купить на старте' : `Ранг ${rm.label} (${rm.dice}d6): ${rm.cost} очк.`));
      btn.addEventListener('click', () => onSelectRank(s.key, rm.idx));
      pillsCol.appendChild(btn);
    });

    // Right column: Dice/Points & Cost
    const metaCol = document.createElement('div');
    metaCol.className = 'stat-meta-col';

    let primaryLabel = `${rMeta.dice}d6`;
    if (s.isResource) {
      primaryLabel = `${rMeta.resPoints} очк. ресурса`;
    } else if (s.isRange) {
      primaryLabel = `Ранг ${rMeta.label} (${rMeta.dice}d6)`;
    }

    let costVal = rMeta.cost;
    if (groupType === 'stand' && isIndep && s.key === 'learning' && costVal > 0) {
      costVal *= 2;
    }
    let costText = costVal === -1 ? '+1 в пул' : `${costVal} очк.`;
    if (currentRank === 6) costText = 'Ранг S';
    if (currentRank === 7) costText = 'Ранг ∞';

    metaCol.innerHTML = `<span class="dice-tag">${primaryLabel}</span><span class="cost-tag">${costText}</span>`;

    // Quick Roll Button
    const rollBtn = document.createElement('button');
    rollBtn.type = 'button';
    rollBtn.className = 'btn-quick-roll';
    rollBtn.title = `Бросить ${s.name} в генераторе`;
    rollBtn.textContent = '🎲';
    rollBtn.addEventListener('click', () => {
      const sel1 = document.getElementById('roll-stat-1');
      const targetVal = `${groupType}:${s.key}`;
      if (sel1.querySelector(`option[value="${targetVal}"]`)) {
        sel1.value = targetVal;
      }
      updateDiceRollerUI();
      const combatSec = document.getElementById('combat-section');
      if (combatSec) {
        combatSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      const rollerCard = document.querySelector('.roller-card');
      if (rollerCard) {
        rollerCard.classList.remove('pulse-highlight');
        void rollerCard.offsetWidth;
        rollerCard.classList.add('pulse-highlight');
      }
    });

    row.appendChild(nameCol);
    row.appendChild(pillsCol);
    row.appendChild(metaCol);
    row.appendChild(rollBtn);
    container.appendChild(row);
  });
}

function renderStandArchetypes() {
  const showTypes = state.stand.powerSource === 'stand' || state.stand.powerSource === 'hybrid';
  document.getElementById('stand-types-section').style.display = showTypes ? 'block' : 'none';
  if (!showTypes) return;

  const grid = document.getElementById('stand-archetypes-grid');
  grid.innerHTML = '';

  STAND_ARCHETYPES.forEach(arch => {
    const active = state.stand.archetypes.includes(arch.id);
    const chip = document.createElement('div');
    chip.className = 'arch-chip' + (active ? ' active' : '');
    chip.title = arch.desc;
    chip.innerHTML = `
      <span>${arch.name}</span>
      ${arch.costLabel ? `<span class="arch-cost">${arch.costLabel}</span>` : ''}
    `;
    chip.addEventListener('click', () => {
      const idx = state.stand.archetypes.indexOf(arch.id);
      if (idx >= 0) {
        state.stand.archetypes.splice(idx, 1);
      } else {
        state.stand.archetypes.push(arch.id);
        // Act requires minimum Learning B (4)
        if (arch.id === 'act' && getActiveActObj().stats.learning < 4) {
          getActiveActObj().stats.learning = 4;
        }
      }
      saveAndRender();
    });
    grid.appendChild(chip);
  });

  // Act Controls
  const isAct = state.stand.archetypes.includes('act');
  const actBox = document.getElementById('act-stand-controls');
  actBox.style.display = isAct ? 'block' : 'none';
  if (isAct) {
    document.getElementById('act-max-select').value = state.stand.actMax;
    document.querySelectorAll('.act-tab-btn').forEach(btn => {
      const aNum = parseInt(btn.dataset.act);
      btn.style.display = aNum <= state.stand.actMax ? 'inline-block' : 'none';
      btn.classList.toggle('active', aNum === state.stand.currentAct);
    });
  }
}

function renderPowerSourceContext() {
  const src = state.stand.powerSource === 'hybrid' ? state.stand.secondarySource : state.stand.powerSource;
  const panel = document.getElementById('alt-source-mechanics');
  const rIdx = getActiveActObj().stats.range;

  if (state.stand.powerSource === 'stand') {
    panel.style.display = 'none';
    document.getElementById('power-source-subtitle').textContent = 'Проявление боевого духа';
    document.getElementById('stand-stats-heading').textContent = 'Характеристики Стенда';
    return;
  }

  panel.style.display = 'block';
  if (src === 'hamon') {
    document.getElementById('power-source-subtitle').textContent = 'Древняя техника дыхания Хамон 🌊';
    document.getElementById('stand-stats-heading').textContent = 'Характеристики Хамона';
    panel.innerHTML = `
      <strong>🌊 Воин Хамона:</strong>
      <div>• <strong>Проводимость (Range ${RANKS_META[rIdx].label}):</strong> ${HAMON_RANGE_DESC[rIdx]}</div>
      <div>• <strong>Сендо Солнечного света (X врем. Learning):</strong> +1 Преимущество против мертвецов за очко (кап до +4).</div>
      <div>• <strong>Лечение Хамона (X врем. Learning):</strong> Уменьшает тяжесть ранений Hit на X (при 0 излечивает).</div>
      <div>• <strong>Ритмическое Дыхание:</strong> +1 врем. Learning в конец раунда без полученных Hit (−1 если получили Hit).</div>
    `;
  } else if (src === 'vampire') {
    const isPillar = state.user.species === 'pillar';
    document.getElementById('power-source-subtitle').textContent = isPillar ? 'Пиллармен с Каменной Маской 🗿🧛' : 'Вампир Каменной Маски 🧛';
    document.getElementById('stand-stats-heading').textContent = 'Характеристики Вампира';
    panel.innerHTML = `
      <strong>🧛 ${isPillar ? 'Суперчеловеческое тело (Пиллармен + Маска)' : 'Нечеловеческое тело (Вампир)'}:</strong>
      <div>• <strong>Контроль систем органов (Range ${RANKS_META[rIdx].label}):</strong> ${VAMPIRE_RANGE_DESC[rIdx]}</div>
      <div>• <strong>Бессмертие тела:</strong> Не выходит из строя при 0 и −1 ХП (смерть при −2 ХП). Солнце и Хамон = Hit тяжести 9 (убивает при 0 ХП).</div>
      <div>• <strong>${isPillar ? 'Поглощение' : 'Высасывание крови'}:</strong> Восстанавливает +1 (тяжесть 1–3), +2 (тяжесть 4–6) или +3 (тяжесть 7+) врем. Learning.</div>
      <div>• <strong>Регенерация (−2 врем. Learning):</strong> Действием полностью снимает полученный Hit. <strong>Зомбификация (X врем. Learning):</strong> ХП зомби = X×4.</div>
    `;
  } else if (src === 'cyborg') {
    document.getElementById('power-source-subtitle').textContent = 'Триумф науки и техники 🤖';
    document.getElementById('stand-stats-heading').textContent = 'Характеристики Киборга';
    panel.innerHTML = `
      <strong>🤖 Киборг (До 2 Базовых Апгрейдов по ≤3 очка; всего макс. 5 Апгрейдов):</strong>
      <div>• <strong>Изощрённость технологий (Range ${RANKS_META[rIdx].label}):</strong> ${CYBORG_RANGE_DESC[rIdx]}</div>
      <div>• <strong>Экспериментальный Апгрейд (−3 врем. Learning):</strong> Навсегда создаёт новый апгрейд (разрушается при выведении из строя).</div>
      <div>• <strong>Корректировка (−2 врем. Learning):</strong> +1 очко модификации существующему апгрейду (до 3 очков).</div>
      <div>• <strong>Перестройка (X пост. Learning):</strong> Восстановление после смерти + новые апгрейды и статы.</div>
    `;
  }
}

function renderStandRangeAndMove(stats) {
  const rangeMeta = RANKS_META[stats.range];
  const speedMeta = RANKS_META[stats.speed];

  document.getElementById('stand-range-display').textContent = rangeMeta.rangeText;

  if (stats.speed >= stats.range) {
    document.getElementById('stand-move-display').textContent = `Свободно внутри радиуса (Speed ${speedMeta.label} ≥ Range ${rangeMeta.label})`;
  } else {
    const moveRankMeta = RANKS_META[stats.speed];
    document.getElementById('stand-move-display').textContent = `Ограничено Speed ${speedMeta.label}: до ${moveRankMeta.rangeText.split(' ')[0]} м/ход`;
  }
}

function renderAbilitiesList(abilities) {
  abilityResizeObservers.forEach(ro => ro.disconnect());
  abilityResizeObservers = [];

  const container = document.getElementById('abilities-list');
  container.innerHTML = '';

  abilities.forEach((ab, idx) => {
    const item = document.createElement('div');
    item.className = 'ability-item';

    const kindLabel = ab.kind === 'property' ? 'Свойство (Property)' : 'Способность';
    const kindClass = ab.kind === 'property' ? 'kind-property' : '';

    const costAttrs = state.gmMode ? 'min="-99" max="999"' : 'min="-5" max="10"';
    const heightStyle = ab.descHeight ? `height:${ab.descHeight}px;` : '';

    item.innerHTML = `
      <div class="ability-top-row">
        <span class="ability-kind-badge ${kindClass}">${kindLabel}</span>
        <input type="text" class="jojo-input grow ab-name-input" value="${escapeHtml(ab.name)}" placeholder="Название способности...">
        <label style="font-size:11px; color:var(--text-muted);">Очки:</label>
        <input type="number" class="jojo-input-sm ab-cost-input" value="${ab.cost}" ${costAttrs}>
        <button type="button" class="btn-mini btn-danger ab-del-btn" title="Удалить">✕</button>
      </div>
      <textarea rows="2" class="jojo-textarea ab-desc-input" style="width:100%; ${heightStyle}" placeholder="Описание действия, условий активации, ограничений...">${escapeHtml(ab.desc)}</textarea>
    `;

    item.querySelector('.ab-name-input').addEventListener('input', e => {
      ab.name = e.target.value;
      saveStateToStorage();
    });
    item.querySelector('.ab-cost-input').addEventListener('input', e => {
      ab.cost = parseInt(e.target.value) || 0;
      saveAndRender();
    });
    const descEl = item.querySelector('.ab-desc-input');
    descEl.addEventListener('input', e => {
      ab.desc = e.target.value;
      saveStateToStorage();
    });
    const ro = observeTextareaResize(descEl, () => ab.descHeight, h => { ab.descHeight = h; });
    if (ro) abilityResizeObservers.push(ro);
    item.querySelector('.ab-del-btn').addEventListener('click', () => {
      abilities.splice(idx, 1);
      saveAndRender();
    });

    container.appendChild(item);
  });
}

// ==================== SPOOKY-GHOSTWRITER STAND RADAR CHART ENGINE ====================

function mapRankToChartIndex(rankIdx) {
  // В книге правил: 0=Ø, 1=E, 2=D, 3=C, 4=B, 5=A, 6=S, 7=∞
  // На графике spooky-ghostwriter: 0..6, где 6 — внешний край (для S и ∞)
  return Math.min(6, Math.max(0, rankIdx));
}

function getChartRankLetter(rankIdx, sToQuestion) {
  if (rankIdx === 0) return 'NONE';
  if (rankIdx === 6) return sToQuestion ? '?' : 'S';
  if (rankIdx === 7) return '∞';
  return RANKS_META[rankIdx].chartText;
}

function drawStandRadarChart() {
  const canvas = document.getElementById('myCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const imgStats = document.getElementById('stats');
  const imgCoin = document.getElementById('coin');
  const imgNoRing = document.getElementById('stats_noring');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const actStats = getActiveActObj().stats;
  const effectiveLearning = Math.max(0, actStats.learning - (state.stand.learningBurned || 0));
  const pIdx = mapRankToChartIndex(actStats.power);
  const sIdx = mapRankToChartIndex(actStats.speed);
  const rIdx = mapRankToChartIndex(actStats.range);
  const dIdx = mapRankToChartIndex(actStats.durability);
  const prIdx = mapRankToChartIndex(actStats.precision);
  const lIdx = mapRankToChartIndex(effectiveLearning);

  const useCoin = state.stand.radarPart5Coin;
  const isTransp = state.stand.radarTransparent;
  const sToQ = state.stand.radarSToQuestion;

  function drawCoinLayer() {
    if (useCoin && imgCoin && imgCoin.complete && imgCoin.naturalWidth > 0) {
      ctx.globalAlpha = 1.0;
      ctx.drawImage(imgCoin, 0, 3, canvas.width, canvas.height);
    }
  }

  function drawGraphTemplateLayer() {
    ctx.globalAlpha = 1.0;
    const targetImg = useCoin ? imgNoRing : imgStats;
    if (targetImg && targetImg.complete && targetImg.naturalWidth > 0) {
      ctx.drawImage(targetImg, 0, 0, canvas.width, canvas.height);
    }
  }

  function drawPolygonLayer() {
    ctx.globalAlpha = isTransp ? 0.55 : 1.0;
    ctx.fillStyle = state.stand.radarColor || '#e11d48';
    ctx.beginPath();
    ctx.moveTo(CHART_COORDS.PowerX[pIdx], CHART_COORDS.PowerY[pIdx]);
    ctx.lineTo(CHART_COORDS.SpeedX[sIdx], CHART_COORDS.SpeedY[sIdx]);
    ctx.lineTo(CHART_COORDS.RangeX[rIdx], CHART_COORDS.RangeY[rIdx]);
    ctx.lineTo(CHART_COORDS.DurabilityX[dIdx], CHART_COORDS.DurabilityY[dIdx]);
    ctx.lineTo(CHART_COORDS.PrecisionX[prIdx], CHART_COORDS.PrecisionY[prIdx]);
    ctx.lineTo(CHART_COORDS.PotentialX[lIdx], CHART_COORDS.PotentialY[lIdx]);
    ctx.closePath();
    ctx.fill();

    // Чёткий контур полигона
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.strokeStyle = state.stand.radarColor || '#e11d48';
    ctx.stroke();
  }

  function drawRankLabelsLayer() {
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = '#000000';

    const rawRanks = [
      actStats.power,
      actStats.speed,
      actStats.range,
      actStats.durability,
      actStats.precision,
      effectiveLearning,
    ];
    const positions = [
      CHART_COORDS.PowerTextPos,
      CHART_COORDS.SpeedTextPos,
      CHART_COORDS.RangeTextPos,
      CHART_COORDS.DurabilityTextPos,
      CHART_COORDS.PrecisionTextPos,
      CHART_COORDS.PotentialTextPos,
    ];

    rawRanks.forEach((rVal, i) => {
      const txt = getChartRankLetter(rVal, sToQ);
      let mod = 0;
      if (txt === 'NONE') {
        ctx.font = 'bold 12px Arial';
        mod = CHART_COORDS.NONE_MODIFIERS[i];
      } else {
        ctx.font = 'bold 24px Arial';
      }
      ctx.fillText(txt, positions[i][0] + mod, positions[i][1]);
    });
  }

  if (isTransp) {
    drawCoinLayer();
    drawGraphTemplateLayer();
    drawPolygonLayer();
    drawRankLabelsLayer();
  } else {
    drawCoinLayer();
    drawPolygonLayer();
    drawGraphTemplateLayer();
    drawRankLabelsLayer();
  }
}

function drawCurvedText(ctx, text, cx, cy, radius, centerAngle, flipBottom) {
  ctx.save();
  ctx.font = 'bold 13px Arial';
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const chars = text.split('');
  const charWidths = chars.map(ch => ctx.measureText(ch).width + 1.2);
  const totalWidth = charWidths.reduce((a, b) => a + b, 0);
  const totalArc = totalWidth / radius;

  // Along top half, characters progress clockwise (+angle); along bottom half, counter-clockwise (-angle) so text reads left-to-right upright
  let currentOffset = -totalArc / 2;
  chars.forEach((ch, idx) => {
    const halfCharArc = (charWidths[idx] / 2) / radius;
    const charCenterOffset = currentOffset + halfCharArc;
    const theta = flipBottom ? (centerAngle - charCenterOffset) : (centerAngle + charCenterOffset);

    ctx.save();
    ctx.translate(cx + Math.cos(theta) * radius, cy + Math.sin(theta) * radius);
    ctx.rotate(flipBottom ? (theta - Math.PI / 2) : (theta + Math.PI / 2));
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    currentOffset += charWidths[idx] / radius;
  });

  ctx.restore();
}

function drawUserRadarChart() {
  const canvas = document.getElementById('userCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const imgCoin = document.getElementById('coin');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const uStats = state.user.stats;
  const effectiveLuck = Math.max(0, uStats.luck - (state.user.luckBurned || 0));
  const bIdx = mapRankToChartIndex(uStats.body);
  const wIdx = mapRankToChartIndex(uStats.wit);
  const rIdx = mapRankToChartIndex(uStats.reason);
  const mIdx = mapRankToChartIndex(uStats.menacing);
  const plIdx = mapRankToChartIndex(uStats.pluck);
  const luIdx = mapRankToChartIndex(effectiveLuck);

  const useCoin = state.user.radarPart5Coin !== false;
  const isTransp = state.user.radarTransparent !== false;
  const sToQ = !!state.user.radarSToQuestion;
  const color = state.user.radarColor || '#9333ea';

  const cx = 149;
  const cy = 149;

  function drawCoinLayer() {
    if (useCoin && imgCoin && imgCoin.complete && imgCoin.naturalWidth > 0) {
      ctx.globalAlpha = 1.0;
      ctx.drawImage(imgCoin, 0, 3, canvas.width, canvas.height);
    }
  }

  function drawUserTemplateLayer() {
    ctx.save();
    ctx.globalAlpha = 1.0;
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = '#000000';

    // Classic Part 3/4 outer segmented ring when Part 5 coin is unchecked
    if (!useCoin) {
      const rOuter = 143;
      const rInnerRing = 131;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(150, 150, rOuter, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(150, 150, rInnerRing, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 24; i++) {
        const ang = (i * 15 - 90) * (Math.PI / 180);
        ctx.lineWidth = (i === 0 || i === 12) ? 4.5 : 2.2;
        ctx.beginPath();
        ctx.moveTo(150 + Math.cos(ang) * rInnerRing, 150 + Math.sin(ang) * rInnerRing);
        ctx.lineTo(150 + Math.cos(ang) * rOuter, 150 + Math.sin(ang) * rOuter);
        ctx.stroke();
      }
    }

    // Inner radar circle
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(149, 150, 81, 0, Math.PI * 2);
    ctx.stroke();

    // 6 radial axes + tick marks at E..A
    const axesX = [CHART_COORDS.PowerX, CHART_COORDS.SpeedX, CHART_COORDS.RangeX, CHART_COORDS.DurabilityX, CHART_COORDS.PrecisionX, CHART_COORDS.PotentialX];
    const axesY = [CHART_COORDS.PowerY, CHART_COORDS.SpeedY, CHART_COORDS.RangeY, CHART_COORDS.DurabilityY, CHART_COORDS.PrecisionY, CHART_COORDS.PotentialY];

    axesX.forEach((xs, aIdx) => {
      const ys = axesY[aIdx];
      const endX = xs[6];
      const endY = ys[6];

      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      const dx = endX - cx;
      const dy = endY - cy;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      ctx.lineWidth = 1.3;
      for (let t = 1; t <= 5; t++) {
        const tx = xs[t];
        const ty = ys[t];
        ctx.beginPath();
        ctx.moveTo(tx - nx * 3, ty - ny * 3);
        ctx.lineTo(tx + nx * 3, ty + ny * 3);
        ctx.stroke();
      }
    });

    // Scale letters A, B, C, D, E next to top axis
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const scaleLetters = ['E', 'D', 'C', 'B', 'A'];
    for (let t = 1; t <= 5; t++) {
      ctx.fillText(scaleLetters[t - 1], 154, CHART_COORDS.PowerY[t] - 1);
    }

    // Curved axis labels around outer circle
    const labelRadius = 122;
    const labelsMeta = [
      { text: 'BODY',     angleDeg: -90,  flip: false },
      { text: 'WIT',      angleDeg: -30,  flip: false },
      { text: 'REASON',   angleDeg: 30,   flip: true  },
      { text: 'MENACING', angleDeg: 90,   flip: true  },
      { text: 'PLUCK',    angleDeg: 150,  flip: true  },
      { text: 'LUCK',     angleDeg: -150, flip: false },
    ];
    labelsMeta.forEach(item => {
      drawCurvedText(ctx, item.text, 150, 150, labelRadius, item.angleDeg * (Math.PI / 180), item.flip);
    });

    ctx.restore();
  }

  function drawPolygonLayer() {
    ctx.save();
    ctx.globalAlpha = isTransp ? 0.55 : 1.0;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(CHART_COORDS.PowerX[bIdx], CHART_COORDS.PowerY[bIdx]);
    ctx.lineTo(CHART_COORDS.SpeedX[wIdx], CHART_COORDS.SpeedY[wIdx]);
    ctx.lineTo(CHART_COORDS.RangeX[rIdx], CHART_COORDS.RangeY[rIdx]);
    ctx.lineTo(CHART_COORDS.DurabilityX[mIdx], CHART_COORDS.DurabilityY[mIdx]);
    ctx.lineTo(CHART_COORDS.PrecisionX[plIdx], CHART_COORDS.PrecisionY[plIdx]);
    ctx.lineTo(CHART_COORDS.PotentialX[luIdx], CHART_COORDS.PotentialY[luIdx]);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
  }

  function drawRankLabelsLayer() {
    ctx.save();
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = '#000000';

    const rawRanks = [
      uStats.body,
      uStats.wit,
      uStats.reason,
      uStats.menacing,
      uStats.pluck,
      effectiveLuck,
    ];
    const positions = [
      CHART_COORDS.PowerTextPos,
      CHART_COORDS.SpeedTextPos,
      CHART_COORDS.RangeTextPos,
      CHART_COORDS.DurabilityTextPos,
      CHART_COORDS.PrecisionTextPos,
      CHART_COORDS.PotentialTextPos,
    ];

    rawRanks.forEach((rVal, i) => {
      const txt = getChartRankLetter(rVal, sToQ);
      let mod = 0;
      if (txt === 'NONE') {
        ctx.font = 'bold 12px Arial';
        mod = CHART_COORDS.NONE_MODIFIERS[i];
      } else {
        ctx.font = 'bold 24px Arial';
      }
      ctx.fillText(txt, positions[i][0] + mod, positions[i][1]);
    });
    ctx.restore();
  }

  if (isTransp) {
    drawCoinLayer();
    drawUserTemplateLayer();
    drawPolygonLayer();
    drawRankLabelsLayer();
  } else {
    drawCoinLayer();
    drawPolygonLayer();
    drawUserTemplateLayer();
    drawRankLabelsLayer();
  }
}

// ==================== COMBAT & DICE ROLLER ENGINE ====================

function getAllRollableOptions() {
  const actStats = getActiveActObj().stats;
  const opts = [];

  USER_STATS_DEF.forEach(s => {
    if (s.isResource) return;
    const r = RANKS_META[state.user.stats[s.key]];
    opts.push({
      val: `user:${s.key}`,
      label: `[Юзер] ${s.name} — Ранг ${r.label} (${r.dice}d6)`,
      dice: r.dice,
      rankIdx: r.idx,
    });
  });

  STAND_STATS_DEF.forEach(s => {
    if (s.isResource) return;
    const r = RANKS_META[actStats[s.key]];
    opts.push({
      val: `stand:${s.key}`,
      label: `[Стенд] ${s.name} — Ранг ${r.label} (${r.dice}d6)`,
      dice: r.dice,
      rankIdx: r.idx,
    });
  });

  if (state.stand.archetypes.includes('independent')) {
    INDEP_STATS_DEF.forEach(s => {
      const r = RANKS_META[state.stand.indepStats[s.key]];
      opts.push({
        val: `indep:${s.key}`,
        label: `[Разум Стенда] ${s.name} — Ранг ${r.label} (${r.dice}d6)`,
        dice: r.dice,
        rankIdx: r.idx,
      });
    });
  }

  opts.push({ val: 'none:0', label: '— Нет второй характеристики (0d6) —', dice: 0, rankIdx: 1 });
  return opts;
}

function populateRollerSelects() {
  const s1 = document.getElementById('roll-stat-1');
  const s2 = document.getElementById('roll-stat-2');
  const prev1 = s1.value || 'user:wit';
  const prev2 = s2.value || 'stand:power';

  const opts = getAllRollableOptions();
  s1.innerHTML = opts.filter(o => o.val !== 'none:0').map(o => `<option value="${o.val}">${o.label}</option>`).join('');
  s2.innerHTML = opts.map(o => `<option value="${o.val}">${o.label}</option>`).join('');

  if (s1.querySelector(`option[value="${prev1}"]`)) s1.value = prev1;
  if (s2.querySelector(`option[value="${prev2}"]`)) s2.value = prev2;
}

function getRollConfig() {
  const mode = document.querySelector('input[name="roll-mode"]:checked')?.value || 'compound';
  const opts = getAllRollableOptions();
  const st1 = opts.find(o => o.val === document.getElementById('roll-stat-1').value) || opts[0];
  const st2 = opts.find(o => o.val === document.getElementById('roll-stat-2').value) || opts[1];
  const extraDice = parseInt(document.getElementById('roll-extra-dice').value) || 0;
  const dc = parseInt(document.getElementById('roll-dc').value) || 0;

  let totalDice = 0;
  let autoFail = false;

  if (mode === 'simple') {
    if (st1.rankIdx === 0) autoFail = true;
    totalDice = Math.floor(st1.dice * 1.5) + extraDice;
  } else {
    if (st1.rankIdx === 0 || (st2.val !== 'none:0' && st2.rankIdx === 0)) {
      autoFail = true;
    }
    totalDice = st1.dice + st2.dice + extraDice;
  }
  totalDice = Math.max(0, totalDice);

  // Advantages calculation
  let totalAdv = 0;
  if (mode === 'compound') {
    const narAdv =
      (document.getElementById('adv-hype').checked ? 1 : 0) +
      (document.getElementById('adv-tactic').checked ? 1 : 0) +
      (document.getElementById('adv-conviction').checked ? 1 : 0);
    const luckAdv = parseInt(document.getElementById('adv-luck-bonus').value) || 0;
    const baseCapped = Math.min(3, narAdv + luckAdv);
    const learnAdv = parseInt(document.getElementById('adv-learning-bonus').value) || 0;
    // С очками Learning или Сендо кап преимуществ расширяется до +4!
    totalAdv = Math.min(4, baseCapped + learnAdv);
  }

  // Порог успеха на d6: 0 преим = 5..6; 1 преим = 4..6; 2 преим = 3..6; 3+ преим = 2..6
  const minSuccessFace = Math.max(2, 5 - Math.min(3, totalAdv));

  return {
    mode,
    st1,
    st2,
    totalDice,
    dc,
    totalAdv,
    minSuccessFace,
    autoFail,
  };
}

function updateDiceRollerUI() {
  const cfg = getRollConfig();
  const isSimple = cfg.mode === 'simple';

  document.getElementById('roll-stat-2-wrap').style.display = isSimple ? 'none' : 'flex';
  document.getElementById('roller-plus-sign').style.display = isSimple ? 'none' : 'block';
  document.getElementById('advantages-panel').style.opacity = isSimple ? '0.45' : '1';
  document.getElementById('advantages-panel').style.pointerEvents = isSimple ? 'none' : 'auto';

  document.getElementById('adv-threshold-badge').textContent =
    isSimple
      ? 'Простое действие: без преимуществ (5–6)'
      : `Преимуществ: +${cfg.totalAdv} → Активные кубы: ${cfg.minSuccessFace}–6`;

  document.getElementById('roll-total-dice-badge').textContent = cfg.autoFail ? 'АВТО-ПРОВАЛ (Ø)' : `${cfg.totalDice}d6`;
}

function executeDiceRoll() {
  const cfg = getRollConfig();
  const rolls = [];
  if (!cfg.autoFail) {
    for (let i = 0; i < cfg.totalDice; i++) {
      rolls.push(Math.floor(Math.random() * 6) + 1);
    }
  }

  state.combat.lastRoll = {
    rolls,
    dc: cfg.dc,
    autoFail: cfg.autoFail,
    persisted: false,
  };

  recalculateLastRollOutcome();
}

function recalculateLastRollOutcome() {
  const last = state.combat.lastRoll;
  if (!last) return;

  const cfg = getRollConfig();
  const panel = document.getElementById('roll-result-panel');
  panel.style.display = 'block';

  const tray = document.getElementById('dice-tray');
  tray.innerHTML = '';

  let successes = 0;
  // Если потрачено 4 преим. (через Learning), 4-е преимущество даёт гарантированный бонус к активным кубам
  last.rolls.forEach(face => {
    const isHit = face >= cfg.minSuccessFace;
    if (isHit) successes++;
    const die = document.createElement('div');
    die.className = 'die-cube' + (isHit ? ' die-active' : '');
    die.textContent = face;
    tray.appendChild(die);
  });

  if (cfg.totalAdv === 4 && !last.autoFail) {
    successes += 1; // 4-е преимущество от Learning сверх капа 2–6
  }

  let diff = last.autoFail ? -99 : (successes - cfg.dc);
  if (last.persisted && diff < 0) {
    diff = 0; // Persist превращает провал в Bizarre ничью
  }
  last.diff = diff;

  document.getElementById('res-successes').textContent = last.autoFail ? 'Ø (0)' : successes;
  document.getElementById('res-dc').textContent = cfg.dc;
  document.getElementById('res-diff').textContent = diff >= 0 ? `+${diff}` : `${diff}`;

  const outBanner = document.getElementById('res-outcome-banner');
  const sevBanner = document.getElementById('res-severity-banner');

  if (last.autoFail) {
    outBanner.style.background = 'rgba(225, 29, 72, 0.3)';
    outBanner.textContent = '❌ АВТОМАТИЧЕСКИЙ ПРОВАЛ (Ранг Ø — персонаж/стенд не способен на это действие)';
    sevBanner.textContent = 'Тяжесть при защите: враг наносит полный Hit.';
  } else if (diff >= 3) {
    outBanner.style.background = 'linear-gradient(135deg, #10b981, #047857)';
    outBanner.textContent = '☆☆ ОВЕРПОЗИНГ! (+3 и выше) — Действие успешно + добавьте выгодную деталь сюжета! ☆☆';
    sevBanner.textContent = getHitSeverityDescription(diff);
  } else if (diff === 2) {
    outBanner.style.background = 'rgba(16, 185, 129, 0.25)';
    outBanner.textContent = '✅ ДОПОЛНИТЕЛЬНЫЙ УСПЕХ (+2) — «Да, и становится ещё лучше!»';
    sevBanner.textContent = getHitSeverityDescription(2);
  } else if (diff === 1) {
    outBanner.style.background = 'rgba(16, 185, 129, 0.18)';
    outBanner.textContent = '☑️ УСПЕХ (+1) — «Да, действие выполнено!»';
    sevBanner.textContent = getHitSeverityDescription(1);
  } else if (diff === 0) {
    outBanner.style.background = 'rgba(147, 51, 234, 0.35)';
    outBanner.textContent = last.persisted
      ? '🔥 PERSIST (УПОРСТВО): Провал переведён в BIZARRE НИЧЬЮ (0)! Hit не наносится!'
      : '🌀 BIZARRE НИЧЬЯ (0)! — Странное осложнение: никто не побеждает, ситуация меняется, атакующий ходит снова!';
    sevBanner.textContent = 'Разница 0: Hit не наносится.';
  } else if (diff === -1) {
    outBanner.style.background = 'rgba(225, 29, 72, 0.2)';
    outBanner.textContent = '❌ ПРОВАЛ (−1) — «Нет, действие не удалось.»';
    sevBanner.textContent = 'Если это была ваша Реакция на атаку врага: вы получаете Hit с тяжестью 1 (Незначительная).';
  } else if (diff === -2) {
    outBanner.style.background = 'rgba(225, 29, 72, 0.3)';
    outBanner.textContent = '❌ ДОПОЛНИТЕЛЬНЫЙ ПРОВАЛ (−2) — «Нет, и становится ещё хуже!»';
    sevBanner.textContent = 'Если это была ваша Реакция: вы получаете Hit с тяжестью 2 (Средняя — перелом запястья).';
  } else {
    outBanner.style.background = 'linear-gradient(135deg, #9f1239, #4c0519)';
    outBanner.textContent = '☆☆ НЕДОПОЗИНГ! (−3 и ниже) — Провал с новым неожиданным поворотом событий! ☆☆';
    sevBanner.textContent = `Если это была ваша Реакция: вы получаете Hit с тяжестью ${Math.abs(diff)}!`;
  }
}

function getHitSeverityDescription(sev) {
  const s = Math.abs(sev);
  if (s === 0) return 'Тяжесть 0 — Нет Hit.';
  if (s === 1) return 'Если атака: Нанесён 1 Hit • Тяжесть +1 (Незначительная — онемение пальца).';
  if (s === 2) return 'Если атака: Нанесён 1 Hit • Тяжесть +2 (Средняя — перелом запястья).';
  if (s === 3) return 'Если атака: Нанесён 1 Hit • Тяжесть +3 (Серьёзная — разрыв мышц, конечность выведена из строя).';
  if (s === 4) return 'Если атака: Нанесён 1 Hit • Тяжесть +4 (Тяжёлая — пробиты рёбра и плевра).';
  if (s === 5) return 'Если атака: Нанесён 1 Hit • Тяжесть +5 (Критическая — отсечена рука от плеча).';
  if (s === 6) return 'Если атака: Нанесён 1 Hit • Тяжесть +6 (Ужасающая — пробита грудь и рассечено лёгкое).';
  return `Если атака: Нанесён 1 Hit • Тяжесть +${s} (Мясорубка 7+ — перебит позвоночник, паралич).`;
}

// ==================== ACTIVE HITS & GAMBITS ====================

function addInjuryHit(desc, severity) {
  state.combat.hits.push({
    id: Date.now(),
    desc,
    severity,
  });
  // Каждый полученный Hit снимает 1 ХП
  if (state.user.hpCurrent > -2) {
    state.user.hpCurrent--;
  }
  saveAndRender();
}

function renderHitsList() {
  const list = document.getElementById('active-hits-list');
  list.innerHTML = '';

  if (state.combat.hits.length === 0) {
    list.innerHTML = `<div class="hint-text" style="padding:6px 0;">Активных ранений (Hit) нет. Персонаж полностью здоров.</div>`;
    return;
  }

  state.combat.hits.forEach((h, idx) => {
    const el = document.createElement('div');
    el.className = 'hit-item';
    el.innerHTML = `
      <div>
        <strong>${escapeHtml(h.desc)}</strong>
        <div class="hint-text">Текущая тяжесть раны: <strong style="color:#fda4af;">${h.severity}</strong> (при 0 рана исцеляется и возвращает 1 ХП)</div>
      </div>
      <div class="counter-ctrl">
        <button type="button" class="btn-mini" data-act="heal1" title="Снизить тяжесть на 1 (Лечение Хамона и т.п.)">−1 Тяж.</button>
        <button type="button" class="btn-mini" data-act="fullheal" title="Полностью исцелить Hit (+1 ХП)">💚 Исцелить</button>
      </div>
    `;

    el.querySelector('[data-act="heal1"]').addEventListener('click', () => {
      h.severity--;
      if (h.severity <= 0) {
        state.combat.hits.splice(idx, 1);
        if (!state.user.darkDetermination && state.user.hpCurrent < state.user.hpMax) {
          state.user.hpCurrent++;
        }
      }
      saveAndRender();
    });

    el.querySelector('[data-act="fullheal"]').addEventListener('click', () => {
      state.combat.hits.splice(idx, 1);
      if (!state.user.darkDetermination && state.user.hpCurrent < state.user.hpMax) {
        state.user.hpCurrent++;
      }
      saveAndRender();
    });

    list.appendChild(el);
  });
}

function renderGambitsList() {
  const list = document.getElementById('gambits-list');
  list.innerHTML = '';

  if (state.combat.gambits.length === 0) {
    list.innerHTML = `<div class="hint-text" style="padding:6px 0;">Заложенных Гамбитов нет. Заложите скрытую ловушку за ½ цены Удачи!</div>`;
    return;
  }

  state.combat.gambits.forEach((g, idx) => {
    const card = document.createElement('div');
    card.className = 'gambit-card-item' + (g.revealed ? ' revealed' : '');

    if (!g.revealed) {
      card.innerHTML = `
        <div class="gambit-top">
          <strong>🃏 СКРЫТЫЙ ГАМБИТ (Лицом вниз)</strong>
          <span class="shift-badge">Ставка в резерве: ${g.stake} Luck</span>
        </div>
        <div class="gambit-secret">
          <em>Карточка перевёрнута рубашкой вверх. Противники знают, что Гамбит заложен, но не знают условие и эффект!</em>
        </div>
        <div class="counter-ctrl" style="margin-top:4px;">
          <button type="button" class="jojo-btn btn-primary btn-sm" data-gact="trigger">⚡ Вскрыть! (Триггер сработал — вернуть ставку)</button>
          <button type="button" class="jojo-btn btn-danger btn-sm" data-gact="cancel">✕ Отменить (Ставка сгорает)</button>
        </div>
      `;

      card.querySelector('[data-gact="trigger"]').addEventListener('click', () => {
        g.revealed = true; // Ставка автоматически возвращается в доступный пул!
        saveAndRender();
      });

      card.querySelector('[data-gact="cancel"]').addEventListener('click', () => {
        // При отмене Гамбита поставленный Luck тратится без эффекта
        state.user.luckTempSpent += g.stake;
        state.combat.gambits.splice(idx, 1);
        saveAndRender();
      });
    } else {
      card.innerHTML = `
        <div class="gambit-top">
          <strong style="color:var(--accent-green);">✨ ГАМБИТ АКТИВИРОВАН: ${escapeHtml(g.bonusType)} (Бесплатно! Ставка ${g.stake} Luck возвращена)</strong>
          <button type="button" class="btn-mini" data-gact="remove">Убрать из списка</button>
        </div>
        <div class="gambit-secret">
          <div><strong>Условие (Trigger):</strong> ${escapeHtml(g.trigger)}</div>
          <div><strong>Результат:</strong> ${escapeHtml(g.result)}</div>
        </div>
      `;

      card.querySelector('[data-gact="remove"]').addEventListener('click', () => {
        state.combat.gambits.splice(idx, 1);
        saveAndRender();
      });
    }

    list.appendChild(card);
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
