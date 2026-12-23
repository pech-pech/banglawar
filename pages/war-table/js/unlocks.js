// Marks, the unlock track and paying a finished run. Pure; the store is passed in.
import { CARD } from './cards.js';
import { LORD } from './lords.js';
import { standings } from './league.js';

export const TRACK = [
  { marks: 1, type: 'card', id: 'fenrir' },
  { marks: 3, type: 'lord', id: 'boudica' },
  { marks: 5, type: 'modifier', id: 'siege' },
];

export const MODIFIERS = {
  siege: { id: 'siege', name: 'Siege Season', text: 'Every new pack has at least 3 towers.' },
};

const TITLE_MARKS = 2;

const nameOf = ({ type, id }) =>
  ({ card: CARD, lord: LORD, modifier: MODIFIERS })[type]?.[id]?.name ?? id;

export function unlockedFrom(marks, cfg) {
  const out = { cards: [], lords: [], modifiers: [] };
  for (const row of TRACK) {
    if (cfg?.unlockAll || marks >= row.marks) out[row.type + 's'].push(row.id);
  }
  return out;
}

function marksFor(run) {
  if (run.replay || run.cfg?.unlockAll) return 0;
  let wins = 0;
  for (const round of run.battles || []) {
    for (const { a, b, log } of round || []) {
      if ((a === 0 && log?.winner === 'a') || (b === 0 && log?.winner === 'b')) wins++;
    }
  }
  if (!wins) return 0;
  const title = standings(run.table, run.seed).find(r => r.seat === 0)?.place === 1;
  return wins + (title ? TITLE_MARKS : 0);
}

// What makes two calls "the same run", including after a reload. cfg is left out on purpose:
// playback speed may change mid-run. admin default: same seed and same picks = same run.
function runKey(run) {
  const text = JSON.stringify([run.modifierId ?? null, run.history ?? []]);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return `${run.seedText}:${(h >>> 0).toString(36)}`;
}

// A second call for the same run pays nothing more and returns the first answer again,
// so the end screen reads the same after a reload.
export function awardRun(store, run) {
  let from = store.marks;
  let to = from;
  let earned = 0;
  const open = !!run && run.phase === 'end';
  const due = open ? marksFor(run) : 0;
  if (due > 0) ({ earned, from, to } = store.payRun(runKey(run), due));
  if (run?.cfg?.unlockAll) return { marksEarned: 0, unlocked: [], next: null };
  const unlocked = TRACK.filter(r => r.marks > from && r.marks <= to).map(r => ({ ...r, name: nameOf(r) }));
  const row = TRACK.find(r => r.marks > to);
  const next = row ? { type: row.type, id: row.id, name: nameOf(row), need: row.marks - to } : null;
  return { marksEarned: earned, unlocked, next };
}
