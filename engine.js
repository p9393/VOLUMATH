// engine.js — Volumath Institutional Data Engine
console.log("[Volumath] engine.js caricato correttamente");

const ASSET_BASELINES = {
  BTCUSD: { price: 67245.50, high: 68650.00, low: 65850.00, vpoc: 67200.00, tpoc: 67210.00, dpoc: 67205.00, tickSize: 1.0,    gridStep: 25.0,  logMult: 4, instThreshold: 5,  squeeze: 86, cumWall: +1450, delta: +1450, instDelta: +18200, rawDelta: +2150, vol: 94500, shape: 'D-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  USTEC:  { price: 31255.00, high: 31395.00, low: 31115.00, vpoc: 31256.00, tpoc: 31256.00, dpoc: 31255.50, tickSize: 0.25,   gridStep: 1.0,   logMult: 4, instThreshold: 20, squeeze: 84, cumWall: +911, delta: +1850, instDelta: +17900, rawDelta: +2054, vol: 89400, shape: 'b-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  US500:  { price: 7824.00,  high: 7856.00,  low: 7794.00,  vpoc: 7824.50, tpoc: 7824.50, dpoc: 7824.25, tickSize: 0.25,   gridStep: 0.25,  logMult: 4, instThreshold: 15, squeeze: 72, cumWall: +620, delta: +1120, instDelta: +11400, rawDelta: +1500, vol: 54200, shape: 'P-Shape', evr: 'BULLISH PRESSURE' },
  ES:     { price: 7824.00,  high: 7856.00,  low: 7794.00,  vpoc: 7824.50, tpoc: 7824.50, dpoc: 7824.25, tickSize: 0.25,   gridStep: 0.25,  logMult: 4, instThreshold: 15, squeeze: 82, cumWall: +850, delta: +1240, instDelta: +14200, rawDelta: +1800, vol: 78500, shape: 'P-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  MES:    { price: 7824.00,  high: 7856.00,  low: 7794.00,  vpoc: 7824.50, tpoc: 7824.50, dpoc: 7824.25, tickSize: 0.25,   gridStep: 0.25,  logMult: 4, instThreshold: 50, squeeze: 82, cumWall: +850, delta: +1240, instDelta: +14200, rawDelta: +1800, vol: 78500, shape: 'P-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  NQ:     { price: 31255.00, high: 31395.00, low: 31115.00, vpoc: 31256.00, tpoc: 31256.00, dpoc: 31255.50, tickSize: 0.25,   gridStep: 1.0,   logMult: 4, instThreshold: 15, squeeze: 84, cumWall: +911, delta: +1850, instDelta: +17900, rawDelta: +2054, vol: 89400, shape: 'b-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  MNQ:    { price: 31255.00, high: 31395.00, low: 31115.00, vpoc: 31256.00, tpoc: 31256.00, dpoc: 31255.50, tickSize: 0.25,   gridStep: 1.0,   logMult: 4, instThreshold: 50, squeeze: 84, cumWall: +911, delta: +1850, instDelta: +17900, rawDelta: +2054, vol: 89400, shape: 'b-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  YM:     { price: 51550.0,  high: 51850.0,  low: 51250.0,  vpoc: 51552.0, tpoc: 51552.0, dpoc: 51551.0, tickSize: 1.0,    gridStep: 5.0,   logMult: 4, instThreshold: 15, squeeze: 76, cumWall: +540, delta: +940,  instDelta: +9800,  rawDelta: +1150, vol: 41200, shape: 'b-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  MYM:    { price: 51550.0,  high: 51850.0,  low: 51250.0,  vpoc: 51552.0, tpoc: 51552.0, dpoc: 51551.0, tickSize: 1.0,    gridStep: 5.0,   logMult: 4, instThreshold: 50, squeeze: 76, cumWall: +540, delta: +940,  instDelta: +9800,  rawDelta: +1150, vol: 41200, shape: 'b-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  RTY:    { price: 2868.00,  high: 2878.00,  low: 2858.00,  vpoc: 2868.20, tpoc: 2868.20, dpoc: 2868.00, tickSize: 0.10,   gridStep: 0.5,   logMult: 4, instThreshold: 15, squeeze: 70, cumWall: +320, delta: +640,  instDelta: +6200,  rawDelta: +850,  vol: 31500, shape: 'D-Shape', evr: 'BULLISH PRESSURE' },
  M2K:    { price: 2868.00,  high: 2878.00,  low: 2858.00,  vpoc: 2868.20, tpoc: 2868.20, dpoc: 2868.00, tickSize: 0.10,   gridStep: 0.5,   logMult: 4, instThreshold: 50, squeeze: 70, cumWall: +320, delta: +640,  instDelta: +6200,  rawDelta: +850,  vol: 31500, shape: 'D-Shape', evr: 'BULLISH PRESSURE' },
  GC:     { price: 4160.00,  high: 4172.00,  low: 4148.00,  vpoc: 4160.50, tpoc: 4160.50, dpoc: 4160.20, tickSize: 0.10,   gridStep: 0.5,   logMult: 5, instThreshold: 10, squeeze: 88, cumWall: +850, delta: +2140, instDelta: +16300, rawDelta: +1800, vol: 62400, shape: 'D-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  MGC:    { price: 4160.00,  high: 4172.00,  low: 4148.00,  vpoc: 4160.50, tpoc: 4160.50, dpoc: 4160.20, tickSize: 0.10,   gridStep: 0.5,   logMult: 5, instThreshold: 50, squeeze: 88, cumWall: +850, delta: +2140, instDelta: +16300, rawDelta: +1800, vol: 62400, shape: 'D-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  CL:     { price: 88.70,    high: 89.80,    low: 87.60,    vpoc: 88.65,   tpoc: 88.65,   dpoc: 88.60,   tickSize: 0.01,   gridStep: 0.1,   logMult: 2, instThreshold: 5,  squeeze: 62, cumWall: +180, delta: +320,  instDelta: +3100,  rawDelta: +480,  vol: 19800, shape: 'P-Shape', evr: 'BULLISH PRESSURE' },
  MCL:    { price: 88.70,    high: 89.80,    low: 87.60,    vpoc: 88.65,   tpoc: 88.65,   dpoc: 88.60,   tickSize: 0.01,   gridStep: 0.1,   logMult: 2, instThreshold: 20, squeeze: 62, cumWall: +180, delta: +320,  instDelta: +3100,  rawDelta: +480,  vol: 19800, shape: 'P-Shape', evr: 'BULLISH PRESSURE' },
  '6E':   { price: 1.12425,  high: 1.12750,  low: 1.12150,  vpoc: 1.12400, tpoc: 1.12400, dpoc: 1.12410, tickSize: 0.00005,gridStep: 0.0001, logMult: 5, instThreshold: 10, squeeze: 68, cumWall: +450, delta: +820,  instDelta: +6400,  rawDelta: +1200, vol: 24500, shape: 'D-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  US30:   { price: 51550.0,  high: 51630.0,  low: 51470.0,  vpoc: 51552.0, tpoc: 51552.0, dpoc: 51551.0, tickSize: 1.0,    gridStep: 10.0,  logMult: 4, instThreshold: 15, squeeze: 76, cumWall: +540, delta: +940,  instDelta: +9800,  rawDelta: +1150, vol: 41200, shape: 'b-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  DE40:   { price: 24984.50, high: 25080.00, low: 24890.00, vpoc: 24980.00, tpoc: 24982.00, dpoc: 24978.00, tickSize: 0.5,    gridStep: 2.5,   logMult: 4, instThreshold: 10, squeeze: 58, cumWall: -280, delta: -430,  instDelta: -5200,  rawDelta: -650,  vol: 38100, shape: 'B-Shape', evr: 'INSTITUTIONAL DISTRIBUTION ⚠' },
  XAUUSD: { price: 4160.00,  high: 4172.00,  low: 4148.00,  vpoc: 4160.50, tpoc: 4160.50, dpoc: 4160.20, tickSize: 0.01,   gridStep: 0.5,   logMult: 5, instThreshold: 10, squeeze: 88, cumWall: +850, delta: +2140, instDelta: +16300, rawDelta: +1800, vol: 62400, shape: 'D-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  EURUSD: { price: 1.12425,  high: 1.12750,  low: 1.12150,  vpoc: 1.12400, tpoc: 1.12400, dpoc: 1.12410, tickSize: 0.0001,  gridStep: 0.0001, logMult: 5, instThreshold: 5,  squeeze: 68, cumWall: +450, delta: +820,  instDelta: +6400,  rawDelta: +1200, vol: 24500, shape: 'D-Shape', evr: 'INSTITUTIONAL ACCUMULATION ⚡' },
  XTIUSD: { price: 88.70,    high: 89.80,    low: 87.60,    vpoc: 88.65,   tpoc: 88.65,   dpoc: 88.60,   tickSize: 0.01,   gridStep: 0.1,   logMult: 2, instThreshold: 5,  squeeze: 62, cumWall: +180, delta: +320,  instDelta: +3100,  rawDelta: +480,  vol: 19800, shape: 'P-Shape', evr: 'BULLISH PRESSURE' },
  EURAUD: { price: 1.64200,  high: 1.64650,  low: 1.63800,  vpoc: 1.64180, tpoc: 1.64190, dpoc: 1.64170, tickSize: 0.00001,gridStep: 0.0001, logMult: 4, instThreshold: 5,  squeeze: 45, cumWall: +95,  delta: +180,  instDelta: +1600,  rawDelta: +290,  vol: 11400, shape: 'D-Shape', evr: 'ABSORPTION / NEUTRAL' },
  USDJPY: { price: 148.800,  high: 149.300,  low: 148.200,  vpoc: 148.750, tpoc: 148.780, dpoc: 148.760, tickSize: 0.001,  gridStep: 0.01,  logMult: 4, instThreshold: 50, squeeze: 65, cumWall: -320, delta: -610,  instDelta: -5900,  rawDelta: -820,  vol: 32600, shape: 'b-Shape', evr: 'BEARISH PRESSURE' },
  CHFJPY: { price: 172.600,  high: 173.200,  low: 172.100,  vpoc: 172.550, tpoc: 172.580, dpoc: 172.560, tickSize: 0.001,  gridStep: 0.01,  logMult: 4, instThreshold: 50, squeeze: 52, cumWall: +140, delta: +220,  instDelta: +2100,  rawDelta: +340,  vol: 16900, shape: 'D-Shape', evr: 'ABSORPTION / NEUTRAL' }
};

const ASSETS = {};
Object.keys(ASSET_BASELINES).forEach(sym => {
  const b = ASSET_BASELINES[sym];
  const isForex = (sym === 'EURUSD' || sym === 'EURAUD');
  const dec = isForex ? 5 : (sym === 'USDJPY' || sym === 'CHFJPY') ? 3 : (sym === 'USTEC' || sym === 'US500' || sym === 'XAUUSD' || sym === 'BTCUSD') ? 2 : 2;

  // Pre-popola una distribuzione gaussiana realistica nel footprint per il profilo TPO iniziale (35 livelli)
  const fp = {};
  const steps = 35;
  const pStep = (b.high - b.low) / steps;
  for (let i = 0; i <= steps; i++) {
    const p = b.low + i * pStep;
    const dist = Math.abs(p - b.vpoc);
    const range = b.high - b.low;
    const gauss = Math.exp(-Math.pow(dist / (range * 0.26 || 1), 2));
    const v = Math.round(120 + 2400 * gauss);
    const buyFrac = b.delta >= 0 ? (0.52 + 0.15 * Math.random()) : (0.42 + 0.1 * Math.random());
    fp[p.toFixed(dec)] = {
      v: v,
      b: Math.round(v * buyFrac),
      s: Math.round(v * (1 - buyFrac))
    };
  }

  // Costruisce la serie storica di 60 campioni per il Flow Radar
  const histInst = [];
  const histRetail = [];
  for (let k = 0; k < 60; k++) {
    const t = k / 60;
    const noise = Math.sin(t * Math.PI * 3) * (b.instDelta * 0.3);
    histInst.push(Math.round(b.instDelta * (0.4 + 0.6 * t) + noise));
    histRetail.push(Math.round(b.rawDelta * (0.5 + 0.5 * t) + noise * 0.2));
  }

  // Costruisce i periodi Dalton split [ A ] .. [ M ]
  const rng = b.high - b.low;
  const tpoPeriodsConfig = [
    { letter: 'A', lo: 0.08, hi: 0.35, color: '#00b4d8' },
    { letter: 'B', lo: 0.28, hi: 0.58, color: '#00e676' },
    { letter: 'C', lo: 0.45, hi: 0.68, color: '#69f0ae' },
    { letter: 'D', lo: 0.65, hi: 0.94, color: '#00f5c8' },
    { letter: 'E', lo: 0.62, hi: 0.88, color: '#ff9f00' },
    { letter: 'F', lo: 0.58, hi: 0.82, color: '#ffd700' },
    { letter: 'G', lo: 0.50, hi: 0.76, color: '#ff6b35' },
    { letter: 'H', lo: 0.44, hi: 0.65, color: '#9d72ff' },
    { letter: 'I', lo: 0.32, hi: 0.54, color: '#e040fb' },
    { letter: 'J', lo: 0.24, hi: 0.46, color: '#ff4081' },
    { letter: 'K', lo: 0.28, hi: 0.52, color: '#00e676' },
    { letter: 'L', lo: 0.40, hi: 0.60, color: '#00b4d8' },
    { letter: 'M', lo: 0.48, hi: 0.58, color: '#ffd700', active: true }
  ];

  const tpoPeriods = tpoPeriodsConfig.map(p => ({
    letter: p.letter,
    low: +(b.low + rng * p.lo).toFixed(dec),
    high: +(b.low + rng * p.hi).toFixed(dec),
    color: p.color,
    active: !!p.active
  }));

  ASSETS[sym] = {
    name: sym,
    price: b.price,
    tickSize: b.tickSize,
    gridStep: b.gridStep,
    logMult: b.logMult,
    instThreshold: b.instThreshold,
    squeeze: b.squeeze,
    cumWall: b.cumWall,
    sessions: [{
      label: 'CURRENT SESSION',
      sessionDate: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`,
      startTime: '00:00',
      isCurrent: true,
      delta: b.delta,
      rawDelta: b.rawDelta,
      instDelta: b.instDelta,
      quality: 1.0,
      effort: 74.5,
      result: 62.0,
      vol: b.vol,
      dedup: 0.6,
      evr: b.evr,
      historyInst: histInst,
      historyRetail: histRetail,
      vpoc: b.vpoc,
      tpoc: b.tpoc,
      dpoc: b.dpoc,
      high: b.high,
      low: b.low,
      wall: Math.round(b.cumWall * 0.9),
      sWall: b.cumWall >= 0 ? 'BUY ABSORPTION' : 'SELL RESISTANCE',
      topTail: 2,
      botTail: 1,
      shape: b.shape,
      ibx: 2.8,
      ibxDir: '↑',
      topTrap: {
        price: b.high,
        delta: Math.abs(Math.round(b.instDelta * 0.28)),
        triggered: true,
        desc: 'TOP ABSORBED [TRAPPED BUYERS]'
      },
      botTrap: {
        price: b.low,
        delta: -Math.abs(Math.round(b.instDelta * 0.22)),
        triggered: false,
        desc: 'BOT ABSORBED [TRAPPED SELLERS]'
      },
      footprint: fp,
      tpoPeriods: tpoPeriods
    }]
  };
});

// Inizializza l'oggetto globale VOLUMATH PRIMA del caricamento degli altri script
window.VOLUMATH = window.VOLUMATH || {};
window.VOLUMATH.ASSETS = ASSETS;
window.ASSETS = ASSETS;

// Simulated live price noise — smooth random walk, clamped to session range
// Logica di simulazione rimossa — Solo bridge MT5 attivo

function getEVRClass(evr) {
  if (!evr) return 'neutral';
  const up = evr.toUpperCase();
  if (up.includes('ACCUM') || up.includes('ASSORBIMENTO') || up.includes('BULL') || up.includes('BUY')) return 'accum';
  if (up.includes('DISTRIB') || up.includes('BEAR') || up.includes('SELL')) return 'distrib';
  return 'neutral';
}


function formatPrice(asset, price) {
  if (asset === 'EURUSD' || asset === 'EURAUD') return price.toFixed(5);
  if (asset === 'USDJPY' || asset === 'CHFJPY') return price.toFixed(3);
  if (asset === 'XTIUSD') return price.toFixed(2);
  return price.toLocaleString('it-IT', {minimumFractionDigits:2, maximumFractionDigits:2});
}

function formatVol(v) {
  if (Math.abs(v) >= 1000000) return (v/1000000).toFixed(2)+'M';
  if (Math.abs(v) >= 1000) return (v/1000).toFixed(1)+'K';
  return v.toString();
}

function sign(v) { return v > 0 ? '+' : ''; }

// ── QUANTUM INSTITUTIONAL SQUEEZE ENGINE ──
// Calcola la probabilità di compressione istituzionale basandosi su:
// C1. Compressione volumetrica nella Value Area (distanza dal Golden POC)
// C2. Coiling di Sforzo Wyckoff (Effort elevato su Result ridotto)
// C3. Dominanza del flusso istituzionale a blocchi
// C4. Muro di assorbimento dell'Order Book & Tails di rigetto
// Include filtro EMA temporal smoothing per evitare oscillazioni/flickering tra tick.
function computeInstitutionalSqueeze(a, s, price) {
  if (!a || !s) return 75;
  const tickSz = a.tickSize || 0.25;
  const p = (typeof price === 'number') ? price : (a.price || 7824);

  // 1. Volumetric Compression (C1: Vicinanza al Golden POC / Fair Value)
  const vah = s.vah || (s.high - 5);
  const val = s.val || (s.low + 5);
  const vaRange = Math.max(tickSz * 4, Math.abs(vah - val));
  const poc = s.vpoc || ((vah + val) / 2);
  const distFromPoc = Math.abs(p - poc);
  const normDist = Math.min(1.0, distFromPoc / (vaRange * 0.55));
  const cCompression = Math.max(0.0, 1.0 - normDist); // 1.0 al centro d'asta, decresce ai margini

  // 2. Effort vs Result Coiling (C2: Massa volumetrica densa con scarso spostamento di prezzo)
  const eff = Math.min(100, Math.max(0, s.effort || 72));
  const res = Math.min(100, Math.max(0, s.result || 60));
  const erCoil = Math.min(1.0, Math.max(0.0, (eff - 45) / 45));
  const resDamp = Math.min(1.0, Math.max(0.0, (90 - res) / 50));
  const cEffort = (erCoil * 0.6 + resDamp * 0.4);

  // 3. Institutional Dominance (C3: Quota di contratti pesanti accumulati)
  const totalFlow = Math.abs(s.rawDelta || 0) + Math.abs(s.instDelta || 0) || 1;
  const cInst = Math.min(1.0, Math.max(0.0, Math.abs(s.instDelta || 0) / totalFlow));

  // 4. Order Book Absorption Cushion (C4: Presenza di muretto passivo o tails di rigetto)
  const wallFactor = Math.min(1.0, Math.abs(s.wall || 0) / 600);
  const tailFactor = ((s.topTail || 0) + (s.botTail || 0)) > 0 ? 0.8 : 0.2;
  const cWall = (wallFactor * 0.7 + tailFactor * 0.3);

  // Calcolo Target Squeeze Score (Combinazione lineare pesata, range operativo 35% - 94%)
  const rawTarget = 35 + (cCompression * 28) + (cEffort * 18) + (cInst * 14) + (cWall * 10);
  const clampedTarget = Math.max(25, Math.min(95, Math.round(rawTarget)));

  // Filtro EMA (Exponential Moving Average): garantisce transizioni dolci ed elimina il jitter
  if (typeof a._smoothSqueeze !== 'number') {
    a._smoothSqueeze = (typeof a.squeeze === 'number' && a.squeeze > 0) ? a.squeeze : clampedTarget;
  }
  const alpha = 0.05; // 5% per tick: fluido, reattivo ma privo di scatti improvvisi
  a._smoothSqueeze = (a._smoothSqueeze * (1 - alpha)) + (clampedTarget * alpha);
  a.squeeze = Math.round(a._smoothSqueeze);

  // Memorizza i coefficienti per telemetria diagnostica nel Cockpit
  a._sqMetrics = {
    cCompression: +(cCompression).toFixed(2),
    cEffort: +(cEffort).toFixed(2),
    cInst: +(cInst).toFixed(2),
    cWall: +(cWall).toFixed(2),
    target: clampedTarget
  };

  return a.squeeze;
}

// ── QUANTUM 3D TOPOLOGICAL PHASE-SPACE CLASSIFIER ──
// Classifica in tempo reale la nuvola tridimensionale nei 5 archetipi quantistici:
// 1. ELLISSOIDE GRAVITAZIONALE (Equilibrio radiale / Mean Reversion)
// 2. NASTRO ELICOIDALE (Vortice direzionale TWAP / Trend)
// 3. CLESSIDRA A DOPPIO LOBO (Transizione bimodale & Liquidity Vacuum)
// 4. IMBUTO DI ASSORBIMENTO (Iceberg stop trap & Squeeze Reversal)
// 5. NEBULOSA DISPERSA (Dispersione frattale / Assenza di guida istituzionale)
function computeTopologicalClassification(a, s, price) {
  if (!a || !s) {
    return {
      active: 'ellipsoid',
      confidence: 75,
      name: '🪐 ELLISSOIDE GRAVITAZIONALE',
      symbol: '🪐',
      desc: 'Consenso istituzionale bilaterale. Il nucleo centrale POC esercita massima attrazione gravitazionale.',
      action: 'MEAN REVERSION — Compra VAL, Vendi VAH. Target POC.',
      scores: { ellipsoid: 75, ribbon: 10, hourglass: 8, funnel: 5, nebula: 2 },
      metrics: {
        zDisplacement: '±0.0 px [NEUTRO]',
        coreGravity: '75% CONCENTRATA',
        vaPosition: 'IN VALUE AREA (70%)',
        pocTrinityDelta: 0.0
      }
    };
  }

  const p = (typeof price === 'number') ? price : (a.price || 7824);
  const high = s.high || (p + 10);
  const low = s.low || (p - 10);
  const range = Math.max(a.tickSize * 4 || 1.0, high - low);
  const vah = s.vah || (high - range * 0.15);
  const val = s.val || (low + range * 0.15);
  const vpoc = s.vpoc || ((vah + val) / 2);
  const tpoc = s.tpoc || vpoc;
  const dpoc = s.dpoc || vpoc;

  // 1. Posizionamento POC e Prezzo nel Range [0 = Minimo, 1 = Massimo]
  const pocPos = Math.max(0, Math.min(1, (vpoc - low) / range));
  const pricePos = Math.max(0, Math.min(1, (p - low) / range));
  const inVA = (p >= val && p <= vah);

  // 2. Flusso e Delta Imbalance
  const rawD = s.rawDelta || 0;
  const instD = s.instDelta || 0;
  const totalFlow = Math.abs(rawD) + Math.abs(instD) || 1;
  const instRatio = Math.abs(instD) / totalFlow;
  const sq = a.squeeze || 75;
  const eff = s.effort || 70;
  const res = s.result || 60;
  const vol = s.vol || s.totalVol || 30000;

  // ── Sforzo e Coefficienti dei 5 Archetipi ──
  // A. Ellissoide Gravitazionale
  // Massima densità quando POC è centrale (0.38 - 0.62), prezzo in VA, delta non estremo
  const centerPocFit = Math.max(0, 1 - Math.abs(pocPos - 0.5) * 3.2);
  const vaPriceFit = inVA ? 1.0 : Math.max(0, 1 - Math.min(Math.abs(p - vah), Math.abs(p - val)) / (range * 0.25));
  const balanceDeltaFit = Math.max(0, 1 - Math.abs(rawD) / 4000);
  let rawEllipsoid = 20 + (centerPocFit * 45) + (vaPriceFit * 25) + (balanceDeltaFit * 10);

  // B. Nastro Elicoidale (Trend Vortex)
  // Prezzo su estremo range (>0.80 o <0.20), forte delta istituzionale concorde
  const trendPosFit = (pricePos > 0.80 || pricePos < 0.20) ? 1.0 : (pricePos > 0.70 || pricePos < 0.30) ? 0.6 : 0.1;
  const strongDeltaFit = Math.min(1.0, (Math.abs(instD) + Math.abs(rawD)) / 2500);
  const directionalAgreement = ((pricePos > 0.6 && instD > 0) || (pricePos < 0.4 && instD < 0)) ? 1.0 : 0.3;
  let rawRibbon = 5 + (trendPosFit * 45) + (strongDeltaFit * 35) + (directionalAgreement * 15);

  // C. Clessidra a Doppio Lobo (Transizione Bimodale)
  // Bimodalità tra TPOC e VPOC / range ampio / prezzo tra due addensamenti
  const pocSeparation = Math.min(1.0, Math.abs(tpoc - vpoc) / (range * 0.25 || 1));
  const wideRangeFit = Math.min(1.0, range / ((a.tickSize || 0.25) * 80));
  const ibExpansion = (s.ibBroken) ? 0.9 : 0.3;
  let rawHourglass = 5 + (pocSeparation * 50) + (wideRangeFit * 25) + (ibExpansion * 20);

  // D. Imbuto di Assorbimento (Trappola Iceberg & Squeeze Reversal)
  // Divergenza Wyckoff (Alto sforzo, poco risultato), presence tails/trappole, squeeze alto
  const wyckoffDivergence = Math.max(0, (eff - res) / 50);
  const tailTrapFit = ((s.topTail || 0) + (s.botTail || 0) > 0 || (s.topTrap || s.botTrap)) ? 1.0 : 0.2;
  const squeezeHighFit = Math.max(0, (sq - 70) / 25);
  const wallAbsorptionFit = Math.min(1.0, Math.abs(s.wall || 0) / 500);
  let rawFunnel = 5 + (wyckoffDivergence * 35) + (tailTrapFit * 30) + (squeezeHighFit * 20) + (wallAbsorptionFit * 15);

  // E. Nebulosa Dispersa (Caotica / Flat)
  // Basso volume, assenza di flusso istituzionale, nessun POC dominante
  const lowVolFit = (vol < 18000) ? Math.max(0, (18000 - vol) / 18000) : 0.05;
  const lowInstFit = (Math.abs(instD) < 150) ? 0.8 : 0.1;
  let rawNebula = 2 + (lowVolFit * 60) + (lowInstFit * 38);

  // Normalizzazione a somma 100%
  const sumRaw = rawEllipsoid + rawRibbon + rawHourglass + rawFunnel + rawNebula;
  const pEll = Math.max(1, Math.round((rawEllipsoid / sumRaw) * 100));
  const pRib = Math.max(1, Math.round((rawRibbon / sumRaw) * 100));
  const pHou = Math.max(1, Math.round((rawHourglass / sumRaw) * 100));
  const pFun = Math.max(1, Math.round((rawFunnel / sumRaw) * 100));
  let pNeb = Math.max(1, 100 - (pEll + pRib + pHou + pFun));
  if (pNeb < 1) pNeb = 1;

  // Smoothing esponenziale per evitare flickering
  if (!a._topoScores) {
    a._topoScores = { ellipsoid: pEll, ribbon: pRib, hourglass: pHou, funnel: pFun, nebula: pNeb };
  } else {
    const smAlpha = 0.08;
    a._topoScores.ellipsoid = Math.round(a._topoScores.ellipsoid * (1 - smAlpha) + pEll * smAlpha);
    a._topoScores.ribbon = Math.round(a._topoScores.ribbon * (1 - smAlpha) + pRib * smAlpha);
    a._topoScores.hourglass = Math.round(a._topoScores.hourglass * (1 - smAlpha) + pHou * smAlpha);
    a._topoScores.funnel = Math.round(a._topoScores.funnel * (1 - smAlpha) + pFun * smAlpha);
    a._topoScores.nebula = Math.max(1, 100 - (a._topoScores.ellipsoid + a._topoScores.ribbon + a._topoScores.hourglass + a._topoScores.funnel));
  }

  // Identificazione dell'archetipo dominante
  const finalScores = a._topoScores;
  const archetypes = [
    { key: 'ellipsoid', score: finalScores.ellipsoid, name: '🪐 ELLISSOIDE GRAVITAZIONALE', sym: '🪐',
      desc: 'Consenso istituzionale bilaterale. Il nucleo centrale POC esercita massima attrazione gravitazionale.',
      action: 'MEAN REVERSION — Compra VAL, Vendi VAH. Target POC.' },
    { key: 'ribbon', score: finalScores.ribbon, name: '🌪️ NASTRO ELICOIDALE (VORTEX)', sym: '🌪️',
      desc: 'Iniziativa algoritmica TWAP/VWAP unidirezionale. Asse Z in forte traslazione volumetrica.',
      action: 'TREND RIDE — Segui la traslazione del nastro. Usa la scia come trailing stop.' },
    { key: 'hourglass', score: finalScores.hourglass, name: '⏳ CLESSIDRA A DOPPIO LOBO', sym: '⏳',
      desc: 'Migrazione di valore con vuoto di liquidità centrale (Vacuum Bridge). Due baricentri separati.',
      action: 'VACUUM BREAKOUT — Opera nei lobi o cavalca il transito rapido attraverso il collo.' },
    { key: 'funnel', score: finalScores.funnel, name: '🧲 IMBUTO DI ASSORBIMENTO', sym: '🧲',
      desc: 'Muro passivo Iceberg e trader intrappolati all\'estremo. Imminente Squeeze Reversal.',
      action: 'SQUEEZE REVERSAL — Entra contro i trader intrappolati. Stop 1 tick dietro il vertice.' },
    { key: 'nebula', score: finalScores.nebula, name: '☁️ NEBULOSA DISPERSA', sym: '☁️',
      desc: 'Dispersione frattale a basso volume. Assenza di memoria o guida istituzionale Tier 1.',
      action: 'STANDBY / FLAT — Mercato privo di edge volumetrico. Attendere compattazione.' }
  ];

  archetypes.sort((x, y) => y.score - x.score);
  const activeTop = archetypes[0];

  // Calcolo metriche di supporto Spazio delle Fasi 3D
  const zPx = (rawD / 60).toFixed(1);
  const zDispStr = rawD > 50 ? `+${zPx} px [BUY FORWARD]` : rawD < -50 ? `${zPx} px [SELL REAR]` : `±0.0 px [NEUTRO BILATERALE]`;
  const coreGravStr = `${Math.min(98, Math.max(35, Math.round(centerPocFit * 50 + vaPriceFit * 45)))}% ${centerPocFit > 0.6 ? 'CONCENTRATA' : 'ESPANSIONE'}`;
  const vaPosStr = (p > vah) ? 'ABOVE VAH (PREZZO ESTERNO)' : (p < val) ? 'BELOW VAL (PREZZO ESTERNO)' : 'IN VALUE AREA (70%)';
  const trinityDelta = Math.abs(tpoc - vpoc) + Math.abs(vpoc - dpoc);

  return {
    active: activeTop.key,
    confidence: activeTop.score,
    name: activeTop.name,
    symbol: activeTop.sym,
    desc: activeTop.desc,
    action: activeTop.action,
    scores: finalScores,
    metrics: {
      zDisplacement: zDispStr,
      coreGravity: coreGravStr,
      vaPosition: vaPosStr,
      pocTrinityDelta: +(trinityDelta).toFixed(2)
    }
  };
}


// ── REGISTRAZIONE DINAMICA AUTOMATICA CONTRATTI CME FUTURES ──
window.registerDynamicCmeAsset = function(sym, price) {
  if (!sym || ASSETS[sym]) return;
  const isMicro = sym.startsWith('M');
  const isForex = (sym.includes('6E') || sym.includes('EUR') || sym.includes('6J') || sym.includes('JPY'));
  const tickSize = isForex ? 0.00005 : (sym.includes('CL') || sym.includes('OIL')) ? 0.01 : (sym.includes('YM') || sym.includes('US30')) ? 1.0 : (sym.includes('GC') || sym.includes('RTY')) ? 0.10 : 0.25;
  const gridStep = tickSize === 0.25 ? 0.25 : tickSize === 1.0 ? 5.0 : tickSize === 0.1 ? 0.5 : 0.05;
  
  const fp = {};
  for (let i = 0; i <= 20; i++) {
    const p = price + (i - 10) * tickSize;
    fp[p.toFixed(2)] = { v: 10, b: 5, s: 5 };
  }
  
  ASSETS[sym] = {
    name: sym,
    price: price,
    tickSize: tickSize,
    gridStep: gridStep,
    logMult: 4,
    instThreshold: isMicro ? 50 : 15,
    sessions: [{
      date: new Date().toISOString().split('T')[0],
      open: price, high: price, low: price, close: price,
      vpoc: price, tpoc: price, dpoc: price,
      vol: 10, delta: 0, instDelta: 0, rawDelta: 0,
      footprint: fp,
      historyInst: [0],
      historyRetail: [0],
      tpoPeriods: [{ letter: 'A', low: price - 2, high: price + 2, color: '#00b4d8', active: true }]
    }]
  };
  
  // Aggiunge lo strumento in automatico al menu a tendina dell'interfaccia
  const sel = document.getElementById('terminalAssetSelect');
  if (sel && !sel.querySelector(`option[value="${sym}"]`)) {
    const opt = document.createElement('option');
    opt.value = sym;
    opt.textContent = `${sym} — CME Futures`;
    sel.appendChild(opt);
  }
  console.log(`[VoluMath Engine] 🌟 Nuovo strumento Futures CME auto-caricato: ${sym} @ ${price}`);
};

// ════════════════════════════════════════════════════════════
// ── DATA CONNECTOR ARCHITECTURE (RITHMIC / CQG / TRADOVATE)
// ════════════════════════════════════════════════════════════
class DataConnector {
  constructor(provider = 'binance_l2', credentials = {}, options = {}) {
    this.provider = provider.toLowerCase();
    this.credentials = credentials;
    this.options = options;
    this.ws = null;
    this.status = 'disconnected';
    this.subscriptions = new Set();
    this._manualDisconnect = false;
  }

  disconnect() {
    this._manualDisconnect = true;
    if (this._connTimeout) clearTimeout(this._connTimeout);
    if (this.ws) {
      this.ws.onmessage = null;
      this.ws.onclose = null;
      this.ws.onerror = null;
      try { this.ws.close(); } catch(e) {}
      this.ws = null;
    }
    this.status = 'disconnected';
    console.log(`[DataConnector] 🔴 Disconnessione manuale da ${this.provider.toUpperCase()}`);
  }

  ping() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'ping', time: Date.now() }));
    }
  }

  connect() {
    this._manualDisconnect = false;
    this.status = 'connecting';
    console.log(`[DataConnector] Inizializzazione connessione a ${this.provider.toUpperCase()}...`);
    
    // Gateway locale unificato VoluMath v9.0
    let defaultWs = 'ws://127.0.0.1:8888';
    if (typeof location !== 'undefined' && location && location.host) {
      defaultWs = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
    }
    const endpoint = this.options.customUrl || (this.credentials && this.credentials.server && this.credentials.server.startsWith('ws') ? this.credentials.server : defaultWs);

    try {
      console.log(`[DataConnector] Tentativo di connessione Gateway WebSocket a: ${endpoint}`);
      this.ws = new WebSocket(endpoint);
      
      this.ws.onopen = () => {
        if (this._connTimeout) clearTimeout(this._connTimeout);
        this.status = 'connected';
        console.log(`[DataConnector] 🟢 Gateway WebSocket connesso con successo (${this.provider.toUpperCase()}).`);
        
        // Seleziona provider attivo sul Gateway server
        const activeSym = (window.VOLUMATH && window.VOLUMATH.currentAsset) || 'ES';
        this.ws.send(JSON.stringify({
          action: 'select_provider',
          provider: this.provider,
          credentials: this.credentials,
          symbol: activeSym
        }));

        this._onConnect();
        this.ping();
      };

      this.ws.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          this._handleMessage(data);
        } catch(err) { 
          console.warn("[DataConnector] Errore parsing messaggio:", err); 
        }
      };

      this.ws.onerror = (err) => {
        if (this._connTimeout) clearTimeout(this._connTimeout);
        this.status = 'error';
        console.error(`[DataConnector] 🔴 Errore WebSocket verso ${endpoint}. Il server Gateway è attivo?`);
      };

      this.ws.onclose = (event) => {
        if (this._connTimeout) clearTimeout(this._connTimeout);
        this.status = 'disconnected';
        console.log(`[DataConnector] 🟡 Connessione Gateway chiusa (Codice: ${event.code}).`);
        
        // Auto-reconnect se non disconnesso manualmente
        if (!this._manualDisconnect) {
          setTimeout(() => {
            if (this.status === 'disconnected' && !this._manualDisconnect) {
              console.log('[DataConnector] Tentativo di riconnessione automatica...');
              this.connect();
            }
          }, 3500);
        }
      };

      // Timeout di sicurezza: se dopo 4 secondi non siamo connessi
      this._connTimeout = setTimeout(() => {
        if (this.status === 'connecting') {
          this.status = 'error';
          console.error("[DataConnector] 🔴 Timeout connessione Gateway: porta 8888 non raggiungibile.");
          if (this.ws) this.disconnect();
        }
      }, 4000);

    } catch(err) {
      console.error(`[DataConnector] 🔴 Errore di connessione:`, err);
      this.status = 'error';
    }
  }

  _onConnect() {
    console.log(`[DataConnector] Sottoscrizione flussi per provider ${this.provider.toUpperCase()}...`);
    const cur = (window.VOLUMATH && window.VOLUMATH.currentAsset) || window.currentAsset || 'ES';
    this.subscriptions.add(cur);
    this.subscriptions.forEach(sym => this.subscribe(sym));
  }

  subscribe(symbol) {
    if (!symbol) return;
    this.subscriptions.add(symbol);
    if (this.status !== 'connected' || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    
    console.log(`[DataConnector] 📡 Richiesta flusso Order Flow L2 per: ${symbol}`);
    this.ws.send(JSON.stringify({ action: 'select_provider', provider: this.provider, symbol: symbol }));
    this.ws.send(JSON.stringify({ action: 'subscribe_symbol', symbol: symbol }));
  }

  _mapSymbol(rawSym) {
    if (!rawSym) return 'ES';
    let s = String(rawSym).toUpperCase().trim();
    if (s.includes('.')) s = s.split('.')[0];
    if (s.includes('#')) s = s.replace(/#/g, '');
    if (s.includes('+')) s = s.replace(/\+/g, '');
    
    if (s.includes('BTC')) return 'BTCUSD';
    
    // Micro E-mini vs E-mini S&P 500
    if (s.startsWith('MES') || s === 'MES') return (ASSETS['MES'] ? 'MES' : 'ES');
    if (s.startsWith('ES') || s === 'ES' || s.includes('US500') || s.includes('SPX') || s.includes('SP500') || s.startsWith('EP')) return (ASSETS['ES'] ? 'ES' : 'US500');

    // Micro E-mini vs E-mini Nasdaq 100
    if (s.startsWith('MNQ') || s === 'MNQ') return (ASSETS['MNQ'] ? 'MNQ' : 'NQ');
    if (s.startsWith('NQ') || s === 'NQ' || s.includes('USTEC') || s.includes('NAS100') || s.includes('NDX') || s.startsWith('ENQ')) return (ASSETS['NQ'] ? 'NQ' : 'USTEC');

    // Micro vs E-mini Dow Jones 30
    if (s.startsWith('MYM') || s === 'MYM') return (ASSETS['MYM'] ? 'MYM' : 'YM');
    if (s.startsWith('YM') || s === 'YM' || s.includes('US30') || s.includes('DJI') || s.includes('DOW')) return (ASSETS['YM'] ? 'YM' : 'US30');

    // Micro vs E-mini Russell 2000
    if (s.startsWith('M2K') || s === 'M2K') return (ASSETS['M2K'] ? 'M2K' : 'RTY');
    if (s.startsWith('RTY') || s === 'RTY' || s.includes('RUSSELL')) return (ASSETS['RTY'] ? 'RTY' : 'RTY');

    // Micro vs Standard Gold Futures
    if (s.startsWith('MGC') || s === 'MGC') return (ASSETS['MGC'] ? 'MGC' : 'GC');
    if (s.startsWith('GC') || s === 'GC' || s.includes('GOLD') || s.includes('XAU')) return (ASSETS['GC'] ? 'GC' : 'XAUUSD');

    // Micro vs Standard Crude Oil Futures
    if (s.startsWith('MCL') || s === 'MCL') return (ASSETS['MCL'] ? 'MCL' : 'CL');
    if (s.startsWith('CL') || s === 'CL' || s.includes('OIL') || s.includes('WTI') || s.includes('XTI')) return (ASSETS['CL'] ? 'CL' : 'XTIUSD');

    // Euro FX Futures CME
    if (s.startsWith('6E') || s === '6E' || s.includes('EURUSD')) return (ASSETS['6E'] ? '6E' : 'EURUSD');
    if (s.startsWith('6J') || s === '6J' || s.includes('USDJPY')) return 'USDJPY';
    if (s.includes('DAX') || s.includes('DE40') || s.includes('GER40') || s.includes('GER30') || s.startsWith('FDAX')) return 'DE40';
    if (s.includes('EURAUD')) return 'EURAUD';
    if (s.includes('CHFJPY')) return 'CHFJPY';
    return s;
  }

  // ── NORMALIZZAZIONE DATI UNIVERSALE ──
  _handleMessage(rawMsg) {
    if (!rawMsg) return;

    // 1. Telemetria e Ping round-trip
    if (rawMsg.type === 'pong') {
      const now = Date.now();
      const sendTime = rawMsg.pingTime || rawMsg.time || now;
      const lat = Math.max(0.4, (now - sendTime));
      const latStr = `${lat.toFixed(1)} ms`;

      const pingTxt = document.getElementById('connPingTxt');
      if (pingTxt) pingTxt.textContent = latStr;
      const latDisp = document.getElementById('latencyDisplay');
      if (latDisp) latDisp.textContent = `${lat.toFixed(1)}ms`;
      return;
    }

    // 1b. Telemetria e Ping round-trip
    if (rawMsg.type === 'bridge_status') {
      const tag = document.getElementById('statusBridgeTag');
      const dot = document.getElementById('statusBridgeDot');
      const txt = document.getElementById('statusBridgeText');
      if (rawMsg.mt5_connected) {
        if (tag) tag.className = 'status-indicator-tag positive';
        if (dot) dot.className = 'status-dot-pulse green';
        if (txt) txt.textContent = `MT5 BRIDGE ONLINE (${rawMsg.mt5_clients || 1} EA)`;
      } else {
        if (tag) tag.className = 'status-indicator-tag neutral';
        if (dot) dot.className = 'status-dot-pulse red';
        if (txt) txt.textContent = rawMsg.text || 'MT5 BRIDGE DISCONNESSO';
      }
      return;
    }

    if (rawMsg.type === 'telemetry') {
      const tpsTxt = document.getElementById('connTpsTxt');
      if (tpsTxt) tpsTxt.textContent = `${rawMsg.tps || 0} TPS`;
      const tpsDisp = document.getElementById('ticksDisplay');
      if (tpsDisp && rawMsg.ticksReceived) tpsDisp.textContent = Number(rawMsg.ticksReceived).toLocaleString();
      return;
    }

    // 2. Profondità di mercato Level 2 (20x20 DOM Depth)
    if (rawMsg.type === 'depth') {
      window.currentDepth = rawMsg;
      if (typeof window.updateDOMDepth === 'function') {
        window.updateDOMDepth(rawMsg);
      }
      return;
    }

    // 3. Provider status notification
    if (rawMsg.type === 'provider_status' || rawMsg.type === 'provider_changed' || rawMsg.type === 'status') {
      if (rawMsg.status) {
        this.status = rawMsg.status;
      }
      const pStatus = document.getElementById('connPopupStatus');
      if (pStatus) {
        const provName = (rawMsg.provider || this.provider).toUpperCase();
        if (rawMsg.status === 'connected') {
          pStatus.textContent = `${provName} CONNECTED ●`;
          pStatus.style.color = 'var(--green)';
        } else if (rawMsg.status === 'connecting') {
          pStatus.textContent = `${provName} CONNECTING...`;
          pStatus.style.color = 'var(--gold)';
        } else {
          pStatus.textContent = `${provName} DISCONNECTED ●`;
          pStatus.style.color = 'var(--red)';
        }
      }
      if (typeof window.syncUIConnectionStatus === 'function') {
        window.syncUIConnectionStatus();
      }
      return;
    }

    // 4. Tick Normalization
    let tick = null;
    if (rawMsg.type === 'tick') {
      const mappedSym = this._mapSymbol(rawMsg.symbol);
      const price = Number(rawMsg.price || rawMsg.last || rawMsg.bid || 0);
      const vol = Number(rawMsg.vol || rawMsg.volume || rawMsg.size || 1);
      let side = rawMsg.side;
      if (!side) {
        if (rawMsg.ask && price >= rawMsg.ask) side = 'buy';
        else if (rawMsg.bid && price <= rawMsg.bid) side = 'sell';
        else side = 'buy';
      }
      tick = { symbol: mappedSym, price: price, vol: Math.max(1, vol), side: side };
    } else {
      switch(this.provider) {
        case 'rithmic':   tick = this._parseRithmic(rawMsg); break;
        case 'cqg':       tick = this._parseCQG(rawMsg); break;
        case 'tradovate': tick = this._parseTradovate(rawMsg); break;
        case 'dxfeed':    tick = this._parseDxFeed(rawMsg); break;
        case 'icmarkets_mt5':
        case 'mt5':       tick = this._parseMT5(rawMsg); break;
        default: break;
      }
    }
    
    if (tick && ASSETS[tick.symbol]) {
      this._dispatchTick(tick);
    } else if (tick) {
      const fallbackSym = this._mapSymbol(tick.symbol);
      if (ASSETS[fallbackSym]) {
        tick.symbol = fallbackSym;
        this._dispatchTick(tick);
      }
    }
  }

  _parseRithmic(msg) {
    if (!msg) return null;
    if (msg.type === 'tick') {
      const sym = this._mapSymbol(msg.symbol);
      const price = Number(msg.price || msg.last || 0);
      const vol = Number(msg.vol || msg.size || 1);
      const side = msg.side || (msg.aggressor === 'B' ? 'buy' : 'sell');
      return { symbol: sym, price: price, vol: vol, side: side };
    }
    if (msg.p || msg.price) {
      const sym = this._mapSymbol(msg.sym || msg.symbol);
      return { symbol: sym, price: Number(msg.p || msg.price), vol: Number(msg.s || msg.vol || 1), side: msg.aggressor === 'B' ? 'buy' : 'sell' };
    }
    return null;
  }
  _parseCQG(msg) {
    if (!msg || !msg.Trade) return null;
    const sym = this._mapSymbol(msg.Contract);
    return { symbol: sym, price: Number(msg.Trade.Price), vol: Number(msg.Trade.Volume || 1), side: msg.Trade.Side === 1 ? 'buy' : 'sell' };
  }
  _parseTradovate(msg) {
    if (!msg || !msg.price) return null;
    const sym = this._mapSymbol(msg.contractId);
    return { symbol: sym, price: Number(msg.price), vol: Number(msg.volume || 1), side: msg.bidTick ? 'sell' : 'buy' };
  }
  _parseDxFeed(msg) {
    if (!msg || !msg.price) return null;
    const sym = this._mapSymbol(msg.eventSymbol);
    return { symbol: sym, price: Number(msg.price), vol: Number(msg.size || 1), side: msg.dayVolumeDiff > 0 ? 'buy' : 'sell' };
  }
  _parseMT5(msg) {
    if (!msg || msg.type !== 'tick') return null;
    const sym = this._mapSymbol(msg.symbol);
    const price = Number(msg.last > 0 ? msg.last : msg.bid);
    const side = (price >= msg.ask) ? 'buy' : 'sell';
    return { symbol: sym, price: price, vol: Number(msg.vol > 0 ? msg.vol : 1), side: side };
  }

  // ── ROUTING AL MOTORE VOLUMATH ──
  _dispatchTick(tick) {
    if (!ASSETS[tick.symbol] && tick.price > 0) {
      if (typeof window.registerDynamicCmeAsset === 'function') {
        window.registerDynamicCmeAsset(tick.symbol, tick.price);
      }
    }
    const a = ASSETS[tick.symbol];
    if (!a) return;
    const s = a.sessions[0];
    const isForex = (tick.symbol === 'EURUSD' || tick.symbol === 'EURAUD' || tick.symbol === 'USDJPY' || tick.symbol === 'CHFJPY');
    const dec = isForex ? 5 : 2;

    // ── 0. Controllo automatico Mezzanotte (00:00 Rollover) ──
    const nowD = new Date();
    const todayStr = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, '0')}-${String(nowD.getDate()).padStart(2, '0')}`;
    if (s.sessionDate && s.sessionDate !== todayStr) {
      if (typeof executeEngineMidnightReset === 'function') {
        executeEngineMidnightReset(false);
      }
      if (window.tpoRenderer && typeof window.tpoRenderer.resetSessionToMidnight === 'function') {
        window.tpoRenderer.resetSessionToMidnight(false);
      }
    }

    // ── 1. Aggiorna prezzo live ──
    a.price = tick.price;

    // ── 2. Aggiorna high/low ──
    if (s.high === 0 || s.low === 999999) {
      s.high = s.low = tick.price;
      s.vpoc = s.tpoc = s.dpoc = tick.price;
    } else {
      if (tick.price > s.high) s.high = tick.price;
      if (tick.price < s.low)  s.low  = tick.price;
    }

    // ── 3. Volume totale ──
    s.vol += tick.vol;

    // ── 4. Delta order flow (Institutional vs Retail) ──
    const threshold = a.instThreshold || 10;
    const instSize  = tick.vol >= threshold ? tick.vol : 0;
    const rawSize   = tick.vol < threshold  ? tick.vol : 0;
    if (tick.side === 'buy') {
      s.delta     += tick.vol;
      s.instDelta += instSize;
      s.rawDelta  += rawSize;
    } else {
      s.delta     -= tick.vol;
      s.instDelta -= instSize;
      s.rawDelta  -= rawSize;
    }

    // ── 5. Wall ──
    s.wall = Math.round(s.instDelta * 0.05);

    // ── 5.1 QUANTUM EVR SENSOR: METRICHE NUVOLA 3D & ORDER FLOW ──
    const totalInst = Math.abs(s.instDelta) || 0;
    const totalRaw  = Math.abs(s.rawDelta)  || 1;
    const instRatio = totalInst / (totalInst + totalRaw + 1); // Dominanza istituzionale 0.0 -> 1.0

    // Effort: Massa Volumetrica (R) concentrata nei nodi della nuvola 3D
    // Misura l'intensità della pressione volumetrica rispetto alla capienza del cluster
    const clusterFlow = Math.min(1.0, Math.abs(s.delta) / 1500);
    const baseEffort = 68 + (instRatio * 20) + (clusterFlow * 10);
    s.effort = Math.min(98, Math.max(45, Math.round(baseEffort)));

    // Result: Dislocamento Spaziale del Prezzo (Y) nella sessione
    // Misura quanta escursione verticale nello spazio 3D ha prodotto questa massa volumetrica
    const sessionRange = (s.high - s.low) || (a.gridStep * 10);
    const priceDisp = Math.abs(tick.price - ((s.high + s.low) / 2));
    const dispRatio = Math.min(1.0, (priceDisp / (sessionRange * 0.5)));
    const baseResult = 48 + (dispRatio * 38);
    s.result = Math.min(95, Math.max(30, Math.round(baseResult)));

    // Rapporto di Efficienza Quantistica E/R
    const erRatio = +(s.effort / Math.max(1, s.result)).toFixed(2);

    s.quality = Math.min(1.0, Math.max(0.5, (instRatio * 1.25)));
    s.dedup   = +(0.4 + (Math.abs(s.delta) % 5) * 0.1).toFixed(1);

    // ── 5.2 QUANTUM EVR SENSOR STATUS (Coerenza Dinamica) ──
    if (erRatio >= 1.25) {
      // Alto sforzo volumetrico con minimo spostamento: Assorbimento di liquidità
      s.evr = s.instDelta >= 0 ? 'ASSORBIMENTO QUANTISTICO BUY ⚡' : 'ASSORBIMENTO QUANTISTICO SELL ⚡';
    } else if (erRatio <= 0.85) {
      // Minimo sforzo per ampia espansione di prezzo: Rottura/Espansione direzionale
      s.evr = s.delta >= 0 ? 'ESPANSIONE DIREZIONALE BULL 🚀' : 'ESPANSIONE DIREZIONALE BEAR 🚀';
    } else {
      // Rotazione bilanciata con accumulo/distribuzione costante
      s.evr = s.instDelta >= 0 ? 'ACCUMULO ISTITUZIONALE NUVOLA' : 'DISTRIBUZIONE ISTITUZIONALE NUVOLA';
    }

    // ── 6. Footprint (Order Flow Bid/Ask Cluster Accumulation) ──
    const pKey = tick.price.toFixed(dec);
    if (!s.footprint[pKey]) s.footprint[pKey] = { v: 0, b: 0, s: 0 };
    s.footprint[pKey].v += tick.vol;
    if (tick.side === 'buy') s.footprint[pKey].b += tick.vol;
    else s.footprint[pKey].s += tick.vol;

    // ── 6.1 INSTITUTIONAL VPOC (Volume Point of Control from Footprint) ──
    // Tracks the exact price level with the highest accumulated session volume
    if (!s._maxVpocVol || s.footprint[pKey].v > s._maxVpocVol) {
      s._maxVpocVol = s.footprint[pKey].v;
      s.vpoc = Number(pKey);
    }

    // ── 6.2 INSTITUTIONAL DPOC (Delta Point of Control from Footprint) ──
    // Tracks the price level with the maximum net delta imbalance
    const lvlDelta = Math.abs(s.footprint[pKey].b - s.footprint[pKey].s);
    if (!s._maxDpocDelta || lvlDelta > s._maxDpocDelta) {
      s._maxDpocDelta = lvlDelta;
      s.dpoc = Number(pKey);
    }

    // ── 6.3 SYNC TPOC, VPOC, VAH, VAL CON LA NUVOLA 3D ──
    if (window.tpoRenderer && window.tpoRenderer.cloudData) {
      const cd = window.tpoRenderer.cloudData;
      if (typeof cd.pocPrice === 'number') {
        s.tpoc = cd.pocPrice;
        if (!s._maxVpocVol || s._maxVpocVol < 100) s.vpoc = cd.pocPrice;
      }
      if (typeof cd.vahPrice === 'number') s.vah = cd.vahPrice;
      if (typeof cd.valPrice === 'number') s.val = cd.valPrice;
    }

    // ── 6.4 DYNAMIC INSTITUTIONAL SQUEEZE SCORE (Unified Model) ──
    a.squeeze = computeInstitutionalSqueeze(a, s, tick.price);

    // ── 7.1 ORDER FLOW TRAP DETECTION ENGINE ──
    const range = (s.high - s.low) || (a.gridStep * 10);
    const nearHigh = (s.high - tick.price) <= (range * 0.08);
    const nearLow  = (tick.price - s.low)  <= (range * 0.08);
    const now = Date.now();

    // Trap High: Prezzo sui massimi con delta positivo ma rigetto a ribasso
    if (nearHigh && s.instDelta > 400 && tick.side === 'sell') {
      if (!s.topTrap || !s.topTrap.triggered || (now - (s.topTrap.lastTime || 0) > 12000)) {
        s.topTrap = {
          price: s.high,
          delta: Math.abs(Math.round(s.instDelta * 0.35)),
          triggered: true,
          lastTime: now,
          desc: 'TOP ABSORBED [TRAPPED BUYERS]'
        };
        if (typeof window.triggerTrapNotification === 'function') {
          window.triggerTrapNotification('top', tick.symbol, s.topTrap);
        }
      }
    }

    // Trap Low: Prezzo sui minimi con delta negativo ma assorbimento a rialzo
    if (nearLow && s.instDelta < -400 && tick.side === 'buy') {
      if (!s.botTrap || !s.botTrap.triggered || (now - (s.botTrap.lastTime || 0) > 12000)) {
        s.botTrap = {
          price: s.low,
          delta: -Math.abs(Math.round(s.instDelta * 0.35)),
          triggered: true,
          lastTime: now,
          desc: 'BOT ABSORBED [TRAPPED SELLERS]'
        };
        if (typeof window.triggerTrapNotification === 'function') {
          window.triggerTrapNotification('bot', tick.symbol, s.botTrap);
        }
      }
    }

    // ── 8. Aggiorna la UI con Throttling (Max 10 FPS) ──
    if (!this._lastRender) this._lastRender = 0;
    if (!this._lastHistUpdate) this._lastHistUpdate = 0;

    // Aggiorna buffer storici ogni secondo
    if (now - this._lastHistUpdate > 1000) {
        s.historyInst.push(s.instDelta);
        s.historyRetail.push(s.rawDelta);
        if (s.historyInst.length > 60) s.historyInst.shift();
        if (s.historyRetail.length > 60) s.historyRetail.shift();
        this._lastHistUpdate = now;
    }

    if (now - this._lastRender > 80) {
        if (typeof window.updateUI === 'function') {
            window.updateUI(tick.symbol);
        }
        if (typeof window.createBubble === 'function') {
            window.createBubble(tick.symbol, tick.side, tick.vol);
        }
        if (typeof window._onLiveTick === 'function') {
            window._onLiveTick(tick.symbol, tick.price, tick.vol, tick.side);
        }
        this._lastRender = now;
    }
  }
}

// ── RITHMIC BULENOX AUTO-CONNECTOR ──
// Crea e connette in automatico al gateway Rithmic Bulenox
function createRithmicConnector() {
  const dc = new DataConnector('rithmic', { username: 'BX07109', password: '', server: 'Bulenox' });
  return dc;
}

// ── 00:00 MIDNIGHT ROLLOVER & SESSION RESET ENGINE ──
function executeEngineMidnightReset(force = false) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const todayStr = `${y}-${m}-${d}`;

  let didReset = false;
  Object.keys(ASSETS).forEach(sym => {
    const a = ASSETS[sym];
    if (!a || !a.sessions || !a.sessions[0]) return;
    const s = a.sessions[0];

    if (s.sessionDate !== todayStr || force) {
      didReset = true;
      if (!a.historySessions) a.historySessions = [];
      if (s.vol > 0) {
        a.historySessions.unshift({
          date: s.sessionDate || todayStr,
          vol: s.vol,
          delta: s.delta,
          high: s.high,
          low: s.low,
          vpoc: s.vpoc
        });
        if (a.historySessions.length > 7) a.historySessions.pop();
      }

      s.sessionDate = todayStr;
      s.startTime = '00:00';
      s.vol = 0;
      s.delta = 0;
      s.instDelta = 0;
      s.rawDelta = 0;
      s.wall = 0;
      s._maxVpocVol = 0;
      const baseObj = ASSET_BASELINES[sym];
      const resetP = (force && baseObj) ? baseObj.price : a.price;
      const resetVpoc = (force && baseObj) ? (baseObj.vpoc || baseObj.price) : a.price;
      a.price = resetP;
      s.high = resetP;
      s.low = resetP;
      s.vpoc = resetVpoc;
      s.tpoc = resetVpoc;
      s.dpoc = resetVpoc;
      s.effort = 62;
      s.result = 54;
      s.quality = 1.0;
      s.evr = 'SESSIONE 00:00 AVVIATA — ACCUMULO LIQUIDITÀ';
      s.footprint = {};
      if (s.topTrap) s.topTrap.triggered = false;
      if (s.botTrap) s.botTrap.triggered = false;
    }
  });

  if (didReset) {
    console.log(`[VOLUMATH ENGINE] 🌙 Sessione azzerata e ripartita da 00:00 per la data ${todayStr}`);
  }
  return didReset;
}

// Watchdog periodico ogni 5 secondi per intercettare lo scoccare della mezzanotte
setInterval(() => {
  const nowD = new Date();
  const todayStr = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, '0')}-${String(nowD.getDate()).padStart(2, '0')}`;
  const curAsset = window.currentAsset || 'ES';
  const a = ASSETS[curAsset];
  if (a && a.sessions && a.sessions[0] && a.sessions[0].sessionDate !== todayStr) {
    executeEngineMidnightReset(false);
    if (window.tpoRenderer && typeof window.tpoRenderer.resetSessionToMidnight === 'function') {
      window.tpoRenderer.resetSessionToMidnight(false);
    }
  }
}, 5000);

// Esporta le restanti funzioni nel namespace globale
window.VOLUMATH.executeEngineMidnightReset = executeEngineMidnightReset;
window.VOLUMATH.resetSessionToMidnight = function(force = true) {
  executeEngineMidnightReset(force);
  if (window.tpoRenderer && typeof window.tpoRenderer.resetSessionToMidnight === 'function') {
    window.tpoRenderer.resetSessionToMidnight(force);
  }
  if (typeof window.updateUI === 'function') {
    window.updateUI();
  }
  return true;
};

Object.assign(window.VOLUMATH, { getEVRClass, formatPrice, formatVol, sign, computeInstitutionalSqueeze, computeTopologicalClassification, DataConnector, executeEngineMidnightReset });


