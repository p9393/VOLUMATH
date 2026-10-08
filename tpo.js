// tpo.js — VOLUMATH QUANTUM 3D: ADVANCED MATHEMATICAL VOLUMETRIC POINT CLOUD & TOPOLOGICAL MANIFOLD ENGINE
// Revolutionary 5D Phase-Space Microstructure Visualizer (X: Time, Y: Price, Z: Delta Depth, R: Vol, C: Imbalance)
// Featuring 3D Topological KDE Manifolds, Luminous 3D Golden POC Vector, Order Flow Streamlines & 60 FPS Orbit.

(function() {
'use strict';

// ── 1. ASSET SPECIFICATIONS & CME DISCRETIZATION ──
function getAssetConfig(asset) {
  const sym = (asset || 'ES').toUpperCase();
  const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
  const currentObj = globalAssets[sym];
  const s = currentObj && currentObj.sessions && currentObj.sessions[0];
  const sessionVpoc = (s && typeof s.vpoc === 'number') ? s.vpoc : null;

  const defaultBase = (sym === 'NQ' || sym === 'MNQ' || sym === 'USTEC' || sym === 'NAS100') ? 31255.0
                    : (sym === 'ES' || sym === 'MES' || sym === 'US500') ? 7824.0
                    : (sym === 'YM' || sym === 'MYM' || sym === 'US30' || sym === 'DJI') ? 51550.0
                    : (sym === 'RTY' || sym === 'M2K') ? 2868.0
                    : (sym === 'GC' || sym === 'MGC' || sym === 'XAUUSD') ? 4160.0
                    : (sym === 'CL' || sym === 'MCL') ? 88.70
                    : (sym === '6E' || sym === 'EURUSD') ? 1.12425
                    : (sym === 'BTCUSD') ? 67245.50
                    : (sym === 'DE40' || sym === 'DAX') ? 24984.50
                    : 7824.0;

  // Ancora solida d'asta: priorità assoluta al POC di sessione o baseline istituzionale
  let basePrice = sessionVpoc || defaultBase;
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
  } else if (sym === 'CL' || sym === 'MCL') {
    step = 0.01; digits = 2; tickVal = 10.0;
  } else if (sym === '6E' || sym === 'EURUSD') {
    step = 0.00005; digits = 5; tickVal = 6.25;
  } else if (sym === 'BTCUSD') {
    step = 1.0; digits = 2; tickVal = 1.0;
  } else if (sym === 'DE40' || sym === 'DAX') {
    step = 0.5; digits = 1; tickVal = 25.0;
  }

  if (currentObj) {
    if (typeof currentObj.tickSize === 'number') step = currentObj.tickSize;
    if (typeof currentObj.digits === 'number') digits = currentObj.digits;
  }

  // Golden POC condiviso al 100% con Order Flow Footprint Delta
  const goldenPocPrice = sessionVpoc || (+(basePrice + 2 * step).toFixed(digits));

  return {
    basePrice,
    goldenPocPrice,
    step,
    digits,
    name: sym,
    tickVal
  };
}

// ── 1B. QUANTUM COLOR THEMES & CUSTOMIZATION SYSTEM ──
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
    bgGradient: ['#090e18', '#05080e', '#020306']
  },
  matrix: {
    id: 'matrix',
    name: 'Obsidian Matrix',
    buyColor: '#00ff66',
    buyGlow: 'rgba(0, 255, 102, 0.35)',
    sellColor: '#ff3344',
    sellGlow: 'rgba(255, 51, 68, 0.35)',
    pocColor: '#ffd700',
    pocGlow: 'rgba(255, 215, 0, 0.45)',
    manifoldWire: 'rgba(0, 255, 102, 0.26)',
    manifoldFill: 'rgba(0, 255, 102, 0.05)',
    cageColor: 'rgba(10, 32, 18, 0.5)',
    cageAccent: 'rgba(0, 255, 102, 0.25)',
    bgGradient: ['#030d06', '#020603', '#000000']
  },
  solar: {
    id: 'solar',
    name: 'Solar Flare',
    buyColor: '#00e5ff',
    buyGlow: 'rgba(0, 229, 255, 0.35)',
    sellColor: '#ff5500',
    sellGlow: 'rgba(255, 85, 0, 0.35)',
    pocColor: '#ffbb00',
    pocGlow: 'rgba(255, 187, 0, 0.45)',
    manifoldWire: 'rgba(255, 140, 0, 0.28)',
    manifoldFill: 'rgba(255, 140, 0, 0.05)',
    cageColor: 'rgba(38, 22, 10, 0.5)',
    cageAccent: 'rgba(255, 140, 0, 0.25)',
    bgGradient: ['#140b05', '#0a0502', '#020100']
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
    bgGradient: ['#070d1e', '#030710', '#010206']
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
    bgGradient: ['#0f172a', '#090d16', '#020617']
  }
};

// ── HELPER: SESSION DATE & INTRADAY BRACKET DETERMINATION (00:00 MIDNIGHT RESET) ──
function getTodayDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getSessionElapsedBrackets() {
  const now = new Date();
  const todayStr = getTodayDateString(now);
  const totalMinutes = now.getHours() * 60 + now.getMinutes();

  // Se la modalità è impostata su simulazione giornata intera (FULL_DAY), usa tutti i 46 bracket
  if (window.VOLUMATH && window.VOLUMATH.sessionMode === 'FULL_DAY') {
    return {
      numSlices: 46,
      lastSliceIdx: 45,
      activeSliceLabel: 'AT',
      activeTimeStr: '22:30',
      sessionDate: todayStr,
      totalMinutes,
      isIntraday: false
    };
  }

  // Sessione Intraday Reale da Mezzanotte (00:00):
  // Bracket 0: 00:00 - 00:30 (A)
  // Bracket 16: 08:00 - 08:30 (Q)
  // ...
  const curIdx = Math.min(45, Math.max(0, Math.floor(totalMinutes / 30)));
  const numSlices = curIdx + 1; // Slices scambiate da 00:00 fino al momento corrente
  const activeLabel = curIdx < 26 
    ? String.fromCharCode(65 + curIdx) 
    : ('A' + String.fromCharCode(65 + (curIdx - 26)));
  const activeH = String(Math.floor((curIdx * 30) / 60)).padStart(2, '0');
  const activeM = String((curIdx * 30) % 60).padStart(2, '0');

  return {
    numSlices,
    lastSliceIdx: curIdx,
    activeSliceLabel: activeLabel,
    activeTimeStr: `${activeH}:${activeM}`,
    sessionDate: todayStr,
    totalMinutes,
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
                        : (cfg.name === 'YM' || cfg.name === 'MYM' || cfg.name === 'US30') ? 220 // 220 pts
                        : (cfg.name === 'GC' || cfg.name === 'MGC' || cfg.name === 'XAUUSD') ? 180 // 18 pts
                        : (cfg.name === 'CL' || cfg.name === 'MCL') ? 120 // 1.20 pts
                        : (cfg.name === '6E' || cfg.name === 'EURUSD') ? 80 // 40 pips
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

// ── 2. MATHEMATICAL 5D VOLUMETRIC POINT CLOUD GENERATOR (00:00 MIDNIGHT ROLLOVER) ──
function generateQuantumPointCloud(asset, tf = 'M30') {
  const cfg = getAssetConfig(asset);
  const baseP = cfg.basePrice;
  const step = cfg.step;
  const digits = cfg.digits;
  const sym = (asset || 'ES').toUpperCase();

  // Calcolo dinamico bracket trascorsi da mezzanotte 00:00 ad oggi
  const elapsed = getSessionElapsedBrackets();
  const numSlices = elapsed.numSlices;

  // Escursione realistica per ogni singolo bracket da 30 minuti secondo la volatilità dell'asset
  const bracketTicks = (sym === 'NQ' || sym === 'MNQ' || sym === 'USTEC' || sym === 'NAS100') ? 140
                      : (sym === 'BTCUSD') ? 600
                      : (sym === 'YM' || sym === 'MYM' || sym === 'US30' || sym === 'DJI') ? 90
                      : (sym === 'GC' || sym === 'MGC' || sym === 'XAUUSD') ? 50
                      : (sym === 'CL' || sym === 'MCL') ? 45
                      : (sym === '6E' || sym === 'EURUSD') ? 40
                      : 42; // ES / MES / US500: 42 ticks = 10.50 pts per lato (21.0 pts per bracket)
  const halfLevels = bracketTicks;

  const points = [];
  const trajectory = [];
  let totalSessionVol = 0;
  const priceVolumeMap = {};

  // Curva di rotazione d'asta istituzionale per le 4 sessioni giornaliere (Asia, Londra, NY Open, NY Close)
  const driftWeights = [
    // 00:00 - 07:30 [0..15]: ASIA / PACIFIC (Range notturno equilibrato: rotazione da -18 a +12 ticks)
    -4, -8, -12, -16, -18, -14, -8, -2, 4, 8, 12, 10, 6, 2, 4, 8,
    // 08:00 - 14:00 [16..28]: EUROPE / LONDON (Espansione europea verso i minimi di liquidità -36 ticks e breakout rialzista a +40 ticks)
    -14, -24, -36, -30, -18, 0, 16, 28, 40, 44, 36, 26, 16,
    // 14:30 - 20:30 [29..41]: US / NEW YORK OPEN (Picco volumetrico istituzionale: trend verso il Session High a +72 ticks, rotazione a -12 ticks)
    28, 46, 62, 72, 68, 54, 40, 24, 8, -4, -12, -8, 2,
    // 21:00 - 23:00 [42..45]: NY CLOSE & CME SETTLE (Bilanciamento finale verso l'equilibrio del Golden POC)
    8, 12, 6, 0
  ];

  const driftMultiplier = (sym === 'NQ' || sym === 'MNQ' || sym === 'USTEC' || sym === 'NAS100') ? 4.5
                        : (sym === 'BTCUSD') ? 28.0
                        : (sym === 'YM' || sym === 'MYM' || sym === 'US30' || sym === 'DJI') ? 2.5
                        : 1.0;

  // Calcolo escursione min/max dei prezzi generati per l'auto-scaling adattivo
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  for (let sIdx = 0; sIdx < numSlices; sIdx++) {
    const drift = (driftWeights[sIdx] || 0) * step * driftMultiplier;
    const sliceCenterP = baseP + drift;
    const pLo = sliceCenterP - halfLevels * step;
    const pHi = sliceCenterP + halfLevels * step;
    if (pLo < minPrice) minPrice = pLo;
    if (pHi > maxPrice) maxPrice = pHi;
  }
  minPrice = parseFloat(minPrice.toFixed(digits));
  maxPrice = parseFloat(maxPrice.toFixed(digits));
  const scaleCtx = { cfg, minPrice, maxPrice, pocPrice: baseP };

  for (let sIdx = 0; sIdx < numSlices; sIdx++) {
    const drift = (driftWeights[sIdx] || 0) * step * driftMultiplier;
    const sliceCenterP = baseP + drift;

    // Calcolo orario formattato HH:MM
    const totalMinutes = sIdx * 30;
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    const timeStr = `${hh}:${mm}`;

    // Lettera bracket Dalton standard (A..Z, poi AA..AT)
    const sliceLabel = sIdx < 26 
      ? String.fromCharCode(65 + sIdx) 
      : ('A' + String.fromCharCode(65 + (sIdx - 26)));

    // Identificazione sessione d'asta e moltiplicatore volumetrico
    let sessionName = 'ASIA / PACIFIC';
    let sessionColor = '#38bdf8';
    let volMultiplier = 1.0;

    if (sIdx < 16) {
      sessionName = 'ASIA / PACIFIC';
      sessionColor = '#38bdf8';
      volMultiplier = 0.70; // Volumi notturni moderati
    } else if (sIdx < 29) {
      sessionName = 'EUROPE / LONDON';
      sessionColor = '#a855f7';
      volMultiplier = 1.30; // Accelerazione europea
    } else if (sIdx < 42) {
      sessionName = 'US / NEW YORK OPEN';
      sessionColor = '#00f5c8';
      volMultiplier = 2.40; // Picco istituzionale USA
    } else {
      sessionName = 'NY CLOSE / SETTLE';
      sessionColor = '#ffd700';
      volMultiplier = 0.90; // Chiusura d'asta
    }

    let sliceTotalVol = 0;
    let sliceWeightedPriceSum = 0;
    let sliceWeightedDeltaSum = 0;

    const sigma = Math.max(8.0, halfLevels * 0.28);

    for (let lIdx = -halfLevels; lIdx <= halfLevels; lIdx++) {
      const p = parseFloat((sliceCenterP + lIdx * step).toFixed(digits));
      const distFromCenter = Math.abs(lIdx);

      // Gaussian bell probability density function around slice center
      const density = Math.exp(-0.5 * Math.pow(distFromCenter / sigma, 2));

      // Visual sparsity per code estreme (permette di vedere code e single prints)
      if (density < 0.02 && Math.random() > 0.20) continue;

      const baseVol = Math.round((200 + 4200 * density + (Math.random() * 500)) * volMultiplier);
      const buyFraction = 0.44 + 0.16 * Math.sin(sIdx * 0.4 + lIdx * 0.18) + (Math.random() * 0.10 - 0.05);
      const buyVol = Math.round(baseVol * Math.max(0.15, Math.min(0.85, buyFraction)));
      const sellVol = baseVol - buyVol;
      const netDelta = buyVol - sellVol;

      // Z-depth: dislocamento spaziale proporzionale all'order flow imbalance, rigorosamente vincolato entro [-130, +130]
      const rawZ = (netDelta / 1400) * 115;
      const zDepth = Math.max(-130, Math.min(130, rawZ));

      // Imbalance ratio
      const imbRatio = buyVol > sellVol ? (buyVol / Math.max(1, sellVol)) : (sellVol / Math.max(1, buyVol));

      // Spaziatura modello 3D lungo X e Y: perfettamente contenuta nel viewport
      const mx = (sIdx - 22.5) * 19.2;
      const my = priceToY(p, scaleCtx);
      const mz = zDepth;

      points.push({
        id: `${sIdx}_${p}`,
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
        mz
      });

      sliceTotalVol += baseVol;
      sliceWeightedPriceSum += p * baseVol;
      sliceWeightedDeltaSum += zDepth * baseVol;

      priceVolumeMap[p] = (priceVolumeMap[p] || 0) + baseVol;
      totalSessionVol += baseVol;
    }

    if (sliceTotalVol > 0) {
      const avgP = sliceWeightedPriceSum / sliceTotalVol;
      trajectory.push({
        sIdx,
        timeStr,
        sessionName,
        price: avgP,
        mx: (sIdx - 22.5) * 19.2,
        my: priceToY(avgP, scaleCtx),
        mz: Math.max(-130, Math.min(130, (sliceWeightedDeltaSum / sliceTotalVol))),
        label: sliceLabel,
        vol: sliceTotalVol
      });
    }
  }

  // ── SINCRONIZZAZIONE PERFETTA GOLDEN POC (3D Point Cloud <-> Footprint Ladder) ──
  const targetGoldenPoc = (typeof cfg.goldenPocPrice === 'number' && cfg.goldenPocPrice > 0) ? cfg.goldenPocPrice : baseP;
  let maxVpocVol = 0;
  Object.keys(priceVolumeMap).forEach(pStr => {
    const v = priceVolumeMap[pStr];
    if (v > maxVpocVol) maxVpocVol = v;
  });

  // Garantisce che il Golden POC condiviso sia il picco assoluto di volume composito
  const guaranteedPocVol = Math.round(Math.max(maxVpocVol, 24000) * 1.35);
  priceVolumeMap[targetGoldenPoc] = guaranteedPocVol;
  let pocPrice = targetGoldenPoc;

  // Calculate Value Area 70%
  const sortedLevels = Object.keys(priceVolumeMap).map(Number).sort((a,b)=>a-b);
  const targetVaVol = totalSessionVol * 0.70;
  let runningVaVol = guaranteedPocVol;
  let pocIdx = sortedLevels.indexOf(pocPrice);
  if (pocIdx < 0) pocIdx = Math.floor(sortedLevels.length / 2);

  let up = pocIdx + 1, dn = pocIdx - 1;
  let vahIdx = pocIdx, valIdx = pocIdx;

  while (runningVaVol < targetVaVol && (up < sortedLevels.length || dn >= 0)) {
    const upV = up < sortedLevels.length ? (priceVolumeMap[sortedLevels[up]] || 0) : -1;
    const dnV = dn >= 0 ? (priceVolumeMap[sortedLevels[dn]] || 0) : -1;
    if (upV >= dnV && upV !== -1) {
      runningVaVol += upV;
      vahIdx = up;
      up++;
    } else if (dnV !== -1) {
      runningVaVol += dnV;
      valIdx = dn;
      dn--;
    } else {
      break;
    }
  }

  let vahPrice = sortedLevels[vahIdx] || (pocPrice + 32 * step);
  let valPrice = sortedLevels[valIdx] || (pocPrice - 32 * step);

  // ── REGOLE ISTITUZIONALI CME/DALTON: VALUE AREA REALISTICA (55% - 70% DEL RANGE DI GIORNATA) ──
  // Garantisce che VAH e VAL segnino sempre con autorevolezza i confini autentici della sessione e non collassino MAI sul POC
  const curDayRange = Math.max(step * 60, maxPrice - minPrice);
  const targetMinVaSpan = Math.max(step * 45, curDayRange * 0.58);
  if ((vahPrice - valPrice) < targetMinVaSpan) {
    const halfNeedTicks = Math.round((targetMinVaSpan / 2) / step);
    vahPrice = parseFloat((pocPrice + halfNeedTicks * step).toFixed(digits));
    valPrice = parseFloat((pocPrice - halfNeedTicks * step).toFixed(digits));
  }
  // Separazione garantita minima di sicurezza tra Golden POC e ciascun confine VA (impedisce che si appiccichino)
  const minClearanceTicks = Math.max(8, Math.round((curDayRange * 0.16) / step));
  if (vahPrice <= pocPrice + minClearanceTicks * step) {
    vahPrice = parseFloat((pocPrice + minClearanceTicks * step).toFixed(digits));
  }
  if (valPrice >= pocPrice - minClearanceTicks * step) {
    valPrice = parseFloat((pocPrice - minClearanceTicks * step).toFixed(digits));
  }
  vahPrice = parseFloat(Math.min(maxPrice, vahPrice).toFixed(digits));
  valPrice = parseFloat(Math.max(minPrice, valPrice).toFixed(digits));

  // Tag points with Value Area and VPOC status
  points.forEach(pt => {
    pt.isVpoc = Math.abs(pt.price - pocPrice) < (step * 0.5);
    pt.inVA = pt.price >= valPrice - 0.0001 && pt.price <= vahPrice + 0.0001;
  });

  // Sincronizza lo stato globale ASSETS per coincidenza assoluta VPOC/TPOC/DPOC e confini sessione
  const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
  const curAssetObj = globalAssets[asset];
  if (curAssetObj && curAssetObj.sessions && curAssetObj.sessions[0]) {
    curAssetObj.sessions[0].vpoc = pocPrice;
    curAssetObj.sessions[0].tpoc = pocPrice;
    curAssetObj.sessions[0].dpoc = pocPrice;
    curAssetObj.sessions[0].vah = vahPrice;
    curAssetObj.sessions[0].val = valPrice;
    curAssetObj.sessions[0].high = maxPrice;
    curAssetObj.sessions[0].low = minPrice;
  }

  return {
    cfg,
    points,
    trajectory,
    pocPrice,
    vahPrice,
    valPrice,
    totalSessionVol,
    priceVolumeMap,
    numSlices: elapsed.numSlices,
    lastSliceIdx: elapsed.lastSliceIdx,
    activeSliceLabel: elapsed.activeSliceLabel,
    activeTimeStr: elapsed.activeTimeStr,
    sessionDate: elapsed.sessionDate,
    totalMinutes: elapsed.totalMinutes,
    isIntraday: elapsed.isIntraday,
    minPrice,
    maxPrice
  };
}

// ── 3. 3D TOPOLOGICAL KDE (KERNEL DENSITY ESTIMATION) MANIFOLD MESH ──
function buildKdeManifoldMesh(cloudData) {
  const { points, cfg } = cloudData;
  const gridX = 26;
  const gridY = 24;
  const meshVertices = [];
  const meshFaces = [];

  const minX = -440, maxX = 440;
  const minY = -260, maxY = 260;

  for (let ix = 0; ix <= gridX; ix++) {
    const x = minX + (ix / gridX) * (maxX - minX);
    meshVertices[ix] = [];

    for (let iy = 0; iy <= gridY; iy++) {
      const y = minY + (iy / gridY) * (maxY - minY);

      // Gaussian summation of neighboring volumetric masses
      let density = 0;
      let netZDisplace = 0;
      let weightSum = 0;

      for (let i = 0; i < points.length; i += 3) {
        const pt = points[i];
        const dx = (x - pt.mx) / 48;
        const dy = (y - pt.my) / 36;
        const distSq = dx * dx + dy * dy;
        if (distSq < 9.0) {
          const w = Math.exp(-0.5 * distSq) * (pt.vol / 2000);
          density += w;
          netZDisplace += pt.mz * w;
          weightSum += w;
        }
      }

      const avgZ = weightSum > 0 ? (netZDisplace / weightSum) : 0;
      // Z manifold surface elevation proportional to local probability density
      const z = avgZ + Math.min(85, density * 12);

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
    this.asset = 'ES';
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
    this.showGoldenPoc = true;       // 3D Piercing Laser Golden POC Vector
    this.showValueAreaPlanes = true; // 3D VAH & VAL Slices
    this.showStreamlines = true;     // Flow momentum streamlines
    this.showBoundingCage = true;    // 3D Spatial Matrix Cage & Coordinates
    this.showLadder = true;          // Footprint Ladder Panel on Right

    // Color Theme & Customization System
    this.theme = this._loadSavedTheme();

    // Advanced 3D Institutional Features
    this.showPriceBeacon = true;      // Faro LED e anelli radar sul bracket attivo
    this.showLivePriceLine = true;    // Linea laser del prezzo live non invasiva
    this.beaconPulse = 0.0;           // Animazione continua radar
    this.timeFlowPhase = 0.0;         // Fase di scorrimento idrodinamico continuo del tempo da sinistra a destra
    this.minVolumeFilter = 0;         // Whale Radar filter (min volume threshold)
    this.compressionFactor = 0.0;     // 0.0 = Split temporale, 1.0 = Converged/Unsplit composito
    this.targetCompression = 0.0;     // Target per transizione fluida
    this.isConverged = false;         // Stato split/unsplit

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

    this._reloadDataset();
    this._bindControls();
    this._resize();
    this._startLoop();
    this._startSessionWatchdog();
  }

  _reloadDataset() {
    this.cloudData = generateQuantumPointCloud(this.asset, this.tf);
    this.manifoldMesh = buildKdeManifoldMesh(this.cloudData);
    const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
    const curAsset = globalAssets[this.asset];
    this.livePrice = (curAsset && typeof curAsset.price === 'number') ? curAsset.price : this.cloudData.cfg.basePrice;
    this.vahPrice = this.cloudData.vahPrice;
    this.valPrice = this.cloudData.valPrice;
    this.goldenPocPrice = this.cloudData.pocPrice;
    if (curAsset && curAsset.sessions && curAsset.sessions[0]) {
      curAsset.sessions[0].vah = this.cloudData.vahPrice;
      curAsset.sessions[0].val = this.cloudData.valPrice;
      curAsset.sessions[0].vpoc = this.cloudData.pocPrice;
      curAsset.sessions[0].tpoc = this.cloudData.pocPrice;
      curAsset.sessions[0].dpoc = this.cloudData.pocPrice;
      curAsset.sessions[0].sessionDate = this.cloudData.sessionDate;
      if (!curAsset.sessions[0].vol || curAsset.sessions[0].vol === 78500) {
        curAsset.sessions[0].vol = this.cloudData.totalSessionVol;
      }
    }
    this._syncDomHud();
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
    this._reloadDataset();
    this.render();

    const titleEl = document.getElementById('obsidianAssetTitle');
    if (titleEl) titleEl.textContent = asset === 'US500' ? 'ES Z4' : asset;
  }

  setTimeframe(tf) {
    if (!tf) return;
    this.tf = tf;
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

    if (preset === '3d_orbit' || preset === 'terminal_dalton') {
      this.camera.targetYaw = 0.62;
      this.camera.targetPitch = 0.38;
      this.camera.targetDistance = 1200;
      this.camera.target.y = -18;
      this.panX = 0;
      this.panY = 0;
      this.zoomScale = 1.0;
    } else if (preset === '2d_front' || preset === 'mt5_pro') {
      // Orthographic Front: Time (X) vs Price (Y)
      this.camera.targetYaw = 0.00;
      this.camera.targetPitch = 0.00;
      this.camera.targetDistance = 1050;
      this.camera.target.y = 0;
      this.panX = 0;
      this.panY = 0;
      this.zoomScale = 1.0;
    } else if (preset === '2d_profile' || preset === 'obsidian_footprint') {
      // Orthographic Profile: Lateral Depth (Z) vs Price (Y)
      this.camera.targetYaw = Math.PI / 2;
      this.camera.targetPitch = 0.00;
      this.camera.targetDistance = 1050;
      this.camera.target.y = 0;
      this.panX = 0;
      this.panY = 0;
      this.zoomScale = 1.0;
    } else if (preset === 'top_down') {
      // Aerial Top-Down: Time (X) vs Delta Depth (Z)
      this.camera.targetYaw = 0.00;
      this.camera.targetPitch = 1.54; // ~88 deg
      this.camera.targetDistance = 1100;
      this.camera.target.y = 0;
      this.panX = 0;
      this.panY = 0;
      this.zoomScale = 1.0;
    }

    this.camera.animating = true;
    this._syncModeTabsUI();
    this.render();
  }

  zoomIn() {
    this.camera.distance = Math.max(350, this.camera.distance * 0.82);
    this.camera.targetDistance = this.camera.distance;
    this.camera.animating = false;
    this.render();
  }

  zoomOut() {
    this.camera.distance = Math.min(2600, this.camera.distance * 1.22);
    this.camera.targetDistance = this.camera.distance;
    this.camera.animating = false;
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
    this.showManifold = !this.showManifold;
    this.render();
    return this.showManifold;
  }

  toggleGoldenPoc() {
    this.showGoldenPoc = !this.showGoldenPoc;
    this.render();
    return this.showGoldenPoc;
  }

  toggleStreamlines() {
    this.showStreamlines = !this.showStreamlines;
    this.render();
    return this.showStreamlines;
  }

  toggleCage() {
    this.showBoundingCage = !this.showBoundingCage;
    this.render();
    return this.showBoundingCage;
  }

  toggleValueArea() {
    this.showValueAreaPlanes = !this.showValueAreaPlanes;
    this.render();
    return this.showValueAreaPlanes;
  }

  toggleLadder() {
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

  // ── THEME CUSTOMIZATION API ──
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

  setTheme(themeIdOrObj) {
    if (typeof themeIdOrObj === 'string' && QUANTUM_THEMES[themeIdOrObj]) {
      this.theme = { ...QUANTUM_THEMES[themeIdOrObj] };
    } else if (typeof themeIdOrObj === 'object' && themeIdOrObj !== null) {
      this.theme = { ...this.theme, ...themeIdOrObj };
    }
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
    try {
      localStorage.setItem('volumath_quantum_theme', JSON.stringify(this.theme));
    } catch(e) {}
    this.render();
  }

  resetTheme() {
    this.theme = { ...QUANTUM_THEMES.cyberpunk };
    try {
      localStorage.removeItem('volumath_quantum_theme');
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
    this.showPriceBeacon = !this.showPriceBeacon;
    this.render();
    const btn = document.getElementById('btnToggleBeaconLive');
    if (btn) btn.classList.toggle('active', this.showPriceBeacon);
    return this.showPriceBeacon;
  }

  setVolumeFilter(threshold) {
    this.minVolumeFilter = Math.max(0, parseInt(threshold, 10) || 0);
    this.render();
    const label = document.getElementById('whaleRadarVal');
    if (label) {
      label.textContent = this.minVolumeFilter > 0 ? `≥ ${this.minVolumeFilter}` : 'OFF';
    }
    return this.minVolumeFilter;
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
      if (this.viewMode === '3d_orbit' || this.viewMode === 'terminal_dalton') badge.textContent = '3D QUANTUM VOLUMETRIC POINT CLOUD';
      else if (this.viewMode === '2d_front' || this.viewMode === 'mt5_pro') badge.textContent = '2D ORTHOGRAPHIC AUCTION PROJECTION';
      else if (this.viewMode === '2d_profile' || this.viewMode === 'obsidian_footprint') badge.textContent = '2D COMPOSITE VOLUME DENSITY PROFILE';
      else if (this.viewMode === 'top_down') badge.textContent = 'TOP-DOWN ORDER FLOW DELTA MANIFOLD';
      else badge.textContent = '3D QUANTUM VOLUMETRIC ENGINE';
    }
  }

  _syncDomHud() {
    const data = this.cloudData;
    if (!data) return;

    const pocConf = document.getElementById('hudPocConfluence');
    if (pocConf) pocConf.textContent = `★ 3D GOLDEN POC ${data.pocPrice.toFixed(data.cfg.digits)}`;

    const vaRng = document.getElementById('hudVaRange');
    if (vaRng) vaRng.textContent = `VAH ${data.vahPrice.toFixed(data.cfg.digits)} | VAL ${data.valPrice.toFixed(data.cfg.digits)} (70%)`;

    const dayStr = document.getElementById('hudDayStructure');
    if (dayStr) dayStr.textContent = '5D QUANTUM MANIFOLD (ACTIVE CLOUD)';

    const bias = document.getElementById('hudAuctionBias');
    if (bias) bias.textContent = 'INSTITUTIONAL ACCUMULATION ▲';
  }

  _resize() {
    if (!this.canvas) return;
    const p = this.canvas.parentElement;
    if (p && p.clientWidth > 0 && p.clientHeight > 0) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = p.clientWidth;
      const targetH = p.clientHeight;

      if (this.canvas.width !== targetW * dpr || this.canvas.height !== targetH * dpr) {
        this.canvas.width = targetW * dpr;
        this.canvas.height = targetH * dpr;
        this.canvas.style.width = targetW + 'px';
        this.canvas.style.height = targetH + 'px';
        if (this.ctx) {
          this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
    }
  }

  _bindControls() {
    const c = this.canvas;
    if (!c) return;

    c.addEventListener('contextmenu', e => e.preventDefault());

    c.addEventListener('mousedown', e => {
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

      if (this.isDragging) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.lastMouse = { x: e.clientX, y: e.clientY };

        if (this.dragButton === 0) {
          // Left Click: 3D Orbit Trackball
          const rotSpeed = 0.0065;
          this.camera.yaw += dx * rotSpeed;
          this.camera.pitch = Math.max(-1.52, Math.min(1.52, this.camera.pitch + dy * rotSpeed));
          this.camera.targetYaw = this.camera.yaw;
          this.camera.targetPitch = this.camera.pitch;
          this.momentum = { yaw: dx * rotSpeed, pitch: dy * rotSpeed };
        } else if (this.dragButton === 2) {
          // Right Click: Pan in Screen Coordinates
          this.panX += dx;
          this.panY += dy;
        }
        this.render();
      } else {
        this._updateRaycastHover();
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.isDragging) {
        this.isDragging = false;
        c.style.cursor = 'crosshair';
      }
    });

    c.addEventListener('wheel', e => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 0.90 : 1.10;
      this.camera.distance = Math.max(350, Math.min(2600, this.camera.distance * zoomFactor));
      this.camera.targetDistance = this.camera.distance;
      this.camera.animating = false;
      this.render();
    }, { passive: false });

    c.addEventListener('dblclick', () => {
      this.setCameraPreset('3d_orbit');
      this.panX = 0;
      this.panY = 0;
    });

    c.addEventListener('mouseleave', () => {
      this.mousePos = null;
      this.hoveredPoint = null;
      this.render();
    });
  }

  // ── RAYCAST PROXIMITY DETECTION IN 3D SCREEN SPACE ──
  _updateRaycastHover() {
    if (!this.mousePos || !this.projectedPoints) {
      this.hoveredPoint = null;
      return;
    }

    const mx = this.mousePos.x;
    const my = this.mousePos.y;
    let closest = null;
    let minDist = 22; // Hover lock radius (px)

    for (let i = 0; i < this.projectedPoints.length; i++) {
      const pt = this.projectedPoints[i];
      if (!pt.visible) continue;
      const d = Math.hypot(pt.sx - mx, pt.sy - my);
      if (d < minDist) {
        minDist = d;
        closest = pt;
      }
    }

    if (this.hoveredPoint !== closest) {
      this.hoveredPoint = closest;
      this.render();
    }
  }

  // ── REAL-TIME LIVE TICK HOOK & QUANTUM EXCITATIONS ──
  addLiveTick(price, vol = 1, side = 'buy') {
    if (!price || isNaN(price)) return;
    this.livePrice = price;
    this.lastTickTime = Date.now();
    this.lastTickSide = side;

    const data = this.cloudData;
    if (data) {
      // Find nearest price node in latest active time slice (intraday dynamic)
      const latestSIdx = (data.lastSliceIdx !== undefined) ? data.lastSliceIdx : 0;
      let targetNode = data.points.find(p => p.sIdx === latestSIdx && Math.abs(p.price - price) < (data.cfg.step * 0.6));

      if (price < (data.minPrice || price)) data.minPrice = price;
      if (price > (data.maxPrice || price)) data.maxPrice = price;
      data.livePrice = price;

      if (targetNode) {
        targetNode.vol += vol;
        targetNode.delta += (side === 'buy' ? vol : -vol);
        const rawZ = (targetNode.delta / 1200) * 110;
        targetNode.mz = Math.max(-130, Math.min(130, rawZ));
        if (side === 'buy') targetNode.buyVol += vol;
        else targetNode.sellVol += vol;
      } else {
        // Se il livello di prezzo non esiste ancora nel bracket, crealo al volo
        const my = priceToY(price, data);
        const netDelta = (side === 'buy' ? vol : -vol);
        const rawZ = (netDelta / 1200) * 110;
        const zDepth = Math.max(-130, Math.min(130, rawZ));
        const mx = (latestSIdx - 22.5) * 19.2;
        data.points.push({
          id: `${latestSIdx}_${price.toFixed(data.cfg.digits)}`,
          sIdx: latestSIdx,
          timeLabel: data.activeSliceLabel || 'A',
          timeStr: data.activeTimeStr || '00:00',
          sessionName: 'LIVE INTRADAY AUCTION',
          sessionColor: '#00f5c8',
          price: parseFloat(price.toFixed(data.cfg.digits)),
          vol: vol,
          buyVol: side === 'buy' ? vol : 0,
          sellVol: side === 'buy' ? 0 : vol,
          delta: netDelta,
          zDepth,
          imbRatio: 1.0,
          isBuyDominant: side === 'buy',
          mx,
          my,
          mz: zDepth
        });
      }

      // Add to priceVolumeMap for back wall volume profile
      const roundedP = parseFloat(price.toFixed(data.cfg.digits));
      data.priceVolumeMap[roundedP] = (data.priceVolumeMap[roundedP] || 0) + vol;
      data.totalSessionVol = (data.totalSessionVol || 0) + vol;

      // Spawn glowing excitation particle spark
      this.liveExcitations.push({
        price,
        side,
        vol,
        life: 1.0,
        decay: 0.035,
        radius: 3.5 + Math.min(8, Math.sqrt(vol) * 1.5),
        xOffset: (Math.random() - 0.5) * 10,
        yOffset: (Math.random() - 0.5) * 6,
        zOffset: (Math.random() - 0.5) * 12
      });

      if (this.liveExcitations.length > 20) {
        this.liveExcitations.shift();
      }
    }

    // ── ALLINEAMENTO SINCRONO BIDIREZIONALE (Chart <-> Order Flow Footprint Delta) ──
    const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
    const curAsset = globalAssets[this.asset];
    if (curAsset) {
      curAsset.price = price;
      if (curAsset.sessions && curAsset.sessions[0]) {
        const s = curAsset.sessions[0];
        if (s.footprint) {
          const dec = curAsset.digits || (data ? data.cfg.digits : 2);
          const pKey = price.toFixed(dec);
          if (!s.footprint[pKey]) {
            s.footprint[pKey] = { v: 0, b: 0, s: 0 };
          }
          s.footprint[pKey].v += vol;
          if (side === 'buy') s.footprint[pKey].b += vol;
          else s.footprint[pKey].s += vol;
        }
      }
    }

    // Aggiorna istantaneamente la ladder dell'Order Flow Footprint Delta per camminare insieme
    if (typeof window.renderFootprintLadder === 'function') {
      window.renderFootprintLadder(this.asset);
    }

    this.render();
  }

  _startLoop() {
    const loop = () => {
      let needsRedraw = false;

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

      // Continuous Hydrodynamic Time Flow & Beacon Radar Pulse (Flusso da sinistra a destra)
      this.timeFlowPhase = (this.timeFlowPhase || 0) + 0.045;
      if (this.showPriceBeacon) {
        this.beaconPulse = (this.beaconPulse + 0.045) % (Math.PI * 2);
        needsRedraw = true;
      }
      if (this.showStreamlines) {
        needsRedraw = true;
      }

      // Inertia momentum after release
      if (!this.isDragging && (Math.abs(this.momentum.yaw) > 0.0001 || Math.abs(this.momentum.pitch) > 0.0001)) {
        this.camera.yaw += this.momentum.yaw;
        this.camera.pitch = Math.max(-1.52, Math.min(1.52, this.camera.pitch + this.momentum.pitch));
        this.momentum.yaw *= 0.92;
        this.momentum.pitch *= 0.92;
        needsRedraw = true;
      }

      // Live excitation particles decay
      if (this.liveExcitations.length > 0) {
        for (let i = this.liveExcitations.length - 1; i >= 0; i--) {
          this.liveExcitations[i].life -= this.liveExcitations[i].decay;
          if (this.liveExcitations[i].life <= 0) {
            this.liveExcitations.splice(i, 1);
          }
        }
        needsRedraw = true;
      }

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
    this._resize();
    const { ctx, canvas } = this;
    const W = canvas.clientWidth || (canvas.width / (window.devicePixelRatio || 1));
    const H = canvas.clientHeight || (canvas.height / (window.devicePixelRatio || 1));
    if (W < 40 || H < 40) return;

    ctx.clearRect(0, 0, W, H);

    // Deep Obsidian / Quantum Space Backdrop from Theme
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    const bgColors = th.bgGradient || ['#090e18', '#05080e', '#020306'];
    const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, Math.max(W, H) * 0.75);
    bgGrad.addColorStop(0, bgColors[0] || '#090e18');
    bgGrad.addColorStop(0.5, bgColors[1] || '#05080e');
    bgGrad.addColorStop(1, bgColors[2] || '#020306');
    ctx.fillStyle = bgGrad;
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

    // ── C. 3D ORDER FLOW TRAJECTORY STREAMLINES ──
    if (this.showStreamlines && data.trajectory) {
      this._renderStreamlines(W, H, data.trajectory);
    }

    // ── D. 3D VALUE AREA PLANES (VAH & VAL 70%) ──
    if (this.showValueAreaPlanes) {
      this._renderValueAreaPlanes(W, H, data);
    }

    // ── E. 3D GOLDEN POC LASER VECTOR BEAM ──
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

    // ── H. 3D RAYCAST CROSSHAIR & QUANTUM HOLOGRAPHIC HUD ──
    if (this.hoveredPoint) {
      this._render3DQuantumHoloHud(W, H, this.hoveredPoint);
    }

    // ── I. 3D WATERMARK & ORIENTATION GIZMO ──
    this._renderOrientationGizmo(W, H);
  }

  // ── A. 3D BOUNDING CAGE & FLOATING COORDINATE GRIDS (00:00 MIDNIGHT TO 23:00 NEW YORK CLOSE) ──
  _render3DBoundingCage(W, H) {
    const { ctx } = this;
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    const minX = -450, maxX = 450;
    const minY = -260, maxY = 260;
    const minZ = -150, maxZ = 150;

    ctx.save();

    // 1. Session Floor & Ceiling Zones (Translucent Illuminated Mats across the 4 Sessions)
    const sessionZones = [
      { name: 'ASIA / PACIFIC', time: '00:00 - 07:30', brackets: 'A-P', x1: -450, x2: -134, color: 'rgba(56, 189, 248, 0.06)', stroke: 'rgba(56, 189, 248, 0.35)', textCol: '#38bdf8' },
      { name: 'EUROPE / LONDON', time: '08:00 - 14:00', brackets: 'Q-AC', x1: -134, x2: 115, color: 'rgba(168, 85, 247, 0.06)', stroke: 'rgba(168, 85, 247, 0.35)', textCol: '#c084fc' },
      { name: 'US / NEW YORK OPEN', time: '14:30 - 20:30', brackets: 'AD-AP', x1: 115, x2: 365, color: 'rgba(0, 245, 200, 0.08)', stroke: 'rgba(0, 245, 200, 0.45)', textCol: '#00f5c8' },
      { name: 'NY CLOSE / CME SETTLE', time: '21:00 - 23:00', brackets: 'AQ-AT', x1: 365, x2: 450, color: 'rgba(255, 215, 0, 0.06)', stroke: 'rgba(255, 215, 0, 0.35)', textCol: '#ffd700' }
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
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Session Label on Floor
        const midX = (zone.x1 + zone.x2) / 2;
        const pLabel = this.project3D(midX, minY, maxZ - 18, W, H);
        if (pLabel.visible) {
          ctx.fillStyle = zone.textCol;
          ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${zone.name}`, pLabel.sx, pLabel.sy);
          ctx.font = '500 7px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.fillText(`[${zone.time}] [${zone.brackets}]`, pLabel.sx, pLabel.sy + 10);
        }

        // Session Header Banner at Ceiling (Legible from all elevations)
        const pCeil = this.project3D(midX, maxY, maxZ - 18, W, H);
        if (pCeil.visible) {
          ctx.fillStyle = zone.textCol;
          ctx.font = 'bold 8px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`▲ ${zone.name} [${zone.time}]`, pCeil.sx, pCeil.sy - 8);
        }
      }
    });

    // 2. Base Floor Grid Lines (Time X vs Delta Z on ground plane)
    ctx.strokeStyle = th.cageColor || 'rgba(20, 32, 50, 0.45)';
    ctx.lineWidth = 1;

    for (let x = minX; x <= maxX; x += 75) {
      const p1 = this.project3D(x, minY, minZ, W, H);
      const p2 = this.project3D(x, minY, maxZ, W, H);
      if (p1.visible && p2.visible) {
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
    }
    for (let z = minZ; z <= maxZ; z += 50) {
      const p1 = this.project3D(minX, minY, z, W, H);
      const p2 = this.project3D(maxX, minY, z, W, H);
      if (p1.visible && p2.visible) {
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
    }

    // 3. Vertical Illuminated Chamber Portals across the 4 Sessions
    const dividers = [
      { x: -134, name: '08:00 LONDON OPEN ──►', col: '#c084fc', fill: 'rgba(168, 85, 247, 0.04)', stroke: 'rgba(168, 85, 247, 0.45)' },
      { x: 115,  name: '14:30 NEW YORK OPEN ──►', col: '#00f5c8', fill: 'rgba(0, 245, 200, 0.05)', stroke: 'rgba(0, 245, 200, 0.55)' },
      { x: 365,  name: '21:00 CME SETTLE ──►', col: '#ffd700', fill: 'rgba(255, 215, 0, 0.04)', stroke: 'rgba(255, 215, 0, 0.45)' }
    ];

    dividers.forEach(div => {
      const pF1 = this.project3D(div.x, minY, minZ, W, H);
      const pF2 = this.project3D(div.x, minY, maxZ, W, H);
      const pT2 = this.project3D(div.x, maxY, maxZ, W, H);
      const pT1 = this.project3D(div.x, maxY, minZ, W, H);

      if (pF1.visible && pF2.visible && pT2.visible && pT1.visible) {
        ctx.fillStyle = div.fill;
        ctx.beginPath();
        ctx.moveTo(pF1.sx, pF1.sy);
        ctx.lineTo(pF2.sx, pF2.sy);
        ctx.lineTo(pT2.sx, pT2.sy);
        ctx.lineTo(pT1.sx, pT1.sy);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = div.stroke;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Tag Portale al soffitto
        ctx.fillStyle = div.col;
        ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(div.name, (pT1.sx + pT2.sx) / 2, Math.min(pT1.sy, pT2.sy) - 4);
      }
    });

    // 4. Timeline Hourly Ticks with Dalton Letter Brackets (Floor & Ceiling Rails)
    const timeTicks = [
      { x: -432, t: '00:00', l: 'A' },
      { x: -355, t: '02:00', l: 'E' },
      { x: -278, t: '04:00', l: 'I' },
      { x: -201, t: '06:00', l: 'M' },
      { x: -124, t: '08:00', l: 'Q (LDN)' },
      { x: -47,  t: '10:00', l: 'U' },
      { x: 30,   t: '12:00', l: 'Y' },
      { x: 126,  t: '14:30', l: 'AD (NY)' },
      { x: 203,  t: '16:30', l: 'AH' },
      { x: 280,  t: '18:30', l: 'AL' },
      { x: 357,  t: '20:30', l: 'AP' },
      { x: 375,  t: '21:00', l: 'AQ (SETTLE)' },
      { x: 432,  t: '23:00', l: 'AT (CLOSE)' }
    ];

    timeTicks.forEach(tk => {
      const ptTick = this.project3D(tk.x, minY, maxZ, W, H);
      if (ptTick.visible) {
        ctx.fillStyle = tk.t.includes('LDN') || tk.t.includes('NY') || tk.t.includes('SETTLE') ? '#00f5c8' : '#64748b';
        ctx.font = '600 7.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(tk.t, ptTick.sx, ptTick.sy + 9);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 6.5px "JetBrains Mono", monospace';
        ctx.fillText(`[${tk.l}]`, ptTick.sx, ptTick.sy + 17);

        // Small tick marker
        ctx.strokeStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(ptTick.sx, ptTick.sy);
        ctx.lineTo(ptTick.sx, ptTick.sy + 3);
        ctx.stroke();
      }
    });

    // 4b. X-Axis Master Chronological Flow Banner
    const pXTitle = this.project3D(0, minY, maxZ + 46, W, H);
    if (pXTitle.visible) {
      ctx.fillStyle = 'rgba(0, 245, 200, 0.85)';
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('◄── ASSE X: TIMELINE DI SESSIONE [00:00 START ──► FLUSSO CRONOLOGICO DA SINISTRA A DESTRA ──► 23:00 CLOSE] ──►', pXTitle.sx, pXTitle.sy + 14);
    }

    // Z-Axis Depth Tags (Order Flow Delta Imbalance on Left Floor Border)
    const zTags = [
      { z: 140,  t: '+Z BUY Δ (ASK DEPTH)', col: '#00f5c8' },
      { z: 0,    t: 'Z=0 Δ NEUTRO',        col: '#94a3b8' },
      { z: -140, t: '-Z SELL Δ (BID DEPTH)', col: '#ff007f' }
    ];
    zTags.forEach(zt => {
      const pZ = this.project3D(minX - 16, minY, zt.z, W, H);
      if (pZ.visible) {
        ctx.fillStyle = zt.col;
        ctx.font = '700 7px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(zt.t, pZ.sx, pZ.sy);
      }
    });

    // 5. Back Wall Grid (Time X vs Price Y) with Bilateral Price Tags
    ctx.strokeStyle = 'rgba(16, 26, 42, 0.5)';
    const cfg = this.cloudData.cfg;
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

        // Price tag on Right Pillar
        ctx.fillStyle = '#42566d';
        ctx.font = '500 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(pStr, p2.sx + 5, p2.sy + 3);

        // Price tag on Left Pillar
        ctx.textAlign = 'right';
        ctx.fillText(pStr, p1.sx - 5, p1.sy + 3);
      }
    }

    // 6. Axis Bounding Corner Pillars
    const corners = [
      [minX, minY, minZ, minX, maxY, minZ],
      [maxX, minY, minZ, maxX, maxY, minZ],
      [minX, minY, maxZ, minX, maxY, maxZ],
      [maxX, minY, maxZ, maxX, maxY, maxZ]
    ];
    ctx.strokeStyle = th.cageAccent || 'rgba(0, 245, 200, 0.22)';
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

  // ── C. 3D ORDER FLOW TRAJECTORY STREAMLINES (HYDRODYNAMIC FLOW DA SINISTRA A DESTRA) ──
  _renderStreamlines(W, H, trajectory) {
    const { ctx } = this;
    if (trajectory.length < 2) return;

    const comp = this.compressionFactor || 0.0;
    const compX = 1 - comp;

    ctx.save();

    // 1. Base Ribbon Line (Chronological Spine 00:00 -> 23:00)
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
    ctx.lineWidth = 1.6;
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
      ctx.setLineDash([12, 16]);
      ctx.lineDashOffset = -((this.timeFlowPhase || 0) * 22);
      ctx.strokeStyle = '#00f5c8';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = '#00f5c8';
      ctx.shadowBlur = 9;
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
          ctx.moveTo(-4, -3);
          ctx.lineTo(3, 0);
          ctx.lineTo(-4, 3);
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
          ctx.arc(pn.sx, pn.sy, (4 + Math.sin(this.beaconPulse) * 1.5) * pn.scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = '#00f5c8';
          ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`FRONTE ATTIVO [${pn.node.label || 'NOW'}] ──►`, pn.sx + 8, pn.sy - 4);
        } else {
          ctx.fillStyle = '#ffd700';
          ctx.arc(pn.sx, pn.sy, 2.5 * pn.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  // ── D. 3D VALUE AREA PLANES & SESSION BOUNDARY CHAMBER (VAH & VAL 70% 00:00 - 23:00) ──
  _renderValueAreaPlanes(W, H, data) {
    const { ctx } = this;
    const { cfg, vahPrice, valPrice, pocPrice } = data;
    const minX = -465, maxX = 465; // Estensione intera sessione 00:00 -> 23:00
    const minZ = -150, maxZ = 150;

    const vahY = priceToY(vahPrice, data);
    const valY = priceToY(valPrice, data);
    const goldenY = priceToY(pocPrice, data);

    const isTopDown = this.viewMode === 'top_down';

    // ══════════════════════════════════════════════════════════════════
    // 1. 3D FAIR VALUE VOLUMETRIC CHAMBER (CONFINI DELLA SESSIONE)
    // ══════════════════════════════════════════════════════════════════
    if (!isTopDown) {
      ctx.save();

      // A. Vertical Neon Corner Laser Boundary Struts (Ancorano la Value Area nello spazio 3D)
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
          const strutGrad = ctx.createLinearGradient(ptBot.sx, ptBot.sy, ptTop.sx, ptTop.sy);
          strutGrad.addColorStop(0, 'rgba(56, 189, 248, 0.75)');
          strutGrad.addColorStop(0.5, 'rgba(255, 215, 0, 0.65)');
          strutGrad.addColorStop(1, 'rgba(0, 245, 200, 0.75)');

          ctx.strokeStyle = strutGrad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(ptBot.sx, ptBot.sy);
          ctx.lineTo(ptTop.sx, ptTop.sy);
          ctx.stroke();

          // Corner node beads
          ctx.fillStyle = '#00f5c8';
          ctx.beginPath();
          ctx.arc(ptTop.sx, ptTop.sy, 2.5 * ptTop.scale, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(ptBot.sx, ptBot.sy, 2.5 * ptBot.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // B. Lateral Session Boundary Sheets (Pareti olografiche 00:00 Open e 23:00 Close)
      [minX, maxX].forEach((bx, idx) => {
        const p1 = this.project3D(bx, valY, minZ, W, H);
        const p2 = this.project3D(bx, valY, maxZ, W, H);
        const p3 = this.project3D(bx, vahY, maxZ, W, H);
        const p4 = this.project3D(bx, vahY, minZ, W, H);

        if (p1.visible && p2.visible && p3.visible && p4.visible) {
          ctx.fillStyle = 'rgba(0, 245, 200, 0.035)';
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.lineTo(p3.sx, p3.sy);
          ctx.lineTo(p4.sx, p4.sy);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = idx === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(255, 215, 0, 0.45)';
          ctx.lineWidth = 0.9;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });

      ctx.restore();
    }

    // ══════════════════════════════════════════════════════════════════
    // 2. HORIZONTAL PLANES (VAH UPPER & VAL LOWER)
    // ══════════════════════════════════════════════════════════════════
    const planes = [
      { 
        y: vahY, 
        p: vahPrice, 
        label: 'VAH (70%)', 
        fill: isTopDown ? 'rgba(0, 245, 200, 0.02)' : 'rgba(0, 245, 200, 0.08)', 
        border: '#00f5c8', 
        glow: 'rgba(0, 245, 200, 0.45)',
        badgeBg: 'rgba(0, 245, 200, 0.95)',
        badgeText: '#05080e'
      },
      { 
        y: valY, 
        p: valPrice, 
        label: 'VAL (70%)', 
        fill: isTopDown ? 'rgba(56, 189, 248, 0.02)' : 'rgba(56, 189, 248, 0.08)', 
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

        // Holographic Translucent Plane Fill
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
        ctx.lineWidth = 0.8;
        ctx.setLineDash([4, 4]);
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

        // Glowing Neon Contour Edges
        ctx.strokeStyle = va.border;
        ctx.lineWidth = 1.6;
        ctx.shadowColor = va.border;
        ctx.shadowBlur = 8;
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

    // ══════════════════════════════════════════════════════════════════
    // 3. UNIFIED SCREEN-SPACE ANTI-COLLISION BADGE MANAGER
    // ══════════════════════════════════════════════════════════════════
    // Evita rigorosamente qualsiasi sovrapposizione tra VAH, Golden POC e VAL in qualsiasi angolazione
    const pVAH_R = this.project3D(maxX, vahY, maxZ, W, H);
    const pPOC_R = this.project3D(maxX, goldenY, maxZ, W, H);
    const pVAL_R = this.project3D(maxX, valY, maxZ, W, H);

    const pVAH_L = this.project3D(minX, vahY, maxZ, W, H);
    const pPOC_L = this.project3D(minX, goldenY, maxZ, W, H);
    const pVAL_L = this.project3D(minX, valY, maxZ, W, H);

    const vahDiff = (vahPrice - pocPrice).toFixed(cfg.digits);
    const valDiff = (pocPrice - valPrice).toFixed(cfg.digits);

    // Gestione Badges Destra (23:00 CME SETTLE / TERMINALE)
    if (pVAH_R.visible && pPOC_R.visible && pVAL_R.visible) {
      ctx.save();
      const minBadgeGap = 26;

      const badgesRight = [
        {
          id: 'VAH',
          orig: pVAH_R,
          sy: pVAH_R.sy,
          text: `▲ VAH (70%) $${vahPrice.toFixed(cfg.digits)} (+${vahDiff} pts)`,
          bg: 'rgba(0, 245, 200, 0.95)',
          fg: '#05080e',
          stroke: '#00f5c8',
          glow: 'rgba(0, 245, 200, 0.45)'
        },
        {
          id: 'POC',
          orig: pPOC_R,
          sy: pPOC_R.sy,
          text: `★ GOLDEN POC $${pocPrice.toFixed(cfg.digits)} [T+V+D]`,
          bg: '#ffd700',
          fg: '#05080e',
          stroke: '#ffd700',
          glow: 'rgba(255, 215, 0, 0.65)'
        },
        {
          id: 'VAL',
          orig: pVAL_R,
          sy: pVAL_R.sy,
          text: `▼ VAL (70%) $${valPrice.toFixed(cfg.digits)} (-${valDiff} pts)`,
          bg: 'rgba(56, 189, 248, 0.95)',
          fg: '#05080e',
          stroke: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.45)'
        }
      ];

      if (isTopDown) {
        badgesRight[0].sy = 78;
        badgesRight[1].sy = 106;
        badgesRight[2].sy = 134;
      } else {
        // Ordina dal più alto sullo schermo (sy minore) al più basso
        badgesRight.sort((a, b) => a.sy - b.sy);
        // Garantisce separazione minima di almeno 26px tra ciascun badge
        for (let i = 1; i < badgesRight.length; i++) {
          if (badgesRight[i].sy - badgesRight[i - 1].sy < minBadgeGap) {
            badgesRight[i].sy = badgesRight[i - 1].sy + minBadgeGap;
          }
        }
      }

      badgesRight.forEach(b => {
        const bx = b.orig.sx + 8;
        ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
        const tw = ctx.measureText(b.text).width + 14;

        // Leader connector se spostato da anti-collisione
        if (Math.abs(b.sy - b.orig.sy) > 2) {
          ctx.strokeStyle = b.stroke;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(b.orig.sx, b.orig.sy);
          ctx.lineTo(bx - 2, b.sy);
          ctx.stroke();
        }

        ctx.fillStyle = b.bg;
        ctx.shadowColor = b.glow;
        ctx.shadowBlur = 10;
        ctx.fillRect(bx, b.sy - 8, tw, 16);
        ctx.shadowBlur = 0;

        ctx.fillStyle = b.fg;
        ctx.fillText(b.text, bx + 7, b.sy + 3.5);
      });

      ctx.restore();
    }

    // Gestione Badges Sinistra (00:00 SESSION START)
    if (pVAH_L.visible && pPOC_L.visible && pVAL_L.visible && !isTopDown) {
      ctx.save();
      const minBadgeGap = 26;

      const badgesLeft = [
        { orig: pVAH_L, sy: pVAH_L.sy, text: `00:00 VAH $${vahPrice.toFixed(cfg.digits)}`, bg: 'rgba(0, 245, 200, 0.95)', fg: '#05080e', stroke: '#00f5c8' },
        { orig: pPOC_L, sy: pPOC_L.sy, text: `00:00 POC $${pocPrice.toFixed(cfg.digits)}`, bg: '#ffd700', fg: '#05080e', stroke: '#ffd700' },
        { orig: pVAL_L, sy: pVAL_L.sy, text: `00:00 VAL $${valPrice.toFixed(cfg.digits)}`, bg: 'rgba(56, 189, 248, 0.95)', fg: '#05080e', stroke: '#38bdf8' }
      ];

      badgesLeft.sort((a, b) => a.sy - b.sy);
      for (let i = 1; i < badgesLeft.length; i++) {
        if (badgesLeft[i].sy - badgesLeft[i - 1].sy < minBadgeGap) {
          badgesLeft[i].sy = badgesLeft[i - 1].sy + minBadgeGap;
        }
      }

      badgesLeft.forEach(b => {
        ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
        const tw = ctx.measureText(b.text).width + 14;
        const bx = b.orig.sx - tw - 8;

        if (Math.abs(b.sy - b.orig.sy) > 2) {
          ctx.strokeStyle = b.stroke;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(b.orig.sx, b.orig.sy);
          ctx.lineTo(bx + tw + 2, b.sy);
          ctx.stroke();
        }

        ctx.fillStyle = b.bg;
        ctx.fillRect(bx, b.sy - 8, tw, 16);
        ctx.fillStyle = b.fg;
        ctx.fillText(b.text, bx + 7, b.sy + 3.5);
      });

      ctx.restore();
    }
  }

  // ── E. 3D GOLDEN POC / POC TRINITY CONVERGENCE LASER BEAM ──
  _render3DGoldenPocBeam(W, H, data) {
    const { ctx } = this;
    const { cfg } = data;
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    const minX = -465, maxX = 465;

    // Recupera TPOC, VPOC, DPOC e verifica la confluenza assoluta
    const globalAssets = window.ASSETS || (window.VOLUMATH && window.VOLUMATH.ASSETS) || {};
    const curAsset = globalAssets[this.asset];
    const sess = (curAsset && curAsset.sessions && curAsset.sessions[0]) ? curAsset.sessions[0] : null;

    const vpoc = (sess && typeof sess.vpoc === 'number') ? sess.vpoc : data.pocPrice;
    const tpoc = (sess && typeof sess.tpoc === 'number') ? sess.tpoc : data.pocPrice;
    const dpoc = (sess && typeof sess.dpoc === 'number') ? sess.dpoc : data.pocPrice;

    const tickSz = (curAsset && curAsset.tickSize) || cfg.step || 0.25;
    const isConfluent = Math.abs(vpoc - tpoc) <= (tickSz * 1.05) && Math.abs(vpoc - dpoc) <= (tickSz * 1.5);

    if (isConfluent) {
      // ══════════════════════════════════════════════════════════════════
      // ★ GOLDEN POC ACCESO (100% CONFLUENZA TPOC + VPOC + DPOC)
      // ══════════════════════════════════════════════════════════════════
      const goldenY = priceToY(vpoc, data);
      const pStart = this.project3D(minX, goldenY, 0, W, H);
      const pEnd   = this.project3D(maxX, goldenY, 0, W, H);

      if (pStart.visible && pEnd.visible) {
        ctx.save();

        // 1. Holographic Golden Halo Plane (Attorno all'asse POC, da 00:00 a 23:00)
        const pHalo0 = this.project3D(minX, goldenY, -60, W, H);
        const pHalo1 = this.project3D(maxX, goldenY, -60, W, H);
        const pHalo2 = this.project3D(maxX, goldenY, 60, W, H);
        const pHalo3 = this.project3D(minX, goldenY, 60, W, H);

        if (pHalo0.visible && pHalo1.visible && pHalo2.visible && pHalo3.visible) {
          ctx.fillStyle = 'rgba(255, 215, 0, 0.10)';
          ctx.beginPath();
          ctx.moveTo(pHalo0.sx, pHalo0.sy);
          ctx.lineTo(pHalo1.sx, pHalo1.sy);
          ctx.lineTo(pHalo2.sx, pHalo2.sy);
          ctx.lineTo(pHalo3.sx, pHalo3.sy);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // 2. Soft outer golden laser bloom
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.45)';
        ctx.lineWidth = 8 * pEnd.scale;
        ctx.beginPath();
        ctx.moveTo(pStart.sx, pStart.sy);
        ctx.lineTo(pEnd.sx, pEnd.sy);
        ctx.stroke();

        // 3. Intense Golden Core Laser Beam
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 3.2 * pEnd.scale;
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(pStart.sx, pStart.sy);
        ctx.lineTo(pEnd.sx, pEnd.sy);
        ctx.stroke();

        // 4. Ultra-bright white-hot laser filament inside
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2 * pEnd.scale;
        ctx.beginPath();
        ctx.moveTo(pStart.sx, pStart.sy);
        ctx.lineTo(pEnd.sx, pEnd.sy);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 5. Pulsating Golden Energy Rings travelling along the beam
        const pulseT = ((Date.now() / 2000) % 1);
        const pulseX = minX + (maxX - minX) * pulseT;
        const pRing = this.project3D(pulseX, goldenY, 0, W, H);
        if (pRing.visible) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(pRing.sx, pRing.sy, 8 * pRing.scale, 16 * pRing.scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }
    } else {
      // ══════════════════════════════════════════════════════════════════
      // POC DIVERGENTI (VPOC vs TPOC vs DPOC)
      // ══════════════════════════════════════════════════════════════════
      ctx.save();
      const pocList = [
        { name: 'VPOC (VOLUME)', p: vpoc, col: '#ffb703', glow: 'rgba(255, 183, 3, 0.4)' },
        { name: 'TPOC (TEMPO)',  p: tpoc, col: '#00b4d8', glow: 'rgba(0, 180, 216, 0.4)' },
        { name: 'DPOC (DELTA)',  p: dpoc, col: '#d946ef', glow: 'rgba(217, 70, 239, 0.4)' }
      ];

      pocList.forEach(item => {
        const itemY = priceToY(item.p, data);
        const p1 = this.project3D(minX, itemY, 0, W, H);
        const p2 = this.project3D(maxX, itemY, 0, W, H);
        if (p1.visible && p2.visible) {
          ctx.strokeStyle = item.glow;
          ctx.lineWidth = 4 * p2.scale;
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();

          ctx.strokeStyle = item.col;
          ctx.lineWidth = 1.8 * p2.scale;
          ctx.stroke();

          const tag = `${item.name} $${item.p.toFixed(cfg.digits)}`;
          ctx.font = 'bold 8px "JetBrains Mono", monospace';
          const tw = ctx.measureText(tag).width + 10;
          ctx.fillStyle = item.col;
          ctx.fillRect(p2.sx + 4, p2.sy - 7, tw, 14);
          ctx.fillStyle = '#05080e';
          ctx.fillText(tag, p2.sx + 8, p2.sy + 3);
        }
      });
      ctx.restore();
    }
  }

  // ── F. 5D QUANTUM POINT CLOUD (DEPTH SORTED & CRISTALLINE PARTICLES) ──
  _renderPointCloudParticles(W, H, data) {
    const { ctx } = this;
    const th = this.theme || QUANTUM_THEMES.cyberpunk;
    const points = data.points;
    const comp = this.compressionFactor || 0.0;
    const compX = 1 - comp;
    const minVol = this.minVolumeFilter || 0;
    const projected = [];

    // 1. Project all 3D points to screen space with optional Whale Radar filter
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      // Whale Radar: se attivo il filtro, escludiamo il rumore retail sotto soglia
      if (minVol > 0 && pt.vol < minVol && !pt.isVpoc) {
        continue;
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

    // 2. Sort by depth for correct Z-ordering / Painter's algorithm
    projected.sort((a, b) => b.depth - a.depth);
    this.projectedPoints = projected;

    // 3. Render luminous, crystalline 3D shaded quantum orbs (Realistic 3D Spherical Lighting)
    for (let i = 0; i < projected.length; i++) {
      const item = projected[i];
      const pt = item.data;
      const baseR = Math.max(2.2, Math.min(14.5, Math.sqrt(pt.vol) * 0.15));
      const r = baseR * item.scale;

      // Depth fog attenuation: limpida e nitida
      const fogAlpha = Math.max(0.40, Math.min(1.0, 1.40 - (item.depth / 1750)));

      let coreColor, highlightColor, shadowColor, glowColor, rimColor;
      if (pt.isVpoc) {
        coreColor      = '#ffd700'; // Pure Imperial Gold
        highlightColor = '#fffbeb'; // Bright Champagne Glint
        shadowColor    = '#451a03'; // Deep Amber Shadow
        glowColor      = 'rgba(255, 215, 0, 0.45)';
        rimColor       = '#ffea79';
      } else if (pt.isBuyDominant) {
        coreColor      = '#00f5c8'; // Electric Mint/Emerald Cyan
        highlightColor = '#d1fae5'; // Ice Glint
        shadowColor    = '#022c22'; // Deep Emerald Shadow
        glowColor      = 'rgba(0, 245, 200, 0.38)';
        rimColor       = '#6ee7b7';
      } else {
        coreColor      = '#ff1493'; // Neon Vivid Magenta/Fuchsia
        highlightColor = '#fce7f3'; // Soft Rose Glint
        shadowColor    = '#4a0429'; // Deep Velvet Shadow
        glowColor      = 'rgba(255, 20, 147, 0.38)';
        rimColor       = '#f472b6';
      }

      ctx.save();
      ctx.globalAlpha = fogAlpha;

      // A. Volumetric Soft Ambient Glow for large/dense institutional clusters
      if (r > 6.0 || pt.isVpoc) {
        const glowR = r * (pt.isVpoc ? 1.6 : 1.35);
        const glowGrad = ctx.createRadialGradient(item.sx, item.sy, r * 0.5, item.sx, item.sy, glowR);
        glowGrad.addColorStop(0, glowColor);
        glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // B. True 3D Spherical Volume Rendering (Radial Shading with Virtual Top-Left Light Source)
      if (r >= 2.8) {
        // Light origin offset at (-30%, -30%) relative to sphere center
        const lx = item.sx - r * 0.32;
        const ly = item.sy - r * 0.32;
        
        const sphereGrad = ctx.createRadialGradient(lx, ly, r * 0.05, item.sx, item.sy, r);
        sphereGrad.addColorStop(0.0, '#ffffff');       // Specular glint hotspot
        sphereGrad.addColorStop(0.18, highlightColor); // High-luminance dome
        sphereGrad.addColorStop(0.55, coreColor);      // Saturated true volumetric core
        sphereGrad.addColorStop(0.88, shadowColor);    // 3D Ambient occlusion underside
        sphereGrad.addColorStop(1.0, coreColor);       // Fresnel rim bounce back-light

        ctx.fillStyle = sphereGrad;
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, r, 0, Math.PI * 2);
        ctx.fill();

        // C. Crystalline Fresnel Edge Rim (Perimetrale nitido che stacca i nodi nello spazio)
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = Math.max(0.6, 1.0 * item.scale);
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, r, 0, Math.PI * 2);
        ctx.stroke();

        // D. Secondary Micro-Glass Specular Reflection (Glint di cristallo)
        if (r > 4.5) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.beginPath();
          ctx.ellipse(lx, ly, r * 0.22, r * 0.14, -Math.PI / 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Tiny flow micro-particles: solid high-contrast crisp rendering
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      ctx.restore();
    }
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
      const x = (((latestSIdx - 22.5) * 19.2) + ex.xOffset) * compX;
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
    const activeSlice = (data && data.lastSliceIdx !== undefined) ? data.lastSliceIdx : 0;
    const beaconX = ((activeSlice - 22.5) * 19.2) * compX; // Posizionato esattamente sul bracket orario attivo
    const isBuy = this.lastTickSide === 'buy';
    const liveCol = isBuy ? '#00f5c8' : '#ff007f';

    ctx.save();

    // ── 1. LINEA DEL PREZZO ATTUALE: LASER CRISTALLINO & NON INVASIVO ──
    if (this.showLivePriceLine) {
      const pL = this.project3D(-450, curY, 0, W, H);
      const pR = this.project3D(450, curY, 0, W, H);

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

        // Cartellino Olografico HUD sul terminale destro (non copre i punti)
        const hudBadgeW = 118;
        const hudBadgeH = 18;
        const hudBadgeX = Math.min(W - hudBadgeW - 10, pR.sx + 4);
        const hudBadgeY = pR.sy - hudBadgeH / 2;

        ctx.fillStyle = 'rgba(5, 10, 18, 0.94)';
        ctx.strokeStyle = liveCol;
        ctx.lineWidth = 1.2;
        ctx.shadowColor = liveCol;
        ctx.shadowBlur = 8;
        if (ctx.roundRect) ctx.roundRect(hudBadgeX, hudBadgeY, hudBadgeW, hudBadgeH, 3);
        else ctx.rect(hudBadgeX, hudBadgeY, hudBadgeW, hudBadgeH);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = liveCol;
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        const arrow = isBuy ? '▲' : '▼';
        ctx.fillText(`LIVE ${arrow} $${curP.toFixed(cfg.digits)}`, hudBadgeX + 6, hudBadgeY + 12.5);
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
        ctx.strokeStyle = 'rgba(0, 245, 200, 0.50)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(pFloor.sx, pFloor.sy, 12 * pFloor.scale, 5 * pFloor.scale, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(0, 245, 200, 0.85)';
        ctx.font = '600 7px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const activeLbl = (data && data.activeSliceLabel) ? data.activeSliceLabel : 'A';
        const activeTm  = (data && data.activeTimeStr) ? data.activeTimeStr : '00:00';
        ctx.fillText(`▲ ACTIVE BRACKET [${activeLbl} ${activeTm}]`, pFloor.sx, pFloor.sy + 11);
        ctx.textAlign = 'left';
      }

      // B. Fuoco Live con Anelli Radar Sonar Concentrici ad Impulso
      const liveZ = isBuy ? 25 : -25;
      const pLive = this.project3D(beaconX, curY, liveZ, W, H);

      if (pLive.visible) {
        const pulse = this.beaconPulse; // Continua rotazione da 0 a 2*PI

        // 3 Onde Radar Concentriche Sincronizzate
        [0, 1, 2].forEach(ringIdx => {
          const phase = ((pulse + ringIdx * (Math.PI * 2 / 3)) % (Math.PI * 2)) / (Math.PI * 2);
          const ringRadius = (5 + phase * 34) * pLive.scale;
          const ringAlpha = (1 - phase) * 0.75;

          ctx.strokeStyle = isBuy ? `rgba(0, 245, 200, ${ringAlpha})` : `rgba(255, 0, 127, ${ringAlpha})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pLive.sx, pLive.sy, ringRadius, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Nucleo centrale super-brillante (LED Core)
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = liveCol;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(pLive.sx, pLive.sy, 4.5 * pLive.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Bordo neon esterno
        ctx.strokeStyle = liveCol;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // C. Piano Scanner Temporale Verticale (Live Time Frontier Curtain)
      const pWall0 = this.project3D(beaconX, -260, -140, W, H);
      const pWall1 = this.project3D(beaconX, -260, 140, W, H);
      const pWall2 = this.project3D(beaconX, 260, 140, W, H);
      const pWall3 = this.project3D(beaconX, 260, -140, W, H);
      if (pWall0.visible && pWall1.visible && pWall2.visible && pWall3.visible) {
        ctx.fillStyle = isBuy ? 'rgba(0, 245, 200, 0.035)' : 'rgba(255, 0, 127, 0.035)';
        ctx.beginPath();
        ctx.moveTo(pWall0.sx, pWall0.sy);
        ctx.lineTo(pWall1.sx, pWall1.sy);
        ctx.lineTo(pWall2.sx, pWall2.sy);
        ctx.lineTo(pWall3.sx, pWall3.sy);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = isBuy ? 'rgba(0, 245, 200, 0.40)' : 'rgba(255, 0, 127, 0.40)';
        ctx.lineWidth = 1.0;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Tag Scanner al soffitto (Frontiera Attiva)
        ctx.fillStyle = isBuy ? '#00f5c8' : '#ff007f';
        ctx.font = 'bold 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`▲ TEMPO REALE [${data.activeTimeStr || '00:00'}] (BRACKET ${data.activeSliceLabel || 'A'}) ──► ESPANSIONE`, (pWall2.sx + pWall3.sx) / 2, Math.min(pWall2.sy, pWall3.sy) - 6);
      }
    }

    ctx.restore();
  }

  // ── H. 3D RAYCAST CROSSHAIR & QUANTUM HOLOGRAPHIC HUD ──
  _render3DQuantumHoloHud(W, H, item) {
    const { ctx } = this;
    const pt = item.data;
    const cfg = this.cloudData.cfg;
    const th = this.theme || QUANTUM_THEMES.cyberpunk;

    ctx.save();

    // 1. 3D Coordinate Drop-lines to Bounding Cage Walls
    const beamColor = pt.delta >= 0 ? (th.buyColor || '#00f5c8') : (th.sellColor || '#ff007f');
    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);

    const floorDrop = this.project3D(pt.mx, -260, Math.max(-130, Math.min(130, pt.mz)), W, H);
    if (floorDrop.visible) {
      ctx.beginPath();
      ctx.moveTo(item.sx, item.sy);
      ctx.lineTo(floorDrop.sx, floorDrop.sy);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 2. Target reticle around selected point
    ctx.strokeStyle = th.pocColor || '#ffd700';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(item.sx, item.sy, 12, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Floating Quantum Holographic Glass Tooltip
    const hudW = 230;
    const hudH = 124;
    let hudX = item.sx + 18;
    let hudY = item.sy - hudH / 2;

    if (hudX + hudW > W - 15) hudX = item.sx - hudW - 18;
    if (hudY < 15) hudY = 15;
    if (hudY + hudH > H - 15) hudY = H - hudH - 15;

    // Glass panel
    ctx.fillStyle = 'rgba(6, 11, 20, 0.94)';
    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 1.2;
    ctx.shadowColor = beamColor;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(hudX, hudY, hudW, hudH, 6);
    else ctx.rect(hudX, hudY, hudW, hudH);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // HUD Content
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`● NODE $${pt.price.toFixed(cfg.digits)}`, hudX + 12, hudY + 18);

    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillStyle = '#8ea4be';
    ctx.fillText('Volume Totale:', hudX + 12, hudY + 36);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(`${pt.vol.toLocaleString()} contratti`, hudX + hudW - 12, hudY + 36);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ea4be';
    ctx.fillText('Net Delta Imbalance:', hudX + 12, hudY + 52);
    ctx.fillStyle = pt.delta >= 0 ? (th.buyColor || '#00f5c8') : (th.sellColor || '#ff007f');
    ctx.textAlign = 'right';
    ctx.fillText(`${pt.delta > 0 ? '+' : ''}${pt.delta.toLocaleString()} [${pt.imbRatio}x]`, hudX + hudW - 12, hudY + 52);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ea4be';
    ctx.fillText('Bid x Ask Executed:', hudX + 12, hudY + 68);
    ctx.fillStyle = '#c5d7ed';
    ctx.textAlign = 'right';
    ctx.fillText(`${pt.sellVol} x ${pt.buyVol}`, hudX + hudW - 12, hudY + 68);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ea4be';
    ctx.fillText('Sessione CME:', hudX + 12, hudY + 84);
    ctx.fillStyle = pt.sessionColor || '#38bdf8';
    ctx.textAlign = 'right';
    ctx.fillText(`${pt.sessionName}`, hudX + hudW - 12, hudY + 84);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ea4be';
    ctx.fillText('Orario & Bracket:', hudX + 12, hudY + 102);
    ctx.fillStyle = '#ffd700';
    ctx.textAlign = 'right';
    ctx.fillText(`${pt.timeStr} EST | [${pt.timeLabel}]`, hudX + hudW - 12, hudY + 102);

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
window.VOLUMATH.getSessionElapsedBrackets = getSessionElapsedBrackets;
window.VOLUMATH.getPriceYScale = getPriceYScale;
window.VOLUMATH.priceToY = priceToY;

// Auto-Resize Observer
const _tpoCont = document.getElementById('tpoContainer');
if (_tpoCont && window.ResizeObserver) {
  const _ro = new ResizeObserver(entries => {
    for (const entry of entries) {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        if (window.tpoRenderer && window.tpoRenderer.canvas) {
          window.tpoRenderer._resize();
          window.tpoRenderer.render();
        }
      }
    }
  });
  _ro.observe(_tpoCont);
}

})();
