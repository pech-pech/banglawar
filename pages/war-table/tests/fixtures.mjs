// Fixed-seed runs for tests and screens. Each export is a function returning a fresh plain-JSON RunState.
import { createRun, pickCard, endBattle, nextRound, autoPick } from '../js/run.js';
import { defaultCfg } from '../js/config.js';
import { unlockedFrom } from '../js/unlocks.js';

export const SEEDS = { midDraft: 'DRAFT1', battle: 'BATTL1', result: 'RESLT1', end: 'ENDRN1' };

function make(seedText) {
  const cfg = defaultCfg();
  return createRun({ seedText, cfg, unlocks: unlockedFrom(0, cfg) });
}

// Drive seat 0 with autoPick until done(run) is true.
function until(run, done) {
  for (let guard = 0; guard < 100 && !done(run); guard++) {
    if (run.phase === 'draft') pickCard(run, autoPick(run));
    else if (run.phase === 'battle') endBattle(run);
    else if (run.phase === 'result') nextRound(run);
    else break;
  }
  if (!done(run)) throw new Error(`fixture ${run.seedText} stuck in ${run.phase} r${run.round} p${run.pickNo}`);
  return run;
}

export const midDraft = () => until(make(SEEDS.midDraft), r => r.phase === 'draft' && r.round === 2 && r.pickNo === 3);
export const battle = () => until(make(SEEDS.battle), r => r.phase === 'battle');
export const result = () => until(make(SEEDS.result), r => r.phase === 'result');
export const end = () => until(make(SEEDS.end), r => r.phase === 'end');
