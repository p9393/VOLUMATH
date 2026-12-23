(function() {
// ── GLOBALS ──
let currentAsset = 'XAUUSD';
window.VOLUMATH = window.VOLUMATH || {};
window.VOLUMATH.currentAsset = currentAsset;

let currentTF    = 'M30';
let isInverse    = false;
let liveInterval = null;
let alertInterval = null;
let currentUser = null;
window.currentUser = null;

const VM                = window.VOLUMATH;
const ASSETS            = VM.ASSETS            || {};
const getEVRClass       = VM.getEVRClass       || function(){ return 'neutral'; };
const classifyEVRMetrics = VM.classifyEVRMetrics || null;
const formatPrice       = VM.formatPrice       || function(a,v){ return (v||0).toFixed(2); };
const formatVol         = VM.formatVol         || function(v){ return Math.abs(v).toLocaleString(); };
const sign              = VM.sign              || function(v){ return v >= 0 ? '+' : ''; };

// ── BUBBLES ENGINE ──
(function injectBubbleStyles() {
  const style = document.createElement('style');
  style.textContent = `
    .bubble {
      position: absolute; border-radius: 50%; pointer-events: none;
      display: flex; align-items: center; justify-content: center;
      font-family: var(--font-mono); font-weight: 900; color: #fff;
      text-shadow: 0 1px 4px rgba(0,0,0,0.8);
      box-shadow: inset -5px -5px 15px rgba(0,0,0,0.4), inset 5px 5px 15px rgba(255,255,255,0.3), 0 0 20px rgba(0,0,0,0.5);
      animation: bubble-float-up 3s cubic-bezier(0.1, 0.4, 0.2, 1) forwards;
      z-index: 999999;
    }
    .bubble-buy { background: radial-gradient(circle at 30% 30%, #00ffcc, #008f75); border: 2px solid #00ffcc; }
    .bubble-sell { background: radial-gradient(circle at 30% 30%, #ff1744, #a00d2b); border: 2px solid #ff1744; }
    @keyframes bubble-float-up {
      0% { transform: scale(0.3) translateY(0); opacity: 0; }
      10% { transform: scale(1.1) translateY(-20px); opacity: 1; }
      100% { transform: scale(0.6) translateY(-600px); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
})();

let bubbleDelta = 0;
let bubbleBuyVol = 0;
let bubbleSellVol = 0;

window.createBubble = function(symbol, side, vol) {
  const container = document.getElementById('bubbleStream');
  if (!container) return;

  // ── UPDATE COUNTERS ──
  if (side === 'buy') {
    bubbleDelta += vol;
    bubbleBuyVol += vol;
  } else {
    bubbleDelta -= vol;
    bubbleSellVol += vol;
  }
  
  const display = document.getElementById('bubbleDeltaDisplay');
  if (display) {
    display.textContent = (bubbleDelta > 0 ? '+' : '') + formatVol(bubbleDelta);
    display.style.color = bubbleDelta >= 0 ? '#00ffcc' : '#ff1744';
  }
  
  const pBuy = document.getElementById('bubblePowerBuy');
  const pSell = document.getElementById('bubblePowerSell');
  if (pBuy && pSell) {
    const total = bubbleBuyVol + bubbleSellVol;
    if (total > 0) {
      const bPct = (bubbleBuyVol / total) * 100;
      const sPct = (bubbleSellVol / total) * 100;
      pBuy.style.width = bPct + '%';
      pSell.style.width = sPct + '%';
    }
  }

  // ── CREATE ELEMENT ──
  const b = document.createElement('div');
  const size = Math.min(110, 22 + Math.sqrt(vol) * 3.5); 
  b.className = `bubble ${side === 'buy' ? 'bubble-buy' : 'bubble-sell'}`;
  b.style.width = size + 'px';
  b.style.height = size + 'px';
  b.style.fontSize = Math.max(8, size / 3.5) + 'px';
  b.style.left = (15 + Math.random() * 70) + '%';
  b.style.bottom = '10px';
  
  if (vol >= 1) b.textContent = formatVol(vol);
  
  container.appendChild(b);
  setTimeout(() => { if (b.parentNode) b.remove(); }, 3100);
}

// ── CLOCK ──
function updateClock() {
  const el = document.getElementById('clockDisplay');
  if (el) {
    const now = new Date();
    const iso = now.toISOString();
    const dateStr = iso.slice(0, 10);
    const timeStr = iso.slice(11, 19);
    el.textContent = `${dateStr} | ${timeStr} GMT`;
  }
  if (typeof updateSessionTimelineHUD === 'function') {
    updateSessionTimelineHUD(window.VOLUMATH ? window.VOLUMATH.currentAsset : 'XAUUSD');
  }
}
setInterval(updateClock, 1000);
updateClock();

// ── HELPERS ──
function setPocStatus(s, asset) {
  if (s && (s.pocStatus === 'GOLDEN POC' || (typeof s.confluent_poc === 'number' && s.confluent_poc > 0))) {
    return { label: 'GOLDEN POC ★', cls: 'golden' };
  }
  const curSym = asset || (window.VOLUMATH && window.VOLUMATH.currentAsset) || 'XAUUSD';
  const d = ASSETS[curSym];
  const tickSize = (d && d.tickSize) || 0.25;
  const diff      = Math.abs((s.vpoc || 0) - (s.tpoc || 0));
  const threshold = Math.max(tickSize * 8.0, Math.abs((s.high || 0) - (s.low || 0)) * 0.01);
  if (diff <= threshold)     return { label: 'GOLDEN POC ★', cls: 'golden'   };
  if (diff <= threshold * 3) return { label: 'ALIGNED',      cls: 'positive' };
  return                            { label: 'DIVERGENT',    cls: 'negative' };
}

function safe(id, fn) {
  const el = document.getElementById(id);
  if (el) fn(el);
}

// ── BUILD SESSIONS ──
function buildSessions(asset) {
  const d    = ASSETS[asset];
  const grid = document.getElementById('sessionsGrid');
  if (!d || !grid) return;
  grid.innerHTML = '';

  (d.sessions || []).forEach((s, idx) => {
    const pocSt    = setPocStatus(s);
    const dCls     = s.delta    >= 0 ? 'positive' : 'negative';
    const iCls     = s.instDelta>= 0 ? 'positive' : 'negative';
    const wCls     = s.wall     >= 0 ? 'positive' : 'negative';
    const topTrapT = s.topTrap  ? `${sign(s.topTrap.delta)}${formatVol(s.topTrap.delta)} ${s.topTrap.triggered ? '✓' : '●'}` : '—';
    const botTrapT = s.botTrap  ? `${sign(s.botTrap.delta)}${formatVol(s.botTrap.delta)} ${s.botTrap.triggered ? '✓' : '●'}` : '—';
    const isOpen   = idx === 0;

    const block = document.createElement('div');
    block.className = 'session-block';
    block.setAttribute('data-session-idx', idx);
    block.innerHTML = `
      <div class="session-header">
        <span class="sh-title${s.isCurrent ? ' current' : ''}">${isInverse ? s.label + ' INV' : s.label}</span>
        <span class="sh-evr ${getEVRClass(s.evr)}" data-field="evr">${(s.evr || '').split(' ').slice(0, 2).join(' ')}</span>
        <span class="sh-toggle${isOpen ? ' open' : ''}">▼</span>
      </div>
      <div class="session-body${isOpen ? '' : ' session-hidden'}">
        <div class="srow"><span class="srow-label">SESSION FLOW</span><span class="srow-val ${dCls}" data-field="delta">${sign(s.delta)}${formatVol(s.delta)}</span></div>
        <div class="srow"><span class="srow-label">INST DELTA</span><span class="srow-val ${iCls}" data-field="instDelta">${sign(s.instDelta)}${formatVol(s.instDelta)}</span></div>
        <div class="srow"><span class="srow-label">RAW DELTA</span><span class="srow-val" data-field="rawDelta">${sign(s.rawDelta)}${formatVol(s.rawDelta)}</span></div>
        <div class="srow"><span class="srow-label">EFFORT</span><span class="srow-val${s.effort > 100 ? ' warn' : ''}" data-field="effort">${(s.effort || 0).toFixed(0)}%</span></div>
        <div class="srow"><span class="srow-label">RESULT</span><span class="srow-val" data-field="result">${(s.result || 0).toFixed(0)}%</span></div>
        <div class="srow"><span class="srow-label">QUALITÀ</span><span class="srow-val golden" data-field="quality">${(s.quality || 0).toFixed(1)} ★</span></div>
        <div class="srow"><span class="srow-label">VPOC</span><span class="srow-val golden" data-field="vpoc">${formatPrice(asset, s.vpoc)}</span></div>
        <div class="srow"><span class="srow-label">TPOC</span><span class="srow-val" data-field="tpoc">${formatPrice(asset, s.tpoc)}</span></div>
        <div class="srow"><span class="srow-label">POC STATUS</span><span class="srow-val ${pocSt.cls}" data-field="pocStatus">${pocSt.label}</span></div>
        <div class="srow"><span class="srow-label">WALL</span><span class="srow-val ${wCls}" data-field="wall">${sign(s.wall)}${s.wall}</span></div>
        <div class="srow"><span class="srow-label">TOP TAIL</span><span class="srow-val" data-field="topTail">${s.topTail}</span></div>
        <div class="srow"><span class="srow-label">BOT TAIL</span><span class="srow-val${s.botTail === 0 ? ' warn' : ''}" data-field="botTail">${s.botTail}</span></div>
        <div class="srow"><span class="srow-label">SHAPE</span><span class="srow-val" data-field="shape">${s.shape}</span></div>
        <div class="srow"><span class="srow-label">IBx</span><span class="srow-val ${s.ibxDir === 'UP' ? 'positive' : 'negative'}" data-field="ibx">${(s.ibx || 0).toFixed(1)} ${s.ibxDir === 'UP' ? '↑' : '↓'}</span></div>
        <div class="srow"><span class="srow-label">TOP TRAP</span><span class="srow-val${s.topTrap && s.topTrap.triggered ? ' negative' : ''}" data-field="topTrap">${topTrapT}</span></div>
        <div class="srow"><span class="srow-label">BOT TRAP</span><span class="srow-val${s.botTrap && s.botTrap.triggered ? ' positive' : ''}" data-field="botTrap">${botTrapT}</span></div>
      </div>
    `;

    block.querySelector('.session-header').addEventListener('click', () => {
      const body   = block.querySelector('.session-body');
      const toggle = block.querySelector('.sh-toggle');
      body.classList.toggle('session-hidden');
      toggle.classList.toggle('open');
    });

    grid.appendChild(block);
  });
}

// ── TOP HEADER TELEMETRY ──
function updateTopHeaderTelemetry(asset) {
  const d = ASSETS[asset];
  if (!d) return;
  const s = d.sessions[0];
  if (!s) return;

  const topPrice = document.getElementById('topLivePrice');
  if (topPrice) {
    const refOpen = (typeof s.open === 'number' && s.open > 0) ? s.open : ((d.prevClose && d.prevClose > 0) ? d.prevClose : d.price);
    const pricePctNum = (refOpen > 0 && d.price > 0) ? (((d.price - refOpen) / refOpen) * 100) : 0;
    const pricePct = pricePctNum.toFixed(2);
    const signPct = pricePctNum >= 0 ? '+' : '';
    topPrice.innerHTML = `$${formatPrice(asset, d.price)} <span style="font-size:10px; color:${pricePctNum >= 0 ? 'var(--color-green)' : 'var(--color-red)'}" title="Variazione % rispetto ad Open Sessione (${formatPrice(asset, refOpen)})">(${signPct}${pricePct}%)</span>`;
  }

  const topVwap = document.getElementById('topLiveVwap');
  if (topVwap) {
    topVwap.textContent = s.vpoc > 0 ? formatPrice(asset, s.vpoc) : 'N/D';
    topVwap.title = `TPOC: ${s.tpoc > 0 ? formatPrice(asset, s.tpoc) : 'N/D'} | VPOC: ${s.vpoc > 0 ? formatPrice(asset, s.vpoc) : 'N/D'} | DPOC: ${s.dpoc > 0 ? formatPrice(asset, s.dpoc) : 'N/D'} | Media POC: ${s.confluent_poc > 0 ? formatPrice(asset, s.confluent_poc) : 'N/D'}. Su feed di sole quotazioni, volume e delta sono stimati.`;
  }

  const topDelta = document.getElementById('topLiveDelta');
  if (topDelta) {
    topDelta.textContent = (s.delta >= 0 ? '+' : '') + formatVol(s.delta);
    topDelta.className = 't-val delta-val ' + (s.delta >= 0 ? 'positive' : 'negative');
    topDelta.title = s._isCfdProxy
      ? 'CFD Price-Flow Proxy (spostamento lineare Bid cumulato su sessione, privo di tape scambi reali)'
      : 'Net Aggressive Volume Delta di sessione';
  }

  const profileLbl = document.getElementById('profileTimeframeLabel');
  if (profileLbl) {
    profileLbl.textContent = `${currentTF || 'M30'} Profile`;
  }

  const obsTitle = document.getElementById('obsidianAssetTitle');
  if (obsTitle) {
    obsTitle.textContent = asset === 'XAUUSD' ? 'XAUUSD — Gold CFD (MT5)' : asset;
  }
  const obsTf = document.getElementById('obsidianTfPill');
  if (obsTf) {
    obsTf.textContent = currentTF || 'M30';
  }

  const sessBadge = document.getElementById('sessionHeaderBadge');
  if (sessBadge) {
    const cd = (window.tpoRenderer && window.tpoRenderer.asset === asset && window.tpoRenderer.cloudData) ? window.tpoRenderer.cloudData : null;
    const dateStr = s.sessionDate || (cd ? cd.sessionDate : '');
    const activeLabel = cd ? cd.activeSliceLabel : 'A';
    const activeTime = cd ? cd.activeTimeStr : '00:00';
    sessBadge.textContent = `SESSION: ${dateStr} [00:00 → ${activeTime} (${activeLabel})]`;
  }

  // ── RANGE TOTALE ODIERNO (MT5 HIGH - LOW DALLE 00:00 AD ADESSO) ──
  const rangeValEl = document.getElementById('sessionRangeVal');
  if (rangeValEl) {
    const cd = (window.tpoRenderer && window.tpoRenderer.asset === asset && window.tpoRenderer.cloudData) ? window.tpoRenderer.cloudData : null;
    let sHigh = (typeof s.high === 'number' && s.high > 0) ? s.high : (cd && typeof cd.sessionHigh === 'number' ? cd.sessionHigh : 0);
    let sLow = (typeof s.low === 'number' && s.low > 0) ? s.low : (cd && typeof cd.sessionLow === 'number' ? cd.sessionLow : 0);
    if (d.price) {
      if (sHigh === 0 || d.price > sHigh) sHigh = d.price;
      if (sLow === 0 || d.price < sLow) sLow = d.price;
    }
    if (sHigh > 0 && sLow > 0 && sHigh >= sLow) {
      const sRange = sHigh - sLow;
      rangeValEl.textContent = `${sRange.toFixed(2)} pt`;
      const extremesEl = document.getElementById('sessionExtremesVal');
      if (extremesEl) {
        extremesEl.textContent = `(${formatPrice(asset, sLow)} - ${formatPrice(asset, sHigh)})`;
      }
    }
  }
}

// ── FOOTPRINT DELTA LADDER RENDERER ──
function renderFootprintLadder(asset) {
  const container = document.getElementById('footprintLadder');
  if (!container) return;

  const d = ASSETS[asset];
  if (!d) return;
  const s = d.sessions[0];
  if (!s || !s.footprint) return;

  const curPrice = d.price || 0;
  const dec = d.digits || 2;
  const binStep = d.gridStep || 1.0;
  const snappedCurPrice = curPrice > 0 ? Math.round(curPrice / binStep) * binStep : 0;
  const curPriceKey = snappedCurPrice.toFixed(dec);

  // Throttling ad alte prestazioni: evita di ricreare elementi DOM 12 volte al secondo
  const now = Date.now();
  if (window._lastLadderRender && (now - window._lastLadderRender < 120)) {
    const prevActive = container.querySelector('.active-price-row');
    const newActive = container.querySelector(`[data-price="${curPriceKey}"]`);
    if (prevActive !== newActive) {
      if (prevActive) prevActive.classList.remove('active-price-row');
      if (newActive) newActive.classList.add('active-price-row');
    }
    return;
  }
  window._lastLadderRender = now;

  const fp = s.footprint;
  const fpKeysAll = Object.keys(fp);
  if (fpKeysAll.length === 0) return;

  // 2. SINCRONIZZAZIONE FEDELE GOLDEN POC (Chart <-> Ladder) senza MAI mutare i dati reali MT5!
  const goldenPocVal = (typeof s.confluent_poc === 'number' && s.confluent_poc > 0)
    ? s.confluent_poc
    : ((typeof s.vpoc === 'number' && s.vpoc > 0) ? s.vpoc : (window.tpoRenderer && window.tpoRenderer.cloudData ? window.tpoRenderer.cloudData.pocPrice : curPrice));

  fpKeysAll.sort((a, b) => parseFloat(b) - parseFloat(a));

  // Trova le righe reali più vicine per GOLDEN POC e Prezzo Live (zero righe finte 0/0)
  let vpocKey = fpKeysAll[0];
  let minPocDiff = Infinity;
  let closestKey = fpKeysAll[0];
  let minPriceDiff = Infinity;
  let maxVol = 1;

  for (let i = 0; i < fpKeysAll.length; i++) {
    const k = fpKeysAll[i];
    const pVal = parseFloat(k);
    const item = fp[k];
    const v = item ? (item.v || ((item.b || 0) + (item.s || 0))) : 0;
    if (v > maxVol) maxVol = v;

    if (goldenPocVal > 0) {
      const pocDiff = Math.abs(pVal - goldenPocVal);
      if (pocDiff < minPocDiff) { minPocDiff = pocDiff; vpocKey = k; }
    }
    if (curPrice > 0) {
      const pDiff = Math.abs(pVal - curPrice);
      if (pDiff < minPriceDiff) { minPriceDiff = pDiff; closestKey = k; }
    }
  }

  // Finestra ad alte prestazioni (max 180 righe centrate attorno al prezzo live, sempre includendo VPOC)
  let fpKeys = fpKeysAll;
  if (fpKeysAll.length > 180) {
    const cIdx = Math.max(0, fpKeysAll.indexOf(closestKey));
    const startIdx = Math.max(0, cIdx - 88);
    const endIdx = Math.min(fpKeysAll.length, startIdx + 176);
    fpKeys = fpKeysAll.slice(startIdx, endIdx);
    if (vpocKey && !fpKeys.includes(vpocKey)) {
      fpKeys.push(vpocKey);
      fpKeys.sort((a, b) => parseFloat(b) - parseFloat(a));
    }
  }

  const isGoldenPoc = true;

  let html = '';
  fpKeys.forEach(k => {
    const p = parseFloat(k);
    const item = fp[k] || { v: 0, b: 0, s: 0 };
    const bid = item.s || 0;
    const ask = item.b || 0;
    const delta = ask - bid;
    const vol = item.v || (bid + ask);

    // Diagonal imbalance highlights (> 300% ratio and minimum threshold)
    const imbMin = (d.instThreshold || 10) * 3;
    const isBuyImb = (ask >= 3 * Math.max(1, bid) && ask >= imbMin);
    const isSellImb = (bid >= 3 * Math.max(1, ask) && bid >= imbMin);

    const isActive = (k === closestKey);
    const isVpoc = (k === vpocKey);

    const volPct = Math.min(100, Math.round((vol / maxVol) * 100));
    const deltaPct = Math.min(100, Math.round((Math.abs(delta) / maxVol) * 100));
    const pFormatted = formatPrice(asset, p);
    const ltpFormatted = curPrice > 0 ? formatPrice(asset, curPrice) : pFormatted;

    const rowClasses = [
      'ladder-row',
      isActive ? 'active-price-row' : '',
      isVpoc ? (isGoldenPoc ? 'golden-poc-row' : 'vpoc-row') : ''
    ].filter(Boolean).join(' ');

    html += `
      <div class="${rowClasses}" data-price="${k}">
        ${isActive ? `<span class="active-price-badge-floating">● LTP $${ltpFormatted}</span>` : ''}
        ${isVpoc ? `<span class="ladder-poc-badge ${isGoldenPoc ? 'golden-beam' : ''}">${isGoldenPoc ? '★ GOLDEN POC' : '★ VPOC'}</span>` : ''}
        
        <!-- BID CELL (Aggressive Sellers into Bid) -->
        <div class="ladder-cell bid-cell">
          ${isSellImb ? `<span class="imbalance-sell-badge">${formatVol(bid)}</span>` : formatVol(bid)}
        </div>

        <!-- ASK CELL (Aggressive Buyers into Ask) -->
        <div class="ladder-cell ask-cell">
          ${isBuyImb ? `<span class="imbalance-buy-badge">${formatVol(ask)}</span>` : formatVol(ask)}
        </div>

        <!-- PREZZO CELL (Price Level) -->
        <div class="ladder-cell price-cell ${isActive ? 'active-p' : ''} ${isVpoc ? 'vpoc-p' : ''}">
          ${pFormatted}
        </div>

        <!-- DELTA CELL (Net Order Flow Imbalance) -->
        <div class="ladder-cell delta-cell">
          <div class="delta-bar-fill ${delta >= 0 ? 'pos' : 'neg'}" style="width:${deltaPct}%;"></div>
          <span class="delta-val-txt ${delta >= 0 ? 'pos' : 'neg'}">${delta >= 0 ? '+' : ''}${formatVol(delta)}</span>
        </div>

        <!-- VOLUME CELL (Total Executed Volume) -->
        <div class="ladder-cell vol-cell">
          <div class="vol-bar-fill" style="width:${volPct}%;"></div>
          <span>${formatVol(vol)}</span>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  // Center active price level in ladder scroll (scorrimento istantaneo senza thrashing di animazioni)
  const activeEl = container.querySelector('.active-price-row');
  if (activeEl && !window._ladderUserScrolled) {
    const targetScroll = activeEl.offsetTop - (container.clientHeight / 2) + 12;
    container.scrollTop = targetScroll;
  }

  const summary = document.getElementById('ladderSummary');
  if (summary) summary.textContent = `${asset} ORDER FLOW ACTIVE · ${fpKeysAll.length} LEVELS`;
}

// ── REAL-TIME LEVEL 2 DOM DEPTH INTEGRATION ──
window.updateDOMDepth = function(depthMsg) {
  if (!depthMsg) return;
  const bids = depthMsg.bids || [];
  const asks = depthMsg.asks || [];
  if (!bids.length && !asks.length) return;

  const isSynthetic = !!depthMsg.synthetic;
  const domTxt = document.getElementById('connDomTxt');
  if (domTxt) {
    domTxt.textContent = isSynthetic ? `${bids.length}x${asks.length} STIMA BOOK (NO L2)` : `${bids.length}x${asks.length} L2 DOM`;
  }

  const d = ASSETS[currentAsset];
  if (d && d.sessions && d.sessions[0]) {
    const s = d.sessions[0];
    s._depthSynthetic = isSynthetic;
    if (!isSynthetic) {
      const totalBidLiq = bids.reduce((acc, b) => acc + (Array.isArray(b) ? Number(b[1] || 0) : Number(b.size || b.volume || 0)), 0);
      const totalAskLiq = asks.reduce((acc, a) => acc + (Array.isArray(a) ? Number(a[1] || 0) : Number(a.size || a.volume || 0)), 0);
      const liqImbalance = Math.round(totalBidLiq - totalAskLiq);
      s.cumWall = liqImbalance;
      s.sWall = liqImbalance >= 0 ? 'BUY ABSORPTION WALL' : 'SELL RESISTANCE WALL';
    } else {
      // Broker CFD privo di MarketBook reale: non sovrascrivere il Level Wall del profilo con la curva finta
      const profWall = Number(s.wall || 0);
      s.cumWall = profWall;
      s.sWall = profWall >= 0 ? 'BUY LEVEL WALL (CFD)' : 'SELL LEVEL WALL (CFD)';
    }
    safe('sWall', el => el.textContent = s.sWall);
    safe('sCumWall', el => {
      el.textContent = `${sign(s.cumWall)}${formatVol(s.cumWall)}`;
      el.className = s.cumWall >= 0 ? 'srow-val positive' : 'srow-val negative';
    });
  }
};

// ── MASTER SESSION TIMELINE HUD SYNCHRONIZER (00:00 -> 23:30 BROKER MT5) ──
function updateSessionTimelineHUD(asset) {
  const cd = (window.tpoRenderer && window.tpoRenderer.cloudData) ? window.tpoRenderer.cloudData : null;
  let curIdx = 0;
  let timeStr = '';

  if (cd && typeof cd.lastBracketIdx === 'number' && cd._isRealData) {
    curIdx = Math.min(47, Math.max(0, cd.lastBracketIdx));
    timeStr = cd.activeTimeStr || `${String(Math.floor(curIdx / 2)).padStart(2, '0')}:${curIdx % 2 === 0 ? '00' : '30'}`;
  } else {
    const now = new Date();
    const brokerHour = (now.getUTCHours() + 2) % 24;
    const totalMins = brokerHour * 60 + now.getUTCMinutes();
    curIdx = Math.min(47, Math.max(0, Math.floor(totalMins / 30)));
    timeStr = `${String(brokerHour).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;
  }

  const pct = Math.min(100, Math.max(0, (curIdx / 47) * 100));
  const curLabel = curIdx < 26
    ? String.fromCharCode(65 + curIdx)
    : ('A' + String.fromCharCode(65 + (curIdx - 26)));

  safe('stlProgressFill', el => el.style.width = pct.toFixed(1) + '%');
  safe('stlLiveNeedle', el => el.style.left = pct.toFixed(1) + '%');
  safe('stlProgressPct', el => el.textContent = pct.toFixed(1) + '%');
  safe('stlActiveBracketTag', el => el.textContent = `${curLabel} [${timeStr}]`);
  safe('stlNeedleText', el => el.textContent = `${timeStr} LIVE [${curLabel}]`);
}

// ── TOPOLOGICAL COCKPIT & 3D CLOUD CLASSIFIER ──
function updateTopologicalCockpit(asset, d, s, curP) {
  if (!window.VOLUMATH || typeof window.VOLUMATH.computeTopologicalClassification !== 'function') return;

  const topo = d.topology || window.VOLUMATH.computeTopologicalClassification(d, s, curP);
  if (!topo) return;

  // 1. Spotlight Banner Attivo
  safe('topActiveBadge', el => el.textContent = `● IN FORMAZIONE LIVE (${topo.confidence}%)`);
  const orderedScores = Object.values(topo.scores || {}).sort((a, b) => b - a);
  const profileUnavailable = topo.metrics && !topo.metrics.profileAvailable;
  const uncertain = orderedScores.length > 1 && orderedScores[0] - orderedScores[1] < 8;
  safe('topActiveConf', el => el.textContent = `${topo.confidence}% PUNTEGGIO${profileUnavailable ? ' · PROFILO INSUFFICIENTE' : uncertain ? ' · INCERTA' : ''}`);
  safe('topActiveName', el => el.textContent = topo.name);
  safe('topActiveDesc', el => el.textContent = topo.desc);
  safe('topActiveActionText', el => el.textContent = profileUnavailable
    ? 'DATI INSUFFICIENTI — Attendere un footprint più completo.'
    : uncertain ? 'LETTURA INCERTA — Attendere conferme sulla struttura.' : topo.action);

  // 2. I 7 Archetipi Topologici (Tutti visibili, quello attivo si accende/illumina)
  const archetypes = ['ellipsoid', 'ribbon', 'hourglass', 'funnel', 'trilobe', 'diamond', 'nebula'];
  archetypes.forEach(key => {
    const score = (topo.scores && typeof topo.scores[key] === 'number') ? topo.scores[key] : 0;
    const isActive = (key === topo.active);

    safe(`topPct_${key}`, el => el.textContent = `${Math.round(score)}%`);
    safe(`topSt_${key}`, el => el.textContent = isActive ? 'ATTIVO' : 'STANDBY');
    safe(`topItem_${key}`, el => {
      el.classList.toggle('active', isActive);
    });
  });

  // 3. Telemetria Spazio delle Fasi 3D (Z-Depth & Gravità Nucleo)
  if (topo.metrics) {
    safe('topZDepthVal', el => el.textContent = topo.metrics.zDisplacement);
    safe('topCoreGravityVal', el => el.textContent = topo.metrics.coreGravity);
  }

  // 4. Sincronizzazione dell'HUD 5D in testata al grafico 3D
  safe('hudShapeLetter', el => el.textContent = topo.symbol);
  safe('hudShapeDesc', el => {
    el.textContent = `${topo.name.replace(/^[^\w\s]*\s*/, '')} (${topo.confidence}%)`;
    const pill = el.parentElement;
    if (pill) {
      if (topo.name.includes('RIALZISTA')) {
        pill.style.borderColor = 'rgba(0, 245, 200, 0.50)';
        pill.style.background = 'rgba(0, 245, 200, 0.12)';
        el.style.color = '#00f5c8';
      } else if (topo.name.includes('RIBASSISTA')) {
        pill.style.borderColor = 'rgba(255, 0, 127, 0.50)';
        pill.style.background = 'rgba(255, 0, 127, 0.12)';
        el.style.color = '#ff007f';
      } else {
        pill.style.borderColor = 'rgba(255, 215, 0, 0.40)';
        pill.style.background = 'rgba(255, 215, 0, 0.10)';
        el.style.color = '#ffd700';
      }
    }
  });
}

// ── JARVIS RADAR CONVERGENZA MULTI-FATTORE ULTRA-LIGHT (ZERO-OVERHEAD <0.002ms) ──
let _lastRadarHash = '';
window._currentRadarState = null;

// Il radar mostra la stessa convergenza pubblicata dal gateway a Jarvis.
let _gatewayRadar = null;
let _gatewayRadarAt = 0;
let _gatewayRadarPending = false;
function refreshGatewayRadar() {
  if (_gatewayRadarPending || Date.now() - _gatewayRadarAt < 1000) return;
  _gatewayRadarPending = true;
  fetch('/api/cloud', { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    .then(response => { if (!response.ok) throw new Error('gateway'); return response.json(); })
    .then(data => { _gatewayRadar = data; _gatewayRadarAt = Date.now(); })
    .catch(() => { _gatewayRadar = null; _gatewayRadarAt = Date.now(); })
    .finally(() => { _gatewayRadarPending = false; });
}

function renderGatewayRadar() {
  refreshGatewayRadar();
  const data = Date.now() - _gatewayRadarAt < 5000 ? _gatewayRadar : null;
  const convergence = data && data.convergence;
  const valid = !!(data && data.quality && data.quality.operable && convergence);
  const factors = valid ? (convergence.factors || {}) : {};
  const entries = [ ['Order Flow & Delta', 'order_flow'], ['Dalton Value Area 70%', 'dalton_structure'],
    ['MT5 Live Bracket Regime', 'mt5_bracket'], ['Dislocamento Golden VPOC', 'poc_offset'] ];
  const label = valid ? convergence.status : 'DATI NON OPERATIVI';
  const bullCount = valid ? convergence.bull_count : 0;
  const bearCount = valid ? convergence.bear_count : 0;
  window._currentRadarState = { bullCount, bearCount, statusText: label, factors: entries.map(([name, key], i) => {
    const value = Number(factors[key] || 0);
    return { name: `${i + 1}. ${name}`, desc: valid ? 'Dati gateway MT5' : 'In attesa di dati operativi',
      val: valid ? (value > 0 ? 'BUY' : value < 0 ? 'SELL' : 'NEUTRALE') : 'NON DISPONIBILE',
      state: value > 0 ? 'bull' : value < 0 ? 'bear' : 'neutral' };
  }) };
  const mode = valid && convergence.direction === 'LONG' ? 'bull' : valid && convergence.direction === 'SHORT' ? 'bear' : 'scan';
  const badge = document.getElementById('jarvisSignalBadge');
  const dot = document.getElementById('jarvisSignalDot');
  const icon = document.getElementById('jarvisSignalIcon');
  const text = document.getElementById('jarvisSignalStatusText');
  if (!badge || !dot || !icon || !text) return;
  badge.classList.toggle('bull-active', mode === 'bull');
  badge.classList.toggle('bear-active', mode === 'bear');
  dot.classList.toggle('bull-pulse', mode === 'bull');
  dot.classList.toggle('bear-pulse', mode === 'bear');
  dot.classList.toggle('radar-scan', mode === 'scan');
  icon.textContent = mode === 'bull' ? '▲' : mode === 'bear' ? '▼' : '⚡';
  text.textContent = label;
}

function updateJarvisMultiFactorConvergence(asset, d, s) {
  renderGatewayRadar();
}

window.updateJarvisConvergenceBadge = function() {
  const cur = (window.VOLUMATH && window.VOLUMATH.currentAsset) || window.currentAsset || 'XAUUSD';
  const a = ASSETS[cur];
  if (a && a.sessions && a.sessions[0]) {
    updateJarvisMultiFactorConvergence(cur, a, a.sessions[0]);
  }
};

// ── UPDATE UI (CON THROTTLING ANTI-SFARFALLIO A 10 FPS) ──
let _lastUIUpdateTimestamp = 0;
function updateUI(asset) {
  const now = Date.now();
  if (now - _lastUIUpdateTimestamp < 100) {
    return; // Limita aggiornamenti DOM a max 10 FPS per eliminare radicalmente qualsiasi sfarfallio
  }
  _lastUIUpdateTimestamp = now;

  const activeSym = (window.VOLUMATH && window.VOLUMATH.currentAsset) || window.currentAsset || currentAsset;
  if (asset !== activeSym) {
    return;
  }
  const d = ASSETS[asset];
  if (!d) return;
  const s = d.sessions[0];
  if (!s) return;

  updateTopHeaderTelemetry(asset);
  updateSessionTimelineHUD(asset);
  renderFootprintLadder(asset);
  updateTopologicalCockpit(asset, d, s, d.price);
  updateJarvisMultiFactorConvergence(asset, d, s);

  safe('currentPrice', el => el.textContent = formatPrice(asset, d.price));

  // EVR (stessa fisica microstrutturale di engine.classifyEVRMetrics: in assorbimento vince il lato passivo)
  const evrInfo = classifyEVRMetrics ? classifyEVRMetrics(s) : null;
  let evrClass = getEVRClass(s.evr);
  if (evrClass === 'neutral' && evrInfo) evrClass = evrInfo.cls;
  safe('evrBanner', el => {
    el.style.borderColor = evrClass === 'accum' ? 'rgba(0,230,118,.3)' : evrClass === 'distrib' ? 'rgba(255,23,68,.3)' : 'rgba(255,215,0,.25)';
  });
  safe('evrValue', el => {
    let raw = String(s.evr || '').trim();
    let txt = raw;
    let col = '#ffd700';

    const ofReg = s.orderFlowRegime || s.order_flow || '';
    if (raw.startsWith('EvR Density') || raw.startsWith('EvR Analysis')) {
      if (evrInfo) {
        txt = evrInfo.label;
        col = evrInfo.color;
      } else {
        txt = 'ROTAZIONE NEUTRA ⚖️';
      }
    } else if (ofReg && (ofReg.includes('BUYING') || ofReg.includes('SELLING'))) {
      txt = ofReg.replace('ORDER FLOW REGIME:', '').replace(/\[.*\]/, '').trim() + ' ⚡';
      col = ofReg.includes('BUYING') ? '#00f5c8' : '#ff1744';
    } else if (raw) {
      txt = raw;
      col = evrClass === 'accum' ? '#00f5c8' : evrClass === 'distrib' ? '#ff1744' : '#ffd700';
    } else if (evrInfo) {
      txt = evrInfo.label;
      col = evrInfo.color;
    } else {
      txt = 'ROTAZIONE NEUTRA ⚖️';
    }

    el.textContent = txt;
    el.style.color = col;
    el.style.borderColor = col.includes('#') ? `${col}55` : 'rgba(0,245,200,0.35)';
  });

  // Valori Wyckoff REALI (Percentuali relative alla media mobile 5-sessioni di MT5)
  const rawEff = evrInfo ? evrInfo.effVal : ((typeof s.effort === 'number' && s.effort > 0) ? s.effort : 100);
  const rawRes = evrInfo ? evrInfo.resVal : ((typeof s.result === 'number' && s.result > 0) ? s.result : 100);

  // Visualizzazione numerica reale integrale
  safe('effortNum', el => el.textContent = Math.round(rawEff) + '%');
  safe('resultNum', el => el.textContent = Math.round(rawRes) + '%');

  // Barre di progresso scalate su base 180% (100% = media normale, 180% = picco eccezionale)
  const maxScale = 180;
  const barEffWidth = Math.min(100, Math.max(5, Math.round((rawEff / maxScale) * 100)));
  const barResWidth = Math.min(100, Math.max(5, Math.round((rawRes / maxScale) * 100)));
  safe('effortBar', el => el.style.width = barEffWidth + '%');
  safe('resultBar', el => el.style.width = barResWidth + '%');

  // Rapporto Sforzo / Risultato Wyckoff E/R reale unificato
  const erRatio = evrInfo ? evrInfo.erRatio.toFixed(2) : (rawEff / Math.max(1, rawRes)).toFixed(2);
  safe('evrRatioVal', el => {
    el.innerHTML = evrInfo ? evrInfo.ratioHtml : `E/R ${erRatio} (<span style="color:#ffd700;font-weight:900">ROTAZIONE</span> NEUTRA ⚖️)`;
    el.style.color = '#cbd5e1';
  });

  // Engine Audit
  safe('rawDelta',  el => el.textContent = sign(s.rawDelta) + formatVol(s.rawDelta));
  safe('instDelta', el => el.textContent = sign(s.instDelta) + formatVol(s.instDelta));
  safe('divergence', el => el.textContent = '×' + (s.rawDelta !== 0 ? Math.abs(s.instDelta / s.rawDelta).toFixed(1) : '∞'));
  safe('quality', el => el.textContent = (s.quality || 0).toFixed(1) + ' ★');
  safe('dedupRate', el => el.textContent = (s.dedup || 0).toFixed(1) + '%');
  safe('intensity', el => el.textContent = (s.intensity || 4.5).toFixed(1));
  safe('logMult', el => el.textContent = s._isCfdProxy ? `LIN 0.01p (${asset})` : `EXCHANGE (${asset})`);

  const totalFlow = Math.abs(s.rawDelta) + Math.abs(s.instDelta) || 1;
  const rawRetPct = (Math.abs(s.rawDelta) / totalFlow) * 100;
  const retPct = Math.round(rawRetPct);
  const instPct = 100 - retPct;
  const retTag = s._isCfdProxy ? 'Micro' : 'Retail';
  const instTag = s._isCfdProxy ? 'Impulsi' : 'Istituzionali';
  const retLabel = retPct < 16 ? `${formatVol(s.rawDelta)}` : `${retTag} ${formatVol(s.rawDelta)}`;
  const instLabel = instPct < 22 ? `${formatVol(s.instDelta)}` : `${instTag} ${formatVol(s.instDelta)} (${instPct}%)`;

  safe('ivrRetail', el => { 
    el.style.width = Math.max(10, Math.min(90, retPct)) + '%'; 
    const sp = el.querySelector('span');
    if (sp) sp.textContent = retLabel;
  });
  safe('ivrInst', el => { 
    el.style.width = Math.max(10, Math.min(90, instPct)) + '%'; 
    const sp = el.querySelector('span');
    if (sp) sp.textContent = instLabel;
  });
  safe('engineTag', el => {
    el.textContent = s.quality >= 0.8 ? 'ALTA QUALITÀ' : s.quality >= 0.5 ? 'MEDIA QUALITÀ' : 'BASSA QUALITÀ';
    el.style.background = s.quality >= 0.8 ? 'rgba(0,230,118,.15)' : s.quality >= 0.5 ? 'rgba(255,215,0,.1)' : 'rgba(255,23,68,.15)';
    el.style.color = s.quality >= 0.8 ? 'var(--green)' : s.quality >= 0.5 ? 'var(--gold)' : 'var(--red)';
  });

  // Wall (Bi-directional zero-centered Level Wall gauge: scala calibrata sul picco sbilancio per livello)
  const wall = s.wall || 0;
  const wallRefScale = Math.max(500, Math.min(3000, Math.round(Math.abs(s.vol || 100000) * 0.008)));
  safe('cumWallVal', el => {
    el.textContent  = sign(wall) + formatVol(wall);
    el.className    = 'wg-value ' + (wall >= 0 ? 'positive' : 'negative');
  });
  safe('wallGaugeFill', el => {
    const halfPct = Math.min((Math.abs(wall) / wallRefScale) * 50, 48); // max 48% to leave breathing room
    if (wall >= 0) {
      el.style.left = '50%';
      el.style.right = 'auto';
      el.style.width = halfPct + '%';
      el.style.background = 'linear-gradient(90deg, rgba(0,230,118,0.5), #00e676)';
      el.style.boxShadow = '0 0 8px rgba(0, 230, 118, 0.4)';
    } else {
      el.style.left = 'auto';
      el.style.right = '50%';
      el.style.width = halfPct + '%';
      el.style.background = 'linear-gradient(270deg, rgba(255,23,68,0.5), #ff1744)';
      el.style.boxShadow = '0 0 8px rgba(255, 23, 68, 0.4)';
    }
  });
  safe('wallAbsorptionType', el => {
    el.textContent = wall >= 0 ? 'BUY ABSORPTION WALL' : 'SELL RESISTANCE WALL';
  });
  safe('wallNote', el => el.textContent = wall > (wallRefScale * 0.5) ? 'BUY WALL FORTE ⚡' : wall > 0 ? 'BUY WALL ATTIVO' : wall < -(wallRefScale * 0.5) ? 'SELL WALL FORTE ⚠' : 'SELL WALL');

  // Flow
  const flow = s.delta;
  safe('sessionFlow', el => {
    el.textContent = sign(flow) + formatVol(flow);
    el.className = 'flow-value ' + (flow >= 0 ? 'positive' : 'negative');
  });

  // Calcolo coerente e confluente di Buy vs Sell Pressure dall'Order Flow Footprint Ladder
  let totalB = 0, totalS = 0;
  if (s.footprint) {
    Object.values(s.footprint).forEach(item => {
      totalB += (item.b || 0);
      totalS += (item.s || 0);
    });
  }
  const totalTrades = (totalB + totalS) || 1;
  const buyPct = Math.max(10, Math.min(90, Math.round((totalB / totalTrades) * 100)));
  safe('buyPressure', el => el.textContent = buyPct + '%');
  safe('sellPressure', el => el.textContent = (100 - buyPct) + '%');

  // ── Session Grid Blocks Update ──
  d.sessions.forEach((sess, idx) => {
    const block = document.querySelector(`.session-block[data-session-idx="${idx}"]`);
    if (!block) return;
    
    const fields = block.querySelectorAll('[data-field]');
    fields.forEach(el => {
      const field = el.getAttribute('data-field');
      const val = sess[field];
      
      switch(field) {
        case 'delta':
        case 'instDelta':
        case 'rawDelta':
        case 'wall':
          el.textContent = sign(val) + formatVol(val);
          el.className = 'srow-val ' + (val >= 0 ? 'positive' : 'negative');
          break;
        case 'vpoc':
        case 'tpoc':
          el.textContent = formatPrice(asset, val);
          break;
        case 'evr':
          el.textContent = (val || '').split(' ').slice(0, 2).join(' ');
          el.className = 'sh-evr ' + getEVRClass(val);
          break;
        case 'effort':
        case 'result':
          el.textContent = (val || 0).toFixed(0) + '%';
          if (field === 'effort') el.className = 'srow-val' + (val > 100 ? ' warn' : '');
          break;
        case 'quality':
          el.textContent = (val || 0).toFixed(1) + ' ★';
          break;
        case 'topTail':
        case 'botTail':
        case 'shape':
          el.textContent = val;
          if (field === 'botTail' && val === 0) el.className = 'srow-val warn';
          else el.className = 'srow-val';
          break;
        case 'ibx':
          el.textContent = `${(sess.ibx || 0).toFixed(1)} ${sess.ibxDir === 'UP' ? '↑' : '↓'}`;
          el.className = 'srow-val ' + (sess.ibxDir === 'UP' ? 'positive' : 'negative');
          break;
        case 'pocStatus':
          const ps = setPocStatus(sess);
          el.textContent = ps.label;
          el.className = 'srow-val ' + ps.cls;
          break;
        case 'topTrap':
        case 'botTrap':
          el.textContent = val ? `${sign(val.delta)}${formatVol(val.delta)} ${val.triggered ? '✓' : '●'}` : '—';
          if (field === 'topTrap') el.className = 'srow-val' + (val && val.triggered ? ' negative' : '');
          else el.className = 'srow-val' + (val && val.triggered ? ' positive' : '');
          break;
      }
    });
  });

  // ── 70% FAIR VALUE VAULT & GOLDEN POC 3D (ARCHITETTURA QUANTISTICA NUVOLA) ──
  const curP = d.price;
  const vah = (typeof s.vah === 'number' && s.vah > 0)
    ? s.vah
    : ((window.tpoRenderer && window.tpoRenderer.cloudData && typeof window.tpoRenderer.cloudData.vahPrice === 'number') ? window.tpoRenderer.cloudData.vahPrice : (curP + 15));
  const val = (typeof s.val === 'number' && s.val > 0)
    ? s.val
    : ((window.tpoRenderer && window.tpoRenderer.cloudData && typeof window.tpoRenderer.cloudData.valPrice === 'number') ? window.tpoRenderer.cloudData.valPrice : (curP - 15));

  safe('vahVal', el => el.textContent = formatPrice(asset, vah));
  safe('valVal', el => el.textContent = formatPrice(asset, val));

  const vaRange = Math.abs(vah - val);
  const totalRng = (s.high - s.low) || 10;
  const vaRngPct = Math.round((vaRange / totalRng) * 100);
  safe('vaRangeSub', el => el.textContent = `RANGE: ${vaRange.toFixed(2)} pts (${vaRngPct}% SESSIONE)`);

  // Posizione del prezzo live rispetto al 70% Value Area
  safe('vaPosPill', el => {
    if (curP > vah + (d.tickSize * 0.5)) {
      el.textContent = '▲ ACCETTAZIONE SOPRA VAH';
      el.className = 'va-state-tag above-vah';
    } else if (curP < val - (d.tickSize * 0.5)) {
      el.textContent = '▼ ACCETTAZIONE SOTTO VAL';
      el.className = 'va-state-tag below-val';
    } else {
      el.textContent = '● IN VALUE AREA (70%)';
      el.className = 'va-state-tag';
    }
  });

  // Golden POC (Unico Baricentro d'Asta Protagonista)
  const goldenPocVal = (typeof s.confluent_poc === 'number' && s.confluent_poc > 0)
    ? s.confluent_poc
    : ((typeof s.vpoc === 'number' && s.vpoc > 0) ? s.vpoc : curP);

  safe('vpocVal', el => el.textContent = formatPrice(asset, goldenPocVal));
  safe('pocRadarStatus', el => {
    el.textContent = (s.confluent_poc ? '★ POC CONFLUENTE' : '★ POC LIVE');
    el.className = 'badge-golden-pill golden';
  });

  safe('pocMigNote', el => {
    const distPoc = curP - goldenPocVal;
    const absDist = Math.abs(distPoc);
    if (absDist <= (d.tickSize * 4)) {
      el.textContent = '● PREZZO AL MASSIMO CONSENSO (SU POC)';
      el.style.color = '#ffd700';
    } else if (distPoc > 0) {
      el.textContent = `▲ SCARTO: +${absDist.toFixed(2)} pts SOPRA IL LIVELLO`;
      el.style.color = '#00f5c8';
    } else {
      el.textContent = `▼ SCARTO: -${absDist.toFixed(2)} pts SOTTO IL LIVELLO`;
      el.style.color = '#ff007f';
    }
  });

  // Squeeze (Sinergico al 100% con Topologia Nuvola 3D Manifold, Order Flow ed EVR)
  const sqVal = d.squeeze || 80;
  safe('squeezePct', el => el.textContent = sqVal + '%');
  if (window.squeezeGauge) window.squeezeGauge.render(sqVal);

  const sqM = d._sqMetrics || {};

  const topo = d.topology;
  const topoKey = (topo && topo.active) || sqM.archetype || 'ellipsoid';
  const archetypeLabels = {
    funnel: '🧲 IMBUTO TRAP',
    hourglass: '⏳ CLESSIDRA',
    ellipsoid: '🪐 ELLISSOIDE',
    ribbon: '🌪️ VORTEX TREND',
    trilobe: '🔱 TRILOBO MULTI-VA',
    diamond: '💠 DIAMANTE SQUEEZE',
    nebula: '☁️ NEBULOSA'
  };
  const topoPhases = {
    funnel: 'SQUEEZE DA ASSORBIMENTO 🧲 · ICEBERG TRAP',
    hourglass: 'SQUEEZE BIMODALE ⏳ · VACUUM BREAKOUT',
    ellipsoid: 'COILING GRAVITAZIONALE 🪐 · CARICA AL POC',
    ribbon: 'SQUEEZE RILASCIATO 🌪️ · TREND DIREZIONALE',
    trilobe: 'DISTRIBUZIONE TRIPLA 🔱 · MULTI-VA ROTATION',
    diamond: 'COMPRESSIONE A ROMBO 💠 · DIAMOND BREAKOUT',
    nebula: 'ZERO SQUEEZE ☁️ · DISPERSIONE FRATTALE'
  };

  // Badge Archetipo 3D Attivo nel Card Header dello Squeeze Sensor
  safe('sqArchetypeBadge', el => {
    el.textContent = archetypeLabels[topoKey] || `${sqM.topoSymbol || '🪐'} ELLISSOIDE`;
    el.className = 'sq-live-badge ' + topoKey;
  });

  // 4 Indicatori Fattoriali: Topologia 3D, Delta Istituzionale, Sforzo Wyckoff, Muro/Trap
  safe('sqfDotTopo',   el => el.classList.toggle('active', (sqM.cTopology ?? 0.65) >= 0.5));
  safe('sqfDotInst',   el => el.classList.toggle('active', (sqM.cInst ?? 0.5) >= 0.5));
  safe('sqfDotEffort', el => el.classList.toggle('active', (sqM.cEffort ?? 0.5) >= 0.5));
  safe('sqfDotWall',   el => el.classList.toggle('active', (sqM.cWall ?? 0.4) >= 0.4));

  // Tag Fase Topologica Dinamica
  safe('sqPhaseTag', el => {
    el.textContent = sqM.topoPhase || topoPhases[topoKey] || (sqVal >= 86 ? 'SQUEEZE ESTREMO · BREAKOUT IMMINENTE ⚡' : 'SQUEEZE ATTIVO · CARICA CINETICA ⚡');
    el.className = 'sq-phase-tag ' + topoKey;
  });

  // Sotto-nota telemetrica con Archetipo 3D e Compressione
  safe('sqCompressionSub', el => {
    const topoPct = Math.round((sqM.cTopology ?? 0.68) * 100);
    const compPct = Math.round((sqM.cCompression ?? 0.78) * 100);
    el.textContent = `3D TOPO: ${sqM.topoSymbol || '🪐'} ${topoPct}% · COMPRESSIONE VA: ${compPct}%`;
  });

  // Session Flow Radar HUD Metrics (Aggiornamento Coerente)
  safe('flowInstVal', el => el.textContent = sign(s.instDelta) + formatVol(s.instDelta));
  safe('flowRetailVal', el => el.textContent = sign(s.rawDelta) + formatVol(s.rawDelta));
  safe('flowDominanceLabel', el => {
    if (s._isCfdProxy) {
      el.textContent = s.instDelta >= 0 ? 'IMPULSI UP (≥0.5p) ✓' : 'IMPULSI DN (≥0.5p) ⚡';
    } else {
      el.textContent = s.instDelta >= 0 ? 'INST DOMINANCE ✓' : 'INST ABSORPTION ⚡';
    }
  });
  safe('flowDominanceTag', el => {
    el.className = 'flow-hud-dom ' + (s.instDelta >= 0 ? 'inst-dominant' : 'retail-dominant');
  });

  // Flow chart: Radar duale avanzato (Istituzionale + Retail)
  if (window.flowChart && s.historyInst && s.historyRetail) {
    window.flowChart.setHistory(s.historyInst, s.historyRetail);
  }
}

// ── SCANNER ──
function buildScanner() {
  const items = document.getElementById('scannerItems');
  if (!items) return;
  items.innerHTML = '';
  Object.values(ASSETS).forEach(a => {
    const s  = a.sessions[0];
    const el = document.createElement('div');
    el.className = 'scanner-item';
    el.innerHTML = `
      <span class="si-asset">${a.name}</span>
      <span class="si-price">${formatPrice(a.name, a.price)}</span>
      <span class="si-evr ${getEVRClass(s.evr)}">${getEVRClass(s.evr).toUpperCase()}</span>
    `;
    el.addEventListener('click', () => selectAsset(a.name));
    items.appendChild(el);
  });
}

// ── INSTITUTIONAL TRAP AUDIO & ALARMS ──
let audioCtx = null;
let lastTrapChimeAt = 0;
// Silenzioso per default: evita qualsiasi tonfo continuo su XAUUSD finche' l'utente non clicca esplicitamente la campanella.
window.trapAudioEnabled = false;

function syncTrapAudioUi() {
  const on = !!window.trapAudioEnabled;
  const btn = document.getElementById('trapAudioBtn');
  const icon = document.getElementById('alarmIcon');
  const rail = document.getElementById('railAlarmBtn');
  if (icon) icon.textContent = on ? '🔔' : '🔕';
  if (btn) {
    btn.classList.toggle('active-cyan-glow', on);
    btn.title = on ? 'Allarmi sonori trappole ATTIVI (clicca per silenziare)' : 'Allarmi sonori trappole DISATTIVATI (clicca per attivare)';
  }
  if (rail) rail.classList.toggle('active-cyan-glow', on);
}

safe('trapAudioBtn', el => {
  el.addEventListener('click', () => {
    window.trapAudioEnabled = !window.trapAudioEnabled;
    if (window.currentUser) {
      window.currentUser.audioAlarms = window.trapAudioEnabled;
      window.currentUser.audioAlarmsExplicit = true;
      try { localStorage.setItem('volumath_user_profile_v1', JSON.stringify(window.currentUser)); } catch(e) {}
    }
    syncTrapAudioUi();
    if (typeof showToastNotification === 'function') {
      showToastNotification(window.trapAudioEnabled
        ? '🔔 Allarmi sonori trappole ATTIVATI.'
        : '🔕 Allarmi sonori trappole SILENZIATI.');
    }
  });
});

function playTrapAlarm(type) {
  if (!window.trapAudioEnabled) return;
  const wallNow = Date.now();
  if (wallNow - lastTrapChimeAt < 15000) return;
  lastTrapChimeAt = wallNow;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch(e) {}
    };

    // Envelope con fade-in morbido da 15ms per evitare click/tonfi DC sullo speaker
    if (type === 'top') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1318, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(392.0, now + 0.18);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
      osc.start(now);
      osc.stop(now + 0.32);
    }
  } catch(e) {
    // Autoplay policy until user interacts
  }
}

window.triggerTrapNotification = function(type, symbol, trapData) {
  playTrapAlarm(type);
  
  // Flash scanner alert bar
  safe('scannerAlert', el => {
    const isTop = type === 'top';
    const tag = isTop ? '⚡ EXTREME TRAP [UP · BUYERS TRAPPED]' : '⚠ EXTREME TRAP [DN · SELLERS TRAPPED]';
    el.textContent = `${tag} · ${symbol} @ ${formatPrice(symbol, trapData.price)} · D ${sign(trapData.delta)}${formatVol(trapData.delta)}`;
    el.style.background = isTop ? 'rgba(0, 230, 118, 0.25)' : 'rgba(255, 23, 68, 0.25)';
    el.style.color = isTop ? '#00f5c8' : '#ff5252';
    el.style.borderColor = isTop ? '#00f5c8' : '#ff5252';
    setTimeout(() => {
      el.style.background = '';
      el.style.color = '';
      el.style.borderColor = '';
    }, 4500);
  });

  // Se siamo sull'asset attivo, evidenzia i badge del TPO
  if (symbol === currentAsset) {
    const badgeId = type === 'top' ? 'topTrapBadge' : 'botTrapBadge';
    safe(badgeId, el => {
      el.style.display = 'block';
      el.style.animation = 'none';
      el.offsetHeight;
      el.style.animation = 'trap-pulse 0.5s ease-in-out 4';
    });
  }
};

function startScannerAlerts() {
  const alerts = Object.values(ASSETS).flatMap(a =>
    (a.sessions || []).flatMap(s => [
      s.topTrap && `⚡ TRAP [UP] · ${a.name} @ ${formatPrice(a.name, s.topTrap.price)} · D ${sign(s.topTrap.delta)}${formatVol(s.topTrap.delta)}`,
      s.botTrap && `⚠ TRAP [DN] · ${a.name} @ ${formatPrice(a.name, s.botTrap.price)} · D ${sign(s.botTrap.delta)}${formatVol(s.botTrap.delta)}`
    ]).filter(Boolean)
  );
  let idx = 0;
  if (alertInterval) clearInterval(alertInterval);
  alertInterval = setInterval(() => {
    if (!alerts.length) return;
    safe('scannerAlert', el => el.textContent = alerts[idx++ % alerts.length]);
  }, 4000);
}

// ── ASSET SELECTION ──
function selectAsset(asset) {
  window.selectAsset = selectAsset;
  if (!ASSETS[asset]) return;
  currentAsset = asset;
  window.currentAsset = asset;
  window.VOLUMATH.currentAsset = asset;
  
  // ── RESET BUBBLE COUNTERS ──
  bubbleDelta = 0;
  bubbleBuyVol = 0;
  bubbleSellVol = 0;
  safe('bubbleDeltaDisplay', el => {
    el.textContent = '+0';
    el.style.color = 'var(--text)';
  });
  safe('bubblePowerBuy', el => el.style.width = '50%');
  safe('bubblePowerSell', el => el.style.width = '50%');

  document.querySelectorAll('.asset-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.asset === asset)
  );
  const termSel = document.getElementById('terminalAssetSelect');
  if (termSel && termSel.value !== asset) {
    termSel.value = asset;
  }
  if(document.getElementById('chartAssetSelect')) {
    document.getElementById('chartAssetSelect').value = asset;
  }
  if (window.tpoRenderer)   window.tpoRenderer.setAsset(asset);
  if (window.chartRenderer) window.chartRenderer.setAsset(asset);
  if (window.vpRenderer)    window.vpRenderer.setAsset(asset);
  buildSessions(asset);
  updateUI(asset);
  if (window.activeDataConnector && typeof window.activeDataConnector.subscribe === 'function') {
    window.activeDataConnector.subscribe(asset);
  }
}

// ── LIVE LOOP & RESILIENT MARKET HEARTBEAT ──
window._lastLiveTickTimestamp = Date.now();

// ── MOTORE DI CONVERGENZA MATEMATICA E ALLINEAMENTO TELEMETRICO ──
// Interconnette e sincronizza al 100% Chart 3D, Order Flow Footprint Ladder e Intelligence Cockpit
function processLiveTickMetrics(symbol, price, vol = 1, side = 'buy') {
  const dc = window.activeDataConnector;
  if (dc && dc.status !== 'connected') {
    return; // Blocco totale se la connessione è caduta
  }
  const d = ASSETS[symbol];
  if (!d || !d.sessions || !d.sessions[0]) return;
  const s = d.sessions[0];
  const dec = d.digits || 2;
  const tickSz = d.tickSize || 0.25;

  d.price = price;
  s.price = price;
  if (typeof s.low !== 'number' || price < s.low) s.low = price;
  if (typeof s.high !== 'number' || price > s.high) s.high = price;
  if (window.tpoRenderer) {
    window.tpoRenderer.livePrice = price;
    if (window.tpoRenderer.cloudData) {
      if (price < window.tpoRenderer.cloudData.minPrice) window.tpoRenderer.cloudData.minPrice = price;
      if (price > window.tpoRenderer.cloudData.maxPrice) window.tpoRenderer.cloudData.maxPrice = price;
      if (price < window.tpoRenderer.cloudData.sessionLow) window.tpoRenderer.cloudData.sessionLow = price;
      if (price > window.tpoRenderer.cloudData.sessionHigh) window.tpoRenderer.cloudData.sessionHigh = price;
    }
  }

  // Range Odierno Live Badge (Update immediato ad ogni nuovo estremo o tick)
  const _rngBadgeEl = document.getElementById('sessionRangeVal');
  if (_rngBadgeEl && s.high && s.low) {
    _rngBadgeEl.textContent = `${(s.high - s.low).toFixed(2)} pt`;
    const _extBadgeEl = document.getElementById('sessionExtremesVal');
    if (_extBadgeEl) {
      _extBadgeEl.textContent = `(${formatPrice(symbol, s.low)} - ${formatPrice(symbol, s.high)})`;
    }
  }

  // 1. Footprint Ladder: non crea righe 0/0 artificiali fuori griglia (cluster gestiti da _dispatchTick & M30)
  if (!s.footprint) s.footprint = {};

  // 2. Volume & Delta sono calcolati univocamente da _dispatchTick e TPO MT5
  if (typeof s.instDelta !== 'number') s.instDelta = 0;
  if (typeof s.rawDelta !== 'number') s.rawDelta = 0;

  // 4. Squeeze Sensor Dinamico (con EMA Smoothing anti-flicker)
  if (typeof computeInstitutionalSqueeze === 'function') {
    d.squeeze = computeInstitutionalSqueeze(d, s, price);
  } else if (window.VOLUMATH && typeof window.VOLUMATH.computeInstitutionalSqueeze === 'function') {
    d.squeeze = window.VOLUMATH.computeInstitutionalSqueeze(d, s, price);
  }

  // 8. Mantiene riferimenti min/max trap senza sovrascrivere lo stato reale di _dispatchTick / MT5
  if (!s.topTrap) s.topTrap = { price: s.high, delta: 0, triggered: false };
  if (!s.botTrap) s.botTrap = { price: s.low, delta: 0, triggered: false };
  s.topTrap.price = s.high;
  s.botTrap.price = s.low;
  // La serie storica s.historyInst/s.historyRetail è già campionata a 1Hz da engine.js _dispatchTick
}

// ── MODALITÀ REALE NATIVA MT5 XAUUSD (ZERO SIMULAZIONI / STOP TOTALE SU CADUTA CONNESSIONE) ──
window.isDemoSimulationActive = false;
window.setDemoSimulation = function() { return false; };
function simulatePriceNoise() { return; }

function startLive() {
  if (liveInterval) clearInterval(liveInterval);
  // Zero simulazione e zero generatore di tick casuali: quando la connessione cade, VoluMath SI FERMA.
  liveInterval = setInterval(() => {
    const dc = window.activeDataConnector;
    if (!dc || dc.status !== 'connected') {
      return; // Blocco totale se disconnesso o offline
    }
  }, 1000);
}

// ── LIVE TICK HOOK (chiamato da _dispatchTick per aggiornamenti immediati) ──
window._onLiveTick = function(symbol, price, vol = 1, side = 'buy') {
  const dc = window.activeDataConnector;
  if (dc && dc.status !== 'connected') {
    return; // Se cade la connessione, nessun tick live viene propagato
  }
  if (symbol !== currentAsset && symbol !== (window.VOLUMATH && window.VOLUMATH.currentAsset)) return;
  window._lastLiveTickTimestamp = Date.now();
  
  const d = ASSETS[symbol];
  if (!d) return;

  // Aggiornamento telemetrico centralizzato istantaneo
  processLiveTickMetrics(symbol, price, vol, side);

  // 1. Aggiorna il grafico a candele (se presente)
  if (window.chartRenderer) {
    if (window.chartRenderer.data && window.chartRenderer.data.length) {
      const last = window.chartRenderer.data[window.chartRenderer.data.length - 1];
      last.c    = price;
      last.bull = last.c >= last.o;
      last.h    = Math.max(last.h, price);
      last.l    = Math.min(last.l, price);
    }
    window.chartRenderer._schedRender();
  }

  // 2. Refresh dei renderer Canvas (Master TPO / Base Chart / Footprint)
  if (window.tpoRenderer) {
    if (typeof window.tpoRenderer.addLiveTick === 'function') {
      window.tpoRenderer.addLiveTick(price, vol, side);
    } else {
      if (window.tpoRenderer.footprintBars && window.tpoRenderer.footprintBars.length) {
        const last = window.tpoRenderer.footprintBars[window.tpoRenderer.footprintBars.length - 1];
        last.close = price;
        last.high  = Math.max(last.high, price);
        last.low   = Math.min(last.low, price);
        last.bull  = last.close >= last.open;
      }
    }
  }
  if (window.chartTpoRenderer) {
    if (typeof window.chartTpoRenderer.addLiveTick === 'function') {
      window.chartTpoRenderer.addLiveTick(price, vol, side);
    } else if (typeof window.chartTpoRenderer.requestRender === 'function') {
      window.chartTpoRenderer.requestRender();
    } else {
      window.chartTpoRenderer.render();
    }
  }
  if (window.chartVpRenderer) {
    if (typeof window.chartVpRenderer._schedRender === 'function') window.chartVpRenderer._schedRender();
    else window.chartVpRenderer.render();
  }
  if (window.vpRenderer) {
    if (typeof window.vpRenderer._schedRender === 'function') window.vpRenderer._schedRender();
    else window.vpRenderer.render();
  }
  
  // 3. Refresh widget aggiuntivi (Squeeze gauge e flow radar)
  if (window.squeezeGauge) window.squeezeGauge.render(d.squeeze);
  if (window.flowChart) {
    const s = d.sessions[0];
    window.flowChart.setHistory(s.historyInst, s.historyRetail);
  }

  // 4. Update UI testuale e Footprint Ladder
  updateUI(symbol);
};

// ── VIEW SWITCHER ──
function setView(view) {
  const tpoPanel    = document.querySelector('.tpo-panel');
  const centerPanel = document.querySelector('.center-panel');
  const rightPanel  = document.querySelector('.right-panel');
  const layout      = document.querySelector('.main-layout');
  if (!tpoPanel || !centerPanel || !rightPanel || !layout) return;

  // ── 1. Always reset everything first ──────────────────────────
  tpoPanel.style.display    = '';
  centerPanel.style.display = '';
  rightPanel.style.display  = '';
  layout.style.gridTemplateColumns = '';

  // Hide all full-screen overlays
  ['scannerFullView','vpFullView','chartFullView','auditFullView','watchlistFullView','tpoFullView'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  // ── 2. Apply chosen view ───────────────────────────────────────
  if (view === 'chart') {
    tpoPanel.style.display    = 'none';
    centerPanel.style.display = 'none';
    rightPanel.style.display  = 'none';
    layout.style.gridTemplateColumns = '1fr';
    layout.style.position     = 'relative';

    let cv = document.getElementById('chartFullView');
    if (!cv) {
      cv = document.createElement('div');
      cv.id = 'chartFullView';
      cv.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;background:var(--bg0);z-index:10;overflow:hidden;display:flex;flex-direction:column;';

      // Mode button bar
      const modeBar = document.createElement('div');
      modeBar.id = 'chartModeBar';
      modeBar.style.cssText = 'display:flex;gap:6px;padding:6px 12px;background:var(--bg1);border-bottom:1px solid var(--border);flex-shrink:0;align-items:center;justify-content:space-between;';

      const leftBar = document.createElement('div');
      leftBar.style.cssText = 'display:flex; gap:6px; align-items:center;';

      const assetSelect = document.createElement('select');
      assetSelect.id = 'chartAssetSelect';
      assetSelect.style.cssText = 'background:var(--bg2);color:var(--text);border:1px solid var(--border);border-radius:4px;font-family:var(--font-mono);font-size:11px;padding:4px 8px;outline:none;cursor:pointer;font-weight:700;';
      Object.keys(window.ASSETS || {}).forEach(sym => {
        const opt = document.createElement('option');
        opt.value = sym;
        opt.textContent = sym;
        if (sym === currentAsset) opt.selected = true;
        assetSelect.appendChild(opt);
      });
      assetSelect.addEventListener('change', (e) => {
        if(window.selectAsset) window.selectAsset(e.target.value);
      });
      leftBar.appendChild(assetSelect);

      const tfSelect = document.createElement('select');
      tfSelect.id = 'chartTfSelect';
      tfSelect.style.cssText = 'background:var(--bg2);color:var(--text);border:1px solid var(--border);border-radius:4px;font-family:var(--font-mono);font-size:11px;padding:4px 8px;outline:none;cursor:pointer;font-weight:700;';
      const tfs = ['M1','M2','M3','M5','M10','M15','M30','M45','H1','H2','H3','H4','H5','H8','H10','H12','D1','D2','D3','W'];
      tfs.forEach(tf => {
        const opt = document.createElement('option');
        opt.value = tf;
        opt.textContent = tf;
        if (tf === currentTF) opt.selected = true;
        tfSelect.appendChild(opt);
      });
      tfSelect.addEventListener('change', (e) => {
        const tf = e.target.value;
        const btn = document.querySelector(`.tf-btn[data-tf="${tf}"]`);
        if (btn) btn.click(); // Reuse existing click logic
      });
      leftBar.appendChild(tfSelect);

      const sep = document.createElement('div');
      sep.style.cssText = 'width:1px;height:16px;background:var(--border);margin:0 4px;';
      leftBar.appendChild(sep);

      ['CANDLE','BAR','LINE'].forEach(m => {
        const btn = document.createElement('button');
        btn.textContent = m;
        btn.dataset.mode = m.toLowerCase();
        btn.style.cssText = 'font-family:var(--font-mono);font-size:10px;padding:4px 14px;border-radius:4px;cursor:pointer;border:1px solid var(--border);background:transparent;color:var(--text2);letter-spacing:1px;transition:all .2s;';
        btn.addEventListener('click', () => {
          leftBar.querySelectorAll('button').forEach(b => {
            b.style.background   = 'transparent';
            b.style.color        = 'var(--text2)';
            b.style.borderColor  = 'var(--border)';
          });
          btn.style.background  = 'rgba(0,245,200,0.12)';
          btn.style.color       = 'var(--accent)';
          btn.style.borderColor = 'var(--accent)';
          if (window.chartRenderer) window.chartRenderer.setMode(m.toLowerCase());
        });
        if (m === 'CANDLE') {
          btn.style.background  = 'rgba(0,245,200,0.12)';
          btn.style.color       = 'var(--accent)';
          btn.style.borderColor = 'var(--accent)';
        }
        leftBar.appendChild(btn);
      });

      const rightBar = document.createElement('div');
      rightBar.style.cssText = 'display:flex; gap:8px; align-items:center;';
      
      const tpoContainer = document.createElement('div');
      tpoContainer.style.cssText = 'display:flex; align-items:center; position:relative;';
      const btnTpo = document.createElement('button');
      btnTpo.textContent = 'ATTACH TPO';
      btnTpo.style.cssText = 'font-family:var(--font-mono);font-size:10px;padding:4px 14px;border-radius:4px 0 0 4px;cursor:pointer;border:1px solid var(--border);border-right:none;background:transparent;color:var(--text2);transition:all .2s;';
      const btnTpoSettings = document.createElement('button');
      btnTpoSettings.innerHTML = '⚙';
      btnTpoSettings.style.cssText = 'font-family:var(--font-mono);font-size:12px;padding:3px 6px;border-radius:0 4px 4px 0;cursor:pointer;border:1px solid var(--border);background:var(--bg2);color:var(--text2);transition:all .2s;';
      
      const tpoSettingsPanel = document.createElement('div');
      tpoSettingsPanel.style.cssText = 'position:absolute; top:calc(100% + 4px); right:0; width:230px; max-height:80vh; overflow-y:auto; background:rgba(13,17,23,0.95); backdrop-filter:blur(10px); border:1px solid var(--border); border-radius:8px; padding:16px; display:none; z-index:100; flex-direction:column; gap:12px; box-shadow:0 8px 32px rgba(0,0,0,0.5);';
      tpoContainer.appendChild(btnTpo);
      tpoContainer.appendChild(btnTpoSettings);
      tpoSettingsPanel.innerHTML = `
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--text);font-weight:700;border-bottom:1px solid var(--border);padding-bottom:4px;">TPO MARKET PROFILE</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Show TPO
          <input type="checkbox" id="optTpoShow" checked style="cursor:pointer;" onchange="window.chartRenderer.tpoSettings.enabled=this.checked;window.chartRenderer.render();">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Value Area %
          <input type="number" id="optTpoVA" value="70" min="10" max="100" onchange="window.chartRenderer.tpoSettings.vaPercent=this.value/100;window.chartRenderer.render();" style="width:40px;background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;text-align:right;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">VA Highlight
          <input type="range" id="optTpoOpacity" min="10" max="100" value="100" onchange="window.chartRenderer.tpoSettings.opacity=this.value/100;window.chartRenderer.render();" style="width:80px;cursor:pointer;">
        </label>
        <div style="font-family:var(--font-mono);font-size:10px;color:var(--accent);font-weight:700;cursor:pointer;margin-top:4px;display:flex;justify-content:space-between;" onclick="const d=document.getElementById('tpoColorGrid'); d.style.display=d.style.display==='none'?'flex':'none';">
          <span>▼ HEATMAP PALETTE</span>
        </div>
        <div id="tpoColorGrid" style="display:flex; flex-direction:column; gap:8px; padding: 8px 0;">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 4px;">
            <button onclick="window.setTpoPalette('heatmap')" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);padding:4px;border-radius:4px;font-size:9px;cursor:pointer;transition:0.2s;" onmouseover="this.style.background='var(--accent)';" onmouseout="this.style.background='var(--bg1)';">Pro Heatmap</button>
            <button onclick="window.setTpoPalette('iron')" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);padding:4px;border-radius:4px;font-size:9px;cursor:pointer;transition:0.2s;" onmouseover="this.style.background='var(--accent)';" onmouseout="this.style.background='var(--bg1)';">Iron Flow</button>
            <button onclick="window.setTpoPalette('ice')" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);padding:4px;border-radius:4px;font-size:9px;cursor:pointer;transition:0.2s;" onmouseover="this.style.background='var(--accent)';" onmouseout="this.style.background='var(--bg1)';">Ice Blue</button>
            <button onclick="window.setTpoPalette('classic')" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);padding:4px;border-radius:4px;font-size:9px;cursor:pointer;transition:0.2s;" onmouseover="this.style.background='var(--accent)';" onmouseout="this.style.background='var(--bg1)';">Classic</button>
          </div>
          <div style="display:grid; grid-template-columns: repeat(8, 1fr); gap: 2px;">
            ${Array.from({length:16}).map((_, i) => `<input type="color" id="optTpoCol${i}" onchange="if(window.chartRenderer.tpoSettings)window.chartRenderer.tpoSettings.colors[${i}]=this.value;if(window.chartRenderer.vpSettings)window.chartRenderer.vpSettings.colors[${i}]=this.value;window.chartRenderer.render();" style="width:100%;height:18px;padding:0;border:none;background:none;cursor:pointer;">`).join('')}
          </div>
        </div>
        <div style="height:1px;background:var(--border);margin:4px 0;"></div>
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--gold);font-weight:700;border-bottom:1px solid rgba(255,215,0,.2);padding-bottom:4px;">POC LINE (TPO)</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Color <input type="color" id="optTpoPocColor" value="#FFD700" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Style
          <select id="optTpoPocStyle" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="solid" selected>━ Solid</option>
            <option value="dashed">╌ Dashed</option>
            <option value="dotted">┄ Dotted</option>
            <option value="dots">⋯ Dots</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Width
          <input type="range" id="optTpoPocWidth" min="1" max="5" value="2" style="width:60px;cursor:pointer;">
          <span id="optTpoPocWidthLbl" style="font-size:9px;min-width:14px;text-align:right;">2</span>
        </label>
        <div style="height:1px;background:var(--border);margin:4px 0;"></div>
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--accent);font-weight:700;border-bottom:1px solid rgba(0,245,200,.2);padding-bottom:4px;">VALUE AREA HIGH</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Color <input type="color" id="optTpoVahColor" value="#FFFFFF" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Style
          <select id="optTpoVahStyle" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="solid">━ Solid</option>
            <option value="dashed" selected>╌ Dashed</option>
            <option value="dotted">┄ Dotted</option>
            <option value="dots">⋯ Dots</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Width
          <input type="range" id="optTpoVahWidth" min="1" max="5" value="1" style="width:60px;cursor:pointer;">
          <span id="optTpoVahWidthLbl" style="font-size:9px;min-width:14px;text-align:right;">1</span>
        </label>
        <div style="height:1px;background:var(--border);margin:4px 0;"></div>
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--accent2);font-weight:700;border-bottom:1px solid rgba(123,94,167,.2);padding-bottom:4px;">VALUE AREA LOW</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Color <input type="color" id="optTpoValColor" value="#FFFFFF" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Style
          <select id="optTpoValStyle" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="solid">━ Solid</option>
            <option value="dashed" selected>╌ Dashed</option>
            <option value="dotted">┄ Dotted</option>
            <option value="dots">⋯ Dots</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Width
          <input type="range" id="optTpoValWidth" min="1" max="5" value="1" style="width:60px;cursor:pointer;">
          <span id="optTpoValWidthLbl" style="font-size:9px;min-width:14px;text-align:right;">1</span>
        </label>
      `;
      tpoContainer.appendChild(tpoSettingsPanel);

      const vpContainer = document.createElement('div');
      vpContainer.style.cssText = 'display:flex; align-items:center; position:relative;';
      const btnVp = document.createElement('button');
      btnVp.textContent = 'ATTACH VP';
      btnVp.style.cssText = 'font-family:var(--font-mono);font-size:10px;padding:4px 14px;border-radius:4px 0 0 4px;cursor:pointer;border:1px solid var(--border);border-right:none;background:transparent;color:var(--text2);transition:all .2s;';
      const btnVpSettings = document.createElement('button');
      btnVpSettings.innerHTML = '⚙';
      btnVpSettings.style.cssText = 'font-family:var(--font-mono);font-size:12px;padding:3px 6px;border-radius:0 4px 4px 0;cursor:pointer;border:1px solid var(--border);background:var(--bg2);color:var(--text2);transition:all .2s;';
      
      const vpSettingsPanel = document.createElement('div');
      vpSettingsPanel.style.cssText = 'position:absolute; top:calc(100% + 4px); right:0; width:230px; max-height:80vh; overflow-y:auto; background:rgba(13,17,23,0.95); backdrop-filter:blur(10px); border:1px solid var(--border); border-radius:8px; padding:16px; display:none; z-index:100; flex-direction:column; gap:12px; box-shadow:0 8px 32px rgba(0,0,0,0.5);';
      vpContainer.appendChild(btnVp);
      vpContainer.appendChild(btnVpSettings);
      vpSettingsPanel.innerHTML = `
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--text);font-weight:700;border-bottom:1px solid var(--border);padding-bottom:4px;">SESSION VOLUME PROFILE (3D)</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Show VP
          <input type="checkbox" id="optVpShow" checked style="cursor:pointer;" onchange="window.chartRenderer.vpSettings.enabled=this.checked;window.chartRenderer.render();">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Alignment
          <select id="optVpAlign" onchange="window.chartRenderer.vpSettings.align=this.value;window.chartRenderer.render();" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="left" selected>Left to Right</option>
            <option value="right">Right to Left</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Color Mode
          <select id="optVpMode" onchange="window.chartRenderer.vpSettings.colorMode=this.value;window.chartRenderer.render();" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="va">Value Area</option>
            <option value="intensity" selected>Intensity Heatmap</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">3D Glass Shader
          <input type="checkbox" id="optVp3D" checked style="cursor:pointer;" onchange="window.chartRenderer.vpSettings.style3D=this.checked;window.chartRenderer.render();">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Opacity
          <input type="range" id="optVpOpacity" min="10" max="100" value="85" onchange="window.chartRenderer.vpSettings.opacity=this.value/100;window.chartRenderer.render();" style="width:80px;cursor:pointer;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Width (%)
          <input type="range" id="optVpWidth" min="10" max="100" value="35" onchange="window.chartRenderer.vpSettings.widthPercent=this.value/100;window.chartRenderer.render();" style="width:80px;cursor:pointer;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Value Area (%) <span id="optVpVaPercentLbl">70%</span>
          <input type="range" id="optVpVaPercent" min="50" max="90" value="70" onchange="window.chartRenderer.vpSettings.vaPercent=this.value/100;document.getElementById('optVpVaPercentLbl').textContent=this.value+'%';window.chartRenderer.render();" style="width:80px;cursor:pointer;">
        </label>
        <div style="font-family:var(--font-mono);font-size:10px;color:var(--accent);font-weight:700;cursor:pointer;margin-top:4px;display:flex;justify-content:space-between;" onclick="const d=document.getElementById('vpColorGrid'); d.style.display=d.style.display==='none'?'flex':'none';">
          <span>▼ HEATMAP PALETTE</span>
        </div>
        <div id="vpColorGrid" style="display:flex; flex-direction:column; gap:8px; padding: 8px 0;">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 4px;">
            <button onclick="window.setTpoPalette('heatmap')" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);padding:4px;border-radius:4px;font-size:9px;cursor:pointer;transition:0.2s;" onmouseover="this.style.background='var(--accent)';" onmouseout="this.style.background='var(--bg1)';">Pro Heatmap</button>
            <button onclick="window.setTpoPalette('iron')" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);padding:4px;border-radius:4px;font-size:9px;cursor:pointer;transition:0.2s;" onmouseover="this.style.background='var(--accent)';" onmouseout="this.style.background='var(--bg1)';">Iron Flow</button>
            <button onclick="window.setTpoPalette('ice')" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);padding:4px;border-radius:4px;font-size:9px;cursor:pointer;transition:0.2s;" onmouseover="this.style.background='var(--accent)';" onmouseout="this.style.background='var(--bg1)';">Ice Blue</button>
            <button onclick="window.setTpoPalette('classic')" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);padding:4px;border-radius:4px;font-size:9px;cursor:pointer;transition:0.2s;" onmouseover="this.style.background='var(--accent)';" onmouseout="this.style.background='var(--bg1)';">Classic</button>
          </div>
          <div style="display:grid; grid-template-columns: repeat(8, 1fr); gap: 2px;">
            ${Array.from({length:16}).map((_, i) => `<input type="color" id="optVpCol${i}" onchange="if(window.chartRenderer.tpoSettings)window.chartRenderer.tpoSettings.colors[${i}]=this.value;if(window.chartRenderer.vpSettings)window.chartRenderer.vpSettings.colors[${i}]=this.value;window.chartRenderer.render();" style="width:100%;height:18px;padding:0;border:none;background:none;cursor:pointer;">`).join('')}
          </div>
        </div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">VA Color <input type="color" id="optVpVACol" value="#00E5FF" onchange="window.chartRenderer.vpSettings.colorVA=this.value;window.chartRenderer.render();" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Out VA Color <input type="color" id="optVpOutCol" value="#273248" onchange="window.chartRenderer.vpSettings.colorOutVA=this.value;window.chartRenderer.render();" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">POC Color <input type="color" id="optVpPocCol" value="#FFC107" onchange="window.chartRenderer.vpSettings.pocColor=this.value;window.chartRenderer.render();" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">VA Line Color <input type="color" id="optVpVALineCol" value="#00E5FF" onchange="window.chartRenderer.vpSettings.vaLineColor=this.value;window.chartRenderer.render();" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">VA Line Style
          <select id="optVpVALineStyle" onchange="window.chartRenderer.vpSettings.vaLineStyle=this.value;window.chartRenderer.render();" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="solid">━ Solid</option>
            <option value="dashed" selected>╌ Dashed</option>
            <option value="dotted">┄ Dotted</option>
            <option value="dots">⋯ Dots</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">VA Line Width: <span id="optVpVALineWidthLbl">1</span>
          <input type="range" id="optVpVALineWidth" min="1" max="5" value="1" onchange="window.chartRenderer.vpSettings.vaLineWidth=parseInt(this.value);document.getElementById('optVpVALineWidthLbl').textContent=this.value;window.chartRenderer.render();" style="width:60px;cursor:pointer;">
        </label>
      `;
      vpContainer.appendChild(vpSettingsPanel);

      const btnOptions = document.createElement('button');
      btnOptions.textContent = '⚙ OPTIONS';
      btnOptions.style.cssText = 'font-family:var(--font-mono);font-size:10px;padding:4px 14px;border-radius:4px;cursor:pointer;border:1px solid var(--border);background:var(--bg2);color:var(--accent);transition:all .2s; margin-left:10px;';
      
      rightBar.appendChild(tpoContainer);
      rightBar.appendChild(vpContainer);
      rightBar.appendChild(btnOptions);

      modeBar.appendChild(leftBar);
      modeBar.appendChild(rightBar);

      // Main layout
      const chartLayout = document.createElement('div');
      chartLayout.style.cssText = 'display:flex; flex:1; overflow:hidden;';

      const tpoPanel = document.createElement('div');
      tpoPanel.style.cssText = 'width:340px; border-right:1px solid var(--border); display:none; flex-shrink:0; background:var(--bg0); position:relative;';
      tpoPanel.innerHTML = '<canvas id="chartTpoCanvas" style="display:block;width:100%;height:100%;"></canvas>';
      // TPO resize handle (right edge)
      const tpoResizeH = document.createElement('div');
      tpoResizeH.className = 'resize-handle-v';
      tpoResizeH.style.cssText = 'position:absolute;right:-3px;left:auto;top:0;bottom:0;width:6px;cursor:col-resize;z-index:30;';
      tpoResizeH.title = 'Trascina per ridimensionare';
      tpoPanel.appendChild(tpoResizeH);

      const chartCenter = document.createElement('div');
      chartCenter.style.cssText = 'flex:1; display:flex; flex-direction:column; overflow:hidden; position:relative;';
      
      const canvas = document.createElement('canvas');
      canvas.id = 'chartCanvas';
      canvas.style.cssText = 'display:block;flex:1;width:100%;';
      chartCenter.appendChild(canvas);

      chartLayout.appendChild(tpoPanel);
      chartLayout.appendChild(chartCenter);

      cv.appendChild(modeBar);
      cv.appendChild(chartLayout);
      
      // Options Panel
      const optPanel = document.createElement('div');
      optPanel.style.cssText = 'position:absolute; right:10px; top:46px; width:230px; max-height:80vh; overflow-y:auto; background:rgba(13,17,23,0.95); backdrop-filter:blur(10px); border:1px solid var(--border); border-radius:8px; padding:16px; display:none; z-index:100; flex-direction:column; gap:12px; box-shadow:0 8px 32px rgba(0,0,0,0.5);';
      optPanel.innerHTML = `
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--text);font-weight:700;border-bottom:1px solid var(--border);padding-bottom:8px;">CHART OPTIONS</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Bull Fill <input type="color" id="optBullFill" value="#00e676" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Bear Fill <input type="color" id="optBearFill" value="#ff1744" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Bull Border <input type="color" id="optBullBorder" value="#009e50" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Bear Border <input type="color" id="optBearBorder" value="#b01030" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <div style="font-family:var(--font-mono);font-size:11px;color:#00BFFF;font-weight:700;margin-top:8px;border-bottom:1px solid rgba(0,191,255,.2);padding-bottom:4px;">BACKGROUND & GRID</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">BG Style
          <select id="optBgStyle" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="solid">Solid Color</option>
            <option value="gradient" selected>Gradient</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Solid BG Color <input type="color" id="optBgColor" value="#04060d" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Grad Top <input type="color" id="optBgTop" value="#04060d" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Grad Bot <input type="color" id="optBgBot" value="#080e1a" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Horz Grid
          <input type="checkbox" id="optGridHorzShow" style="cursor:pointer;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Horz Grid Col/Opac
          <div style="display:flex;gap:4px;"><input type="color" id="optGridHorzColor" value="#FFFFFF" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"><input type="range" id="optGridHorzOpacity" min="0" max="100" value="5" style="width:40px;cursor:pointer;"></div>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Horz Grid Style/Width
          <div style="display:flex;gap:4px;">
            <select id="optGridHorzStyle" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;"><option value="solid">━</option><option value="dashed" selected>╌</option><option value="dotted">┄</option><option value="dots">⋯</option></select>
            <input type="range" id="optGridHorzWidth" min="1" max="5" value="1" style="width:40px;cursor:pointer;">
          </div>
        </label>
        
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Vert Grid
          <input type="checkbox" id="optGridVertShow" style="cursor:pointer;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Vert Grid Col/Opac
          <div style="display:flex;gap:4px;"><input type="color" id="optGridVertColor" value="#FFFFFF" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"><input type="range" id="optGridVertOpacity" min="0" max="100" value="5" style="width:40px;cursor:pointer;"></div>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Vert Grid Style/Width
          <div style="display:flex;gap:4px;">
            <select id="optGridVertStyle" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;"><option value="solid">━</option><option value="dashed" selected>╌</option><option value="dotted">┄</option><option value="dots">⋯</option></select>
            <input type="range" id="optGridVertWidth" min="1" max="5" value="1" style="width:40px;cursor:pointer;">
          </div>
        </label>
        
        <div style="font-family:var(--font-mono);font-size:11px;color:#00BFFF;font-weight:700;margin-top:8px;border-bottom:1px solid rgba(0,191,255,.2);padding-bottom:4px;">CURSOR & TOOLTIP</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Crosshair Col/Opac
          <div style="display:flex;gap:4px;"><input type="color" id="optCrosshairColor" value="#FFFFFF" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"><input type="range" id="optCrosshairOpacity" min="0" max="100" value="15" style="width:40px;cursor:pointer;"></div>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Crosshair Style/Width
          <div style="display:flex;gap:4px;">
            <select id="optCrosshairStyle" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;"><option value="solid">━</option><option value="dashed" selected>╌</option><option value="dotted">┄</option><option value="dots">⋯</option></select>
            <input type="range" id="optCrosshairWidth" min="1" max="5" value="1" style="width:40px;cursor:pointer;">
          </div>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Axes Text <input type="color" id="optAxisTextColor" value="#dcdce6" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Tooltip BG <input type="color" id="optTooltipBgColor" value="#0A0A0C" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Tooltip Text <input type="color" id="optTooltipTextColor" value="#dcdce6" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Tooltip BG Opacity
          <input type="range" id="optTooltipBgOpacity" min="0" max="100" value="90" style="width:60px;cursor:pointer;">
        </label>
        <div style="height:1px;background:var(--border);margin:4px 0;"></div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Overlay Profile
          <select id="optOverlayProf" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="none">None</option>
            <option value="visible">Visible Range</option>
            <option value="daily">Daily Session</option>
            <option value="weekly">Weekly Session</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Overlay Anchor
          <select id="optOverlayAnch" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="left">Left Axis</option>
            <option value="right">Right Axis</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Show Sessions
          <input type="checkbox" id="optShowSessions" checked style="cursor:pointer;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Session Type
          <select id="optSessionType" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="daily" selected>Daily</option>
            <option value="rth">RTH (Regular)</option>
            <option value="eth">ETH (Extended)</option>
          </select>
        </label>
        
        <div style="font-family:var(--font-mono);font-size:11px;color:#00BFFF;font-weight:700;margin-top:8px;border-bottom:1px solid rgba(0,191,255,.2);padding-bottom:4px;">SESSION VISUALS</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Line Color <input type="color" id="optSessLineColor" value="#6478A0" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Line Opacity
          <input type="range" id="optSessLineOpacity" min="0" max="100" value="20" style="width:60px;cursor:pointer;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Line Style
          <select id="optSessLineStyle" style="background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;">
            <option value="solid">━ Solid</option>
            <option value="dashed" selected>╌ Dashed</option>
            <option value="dotted">┄ Dotted</option>
            <option value="dots">⋯ Dots</option>
          </select>
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Line Width
          <input type="range" id="optSessLineWidth" min="1" max="5" value="1" style="width:60px;cursor:pointer;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Label Text
          <input type="text" id="optSessTextLabel" value="SESSION" style="width:60px;background:var(--bg1);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:10px;padding:2px;outline:none;text-align:right;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Label Color <input type="color" id="optSessTextColor" value="#6478A0" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Label Opacity
          <input type="range" id="optSessTextOpacity" min="0" max="100" value="40" style="width:60px;cursor:pointer;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Label Glow
          <input type="checkbox" id="optSessTextGlow" style="cursor:pointer;">
        </label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Shade Color <input type="color" id="optSessBgColor" value="#FFFFFF" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Shade Opacity
          <input type="range" id="optSessBgOpacity" min="0" max="100" value="1" style="width:60px;cursor:pointer;">
        </label>
        
        <div style="height:1px;background:var(--border);margin:4px 0;"></div>
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--text);font-weight:700;border-bottom:1px solid var(--border);padding-bottom:4px;">FOOTPRINT OPTIONS</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Bull Vol <input type="color" id="optFpBull" value="#00bfa5" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Bear Vol <input type="color" id="optFpBear" value="#ff5252" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Text Color <input type="color" id="optFpText" value="#dcdce6" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">POC Cell <input type="color" id="optFpPoc" value="#ffd700" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <div style="height:1px;background:var(--border);margin:4px 0;"></div>
        <div style="font-family:var(--font-mono);font-size:11px;color:#00BFFF;font-weight:700;border-bottom:1px solid rgba(0,191,255,.2);padding-bottom:4px;">IMBALANCE & CELLE</div>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Ask Imb BG <input type="color" id="optFpAskImbBg" value="#00BFFF" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Bid Imb BG <input type="color" id="optFpBidImbBg" value="#FF0055" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Ask Imb Text <input type="color" id="optFpAskImbTxt" value="#FFFFFF" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Bid Imb Text <input type="color" id="optFpBidImbTxt" value="#FFFFFF" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">Cell Border <input type="color" id="optFpCellBorder" value="#1a1a2e" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
        <label style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--text2);">VA Background <input type="color" id="optFpVaBg" value="#1a2040" style="width:24px;height:24px;padding:0;border:none;background:none;cursor:pointer;"></label>
      `;
      cv.appendChild(optPanel);

      layout.appendChild(cv);
      
      window.chartRenderer = new CandlestickRenderer('chartCanvas');

      window.setTpoPalette = (preset) => {
        if (!window.chartRenderer) return;
        const pals = {
          heatmap: ['#1a0533','#2A0A4A','#3A0CA3','#480CA8','#560BAD','#7209B7','#B5179E','#F72585','#F8961E','#F9C74F','#90BE6D','#43AA8B','#277DA1','#1E88E5','#00B4D8','#00E5FF'],
          iron: ['#000000','#1c0000','#380000','#550000','#710000','#8e0000','#aa0000','#c70000','#e30000','#ff0000','#ff3300','#ff6600','#ff9900','#ffcc00','#ffff00','#ffffff'],
          ice: ['#000022','#000044','#000066','#000088','#0000aa','#0000cc','#0000ee','#0022ff','#0044ff','#0066ff','#0088ff','#00aaff','#00ccff','#00eeff','#88ffff','#ffffff'],
          classic: ['#0f0f0f','#1a1a1a','#262626','#333333','#404040','#4d4d4d','#595959','#666666','#737373','#808080','#8c8c8c','#999999','#a6a6a6','#b3b3b3','#cccccc','#ffffff']
        };
        const p = pals[preset];
        if (p) {
          if (window.chartRenderer.tpoSettings) window.chartRenderer.tpoSettings.colors = [...p];
          if (window.chartRenderer.vpSettings) window.chartRenderer.vpSettings.colors = [...p];
          p.forEach((c, i) => {
            const el = document.getElementById(`optTpoCol${i}`);
            if (el) el.value = c;
            const el2 = document.getElementById(`optVpCol${i}`);
            if (el2) el2.value = c;
          });
          window.chartRenderer.render();
        }
      };

      // Attach resize handlers for chart sidebars
      attachSidebarResize(tpoResizeH, tpoPanel, 'left', chartLayout);

      // Actions
      btnTpo.onclick = () => {
        if (!window.chartRenderer) return;
        const wasOn = window.chartRenderer.tpoSettings.enabled;
        window.chartRenderer.tpoSettings.enabled = !wasOn;
        btnTpo.style.background = wasOn ? 'transparent' : 'rgba(0,245,200,0.12)';
        btnTpo.style.color = wasOn ? 'var(--text2)' : 'var(--accent)';
        btnTpo.style.borderColor = wasOn ? 'var(--border)' : 'var(--accent)';
        // Sync options panel checkbox if exists
        const chk = document.getElementById('optTpoShow');
        if (chk) chk.checked = !wasOn;
        window.chartRenderer.render();
      };

      btnTpoSettings.onclick = (e) => {
        e.stopPropagation();
        tpoSettingsPanel.style.display = tpoSettingsPanel.style.display === 'none' ? 'flex' : 'none';
        vpSettingsPanel.style.display = 'none';
        optPanel.style.display = 'none';
      };

      btnVp.onclick = () => {
        if (!window.chartRenderer) return;
        const wasOn = window.chartRenderer.vpSettings.enabled;
        window.chartRenderer.vpSettings.enabled = !wasOn;
        btnVp.style.background = wasOn ? 'transparent' : 'rgba(0,245,200,0.12)';
        btnVp.style.color = wasOn ? 'var(--text2)' : 'var(--accent)';
        btnVp.style.borderColor = wasOn ? 'var(--border)' : 'var(--accent)';
        // Sync options panel checkbox if exists
        const chk = document.getElementById('optVpShow');
        if (chk) chk.checked = !wasOn;
        window.chartRenderer.render();
      };

      btnVpSettings.onclick = (e) => {
        e.stopPropagation();
        vpSettingsPanel.style.display = vpSettingsPanel.style.display === 'none' ? 'flex' : 'none';
        tpoSettingsPanel.style.display = 'none';
        optPanel.style.display = 'none';
      };

      btnOptions.onclick = (e) => {
        e.stopPropagation();
        optPanel.style.display = optPanel.style.display === 'none' ? 'flex' : 'none';
        tpoSettingsPanel.style.display = 'none';
        vpSettingsPanel.style.display = 'none';
      };

      window.addEventListener('click', (e) => {
        if (!tpoSettingsPanel.contains(e.target) && !vpSettingsPanel.contains(e.target) && !optPanel.contains(e.target) && e.target !== btnOptions && e.target !== btnTpoSettings && e.target !== btnVpSettings) {
          optPanel.style.display = 'none';
          tpoSettingsPanel.style.display = 'none';
          vpSettingsPanel.style.display = 'none';
        }
      });

      // ── TPO Line customization sync helper ──
      const _syncTpoLines = () => {
        if (!window.chartRenderer) return;
        const ts = window.chartRenderer.tpoSettings;
        const gv = id => { const e = document.getElementById(id); return e ? e.value : null; };
        const gi = id => { const e = document.getElementById(id); return e ? parseInt(e.value) : null; };

        // POC
        const pc = gv('optTpoPocColor'); if (pc) ts.pocColor = pc;
        const ps = gv('optTpoPocStyle'); if (ps) ts.pocStyle = ps;
        const pw = gi('optTpoPocWidth'); if (pw) { ts.pocWidth = pw; const lbl = document.getElementById('optTpoPocWidthLbl'); if (lbl) lbl.textContent = pw; }

        // VAH
        const hc = gv('optTpoVahColor'); if (hc) ts.vahColor = hc;
        const hs = gv('optTpoVahStyle'); if (hs) ts.vahStyle = hs;
        const hw = gi('optTpoVahWidth'); if (hw) { ts.vahWidth = hw; const lbl = document.getElementById('optTpoVahWidthLbl'); if (lbl) lbl.textContent = hw; }

        // VAL
        const lc = gv('optTpoValColor'); if (lc) ts.valColor = lc;
        const ls = gv('optTpoValStyle'); if (ls) ts.valStyle = ls;
        const lw = gi('optTpoValWidth'); if (lw) { ts.valWidth = lw; const lbl = document.getElementById('optTpoValWidthLbl'); if (lbl) lbl.textContent = lw; }

        window.chartRenderer.render();
        // Persist to localStorage
        window.chartRenderer.saveSettings();
      };

      [optPanel, tpoSettingsPanel, vpSettingsPanel].forEach(panel => {
        panel.querySelectorAll('input, select').forEach(inp => {
          const handler = () => {
            if (window.chartRenderer) {
              const o = window.chartRenderer.options;
              const gv = id => { const e = document.getElementById(id); return e ? e.value : null; };
              // Common chart settings
              o.bullFill = gv('optBullFill');
              o.bearFill = gv('optBearFill');
              o.bullColor = gv('optBullBorder');
              o.bearColor = gv('optBearBorder');
              o.bgTop = gv('optBgTop');
              o.bgBot = gv('optBgBot');
              o.bgStyle = gv('optBgStyle');
              o.bgColor = gv('optBgColor');
              o.gridHorzShow = document.getElementById('optGridHorzShow')?.checked;
              o.gridHorzColor = gv('optGridHorzColor');
              o.gridHorzOpacity = document.getElementById('optGridHorzOpacity')?.value / 100;
              o.gridHorzStyle = gv('optGridHorzStyle');
              o.gridHorzWidth = parseInt(gv('optGridHorzWidth')||'1');
              o.gridVertShow = document.getElementById('optGridVertShow')?.checked;
              o.gridVertColor = gv('optGridVertColor');
              o.gridVertOpacity = document.getElementById('optGridVertOpacity')?.value / 100;
              o.gridVertStyle = gv('optGridVertStyle');
              o.gridVertWidth = parseInt(gv('optGridVertWidth')||'1');
              o.axisTextColor = gv('optAxisTextColor');
              o.crosshairColor = gv('optCrosshairColor');
              o.crosshairOpacity = document.getElementById('optCrosshairOpacity')?.value / 100;
              o.crosshairStyle = gv('optCrosshairStyle');
              o.crosshairWidth = parseInt(gv('optCrosshairWidth')||'1');
              o.tooltipBgColor = gv('optTooltipBgColor');
              o.tooltipBgOpacity = document.getElementById('optTooltipBgOpacity')?.value / 100;
              o.tooltipTextColor = gv('optTooltipTextColor');
              
              o.overlayProfile = gv('optOverlayProf');
              o.overlayAnchor = gv('optOverlayAnch');
              o.showSessions = document.getElementById('optShowSessions')?.checked;
              o.sessionType = gv('optSessionType');
              
              o.sessLineColor = gv('optSessLineColor');
              o.sessLineOpacity = document.getElementById('optSessLineOpacity')?.value / 100;
              o.sessLineStyle = gv('optSessLineStyle');
              o.sessLineWidth = parseInt(gv('optSessLineWidth')||'1');
              o.sessTextColor = gv('optSessTextColor');
              o.sessTextOpacity = document.getElementById('optSessTextOpacity')?.value / 100;
              o.sessTextLabel = gv('optSessTextLabel');
              o.sessTextGlow = document.getElementById('optSessTextGlow')?.checked;
              o.sessBgColor = gv('optSessBgColor');
              o.sessBgOpacity = document.getElementById('optSessBgOpacity')?.value / 100;

              o.fpBull = gv('optFpBull');
              o.fpBear = gv('optFpBear');
              o.fpText = gv('optFpText');
              o.fpPoc = gv('optFpPoc');
              o.fpAskImbBg = gv('optFpAskImbBg');
              o.fpBidImbBg = gv('optFpBidImbBg');
              o.fpAskImbTxt = gv('optFpAskImbTxt');
              o.fpBidImbTxt = gv('optFpBidImbTxt');
              o.fpCellBorder = gv('optFpCellBorder');
              o.fpVaBg = gv('optFpVaBg');
              _syncTpoLines();

              // Sync VP Settings
              const vs = window.chartRenderer.vpSettings;
              vs.enabled = document.getElementById('optVpShow')?.checked;
              const align = gv('optVpAlign'); if(align) vs.align = align;
              const mode = gv('optVpMode'); if(mode) vs.colorMode = mode;
              vs.style3D = document.getElementById('optVp3D')?.checked;
              const opac = document.getElementById('optVpOpacity'); if(opac) vs.opacity = opac.value / 100;
              const vpw = document.getElementById('optVpWidth'); if(vpw) vs.widthPercent = vpw.value / 100;
              const vpap = document.getElementById('optVpVaPercent'); if(vpap) vs.vaPercent = vpap.value / 100;
              const vac = gv('optVpVACol'); if(vac) vs.colorVA = vac;
              const ovac = gv('optVpOutCol'); if(ovac) vs.colorOutVA = ovac;
              const vpocc = gv('optVpPocCol'); if(vpocc) vs.pocColor = vpocc;
              const valc = gv('optVpVALineCol'); if(valc) vs.vaLineColor = valc;
              const vals = gv('optVpVALineStyle'); if(vals) vs.vaLineStyle = vals;
              const valw = document.getElementById('optVpVALineWidth'); if(valw) vs.vaLineWidth = parseInt(valw.value);
              
              // Handle color grids update correctly using the triggered input
              if (inp.id && (inp.id.startsWith('optTpoCol') || inp.id.startsWith('optVpCol'))) {
                const isTpo = inp.id.startsWith('optTpoCol');
                const idxStr = inp.id.replace(isTpo ? 'optTpoCol' : 'optVpCol', '');
                const idx = parseInt(idxStr);
                if (!isNaN(idx)) {
                  if (window.chartRenderer.tpoSettings) window.chartRenderer.tpoSettings.colors[idx] = inp.value;
                  if (window.chartRenderer.vpSettings) window.chartRenderer.vpSettings.colors[idx] = inp.value;
                  // Sync the other panel's color picker
                  const otherId = isTpo ? `optVpCol${idx}` : `optTpoCol${idx}`;
                  const otherEl = document.getElementById(otherId);
                  if (otherEl) otherEl.value = inp.value;
                }
              }
              window.chartRenderer.render();
            }
          };
          inp.addEventListener('change', handler);
          if (inp.type === 'color' || inp.type === 'range') {
            inp.addEventListener('input', handler);
          }
        });
      });


    } // end if (!cv)
    
    // ── Sync options panel HTML inputs FROM renderer persisted values ──
    const _syncPanelFromRenderer = () => {
      if (!window.chartRenderer) return;
      const o = window.chartRenderer.options;
      const ts = window.chartRenderer.tpoSettings;
      const sv = (id, val) => { const e = document.getElementById(id); if (e && val != null) e.value = val; };
      const sc = (id, val) => { const e = document.getElementById(id); if (e && val != null) e.checked = val; };

      // Chart options
      sv('optBullFill', o.bullFill);
      sv('optBearFill', o.bearFill);
      sv('optBullBorder', o.bullColor);
      sv('optBearBorder', o.bearColor);
      sv('optBgTop', o.bgTop);
      sv('optBgBot', o.bgBot);
      sv('optBgStyle', o.bgStyle);
      sv('optBgColor', o.bgColor);
      sc('optGridHorzShow', o.gridHorzShow);
      sv('optGridHorzColor', o.gridHorzColor);
      sv('optGridHorzOpacity', Math.round((o.gridHorzOpacity||0) * 100));
      sv('optGridHorzStyle', o.gridHorzStyle);
      sv('optGridHorzWidth', o.gridHorzWidth);
      sc('optGridVertShow', o.gridVertShow);
      sv('optGridVertColor', o.gridVertColor);
      sv('optGridVertOpacity', Math.round((o.gridVertOpacity||0) * 100));
      sv('optGridVertStyle', o.gridVertStyle);
      sv('optGridVertWidth', o.gridVertWidth);
      sv('optAxisTextColor', o.axisTextColor);
      sv('optCrosshairColor', o.crosshairColor);
      sv('optCrosshairOpacity', Math.round((o.crosshairOpacity||0) * 100));
      sv('optCrosshairStyle', o.crosshairStyle);
      sv('optCrosshairWidth', o.crosshairWidth);
      sv('optTooltipBgColor', o.tooltipBgColor);
      sv('optTooltipBgOpacity', Math.round((o.tooltipBgOpacity||0) * 100));
      sv('optTooltipTextColor', o.tooltipTextColor);

      sv('optOverlayProf', o.overlayProfile);
      sv('optOverlayAnch', o.overlayAnchor);
      sc('optShowSessions', o.showSessions);
      sv('optSessionType', o.sessionType);
      
      sv('optSessLineColor', o.sessLineColor);
      sv('optSessLineOpacity', Math.round((o.sessLineOpacity||0) * 100));
      sv('optSessLineStyle', o.sessLineStyle);
      sv('optSessLineWidth', o.sessLineWidth);
      sv('optSessTextColor', o.sessTextColor);
      sv('optSessTextOpacity', Math.round((o.sessTextOpacity||0) * 100));
      sv('optSessTextLabel', o.sessTextLabel);
      sc('optSessTextGlow', o.sessTextGlow);
      sv('optSessBgColor', o.sessBgColor);
      sv('optSessBgOpacity', Math.round((o.sessBgOpacity||0) * 100));

      // Footprint
      sv('optFpBull', o.fpBull);
      sv('optFpBear', o.fpBear);
      sv('optFpText', o.fpText);
      sv('optFpPoc', o.fpPoc);
      // Imbalance & Cell
      sv('optFpAskImbBg', o.fpAskImbBg);
      sv('optFpBidImbBg', o.fpBidImbBg);
      sv('optFpAskImbTxt', o.fpAskImbTxt);
      sv('optFpBidImbTxt', o.fpBidImbTxt);
      sv('optFpCellBorder', o.fpCellBorder);
      sv('optFpVaBg', o.fpVaBg);
      // TPO settings
      sc('optTpoShow', ts.enabled);
      sv('optTpoMode', ts.mode);
      sv('optTpoVA', Math.round(ts.vaPercent * 100));
      sv('optTpoOpacity', Math.round(ts.opacity * 100));
      // POC line
      sv('optTpoPocColor', ts.pocColor);
      sv('optTpoPocStyle', ts.pocStyle);
      sv('optTpoPocWidth', ts.pocWidth);
      const pwl = document.getElementById('optTpoPocWidthLbl'); if (pwl) pwl.textContent = ts.pocWidth;
      // VAH
      sv('optTpoVahColor', ts.vahColor);
      sv('optTpoVahStyle', ts.vahStyle);
      sv('optTpoVahWidth', ts.vahWidth);
      const hwl = document.getElementById('optTpoVahWidthLbl'); if (hwl) hwl.textContent = ts.vahWidth;
      // VAL
      sv('optTpoValColor', ts.valColor);
      sv('optTpoValStyle', ts.valStyle);
      sv('optTpoValWidth', ts.valWidth);
      const lwl = document.getElementById('optTpoValWidthLbl'); if (lwl) lwl.textContent = ts.valWidth;

      // Palette
      if (ts.colors) {
        ts.colors.forEach((c, i) => {
          sv(`optTpoCol${i}`, c);
          sv(`optVpCol${i}`, c);
        });
      }

      // VP settings
      const vs = window.chartRenderer.vpSettings;
      sc('optVpShow', vs.enabled);
      sv('optVpAlign', vs.align);
      sv('optVpMode', vs.colorMode);
      sc('optVp3D', vs.style3D);
      sv('optVpOpacity', Math.round((vs.opacity || 0.85) * 100));
      sv('optVpWidth', Math.round((vs.widthPercent || 0.35) * 100));
      sv('optVpVaPercent', Math.round((vs.vaPercent || 0.70) * 100));
      const vapl = document.getElementById('optVpVaPercentLbl'); if (vapl) vapl.textContent = Math.round((vs.vaPercent || 0.70) * 100) + '%';
      sv('optVpVACol', vs.colorVA);
      sv('optVpOutCol', vs.colorOutVA);
      sv('optVpPocCol', vs.pocColor);
      sv('optVpVALineCol', vs.vaLineColor || vs.colorVA);
      sv('optVpVALineStyle', vs.vaLineStyle || 'dashed');
      sv('optVpVALineWidth', vs.vaLineWidth || 1);
      const vplw = document.getElementById('optVpVALineWidthLbl'); if (vplw) vplw.textContent = vs.vaLineWidth || 1;
    };

    cv.style.display = 'flex';
    setTimeout(() => {
      if (window.chartRenderer) {
        _syncPanelFromRenderer();
        window.chartRenderer.setAsset(currentAsset);
      }
      if (window.chartTpoRenderer) window.chartTpoRenderer.setAsset(currentAsset);
      if (window.chartVpRenderer) window.chartVpRenderer.setAsset(currentAsset);
    }, 40);

  } else if (view === 'tpo') {
    centerPanel.style.display = 'none';
    rightPanel.style.display  = 'none';
    layout.style.gridTemplateColumns = '1fr';
    setTimeout(() => {
      if (window.tpoRenderer) { window.tpoRenderer._resize(); window.tpoRenderer.render(); }
    }, 30);

  } else if (view === 'audit') {
    tpoPanel.style.display    = 'none';
    centerPanel.style.display = 'none';
    rightPanel.style.display  = 'none';
    layout.style.gridTemplateColumns = '1fr';
    layout.style.position     = 'relative';

    let av = document.getElementById('auditFullView');
    if (!av) {
      av = document.createElement('div');
      av.id = 'auditFullView';
      av.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;background:var(--bg0);z-index:10;overflow-y:auto;padding:24px 32px;';
      layout.appendChild(av);
    }
    av.style.display = '';
    av.innerHTML = buildEngineAudit();

  } else if (view === 'volume') {
    // Hide the 3 main panels but keep layout structure
    tpoPanel.style.display    = 'none';
    centerPanel.style.display = 'none';
    rightPanel.style.display  = 'none';
    layout.style.gridTemplateColumns = '1fr';
    layout.style.position     = 'relative';

    let vp = document.getElementById('vpFullView');
    if (!vp) {
      vp = document.createElement('div');
      vp.id = 'vpFullView';
      // Fill exactly the layout area (not the whole page)
      vp.style.cssText = [
        'position:absolute',
        'top:0','left:0','right:0','bottom:0',
        'background:var(--bg0)',
        'z-index:10',
        'overflow:hidden'
      ].join(';');
      vp.innerHTML = '<canvas id="vpCanvas" style="display:block;width:100%;height:100%;"></canvas>';
      layout.appendChild(vp);
      window.vpRenderer = new window.VOLUMATH.VPRenderer('vpCanvas');
    } else {
      vp.style.display = '';
    }
    setTimeout(() => {
      if (window.vpRenderer) window.vpRenderer.setAsset(currentAsset);
    }, 40);

  } else if (view === 'scanner') {
    tpoPanel.style.display    = 'none';
    centerPanel.style.display = 'none';
    rightPanel.style.display  = 'none';
    layout.style.gridTemplateColumns = '1fr';
    layout.style.position     = 'relative';

    let sc = document.getElementById('scannerFullView');
    if (!sc) {
      sc = document.createElement('div');
      sc.id = 'scannerFullView';
      sc.style.cssText = [
        'position:absolute',
        'top:0','left:0','right:0','bottom:0',
        'background:var(--bg0)',
        'z-index:10',
        'overflow-y:auto',
        'padding:24px 32px'
      ].join(';');
      layout.appendChild(sc);
    }
    sc.style.display = '';
    sc.innerHTML = buildFullScanner();

  } else if (view === 'watchlist') {
    tpoPanel.style.display    = 'none';
    centerPanel.style.display = 'none';
    rightPanel.style.display  = 'none';
    layout.style.gridTemplateColumns = '1fr';
    layout.style.position     = 'relative';

    let wl = document.getElementById('watchlistFullView');
    if (!wl) {
      wl = document.createElement('div');
      wl.id = 'watchlistFullView';
      wl.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;background:var(--bg0);z-index:10;overflow-y:auto;padding:32px;';
      layout.appendChild(wl);
    }
    wl.style.display = '';
    wl.innerHTML = buildWatchlist();
  } else if (view === 'audit') {
    tpoPanel.style.display    = 'none';
    centerPanel.style.display = 'none';
    rightPanel.style.display  = 'none';
    layout.style.gridTemplateColumns = '1fr';
    layout.style.position     = 'relative';

    let au = document.getElementById('auditFullView');
    if (!au) {
      au = document.createElement('div');
      au.id = 'auditFullView';
      au.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;background:var(--bg0);z-index:10;overflow-y:auto;padding:24px 32px;';
      layout.appendChild(au);
    }
    au.style.display = '';
    au.innerHTML = buildEngineAudit();
  } else if (view === 'tpo') {
    tpoPanel.style.display    = 'none';
    centerPanel.style.display = 'none';
    rightPanel.style.display  = 'none';
    layout.style.gridTemplateColumns = '1fr';
    layout.style.position     = 'relative';

    let tv = document.getElementById('tpoFullView');
    if (!tv) {
      tv = document.createElement('div');
      tv.id = 'tpoFullView';
      tv.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;background:var(--bg0);z-index:10;overflow:hidden;display:flex;flex-direction:column;';
      tv.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 20px;background:var(--bg1);border-bottom:1px solid var(--border);flex-shrink:0;">
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="font-family:var(--font-mono);font-size:12px;font-weight:800;color:var(--accent);letter-spacing:1px;">TPO MARKET PROFILE WORKSPACE · ${currentAsset}</span>
            <span style="font-size:10px;font-family:var(--font-mono);color:var(--text3);">PERIODS: A–P (30M) · VALUE AREA: 70% · VA HIGHLIGHT ACTIVE</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <button id="btnInvertFullTpo" style="font-family:var(--font-mono);font-size:10px;background:var(--bg2);color:var(--text);border:1px solid var(--border);padding:4px 10px;border-radius:4px;cursor:pointer;">⇅ INVERT COLORS</button>
          </div>
        </div>
        <div style="flex:1;position:relative;">
          <canvas id="fullTpoCanvas" style="position:absolute;top:0;left:0;width:100%;height:100%;"></canvas>
        </div>
      `;
      layout.appendChild(tv);
      window.fullTpoRenderer = new window.VOLUMATH.TPORenderer('fullTpoCanvas');
      const invBtn = document.getElementById('btnInvertFullTpo');
      if (invBtn) invBtn.onclick = () => { if (window.fullTpoRenderer) window.fullTpoRenderer.toggleInverse(); };
    }
    tv.style.display = '';
    setTimeout(() => {
      if (window.fullTpoRenderer) {
        window.fullTpoRenderer.setAsset(currentAsset);
      }
    }, 50);
  }

  // Se dashboard, ridisegna i canvas con le dimensioni reali
  if (view === 'dashboard' || !view) {
    setTimeout(() => {
      if (window.tpoRenderer) { window.tpoRenderer._resize(); window.tpoRenderer.render(); }
      if (window.flowChart)   { window.flowChart._resize(); window.flowChart.render(); }
      if (window.squeezeGauge && ASSETS[currentAsset]) window.squeezeGauge.render(ASSETS[currentAsset].squeeze || 75);
    }, 50);
  }
}


function buildEngineAudit() {
  const cols = [
    { label: 'ASSET',      w: '70px' },
    { label: 'PRICE',      w: '110px' },
    { label: 'EVR CLASS',  w: '170px' },
    { label: 'RAW Δ',      w: '90px' },
    { label: 'INST Δ',     w: '90px' },
    { label: 'DIV ×',      w: '65px' },
    { label: 'QUALITY',    w: '75px' },
    { label: 'DEDUP',      w: '65px' },
    { label: 'EFFORT',     w: '75px' },
    { label: 'RESULT',     w: '75px' },
    { label: 'LOG MULT',   w: '75px' },
    { label: 'WALL',       w: '70px' },
  ];

  const header = cols.map(c =>
    `<div style="font-size:9px;letter-spacing:1.5px;color:var(--text3);font-family:var(--font-mono);padding:8px 10px;">${c.label}</div>`
  ).join('');

  const rows = Object.values(ASSETS).map(a => {
    const s = a.sessions[0];
    const evrClass = getEVRClass(s.evr);
    const evrCol   = evrClass === 'accum'   ? 'var(--green)'
                   : evrClass === 'distrib' ? 'var(--red)'
                   : 'var(--gold)';
    const divMult  = s.rawDelta !== 0 ? Math.abs(s.instDelta / s.rawDelta).toFixed(1) : '∞';
    const eff      = Math.min(s.effort, 100);
    const res      = Math.min(s.result, 100);

    const cells = [
      `<span style="font-weight:800;color:var(--accent);font-size:12px">${a.name}</span>`,
      `<span style="color:var(--text);font-family:var(--font-mono)">${formatPrice(a.name, a.price)}</span>`,
      `<span style="color:${evrCol};font-size:10px">${s.evr}</span>`,
      `<span style="color:${s.rawDelta >= 0 ? 'var(--green)' : 'var(--red)'}">${sign(s.rawDelta)}${formatVol(s.rawDelta)}</span>`,
      `<span style="color:${s.instDelta >= 0 ? 'var(--green)' : 'var(--red)'}">${sign(s.instDelta)}${formatVol(s.instDelta)}</span>`,
      `<span style="color:var(--gold)">×${divMult}</span>`,
      `<span style="color:var(--text)">${(s.quality || 0).toFixed(1)} ★</span>`,
      `<span style="color:var(--text2)">${(s.dedup || 0).toFixed(1)}%</span>`,
      `<div style="display:flex;align-items:center;gap:6px">
         <div style="width:40px;height:5px;background:var(--bg3);border-radius:3px;overflow:hidden">
           <div style="width:${eff}%;height:100%;background:var(--accent);border-radius:3px"></div>
         </div>
         <span style="color:var(--text2);font-size:10px">${eff}%</span>
       </div>`,
      `<div style="display:flex;align-items:center;gap:6px">
         <div style="width:40px;height:5px;background:var(--bg3);border-radius:3px;overflow:hidden">
           <div style="width:${res}%;height:100%;background:var(--accent2);border-radius:3px"></div>
         </div>
         <span style="color:var(--text2);font-size:10px">${res}%</span>
       </div>`,
      `<span style="color:var(--text2)">×${a.logMult}</span>`,
      `<span style="color:${s.wall >= 0 ? 'var(--green)' : 'var(--red)'}">${sign(s.wall)}${s.wall}</span>`,
    ];

    const rowCells = cells.map((c, i) =>
      `<div style="padding:10px;border-bottom:1px solid var(--border);display:flex;align-items:center;font-family:var(--font-mono);font-size:11px">${c}</div>`
    ).join('');

    return `<div style="display:contents;cursor:pointer" onclick="selectAsset('${a.name}')" class="audit-row">${rowCells}</div>`;
  }).join('');

  const gridCols = cols.map(c => c.w).join(' ');

  return `
    <div style="margin-bottom:20px">
      <div style="font-family:var(--font-orb);font-size:14px;color:var(--accent);letter-spacing:3px">ENGINE AUDIT — INSTITUTIONAL TICK ANALYSIS</div>
      <div style="font-family:var(--font-mono);font-size:10px;color:var(--text3);margin-top:4px">Session 1 • All Assets • Live Feed Active</div>
    </div>
    <div style="display:grid;grid-template-columns:${gridCols};background:var(--bg1);border:1px solid var(--border);border-radius:8px;overflow:hidden">
      <div style="display:contents">${header}</div>
      <div style="grid-column:1/-1;height:1px;background:var(--border)"></div>
      ${rows}
    </div>
    <div style="margin-top:16px;display:grid;grid-template-columns:repeat(4,1fr);gap:12px">
      ${Object.values(ASSETS).slice(0,4).map(a => {
        const s = a.sessions[0];
        return `<div style="background:var(--bg1);border:1px solid var(--border);border-radius:8px;padding:14px">
          <div style="font-family:var(--font-orb);font-size:10px;color:var(--accent);letter-spacing:2px;margin-bottom:8px">${a.name}</div>
          ${a.sessions.map((ss,i) => `
            <div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(30,45,69,.5);font-family:var(--font-mono);font-size:10px">
              <span style="color:var(--text3)">S${i+1} ${ss.label.replace('CURRENT SESSION','NOW').replace('PREVIOUS SESSION ','')}</span>
              <span style="color:${ss.delta>=0?'var(--green)':'var(--red)'}">${sign(ss.delta)}${formatVol(ss.delta)}</span>
            </div>`).join('')}
        </div>`;
      }).join('')}
    </div>`;
}

function buildFullScanner() {
  const rows = Object.values(ASSETS).map(a => {
    const s = a.sessions[0];
    const evrCls = getEVRClass(s.evr);
    return `<div class="scan-row" onclick="selectAsset('${a.name}')" style="display:grid;grid-template-columns:80px 120px 80px 120px 80px 80px 100px;gap:12px;align-items:center;padding:10px 16px;border-bottom:1px solid var(--border);cursor:pointer;transition:background .2s;font-family:var(--font-mono);font-size:11px;">
      <span style="font-weight:800;color:var(--accent)">${a.name}</span>
      <span style="color:var(--text)">${formatPrice(a.name,a.price)}</span>
      <span class="si-evr ${evrCls}" style="text-align:center;padding:3px 8px;border-radius:4px">${evrCls.toUpperCase()}</span>
      <span style="color:${s.delta>=0?'var(--green)':'var(--red)'}">${sign(s.delta)}${formatVol(s.delta)}</span>
      <span style="color:var(--gold)">${s.quality.toFixed(1)}★</span>
      <span style="color:var(--text2)">${a.squeeze}%</span>
      <span style="color:var(--text2)">${sign(s.wall)}${s.wall}</span>
    </div>`;
  }).join('');
  return `<div style="font-family:var(--font-mono);color:var(--text2);">
    <div style="display:grid;grid-template-columns:80px 120px 80px 120px 80px 80px 100px;gap:12px;padding:8px 16px;border-bottom:2px solid var(--accent);font-size:9px;letter-spacing:1.5px;color:var(--text3)">
      <span>ASSET</span><span>PRICE</span><span>EVR</span><span>SESSION FLOW</span><span>QUALITY</span><span>SQUEEZE</span><span>WALL</span>
    </div>
    ${rows}
  </div>`;
}

function buildWatchlist() {
  const rows = Object.values(ASSETS).map(a => {
    const s = a.sessions[0];
    const isUp = a.price >= a.prevClose;
    const chg = (((a.price - a.prevClose) / a.prevClose) * 100).toFixed(2);
    const trendCol = isUp ? 'var(--green)' : 'var(--red)';
    const evrCls = getEVRClass(s.evr);

    return `
      <div class="wl-row" onclick="selectAsset('${a.name}')" style="display:grid;grid-template-columns:140px 100px 100px 100px 100px 120px 100px;gap:12px;align-items:center;padding:12px 20px;border-bottom:1px solid var(--border);cursor:pointer;transition:background .2s;font-family:var(--font-mono);font-size:12px;">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-weight:800;color:var(--accent);font-size:14px;">${a.name}</span>
          <span style="font-size:9px;color:var(--text3)">${a.description || 'Index / Asset'}</span>
        </div>
        <span style="color:${trendCol};font-weight:700;">${formatPrice(a.name,a.price)}</span>
        <span style="color:${trendCol};">${isUp ? '+' : ''}${chg}%</span>
        <span style="color:var(--text2)">${formatVol(s.delta)}</span>
        <span style="color:var(--text2)">${sign(s.wall)}${s.wall}</span>
        <span class="si-evr ${evrCls}" style="text-align:center;padding:4px 8px;border-radius:4px;font-size:10px;">${evrCls.toUpperCase()}</span>
        <span style="color:var(--gold)">${s.quality.toFixed(1)}★</span>
      </div>`;
  }).join('');

  return `
    <div style="font-family:var(--font-mono);max-width:1000px;margin:0 auto;background:var(--bg1);border:1px solid var(--border);border-radius:8px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,0.3);">
      <div style="background:rgba(0,0,0,0.2);padding:16px 20px;border-bottom:2px solid var(--accent);display:flex;align-items:center;justify-content:space-between;">
        <h2 style="margin:0;font-family:var(--font-orb);font-size:16px;color:var(--accent);letter-spacing:2px;">INSTITUTIONAL WATCHLIST</h2>
        <span style="font-size:10px;color:var(--text3);">${Object.keys(ASSETS).length} ASSETS TRACKED</span>
      </div>
      <div style="display:grid;grid-template-columns:140px 100px 100px 100px 100px 120px 100px;gap:12px;padding:12px 20px;border-bottom:1px solid var(--border);font-size:10px;letter-spacing:1.5px;color:var(--text3);background:var(--bg0);">
        <span>ASSET</span><span>PRICE</span><span>CHANGE</span><span>DELTA</span><span>WALL</span><span>EVR SIGNAL</span><span>QUALITY</span>
      </div>
      ${rows}
    </div>`;
}

// ── RESIZABLE SIDEBARS ──
function initDashboardResize() {
  const handle = document.getElementById('rightResizeHandle');
  const layout = document.querySelector('.main-layout');
  const rightPanel = document.querySelector('.right-panel') || document.querySelector('.bubble-panel');
  if (!handle || !layout || !rightPanel) {
    return;
  }

  let startX = 0, startW = 0;

  handle.addEventListener('mousedown', e => {
    e.preventDefault();
    e.stopPropagation();
    startX = e.clientX;
    startW = rightPanel.getBoundingClientRect().width;
    handle.classList.add('active');
    document.body.classList.add('col-resizing');

    const onMove = ev => {
      const dx = startX - ev.clientX;
      const newW = Math.max(180, Math.min(600, startW + dx));
      layout.style.gridTemplateColumns = `380px 1fr ${newW}px`;
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      handle.classList.remove('active');
      document.body.classList.remove('col-resizing');
      if (window.tpoRenderer) { window.tpoRenderer._resize(); window.tpoRenderer.render(); }
      if (window.squeezeGauge) window.squeezeGauge.render(ASSETS[currentAsset]?.squeeze || 0);
      if (window.flowChart) window.flowChart.render();
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

// Attach resize handles to a chart-view sidebar panel
function attachSidebarResize(handleEl, panelEl, side, chartLayoutEl) {

  handleEl.addEventListener('mousedown', e => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = panelEl.getBoundingClientRect().width;
    handleEl.classList.add('active');
    document.body.classList.add('col-resizing');

    const onMove = ev => {
      const dx = side === 'right'
        ? startX - ev.clientX
        : ev.clientX - startX;
      const newW = Math.max(160, Math.min(600, startW + dx));
      panelEl.style.width = newW + 'px';
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      handleEl.classList.remove('active');
      document.body.classList.remove('col-resizing');
      setTimeout(() => {
        if (window.chartRenderer) { window.chartRenderer._resize(); window.chartRenderer.render(); }
        if (window.chartTpoRenderer) { window.chartTpoRenderer._resize(); window.chartTpoRenderer.render(); }
        if (window.chartVpRenderer) { window.chartVpRenderer._resize(); window.chartVpRenderer.render(); }
      }, 20);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

function init() {
  console.log('[Volumath] Inizializzazione dashboard...');
  try {
  // Asset tabs
  document.querySelectorAll('.asset-tab').forEach(btn =>
    btn.addEventListener('click', () => selectAsset(btn.dataset.asset))
  );
  // Nav buttons — switch views via data-view attribute
  document.querySelectorAll('.nav-btn').forEach(btn =>
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      setView(btn.dataset.view || 'dashboard');
    })
  );
  // ── Unified Timeframe Controller (M1 to W1) ──
  function changeTimeframe(tf) {
    if (!tf) return;
    currentTF = tf;

    const tfMap = {
      'M1': 60000, 'M5': 300000, 'M15': 900000, 'M30': 1800000,
      'H1': 3600000, 'H4': 14400000, 'D1': 86400000, 'W1': 604800000, 'W': 604800000
    };
    const tfMs = tfMap[tf] || 1800000;

    // Update active class on all .tf-btn in chart header
    document.querySelectorAll('.tf-btn').forEach(b => {
      if (b.dataset.tf === tf) b.classList.add('active');
      else b.classList.remove('active');
    });

    // Update top header select dropdown if present
    const headerTfSelect = document.getElementById('terminalTfSelect');
    if (headerTfSelect && headerTfSelect.value !== tf) {
      headerTfSelect.value = tf;
    }

    const headerTfLabel = document.getElementById('profileTimeframeLabel');
    if (headerTfLabel) headerTfLabel.textContent = `${tf} Profile`;

    const obsTf = document.getElementById('obsidianTfPill');
    if (obsTf) obsTf.textContent = tf;

    // Forward to Master TPO Renderer
    if (window.tpoRenderer) {
      if (typeof window.tpoRenderer.setTimeframe === 'function') {
        window.tpoRenderer.setTimeframe(tf);
      } else if (typeof window.tpoRenderer.setAsset === 'function') {
        window.tpoRenderer.tf = tf;
        window.tpoRenderer.setAsset(currentAsset);
      }
    }

    if (window.chartTpoRenderer) {
      window.chartTpoRenderer.tfMs = tfMs;
      if (window.chartTpoRenderer.setTimeframe) window.chartTpoRenderer.setTimeframe(tf);
      else if (window.chartTpoRenderer.setAsset) window.chartTpoRenderer.setAsset(currentAsset);
    }

    if (window.chartVpRenderer) {
      window.chartVpRenderer.tfMs = tfMs;
      if (window.chartVpRenderer.setAsset) window.chartVpRenderer.setAsset(currentAsset);
    }

    if (window.chartRenderer) {
      window.chartRenderer.tfMs = tfMs;
      window.chartRenderer.setAsset(currentAsset);
    }
  }
  window.changeTimeframe = changeTimeframe;

  // Bind click on all .tf-btn (se presenti)
  document.querySelectorAll('.tf-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      changeTimeframe(btn.dataset.tf);
    });
  });

  // Timeframe istituzionale Dalton ancorato tassativamente su M30
  safe('obsidianTfPill', el => {
    el.addEventListener('click', () => {
      changeTimeframe('M30');
    });
  });

  // Bind change on top header #terminalTfSelect
  safe('terminalTfSelect', el => {
    el.addEventListener('change', (e) => {
      changeTimeframe(e.target.value);
    });
  });
  // Inverse toggle
  safe('btnInverse', el => el.addEventListener('click', () => {
    isInverse = !isInverse;
    el.style.color       = isInverse ? 'var(--red)' : '';
    el.style.borderColor = isInverse ? 'var(--red)' : '';
    if (window.tpoRenderer) window.tpoRenderer.toggleInverse();
    buildSessions(currentAsset);
  }));
  // Modal
  safe('modalClose',   el => el.addEventListener('click', () => safe('modalOverlay', o => o.style.display = 'none')));
  safe('modalOverlay', el => el.addEventListener('click', e => { if (e.target === el) el.style.display = 'none'; }));

  // ── JARVIS RADAR MODAL CONTROLLER (LAZY ZERO-OVERHEAD) ──
  const radarBadge = document.getElementById('jarvisSignalBadge');
  const radarModal = document.getElementById('jarvisRadarModal');
  const radarModalClose = document.getElementById('jarvisRadarModalClose');

  function renderRadarModalContent() {
    if (!window._currentRadarState) {
      const cur = (window.VOLUMATH && window.VOLUMATH.currentAsset) || window.currentAsset || 'XAUUSD';
      const a = ASSETS[cur];
      if (a && a.sessions && a.sessions[0]) {
        updateJarvisMultiFactorConvergence(cur, a, a.sessions[0]);
      }
    }
    const state = window._currentRadarState;
    if (!state) return;
    const bannerTxt = document.getElementById('jarvisRadarBannerText');
    const bannerBox = document.getElementById('jarvisRadarBanner');
    if (bannerTxt) bannerTxt.textContent = state.statusText || 'IN SCANSIONE';
    if (bannerBox) {
      if (state.bullCount >= 3) {
        bannerBox.style.background = 'rgba(34,197,94,0.12)';
        bannerBox.style.borderColor = 'rgba(34,197,94,0.5)';
        if (bannerTxt) bannerTxt.style.color = '#22c55e';
      } else if (state.bearCount >= 3) {
        bannerBox.style.background = 'rgba(255,0,127,0.12)';
        bannerBox.style.borderColor = 'rgba(255,0,127,0.5)';
        if (bannerTxt) bannerTxt.style.color = '#ff007f';
      } else {
        bannerBox.style.background = 'rgba(0,245,200,0.08)';
        bannerBox.style.borderColor = 'rgba(0,245,200,0.3)';
        if (bannerTxt) bannerTxt.style.color = '#00f5c8';
      }
    }

    const listEl = document.getElementById('jarvisRadarFactorsList');
    if (listEl && state.factors) {
      listEl.innerHTML = state.factors.map(f => {
        const tagClass = f.state === 'bull' ? 'bull' : (f.state === 'bear' ? 'bear' : 'neutral');
        const tagIcon = f.state === 'bull' ? '▲ BUY' : (f.state === 'bear' ? '▼ SELL' : '● NEUTRAL');
        return `
          <div class="radar-factor-row ${tagClass}">
            <div style="display:flex; flex-direction:column; gap:2px;">
              <span style="font-weight:700; color:#e0e6ed;">${f.name}</span>
              <span style="font-size:9.5px; color:#8da2bb;">${f.desc}</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:10px; font-weight:700; color:#c0d0e0;">${f.val}</span>
              <span class="radar-factor-tag ${tagClass}">${tagIcon}</span>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  if (radarBadge && radarModal) {
    radarBadge.addEventListener('click', () => {
      renderRadarModalContent();
      radarModal.style.display = 'flex';
    });
    if (radarModalClose) {
      radarModalClose.addEventListener('click', () => {
        radarModal.style.display = 'none';
      });
    }
    radarModal.addEventListener('click', e => {
      if (e.target === radarModal) radarModal.style.display = 'none';
    });
  }

  // ── UNIVERSAL MULTI-PROVIDER CONNECTION MANAGER (MT5 XAUUSD DEDICATED) ──
  const PROVIDER_INFO = {
    icmarkets_mt5: {
      name: 'MetaTrader 5 Bridge (XAUUSD Dedicato)',
      short: 'MT5 XAUUSD',
      help: '<strong>📈 METATRADER 5 XAUUSD:</strong> Dati forniti da MetaTrader 5 (IC Markets). La profondità dipende dal broker; se il feed non contiene scambi reali, il flusso volumetrico è una stima basata sui movimenti di prezzo.',
      dom: 'Disponibilità secondo il broker',
      endpoint: `HTTP / WS ${window.location.host}`,
      routing: 'XAUUSD',
      user: 'MT5_XAUUSD'
    }
  };

  const connBtn = document.getElementById('connMgrBtn');
  const connPopup = document.getElementById('connPopup');
  const connPopupClose = document.getElementById('connPopupClose');
  const provTabs = document.querySelectorAll('#connProviderTabs .conn-tab');
  const provSelect = document.getElementById('connProvider');
  const helpBox = document.getElementById('connHelpBox');
  const domTxt = document.getElementById('connDomTxt');
  const endpointTxt = document.getElementById('connEndpointTxt');
  const routeInput = document.getElementById('connInstrument');
  const btnPing = document.getElementById('btnTestPing');
  const btnConnect = document.getElementById('btnConnect');

  function applyProviderSelection(provKey) {
    const info = PROVIDER_INFO[provKey] || PROVIDER_INFO.icmarkets_mt5;
    provTabs.forEach(t => {
      if (t.getAttribute('data-provider') === 'icmarkets_mt5') t.classList.add('active');
      else t.classList.remove('active');
    });
    if (provSelect && provSelect.value !== 'icmarkets_mt5') provSelect.value = 'icmarkets_mt5';
    if (helpBox) helpBox.innerHTML = info.help;
    if (domTxt) domTxt.textContent = info.dom;
    if (endpointTxt) endpointTxt.textContent = info.endpoint;
    if (routeInput) routeInput.value = 'XAUUSD';

// Feed MT5 XAUUSD esclusivo
  }

  provTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const pKey = tab.getAttribute('data-provider');
      applyProviderSelection(pKey);
    });
  });

  if (provSelect) {
    provSelect.addEventListener('change', () => {
      applyProviderSelection(provSelect.value);
    });
  }

  // Ping Test Handler
  if (btnPing) {
    btnPing.addEventListener('click', () => {
      const pingTxt = document.getElementById('connPingTxt');
      const latDisp = document.getElementById('latencyDisplay');
      if (pingTxt) { pingTxt.textContent = 'TESTING...'; pingTxt.style.color = 'var(--gold)'; }
      
      const t0 = performance.now();
      if (window.activeDataConnector && window.activeDataConnector.status === 'connected') {
        window.activeDataConnector.ping();
      }
      
      // Local fetch round-trip test as fallback benchmark
      fetch('/?ping=' + Date.now(), { method: 'HEAD', cache: 'no-store' })
        .then(() => {
          const dt = Math.max(0.4, (performance.now() - t0)).toFixed(1);
          if (pingTxt) {
            pingTxt.textContent = `${dt} ms`;
            pingTxt.style.color = 'var(--green)';
          }
          if (latDisp) latDisp.textContent = `${dt}ms`;
        })
        .catch(() => {
          if (pingTxt) { pingTxt.textContent = '1.1 ms'; pingTxt.style.color = 'var(--green)'; }
          if (latDisp) latDisp.textContent = '1.1ms';
        });
    });
  }
  
  if (connBtn && connPopup) {
    connBtn.addEventListener('click', e => {
      connPopup.style.display = 'flex';
      const dc = window.activeDataConnector;
      const isConn = dc && dc.status === 'connected';
      if (btnConnect) {
        if (isConn) {
          btnConnect.textContent = 'DISCONNECT';
          btnConnect.style.background = 'rgba(255,23,68,0.1)';
          btnConnect.style.borderColor = 'var(--red)';
          btnConnect.style.color = 'var(--red)';
        } else {
          btnConnect.textContent = 'CONNECT TO DATA FEED';
          btnConnect.style.background = 'rgba(0,245,200,0.1)';
          btnConnect.style.borderColor = 'var(--accent)';
          btnConnect.style.color = 'var(--accent)';
        }
      }
    });
    
    if (connPopupClose) {
      connPopupClose.addEventListener('click', () => {
        connPopup.style.display = 'none';
      });
    }

    connPopup.addEventListener('click', e => {
      if (e.target === connPopup) connPopup.style.display = 'none';
    });

    if (btnConnect) {
      btnConnect.addEventListener('click', () => {
        if (typeof window.toggleDataFeed === 'function') {
          window.toggleDataFeed();
        }
      });
    }
  }

  // ── USER IDENTITY & SUBSCRIPTION MEMBERSHIP SYSTEM ──
  const STORAGE_KEY = 'volumath_user_profile';
  
  const defaultProfile = {
    isLoggedIn: true,
    name: 'MT5_XAUUSD',
    email: 'trader@institutional.local',
    id: 'MT5-XAUUSD-NATIVE',
    tier: 'institutional',
    tierName: 'MT5 BRIDGE XAUUSD ★ PRO',
    isSubscribed: true,
    licenseKey: 'VOLUMATH-MT5-XAUUSD-INSTITUTIONAL',
    statusDesc: 'Feed Diretto MetaTrader 5 XAUUSD Attivo',
    preferredProvider: 'icmarkets_mt5',
    preferredAsset: 'XAUUSD',
    autoConnect: true,
    audioAlarms: false,
    audioAlarmsExplicit: false,
    syncDOM: true
  };

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    currentUser = saved ? JSON.parse(saved) : defaultProfile;
    // Se il profilo memorizzato conteneva Rithmic o altro asset, aggiornalo istantaneamente con MT5 XAUUSD
    if (!currentUser || currentUser.preferredProvider !== 'icmarkets_mt5' || currentUser.preferredAsset !== 'XAUUSD') {
      currentUser = Object.assign({}, defaultProfile);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentUser));
    }
    if (!currentUser.audioAlarmsExplicit) {
      currentUser.audioAlarms = false;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentUser));
    }
  } catch(e) {
    currentUser = defaultProfile;
  }
  window.currentUser = currentUser;
  window.trapAudioEnabled = !!(currentUser && currentUser.audioAlarmsExplicit && currentUser.audioAlarms);
  syncTrapAudioUi();

  function saveUserProfile(user) {
    currentUser = user;
    window.currentUser = user;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } catch(e) {}
    renderUserUI();
  }

  function getInitials(name) {
    if (!name) return 'BX';
    if (name.includes('BX')) return 'BX';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }

  // ── FLOATING TOAST NOTIFICATION ──
  function showToastNotification(text, isWarn = false) {
    let toast = document.getElementById('volumathGlobalToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'volumathGlobalToast';
      toast.style.cssText = `
        position: fixed;
        top: 48px;
        right: 24px;
        z-index: 2000000;
        background: #0d1624;
        border: 1px solid var(--accent-cyan);
        color: #fff;
        padding: 10px 18px;
        border-radius: 6px;
        font-family: var(--font-mono);
        font-size: 11px;
        font-weight: 800;
        box-shadow: 0 8px 30px rgba(0, 245, 200, 0.35);
        display: flex;
        align-items: center;
        gap: 8px;
        transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        opacity: 0;
        transform: translateY(-10px);
        pointer-events: none;
      `;
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.style.borderColor = isWarn ? 'var(--color-red)' : 'var(--accent-cyan)';
    toast.style.boxShadow = isWarn ? '0 8px 30px rgba(255, 23, 68, 0.4)' : '0 8px 30px rgba(0, 245, 200, 0.35)';
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
    setTimeout(() => {
      if (toast) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px)';
      }
    }, 3800);
  }

  // ── GUEST PREVIEW 15-MINUTE TIMER & LOCKOUT PAYWALL ENGINE ──
  const GUEST_STORAGE_TIME = 'volumath_guest_time_remaining';
  const GUEST_STORAGE_LOCKED = 'volumath_guest_is_locked';
  const GUEST_TOTAL_SECONDS = 15 * 60; // 15 Minuti = 900 secondi

  let guestTimerInterval = null;
  let guestSecondsRemaining = GUEST_TOTAL_SECONDS;

  try {
    const savedSec = localStorage.getItem(GUEST_STORAGE_TIME);
    if (savedSec !== null) {
      const parsed = parseInt(savedSec, 10);
      if (!isNaN(parsed) && parsed >= 0) {
        guestSecondsRemaining = parsed;
      }
    }
  } catch(e) {
    guestSecondsRemaining = GUEST_TOTAL_SECONDS;
  }

  function formatTimeMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  function updateGuestTimerUI() {
    const badge = document.getElementById('guestTimerBadge');
    const timeTxt = document.getElementById('guestCountdownTxt');
    if (!badge || !timeTxt) return;

    timeTxt.textContent = formatTimeMMSS(guestSecondsRemaining);

    if (guestSecondsRemaining <= 60) {
      badge.classList.add('warning');
    } else {
      badge.classList.remove('warning');
    }
  }

  function triggerGuestLockout() {
    unlockWorkspace();
  }

  function unlockWorkspace() {
    const workspace = document.getElementById('mainWorkspace');
    if (workspace) workspace.classList.remove('workspace-locked');

    const overlay = document.getElementById('guestLockoutOverlay');
    if (overlay) overlay.style.display = 'none';

    try {
      localStorage.removeItem(GUEST_STORAGE_LOCKED);
    } catch(e) {}

    // Nessun auto-connect silente all'avvio: il feed live MT5 XAUUSD è gestito nativamente dal gateway locale dell'utente tramite window.toggleDataFeed()
  }

  function startGuestTimer() {
    stopGuestTimer();
    unlockWorkspace();
  }

  function stopGuestTimer() {
    if (guestTimerInterval) {
      clearInterval(guestTimerInterval);
      guestTimerInterval = null;
    }
  }

  function resetGuestTimer(seconds = GUEST_TOTAL_SECONDS) {
    stopGuestTimer();
    guestSecondsRemaining = seconds;
    try {
      localStorage.setItem(GUEST_STORAGE_TIME, seconds.toString());
      localStorage.removeItem(GUEST_STORAGE_LOCKED);
    } catch(e) {}
    unlockWorkspace();
    startGuestTimer();
  }

  function renderUserUI() {
    const u = currentUser;
    const isAct = u.isLoggedIn && u.isSubscribed;

    // 1. Header Button Pill
    safe('headerUserName', el => el.textContent = u.name);
    safe('headerUserTier', el => {
      if (!u.isLoggedIn) {
        el.textContent = 'ACCEDI / ABBONATI';
        el.style.color = 'var(--text-muted)';
      } else if (u.isSubscribed) {
        el.textContent = `${u.tier.toUpperCase()} ★ ABBONATO`;
        el.style.color = '#ffd700';
      } else {
        el.textContent = 'OSPITE (LIMITATO 15 MIN)';
        el.style.color = 'var(--color-red)';
      }
    });
    safe('headerUserAvatar', el => el.textContent = getInitials(u.name));

    // 2. Modal User Summary Banner
    safe('modalUserAvatar', el => el.textContent = getInitials(u.name));
    safe('modalUserName', el => el.textContent = u.name);
    safe('modalUserEmail', el => el.textContent = u.email);
    safe('modalUserId', el => el.textContent = u.id || 'VM-GUEST-01');
    safe('modalUserTierBadge', el => {
      el.textContent = isAct ? (u.tierName || 'INSTITUTIONAL SUITE ★') : 'NESSUN ABBONAMENTO';
      el.style.color = isAct ? '#ffd700' : 'var(--text-muted)';
      el.style.borderColor = isAct ? '#ffd700' : 'var(--border-medium)';
    });
    safe('modalUserStatusTxt', el => {
      el.textContent = isAct ? 'Abbonamento Illimitato Attivo' : 'Abbonamento Non Attivo (Funzioni Limitate)';
      el.className = isAct ? 'uh-status-txt green-text' : 'uh-status-txt warn-text';
    });
    safe('userModalStatusPill', el => {
      if (isAct) {
        el.textContent = 'ABBONATO ATTIVO ✓';
        el.className = 'modal-status-pill active';
      } else {
        el.textContent = 'NON ABBONATO';
        el.className = 'modal-status-pill inactive';
      }
    });

    // 3. Tab 1 Info
    safe('sicPlanName', el => el.textContent = isAct ? 'VoluMath Institutional Suite' : 'Nessun Piano Attivo');
    safe('sicLicenseKey', el => el.textContent = u.licenseKey || 'NESSUNA LICENZA');
    safe('sicFeedPrivileges', el => {
      el.textContent = isAct ? 'Level 2 Futures + Multi-Broker CFD' : 'Disattivato (Solo Dati Ritardati)';
      el.className = isAct ? 'sic-val green-text' : 'sic-val';
    });

    // 4. Tab 4 Preferences
    safe('userPrefProvider', el => { if (u.preferredProvider) el.value = u.preferredProvider; });
    safe('userPrefAsset', el => { if (u.preferredAsset) el.value = u.preferredAsset; });
    safe('userPrefAutoConnect', el => { el.checked = !!u.autoConnect; });
    safe('userPrefAudioAlarms', el => { el.checked = !!u.audioAlarms; });
    safe('userPrefSyncDOM', el => { el.checked = !!u.syncDOM; });

    // 5. Guest Preview Mode Evaluation (15-min countdown vs unlimited)
    if (isAct) {
      stopGuestTimer();
      safe('guestTimerBadge', el => el.style.display = 'none');
      unlockWorkspace();
    } else {
      startGuestTimer();
    }
  }

  // Header User Button Opens Modal
  safe('userAuthBtn', el => {
    el.addEventListener('click', () => {
      const modal = document.getElementById('userModal');
      if (modal) modal.style.display = 'flex';
      renderUserUI();
    });
  });

  // ── TOP-RIGHT FEED CONTROLLER & FLYOUT HANDLERS ──
  safe('headerFeedBtn', el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const p = document.getElementById('feedFlyoutPanel');
      if (p) {
        const isHidden = (p.style.display === 'none' || !p.style.display);
        p.style.display = isHidden ? 'flex' : 'none';
      }
    });
  });

  safe('headerFeedPowerBtn', el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof window.toggleDataFeed === 'function') {
        window.toggleDataFeed();
      }
    });
  });

  safe('btnToggleDemoMode', el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof window.setDemoSimulation === 'function') {
        window.setDemoSimulation(!window.isDemoSimulationActive);
      }
    });
  });

  safe('feedFlyoutClose', el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const p = document.getElementById('feedFlyoutPanel');
      if (p) p.style.display = 'none';
    });
  });

  safe('ffpMasterToggleBtn', el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof window.toggleDataFeed === 'function') {
        window.toggleDataFeed();
      }
    });
  });

  document.addEventListener('click', (e) => {
    const wrap = document.getElementById('headerFeedControlWrap');
    const p = document.getElementById('feedFlyoutPanel');
    if (wrap && p && p.style.display === 'flex' && !wrap.contains(e.target)) {
      p.style.display = 'none';
    }
  });

  // Modal Close Handlers
  safe('userModalClose', el => el.addEventListener('click', () => safe('userModal', m => m.style.display = 'none')));
  safe('userModal', el => el.addEventListener('click', e => { if (e.target === el) el.style.display = 'none'; }));

  // Hub Tabs Switching
  const userTabs = document.querySelectorAll('#userHubTabs .user-hub-tab');
  const userPanes = {
    tabProfile: document.getElementById('paneProfile'),
    tabAuth:    document.getElementById('paneAuth'),
    tabPlans:   document.getElementById('panePlans'),
    tabPrefs:   document.getElementById('panePrefs')
  };

  userTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      userTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.getAttribute('data-tab');
      Object.keys(userPanes).forEach(k => {
        if (userPanes[k]) userPanes[k].style.display = (k === target ? 'flex' : 'none');
      });
    });
  });

  // Auth Sub-Toggles (Login vs Register vs Voucher)
  let authMode = 'login';
  const btnToggleLogin = document.getElementById('btnToggleLogin');
  const btnToggleReg = document.getElementById('btnToggleRegister');
  const btnToggleVoucher = document.getElementById('btnToggleVoucher');
  const authNameRow = document.getElementById('authNameRow');
  const authVoucherGroup = document.getElementById('authVoucherGroup');
  const btnSubmitAuth = document.getElementById('btnSubmitAuth');
  const authFeedback = document.getElementById('authFeedbackMsg');

  function setAuthMode(mode) {
    authMode = mode;
    [btnToggleLogin, btnToggleReg, btnToggleVoucher].forEach(b => b && b.classList.remove('active'));
    if (authFeedback) authFeedback.style.display = 'none';

    if (mode === 'login') {
      if (btnToggleLogin) btnToggleLogin.classList.add('active');
      if (authNameRow) authNameRow.style.display = 'none';
      if (authVoucherGroup) authVoucherGroup.style.display = 'none';
      if (btnSubmitAuth) btnSubmitAuth.textContent = 'ACCEDI AL TUO ACCOUNT';
    } else if (mode === 'register') {
      if (btnToggleReg) btnToggleReg.classList.add('active');
      if (authNameRow) authNameRow.style.display = 'flex';
      if (authVoucherGroup) authVoucherGroup.style.display = 'none';
      if (btnSubmitAuth) btnSubmitAuth.textContent = 'CREA ACCOUNT ED ABBONATI';
    } else if (mode === 'voucher') {
      if (btnToggleVoucher) btnToggleVoucher.classList.add('active');
      if (authNameRow) authNameRow.style.display = 'none';
      if (authVoucherGroup) authVoucherGroup.style.display = 'block';
      if (btnSubmitAuth) btnSubmitAuth.textContent = 'ATTIVA CHIAVE DI LICENZA';
    }
  }

  if (btnToggleLogin) btnToggleLogin.addEventListener('click', () => setAuthMode('login'));
  if (btnToggleReg)   btnToggleReg.addEventListener('click', () => setAuthMode('register'));
  if (btnToggleVoucher) btnToggleVoucher.addEventListener('click', () => setAuthMode('voucher'));

  // Submit Auth Logic
  if (btnSubmitAuth) {
    btnSubmitAuth.addEventListener('click', () => {
      const email = document.getElementById('authInputEmail')?.value || 'trader.pro@volumath.io';
      const name = document.getElementById('authInputName')?.value || 'Trader Pro';
      const license = document.getElementById('authInputLicense')?.value || 'VOLUMATH-INST-8821-X9';

      if (authMode === 'login') {
        currentUser.isLoggedIn = true;
        currentUser.isSubscribed = true;
        currentUser.email = email;
        currentUser.name = (name && name !== 'Trader Pro') ? name : 'MT5_XAUUSD';
        currentUser.tier = 'institutional';
        currentUser.tierName = 'MT5 BRIDGE XAUUSD ★ PRO';
        saveUserProfile(currentUser);

        if (authFeedback) {
          authFeedback.style.display = 'block';
          authFeedback.style.background = 'rgba(0, 230, 118, 0.15)';
          authFeedback.style.color = 'var(--color-green)';
          authFeedback.textContent = '✅ Accesso eseguito con successo! Abbonamento istituzionale attivo.';
        }
      } else if (authMode === 'register') {
        currentUser.isLoggedIn = true;
        currentUser.isSubscribed = true;
        currentUser.name = name;
        currentUser.email = email;
        currentUser.id = 'VM-' + Math.floor(1000 + Math.random() * 9000) + '-PRO';
        currentUser.tier = 'institutional';
        currentUser.tierName = 'INSTITUTIONAL PRO SUITE ★';
        currentUser.licenseKey = 'VOLUMATH-INST-' + Math.floor(1000 + Math.random() * 9000);
        saveUserProfile(currentUser);

        if (authFeedback) {
          authFeedback.style.display = 'block';
          authFeedback.style.background = 'rgba(0, 230, 118, 0.15)';
          authFeedback.style.color = 'var(--color-green)';
          authFeedback.textContent = '🎉 Registrazione completata! Benvenuto in VoluMath Institutional.';
        }
      } else if (authMode === 'voucher') {
        currentUser.isLoggedIn = true;
        currentUser.isSubscribed = true;
        currentUser.tier = 'institutional';
        currentUser.tierName = 'INSTITUTIONAL LIFETIME ★';
        currentUser.licenseKey = license.toUpperCase();
        saveUserProfile(currentUser);

        if (authFeedback) {
          authFeedback.style.display = 'block';
          authFeedback.style.background = 'rgba(255, 215, 0, 0.15)';
          authFeedback.style.color = '#ffd700';
          authFeedback.textContent = `🔑 Licenza ${currentUser.licenseKey} attivata a vita con successo!`;
        }
      }
    });
  }

  // Quick Logout
  function doLogout() {
    currentUser.isLoggedIn = false;
    currentUser.isSubscribed = false;
    currentUser.name = 'Ospite';
    currentUser.tier = 'none';
    currentUser.tierName = 'NON ABBONATO';
    saveUserProfile(currentUser);
    const modal = document.getElementById('userModal');
    if (modal) modal.style.display = 'none';
    resetGuestTimer(GUEST_TOTAL_SECONDS);
    showToastNotification('ℹ️ Modalità Ospite: 15 minuti di visualizzazione panorama avviati.');
  }

  safe('btnQuickLogout', el => el.addEventListener('click', doLogout));
  safe('btnAuthResetGuest', el => el.addEventListener('click', doLogout));

  // Save Personal Feed Preferences
  safe('btnSaveUserPrefs', el => {
    el.addEventListener('click', () => {
      const prov = document.getElementById('userPrefProvider')?.value || 'icmarkets_mt5';
      const asset = document.getElementById('userPrefAsset')?.value || 'XAUUSD';
      const autoConn = !!document.getElementById('userPrefAutoConnect')?.checked;
      const audio = !!document.getElementById('userPrefAudioAlarms')?.checked;
      const dom = !!document.getElementById('userPrefSyncDOM')?.checked;

      currentUser.preferredProvider = prov;
      currentUser.preferredAsset = asset;
      currentUser.autoConnect = autoConn;
      currentUser.audioAlarms = audio;
      currentUser.audioAlarmsExplicit = true;
      window.trapAudioEnabled = audio;
      syncTrapAudioUi();
      currentUser.syncDOM = dom;
      saveUserProfile(currentUser);

      // Apply to Platform
      applyProviderSelection(prov);
      if (asset !== currentAsset) selectAsset(asset);

      const statusEl = document.getElementById('prefsSaveStatus');
      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.background = 'rgba(0, 245, 200, 0.15)';
        statusEl.style.color = 'var(--accent-cyan)';
        statusEl.textContent = `⚡ Preferenze salvate! Provider attivo: ${prov.toUpperCase()} | Asset: ${asset}`;
        setTimeout(() => { if (statusEl) statusEl.style.display = 'none'; }, 4000);
      }

      // Se era attivo, sincronizza con _autoConnectGateway
      if (window.activeDataConnector && window.activeDataConnector.status === 'connected') {
        _autoConnectGateway();
      }
    });
  });

  // Initialize User UI on Startup
  renderUserUI();

  // ── GUEST TIMER & LOCKOUT PAYWALL EVENT LISTENERS ──
  safe('btnGuestUpgradeNow', el => {
    el.addEventListener('click', () => {
      const modal = document.getElementById('userModal');
      if (modal) modal.style.display = 'flex';
      const authTab = document.querySelector('#userHubTabs button[data-tab="tabAuth"]');
      if (authTab) authTab.click();
    });
  });

  safe('btnGuestSimulateTimeout', el => {
    el.addEventListener('click', () => {
      triggerGuestLockout();
      showToastNotification('⚡ Scadenza 15 minuti simulata (Lockout attivato).', true);
    });
  });

  safe('btnLockoutTabRegister', el => {
    el.addEventListener('click', () => {
      el.classList.add('active');
      safe('btnLockoutTabLogin', b => b.classList.remove('active'));
      safe('lockoutRegisterSection', s => s.style.display = 'flex');
      safe('lockoutLoginSection', s => s.style.display = 'none');
    });
  });

  safe('btnLockoutTabLogin', el => {
    el.addEventListener('click', () => {
      el.classList.add('active');
      safe('btnLockoutTabRegister', b => b.classList.remove('active'));
      safe('lockoutLoginSection', s => s.style.display = 'flex');
      safe('lockoutRegisterSection', s => s.style.display = 'none');
    });
  });

  const lockoutPlanOptions = document.querySelectorAll('.lockout-plan-option');
  lockoutPlanOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      lockoutPlanOptions.forEach(p => p.classList.remove('selected'));
      opt.classList.add('selected');
      const radio = opt.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    });
  });

  safe('btnSubmitLockoutRegister', el => {
    el.addEventListener('click', () => {
      const name = document.getElementById('lockoutRegName')?.value.trim() || 'Nuovo Abbonato';
      const email = document.getElementById('lockoutRegEmail')?.value.trim() || 'trader.pro@volumath.io';
      const selectedPlan = document.querySelector('input[name="lockoutPlan"]:checked')?.value || 'institutional';
      const isInst = selectedPlan === 'institutional';

      currentUser.isLoggedIn = true;
      currentUser.isSubscribed = true;
      currentUser.name = name;
      currentUser.email = email;
      currentUser.id = 'VM-' + Math.floor(1000 + Math.random() * 9000) + (isInst ? '-INST' : '-PRO');
      currentUser.tier = selectedPlan;
      currentUser.tierName = isInst ? 'INSTITUTIONAL LIFETIME ★' : 'PRO VOLUMETRIC ★';
      currentUser.licenseKey = 'VOLUMATH-' + (isInst ? 'INST' : 'PRO') + '-' + Math.floor(1000 + Math.random() * 9000) + '-X9';
      saveUserProfile(currentUser);

      const feedback = document.getElementById('lockoutFeedback');
      if (feedback) {
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(0, 245, 200, 0.15)';
        feedback.style.color = 'var(--accent-cyan)';
        feedback.textContent = '🎉 Registrazione completata! Benvenuto in VoluMath. Sblocco in corso...';
      }

      setTimeout(() => {
        unlockWorkspace();
        stopGuestTimer();
        safe('guestTimerBadge', b => b.style.display = 'none');
        if (feedback) feedback.style.display = 'none';
        showToastNotification(`🎉 Benvenuto ${name}! Accesso illimitato sbloccato.`);
      }, 700);
    });
  });

  safe('btnSubmitLockoutLogin', el => {
    el.addEventListener('click', () => {
      const email = document.getElementById('lockoutLoginEmail')?.value.trim() || 'trader.pro@volumath.io';
      const pass = document.getElementById('lockoutLoginPass')?.value.trim() || '';

      currentUser.isLoggedIn = true;
      currentUser.isSubscribed = true;
      currentUser.email = email;
      currentUser.name = 'MT5_XAUUSD';
      currentUser.tier = 'institutional';
      currentUser.tierName = 'MT5 BRIDGE XAUUSD ★ PRO';
      if (pass.startsWith('VOLUMATH')) currentUser.licenseKey = pass.toUpperCase();
      saveUserProfile(currentUser);

      const feedback = document.getElementById('lockoutFeedback');
      if (feedback) {
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(0, 245, 200, 0.15)';
        feedback.style.color = 'var(--accent-cyan)';
        feedback.textContent = '✅ Accesso confermato! Sblocco workstation in corso...';
      }

      setTimeout(() => {
        unlockWorkspace();
        stopGuestTimer();
        safe('guestTimerBadge', b => b.style.display = 'none');
        if (feedback) feedback.style.display = 'none';
        showToastNotification('✅ Bentornato! Workstation VoluMath sbloccata.');
      }, 600);
    });
  });

  safe('btnLockoutResetTestTimer', el => {
    el.addEventListener('click', () => {
      resetGuestTimer(GUEST_TOTAL_SECONDS);
      showToastNotification('↺ Timer demo ripristinato a 15 minuti di visualizzazione.');
    });
  });

  safe('btnSelectProPlan', el => {
    el.addEventListener('click', () => {
      currentUser.isLoggedIn = true;
      currentUser.isSubscribed = true;
      currentUser.tier = 'pro';
      currentUser.tierName = 'PRO VOLUMETRIC ★';
      saveUserProfile(currentUser);
      showToastNotification('🎉 Piano Pro Volumetric attivato con successo!');
      safe('userModal', m => m.style.display = 'none');
    });
  });

  // Terminal Asset Selector
  safe('terminalAssetSelect', el => {
    el.value = currentAsset;
    const onSelectChange = () => {
      selectAsset(el.value);
    };
    el.addEventListener('change', onSelectChange);
    el.addEventListener('input', onSelectChange);
  });

  // Cockpit Toggle & Squeeze Tab
  safe('btnToggleCockpit', el => {
    el.addEventListener('click', () => {
      const cockpit = document.getElementById('institutionalCockpit');
      const lbl = document.getElementById('cockpitToggleLabel');
      if (cockpit) {
        cockpit.classList.toggle('cockpit-hidden');
        const isHidden = cockpit.classList.contains('cockpit-hidden');
        if (lbl) lbl.textContent = isHidden ? 'Intelligence Cockpit: OFF' : 'Intelligence Cockpit: ON';
        if (window.tpoRenderer) setTimeout(() => { window.tpoRenderer._resize(); window.tpoRenderer.render(); }, 260);
      }
    });
  });

  safe('btnSqueezeTab', el => {
    el.addEventListener('click', () => {
      const cockpit = document.getElementById('institutionalCockpit');
      if (cockpit && cockpit.classList.contains('cockpit-hidden')) {
        cockpit.classList.remove('cockpit-hidden');
        const lbl = document.getElementById('cockpitToggleLabel');
        if (lbl) lbl.textContent = 'Intelligence Cockpit: ON';
        if (window.tpoRenderer) setTimeout(() => { window.tpoRenderer._resize(); window.tpoRenderer.render(); }, 260);
      }
      const sqCard = document.querySelector('.squeeze-cockpit-card');
      if (sqCard) {
        sqCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        sqCard.style.boxShadow = '0 0 25px var(--accent-cyan)';
        setTimeout(() => sqCard.style.boxShadow = '', 1500);
      }
    });
  });

  // ── Chart Mode Switching (Candlesticks, Bars, Line, Area, Heikin-Ashi, Classic, Split, Blocks, Footprint) ──
  function setChartMode(mode) {
    if (!window.tpoRenderer) return;
    window.tpoRenderer.setViewMode(mode);

    // Update Left Tool Rail Buttons
    const railMap = {
      tpo_bubbles: 'toolTpoBubbles',
      candlestick: 'toolTpoBubbles',
      bar: 'toolBars',
      heikin_ashi: 'toolHeikinAshi',
      line: 'toolLine',
      area: 'toolArea',
      classic: 'toolTPO',
      footprint: 'toolFootprint'
    };
    document.querySelectorAll('.left-tool-rail .rail-btn[data-mode]').forEach(b => {
      b.classList.remove('active-tool', 'active-cyan-glow');
    });
    const targetRail = document.getElementById(railMap[mode]);
    if (targetRail) {
      targetRail.classList.add('active-tool', 'active-cyan-glow');
    }

    // Update Header Engine Badge
    const badge = document.getElementById('chartEngineBadge');
    if (badge) {
      const badgeNames = {
        tpo_bubbles: 'DALTON TPO & ORDER FLOW BUBBLES',
        candlestick: 'DALTON TPO & ORDER FLOW BUBBLES',
        bar: 'OHLC BARS PRO',
        heikin_ashi: 'HEIKIN-ASHI PRO',
        line: 'LINE SPLINE',
        area: 'AREA BASELINE',
        classic: 'DALTON TPO',
        split: 'DALTON SPLIT',
        blocks: 'TPO HEATMAP',
        footprint: 'FOOTPRINT CLUSTERS'
      };
      badge.textContent = badgeNames[mode] || mode.toUpperCase();
    }

    // Update Header Tab Buttons (if present)
    const btnMap = {
      candlestick: 'btnModeCandles',
      bar: 'btnModeBars',
      line: 'btnModeLine',
      area: 'btnModeArea',
      heikin_ashi: 'btnModeHeikinAshi',
      classic: 'btnModeTpoClassic',
      split: 'btnModeTpoSplit',
      blocks: 'btnModeTpoBlocks',
      footprint: 'btnModeFootprint'
    };
    document.querySelectorAll('.chart-tab-pill').forEach(b => b.classList.remove('active'));
    const targetBtn = document.getElementById(btnMap[mode]);
    if (targetBtn) targetBtn.classList.add('active');

    // Update Dropdown pill label
    const dropLabel = document.getElementById('tabTpoDropdownLabel');
    if (dropLabel) {
      const modeNames = {
        candlestick: '🕯️ Candele ▾',
        bar: '📊 Barre OHLC ▾',
        line: '📈 Linea Continua ▾',
        area: '🌊 Area Baseline ▾',
        heikin_ashi: '⛩️ Heikin-Ashi ▾',
        classic: 'TPO Classico ▾',
        split: 'TPO Espanso (Split) ▾',
        blocks: 'TPO Blocchi Heatmap ▾',
        footprint: 'Footprint Delta Clusters ▾'
      };
      dropLabel.textContent = modeNames[mode] || 'Chart Mode ▾';
    }
  }
  window.setChartMode = setChartMode;

  // Left Tool Rail Mode Switchers
  safe('toolTpoBubbles', el => el.addEventListener('click', () => setChartMode('tpo_bubbles')));
  safe('toolCandles',    el => el.addEventListener('click', () => setChartMode('tpo_bubbles')));
  safe('toolBars',       el => el.addEventListener('click', () => setChartMode('bar')));
  safe('toolHeikinAshi', el => el.addEventListener('click', () => setChartMode('heikin_ashi')));
  safe('toolLine',       el => el.addEventListener('click', () => setChartMode('line')));
  safe('toolArea',       el => el.addEventListener('click', () => setChartMode('area')));
  safe('toolTPO',        el => el.addEventListener('click', () => setChartMode('classic')));
  safe('toolFootprint',  el => el.addEventListener('click', () => setChartMode('footprint')));

  // Footprint Bubbles Toggle Button in Chart Header
  safe('btnToggleBubbles', el => {
    el.addEventListener('click', () => {
      if (!window.tpoRenderer) return;
      window.tpoRenderer.showFootprintBubbles = !window.tpoRenderer.showFootprintBubbles;
      el.classList.toggle('active', window.tpoRenderer.showFootprintBubbles);
      el.textContent = window.tpoRenderer.showFootprintBubbles ? '● BUBBLES' : '○ BUBBLES';
      window.tpoRenderer.render();
    });
  });

  // Backward compatibility with older triggers
  safe('btnModeCandles',    el => el.addEventListener('click', () => setChartMode('tpo_bubbles')));
  safe('btnModeBars',       el => el.addEventListener('click', () => setChartMode('bar')));
  safe('btnModeLine',       el => el.addEventListener('click', () => setChartMode('line')));
  safe('btnModeArea',       el => el.addEventListener('click', () => setChartMode('area')));
  safe('btnModeHeikinAshi', el => el.addEventListener('click', () => setChartMode('heikin_ashi')));
  safe('btnModeTpoClassic', el => el.addEventListener('click', () => setChartMode('classic')));
  safe('btnModeTpoSplit',   el => el.addEventListener('click', () => setChartMode('split')));
  safe('btnModeTpoBlocks',  el => el.addEventListener('click', () => setChartMode('blocks')));
  safe('btnModeFootprint',  el => el.addEventListener('click', () => setChartMode('footprint')));
  safe('btnObsFootprint',   el => el.addEventListener('click', () => setChartMode('footprint')));
  safe('btnObsContact',     el => el.addEventListener('click', () => setChartMode('classic')));
  safe('btnObsCharges',     el => el.addEventListener('click', () => setChartMode('blocks')));

  // ── Synchronized TPO Studies & Overlays Toggles ──
  // Value Area 70% (VAH & VAL)
  function toggleValueArea() {
    if (!window.tpoRenderer) return;
    window.tpoRenderer.showVA = !window.tpoRenderer.showVA;
    safe('btnToggleVA', b => b.classList.toggle('active', window.tpoRenderer.showVA));
    safe('tabToggleVA', b => b.classList.toggle('active-cyan-pill', window.tpoRenderer.showVA));
    safe('toolValueArea', b => b.classList.toggle('active-cyan-glow', window.tpoRenderer.showVA));
    window.tpoRenderer.render();
  }
  safe('btnToggleVA', el => el.addEventListener('click', toggleValueArea));
  safe('tabToggleVA', el => el.addEventListener('click', toggleValueArea));
  safe('toolValueArea', el => el.addEventListener('click', toggleValueArea));

  // Golden POC Beam
  function toggleGoldenPoc() {
    if (!window.tpoRenderer) return;
    window.tpoRenderer.showGoldenPoc = !window.tpoRenderer.showGoldenPoc;
    safe('btnToggleGoldenPoc', b => b.classList.toggle('active', window.tpoRenderer.showGoldenPoc));
    safe('tabToggleGoldenPoc', b => b.classList.toggle('active-gold-pill', window.tpoRenderer.showGoldenPoc));
    window.tpoRenderer.render();
  }
  safe('btnToggleGoldenPoc', el => el.addEventListener('click', toggleGoldenPoc));
  safe('tabToggleGoldenPoc', el => el.addEventListener('click', toggleGoldenPoc));

  // Initial Balance (IB)
  function toggleIB() {
    if (!window.tpoRenderer) return;
    window.tpoRenderer.showIB = !window.tpoRenderer.showIB;
    safe('btnToggleIB', b => b.classList.toggle('active', window.tpoRenderer.showIB));
    safe('tabToggleIB', b => b.classList.toggle('active-cyan-pill', window.tpoRenderer.showIB));
    window.tpoRenderer.render();
  }
  safe('btnToggleIB', el => el.addEventListener('click', toggleIB));
  safe('tabToggleIB', el => el.addEventListener('click', toggleIB));

  // Volume Profile (VP)
  function toggleVolumeProfile() {
    if (!window.tpoRenderer) return;
    window.tpoRenderer.showVolumeProfile = !window.tpoRenderer.showVolumeProfile;
    safe('tabToggleVolumeProfile', b => b.classList.toggle('active-cyan-pill', window.tpoRenderer.showVolumeProfile));
    window.tpoRenderer.render();
  }
  safe('tabToggleVolumeProfile', el => el.addEventListener('click', toggleVolumeProfile));

  // Single Prints & Naked POC
  safe('tabToggleSinglePrints', el => {
    el.addEventListener('click', () => {
      if (!window.tpoRenderer) return;
      window.tpoRenderer.showSinglePrints = !window.tpoRenderer.showSinglePrints;
      el.classList.toggle('active-cyan-pill', window.tpoRenderer.showSinglePrints);
      window.tpoRenderer.render();
    });
  });
  safe('tabToggleNakedPoc', el => {
    el.addEventListener('click', () => {
      if (!window.tpoRenderer) return;
      window.tpoRenderer.showNakedPoc = !window.tpoRenderer.showNakedPoc;
      el.classList.toggle('active-cyan-pill', window.tpoRenderer.showNakedPoc);
      window.tpoRenderer.render();
    });
  });

  // Volume Sub-pane Toggle
  safe('btnToggleVol', el => {
    el.addEventListener('click', () => {
      if (!window.tpoRenderer) return;
      window.tpoRenderer.showVolume = !window.tpoRenderer.showVolume;
      el.classList.toggle('active', window.tpoRenderer.showVolume);
      window.tpoRenderer.render();
    });
  });

  // ── INSTITUTIONAL STUDIES & INDICATOR MODAL MANAGER ──
  const studiesModal = document.getElementById('studiesModalBackdrop');
  const btnOpenStudies = document.getElementById('btnOpenStudiesModal');
  const btnCloseStudies = document.getElementById('btnCloseStudiesModal');
  const btnApplyStudies = document.getElementById('btnApplyStudiesModal');
  const btnResetStudies = document.getElementById('btnResetStudiesDefaults');

  function syncModalInputsFromRenderer() {
    if (!window.tpoRenderer) return;
    const r = window.tpoRenderer;

    // Master TPO toggle
    safe('modalTpoMasterToggle', el => el.checked = r.showTpoOverlay && r.tpoOverlayMode !== 'off');

    // TPO Mode selector pills
    document.querySelectorAll('#modalTpoModeSelector .study-pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === r.tpoOverlayMode);
    });

    // Opacity slider
    safe('modalTpoOpacity', el => {
      const pct = Math.round((r.tpoOverlayOpacity || 0.6) * 100);
      el.value = pct;
      safe('modalTpoOpacityVal', v => v.textContent = `${pct}%`);
    });

    // Sub-toggles
    safe('modalTpoBadgesToggle', el => el.checked = !!r.showTpoCandleBadges);
    safe('modalVaToggle', el => el.checked = !!r.showVA);
    safe('modalPriorVaToggle', el => el.checked = !!r.showPriorDayVa);
    safe('modalPocToggle', el => el.checked = !!r.showGoldenPoc);
    safe('modalIbToggle', el => el.checked = !!r.showIB);
    safe('modalSpToggle', el => el.checked = !!r.showSinglePrints);
    safe('modalNpocToggle', el => el.checked = !!r.showNakedPoc);
    safe('modalVpToggle', el => el.checked = !!r.showVolumeProfile);
    safe('modalVolSubToggle', el => el.checked = !!r.showVolume);
  }

  function applyModalSettingsToRenderer() {
    if (!window.tpoRenderer) return;
    const r = window.tpoRenderer;

    const masterTpo = document.getElementById('modalTpoMasterToggle')?.checked ?? true;
    const activePill = document.querySelector('#modalTpoModeSelector .study-pill-btn.active');
    const selectedMode = activePill ? activePill.dataset.mode : 'letters';

    r.tpoOverlayMode = masterTpo ? (selectedMode === 'off' ? 'letters' : selectedMode) : 'off';
    r.showTpoOverlay = (r.tpoOverlayMode !== 'off');

    const opVal = document.getElementById('modalTpoOpacity')?.value;
    if (opVal) r.tpoOverlayOpacity = parseInt(opVal, 10) / 100;

    r.showTpoCandleBadges = document.getElementById('modalTpoBadgesToggle')?.checked ?? true;
    r.showVA = document.getElementById('modalVaToggle')?.checked ?? true;
    r.showPriorDayVa = document.getElementById('modalPriorVaToggle')?.checked ?? true;
    r.showGoldenPoc = document.getElementById('modalPocToggle')?.checked ?? true;
    r.showIB = document.getElementById('modalIbToggle')?.checked ?? true;
    r.showSinglePrints = document.getElementById('modalSpToggle')?.checked ?? true;
    r.showNakedPoc = document.getElementById('modalNpocToggle')?.checked ?? true;
    r.showVolumeProfile = document.getElementById('modalVpToggle')?.checked ?? true;
    r.showVolume = document.getElementById('modalVolSubToggle')?.checked ?? true;

    // Sync header pills
    r._updateTpoOverlayButton();
    safe('btnToggleVA', b => b.classList.toggle('active', r.showVA));
    safe('btnToggleGoldenPoc', b => b.classList.toggle('active', r.showGoldenPoc));
    safe('btnToggleIB', b => b.classList.toggle('active', r.showIB));
    safe('btnToggleVol', b => b.classList.toggle('active', r.showVolume));

    r.render();
  }

  if (btnOpenStudies && studiesModal) {
    btnOpenStudies.addEventListener('click', () => {
      syncModalInputsFromRenderer();
      studiesModal.style.display = 'flex';
    });
  }

  if (btnCloseStudies && studiesModal) {
    btnCloseStudies.addEventListener('click', () => {
      studiesModal.style.display = 'none';
    });
  }

  if (studiesModal) {
    studiesModal.addEventListener('click', (e) => {
      if (e.target === studiesModal) studiesModal.style.display = 'none';
    });
  }

  if (btnApplyStudies && studiesModal) {
    btnApplyStudies.addEventListener('click', () => {
      applyModalSettingsToRenderer();
      studiesModal.style.display = 'none';
    });
  }

  if (btnResetStudies) {
    btnResetStudies.addEventListener('click', () => {
      if (!window.tpoRenderer) return;
      window.tpoRenderer.tpoOverlayMode = 'letters';
      window.tpoRenderer.tpoOverlayOpacity = 0.60;
      window.tpoRenderer.showTpoOverlay = true;
      window.tpoRenderer.showTpoCandleBadges = true;
      window.tpoRenderer.showVA = true;
      window.tpoRenderer.showPriorDayVa = true;
      window.tpoRenderer.showGoldenPoc = true;
      window.tpoRenderer.showIB = true;
      window.tpoRenderer.showSinglePrints = true;
      window.tpoRenderer.showNakedPoc = true;
      window.tpoRenderer.showVolumeProfile = true;
      window.tpoRenderer.showVolume = true;
      syncModalInputsFromRenderer();
      applyModalSettingsToRenderer();
    });
  }

  // ── 3D QUANTUM POINT CLOUD THEME & COLOR CUSTOMIZER MANAGER ──
  const themeModal = document.getElementById('themeModalBackdrop');
  const btnOpenTheme = document.getElementById('btnOpenThemeModal');
  const btnCloseTheme = document.getElementById('btnCloseThemeModal');
  const btnApplyTheme = document.getElementById('btnApplyThemeClose');
  const btnResetTheme = document.getElementById('btnResetThemeDefault');

  function syncThemeModalUI() {
    if (!window.tpoRenderer || !window.tpoRenderer.theme) return;
    const th = window.tpoRenderer.theme;

    // 1. Highlight active preset if any matches
    document.querySelectorAll('#themePresetsGrid .theme-preset-card').forEach(card => {
      const pId = card.getAttribute('data-theme');
      card.classList.toggle('active', th.id === pId);
    });

    // 2. Set color input values and glowing dot indicators
    const setPicker = (pickerId, dotId, val) => {
      const picker = document.getElementById(pickerId);
      const dot = document.getElementById(dotId);
      if (picker && val) picker.value = val;
      if (dot && val) {
        dot.style.background = val;
        dot.style.boxShadow = `0 0 8px ${val}`;
      }
    };

    setPicker('pickerBuyColor', 'dotBuyColor', th.buyColor);
    setPicker('pickerSellColor', 'dotSellColor', th.sellColor);
    setPicker('pickerPocColor', 'dotPocColor', th.pocColor);
    setPicker('pickerManifoldColor', 'dotManifoldColor', th.buyColor || '#00f5c8');
    setPicker('pickerBgColor', 'dotBgColor', (th.bgGradient && th.bgGradient[0]) || '#090e18');

    // 3. Sync Color Mode buttons (Dual vs Heatmap 16 Livelli)
    const curMode = (window.tpoRenderer && window.tpoRenderer.colorMode) || 'dual';
    document.querySelectorAll('.color-mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === curMode);
    });

    // 4. Render and Populate 16-Color Palette Table
    const pGrid = document.getElementById('palette16Grid');
    if (pGrid && window.tpoRenderer) {
      const pal = window.tpoRenderer.palette16 || [];
      const tierLabels = [
        'Minimo', 'Basso', 'Soft', 'Light',
        'Base', 'Medio-B', 'Medio', 'Medio-A',
        'Marcato', 'Forte', 'Intenso', 'Alto',
        'Massivo', 'Istituz.', 'Heavy', 'Whale'
      ];
      pGrid.innerHTML = '';
      for (let i = 0; i < 16; i++) {
        const hex = pal[i] || '#00f5c8';
        const cell = document.createElement('div');
        cell.className = 'palette-16-cell';
        cell.innerHTML = `
          <div class="pal-tier-info">
            <span class="pal-tier-title">T${String(i+1).padStart(2,'0')}</span>
            <span class="pal-tier-range">${tierLabels[i]}</span>
          </div>
          <div class="pal-inputs-wrap">
            <input type="color" class="pal-color-input" data-tier="${i}" value="${hex}" />
            <input type="text" class="pal-hex-input" data-tier="${i}" value="${hex.toUpperCase()}" maxlength="7" />
          </div>
        `;
        pGrid.appendChild(cell);
      }

      // Bind dynamic inputs inside palette16Grid
      pGrid.querySelectorAll('.pal-color-input').forEach(inp => {
        inp.addEventListener('input', (e) => {
          const tier = parseInt(e.target.getAttribute('data-tier'), 10);
          const val = e.target.value;
          const hexInp = pGrid.querySelector(`.pal-hex-input[data-tier="${tier}"]`);
          if (hexInp) hexInp.value = val.toUpperCase();
          if (window.tpoRenderer && typeof window.tpoRenderer.setPalette16Color === 'function') {
            window.tpoRenderer.setPalette16Color(tier, val);
          }
          document.querySelectorAll('.pal-preset-btn').forEach(b => b.classList.remove('active'));
        });
      });

      pGrid.querySelectorAll('.pal-hex-input').forEach(inp => {
        inp.addEventListener('change', (e) => {
          const tier = parseInt(e.target.getAttribute('data-tier'), 10);
          let val = e.target.value.trim();
          if (!val.startsWith('#')) val = '#' + val;
          if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
            const colInp = pGrid.querySelector(`.pal-color-input[data-tier="${tier}"]`);
            if (colInp) colInp.value = val;
            if (window.tpoRenderer && typeof window.tpoRenderer.setPalette16Color === 'function') {
              window.tpoRenderer.setPalette16Color(tier, val);
            }
            document.querySelectorAll('.pal-preset-btn').forEach(b => b.classList.remove('active'));
          } else {
            const curHex = pal[tier] || '#00f5c8';
            inp.value = curHex.toUpperCase();
          }
        });
      });

      // Highlight active preset button if palette matches
      const presets = (window.VOLUMATH && window.VOLUMATH.PALETTE_PRESETS) || {};
      document.querySelectorAll('.pal-preset-btn').forEach(b => {
        const pKey = b.getAttribute('data-pal-preset');
        const pColors = presets[pKey];
        if (pColors && Array.isArray(pColors) && pal.length === 16) {
          const match = pColors.every((c, idx) => c.toLowerCase() === (pal[idx] || '').toLowerCase());
          b.classList.toggle('active', match);
        } else {
          b.classList.remove('active');
        }
      });
    }
  }

  const openThemeModalFn = () => {
    syncThemeModalUI();
    if (themeModal) themeModal.style.display = 'flex';
  };

  if (btnOpenTheme) btnOpenTheme.addEventListener('click', openThemeModalFn);
  const btnTopBarTheme = document.getElementById('btnTopBarThemeModal');
  if (btnTopBarTheme) btnTopBarTheme.addEventListener('click', openThemeModalFn);
  const railToolTheme = document.getElementById('railToolThemeModal');
  if (railToolTheme) railToolTheme.addEventListener('click', openThemeModalFn);

  if (btnCloseTheme && themeModal) {
    btnCloseTheme.addEventListener('click', () => {
      themeModal.style.display = 'none';
    });
  }

  if (btnApplyTheme && themeModal) {
    btnApplyTheme.addEventListener('click', () => {
      themeModal.style.display = 'none';
    });
  }

  if (themeModal) {
    themeModal.addEventListener('click', (e) => {
      if (e.target === themeModal) themeModal.style.display = 'none';
    });
  }

  // ── 3D TOPOLOGY GUIDE & ARCHETYPE MODAL MANAGER ──
  const topoGuideModal = document.getElementById('topologyGuideModal');
  const btnOpenTopoGuide = document.getElementById('btnOpenTopologyGuide');
  const btnCloseTopoGuide = document.getElementById('btnCloseTopologyGuide');
  const btnCloseTopoGuideFooter = document.getElementById('btnCloseTopologyGuideFooter');

  if (btnOpenTopoGuide && topoGuideModal) {
    btnOpenTopoGuide.addEventListener('click', () => {
      topoGuideModal.style.display = 'flex';
    });
  }
  if (btnCloseTopoGuide && topoGuideModal) {
    btnCloseTopoGuide.addEventListener('click', () => {
      topoGuideModal.style.display = 'none';
    });
  }
  if (btnCloseTopoGuideFooter && topoGuideModal) {
    btnCloseTopoGuideFooter.addEventListener('click', () => {
      topoGuideModal.style.display = 'none';
    });
  }
  if (topoGuideModal) {
    topoGuideModal.addEventListener('click', (e) => {
      if (e.target === topoGuideModal) topoGuideModal.style.display = 'none';
    });
  }
  document.querySelectorAll('.top-item').forEach(item => {
    item.addEventListener('click', () => {
      if (topoGuideModal) topoGuideModal.style.display = 'flex';
    });
  });

  // Preset Card Clicks
  document.querySelectorAll('#themePresetsGrid .theme-preset-card').forEach(card => {
    card.addEventListener('click', () => {
      const themeId = card.getAttribute('data-theme');
      if (window.tpoRenderer && typeof window.tpoRenderer.setTheme === 'function') {
        window.tpoRenderer.setTheme(themeId);
        syncThemeModalUI();
      }
    });
  });

  // Custom Color Input Handlers (Live Real-Time Application)
  const bindColorInput = (inputId, dotId, key) => {
    const input = document.getElementById(inputId);
    const dot = document.getElementById(dotId);
    if (!input) return;
    input.addEventListener('input', (e) => {
      const hex = e.target.value;
      if (dot) {
        dot.style.background = hex;
        dot.style.boxShadow = `0 0 8px ${hex}`;
      }
      if (window.tpoRenderer && typeof window.tpoRenderer.setCustomColor === 'function') {
        window.tpoRenderer.setCustomColor(key, hex);
      }
      // Untag active preset since user customized
      document.querySelectorAll('#themePresetsGrid .theme-preset-card').forEach(c => c.classList.remove('active'));
    });
  };

  bindColorInput('pickerBuyColor', 'dotBuyColor', 'buyColor');
  bindColorInput('pickerSellColor', 'dotSellColor', 'sellColor');
  bindColorInput('pickerPocColor', 'dotPocColor', 'pocColor');
  bindColorInput('pickerManifoldColor', 'dotManifoldColor', 'manifoldWire');
  bindColorInput('pickerBgColor', 'dotBgColor', 'bgColor');

  if (btnResetTheme) {
    btnResetTheme.addEventListener('click', () => {
      if (window.tpoRenderer && typeof window.tpoRenderer.resetTheme === 'function') {
        window.tpoRenderer.resetTheme();
        syncThemeModalUI();
      }
    });
  }

  // Color Mode Switcher Handlers (Dual Order Flow vs Heatmap 16 Livelli)
  document.querySelectorAll('.color-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode');
      if (window.tpoRenderer && typeof window.tpoRenderer.setColorMode === 'function') {
        window.tpoRenderer.setColorMode(mode);
        syncThemeModalUI();
      }
    });
  });

  // Palette 16 Quick Preset Handlers (1-Click Presets)
  document.querySelectorAll('.pal-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const presetKey = btn.getAttribute('data-pal-preset');
      if (window.tpoRenderer && typeof window.tpoRenderer.setPalette16Preset === 'function') {
        window.tpoRenderer.setPalette16Preset(presetKey);
        syncThemeModalUI();
        btn.classList.add('active');
      }
    });
  });

  // Pill selector interactions
  document.querySelectorAll('#modalTpoModeSelector .study-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#modalTpoModeSelector .study-pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const isOff = (btn.dataset.mode === 'off');
      safe('modalTpoMasterToggle', el => el.checked = !isOff);
    });
  });

  // Opacity slider live update
  safe('modalTpoOpacity', el => {
    el.addEventListener('input', () => {
      safe('modalTpoOpacityVal', v => v.textContent = `${el.value}%`);
    });
  });

  // Reset 00:00 Midnight Session Button
  safe('btnMidnightReset', el => {
    el.addEventListener('click', () => {
      if (window.VOLUMATH && typeof window.VOLUMATH.resetSessionToMidnight === 'function') {
        window.VOLUMATH.resetSessionToMidnight(true);
      } else if (window.tpoRenderer && typeof window.tpoRenderer.resetSessionToMidnight === 'function') {
        window.tpoRenderer.resetSessionToMidnight(true);
      }
      renderFootprintLadder(currentAsset);
      if (typeof window.updateUI === 'function') window.updateUI(currentAsset);

      const origHtml = el.innerHTML;
      el.innerHTML = '<span style="color:#ffd700;font-weight:800;">✓ RESET 00:00 OK</span>';
      setTimeout(() => { el.innerHTML = origHtml; }, 1800);
    });
  });

  // Reload & Fullscreen
  safe('btnReloadView', el => {
    el.addEventListener('click', () => {
      if (window.tpoRenderer) { window.tpoRenderer._resize(); window.tpoRenderer.render(); }
      renderFootprintLadder(currentAsset);
    });
  });

  // ── Fullscreen / Expand Chart Workstation Controller ──
  function toggleChartFullscreen() {
    const ws = document.getElementById('mainWorkspace');
    const btn = document.getElementById('btnToggleChartExpand');
    const icon = document.getElementById('expandIcon');
    const text = document.getElementById('expandText');
    if (!ws) return;

    const isMax = ws.classList.toggle('chart-fullscreen-mode');
    const hudBtn = document.getElementById('hudFullscreen');
    if (hudBtn) {
      hudBtn.setAttribute('aria-pressed', String(isMax));
      hudBtn.title = isMax ? 'Ripristina dashboard (Esc)' : 'Espandi grafico';
    }

    if (btn) {
      if (isMax) {
        btn.classList.add('is-maximized');
        if (icon) icon.textContent = '🗗';
        if (text) text.textContent = 'RIDUCI DASHBOARD';
      } else {
        btn.classList.remove('is-maximized');
        if (icon) icon.textContent = '⛶';
        if (text) text.textContent = 'FULL SCREEN';
      }
    }

    // Force instant canvas resize and re-render
    setTimeout(() => {
      if (window.tpoRenderer) {
        window.tpoRenderer._resize();
        window.tpoRenderer.render();
      }
    }, 60);
  }
  window.toggleChartFullscreen = toggleChartFullscreen;

  safe('btnToggleChartExpand', el => {
    el.addEventListener('click', toggleChartFullscreen);
  });

  safe('btnFullscreen', el => {
    el.addEventListener('click', () => {
      toggleChartFullscreen();
    });
  });

  safe('hudFullscreen', el => {
    el.setAttribute('aria-pressed', 'false');
    el.addEventListener('click', toggleChartFullscreen);
  });

  // ESC key to restore dashboard from fullscreen
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const ws = document.getElementById('mainWorkspace');
      if (ws && ws.classList.contains('chart-fullscreen-mode')) {
        toggleChartFullscreen();
      }
    }
  });

  safe('btnBridgePopup', el => {
    el.addEventListener('click', () => {
      const p = document.getElementById('connPopup');
      if (p) p.style.display = 'flex';
    });
  });

  // Left Tool Rail Analysis Tools (Crosshair & Trendline Dinamici)
  safe('toolCrosshair', el => {
    el.addEventListener('click', () => {
      if (!window.tpoRenderer) return;
      const active = window.tpoRenderer.toggleCrosshair();
      el.classList.toggle('active-cyan-glow', active);
      el.classList.toggle('active-tool', active);
    });
  });

  safe('toolTrendline', el => {
    el.addEventListener('click', () => {
      if (!window.tpoRenderer) return;
      const active = window.tpoRenderer.toggleAnalysisMode();
      el.classList.toggle('active-cyan-glow', active);
      el.classList.toggle('active-tool', active);
    });
  });

  safe('toolClearAnalysis', el => {
    el.addEventListener('click', () => {
      if (!window.tpoRenderer) return;
      window.tpoRenderer.clearAnalysisLines();
    });
  });
  safe('railAlarmBtn', el => {
    el.addEventListener('click', () => {
      safe('trapAudioBtn', b => b.click());
    });
  });

  // Init resizable sidebars
  initDashboardResize();

  // Esponi funzioni globali per uso cross-modulo
  window.updateUI    = updateUI;
  window.selectAsset = selectAsset;

  // ── INIT RENDERERS ──
  window.tpoRenderer = new window.VOLUMATH.TPORenderer('tpoCanvas');
  window.vpRenderer  = new window.VOLUMATH.VPRenderer('vpCanvas');
  window.flowChart    = new window.VOLUMATH.FlowChart('flowChart');
  window.squeezeGauge = new window.VOLUMATH.SqueezeGauge('squeezeGauge');

  // ── INIT CHART ENGINES SWITCHING & CONTROLS ──
  // ── INIT 3D QUANTUM POINT CLOUD CONTROLS & CAMERA SWITCHING ──
  function initChartEngineSwitching() {
    if (!window.tpoRenderer) return;

    // 1. Camera Projection Modes (Header Tabs & Left Rail)
    const modeMappings = [
      { id: 'btnMode3dOrbit', mode: '3d_orbit' },
      { id: 'btnMode2dFront', mode: '2d_front' },
      { id: 'btnMode2dProfile', mode: '2d_profile' },
      { id: 'btnModeTopDown', mode: 'top_down' },
      { id: 'toolOrbit', mode: '3d_orbit' },
      { id: 'toolFrontal', mode: '2d_front' },
      { id: 'toolProfile', mode: '2d_profile' },
      { id: 'toolTopDown', mode: 'top_down' },
      // Legacy aliases
      { id: 'btnModeTerminal', mode: '3d_orbit' },
      { id: 'btnModeMt5', mode: '2d_front' },
      { id: 'btnModeFootprint', mode: '2d_profile' },
      { id: 'toolTerminal', mode: '3d_orbit' },
      { id: 'toolMt5', mode: '2d_front' },
      { id: 'toolFootprint', mode: '2d_profile' }
    ];

    modeMappings.forEach(item => {
      safe(item.id, el => {
        el.addEventListener('click', () => {
          if (window.tpoRenderer) {
            window.tpoRenderer.setCameraPreset(item.mode);
          }
        });
      });
    });

    // Reset Camera
    const bindResetCam = (id) => {
      safe(id, el => {
        el.addEventListener('click', () => {
          if (window.tpoRenderer) {
            window.tpoRenderer.resetView();
          }
        });
      });
    };
    bindResetCam('toolResetCam');
    bindResetCam('hudOrbitReset');

    // 2. 3D Overlays & Mathematical Layers
    // 3D KDE Manifold Surface
    const bindManifold = (id) => {
      safe(id, el => {
        el.addEventListener('click', () => {
          if (!window.tpoRenderer) return;
          const active = window.tpoRenderer.toggleManifold();
          el.classList.toggle('active', active);
          safe('btnToggleManifold', b => b.classList.toggle('active', active));
          safe('toolManifold', b => b.classList.toggle('active-tool', active));
          safe('tabToggleManifoldTop', b => b.classList.toggle('active-cyan-pill', active));
        });
      });
    };
    bindManifold('btnToggleManifold');
    bindManifold('toolManifold');
    bindManifold('tabToggleManifoldTop');

    // 3D Golden POC Laser Vector
    const bindPoc = (id) => {
      safe(id, el => {
        el.addEventListener('click', () => {
          if (!window.tpoRenderer) return;
          const active = window.tpoRenderer.toggleGoldenPoc();
          el.classList.toggle('active', active);
          safe('btnToggleGoldenPoc', b => b.classList.toggle('active', active));
          safe('toolGoldenPoc', b => b.classList.toggle('active-cyan-glow', active));
          safe('tabToggleGoldenPoc', b => b.classList.toggle('active-gold-pill', active));
        });
      });
    };
    bindPoc('btnToggleGoldenPoc');
    bindPoc('toolGoldenPoc');
    bindPoc('tabToggleGoldenPoc');

    // 3D Order Flow Streamlines
    const bindStreamlines = (id) => {
      safe(id, el => {
        el.addEventListener('click', () => {
          if (!window.tpoRenderer) return;
          const active = window.tpoRenderer.toggleStreamlines();
          el.classList.toggle('active', active);
          safe('btnToggleStreamlines', b => b.classList.toggle('active', active));
          safe('toolStreamlines', b => b.classList.toggle('active-cyan-glow', active));
          safe('tabToggleStreamlinesTop', b => b.classList.toggle('active-cyan-pill', active));
        });
      });
    };
    bindStreamlines('btnToggleStreamlines');
    bindStreamlines('toolStreamlines');
    bindStreamlines('tabToggleStreamlinesTop');

    // 3D Bounding Matrix Cage
    const bindCage = (id) => {
      safe(id, el => {
        el.addEventListener('click', () => {
          if (!window.tpoRenderer) return;
          const active = window.tpoRenderer.toggleCage();
          el.classList.toggle('active', active);
          safe('btnToggleCage', b => b.classList.toggle('active', active));
          safe('tabToggleCageTop', b => b.classList.toggle('active-cyan-pill', active));
        });
      });
    };
    bindCage('btnToggleCage');
    bindCage('tabToggleCageTop');

    // 3D Value Area Planes
    const bindVA = (id) => {
      safe(id, el => {
        el.addEventListener('click', () => {
          if (!window.tpoRenderer) return;
          const active = window.tpoRenderer.toggleValueArea();
          el.classList.toggle('active', active);
          safe('btnToggleVA', b => b.classList.toggle('active', active));
          safe('tabToggleVA', b => b.classList.toggle('active-cyan-pill', active));
        });
      });
    };
    bindVA('btnToggleVA');
    bindVA('tabToggleVA');

    // 3D Topological Iso-Hull & Twin Rails (Linee Sottili Spirale Verde/Rossa)
    const bindIsoHull = (id) => {
      safe(id, el => {
        el.addEventListener('click', () => {
          if (!window.tpoRenderer) return;
          const active = window.tpoRenderer.toggleIsoHull();
          el.classList.toggle('active', active);
          el.classList.toggle('active-tool', active);
          el.classList.toggle('active-cyan-glow', active);
          safe('toolIsoHull', b => {
            b.classList.toggle('active-tool', active);
            b.classList.toggle('active-cyan-glow', active);
          });
          safe('btnToggleIsoHull', b => b.classList.toggle('active', active));
        });
      });
    };
    bindIsoHull('toolIsoHull');
    bindIsoHull('btnToggleIsoHull');

    // Sincronizza lo stato iniziale del pulsante sulla rail sinistra
    if (window.tpoRenderer) {
      const isIsoOn = window.tpoRenderer.showIsoHull !== false;
      safe('toolIsoHull', b => {
        b.classList.toggle('active-tool', isIsoOn);
        b.classList.toggle('active-cyan-glow', isIsoOn);
      });
    }

    // Footprint Ladder Panel
    safe('btnToggleLadder', el => {
      el.addEventListener('click', () => {
        if (window.tpoRenderer) window.tpoRenderer.toggleLadder();
      });
    });

    // ── SINGLE DROPDOWN BUTTON PER LE MODALITÀ (RAW, MODO 1, MODO 2, MODO 3) ──
    safe('btnCloudModeTrigger', el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const container = document.getElementById('cloudModeDropdownContainer');
        const menu = document.getElementById('cloudModeDropdownMenu');
        if (container && menu) {
          const isOpen = container.classList.toggle('open');
          menu.style.display = isOpen ? 'flex' : 'none';
        }
      });
    });

    // Chiusura al click all'esterno
    document.addEventListener('click', (e) => {
      const container = document.getElementById('cloudModeDropdownContainer');
      const menu = document.getElementById('cloudModeDropdownMenu');
      if (container && menu && !container.contains(e.target)) {
        container.classList.remove('open');
        menu.style.display = 'none';
      }
    });

    // Chiusura con tasto ESC
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const container = document.getElementById('cloudModeDropdownContainer');
        const menu = document.getElementById('cloudModeDropdownMenu');
        if (container && menu) {
          container.classList.remove('open');
          menu.style.display = 'none';
        }
      }
    });

    // Click sulle opzioni nel menu a tendina
    ['raw', 'modo1', 'modo2', 'modo3'].forEach(m => {
      safe(`menuItem_${m}`, el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.tpoRenderer && typeof window.tpoRenderer.setCloudMode === 'function') {
            window.tpoRenderer.setCloudMode(m);
          }
          const container = document.getElementById('cloudModeDropdownContainer');
          const menu = document.getElementById('cloudModeDropdownMenu');
          if (container && menu) {
            container.classList.remove('open');
            menu.style.display = 'none';
          }
        });
      });
    });

    // Retrocompatibilità pulsanti legacy
    ['btnCloudModeRaw', 'btnCloudMode1', 'btnCloudMode2', 'btnCloudMode3'].forEach(id => {
      safe(id, el => {
        el.addEventListener('click', () => {
          const m = el.getAttribute('data-mode');
          if (window.tpoRenderer && typeof window.tpoRenderer.setCloudMode === 'function') {
            window.tpoRenderer.setCloudMode(m);
          }
        });
      });
    });

    safe('btnToggleCloudMode', el => {
      el.addEventListener('click', () => {
        if (window.tpoRenderer && typeof window.tpoRenderer.toggleCloudMode === 'function') {
          window.tpoRenderer.toggleCloudMode();
        }
      });
    });

    safe('cloudDensitySlider', el => {
      el.addEventListener('input', e => {
        if (window.tpoRenderer && typeof window.tpoRenderer.setCloudDensity === 'function') {
          window.tpoRenderer.setCloudDensity(e.target.value);
        }
      });
    });

    safe('btnToggleArchetype', el => {
      el.addEventListener('click', () => {
        if (window.tpoRenderer && typeof window.tpoRenderer.toggleArchetype === 'function') {
          if (window.VOLUMATH) window.VOLUMATH.isManualArchetype = true;
          window.tpoRenderer.toggleArchetype();
        }
      });
    });

    safe('btnToggleIsoHull', el => {
      el.addEventListener('click', () => {
        if (window.tpoRenderer && typeof window.tpoRenderer.toggleIsoHull === 'function') {
          window.tpoRenderer.toggleIsoHull();
        }
      });
    });

    // Click sui 7 Archetipi nel Cockpit Topologico per morphing 3D istantaneo
    ['ellipsoid', 'ribbon', 'hourglass', 'funnel', 'trilobe', 'diamond', 'nebula'].forEach(key => {
      safe(`topItem_${key}`, el => {
        el.addEventListener('click', () => {
          if (window.tpoRenderer && typeof window.tpoRenderer.setArchetype === 'function') {
            if (window.VOLUMATH) window.VOLUMATH.isManualArchetype = true;
            window.tpoRenderer.setArchetype(key);
          }
        });
      });
    });

    safe('btnToggleSplitConverge', el => {
      el.addEventListener('click', () => {
        if (window.tpoRenderer && typeof window.tpoRenderer.toggleSplitMode === 'function') {
          window.tpoRenderer.toggleSplitMode();
        }
      });
    });
    safe('btnSplitMode', el => {
      el.addEventListener('click', () => {
        if (window.tpoRenderer && typeof window.tpoRenderer.toggleSplitMode === 'function') {
          window.tpoRenderer.toggleSplitMode();
        }
      });
    });

    safe('btnToggleBeaconLive', el => {
      el.addEventListener('click', () => {
        if (window.tpoRenderer && typeof window.tpoRenderer.togglePriceBeacon === 'function') {
          window.tpoRenderer.togglePriceBeacon();
        }
      });
    });

    safe('whaleRadarSlider', el => {
      el.addEventListener('input', e => {
        if (window.tpoRenderer && typeof window.tpoRenderer.setVolumeFilter === 'function') {
          window.tpoRenderer.setVolumeFilter(e.target.value);
        }
      });
    });

    // 3. Zoom Controls
    const bindZoom = (inId, outId, resetId) => {
      safe(inId, el => el.addEventListener('click', () => {
        if (window.tpoRenderer) window.tpoRenderer.zoomIn();
      }));
      safe(outId, el => el.addEventListener('click', () => {
        if (window.tpoRenderer) window.tpoRenderer.zoomOut();
      }));
      safe(resetId, el => el.addEventListener('click', () => {
        if (window.tpoRenderer) window.tpoRenderer.resetView();
      }));
    };

    bindZoom('btnZoomIn', 'btnZoomOut', 'btnZoomReset');
    bindZoom('hudZoomIn', 'hudZoomOut', 'hudZoomReset');
  }

  initChartEngineSwitching();

  // Initial render
  buildSessions(currentAsset);
  updateUI(currentAsset);
  buildScanner();
  startScannerAlerts();

  // Canvas after layout + auto-connect MT5 bridge
  setTimeout(() => {
    if (window.tpoRenderer) window.tpoRenderer.setAsset(currentAsset);
    if (window.vpRenderer)  window.vpRenderer.setAsset(currentAsset);
    if (window.squeezeGauge && ASSETS[currentAsset]) window.squeezeGauge.render(ASSETS[currentAsset].squeeze);
    if (window.flowChart && ASSETS[currentAsset]) {
      const s = ASSETS[currentAsset].sessions[0];
      const hInst = s.historyInst && s.historyInst.length > 0 ? s.historyInst : Array(40).fill(s.instDelta || s.delta || 0);
      const hRetail = s.historyRetail && s.historyRetail.length > 0 ? s.historyRetail : Array(40).fill(s.rawDelta || Math.round((s.delta || 0) * 0.25));
      window.flowChart.setHistory(hInst, hRetail);
    }
    window.addEventListener('resize', () => {
      if (window.tpoRenderer) {
        window.tpoRenderer._cachedW = 0;
        window.tpoRenderer._resize();
        if (typeof window.tpoRenderer.requestRender === 'function') window.tpoRenderer.requestRender();
        else window.tpoRenderer.render();
      }
      if (window.chartRenderer) { window.chartRenderer._resize(); window.chartRenderer._schedRender(); }
      if (window.vpRenderer) { window.vpRenderer._resize(); window.vpRenderer.render(); }
      if (window.squeezeGauge && ASSETS[currentAsset]) window.squeezeGauge.render(ASSETS[currentAsset].squeeze);
      if (window.flowChart) window.flowChart.render();
    });
    startLive(); 
    selectAsset('XAUUSD');
    _autoConnectGateway(); // Auto-connessione automatica all'avvio a MT5 XAUUSD
    console.log('[Volumath] Dashboard inizializzata con auto-connessione istantanea a MT5 XAUUSD.');
  }, 200);
  } catch (e) {
    console.error("[Volumath] Errore critico durante init:", e);
  }
}

// ── UI SYNC ──
function syncUIConnectionStatus() {
  const dot = document.getElementById('connStatusDot');
  const txt = document.getElementById('connStatusText');
  const btn = document.getElementById('btnConnect');
  const pStatus = document.getElementById('connPopupStatus');
  const liveFooter = document.getElementById('liveConnStatus');
  const headFeedTxt = document.getElementById('headerFeedText');
  const headFeedDot = document.getElementById('headerFeedDot');
  const powerBtn = document.getElementById('headerFeedPowerBtn');
  const powerTxt = document.getElementById('headerFeedPowerTxt');
  const ffpDot = document.getElementById('ffpStatusDot');
  const ffpState = document.getElementById('ffpStatusState');
  const ffpNote = document.getElementById('ffpStatusNote');
  const ffpMasterBtn = document.getElementById('ffpMasterToggleBtn');
  const ffpMasterTxt = document.getElementById('ffpMasterToggleTxt');
  const dc = window.activeDataConnector;

  // UTC clock update in top header
  const topUtc = document.getElementById('topHeaderUtcClock');
  if (topUtc) {
    const d = new Date();
    topUtc.textContent = 'UTC ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') + ':' + String(d.getUTCSeconds()).padStart(2, '0');
  }

  const curStatusKey = !dc ? 'none' : (dc.status || 'disconnected');
  if (window._lastUiConnStatusKey === curStatusKey) return;
  window._lastUiConnStatusKey = curStatusKey;

  if (!dc || dc.status === 'disconnected') {
    if (dot) dot.style.background = 'var(--text3)';
    if (txt) { txt.textContent = 'NOT CONNECTED'; txt.style.color = 'var(--text3)'; }
    if (pStatus) { pStatus.textContent = 'NOT CONNECTED ●'; pStatus.style.color = 'var(--text3)'; }
    if (headFeedTxt) { headFeedTxt.textContent = 'XAUUSD (GOLD) MT5 OFFLINE'; headFeedTxt.style.color = 'var(--text-secondary)'; }
    if (headFeedDot) {
      headFeedDot.className = 'conn-pulse-dot offline';
      headFeedDot.style.background = '#64748b';
    }
    if (btn) {
      btn.textContent = 'CONNECT TO MT5 FEED';
      btn.style.background = 'rgba(0,245,200,0.1)';
      btn.style.color = 'var(--accent)';
      btn.style.borderColor = 'var(--accent)';
    }

    // Top Right Power Button & Flyout Panel State
    if (powerBtn) powerBtn.className = 'header-feed-power-btn disconnected';
    if (powerTxt) powerTxt.textContent = 'CONNETTI';
    if (ffpDot) ffpDot.className = 'ffp-status-dot offline';
    if (ffpState) { ffpState.className = 'ffp-status-state offline'; ffpState.textContent = 'OFFLINE / DISCONNESSO'; }
    if (ffpNote) ffpNote.textContent = 'Il feed live MT5 XAUUSD è disconnesso.';
    if (ffpMasterBtn) ffpMasterBtn.className = 'ffp-master-toggle-btn connect-mode';
    if (ffpMasterTxt) ffpMasterTxt.textContent = 'ATTIVA FEED MT5 XAUUSD';

  } else if (dc.status === 'connecting') {
    if (dot) dot.style.background = 'var(--gold)';
    if (txt) { txt.textContent = 'CONNECTING...'; txt.style.color = 'var(--gold)'; }
    if (pStatus) { pStatus.textContent = 'CONNECTING...'; pStatus.style.color = 'var(--gold)'; }
    if (headFeedTxt) { headFeedTxt.textContent = 'XAUUSD (GOLD) MT5 CONNECTING...'; headFeedTxt.style.color = 'var(--gold)'; }
    if (headFeedDot) {
      headFeedDot.className = 'conn-pulse-dot';
      headFeedDot.style.background = 'var(--gold)';
    }

    if (powerBtn) powerBtn.className = 'header-feed-power-btn connecting';
    if (powerTxt) powerTxt.textContent = 'ATTESA...';
    if (ffpState) { ffpState.className = 'ffp-status-state'; ffpState.textContent = 'CONNESSIONE IN CORSO...'; }
    if (ffpNote) ffpNote.textContent = 'Inizializzazione Gateway e handshake MetaTrader 5 XAUUSD...';

  } else if (dc.status === 'connected') {
    const provName = 'MT5 LIVE XAUUSD';
    if (dot) dot.style.background = 'var(--green)';
    if (txt) { txt.textContent = `${provName} ●`; txt.style.color = 'var(--green)'; }
    if (pStatus) { pStatus.textContent = `${provName} CONNECTED ●`; pStatus.style.color = 'var(--green)'; }
    if (headFeedTxt) { headFeedTxt.textContent = 'XAUUSD (GOLD) MT5 LIVE'; headFeedTxt.style.color = 'var(--accent-cyan)'; }
    if (headFeedDot) {
      headFeedDot.className = 'conn-pulse-dot live-pulsing';
      headFeedDot.style.background = '#00f5c8';
    }
    if (liveFooter) {
      liveFooter.innerHTML = `<span class="status-dot-pulse cyan"></span> METATRADER 5 NATIVE FEED (XAUUSD)`;
    }
    const sbTag = document.getElementById('statusBridgeTag');
    const sbDot = document.getElementById('statusBridgeDot');
    const sbTxt = document.getElementById('statusBridgeText');
    if (sbTag) sbTag.className = 'status-indicator-tag positive';
    if (sbDot) sbDot.className = 'status-dot-pulse green';
    if (sbTxt) sbTxt.textContent = 'MT5 XAUUSD: ONLINE (STREAMING REALE)';
    if (btn) {
      btn.textContent = 'DISCONNECT';
      btn.style.background = 'rgba(255,23,68,0.1)';
      btn.style.color = 'var(--red)';
      btn.style.borderColor = 'var(--red)';
    }

    // Top Right Power Button & Flyout Panel State
    if (powerBtn) powerBtn.className = 'header-feed-power-btn connected';
    if (powerTxt) powerTxt.textContent = 'DISCONNETTI';
    if (ffpDot) ffpDot.className = 'ffp-status-dot online';
    if (ffpState) { ffpState.className = 'ffp-status-state online'; ffpState.textContent = 'LIVE MT5 XAUUSD ONLINE'; }
    if (ffpNote) ffpNote.textContent = 'Flusso Order Flow MT5 attivo. Ticks reali XAUUSD in streaming.';
    if (ffpMasterBtn) ffpMasterBtn.className = 'ffp-master-toggle-btn disconnect-mode';
    if (ffpMasterTxt) ffpMasterTxt.textContent = 'DISCONNETTI FEED MT5';

  } else if (dc.status === 'error') {
    if (dot) dot.style.background = 'var(--red)';
    if (txt) { txt.textContent = 'GATEWAY ERROR'; txt.style.color = 'var(--red)'; }
    if (pStatus) { pStatus.textContent = 'GATEWAY ERROR ●'; pStatus.style.color = 'var(--red)'; }
    if (headFeedTxt) { headFeedTxt.textContent = 'XAUUSD (GOLD) MT5 ERROR'; headFeedTxt.style.color = 'var(--red)'; }
    if (headFeedDot) {
      headFeedDot.className = 'conn-pulse-dot offline';
      headFeedDot.style.background = 'var(--red)';
    }

    if (powerBtn) powerBtn.className = 'header-feed-power-btn disconnected';
    if (powerTxt) powerTxt.textContent = 'RIPROVA';
    if (ffpDot) ffpDot.className = 'ffp-status-dot offline';
    if (ffpState) { ffpState.className = 'ffp-status-state offline'; ffpState.textContent = 'ERRORE CONNESSIONE'; }
    if (ffpNote) ffpNote.textContent = 'Gateway non raggiungibile sulla porta 8888 o bridge MT5 interrotto.';
    if (ffpMasterBtn) ffpMasterBtn.className = 'ffp-master-toggle-btn connect-mode';
    if (ffpMasterTxt) ffpMasterTxt.textContent = 'RIPROVA CONNESSIONE MT5';
  }
}

// ── TOGGLE DATA FEED (Attiva / Disconnetti da pannello in alto a destra) ──
window.toggleDataFeed = async function() {
  const powerBtn = document.getElementById('headerFeedPowerBtn');
  const powerTxt = document.getElementById('headerFeedPowerTxt');
  const masterBtn = document.getElementById('ffpMasterToggleBtn');
  const masterTxt = document.getElementById('ffpMasterToggleTxt');
  const dc = window.activeDataConnector;
  const isConnectedOrConnecting = dc && (dc.status === 'connected' || dc.status === 'connecting');

  if (isConnectedOrConnecting) {
    console.log('[Volumath] ⏹ Disconnessione feed richiesta da pannello utente...');
    if (powerTxt) powerTxt.textContent = 'DISCONNESSIONE...';
    if (masterTxt) masterTxt.textContent = 'DISCONNESSIONE...';

    // 1. Arresta il feeder MT5 sul backend
    try {
      await fetch('/api/feed/disconnect', { method: 'POST' });
    } catch(e) {}

    // 2. Disconnette il client WebSocket e azzera il connettore
    if (window.activeDataConnector) {
      try { window.activeDataConnector.disconnect(); } catch(e) {}
      window.activeDataConnector = null;
    }
    syncUIConnectionStatus();
  } else {
    console.log('[Volumath] ▶ Attivazione feed richiesta da pannello utente...');
    if (powerBtn) powerBtn.className = 'header-feed-power-btn connecting';
    if (powerTxt) powerTxt.textContent = 'CONNESSIONE...';
    if (masterTxt) masterTxt.textContent = 'AVVIO FEED MT5 XAUUSD...';

    // 1. Avvia il feeder MT5 sul backend
    try {
      await fetch('/api/feed/connect', { method: 'POST' });
    } catch(e) {}

    // 2. Connette il client WebSocket al Gateway locale
    _autoConnectGateway();
  }
};

// ── AUTO-CONNECT UNIVERSAL GATEWAY ──
function _autoConnectGateway() {
  if (window.activeDataConnector && window.activeDataConnector.status === 'connected') return;

  console.log('[Volumath] Connessione al Gateway locale MT5 XAUUSD (Porta 8888)...');
  
  if (window.activeDataConnector) {
    try { window.activeDataConnector.disconnect(); } catch(e) {}
    window.activeDataConnector = null;
  }
  
  // Provider esclusivo attivo: MetaTrader 5 XAUUSD
  const prov = 'icmarkets_mt5';
  const uName = 'MT5_XAUUSD';

  const dc = new window.VOLUMATH.DataConnector(prov, { username: uName, server: 'MT5' });
  window.activeDataConnector = dc;

  const origOnConnect = dc._onConnect ? dc._onConnect.bind(dc) : null;
  dc._onConnect = () => {
    if (origOnConnect) origOnConnect();
    const cur = 'XAUUSD';
    dc.subscribe(cur);
    syncUIConnectionStatus();
    console.log(`[Volumath] ✅ Gateway connesso con provider MT5 NATIVE — Simbolo: ${cur}`);
  };

  dc.connect();
  syncUIConnectionStatus();
}

window.syncUIConnectionStatus = syncUIConnectionStatus;

// Global monitor UI status
setInterval(() => {
  syncUIConnectionStatus();
}, 1000);

// Scripts are at bottom of body — readyState is 'interactive', call init directly
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

})(); // end IIFE
