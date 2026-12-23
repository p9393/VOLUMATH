// tpo.js — VOLUMATH QUANTUM 3D: ADVANCED MATHEMATICAL VOLUMETRIC POINT CLOUD & TOPOLOGICAL MANIFOLD ENGINE
// Revolutionary 5D Phase-Space Microstructure Visualizer (X: Time, Y: Price, Z: Delta Depth, R: Vol, C: Imbalance)
// Featuring 3D Topological KDE Manifolds, Luminous 3D Golden POC Vector, Order Flow Streamlines & 60 FPS Orbit.

(function() {
'use strict';

// Helper per determinare le cifre decimali esatte dal tickSize
function calcDigitsFromStep(step) {
  if (!step || isNaN(step)) return 2;
  const s = Number(step).toString();
  if (s.includes('e-')) return parseInt(s.split('e-')[1], 10);
  const parts = s.split('.');
  return parts.length > 1 ? parts[1].length : 0;
}

// ── 1. ASSET SPECIFICATIONS & CME DISCRETIZATION ──
function getAssetConfig(asset) {
  const sym = (asset || 'USTEC').toUpperCase();
  const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
  const currentObj = globalAssets[sym];
  const s = currentObj && currentObj.sessions && currentObj.sessions[0];
  const sessionVpoc = (s && typeof s.vpoc === 'number' && s.vpoc > 0) ? s.vpoc : null;
  const livePriceVal = (currentObj && typeof currentObj.price === 'number' && currentObj.price > 0) ? currentObj.price : null;

  const baselineDefaults = {
    NQ: 25209.90, MNQ: 25209.90, USTEC: 25209.90, NAS100: 25209.90,
    ES: 7824.0, MES: 7824.0, US500: 7824.0,
    YM: 51550.0, MYM: 51550.0, US30: 51550.0, DJI: 51550.0,
    RTY: 2868.0, M2K: 2868.0,
    GC: 4160.0, MGC: 4160.0, XAUUSD: 4160.0,
    CL: 88.70, MCL: 88.70, XTIUSD: 88.70,
    '6E': 1.12425, EURUSD: 1.12425,
    EURAUD: 1.64200,
    USDJPY: 148.800,
    CHFJPY: 172.600,
    BTCUSD: 67245.50,
    DE40: 24984.50, DAX: 24984.50
  };

  const defaultBase = (currentObj && typeof currentObj.price === 'number' && currentObj.price > 0) 
    ? currentObj.price 
    : (baselineDefaults[sym] || 25209.90);

  let step = 0.25;
  let digits = 2;
  let tickVal = 12.5;

  if (sym === 'NQ' || sym === 'MNQ' || sym === 'USTEC' || sym === 'NAS100') {
    step = 0.25; digits = 2; tickVal = 5.0;
  } else if (sym === 'ES' || sym === 'MES' || sym === 'US500') {
    step = 0.25; digits = 2; tickVal = 12.5;
  } else if (sym === 'YM' || sym === 'MYM' || sym === 'US30' || sym === 'DJI') {
    step = 1.0; digits = 1; tickVal = 5.0;
  } else if (sym === 'RTY' || sym === 'M2K') {
    step = 0.1; digits = 2; tickVal = 5.0;
  } else if (sym === 'GC' || sym === 'MGC' || sym === 'XAUUSD') {
    step = 0.1; digits = 2; tickVal = 10.0;
  } else if (sym === 'CL' || sym === 'MCL' || sym === 'XTIUSD') {
    step = 0.01; digits = 2; tickVal = 10.0;
  } else if (sym === '6E' || sym === 'EURUSD') {
    step = 0.00005; digits = 5; tickVal = 6.25;
  } else if (sym === 'EURAUD') {
    step = 0.00001; digits = 5; tickVal = 10.0;
  } else if (sym === 'USDJPY' || sym === 'CHFJPY') {
    step = 0.001; digits = 3; tickVal = 6.5;
  } else if (sym === 'BTCUSD') {
    step = 1.0; digits = 2; tickVal = 1.0;
  } else if (sym === 'DE40' || sym === 'DAX') {
    step = 0.5; digits = 1; tickVal = 25.0;
  }

  if (currentObj) {
    if (typeof currentObj.tickSize === 'number' && currentObj.tickSize > 0) step = currentObj.tickSize;
    if (typeof currentObj.digits === 'number' && currentObj.digits >= 0) {
      digits = currentObj.digits;
    } else {
      digits = calcDigitsFromStep(step);
    }
  }

  // Baricentro di Sessione e Golden POC:
  // 1. Session VPOC reale consolidato da MT5 (s.vpoc)
  // 2. Prezzo live effettivo dell'asset (livePriceVal)
  // 3. Baseline per simbolo
  let sessionAnchor = defaultBase;
  if (typeof sessionVpoc === 'number' && sessionVpoc > 0) {
    sessionAnchor = sessionVpoc;
  } else if (typeof livePriceVal === 'number' && livePriceVal > 0) {
    sessionAnchor = livePriceVal;
  }

  sessionAnchor = parseFloat(sessionAnchor.toFixed(digits));
  const basePrice = sessionAnchor;
  const goldenPocPrice = (typeof sessionVpoc === 'number' && sessionVpoc > 0) ? sessionVpoc : sessionAnchor;

  const gridStep = (currentObj && typeof currentObj.gridStep === 'number' && currentObj.gridStep > 0)
    ? currentObj.gridStep
    : (step < 0.05 ? 1.0 : step);

  return {
    basePrice,
    goldenPocPrice,
    livePriceVal: (typeof livePriceVal === 'number' && livePriceVal > 0) ? livePriceVal : basePrice,
    step,
    gridStep,
    digits,
    name: sym,
    tickVal
  };
}

// ── 1B. QUANTUM COLOR THEMES & CUSTOMIZATION SYSTEM ──
const DEFAULT_PALETTE_16 = [
  '#1a0533', '#2A0A4A', '#3A0CA3', '#480CA8',
  '#560BAD', '#7209B7', '#B5179E', '#F72585',
  '#F8961E', '#F9C74F', '#90BE6D', '#43AA8B',
  '#277DA1', '#1E88E5', '#00B4D8', '#00E5FF'
];

const PALETTE_PRESETS = {
  delta: [
    '#3b0816', '#590d22', '#800f2f', '#a4133c',
    '#c9184a', '#ff0055', '#ff4d6d', '#ff758f',
    '#004d3d', '#00735c', '#00997b', '#00c29c',
    '#00e5ba', '#00f5c8', '#7df9ff', '#ffffff'
  ],
  bookmap: [
    '#050b14', '#0a1b36', '#0e2e60', '#15468d',
    '#1c64c0', '#2b84e8', '#e65100', '#f57c00',
    '#fb8c00', '#ffa726', '#ffb74d', '#ffd54f',
    '#ffee58', '#fff176', '#ffff8d', '#ffffff'
  ],
  icefire: [
    '#00202e', '#003f5c', '#2c4875', '#58508d',
    '#8a508f', '#bc5090', '#de5a79', '#ff6361',
    '#ff7856', '#ff8e4b', '#ffa600', '#ffbe33',
    '#ffd566', '#ffeb99', '#ffffff', '#00f5c8'
  ],
  neon: [
    '#180b2b', '#271047', '#3a156e', '#501b96',
    '#6a22c0', '#892ceb', '#aa38ff', '#cc44ff',
    '#ec52ff', '#ff63bd', '#ff7380', '#ff8c42',
    '#ffaa00', '#ffd700', '#7df9ff', '#00f5c8'
  ],
  heatmap: [
    '#1a0533', '#2A0A4A', '#3A0CA3', '#480CA8',
    '#560BAD', '#7209B7', '#B5179E', '#F72585',
    '#F8961E', '#F9C74F', '#90BE6D', '#43AA8B',
    '#277DA1', '#1E88E5', '#00B4D8', '#00E5FF'
  ],
  iron: [
    '#140202', '#260505', '#3d0909', '#570e0e',
    '#761414', '#981c1c', '#bc2727', '#dc382d',
    '#f0502b', '#f86d26', '#fa8f21', '#fbb21c',
    '#fcd517', '#fef812', '#ffff66', '#ffffff'
  ],
  magma: [
    '#000004', '#140e36', '#2b1055', '#4a1079',
    '#6a1789', '#8b228b', '#ad2f7f', '#ce436b',
    '#eb5b56', '#f87642', '#fc9535', '#fdb534',
    '#f6d543', '#fbf46d', '#feff9e', '#ffffff'
  ],
  emerald: [
    '#02120a', '#052414', '#08381e', '#0d4f2b',
    '#136939', '#198549', '#20a45a', '#28c46c',
    '#32e67f', '#56fa9b', '#7bfcb4', '#a1fdcf',
    '#c7fee7', '#00f5c8', '#7df9ff', '#ffffff'
  ],
  ocean: [
    '#030e24', '#071a3d', '#0d2959', '#143b78',
    '#1c509a', '#2567be', '#3080e3', '#3d9bf8',
    '#52b4ff', '#6acaff', '#86ddff', '#a4ecff',
    '#c4f7ff', '#facc15', '#ffe066', '#ffffff'
  ],
  sun: [
    '#240a02', '#3b1004', '#571706', '#761f09',
    '#98280d', '#bc3311', '#e04015', '#f55319',
    '#ff6b21', '#ff852b', '#ff9f38', '#ffba47',
    '#ffd457', '#ffee69', '#fff899', '#ffffff'
  ],
  nature: [
    '#041a0d', '#082a16', '#0e3d21', '#15522d',
    '#1d693a', '#268249', '#309e5a', '#3bbb6c',
    '#48d97f', '#57f893', '#73fab0', '#95fcce',
    '#bafde8', '#ffd700', '#ffe066', '#ffffff'
  ],
  spectral: [
    '#230344', '#311068', '#3e2494', '#3b4cc0',
    '#4975e8', '#5bb3ff', '#64e5ff', '#68f5c8',
    '#73e573', '#a7db35', '#d6be1a', '#f49718',
    '#f86015', '#e9271f', '#bf002b', '#ffffff'
  ]
};

const QUANTUM_THEMES = {
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    buyColor: '#00f5c8',
    buyGlow: 'rgba(0, 245, 200, 0.35)',
    sellColor: '#ff007f',
    sellGlow: 'rgba(255, 0, 127, 0.35)',
    pocColor: '#ffd700',
    pocGlow: 'rgba(255, 215, 0, 0.45)',
    manifoldWire: 'rgba(0, 245, 200, 0.28)',
    manifoldFill: 'rgba(0, 245, 200, 0.05)',
    cageColor: 'rgba(20, 32, 50, 0.45)',
    cageAccent: 'rgba(0, 245, 200, 0.22)',
    bgGradient: ['#090e18', '#05080e', '#020306'],
    palette16: PALETTE_PRESETS.neon
  },
  matrix: {
    id: 'matrix',
    name: 'Green Nature (Matrix)',
    buyColor: '#00e676',
    buyGlow: 'rgba(0, 230, 118, 0.35)',
    sellColor: '#ff1744',
    sellGlow: 'rgba(255, 23, 68, 0.35)',
    pocColor: '#ffd700',
    pocGlow: 'rgba(255, 215, 0, 0.45)',
    manifoldWire: 'rgba(0, 230, 118, 0.26)',
    manifoldFill: 'rgba(0, 230, 118, 0.05)',
    cageColor: 'rgba(10, 32, 18, 0.5)',
    cageAccent: 'rgba(0, 230, 118, 0.25)',
    bgGradient: ['#031208', '#020904', '#000301'],
    palette16: PALETTE_PRESETS.nature
  },
  ocean: {
    id: 'ocean',
    name: 'Deep Ocean',
    buyColor: '#38bdf8',
    buyGlow: 'rgba(56, 189, 248, 0.35)',
    sellColor: '#6366f1',
    sellGlow: 'rgba(99, 102, 241, 0.35)',
    pocColor: '#facc15',
    pocGlow: 'rgba(250, 204, 21, 0.45)',
    manifoldWire: 'rgba(56, 189, 248, 0.28)',
    manifoldFill: 'rgba(56, 189, 248, 0.05)',
    cageColor: 'rgba(12, 25, 48, 0.55)',
    cageAccent: 'rgba(56, 189, 248, 0.22)',
    bgGradient: ['#051329', '#030a17', '#01040a'],
    palette16: PALETTE_PRESETS.ocean
  },
  solar: {
    id: 'solar',
    name: 'Solar Sun',
    buyColor: '#ffb703',
    buyGlow: 'rgba(255, 183, 3, 0.35)',
    sellColor: '#fb8500',
    sellGlow: 'rgba(251, 133, 0, 0.35)',
    pocColor: '#d62828',
    pocGlow: 'rgba(214, 40, 40, 0.45)',
    manifoldWire: 'rgba(251, 133, 0, 0.28)',
    manifoldFill: 'rgba(251, 133, 0, 0.05)',
    cageColor: 'rgba(40, 22, 10, 0.55)',
    cageAccent: 'rgba(255, 183, 3, 0.25)',
    bgGradient: ['#1c0c04', '#0d0502', '#030100'],
    palette16: PALETTE_PRESETS.sun
  },
  iron: {
    id: 'iron',
    name: 'Volcanic Heatmap',
    buyColor: '#f97316',
    buyGlow: 'rgba(249, 115, 22, 0.35)',
    sellColor: '#b91c1c',
    sellGlow: 'rgba(185, 28, 28, 0.35)',
    pocColor: '#facc15',
    pocGlow: 'rgba(250, 204, 21, 0.45)',
    manifoldWire: 'rgba(249, 115, 22, 0.28)',
    manifoldFill: 'rgba(249, 115, 22, 0.05)',
    cageColor: 'rgba(38, 14, 14, 0.55)',
    cageAccent: 'rgba(249, 115, 22, 0.25)',
    bgGradient: ['#170606', '#0a0202', '#020000'],
    palette16: PALETTE_PRESETS.iron
  },
  ice: {
    id: 'ice',
    name: 'Deep Space Ice',
    buyColor: '#38bdf8',
    buyGlow: 'rgba(56, 189, 248, 0.35)',
    sellColor: '#c084fc',
    sellGlow: 'rgba(192, 132, 252, 0.35)',
    pocColor: '#facc15',
    pocGlow: 'rgba(250, 204, 21, 0.45)',
    manifoldWire: 'rgba(56, 189, 248, 0.28)',
    manifoldFill: 'rgba(56, 189, 248, 0.05)',
    cageColor: 'rgba(15, 23, 42, 0.55)',
    cageAccent: 'rgba(56, 189, 248, 0.22)',
    bgGradient: ['#070d1e', '#030710', '#010206'],
    palette16: PALETTE_PRESETS.ocean
  },
  titanium: {
    id: 'titanium',
    name: 'Titanium Chrome',
    buyColor: '#2dd4bf',
    buyGlow: 'rgba(45, 212, 191, 0.35)',
    sellColor: '#f43f5e',
    sellGlow: 'rgba(244, 63, 94, 0.35)',
    pocColor: '#fbbf24',
    pocGlow: 'rgba(251, 191, 36, 0.45)',
    manifoldWire: 'rgba(148, 163, 184, 0.28)',
    manifoldFill: 'rgba(148, 163, 184, 0.05)',
    cageColor: 'rgba(30, 41, 59, 0.55)',
    cageAccent: 'rgba(148, 163, 184, 0.22)',
    bgGradient: ['#0f172a', '#090d16', '#020617'],
    palette16: PALETTE_PRESETS.heatmap
  },
  tpo_classic: {
    id: 'tpo_classic',
    name: 'VoluMath Auction 3D',
    buyColor: '#00e5ff',
    buyGlow: 'rgba(0, 229, 255, 0.35)',
    sellColor: '#f72585',
    sellGlow: 'rgba(247, 37, 133, 0.35)',
    pocColor: '#ffd700',
    pocGlow: 'rgba(255, 215, 0, 0.45)',
    manifoldWire: 'rgba(0, 229, 255, 0.28)',
    manifoldFill: 'rgba(0, 229, 255, 0.05)',
    cageColor: 'rgba(18, 22, 38, 0.55)',
    cageAccent: 'rgba(0, 229, 255, 0.22)',
    bgGradient: ['#0a0818', '#05040d', '#010105'],
    palette16: PALETTE_PRESETS.heatmap
  }
};

// ── HELPER: SESSION DATE & INTRADAY BRACKET DETERMINATION (00:00 MIDNIGHT RESET) ──
function getTodayDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTfMinutes(tf) {
  const map = {
    'M1': 1, 'M2': 2, 'M3': 3, 'M5': 5, 'M10': 10, 'M15': 15, 'M30': 30, 'M45': 45,
    'H1': 60, 'H2': 120, 'H3': 180, 'H4': 240, 'D1': 1380, 'W1': 1380, 'W': 1380
  };
  return map[tf] || 30;
}

function getSessionElapsedBrackets(tf = 'M30') {
  const now = new Date();
  const todayStr = getTodayDateString(now);
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
  const bMin = getTfMinutes(tf);
  const maxDaySlices = Math.max(1, Math.floor(1380 / bMin)); // 1380 minuti = 23 ore CME

  // Modalità predefinita VoluMath: 'FULL_DAY' per garantire che la matrice volumetrica 3D,
  // la griglia temporale da 00:00 a 23:00, tutti i cluster, i flussi d'ordine
  // e i 5 archetipi siano sempre visibili con precisione matematica e geometria impeccabile.
  const isFullDay = !window.VOLUMATH || window.VOLUMATH.sessionMode !== 'INTRADAY_DEVELOPING';
  if (isFullDay) {
    const lastIdx = maxDaySlices - 1;
    const activeH = String(Math.floor((lastIdx * bMin) / 60)).padStart(2, '0');
    const activeM = String((lastIdx * bMin) % 60).padStart(2, '0');
    return {
      numSlices: maxDaySlices,
      maxDaySlices,
      lastSliceIdx: lastIdx,
      activeSliceLabel: lastIdx < 26 ? String.fromCharCode(65 + lastIdx) : ('A' + String.fromCharCode(65 + (lastIdx - 26))),
      activeTimeStr: `${activeH}:${activeM}`,
      sessionDate: todayStr,
      totalMinutes,
      bracketMinutes: bMin,
      isIntraday: false
    };
  }

  // Sessione Intraday sviluppantesi (se esplicitamente richiesta INTRADAY_DEVELOPING):
  // Se la sessione intraday ha meno di 12 bracket (es. ore notturne 00:00 - 05:00 o weekend),
  // garantisce un set solido di bracket per non collassare mai la nuvola 3D:
  const curIdx = Math.min(maxDaySlices - 1, Math.max(0, Math.floor(totalMinutes / bMin)));
  const effectiveSlices = Math.max(curIdx + 1, 24);
  const effectiveIdx = effectiveSlices - 1;
  const activeLabel = effectiveIdx < 26 
    ? String.fromCharCode(65 + effectiveIdx) 
    : ('A' + String.fromCharCode(65 + (effectiveIdx - 26)));
  const activeH = String(Math.floor((effectiveIdx * bMin) / 60)).padStart(2, '0');
  const activeM = String((effectiveIdx * bMin) % 60).padStart(2, '0');

  return {
    numSlices: effectiveSlices,
    maxDaySlices,
    lastSliceIdx: effectiveIdx,
    activeSliceLabel: activeLabel,
    activeTimeStr: `${activeH}:${activeM}`,
    sessionDate: todayStr,
    totalMinutes,
    bracketMinutes: bMin,
    isIntraday: true
  };
}

// ── DYNAMIC ADAPTIVE Y-AXIS PRICE SCALING MATRIX (GUARANTEED BOUNDED 3D VIEWPORT) ──
function getPriceYScale(data) {
  if (!data) return { centerP: 7824, halfSpan: 25 };
  const cfg = data.cfg || {};
  const baseP = (typeof cfg.basePrice === 'number' && cfg.basePrice > 0) ? cfg.basePrice : 7824;

  let minP = (typeof data.minPrice === 'number') ? data.minPrice : (baseP - 25);
  let maxP = (typeof data.maxPrice === 'number') ? data.maxPrice : (baseP + 25);

  if (typeof data.livePrice === 'number' && data.livePrice > 0) {
    minP = Math.min(minP, data.livePrice);
    maxP = Math.max(maxP, data.livePrice);
  }
  if (typeof data.vahPrice === 'number' && data.vahPrice > 0) maxP = Math.max(maxP, data.vahPrice);
  if (typeof data.valPrice === 'number' && data.valPrice > 0) minP = Math.min(minP, data.valPrice);
  if (typeof data.pocPrice === 'number' && data.pocPrice > 0) {
    minP = Math.min(minP, data.pocPrice);
    maxP = Math.max(maxP, data.pocPrice);
  }

  const centerP = (minP + maxP) / 2;

  // Institutional dynamic minimum session range: assicura proporzioni armoniose senza schiacciare artificialmente
  const minSessionTicks = (cfg.name === 'NQ' || cfg.name === 'MNQ' || cfg.name === 'USTEC' || cfg.name === 'NAS100') ? 400 // 100 pts
                        : (cfg.name === 'BTCUSD') ? 1400 // 1400 pts
                        : (cfg.name === 'YM' || cfg.name === 'MYM' || cfg.name === 'US30' || cfg.name === 'DJI') ? 220 // 220 pts
                        : (cfg.name === 'GC' || cfg.name === 'MGC' || cfg.name === 'XAUUSD') ? 180 // 18 pts
                        : (cfg.name === 'CL' || cfg.name === 'MCL' || cfg.name === 'XTIUSD') ? 120 // 1.20 pts
                        : (cfg.name === '6E' || cfg.name === 'EURUSD' || cfg.name === 'EURAUD') ? 80 // 40 pips
                        : (cfg.name === 'USDJPY' || cfg.name === 'CHFJPY') ? 120
                        : (cfg.name === 'DE40' || cfg.name === 'DAX') ? 140
                        : 100; // ES / MES / US500: 100 ticks = 25.00 pts
  const minSessionSpan = (cfg.step || 0.25) * minSessionTicks;
  const rawSpan = Math.max(minSessionSpan, maxP - minP);

  // Buffer del 12% sopra al High e sotto al Low:
  // Distribuisce la nuvola su un'altezza utile di 430 unità nello spazio 3D [-260, +260],
  // garantendo rilievo scultoreo tridimensionale, ampie campane gaussiane e perfetta leggibilità di VAH/POC/VAL
  const halfSpan = (rawSpan / 2) * 1.12;

  return { centerP, halfSpan };
}

function priceToY(price, data) {
  const { centerP, halfSpan } = getPriceYScale(data);
  // Altezza utile box 3D: [-260, +260]; mappiamo a [-215, +215] per massima dinamica verticale e nitidezza
  return ((price - centerP) / halfSpan) * 215;
}

function yToPrice(y, data) {
  const { centerP, halfSpan } = getPriceYScale(data);
  return centerP + (y / 215) * halfSpan;
}

// ── 2. MATHEMATICAL 5D VOLUMETRIC POINT CLOUD GENERATOR (PURE M30 VOLUMATH AUCTION CLUSTERS) ──
function generateQuantumPointCloud(asset, tf = 'M30', customArchetype = null) {
  const cfg = getAssetConfig(asset);
  const baseP = cfg.basePrice;
  const step = cfg.step;
  const digits = cfg.digits;
  const sym = (asset || 'USTEC').toUpperCase();
  const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
  const currentObj = globalAssets[sym];
  const s = currentObj && currentObj.sessions && currentObj.sessions[0];

  // Risoluzione archetipo: dedotto dal classificatore topologico sui dati reali di mercato
  let activeArchetype = customArchetype || (currentObj && currentObj.topology && currentObj.topology.active) || (window.VOLUMATH && window.VOLUMATH.activeArchetype) || 'ellipsoid';
  if (activeArchetype === 'reversal') activeArchetype = 'funnel';
  if (activeArchetype === 'standard') activeArchetype = 'ellipsoid';

  // Fonte primaria dei dati: barre M30 reali arricchite con Order Flow Footprint reale da MT5
  let m30Bars = (window.m30Bars && Array.isArray(window.m30Bars) && window.m30Bars.length > 0) ? window.m30Bars : null;
  if (!m30Bars && typeof window !== 'undefined' && window.localStorage) {
    try {
      const cached = localStorage.getItem('volumath_last_m30_bars');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          m30Bars = parsed;
          window.m30Bars = parsed;
        }
      }
    } catch (e) {}
  }
  const isRealData = !!(m30Bars && m30Bars.length > 0);

  // Calcolo slices e bracket M30
  const elapsed = getSessionElapsedBrackets('M30');
  const numSlices = m30Bars ? m30Bars.length : (elapsed.numSlices || 48);
  const maxDaySlices = Math.max(numSlices, 48); // 48 bracket da 30m = 24h ciclo completo

  const clusterPoints = [];
  const rawPoints = [];
  const points = clusterPoints;
  const trajectory = [];
  let totalSessionVol = 0;
  const priceVolumeMap = {};

  const liveP = (typeof cfg.livePriceVal === 'number' && cfg.livePriceVal > 0) ? cfg.livePriceVal : baseP;
  const targetGoldenPoc = (s && typeof s.vpoc === 'number' && s.vpoc > 0) ? s.vpoc : ((typeof cfg.goldenPocPrice === 'number' && cfg.goldenPocPrice > 0) ? cfg.goldenPocPrice : baseP);

  // Escursione di prezzo globale della sessione per auto-scaling (ESCLUSIVAMENTE SESSIONE ODIERNA DA 00:00)
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  let todayLow = Infinity;
  let todayHigh = -Infinity;

  if (isRealData) {
    for (let b of m30Bars) {
      if (b.low < minPrice) minPrice = b.low;
      if (b.high > maxPrice) maxPrice = b.high;
      if (b.low < todayLow) todayLow = b.low;
      if (b.high > todayHigh) todayHigh = b.high;
    }
    // Include sempre i massimi e minimi di sessione registrati dall'asset
    if (s && typeof s.low === 'number' && s.low > 0 && s.low < todayLow) todayLow = s.low;
    if (s && typeof s.high === 'number' && s.high > 0 && s.high > todayHigh) todayHigh = s.high;
    if (todayLow < minPrice) minPrice = todayLow;
    if (todayHigh > maxPrice) maxPrice = todayHigh;

    // Garanzia di contenimento gabbia
    if (typeof s?.vah === 'number' && s.vah > 0) maxPrice = Math.max(maxPrice, s.vah);
    if (typeof s?.val === 'number' && s.val > 0) minPrice = Math.min(minPrice, s.val);
    if (typeof s?.vpoc === 'number' && s.vpoc > 0) {
      maxPrice = Math.max(maxPrice, s.vpoc);
      minPrice = Math.min(minPrice, s.vpoc);
    }
    if (typeof s?.confluent_poc === 'number' && s.confluent_poc > 0) {
      maxPrice = Math.max(maxPrice, s.confluent_poc);
      minPrice = Math.min(minPrice, s.confluent_poc);
    }
  }
  const marginStep = Math.max(cfg.gridStep || 1.0, step * 4);
  if (!isRealData) {
    // Fallback continuo ancorato al prezzo reale di riferimento (previene esplosione della gabbia)
    const centerP = (typeof liveP === 'number' && liveP > 0) ? liveP : targetGoldenPoc;
    minPrice = centerP - (marginStep * 12);
    maxPrice = centerP + (marginStep * 12);
    todayLow = minPrice;
    todayHigh = maxPrice;
  }

  if (typeof liveP === 'number' && liveP > 0) {
    maxPrice = Math.max(maxPrice, liveP);
    minPrice = Math.min(minPrice, liveP);
  }

  const sessionLow = todayLow < Infinity ? todayLow : minPrice;
  const sessionHigh = todayHigh > -Infinity ? todayHigh : maxPrice;

  // Margine di respiro visivo proporzionato al range/gridStep (evita schiacciamento con tickSize 0.01)
  const visPad = Math.max(marginStep * 4, (maxPrice - minPrice) * 0.035);
  minPrice = parseFloat((minPrice - visPad).toFixed(digits));
  maxPrice = parseFloat((maxPrice + visPad).toFixed(digits));

  const scaleCtx = { cfg, minPrice, maxPrice, pocPrice: targetGoldenPoc };
  const sliceWidthWorld = 864 / Math.max(1, maxDaySlices - 1);
  const stepSize = Math.max(cfg.gridStep || 1.0, step * 8);

  let lastBracketPos = Math.max(0, numSlices - 1);

  // ── GENERAZIONE PARTICELLE M30 DEDOTTE DAI DATI REALI ──
  for (let sIdx = 0; sIdx < numSlices; sIdx++) {
    let pLo, pHi, pOpen, pClose, barVol, timeStr, sliceLabel, sessionName, sessionColor;
    let barFootprint = null;
    let bracketPos = sIdx;

    if (m30Bars) {
      const bar = m30Bars[sIdx];
      pLo = bar.low;
      pHi = bar.high;
      pOpen = bar.open;
      pClose = bar.close;
      barVol = bar.vol || 6000;
      if (Array.isArray(bar.footprint) && bar.footprint.length > 0) {
        barFootprint = bar.footprint;
      }

      // Usa bracket_idx reale di MT5 (ancorato a D1[-1]) o ora broker UTC embedded nell'epoch MT5
      const barDate = new Date(bar.time * 1000);
      const bHour = barDate.getUTCHours();
      const bMin = barDate.getUTCMinutes();
      if (typeof bar.bracket_idx === 'number') {
        bracketPos = bar.bracket_idx;
      } else {
        bracketPos = Math.floor(((bHour * 60 + bMin) % 1440) / 30);
      }

      const bMinutes = bracketPos * 30;
      const hh = bar.bracket_label ? bar.bracket_label.slice(0, 2) : String(Math.floor(bMinutes / 60) % 24).padStart(2, '0');
      const mm = bar.bracket_label ? bar.bracket_label.slice(3, 5) : String(bMinutes % 60).padStart(2, '0');
      timeStr = hh + ':' + mm;

      sliceLabel = bracketPos < 26 ? String.fromCharCode(65 + bracketPos) : ('A' + String.fromCharCode(65 + (bracketPos - 26)));

      // Sessioni allineate ad orario server broker (EET, RTH USA 16:30 come in TPO ADVANCED USTEC.mq5)
      if (bMinutes < 540) {
        sessionName = 'ASIA / PACIFIC';
        sessionColor = '#38bdf8';
      } else if (bMinutes < 990) {
        sessionName = 'EUROPE / LONDON';
        sessionColor = '#a855f7';
      } else if (bMinutes < 1320) {
        sessionName = 'US / NEW YORK OPEN';
        sessionColor = '#00f5c8';
      } else {
        sessionName = 'NY CLOSE / SETTLE';
        sessionColor = '#ffd700';
      }
    } else {
      const totalMinutes = sIdx * 30;
      const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
      const mm = String(totalMinutes % 60).padStart(2, '0');
      timeStr = hh + ':' + mm;
      sliceLabel = sIdx < 26 ? String.fromCharCode(65 + sIdx) : ('A' + String.fromCharCode(65 + (sIdx - 26)));

      const refPrice = (typeof liveP === 'number' && liveP > 0) ? liveP : ((s && s.vpoc) ? s.vpoc : baseP);
      const prog = sIdx / Math.max(1, numSlices);
      const wave = Math.sin(prog * Math.PI * 2) * (marginStep * 2);
      const midP = refPrice + wave;
      pLo = midP - marginStep;
      pHi = midP + marginStep;
      pOpen = midP - marginStep * 0.3;
      pClose = midP + marginStep * 0.3;
      barVol = 100;

      if (totalMinutes < 540) {
        sessionName = 'ASIA / PACIFIC';
        sessionColor = '#38bdf8';
      } else if (totalMinutes < 990) {
        sessionName = 'EUROPE / LONDON';
        sessionColor = '#a855f7';
      } else if (totalMinutes < 1320) {
        sessionName = 'US / NEW YORK OPEN';
        sessionColor = '#00f5c8';
      } else {
        sessionName = 'NY CLOSE / SETTLE';
        sessionColor = '#ffd700';
      }
    }
    lastBracketPos = bracketPos;

    // OHLC bars do not identify volume or delta at each price.
    if (!barFootprint || !barFootprint.length) continue;

    const barRange = Math.max(marginStep, pHi - pLo);
    const barDeltaRatio = Math.max(-1.0, Math.min(1.0, (pClose - pOpen) / barRange));
    const baricentro = (pOpen + pClose + (pHi + pLo) / 2) / 3;

    let sliceTotalVol = 0;
    let sliceWeightedPriceSum = 0;
    let sliceWeightedDeltaSum = 0;
    let sliceMaxClusterVol = 0;
    let sliceVpocPoint = null;

    // Allineamento temporale millimetrico lungo i 48 bracket della sessione di 24h [00:00 -> 23:30]
    const dayProgress = Math.min(1.0, Math.max(0.0, bracketPos / 47));
    const sliceBaseX = (dayProgress - 0.5) * 864;

    // ─────────────────────────────────────────────────────────────────────────────
    // STRATEGIA A: SE IL FEEDER HA FORNITO IL VERO FOOTPRINT A TICK REALI DA MT5
    // ─────────────────────────────────────────────────────────────────────────────
    if (barFootprint && barFootprint.length > 0) {
      const vols = barFootprint.map(f => f.v);
      const maxFpVol = Math.max(...vols, 1);
      const sortedVols = [...vols].sort((a,b) => a - b);
      const hvnThreshold = sortedVols[Math.floor(sortedVols.length * 0.80)] || 1;
      const lvnThreshold = sortedVols[Math.floor(sortedVols.length * 0.20)] || 1;

      for (let fIdx = 0; fIdx < barFootprint.length; fIdx++) {
        const fp = barFootprint[fIdx];
        const p = fp.p;
        const tickVol = fp.v;
        const buyVol = fp.b;
        const sellVol = fp.s;
        const netDelta = fp.d;

        const density = Math.min(1.0, tickVol / maxFpVol);
        const radialRadius = (8 + 24 * density) * Math.min(1.5, Math.max(0.6, sliceWidthWorld / 18));
        const angle = (fIdx * 2.15 + sIdx * 0.85) % (Math.PI * 2);
        const spreadX = Math.cos(angle) * radialRadius * 0.65;
        const spreadZ = Math.sin(angle) * radialRadius;

        const deltaRatio = netDelta / Math.max(1, tickVol);
        const zDepth = Math.max(-130, Math.min(130, (deltaRatio * 85) + spreadZ));

        const isHvn = tickVol >= hvnThreshold;
        const isLvn = tickVol <= lvnThreshold;
        const isVoid = tickVol < 3;
        const imbRatio = buyVol > sellVol ? (buyVol / Math.max(1, sellVol)) : (sellVol / Math.max(1, buyVol));

        const mx = sliceBaseX + spreadX;
        const my = priceToY(p, scaleCtx);
        const mz = zDepth;

        const ptObj = {
          id: sIdx + '_' + p,
          sIdx,
          timeLabel: sliceLabel,
          timeStr,
          sessionName,
          sessionColor,
          price: p,
          vol: tickVol,
          buyVol,
          sellVol,
          delta: netDelta,
          zDepth,
          imbRatio: parseFloat(imbRatio.toFixed(2)),
          isBuyDominant: netDelta >= 0,
          mx,
          my,
          mz,
          nodeType: isHvn ? 'HVN' : (isLvn ? 'LVN' : 'VOID'),
          isHvn,
          isLvn,
          isVoid,
          density: parseFloat(density.toFixed(3)),
          isBracketVpoc: false,
          isRealTick: true
        };

        if (tickVol > sliceMaxClusterVol) {
          sliceMaxClusterVol = tickVol;
          sliceVpocPoint = ptObj;
        }

        clusterPoints.push(ptObj);
        rawPoints.push({
          ...ptObj,
          id: 'raw_' + ptObj.id,
          isRaw: true
        });

        sliceTotalVol += tickVol;
        sliceWeightedPriceSum += p * tickVol;
        sliceWeightedDeltaSum += zDepth * tickVol;

        priceVolumeMap[p] = (priceVolumeMap[p] || 0) + tickVol;
        totalSessionVol += tickVol;
      }
    } else {
      // ─────────────────────────────────────────────────────────────────────────────
      // STRATEGIA B: MODELLO INTERPOLATO IN ASSENZA TEMPORANEA DEL FOOTPRINT COMPLETO
      // ─────────────────────────────────────────────────────────────────────────────
      const rawStepTicks = 2;
      const rawStep = rawStepTicks * step;
      const rawLevelsCount = Math.max(2, Math.round(barRange / rawStep));
      for (let rIdx = 0; rIdx <= rawLevelsCount; rIdx++) {
        const p = parseFloat((pLo + rIdx * (barRange / rawLevelsCount)).toFixed(digits));
        const distFromCenter = Math.abs(p - baricentro);
        const density = Math.exp(-0.5 * Math.pow(distFromCenter / (barRange * 0.40), 2));
        const tickVol = Math.round((barVol / Math.max(3, rawLevelsCount)) * (0.8 + 2.2 * density));

        const buyFraction = Math.max(0.10, Math.min(0.90, 0.50 + barDeltaRatio * 0.38));
        const buyVol = Math.round(tickVol * buyFraction);
        const sellVol = tickVol - buyVol;
        const netDelta = buyVol - sellVol;

        const rawZ = (barDeltaRatio * 70) + ((netDelta / Math.max(1, tickVol)) * 35);
        const zDepth = Math.max(-130, Math.min(130, rawZ));
        const rawTemporalShift = (Math.sin(rIdx * 1.6 + sIdx * 0.9) * 0.45) * (sliceWidthWorld * 0.65);

        rawPoints.push({
          id: 'raw_' + sIdx + '_' + p,
          sIdx,
          timeLabel: sliceLabel,
          timeStr,
          sessionName,
          sessionColor,
          price: p,
          vol: tickVol,
          buyVol,
          sellVol,
          delta: netDelta,
          zDepth,
          imbRatio: parseFloat((buyVol > sellVol ? buyVol / Math.max(1, sellVol) : sellVol / Math.max(1, buyVol)).toFixed(2)),
          isBuyDominant: netDelta >= 0,
          mx: sliceBaseX + rawTemporalShift,
          my: priceToY(p, scaleCtx),
          mz: zDepth,
          isRaw: true,
          density: parseFloat(density.toFixed(3))
        });
      }

      const clusterBins = Math.max(3, Math.round(barRange / stepSize));
      const sigma = Math.max(step * 4, barRange * 0.38);

      for (let cIdx = 0; cIdx <= clusterBins; cIdx++) {
        const p = parseFloat((pLo + cIdx * (barRange / clusterBins)).toFixed(digits));
        const distFromCenter = Math.abs(p - baricentro);
        const density = Math.exp(-0.5 * Math.pow(distFromCenter / sigma, 2));
        const baseVol = Math.round((barVol / Math.max(2, clusterBins)) * (0.8 + 2.4 * density));

        const radialRadius = (10 + 28 * density) * Math.min(1.5, Math.max(0.6, sliceWidthWorld / 18));
        const angle = (cIdx * 1.85 + sIdx * 0.90) % (Math.PI * 2);
        const spreadX = Math.cos(angle) * radialRadius * 0.75;
        const spreadZ = Math.sin(angle) * radialRadius;

        const isBarBull = barDeltaRatio >= 0;
        const buyFraction = Math.max(0.10, Math.min(0.90, 0.50 + barDeltaRatio * 0.36 + (p >= baricentro ? 0.05 : -0.05) * (isBarBull ? 1 : -1)));
        const buyVol = Math.round(baseVol * buyFraction);
        const sellVol = baseVol - buyVol;
        const netDelta = buyVol - sellVol;

        const rawZ = (barDeltaRatio * 70) + spreadZ + ((netDelta / Math.max(1, baseVol)) * 25);
        const zDepth = Math.max(-130, Math.min(130, rawZ));

        const isHvn = density >= 0.50;
        const isLvn = density < 0.15;
        const isVoid = density < 0.08;
        const imbRatio = buyVol > sellVol ? (buyVol / Math.max(1, sellVol)) : (sellVol / Math.max(1, buyVol));

        const mx = sliceBaseX + spreadX;
        const my = priceToY(p, scaleCtx);
        const mz = zDepth;

        const ptObj = {
          id: sIdx + '_' + p,
          sIdx,
          timeLabel: sliceLabel,
          timeStr,
          sessionName,
          sessionColor,
          price: p,
          vol: baseVol,
          buyVol,
          sellVol,
          delta: netDelta,
          zDepth,
          imbRatio: parseFloat(imbRatio.toFixed(2)),
          isBuyDominant: netDelta >= 0,
          mx,
          my,
          mz,
          nodeType: isHvn ? 'HVN' : (isLvn ? 'LVN' : 'VOID'),
          isHvn,
          isLvn,
          isVoid,
          density: parseFloat(density.toFixed(3)),
          isBracketVpoc: false
        };

        if (baseVol > sliceMaxClusterVol) {
          sliceMaxClusterVol = baseVol;
          sliceVpocPoint = ptObj;
        }

        points.push(ptObj);

        sliceTotalVol += baseVol;
        sliceWeightedPriceSum += p * baseVol;
        sliceWeightedDeltaSum += zDepth * baseVol;

        priceVolumeMap[p] = (priceVolumeMap[p] || 0) + baseVol;
        totalSessionVol += baseVol;
      }
    }

    if (sliceVpocPoint) {
      sliceVpocPoint.isBracketVpoc = true;
    }

    if (sliceTotalVol > 0) {
      const avgP = sliceWeightedPriceSum / sliceTotalVol;
      trajectory.push({
        sIdx,
        timeStr,
        sessionName,
        price: avgP,
        mx: sliceBaseX,
        my: priceToY(avgP, scaleCtx),
        mz: Math.max(-130, Math.min(130, (sliceWeightedDeltaSum / sliceTotalVol))),
        label: sliceLabel,
        vol: sliceTotalVol,
        bracketVpoc: sliceVpocPoint ? sliceVpocPoint.price : avgP
      });
    }
  }

  // Valori VoluMath 3D ufficiali da TPO_DATA_USTEC.txt: Massima priorità istituzionale
  let pocPrice = (s && typeof s.confluent_poc === 'number' && s.confluent_poc > 0)
    ? s.confluent_poc
    : ((s && typeof s.vpoc === 'number' && s.vpoc > 0) ? s.vpoc : 0);
  let pocSource = pocPrice ? 'indicator' : 'unavailable';
  let valueAreaSource = 'indicator';
  let vahPrice = (s && typeof s.vah === 'number' && s.vah > 0) ? s.vah : null;
  let valPrice = (s && typeof s.val === 'number' && s.val > 0) ? s.val : null;

  // I livelli ufficiali MT5 vengono mantenuti sempre se coerenti col range sessione (supporta anche giornate direzionali >800pt come oggi)
  const vaInvalid = !vahPrice || !valPrice || valPrice > vahPrice || vahPrice <= 0 || valPrice <= 0;
  const minBound = Math.min(liveP, sessionLow) - 400;
  const maxBound = Math.max(liveP, sessionHigh) + 400;
  const isPocAbsurd = !pocPrice || pocPrice < minBound || pocPrice > maxBound;
  const isVaAbsurd  = vaInvalid || vahPrice < minBound || vahPrice > maxBound || valPrice < minBound || valPrice > maxBound;

  if (isPocAbsurd || isVaAbsurd) {
    const sortedLevels = Object.keys(priceVolumeMap).map(Number).sort((a,b)=>a-b);
    let maxVpocVol = 0;
    let profilePoc = 0;
    sortedLevels.forEach(p => {
      if (priceVolumeMap[p] > maxVpocVol) {
        maxVpocVol = priceVolumeMap[p];
        profilePoc = p;
      }
    });
    if (isPocAbsurd) {
      pocPrice = profilePoc;
      pocSource = profilePoc ? 'footprint' : 'unavailable';
    }
    if (isVaAbsurd) {
      if (profilePoc && totalSessionVol > 0) {
        let runningVaVol = priceVolumeMap[profilePoc];
        const pocIdx = sortedLevels.indexOf(profilePoc);
        let up = pocIdx + 1, dn = pocIdx - 1;
        let vahIdx = pocIdx, valIdx = pocIdx;
        while (runningVaVol < totalSessionVol * 0.70 && (up < sortedLevels.length || dn >= 0)) {
          const upV = up < sortedLevels.length ? priceVolumeMap[sortedLevels[up]] : -1;
          const dnV = dn >= 0 ? priceVolumeMap[sortedLevels[dn]] : -1;
          if (upV >= dnV && upV !== -1) { runningVaVol += upV; vahIdx = up++; }
          else if (dnV !== -1) { runningVaVol += dnV; valIdx = dn--; }
          else break;
        }
        vahPrice = sortedLevels[vahIdx];
        valPrice = sortedLevels[valIdx];
        valueAreaSource = 'footprint';
      } else {
        vahPrice = valPrice = 0;
        valueAreaSource = 'unavailable';
      }
    }
  }

  vahPrice = parseFloat(vahPrice.toFixed(digits));
  valPrice = parseFloat(valPrice.toFixed(digits));
  pocPrice = parseFloat(pocPrice.toFixed(digits));

  let actualMaxClusterVol = 1;
  const binStepMap = cfg.gridStep || 1.0;
  const pointLookupMap = new Map();
  const rawLookupMap = new Map();
  const rawBracketMaxima = new Map();

  rawPoints.forEach(pt => {
    const max = rawBracketMaxima.get(pt.sIdx);
    if (!max || pt.vol > max.vol) rawBracketMaxima.set(pt.sIdx, pt);
  });
  rawBracketMaxima.forEach(pt => { pt.isBracketVpoc = true; });

  clusterPoints.forEach(pt => {
    pt.isVpoc = Math.abs(pt.price - pocPrice) < Math.max(step * 0.5, 0.51);
    pt.inVA = pt.price >= valPrice - 0.0001 && pt.price <= vahPrice + 0.0001;
    if (pt.vol > actualMaxClusterVol) actualMaxClusterVol = pt.vol;
    pointLookupMap.set(`${pt.sIdx}_${Math.round(pt.price / binStepMap)}`, pt);
  });
  rawPoints.forEach(pt => {
    pt.isVpoc = Math.abs(pt.price - pocPrice) < Math.max(step * 0.5, 0.51);
    pt.inVA = pt.price >= valPrice - 0.0001 && pt.price <= vahPrice + 0.0001;
    rawLookupMap.set(`${pt.sIdx}_${Math.round(pt.price / binStepMap)}`, pt);
  });

  // Trova 3 picchi volumetrici reali nei terzi inferiore, medio e superiore del range per Trilobo 3D
  let trilobeNodes = null;
  const thirdSpan = Math.max(1.0, sessionHigh - sessionLow) / 3;
  const zones = [
    { min: sessionLow - 1, max: sessionLow + thirdSpan, bestP: valPrice, bestV: 0 },
    { min: sessionLow + thirdSpan, max: sessionLow + thirdSpan * 2, bestP: pocPrice, bestV: 0 },
    { min: sessionLow + thirdSpan * 2, max: sessionHigh + 1, bestP: vahPrice, bestV: 0 }
  ];
  Object.keys(priceVolumeMap).forEach(pk => {
    const pv = priceVolumeMap[pk];
    const pr = Number(pk);
    for (let zi = 0; zi < 3; zi++) {
      if (pr >= zones[zi].min && pr <= zones[zi].max && pv > zones[zi].bestV) {
        zones[zi].bestV = pv;
        zones[zi].bestP = pr;
      }
    }
  });
  if (zones[0].bestV > 0 && zones[1].bestV > 0 && zones[2].bestV > 0) {
    trilobeNodes = { bot: zones[0].bestP, mid: zones[1].bestP, top: zones[2].bestP };
  }

  const lastSliceIdx = Math.max(0, numSlices - 1);
  const activeSliceLabel = lastBracketPos < 26
    ? String.fromCharCode(65 + lastBracketPos)
    : ('A' + String.fromCharCode(65 + (lastBracketPos - 26)));

  return {
    cfg,
    points: clusterPoints,
    clusterPoints,
    rawPoints,
    pointLookupMap,
    rawLookupMap,
    trilobeNodes,
    trajectory,
    activeArchetype,
    pocPrice,
    vahPrice,
    valPrice,
    pocSource,
    valueAreaSource,
    totalSessionVol,
    maxPointVol: Math.max(50, actualMaxClusterVol),
    priceVolumeMap,
    numSlices,
    maxDaySlices,
    bracketMinutes: 30,
    tf: 'M30',
    lastSliceIdx,
    lastBracketIdx: lastBracketPos,
    activeSliceLabel,
    activeTimeStr: trajectory.length > 0 ? trajectory[trajectory.length - 1].timeStr : '00:00',
    sessionDate: elapsed.sessionDate,
    totalMinutes: elapsed.totalMinutes,
    isIntraday: elapsed.isIntraday,
    sessionLow,
    sessionHigh,
    minPrice,
    maxPrice,
    _isRealData: !!(m30Bars && m30Bars.some(b => Array.isArray(b.footprint) && b.footprint.length > 0))
  };
}


// ── 3. 3D TOPOLOGICAL KDE (KERNEL DENSITY ESTIMATION) MANIFOLD MESH ──
function buildKdeManifoldMesh(cloudData) {
  const { points, maxPointVol } = cloudData;
  const gridX = 26;
  const gridY = 24;
  const meshVertices = [];
  const meshFaces = [];

  const minX = -440, maxX = 440;
  const minY = -260, maxY = 260;
  // Normalizzazione adattiva: evita che sessioni asiatiche spariscano o sessioni NY saturino
  const kdeScale = Math.max(15, (maxPointVol || 2500) * 0.25);
  const minVolCut = (maxPointVol || 0) * 0.02;

  // Pre-estrazione in array piatti tipizzati: azzera lookup oggetto nel ciclo interno (675 x N)
  // Never sample by array index: input order can be correlated with price/time,
  // causing whole clusters to disappear when the list is reordered.
  const sampleCount = points.length;
  const pMx = new Float32Array(sampleCount);
  const pMy = new Float32Array(sampleCount);
  const pMz = new Float32Array(sampleCount);
  const pAmp = new Float32Array(sampleCount);
  let kCount = 0;
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (pt.vol < minVolCut) continue;
    pMx[kCount] = pt.mx;
    pMy[kCount] = pt.my;
    pMz[kCount] = pt.mz;
    pAmp[kCount] = pt.vol / kdeScale;
    kCount++;
  }

  for (let ix = 0; ix <= gridX; ix++) {
    const x = minX + (ix / gridX) * (maxX - minX);
    meshVertices[ix] = [];

    for (let iy = 0; iy <= gridY; iy++) {
      const y = minY + (iy / gridY) * (maxY - minY);

      let density = 0;
      let netZDisplace = 0;
      let weightSum = 0;
      for (let i = 0; i < kCount; i++) {
        const dx = (x - pMx[i]) * (1 / 48);
        const dy = (y - pMy[i]) * (1 / 36);
        const distSq = dx * dx + dy * dy;
        if (distSq < 9.0) {
          const w = Math.exp(-0.5 * distSq) * pAmp[i];
          density += w;
          netZDisplace += pMz[i] * w;
          weightSum += w;
        }
      }
      // Fade directional displacement towards zero in near-empty space. Without
      // this, an arbitrarily weak kernel can shift a vertex by the full point Z.
      // 0.28 matches the renderer's existing face-density visibility threshold.
      const avgZ = netZDisplace / Math.max(weightSum, 0.28);
      // Visual height from a locally scaled kernel sum, not a probability density.
      const z = avgZ + Math.min(85, density * 14);

      meshVertices[ix][iy] = { x, y, z, density };
    }
  }

  // Construct quadrilateral faces
  for (let ix = 0; ix < gridX; ix++) {
    for (let iy = 0; iy < gridY; iy++) {
      const v00 = meshVertices[ix][iy];
      const v10 = meshVertices[ix + 1][iy];
      const v11 = meshVertices[ix + 1][iy + 1];
      const v01 = meshVertices[ix][iy + 1];
      const avgD = (v00.density + v10.density + v11.density + v01.density) / 4;

      meshFaces.push({
        corners: [v00, v10, v11, v01],
        avgD,
        cx: (v00.x + v11.x) / 2,
        cy: (v00.y + v11.y) / 2,
        cz: (v00.z + v11.z) / 2
      });
    }
  }

  return { meshVertices, meshFaces };
}

// ── 4. VOLUMATH QUANTUM 3D MASTER WORKSTATION RENDERER ──
class VoluMathQuantum3D {
  constructor(canvasId) {
    this.canvasId = canvasId;
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.asset = 'USTEC';
    this.tf = 'M30';

    // Camera & Projection Matrix Coordinates
    // Camera View Modes: '3d_orbit' | '2d_front' | '2d_profile' | 'top_down'
    this.viewMode = '3d_orbit';

    // Spherical Camera Orientation
    this.camera = {
      yaw: 0.62,       // Horizontal angle (theta) ~35.5 deg
      pitch: 0.38,     // Balanced elevation angle ~21.7 deg (evita sprofondamento del pavimento)
      distance: 1200,  // Inquadratura spaziale perfetta per gabbia 900x520
      target: { x: 0, y: -18, z: 0 }, // Baricentro compensato: pavimento e soffitto perfettamente centrati
      fov: 60 * (Math.PI / 180),
      // Animation slerp targets
      targetYaw: 0.62,
      targetPitch: 0.38,
      targetDistance: 1200,
      animating: false
    };

    // Pan & Zoom
    this.panX = 0;
    this.panY = 0;
    this.zoomScale = 1.0;

    // Mathematical Visual Overlays
    this.showManifold = true;        // 3D KDE Gaussian Topological Surface
    this.showIsoHull = this._loadSavedIsoHull(); // 3D Topological Iso-Hull Wireframe Blueprint (Twin Rails / 5 Archetipi)
    this.showSynapticFilaments = true; // 3D Micro-laser filaments between HVN liquidity clusters
    this.showGoldenPoc = true;       // Luminous 3D Golden POC Beam con Torus Quantum Photon Glider
    this.showValueAreaPlanes = true; // 3D Fair Value Area Chamber (VAH / VAL)
    this.showStreamlines = true;     // Flow momentum streamlines
    this.showBoundingCage = true;    // 3D Spatial Matrix Cage & Coordinates (Time & Price HUD)
    this.showLadder = true;          // Footprint Ladder Panel on Right

    // Color Theme & 16-Color Palette Customization System
    this.theme = this._loadSavedTheme();
    this.colorMode = this._loadSavedColorMode() || 'dual'; // 'dual' (Order Flow Imbalance) o 'heatmap16' (16 Livelli)
    this.palette16 = this._loadSavedPalette16();
    this._initParticleSprites();

    // Advanced 3D Institutional Features
    this.showPriceBeacon = true;      // Faro LED e anelli radar sul bracket attivo
    this.showLivePriceLine = true;    // Linea laser del prezzo live non invasiva
    this.beaconPulse = 0.0;           // Animazione continua radar
    this.timeFlowPhase = 0.0;         // Fase di scorrimento idrodinamico continuo del tempo da sinistra a destra
    this.minVolumeFilter = 0;         // Whale Radar filter (min volume threshold)
    this.compressionFactor = 0.0;     // 0.0 = Split temporale, 1.0 = Converged/Unsplit composito
    this.targetCompression = 0.0;     // Target per transizione fluida
    this.isConverged = false;         // Stato split/unsplit

    // ── MULTI-MODE 3D QUANTUM CLOUD ENGINE ('raw' | 'modo1' | 'modo2' | 'modo3') ──
    this.cloudMode = 'modo1'; // 'raw' (100% contratti) | 'modo1' (Clusters) | 'modo2' (Delta Imbalance) | 'modo3' (Value 70%)
    this.cloudDensity = 0.70; // Scalatura raggio/opacità nodi quantici (0.20..1.50)
    this.activeArchetype = (window.VOLUMATH && window.VOLUMATH.activeArchetype) || 'ellipsoid';
    this._userArchetypeLock = false;

    // Live State & Physics Particles
    this.livePrice = null;
    this.lastTickTime = Date.now();
    this.lastTickSide = 'buy';
    this.liveExcitations = []; // Burst physics sparks

    // Interaction State
    this.mousePos = null;
    this.hoveredPoint = null;
    this.isDragging = false;
    this.dragButton = 0; // 0: Left (Rotate), 2: Right (Pan)
    this.lastMouse = { x: 0, y: 0 };
    this.momentum = { yaw: 0, pitch: 0 };

    // Interactive Crosshair & Analysis Tools
    this.showCrosshair = false;
    this.analysisMode = false;
    this.analysisLines = [];
    this.currentDrawingLine = null;

    this._reloadDataset();
    this._bindControls();
    this._resize();
    this._startLoop();
    this._startSessionWatchdog();
  }

  _reloadDataset(force = false) {
    if (!this._userArchetypeLock && window.VOLUMATH && window.VOLUMATH.activeArchetype) {
      this.activeArchetype = window.VOLUMATH.activeArchetype;
    }
    const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
    const curAsset = globalAssets[this.asset];
    const s = curAsset && curAsset.sessions && curAsset.sessions[0];
    const m30BarsArr = (window.m30Bars && Array.isArray(window.m30Bars)) ? window.m30Bars : [];
    const m30Len = m30BarsArr.length;

    // Se abbiamo già dati reali nel cloud e momentaneamente window.m30Bars non è disponibile (es. disconnessione o lag),
    // PRESERVA i dati reali ed evita assolutamente di rigenerare un cloud vuoto o sintetico
    if (!force && this.cloudData && this.cloudData._isRealData && m30Len === 0) {
      if (curAsset && typeof curAsset.price === 'number') this.livePrice = curAsset.price;
      return;
    }

    // A bar's total volume/delta cannot identify its distribution: corrections
    // to any individual footprint level must invalidate the rendered mesh too.
    const barsSignature = JSON.stringify(m30BarsArr.map(bar => [
      bar.time, bar.bracket_idx, bar.bracket_label, bar.open, bar.high, bar.low, bar.close, bar.vol,
      Array.isArray(bar.footprint) ? bar.footprint.map(fp => [fp.p, fp.v, fp.b, fp.s, fp.d]) : null
    ]));
    const dataHash = JSON.stringify([this.asset, this.tf, this.activeArchetype,
      s?.vah, s?.val, s?.vpoc, s?.dpoc, s?.confluent_poc, s?.low, s?.high,
      curAsset?.tickSize, curAsset?.digits, curAsset?.gridStep, barsSignature]);

    if (!force && this._lastDatasetHash === dataHash && this.cloudData) {
      if (curAsset && typeof curAsset.price === 'number') this.livePrice = curAsset.price;
      return;
    }
    this._lastDatasetHash = dataHash;

    this.cloudData = generateQuantumPointCloud(this.asset, this.tf, this.activeArchetype);
    this.manifoldMesh = buildKdeManifoldMesh(this.cloudData);
    const baseP = this.cloudData.cfg.basePrice;
    if (curAsset && typeof curAsset.price === 'number' && curAsset.price > 0) {
      this.livePrice = curAsset.price;
    } else {
      this.livePrice = baseP;
    }
    this.vahPrice = this.cloudData.vahPrice;
    this.valPrice = this.cloudData.valPrice;
    this.goldenPocPrice = this.cloudData.pocPrice;
    if (curAsset && curAsset.sessions && curAsset.sessions[0]) {
      const s = curAsset.sessions[0];
      s.sessionDate = this.cloudData.sessionDate;
    }
    this._syncDomHud();
    return true;
  }

  // ── 00:00 MIDNIGHT ROLLOVER & INTRADAY SESSION RESET API ──
  resetSessionToMidnight(force = true) {
    if (window.VOLUMATH && typeof window.VOLUMATH.executeEngineMidnightReset === 'function') {
      window.VOLUMATH.executeEngineMidnightReset(force);
    }
    this._reloadDataset();
    this.render();
    if (typeof window.updateUI === 'function') {
      window.updateUI(this.asset);
    }
    const cd = this.cloudData || {};
    console.log(`[VOLUMATH 3D] 🔄 Chart riavviato alle 00:00 (Data: ${cd.sessionDate}, Bracket: ${cd.activeSliceLabel} [${cd.activeTimeStr}], Slices: ${cd.numSlices}/46)`);
    return {
      status: 'RESET_OK',
      date: cd.sessionDate,
      activeSlice: cd.activeSliceLabel,
      timeStr: cd.activeTimeStr,
      numSlices: cd.numSlices
    };
  }

  _startSessionWatchdog() {
    if (this._sessionWatchdogTimer) clearInterval(this._sessionWatchdogTimer);
    this._sessionWatchdogTimer = setInterval(() => {
      const now = new Date();
      const wd = now.getDay(); // 0=dom, 6=sab
      // WEEKEND GUARD: sabato intero o domenica prima delle 23:00 → fermo totale
      if (wd === 6 || (wd === 0 && now.getHours() < 23)) return;

      const todayStr = getTodayDateString(now);
      const curMinutes = now.getHours() * 60 + now.getMinutes();
      const curSliceIdx = Math.min(45, Math.max(0, Math.floor(curMinutes / 30)));

      // 1. Rollover automatico a mezzanotte (cambio data di calendario)
      if (this.cloudData && this.cloudData.sessionDate && this.cloudData.sessionDate !== todayStr) {
        console.log(`[VOLUMATH 3D] 🌙 Mezzanotte scoccata (${this.cloudData.sessionDate} -> ${todayStr}). Azzeramento e ripartenza da 00:00...`);
        this.resetSessionToMidnight(true);
        return;
      }

      // 2. Avanzamento del nuovo bracket da 30 minuti durante la giornata
      if (this.cloudData && this.cloudData.lastSliceIdx !== undefined && curSliceIdx > this.cloudData.lastSliceIdx) {
        console.log(`[VOLUMATH 3D] ⏱️ Nuovo bracket da 30m aperto (Slice ${this.cloudData.lastSliceIdx} -> ${curSliceIdx}). Avanzamento del chart...`);
        this._reloadDataset();
        this.render();
      }
    }, 5000);
  }

  setAsset(asset) {
    if (!asset) return;
    this.asset = asset;
    window.currentAsset = asset;
    if (window.VOLUMATH) window.VOLUMATH.currentAsset = asset;
    const sym = asset.toUpperCase();
    if (!this._userArchetypeLock && window.VOLUMATH && window.VOLUMATH.activeArchetype) {
      this.activeArchetype = window.VOLUMATH.activeArchetype;
    }
    this._reloadDataset();
    this._syncArchetypeUI();
    this.render();

    const titleEl = document.getElementById('obsidianAssetTitle');
    if (titleEl) titleEl.textContent = 'USTEC';
  }

  setTimeframe(tf) {
    // Timeframe bloccato tassativamente su M30 (VoluMath 3D Institutional Profile)
    this.tf = 'M30';
    this._reloadDataset();
    this.render();
  }

  setEngineMode(mode) {
    this.setCameraPreset(mode);
  }

  setViewMode(mode) {
    this.setCameraPreset(mode);
  }

  // ── CAMERA PRESETS & PROJECTION SWITCHER ──
  setCameraPreset(preset) {
    if (!preset) return;
    this.viewMode = preset;

    // Ferma istantaneamente qualsiasi rotazione automatica o inerzia residua
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;

    if (preset === '3d_orbit' || preset === 'terminal_dalton') {
      this.camera.yaw = 0.62;
      this.camera.pitch = 0.38;
      this.camera.distance = 1200;
      this.camera.targetYaw = 0.62;
      this.camera.targetPitch = 0.38;
      this.camera.targetDistance = 1200;
      this.camera.target.y = -18;
      this.panX = 0;
      this.panY = 0;
      this.zoomScale = 1.0;
    } else if (preset === '2d_front' || preset === 'mt5_pro') {
      // Vista Frontale Ortografica Pura (Tempo X x Prezzo Y)
      this.camera.yaw = 0.00;
      this.camera.pitch = 0.00;
      this.camera.distance = 1050;
      this.camera.targetYaw = 0.00;
      this.camera.targetPitch = 0.00;
      this.camera.targetDistance = 1050;
      this.camera.target.y = 0;
      this.panX = 0;
      this.panY = 0;
      this.zoomScale = 1.0;
    } else if (preset === '2d_profile' || preset === 'obsidian_footprint') {
      // Vista Profilo Densità (Delta Depth Z x Prezzo Y)
      this.camera.yaw = Math.PI / 2;
      this.camera.pitch = 0.00;
      this.camera.distance = 1050;
      this.camera.targetYaw = Math.PI / 2;
      this.camera.targetPitch = 0.00;
      this.camera.targetDistance = 1050;
      this.camera.target.y = 0;
      this.panX = 0;
      this.panY = 0;
      this.zoomScale = 1.0;
    } else if (preset === 'top_down') {
      // Vista Aerea Top-Down (Tempo X x Delta Depth Z)
      this.camera.yaw = 0.00;
      this.camera.pitch = 1.54; // ~88 deg
      this.camera.distance = 1100;
      this.camera.targetYaw = 0.00;
      this.camera.targetPitch = 1.54;
      this.camera.targetDistance = 1100;
      this.camera.target.y = 0;
      this.panX = 0;
      this.panY = 0;
      this.zoomScale = 1.0;
    }

    this._syncModeTabsUI();
    this.render();
  }

  zoomIn() {
    this.camera.distance = Math.max(350, this.camera.distance * 0.82);
    this.camera.targetDistance = this.camera.distance;
    this.camera.animating = false;
    this.momentum = { yaw: 0, pitch: 0 };
    this.render();
  }

  zoomOut() {
    this.camera.distance = Math.min(2600, this.camera.distance * 1.22);
    this.camera.targetDistance = this.camera.distance;
    this.camera.animating = false;
    this.momentum = { yaw: 0, pitch: 0 };
    this.render();
  }

  resetView() {
    this.panX = 0;
    this.panY = 0;
    this.zoomScale = 1.0;
    this.camera.yaw = 0.62;
    this.camera.pitch = 0.38;
    this.camera.distance = 1200;
    this.camera.targetYaw = 0.62;
    this.camera.targetPitch = 0.38;
    this.camera.targetDistance = 1200;
    this.camera.target.y = -18;
    this.camera.animating = false;
    this.momentum = { yaw: 0, pitch: 0 };
    this.viewMode = '3d_orbit';
    this._syncModeTabsUI();
    this.render();
  }

  get showVA() { return this.showValueAreaPlanes; }
  set showVA(val) { this.showValueAreaPlanes = !!val; }

  get showIB() { return this.showBoundingCage; }
  set showIB(val) { this.showBoundingCage = !!val; }

  get showVolumeProfile() { return this.showManifold; }
  set showVolumeProfile(val) { this.showManifold = !!val; }

  toggleManifold() {
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;
    this.showManifold = !this.showManifold;
    this.render();
    return this.showManifold;
  }

  toggleGoldenPoc() {
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;
    this.showGoldenPoc = !this.showGoldenPoc;
    this.render();
    return this.showGoldenPoc;
  }

  toggleStreamlines() {
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;
    this.showStreamlines = !this.showStreamlines;
    this.render();
    return this.showStreamlines;
  }

  toggleCage() {
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;
    this.showBoundingCage = !this.showBoundingCage;
    this.render();
    return this.showBoundingCage;
  }

  toggleValueArea() {
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;
    this.showValueAreaPlanes = !this.showValueAreaPlanes;
    this.render();
    return this.showValueAreaPlanes;
  }

  toggleCrosshair() {
    this.showCrosshair = !this.showCrosshair;
    if (this.canvas) {
      this.canvas.style.cursor = (this.showCrosshair || this.analysisMode) ? 'crosshair' : 'default';
    }
    const btn = document.getElementById('toolCrosshair');
    if (btn) {
      btn.classList.toggle('active-cyan-glow', this.showCrosshair);
      btn.classList.toggle('active-tool', this.showCrosshair);
    }
    this.render();
    return this.showCrosshair;
  }

  toggleAnalysisMode() {
    this.analysisMode = !this.analysisMode;
    this.currentDrawingLine = null;
    if (this.canvas) {
      this.canvas.style.cursor = (this.analysisMode || this.showCrosshair) ? 'crosshair' : 'default';
    }
    const btn = document.getElementById('toolTrendline');
    if (btn) {
      btn.classList.toggle('active-cyan-glow', this.analysisMode);
      btn.classList.toggle('active-tool', this.analysisMode);
    }
    this.render();
    return this.analysisMode;
  }

  clearAnalysisLines() {
    this.analysisLines = [];
    this.currentDrawingLine = null;
    this._clearLinesBtnRect = null;
    const btnClear = document.getElementById('toolClearAnalysis');
    if (btnClear) btnClear.style.display = 'none';
    this.render();
  }

  toggleLadder() {
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;
    this.showLadder = !this.showLadder;
    const ladderPanel = document.querySelector('.footprint-ladder-panel');
    if (ladderPanel) {
      ladderPanel.classList.toggle('ladder-hidden', !this.showLadder);
    }
    const btn = document.getElementById('btnToggleLadder');
    if (btn) {
      btn.textContent = this.showLadder ? '📑 LADDER: ON' : '📑 LADDER: OFF';
      btn.classList.toggle('active', this.showLadder);
    }
    setTimeout(() => {
      this._resize();
      this.render();
    }, 60);
  }

  // ── HIGH-SPEED GPU ACCELERATED 3D PARTICLE SPRITE CACHE (16 COLORI & CRISTALLINI) ──
  _createSphereSprite(coreColor, customGlow) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    const size = 128;
    c.width = size;
    c.height = size;
    const sctx = c.getContext('2d');
    if (!sctx) return c;

    const center = size / 2; // 64
    const sphereR = 50;      // Sfera nitida, limpida e ben proporzionata
    const glowR = 60;        // Aura di luce raffinata e controllata (+20%, zero nebbia)

    // Convert hex to rgb
    let hex = String(coreColor || '#00f5c8').replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(x => x + x).join('');
    const num = parseInt(hex, 16) || 0;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;

    const highlightColor = `rgb(${Math.min(255, Math.floor(r * 0.4 + 200))}, ${Math.min(255, Math.floor(g * 0.4 + 200))}, ${Math.min(255, Math.floor(b * 0.4 + 200))})`;
    const shadowColor = `rgb(${Math.floor(r * 0.28)}, ${Math.floor(g * 0.28)}, ${Math.floor(b * 0.28)})`;
    const rimColor = `rgb(${Math.min(255, Math.floor(r * 0.7 + 76))}, ${Math.min(255, Math.floor(g * 0.7 + 76))}, ${Math.min(255, Math.floor(b * 0.7 + 76))})`;
    const glowColor = customGlow || `rgba(${r}, ${g}, ${b}, 0.22)`;

    // 1. Soft Volumetric Micro-Glow
    const glowGrad = sctx.createRadialGradient(center, center, sphereR * 0.75, center, center, glowR);
    glowGrad.addColorStop(0.0, glowColor);
    glowGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = glowGrad;
    sctx.beginPath();
    sctx.arc(center, center, glowR, 0, Math.PI * 2);
    sctx.fill();

    // 2. Realistic 3D Spherical Volume Shading
    const lx = center - sphereR * 0.35;
    const ly = center - sphereR * 0.35;
    const sphereGrad = sctx.createRadialGradient(lx, ly, sphereR * 0.04, center, center, sphereR);
    sphereGrad.addColorStop(0.00, '#ffffff');               // Hotspot speculare puro di diamante
    sphereGrad.addColorStop(0.16, highlightColor);         // Calotta ad altissima luminanza
    sphereGrad.addColorStop(0.52, `rgb(${r}, ${g}, ${b})`); // Corpo cristallino saturo puro
    sphereGrad.addColorStop(0.86, shadowColor);            // Ombreggiatura volumetrica inferiore
    sphereGrad.addColorStop(1.00, rimColor);               // Riflesso Fresnel perimetrale

    sctx.fillStyle = sphereGrad;
    sctx.beginPath();
    sctx.arc(center, center, sphereR, 0, Math.PI * 2);
    sctx.fill();

    // 3. Crystalline Fresnel Edge Rim
    sctx.strokeStyle = rimColor;
    sctx.lineWidth = 1.6;
    sctx.beginPath();
    sctx.arc(center, center, sphereR, 0, Math.PI * 2);
    sctx.stroke();

    // 4. Secondary Micro-Glass Specular Reflection Glint
    sctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
    sctx.beginPath();
    sctx.ellipse(lx, ly, sphereR * 0.20, sphereR * 0.12, -Math.PI / 4, 0, Math.PI * 2);
    sctx.fill();

    return c;
  }

  _initParticleSprites() {
    this._sprites = {};
    if (typeof document === 'undefined') return;

    const th = this.theme || QUANTUM_THEMES.cyberpunk;

    // Sprite per modalità Dual Imbalance
    this._sprites.vpoc = this._createSphereSprite(th.pocColor || '#ffd700', 'rgba(255, 215, 0, 0.28)');
    this._sprites.referencePoc = this._createSphereSprite('#ffd700', 'rgba(255, 215, 0, 0.28)');
    this._sprites.bracketPoc = this._createSphereSprite('#b388ff', 'rgba(179, 136, 255, 0.28)');
    this._sprites.buy  = this._createSphereSprite(th.buyColor || '#00f5c8', 'rgba(0, 245, 200, 0.25)');
    this._sprites.sell = this._createSphereSprite(th.sellColor || '#ff007f', 'rgba(255, 0, 127, 0.25)');

    // Sprite per tutti i 16 livelli della matrice colori (Volumetric Density Heatmap)
    const pal = this.palette16 || (th.palette16 || DEFAULT_PALETTE_16);
    for (let i = 0; i < 16; i++) {
      const color = pal[i] || DEFAULT_PALETTE_16[i];
      this._sprites['pal_' + i] = this._createSphereSprite(color);
    }
  }

  // ── THEME & 16-COLOR PALETTE CUSTOMIZATION API ──
  _loadSavedTheme() {
    try {
      const saved = localStorage.getItem('volumath_quantum_theme');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.buyColor) return parsed;
      }
    } catch(e) {}
    return { ...QUANTUM_THEMES.cyberpunk };
  }

  _loadSavedColorMode() {
    try {
      const mode = localStorage.getItem('volumath_color_mode');
      if (mode === 'dual' || mode === 'heatmap16') return mode;
    } catch(e) {}
    return 'dual';
  }

  _loadSavedPalette16() {
    try {
      const saved = localStorage.getItem('volumath_palette_16');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 16) return parsed.slice(0, 16);
      }
    } catch(e) {}
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    return [...(th.palette16 || DEFAULT_PALETTE_16)];
  }

  setColorMode(mode) {
    if (mode === 'dual' || mode === 'heatmap16') {
      this.colorMode = mode;
      try { localStorage.setItem('volumath_color_mode', mode); } catch(e) {}
      this.render();
    }
    return this.colorMode;
  }

  setPalette16Color(index, hex) {
    if (index >= 0 && index < 16 && hex) {
      if (!this.palette16) this.palette16 = [...DEFAULT_PALETTE_16];
      this.palette16[index] = hex;
      this._initParticleSprites();
      try { localStorage.setItem('volumath_palette_16', JSON.stringify(this.palette16)); } catch(e) {}
      this.render();
    }
  }

  setPalette16Preset(presetKey) {
    if (PALETTE_PRESETS[presetKey]) {
      this.palette16 = [...PALETTE_PRESETS[presetKey]];
      this._initParticleSprites();
      try { localStorage.setItem('volumath_palette_16', JSON.stringify(this.palette16)); } catch(e) {}
      this.render();
    }
  }

  resetPalette16() {
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    this.palette16 = [...(th.palette16 || DEFAULT_PALETTE_16)];
    this._initParticleSprites();
    try { localStorage.removeItem('volumath_palette_16'); } catch(e) {}
    this.render();
  }

  setTheme(themeIdOrObj) {
    if (typeof themeIdOrObj === 'string' && QUANTUM_THEMES[themeIdOrObj]) {
      this.theme = { ...QUANTUM_THEMES[themeIdOrObj] };
      if (QUANTUM_THEMES[themeIdOrObj].palette16) {
        this.palette16 = [...QUANTUM_THEMES[themeIdOrObj].palette16];
        try { localStorage.setItem('volumath_palette_16', JSON.stringify(this.palette16)); } catch(e) {}
      }
    } else if (typeof themeIdOrObj === 'object' && themeIdOrObj !== null) {
      this.theme = { ...this.theme, ...themeIdOrObj };
      if (themeIdOrObj.palette16 && Array.isArray(themeIdOrObj.palette16)) {
        this.palette16 = [...themeIdOrObj.palette16];
        try { localStorage.setItem('volumath_palette_16', JSON.stringify(this.palette16)); } catch(e) {}
      }
    }
    this._initParticleSprites();
    try {
      localStorage.setItem('volumath_quantum_theme', JSON.stringify(this.theme));
    } catch(e) {}
    this.render();
  }

  setCustomColor(key, hexVal) {
    if (!this.theme) this.theme = { ...QUANTUM_THEMES.cyberpunk };
    this.theme[key] = hexVal;
    if (key === 'buyColor') {
      this.theme.buyGlow = this._hexToRgba(hexVal, 0.35);
      this.theme.manifoldWire = this._hexToRgba(hexVal, 0.28);
      this.theme.manifoldFill = this._hexToRgba(hexVal, 0.05);
    } else if (key === 'sellColor') {
      this.theme.sellGlow = this._hexToRgba(hexVal, 0.35);
    } else if (key === 'pocColor') {
      this.theme.pocGlow = this._hexToRgba(hexVal, 0.45);
    } else if (key === 'bgColor') {
      this.theme.bgGradient = [hexVal, '#03050a', '#000000'];
    }
    this._initParticleSprites();
    try {
      localStorage.setItem('volumath_quantum_theme', JSON.stringify(this.theme));
    } catch(e) {}
    this.render();
  }

  resetTheme() {
    this.theme = { ...QUANTUM_THEMES.cyberpunk };
    this.palette16 = [...DEFAULT_PALETTE_16];
    this.colorMode = 'dual';
    this._initParticleSprites();
    try {
      localStorage.removeItem('volumath_quantum_theme');
      localStorage.removeItem('volumath_palette_16');
      localStorage.removeItem('volumath_color_mode');
    } catch(e) {}
    this.render();
  }

  _hexToRgba(hex, alpha = 1) {
    let c = String(hex).replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // ── INSTITUTIONAL 3D EXTENSION CONTROLS ──
  toggleSplitMode() {
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;
    this.isConverged = !this.isConverged;
    this.targetCompression = this.isConverged ? 1.0 : 0.0;
    const btn = document.getElementById('btnToggleSplitConverge');
    if (btn) {
      btn.textContent = this.isConverged ? '🔀 UNIFI (COMPOSITO)' : '🔀 SPLIT (TEMPO)';
      btn.classList.toggle('active', this.isConverged);
    }
    return this.isConverged;
  }

  togglePriceBeacon() {
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;
    this.showPriceBeacon = !this.showPriceBeacon;
    this.render();
    const btn = document.getElementById('btnToggleBeaconLive');
    if (btn) btn.classList.toggle('active', this.showPriceBeacon);
    return this.showPriceBeacon;
  }

  setVolumeFilter(threshold) {
    this.momentum = { yaw: 0, pitch: 0 };
    this.camera.animating = false;
    this.minVolumeFilter = Math.max(0, parseInt(threshold, 10) || 0);
    this.render();
    const label = document.getElementById('whaleRadarVal');
    if (label) {
      label.textContent = this.minVolumeFilter > 0 ? `≥ ${this.minVolumeFilter}` : 'OFF';
    }
    return this.minVolumeFilter;
  }

  // ── MODO 1: QUANTUM CLUSTERS & INTRADAY ARCHETYPE CONTROLS ──
  setCloudDensity(val) {
    const rawVal = parseFloat(val) || 70;
    this.cloudDensity = Math.max(0.20, Math.min(1.50, rawVal / 100));
    const label = document.getElementById('cloudDensityVal');
    if (label) label.textContent = `${Math.round(this.cloudDensity * 100)}%`;
    const slider = document.getElementById('cloudDensitySlider');
    if (slider && slider.value !== String(rawVal)) slider.value = rawVal;
    this.render();
    return this.cloudDensity;
  }

  setCloudMode(mode) {
    this.cloudMode = mode || 'modo1';
    if (this.cloudMode === 'modo3') {
      this.showValueAreaPlanes = true;
      this.showGoldenPoc = true;
    }
    this._syncCloudModeUI();
    this.render();
    return this.cloudMode;
  }

  toggleCloudMode() {
    const order = ['modo1', 'modo2', 'modo3', 'raw'];
    const curIdx = order.indexOf(this.cloudMode);
    const nextIdx = (curIdx + 1) % order.length;
    return this.setCloudMode(order[nextIdx]);
  }

  _loadSavedIsoHull() {
    try {
      const v = localStorage.getItem('volumath_show_isohull');
      if (v !== null) return v === 'true';
    } catch(e) {}
    return true;
  }

  toggleIsoHull() {
    this.showIsoHull = !this.showIsoHull;
    try {
      localStorage.setItem('volumath_show_isohull', String(this.showIsoHull));
    } catch(e) {}
    const btn = document.getElementById('btnToggleIsoHull');
    if (btn) btn.classList.toggle('active', this.showIsoHull);
    const railBtn = document.getElementById('toolIsoHull');
    if (railBtn) {
      railBtn.classList.toggle('active-tool', this.showIsoHull);
      railBtn.classList.toggle('active-cyan-glow', this.showIsoHull);
    }
    this.render();
    return this.showIsoHull;
  }

  toggleArchetype() {
    const list = ['ellipsoid', 'ribbon', 'hourglass', 'funnel', 'trilobe', 'diamond', 'nebula'];
    let idx = list.indexOf(this.activeArchetype);
    if (idx < 0) idx = 0;
    const nextArch = list[(idx + 1) % list.length];
    return this.setArchetype(nextArch);
  }

  setArchetype(arch) {
    const valid = ['ellipsoid', 'ribbon', 'hourglass', 'funnel', 'trilobe', 'diamond', 'nebula'];
    this.activeArchetype = valid.includes(arch) ? arch : 'ellipsoid';
    this._userArchetypeLock = true;
    if (window.VOLUMATH) window.VOLUMATH.activeArchetype = this.activeArchetype;
    this._reloadDataset();
    this._syncArchetypeUI();
    this.render();
    return this.activeArchetype;
  }

  _syncCloudModeUI() {
    const activeM = this.cloudMode || 'modo1';
    
    const modeMeta = {
      'raw':   { label: 'RAW (100%)',         icon: '⚡', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)', border: '#38bdf8' },
      'modo1': { label: 'MODO 1 (CLUSTERS)',  icon: '🌌', color: '#00f5c8', bg: 'rgba(0, 245, 200, 0.16)', border: '#00f5c8' },
      'modo2': { label: 'MODO 2 (DELTA)',     icon: '🔥', color: '#ff3399', bg: 'rgba(255, 0, 127, 0.18)', border: '#ff007f' },
      'modo3': { label: 'MODO 3 (VALUE 70%)', icon: '💎', color: '#ffd700', bg: 'rgba(255, 215, 0, 0.16)', border: '#ffd700' }
    };

    const cur = modeMeta[activeM] || modeMeta.modo1;

    // Aggiorna il pulsante trigger unico
    const trigIcon = document.getElementById('cloudModeTriggerIcon');
    if (trigIcon) trigIcon.textContent = cur.icon;
    const trigLabel = document.getElementById('cloudModeTriggerLabel');
    if (trigLabel) trigLabel.textContent = cur.label;
    const trigBtn = document.getElementById('btnCloudModeTrigger');
    if (trigBtn) {
      trigBtn.style.color = cur.color;
      trigBtn.style.borderColor = cur.border;
      trigBtn.style.background = cur.bg;
      trigBtn.style.boxShadow = `0 0 8px ${cur.bg}`;
    }

    // Aggiorna ciascuna voce nel menu a tendina
    ['raw', 'modo1', 'modo2', 'modo3'].forEach(m => {
      const item = document.getElementById(`menuItem_${m}`);
      const isAct = (m === activeM);
      if (item) {
        item.classList.toggle('active', isAct);
        const badge = item.querySelector('.mode-item-badge');
        if (badge) badge.textContent = isAct ? 'ATTIVO' : 'STANDBY';
      }
    });

    // Retrocompatibilità pulsanti legacy se presenti
    ['btnCloudModeRaw', 'btnCloudMode1', 'btnCloudMode2', 'btnCloudMode3'].forEach(id => {
      const b = document.getElementById(id);
      if (b) {
        const m = b.getAttribute('data-mode');
        b.classList.toggle('active', m === activeM);
      }
    });

    const oldBtn = document.getElementById('btnToggleCloudMode');
    if (oldBtn) {
      oldBtn.textContent = `${cur.icon} ${cur.label}`;
      oldBtn.classList.add('active');
    }

    // Sincronizza il badge HUD in barra orizzontale
    const hudTag = document.getElementById('hudCloudModeTag');
    if (hudTag) {
      if (activeM === 'raw') {
        hudTag.textContent = '⚡ RAW (100% TUTTI I CONTRATTI IN SESSIONE)';
        hudTag.className = 'hud-val blue';
      } else if (activeM === 'modo1') {
        hudTag.textContent = '🌌 MODO 1 (QUANTUM CLUSTERS DE-CLUTTERED)';
        hudTag.className = 'hud-val cyan';
      } else if (activeM === 'modo2') {
        hudTag.textContent = '🔥 MODO 2 (DELTA IMBALANCE & WHALE ABSORPTION)';
        hudTag.className = 'hud-val pink';
      } else if (activeM === 'modo3') {
        hudTag.textContent = '💎 MODO 3 (FAIR VALUE 70% & GOLDEN POC CORE)';
        hudTag.className = 'hud-val gold';
      }
    }

    const denLabel = document.getElementById('cloudDensityVal');
    if (denLabel && this.cloudDensity !== undefined) {
      denLabel.textContent = `${Math.round(this.cloudDensity * 100)}%`;
    }
  }

  _syncArchetypeUI() {
    const arch = this.activeArchetype || 'ellipsoid';
    const archLabels = {
      ellipsoid: '🪐 ELLISSOIDE',
      ribbon:    '🌪️ NASTRO',
      hourglass: '⏳ CLESSIDRA',
      funnel:    '🧲 IMBUTO',
      trilobe:   '🔱 TRILOBO',
      diamond:   '💠 DIAMANTE',
      nebula:    '🌌 NEBULOSA'
    };
    const btn = document.getElementById('btnToggleArchetype');
    if (btn) {
      btn.textContent = archLabels[arch] || '🪐 ELLISSOIDE';
      btn.classList.add('active');
      btn.title = `📐 Archetipo Attivo: ${archLabels[arch]} (Clicca per passare al prossimo)`;
    }

    // Sincronizza anche la lista delle 7 card nel Cockpit Topologico
    const valid = ['ellipsoid', 'ribbon', 'hourglass', 'funnel', 'trilobe', 'diamond', 'nebula'];
    valid.forEach(key => {
      const itemEl = document.getElementById(`topItem_${key}`);
      const isAct = (key === arch);
      if (itemEl) itemEl.classList.toggle('active', isAct);
      const stEl = document.getElementById(`topSt_${key}`);
      if (stEl) stEl.textContent = isAct ? 'ATTIVO' : 'STANDBY';
    });

    const isoBtn = document.getElementById('btnToggleIsoHull');
    if (isoBtn) {
      isoBtn.classList.toggle('active', this.showIsoHull);
    }
    const railIso = document.getElementById('toolIsoHull');
    if (railIso) {
      railIso.classList.toggle('active-tool', this.showIsoHull);
      railIso.classList.toggle('active-cyan-glow', this.showIsoHull);
    }
  }

  _syncModeTabsUI() {
    const btns = document.querySelectorAll('.engine-tab-btn, .left-tool-rail .rail-btn[data-mode]');
    btns.forEach(b => {
      const m = b.getAttribute('data-mode');
      const isActive = m === this.viewMode ||
                       (m === 'terminal_dalton' && this.viewMode === '3d_orbit') ||
                       (m === 'mt5_pro' && this.viewMode === '2d_front') ||
                       (m === 'obsidian_footprint' && this.viewMode === '2d_profile');
      b.classList.toggle('active', isActive);
      b.classList.toggle('active-tool', isActive);
      b.classList.toggle('active-cyan-glow', isActive);
    });

    const badge = document.getElementById('chartEngineBadge');
    if (badge) {
      if (this.viewMode === '3d_orbit' || this.viewMode === 'terminal_dalton') badge.textContent = '3D QUANTUM CLOUD';
      else if (this.viewMode === '2d_front' || this.viewMode === 'mt5_pro') badge.textContent = '2D FRONTE';
      else if (this.viewMode === '2d_profile' || this.viewMode === 'obsidian_footprint') badge.textContent = '2D PROFILO';
      else if (this.viewMode === 'top_down') badge.textContent = 'TOP-DOWN';
      else badge.textContent = 'QUANTUM 3D';
    }
  }

  _syncDomHud() {
    const data = this.cloudData;
    if (!data) return;

    const pocConf = document.getElementById('hudPocConfluence');
    if (pocConf) pocConf.textContent = data.pocPrice > 0 ? `★ POC ${data.pocPrice.toFixed(data.cfg.digits)} (${data.pocSource === 'indicator' ? 'INDICATORE MT5' : 'CLUSTER CFD'})` : 'POC NON DISPONIBILE';

    const vaRng = document.getElementById('hudVaRange');
    if (vaRng) vaRng.textContent = data.valueAreaSource !== 'unavailable' ? `VAH ${data.vahPrice.toFixed(data.cfg.digits)} | VAL ${data.valPrice.toFixed(data.cfg.digits)} (${data.valueAreaSource === 'indicator' ? 'INDICATORE MT5' : 'CLUSTER CFD 70%'})` : 'VALUE AREA NON DISPONIBILE';

    const dayStr = document.getElementById('hudDayStructure');
    if (dayStr) dayStr.textContent = '5D QUANTUM MANIFOLD (ACTIVE CLOUD)';

    const bias = document.getElementById('hudAuctionBias');
    if (bias) bias.textContent = 'INSTITUTIONAL ACCUMULATION ▲';

    this._syncCloudModeUI();
    this._syncArchetypeUI();
  }

  _resize() {
    if (!this.canvas) return;
    const p = this.canvas.parentElement;
    if (p && p.clientWidth > 0 && p.clientHeight > 0) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = p.clientWidth;
      const targetH = p.clientHeight;

      if (this._cachedW !== targetW || this._cachedH !== targetH || this._cachedDpr !== dpr) {
        this._cachedW = targetW;
        this._cachedH = targetH;
        this._cachedDpr = dpr;
        this.canvas.width = targetW * dpr;
        this.canvas.height = targetH * dpr;
        this.canvas.style.width = targetW + 'px';
        this.canvas.style.height = targetH + 'px';
        if (this.ctx) {
          this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          this.ctx.imageSmoothingEnabled = true;
          this.ctx.imageSmoothingQuality = 'high';
        }
      }
    }
  }

  _bindControls() {
    const c = this.canvas;
    if (!c) return;

    // ResizeObserver: adatta il canvas solo su effettivo ridimensionamento DOM (zero layout thrashing)
    if (!this._resizeObserver && typeof ResizeObserver !== 'undefined' && c.parentElement) {
      this._resizeObserver = new ResizeObserver(() => {
        this._cachedW = 0;
        this._resize();
        this.requestRender();
      });
      this._resizeObserver.observe(c.parentElement);
    }
    window.addEventListener('resize', () => {
      this._cachedW = 0;
      this._resize();
      this.requestRender();
    });

    // ── JARVIS SENTINEL INTER-PROCESS MESSAGE BUS ──
    window.addEventListener('message', e => {
      if (e.data && e.data.type === 'JARVIS_SIGNAL_UPDATE') {
        this.jarvisSignals = Array.isArray(e.data.signals) ? e.data.signals : [];
        this.jarvisMarket = e.data.market || null;
        this.lastJarvisSignalTime = Date.now();
      }
    });

    c.addEventListener('contextmenu', e => e.preventDefault());

    c.addEventListener('mousedown', e => {
      const rect = c.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // Click sul banner [🗑️ Elimina Tutte le Linee] disegnato sul canvas
      if (this._clearLinesBtnRect && e.button === 0) {
        const b = this._clearLinesBtnRect;
        if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
          this.clearAnalysisLines();
          return;
        }
      }

      // Se la modalità Linea di Analisi è attiva e si clicca con il tasto sinistro
      if (this.analysisMode && e.button === 0) {
        if (!this.currentDrawingLine) {
          this.currentDrawingLine = {
            p1: { x: mx, y: my },
            p2: { x: mx, y: my }
          };
        } else {
          this.currentDrawingLine.p2 = { x: mx, y: my };
          this.analysisLines.push(this.currentDrawingLine);
          this.currentDrawingLine = null;
          const btnClear = document.getElementById('toolClearAnalysis');
          if (btnClear) btnClear.style.display = 'flex';
        }
        this.render();
        return;
      }

      this.isDragging = true;
      this.dragButton = e.button;
      this.lastMouse = { x: e.clientX, y: e.clientY };
      this.momentum = { yaw: 0, pitch: 0 };
      this.camera.animating = false;
      c.style.cursor = e.button === 2 ? 'move' : 'grabbing';
    });

    window.addEventListener('mousemove', e => {
      const rect = c.getBoundingClientRect();
      this.mousePos = { x: e.clientX - rect.left, y: e.clientY - rect.top };

      // Se il mouse passa sopra al pulsante banner [🗑️ Elimina Linee], mostra cursore pointer
      if (this._clearLinesBtnRect && !this.isDragging) {
        const b = this._clearLinesBtnRect;
        if (this.mousePos.x >= b.x && this.mousePos.x <= b.x + b.w && this.mousePos.y >= b.y && this.mousePos.y <= b.y + b.h) {
          c.style.cursor = 'pointer';
        } else {
          c.style.cursor = (this.showCrosshair || this.analysisMode) ? 'crosshair' : 'default';
        }
      }

      if (this.currentDrawingLine) {
        this.currentDrawingLine.p2 = { x: this.mousePos.x, y: this.mousePos.y };
        this.requestRender();
      } else if (this.showCrosshair) {
        this.requestRender();
      }

      if (this.isDragging) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.lastMouse = { x: e.clientX, y: e.clientY };

        if (this.dragButton === 0) {
          // Left Click: 3D Orbit Trackball fluido, istantaneo e diretto 1:1
          const rotSpeed = 0.0055;
          this.camera.yaw += dx * rotSpeed;
          this.camera.pitch = Math.max(-1.52, Math.min(1.52, this.camera.pitch + dy * rotSpeed));
          this.camera.targetYaw = this.camera.yaw;
          this.camera.targetPitch = this.camera.pitch;
          this.momentum = { yaw: 0, pitch: 0 }; // Nessuna inerzia fantasma
          this.camera.animating = false;
          if (this.viewMode !== '3d_orbit') {
            this.viewMode = '3d_orbit';
            this._syncModeTabsUI();
          }
        } else if (this.dragButton === 2) {
          // Right Click: Pan in Screen Coordinates
          this.panX += dx;
          this.panY += dy;
        }
        this.requestRender();
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.isDragging) {
        this.isDragging = false;
        this.momentum = { yaw: 0, pitch: 0 };
        this.camera.animating = false;
        c.style.cursor = (this.showCrosshair || this.analysisMode) ? 'crosshair' : 'default';
        this.requestRender();
      }
    });

    // Scorciatoie da tastiera per Crosshair e Linee di Analisi
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (this.currentDrawingLine) {
          this.currentDrawingLine = null;
          this.requestRender();
        } else if (this.analysisMode) {
          this.toggleAnalysisMode();
        } else if (this.analysisLines.length > 0) {
          this.clearAnalysisLines();
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace' || e.key === 'Del') {
        if (!e.target || (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA')) {
          this.clearAnalysisLines();
        }
      } else if (e.key === 'c' || e.key === 'C') {
        if (!e.target || (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA')) {
          this.toggleCrosshair();
        }
      }
    });

    c.addEventListener('wheel', e => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 0.90 : 1.10;
      this.camera.distance = Math.max(350, Math.min(2600, this.camera.distance * zoomFactor));
      this.camera.targetDistance = this.camera.distance;
      this.camera.animating = false;
      this.requestRender();
    }, { passive: false });

    c.addEventListener('dblclick', () => {
      this.setCameraPreset('3d_orbit');
      this.panX = 0;
      this.panY = 0;
    });

    c.addEventListener('mouseleave', () => {
      this.mousePos = null;
      this.hoveredPoint = null;
      this.requestRender();
    });
  }

  // ── RAYCAST PROXIMITY DETECTION DISABILITATA SU RICHIESTA UTENTE ──
  _updateRaycastHover() {
    this.hoveredPoint = null;
    return;
  }

  // ── REAL-TIME LIVE TICK HOOK & QUANTUM EXCITATIONS ──
  addLiveTick(price, vol = 1, side = 'buy') {
    if (!price || isNaN(price)) return;
    this.livePrice = price;
    this.lastTickTime = Date.now();
    this.lastTickSide = side;
    // Impulso radar e fase flusso aggiornati esclusivamente sui tick reali (zero spreco CPU a riposo)
    this.beaconPulse = (this.beaconPulse + 0.35) % (Math.PI * 2);
    this.timeFlowPhase = (this.timeFlowPhase + 0.04) % 1.0;

    const data = this.cloudData;
    if (data) {
      const latestSIdx = (data.lastSliceIdx !== undefined) ? data.lastSliceIdx : 0;
      const latestBracket = (data.lastBracketIdx !== undefined) ? data.lastBracketIdx : latestSIdx;
      const binStep = data.cfg.gridStep || 1.0;
      const binnedP = parseFloat((Math.round(price / binStep) * binStep).toFixed(data.cfg.digits));
      const lookupKey = `${latestSIdx}_${Math.round(binnedP / binStep)}`;

      let targetNode = (data.pointLookupMap && data.pointLookupMap.get(lookupKey))
        || data.points.find(p => p.sIdx === latestSIdx && Math.abs(p.price - binnedP) < (binStep * 0.55));

      const oldScale = getPriceYScale(data);
      if (price < (data.minPrice || price)) data.minPrice = price;
      if (price > (data.maxPrice || price)) data.maxPrice = price;
      if (price < (data.sessionLow || price)) data.sessionLow = price;
      if (price > (data.sessionHigh || price)) data.sessionHigh = price;
      data.livePrice = price;
      const newScale = getPriceYScale(data);
      if (oldScale.centerP !== newScale.centerP || oldScale.halfSpan !== newScale.halfSpan) {
        for (const point of data.points || []) point.my = priceToY(point.price, data);
        if (data.rawPoints !== data.points) {
          for (const point of data.rawPoints || []) point.my = priceToY(point.price, data);
        }
        this.manifoldMesh = buildKdeManifoldMesh(data);
      }

      const maxDaySlices = data.maxDaySlices || 48;
      const dayProgress = Math.min(1.0, Math.max(0.0, latestBracket / Math.max(1, maxDaySlices - 1)));
      const alignedMx = (dayProgress - 0.5) * 864;

      if (targetNode) {
        // Guard contro sovra-accumulo illimitato tra un refresh M30 (4s) e il successivo
        targetNode._liveAddVol = (targetNode._liveAddVol || 0) + vol;
        if (!data._isRealData || targetNode._liveAddVol <= Math.max(80, (targetNode.vol || 1) * 0.15)) {
          targetNode.vol += vol;
          targetNode.delta += (side === 'buy' ? vol : -vol);
          const deltaRatio = targetNode.delta / Math.max(1, targetNode.vol);
          targetNode.mz = Math.max(-130, Math.min(130, deltaRatio * 85));
          if (side === 'buy') targetNode.buyVol += vol;
          else targetNode.sellVol += vol;
          const bV = targetNode.buyVol || 0;
          const sV = targetNode.sellVol || 0;
          targetNode.imbRatio = bV > sV ? (bV / Math.max(1, sV)) : (sV / Math.max(1, bV));
          targetNode.isBuyDominant = targetNode.delta >= 0;
          if (targetNode.vol > (data.maxPointVol || 0)) data.maxPointVol = targetNode.vol;
        }
      } else {
        const my = priceToY(binnedP, data);
        const netDelta = (side === 'buy' ? vol : -vol);
        const zDepth = Math.max(-130, Math.min(130, (side === 'buy' ? 1 : -1) * 45));
        const inVA = (data.valPrice && data.vahPrice) ? (binnedP >= (data.valPrice - 0.0001) && binnedP <= (data.vahPrice + 0.0001)) : true;
        const newPt = {
          id: `${latestSIdx}_${binnedP}`,
          sIdx: latestSIdx,
          timeLabel: data.activeSliceLabel || 'A',
          timeStr: data.activeTimeStr || '00:00',
          sessionName: 'LIVE INTRADAY AUCTION',
          sessionColor: '#00f5c8',
          price: binnedP,
          vol: vol,
          buyVol: side === 'buy' ? vol : 0,
          sellVol: side === 'buy' ? 0 : vol,
          delta: netDelta,
          zDepth,
          imbRatio: 1.0,
          isBuyDominant: side === 'buy',
          mx: alignedMx,
          my,
          mz: zDepth,
          inVA: inVA,
          isHvn: false,
          isLvn: false,
          isVoid: false,
          isBracketVpoc: false,
          isRealTick: true
        };
        data.points.push(newPt);
        if (data.pointLookupMap) data.pointLookupMap.set(lookupKey, newPt);
      }

      // Sincronizza anche il dataset MODO 4 RAW (Tick Matrix 100%)
      if (data.rawPoints && data.rawPoints !== data.points) {
        let rawTarget = (data.rawLookupMap && data.rawLookupMap.get(lookupKey))
          || data.rawPoints.find(p => p.sIdx === latestSIdx && Math.abs(p.price - binnedP) < (binStep * 0.55));
        if (rawTarget) {
          rawTarget.vol += vol;
          rawTarget.delta += (side === 'buy' ? vol : -vol);
          rawTarget.mz = targetNode ? targetNode.mz : Math.max(-130, Math.min(130, (rawTarget.delta / Math.max(1, rawTarget.vol)) * 85));
          if (side === 'buy') rawTarget.buyVol = (rawTarget.buyVol || 0) + vol;
          else rawTarget.sellVol = (rawTarget.sellVol || 0) + vol;
          const rbV = rawTarget.buyVol || 0;
          const rsV = rawTarget.sellVol || 0;
          rawTarget.imbRatio = rbV > rsV ? (rbV / Math.max(1, rsV)) : (rsV / Math.max(1, rbV));
          rawTarget.isBuyDominant = rawTarget.delta >= 0;
        } else {
          const my = priceToY(binnedP, data);
          const netDelta = (side === 'buy' ? vol : -vol);
          const zDepth = Math.max(-130, Math.min(130, (side === 'buy' ? 1 : -1) * 45));
          const newRawPt = {
            id: `raw_${latestSIdx}_${binnedP}`,
            sIdx: latestSIdx,
            timeLabel: data.activeSliceLabel || 'A',
            timeStr: data.activeTimeStr || '00:00',
            sessionName: 'LIVE INTRADAY AUCTION',
            sessionColor: '#00f5c8',
            price: binnedP,
            vol: vol,
            buyVol: side === 'buy' ? vol : 0,
            sellVol: side === 'buy' ? 0 : vol,
            delta: netDelta,
            zDepth,
            imbRatio: 1.0,
            isBuyDominant: side === 'buy',
            mx: alignedMx,
            my,
            mz: zDepth,
            inVA: (data.valPrice && data.vahPrice) ? (binnedP >= (data.valPrice - 0.0001) && binnedP <= (data.vahPrice + 0.0001)) : true,
            isRaw: true,
            isRealTick: true
          };
          data.rawPoints.push(newRawPt);
          if (data.rawLookupMap) data.rawLookupMap.set(lookupKey, newRawPt);
        }
      }

      // Add to priceVolumeMap for back wall volume profile
      data.priceVolumeMap[binnedP] = (data.priceVolumeMap[binnedP] || 0) + vol;
      data.totalSessionVol = (data.totalSessionVol || 0) + vol;
    }

    // Allinea prezzo corrente dell'asset
    const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
    const curAsset = globalAssets[this.asset];
    if (curAsset) {
      curAsset.price = price;
    }

    this.requestRender();
  }

  requestRender() {
    this._needsRedraw = true;
  }

  _startLoop() {
    const loop = () => {
      // Pausa totale rendering quando la scheda/finestra è in background (zero spreco CPU)
      if (document.hidden) {
        requestAnimationFrame(loop);
        return;
      }

      let needsRedraw = this._needsRedraw || false;
      this._needsRedraw = false;

      // Camera slerp interpolation
      if (this.camera.animating) {
        const ease = 0.12;
        this.camera.yaw += (this.camera.targetYaw - this.camera.yaw) * ease;
        this.camera.pitch += (this.camera.targetPitch - this.camera.pitch) * ease;
        this.camera.distance += (this.camera.targetDistance - this.camera.distance) * ease;

        if (Math.abs(this.camera.targetYaw - this.camera.yaw) < 0.001 &&
            Math.abs(this.camera.targetPitch - this.camera.pitch) < 0.001 &&
            Math.abs(this.camera.targetDistance - this.camera.distance) < 0.5) {
          this.camera.animating = false;
        }
        needsRedraw = true;
      }

      // Smooth Split / Converge interpolation
      if (Math.abs(this.targetCompression - this.compressionFactor) > 0.001) {
        this.compressionFactor += (this.targetCompression - this.compressionFactor) * 0.12;
        needsRedraw = true;
      } else if (this.compressionFactor !== this.targetCompression) {
        this.compressionFactor = this.targetCompression;
        needsRedraw = true;
      }

      // Camera orientation e interazioni utente sono 100% stabili e dirette (zero ghost rotation / zero drift)
      if (needsRedraw) {
        this.render();
      }

      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ══════════════════════════════════════════════════════════════════
  // ── 5. CORE 3D MATHEMATICAL PROJECTION PIPELINE ──
  // ══════════════════════════════════════════════════════════════════
  project3D(x, y, z, W, H) {
    const cam = this.camera;
    const tx = x - cam.target.x;
    const ty = y - cam.target.y;
    const tz = z - cam.target.z;

    // 1. Yaw Rotation around Y axis
    const cosY = Math.cos(cam.yaw);
    const sinY = Math.sin(cam.yaw);
    const x1 = tx * cosY - tz * sinY;
    const z1 = tx * sinY + tz * cosY;
    const y1 = ty;

    // 2. Pitch Rotation around X axis
    const cosP = Math.cos(cam.pitch);
    const sinP = Math.sin(cam.pitch);
    const y2 = y1 * cosP - z1 * sinP;
    const z2 = y1 * sinP + z1 * cosP;
    const x2 = x1;

    // 3. Camera Depth Translation
    const zc = z2 + cam.distance;
    if (zc <= 50) return { visible: false };

    // 4. Perspective Projection
    const fovFactor = (H * 1.15) / (2 * Math.tan(cam.fov / 2));
    const scale = (fovFactor / zc) * (this.zoomScale || 1.0);
    const sx = W / 2 + x2 * scale + this.panX;
    const sy = H / 2 - y2 * scale + this.panY;

    return {
      visible: true,
      sx,
      sy,
      scale,
      depth: zc
    };
  }

  // ══════════════════════════════════════════════════════════════════
  // ── 6. MASTER RENDER DISPATCHER ──
  // ══════════════════════════════════════════════════════════════════
  render() {
    if (!this.canvas || !this.ctx) return;
    if (!this._cachedW || !this._cachedH) {
      this._resize();
    }
    const { ctx, canvas } = this;
    const W = canvas.clientWidth || (canvas.width / (window.devicePixelRatio || 1));
    const H = canvas.clientHeight || (canvas.height / (window.devicePixelRatio || 1));
    if (W < 40 || H < 40) return;

    ctx.clearRect(0, 0, W, H);

    // Deep Obsidian / Quantum Space Backdrop from Theme (cached per viewport & theme)
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    const bgColors = th.bgGradient || ['#0b121e', '#05080f', '#020306'];
    const bgKey = `${W}_${H}_${bgColors[0]}_${bgColors[1]}_${bgColors[2]}`;
    if (this._cachedBgKey !== bgKey || !this._cachedBgGrad) {
      const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, Math.max(W, H) * 0.85);
      bgGrad.addColorStop(0.0, bgColors[0] || '#0b121e');
      bgGrad.addColorStop(0.55, bgColors[1] || '#05080f');
      bgGrad.addColorStop(1.0, bgColors[2] || '#020306');
      this._cachedBgGrad = bgGrad;
      this._cachedBgKey = bgKey;
    }
    ctx.fillStyle = this._cachedBgGrad;
    ctx.fillRect(0, 0, W, H);

    const data = this.cloudData;
    if (!data) return;

    // ── A. 3D BOUNDING CAGE & SPATIAL COORDINATE WALLS ──
    if (this.showBoundingCage) {
      this._render3DBoundingCage(W, H);
    }

    // ── B. 3D TOPOLOGICAL KDE GAUSSIAN MANIFOLD SURFACE ──
    if (this.showManifold && this.manifoldMesh) {
      this._renderKdeManifold(W, H);
    }

    // ── B2. 3D TOPOLOGICAL ISO-HULL ENVELOPE (ARCHETYPE 3D BLUEPRINT) ──
    if (this.showIsoHull !== false) {
      this._renderTopologicalIsoHull(W, H, data);
    }

    // ── C. 3D ORDER FLOW TRAJECTORY STREAMLINES ──
    if (this.showStreamlines && data.trajectory) {
      this._renderStreamlines(W, H, data.trajectory);
    }

    // ── D. 3D FAIR VALUE AREA PLANES (VAH / VAL 70%) ──
    if (this.showValueAreaPlanes) {
      this._renderValueAreaPlanes(W, H, data);
    }

    // ── E. 3D GOLDEN POC LASER BEAM & TRAVELING PHOTON RING ──
    if (this.showGoldenPoc) {
      this._render3DGoldenPocBeam(W, H, data);
    }

    // ── F. 5D QUANTUM POINT CLOUD (DEPTH SORTED PARTICLES) ──
    this._renderPointCloudParticles(W, H, data);

    // ── G. LIVE EXCITED SPARK BURSTS ──
    this._renderLiveExcitations(W, H);

    // ── G2. LIVE PRICE CRISTALLINE LASER & PULSING PRICE BEACON ──
    if (this.showLivePriceLine || this.showPriceBeacon) {
      this._renderLivePriceLaserAndBeacon(W, H, data);
    }

    // ── H. INTERACTIVE ANALYSIS DRAWING & MEASUREMENT SYSTEM ──
    if (this.analysisLines.length > 0 || this.currentDrawingLine) {
      this._renderAnalysisLines(W, H);
    }

    // ── H2. DYNAMIC CROSSHAIR & MULTI-DIMENSIONAL COORDINATE SYSTEM ──
    if (this.showCrosshair && this.mousePos) {
      this._renderCrosshair(W, H);
    }

    // ── I. 3D WATERMARK & ORIENTATION GIZMO ──
    this._renderOrientationGizmo(W, H);
  }

  // ── A. 3D BOUNDING CAGE & FLOATING COORDINATE GRIDS (00:00 MIDNIGHT TO 23:00 NEW YORK CLOSE) ──
  _render3DBoundingCage(W, H) {
    const { ctx } = this;
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    const data = this.cloudData || {};
    const cfg = data.cfg || {};
    const minX = -450, maxX = 450;
    const minZ = -150, maxZ = 150;

    // Calibrazione dinamica precisa ai Massimi e Minimi Reali di Sessione MT5 (Solo Sessione Odierna)
    const sObj = (window.ASSETS && window.ASSETS['USTEC'] && window.ASSETS['USTEC'].sessions) ? window.ASSETS['USTEC'].sessions[0] : null;
    let sessionLow = (sObj && typeof sObj.low === 'number' && sObj.low > 0) ? sObj.low : ((typeof data.sessionLow === 'number' && Number.isFinite(data.sessionLow)) ? data.sessionLow : (data.minPrice || 26957.6));
    let sessionHigh = (sObj && typeof sObj.high === 'number' && sObj.high > 0) ? sObj.high : ((typeof data.sessionHigh === 'number' && Number.isFinite(data.sessionHigh)) ? data.sessionHigh : (data.maxPrice || 27753.0));
    if (typeof data.minPrice === 'number' && data.minPrice < sessionLow) sessionLow = data.minPrice;
    if (typeof data.maxPrice === 'number' && data.maxPrice > sessionHigh) sessionHigh = data.maxPrice;
    if (typeof this.livePrice === 'number' && this.livePrice > 0) {
      if (this.livePrice < sessionLow) sessionLow = this.livePrice;
      if (this.livePrice > sessionHigh) sessionHigh = this.livePrice;
    }
    const floorY = priceToY(sessionLow, data) - 16;
    const ceilY = priceToY(sessionHigh, data) + 16;
    const minY = Math.min(-240, floorY);
    const maxY = Math.max(240, ceilY);

    ctx.save();

    // 1. Session Floor & Ceiling Zones (Translucent Illuminated Mats across the 4 Sessions)
    const sessionZones = [
      { name: 'ASIA / PACIFIC', time: '00:00 - 07:30', brackets: 'A-P', x1: -450, x2: -134, color: 'rgba(56, 189, 248, 0.035)', stroke: 'rgba(56, 189, 248, 0.22)', textCol: '#38bdf8' },
      { name: 'EUROPE / LONDON', time: '08:00 - 14:00', brackets: 'Q-AC', x1: -134, x2: 115, color: 'rgba(168, 85, 247, 0.035)', stroke: 'rgba(168, 85, 247, 0.22)', textCol: '#c084fc' },
      { name: 'US / NEW YORK OPEN', time: '14:30 - 20:30', brackets: 'AD-AP', x1: 115, x2: 365, color: 'rgba(0, 245, 200, 0.045)', stroke: 'rgba(0, 245, 200, 0.28)', textCol: '#00f5c8' },
      { name: 'NY CLOSE / CME SETTLE', time: '21:00 - 23:00', brackets: 'AQ-AT', x1: 365, x2: 450, color: 'rgba(255, 215, 0, 0.035)', stroke: 'rgba(255, 215, 0, 0.22)', textCol: '#ffd700' }
    ];

    sessionZones.forEach(zone => {
      // Floor illuminated chamber mat
      const pF1 = this.project3D(zone.x1, minY, minZ, W, H);
      const pF2 = this.project3D(zone.x2, minY, minZ, W, H);
      const pF3 = this.project3D(zone.x2, minY, maxZ, W, H);
      const pF4 = this.project3D(zone.x1, minY, maxZ, W, H);

      if (pF1.visible && pF2.visible && pF3.visible && pF4.visible) {
        ctx.fillStyle = zone.color;
        ctx.beginPath();
        ctx.moveTo(pF1.sx, pF1.sy);
        ctx.lineTo(pF2.sx, pF2.sy);
        ctx.lineTo(pF3.sx, pF3.sy);
        ctx.lineTo(pF4.sx, pF4.sy);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = zone.stroke;
        ctx.lineWidth = 0.6;
        ctx.stroke();

        // Sottile watermark di sessione sul pavimento (pulito, limpido, non invasivo)
        const midX = (zone.x1 + zone.x2) / 2;
        const pLabel = this.project3D(midX, minY, maxZ - 10, W, H);
        if (pLabel.visible) {
          ctx.fillStyle = zone.textCol;
          ctx.globalAlpha = 0.35;
          ctx.font = '600 7.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(zone.name.split('/')[0].trim(), pLabel.sx, pLabel.sy);
          ctx.globalAlpha = 1.0;
        }
      }
    });

    // 2. Base Floor Grid Lines (Time X vs Delta Z on ground plane)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 0.5;

    for (let x = minX; x <= maxX; x += 90) {
      const p1 = this.project3D(x, minY, minZ, W, H);
      const p2 = this.project3D(x, minY, maxZ, W, H);
      if (p1.visible && p2.visible) {
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
    }
    for (let z = minZ; z <= maxZ; z += 60) {
      const p1 = this.project3D(minX, minY, z, W, H);
      const p2 = this.project3D(maxX, minY, z, W, H);
      if (p1.visible && p2.visible) {
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
    }

    // 3. Vertical Illuminated Chamber Portals across Sessions (Eleganti linee laser verticali senza scritte invasive)
    const dividers = [
      { x: -134, stroke: 'rgba(168, 85, 247, 0.28)' },
      { x: 115,  stroke: 'rgba(0, 245, 200, 0.32)' },
      { x: 365,  stroke: 'rgba(255, 215, 0, 0.28)' }
    ];

    dividers.forEach(div => {
      const pF1 = this.project3D(div.x, minY, minZ, W, H);
      const pF2 = this.project3D(div.x, minY, maxZ, W, H);
      const pT2 = this.project3D(div.x, maxY, maxZ, W, H);
      const pT1 = this.project3D(div.x, maxY, minZ, W, H);

      if (pF1.visible && pF2.visible && pT2.visible && pT1.visible) {
        ctx.strokeStyle = div.stroke;
        ctx.lineWidth = 0.8;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(pF1.sx, pF1.sy);
        ctx.lineTo(pF2.sx, pF2.sy);
        ctx.lineTo(pT2.sx, pT2.sy);
        ctx.lineTo(pT1.sx, pT1.sy);
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    // 4. Timeline Key Session Ticks (High-Contrast Glass Badges sul binario frontale)
    const timeTicks = [
      { x: -450, t: '00:00 ASIA', color: '#38bdf8' },
      { x: -134, t: '08:00 LDN', color: '#c084fc' },
      { x: 115,  t: '14:30 NY',  color: '#00f5c8' },
      { x: 365,  t: '21:00 CME', color: '#ffd700' },
      { x: 450,  t: '23:00 CLS', color: '#f59e0b' }
    ];

    timeTicks.forEach(tk => {
      const ptTick = this.project3D(tk.x, minY, maxZ, W, H);
      if (ptTick.visible) {
        ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
        const txt = tk.t;
        const tw = ctx.measureText(txt).width;
        const pw = tw + 12;
        const ph = 16;
        const px = ptTick.sx - pw / 2;
        const py = ptTick.sy + 5;

        // Glass backing pill
        ctx.fillStyle = 'rgba(6, 12, 22, 0.90)';
        ctx.strokeStyle = tk.color;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 4);
        else ctx.rect(px, py, pw, ph);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(txt, ptTick.sx, py + 11.5);

        // Tick needle
        ctx.strokeStyle = tk.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ptTick.sx, ptTick.sy);
        ctx.lineTo(ptTick.sx, ptTick.sy + 4.5);
        ctx.stroke();
      }
    });

    // Z-Axis Depth Tags (Sottili indicatori di profondità Delta sul bordo sinistro)
    const zTags = [
      { z: 140,  t: '+Δ ASK', col: '#00f5c8' },
      { z: -140, t: '-Δ BID', col: '#ff2d78' }
    ];
    zTags.forEach(zt => {
      const pZ = this.project3D(minX - 10, minY, zt.z, W, H);
      if (pZ.visible) {
        ctx.fillStyle = zt.col;
        ctx.globalAlpha = 0.75;
        ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(zt.t, pZ.sx, pZ.sy + 2);
        ctx.globalAlpha = 1.0;
      }
    });

    // 5. Back Wall Grid (Time X vs Price Y) with High-Contrast Glass Price Tags
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 0.6;
    ctx.setLineDash([2, 5]);
    // cfg already defined above
    for (let y = minY; y <= maxY; y += 65) {
      const p1 = this.project3D(minX, y, minZ, W, H);
      const p2 = this.project3D(maxX, y, minZ, W, H);
      if (p1.visible && p2.visible) {
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();

        const normP = yToPrice(y, this.cloudData);
        const pStr = `$${normP.toFixed(cfg.digits)}`;

        // High-contrast Price Pill on Right Pillar
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        const tw = ctx.measureText(pStr).width;
        const pw = tw + 8;
        const ph = 14;
        const px = p2.sx + 6;
        const py = p2.sy - ph / 2;

        ctx.fillStyle = 'rgba(6, 12, 22, 0.88)';
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 3);
        else ctx.rect(px, py, pw, ph);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.textAlign = 'left';
        ctx.fillText(pStr, px + 4, py + 10);
      }
    }
    ctx.setLineDash([]);


    // 6. Axis Bounding Corner Pillars & Extreme Boundary HUD
    const corners = [
      [minX, minY, minZ, minX, maxY, minZ],
      [maxX, minY, minZ, maxX, maxY, minZ],
      [minX, minY, maxZ, minX, maxY, maxZ],
      [maxX, minY, maxZ, maxX, maxY, maxZ]
    ];
    ctx.strokeStyle = th.cageAccent || 'rgba(0, 245, 200, 0.25)';
    ctx.setLineDash([4, 4]);
    corners.forEach(c => {
      const p1 = this.project3D(c[0], c[1], c[2], W, H);
      const p2 = this.project3D(c[3], c[4], c[5], W, H);
      if (p1.visible && p2.visible) {
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
    });
    ctx.setLineDash([]);

    // 7. Cartellini Istituzionali Estremi: SESSION HIGH & SESSION LOW sul perimetro
    const pCeil = this.project3D(maxX, maxY, minZ, W, H);
    if (pCeil.visible) {
      const ceilText = `▲ SESSION HIGH $${sessionHigh.toFixed(cfg.digits || 2)}`;
      ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
      const ctw = ctx.measureText(ceilText).width + 12;
      ctx.fillStyle = 'rgba(6, 12, 22, 0.90)';
      ctx.strokeStyle = '#00f5c8';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(pCeil.sx + 6, pCeil.sy - 8, ctw, 16, 3);
      else ctx.rect(pCeil.sx + 6, pCeil.sy - 8, ctw, 16);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#00f5c8';
      ctx.textAlign = 'left';
      ctx.fillText(ceilText, pCeil.sx + 12, pCeil.sy + 3.5);
    }

    const pFloor = this.project3D(maxX, minY, minZ, W, H);
    if (pFloor.visible) {
      const floorText = `▼ SESSION LOW $${sessionLow.toFixed(cfg.digits || 2)}`;
      ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
      const ftw = ctx.measureText(floorText).width + 12;
      ctx.fillStyle = 'rgba(6, 12, 22, 0.90)';
      ctx.strokeStyle = '#ff007f';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(pFloor.sx + 6, pFloor.sy - 8, ftw, 16, 3);
      else ctx.rect(pFloor.sx + 6, pFloor.sy - 8, ftw, 16);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff007f';
      ctx.textAlign = 'left';
      ctx.fillText(floorText, pFloor.sx + 12, pFloor.sy + 3.5);
    }

    ctx.restore();
  }

  // ── B. 3D TOPOLOGICAL KDE GAUSSIAN MANIFOLD ──
  _renderKdeManifold(W, H) {
    const { ctx } = this;
    const mesh = this.manifoldMesh;
    if (!mesh) return;

    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    const comp = this.compressionFactor || 0.0;
    const compX = 1 - comp;

    ctx.save();
    ctx.lineWidth = 0.65;

    // Render wireframe mesh connecting Gaussian density vertices
    for (let i = 0; i < mesh.meshFaces.length; i += 2) {
      const face = mesh.meshFaces[i];
      if (face.avgD < 0.28) continue; // Skip empty air

      const p0 = this.project3D(face.corners[0].x * compX, face.corners[0].y, face.corners[0].z, W, H);
      const p1 = this.project3D(face.corners[1].x * compX, face.corners[1].y, face.corners[1].z, W, H);
      const p2 = this.project3D(face.corners[2].x * compX, face.corners[2].y, face.corners[2].z, W, H);
      const p3 = this.project3D(face.corners[3].x * compX, face.corners[3].y, face.corners[3].z, W, H);

      if (p0.visible && p1.visible && p2.visible && p3.visible) {
        // Cristallina, eterea e non impastata
        const alpha = Math.min(0.18, face.avgD * 0.045);
        ctx.strokeStyle = th.manifoldWire || `rgba(0, 245, 200, ${alpha * 1.5})`;
        ctx.fillStyle = th.manifoldFill || `rgba(0, 245, 200, ${alpha * 0.4})`;

        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.lineTo(p3.sx, p3.sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // ── B2. 3D TOPOLOGICAL ISO-HULL ENVELOPE (ARCHETYPE 3D BLUEPRINT) ──
  _renderTopologicalIsoHull(W, H, data) {
    if (!this.showIsoHull || !data.pocPrice || !data.vahPrice || !data.valPrice) return;
    const { ctx } = this;
    const arch = this.activeArchetype || data.activeArchetype || 'ellipsoid';
    const comp = this.compressionFactor || 0.0;
    const compX = 1 - comp;
    const pocY = priceToY(data.pocPrice, data);
    const vahY = priceToY(data.vahPrice, data);
    const valY = priceToY(data.valPrice, data);

    ctx.save();

    switch (arch) {
      case 'ellipsoid': {
        // 🪐 ELLISSOIDE: 3D Wireframe Spheroid Enclosing Value Area (Equator + Latitudes + Longitudes)
        const radiusX = 360 * compX;
        const radiusY = Math.max(35, Math.abs(vahY - valY) * 0.58);
        const radiusZ = 45;
        const centerY = (vahY + valY) / 2;

        ctx.lineWidth = 0.85;

        // Anelli di latitudine (Horizontal slices in X, Z a diversi livelli di Y)
        const lats = [-0.65, 0.0, 0.65];
        lats.forEach(latNorm => {
          const y = centerY + latNorm * radiusY;
          const rScale = Math.sqrt(Math.max(0, 1.0 - latNorm * latNorm));
          const rx = radiusX * rScale;
          const rz = radiusZ * rScale;
          const pts = [];

          for (let a = 0; a <= Math.PI * 2 + 0.1; a += Math.PI / 16) {
            const x = Math.cos(a) * rx;
            const z = Math.sin(a) * rz;
            const p = this.project3D(x, y, z, W, H);
            if (p.visible) pts.push(p);
          }

          if (pts.length > 2) {
            ctx.strokeStyle = latNorm === 0 ? 'rgba(255, 215, 0, 0.35)' : 'rgba(0, 245, 200, 0.18)';
            ctx.beginPath();
            ctx.moveTo(pts[0].sx, pts[0].sy);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
            ctx.stroke();
          }
        });

        // Meridiani di longitudine (Vertical ellipses in X, Y ad angoli di Z)
        const lons = [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4];
        lons.forEach(lon => {
          const pts = [];
          for (let a = 0; a <= Math.PI * 2 + 0.1; a += Math.PI / 16) {
            const latCos = Math.cos(a);
            const latSin = Math.sin(a);
            const x = latCos * Math.cos(lon) * radiusX;
            const z = latCos * Math.sin(lon) * radiusZ;
            const y = centerY + latSin * radiusY;
            const p = this.project3D(x, y, z, W, H);
            if (p.visible) pts.push(p);
          }
          if (pts.length > 2) {
            ctx.strokeStyle = 'rgba(0, 245, 200, 0.12)';
            ctx.beginPath();
            ctx.moveTo(pts[0].sx, pts[0].sy);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
            ctx.stroke();
          }
        });
        break;
      }

      case 'ribbon': {
        // 🌪️ NASTRO ELICOIDALE: Twin 3D Spiral Rails & Hydrodynamic Cross-Rungs
        const traj = data.trajectory || [];
        if (traj.length < 3) break;

        const railA = [];
        const railB = [];
        const tubeRadius = Math.max(25, Math.abs(vahY - valY) * 0.28);

        for (let i = 0; i < traj.length; i++) {
          const node = traj[i];
          const theta = i * 0.52;
          const py = (node.price !== undefined) ? priceToY(node.price, data) : node.my;
          const pz = node.mz || 0;
          const px = node.mx * compX;

          const yA = py + Math.cos(theta) * tubeRadius;
          const zA = pz + Math.sin(theta) * 45;
          const pA = this.project3D(px, yA, zA, W, H);
          if (pA.visible) railA.push(pA);

          const yB = py - Math.cos(theta) * tubeRadius;
          const zB = pz - Math.sin(theta) * 45;
          const pB = this.project3D(px, yB, zB, W, H);
          if (pB.visible) railB.push(pB);

          // Translucent Cross-Rung every 3 brackets
          if (i % 3 === 0 && pA.visible && pB.visible) {
            ctx.strokeStyle = 'rgba(0, 245, 200, 0.18)';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(pA.sx, pA.sy);
            ctx.lineTo(pB.sx, pB.sy);
            ctx.stroke();
          }
        }

        // Draw Spiral Rails con polarità direzionale reale (ciano bullish, magenta bearish)
        const isBearRibbon = !!(window.VOLUMATH && window.VOLUMATH.trendDirection === 'RIBASSISTA') ||
          (traj.length >= 2 && traj[traj.length - 1].price < traj[0].price);
        [railA, railB].forEach((rail, rIdx) => {
          if (rail.length > 2) {
            ctx.strokeStyle = isBearRibbon
              ? (rIdx === 0 ? 'rgba(255, 0, 127, 0.45)' : 'rgba(255, 140, 0, 0.35)')
              : (rIdx === 0 ? 'rgba(0, 245, 200, 0.45)' : 'rgba(56, 189, 248, 0.35)');
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(rail[0].sx, rail[0].sy);
            for (let i = 1; i < rail.length; i++) ctx.lineTo(rail[i].sx, rail[i].sy);
            ctx.stroke();
          }
        });
        break;
      }

      case 'hourglass': {
        // ⏳ CLESSIDRA: Due lobi volumetrici con giunto a iperboloide (Vacuum Bridge)
        const upperP = (typeof data.vahPrice === 'number') ? data.vahPrice : (data.pocPrice + 60);
        const lowerP = (typeof data.valPrice === 'number' && typeof data.minPrice === 'number') ? (data.valPrice + data.minPrice) / 2 : (data.pocPrice - 60);
        const pLo = Math.min(upperP, lowerP);
        const pHi = Math.max(upperP, lowerP, pLo + (data.cfg.gridStep || 1.0) * 6);
        const yLo = priceToY(pLo, data);
        const yHi = priceToY(pHi, data);
        const yMinB = Math.min(yLo, yHi);
        const yMaxB = Math.max(yLo, yHi);
        const ySpan = Math.max(20, yMaxB - yMinB);
        const yNeck = Math.max(yMinB + ySpan * 0.25, Math.min(yMaxB - ySpan * 0.25, pocY));

        ctx.lineWidth = 0.85;

        const drawLobeRing = (cy, radX, radZ, stroke) => {
          const pts = [];
          for (let a = 0; a <= Math.PI * 2 + 0.1; a += Math.PI / 16) {
            const x = Math.cos(a) * radX * compX;
            const z = Math.sin(a) * radZ;
            const p = this.project3D(x, cy, z, W, H);
            if (p.visible) pts.push(p);
          }
          if (pts.length > 2) {
            ctx.strokeStyle = stroke;
            ctx.beginPath();
            ctx.moveTo(pts[0].sx, pts[0].sy);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
            ctx.stroke();
          }
        };

        // Lobi densi
        drawLobeRing(yLo, 260, 48, 'rgba(192, 132, 252, 0.35)');
        drawLobeRing(yHi, 260, 48, 'rgba(192, 132, 252, 0.35)');

        // Collo iperbolico stretto del Vacuum (raggio ridotto a 18%)
        drawLobeRing(yNeck, 48, 12, 'rgba(255, 255, 255, 0.45)');

        // Generatrici laterali a iperbole che connettono i due lobi
        const angles = [-Math.PI * 0.75, -Math.PI * 0.25, Math.PI * 0.25, Math.PI * 0.75];
        angles.forEach(ang => {
          const p1 = this.project3D(Math.cos(ang) * 260 * compX, yLo, Math.sin(ang) * 48, W, H);
          const pMid = this.project3D(Math.cos(ang) * 48 * compX, yNeck, Math.sin(ang) * 12, W, H);
          const p2 = this.project3D(Math.cos(ang) * 260 * compX, yHi, Math.sin(ang) * 48, W, H);
          if (p1.visible && pMid.visible && p2.visible) {
            ctx.strokeStyle = 'rgba(192, 132, 252, 0.22)';
            ctx.beginPath();
            ctx.moveTo(p1.sx, p1.sy);
            ctx.quadraticCurveTo(pMid.sx, pMid.sy, p2.sx, p2.sy);
            ctx.stroke();
          }
        });
        break;
      }

      case 'funnel': {
        // 🧲 IMBUTO: Tromba/Cono di Assorbimento con piastra Iceberg compressa
        // Polarità autorevole da classificatore topologico engine.js / server.js
        const hasFunnelDir = !!(window.VOLUMATH && window.VOLUMATH.funnelDirection);
        const isBullish = hasFunnelDir
          ? (window.VOLUMATH.funnelDirection === 'RIALZISTA')
          : ((data.extremeTrap && (data.extremeTrap.includes('BOT') || data.extremeTrap.includes('DN'))) ||
             (typeof data.pocPrice === 'number' && typeof data.minPrice === 'number' && typeof data.maxPrice === 'number' && data.pocPrice < (data.minPrice + data.maxPrice) * 0.48));

        let apexY, basePlateY;
        let apexRadiusX = 65, apexRadiusZ = 18;
        let baseRadiusX = 340, baseRadiusZ = 68;
        const padUnit = Math.max(data.cfg.gridStep || 1.0, (data.maxPrice - data.minPrice) * 0.04);
        const lowAnchor = (typeof data.valPrice === 'number' && data.valPrice > data.minPrice)
          ? Math.min(data.valPrice, data.minPrice + (data.maxPrice - data.minPrice) * 0.22)
          : (data.minPrice + padUnit);
        const highAnchor = (typeof data.vahPrice === 'number' && data.vahPrice < data.maxPrice)
          ? Math.max(data.vahPrice, data.maxPrice - (data.maxPrice - data.minPrice) * 0.22)
          : (data.maxPrice - padUnit);

        if (isBullish) {
          // Imbuto Rialzista: campana ancorata alla zona reale di assorbimento bassa, vertice verso VAH/POC
          basePlateY = priceToY(lowAnchor, data);
          apexY = priceToY(highAnchor, data);
        } else {
          // Imbuto Ribassista: campana ancorata alla zona reale di assorbimento alta, vertice verso VAL/POC
          basePlateY = priceToY(highAnchor, data);
          apexY = priceToY(lowAnchor, data);
        }

        ctx.lineWidth = 0.9;

        const drawDisc = (cy, radX, radZ, stroke, fill) => {
          const pts = [];
          for (let a = 0; a <= Math.PI * 2 + 0.1; a += Math.PI / 16) {
            const x = Math.cos(a) * radX * compX;
            const z = Math.sin(a) * radZ;
            const p = this.project3D(x, cy, z, W, H);
            if (p.visible) pts.push(p);
          }
          if (pts.length > 2) {
            ctx.strokeStyle = stroke;
            if (fill) {
              ctx.fillStyle = fill;
              ctx.beginPath();
              ctx.moveTo(pts[0].sx, pts[0].sy);
              for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
              ctx.closePath();
              ctx.fill();
            }
            ctx.beginPath();
            ctx.moveTo(pts[0].sx, pts[0].sy);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
            ctx.stroke();
          }
        };

        const themeCol = isBullish ? 'rgba(0, 245, 200, ' : 'rgba(255, 0, 127, ';

        // 1. Piastra Iceberg larga di assorbimento
        drawDisc(basePlateY, baseRadiusX, baseRadiusZ, themeCol + '0.50)', themeCol + '0.08)');
        // 2. Vertice del cono (direzione dello squeeze)
        drawDisc(apexY, apexRadiusX, apexRadiusZ, themeCol + '0.80)', themeCol + '0.15)');

        // 3. Generatrici tridimensionali del cono
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
          const pBase = this.project3D(Math.cos(a) * baseRadiusX * compX, basePlateY, Math.sin(a) * baseRadiusZ, W, H);
          const pApex = this.project3D(Math.cos(a) * apexRadiusX * compX, apexY, Math.sin(a) * apexRadiusZ, W, H);
          if (pBase.visible && pApex.visible) {
            ctx.strokeStyle = themeCol + '0.25)';
            ctx.beginPath();
            ctx.moveTo(pBase.sx, pBase.sy);
            ctx.lineTo(pApex.sx, pApex.sy);
            ctx.stroke();
          }
        }
        break;
      }

      case 'trilobe': {
        // 🔱 TRILOBO MULTI-DISTRIBUZIONE: 3 Lobi Volumetrici (dai picchi reali se disponibili) e 2 Vacuum Bridges
        const yTop = (data.trilobeNodes && data.trilobeNodes.top) ? priceToY(data.trilobeNodes.top, data) : vahY;
        const yMid = (data.trilobeNodes && data.trilobeNodes.mid) ? priceToY(data.trilobeNodes.mid, data) : pocY;
        const yBot = (data.trilobeNodes && data.trilobeNodes.bot) ? priceToY(data.trilobeNodes.bot, data) : valY;
        const radX = 260 * compX;
        const radZ = 40;

        ctx.lineWidth = 0.9;
        const lobes = [
          { y: yTop, col: 'rgba(0, 245, 200, 0.32)' },
          { y: yMid, col: 'rgba(255, 215, 0, 0.40)' },
          { y: yBot, col: 'rgba(56, 189, 248, 0.32)' }
        ];

        // Disegna i 3 anelli dei lobi
        lobes.forEach(lb => {
          const pts = [];
          for (let a = 0; a <= Math.PI * 2 + 0.1; a += Math.PI / 12) {
            const px = Math.cos(a) * radX;
            const pz = Math.sin(a) * radZ;
            const p = this.project3D(px, lb.y, pz, W, H);
            if (p.visible) pts.push(p);
          }
          if (pts.length > 2) {
            ctx.strokeStyle = lb.col;
            ctx.beginPath();
            ctx.moveTo(pts[0].sx, pts[0].sy);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
            ctx.stroke();
          }
        });

        // Montanti verticali / Ponti di vuoto (Vacuum Bridges) che connettono i 3 lobi
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
        ctx.lineWidth = 0.7;
        ctx.setLineDash([3, 4]);
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
          const px = Math.cos(a) * radX * 0.9;
          const pz = Math.sin(a) * radZ * 0.9;
          const pT = this.project3D(px, yTop, pz, W, H);
          const pM = this.project3D(px, yMid, pz, W, H);
          const pB = this.project3D(px, yBot, pz, W, H);
          if (pT.visible && pM.visible && pB.visible) {
            ctx.beginPath();
            ctx.moveTo(pT.sx, pT.sy);
            ctx.lineTo(pM.sx, pM.sy);
            ctx.lineTo(pB.sx, pB.sy);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
        break;
      }

      case 'diamond': {
        // 💠 DIAMANTE NEUTRAL-EXTREME: Ottaedro a Rombo 3D con Baricentro POC
        const centerY = pocY;
        const apexDelta = Math.max(45, Math.abs(vahY - valY) * 0.90);
        const apexTopY = centerY + apexDelta;
        const apexBotY = centerY - apexDelta;
        const radX = 300 * compX;
        const radZ = 50;

        ctx.lineWidth = 1.0;
        const eqPts = [];
        // Anello equatoriale a rombo
        for (let a = 0; a <= Math.PI * 2 + 0.1; a += Math.PI / 8) {
          const px = Math.cos(a) * radX;
          const pz = Math.sin(a) * radZ;
          const p = this.project3D(px, centerY, pz, W, H);
          if (p.visible) eqPts.push(p);
        }

        if (eqPts.length > 2) {
          ctx.strokeStyle = 'rgba(125, 249, 255, 0.38)';
          ctx.beginPath();
          ctx.moveTo(eqPts[0].sx, eqPts[0].sy);
          for (let i = 1; i < eqPts.length; i++) ctx.lineTo(eqPts[i].sx, eqPts[i].sy);
          ctx.stroke();
        }

        // Costole verso i vertici superiore e inferiore (Apex)
        const pTop = this.project3D(0, apexTopY, 0, W, H);
        const pBot = this.project3D(0, apexBotY, 0, W, H);

        if (pTop.visible && pBot.visible) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = 0.8;
          for (let i = 0; i < eqPts.length; i += 2) {
            const ep = eqPts[i];
            ctx.beginPath();
            ctx.moveTo(pTop.sx, pTop.sy);
            ctx.lineTo(ep.sx, ep.sy);
            ctx.lineTo(pBot.sx, pBot.sy);
            ctx.stroke();
          }
        }
        break;
      }

      case 'nebula': {
        // 🌌 NEBULOSA: Ragnatela frattale tra micro-cluster
        const traj = data.trajectory || [];
        if (traj.length < 5) break;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 0.6;
        for (let i = 0; i < traj.length - 2; i += 3) {
          const n1 = traj[i];
          const n2 = traj[i + 2];
          const p1 = this.project3D(n1.mx * compX, priceToY(n1.price, data), n1.mz, W, H);
          const p2 = this.project3D(n2.mx * compX, priceToY(n2.price, data), n2.mz, W, H);
          if (p1.visible && p2.visible) {
            ctx.beginPath();
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(p2.sx, p2.sy);
            ctx.stroke();
          }
        }
        break;
      }
    }

    ctx.restore();
  }

  // ── B3. 3D QUANTUM SYNAPTIC FILAMENTS (RETE DI LIQUIDITÀ TRA NODI HVN) ──
  _renderSynapticFilaments(ctx, projected) {
    if (!this.showSynapticFilaments || !projected || projected.length < 6) return;
    
    const hvnNodes = [];
    for (let i = 0; i < projected.length; i++) {
      const it = projected[i];
      if (it.visible && it.data && (it.data.isVpoc || it.data.isBracketVpoc || it.data.isHvn)) {
        hvnNodes.push(it);
        if (hvnNodes.length >= 35) break;
      }
    }

    if (hvnNodes.length < 3) return;

    ctx.save();
    for (let i = 0; i < hvnNodes.length; i++) {
      const a = hvnNodes[i];
      for (let j = i + 1; j < hvnNodes.length; j++) {
        const b = hvnNodes[j];
        const dx = a.sx - b.sx;
        const dy = a.sy - b.sy;
        const distSq = dx * dx + dy * dy;

        if (distSq > 900 && distSq < 14400) { // 30px .. 120px
          const dist = Math.sqrt(distSq);
          const alpha = (1.0 - (dist / 120)) * 0.16;
          const isGold = (a.data.isVpoc || b.data.isVpoc);
          ctx.strokeStyle = isGold ? `rgba(255, 215, 0, ${alpha * 1.5})` : `rgba(0, 245, 200, ${alpha})`;
          ctx.lineWidth = (isGold ? 0.9 : 0.6) * Math.min(a.scale, b.scale);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // ── C. 3D ORDER FLOW TRAJECTORY STREAMLINES (HYDRODYNAMIC FLOW DA SINISTRA A DESTRA) ──
  _renderStreamlines(W, H, trajectory) {
    const { ctx } = this;
    if (trajectory.length < 2) return;

    const comp = this.compressionFactor || 0.0;
    const compX = 1 - comp;

    ctx.save();

    // 1. Base Ribbon Line (Chronological Spine 00:00 -> 23:00)
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.20)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    let started = false;
    const projectedNodes = [];

    for (let i = 0; i < trajectory.length; i++) {
      const node = trajectory[i];
      const py = (node.price !== undefined) ? priceToY(node.price, this.cloudData) : node.my;
      const pz = Math.max(-130, Math.min(130, node.mz));
      const p = this.project3D(node.mx * compX, py, pz, W, H);
      if (p.visible) {
        projectedNodes.push({ sx: p.sx, sy: p.sy, scale: p.scale, node });
        if (!started) {
          ctx.moveTo(p.sx, p.sy);
          started = true;
        } else {
          ctx.lineTo(p.sx, p.sy);
        }
      }
    }
    ctx.stroke();

    // 2. Continuous Traveling Photon Energy Pulses (Scorrimento da Sinistra a Destra)
    if (projectedNodes.length > 1) {
      ctx.setLineDash([10, 18]);
      ctx.lineDashOffset = -((this.timeFlowPhase || 0) * 22);
      ctx.strokeStyle = '#00f5c8';
      ctx.lineWidth = 1.6;
      ctx.shadowColor = '#00f5c8';
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.moveTo(projectedNodes[0].sx, projectedNodes[0].sy);
      for (let i = 1; i < projectedNodes.length; i++) {
        ctx.lineTo(projectedNodes[i].sx, projectedNodes[i].sy);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;

      // 3. Directional Chevrons along stream segments (Puntano in avanti lungo il tempo ──►)
      for (let i = 0; i < projectedNodes.length - 1; i++) {
        const p1 = projectedNodes[i];
        const p2 = projectedNodes[i + 1];
        const dx = p2.sx - p1.sx;
        const dy = p2.sy - p1.sy;
        const dist = Math.hypot(dx, dy);
        if (dist > 28) {
          const midX = (p1.sx + p2.sx) / 2;
          const midY = (p1.sy + p2.sy) / 2;
          const angle = Math.atan2(dy, dx);
          ctx.save();
          ctx.translate(midX, midY);
          ctx.rotate(angle);
          ctx.fillStyle = '#00f5c8';
          ctx.beginPath();
          ctx.moveTo(-3, -2.5);
          ctx.lineTo(3, 0);
          ctx.lineTo(-3, 2.5);
          ctx.fill();
          ctx.restore();
        }
      }

      // 4. Vector nodes along stream & Leading Active Head sul fronte temporale
      for (let i = 0; i < projectedNodes.length; i++) {
        const pn = projectedNodes[i];
        const isLast = (i === projectedNodes.length - 1);
        ctx.beginPath();
        if (isLast) {
          // Fronte attivo a destra: beacon radar pulsante
          ctx.fillStyle = '#00f5c8';
          ctx.arc(pn.sx, pn.sy, (3.2 + Math.sin(this.beaconPulse) * 1.0) * pn.scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 1.0;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#ffd700';
          ctx.arc(pn.sx, pn.sy, 1.8 * pn.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  // ── D. 3D FAIR VALUE VOLUMETRIC VAULT & PLANES (VAH & VAL 70% 00:00 - 23:00) ──
  _renderValueAreaPlanes(W, H, data) {
    if (!data.vahPrice || !data.valPrice || !data.pocPrice) return;
    const { ctx } = this;
    const { cfg, vahPrice, valPrice, pocPrice } = data;
    const minX = -465, maxX = 465; // Estensione intera sessione 00:00 -> 23:00
    const minZ = -150, maxZ = 150;

    const vahY = priceToY(vahPrice, data);
    const valY = priceToY(valPrice, data);
    const goldenY = priceToY(pocPrice, data);

    const isTopDown = this.viewMode === 'top_down';

    // ══════════════════════════════════════════════════════════════════
    // 1. 3D FAIR VALUE VOLUMETRIC CHAMBER (IL VAULT 70% DELLA SESSIONE)
    // ══════════════════════════════════════════════════════════════════
    if (!isTopDown) {
      ctx.save();

      // A. Volumetric Chamber Crystalline Wireframe (Vault 70% Iper-Trasparente, Zero Nebbia)
      const ptV1 = this.project3D(minX, valY, minZ, W, H);
      const ptV2 = this.project3D(maxX, valY, minZ, W, H);
      const ptV3 = this.project3D(maxX, valY, maxZ, W, H);
      const ptV4 = this.project3D(minX, valY, maxZ, W, H);
      const ptT1 = this.project3D(minX, vahY, minZ, W, H);
      const ptT2 = this.project3D(maxX, vahY, minZ, W, H);
      const ptT3 = this.project3D(maxX, vahY, maxZ, W, H);
      const ptT4 = this.project3D(minX, vahY, maxZ, W, H);

      // Parete Frontale (+Z) - Trasparenza laser cristallina
      if (ptV4.visible && ptV3.visible && ptT3.visible && ptT4.visible) {
        ctx.fillStyle = 'rgba(0, 245, 200, 0.015)';
        ctx.beginPath();
        ctx.moveTo(ptV4.sx, ptV4.sy);
        ctx.lineTo(ptV3.sx, ptV3.sy);
        ctx.lineTo(ptT3.sx, ptT3.sy);
        ctx.lineTo(ptT4.sx, ptT4.sy);
        ctx.closePath();
        ctx.fill();
      }

      // Parete Posteriore (-Z)
      if (ptV1.visible && ptV2.visible && ptT2.visible && ptT1.visible) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.012)';
        ctx.beginPath();
        ctx.moveTo(ptV1.sx, ptV1.sy);
        ctx.lineTo(ptV2.sx, ptV2.sy);
        ctx.lineTo(ptT2.sx, ptT2.sy);
        ctx.lineTo(ptT1.sx, ptT1.sy);
        ctx.closePath();
        ctx.fill();
      }

      // Parete Laterale Sinistra (00:00 Open)
      if (ptV1.visible && ptV4.visible && ptT4.visible && ptT1.visible) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.020)';
        ctx.beginPath();
        ctx.moveTo(ptV1.sx, ptV1.sy);
        ctx.lineTo(ptV4.sx, ptV4.sy);
        ctx.lineTo(ptT4.sx, ptT4.sy);
        ctx.lineTo(ptT1.sx, ptT1.sy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.setLineDash([3, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Parete Laterale Destra (23:00 Settlement)
      if (ptV2.visible && ptV3.visible && ptT3.visible && ptT2.visible) {
        ctx.fillStyle = 'rgba(255, 215, 0, 0.020)';
        ctx.beginPath();
        ctx.moveTo(ptV2.sx, ptV2.sy);
        ctx.lineTo(ptV3.sx, ptV3.sy);
        ctx.lineTo(ptT3.sx, ptT3.sy);
        ctx.lineTo(ptT2.sx, ptT2.sy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.setLineDash([3, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // B. Corner Laser Guides (Sottili staffe laser angolari L-bracket senza sfere ingombranti)
      const corners = [
        { x: minX, z: minZ },
        { x: minX, z: maxZ },
        { x: maxX, z: minZ },
        { x: maxX, z: maxZ }
      ];

      corners.forEach(c => {
        const ptBot = this.project3D(c.x, valY, c.z, W, H);
        const ptTop = this.project3D(c.x, vahY, c.z, W, H);
        if (ptBot.visible && ptTop.visible) {
          ctx.strokeStyle = 'rgba(0, 245, 200, 0.40)';
          ctx.lineWidth = 1.0;
          ctx.setLineDash([2, 4]);
          ctx.beginPath();
          ctx.moveTo(ptBot.sx, ptBot.sy);
          ctx.lineTo(ptTop.sx, ptTop.sy);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });

      // Cartellino Olografico di Identificazione del Vault 70% in alto a sinistra del perimetro
      if (ptT4.visible) {
        const vTag = '◆ 70% FAIR VALUE VAULT [VOLUMATH 3D]';
        ctx.font = 'bold 8px "JetBrains Mono", monospace';
        const vtw = ctx.measureText(vTag).width + 12;
        ctx.fillStyle = 'rgba(6, 15, 25, 0.85)';
        ctx.strokeStyle = 'rgba(0, 245, 200, 0.50)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(ptT4.sx - vtw - 6, ptT4.sy - 8, vtw, 16, 3);
        else ctx.rect(ptT4.sx - vtw - 6, ptT4.sy - 8, vtw, 16);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#00f5c8';
        ctx.textAlign = 'left';
        ctx.fillText(vTag, ptT4.sx - vtw, ptT4.sy + 3.5);
      }

      ctx.restore();
    }

    // ══════════════════════════════════════════════════════════════════
    // 2. HORIZONTAL PLANES (VAH UPPER 70% & VAL LOWER 70%)
    // ══════════════════════════════════════════════════════════════════
    const planes = [
      { 
        y: vahY, 
        p: vahPrice, 
        label: 'VAH (70%)', 
        fill: 'rgba(0, 245, 200, 0.085)', 
        border: '#00f5c8', 
        glow: 'rgba(0, 245, 200, 0.45)',
        badgeBg: 'rgba(0, 245, 200, 0.95)',
        badgeText: '#05080e'
      },
      { 
        y: valY, 
        p: valPrice, 
        label: 'VAL (70%)', 
        fill: 'rgba(56, 189, 248, 0.085)', 
        border: '#38bdf8', 
        glow: 'rgba(56, 189, 248, 0.45)',
        badgeBg: 'rgba(56, 189, 248, 0.95)',
        badgeText: '#05080e'
      }
    ];

    planes.forEach(va => {
      const p0 = this.project3D(minX, va.y, minZ, W, H);
      const p1 = this.project3D(maxX, va.y, minZ, W, H);
      const p2 = this.project3D(maxX, va.y, maxZ, W, H);
      const p3 = this.project3D(minX, va.y, maxZ, W, H);

      if (p0.visible && p1.visible && p2.visible && p3.visible) {
        ctx.save();

        // Holographic Translucent Plane Fill (Illuminazione Volumetrica Pura)
        ctx.fillStyle = va.fill;
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.lineTo(p3.sx, p3.sy);
        ctx.closePath();
        ctx.fill();

        // Transverse Session Divider Guides across the Plane
        ctx.strokeStyle = va.glow;
        ctx.lineWidth = 1.0;
        ctx.setLineDash([4, 5]);
        [-134, 115, 365].forEach(xDiv => {
          const ptBack = this.project3D(xDiv, va.y, minZ, W, H);
          const ptFront = this.project3D(xDiv, va.y, maxZ, W, H);
          if (ptBack.visible && ptFront.visible) {
            ctx.beginPath();
            ctx.moveTo(ptBack.sx, ptBack.sy);
            ctx.lineTo(ptFront.sx, ptFront.sy);
            ctx.stroke();
          }
        });
        ctx.setLineDash([]);

        // Glowing Neon Contour Edges (Bordi Laser ad Alta Definizione)
        ctx.strokeStyle = va.border;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = va.border;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.lineTo(p3.sx, p3.sy);
        ctx.closePath();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.restore();
      }
    });

    // ── JARVIS SENTINEL CONVERGENT ALERTS 3D MESH & LASER PLANES ──
    this._renderJarvisSentinelPlanes(ctx, W, H, data, cfg, minX, maxX, minZ, maxZ);

    // ══════════════════════════════════════════════════════════════════
    // 3. UNIFIED SCREEN-SPACE ANTI-COLLISION EXTERNAL BADGE MANAGER
    // ══════════════════════════════════════════════════════════════════
    const isProfile = this.viewMode === '2d_profile';

    // In 3D Orbit / 2D Front: proietta l'ancoraggio su maxX (terminale 23:00 sessione)
    const pVAH_Back  = this.project3D(isProfile ? 0 : maxX, vahY, minZ, W, H);
    const pVAH_Front = this.project3D(isProfile ? 0 : maxX, vahY, maxZ, W, H);
    const pPOC_Back  = this.project3D(isProfile ? 0 : maxX, goldenY, minZ, W, H);
    const pPOC_Front = this.project3D(isProfile ? 0 : maxX, goldenY, maxZ, W, H);
    const pVAL_Back  = this.project3D(isProfile ? 0 : maxX, valY, minZ, W, H);
    const pVAL_Front = this.project3D(isProfile ? 0 : maxX, valY, maxZ, W, H);

    // Identifica il punto di ancoraggio più a destra sullo schermo per ciascun piano
    const anchorVAH = (pVAH_Back.sx >= pVAH_Front.sx) ? pVAH_Back : pVAH_Front;
    const anchorPOC = (pPOC_Back.sx >= pPOC_Front.sx) ? pPOC_Back : pPOC_Front;
    const anchorVAL = (pVAL_Back.sx >= pVAL_Front.sx) ? pVAL_Back : pVAL_Front;

    const vahDiff = Math.abs(vahPrice - pocPrice).toFixed(cfg.digits);
    const valDiff = Math.abs(pocPrice - valPrice).toFixed(cfg.digits);

    // Gestione Badges Destra - Posizionati ESTERNI al chart per lasciare la nuvola 100% visibile
    if (anchorVAH.visible && anchorPOC.visible && anchorVAL.visible) {
      ctx.save();
      const minBadgeGap = 26;

      const badgesRight = [
        {
          id: 'VAH',
          anchor: anchorVAH,
          sy: anchorVAH.sy,
          text: `▲ VAH (70%) $${vahPrice.toFixed(cfg.digits)} (+${vahDiff} pts)`,
          bg: 'rgba(0, 245, 200, 0.95)',
          fg: '#05080e',
          stroke: '#00f5c8',
          glow: 'rgba(0, 245, 200, 0.55)'
        },
        {
          id: 'POC',
          anchor: anchorPOC,
          sy: anchorPOC.sy,
          text: `★ POC $${pocPrice.toFixed(cfg.digits)} (${data.pocSource === 'indicator' ? 'INDICATORE MT5' : 'CLUSTER CFD'})`,
          bg: '#ffd700',
          fg: '#05080e',
          stroke: '#ffd700',
          glow: 'rgba(255, 215, 0, 0.75)'
        },
        {
          id: 'VAL',
          anchor: anchorVAL,
          sy: anchorVAL.sy,
          text: `▼ VAL (70%) $${valPrice.toFixed(cfg.digits)} (-${valDiff} pts)`,
          bg: 'rgba(56, 189, 248, 0.95)',
          fg: '#05080e',
          stroke: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.55)'
        }
      ];

      // Calcola larghezze badge
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      badgesRight.forEach(b => {
        b.tw = ctx.measureText(b.text).width + 16;
      });
      const maxTw = Math.max(...badgesRight.map(b => b.tw));

      // Calcola l'estremo X destro dell'intera gabbia/nuvola proiettata
      const maxCageSx = Math.max(
        pVAH_Back.sx, pVAH_Front.sx,
        pPOC_Back.sx, pPOC_Front.sx,
        pVAL_Back.sx, pVAL_Front.sx
      );

      // Posizionamento esterno al chart:
      // I badge devono essere posizionati nel margine destro esterno del canvas,
      // MAI sovrapposti alla nuvola o ai cluster della sessione.
      const rightMarginX = W - maxTw - 18;
      const minExternalX = maxCageSx + 28;
      let badgeX = Math.max(minExternalX, rightMarginX);
      if (badgeX + maxTw > W - 8) {
        badgeX = W - maxTw - 8;
      }
      this._badgeX = badgeX; // Memorizza per allineare anche il cartellino LIVE

      if (isTopDown) {
        badgesRight[0].sy = 78;
        badgesRight[1].sy = 108;
        badgesRight[2].sy = 138;
      } else {
        badgesRight.sort((a, b) => a.sy - b.sy);
        for (let i = 1; i < badgesRight.length; i++) {
          if (badgesRight[i].sy - badgesRight[i - 1].sy < minBadgeGap) {
            badgesRight[i].sy = badgesRight[i - 1].sy + minBadgeGap;
          }
        }
      }

      this._renderedBadges = badgesRight.map(b => ({ id: b.id, sy: b.sy, h: 18 }));

      badgesRight.forEach(b => {
        const tw = b.tw;

        // Linea guida laser ultra-sottile ed elegante dall'ancoraggio 3D al badge esterno
        if (badgeX > b.anchor.sx + 4) {
          ctx.save();
          // Micro punto di ancoraggio luminoso sul bordo del piano 3D
          ctx.fillStyle = b.stroke;
          ctx.shadowColor = b.glow;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(b.anchor.sx, b.anchor.sy, 2.5, 0, Math.PI * 2);
          ctx.fill();

          // Linea guida con tratto laser
          ctx.strokeStyle = b.stroke;
          ctx.lineWidth = 1.0;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(b.anchor.sx, b.anchor.sy);
          const elbowX = b.anchor.sx + Math.min(24, (badgeX - b.anchor.sx) * 0.35);
          ctx.lineTo(elbowX, b.anchor.sy);
          ctx.lineTo(elbowX + 10, b.sy);
          ctx.lineTo(badgeX - 4, b.sy);
          ctx.stroke();
          ctx.setLineDash([]);

          // Punto terminale d'ingresso al badge
          ctx.beginPath();
          ctx.arc(badgeX - 4, b.sy, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Rettangolo Glass Olografico Esterno ad Alto Contrasto
        ctx.fillStyle = b.bg;
        ctx.strokeStyle = b.stroke;
        ctx.lineWidth = 1.4;
        ctx.shadowColor = b.glow;
        ctx.shadowBlur = 10;
        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(badgeX, b.sy - 9, tw, 18, 4);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(badgeX, b.sy - 9, tw, 18);
          ctx.strokeRect(badgeX, b.sy - 9, tw, 18);
        }
        ctx.shadowBlur = 0;

        ctx.fillStyle = b.fg;
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(b.text, badgeX + 8, b.sy + 3.5);
      });



      ctx.restore();
    }
  }

  // ── JARVIS SENTINEL CONVERGENT ALERTS 3D MESH & LASER PLANES ──
  _renderJarvisSentinelPlanes(ctx, W, H, data, cfg, minX, maxX, minZ, maxZ) {
    if (!this.jarvisSignals || !this.jarvisSignals.length) return;
    const active = this.jarvisSignals.slice(-3);
    ctx.save();

    active.forEach((entry, idx) => {
      const s = entry.signal || {};
      const c = entry.confirmation || {};
      const entryPrice = Number(s.entry || s.entry_price || s.price_at_trigger || c.entry);
      if (!Number.isFinite(entryPrice) || entryPrice <= 0) return;

      const slPrice = Number(s.sl || s.initial_sl || s.current_sl);
      const tpPrice = Number(s.tp || s.target_tp);
      const rawDir = String(s.direction || s.signal || 'LONG').toUpperCase();
      const isLong = rawDir.includes('LONG');
      const alertCol = isLong ? '#00f5c8' : '#ff007f';
      const fillCol = isLong ? 'rgba(0, 245, 200, 0.08)' : 'rgba(255, 0, 127, 0.08)';

      const entryY = priceToY(entryPrice, data);

      // 1. Piano Olografico Entry Allarme Sentinel
      const p0 = this.project3D(minX, entryY, minZ, W, H);
      const p1 = this.project3D(maxX, entryY, minZ, W, H);
      const p2 = this.project3D(maxX, entryY, maxZ, W, H);
      const p3 = this.project3D(minX, entryY, maxZ, W, H);

      if (p0.visible && p1.visible && p2.visible && p3.visible) {
        ctx.fillStyle = fillCol;
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.lineTo(p3.sx, p3.sy);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = alertCol;
        ctx.lineWidth = 1.6;
        ctx.shadowColor = alertCol;
        ctx.shadowBlur = 8;
        ctx.setLineDash([8, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;
      }

      // 2. Stop Loss Plane (Rosso laser tratteggiato)
      if (Number.isFinite(slPrice) && slPrice > 0) {
        const slY = priceToY(slPrice, data);
        const sl0 = this.project3D(minX, slY, minZ, W, H);
        const sl1 = this.project3D(maxX, slY, minZ, W, H);
        if (sl0.visible && sl1.visible) {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(sl0.sx, sl0.sy);
          ctx.lineTo(sl1.sx, sl1.sy);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 3. Take Profit Target Plane (Oro / Ciano tratteggiato)
      if (Number.isFinite(tpPrice) && tpPrice > 0) {
        const tpY = priceToY(tpPrice, data);
        const tp0 = this.project3D(minX, tpY, minZ, W, H);
        const tp1 = this.project3D(maxX, tpY, minZ, W, H);
        if (tp0.visible && tp1.visible) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.90)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 3]);
          ctx.beginPath();
          ctx.moveTo(tp0.sx, tp0.sy);
          ctx.lineTo(tp1.sx, tp1.sy);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 4. Cartellino Olografico 3D dell'Allerta
      const pBadge = this.project3D(maxX + 6, entryY, (minZ + maxZ) / 2, W, H);
      if (pBadge.visible) {
        const sigName = (s.name || s.id || 'SENTINEL ALERT').slice(0, 36);
        const badgeText = `🎯 [SENTINEL] ${sigName} | ${isLong ? '▲ LONG' : '▼ SHORT'} @ ${entryPrice.toFixed(1)} (${c.agreement || 'ACCORDO'})`;
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        const tw = ctx.measureText(badgeText).width + 16;
        const bx = Math.min(W - tw - 12, Math.max(12, pBadge.sx));
        const by = pBadge.sy - 10 - (idx * 24);

        ctx.fillStyle = 'rgba(6, 15, 25, 0.92)';
        ctx.strokeStyle = alertCol;
        ctx.lineWidth = 1.2;
        ctx.shadowColor = alertCol;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, tw, 20, 4);
        else ctx.rect(bx, by, tw, 20);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = alertCol;
        ctx.textAlign = 'left';
        ctx.fillText(badgeText, bx + 8, by + 13.5);
      }
    });

    // 5. Header HUD Pill in alto a sinistra
    const topText = `● JARVIS SENTINEL CONVERGENCE: ${this.jarvisSignals.length} ATTIVI`;
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    const pillW = ctx.measureText(topText).width + 20;
    ctx.fillStyle = 'rgba(6, 15, 25, 0.90)';
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 1.2;
    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(16, 16, pillW, 22, 11);
    else ctx.rect(16, 16, pillW, 22);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#22c55e';
    ctx.textAlign = 'left';
    ctx.fillText(topText, 26, 30.5);

    ctx.restore();
  }

  // ── E. 3D GOLDEN POC / GRAVITATIONAL LASER SHEET & DEVELOPING VPOC TRAIL ──
  _render3DGoldenPocBeam(W, H, data) {
    const { ctx } = this;
    const { cfg } = data;
    const minX = -465, maxX = 465;
    const minZ = -150, maxZ = 150;
    const comp = this.compressionFactor || 0.0;
    const compX = 1 - comp;

    const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
    const curAsset = globalAssets[this.asset];
    const sess = (curAsset && curAsset.sessions && curAsset.sessions[0]) ? curAsset.sessions[0] : null;

    // Livello Golden POC canonico MT5 (Confluent POC prioritario o VPOC)
    const goldenPrice = (sess && typeof sess.confluent_poc === 'number' && sess.confluent_poc > 0)
      ? sess.confluent_poc
      : ((sess && typeof sess.vpoc === 'number' && sess.vpoc > 0) ? sess.vpoc : data.pocPrice);

    if (!goldenPrice || goldenPrice <= 0) return;

    const goldenY = priceToY(goldenPrice, data);
    const pStart = this.project3D(minX, goldenY, 0, W, H);
    const pEnd   = this.project3D(maxX, goldenY, 0, W, H);

    if (!pStart.visible || !pEnd.visible) return;

    ctx.save();

    // 1. Piano Laser Olografico Oro Solido e Stabile [-150, +150 Z] (Zero Glitch / Zero Sfarfallio)
    const pS0 = this.project3D(minX, goldenY, minZ, W, H);
    const pS1 = this.project3D(maxX, goldenY, minZ, W, H);
    const pS2 = this.project3D(maxX, goldenY, maxZ, W, H);
    const pS3 = this.project3D(minX, goldenY, maxZ, W, H);

    if (pS0.visible && pS1.visible && pS2.visible && pS3.visible) {
      // Riempimento volumetrico traslucido dorato pulito
      ctx.fillStyle = 'rgba(255, 215, 0, 0.09)';
      ctx.beginPath();
      ctx.moveTo(pS0.sx, pS0.sy);
      ctx.lineTo(pS1.sx, pS1.sy);
      ctx.lineTo(pS2.sx, pS2.sy);
      ctx.lineTo(pS3.sx, pS3.sy);
      ctx.closePath();
      ctx.fill();

      // Bordo laser oro continuo, netto e brillante (rendering vettoriale pulito)
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.85)';
      ctx.lineWidth = 1.6 * pEnd.scale;
      ctx.stroke();

      // Costole trasversali di sessione
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.22)';
      ctx.lineWidth = 0.8;
      ctx.setLineDash([3, 4]);
      [-280, -100, 80, 260].forEach(gx => {
        const rBack = this.project3D(gx, goldenY, minZ, W, H);
        const rFront = this.project3D(gx, goldenY, maxZ, W, H);
        if (rBack.visible && rFront.visible) {
          ctx.beginPath();
          ctx.moveTo(rBack.sx, rBack.sy);
          ctx.lineTo(rFront.sx, rFront.sy);
          ctx.stroke();
        }
      });
      ctx.setLineDash([]);
    }

    // 2. Sentiero di migrazione Developing VPOC se presente nella traiettoria
    if (data.trajectory && data.trajectory.length > 1) {
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.60)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      let trailStarted = false;
      data.trajectory.forEach(tr => {
        if (tr.bracketVpoc) {
          const vy = priceToY(tr.bracketVpoc, data);
          const pTr = this.project3D(tr.mx * compX, vy, 0, W, H);
          if (pTr.visible) {
            if (!trailStarted) { ctx.moveTo(pTr.sx, pTr.sy); trailStarted = true; }
            else { ctx.lineTo(pTr.sx, pTr.sy); }
          }
        }
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Fascio Laser Centrale (Golden POC Vector) ad Altissima Precisione
    // Alone esterno morbido (senza costose chiamate shadowBlur)
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.25)';
    ctx.lineWidth = 5.0 * pEnd.scale;
    ctx.beginPath();
    ctx.moveTo(pStart.sx, pStart.sy);
    ctx.lineTo(pEnd.sx, pEnd.sy);
    ctx.stroke();

    // Raggio principale oro brillante
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2.0 * pEnd.scale;
    ctx.beginPath();
    ctx.moveTo(pStart.sx, pStart.sy);
    ctx.lineTo(pEnd.sx, pEnd.sy);
    ctx.stroke();

    // Nucleo centrale bianco diamante istituzionale
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.9 * pEnd.scale;
    ctx.beginPath();
    ctx.moveTo(pStart.sx, pStart.sy);
    ctx.lineTo(pEnd.sx, pEnd.sy);
    ctx.stroke();

    ctx.restore();
  }

  // ── F. 5D QUANTUM POINT CLOUD (MULTI-MODE: RAW, MODO 1, MODO 2, MODO 3) ──
  _renderPointCloudParticles(W, H, data) {
    const { ctx } = this;
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    const mode = this.cloudMode || 'modo1';
    const comp = this.compressionFactor || 0.0;
    const compX = 1 - comp;
    const minVol = this.minVolumeFilter || 0;
    const densityMult = (this.cloudDensity !== undefined) ? this.cloudDensity : 0.70;

    // Seleziona la sorgente dei punti:
    // MODO RAW usa 100% di tutti i tick e contratti scambiati (data.rawPoints)
    // MODO 1, 2, 3 usano i cluster volumetrici strutturati (data.clusterPoints)
    const points = (mode === 'raw')
      ? ((data.rawPoints && data.rawPoints.length > 0) ? data.rawPoints : data.points)
      : ((data.clusterPoints && data.clusterPoints.length > 0) ? data.clusterPoints : data.points);

    const projected = [];

    // 1. Proiezione 3D e filtraggio per ciascuna modalità
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];

      // Filtro Whale Radar (se attivo)
      if (minVol > 0 && pt.vol < minVol && !pt.isVpoc && !pt.isBracketVpoc) {
        continue;
      }

      // Filtro opzionale specifico per MODO 2 (isolamento flussi ad alto delta)
      if (mode === 'modo2') {
        const absDelta = Math.abs(pt.delta || 0);
        const imb = pt.imbRatio || 1.0;
        const isStrong = absDelta > 200 || imb >= 1.85 || pt.isBracketVpoc || pt.isVpoc;
        if (!isStrong && (i % 3 !== 0)) {
          continue; // Pulisce il rumore di fondo in modo deterministico (zero flicker casuale)
        }
      }

      const px = pt.mx * compX;
      const py = priceToY(pt.price, data);
      const pz = Math.max(-130, Math.min(130, pt.mz));
      const pr = this.project3D(px, py, pz, W, H);
      if (pr.visible) {
        projected.push({
          data: pt,
          sx: pr.sx,
          sy: pr.sy,
          scale: pr.scale,
          depth: pr.depth,
          visible: true
        });
      }
    }

    // 2. Ordinamento per profondità (Painter's algorithm)
    projected.sort((a, b) => b.depth - a.depth);
    this.projectedPoints = projected;

    // 2B. Rete di Filamenti Quantistici tra Nodi HVN di Liquidità
    this._renderSynapticFilaments(ctx, projected);

    // 3. Render orbs con shader/topologia specifica del modo attivo
    const sprites = this._sprites || {};
    const sprBuy  = sprites.buy;
    const sprSell = sprites.sell;
    const sprRatio = 128 / (50 * 2);
    const isHeatmapMode = this.colorMode === 'heatmap16';
    const maxVol = data.maxPointVol || 2500;

    // Calcolo del percentile di volume per evidenziare SOLO i veri picchi istituzionali
    const maxPtVol = data.maxPointVol || 2500;
    const vpocRingThreshold = maxPtVol * 0.45;
    const whaleVolThresh = Math.max(250, maxPtVol * 0.55);
    const whaleDeltaThresh = Math.max(120, maxPtVol * 0.25);
    const drawnScreenCoords = new Set();

    ctx.save();
    for (let i = 0; i < projected.length; i++) {
      const item = projected[i];
      const pt = item.data;
      if (!pt) continue;

      // Anti-Mud Spatial Decimation: se due micro-punti non HVN cadono nello stesso raggio di 2.5px, salta il secondo
      const isKeyNode = pt.isVpoc || pt.isBracketVpoc || pt.isHvn || (pt.vol >= vpocRingThreshold);
      if (!isKeyNode) {
        const gridX = Math.round(item.sx / 2.5);
        const gridY = Math.round(item.sy / 2.5);
        const gridKey = (gridX << 16) | (gridY & 0xFFFF);
        if (drawnScreenCoords.has(gridKey)) {
          continue; // Evita il sovraffollamento impastato
        }
        drawnScreenCoords.add(gridKey);
      }

      let baseR;
      let alphaMultiplier;
      let isDimmed = false;

      // ─────────────────────────────────────────────────────────────
      // A) MODO RAW: 100% DEI CONTRATTI TOTALI (TICK MATRIX)
      // ─────────────────────────────────────────────────────────────
      if (mode === 'raw') {
        baseR = Math.max(1.8, Math.min(6.2, Math.sqrt(pt.vol || 5) * 0.09)) * densityMult;
        alphaMultiplier = 0.82;
      }
      // ─────────────────────────────────────────────────────────────
      // B) MODO 1: QUANTUM CLUSTERS (DE-CLUTTERED HVN/LVN/VOIDS)
      // ─────────────────────────────────────────────────────────────
      else if (mode === 'modo1') {
        if (pt.isVoid && !pt.isVpoc && !pt.isBracketVpoc) {
          // Liquidity Vacuum: micro-particella scintillante per rivelare i vuoti d'asta
          const fogAlpha = Math.max(0.10, Math.min(0.40, 1.20 - (item.depth / 2300))) * 0.15;
          ctx.globalAlpha = fogAlpha;
          ctx.fillStyle = pt.isBuyDominant ? '#00f5c8' : '#ff007f';
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, 1.2 * item.scale, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        if (pt.isBracketVpoc || pt.isVpoc) {
          baseR = Math.max(4.5, Math.min(10.0, Math.sqrt(pt.vol || 10) * 0.13)) * densityMult;
          alphaMultiplier = 1.0;
        } else if (pt.isHvn) {
          baseR = Math.max(3.6, Math.min(8.8, Math.sqrt(pt.vol || 10) * 0.11)) * densityMult;
          alphaMultiplier = 0.94;
        } else {
          baseR = Math.max(2.0, Math.min(5.2, Math.sqrt(pt.vol || 10) * 0.08)) * densityMult;
          alphaMultiplier = 0.38 * Math.min(1.0, densityMult * 1.2);
        }
      }
      // ─────────────────────────────────────────────────────────────
      // C) MODO 2: ORDER FLOW DELTA & IMBALANCE (WHALE ABSORPTION)
      // ─────────────────────────────────────────────────────────────
      else if (mode === 'modo2') {
        const absDelta = Math.abs(pt.delta || 0);
        const imb = pt.imbRatio || 1.0;
        const isWhale = (pt.vol >= whaleVolThresh || absDelta >= whaleDeltaThresh);

        if (pt.isVpoc || pt.isBracketVpoc) {
          baseR = Math.max(4.5, Math.min(10.5, Math.sqrt(pt.vol || 10) * 0.14)) * densityMult;
          alphaMultiplier = 1.0;
        } else if (isWhale) {
          baseR = Math.max(5.0, Math.min(12.0, Math.sqrt(pt.vol || 10) * 0.15)) * densityMult;
          alphaMultiplier = 0.98;
        } else if (absDelta > 220 || imb >= 2.0) {
          baseR = Math.max(3.4, Math.min(8.2, Math.sqrt(pt.vol || 10) * 0.12)) * densityMult;
          alphaMultiplier = 0.92;
        } else {
          baseR = Math.max(1.8, Math.min(4.0, Math.sqrt(pt.vol || 10) * 0.06)) * densityMult;
          alphaMultiplier = 0.10;
          isDimmed = true;
        }
      }
      // ─────────────────────────────────────────────────────────────
      // D) MODO 3: FAIR VALUE 70% & GOLDEN POC CORE (VOLUMATH 3D VALUE)
      // ─────────────────────────────────────────────────────────────
      else if (mode === 'modo3') {
        const inVA = (pt.inVA !== undefined) ? pt.inVA : (pt.price >= data.valPrice && pt.price <= data.vahPrice);

        if (pt.isVpoc || pt.isBracketVpoc) {
          baseR = Math.max(5.0, Math.min(11.0, Math.sqrt(pt.vol || 10) * 0.15)) * densityMult;
          alphaMultiplier = 1.0;
        } else if (inVA) {
          baseR = Math.max(3.8, Math.min(9.0, Math.sqrt(pt.vol || 10) * 0.12)) * densityMult;
          alphaMultiplier = 0.96;
        } else {
          baseR = Math.max(1.5, Math.min(3.5, Math.sqrt(pt.vol || 10) * 0.06)) * densityMult;
          alphaMultiplier = 0.12;
          isDimmed = true;
        }
      }

      // Raggio particella stabile e solido proporzionato al volume reale
      const r = baseR * item.scale;
      const depthFog = Math.max(0.20, Math.min(1.0, 1.20 - (item.depth / 2300)));
      const fogAlpha = Math.max(0.08, Math.min(1.0, depthFog * alphaMultiplier));

      let sprite;
      if (pt.isVpoc) {
        sprite = sprites.referencePoc;
      } else if (pt.isBracketVpoc) {
        sprite = sprites.bracketPoc;
      } else if (isHeatmapMode && !isDimmed) {
        const tierIdx = Math.min(15, Math.max(0, Math.floor((Math.sqrt(pt.vol || 1) / Math.sqrt(maxVol)) * 16)));
        sprite = sprites['pal_' + tierIdx] || sprBuy;
      } else {
        sprite = pt.isBuyDominant ? sprBuy : sprSell;
      }

      if (sprite) {
        const drawSize = (r * 2) * sprRatio;
        const halfSize = drawSize * 0.5;
        ctx.globalAlpha = fogAlpha;
        ctx.drawImage(sprite, item.sx - halfSize, item.sy - halfSize, drawSize, drawSize);

        // Alone dorato pulsante SOLO per il Master Session VPOC o per i picchi rotazionali primari
        const isMajorVpocRing = pt.isVpoc;
        if (isMajorVpocRing) {
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = (pt.isVpoc ? 1.8 : 1.2) * item.scale;
          ctx.shadowColor = '#ffd700';
          ctx.shadowBlur = (pt.isVpoc ? 10 : 5) * item.scale;
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, (r + 2.0) * 1.08, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // Effetti speciali per MODO 2 (Whale shockwave ring & indicatori di assorbimento)
        if (mode === 'modo2' && (pt.vol >= whaleVolThresh || Math.abs(pt.delta || 0) >= whaleDeltaThresh)) {
          ctx.strokeStyle = pt.isBuyDominant ? '#00f5c8' : '#ff007f';
          ctx.lineWidth = 1.6 * item.scale;
          ctx.shadowColor = pt.isBuyDominant ? '#00f5c8' : '#ff007f';
          ctx.shadowBlur = 10 * item.scale;
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, (r + 4) * 1.15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      } else {
        ctx.globalAlpha = fogAlpha;
        ctx.fillStyle = pt.isVpoc ? '#ffd700' : (pt.isBracketVpoc ? '#b388ff' : (pt.isBuyDominant ? '#00f5c8' : '#ff2d78'));
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. On-Canvas HUD Glass Banner per la modalità attiva
    this._renderOnCanvasModeHud(W, H, mode, projected.length, data);

    ctx.restore();
  }

  _renderOnCanvasModeHud(W, H, mode, count, data) {
    const { ctx } = this;
    const modeMeta = {
      raw: {
        title: '⚡ MODO RAW: 100% CONTRATTI TOTALI (TICK MATRIX)',
        desc: `${count} nodi | Oro: POC riferimento | Viola: massimo M30`,
        col: '#38bdf8',
        bg: 'rgba(8, 18, 32, 0.88)'
      },
      modo1: {
        title: '🌌 MODO 1: QUANTUM CLUSTERS (DE-CLUTTERED)',
        desc: `${count} nodi | Oro: POC riferimento | Viola: massimo M30`,
        col: '#00f5c8',
        bg: 'rgba(6, 24, 20, 0.88)'
      },
      modo2: {
        title: '🔥 MODO 2: ORDER FLOW DELTA & WHALE ABSORPTION',
        desc: `${count} cluster | Oro: POC riferimento | Viola: massimo M30`,
        col: '#ff007f',
        bg: 'rgba(28, 6, 20, 0.88)'
      },
      modo3: {
        title: '💎 MODO 3: FAIR VALUE 70% & GOLDEN POC CORE',
        desc: `${count} nodi | Oro: POC riferimento | Viola: massimo M30`,
        col: '#ffd700',
        bg: 'rgba(26, 22, 6, 0.88)'
      }
    };

    const meta = modeMeta[mode] || modeMeta.modo1;
    const badgeX = 20;
    const badgeY = 20;
    const boxW = 350;
    const boxH = 38;

    ctx.save();
    ctx.fillStyle = meta.bg;
    ctx.strokeStyle = meta.col;
    ctx.lineWidth = 1.2;
    ctx.shadowColor = meta.col;
    ctx.shadowBlur = 8;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(badgeX, badgeY, boxW, boxH);
      ctx.strokeRect(badgeX, badgeY, boxW, boxH);
    }
    ctx.shadowBlur = 0;

    // LED pulsante a sinistra
    ctx.fillStyle = meta.col;
    ctx.beginPath();
    ctx.arc(badgeX + 16, badgeY + 19, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Titolo modalità
    ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(meta.title, badgeX + 28, badgeY + 15);

    // Sottotitolo descrittivo
    ctx.font = '8px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(meta.desc, badgeX + 28, badgeY + 29);

    ctx.restore();
  }

  // ── G. LIVE EXCITED SPARK BURSTS ──
  _renderLiveExcitations(W, H) {
    const { ctx } = this;
    if (!this.liveExcitations || this.liveExcitations.length === 0) return;

    const data = this.cloudData;
    const cfg = data.cfg;
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    const comp = this.compressionFactor || 0.0;
    const compX = 1 - comp;

    ctx.save();
    for (let i = 0; i < this.liveExcitations.length; i++) {
      const ex = this.liveExcitations[i];
      const y = priceToY(ex.price, data) + ex.yOffset;
      const latestSIdx = (data && data.lastSliceIdx !== undefined) ? data.lastSliceIdx : 0;
      const maxDaySlices = (data && data.maxDaySlices) ? data.maxDaySlices : 46;
      const dayProgress = latestSIdx / Math.max(1, maxDaySlices - 1);
      const x = (((dayProgress - 0.5) * 864) + ex.xOffset) * compX;
      const z = (ex.side === 'buy' ? 40 : -40) + ex.zOffset;

      const p = this.project3D(x, y, z, W, H);
      if (p.visible) {
        const color = ex.side === 'buy' ? (th.buyColor || '#00f5c8') : (th.sellColor || '#ff007f');
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.globalAlpha = ex.life;

        // Expanding shockwave ring
        const r = (ex.radius + (1 - ex.life) * 16) * p.scale;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.stroke();

        // Pulsing core
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, 3 * p.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ── G2. LIVE PRICE CRISTALLINE LASER & PULSING PRICE BEACON ──
  _renderLivePriceLaserAndBeacon(W, H, data) {
    const { ctx } = this;
    const { cfg } = data;
    const curP = this.livePrice || data.pocPrice || cfg.basePrice;
    const curY = priceToY(curP, data);
    const comp = this.compressionFactor || 0.0;
    const compX = 1 - comp;
    const activeSlice = (data && data.lastBracketIdx !== undefined)
      ? data.lastBracketIdx
      : ((data && data.lastSliceIdx !== undefined) ? data.lastSliceIdx : 0);
    const maxDaySlices = (data && data.maxDaySlices) ? data.maxDaySlices : 48;
    const dayProgress = Math.min(1.0, Math.max(0.0, activeSlice / Math.max(1, maxDaySlices - 1)));
    const beaconX = ((dayProgress - 0.5) * 864) * compX; // Posizionato esattamente sul bracket orario attivo
    const isBuy = this.lastTickSide === 'buy';
    const liveCol = isBuy ? '#00f5c8' : '#ff007f';

    ctx.save();

    // ── 1. LINEA DEL PREZZO ATTUALE: LASER CRISTALLINO & NON INVASIVO ──
    if (this.showLivePriceLine) {
      const isProf = this.viewMode === '2d_profile';
      const pL = isProf ? this.project3D(0, curY, -180, W, H) : this.project3D(-450, curY, 0, W, H);
      const pR = isProf ? this.project3D(0, curY, 180, W, H) : this.project3D(450, curY, 0, W, H);

      if (pL.visible && pR.visible) {
        // Laser sottile tratteggiato elegante
        ctx.setLineDash([7, 4]);
        ctx.strokeStyle = isBuy ? 'rgba(0, 245, 200, 0.60)' : 'rgba(255, 0, 127, 0.60)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pL.sx, pL.sy);
        ctx.lineTo(pR.sx, pR.sy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Core laser filiforme bianco
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(pL.sx, pL.sy);
        ctx.lineTo(pR.sx, pR.sy);
        ctx.stroke();

        // Cartellino Olografico HUD sul terminale destro (esterno alla nuvola)
        const hudBadgeW = 118;
        const hudBadgeH = 18;
        const liveBadgeX = (this._badgeX && this._badgeX > pR.sx)
          ? this._badgeX
          : Math.min(W - hudBadgeW - 12, Math.max(pR.sx + 24, W - hudBadgeW - 18));

        let liveSy = pR.sy;
        // Evita collisioni con i badge VAH, POC, VAL
        if (this._renderedBadges && this._renderedBadges.length) {
          for (let iter = 0; iter < 3; iter++) {
            const hit = this._renderedBadges.find(b => Math.abs(b.sy - liveSy) < 20);
            if (hit) {
              liveSy = (liveSy <= hit.sy) ? (hit.sy - 22) : (hit.sy + 22);
            }
          }
        }
        const hudBadgeY = liveSy - hudBadgeH / 2;

        // Estendi il laser tratteggiato verso il cartellino esterno se c'è spazio
        if (liveBadgeX > pR.sx + 4) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = isBuy ? 'rgba(0, 245, 200, 0.40)' : 'rgba(255, 0, 127, 0.40)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(pR.sx, pR.sy);
          if (Math.abs(liveSy - pR.sy) > 2) {
            const elbX = pR.sx + Math.min(20, (liveBadgeX - pR.sx) * 0.35);
            ctx.lineTo(elbX, pR.sy);
            ctx.lineTo(elbX + 8, liveSy);
          }
          ctx.lineTo(liveBadgeX - 4, liveSy);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = 'rgba(5, 10, 18, 0.94)';
        ctx.strokeStyle = liveCol;
        ctx.lineWidth = 1.2;
        ctx.shadowColor = liveCol;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(liveBadgeX, hudBadgeY, hudBadgeW, hudBadgeH, 3);
        else ctx.rect(liveBadgeX, hudBadgeY, hudBadgeW, hudBadgeH);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = liveCol;
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        const arrow = isBuy ? '▲' : '▼';
        ctx.fillText(`LIVE ${arrow} $${curP.toFixed(cfg.digits)}`, liveBadgeX + 6, hudBadgeY + 12.5);
      }
    }

    // ── 2. FARO PULSANTE "LIVE PRICE BEACON" & BRACKET ATTIVO ──
    if (this.showPriceBeacon) {
      const pFloor = this.project3D(beaconX, -260, 0, W, H);
      const pRoof  = this.project3D(beaconX, 260, 0, W, H);

      // A. Colonna cilindrica verticale di luce LED (Pillar Beam)
      if (pFloor.visible && pRoof.visible) {
        const pillarGrad = ctx.createLinearGradient(pFloor.sx, pFloor.sy, pRoof.sx, pRoof.sy);
        pillarGrad.addColorStop(0, 'rgba(0, 245, 200, 0.04)');
        pillarGrad.addColorStop(0.5, 'rgba(0, 245, 200, 0.32)');
        pillarGrad.addColorStop(1, 'rgba(0, 245, 200, 0.04)');

        ctx.strokeStyle = pillarGrad;
        ctx.lineWidth = 2.0 * pFloor.scale;
        ctx.beginPath();
        ctx.moveTo(pFloor.sx, pFloor.sy);
        ctx.lineTo(pRoof.sx, pRoof.sy);
        ctx.stroke();

        // Anello ellittico al pavimento per indicare il Bracket Attivo
        ctx.strokeStyle = 'rgba(0, 245, 200, 0.40)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(pFloor.sx, pFloor.sy, 10 * pFloor.scale, 4 * pFloor.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // B. Fuoco Live con Anelli Radar Sonar Concentrici ad Impulso
      const liveZ = isBuy ? 25 : -25;
      const pLive = this.project3D(beaconX, curY, liveZ, W, H);

      if (pLive.visible) {
        const pulse = this.beaconPulse; // Continua rotazione da 0 a 2*PI

        // 3 Onde Radar Concentriche Sincronizzate
        [0, 1, 2].forEach(ringIdx => {
          const phase = ((pulse + ringIdx * (Math.PI * 2 / 3)) % (Math.PI * 2)) / (Math.PI * 2);
          const ringRadius = (5 + phase * 32) * pLive.scale;
          const ringAlpha = (1 - phase) * 0.70;

          ctx.strokeStyle = isBuy ? `rgba(0, 245, 200, ${ringAlpha})` : `rgba(255, 0, 127, ${ringAlpha})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(pLive.sx, pLive.sy, ringRadius, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Nucleo centrale super-brillante (LED Core)
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = liveCol;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(pLive.sx, pLive.sy, 4.0 * pLive.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Bordo neon esterno
        ctx.strokeStyle = liveCol;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // C. Piano Scanner Temporale Verticale (Live Time Frontier Curtain)
      const pWall0 = this.project3D(beaconX, -260, -140, W, H);
      const pWall1 = this.project3D(beaconX, -260, 140, W, H);
      const pWall2 = this.project3D(beaconX, 260, 140, W, H);
      const pWall3 = this.project3D(beaconX, 260, -140, W, H);
      if (pWall0.visible && pWall1.visible && pWall2.visible && pWall3.visible) {
        ctx.fillStyle = isBuy ? 'rgba(0, 245, 200, 0.025)' : 'rgba(255, 0, 127, 0.025)';
        ctx.beginPath();
        ctx.moveTo(pWall0.sx, pWall0.sy);
        ctx.lineTo(pWall1.sx, pWall1.sy);
        ctx.lineTo(pWall2.sx, pWall2.sy);
        ctx.lineTo(pWall3.sx, pWall3.sy);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = isBuy ? 'rgba(0, 245, 200, 0.35)' : 'rgba(255, 0, 127, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore();
  }

  // ── H. DYNAMIC CROSSHAIR & MULTI-DIMENSIONAL COORDINATE SYSTEM ──
  _renderCrosshair(W, H) {
    if (!this.mousePos || !this.cloudData) return;
    const { ctx } = this;
    const mx = this.mousePos.x;
    const my = this.mousePos.y;
    const data = this.cloudData;
    const cfg = data.cfg || { digits: 2, step: 0.25 };

    ctx.save();

    // 1. Linee sottili tratteggiate stile TradingView / Bloomberg Terminal
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(0, 245, 200, 0.40)';
    ctx.lineWidth = 1.0;

    // Linea orizzontale di prezzo
    ctx.beginPath();
    ctx.moveTo(0, my);
    ctx.lineTo(W, my);
    ctx.stroke();

    // Linea verticale di tempo
    ctx.beginPath();
    ctx.moveTo(mx, 0);
    ctx.lineTo(mx, H);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Reticolo centrale / Mira ottica
    ctx.strokeStyle = '#00f5c8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(mx - 8, my); ctx.lineTo(mx + 8, my);
    ctx.moveTo(mx, my - 8); ctx.lineTo(mx, my + 8);
    ctx.stroke();

    // 3. Proiezione inversa per stimare il prezzo esatto alle coordinate del cursore
    let nearest = null;
    let minDist = 34;
    if (this.projectedPoints && this.projectedPoints.length > 0) {
      for (let i = 0; i < this.projectedPoints.length; i++) {
        const p = this.projectedPoints[i];
        const d = Math.hypot(p.sx - mx, p.sy - my);
        if (d < minDist) {
          minDist = d;
          nearest = p.data;
        }
      }
    }

    let displayPrice = 0;
    let timeLabel = '';
    let isSnapped = false;

    if (nearest) {
      displayPrice = nearest.price;
      timeLabel = `${nearest.timeStr || ''} [${nearest.timeLabel || ''}]`;
      isSnapped = true;
    } else {
      const cam = this.camera;
      const fovFactor = (H * 1.15) / (2 * Math.tan(cam.fov / 2));
      const scale = (fovFactor / cam.distance) * (this.zoomScale || 1.0);
      const x2 = (mx - W / 2 - this.panX) / Math.max(0.001, scale);
      const y2 = (H / 2 + this.panY - my) / Math.max(0.001, scale);
      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);
      const txApprox = (Math.abs(cosY) > 0.1 ? x2 / cosY : x2);
      const worldX = txApprox + cam.target.x;
      const worldY = (Math.abs(cosP) > 0.1 ? (y2 + txApprox * sinY * sinP) / cosP : y2) + cam.target.y;
      displayPrice = yToPrice(worldY, data);

      const progress = Math.min(1.0, Math.max(0.0, (worldX / 864) + 0.5));
      const estMin = Math.round(progress * 1410);
      const hh = String(Math.floor(estMin / 60)).padStart(2, '0');
      const mm = String(estMin % 60).padStart(2, '0');
      const bLetter = String.fromCharCode(65 + Math.min(25, Math.floor(estMin / 30)));
      timeLabel = `${hh}:${mm} [${bLetter}]`;
    }

    const priceStr = `$${displayPrice.toFixed(cfg.digits)}`;

    // 4. Badge Prezzo sull'asse destro
    const pw = 84, ph = 20;
    const px = Math.min(W - pw - 6, Math.max(6, W - pw - 10));
    const py = Math.min(H - ph - 4, Math.max(4, my - ph / 2));

    ctx.fillStyle = isSnapped ? 'rgba(0, 245, 200, 0.95)' : 'rgba(8, 14, 24, 0.92)';
    ctx.strokeStyle = isSnapped ? '#ffffff' : '#00f5c8';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 4);
    else ctx.rect(px, py, pw, ph);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isSnapped ? '#020610' : '#00f5c8';
    ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(priceStr, px + pw / 2, py + 13.5);

    // 5. Badge Tempo sull'asse inferiore
    const tw = 86, th_b = 18;
    const tx = Math.min(W - tw - 4, Math.max(4, mx - tw / 2));
    const ty = H - th_b - 6;

    ctx.fillStyle = 'rgba(8, 14, 24, 0.92)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(tx, ty, tw, th_b, 4);
    else ctx.rect(tx, ty, tw, th_b);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(timeLabel, tx + tw / 2, ty + 12.5);

    // 6. Se agganciato a un nodo reale di Order Flow: mini pillola dati fluttuante
    if (isSnapped && nearest) {
      const tipText = `Vol: ${nearest.vol || 0} | Δ: ${nearest.delta > 0 ? '+' : ''}${nearest.delta || 0} (${nearest.isBuyDominant ? 'Buy' : 'Sell'})`;
      ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
      const tipW = ctx.measureText(tipText).width + 12;
      const tipH = 18;
      const tipX = Math.min(W - tipW - 8, Math.max(8, mx + 12));
      const tipY = Math.max(8, my - tipH - 8);

      ctx.fillStyle = 'rgba(4, 9, 18, 0.94)';
      ctx.strokeStyle = nearest.isBuyDominant ? '#00f5c8' : '#ff007f';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(tipX, tipY, tipW, tipH, 4);
      else ctx.rect(tipX, tipY, tipW, tipH);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = nearest.isBuyDominant ? '#00f5c8' : '#ff3399';
      ctx.textAlign = 'left';
      ctx.fillText(tipText, tipX + 6, tipY + 12);
    }

    ctx.restore();
  }

  // ── H2. INTERACTIVE ANALYSIS DRAWING & MEASUREMENT SYSTEM ──
  _renderAnalysisLines(W, H) {
    const { ctx } = this;
    const data = this.cloudData;
    const cfg = (data && data.cfg) || { digits: 2, step: 0.25 };
    const step = cfg.step || 0.25;

    const allLines = [...this.analysisLines];
    if (this.currentDrawingLine) {
      allLines.push(this.currentDrawingLine);
    }
    if (allLines.length === 0) {
      this._clearLinesBtnRect = null;
      return;
    }

    ctx.save();

    for (let i = 0; i < allLines.length; i++) {
      const line = allLines[i];
      const p1 = line.p1;
      const p2 = line.p2;
      if (!p1 || !p2) continue;

      const isCurrent = (line === this.currentDrawingLine);

      // Calcola i prezzi ai due estremi con proiezione inversa completa yaw+pitch
      const cam = this.camera;
      const fovFactor = (H * 1.15) / (2 * Math.tan(cam.fov / 2));
      const scale = (fovFactor / cam.distance) * (this.zoomScale || 1.0);
      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);

      const x2_1 = (p1.x - W / 2 - this.panX) / Math.max(0.001, scale);
      const y2_1 = (H / 2 + this.panY - p1.y) / Math.max(0.001, scale);
      const tx1 = Math.abs(cosY) > 0.1 ? x2_1 / cosY : x2_1;
      const wY1 = (Math.abs(cosP) > 0.1 ? (y2_1 + tx1 * sinY * sinP) / cosP : y2_1) + cam.target.y;
      const price1 = yToPrice(wY1, data);

      const x2_2 = (p2.x - W / 2 - this.panX) / Math.max(0.001, scale);
      const y2_2 = (H / 2 + this.panY - p2.y) / Math.max(0.001, scale);
      const tx2 = Math.abs(cosY) > 0.1 ? x2_2 / cosY : x2_2;
      const wY2 = (Math.abs(cosP) > 0.1 ? (y2_2 + tx2 * sinY * sinP) / cosP : y2_2) + cam.target.y;
      const price2 = yToPrice(wY2, data);

      const deltaPts = price2 - price1;
      const ticks = Math.round(deltaPts / step);
      const isUp = deltaPts >= 0;
      const strokeColor = isCurrent ? '#ffd700' : (isUp ? '#00f5c8' : '#ff3366');

      // 1. Tracciamento Linea Laser con Glow
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = isCurrent ? 1.8 : 2.2;
      if (isCurrent) ctx.setLineDash([6, 3]);
      else ctx.setLineDash([]);

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;

      // 2. Nodi di ancoraggio agli estremi
      ctx.fillStyle = '#060c16';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.0;

      ctx.beginPath();
      ctx.arc(p1.x, p1.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(p2.x, p2.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 3. Floating Telemetry Badge al punto medio della linea
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const badgeText = `${isUp ? '▲ +' : '▼ '}${deltaPts.toFixed(1)} pt (${ticks > 0 ? '+' : ''}${ticks} tk)`;

      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      const bw = ctx.measureText(badgeText).width + 12;
      const bh = 18;
      const bx = midX - bw / 2;
      const by = midY - bh - 6;

      ctx.fillStyle = 'rgba(6, 12, 22, 0.94)';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 4);
      else ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = strokeColor;
      ctx.textAlign = 'center';
      ctx.fillText(badgeText, bx + bw / 2, by + 12.5);
    }

    // Banner Cliccabile in alto a sinistra quando le linee sono attive
    const lineCount = this.analysisLines.length;
    const bannerText = `📏 LINEE ANALISI: ${lineCount}  |  🗑️ ELIMINA TUTTE (CANC / BACKSPACE)`;
    ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
    const bnW = ctx.measureText(bannerText).width + 22;
    const bnH = 24;
    const bx = 16, by = 16;
    this._clearLinesBtnRect = { x: bx, y: by, w: bnW, h: bnH };

    const isHovered = this.mousePos &&
      this.mousePos.x >= bx && this.mousePos.x <= bx + bnW &&
      this.mousePos.y >= by && this.mousePos.y <= by + bnH;

    ctx.fillStyle = isHovered ? 'rgba(255, 51, 102, 0.28)' : 'rgba(8, 14, 26, 0.94)';
    ctx.strokeStyle = isHovered ? '#ff3366' : 'rgba(255, 51, 102, 0.65)';
    ctx.lineWidth = isHovered ? 1.6 : 1.1;
    ctx.shadowColor = 'rgba(255, 51, 102, 0.4)';
    ctx.shadowBlur = isHovered ? 10 : 4;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bnW, bnH, 5);
    else ctx.rect(bx, by, bnW, bnH);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = isHovered ? '#ffffff' : '#ff3366';
    ctx.textAlign = 'left';
    ctx.fillText(bannerText, bx + 11, by + 16);

    ctx.restore();
  }

  // ── I. 3D ORIENTATION GIZMO (Bottom Left Corner) ──
  _renderOrientationGizmo(W, H) {
    const { ctx } = this;
    const gx = 52, gy = H - 52;
    const len = 28;

    ctx.save();
    const axes = [
      { x: len, y: 0, z: 0, color: '#ff3366', label: 'X (Tempo)' },
      { x: 0, y: len, z: 0, color: '#00f5c8', label: 'Y (Prezzo)' },
      { x: 0, y: 0, z: len, color: '#ffd700', label: 'Z (Delta)' }
    ];

    axes.forEach(a => {
      // Rotate local gizmo vectors with camera angles
      const cosY = Math.cos(this.camera.yaw), sinY = Math.sin(this.camera.yaw);
      const x1 = a.x * cosY - a.z * sinY;
      const z1 = a.x * sinY + a.z * cosY;
      const y1 = a.y;

      const cosP = Math.cos(this.camera.pitch), sinP = Math.sin(this.camera.pitch);
      const y2 = y1 * cosP - z1 * sinP;
      const x2 = x1;

      ctx.strokeStyle = a.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + x2, gy - y2);
      ctx.stroke();

      ctx.fillStyle = a.color;
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.fillText(a.label[0], gx + x2 * 1.25 - 2, gy - y2 * 1.25 + 3);
    });

    ctx.fillStyle = '#5c728a';
    ctx.font = '500 8.5px "JetBrains Mono", monospace';
    ctx.fillText('VOLUMATH 5D QUANTUM MATRIX', gx + 36, gy + 4);

    ctx.restore();
  }
}

// ── 7. EXPOSE TO GLOBAL NAMESPACE (Drop-in Replacement for TPORenderer) ──
window.VOLUMATH = window.VOLUMATH || {};
window.VOLUMATH.TPORenderer = VoluMathQuantum3D;
window.VOLUMATH.VoluMathQuantum3D = VoluMathQuantum3D;
window.VOLUMATH.generateQuantumPointCloud = generateQuantumPointCloud;
window.VOLUMATH.buildKdeManifoldMesh = buildKdeManifoldMesh;
window.VOLUMATH.getSessionElapsedBrackets = getSessionElapsedBrackets;
window.VOLUMATH.getPriceYScale = getPriceYScale;
window.VOLUMATH.priceToY = priceToY;
window.VOLUMATH.DEFAULT_PALETTE_16 = DEFAULT_PALETTE_16;
window.VOLUMATH.PALETTE_PRESETS = PALETTE_PRESETS;
window.VOLUMATH.QUANTUM_THEMES = QUANTUM_THEMES;

// Auto-Resize gestito internamente da VoluMathQuantum3D._bindControls() con requestRender() (zero duplicati)

})();
