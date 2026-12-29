// Skyward fly mode rules (owner PLAY): the Focus bar and the quiet ghost count. Pure, no DOM, no three.
export const NEED = 0.15;                                                       // Focus needed to start a zoom
const DEF = { focusOn: 1, focusSec: 20, focusHit: 1.5, focusPerfect: 3, focusCruise: 1.2 };

// All times are seconds as the player feels them. A shot that hits gives Focus back, a miss gives nothing.
export function createRules(tw) {
  const T = k => { const v = tw?.(k); return Number.isFinite(v) ? v : DEF[k]; };
  const R = {
    focus: 1, ghosts: 0,
    stats: { shots: 0, perfect: 0, good: 0, wide: 0, hits: 0, focusEmpty: 0, ghosts: 0 },
    get endless() { return T('focusOn') < 0.5; },
    get empty() { return !R.endless && R.focus <= 0; },
    get ready() { return R.endless || R.focus >= NEED; },
    // true only in the frame in which the bar runs dry
    tick(rdt, inBullet) {
      if (R.endless) { R.focus = 1; return false; }
      if (!(rdt > 0)) return false;
      const was = R.focus, sec = Math.max(0.1, T('focusSec'));
      R.focus = inBullet ? Math.max(0, was - rdt / sec) : Math.min(1, was + rdt * T('focusCruise') / sec);
      if (inBullet && was > 0 && R.focus <= 0) { R.stats.focusEmpty++; return true; }
      return false;
    },
    shot(grade, killed, hit = killed || grade !== 'wide') {
      R.stats.shots++; if (grade in R.stats) R.stats[grade]++;
      if (killed) R.stats.ghosts = ++R.ghosts;
      if (!hit) return;
      R.stats.hits++;
      R.focus = Math.min(1, R.focus + T(grade === 'perfect' ? 'focusPerfect' : 'focusHit') / Math.max(0.1, T('focusSec')));
    },
    reset() { R.focus = 1; R.ghosts = 0; for (const k in R.stats) R.stats[k] = 0; },
  };
  return R;
}
