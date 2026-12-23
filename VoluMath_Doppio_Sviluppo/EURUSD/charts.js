// charts.js — Advanced Institutional Flow Chart + Squeeze Gauge
(function() {
  const VM = window.VOLUMATH || {};

  class FlowChart {
    constructor(canvasId) {
      this.canvas = document.getElementById(canvasId);
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
      this.historyInst = Array(60).fill(0);
      this.historyRetail = Array(60).fill(0);
      this.lastRenderTime = 0;
      this.glowPhase = 0;
      this.logicalW = 0;
      this.logicalH = 0;
    }

    _resize() {
      if (!this.canvas || !this.ctx) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const displayW = rect.width > 0 ? Math.floor(rect.width) : 380;
      const displayH = rect.height > 0 ? Math.floor(rect.height) : 86;
      
      const realW = Math.floor(displayW * dpr);
      const realH = Math.floor(displayH * dpr);

      if (this.canvas.width !== realW || this.canvas.height !== realH) {
        this.canvas.width = realW;
        this.canvas.height = realH;
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.logicalW = displayW;
      this.logicalH = displayH;
    }

    setHistory(inst, retail) {
      if (Array.isArray(inst) && inst.length > 0) {
        this.historyInst = inst;
      }
      if (Array.isArray(retail) && retail.length > 0) {
        this.historyRetail = retail;
      } else if (!this.historyRetail || this.historyRetail.length === 0 || this.historyRetail.length !== this.historyInst.length) {
        // Fallback armonico coerente per il retail flow se viene passata una singola serie
        this.historyRetail = this.historyInst.map(v => Math.round(v * 0.22));
      }
      this.render();
    }

    _formatCompact(v) {
      const abs = Math.abs(v);
      if (abs >= 1000000) return (abs / 1000000).toFixed(1) + 'M';
      if (abs >= 1000) return (abs / 1000).toFixed(1) + 'K';
      return abs.toString();
    }

    render() {
      if (!this.canvas || !this.ctx) return;
      this._resize();
      const { ctx } = this;
      const W = this.logicalW || 380;
      const H = this.logicalH || 86;
      
      this.glowPhase += 0.05;

      // ── 0. Deep Tech Background ──
      ctx.fillStyle = '#060810';
      ctx.fillRect(0, 0, W, H);

      // Safe boundaries: linee rigorosamente confinate per non toccare bordi né causare clipping
      const padTop = 10;
      const padBottom = 10;
      const padLeft = 6;
      const padRight = 36; // Margine dedicato a destra per etichetta reference zero e pulse beacon
      const plotW = Math.max(10, W - padLeft - padRight);
      const plotH = Math.max(10, H - padTop - padBottom);
      const midY = padTop + (plotH / 2);

      // ── 1. Subtle Institutional Grid ──
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      const vCols = 6;
      for (let i = 1; i < vCols; i++) {
        const gx = padLeft + (i * plotW) / vCols;
        ctx.beginPath();
        ctx.moveTo(gx, padTop);
        ctx.lineTo(gx, H - padBottom);
        ctx.stroke();
      }

      // Upper / Lower quarter reference lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.beginPath();
      ctx.moveTo(padLeft, midY - plotH * 0.3);
      ctx.lineTo(padLeft + plotW, midY - plotH * 0.3);
      ctx.moveTo(padLeft, midY + plotH * 0.3);
      ctx.lineTo(padLeft + plotW, midY + plotH * 0.3);
      ctx.stroke();

      // Zero baseline with dashed cyan
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(0, 245, 200, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, midY);
      ctx.lineTo(padLeft + plotW, midY);
      ctx.stroke();
      ctx.restore();

      // Zero reference watermark in right gutter
      ctx.font = '700 8.5px "JetBrains Mono", var(--font-mono, monospace)';
      ctx.fillStyle = 'rgba(160, 174, 192, 0.5)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('0 Δ', W - 6, midY);

      // ── 2. Data Scaling (Safe Clamped Bounds) ──
      const totalHistory = [...this.historyInst, ...this.historyRetail];
      const maxVal = Math.max(...totalHistory.map(Math.abs), 500);
      const scale = (plotH * 0.44) / maxVal;

      // ── 3. Draw Retail Flow (Background Layer - Purple) ──
      this._drawFlowLine(this.historyRetail, '#8c65d3', 'rgba(140, 101, 211, 0.12)', 1.5, false, padLeft, plotW, midY, scale);

      // ── 4. Draw Institutional Flow (Foreground Layer - Cyan Glow) ──
      this._drawFlowLine(this.historyInst, '#00f5c8', 'rgba(0, 245, 200, 0.18)', 2.5, true, padLeft, plotW, midY, scale);

      // ── 5. Sync Live DOM HUD Indicators ──
      const lastInst = this.historyInst.length > 0 ? this.historyInst[this.historyInst.length - 1] : 0;
      const lastRaw  = this.historyRetail.length > 0 ? this.historyRetail[this.historyRetail.length - 1] : 0;
      const isInstDominant = Math.abs(lastInst) >= Math.abs(lastRaw);

      const elInstVal = document.getElementById('flowInstVal');
      if (elInstVal) {
        elInstVal.textContent = (lastInst >= 0 ? '+' : '') + this._formatCompact(lastInst);
      }

      const elRetailVal = document.getElementById('flowRetailVal');
      if (elRetailVal) {
        elRetailVal.textContent = (lastRaw >= 0 ? '+' : '') + this._formatCompact(lastRaw);
      }

      const elDomTag = document.getElementById('flowDominanceTag');
      const elDomLbl = document.getElementById('flowDominanceLabel');
      if (elDomTag && elDomLbl) {
        if (isInstDominant) {
          elDomTag.className = 'flow-hud-dom inst-dominant';
          elDomLbl.textContent = 'INST DOMINANCE ✓';
        } else {
          elDomTag.className = 'flow-hud-dom retail-dominant';
          elDomLbl.textContent = 'RETAIL PRESSURE ▲';
        }
      }
    }

    _drawFlowLine(data, color, fillGradColor, width, hasGlow, padLeft, plotW, midY, scale) {
      const { ctx } = this;
      if (!data || data.length < 2) return;
      
      const segW = plotW / (data.length - 1);
      const points = data.map((v, i) => ({
        x: padLeft + (i * segW),
        y: midY - (v * scale)
      }));

      // Area Fill with smooth gradient
      ctx.beginPath();
      ctx.moveTo(points[0].x, midY);
      points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.lineTo(points[points.length - 1].x, midY);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, midY - 35, 0, midY + 35);
      grad.addColorStop(0, fillGradColor);
      grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.01)');
      grad.addColorStop(1, fillGradColor);
      ctx.fillStyle = grad;
      ctx.fill();

      // Main Line (Quadratic Bezier Curve)
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 0; i < points.length - 1; i++) {
        const cx = (points[i].x + points[i + 1].x) / 2;
        const cy = (points[i].y + points[i + 1].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, cx, cy);
      }

      if (hasGlow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 8 + Math.sin(this.glowPhase) * 3;
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.shadowBlur = 0;

      // End point beacon pulse on leading edge
      const last = points[points.length - 1];
      if (hasGlow) {
        // Outer pulsing beacon halo
        ctx.beginPath();
        const pulseR = width * 2.2 + Math.sin(this.glowPhase) * 1.5;
        ctx.arc(last.x, last.y, Math.max(3, pulseR), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 245, 200, 0.25)';
        ctx.fill();
      }

      // Core anchor dot
      ctx.beginPath();
      ctx.arc(last.x, last.y, width * 1.2, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  class SqueezeGauge {
    constructor(canvasId) {
      this.canvas = document.getElementById(canvasId);
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
      this.logicalW = 0;
      this.logicalH = 0;
      this.lastPct = 50;
    }

    _resize() {
      if (!this.canvas || !this.ctx) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const displayW = rect.width > 0 ? Math.floor(rect.width) : 280;
      const displayH = rect.height > 0 ? Math.floor(rect.height) : 130;
      
      const realW = Math.floor(displayW * dpr);
      const realH = Math.floor(displayH * dpr);

      if (this.canvas.width !== realW || this.canvas.height !== realH) {
        this.canvas.width = realW;
        this.canvas.height = realH;
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.logicalW = displayW;
      this.logicalH = displayH;
    }

    render(pct) {
      if (!this.canvas || !this.ctx) return;
      this._resize();
      const { ctx } = this;
      const W = this.logicalW || 280;
      const H = this.logicalH || 130;
      ctx.clearRect(0, 0, W, H);

      const val = Math.max(0, Math.min(100, typeof pct === 'number' ? pct : 50));
      this.lastPct = val;

      const cx = W / 2;
      const cy = H * 0.85;
      const r = Math.min(W * 0.42, H * 0.72);
      const startAngle = Math.PI;
      const endAngle = 2 * Math.PI;
      const filled = startAngle + (val / 100) * Math.PI;

      // ── 1. Outer Dark Bezel Track ──
      ctx.beginPath();
      ctx.arc(cx, cy, r + 7, startAngle, endAngle);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // ── 2. Background Metallic Arc ──
      ctx.beginPath();
      ctx.arc(cx, cy, r, startAngle, endAngle);
      ctx.strokeStyle = 'rgba(18, 25, 40, 0.95)';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.stroke();

      // ── 3. Active Colored Gradient Arc ──
      const color = val >= 70 ? '#00f5c8' : val >= 40 ? '#ffd700' : '#ff1744';
      const grad = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
      grad.addColorStop(0, '#7b5ea7');
      grad.addColorStop(0.5, '#00b0ff');
      grad.addColorStop(1, color);

      ctx.beginPath();
      ctx.arc(cx, cy, r, startAngle, filled);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // ── 4. Precision Radial Ticks ──
      ctx.lineWidth = 1.5;
      for (let i = 0; i <= 10; i++) {
        const angle = startAngle + (i / 10) * Math.PI;
        const isMajor = i % 2 === 0;
        const tickLen = isMajor ? 12 : 7;
        const innerR = r - 10 - tickLen;
        const outerR = r - 10;
        
        ctx.beginPath();
        ctx.moveTo(cx + innerR * Math.cos(angle), cy + innerR * Math.sin(angle));
        ctx.lineTo(cx + outerR * Math.cos(angle), cy + outerR * Math.sin(angle));
        
        const isPassed = i <= (val / 10);
        ctx.strokeStyle = isPassed ? color : 'rgba(78, 85, 100, 0.35)';
        ctx.stroke();
      }

      // ── 5. Aerodynamic Glowing Needle ──
      const needleAngle = startAngle + (val / 100) * Math.PI;
      const needleR = r * 0.76;
      
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(needleAngle);

      // Needle Blade
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(needleR, 0);
      ctx.lineTo(0, 2);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#00f5c8';
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.restore();

      // ── 6. Central Pivot Hub ──
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#060a12';
      ctx.strokeStyle = '#00f5c8';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#00f5c8';
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Center Pin
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }

  VM.FlowChart = FlowChart;
  VM.SqueezeGauge = SqueezeGauge;
  window.VOLUMATH = VM;
})();
