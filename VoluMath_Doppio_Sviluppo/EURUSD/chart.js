// chart.js — Volumath Institutional Order Flow Engine (V3)
(function(){
'use strict';

// ── 1. Order Flow Data Engine ─────────────────────────────────────
function generateFootprint(o, h, l, c, totalVol, isBull, tickSize) {
  const ticks = {};
  let maxV = 0, pocPrice = o;
  let runningVol = 0;

  // We ensure the prices map cleanly to tickSize increments
  const startP = Math.floor(l / tickSize) * tickSize;
  const endP = Math.ceil(h / tickSize) * tickSize;
  const prices = [];
  for (let p = startP; p <= endP + 0.0001; p += tickSize) {
    prices.push(parseFloat(p.toFixed(5)));
  }

  // Distribute volume
  const levels = prices.length;
  prices.forEach((p) => {
    // Volume curves around the center of the body
    const bodyCenter = (o + c) / 2;
    const dist = Math.abs(p - bodyCenter);
    const weight = Math.max(0.1, 1 - (dist / ((h - l) || tickSize)));
    
    let lvlVol = (totalVol / levels) * weight;
    lvlVol = Math.max(0, Math.round(lvlVol));

    // Skew Bid/Ask based on candle direction - Deterministic
    let askRatio = isBull ? 0.6 : 0.4;
    if (p > Math.max(o, c)) askRatio = isBull ? 0.8 : 0.2; // upper wick
    if (p < Math.min(o, c)) askRatio = isBull ? 0.8 : 0.2; // lower wick

    const ask = Math.round(lvlVol * askRatio);
    const bid = Math.round(lvlVol - ask);
    const total = ask + bid;

    ticks[p] = { bid, ask, total };
    runningVol += total;

    if (total > maxV) {
      maxV = total;
      pocPrice = p;
    }
  });

  // Calculate Value Area (70% around POC)
  let vaVol = ticks[pocPrice].total;
  const targetVaVol = runningVol * 0.70;
  let valHigh = pocPrice, valLow = pocPrice;
  let pIdx = prices.indexOf(pocPrice);
  let upIdx = pIdx + 1, dnIdx = pIdx - 1;

  while (vaVol < targetVaVol && (upIdx < prices.length || dnIdx >= 0)) {
    const upV = upIdx < prices.length ? ticks[prices[upIdx]].total : -1;
    const dnV = dnIdx >= 0 ? ticks[prices[dnIdx]].total : -1;
    if (upV >= dnV && upV !== -1) {
      vaVol += upV;
      valHigh = prices[upIdx];
      upIdx++;
    } else if (dnV !== -1) {
      vaVol += dnV;
      valLow = prices[dnIdx];
      dnIdx--;
    } else {
      break;
    }
  }

  // Calculate diagonal imbalances
  for (let i = 1; i < prices.length; i++) {
    const currP = prices[i];
    const prevP = prices[i - 1];
    const currAsk = ticks[currP].ask;
    const prevBid = ticks[prevP].bid;
    
    // ATAS ratio is typically > 300%
    ticks[currP].askImb = (currAsk > prevBid * 3.0 && currAsk > 15);
    ticks[prevP].bidImb = (prevBid > currAsk * 3.0 && prevBid > 15);
  }

  return { ticks, prices, pocPrice, valHigh, valLow, maxV, runningVol };
}

function genCandles(asset, count) {
  const a = window.VOLUMATH.ASSETS[asset];
  if (!a) return [];
  const tickSize = a.tickSize || 0.25;
  let p = a.price || 15000; 
  const temp = [];

  for (let i = 0; i < count; i++) {
    const o = p + (Math.random() - 0.5) * tickSize * 10;
    const c = o + (Math.random() - 0.5) * tickSize * 8;
    const h = Math.max(o, c) + Math.random() * tickSize * 5;
    const l = Math.min(o, c) - Math.random() * tickSize * 5;
    const v = 5000 + Math.random() * 20000;
    const isBull = c >= o;
    const delta = (Math.random() - 0.45) * v * 0.4;
    
    temp.push({
      o, h, l, c, v: Math.round(v), delta: Math.round(delta), bull: isBull,
      fp: generateFootprint(o, h, l, c, v, isBull, tickSize)
    });
    p = o;
  }
  return temp.reverse();
}

// ── 2. Professional Canvas Renderer ───────────────────────────────
class CandlestickRenderer {
  constructor(id) {
    this.el = document.getElementById(id);
    if (!this.el) return;
    this.ctx = this.el.getContext('2d', { alpha: false }); // Opaque for perf
    this.asset = 'EURUSD';
    this.mode = 'candle';
    this.data = [];
    this.visibleCount = 60;
    this.offset = 0;
    this.offsetY = 0; // Vertical pan in pixels
    this.yScale = 1.0; // Vertical zoom multiplier
    this._mouse = null;
    this._raf = null;
    this._drag = { active: false, startX: 0, startY: 0, startOff: 0, startOffY: 0 };
    this._dragY = { active: false, startY: 0, startScale: 1.0 };
    
    // Session Volume Profile User Options State
    this.vpSettings = {
      enabled: true,
      vaPercent: 0.70,
      opacity: 0.85,
      widthPercent: 0.35, // VP takes up max 35% of session width (dynamic)
      colors: [ // Heatmap Palette default
        '#1a0533','#2A0A4A','#3A0CA3','#480CA8',
        '#560BAD','#7209B7','#B5179E','#F72585',
        '#F8961E','#F9C74F','#90BE6D','#43AA8B',
        '#277DA1','#1E88E5','#00B4D8','#00E5FF'
      ],
      colorMode: 'intensity', // 'va' (Value Area based) or 'intensity' (Heatmap)
      colorVA: '#00E5FF',     // Neon Cyan
      colorOutVA: '#273248',  // Deep Slate
      pocColor: '#FFC107',    // Amber Gold
      pocWidth: 2,
      vaLineColor: '#00E5FF',
      vaLineStyle: 'dashed',
      vaLineWidth: 1,
      align: 'left',          // 'left' (Left-to-Right) or 'right' (Right-to-Left)
      style3D: true           // Enable premium Glass shader
    };
    
    // TPO User Options State
    this.tpoSettings = {
      enabled: true,
      vaPercent: 0.70,
      opacity: 1.0,
      colors: [ // Pro Heatmap Palette default
        '#2A0A4A','#3A0CA3','#480CA8','#560BAD',
        '#7209B7','#B5179E','#F72585','#F8961E',
        '#F9C74F','#90BE6D','#43AA8B','#4D908E',
        '#577590','#277DA1','#1E88E5','#00E5FF'
      ],
      pocColor: '#FFD700',
      pocStyle: 'solid',
      pocWidth: 2,
      vahColor: '#FFFFFF',
      vahStyle: 'dashed',
      vahWidth: 1,
      valColor: '#FFFFFF',
      valStyle: 'dashed',
      valWidth: 1
    };
    // Initialize options state (from before)
    // ── end constructor settings additions ──

    // Institutional ATAS Theme Palette (Defaults)
    this.theme = {
      bgTop: '#04060d',
      bgBot: '#080e1a',
      grid: '#181820',
      text: '#808090',
      bullFill: 'rgba(0, 191, 255, 0.15)',
      bearFill: 'rgba(255, 0, 85, 0.15)',
      bullColor: '#00BFFF',
      bearColor: '#FF0055',
      pocBorder: '#FFD700',
      vaBg: 'rgba(255, 255, 255, 0.05)',
      askImbTxt: '#FFFFFF',
      askImbBg: '#00BFFF',
      bidImbTxt: '#FFFFFF',
      bidImbBg: '#FF0055',
      volPane: 'rgba(30, 30, 40, 0.6)'
    };
    
    // User Options Overrides (bound to UI panel)
    this.options = {
      bullFill: '#00e676',
      bearFill: '#ff1744',
      bullColor: '#009e50',
      bearColor: '#b01030',
      bgStyle: 'gradient',
      bgColor: '#04060d',
      bgTop: '#04060d',
      bgBot: '#080e1a',
      gridHorzShow: false,
      gridHorzColor: '#FFFFFF',
      gridHorzOpacity: 0.05,
      gridHorzStyle: 'dashed',
      gridHorzWidth: 1,
      gridVertShow: false,
      gridVertColor: '#FFFFFF',
      gridVertOpacity: 0.05,
      gridVertStyle: 'dashed',
      gridVertWidth: 1,
      axisTextColor: '#dcdce6',
      crosshairColor: '#FFFFFF',
      crosshairOpacity: 0.15,
      crosshairStyle: 'dashed',
      crosshairWidth: 1,
      tooltipBgColor: '#0A0A0C',
      tooltipBgOpacity: 0.9,
      tooltipTextColor: '#dcdce6',
      overlayProfile: 'none',
      overlayAnchor: 'left',
      showSessions: true,
      fpBull: '#00bfa5',
      fpBear: '#ff5252',
      fpText: '#dcdce6',
      fpPoc: '#ffd700',
      // Imbalance customization
      fpAskImbBg: '#00BFFF',
      fpBidImbBg: '#FF0055',
      fpAskImbTxt: '#FFFFFF',
      fpBidImbTxt: '#FFFFFF',
      // Cell border & VA background
      fpCellBorder: '#1a1a2e',
      fpVaBg: '#1a2040',
      sessionType: 'daily',
      sessLineColor: '#6478A0',
      sessLineOpacity: 0.2,
      sessLineStyle: 'dashed',
      sessLineWidth: 1,
      sessTextColor: '#6478A0',
      sessTextOpacity: 0.4,
      sessTextLabel: 'SESSION',
      sessTextGlow: false,
      sessBgColor: '#FFFFFF',
      sessBgOpacity: 0.015
    };

    // Load persisted settings from localStorage
    this._loadSettings();

    this._bind();
    this._resize();
  }

  // ── Persistence: Save/Load all user settings to localStorage ──
  _loadSettings() {
    try {
      const saved = localStorage.getItem('volumath_chart_options');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.options) Object.assign(this.options, parsed.options);
        if (parsed.tpoSettings) Object.assign(this.tpoSettings, parsed.tpoSettings);
      }
    } catch(e) { /* ignore corrupt data */ }
  }

  saveSettings() {
    try {
      localStorage.setItem('volumath_chart_options', JSON.stringify({
        options: this.options,
        tpoSettings: this.tpoSettings
      }));
    } catch(e) { /* quota exceeded */ }
  }

  _clamp(off) {
    const min = -Math.floor(this.visibleCount * 0.4);
    const max = Math.max(0, (this.data.length || 1) - this.visibleCount);
    return Math.max(min, Math.min(max, off));
  }

  _resize() {
    const el = this.el; if (!el) return;
    const dpr = window.devicePixelRatio || 1;
    const r = el.getBoundingClientRect();
    const W = r.width || 1400, H = r.height || 680;
    el.width = Math.round(W * dpr); el.height = Math.round(H * dpr);
    el.style.width = W + 'px'; el.style.height = H + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._W = W; this._H = H;
  }

  _bind() {
    const el = this.el; if (!el) return;
    el.style.cursor = 'crosshair';
    el.style.userSelect = 'none';
    el.style.touchAction = 'none';

    el.addEventListener('wheel', e => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const frac = (e.clientX - r.left) / r.width;
      const old = this.visibleCount;
      const delta = e.deltaY > 0 ? 4 : -4;
      this.visibleCount = Math.max(5, Math.min(this.data.length || 250, old + delta));
      this.offset = this._clamp(Math.round(this.offset + (this.visibleCount - old) * (1 - frac)));
      this._schedRender();
    }, { passive: false });

    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId);
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      
      if (x > this._W - 60) {
        // Dragging on the Y-axis (Right scale)
        this._dragY = { active: true, startY: e.clientY, startScale: this.yScale };
        el.style.cursor = 'ns-resize';
      } else {
        // Dragging the main chart (X/Y axis pan)
        this._drag = { active: true, startX: e.clientX, startY: e.clientY, startOff: this.offset, startOffY: this.offsetY };
        el.style.cursor = 'grabbing';
      }
    });
    
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      this._mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      
      if (this._dragY && this._dragY.active) {
        // Vertical Zoom (Dragging up expands, dragging down compresses)
        const dy = e.clientY - this._dragY.startY;
        this.yScale = Math.max(0.01, this._dragY.startScale * (1 + dy / 400));
      } else if (this._drag.active) {
        const barW = this._W / this.visibleCount;
        this.offset = this._clamp(Math.round(this._drag.startOff + (e.clientX - this._drag.startX) / barW));
        // Vertical pan in pixels
        const dy = e.clientY - this._drag.startY;
        this.offsetY = this._drag.startOffY + dy;
      }
      this._schedRender();
    });

    el.addEventListener('pointerup', () => { 
      this._drag.active = false; 
      if (this._dragY) this._dragY.active = false; 
      el.style.cursor = 'crosshair'; 
    });
    el.addEventListener('pointerleave', e => { 
      if (!el.hasPointerCapture(e.pointerId)) { 
        this._mouse = null; 
        this._schedRender(); 
      }
    });
    
    // Reset zoom and pan on double click
    el.addEventListener('dblclick', e => {
      this.yScale = 1.0;
      this.offsetY = 0;
      this._schedRender();
    });
  }

  _schedRender() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = null; this.render(); });
  }
  
  setRealBars(bars, a) {
    if (!Array.isArray(bars) || bars.length === 0) return;
    this.asset = a || this.asset || 'EURUSD';
    const aD = (window.VOLUMATH && window.VOLUMATH.ASSETS) ? window.VOLUMATH.ASSETS[this.asset] : null;
    const tickSize = (aD && aD.tickSize) || 0.25;

    const realCandles = bars.map(b => {
      const isBull = b.close >= b.open;
      const ticks = {};
      const prices = [];
      let maxV = 0, pocPrice = b.close;
      let runningVol = 0;
      let runningAsk = 0, runningBid = 0;

      if (Array.isArray(b.footprint) && b.footprint.length > 0) {
        b.footprint.forEach(fp => {
          const p = parseFloat(Number(fp.p).toFixed(5));
          prices.push(p);
          const askV = Number(fp.b || 0);
          const bidV = Number(fp.s || 0);
          const total = fp.v || (askV + bidV);
          ticks[p] = { bid: bidV, ask: askV, total: total };
          runningVol += total;
          runningAsk += askV;
          runningBid += bidV;
          if (total > maxV) {
            maxV = total;
            pocPrice = p;
          }
        });
        prices.sort((x, y) => x - y);
      } else {
        const fbDelta = (typeof b.delta === 'number') ? Math.round(b.delta) : 0;
        return {
          o: b.open, h: b.high, l: b.low, c: b.close, v: b.vol, delta: fbDelta, bull: isBull,
          time: b.time, fp: { ticks: {}, prices: [], pocPrice: null, valHigh: null, valLow: null, maxV: 0, runningVol: 0 }, footprintUnavailable: true
        };
      }

      let vaVol = ticks[pocPrice] ? ticks[pocPrice].total : 0;
      const targetVaVol = runningVol * 0.70;
      let valHigh = pocPrice, valLow = pocPrice;
      let pIdx = prices.indexOf(pocPrice);
      let upIdx = pIdx + 1, dnIdx = pIdx - 1;
      while (vaVol < targetVaVol && (upIdx < prices.length || dnIdx >= 0)) {
        const upV = upIdx < prices.length ? ticks[prices[upIdx]].total : -1;
        const dnV = dnIdx >= 0 ? ticks[prices[dnIdx]].total : -1;
        if (upV >= dnV && upV !== -1) {
          vaVol += upV;
          valHigh = prices[upIdx];
          upIdx++;
        } else if (dnV !== -1) {
          vaVol += dnV;
          valLow = prices[dnIdx];
          dnIdx--;
        } else {
          break;
        }
      }

      for (let i = 1; i < prices.length; i++) {
        const currP = prices[i];
        const prevP = prices[i - 1];
        const currAsk = ticks[currP].ask;
        const prevBid = ticks[prevP].bid;
        ticks[currP].askImb = (currAsk > prevBid * 3.0 && currAsk > 15);
        ticks[prevP].bidImb = (prevBid > currAsk * 3.0 && prevBid > 15);
      }

      const realDelta = (typeof b.delta === 'number') ? Math.round(b.delta) : Math.round(runningAsk - runningBid);
      const dispVol = runningVol > 0 ? runningVol : b.vol;
      return {
        o: b.open, h: b.high, l: b.low, c: b.close, v: dispVol,
        delta: realDelta, bull: isBull, time: b.time,
        fp: { ticks, prices, pocPrice, valHigh, valLow, maxV, runningVol }
      };
    });

    this.data = realCandles;
    this.offset = 0;
    this._resize();
    this.render();
  }

  setAsset(a) {
    this.asset = a;
    this.yScale = 1.0;
    this.offsetY = 0;
    if (window.m30Bars && window.m30Bars.length > 0) {
      this.setRealBars(window.m30Bars, a);
    } else {
      this.data = [];
      this.offset = 0;
      this._resize();
      this.render();
    }
  }
  setMode(m) { this.mode = m; this.render(); }

  // Gracefully assimilate the live tick from main.js without destroying the footprint
  _assimilateLiveTick() {
    const aD = window.VOLUMATH.ASSETS[this.asset];
    if (!aD || !this.data.length) return;
    const last = this.data[this.data.length - 1];
    const barTime = Number(last.time) * (Number(last.time) < 1e12 ? 1000 : 1);
    const tickTime = Number(aD._lastLiveTickTime);
    const price = Number(aD.price);
    // Bars received from the feeder are M30, regardless of UI timeframe.
    if (!Number.isFinite(barTime) || !tickTime || tickTime < barTime || tickTime >= barTime + 1800000 || !Number.isFinite(price) || price <= 0) return;
    last.h = Math.max(last.h, price);
    last.l = Math.min(last.l, price);
    last.c = price;
    last.bull = last.c >= last.o;
  }

  render() {
    if (!this.el) return;
    // NON chiamare _resize() qui — causa il glitch nero ad ogni frame
    // _resize() viene chiamato solo da setAsset() e dal window resize handler
    if (!this._W || !this._H) this._resize();
    this._assimilateLiveTick();
    const ctx = this.ctx, W = this._W, H = this._H, th = this.theme;
    
    // Layout
    const PL = 0, PR = 60, PT = 20, PB = 16, VOLH = 60;
    const CW = W - PL - PR, MAINH = H - PT - PB - VOLH;

    const _ha = (hex, a) => {
      const h = (hex||'#000000').replace('#','');
      return `rgba(${parseInt(h.slice(0,2)||0,16)},${parseInt(h.slice(2,4)||0,16)},${parseInt(h.slice(4,6)||0,16)},${a})`;
    };
    const _applyLineStyleCtx = (c, style, width) => {
      switch (style) {
        case 'dashed':  c.setLineDash([6 * width, 4 * width]); break;
        case 'dotted':  c.setLineDash([2, 3 * width]); break;
        case 'dots':    c.setLineDash([1, 4 * width]); break;
        default:        c.setLineDash([]); break;
      }
    };

    // Solid Background (Gradient for depth)
    if (this.options.bgStyle === 'solid') {
      ctx.fillStyle = this.options.bgColor;
      ctx.fillRect(0, 0, W, H);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, this.options.bgTop);
      grad.addColorStop(1, this.options.bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    if (!this.data.length) {
      ctx.fillStyle = '#a8b5c9';
      ctx.font = '14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DATI M30 NON DISPONIBILI', W / 2, H / 2);
      return;
    }
    if (this.mode === 'footprint' && this.data.some(c => c.footprintUnavailable)) {
      ctx.fillStyle = '#ffc107';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('FOOTPRINT NON DISPONIBILE PER ALCUNE BARRE', W / 2, 14);
    }

    // Visible Window
    const emptyRight = Math.max(0, -this.offset);
    const pastShift = Math.max(0, this.offset);
    const end = this.data.length - pastShift;
    const dataSlots = this.visibleCount - emptyRight;
    const start = Math.max(0, end - dataSlots);
    const slice = this.data.slice(start, Math.min(end, this.data.length));
    
    if (!slice.length) return;

    const barW = CW / this.visibleCount;
    const candW = Math.max(1, barW * 0.85); // 85% width for tight institutional look
    const slotOffset = this.visibleCount - emptyRight - slice.length;
    const slot2x = s => PL + s * barW + barW / 2;

    const aD = window.VOLUMATH.ASSETS[this.asset];
    const tickSize = aD ? aD.tickSize : 0.25;

    // High/Low of visible slice
    let hi = Math.max(...slice.map(c => c.h));
    let lo = Math.min(...slice.map(c => c.l));
    const pad = (hi - lo) * 0.05; hi += pad; lo -= pad;
    
    // Apply Vertical Scale multiplier (yScale) and Pan (offsetY)
    const mid = (hi + lo) / 2;
    const rng = Math.max(0.0001, (hi - lo) * this.yScale);
    
    // offsetY is in pixels; we convert it to price shift
    const shift = this.offsetY * (rng / MAINH);
    hi = mid + rng / 2 + shift;
    lo = mid - rng / 2 + shift;
    
    const pRng = hi - lo;
    const p2y = p => PT + MAINH - ((p - lo) / pRng) * MAINH;

    // Max Volume for bottom pane
    const maxV = Math.max(1, ...slice.map(c => Number(c.v) || 0));
    const v2h = v => (v / maxV) * VOLH;

    // ── 1. Grid & Price Axis ──────────────────────────────────────
    ctx.lineWidth = 1;
    ctx.textAlign = 'left';
    ctx.font = '10px "JetBrains Mono"';
    
    const GL = Math.floor(MAINH / 40); // Grid line every ~40px
    for (let i = 0; i <= GL; i++) {
      const y = Math.floor(PT + (MAINH / GL) * i) + 0.5;
      const pr = hi - (pRng / GL) * i;
      
      if (this.options.gridHorzShow) {
        ctx.strokeStyle = _ha(this.options.gridHorzColor, this.options.gridHorzOpacity);
        ctx.lineWidth = this.options.gridHorzWidth;
        _applyLineStyleCtx(ctx, this.options.gridHorzStyle, this.options.gridHorzWidth);
        ctx.beginPath(); ctx.moveTo(PL, y); ctx.lineTo(W - PR, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;
      }
      
      ctx.fillStyle = this.options.axisTextColor || th.text;
      ctx.fillText(window.VOLUMATH.formatPrice(this.asset, pr), W - PR + 4, y + 4);
    }

    // ── 1.5 Time Grid & Session Dividers ──────────────────────────
    const tStep = Math.max(1, Math.floor(this.visibleCount / 10));
    const now = Date.now(), TFMS = this.tfMs || 1800000; // Simulating bars based on currentTF

    // Dynamic Session Length (Daily = 24h for intraday, 1 Month for D1)
    let sessLen = 40;
    if (TFMS < 86400000) {
      const barsIn24h = Math.floor(86400000 / TFMS);
      if (this.options.sessionType === 'rth') {
        sessLen = Math.max(1, Math.floor((6.5 * 3600000) / TFMS)); // ~6.5 hours for RTH
      } else if (this.options.sessionType === 'eth') {
        sessLen = Math.max(1, Math.floor((17.5 * 3600000) / TFMS)); // ~17.5 hours for ETH
      } else {
        sessLen = Math.max(1, barsIn24h); // Daily
      }
    } else if (TFMS < 604800000) {
      sessLen = 22; // ~22 trading days in a month
    } else {
      sessLen = 4; // 4 weeks in a month
    }

    slice.forEach((c, i) => {
      const gIdx = start + i;
      const cx = Math.floor(slot2x(slotOffset + i)) + 0.5;
      
      // Vertical Time Grid
      if (i % tStep === 0) {
        if (this.options.gridVertShow) {
          ctx.strokeStyle = _ha(this.options.gridVertColor, this.options.gridVertOpacity);
          ctx.lineWidth = this.options.gridVertWidth;
          _applyLineStyleCtx(ctx, this.options.gridVertStyle, this.options.gridVertWidth);
          ctx.beginPath(); ctx.moveTo(cx, PT); ctx.lineTo(cx, PT + MAINH); ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineWidth = 1;
        }
        
        // Time Label
        const t = c.time ? new Date(Number(c.time) * (Number(c.time) < 1e12 ? 1000 : 1)) : null;
        let tStr = '';
        if (!t || Number.isNaN(t.getTime())) {
          tStr = '--:--';
        } else if (TFMS >= 86400000) {
          // Daily / Weekly - show Date
          tStr = String(t.getDate()).padStart(2, '0') + '/' + String(t.getMonth() + 1).padStart(2, '0');
        } else {
          tStr = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
        }
        
        ctx.fillStyle = this.options.axisTextColor || th.text;
        ctx.textAlign = 'center';
        ctx.fillText(tStr, cx, H - PB + 12);
      }

      // Session Dividers (Dynamic length)
      if (this.options.showSessions) {
        if (gIdx % sessLen === 0) {
          ctx.strokeStyle = _ha(this.options.sessLineColor, this.options.sessLineOpacity);
          ctx.lineWidth = this.options.sessLineWidth;
          _applyLineStyleCtx(ctx, this.options.sessLineStyle, this.options.sessLineWidth);
          
          ctx.beginPath(); ctx.moveTo(cx - barW/2, PT); ctx.lineTo(cx - barW/2, PT + MAINH); ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineWidth = 1;
          
          ctx.fillStyle = _ha(this.options.sessTextColor, this.options.sessTextOpacity);
          ctx.textAlign = 'left';
          ctx.font = 'bold 10px "JetBrains Mono"';
          if (this.options.sessTextGlow) {
             ctx.shadowColor = this.options.sessTextColor;
             ctx.shadowBlur = 8;
          }
          ctx.fillText(this.options.sessTextLabel, cx - barW/2 + 4, PT + 12);
          ctx.shadowBlur = 0;
          ctx.font = '10px "JetBrains Mono"';
        }
        
        // Session alternate background shading
        if (Math.floor(gIdx / sessLen) % 2 === 0) {
          ctx.fillStyle = _ha(this.options.sessBgColor, this.options.sessBgOpacity);
          ctx.fillRect(cx - barW/2, PT, barW, MAINH);
        }
      }
    });

    // ── 2. Candles & Footprint ────────────────────────────────────
    const isFootprint = candW >= 40 && (MAINH / (pRng / tickSize)) >= 10; 
    // ^ Trigger footprint only if zoom is deep enough on both X and Y axes

    slice.forEach((c, i) => {
      const cx = Math.floor(slot2x(slotOffset + i)) + 0.5;
      const bx = Math.floor(cx - candW / 2) + 0.5;
      const oy = Math.floor(p2y(c.o)) + 0.5;
      const cy2 = Math.floor(p2y(c.c)) + 0.5;
      const hy = Math.floor(p2y(c.h)) + 0.5;
      const ly = Math.floor(p2y(c.l)) + 0.5;
      const top = Math.min(oy, cy2);
      const bh = Math.max(1, Math.abs(cy2 - oy));
      const isBull = c.bull;
      
      const edgeCol = isBull ? this.options.bullColor : this.options.bearColor;
      const fillCol = isBull ? this.options.bullFill : this.options.bearFill;
      
      // Convert edge hex to rgba for wick
      const hexToRgb = (c) => {
        if (!c.startsWith('#')) return '0,0,0';
        const h = c.replace('#','');
        return `${parseInt(h.substring(0,2),16)},${parseInt(h.substring(2,4),16)},${parseInt(h.substring(4,6),16)}`;
      };
      const wickCol = `rgba(${hexToRgb(edgeCol)}, 0.7)`;

      // Draw Wick
      ctx.strokeStyle = wickCol;
      ctx.beginPath();
      ctx.moveTo(cx, hy); ctx.lineTo(cx, top);
      ctx.moveTo(cx, top + bh); ctx.lineTo(cx, ly);
      ctx.stroke();

      let lowestY = ly;

      if (isFootprint) {
        // ── Institutional Footprint Renderer ──
        const fp = c.fp;
        const priceH = Math.abs(p2y(hi) - p2y(hi - tickSize)); // Height of one tick cell
        
        ctx.font = '10px "JetBrains Mono"';

        fp.prices.forEach(p => {
          const t = fp.ticks[p];
          if (!t) return;
          
          const ty = Math.floor(p2y(p)) + 0.5;
          if (ty > lowestY) lowestY = ty; // track lowest cell bottom
          
          const isPOC = (p === fp.pocPrice);
          const isVA = (p <= fp.valHigh && p >= fp.valLow);

          // Value Area & Profile Background
          if (isVA) {
            const _vaBgRgb = hexToRgb(this.options.fpVaBg);
            ctx.fillStyle = `rgba(${_vaBgRgb}, 0.25)`;
            ctx.fillRect(bx, ty - priceH, candW, priceH);
          }
          
          // Volume Node Profile (Inside Cell)
          const volRatio = Math.min(1, t.total / fp.maxV);
          
          const fpBullRgb = hexToRgb(this.options.fpBull);
          const fpBearRgb = hexToRgb(this.options.fpBear);
          const cRgb = isBull ? fpBullRgb : fpBearRgb;
          
          if (candW > 10) {
            const fGrad = ctx.createLinearGradient(bx, 0, bx + candW * volRatio, 0);
            // 3D glow fading to transparent edge
            fGrad.addColorStop(0, `rgba(${cRgb},${volRatio * 0.5})`);
            fGrad.addColorStop(1, `rgba(${cRgb},0.05)`);
            ctx.fillStyle = fGrad;
          } else {
            ctx.fillStyle = `rgba(${cRgb},${volRatio * 0.25})`;
          }
          
          ctx.fillRect(bx, ty - priceH, candW * volRatio, priceH);

          // Imbalance Highlighting (Backgrounds)
          if (t.bidImb) {
            ctx.fillStyle = this.options.fpBidImbBg;
            ctx.fillRect(bx, ty - priceH, candW / 2, priceH);
          }
          if (t.askImb) {
            ctx.fillStyle = this.options.fpAskImbBg;
            ctx.fillRect(bx + candW / 2, ty - priceH, candW / 2, priceH);
          }

          // Cell Border / POC
          const _cellBrdRgb = hexToRgb(this.options.fpCellBorder);
          ctx.strokeStyle = isPOC ? this.options.fpPoc : `rgba(${_cellBrdRgb}, 0.4)`;
          ctx.lineWidth = isPOC ? 1.5 : 0.5;
          ctx.strokeRect(bx, ty - priceH, candW, priceH);

          // Text Rendering (Bid  Ask)
          if (priceH > 12 && candW > 30) {
            const midY = ty - priceH / 2 + 3;
            const maxTextW = Math.max(2, (candW / 2) - 6);
            
            // Bid
            ctx.textAlign = 'right';
            if (t.bidImb) {
              ctx.font = 'bold 10px "JetBrains Mono"';
              ctx.fillStyle = this.options.fpBidImbTxt;
            } else {
              ctx.font = '10px "JetBrains Mono"';
              ctx.fillStyle = this.options.fpText;
            }
            ctx.fillText(t.bid, cx - 4, midY, maxTextW);
            
            // Separator
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            ctx.font = '9px "JetBrains Mono"';
            ctx.fillText('|', cx, midY - 1);

            // Ask
            ctx.textAlign = 'left';
            if (t.askImb) {
              ctx.font = 'bold 10px "JetBrains Mono"';
              ctx.fillStyle = this.options.fpAskImbTxt;
            } else {
              ctx.font = '10px "JetBrains Mono"';
              ctx.fillStyle = this.options.fpText;
            }
            ctx.fillText(t.ask, cx + 4, midY, maxTextW);
          }
        });
        
        // Removed the wrapping outline box. In ATAS, the footprint *is* the candle.
        // Instead, we draw classic Open / Close markers
        ctx.strokeStyle = edgeCol;
        ctx.lineWidth = 2;
        
        // Open marker (Left)
        ctx.beginPath();
        ctx.moveTo(bx - 4, oy);
        ctx.lineTo(bx, oy);
        ctx.stroke();

        // Close marker (Right)
        ctx.beginPath();
        ctx.moveTo(bx + candW, cy2);
        ctx.lineTo(bx + candW + 4, cy2);
        ctx.stroke();

      } else {
        // ── Standard Institutional Candle (3D Lighting) ──
        if (candW > 4) {
          const cGrad = ctx.createLinearGradient(bx, 0, bx + candW, 0);
          cGrad.addColorStop(0, wickCol); // Left highlight
          cGrad.addColorStop(0.3, fillCol); // Base color
          cGrad.addColorStop(1, 'rgba(0, 0, 0, 0.4)'); // Right shadow for 3D depth
          ctx.fillStyle = cGrad;
        } else {
          ctx.fillStyle = fillCol;
        }
        
        ctx.fillRect(bx, top, candW, bh);
        ctx.strokeStyle = edgeCol;
        ctx.strokeRect(bx, top, candW, bh);

        // Render POC as a solid line if zoomed out
        if (candW > 4 && c.fp && c.fp.pocPrice) {
          const pocY = Math.floor(p2y(c.fp.pocPrice)) + 0.5;
          ctx.strokeStyle = this.options.fpPoc; // Changed from th.pocBorder to customizable option
          ctx.beginPath(); ctx.moveTo(bx, pocY); ctx.lineTo(bx + candW, pocY); ctx.stroke();
        }
      }

      // ── 3. Bottom Pane (Volume & Delta) ─────────────────────────
      const vH = Math.floor(v2h(c.v));
      const vY = H - PB - vH;
      
      // Volume Bar
      ctx.fillStyle = th.volPane;
      ctx.fillRect(bx, vY, candW, vH);
      
      // Delta Overlay
      const dH = Math.floor(v2h(Math.abs(c.delta)));
      const dY = H - PB - dH;
      ctx.fillStyle = c.delta >= 0 ? this.options.bullColor : this.options.bearColor;
      ctx.fillRect(bx, dY, candW, dH);
      
      // Totals Text below footprint
      if (isFootprint) {
        ctx.textAlign = 'center';
        ctx.font = '10px "JetBrains Mono"';
        ctx.fillStyle = th.text;
        ctx.fillText(`${(c.v/1000).toFixed(1)}k`, cx, lowestY + 16);
        ctx.fillStyle = c.delta >= 0 ? this.options.bullColor : this.options.bearColor;
        ctx.fillText(`Δ ${c.delta > 0 ? '+' : ''}${c.delta}`, cx, lowestY + 28);
      }
    });

    // ── 4. Live Price Line ────────────────────────────────────────
    if (aD && slice.length) {
      const cury = Math.floor(p2y(aD.price)) + 0.5;
      const lastC = slice[slice.length - 1];
      const isBull = lastC ? lastC.bull : true;
      const lineCol = isBull ? this.options.bullColor : this.options.bearColor;
      
      ctx.strokeStyle = lineCol;
      ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(PL, cury); ctx.lineTo(W - PR, cury); ctx.stroke();
      ctx.setLineDash([]);
      
      // Price Tag (Flat, crisp)
      const ps = window.VOLUMATH.formatPrice(this.asset, aD.price);
      ctx.fillStyle = lineCol;
      ctx.fillRect(W - PR, cury - 10, PR, 20);
      
      ctx.fillStyle = '#000000'; // High contrast text
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px "JetBrains Mono"';
      ctx.fillText(ps, W - PR / 2, cury + 4);
    }

    // ── 5. Advanced Market Profiles (TPO & Session VP) ────────────
    const tickH = Math.abs(p2y(0) - p2y(tickSize));
    const showFootprintNums = (tickH > 12 && candW > 30);
    const drawTpo = this.tpoSettings.enabled && slice.length > 0 && !showFootprintNums;
    const drawVp = this.vpSettings.enabled && slice.length > 0 && !showFootprintNums;

    if (drawTpo || drawVp) {
      const sessions = {};
      slice.forEach((c, i) => {
        const gIdx = start + i;
        const sId = Math.floor(gIdx / sessLen);
        if (!sessions[sId]) {
          sessions[sId] = {
            candles: [],
            startX: Math.floor(slot2x(slotOffset + i)) - barW / 2,
            endX: 0,
            lo: Infinity,
            hi: -Infinity,
            totalTPO: 0,
            totalVol: 0
          };
        }
        sessions[sId].candles.push(c);
        sessions[sId].endX = Math.floor(slot2x(slotOffset + i)) + barW / 2;
        if (c.h > sessions[sId].hi) sessions[sId].hi = c.h;
        if (c.l < sessions[sId].lo) sessions[sId].lo = c.l;
        sessions[sId].totalVol += c.v;
      });

      Object.values(sessions).forEach(sess => {
        const sW = sess.endX - sess.startX;
        if (sW < 10) return; 

        // Dynamic Auto-Scaling (Aggregazione Tick)
        // Se l'altezza di un singolo tick è minore di 2 pixel, uniamo i tick per evitare artefatti visivi
        let dynamicTick = tickSize;
        if (tickH < 2 && tickH > 0) {
           const multiplier = Math.ceil(2 / tickH);
           dynamicTick = tickSize * multiplier;
        }

        const bins = Math.max(1, Math.floor((sess.hi - sess.lo) / dynamicTick) + 2);
        const step = dynamicTick;
        
        const tpoGrid    = Array.from({length: bins}, () => []);
        const tpoProfile = new Float64Array(bins);
        const volProfile = new Float64Array(bins);
        const bidProfile = new Float64Array(bins);
        const askProfile = new Float64Array(bins);

        let maxTPO = 0, vpocBinTPO = 0;
        let maxVol = 0, vpocBinVol = 0;

        sess.candles.forEach((c, idx) => {
          const topBin = Math.min(bins - 1, Math.max(0, Math.floor((c.h - sess.lo) / step)));
          const botBin = Math.min(bins - 1, Math.max(0, Math.floor((c.l - sess.lo) / step)));
          
          if (drawTpo) {
            const period = Math.floor((idx / sess.candles.length) * 16);
            const color = this.tpoSettings.colors[Math.min(15, period)];
            for (let b = botBin; b <= topBin; b++) {
              tpoGrid[b].push(color);
              tpoProfile[b]++;
              sess.totalTPO++;
            }
          }
          
          if (drawVp) {
            if (c.fp && c.fp.ticks) {
              c.fp.prices.forEach(p => {
                const t = c.fp.ticks[p];
                const b = Math.min(bins - 1, Math.max(0, Math.floor((p - sess.lo) / step)));
                volProfile[b] += t.total;
                askProfile[b] += t.ask || 0;
                bidProfile[b] += t.bid || 0;
              });
            } else {
              const b = Math.min(bins - 1, Math.max(0, Math.floor((c.c - sess.lo) / step)));
              volProfile[b] += c.v;
              askProfile[b] += c.bull ? c.v * 0.6 : c.v * 0.4;
              bidProfile[b] += c.bull ? c.v * 0.4 : c.v * 0.6;
            }
          }
        });

        // Calculate max & VPOCs
        if (drawTpo) {
          for (let b = 0; b < bins; b++) { if (tpoProfile[b] > maxTPO) { maxTPO = tpoProfile[b]; vpocBinTPO = b; } }
        }
        if (drawVp) {
          for (let b = 0; b < bins; b++) { if (volProfile[b] > maxVol) { maxVol = volProfile[b]; vpocBinVol = b; } }
        }
        
        const _calcVA = (profileArr, totalPoints, vpocB, vaPct) => {
          const target = totalPoints * vaPct;
          let current = profileArr[vpocB];
          let upB = vpocB, dnB = vpocB;
          let nextUp = vpocB + 1, nextDn = vpocB - 1;
          while (current < target && (nextUp < bins || nextDn >= 0)) {
            const upV = nextUp < bins ? profileArr[nextUp] : -1;
            const dnV = nextDn >= 0 ? profileArr[nextDn] : -1;
            if (upV >= dnV && upV !== -1) { 
              current += upV; 
              upB = nextUp; 
              nextUp++; 
            } else if (dnV !== -1) { 
              current += dnV; 
              dnB = nextDn; 
              nextDn--; 
            } else {
              break;
            }
          }
          return { upB, dnB };
        };

        // ── Render Session Volume Profile ──
        if (drawVp) {
          const { upB: vaUpB, dnB: vaDnB } = _calcVA(volProfile, sess.totalVol, vpocBinVol, this.vpSettings.vaPercent);
          // VP width: strictly proportional to session width, so it zooms in/out natively
          const maxVpW  = sW * this.vpSettings.widthPercent;
          
          const isRightAlign = this.vpSettings.align === 'right';
          const isIntensity  = this.vpSettings.colorMode === 'intensity';
          const is3D         = this.vpSettings.style3D;
          const globalAlpha  = this.vpSettings.opacity || 0.85;
          const userPocColor = this.vpSettings.pocColor || '#FFC107';

          // Heatmap palette: index 0 = coldest, 15 = hottest
          const VP_PAL = this.vpSettings.colors || [
            '#1a0533','#2A0A4A','#3A0CA3','#480CA8',
            '#560BAD','#7209B7','#B5179E','#F72585',
            '#F8961E','#F9C74F','#90BE6D','#43AA8B',
            '#277DA1','#1E88E5','#00B4D8','#00E5FF'
          ];
          const _ha = (hex, a) => {
            const h = (hex||'#000000').replace('#','');
            return `rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${a})`;
          };

          // Rank bins by volume: rank 0 = max vol (hottest)
          const nonZero = [];
          for (let i = 0; i < bins; i++) { if (volProfile[i] > 0) nonZero.push(i); }
          nonZero.sort((a, b) => volProfile[b] - volProfile[a]);
          const rankMap = new Map();
          nonZero.forEach((bi, rk) => rankMap.set(bi, rk));
          const nBins = nonZero.length || 1;

          // VA zone soft background (full session width)
          const yVAH   = p2y(sess.lo + (vaUpB + 1) * step);
          const yVAL   = p2y(sess.lo + vaDnB * step);
          const vaMinY = Math.min(yVAH, yVAL);
          const vaZH   = Math.abs(yVAL - yVAH);
          const vaG    = ctx.createLinearGradient(sess.startX, 0, sess.endX, 0);
          vaG.addColorStop(0, 'rgba(0,180,255,0.00)');
          vaG.addColorStop(1, 'rgba(0,180,255,0.06)');
          ctx.fillStyle = vaG;
          ctx.fillRect(sess.startX, vaMinY, sW, vaZH);

          // ── Draw each bin ──
          for (let i = 0; i < bins; i++) {
            if (volProfile[i] === 0) continue;
            const yTop  = p2y(sess.lo + (i + 1) * step);
            const bH    = Math.max(1, Math.abs(p2y(sess.lo + i * step) - yTop));
            const totalW = (volProfile[i] / maxVol) * maxVpW;
            const inVA  = (i >= vaDnB && i <= vaUpB);
            const isPOC = (i === vpocBinVol);

            // Root & Tip based on alignment
            let xRoot, xTip;
            if (isRightAlign) {
              xRoot = sess.endX;
              xTip  = sess.endX - totalW;
            } else {
              xRoot = sess.startX;
              xTip  = sess.startX + totalW;
            }

            // Color index: rank 0 (max vol) → index 15 (hottest cyan)
            const rank      = rankMap.get(i) ?? (nBins - 1);
            const rankRatio = rank / Math.max(1, nBins - 1); // 0=hot, 1=cold
            const colIdx    = isPOC ? 15 : Math.round((1 - rankRatio) * 15);
            const alpha     = isPOC ? 1.0 : inVA ? 0.85 : 0.38 + (1 - rankRatio) * 0.40;

            // Ask sub-bar (upper 52% of height) — warmer shade, brighter
            const askH       = Math.max(1, Math.floor(bH * 0.52));
            // Calculate Colors
            let askHex, bidHex, baseHex;
            if (isIntensity) {
              const askColIdx  = Math.min(15, colIdx + 2);
              const bidColIdx  = Math.max(0, colIdx - 3);
              askHex  = VP_PAL[askColIdx];
              bidHex  = VP_PAL[bidColIdx];
              baseHex = VP_PAL[colIdx];
            } else {
              const c = inVA ? (this.vpSettings.colorVA || '#00E5FF') : (this.vpSettings.colorOutVA || '#273248');
              askHex = c; bidHex = c; baseHex = c;
            }
            if (isPOC) { askHex = userPocColor; bidHex = userPocColor; baseHex = userPocColor; }

            const drawAlpha = alpha * globalAlpha;

            if (is3D) {
              // Ask sub-bar 3D
              const gA = ctx.createLinearGradient(xRoot, 0, xTip, 0);
              gA.addColorStop(0,   _ha(askHex, drawAlpha));
              gA.addColorStop(0.65,_ha(askHex, drawAlpha * 0.55));
              gA.addColorStop(1,   _ha(askHex, 0.03));
              if (isPOC) { ctx.shadowColor = askHex; ctx.shadowBlur = 8; }
              ctx.fillStyle = gA;
              ctx.fillRect(isRightAlign ? xTip : xRoot, yTop, totalW, askH);
              ctx.shadowBlur = 0;

              // Bid sub-bar 3D
              const bidH = bH - askH;
              const gB = ctx.createLinearGradient(xRoot, 0, xTip, 0);
              gB.addColorStop(0,   _ha(bidHex, drawAlpha * 0.90));
              gB.addColorStop(0.65,_ha(bidHex, drawAlpha * 0.48));
              gB.addColorStop(1,   _ha(bidHex, 0.02));
              ctx.fillStyle = gB;
              ctx.fillRect(isRightAlign ? xTip : xRoot, yTop + askH, totalW, Math.max(1, bidH));
            } else {
              // Flat style
              ctx.fillStyle = _ha(askHex, drawAlpha);
              ctx.fillRect(isRightAlign ? xTip : xRoot, yTop, totalW, askH);
              const bidH = bH - askH;
              ctx.fillStyle = _ha(bidHex, drawAlpha * 0.90);
              ctx.fillRect(isRightAlign ? xTip : xRoot, yTop + askH, totalW, Math.max(1, bidH));
            }

            // Ask/Bid separator line
            if (bH > 3) {
              ctx.strokeStyle = _ha(askHex, 0.30 * globalAlpha);
              ctx.lineWidth   = 0.5;
              ctx.beginPath();
              ctx.moveTo(xRoot, yTop + askH);
              ctx.lineTo(xTip, yTop + askH);
              ctx.stroke();
            }

            // Root-edge vertical accent (2px)
            ctx.fillStyle = _ha(baseHex, (isPOC ? 0.95 : inVA ? 0.55 : 0.28 + (1 - rankRatio) * 0.35) * globalAlpha);
            ctx.fillRect(isRightAlign ? xRoot - 2 : xRoot, yTop, 2, bH);

            // POC: glow border
            if (isPOC) {
              ctx.shadowColor = userPocColor; ctx.shadowBlur = 14;
              ctx.strokeStyle = userPocColor; ctx.lineWidth = 1.5;
              ctx.strokeRect(isRightAlign ? xTip : xRoot, yTop, totalW, bH);
              ctx.shadowBlur  = 0;
            }

            // HVN accent: bright 3px root stripe (top-3 bins by volume)
            if (!isPOC && rank < 3) {
              ctx.fillStyle = _ha(baseHex, 0.80 * globalAlpha);
              ctx.fillRect(isRightAlign ? xRoot - 3 : xRoot, yTop, 3, bH);
            }

            // Crisp pixel border lines (top highlight, bottom shadow)
            if (bH > 2) {
              ctx.fillStyle = 'rgba(0,0,0,0.50)';
              ctx.fillRect(isRightAlign ? xTip : xRoot, yTop + bH - 1, totalW, 1);
              ctx.fillStyle = _ha(baseHex, 0.22 * globalAlpha);
              ctx.fillRect(isRightAlign ? xTip : xRoot, yTop, totalW, 1);
            }

            // Volume label on POC + top-3 HVN
            if ((isPOC || rank < 3) && bH > 9 && totalW > 24) {
              const vol   = volProfile[i];
              const label = vol >= 1000 ? (vol/1000).toFixed(1)+'k' : Math.round(vol).toString();
              ctx.font      = isPOC ? 'bold 8px "JetBrains Mono"' : '7px "JetBrains Mono"';
              ctx.fillStyle = isPOC ? userPocColor : _ha(baseHex, 0.95 * globalAlpha);
              ctx.textAlign = isRightAlign ? 'right' : 'left';
              ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
              ctx.fillText(label, isRightAlign ? xRoot - 5 : xRoot + 5, yTop + bH * 0.60);
              ctx.shadowBlur = 0;
            }
          }

          // VAH / VAL lines (full session width)
          ctx.strokeStyle = this.vpSettings.vaLineColor || 'rgba(0,229,255,0.55)';
          ctx.lineWidth   = this.vpSettings.vaLineWidth || 1;
          const ls = this.vpSettings.vaLineStyle || 'dashed';
          if (ls === 'dashed') ctx.setLineDash([5, 3]);
          else if (ls === 'dotted') ctx.setLineDash([2, 2]);
          else if (ls === 'dots') ctx.setLineDash([1, 3]);
          else ctx.setLineDash([]);
          
          ctx.beginPath(); ctx.moveTo(sess.startX, yVAH); ctx.lineTo(sess.endX, yVAH); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(sess.startX, yVAL); ctx.lineTo(sess.endX, yVAL); ctx.stroke();
          ctx.setLineDash([]);

          // VAH / VAL micro-labels
          if (sW > 80) {
            ctx.font      = '7px "JetBrains Mono"';
            ctx.fillStyle = this.vpSettings.colorVA || 'rgba(0,229,255,0.70)';
            ctx.textAlign = isRightAlign ? 'right' : 'left';
            ctx.fillText('VAH', isRightAlign ? sess.endX - 3 : sess.startX + 3, yVAH - 2);
            ctx.fillText('VAL', isRightAlign ? sess.endX - 3 : sess.startX + 3, yVAL + 8);
          }

          // VPOC gold line + label
          if (vpocBinVol >= 0 && this.vpSettings.pocWidth > 0) {
            const vpocY = p2y(sess.lo + (vpocBinVol + 0.5) * step);
            ctx.shadowColor = userPocColor; ctx.shadowBlur = 8;
            ctx.strokeStyle = userPocColor;
            ctx.lineWidth   = this.vpSettings.pocWidth;
            ctx.beginPath(); ctx.moveTo(sess.startX, vpocY); ctx.lineTo(sess.endX, vpocY); ctx.stroke();
            ctx.shadowBlur  = 0;
            if (sW > 50) {
              ctx.font      = 'bold 8px "JetBrains Mono"';
              ctx.fillStyle = userPocColor;
              ctx.textAlign = isRightAlign ? 'right' : 'left';
              ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
              ctx.fillText('VPOC', isRightAlign ? sess.endX - 4 : sess.startX + 4, vpocY - 3);
              ctx.shadowBlur = 0;
            }
          }
        }



        // ── Render TPO Profile ──
        if (drawTpo) {
          const { upB, dnB } = _calcVA(tpoProfile, sess.totalTPO, vpocBinTPO, this.tpoSettings.vaPercent);
          const maxProfW = sW * 0.95;
          const blockW = Math.min(barW * 0.7, maxProfW / Math.max(1, maxTPO));

          for (let i = 0; i < bins; i++) {
            if (tpoProfile[i] === 0) continue;
            const yTop = p2y(sess.lo + (i + 1) * step);
            const yBot = p2y(sess.lo + i * step);
            const bH = Math.max(1, Math.abs(yBot - yTop));
            const inVA = (i >= dnB && i <= upB);
            
            const gapX = blockW > 2 ? 0.5 : 0;
            const gapY = bH > 2 ? 0.5 : 0;
            const drawW = Math.max(0.1, blockW - gapX);
            const drawH = Math.max(0.1, bH - gapY);
            
            tpoGrid[i].forEach((color, tpoIdx) => {
               ctx.fillStyle = color;
               ctx.globalAlpha = inVA ? this.tpoSettings.opacity : Math.min(0.25, this.tpoSettings.opacity);
               // TPO always anchors left
               ctx.fillRect(sess.startX + tpoIdx * blockW, yTop, drawW, drawH);
            });
          }
          ctx.globalAlpha = 1.0;

          if (this.tpoSettings.opacity > 0) {
            const _applyLineStyle = (style, width) => {
              switch (style) {
                case 'dashed':  ctx.setLineDash([6 * width, 4 * width]); break;
                case 'dotted':  ctx.setLineDash([2, 3 * width]); break;
                case 'dots':    ctx.setLineDash([1, 4 * width]); break;
                default:        ctx.setLineDash([]); break;
              }
            };
            
            const vpocY = p2y(sess.lo + (vpocBinTPO + 0.5) * step);
            const vahY = p2y(sess.lo + (upB + 1) * step);
            const valY = p2y(sess.lo + dnB * step);

            ctx.strokeStyle = this.tpoSettings.pocColor;
            ctx.lineWidth = this.tpoSettings.pocWidth;
            _applyLineStyle(this.tpoSettings.pocStyle, this.tpoSettings.pocWidth);
            ctx.beginPath(); ctx.moveTo(sess.startX, vpocY); ctx.lineTo(sess.endX, vpocY); ctx.stroke();

            ctx.strokeStyle = this.tpoSettings.vahColor;
            ctx.lineWidth = this.tpoSettings.vahWidth;
            _applyLineStyle(this.tpoSettings.vahStyle, this.tpoSettings.vahWidth);
            ctx.beginPath(); ctx.moveTo(sess.startX, vahY); ctx.lineTo(sess.endX, vahY); ctx.stroke();

            ctx.strokeStyle = this.tpoSettings.valColor;
            ctx.lineWidth = this.tpoSettings.valWidth;
            _applyLineStyle(this.tpoSettings.valStyle, this.tpoSettings.valWidth);
            ctx.beginPath(); ctx.moveTo(sess.startX, valY); ctx.lineTo(sess.endX, valY); ctx.stroke();

            ctx.setLineDash([]);
            ctx.lineWidth = 1;
          }
        }
      });
    }

    // ── 5.5 Overlay Volume Profile ────────────────────────────────
    if (this.options.overlayProfile === 'visible' && slice.length > 0) {
      const bins = Math.min(150, Math.max(50, Math.floor((hi - lo) / tickSize)));
      if (bins > 0) {
        const step = (hi - lo) / bins;
        const profile = new Float64Array(bins);
        let maxP = 0, vpocB = 0, totalV = 0;
        
        slice.forEach(c => {
          const b = Math.min(bins - 1, Math.max(0, Math.floor((c.c - lo) / step)));
          profile[b] += c.v;
          totalV += c.v;
        });
        
        for (let b = 0; b < bins; b++) {
          if (profile[b] > maxP) { maxP = profile[b]; vpocB = b; }
        }
        
        // Calculate VA
        const targetVA = totalV * 0.70;
        let curVA = profile[vpocB];
        let upB = vpocB, dnB = vpocB;
        let nextUp = vpocB + 1, nextDn = vpocB - 1;
        while (curVA < targetVA && (nextUp < bins || nextDn >= 0)) {
          const upV = nextUp < bins ? profile[nextUp] : -1;
          const dnV = nextDn >= 0 ? profile[nextDn] : -1;
          if (upV >= dnV && upV !== -1) { 
            curVA += upV; 
            upB = nextUp; 
            nextUp++; 
          } else if (dnV !== -1) { 
            curVA += dnV; 
            dnB = nextDn; 
            nextDn--; 
          } else {
            break;
          }
        }

        const maxW = CW * 0.25; // 25% of screen width
        const anchorL = this.options.overlayAnchor === 'left';
        
        for (let i = 0; i < bins; i++) {
          if (profile[i] === 0) continue;
          const yT = p2y(lo + (i + 1) * step);
          const yB = p2y(lo + i * step);
          const bH = Math.max(1, Math.abs(yB - yT));
          const w = (profile[i] / maxP) * maxW;
          const inVA = (i >= dnB && i <= upB);
          
          ctx.fillStyle = inVA ? 'rgba(70, 130, 180, 0.4)' : 'rgba(70, 130, 180, 0.15)';
          if (i === vpocB) ctx.fillStyle = 'rgba(255, 215, 0, 0.5)';
          
          const x = anchorL ? PL : W - PR - w;
          ctx.fillRect(x, yT, w, bH);
        }
        
        // VPOC Line
        if (vpocB > 0) {
          const vY = p2y(lo + (vpocB + 0.5) * step);
          ctx.strokeStyle = 'rgba(255, 215, 0, 0.8)';
          ctx.beginPath(); ctx.moveTo(PL, vY); ctx.lineTo(W - PR, vY); ctx.stroke();
        }
      }
    }

    // ── 6. Advanced Crosshair ─────────────────────────────────────
    if (this._mouse && slice.length) {
      const { x, y } = this._mouse;
      if (x > PL && x < W - PR && y > PT && y < PT + MAINH) {
        ctx.strokeStyle = _ha(this.options.crosshairColor, this.options.crosshairOpacity);
        ctx.lineWidth = this.options.crosshairWidth;
        _applyLineStyleCtx(ctx, this.options.crosshairStyle, this.options.crosshairWidth);
        ctx.beginPath(); ctx.moveTo(x, PT); ctx.lineTo(x, PT + MAINH); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(PL, y); ctx.lineTo(W - PR, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;

        // Crosshair Price Badge
        const cp = hi - ((y - PT) / MAINH) * pRng;
        const cpStr = window.VOLUMATH.formatPrice(this.asset, cp);
        ctx.fillStyle = _ha(this.options.crosshairColor, Math.min(1, this.options.crosshairOpacity + 0.5));
        ctx.fillRect(W - PR, y - 9, PR, 18);
        ctx.fillStyle = '#1A1A22';
        ctx.fillRect(W - PR + 1, y - 8, PR - 1, 16);
        ctx.fillStyle = this.options.axisTextColor || th.text;
        ctx.textAlign = 'center';
        ctx.fillText(cpStr, W - PR / 2, y + 4);

        // Tooltip Information
        const rawSlot = Math.floor((x - PL) / barW);
        const dIdx = rawSlot - slotOffset;
        if (dIdx >= 0 && dIdx < slice.length) {
          const c = slice[dIdx];
          const txt = `O: ${c.o} | H: ${c.h} | L: ${c.l} | C: ${c.c} | V: ${(c.v/1000).toFixed(1)}k | Δ: ${c.delta}`;
          ctx.fillStyle = _ha(this.options.tooltipBgColor, this.options.tooltipBgOpacity);
          ctx.fillRect(PL + 10, 5, ctx.measureText(txt).width + 16, 20);
          ctx.fillStyle = this.options.tooltipTextColor;
          ctx.textAlign = 'left';
          ctx.fillText(txt, PL + 18, 19);
        }
      }
    }
  }
}

window.VOLUMATH.CandlestickRenderer = CandlestickRenderer;
})();
