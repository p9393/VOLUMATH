// Compare the working classifier with the committed engine on exported MT5 data.
// Usage: node replay_topology.js OUTPUT.json
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const { createPocTracker } = require('./replay_poc');
const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
function load(source) {
  const window = { VOLUMATH: {} };
  vm.runInNewContext(source, { window, console: { log() {} }, setInterval() {} });
  return { window, classify: window.VOLUMATH.computeTopologicalClassification };
}
const engines = {
  committed: load(execFileSync('git', ['show', 'HEAD:engine.js'], { cwd: root, encoding: 'utf8' })),
  current: load(fs.readFileSync(path.join(root, 'engine.js'), 'utf8')),
  previousPocApproximation: load(fs.readFileSync(path.join(root, 'engine.js'), 'utf8'))
};
for (const day of data.sessions) {
  const footprint = {}, bars = [], asset = {};
  const stats = {};
  let observations = 0, disagreements = 0, insufficient = 0, ambiguous = 0;
  const lobeCounts = {};
  const pocTracker = createPocTracker();
  let tpocDistinct = 0, dpocDistinct = 0, dpocUnavailable = 0, pocClassificationChanges = 0;
  const ribbonNext = { observations: 0, sameDirection: 0, oppositeDirection: 0, unchanged: 0 };
  let previousBar = null, previousResult = null, previousWasUncertain = true;
  const sequence = [];
  for (const key of Object.keys(engines)) {
    asset[key] = { tickSize: data.tickSize };
    stats[key] = { changes: 0, counts: {}, previous: null };
  }
  let high = -Infinity, low = Infinity, vol = 0, delta = 0;
  for (const bar of day.bars) {
    bars.push(bar);
    pocTracker.addBracket(bar.footprint);
    high = Math.max(high, bar.high); low = Math.min(low, bar.low);
    for (const point of bar.footprint) {
      const node = footprint[point.p] ||= { v: 0, b: 0, s: 0 };
      node.v += point.v; node.b += point.b; node.s += point.s;
      vol += point.v; delta += point.d;
    }
    const levels = Object.keys(footprint).map(Number).sort((a, b) => a - b);
    if (!levels.length) continue;
    let pocIndex = 0;
    levels.forEach((p, i) => { if (footprint[p].v > footprint[levels[pocIndex]].v) pocIndex = i; });
    let lo = pocIndex, hi = pocIndex, vaVol = footprint[levels[pocIndex]].v;
    while (vaVol < vol * 0.7 && (lo > 0 || hi < levels.length - 1)) {
      const down = lo > 0 ? footprint[levels[lo - 1]].v : -1;
      const up = hi < levels.length - 1 ? footprint[levels[hi + 1]].v : -1;
      vaVol += down > up ? footprint[levels[--lo]].v : footprint[levels[++hi]].v;
    }
    const poc = pocTracker.values();
    if (poc.tpoc !== levels[pocIndex]) tpocDistinct++;
    if (poc.dpoc === null) dpocUnavailable++;
    else if (poc.dpoc !== levels[pocIndex]) dpocDistinct++;
    const session = { high, low, vpoc: levels[pocIndex], tpoc: poc.tpoc, dpoc: poc.dpoc,
      val: levels[lo], vah: levels[hi], vol, delta, footprint };
    const results = {};
    for (const [key, engine] of Object.entries(engines)) {
      engine.window.m30Bars = bars;
      const input = key === 'previousPocApproximation'
        ? { ...session, tpoc: session.vpoc, dpoc: session.vpoc } : session;
      const result = engine.classify(asset[key], input, bar.close);
      results[key] = result;
      const stat = stats[key];
      if (stat.previous && stat.previous !== result.active) stat.changes++;
      stat.previous = result.active;
      stat.counts[result.active] = (stat.counts[result.active] || 0) + 1;
    }
    // Descriptive next-bar movement only; this is not a backtest of trading results.
    if (previousBar && bar.time - previousBar.time === 1800 && previousResult &&
        previousResult.active === 'ribbon' && !previousWasUncertain) {
      const direction = previousResult.name.includes('RIBASSISTA') ? -1 : previousResult.name.includes('RIALZISTA') ? 1 : 0;
      if (direction) {
        ribbonNext.observations++;
        const move = (bar.close - previousBar.close) * direction;
        if (move > 0) ribbonNext.sameDirection++;
        else if (move < 0) ribbonNext.oppositeDirection++;
        else ribbonNext.unchanged++;
      }
    }
    observations++;
    if (results.current.active !== results.previousPocApproximation.active) pocClassificationChanges++;
    if (results.committed.active !== results.current.active) disagreements++;
    if (!results.current.metrics.profileAvailable) insufficient++;
    else {
      const lobes = results.current.metrics.profileLobes;
      lobeCounts[lobes] = (lobeCounts[lobes] || 0) + 1;
    }
    const sorted = Object.values(results.current.scores).sort((a, b) => b - a);
    if (sorted[0] - sorted[1] < 8) ambiguous++;
    previousBar = bar;
    previousResult = results.current;
    previousWasUncertain = !results.current.metrics.profileAvailable || sorted[0] - sorted[1] < 8;
    sequence.push({ time: bar.time, active: results.current.active });
  }
  let reversions = 0;
  for (let i = 2; i < sequence.length; i++) {
    const [a, b, c] = sequence.slice(i - 2, i + 1);
    if (b.time - a.time === 1800 && c.time - b.time === 1800 && a.active === c.active && a.active !== b.active) reversions++;
  }
  for (const stat of Object.values(stats)) delete stat.previous;
  console.log(JSON.stringify({ date: day.date, bars: bars.length, acceptedTicks: day.acceptedTicks,
    cfdProxy: day.cfdProxy, observations, disagreements, insufficient, ambiguous, lobeCounts,
    poc: { tpocDistinct, dpocDistinct, dpocUnavailable, classificationChanges: pocClassificationChanges },
    reversions, ribbonNext, stats }));
}
