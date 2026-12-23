// Build POCs from the footprint observed so far, one M30 bracket at a time.
// TPO counts each price once per bracket; it never fills unobserved prices.
// Ties use the price nearest the observed profile midpoint, then the lower price.
function createPocTracker() {
  const profile = new Map();
  return {
    addBracket(points) {
      const seen = new Set();
      for (const pt of points) {
        const price = Number(pt.p), buy = Number(pt.b), sell = Number(pt.s);
        if (!Number.isFinite(price) || !Number.isFinite(buy) || !Number.isFinite(sell)) continue;
        let level = profile.get(price);
        if (!level) profile.set(price, level = { brackets: 0, delta: 0 });
        level.delta += buy - sell;
        if (!seen.has(price)) { level.brackets++; seen.add(price); }
      }
    },
    values() {
      const prices = Array.from(profile.keys()).sort((a, b) => a - b);
      if (!prices.length) return { tpoc: null, dpoc: null };
      const mid = (prices[0] + prices[prices.length - 1]) / 2;
      const choose = (score, requirePositive) => {
        let best = null, bestScore = requirePositive ? 0 : -Infinity;
        for (const price of prices) {
          const value = score(profile.get(price));
          if (value > bestScore || (best !== null && value === bestScore && Math.abs(price - mid) < Math.abs(best - mid))) {
            best = price; bestScore = value;
          }
        }
        return best;
      };
      return { tpoc: choose(x => x.brackets, false), dpoc: choose(x => Math.abs(x.delta), true) };
    }
  };
}
module.exports = { createPocTracker };
