// Plain-text run report for copy and paste. Pure.
import { CARD } from './cards.js';
import { diffCfg } from './config.js';
import { standings } from './league.js';

export function buildReport(run, { build, cfg, store } = {}) {
  const out = [`War Table report`, `Build: ${build ?? 'unknown'}`];
  if (store) out.push(`Marks: ${store.marks}`);
  if (!run) return [...out, 'No war yet.'].join('\n');

  const name = seat => run.lords?.find(l => l.seat === seat)?.name ?? `Seat ${seat}`;
  const card = id => CARD[id]?.name ?? id;
  // admin default: show the settings this run was played with, not the ones picked since.
  const changed = Object.entries(diffCfg(run.cfg ?? cfg));
  out.push(
    `Seed: ${run.seedText}${run.replay ? ' (replay)' : ''}`,
    `Modifier: ${run.modifierId ?? 'none'}`,
    `Changed settings: ${changed.length ? changed.map(([k, v]) => `${k}=${v}`).join(', ') : 'none'}`,
    `Stopped at: round ${run.round}, pick ${run.pickNo}, ${run.phase}`,
    '', 'Picks',
  );
  const history = run.history ?? [];
  for (const round of [...new Set(history.map(h => h.round))]) {
    out.push(`Round ${round}`);
    for (const { seat } of run.lords ?? []) {
      const taken = history.filter(h => h.round === round)
        .flatMap(h => h.takes.filter(t => t.seat === seat).map(t => card(t.cardId)));
      out.push(`  ${name(seat)}: ${taken.join(', ')}`);
    }
  }

  out.push('', 'Battles');
  (run.battles ?? []).forEach((round, r) => {
    for (const { a, b, log } of round ?? []) {
      if (!log) continue;
      const result = log.winner === 'draw' ? 'draw' : `${name(log.winner === 'a' ? a : b)} won`;
      out.push(`  R${r + 1} ${name(a)} vs ${name(b)}: ${result}, ${log.beats} beats, hp ${log.hpA}-${log.hpB}`);
    }
  });

  if (run.table) {
    out.push('', 'Standings');
    for (const s of standings(run.table, run.seed)) {
      out.push(`  ${s.place}. ${name(s.seat)}: ${s.pts} pts, ${s.w}W ${s.d}D ${s.l}L, margin ${s.margin}`);
    }
  }
  return out.join('\n');
}
