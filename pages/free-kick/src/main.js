// main.js: boot, save, UI wiring, career <-> kick, test hooks. INTEGRATOR.
import { tweaks, TWEAKS, DEFAULTS, isDev } from './config.js';
import { save, retireOldCareer } from './save.js';
import { buildReport } from './report.js';
import { createUI } from './ui.js';
import { createControls } from './controls.js';
import { createMore } from './more.js';
import { createMoves } from './moves.js';
import { createAudio } from './audio.js';
import { createCareer } from './career.js';
import { newMeta, buyUnlock, starsForV1, UNLOCKS } from './unlocks.js';
import { rankAt } from './rules-ranks.js';
import { makeSeason } from './map.js';
import { newMods } from './perks.js';
import { autoInput } from './kicksim.js';
import { autoDrill } from './drills.js';
import { rng } from './rng.js';
import { createEngine } from './engine.js';
import { createWorld } from './world.js';
import { createPlay } from './play.js';

const Q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const nextFrame = () => new Promise((r) => setTimeout(r, 0));
const build = document.querySelector('meta[name="pgs-build"]')?.content || 'dev';

// ---- saved state -----------------------------------------------------------------------------------------------------------
const T = tweaks();
{ const s = save.get('tweaks', {}) || {}; for (const t of TWEAKS) if (Number.isFinite(s[t.key])) T[t.key] = Math.min(t.max, Math.max(t.min, s[t.key])); }
const settings = { control: 'drag', quality: 'auto', sound: true, reducedMotion: false, hand: 'right', forceGL: false, ...(save.get('settings', {}) || {}) };
let meta = { ...newMeta(), ...(save.get('meta', {}) || {}) };
let career = null, kicks = [], testing = false;
const osReduced = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => !!settings.reducedMotion || osReduced.matches;
const paintSettings = () => { const d = document.documentElement; d.classList.toggle('reduced', reduced()); d.dataset.hand = settings.hand; };
paintSettings();
const newSeed = () => (Q.has('seed') ? Number(Q.get('seed')) >>> 0 : (Date.now() ^ (performance.now() * 1000)) >>> 0);

// ---- 2D ---------------------------------------------------------------------------------------------------------------------
const audio = Q.has('noaudio') ? { unlock() {}, setRain() {}, setCrowd() {}, sfx() {}, swell() {}, mute() {}, update() {} } : createAudio(settings);
audio.mute(!settings.sound);
addEventListener('pointerdown', () => audio.unlock(), { capture: true });
addEventListener('keydown', () => audio.unlock(), { capture: true });

const ui = createUI({ root: $('ui'), onAct: act, onUi, T, save });
const hud = ui.hud;
let eng = null, world = null, play = null, progress = { p: 0, label: 'Opening the gates' }, build3d = null, software = false;

const proj = { x: 0, y: 0 };
let v3 = null;
const controls = createControls({
  pad: hud.pad, hud, T,
  getContext: () => ({
    node: play?.node, mods: play?.mods, shots: play?.mods?.shots || ['curl'], shot: play?.shot || 'curl', left: settings.hand === 'left', reduced: reduced(),
    project(x, y, z) {
      if (!eng) return proj;
      v3 ||= new eng.THREE.Vector3();
      v3.set(x, y, z).project(eng.camera);
      proj.x = (v3.x * 0.5 + 0.5) * innerWidth; proj.y = (0.5 - v3.y * 0.5) * innerHeight;
      return proj;
    },
  }),
  onAim: (p) => play?.onAim(p),
  onKick: (inp) => { more.close(); return play?.kick(inp); },
  onShot: (id) => play?.setShot(id),
  onUi,
});
const more = createMore({ root: $('ui'), onUi, T, get: () => ({ scheme: settings.control, left: settings.hand === 'left' }) });
/** Thunderbolt and Late dip: play says when they show, the player's taps come back here. */
const moves = createMoves({ root: $('ui'), onThunder: (on) => play?.armThunder(on), onDip: () => play?.dip() });
const hideMoves = () => moves.set({ mode: 'hidden', thunder: false, armed: false, dip: false, left: settings.hand === 'left' });
controls.setScheme(settings.control);

// ---- career <-> screens -------------------------------------------------------------------------------------------------------
const store = () => { if (career && !testing) save.set('career', career.toJSON()); };
const titleVm = () => { const s = save.get('career', null); return { canContinue: !!s, hasCareer: !!s, career: s, meta, loading: !play, label: progress.label }; };
let where = 'title';

/** The ground dresses for the rank. No career (title, demo) = a full ground. */
function dressGround() {
  const rank = career?.state?.rank, ground = world?.stadium;
  ground?.setCrowdFill?.(rank ? rankAt(rank).crowd : 1);
  ground?.setBanner?.(rank === 6 ? career.state.playerName : '');
  ground?.setFlares?.(rank === 6);
}

function title() {
  where = 'title'; career = null; more.close(); hideMoves();
  dressGround();
  hud.setMode('hidden'); ui.setStrip(null); ui.show('title', titleVm());
  if (play) demo();
}
function start(saved) {
  try { career = createCareer({ seed: saved ? saved.seed : newSeed(), T, meta, saved: saved || undefined, name: 'Rook Vale' }); } catch (e) { console.error(e); career = null; }
  if (!career) { ui.toast('That save could not be read. Start a new career.', 'bad'); return; }
  store(); render(true);
}
const SOUND = { sign: 'sign', keep: 'keep', choose: 'deal', buy: 'coin', pick: 'keep', place: 'level', build: 'level', go: 'ui', start: 'whistle', drill: 'whistle' };
const RANK_NEWS = ['goal', 'rank']; // career events: a rank goal met, the trial open, a new trait or shot
function act(name, payload) {
  if (!career) return { ok: false };
  const was = career.phase, r = career.act(name, payload || {}) || { ok: false };
  if (r.ok) for (const n of document.querySelectorAll('.toast')) n.remove(); // old news never covers the next screen
  if (r.msg) ui.toast(r.msg, r.ok ? 'good' : 'bad');
  for (const e of r.events || []) if (e.text && e.text !== r.msg && !/^0 /.test(e.text)) ui.toast(e.text, RANK_NEWS.includes(e.type) ? 'gold' : e.type);
  const news = career.phase === 'rankUp' || was === 'classPick' || (r.events || []).some((e) => RANK_NEWS.includes(e.type));
  if (r.ok) audio.sfx(news ? 'level' : SOUND[name] || 'ui');
  if (was === 'careerEnd' && name === 'finish' && r.ok) {
    if (!testing) { save.set('meta', meta); save.del('career'); }
    title();
    return r;
  }
  store(); render();
  return r;
}

function render(first) {
  const phase = career.phase;
  where = phase;
  ui.closeOverlay?.(); more.close();
  dressGround();
  if (phase === 'kick') { ui.setStrip(null); beginKick(); return; }
  hideMoves();
  if (phase === 'result') { showResult(); return; }
  if (play && (first || play.state !== 'idle')) { play.stop(); menuCam(phase); }
  hud.setMode('hidden');
  ui.setStrip(career.strip());
  ui.show(phase, career.view(), { deck: phase.startsWith('life') ? career.deckView() : null, strip: career.strip() });
}
function menuCam(phase) { world?.cam.to(phase === 'map' ? 'map' : 'menu', {}); eng?.post.setGrade?.('menu'); audio.setCrowd(0.15); }

let kickToken = 0;
/** Labels the career gives its shots (custom ones too); a plain id-as-name leaves the deck its own label. */
const shotNames = () => Object.fromEntries((career.view().shots || []).filter((s) => s.name && s.name.toLowerCase() !== s.id).map((s) => [s.id, s.name]));
const setupKick = () => Object.assign(career.kickSetup(), { names: shotNames(), modsFor: (shot) => career?.phase === 'kick' && career.kickSetup(shot).mods });
async function beginKick() {
  const mine = ++kickToken;
  if (!play) { // the stadium is still being built: say so, then go on by itself
    ui.show('load', progress);
    ui.progress(progress.p, progress.label);
    const ok = await build3d;
    if (mine !== kickToken || !career || career.phase !== 'kick') return;
    if (!ok) { ui.toast('This device could not start 3D.', 'bad'); return; }
    dressGround();
  }
  controls.setScheme(settings.control); // the setting is the one truth, whatever was shown last
  const s = setupKick(), view = career.view();
  ui.show('none');
  hud.setKick({ ...view, opponent: s.node.opponent, form: career.state?.form }, { scheme: settings.control, shot: play.shot, left: settings.hand === 'left' });
  await play.begin(s, { intro: s.tryNo <= 1 && !s.node.drill });
}
function showResult() {
  const last = play?.demo ? null : play?.result, was = career.state?.last; // the bot's kick behind the title is not ours
  const v = { ...career.view(), ...(last ? { topSpeed: last.topSpeed, bendM: last.bendM } : {}), reason: last?.reason ?? was?.reason ?? null, tryNo: career.state?.tryNo, tries: career.kickSetup()?.tries };
  ui.setStrip(null); more.close(); hideMoves();
  ui.show('none');
  hud.setMode('hidden');
  hud.showResult(v, () => act('continue'));
}
/** The show is over. A match kick has its result; a drill goes straight to the next ball, then to its medal. */
function onShowDone() {
  if (!career) return;
  if (career.phase === 'result') showResult();
  else if (career.phase === 'kick') beginKick();
  else render();
}
function onKickDone(result, input) { // money and saves settle at once, the show goes on
  kicks.push({ result, input }); if (kicks.length > 12) kicks.shift();
  if (career?.phase === 'kick') { career.onKick(result); store(); }
}

// ---- UI commands -----------------------------------------------------------------------------------------------------------------
const settingsVm = () => ({ settings, T, tweaks: TWEAKS, build, inCareer: !!career });
const report = () => buildReport({
  build, seed: career?.state?.seed, viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio }, backend: eng?.backend || 'none', quality: eng?.quality || '-',
  fps: eng ? { now: eng.stats.fps, 'p95 ms': eng.stats.p95, scale: eng.stats.scale, draws: eng.stats.drawCalls, tris: eng.stats.tris } : 0, T, career: career?.report?.() || [], clauses: career?.profile?.().contract?.clauses, kicks, preset: save.get('preset', null),
});
const paintDev = () => hud.setDev(isDev(T));
const openTrees = () => ui.openOverlay('trees', career.trees());
/** Points are spent on the overlay: save, tell, and draw it again with the new numbers. */
function spend(r) {
  if (r.msg) ui.toast(r.msg, r.ok ? 'good' : 'bad');
  for (const e of r.events || []) if (e.text && e.text !== r.msg) ui.toast(e.text, e.type);
  if (r.ok) { audio.sfx('level'); store(); if (where !== 'kick' && where !== 'result') ui.setStrip(career.strip()); }
  openTrees();
  return r;
}
function onUi(cmd, p = {}) {
  switch (cmd) {
    case 'askNewCareer': return ui.openOverlay('confirmNew', {});
    case 'newCareer': kicks = []; return start(null);
    case 'continueCareer': return start(save.get('career', null));
    case 'quitCareer': store(); play?.stop(); return title();
    case 'openMore': return more.open();
    case 'openSettings': more.close(); return ui.openOverlay('settings', settingsVm());
    case 'openHowto': return ui.openOverlay('howto', {});
    case 'openUnlocks': return ui.openOverlay('unlocks', { meta, unlocks: UNLOCKS });
    case 'openPause': return ui.openOverlay('pause', { strip: career?.strip() });
    case 'openDeck': return career && ui.openOverlay('deck', career.deckView());
    case 'openProfile': return career && ui.openOverlay('profile', career.profile());
    case 'openTrees': return career && openTrees();
    case 'buyNode': return career && spend(career.buyNode(p.id));
    case 'respec': return career && spend(career.respec());
    case 'overlayClosed': // the hub, the medal screen and the map show the free points
      if (p.name === 'trees' && ['hub', 'drillEnd', 'map'].includes(career?.phase)) render();
      return undefined;
    case 'openRank': return career && ui.openOverlay('rankCard', career.rankCard());
    case 'openTweaks': return openTweaks();
    case 'buyUnlock': { const r = buyUnlock(meta, p.id); ui.toast(r.msg, r.ok ? 'good' : 'bad'); if (r.ok && !testing) save.set('meta', meta); return ui.openOverlay('unlocks', { meta, unlocks: UNLOCKS }); }
    case 'setSetting': return setSetting(p.key, p.value);
    case 'setTweak': return setTweak(p.key, p.value);
    case 'resetCamera': for (const t of TWEAKS) if (t.player) T[t.key] = DEFAULTS[t.key]; saveTweaks(); return undefined;
    case 'copyReport': return copyReport();
    case 'skip': return play?.skip();
    case 'back': ui.closeOverlay(); if (!career && where !== 'title') title(); return undefined;
    case 'setShot': return play?.setShot(p.id);
    case 'setControl': return setSetting('control', p.scheme);
    default: return undefined;
  }
}
function setSetting(key, value) {
  settings[key] = value;
  if (!testing) save.set('settings', settings);
  paintSettings();
  if (key === 'control') { controls.setScheme(value); hud.setScheme(value); }
  if (key === 'hand') $('ui').classList.toggle('left', value === 'left');
  if (key === 'sound') audio.mute(!value);
  if (key === 'quality') eng?.setQuality(value);
  if (key === 'forceGL' && !testing) { store(); location.reload(); } // the picture engine is chosen once, at the start
}
const saveTweaks = () => { if (!testing) save.set('tweaks', Object.fromEntries(TWEAKS.filter((t) => T[t.key] !== t.def).map((t) => [t.key, T[t.key]]))); paintDev(); };
function setTweak(key, value) { if (key in T && Number.isFinite(+value)) { T[key] = +value; saveTweaks(); } }
async function copyReport() {
  try { await navigator.clipboard.writeText(report()); ui.toast('Report copied', 'good'); } catch { ui.toast('Copy was blocked. Open the tweak menu to copy by hand.', 'bad'); }
}
function openTweaks() { return ui.openOverlay('tweaks', { onChange: paintDev, getReport: report }); }

// ---- 3D, built behind the title in small steps -----------------------------------------------------------------------------------
/** Some devices run WebGPU but show a black canvas. Seen black twice: switch to WebGL2 for good, with one reload at most. */
async function checkPicture() {
  if (eng.backend !== 'webgpu' || document.hidden) return;
  if (await eng.readbackCheck()) return;
  await new Promise((r) => setTimeout(r, 400));
  if (document.hidden || await eng.readbackCheck()) return;
  console.warn('WebGPU picture is black: switching to WebGL2');
  settings.forceGL = true;
  save.set('settings', settings); store();
  try { if (sessionStorage.getItem('fk1:glswap')) return; sessionStorage.setItem('fk1:glswap', '1'); } catch { return; }
  location.reload();
}
let fpsOn = false, previewing = false;
/** Settings opened outside a kick: show the kick camera, so its sliders move something. */
function cameraPreview() {
  const on = ui.overlay === 'settings' && (play.demo || play.state === 'idle') && !!play.node;
  if (on === previewing) return;
  previewing = on;
  if (on) world.cam.to('aim', {}); else if (play.demo || play.state === 'idle') menuCam(where);
}
async function make3d() {
  eng = await createEngine({ canvas: $('gl'), T, settings });
  software = eng.softwareGPU;
  world = await createWorld(eng, {
    T, quality: eng.quality, seed: 7, pause: nextFrame,
    onProgress(p, label) { progress = { p, label }; ui.progress(Math.min(p, 0.97), label); },
  });
  play = createPlay({ eng, world, T, audio, hud, controls, reduced, onResult: onKickDone, onDone: onShowDone, moves, left: () => settings.hand === 'left' });
  menuCam(where); dressGround(); world.cam.update(0, 0, {});
  if (!software) await eng.warmup();
  // No GPU: the engine draws at most 2 frames a second outside a kick; the game steps with it, so the menus stay quick.
  let owed = 0;
  eng.onUpdate((dt, t) => {
    if (software) {
      const busy = play.state !== 'idle' && play.state !== 'done' && !play.demo;
      eng.lowRate = !busy;
      if (!busy && (owed += dt) < 0.4) return;
      if (!busy) { dt = 0.1; owed = 0; }
    }
    cameraPreview(); play.update(dt, t); audio.update?.(dt);
    if (T.showFps > 0.5) hud.setFps(`${Math.round(eng.stats.fps)} fps  ${eng.stats.drawCalls} draws  x${(eng.stats.scale || 1).toFixed(2)}  ${eng.backend}`);
    else if (fpsOn) hud.setFps('');
    fpsOn = T.showFps > 0.5;
  });
  eng.start();
  load.stadium = Math.round(performance.now());
  ui.progress(1, 'Ready');
  if (where === 'title') demo();
  setTimeout(checkPicture, 700);
  return true;
}
/** Behind the title a bot takes free kicks. */
function demo() {
  const nd = { ...makeSeason({ r: rng(newSeed()), season: 1, T }).rows.flat().find((n) => n?.type === 'league'), type: 'league', kicks: 1, zone: null, rain: 0.8, wet: 1, keeper: { skill: 0.6, reach: 1.2, react: 0.25, reads: 0.3, twin: false, startX: 0 } };
  const mods = { ...newMods(), bendMul: 1.1 };
  play.begin({ node: nd, mods, tryNo: 1, tries: 1 }, { demo: true }).catch((e) => console.error(e));
}

// ---- test hooks -------------------------------------------------------------------------------------------------------------------
const PHASES = ['offers', 'bargain', 'home', 'rankUp', 'wallTrait', 'signature', 'classPick', 'map', 'hub', 'drillEnd', 'brief', 'perk', 'life', 'lifeChoice', 'lifeResult', 'points', 'talk', 'shop', 'rest', 'seasonEnd', 'careerEnd'];
const STATES = ['title', 'confirm-new', 'settings', 'tweaks', 'howto', 'unlocks', ...PHASES, 'deck', 'profile', 'trees', 'rank-card', 'brief-trial', 'kick-drag', 'kick-taps', 'kick-drill', 'result-goal', 'result-miss'];
let testSeed = 7;
const fakeKick = (goal, shot = 'curl', dist = 27) => ({ outcome: goal ? 'goal' : 'saved', events: [], flightTime: 1.1, topSpeed: 104, bendM: 1.7, zone: goal ? 'top-right' : null, offPost: false, shot, quality: 0.9, power: 0.8, side: 0.6, top: 0.1, dist, targetHit: goal, used: { dip: false, thunder: false },
  reason: goal ? null : { code: 'wind', text: 'Wind pushed it 1.2 m left', dir: 'left', amount: 1.2 } });
/** One plausible act for any phase; `want` steers the map. */
function botAct(c, r, want, lose) {
  const v = c.view(), any = (list) => r.int(0, list.length - 1);
  switch (c.phase) {
    case 'offers': return c.act('pickClub', { id: v.clubs[any(v.clubs)].id });
    case 'bargain': return c.act('sign', {});
    case 'home': return c.act('sign', v.clauses.length ? { i: v.clauses[any(v.clauses)].i } : {});
    case 'rankUp': return v.cards.length ? c.act('pick', { id: v.cards[0].id }) : c.act('continue', {});
    case 'wallTrait': return c.act('choose', { id: v.options[any(v.options)].id });
    case 'signature': return c.act('build', { traits: [v.traits[0].id, v.traits[1].id], name: v.defaultName });
    case 'map': {
      const all = v.rows.flat(), open = v.reachable;
      return c.act('go', { id: open.find((id) => all.find((n) => n.id === id)?.type === want) || open[any(open)] });
    }
    case 'brief': return c.act('start', {});
    case 'kick': { // all shots and ranges get used, so rank goals of every kind move
      const s = c.kickSetup(), shots = s.mods.shots, res = fakeKick(!lose, shots[any(shots)], s.node.dist);
      if (s.node.drill) res.drill = { hit: [1, 0.5, 1, 0, 1][s.node.drill.i], text: 'Test' };
      return c.onKick(res);
    }
    case 'perk': return c.act('pick', { id: v.cards[0].id });
    case 'hub': return ['drillEnd', 'kick-drill'].includes(want) ? c.act('drill', { id: 'hoops' }) : c.act('leave', {});
    case 'classPick': return c.act('choose', { id: v.options[any(v.options)].id });
    case 'life': return c.act('keep', { i: any(v.cards) });
    case 'lifeChoice': case 'rest': case 'talk': return c.act('choose', { i: any(v.options) });
    case 'points': return c.act('place', { id: (v.life.find((l) => l.can) || v.life[0]).id });
    case 'shop': return c.act('leave', {});
    case 'careerEnd': return null;
    default: return c.act('continue', {});
  }
}
// Test states that need a higher rank to exist: the career starts there (test copy of the tweaks only).
const START_RANK = { offers: 4, bargain: 4, talk: 4, shop: 4, wallTrait: 4, signature: 5, classPick: 2 };
function careerAt(phase, rank) {
  const trial = phase === 'brief-trial';
  const node = { lifeChoice: 'life', lifeResult: 'life', points: 'life' }[phase] || phase;
  const tt = { ...T, startRank: rank || START_RANK[phase] || 1, goalsNeed: 1, goalMul: 0.5, classPick: 0, drillEvery: T.drillEvery || 1 };
  for (let s = 0; s < 60; s++) {
    const c = createCareer({ seed: testSeed + s * 101, T: tt, meta: newMeta(), name: 'Rook Vale' }), r = rng(testSeed + s);
    for (let i = 0; i < 1500; i++) {
      if (trial ? c.phase === 'brief' && c.view().trial : phase === 'kick-drill' ? c.phase === 'kick' && c.view().drill : c.phase === phase) return c;
      if (botAct(c, r, node, phase === 'careerEnd') === null) break;
    }
  }
  throw new Error('no route to ' + phase);
}
async function goto(name) {
  testing = true;
  ui.closeOverlay?.(); more.close(); kickToken++;
  if (play && !play.demo) play.stop();
  if (['title', 'confirm-new', 'settings', 'tweaks', 'howto', 'unlocks'].includes(name)) {
    career = null; where = 'title'; hud.setMode('hidden'); ui.setStrip(null); ui.show('title', titleVm()); dressGround();
    if (name === 'confirm-new') onUi('askNewCareer');
    else if (name !== 'title') onUi('open' + name[0].toUpperCase() + name.slice(1));
  } else if (name === 'deck' || name === 'profile' || name === 'rank-card') { career = careerAt('map'); render(); onUi({ deck: 'openDeck', profile: 'openProfile', 'rank-card': 'openRank' }[name]); }
  else if (name === 'trees') { career = careerAt('map', 3); render(); onUi('openTrees'); } // First Team: a class, points to spend
  else if (name.startsWith('kick-')) {
    const drill = name === 'kick-drill', scheme = drill ? 'drag' : name.slice(5);
    controls.setScheme(scheme);
    career = careerAt(drill ? name : 'kick'); where = 'kick';
    const s = setupKick(), view = career.view();
    ui.setStrip(null); ui.show('none');
    hud.setKick({ ...view, opponent: s.node.opponent, form: career.state?.form }, { scheme, shot: 'curl', left: settings.hand === 'left' });
    hud.setMode('aim'); hud.setWind(s.node.wind || { x: 0, z: 0 });
    if (play) await play.begin(s, {}); else controls.enable(true);
  } else if (name.startsWith('result-')) { career = careerAt('kick'); career.onKick(fakeKick(name === 'result-goal')); where = 'result'; showResult(); }
  else { career = careerAt(name); render(); }
  await nextFrame();
  return true;
}
/** Test bot on the moving target: starts its run so that the boot meets the ball at the planned moment (inp.clock). */
function kickOnTime(inp) {
  const period = play.node.target.period, token = kickToken, lead = world.kickTimeline(inp.shot, inp.power).contactTime;
  const late = () => (((play.clock + lead - inp.clock) % period) + period) % period; // s past the wanted moment
  let was = late();
  const id = setInterval(() => {
    if (token !== kickToken || play.state !== 'aim') { clearInterval(id); return; }
    const now = late();
    if (now < was) { clearInterval(id); play.kick(inp); }
    was = now;
  }, 8);
  return true;
}
let readyDone;
const load = {}; // ms since the page was opened: menus usable, stadium built
window.__test = { ctx: { stats: { load } }, ready: new Promise((r) => { readyDone = r; }), states: () => STATES.slice(), goto, seed(n) { testSeed = n >>> 0; } };
window.__fk = {
  T, get eng() { return eng; }, get world() { return world; }, get play() { return play; }, get career() { return career; }, get ready3d() { return build3d; },
  auto: (skill = 0.9, seed = 3) => (play.node.drill && !play.demo ? autoDrill : autoInput)(play.node, play.mods, T, rng(seed), skill),
  kick(inp = window.__fk.auto()) { return Number.isFinite(inp.clock) && play?.node?.target && play.state === 'aim' ? kickOnTime(inp) : play?.kick(inp); },
  state: () => (play && play.state !== 'idle' && !play.demo ? play.state : where), backend: () => eng?.backend || null, skip: () => play?.skip(), report, act, ui, hud, settings,
};

// ---- go -----------------------------------------------------------------------------------------------------------------------------
document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });
addEventListener('pagehide', store);
paintDev();
const retired = retireOldCareer(save, meta, starsForV1);
title();
if (retired) ui.toast(`Your old career retired. +${retired.stars} legacy stars.`, 'good');
load.menus = Math.round(performance.now());
readyDone(true);
build3d = new Promise((r) => setTimeout(r, 60)).then(make3d).catch((e) => { console.error('3D failed', e); ui.progress(1, 'No 3D on this device'); return false; });
