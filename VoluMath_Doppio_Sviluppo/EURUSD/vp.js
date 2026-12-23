// vp.js — Advanced Institutional Volume Profile Renderer
// 16-color delta-split bars · POC · VA · HVN/LVN · VWAP · Multi-session

(function() {

const VP16 = [
  '#00f5c8','#ffd700','#ff6b35','#e040fb',
  '#40c4ff','#69f0ae','#ff5252','#ffab40',
  '#00b4d8','#b2ff59','#ff80ab','#64ffda',
  '#7b5ea7','#80cbc4','#b39ddb','#ff6e40'
];

// Sell counterpart for each VP16 color (warmer / complementary)
const VP16_SELL = [
  '#ff3d6e','#ff6b35','#ffd700','#7b5ea7',
  '#ff5252','#e040fb','#ffab40','#00b4d8',
  '#ff80ab','#40c4ff','#69f0ae','#ff6e40',
  '#64ffda','#b39ddb','#00f5c8','#b2ff59'
];

// Hex color → rgba string helper
function hexAlpha(hex, a) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${a})`;
}

// Rows are ordered from high to low; ties expand toward the higher price.
function contiguousValueArea(rows, fraction = 0.70) {
  const volumes = rows.map(r => Math.max(0, Number(r.totalVol) || 0));
  const total = volumes.reduce((sum, value) => sum + value, 0);
  if (!total) return null;
  let poc = 0;
  for (let i = 1; i < volumes.length; i++) if (volumes[i] > volumes[poc]) poc = i;
  let high = poc, low = poc, accumulated = volumes[poc];
  while (accumulated < total * fraction && (high > 0 || low < volumes.length - 1)) {
    const above = high > 0 ? volumes[high - 1] : -1;
    const below = low < volumes.length - 1 ? volumes[low + 1] : -1;
    if (above >= below && above >= 0) accumulated += volumes[--high];
    else accumulated += volumes[++low];
  }
  return { poc, high, low, accumulated, total };
}

class VolumeProfileRenderer {
  constructor(canvasId) {
    this.canvas  = document.getElementById(canvasId);
    this.ctx     = this.canvas ? this.canvas.getContext('2d') : null;
    this.asset   = 'EURUSD';
    this._resize();
  }

  _resize() {
    if (!this.canvas) return;
    const c = this.canvas;
    const parent = c.parentElement;
    if (parent && parent.clientWidth > 0 && parent.clientHeight > 0) {
      if (c.width !== parent.clientWidth || c.height !== parent.clientHeight) {
        c.width  = parent.clientWidth;
        c.height = parent.clientHeight;
      }
    }
  }

  _schedRender() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = null;
      this.render();
    });
  }

  setAsset(a) { this.asset = a; this._resize(); this.render(); }

  render() {
    if (!this.canvas || !this.ctx) return;
    this._resize();
    const { ctx, canvas } = this;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const assetData = window.VOLUMATH.ASSETS[this.asset];
    if (!assetData) return;

    // ── Layout zones ──────────────────────────────────────────────
    const PAD_LEFT   = 90;   // price axis
    const PAD_RIGHT  = 80;   // labels right
    const PAD_TOP    = 50;   // header
    const PAD_BOT    = 40;   // volume axis
    const CHART_W    = W - PAD_LEFT - PAD_RIGHT;
    const CHART_H    = H - PAD_TOP - PAD_BOT;
    const ROWS       = 60;
    const ROW_H      = CHART_H / ROWS;

    // Use widest session range
    const allSess   = assetData.sessions;
    let highPrice   = Math.max(...allSess.map(s => s.high));
    let lowPrice    = Math.min(...allSess.map(s => s.low));
    
    // Protezione range nullo (singolo tick)
    const minStep   = assetData.gridStep || 0.1;
    if (highPrice === lowPrice || isNaN(highPrice)) {
      highPrice = (assetData.price || highPrice || 0) + minStep;
      lowPrice  = (assetData.price || lowPrice  || 0) - minStep;
    }

    const range     = highPrice - lowPrice;
    const priceStep = range / ROWS;

    const price2Y = p => PAD_TOP + ((highPrice - p) / (range || 1)) * CHART_H;
    const row2Y   = r => PAD_TOP + r * ROW_H;

    // ── Background ────────────────────────────────────────────────
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#05070e');
    bg.addColorStop(1, '#090d18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // ── Grid lines ────────────────────────────────────────────────
    ctx.strokeStyle = 'rgba(30,45,69,0.35)';
    ctx.lineWidth   = 0.5;

    for (let r = 0; r <= ROWS; r++) {
      const y = row2Y(r);
      ctx.beginPath(); ctx.moveTo(PAD_LEFT, y); ctx.lineTo(W - PAD_RIGHT, y); ctx.stroke();
    }
    // Vertical grid every 10%
    for (let i = 0; i <= 10; i++) {
      const x = PAD_LEFT + (CHART_W * i) / 10;
      ctx.beginPath(); ctx.moveTo(x, PAD_TOP); ctx.lineTo(x, PAD_TOP + CHART_H); ctx.stroke();
    }

    // ── Build composite profile from all sessions ─────────────────
    const rows = Array.from({ length: ROWS }, (_, r) => ({
      r, price: highPrice - r * priceStep,
      buyVol: 0, sellVol: 0, totalVol: 0,
      instVol: 0, retailVol: 0, periodIdx: 0
    }));

    allSess.forEach((s, si) => {
      const sessHigh = s.high, sessLow = s.low;
      const center   = ROWS * 0.45, sigma = ROWS * 0.20;

      rows.forEach((row, r) => {
        if (row.price > sessHigh || row.price < sessLow) return;
        // Aggrega il volume del footprint reale
        let vol = 0, buyV = 0, sellV = 0;
        if (s.footprint) {
          Object.keys(s.footprint).forEach(p => {
            const pf = parseFloat(p);
            // Se il prezzo del footprint ricade in questo step di riga
            if (pf <= row.price && (pf > (row.price - priceStep) || (r === ROWS - 1 && pf >= lowPrice))) {
              vol   += s.footprint[p].v;
              buyV  += s.footprint[p].b;
              sellV += s.footprint[p].s;
            }
          });
        }

        row.buyVol    += buyV;
        row.sellVol   += sellV;
        row.totalVol  += vol;
        row.periodIdx  = si;
      });
    });

    const maxTotalVol = Math.max(...rows.map(r => r.totalVol));

    // ── Assign per-row color index by volume rank (top vol = index 0) ──
    const volRanked = [...rows]
      .filter(r => r.totalVol > 0)
      .sort((a, b) => b.totalVol - a.totalVol);
    const colorMap  = new Map(); // row.r → VP16 index
    volRanked.forEach((row, idx) => colorMap.set(row.r, idx % 16));
    const totalSum    = rows.reduce((s, r) => s + r.totalVol, 0);

    if (!(totalSum > 0)) {
      ctx.fillStyle = '#a8b5c9';
      ctx.font = '14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PROFILO NON DISPONIBILE', W / 2, H / 2);
      return;
    }

    // ── Value Area (70%) ──────────────────────────────────────────
    const sortedByVol = [...rows].sort((a, b) => b.totalVol - a.totalVol);
    const valueArea   = contiguousValueArea(rows);
    let accumulated   = valueArea.accumulated;
    const vaSet       = new Set();
    for (let i = valueArea.high; i <= valueArea.low; i++) vaSet.add(i);
    const vaArr  = [...vaSet].sort((a, b) => a - b);
    const vahRow = vaArr.length > 0 ? vaArr[0] : 0;
    const valRow = vaArr.length > 0 ? vaArr[vaArr.length - 1] : Math.max(0, ROWS - 1);
    const pocRow = valueArea.poc;

    // HVN: rows with vol > 70% of max
    // LVN: rows with vol < 15% of max
    const hvnRows = rows.filter(r => r.totalVol > maxTotalVol * 0.70 && r.r !== pocRow);
    const lvnRows = rows.filter(r => r.totalVol < maxTotalVol * 0.15 && r.totalVol > 0);

    // ── Value Area shade ──────────────────────────────────────────
    const vaGrad = ctx.createLinearGradient(PAD_LEFT, 0, PAD_LEFT + CHART_W, 0);
    vaGrad.addColorStop(0, 'rgba(0,245,200,0.10)');
    vaGrad.addColorStop(0.5,'rgba(64,196,255,0.06)');
    vaGrad.addColorStop(1, 'rgba(0,245,200,0.03)');
    ctx.fillStyle = vaGrad;
    ctx.fillRect(PAD_LEFT, row2Y(vahRow), CHART_W, (valRow - vahRow + 1) * ROW_H);

    // ── Draw bars — MAXIMUM COLOR MODE ────────────────────────────
    rows.forEach(row => {
      const { r, totalVol, buyVol, sellVol, instVol } = row;
      if (totalVol <= 0) return;

      const y    = row2Y(r) + 1;
      const h    = ROW_H - 2;
      const maxW = CHART_W * 0.88;
      const bW   = (totalVol / maxTotalVol) * maxW;
      const x0   = PAD_LEFT;

      const isPOC = r === pocRow;
      const isVA  = vaSet.has(r);
      const isHVN = hvnRows.some(n => n.r === r);
      const isLVN = lvnRows.some(n => n.r === r);

      // Each row gets its own VP16 color by volume rank
      const ci        = colorMap.has(r) ? colorMap.get(r) : (r % 16);
      const buyColor  = VP16[ci];
      const sellColor = VP16_SELL[ci];

      // Alpha: POC full, VA strong, others by relative volume
      const relVol  = totalVol / maxTotalVol;
      const alpha   = isPOC ? 1.0 : isVA ? 0.88 : 0.35 + relVol * 0.55;

      const buyW  = (buyVol  / maxTotalVol) * maxW;
      const sellW = (sellVol / maxTotalVol) * maxW;

      // ── BUY bar — upper half, own VP16 color gradient ──────────
      if (buyW > 0) {
        const bg = ctx.createLinearGradient(x0, 0, x0 + buyW, 0);
        bg.addColorStop(0,   hexAlpha(buyColor, isPOC ? 1.0 : isVA ? 0.90 : 0.75));
        bg.addColorStop(0.6, hexAlpha(buyColor, isPOC ? 0.7 : 0.40));
        bg.addColorStop(1,   hexAlpha(buyColor, 0.05));
        ctx.fillStyle   = bg;
        ctx.globalAlpha = alpha;
        if (isPOC) { ctx.shadowColor = buyColor; ctx.shadowBlur = 8; }
        ctx.fillRect(x0, y, buyW, h * 0.54);
        ctx.shadowBlur  = 0;
      }

      // ── SELL bar — lower half, complementary VP16 color ────────
      if (sellW > 0) {
        const sg = ctx.createLinearGradient(x0, 0, x0 + sellW, 0);
        sg.addColorStop(0,   hexAlpha(sellColor, isPOC ? 0.95 : isVA ? 0.85 : 0.70));
        sg.addColorStop(0.6, hexAlpha(sellColor, isPOC ? 0.6  : 0.35));
        sg.addColorStop(1,   hexAlpha(sellColor, 0.04));
        ctx.fillStyle   = sg;
        ctx.globalAlpha = alpha * 0.90;
        if (isPOC) { ctx.shadowColor = sellColor; ctx.shadowBlur = 8; }
        ctx.fillRect(x0, y + h * 0.54, sellW, h * 0.46);
        ctx.shadowBlur  = 0;
      }

      // ── Thin color separator line between buy/sell ─────────────
      ctx.globalAlpha = alpha * 0.6;
      ctx.strokeStyle = hexAlpha(buyColor, 0.5);
      ctx.lineWidth   = 0.5;
      ctx.beginPath();
      ctx.moveTo(x0, y + h * 0.54);
      ctx.lineTo(x0 + Math.max(buyW, sellW), y + h * 0.54);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // ── POC: dual glow border (buy color top, sell color bottom) ─
      if (isPOC) {
        ctx.shadowColor = buyColor; ctx.shadowBlur = 18;
        ctx.strokeStyle = buyColor; ctx.lineWidth = 2;
        ctx.strokeRect(x0, y, bW, h * 0.54);
        ctx.shadowColor = sellColor; ctx.shadowBlur = 18;
        ctx.strokeStyle = sellColor;
        ctx.strokeRect(x0, y + h * 0.54, bW, h * 0.46);
        ctx.shadowBlur  = 0;
        // Gold center marker line
        ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 1.5;
        ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(x0, y + h * 0.54);
        ctx.lineTo(x0 + bW, y + h * 0.54);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // ── HVN: colored shimmer overlay ──────────────────────────
      if (isHVN && !isPOC) {
        ctx.fillStyle   = hexAlpha(buyColor, 0.12);
        ctx.fillRect(x0, y, bW, h);
        // bright left edge
        ctx.fillStyle   = hexAlpha(buyColor, 0.45);
        ctx.fillRect(x0, y, 3, h);
      }

      // ── LVN: dashed outline in sell color ─────────────────────
      if (isLVN) {
        ctx.strokeStyle = hexAlpha(sellColor, 0.6);
        ctx.lineWidth   = 0.8;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(x0, y, bW, h);
        ctx.setLineDash([]);
      }

      // ── Inst strip (bottom 2px, buy color) ───────────────────

      // ── Volume label on bar ───────────────────────────────────
      if (bW > 55) {
        const volStr = totalVol >= 1e6
          ? (totalVol / 1e6).toFixed(2) + 'M'
          : (totalVol / 1e3).toFixed(0) + 'K';
        ctx.font      = isPOC ? 'bold 9px "JetBrains Mono",monospace' : '8px "JetBrains Mono",monospace';
        ctx.textAlign = 'left';
        // Shadow text with own color for readability
        if (isPOC) {
          ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
          ctx.fillStyle   = '#ffd700';
        } else {
          ctx.fillStyle = hexAlpha(buyColor, 0.95);
        }
        ctx.globalAlpha = 1;
        ctx.fillText(volStr, x0 + 4, y + h * 0.40);
        // Buy/Sell split label
        if (bW > 120) {
          const bPct = Math.round(buyVol / totalVol * 100);
          ctx.font      = '7px "JetBrains Mono",monospace';
          ctx.fillStyle = hexAlpha(buyColor,  0.80); ctx.fillText(`B${bPct}%`,  x0 + 4, y + h * 0.78);
          ctx.fillStyle = hexAlpha(sellColor, 0.80); ctx.fillText(`S${100-bPct}%`, x0 + 38, y + h * 0.78);
        }
        ctx.shadowBlur  = 0;
        ctx.globalAlpha = 1;
      }
    });

    // ── VAH line ─────────────────────────────────────────────────
    const vahY = row2Y(vahRow);
    const valY = row2Y(valRow + 1);

    ctx.strokeStyle = 'rgba(0,245,200,0.85)';
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([8, 4]);
    ctx.shadowColor = 'rgba(0,245,200,0.4)';
    ctx.shadowBlur  = 5;
    ctx.beginPath(); ctx.moveTo(PAD_LEFT, vahY); ctx.lineTo(W - PAD_RIGHT + 10, vahY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(PAD_LEFT, valY); ctx.lineTo(W - PAD_RIGHT + 10, valY); ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;

    // ── POC line ─────────────────────────────────────────────────
    const pocY = row2Y(pocRow) + ROW_H / 2;
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth   = 2;
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur  = 10;
    ctx.beginPath(); ctx.moveTo(PAD_LEFT, pocY); ctx.lineTo(W - PAD_RIGHT + 10, pocY); ctx.stroke();
    ctx.shadowBlur  = 0;

    // ── VWAP (volume-weighted avg) ─────────────────────────

    // ── HVN/LVN labels ───────────────────────────────────────────
    hvnRows.slice(0, 3).forEach(row => {
      const y = row2Y(row.r) + ROW_H * 0.6;
      ctx.fillStyle = 'rgba(255,215,0,0.7)';
      ctx.font      = '8px "JetBrains Mono",monospace';
      ctx.textAlign = 'left';
      ctx.fillText('HVN', PAD_LEFT + (row.totalVol / maxTotalVol) * CHART_W * 0.88 + 4, y);
    });
    lvnRows.slice(0, 3).forEach(row => {
      const y = row2Y(row.r) + ROW_H * 0.6;
      ctx.fillStyle = 'rgba(255,107,53,0.7)';
      ctx.font      = '8px "JetBrains Mono",monospace';
      ctx.textAlign = 'left';
      ctx.fillText('LVN', PAD_LEFT + (row.totalVol / maxTotalVol) * CHART_W * 0.88 + 4, y);
    });

    // ── Current price line ────────────────────────────────────────
    const curY = price2Y(assetData.price);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur  = 4;
    ctx.beginPath(); ctx.moveTo(PAD_LEFT, curY); ctx.lineTo(W - PAD_RIGHT, curY); ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;

    // ── Price tag (current) ───────────────────────────────────────
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, curY - 10, PAD_LEFT - 2, 20);
    ctx.fillStyle = '#06080f';
    ctx.font      = 'bold 9px "JetBrains Mono",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(window.VOLUMATH.formatPrice(this.asset, assetData.price), PAD_LEFT / 2, curY + 3);

    // ── Price scale (left axis) ───────────────────────────────────
    ctx.font      = '9px "JetBrains Mono",monospace';
    ctx.textAlign = 'right';
    for (let r = 0; r < ROWS; r += 3) {
      const p    = highPrice - r * priceStep;
      const y    = row2Y(r) + ROW_H * 0.72;
      const isKP = r === pocRow || vaSet.has(r);
      ctx.fillStyle = r === pocRow ? '#ffd700' : isKP ? 'rgba(0,245,200,0.8)' : 'rgba(136,146,164,0.55)';
      ctx.fillText(window.VOLUMATH.formatPrice(this.asset, p), PAD_LEFT - 4, y);
    }

    // ── Right labels ──────────────────────────────────────────────
    ctx.textAlign = 'left';
    ctx.font      = 'bold 9px "JetBrains Mono",monospace';

    // VAH
    ctx.fillStyle = 'rgba(0,245,200,0.9)';
    const vahPrice = highPrice - vahRow * priceStep;
    const valPrice = highPrice - (valRow + 1) * priceStep;
    ctx.fillText(`VAH ${window.VOLUMATH.formatPrice(this.asset, vahPrice)}`, W - PAD_RIGHT + 4, vahY + 4);
    ctx.fillText(`VAL ${window.VOLUMATH.formatPrice(this.asset, valPrice)}`, W - PAD_RIGHT + 4, valY - 2);

    // POC
    ctx.fillStyle = '#ffd700';
    const pocPrice = highPrice - pocRow * priceStep;
    ctx.fillText(`POC ${window.VOLUMATH.formatPrice(this.asset, pocPrice)}`, W - PAD_RIGHT + 4, pocY + 4);


    // ── Header ────────────────────────────────────────────────────
    // Title
    ctx.fillStyle = 'rgba(0,245,200,0.95)';
    ctx.font      = 'bold 13px "Orbitron",sans-serif';
    ctx.textAlign = 'left';
    const profileLabel = allSess.some(s => s._isCfdProxy) ? 'PROFILO FLUSSO CFD (PROXY)' : 'VOLUME PROFILE';
    ctx.fillText(`${profileLabel} — ${this.asset}`, PAD_LEFT, 30);

    // Session dots
    allSess.forEach((s, i) => {
      const col = VP16[i % 16];
      const lx  = PAD_LEFT + 300 + i * 140;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(lx, 22, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(200,210,230,0.7)';
      ctx.font      = '9px "JetBrains Mono",monospace';
      ctx.fillText(s.label.replace('PREVIOUS SESSION ', 'SESS-').replace('CURRENT SESSION', 'CURRENT'), lx + 8, 26);
    });

    // Stats row
    const pocVolStr   = ((sortedByVol[0].totalVol / 1e6)).toFixed(2) + 'M';
    const vaVolPct    = ((accumulated / totalSum) * 100).toFixed(1);
    const stats = [
      { label: 'SESSIONS',  val: allSess.length },
      { label: 'POC VOL',   val: pocVolStr },
      { label: 'VA ROWS',   val: vaArr.length },
      { label: 'HVN',       val: hvnRows.length },
      { label: 'LVN',       val: lvnRows.length },
      { label: 'VA WIDTH',  val: ((valRow - vahRow + 1) * priceStep).toFixed(1) + 'pts' },
    ];
    let sx = PAD_LEFT;
    stats.forEach(st => {
      ctx.fillStyle = 'rgba(74,85,104,0.9)';
      ctx.font      = '8px "JetBrains Mono",monospace';
      ctx.textAlign = 'left';
      ctx.fillText(st.label, sx, PAD_TOP - 6);
      ctx.fillStyle = 'rgba(232,234,240,0.9)';
      ctx.font      = 'bold 10px "JetBrains Mono",monospace';
      ctx.fillText(st.val, sx, PAD_TOP - 16);
      sx += 120;
    });

    // ── Bottom axis: volume scale ─────────────────────────────────
    ctx.fillStyle = 'rgba(74,85,104,0.6)';
    ctx.font      = '8px "JetBrains Mono",monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const x    = PAD_LEFT + (CHART_W * 0.88 * i) / 4;
      const vol  = (maxTotalVol * i) / 4;
      const volS = vol >= 1e6 ? (vol / 1e6).toFixed(1) + 'M' : (vol / 1e3).toFixed(0) + 'K';
      ctx.fillText(volS, x, H - 10);
      ctx.strokeStyle = 'rgba(30,45,69,0.4)';
      ctx.lineWidth   = 0.5;
      ctx.beginPath(); ctx.moveTo(x, PAD_TOP); ctx.lineTo(x, PAD_TOP + CHART_H + 5); ctx.stroke();
    }

    // ── Legend (bottom right) ─────────────────────────────────────
    const leg = [
      { color: '#ffd700',            label: 'POC' },
      { color: 'rgba(0,245,200,0.8)',label: 'Value Area (70%)' },
      { color: '#ff5252',            label: 'Sell Volume' },
      { color: '#e040fb',            label: 'VWAP' },
      { color: 'rgba(255,107,53,0.7)',label: 'LVN' },
      { color: 'rgba(255,215,0,0.5)',label: 'HVN' },
    ];
    let lxL = W - PAD_RIGHT - 520;
    const legY = H - 14;
    leg.forEach(item => {
      ctx.fillStyle = item.color;
      ctx.fillRect(lxL, legY - 8, 10, 8);
      ctx.fillStyle = 'rgba(136,146,164,0.7)';
      ctx.font      = '8px "JetBrains Mono",monospace';
      ctx.textAlign = 'left';
      ctx.fillText(item.label, lxL + 12, legY - 1);
      lxL += ctx.measureText(item.label).width + 26;
    });

    // ── Buy/Sell split bar label ──────────────────────────────────
    ctx.fillStyle = 'rgba(0,230,118,0.6)';
    ctx.font      = '8px "JetBrains Mono",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('▲ BUY', PAD_LEFT, PAD_TOP + CHART_H + 18);
    ctx.fillStyle = 'rgba(255,82,82,0.6)';
    ctx.fillText('▼ SELL', PAD_LEFT + 50, PAD_TOP + CHART_H + 18);
  }
}

window.VOLUMATH.VPRenderer = VolumeProfileRenderer;
window.VOLUMATH.contiguousValueArea = contiguousValueArea;
})();
