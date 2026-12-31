// Quality ladder (contract section 6): 0 best .. 3 lowest. Auto mode only ever steps down.
export const LEVELS = [
  { dpr: 2, candlesLess: 0, amount: 1 },
  { dpr: 1.5, candlesLess: 2, amount: 0.75 },
  { dpr: 1.25, candlesLess: 4, amount: 0.5 },
  { dpr: 1, candlesLess: 6, amount: 0.35 },
];
const FRAMES = 90, SLOW_MS = 20, SKIP_MS = 2000;

export function createQuality(ctx, renderer) {
  let q = -1;            // level in force
  let autoQ = 0;         // lowest point auto mode has reached this session
  let sum = 0, n = 0, skip = SKIP_MS, fps = 0, frames = 0, time = 0;
  let candles = null, candleCount = -1, scene3 = null;

  const reset = () => { sum = 0; n = 0; skip = SKIP_MS; };
  globalThis.addEventListener?.('resize', reset);
  globalThis.document?.addEventListener?.('visibilitychange', reset);

  const fixed = () => {
    const c = ctx.cfg?.quality ?? -1;
    return c >= 0 ? Math.min(3, c | 0) : -1;
  };

  // facades may be built after us, and the tweak menu may change candleCount
  function push() {
    const want = Math.max(0, (ctx.cfg?.candleCount ?? 12) - LEVELS[q].candlesLess);
    if (ctx.candles && (ctx.candles !== candles || want !== candleCount)) {
      candles = ctx.candles; candleCount = want;
      candles.setCount?.(want);
    }
    if (ctx.scene3 && ctx.scene3 !== scene3) {
      scene3 = ctx.scene3;
      scene3.setQuality?.(q);
    }
  }

  function set(level) {
    const next = Math.max(0, Math.min(3, level | 0));
    if (next !== q) {
      q = next;
      ctx.q = q;
      renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, LEVELS[q].dpr));
      scene3 = null; candleCount = -1;
      sum = 0; n = 0;
    }
    push();
  }

  set(fixed() >= 0 ? fixed() : 0);

  return {
    set,
    get q() { return q; },
    get fps() { return time > 0 ? frames * 1000 / time : fps; },   // session average, for the report
    update(dtMs) {
      const f = fixed();
      const want = f >= 0 ? f : autoQ;
      if (want !== q) set(want); else push();
      if (!(dtMs > 0) || dtMs > 250) return;     // hiccup or background tab
      if (skip > 0) { skip -= dtMs; return; }
      frames++; time += dtMs;
      sum += dtMs; n++;
      if (n < FRAMES) return;
      const avg = sum / n;
      sum = 0; n = 0;
      fps = 1000 / avg;
      if (f < 0 && avg > SLOW_MS && autoQ < 3) { autoQ++; set(autoQ); }
    },
  };
}
