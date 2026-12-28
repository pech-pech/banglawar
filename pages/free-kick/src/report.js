// PURE. Plain text bug / feel report, at most 60 lines.
import { TWEAKS } from './config.js';

const MAX = 60;
const CAREER_MIN = 18; // lines kept for the career block (level, class, nodes, life, medals) // admin default
const num = (v, d = 2) => (Number.isFinite(v) ? String(+v.toFixed(d)) : '-');
const one = (v) => String(v ?? '-').replace(/\s+/g, ' ').trim().slice(0, 160);

function viewportText(v) {
  if (v && typeof v === 'object') return `${v.w ?? v.width}x${v.h ?? v.height}${v.dpr ? ' @' + num(v.dpr) : ''}`;
  return one(v);
}

function fpsText(f) {
  if (f && typeof f === 'object') {
    return Object.entries(f).filter(([k]) => k !== 'backend' && k !== 'quality')
      .map(([k, v]) => `${k} ${typeof v === 'number' ? num(v) : v}`).join(', ');
  }
  return typeof f === 'number' ? num(f, 1) : one(f);
}

// accepts { result, input }, or a KickResult with an optional .input
function kickLine(k, i) {
  const res = k?.result ?? k ?? {};
  const inp = k?.input ?? res.input ?? res;
  return `${i + 1}. ${res.outcome ?? '-'}${res.zone ? ' ' + res.zone : ''} ${inp.shot ?? res.shot ?? '-'}`
    + ` pow ${num(inp.power)} yaw ${num(inp.yaw, 3)} pit ${num(inp.pitch, 3)} side ${num(inp.side)} top ${num(inp.top)}`
    + ` q ${num(inp.quality)} | ${num(res.dist, 1)}m ${num(res.topSpeed, 0)}kmh bend ${num(res.bendM)}`;
}

export function buildReport({ build, seed, viewport, backend, quality, fps, T, career, clauses, kicks, preset } = {}) {
  const head = [
    'FLOODLIGHT FREE KICK REPORT',
    `build ${one(build)} | seed ${one(seed)}`,
    `view ${viewportText(viewport)} | ${one(backend)} | quality ${one(quality)}`,
    `fps ${fpsText(fps)}`,
    `preset ${one(preset?.name ?? preset)}`,
  ];

  const changed = TWEAKS.filter((d) => typeof T?.[d.key] === 'number' && Math.abs(T[d.key] - d.def) > 1e-9)
    .map((d) => `${d.key}=${num(T[d.key], 3)} (${d.def})`);
  const tweakLines = changed.length ? [`TWEAKS changed: ${changed.length} (default)`] : ['TWEAKS: all default'];
  for (let i = 0; i < changed.length; i += 4) tweakLines.push('  ' + changed.slice(i, i + 4).join(', '));

  const kickList = (kicks || []).slice(-12);
  const kickLines = [`KICKS (last ${kickList.length})`, ...kickList.map(kickLine)];

  // a long tweak list gives way to the career block
  const tweakRoom = MAX - head.length - kickLines.length - 1 - CAREER_MIN;
  if (tweakLines.length > tweakRoom) tweakLines.splice(tweakRoom - 1, Infinity, `  (+${tweakLines.length - tweakRoom + 1} more tweak lines)`);

  // career gets whatever room is left
  const room = MAX - head.length - tweakLines.length - kickLines.length - 1;
  let careerLines = (Array.isArray(career) ? career : career ? String(career).split('\n') : ['none'])
    .map((l) => one(l).replace(/ clauses (\d+)\/(\d+)/, ' past clauses met $1 of $2'));
  if (clauses?.length) careerLines.splice(2, 0, one(`Active clauses ${clauses.filter((c) => c.done).length} of ${clauses.length} met: ${clauses.map((c) => `${c.text} ${c.progress}/${c.target}`).join('; ')}`));
  if (careerLines.length > room) careerLines = [...careerLines.slice(0, room - 1), `(+${careerLines.length - room + 1} more)`];

  return [...head, ...tweakLines, 'CAREER', ...careerLines, ...kickLines].slice(0, MAX).join('\n');
}
