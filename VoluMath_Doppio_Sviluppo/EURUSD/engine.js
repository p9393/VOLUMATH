// engine.js — Volumath Institutional Data Engine
console.log("[Volumath] engine.js caricato correttamente");

const ASSET_BASELINES = {
  EURUSD:  { 
    price: 0, 
    high: 0, 
    low: 999999, 
    vpoc: 0, 
    tpoc: 0, 
    dpoc: 0, 
    confluent_poc: 0, 
    vah: 0, 
    val: 0, 
    tickSize: 0.00001, 
    gridStep: 0.00005, 
    logMult: 4, 
    instThreshold: 10, 
    squeeze: 50, 
    cumWall: 0, 
    delta: 0, 
    instDelta: 0, 
    rawDelta: 0, 
    vol: 0, 
    shape: 'D', 
    evr: 'IN ATTESA DI FLUSSO MT5' 
  }
};

// Solo EURUSD — provider MT5 unico attivo

const ASSETS = {};
Object.keys(ASSET_BASELINES).forEach(sym => {
  const b = ASSET_BASELINES[sym];
  const isForex = (sym === 'EURUSD' || sym === 'EURAUD');
  const dec = isForex ? 5 : (sym === 'USDJPY' || sym === 'CHFJPY') ? 3 : (sym === 'EURUSD' || sym === 'EURUSD' || sym === 'XAUUSD' || sym === 'BTCUSD') ? 2 : 2;

  const fp = {};
  if (b.high > 0 && b.low < 999999 && b.high > b.low) {
    const steps = 35;
    const pStep = (b.high - b.low) / steps;
    for (let i = 0; i <= steps; i++) {
      const p = b.low + i * pStep;
      fp[p.toFixed(dec)] = { v: 0, b: 0, s: 0 };
    }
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

  // Costruisce i periodi M30 split [ A ] .. [ M ]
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
    digits: dec,
    sessions: [{
      label: 'CURRENT SESSION',
      vah: b.vah || 0,
      val: b.val || 0,
      confluent_poc: b.confluent_poc || 0,
      pocStatus: 'GOLDEN POC',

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
window.VOLUMATH.sessionMode = 'FULL_DAY';
window.VOLUMATH.ASSETS = ASSETS;
window.ASSETS = ASSETS;

// Pre-idratazione da localStorage per garantire continuità visiva assoluta anche su rete lenta o reconnect
try {
  if (typeof localStorage !== 'undefined') {
    const cachedBars = localStorage.getItem('volumath_last_m30_bars');
    if (cachedBars) {
      const parsed = JSON.parse(cachedBars);
      if (Array.isArray(parsed) && parsed.length > 0) {
        window.m30Bars = parsed;
        console.log(`[VoluMath] ⚡ Pre-caricate ${parsed.length} barre M30 reali da localStorage`);
      }
    }
  }
} catch (e) {}

// Simulated live price noise — smooth random walk, clamped to session range
// Logica di simulazione rimossa — Solo bridge MT5 attivo

function getEVRClass(evr) {
  if (!evr) return 'neutral';
  const up = evr.toUpperCase();
  // Controlla la polarità esplicita PRIMA del generico "ASSORBIMENTO", altrimenti "ASSORBIMENTO SELL" diventava verde ('accum')
  if (up.includes('BEAR') || up.includes('DISTRIB') || up.includes('SELL') || up.includes('PASSIVE SELLING')) return 'distrib';
  if (up.includes('BULL') || up.includes('ACCUM') || up.includes('BUY') || up.includes('PASSIVE BUYING')) return 'accum';
  return 'neutral';
}

function classifyEVRMetrics(s) {
  const src = s || {};
  const rawEff = (typeof src.effort === 'number' && src.effort > 0) ? src.effort : 100;
  const rawRes = (typeof src.result === 'number' && src.result > 0) ? src.result : 100;
  const erRatio = Number((rawEff / Math.max(1, rawRes)).toFixed(2));
  const hasDelta = (src.delta !== undefined && src.delta !== null && !isNaN(Number(src.delta)));
  const effDelta = hasDelta ? Number(src.delta) : Number(src.instDelta || 0);

  // 1) Espansione Trend reale: sia Effort sia Result sopra media e concordi (es. Effort 207% | Result 153%)
  if (rawEff >= 110 && rawRes >= 115 && erRatio > 0.85) {
    const isBull = effDelta >= 0;
    const col = isBull ? '#00e676' : '#ff1744';
    const word = isBull ? 'BULL' : 'BEAR';
    return {
      erRatio, effVal: rawEff, resVal: rawRes, effDelta,
      regime: 'expansion', direction: word, cls: isBull ? 'accum' : 'distrib', color: col,
      label: `ESPANSIONE TREND ${word} 🚀`,
      ratioHtml: `E/R ${erRatio.toFixed(2)} (ESPANSIONE TREND <span style="color:${col};font-weight:900;text-shadow:0 0 8px ${col}99">${word}</span> 🚀)`
    };
  }

  // 2) Assorbimento (alto Effort, basso Result): vince il lato PASSIVO (opposto al Delta aggressivo)
  if (erRatio >= 1.25) {
    if (effDelta < 0) {
      return {
        erRatio, effVal: rawEff, resVal: rawRes, effDelta,
        regime: 'absorption', direction: 'BUY', cls: 'accum', color: '#00f5c8',
        label: 'ASSORBIMENTO BUY ⚡',
        ratioHtml: `E/R ${erRatio.toFixed(2)} (ASSORBIMENTO <span style="color:#00f5c8;font-weight:900;text-shadow:0 0 8px #00f5c899">BUY</span> ⚡)`
      };
    }
    if (effDelta > 0) {
      return {
        erRatio, effVal: rawEff, resVal: rawRes, effDelta,
        regime: 'absorption', direction: 'SELL', cls: 'distrib', color: '#ff1744',
        label: 'ASSORBIMENTO SELL ⚡',
        ratioHtml: `E/R ${erRatio.toFixed(2)} (ASSORBIMENTO <span style="color:#ff1744;font-weight:900;text-shadow:0 0 8px #ff174499">SELL</span> ⚡)`
      };
    }
    return {
      erRatio, effVal: rawEff, resVal: rawRes, effDelta,
      regime: 'absorption', direction: 'NEUTRAL', cls: 'neutral', color: '#ffd700',
      label: 'ASSORBIMENTO BILANCIATO ⚡',
      ratioHtml: `E/R ${erRatio.toFixed(2)} (<span style="color:#ffd700;font-weight:900">ASSORBIMENTO</span> BILANCIATO ⚡)`
    };
  }

  // 3) Vuoto di Liquidita' (Air Pocket): basso Effort su ampio Result (E/R <= 0.85)
  if (erRatio <= 0.85) {
    const isBull = effDelta >= 0;
    const col = isBull ? '#c084fc' : '#ff5252';
    const word = isBull ? 'UP' : 'DOWN';
    return {
      erRatio, effVal: rawEff, resVal: rawRes, effDelta,
      regime: 'vacuum', direction: word, cls: 'neutral', color: col,
      label: `VUOTO LIQUIDITÀ ${word} 💨`,
      ratioHtml: `E/R ${erRatio.toFixed(2)} (<span style="color:${col};font-weight:900">VUOTO LIQUIDITÀ</span> ${word} 💨)`
    };
  }

  // 4) Basso Interesse / Quiete
  if (rawEff < 70 && rawRes < 85) {
    return {
      erRatio, effVal: rawEff, resVal: rawRes, effDelta,
      regime: 'low_interest', direction: 'NEUTRAL', cls: 'neutral', color: '#94a3b8',
      label: 'BASSO INTERESSE ⚖️',
      ratioHtml: `E/R ${erRatio.toFixed(2)} (<span style="color:#94a3b8;font-weight:900">BASSO INTERESSE</span> ⚖️)`
    };
  }

  // 5) Rotazione / Equilibrio
  if (effDelta === 0) {
    return {
      erRatio, effVal: rawEff, resVal: rawRes, effDelta,
      regime: 'balanced', direction: 'NEUTRAL', cls: 'neutral', color: '#ffd700',
      label: 'ROTAZIONE NEUTRA ⚖️',
      ratioHtml: `E/R ${erRatio.toFixed(2)} (<span style="color:#ffd700;font-weight:900">ROTAZIONE</span> NEUTRA ⚖️)`
    };
  }
  const isAcc = effDelta > 0;
  const col = isAcc ? '#00e676' : '#ff1744';
  const word = isAcc ? 'ACCUMULO' : 'DISTRIBUZIONE';
  return {
    erRatio, effVal: rawEff, resVal: rawRes, effDelta,
    regime: 'rotation', direction: isAcc ? 'BUY' : 'SELL', cls: isAcc ? 'accum' : 'distrib', color: col,
    label: `${word} ISTITUZIONALE ⚖️`,
    ratioHtml: `E/R ${erRatio.toFixed(2)} (<span style="color:${col};font-weight:900;text-shadow:0 0 8px ${col}99">${word}</span> ISTITUZIONALE ⚖️)`
  };
}


function formatPrice(asset, price) {
  if (typeof price !== 'number' || isNaN(price)) return '0,00000';
  return price.toLocaleString('it-IT', {minimumFractionDigits:5, maximumFractionDigits:5});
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

  // 0. Sinergia con la Topologia Nuvola 3D Manifold (Archetipo Spaziale Attivo)
  const topo = a.topology || (typeof computeTopologicalClassification === 'function' ? computeTopologicalClassification(a, s, p) : null);
  
  let cTopo = 0.65;
  let topoKey = 'ellipsoid';
  let topoName = '🪐 ELLISSOIDE GRAVITAZIONALE';
  let topoSymbol = '🪐';
  let topoPhase = 'COILING GRAVITAZIONALE · CARICA AL POC ⚡';
  let topoAction = 'PRE-SQUEEZE — Carica cinetica in accumulo attorno al Golden POC.';

  if (topo && topo.active) {
    topoKey = topo.active;
    topoName = topo.name || topoName;
    topoSymbol = topo.symbol || topoSymbol;

    if (topo.active === 'funnel') {
      // 🧲 Imbuto di Assorbimento: Iceberg trap all'estremo, massima carica cinetica
      cTopo = 0.95;
      topoPhase = 'SQUEEZE DA ASSORBIMENTO 🧲 · ICEBERG TRAP';
      topoAction = 'MASSIMA CARICA — Muro Iceberg attivo, imminente breakout o reversal violento.';
    } else if (topo.active === 'hourglass') {
      // ⏳ Clessidra a Doppio Lobo: Compressione bimodale pre-vacuum jump
      cTopo = 0.85;
      topoPhase = 'SQUEEZE BIMODALE ⏳ · VACUUM BREAKOUT';
      topoAction = 'COMPRESSIONE TRA LOBI — Imminente salto rapido attraverso il vuoto centrale.';
    } else if (topo.active === 'ellipsoid') {
      // 🪐 Ellissoide: Compressione radiale al POC (pre-squeeze)
      cTopo = 0.68;
      topoPhase = 'COILING GRAVITAZIONALE 🪐 · CARICA AL POC';
      topoAction = 'PRE-SQUEEZE — Equilibrio radiale, molla volumetrica in accumulo.';
    } else if (topo.active === 'diamond') {
      // 💠 Diamante Neutral-Extreme: Compressione a rombo pre-breakout
      cTopo = 0.88;
      topoPhase = 'COMPRESSIONE A ROMBO 💠 · DIAMOND SQUEEZE';
      topoAction = 'DIAMOND BREAKOUT — Massima compressione simmetrica, preparare rottura vertici.';
    } else if (topo.active === 'trilobe') {
      // 🔱 Trilobo Multi-Distribuzione: 3 nodi volumetrici con 2 vacuum bridge
      cTopo = 0.78;
      topoPhase = 'ROTATION MULTI-NODO 🔱 · 3 DISTRIBUZIONI';
      topoAction = 'MULTI-VA SCALPING — Rotazioni tra i 3 nodi volumetrici ad alta densità.';
    } else if (topo.active === 'ribbon') {
      // 🌪️ Nastro Elicoidale: Squeeze già rilasciato, espansione di volatilità lungo Z
      cTopo = 0.45;
      topoPhase = 'SQUEEZE RILASCIATO 🌪️ · TREND DIREZIONALE';
      topoAction = 'ESPANSIONE IN CORSO — L\'energia cinetica si sta scaricando lungo l\'asse Z in trend.';
    } else if (topo.active === 'nebula') {
      // ☁️ Nebulosa: Dispersione frattale, flat, zero energia
      cTopo = 0.18;
      topoPhase = 'ZERO SQUEEZE ☁️ · DISPERSIONE FRATTALE';
      topoAction = 'VOLATILITÀ PIATTA — Mercato rarefatto, assenza di iniziativa istituzionale.';
    }
  }

  // 1. Volumetric Compression (C1: Vicinanza al Golden POC / Fair Value)
  const baseP = (typeof p === 'number' && !isNaN(p) && p > 0) ? p : ((typeof s.high === 'number' && s.high > 0) ? s.high : 20000);
  const vah = (typeof s.vah === 'number' && s.vah > 0) ? s.vah : ((typeof s.high === 'number' && s.high > 0) ? s.high : (baseP + 15));
  const val = (typeof s.val === 'number' && s.val > 0) ? s.val : ((typeof s.low === 'number' && s.low > 0) ? s.low : (baseP - 15));
  const vaRange = Math.max(a.gridStep || 1.0, Math.abs(vah - val)) || 10;
  const poc = (typeof s.vpoc === 'number' && s.vpoc > 0) ? s.vpoc : ((vah + val) / 2);
  const distFromPoc = Math.abs((p || poc) - poc);
  const normDist = Math.min(1.0, distFromPoc / (vaRange * 0.55));
  const cCompression = Math.max(0.0, 1.0 - (isNaN(normDist) ? 0.5 : normDist)); // 1.0 al centro d'asta

  // 2. Effort vs Result Coiling (C2: Massa volumetrica densa con scarso spostamento di prezzo)
  const eff = Math.min(100, Math.max(0, s.effort || 72));
  const res = Math.min(100, Math.max(0, s.result || 60));
  const erCoil = Math.min(1.0, Math.max(0.0, (eff - 45) / 45));
  const resDamp = Math.min(1.0, Math.max(0.0, (90 - res) / 50));
  const cEffort = (erCoil * 0.6 + resDamp * 0.4);

  // 3. Institutional Dominance (C3: Quota di contratti pesanti accumulati)
  const totalFlow = Math.abs(s.rawDelta || 0) + Math.abs(s.instDelta || 0) || 1;
  const cInst = Math.min(1.0, Math.max(0.0, Math.abs(s.instDelta || 0) / totalFlow));

  // 4. Order Book Absorption Cushion (C4: Peak Level Wall coerente & tails di rigetto)
  const wallFactor = Math.min(1.0, Math.abs(s.wall || 0) / 1000);
  const tailFactor = ((s.topTail || 0) + (s.botTail || 0)) > 0 ? 0.8 : 0.2;
  const cWall = (wallFactor * 0.7 + tailFactor * 0.3);

  // Calcolo Target Squeeze Score (Combinazione lineare pesata, range operativo 20% - 95%)
  // Peso Topologico 3D: 32%, Compressione POC: 22%, Sforzo Wyckoff: 18%, Flusso Istituzionale: 16%, Muro/Trap: 12%
  const rawTarget = 15 + (cTopo * 32) + (cCompression * 22) + (cEffort * 16) + (cInst * 10) + (cWall * 7);
  const clampedTarget = Math.max(20, Math.min(95, Math.round(rawTarget)));

  // Filtro EMA (Exponential Moving Average): transizioni fluide ed assenza di flickering
  if (typeof a._smoothSqueeze !== 'number') {
    a._smoothSqueeze = (typeof a.squeeze === 'number' && a.squeeze > 0) ? a.squeeze : clampedTarget;
  }
  const alpha = 0.08;
  a._smoothSqueeze = (a._smoothSqueeze * (1 - alpha)) + (clampedTarget * alpha);
  a.squeeze = Math.round(a._smoothSqueeze);

  // Memorizza telemetria unificata completa per il Cockpit
  a._sqMetrics = {
    cTopology: +(cTopo).toFixed(2),
    cCompression: +(cCompression).toFixed(2),
    cEffort: +(cEffort).toFixed(2),
    cInst: +(cInst).toFixed(2),
    cWall: +(cWall).toFixed(2),
    archetype: topoKey,
    topoName: topoName,
    topoSymbol: topoSymbol,
    topoPhase: topoPhase,
    topoAction: topoAction,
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
function measureTopologyProfile(footprint) {
  if (!footprint || typeof footprint !== 'object') return null;
  const levels = Object.entries(footprint).map(([price, node]) => ({
    price: Number(price), vol: Number(node && node.v)
  })).filter(x => Number.isFinite(x.price) && Number.isFinite(x.vol) && x.vol > 0).sort((x, y) => x.price - y.price);
  if (levels.length < 12 || levels[levels.length - 1].price <= levels[0].price) return null;
  const count = 24, bins = Array(count).fill(0);
  const low = levels[0].price, span = levels[levels.length - 1].price - low;
  let total = 0;
  for (const level of levels) {
    bins[Math.min(count - 1, Math.floor((level.price - low) / span * count))] += level.vol;
    total += level.vol;
  }
  if (bins.filter(v => v > 0).length < 8) return null;
  // Smussamento locale: limita i falsi vuoti causati dalla griglia di prezzo.
  const smooth = bins.map((v, i) => (v * 2 + (bins[i - 1] || 0) + (bins[i + 1] || 0)) / 4);
  const peak = Math.max(...smooth);
  const peaks = [];
  for (let i = 0; i < count; i++) {
    if (smooth[i] >= peak * 0.20 && (i === 0 || smooth[i] >= smooth[i - 1]) && (i === count - 1 || smooth[i] > smooth[i + 1])) peaks.push(i);
  }
  peaks.sort((x, y) => smooth[y] - smooth[x]);
  const distinct = [];
  for (const i of peaks) {
    if (distinct.every(j => Math.abs(i - j) >= 4 && Math.min(...smooth.slice(Math.min(i, j) + 1, Math.max(i, j))) < Math.min(smooth[i], smooth[j]) * 0.65)) distinct.push(i);
  }
  const middle = bins.slice(6, 18).reduce((sum, v) => sum + v, 0) / total;
  return { levels: levels.length, lobes: distinct.length, centralMass: middle };
}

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
  const sq = a.squeeze ?? 75;
  const eff = s.effort ?? 70;
  const res = s.result ?? 60;
  const vol = Math.max(0, Number(s.vol ?? s.totalVol ?? 0) || 0);
  const profile = measureTopologyProfile(s.footprint);

  // ── Sforzo e Coefficienti dei 7 Archetipi (Classificatore Topologico VoluMath 3D) ──
  // Riconoscimento parametri d'asta reali trasmessi da VoluMath Gateway (CASE-SENSITIVE per CBOT 'B' vs 'b')
  const rawShape = String(s.shapeCode || (s.shape ? s.shape.replace('-Shape', '') : '') || '').trim();
  const rawShapeAdv = String(s.shapeAdv || s.shape_adv || '').trim().toUpperCase();
  const isShapeD = rawShape.startsWith('D') || rawShape.startsWith('d');
  const isShapeN = rawShape === 'N' || rawShape.startsWith('N-');
  const isShapeB_Bimodal = rawShape === 'B' || rawShape.startsWith('B-');
  const isShape_b_Asym = rawShape === 'b' || rawShape.startsWith('b-');
  const isShapeP_Asym = rawShape === 'P' || rawShape === 'p' || rawShape.startsWith('P-') || rawShape.startsWith('p-');
  // Ignora "(Adv: P)" placeholder emesso da MQL5 quando m_profile_shape_adv == ""
  const shapeAdv = (rawShapeAdv === 'P' && !isShapeP_Asym) ? '' : rawShapeAdv;

  const shapeFitD = isShapeD ? 1.0 : (isShapeN ? 0.45 : 0.0);
  const shapeFitB = (isShapeB_Bimodal || shapeAdv === 'Z') ? 1.0 : 0.0;
  const shapeFitP_b = (isShapeP_Asym || isShape_b_Asym || shapeAdv === 'L') ? 1.0 : 0.0;
  const shapeFitM = (shapeAdv === 'M') ? 1.0 : 0.0;
  const shapeFitI = (shapeAdv === 'I') ? 1.0 : 0.0;
  const singlePrintsFit = ((s.tails && (s.tails.includes('SP:') || s.tails.includes('Single Print'))) || shapeAdv === 'Z' || shapeAdv === 'M') ? 1.0 : 0.0;

  const extremeTrapStr = String(s.extremeTrap || s.extreme_trap || '').toUpperCase();
  const tailsStr = String(s.tails || '');
  const effort = Number(eff || 0);
  const result = Number(res || 0);
  const defensePct = Number(s.defense_pct || s.defensePct || 0);
  const orderFlow = String(s.orderFlowRegime || s.order_flow || s.evr || '').toUpperCase();

  const isTrendExpansionEvr = (effort >= 110 && result >= 115) || orderFlow.includes('CONFIRMED TREND EXPANSION');
  let evrAbsorptionRatio = 1.0;
  if (effort > 0 && result > 0 && !isTrendExpansionEvr) {
    evrAbsorptionRatio = effort / Math.max(1, result);
  }

  // Analisi trend & delta reale sulle barre M30 / footprint da MT5
  const bars = (window.m30Bars && Array.isArray(window.m30Bars)) ? window.m30Bars : [];
  let m30TrendFit = 0.0;
  let velCloud = 0.0;
  let isStalledAtExtreme = false;
  let directionalExpansion = false;
  let bearBars = 0, bullBars = 0;
  let lastBarClosePos = 0.5;
  let recentBarDelta = 0;
  let recentBarVolume = 0;
  let hasRecentBarDelta = false;

  if (bars.length >= 3) {
    const lastBars = bars.slice(-6);
    let upCount = 0, dnCount = 0;
    for (let bi = 1; bi < lastBars.length; bi++) {
      if (lastBars[bi].close > lastBars[bi - 1].close) upCount++;
      if (lastBars[bi].close < lastBars[bi - 1].close) dnCount++;
    }
    if (upCount >= lastBars.length - 2 || dnCount >= lastBars.length - 2) {
      m30TrendFit = 1.0;
    }

    const recent3 = bars.slice(-3);
    recent3.forEach(b => {
      if (b.close < b.open) bearBars++;
      else if (b.close > b.open) bullBars++;
    });
    const lastB = recent3[recent3.length - 1];
    const lastSpan = Math.max(0.00001, (lastB.high - lastB.low));
    lastBarClosePos = (p - lastB.low) / lastSpan;
    bars.slice(-2).forEach(b => {
      if (Array.isArray(b.footprint) && b.footprint.length > 0) {
        hasRecentBarDelta = true;
        b.footprint.forEach(fp => { recentBarDelta += Number(fp.d || 0); recentBarVolume += Number(fp.v || 0); });
      }
    });

    const recent = bars.slice(-4);
    const b0 = (recent[0].open + recent[0].close + (recent[0].high + recent[0].low) / 2) / 3;
    const bLast = (recent[recent.length - 1].open + recent[recent.length - 1].close + (recent[recent.length - 1].high + recent[recent.length - 1].low) / 2) / 3;
    const deltaB = Math.abs(bLast - b0);
    const velScale = Math.max((a.tickSize || 0.01) * 4, range * 0.30);
    velCloud = Math.min(1.0, deltaB / velScale);
  }

  const netSessionD = (s.delta !== undefined && s.delta !== null) ? Number(s.delta) : instD;
  const flowThreshold = Math.max(1, vol * 0.02);
  const recentFlowThreshold = Math.max(1, recentBarVolume * 0.02);
  const pocGap = Math.max((a.tickSize || 0.01) * 2, range * 0.02);
  const cascadeBear = (vpoc > tpoc + pocGap && tpoc >= dpoc && p < dpoc && !inVA && p < val && netSessionD <= -flowThreshold);
  const cascadeBull = (vpoc < tpoc - pocGap && tpoc <= dpoc && p > dpoc && !inVA && p > vah && netSessionD >= flowThreshold);
  const breakoutBearDrive = (val > 0 && p < val && netSessionD <= -flowThreshold) && (
    cascadeBear ||
    (bearBars >= 2 && lastBarClosePos < 0.42) ||
    (hasRecentBarDelta && recentBarDelta < -recentFlowThreshold && lastBarClosePos < 0.45)
  );
  const breakoutBullDrive = (vah > 0 && p > vah && netSessionD >= flowThreshold) && (
    cascadeBull ||
    (bullBars >= 2 && lastBarClosePos > 0.58) ||
    (hasRecentBarDelta && recentBarDelta > recentFlowThreshold && lastBarClosePos > 0.55)
  );

  const isStrongIntraVaDrive = velCloud > 0.58 && (
    (vpoc > 0 && vah > 0 && p > vpoc && p >= vah - range * 0.12 && netSessionD > flowThreshold * 0.5) ||
    (vpoc > 0 && val > 0 && p < vpoc && p <= val + range * 0.12 && netSessionD < -flowThreshold * 0.5)
  );
  if (breakoutBearDrive || breakoutBullDrive || (!inVA && velCloud > 0.45) || isStrongIntraVaDrive) {
    directionalExpansion = true;
  } else if ((pricePos > 0.78 || pricePos < 0.22) && velCloud < 0.22) {
    isStalledAtExtreme = true;
  }

  // Verifica reale dell'assorbimento (anti falso [BOT/TOP ABSORBED] MQL5 durante espansioni direzionali)
  const trapValid = extremeTrapStr && !extremeTrapStr.includes('NO EXTREME TRAP') && !extremeTrapStr.includes('[NONE]');
  const trapPriceMatch = trapValid ? extremeTrapStr.match(/@\s*([\d\.]+)/) : null;
  const trapPrice = trapPriceMatch ? Number(trapPriceMatch[1]) : 0;
  const isTrapNearPrice = (trapPrice > 0) ? (Math.abs(p - trapPrice) <= range * 0.40) : (pricePos < 0.35 || pricePos > 0.65);

  const hasTopTrapKw = trapValid && (extremeTrapStr.includes('TOP') || extremeTrapStr.includes('UP')) && isTrapNearPrice;
  const hasBotTrapKw = trapValid && (extremeTrapStr.includes('BOT') || extremeTrapStr.includes('DN')) && isTrapNearPrice;

  const topEvidence = hasTopTrapKw || (tailsStr.includes('Top') && tailsStr.includes('EXCESS')) || isShapeP_Asym || !!(s.topTrap && s.topTrap.triggered);
  const botEvidence = hasBotTrapKw || (tailsStr.includes('Bot') && tailsStr.includes('EXCESS')) || isShape_b_Asym || shapeAdv === 'L' || !!(s.botTrap && s.botTrap.triggered);

  const barTopRejection = !bars.length ? (evrAbsorptionRatio >= 1.35) : (lastBarClosePos <= 0.58 || (hasRecentBarDelta && recentBarDelta < 0) || isStalledAtExtreme);
  const barBotRejection = !bars.length ? (evrAbsorptionRatio >= 1.35) : (lastBarClosePos >= 0.42 || (hasRecentBarDelta && recentBarDelta > 0) || isStalledAtExtreme);

  const isTopTrap = (pricePos >= 0.60) && !breakoutBullDrive && topEvidence && barTopRejection;
  const isBotTrap = (pricePos <= 0.40) && !breakoutBearDrive && botEvidence && barBotRejection;
  const hasExtremeTrap = isTopTrap || isBotTrap;
  const trapAbsorptionFit = hasExtremeTrap ? 1.0 : 0.0;

  // A. Ellissoide Gravitazionale: Consenso radiale bilanciato (D-Shape VoluMath 3D, POC centrale, in VA)
  const centerPocFit = Math.max(0, 1 - Math.abs(pocPos - 0.5) * 3.2);
  const vaPriceFit = inVA ? 1.0 : Math.max(0, 1 - Math.min(Math.abs(p - vah), Math.abs(p - val)) / (range * 0.25));
  const balanceDeltaFit = Math.max(0, 1 - Math.abs(s.delta ?? rawD) / Math.max(1, vol * 0.25));
  let rawEllipsoid = 15 + (shapeFitD * 45) + (centerPocFit * 30) + (vaPriceFit * 20) + (balanceDeltaFit * 10);

  // B. Nastro Elicoidale (Trend Vortex): Sequenza M30 + delta aggressivo + rottura VA + cascata POC
  const trendPosFit = (pricePos > 0.80 || pricePos < 0.20) ? 1.0 : (pricePos > 0.70 || pricePos < 0.30) ? 0.6 : 0.1;
  const strongDeltaFit = Math.min(1.0, Math.abs(s.delta ?? (instD + rawD)) / Math.max(1, vol * 0.20));
  const netFlowSign = (s.delta !== undefined && s.delta !== null && s.delta !== 0) ? s.delta : instD;
  const directionalAgreement = ((p < val && netFlowSign < -flowThreshold) || (p > vah && netFlowSign > flowThreshold) || (pricePos > 0.6 && netFlowSign > 0) || (pricePos < 0.4 && netFlowSign < 0)) ? 1.0 : 0.25;
  let rawRibbon = 5 + (m30TrendFit * 35) + (trendPosFit * 35) + (strongDeltaFit * 30) + (directionalAgreement * 25) + (shapeFitI * 35);
  if (breakoutBearDrive || breakoutBullDrive) rawRibbon += 95;
  if (cascadeBear || cascadeBull) rawRibbon += 45;

  // C. Clessidra a Doppio Lobo (Transizione Bimodale / B-Shape / Z-Shape): Due distribuzioni separate da Single Prints
  const pocSeparation = Math.min(1.0, Math.abs(tpoc - vpoc) / (range * 0.25 || 1));
  const wideRangeFit = Math.min(1.0, range / 120);
  let rawHourglass = 5 + (shapeFitB * 50) + (singlePrintsFit * 30) + (pocSeparation * 30) + (wideRangeFit * 15);

  // D. Imbuto di Assorbimento: Rejection tail / Iceberg Trap reale all'estremo
  const wyckoffDivergence = Math.max(0, (eff - res) / 50);
  const squeezeHighFit = Math.max(0, (sq - 70) / 25);
  const wallAbsorptionFit = Math.min(1.0, Math.abs(s.wall || 0) / 50000);
  let rawFunnel = 5 + (trapAbsorptionFit * 40) + (hasExtremeTrap ? shapeFitP_b * 35 : shapeFitP_b * 10) + (wyckoffDivergence * 20) + (squeezeHighFit * 15) + (wallAbsorptionFit * 10);

  // E. Nebulosa Dispersa (Caotica / Flat): Basso volume totale (<35k EURUSD), assenza di trazione
  const lowVolFit = (vol < 35000) ? Math.max(0, (35000 - vol) / 35000) : 0.02;
  const lowInstFit = (Math.abs(instD) < 150 && Math.abs(s.delta || 0) < 250) ? 0.8 : 0.1;
  let rawNebula = 2 + (lowVolFit * 125) + (vol < 25000 ? lowInstFit * 45 : lowInstFit * 15);

  // F. Trilobo Multi-Distribuzione (3 Lobi / M-Shape con 2 Vacuum Bridges)
  const multiVaFit = (shapeFitM > 0 || (isShapeB_Bimodal && wideRangeFit > 0.6)) ? 1.0 : (wideRangeFit > 0.75 && singlePrintsFit > 0.5) ? 0.8 : 0.1;
  const triRangeFit = Math.min(1.0, range / 140);
  let rawTrilobe = 3 + (multiVaFit * 45) + (shapeFitM * 75) + (triRangeFit * 25) + (singlePrintsFit * 20);
  if (shapeFitM > 0) rawHourglass = rawHourglass * 0.55;

  // La struttura osservata prevale sulle ipotesi indirette del codice profilo.
  if (profile) {
    if (profile.lobes >= 3) {
      rawTrilobe += 100;
      rawHourglass *= 0.55;
      rawEllipsoid *= 0.65;
    } else if (profile.lobes === 2) {
      rawHourglass += 90;
      rawTrilobe *= 0.45;
      rawEllipsoid *= 0.70;
    } else if (profile.lobes === 1) {
      rawEllipsoid += profile.centralMass * 35;
      rawHourglass *= 0.55;
      rawTrilobe *= 0.45;
    }
  }

  // G. Diamante Neutral-Extreme (Rombo di compressione bilanciata): Entrambi gli estremi con excess e centro simmetrico al POC
  const bothTailsFit = (tailsStr.includes('Top') && tailsStr.includes('Bot') && tailsStr.includes('EXCESS')) ? 1.0 : ((tailsStr.includes('Top') && tailsStr.includes('Bot')) || ((s.topTail || 0) > 0 && (s.botTail || 0) > 0)) ? 0.5 : 0.1;
  const neutralCenterFit = (centerPocFit > 0.65 && inVA) ? 1.0 : 0.2;
  const diamondSqueezeFit = (sq > 60) ? Math.min(1.0, (sq - 55) / 35) : 0.1;
  let rawDiamond = 3 + (bothTailsFit * 40) + (neutralCenterFit * 35) + (diamondSqueezeFit * 25);

  // Equilibrio simmetrico centrale (D-Shape o POC baricentro bilanciato, NON su espansioni direzionali B/Z/M o low-vol Nebula)
  const isSymmetricEquilibrium = (shapeFitD > 0 || centerPocFit > 0.65)
    && inVA
    && Math.abs(pocPos - 0.5) < 0.22
    && !isStalledAtExtreme
    && !directionalExpansion
    && shapeFitB === 0 && shapeFitM === 0 && shapeFitI === 0
    && vol >= 25000;

  if (vol < 25000) {
    rawEllipsoid = rawEllipsoid * 0.45;
    rawDiamond = rawDiamond * 0.45;
  }

  if (isSymmetricEquilibrium) {
    rawEllipsoid += (centerPocFit * 45) + ((defensePct > 0 ? (defensePct / 100) : 0.75) * 35);
    if (bothTailsFit > 0.5) {
      rawDiamond += 45;
    }
  }

  // Regime d'assorbimento dell'Imbuto: solo su reale assorbimento/rifiuto con trappola coerente (escluso Trend Expansion EVR o breakout)
  const isAbsorptionRegime = (!isSymmetricEquilibrium) && (!isTrendExpansionEvr) && (!breakoutBearDrive && !breakoutBullDrive) && (
    hasExtremeTrap && (isStalledAtExtreme || !inVA || evrAbsorptionRatio >= 1.35 || shapeFitP_b > 0)
  );

  // Modulazione Dinamica Differenziale
  if (isAbsorptionRegime) {
    const evrBonus = Math.min(3.0, evrAbsorptionRatio) * 55;
    const defenseBonus = (defensePct > 0 ? (defensePct / 100) : 0.75) * 45;
    const stallBonus = isStalledAtExtreme ? 40 : (!inVA ? 20 : 10);
    const passiveBonus = (orderFlow.includes('PASSIVE') || orderFlow.includes('DIVERGENCE')) ? 25 : 0;
    rawFunnel += (evrBonus + defenseBonus + stallBonus + passiveBonus);

    const diamondDamping = Math.max(0.05, 1.0 - Math.max(0, evrAbsorptionRatio - 1.0) * 0.55 - (defensePct > 70 ? 0.45 : 0));
    rawDiamond = rawDiamond * diamondDamping;
    rawEllipsoid = rawEllipsoid * 0.45;
  } else if (directionalExpansion) {
    rawRibbon += Math.max(45, velCloud * 85);
    rawDiamond += (velCloud * 25);
    rawFunnel = rawFunnel * 0.12;
    rawEllipsoid = rawEllipsoid * 0.50;
  } else if (bothTailsFit > 0.5 && Math.abs(pocPos - 0.5) < 0.18 && !isAbsorptionRegime) {
    rawDiamond += 75;
    rawFunnel = rawFunnel * 0.15;
  }

  // Polarità univoca Imbuto e Nastro
  const isBullishFunnel = isBotTrap ? true : (isTopTrap ? false : (pricePos <= 0.48 && !breakoutBearDrive));
  const isBearTrend = breakoutBearDrive || (p < val && netSessionD < 0) || (netSessionD < -flowThreshold && pricePos < 0.45);
  const ribbonName = isBearTrend ? '🌪️ NASTRO ELICOIDALE (VORTEX RIBASSISTA)' : '🌪️ NASTRO ELICOIDALE (VORTEX RIALZISTA)';
  const ribbonAction = isBearTrend
    ? (val > 0 && p < val
        ? 'TREND RIDE SHORT — Espansione ribassista sotto Value Area. Trailing dietro DPOC.'
        : 'SLIDE RIBASSISTA INTRA-VA — Pressione venditori verso VAL. Attesa rottura/accettazione.')
    : (vah > 0 && p > vah
        ? 'TREND RIDE LONG — Espansione rialzista sopra Value Area. Trailing dietro DPOC.'
        : 'ROTATION LONG INTRA-VA — Spinta rialzista dentro Value Area. Target POC / VAH prima di espansione.');
  const ribbonDesc = isBearTrend
    ? (val > 0 && p < val
        ? 'Iniziativa algoritmica TWAP/VWAP ribassista. Espansione Z sotto Value Area.'
        : 'Pressione ribassista intra-Value Area verso VAL senza rottura confermata.')
    : (vah > 0 && p > vah
        ? 'Iniziativa algoritmica TWAP/VWAP rialzista. Espansione Z sopra Value Area.'
        : 'Rotazione rialzista dentro Value Area verso POC / VAH.');
  const funnelName = isBullishFunnel ? '🧲 IMBUTO RIALZISTA (Minimi)' : '🧲 IMBUTO RIBASSISTA (Massimi)';
  const funnelAction = isBullishFunnel ? 'SQUEEZE LONG — Assorbimento venditori sui minimi. Target POC / VAH.' : 'SQUEEZE SHORT — Compratori esausti sui massimi. Reiezione verso POC / VAL.';
  const funnelDesc = isBullishFunnel ? 'Muro passivo Iceberg e venditori intrappolati sui minimi. Squeeze Reversal Rialzista.' : 'Muro passivo Iceberg e compratori esausti sui massimi. Squeeze Reversal Ribassista.';

  if (window.VOLUMATH) {
    window.VOLUMATH.funnelDirection = isBullishFunnel ? 'RIALZISTA' : 'RIBASSISTA';
    window.VOLUMATH.trendDirection = isBearTrend ? 'RIBASSISTA' : 'RIALZISTA';
  }

  // Normalizzazione esatta a somma 100%
  const sumRaw = rawEllipsoid + rawRibbon + rawHourglass + rawFunnel + rawNebula + rawTrilobe + rawDiamond;
  let pEll = Math.max(1, Math.round((rawEllipsoid / sumRaw) * 100));
  let pRib = Math.max(1, Math.round((rawRibbon / sumRaw) * 100));
  let pHou = Math.max(1, Math.round((rawHourglass / sumRaw) * 100));
  let pFun = Math.max(1, Math.round((rawFunnel / sumRaw) * 100));
  let pTri = Math.max(1, Math.round((rawTrilobe / sumRaw) * 100));
  let pDia = Math.max(1, Math.round((rawDiamond / sumRaw) * 100));
  let pNeb = Math.max(1, Math.round((rawNebula / sumRaw) * 100));
  const pArr = [
    { k: 'ellipsoid', v: pEll }, { k: 'ribbon', v: pRib }, { k: 'hourglass', v: pHou },
    { k: 'funnel', v: pFun }, { k: 'trilobe', v: pTri }, { k: 'diamond', v: pDia }, { k: 'nebula', v: pNeb }
  ];
  const pTotal = pEll + pRib + pHou + pFun + pTri + pDia + pNeb;
  if (pTotal !== 100) {
    pArr.sort((x, y) => y.v - x.v);
    pArr[0].v = Math.max(1, pArr[0].v + (100 - pTotal));
    const pMap = Object.fromEntries(pArr.map(x => [x.k, x.v]));
    pEll = pMap.ellipsoid; pRib = pMap.ribbon; pHou = pMap.hourglass;
    pFun = pMap.funnel; pTri = pMap.trilobe; pDia = pMap.diamond; pNeb = pMap.nebula;
  }

  // Smoothing esponenziale dinamico: reattivo (0.35) sui cambi di regime per abbattere la latenza
  if (!a._topoScores) {
    a._topoScores = { ellipsoid: pEll, ribbon: pRib, hourglass: pHou, funnel: pFun, trilobe: pTri, diamond: pDia, nebula: pNeb };
  } else {
    const smAlpha = isAbsorptionRegime || directionalExpansion ? 0.35 : 0.18;
    for (const [key, value] of Object.entries({ ellipsoid: pEll, ribbon: pRib, hourglass: pHou, funnel: pFun, trilobe: pTri, diamond: pDia, nebula: pNeb })) {
      a._topoScores[key] = (a._topoScores[key] ?? value) * (1 - smAlpha) + value * smAlpha;
    }
  }

  // Identificazione dell'archetipo dominante
  const finalScores = a._topoScores;
  const archetypes = [
    { key: 'ellipsoid', score: finalScores.ellipsoid, name: '🪐 ELLISSOIDE GRAVITAZIONALE', sym: '🪐',
      desc: 'Consenso istituzionale bilaterale. Il nucleo centrale POC esercita massima attrazione gravitazionale.',
      action: 'MEAN REVERSION — Compra VAL, Vendi VAH. Target POC.' },
    { key: 'ribbon', score: finalScores.ribbon, name: ribbonName, sym: '🌪️',
      desc: ribbonDesc,
      action: ribbonAction },
    { key: 'hourglass', score: finalScores.hourglass, name: '⏳ CLESSIDRA A DOPPIO LOBO', sym: '⏳',
      desc: 'Migrazione di valore con vuoto di liquidità centrale (Vacuum Bridge). Due baricentri separati.',
      action: 'VACUUM BREAKOUT — Opera nei lobi o cavalca il transito rapido attraverso il collo.' },
    { key: 'funnel', score: finalScores.funnel, name: funnelName, sym: '🧲',
      desc: funnelDesc,
      action: funnelAction },
    { key: 'trilobe', score: finalScores.trilobe, name: '🔱 TRILOBO MULTI-DISTRIBUZIONE', sym: '🔱',
      desc: 'Tripla distribuzione volumetrica con 2 vuoti d\'asta intermedi. Rotazioni estese a più livelli.',
      action: 'MULTI-VA ROTATION — Scalping tra i 3 nodi. Rifiuto dei 2 vacuum intermedi.' },
    { key: 'diamond', score: finalScores.diamond, name: '💠 DIAMANTE NEUTRAL-EXTREME', sym: '💠',
      desc: 'Espansione iniziale seguita da compressione simmetrica verso il POC. Equilibrio a rombo.',
      action: 'DIAMOND SQUEEZE — Compressione a rombo. Prepararsi al breakout direzionale.' },
    { key: 'nebula', score: finalScores.nebula, name: '☁️ NEBULOSA DISPERSA', sym: '☁️',
      desc: 'Dispersione frattale a basso volume. Assenza di memoria o guida istituzionale Tier 1.',
      action: 'STANDBY / FLAT — Mercato privo di edge volumetrico. Attendere compattazione.' }
  ];

  archetypes.sort((x, y) => y.score - x.score);

  // Hysteresis anti-sfarfallio: il leader cambia solo se il nuovo archetipo ha un vantaggio netto (>= 8%)
  const prevActiveKey = a._currentActiveArchetype || 'ellipsoid';
  let activeTop = archetypes.find(x => x.key === prevActiveKey) || archetypes[0];
  const candidate = archetypes[0];

  if (candidate.key !== prevActiveKey) {
    const prevScore = (finalScores && finalScores[prevActiveKey]) || 0;
    if (candidate.score >= prevScore + 8) {
      activeTop = candidate;
      a._currentActiveArchetype = candidate.key;
    }
  } else {
    activeTop = candidate;
    a._currentActiveArchetype = candidate.key;
  }

  // Sincronizzazione automatica con il motore 3D (solo se non bloccato dall'utente)
  if (window.VOLUMATH) {
    window.VOLUMATH.activeArchetype = activeTop.key;
  }
  if (window.tpoRenderer && !window.tpoRenderer._userArchetypeLock) {
    if (window.tpoRenderer.activeArchetype !== activeTop.key) {
      window.tpoRenderer.activeArchetype = activeTop.key;
      if (typeof window.tpoRenderer._syncArchetypeUI === 'function') {
        window.tpoRenderer._syncArchetypeUI();
      }
    }
  }

  // Calcolo metriche di supporto Spazio delle Fasi 3D coerenti con la Nuvola Quantistica
  const netDelta = (s.delta !== undefined && s.delta !== 0) ? s.delta : (rawD + instD);
  const zSign = netDelta > 0 ? '+' : '';
  const zDir = netDelta > 100 ? 'BUY FORWARD [Z+]' : netDelta < -100 ? 'SELL REAR [Z-]' : 'NEUTRO BILATERALE';
  const zDispStr = `${zSign}${Number(netDelta).toLocaleString()} Δ · ${zDir}`;
  const pocGravityPct = Math.min(96, Math.max(35, Math.round(centerPocFit * 45 + vaPriceFit * 35 + 18)));
  const coreGravStr = `${pocGravityPct}% NUCLEO GOLDEN POC`;
  const vaPosStr = (p > vah) ? '▲ SOPRA VAH 3D (ACCETTAZIONE)' : (p < val) ? '▼ SOTTO VAL 3D (SCONTO)' : '● NEL FAIR VALUE VAULT (70%)';
  const trinityDelta = Math.abs(tpoc - vpoc) + Math.abs(vpoc - dpoc);

  return {
    active: activeTop.key,
    confidence: Math.round(activeTop.score),
    name: activeTop.name,
    symbol: activeTop.sym,
    desc: activeTop.desc,
    action: activeTop.action,
    scores: finalScores,
    metrics: {
      zDisplacement: zDispStr,
      coreGravity: coreGravStr,
      vaPosition: vaPosStr,
      pocTrinityDelta: +(trinityDelta).toFixed(2),
      profileLevels: profile ? profile.levels : 0,
      profileLobes: profile ? profile.lobes : null,
      profileAvailable: !!profile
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
// ── DATA CONNECTOR ARCHITECTURE (METATRADER 5 EURUSD NATIVE)
// ════════════════════════════════════════════════════════════
class DataConnector {
  constructor(provider = 'icmarkets_mt5', credentials = {}, options = {}) {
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
        const activeSym = (window.VOLUMATH && window.VOLUMATH.currentAsset) || 'EURUSD';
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
        if (typeof window.syncUIConnectionStatus === 'function') {
          window.syncUIConnectionStatus();
        }
      };

      this.ws.onclose = (event) => {
        if (this._connTimeout) clearTimeout(this._connTimeout);
        this.status = 'disconnected';
        const freshness = document.getElementById('dataFreshness');
        if (freshness) { freshness.textContent = 'TICK: OFFLINE'; freshness.style.color = '#fbbf24'; }
        console.log(`[DataConnector] 🟡 Connessione Gateway chiusa (Codice: ${event.code}).`);
        if (typeof window.syncUIConnectionStatus === 'function') {
          window.syncUIConnectionStatus();
        }
        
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

      // Timeout di sicurezza: se dopo 4 secondi non siamo ancora connessi, ritenta senza disconnettere definitivamente
      this._connTimeout = setTimeout(() => {
        if (this.status === 'connecting') {
          console.warn("[DataConnector] ⚠️ Timeout connessione Gateway (4s): chiusura socket e tentativo di riaggancio...");
          if (this.ws) {
            try { this.ws.close(); } catch(e) {}
          }
          this.status = 'disconnected';
          if (!this._manualDisconnect) {
            setTimeout(() => {
              if (this.status === 'disconnected' && !this._manualDisconnect) {
                this.connect();
              }
            }, 2500);
          }
        }
      }, 4000);

    } catch(err) {
      console.error(`[DataConnector] 🔴 Errore di connessione:`, err);
      this.status = 'error';
    }
  }

  _onConnect() {
    console.log(`[DataConnector] Sottoscrizione flussi per provider ${this.provider.toUpperCase()}...`);
    const cur = (window.VOLUMATH && window.VOLUMATH.currentAsset) || window.currentAsset || 'EURUSD';
    this.subscriptions.add(cur);
    this.subscriptions.forEach(sym => this.subscribe(sym));
  }

  subscribe(symbol) {
    const target = 'EURUSD';
    this.subscriptions.add(target);
    if (this.status !== 'connected' || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    
    console.log(`[DataConnector] 📡 Richiesta flusso Order Flow L2 per: ${target}`);
    this.ws.send(JSON.stringify({ action: 'select_provider', provider: this.provider, symbol: target }));
    this.ws.send(JSON.stringify({ action: 'subscribe_symbol', symbol: target }));
  }

  _mapSymbol(rawSym) {
    return 'EURUSD';
  }

  // ── NORMALIZZAZIONE DATI UNIVERSALE ──
  _handleMessage(rawMsg) {
    if (!rawMsg) return;

    // 1. Telemetria e Ping round-trip
    // --- Segnali convergenti Radar EURUSD / JARVIS ---
    if (rawMsg.type === `signals` || rawMsg.action === `feed_signals`) {
      const __sig = (Array.isArray(rawMsg.signals) ? rawMsg.signals : []);
      window.__JARVIS_SIGNALS = { ts: rawMsg.ts || Date.now(), source: rawMsg.source || `radar_ustec`, signals: __sig };
      try { if (typeof window.onJarvisSignals === `function`) window.onJarvisSignals(window.__JARVIS_SIGNALS); } catch (e) {}
      try {
        if (typeof window.updateJarvisConvergenceBadge === 'function') {
          window.updateJarvisConvergenceBadge(null, 'external', __sig.length, __sig[0]);
        } else {
          const __txt = document.getElementById(`jarvisSignalStatusText`);
          if (__txt) __txt.textContent = __sig.length > 0 ? (`CONVERGENZE: ` + __sig.length) : `RADAR SCANSIONE (STANDBY)`;
        }
      } catch (e) {}
      return;
    }
    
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
      const age = rawMsg.freshness && rawMsg.freshness.priceSourceAgeMs;
      const freshness = document.getElementById('dataFreshness');
      if (freshness) {
        freshness.textContent = rawMsg.freshness && rawMsg.freshness.priceClockAheadMs != null ? 'TICK: ORA DA VERIFICARE' : (age == null ? 'TICK: N/D' : `TICK: ${Math.floor(age / 1000)}s`);
        freshness.style.color = rawMsg.providerStatus !== 'connected' || age == null || age > 15000 ? '#fbbf24' : '#00f5c8';
        const f = rawMsg.freshness || {};
        const fmt = ms => ms == null ? 'N/D' : `${Math.floor(ms / 1000)}s`;
        freshness.title = `Età ultimo tick MT5: ${fmt(f.priceSourceAgeMs)}; ricezione M30: ${fmt(f.m30)}; file TPO: ${fmt(f.tpoSourceAgeMs)}; ricezione book: ${fmt(f.depth)}. Stato broker: ${rawMsg.providerStatus || 'sconosciuto'}.`;
      }
      return;
    }

    // An already processed tick may be replayed on reconnect. Update only the
    // displayed quote; never count it again as volume, delta or footprint.
    if (rawMsg.type === 'price_snapshot') {
      const price = Number(rawMsg.price);
      const asset = ASSETS[this._mapSymbol(rawMsg.symbol)];
      if (asset && Number.isFinite(price) && price > 0) {
        asset.price = price;
        if (asset.sessions && asset.sessions[0]) asset.sessions[0].price = price;
        if (window.tpoRenderer) window.tpoRenderer.livePrice = price;
        if (typeof window.updateUI === 'function') window.updateUI('EURUSD');
      }
      return;
    }

    // ── MARKET STATUS (weekend/closed notification dal feeder) ──
    if (rawMsg.action === 'market_status') {
      window.VOLUMATH = window.VOLUMATH || {};
      window.VOLUMATH.marketClosed = !!rawMsg.market_closed;
      window.marketClosed = !!rawMsg.market_closed;
      const headFeedTxt = document.getElementById('headerFeedText');
      if (rawMsg.market_closed) {
        console.log(`[VoluMath] 🔴 MERCATO CHIUSO — ${rawMsg.info || 'Weekend'}`);
        const statusEl = document.getElementById('marketStatusBanner') || document.getElementById('statusBridgeText');
        if (statusEl) statusEl.textContent = rawMsg.info || 'MERCATO CHIUSO';
        if (headFeedTxt) {
          headFeedTxt.textContent = 'EURUSD (FOREX) MERCATO CHIUSO';
          headFeedTxt.style.color = '#fbbf24';
        }
      } else {
        if (headFeedTxt) {
          headFeedTxt.textContent = 'EURUSD (FOREX) MT5 LIVE';
          headFeedTxt.style.color = 'var(--accent-cyan)';
        }
      }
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

    if (rawMsg.type === 'tpo_status' && rawMsg.status === 'unavailable') {
      const session = ASSETS['EURUSD']?.sessions?.[0];
      if (session) {
        session._hasLiveTpo = false;
        for (const key of ['tpoc', 'vpoc', 'dpoc', 'confluent_poc', 'vah', 'val']) session[key] = 0;
        if (window.tpoRenderer) window.tpoRenderer._reloadDataset(true);
        if (typeof window.updateUI === 'function') window.updateUI('EURUSD');
      }
      return;
    }

    // 2b. Profilo TPO VoluMath 3D Live da MT5 (TPO_DATA_EURUSD.txt)
    if (rawMsg.action === 'feed_tpo' || rawMsg.type === 'feed_tpo') {
      const cur = rawMsg.current;
      window.lastMt5Tpo = rawMsg;
      // Propaga il flag market_closed al namespace globale (usato da UI per overlay MERCATO CHIUSO)
      if (typeof rawMsg.market_closed === 'boolean') {
        window.VOLUMATH = window.VOLUMATH || {};
        window.VOLUMATH.marketClosed = rawMsg.market_closed;
        window.marketClosed = rawMsg.market_closed;
      }
      if (cur && ASSETS['EURUSD'] && ASSETS['EURUSD'].sessions && ASSETS['EURUSD'].sessions[0]) {
        const s = ASSETS['EURUSD'].sessions[0];
        s._hasLiveTpo = true;
        // Uno zero indica livello non disponibile: non mantenere un POC precedente.
        for (const key of ['vpoc', 'tpoc', 'dpoc', 'confluent_poc']) {
          const value = Number(cur[key]);
          s[key] = Number.isFinite(value) && value > 0 ? value : 0;
        }
        if (cur.vah > 0)  s.vah  = Number(cur.vah);
        if (cur.val > 0)  s.val  = Number(cur.val);
        if (cur.shape) {
          s.shapeCode = String(cur.shape).trim();
          s.shape = s.shapeCode + '-Shape';
        }
        if (cur.shape_adv) s.shapeAdv = String(cur.shape_adv).trim().toUpperCase();
        if (cur.evr)  s.evr  = cur.evr;
        const rawJoined = Array.isArray(cur.raw_lines) ? cur.raw_lines.join(' ') : '';
        s._tpoNoTickData = (!cur.no_tick_fallback_repaired && (rawJoined.includes('NO TICK DATA') || Number(cur.intensity || 0) > 50));
        if (typeof cur.is_cfd_proxy === 'boolean') s._isCfdProxy = cur.is_cfd_proxy;
        if (typeof cur.session_open === 'number' && cur.session_open > 0) s.open = Number(cur.session_open);
        if (typeof cur.prev_close === 'number' && cur.prev_close > 0) ASSETS['EURUSD'].prevClose = Number(cur.prev_close);
        if (cur.total_vol !== undefined && cur.total_vol !== null) {
          s._authTpoVol = Number(cur.total_vol);
          s._livePendingVol = 0;
          s.vol = s._authTpoVol;
        }
        if (cur.delta !== undefined && cur.delta !== null) {
          if (s._tpoNoTickData && s._hasLiveM30 && typeof s.instDelta === 'number') {
            s.delta = (s.instDelta || 0) + (s.rawDelta || 0);
            s._authTpoDelta = s.delta;
            s._livePendingDelta = 0;
          } else {
            s._authTpoDelta = Number(cur.delta);
            s._livePendingDelta = 0;
            s.delta = s._authTpoDelta;
            // Sincronizza instDelta e rawDelta con i reali campi MT5 (evita split artificiale 65/35)
            if (typeof cur.inst_delta === 'number' && typeof cur.raw_delta === 'number') {
              s._authInstDelta = Number(cur.inst_delta);
              s._authRawDelta = Number(cur.raw_delta);
              s._livePendingInst = 0;
              s._livePendingRaw = 0;
              s.instDelta = s._authInstDelta;
              s.rawDelta = s._authRawDelta;
            } else if (!s._hasLiveM30) {
              s.instDelta = s.delta;
              s.rawDelta = 0;
            }
          }
        }
        if (cur.extreme_trap) s.extremeTrap = cur.extreme_trap;
        if (cur.tails) s.tails = cur.tails;
        if (cur.poc_status) s.pocStatus = cur.poc_status;
        if (cur.poc_defense) s.pocDefense = cur.poc_defense;
        if (typeof cur.defense_pct === 'number') s.defense_pct = cur.defense_pct;
        if (typeof cur.dedup === 'number') s.dedup = cur.dedup;
        if (typeof cur.quality === 'number') s.quality = cur.quality;
        if (typeof cur.intensity === 'number') s.intensity = cur.intensity;
        if (typeof cur.effort === 'number') s.effort = cur.effort;
        if (typeof cur.result === 'number') s.result = cur.result;
        if (typeof cur.wall === 'number') s.wall = cur.wall;
        if (typeof cur.press_buy === 'number') s.pressBuy = cur.press_buy;
        if (typeof cur.press_sell === 'number') s.pressSell = cur.press_sell;
        if (cur.live_bracket) s.liveBracket = cur.live_bracket;
        if (cur.raw_lines) s.rawLines = cur.raw_lines;
        if (cur.order_flow) s.orderFlowRegime = cur.order_flow;

        const a = ASSETS['EURUSD'];
        const liveP = (typeof a.price === 'number' && a.price > 0) ? a.price : (s.price || s.vpoc);
        a.topology = computeTopologicalClassification(a, s, liveP);
        a.squeeze = computeInstitutionalSqueeze(a, s, liveP);

        // Sincronizza i livelli di prezzo e POC sul renderer in modo fluido e stabile (zero sfarfallio)
        if (window.tpoRenderer) {
          if (typeof a.price === 'number' && a.price > 0) window.tpoRenderer.livePrice = a.price;
          else if (typeof s.price === 'number' && s.price > 0) window.tpoRenderer.livePrice = s.price;
          if (typeof s.vah === 'number') window.tpoRenderer.vahPrice = s.vah;
          if (typeof s.val === 'number') window.tpoRenderer.valPrice = s.val;
          if (typeof s.vpoc === 'number') window.tpoRenderer.goldenPocPrice = s.vpoc;
        }
        // POI aggiorna l'interfaccia utente (DOM, ladder, HUD)
        if (typeof window.updateUI === 'function') window.updateUI('EURUSD');
      }
      return;
    }

    // 2c. Barre M30 Reali da MT5 (Timeframe Istituzionale VoluMath 3D)
    if (rawMsg.action === 'feed_m30_bars' || rawMsg.type === 'feed_m30_bars') {
      if (Array.isArray(rawMsg.bars) && rawMsg.bars.length > 0) {
        window.m30Bars = rawMsg.bars;
        try {
          const nowLs = Date.now();
          const barCountChanged = (this._lastLsBarCount !== rawMsg.bars.length);
          if (typeof localStorage !== 'undefined' && (barCountChanged || (nowLs - (this._lastLsSaveTs || 0)) >= 60000)) {
            this._lastLsBarCount = rawMsg.bars.length;
            this._lastLsSaveTs = nowLs;
            localStorage.setItem('volumath_last_m30_bars', JSON.stringify(rawMsg.bars));
            if (rawMsg.session_high) localStorage.setItem('volumath_session_high', String(rawMsg.session_high));
            if (rawMsg.session_low) localStorage.setItem('volumath_session_low', String(rawMsg.session_low));
          }
        } catch (e) {}
        if (ASSETS['EURUSD'] && ASSETS['EURUSD'].sessions && ASSETS['EURUSD'].sessions[0]) {
          const a = ASSETS['EURUSD'];
          const s = a.sessions[0];
          const dec = a.digits || 2;
          s._hasLiveM30 = true;
          if (typeof rawMsg.is_cfd_proxy === 'boolean') {
            s._isCfdProxy = rawMsg.is_cfd_proxy;
            a.instThreshold = rawMsg.is_cfd_proxy ? 5 : 10;
          }
          if (typeof rawMsg.session_open === 'number' && rawMsg.session_open > 0) {
            s.open = Number(rawMsg.session_open);
          }
          if (typeof rawMsg.prev_close === 'number' && rawMsg.prev_close > 0) {
            a.prevClose = Number(rawMsg.prev_close);
          }

          // Imposta High e Low ESCLUSIVAMENTE sui massimi e minimi della sessione odierna (da 00:00)
          if (typeof rawMsg.session_high === 'number' && rawMsg.session_high > 0) {
            s.high = rawMsg.session_high;
          }
          if (typeof rawMsg.session_low === 'number' && rawMsg.session_low > 0) {
            s.low = rawMsg.session_low;
          }

          let sHigh = -Infinity;
          let sLow = Infinity;
          let maxBarVol = 0;
          let bestBarPoc = a.price || s.price || s.vpoc || 0;
          let maxAbsD = 0;
          let bestBarDpoc = bestBarPoc;

          // Ricostruisce il Footprint reale di sessione e i TPO Periods ESCLUSIVAMENTE dalle barre MT5 M30
          const realFootprint = {};
          const realPeriods = [];
          const thresh = a.instThreshold || (s._isCfdProxy ? 5 : 10);
          let sumInstDelta = 0;
          let sumRawDelta = 0;
          let sumFpVol = 0;

          for (let bi = 0; bi < rawMsg.bars.length; bi++) {
            const b = rawMsg.bars[bi];
            if (b.high > sHigh) sHigh = b.high;
            if (b.low < sLow) sLow = b.low;

            const bIdx = (typeof b.bracket_idx === 'number') ? b.bracket_idx : bi;
            const letterChar = (bIdx >= 0 && bIdx < 26) ? String.fromCharCode(65 + bIdx) : ('a' + String.fromCharCode(97 + ((bIdx - 26) % 26))).slice(-1);
            realPeriods.push({
              letter: letterChar,
              bracket_idx: bIdx,
              low: Number(b.low),
              high: Number(b.high),
              color: bi === rawMsg.bars.length - 1 ? '#ffd700' : (b.close >= b.open ? '#00f5c8' : '#ff2e93'),
              active: bi === rawMsg.bars.length - 1
            });

            if (Array.isArray(b.footprint)) {
              for (let j = 0; j < b.footprint.length; j++) {
                const fp = b.footprint[j];
                const fpPrice = Number(fp.p);
                if (!fpPrice || isNaN(fpPrice)) continue;
                const key = fpPrice.toFixed(dec);
                const fv = Number(fp.v || 0);
                const fb = Number(fp.b || 0);
                const fs = Number(fp.s || 0);
                const fd = (typeof fp.d === 'number') ? fp.d : (fb - fs);
                if (!realFootprint[key]) realFootprint[key] = { v: 0, b: 0, s: 0 };
                realFootprint[key].v += fv;
                realFootprint[key].b += fb;
                realFootprint[key].s += fs;
                sumFpVol += fv;

                // Usa classificazione per singolo tick (id/rd) fornita dal feeder anziché la somma del cluster M30
                if (typeof fp.id === 'number' || typeof fp.rd === 'number') {
                  sumInstDelta += Number(fp.id || 0);
                  sumRawDelta += Number(fp.rd || 0);
                } else if (fv >= thresh) {
                  sumInstDelta += fd;
                } else {
                  sumRawDelta += fd;
                }
              }
            }
          }

          Object.keys(realFootprint).forEach(k => {
            const c = realFootprint[k];
            if (c.v > maxBarVol) { maxBarVol = c.v; bestBarPoc = Number(k); }
            const ad = Math.abs(c.b - c.s);
            if (ad > maxAbsD) { maxAbsD = ad; bestBarDpoc = Number(k); }
          });

          if (Object.keys(realFootprint).length > 0) {
            s.footprint = realFootprint;
            s._maxVpocVol = maxBarVol;
            s._maxDpocDelta = maxAbsD;
            s._authInstDelta = sumInstDelta;
            s._authRawDelta = sumRawDelta;
            s._livePendingInst = 0;
            s._livePendingRaw = 0;
            s.instDelta = sumInstDelta;
            s.rawDelta = sumRawDelta;
            if (s._tpoNoTickData || !s._hasLiveTpo) {
              s.delta = sumInstDelta + sumRawDelta;
              s._authTpoDelta = s.delta;
              s._authTpoVol = sumFpVol;
              s._livePendingDelta = 0;
              s._livePendingVol = 0;
              if (sumFpVol > 0) s.vol = sumFpVol;
            }
          }
          if (realPeriods.length > 0) {
            s.tpoPeriods = realPeriods;
          }

          if (!rawMsg.session_high && sHigh > -Infinity) s.high = sHigh;
          if (!rawMsg.session_low && sLow < Infinity) s.low = sLow;

          if (!s._hasLiveTpo || !s.vpoc || s.vpoc > (sHigh + 100) || s.vpoc < (sLow - 100)) {
            if (bestBarPoc > 0) {
              s.vpoc = bestBarPoc;
              if (!s.tpoc) s.tpoc = bestBarPoc;
              if (!s.dpoc) s.dpoc = bestBarDpoc || bestBarPoc;
            }
          }

          const liveP = (typeof a.price === 'number' && a.price > 0) ? a.price : (s.price || s.vpoc);
          a.topology = computeTopologicalClassification(a, s, liveP);
          a.squeeze = computeInstitutionalSqueeze(a, s, liveP);
        }
        if (typeof window.updateUI === 'function') window.updateUI('EURUSD');

        // Sincronizza il Candlestick/Footprint chart reale con le barre MT5
        if (window.chartRenderer && typeof window.chartRenderer.setRealBars === 'function') {
          window.chartRenderer.setRealBars(rawMsg.bars, 'EURUSD');
        }

        if (window.tpoRenderer && typeof window.tpoRenderer._reloadDataset === 'function') {
          // The renderer compares complete footprint contents, including changes
          // to older bars and redistributions with unchanged total volume/delta.
          if (window.tpoRenderer._reloadDataset()) {
            if (typeof window.tpoRenderer.requestRender === 'function') {
              window.tpoRenderer.requestRender();
            } else {
              window.tpoRenderer.render();
            }
          }
        }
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
    if (rawMsg.action === 'feed_tick' || rawMsg.type === 'tick') {
      const mappedSym = this._mapSymbol(rawMsg.symbol);
      const price = Number(rawMsg.price || rawMsg.last || rawMsg.bid || 0);
      const vol = Number(rawMsg.vol || rawMsg.volume || rawMsg.size || 1);
      let side = rawMsg.side;
      if (!side) {
        if (rawMsg.ask && price >= rawMsg.ask) side = 'buy';
        else if (rawMsg.bid && price <= rawMsg.bid) side = 'sell';
        else side = 'buy';
      }
      tick = { 
        symbol: mappedSym, 
        price: price, 
        bid: Number(rawMsg.bid || price),
        ask: Number(rawMsg.ask || price),
        vol: Math.max(1, vol), 
        side: side,
        time: Number(rawMsg.time) || 0,
        is_cfd_proxy: (typeof rawMsg.is_cfd_proxy === 'boolean') ? rawMsg.is_cfd_proxy : undefined,
        dedup_pct: rawMsg.dedup_pct 
      };
    } else {
      tick = this._parseMT5(rawMsg);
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

  _parseMT5(msg) {
    if (!msg || msg.type !== 'tick') return null;
    const sym = this._mapSymbol(msg.symbol);
    const price = Number(msg.price || (msg.last > 0 ? msg.last : msg.bid) || 0);
    let side = msg.side;
    if (!side) {
      side = (msg.ask && price >= msg.ask) ? 'buy' : 'sell';
    }
    return { 
      symbol: sym, 
      price: price, 
      bid: Number(msg.bid || price),
      ask: Number(msg.ask || price),
      vol: Number(msg.vol > 0 ? msg.vol : 1), 
      side: side, 
      dedup_pct: msg.dedup_pct 
    };
  }

  // ── ROUTING AL MOTORE VOLUMATH ──
  _dispatchTick(tick) {
    // BLOCCO RIGIDO: Se la connessione al feed è caduta, non elaborare alcun tick
    if (this.status !== 'connected') {
      return;
    }

    if (!ASSETS[tick.symbol] && tick.price > 0) {
      if (typeof window.registerDynamicCmeAsset === 'function') {
        window.registerDynamicCmeAsset(tick.symbol, tick.price);
      }
    }
    const a = ASSETS[tick.symbol];
    if (!a) return;
    const s = a.sessions[0];
    // Usa la precisione effettiva del simbolo per le chiavi del footprint live.
    const dec = Number.isInteger(a.digits) ? a.digits : 5;

    // ── 0. Controllo automatico Mezzanotte (00:00 Rollover) ──
    const nowD = new Date();
    const todayStr = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, '0')}-${String(nowD.getDate()).padStart(2, '0')}`;
    if (!_isWeekendClosed() && s.sessionDate && s.sessionDate !== todayStr) {
      if (typeof executeEngineMidnightReset === 'function') {
        executeEngineMidnightReset(false);
      }
      if (window.tpoRenderer && typeof window.tpoRenderer.resetSessionToMidnight === 'function') {
        window.tpoRenderer.resetSessionToMidnight(false);
      }
    }

    // ── 1. Aggiorna prezzo live ──
    a.price = tick.price;
    a._lastLiveTickTime = tick.time || 0;
    s.price = tick.price;
    if (window.tpoRenderer) {
      window.tpoRenderer.livePrice = tick.price;
    }

    // ── 2. Aggiorna high/low ──
    if (s.high === 0 || s.low === 999999) {
      s.high = s.low = tick.price;
      if (!s.vpoc || s.vpoc === 0) s.vpoc = s.tpoc = s.dpoc = tick.price;
    } else {
      if (tick.price > s.high) s.high = tick.price;
      if (tick.price < s.low)  s.low  = tick.price;
    }

    if (typeof tick.is_cfd_proxy === 'boolean') {
      s._isCfdProxy = tick.is_cfd_proxy;
      a.instThreshold = tick.is_cfd_proxy ? 5 : 10;
    }

    // ── 3 & 4. Volume & Delta senza doppio conteggio tra snapshot MT5 e tick live ──
    const threshold = a.instThreshold || (s._isCfdProxy ? 5 : 10);
    const instSize  = tick.vol >= threshold ? tick.vol : 0;
    const rawSize   = tick.vol < threshold  ? tick.vol : 0;
    const signedVol = (tick.side === 'buy') ? tick.vol : -tick.vol;
    const signedInst = (tick.side === 'buy') ? instSize : -instSize;
    const signedRaw  = (tick.side === 'buy') ? rawSize : -rawSize;

    if (s._hasLiveTpo && typeof s._authTpoVol === 'number') {
      s._livePendingVol = (s._livePendingVol || 0) + tick.vol;
      s._livePendingDelta = (s._livePendingDelta || 0) + signedVol;
      s.vol = s._authTpoVol + s._livePendingVol;
      s.delta = (s._authTpoDelta || 0) + s._livePendingDelta;
    } else {
      s.vol += tick.vol;
      s.delta += signedVol;
    }

    if (s._hasLiveM30 && typeof s._authInstDelta === 'number') {
      s._livePendingInst = (s._livePendingInst || 0) + signedInst;
      s._livePendingRaw = (s._livePendingRaw || 0) + signedRaw;
      s.instDelta = s._authInstDelta + s._livePendingInst;
      s.rawDelta = (s._authRawDelta || 0) + s._livePendingRaw;
    } else {
      s.instDelta += signedInst;
      s.rawDelta += signedRaw;
    }

    // ── 5. Wall (non sovrascrivere SESSION WALL ufficiale di MT5 quando feed_tpo è attivo) ──
    if (!s._hasLiveTpo) {
      s.wall = Math.round(s.instDelta * 0.05);
    }

    // ── 5.1 QUANTUM EVR SENSOR: METRICHE NUVOLA 3D & ORDER FLOW ──
    const totalInst = Math.abs(s.instDelta) || 0;
    const totalRaw  = Math.abs(s.rawDelta)  || 1;
    const instRatio = totalInst / (totalInst + totalRaw + 1); // Dominanza istituzionale 0.0 -> 1.0

    // Dedup Istituzionale (TPO ADVANCED EURUSD.mq5)
    if (typeof tick.dedup_pct === 'number') {
      s.dedup = tick.dedup_pct;
    } else if (s.dedup === undefined) {
      s.dedup = 0.1;
    }

    // Effort: Massa Volumetrica (R) concentrata nei nodi della nuvola 3D
    if (!s.effort || s.effort === 0) {
      const clusterFlow = Math.min(1.0, Math.abs(s.delta) / 1500);
      const baseEffort = 68 + (instRatio * 20) + (clusterFlow * 10);
      s.effort = Math.min(98, Math.max(45, Math.round(baseEffort)));
    }

    // Result: Dislocamento Spaziale del Prezzo (Y) nella sessione
    if (!s.result || s.result === 0) {
      const sessionRange = (s.high - s.low) || (a.gridStep * 10);
      const priceDisp = Math.abs(tick.price - ((s.high + s.low) / 2));
      const dispRatio = Math.min(1.0, (priceDisp / (sessionRange * 0.5)));
      const baseResult = 48 + (dispRatio * 38);
      s.result = Math.min(95, Math.max(30, Math.round(baseResult)));
    }

    // Rapporto di Efficienza Quantistica E/R
    const evrInfo = classifyEVRMetrics(s);
    const erRatio = evrInfo.erRatio;

    if (s.quality === undefined) {
      s.quality = Math.min(1.0, Math.max(0.5, (instRatio * 1.25)));
    }

    // ── 5.2 QUANTUM EVR SENSOR STATUS (Preserva EVR Sensor MT5 se presente) ──
    if (!s._hasLiveTpo && (!s.evr || s.evr.includes('IN ATTESA') || s.evr.includes('ASSORBIMENTO') || s.evr.includes('ESPANSIONE') || s.evr.includes('ACCUMULO') || s.evr.includes('DISTRIBUZIONE') || s.evr.includes('VUOTO') || s.evr.includes('BASSO'))) {
      s.evr = evrInfo.label;
    }

    // ── 6. Footprint (Order Flow Cluster coerente a gridStep = 1.0 pt) ──
    const binStep = a.gridStep || 1.0;
    const binnedPrice = Math.round(tick.price / binStep) * binStep;
    const pKey = binnedPrice.toFixed(dec);
    if (!s.footprint[pKey]) s.footprint[pKey] = { v: 0, b: 0, s: 0 };
    s.footprint[pKey].v += tick.vol;
    if (tick.side === 'buy') s.footprint[pKey].b += tick.vol;
    else s.footprint[pKey].s += tick.vol;

    // ── 6.1 INSTITUTIONAL VPOC (Volume Point of Control from Footprint) ──
    // Mantiene il livello istituzionale ufficiale MT5; calcola solo se MT5 non ha fornito vpoc
    if (!s.vpoc) {
      if (!s._maxVpocVol || s.footprint[pKey].v > s._maxVpocVol) {
        s._maxVpocVol = s.footprint[pKey].v;
        s.vpoc = Number(pKey);
      }
    }

    // ── 6.2 INSTITUTIONAL DPOC (Delta Point of Control from Footprint) ──
    if (!s.dpoc) {
      const lvlDelta = Math.abs(s.footprint[pKey].b - s.footprint[pKey].s);
      if (!s._maxDpocDelta || lvlDelta > s._maxDpocDelta) {
        s._maxDpocDelta = lvlDelta;
        s.dpoc = Number(pKey);
      }
    }

    // ── 6.3 3D TOPOLOGICAL QUANTUM CLASSIFICATION (5D Manifold) ──
    a.topology = computeTopologicalClassification(a, s, tick.price);

    // ── 6.4 DYNAMIC INSTITUTIONAL SQUEEZE SCORE (Unified Model con Topologia 3D) ──
    a.squeeze = computeInstitutionalSqueeze(a, s, tick.price);

    // ── 7.1 ORDER FLOW TRAP DETECTION ENGINE ──
    const range = (s.high - s.low) || (a.gridStep * 10);
    const nearHigh = (s.high - tick.price) <= (range * 0.08);
    const nearLow  = (tick.price - s.low)  <= (range * 0.08);
    const now = Date.now();
    if (!a._trapWarmupUntil) a._trapWarmupUntil = now + 6000;
    const minTrapShift = Math.max(3.0, (a.gridStep || 1) * 3);
    const TRAP_SAME_LEVEL_COOLDOWN_MS = 300000;

    // Trap High: Prezzo sui massimi con delta positivo ma rigetto a ribasso
    if (nearHigh && s.instDelta > 400 && tick.side === 'sell') {
      const sameLevel = s._lastNotifiedTopPrice != null && Math.abs(s.high - s._lastNotifiedTopPrice) < minTrapShift;
      const cooldownOk = !sameLevel || (now - (s._lastNotifiedTopTime || 0) > TRAP_SAME_LEVEL_COOLDOWN_MS);
      if ((!s.topTrap || !s.topTrap.triggered || (now - (s.topTrap.lastTime || 0) > 12000))) {
        s.topTrap = {
          price: s.high,
          delta: Math.abs(Math.round(s.instDelta * 0.35)),
          triggered: true,
          lastTime: now,
          desc: 'TOP ABSORBED [TRAPPED BUYERS]'
        };
        if (now >= a._trapWarmupUntil && cooldownOk) {
          s._lastNotifiedTopPrice = s.high;
          s._lastNotifiedTopTime = now;
          if (typeof window.triggerTrapNotification === 'function') {
            window.triggerTrapNotification('top', tick.symbol, s.topTrap);
          }
        }
      }
    }

    // Trap Low: Prezzo sui minimi con delta negativo ma assorbimento a rialzo
    if (nearLow && s.instDelta < -400 && tick.side === 'buy') {
      const sameLevel = s._lastNotifiedBotPrice != null && Math.abs(s.low - s._lastNotifiedBotPrice) < minTrapShift;
      const cooldownOk = !sameLevel || (now - (s._lastNotifiedBotTime || 0) > TRAP_SAME_LEVEL_COOLDOWN_MS);
      if ((!s.botTrap || !s.botTrap.triggered || (now - (s.botTrap.lastTime || 0) > 12000))) {
        s.botTrap = {
          price: s.low,
          delta: -Math.abs(Math.round(s.instDelta * 0.35)),
          triggered: true,
          lastTime: now,
          desc: 'BOT ABSORBED [TRAPPED SELLERS]'
        };
        if (now >= a._trapWarmupUntil && cooldownOk) {
          s._lastNotifiedBotPrice = s.low;
          s._lastNotifiedBotTime = now;
          if (typeof window.triggerTrapNotification === 'function') {
            window.triggerTrapNotification('bot', tick.symbol, s.botTrap);
          }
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
        if (typeof window._onLiveTick === 'function') {
            window._onLiveTick(tick.symbol, tick.price, tick.vol, tick.side);
        }
        this._lastRender = now;
    }
  }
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
      const curLivePrice = (typeof a.price === 'number' && a.price > 0) ? a.price : ((s && typeof s.price === 'number') ? s.price : 0);
      const baseObj = ASSET_BASELINES[sym];

      // Se abbiamo dati ufficiali live MT5, risincronizza istantaneamente su quelli reali (ZERO DATI FINTI)
      if (window.lastMt5Tpo && window.lastMt5Tpo.current) {
        const cur = window.lastMt5Tpo.current;
        // Uno zero indica livello non disponibile: non mantenere un POC precedente.
        for (const key of ['vpoc', 'tpoc', 'dpoc', 'confluent_poc']) {
          const value = Number(cur[key]);
          s[key] = Number.isFinite(value) && value > 0 ? value : 0;
        }
        if (cur.vah > 0)  s.vah  = Number(cur.vah);
        if (cur.val > 0)  s.val  = Number(cur.val);
        if (cur.shape) {
          s.shapeCode = String(cur.shape).trim();
          s.shape = s.shapeCode + '-Shape';
        }
        if (cur.shape_adv) s.shapeAdv = String(cur.shape_adv).trim().toUpperCase();
        if (cur.evr)  s.evr  = cur.evr;
        if (cur.total_vol !== undefined && cur.total_vol !== null) {
          s._authTpoVol = Number(cur.total_vol);
          s._livePendingVol = 0;
          s.vol = s._authTpoVol;
        }
        if (cur.delta !== undefined && cur.delta !== null) {
          s._authTpoDelta = Number(cur.delta);
          s._livePendingDelta = 0;
          s.delta = s._authTpoDelta;
        }
        if (cur.extreme_trap) s.extremeTrap = cur.extreme_trap;
        if (cur.tails) s.tails = cur.tails;
        if (cur.poc_status) s.pocStatus = cur.poc_status;
        if (cur.poc_defense) s.pocDefense = cur.poc_defense;
        if (cur.raw_lines) s.rawLines = cur.raw_lines;
        if (cur.order_flow) s.orderFlowRegime = cur.order_flow;
        s.footprint = {};
      } else {
        const resetP = curLivePrice || (baseObj ? baseObj.price : 0);
        const resetVpoc = (s && s.vpoc) || (baseObj ? (baseObj.vpoc || baseObj.price) : resetP);
        a.price = resetP;
        s.high = curLivePrice || (baseObj ? baseObj.high : resetP);
        s.low = curLivePrice || (baseObj ? baseObj.low : resetP);
        s.vpoc = resetVpoc;
        s.tpoc = resetVpoc;
        s.dpoc = resetVpoc;
        s.vol = 0;
        s.delta = 0;
        s.rawDelta = 0;
        s.instDelta = 0;
        s.wall = 0;
        s._authTpoVol = undefined;
        s._authTpoDelta = undefined;
        s._authInstDelta = undefined;
        s._authRawDelta = undefined;
        s._livePendingVol = 0;
        s._livePendingDelta = 0;
        s._livePendingInst = 0;
        s._livePendingRaw = 0;
        s._hasLiveTpo = false;
        s._hasLiveM30 = false;
        s.footprint = {};
      }
      s._maxVpocVol = 0;
      delete a._topoScores;
      delete a._currentActiveArchetype;
      delete a.topology;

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
// WEEKEND GUARD: a mercati chiusi (sabato e domenica prima delle 23:00) NON eseguire il reset di sessione
function _isWeekendClosed() {
  const d = new Date();
  const wd = d.getDay(); // 0=dom, 6=sab
  if (wd === 6) return true; // sabato intero
  if (wd === 0 && d.getHours() < 23) return true; // domenica prima delle 23:00
  return false;
}

setInterval(() => {
  if (_isWeekendClosed()) return; // Blocco totale nel weekend — nessun reset, nessuna sessione fantasma
  const nowD = new Date();
  const todayStr = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, '0')}-${String(nowD.getDate()).padStart(2, '0')}`;
  const curAsset = window.currentAsset || 'EURUSD';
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

Object.assign(window.VOLUMATH, { getEVRClass, classifyEVRMetrics, formatPrice, formatVol, sign, computeInstitutionalSqueeze, computeTopologicalClassification, DataConnector, executeEngineMidnightReset });


