// UI (owner U): load bar, menu, how, HUD, end card, settings, tweak menu. DOM only, all inside #ui.
import * as cfg from './config.js';
import { save, parseCode } from './save.js';
import { DISC_COUNT, WORLDS, LEVEL_IDS, BOW, AH, BIG } from './layout.js';
import { LOOKS, nextLook, cleanLook } from './look-list.js';

const QUALITY = [['auto', 'Auto'], ['low', 'Low'], ['mid', 'Mid'], ['high', 'High'], ['max', 'Max']];
const IN_GAME = new Set(['regrow', 'aim', 'flight']);
const LOCK_HINT = `Break all ${DISC_COUNT} glass in the hall to open it`;
// the line under the picker: what is special there. The old two have no `say` in worlds.js
const ABOUT = { hall: 'The first class. Nothing moves here.', fields: 'Open air and long grass. Nothing moves here.' };
const about = (id) => WORLDS[id].say || ABOUT[id] || '';
const SAY_TIMES = 3, SAY_MS = 5200;   // the twist hint: the first 3 rounds of a level, then never again
const RIDE_HINTS = 4;   // "Hold to ride the arrow" is shown at most this often
const PLANT_HINT = 'Plants hide the glass. An arrow clears them and flies on, the next hit breaks it.';

const svg = (body, box = '0 0 24 24', cls = '') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const ICON = {
  gear: svg('<g fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7.2"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M19.2 4.8l-2.1 2.1M6.9 17.1l-2.1 2.1"/></g>'),
  arrow: svg('<path d="M6 1l4 7H7v20l3 6H7.5L6 31l-1.5 3H2l3-6V8H2z" fill="currentColor"/>', '0 0 12 36', 'arrowmark'),
  pip: svg('<g class="glass"><circle cx="12" cy="12" r="10"/></g><g fill="none" stroke="currentColor" stroke-width="1.1"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4.2 4.2M14.8 14.8L19 19M19 5l-4.2 4.2M9.2 14.8L5 19"/></g><path class="crack" d="M5 3l7 8-3 2 8 8" fill="none" stroke="currentColor" stroke-width="1.4"/><g class="leaf"><path d="M11 23q-1-10 12-11 0 12-12 11z"/><path class="vein" d="M11 23l8-7"/></g>'),
  star: svg('<path d="M20 2l4.6 12.2L38 15l-10.4 8.4L31 36l-11-7-11 7 3.400-12.600L2 15l13.400-.8z"/><path class="facet" d="M20 2v27M38 15L9 36M2 15l29 21M15.4 14.2L20 29l4.600-14.800" />', '0 0 40 38'),
};
// projectile looks: brass lines with a touch of each look's own colour
const lookArt = (body) => svg(`<g stroke="#f4e4bd" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none">${body}</g>`, '0 0 32 32', 'lkart');
const LOOK_ICON = {
  wasps: lookArt('<path d="M14 12C9 5 2 5 2 9s6 6 12 5zM18 12c5-7 12-7 12-3s-6 6-12 5z" fill="#c3b6da" fill-opacity=".35" stroke-width="1.2"/><path d="M16 16c6 2 6 9 0 15-6-6-6-13 0-15z" fill="#ffb01f"/><path d="M11.800 21h8.400M12.600 25.500h6.800" stroke="#1c1030" stroke-width="2.600"/><circle cx="16" cy="13" r="3.200" fill="#8d6a34"/><circle cx="16" cy="7.500" r="2.800" fill="#ffb01f"/><path d="M14.500 5L11 1.500M17.500 5L21 1.500"/>'),
  fire: lookArt('<path d="M31 1c0 7 0 14-6 17s-12 0-10-6c1 1 2 2 3 1-1-5 3-7 6-8 0 2 0 3 1 3 2-1 3-5 6-7z" fill="#ff7a24" stroke="#ffe2a0" stroke-width="1.200"/><path d="M3 29L22 10" stroke-width="2.200"/><path d="M26 6l-2 9-7-7z" fill="#fff0b8" stroke="#8d3a10" stroke-width="1.200"/><path d="M8 24l-7 0M8 24l0 7M12 20l-7 0M12 20l0 7"/>'),
  water: lookArt('<path d="M2 30c6-2 6-6 6-9 0-4 3-5 6-6s3-5 6-8c4-4 11-2 10 4s-7 6-10 8-1 5-5 7-4 1-7 3-4 2-6 1z" fill="#4fc3ff" stroke="#e4f8ff"/><path d="M7 26c4-3 2-8 7-9s4-6 8-9" stroke="#1b5e9e" stroke-width="1.500"/><circle cx="25" cy="10" r="1.800" fill="#fff" stroke="none"/><path d="M6 9c2 3 3 4 3 5a3 3 0 0 1-6 0c0-1 1-2 3-5zM25 22c1.500 2.500 2.500 3 2.500 4a2.500 2.500 0 0 1-5 0c0-1 1-1.500 2.500-4z" fill="#4fc3ff" stroke-width="1"/>'),
  butterflies: lookArt('<path d="M15 14C11 4 1 2 2 9s5 9 13 8zM17 14c4-10 14-12 13-5s-5 9-13 8z" fill="#ff8fd0"/><path d="M15 18c-8-1-11 4-8 8s7 1 8-4zM17 18c8-1 11 4 8 8s-7 1-8-4z" fill="#c25ca8"/><path d="M16 12v14" stroke-width="2.600"/><path d="M15.500 11L12 4M16.500 11L20 4"/><g fill="#fff6da" stroke="none"><circle cx="7" cy="9" r="1.800"/><circle cx="25" cy="9" r="1.800"/></g>'),
  snowflake: lookArt('<g stroke="#bfeaff" stroke-width="1.800"><path d="M16 2v28M3.900 9l24.200 14M28.100 9L3.900 23M12.500 4l3.500 3.500L19.500 4M12.500 28l3.500-3.500 3.500 3.500M3.600 13.800l4.800-1.200-1.300-4.800M28.400 13.800l-4.800-1.200 1.300-4.800M3.600 18.200l4.800 1.200-1.300 4.800M28.400 18.200l-4.800 1.200 1.300 4.800"/></g><path d="M16 11l4.300 2.500v5L16 21l-4.300-2.500v-5z" fill="#1c1138" stroke-width="1.300"/>'),
  classic: lookArt('<path d="M3 29L22 10" stroke-width="2.200"/><path d="M29 3l-4 12-8-8z" fill="#6ff2e0"/><path d="M9 23H2M9 23v7M13 19H6M13 19v7"/>'),
};
const lookOf = (id) => LOOKS.find((l) => l.id === id);
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
// level card pictures, in the same engraved line as the crest
const art = (body) => `<svg class="lvart" viewBox="0 0 120 60" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;   // class ac = the world's one light colour (ui.css)
const LEVEL_ART = {
  hall: art('<path d="M10 56V26L60 4l50 22v30M4 56h112"/><path d="M16 29L60 10l44 19" stroke-width=".6"/><circle cx="60" cy="27" r="9"/><circle cx="60" cy="27" r="3"/><path d="M60 18v18M51 27h18M54 21l12 12M66 21L54 33" stroke-width=".6"/><path d="M22 52V37q6-9 12 0v15zM86 52V37q6-9 12 0v15zM28 31v21M92 31v21M46 52v-7q4-6 8 0v7M66 52v-7q4-6 8 0v7"/>'),
  fields: art('<circle cx="30" cy="17" r="7"/><path d="M30 4v3M17 17h3M21 8l2 2M39 8l-2 2M36 25l10 16M28 28l3 17M41 21l18 10" stroke-width=".6"/><path d="M4 42q26-16 52-5t60-6"/><path d="M76 45V21q9-15 18 0v24M80 45V23q5-9 10 0v22M85 14v31M72 45h26" /><path d="M4 56h112M12 56q0-7-4-11M14 56q1-9 6-13M30 56q-1-6-5-9M33 56q1-8 5-10M54 56q0-7-4-10M57 56q2-7 6-9M102 56q-1-7-5-11M106 56q1-8 6-12"/>'),
  lake: art('<g class="ac"><path d="M8 24q12-14 24-7t25-6 25 5 30-10"/><path d="M14 18V8M22 15V4M30 16V5M39 17V7M48 14V3M58 11V2M67 11V3M76 14V5M86 16V6M96 12V3M105 9V2" stroke-width=".6"/></g><path d="M4 38l16-9 12 6 18-11 15 10 14-6 18 9 19-5M4 38h112"/><path d="M18 56l16-9 13 3 11-12M34 47l-7-9M47 50l9 6M74 56l5-9 17-3 8-6M79 47l-9-4M96 44l12 6" stroke-width=".7"/>'),
  clouds: art('<path d="M34 20q26-19 52 0-26 15-52 0zM34 20h52"/><path d="M47 13q-3 7 0 13M60 6v21M73 13q3 7 0 13" stroke-width=".6"/><path d="M42 24l6 12M78 24l-6 12M55 27l1 9M65 27l-1 9" stroke-width=".6"/><path d="M40 36h40l-6 9H47zM86 20l10-7v14zM40 36l-6-3"/><path class="ac" d="M6 54q0-8 9-8 3-8 11-5 7-4 11 4 7-1 8 6 6-4 11 1 5-5 11-1 3-8 12-5 7-6 13 1 10-1 10 7"/><path class="ac" d="M6 22q2-5 7-3 5-4 9 2M98 34q3-5 8-2 5-2 7 3" stroke-width=".7"/>'),
  desert: art('<g class="ac"><circle cx="24" cy="15" r="7"/><path d="M24 3v2M24 25v2M12 15h2M34 15h2M15.500 6.500L17 8M32.500 6.500L31 8M15.500 23.500L17 22M32.500 23.500L31 22" stroke-width=".7"/></g><path d="M56 48L60 8l26 5-3 37M60 12l22 4M56 48q14 5 27 2"/><path d="M64 38l12-16M65 28l7-9M70 43l9-12" stroke-width=".6"/><path class="ac" d="M31 21l37 9L48 46" stroke-width=".7" stroke-dasharray="3 2.500"/><path d="M4 46q24-13 48 2M83 45q14-9 33-3M4 56q28-10 56-2t56-3"/>'),
  river: art('<path d="M4 5q56 9 112-1M60 9v4M54 13h12M54 35h12M60 35v3M57 38v5M60 38v6M63 38v5M24 7.500v5M20 12.500h8M20 27.500h8M24 27.500v5M96 7v5M92 12h8M92 27h8M96 27v5"/><g class="ac"><path d="M54 13q-14 11 0 22M66 13q14 11 0 22M20 12.500q-9 7.500 0 15M28 12.500q9 7.500 0 15M92 12q-9 7.500 0 15M100 12q9 7.500 0 15"/><path d="M49 18.500h22M47 24h26M49 29.500h22M16 17.500h16M16 22.500h16M88 17h16M88 22h16" stroke-width=".7"/></g><path d="M4 48q7-5 14 0t14 0 14 0 14 0 14 0 14 0 14 0 14 0M18 56q7-5 14 0t14 0 14 0 14 0 14 0 14 0"/>'),
  autumn: art('<path d="M55 56q4-12 2-24M66 56q-4-12-2-22M57 34L44 23M58 30l-4-14M64 34l13-12M63 30l4-16M50 28l-9 1M71 28l9 2"/><g class="ac"><path d="M37 32q-10-2-6-11-3-9 8-10 3-8 13-6 9-5 17 1 11-1 12 8 9 5 3 13-1 8-10 6"/><path d="M22 32q5-4 8 0-4 4-8 0zM93 22q5-4 8 0-4 4-8 0zM30 46q5-4 8 0-4 4-8 0zM86 42q5-4 8 0-4 4-8 0zM104 38q4-3 7 0-3 3-7 0z" stroke-width=".8"/></g><path d="M4 56h112M46 56q5-4 9-4M75 56q-5-4-9-4"/><path d="M8 50h16M96 51h14" stroke-width=".6"/>'),
  forge: art('<path d="M4 56l22-13 24-26h20l22 24 24 15z"/><path d="M34 41l5-2M84 41l-6-4M28 50l9-3M96 50l-10-2" stroke-width=".6"/><g class="ac"><path d="M50 17q5 4 10 0t10 0M56 19q-3 10 2 16t-3 13 2 8M64 19q3 8-1 14t5 13-1 10"/><path d="M60 13q-7-6 0-11 6 5 0 11zM46 11l-3-4M74 11l3-4M41 15l-5-1M79 15l5-1M52 6l-1-3M69 6l1-3" /></g>'),
  moon: art('<g class="ac"><circle cx="78" cy="19" r="15"/><path d="M66 11q6-2 8 2t6 1 2 6-6 3-5 8M84 6q-3 4 1 6t7 3M86 24q-4 1-3 5" stroke-width=".8"/></g><path d="M4 48q56-19 112 0"/><ellipse cx="34" cy="49" rx="9" ry="2.500"/><ellipse cx="88" cy="50" rx="7" ry="2"/><ellipse cx="60" cy="55" rx="5" ry="1.500"/><path d="M22 41V27M22 27q-6-2-5-8 4 1 5 5 1-4 5-5 1 6-5 8zM44 37V28M44 28q-4-1-4-6 3 1 4 4 1-3 4-4 0 5-4 6zM22 36q4 0 5-4"/><path d="M8 9v4M6 11h4M48 6v4M46 8h4M108 34v4M106 36h4M104 8v2M103 9h2M34 14v2M33 15h2" stroke-width=".7"/>'),
  storm: art('<path d="M53 48l3-28h9l3 28M54 20h13M56 20v-8h9v8M55 12l5.500-7 5.500 7zM55 30h11M54.500 39h12.500"/><g class="ac"><path d="M65 14l49-9M65 18l49 11M56 14L22 8M56 18l-34 7" stroke-width=".9"/><circle cx="60.500" cy="16" r="1.600"/></g><path d="M44 50q4-5 9-2h15q6-2 9 2"/><path d="M4 48q8-8 16-1 2 3 0 5M20 50q8-7 16 0t16 2 16 0 16-1 16-3 16-2M4 57q9-5 18 0t18 0 18 0 18 0 18 0 18 0"/><path d="M12 32l-3 7M28 33l-3 7M42 31l-3 7M86 36l-3 7M100 37l-3 7M112 35l-2 5" stroke-width=".7"/>'),
};
const MINI_STAR = svg('<path d="M10 1.500l2.500 5.700 6.200.6-4.700 4.100 1.400 6.100L10 14.800 4.600 18 6 11.900 1.300 7.800l6.200-.6z"/>', '0 0 20 20');
const FLAME = svg('<path d="M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 2 2 3 2-3 1-6 2-9z" fill="#ff8a2c" stroke="#ffe2a0" stroke-width="1.200" stroke-linejoin="round"/><path d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5z" fill="#fff0b8"/>');
const PADLOCK = svg('<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="4.5" y="11" width="15" height="11" rx="2" fill="#1c1138" stroke="currentColor" stroke-width="1.4"/><path d="M12 15v3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', '0 0 24 24', 'padlock');
// the view button shows where it takes you
const VIEW_ICON = {
  top: svg('<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><rect x="5" y="2" width="14" height="20" rx="1"/><circle cx="9.5" cy="7" r="2"/><circle cx="14.5" cy="9.5" r="2"/><path d="M8 18q4-3.500 8 0M8 18h8M12 19.500V13.500M10.500 15l1.500-1.500 1.500 1.500"/></g>'),
  third: svg('<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M2 22L8.500 9h7L22 22" stroke-width=".8"/><circle cx="12" cy="5.500" r="3"/><circle cx="12" cy="5.500" r=".6"/><path d="M5 18q7-7 14 0M5 18l7 1.500 7-1.500M12 22.500V11M10.500 12.500L12 11l1.500 1.500"/></g>'),
};
const HOW_ART = `<svg class="howart" viewBox="0 0 280 190" role="img" aria-label="Drag back and let go. The arrow bounces off the wall into a glass disc.">
<g fill="none" stroke="#d9b46a" stroke-linecap="round" stroke-linejoin="round">
<path d="M34 182V14H246v168" stroke-width="1.4"/><path d="M28 182V8H252v174" stroke-width=".6" opacity=".6"/>
<g stroke-width="1.2"><circle cx="92" cy="50" r="22"/><circle cx="92" cy="50" r="13"/><circle cx="92" cy="50" r="4" fill="#ffc24a"/><path d="M92 28v18M92 54v18M70 50h18M96 50h18"/></g>
<path d="M108 144q32-22 64 0" stroke-width="3"/><path d="M108 144l32 5 32-5" stroke-width=".8"/>
<path class="runeline" d="M140 136L244 82 110 55" stroke="#6ff2e0" stroke-width="3.2" stroke-dasharray=".1 10"/>
<circle cx="244" cy="82" r="6" stroke="#6ff2e0" stroke-width="1.2"/>
</g>
<g class="finger"><path d="M140 146v26" stroke="#f4e4bd" stroke-width="1.2" stroke-dasharray="3 4"/><circle cx="140" cy="172" r="9" fill="rgba(244,228,189,.25)" stroke="#f4e4bd" stroke-width="1.4"/></g>
</svg>`;

export function createUI(ctx) {
  const root = document.getElementById('ui');
  const api = () => ctx.api || {};
  const play = () => api().play;
  // score mode: this page is a world inside the shell, which draws the menu, the score and the end card itself
  const host = ctx.host || null;
  root.classList.toggle('realm', !!host);
  root.classList.toggle('big', BIG);              // the mini-map takes the left edge
  const NOT_HERE = new Set(['menu', 'end', 'how', 'load']);
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const $ = (sel, from = root) => from.querySelector(sel);
  const loadScreen = $('#s-load') || root.appendChild(el('<section id="s-load" class="screen"><div class="loadbox"><h1>Glass Archery</h1><div class="bar"><i></i></div><p id="loadLabel"></p></div></section>'));
  const crest = $('.crest', loadScreen)?.outerHTML || '';
  const sysReduced = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();

  // ---- DOM ----
  const menu = el(`<section id="s-menu" class="screen" aria-label="Menu">
    <header class="masthead">${crest}<h1>Glass Archery</h1><p class="school"><span>Wrenlight School</span><i></i><span>dusk class</span></p></header>
    <div class="dock">
    <div class="levels" role="group" aria-label="Worlds">${LEVEL_IDS.map((id) => `<button type="button" class="level lv-${id}" data-act="level" data-v="${id}">${LEVEL_ART[id] || LEVEL_ART.fields}<b>${WORLDS[id].name}</b><i>${WORLDS[id].cls}</i><span></span></button>`).join('')}</div>
    <p class="about" aria-live="polite"></p>
    <nav class="menunav">
      <button type="button" class="btn primary" data-act="play">Play</button>
      <div class="pair"><button type="button" class="btn" data-act="how">How to play</button><button type="button" class="btn" data-act="settings">Settings</button></div>
      <p class="motto">Mend what you break</p>
      <p class="build" ${/^(__|$)/.test(window.PGS_BUILD || '') ? '>build dev' : `data-pgs-build>build ${window.PGS_BUILD}`}</p>
    </nav></div>
  </section>`);
  const how = el(`<section id="s-how" class="screen sheet" role="dialog" aria-label="How to play">
    <div class="panel">
      <h2>The first lesson</h2>
      ${HOW_ART}
      <ol class="lines">
        <li>Drag back anywhere, then let go. The rune line shows your first bounce.</li>
        <li>Every bounce off a wall or screen raises the multiplier.</li>
        <li>${PLANT_HINT}</li>
        <li>Break all the glass. Each spare arrow earns a bonus.</li>
        <li>Hold in flight to ride behind the arrow.</li>
        <li>Tap in flight to skip ahead.</li>
        <li>The view button swaps: from above, or behind the bow.</li>
      </ol>
      <button type="button" class="btn primary" data-act="back">Got it</button>
    </div>
  </section>`);
  const hud = el(`<section id="s-hud" class="screen" aria-label="Score">
    <div class="hudbar">
      <div class="pips" role="img"></div>
      <div class="score"><b id="hScore">0</b><span>score</span></div>
      <div class="quiver" role="img">${ICON.arrow}<b id="hArrows">4</b></div>
      <div class="hudbtns"><button type="button" class="gear viewbtn" data-act="view"></button>
      <button type="button" class="gear" data-act="settings" aria-label="Settings">${ICON.gear}</button></div>
    </div>
    <span class="devbadge" hidden>DEV</span>
    <p class="say" role="status" hidden></p>
    <div class="multchip" aria-hidden="true" hidden></div>
    <div class="flame" aria-hidden="true" hidden>${FLAME}</div>
    <button type="button" class="lookbtn" data-act="look"><span class="lkicon"></span><span class="lkname"></span><em class="lknext" hidden>next shot</em></button>
    <p class="ridehint" hidden>Hold to ride the arrow</p>
    <div class="hint" hidden>
      <svg viewBox="0 0 44 64" aria-hidden="true"><path d="M22 14v34" fill="none" stroke="#d9b46a" stroke-width="1.2" stroke-dasharray="2 5"/><circle cx="22" cy="14" r="9" fill="none" stroke="#d9b46a" stroke-width="1"/><g class="finger"><circle cx="22" cy="14" r="7" fill="#f4e4bd"/></g></svg>
      <p>Drag back, then let go</p>
    </div>
  </section>`);
  const end = el(`<section id="s-end" class="screen" role="dialog" aria-label="Result">
    <div class="panel endcard">
      <h2 id="endTitle"></h2>
      <div class="stars" role="img">${ICON.star}${ICON.star}${ICON.star}</div>
      <p class="bigscore" id="endScore">0</p>
      <p class="unlocked" role="status" hidden>Nine worlds open</p>
      <dl><div><dt>Best</dt><dd id="endBest">0</dd></div><div><dt id="endSpareL">Spare bonus</dt><dd id="endSpare">0</dd></div></dl>
      <div class="endbtns"><button type="button" class="btn primary" data-act="pick" hidden>Pick a world</button><button type="button" class="btn primary" data-act="next" hidden></button>
      <button type="button" class="btn" data-act="newglass">New glass</button><button type="button" class="btn" data-act="sameglass">Same glass</button><button type="button" class="btn" data-act="menu">Menu</button></div>
    </div>
  </section>`);
  const settings = el(`<section id="s-settings" class="screen" role="dialog" aria-label="Settings">
    <header class="sethead"><h2>Settings</h2><span class="devbadge" hidden>DEV</span><button type="button" class="btn" data-act="back">Close</button></header>
    <div class="scroll"><div class="column">
      <h3>Picture</h3>
      <div class="seg" role="group" aria-label="Quality">${QUALITY.map(([v, l]) => `<button type="button" data-act="quality" data-v="${v}">${l}</button>`).join('')}</div>
      <h3>View</h3>
      <div class="seg two" role="group" aria-label="View"><button type="button" data-act="setview" data-v="top">From above</button><button type="button" data-act="setview" data-v="third">Behind bow</button></div>
      <h3>Sound and feel</h3>
      <button type="button" class="btn toggle" data-act="sound" aria-pressed="true"><span>Sound</span><i></i></button>
      <label class="slide"><span>Volume</span><input type="range" id="volume" min="0" max="1" step="0.05"></label>
      <button type="button" class="btn toggle" data-act="reduced" aria-pressed="false"><span>Reduced motion</span><i></i></button>
      <button type="button" class="btn toggle" data-act="haptics" aria-pressed="true"><span>Haptics</span><i></i></button>
      <h3>Choose a glass</h3>
      <div class="pair seedrow"><input type="text" id="seed" inputmode="numeric" autocomplete="off" maxlength="10" aria-label="Seed" placeholder="Seed number"><button type="button" class="btn" data-act="playseed">Play seed</button></div>
      <h3>Tweak menu</h3>
      <h3>Projectile look</h3>
      <div class="seg looks" role="group" aria-label="Projectile look">${LOOKS.map((l) => `<button type="button" data-act="setlook" data-v="${l.id}">${LOOK_ICON[l.id]}<span>${l.name}</span></button>`).join('')}</div>
      <div id="tweaks"></div>
      <button type="button" class="btn" data-act="resetall">Reset all</button>
      <h3>Presets</h3>
      <div class="pair seedrow"><input type="text" id="presetName" maxlength="24" autocomplete="off" aria-label="Preset name" placeholder="Preset name"><button type="button" class="btn" data-act="presetsave">Save</button></div>
      <div id="presets"></div>
      <button type="button" class="btn" data-act="copycode">Copy preset code</button>
      <textarea id="pasteCode" rows="2" aria-label="Paste preset code" placeholder="Paste preset code"></textarea>
      <button type="button" class="btn" data-act="applycode">Apply code</button>
      <h3>For the workshop</h3>
      <button type="button" class="btn" data-act="report">Copy report</button>
      <div id="note" aria-live="polite"></div>
      <button type="button" class="btn" data-act="menu" id="setMenu">Back to menu</button>
      <p class="build" ${/^(__|$)/.test(window.PGS_BUILD || '') ? '>build dev' : `data-pgs-build>build ${window.PGS_BUILD}`}</p>
    </div></div>
  </section>`);
  const dragSvg = el('<svg id="drag" aria-hidden="true" style="display:none"><circle class="zone" r="40"/><line class="shadow"/><line class="pull"/><circle class="tip" r="11"/></svg>');
  const pops = el('<div id="pops" aria-hidden="true"></div>');
  root.append(hud, dragSvg, pops, menu, end, how, settings);
  const screens = { load: loadScreen, menu, how, hud, end, settings };

  // ---- tweaks ----
  const rows = new Map();
  {
    const box = $('#tweaks', settings);
    const groups = new Map();
    for (const d of cfg.TWEAKS) {
      if (!groups.has(d.group)) {
        const g = el(`<div class="group"><button type="button" class="grouphead" data-act="group" aria-expanded="false"><span></span><em></em></button><div class="groupbody" hidden></div></div>`);
        $('span', g).textContent = d.group;
        box.append(g);
        groups.set(d.group, g);
      }
      const row = el(`<div class="tw" data-key="${d.key}"><label for="tw-${d.key}"></label><output for="tw-${d.key}"></output><input type="range" id="tw-${d.key}" min="${d.min}" max="${d.max}" step="${d.step}"><button type="button" class="reset" data-act="reset" data-key="${d.key}">↺</button></div>`);
      $('label', row).textContent = d.label;
      $('button', row).setAttribute('aria-label', 'Reset ' + d.label);
      $('input', row).addEventListener('input', (e) => { cfg.set(d.key, e.target.value); });
      $('.groupbody', groups.get(d.group)).append(row);
      rows.set(d.key, { row, input: $('input', row), out: $('output', row), group: groups.get(d.group), d });
    }
    const plants = groups.get('Plants');
    if (plants) (groups.get('Yard') || groups.get('Shot'))?.after(plants);
    const attack = groups.get('Score attack');
    if (attack) box.prepend(attack);
    const bars = groups.get('Barriers');
    if (bars && attack) attack.after(bars);
  }
  // World twists: this level's own numbers. Tweaks of that group in config.js are sliders like all others; the rest is a read-only list
  const TWISTS = 'World twists', twistRows = [];
  {
    const flat = (o, path = []) => Object.entries(o || {}).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, [...path, k]) : [[...path, k]]));
    const dig = (o, path) => path.reduce((v, k) => (v == null ? v : v[k]), o);
    const base = (WORLDS[ctx.level] || WORLDS.hall).twist, paths = flat(base).filter((q) => !cfg.TWEAKS.some((d) => d.key === q.at(-1)));
    let g = [...root.querySelectorAll('#tweaks .group')].find((x) => $('span', x).textContent === TWISTS);
    if (!g) {
      g = el('<div class="group"><button type="button" class="grouphead" data-act="group" aria-expanded="false"><span></span><em></em></button><div class="groupbody" hidden></div></div>');
      $('span', g).textContent = TWISTS;
      $('#tweaks', settings).append(g);
    }
    const body = $('.groupbody', g), words = (q) => { const t = q.map((k) => ({ n: 'count', r: 'radius (m)', pts: 'points', amp: 'swing (m)', period: 'period (s)', rate: 'turn rate', half: 'half width' })[k] || k).join(' ').replace(/([A-Z])/g, ' $1').toLowerCase(); return t[0].toUpperCase() + t.slice(1); };
    if (!paths.length && !body.childElementCount) body.append(el('<p class="twist">Nothing special in this level.</p>'));
    for (const q of paths) {
      const r = el('<p class="twist"><span></span><b></b></p>');
      $('span', r).textContent = words(q);
      body.append(r);
      twistRows.push(() => {   // ctx.cfg (rules maker) wins when it holds the same key, else the world record
        const c = ctx.cfg, v = dig(c?.twist, q) ?? dig(c, q) ?? dig(base, q);
        $('b', r).textContent = typeof v === 'number' ? String(+v.toFixed(3)) : String(v);
      });
    }
  }
  // score mode has no multipliers, quiver, lantern points or world drift: those sliders do nothing there  // admin default
  if (host) {
    for (const [key, r] of rows) if (r.d.group === 'Score' || ['arrows', 'plantArrows', 'pts', 'driftAmp', 'driftTime'].includes(key)) r.row.hidden = true;
    for (const g of new Set([...rows.values()].map((r) => r.group))) if (!g.querySelector('.tw:not([hidden]), .twist')) g.hidden = true;
  }
  const reloadLine = el('<p class="reloadline" hidden><span>Reload to switch</span><button type="button" class="btn" data-act="reload">Reload</button></p>');
  rows.get('classic')?.row.after(reloadLine);
  let running = 0, syncing = false;   // the mode this page runs: 1 = classic levels
  const clean = (obj) => {
    const o = {};
    for (const d of cfg.TWEAKS) if (obj && Object.hasOwn(obj, d.key) && Number.isFinite(+obj[d.key])) o[d.key] = +obj[d.key];
    return o;
  };
  function paintTweaks() {
    const changed = cfg.diff();
    for (const [key, r] of rows) {
      const v = cfg.get(key);
      if (+r.input.value !== v) r.input.value = v;
      const name = r.d.names?.[v];   // a picker shows its word, the slider stays
      r.out.textContent = name ?? String(v);
      if (name) r.input.setAttribute('aria-valuetext', name);
      r.row.classList.toggle('changed', key in changed);
    }
    for (const f of twistRows) f();
    for (const g of root.querySelectorAll('#tweaks .group')) {
      const n = g.querySelectorAll('.tw.changed').length;
      $('em', g).textContent = n ? n + ' changed' : '';
    }
    for (const b of root.querySelectorAll('.devbadge')) b.hidden = !Object.keys(changed).length;
    reloadLine.hidden = !rows.has('classic') || cfg.get('classic') === running;
  }
  function applyTweaks(obj) {
    const o = clean(obj);
    for (const d of cfg.TWEAKS) d.key in o ? cfg.set(d.key, o[d.key]) : cfg.reset(d.key);
  }
  applyTweaks(save.get('tweaks', {}));
  running = host ? 0 : cfg.get('classic');
  cfg.onChange(() => { if (syncing) return; save.set('tweaks', cfg.diff()); paintTweaks(); host?.tweaks?.(); });

  // ---- presets ----
  function paintPresets() {
    const list = $('#presets', settings);
    const presets = save.get('presets', {});
    list.replaceChildren(...Object.keys(presets).map((n) => {
      const r = el('<div class="preset"><span></span><button type="button" class="btn" data-act="presetload">Load</button><button type="button" class="btn" data-act="presetdel">Delete</button></div>');
      $('span', r).textContent = n;
      for (const b of r.querySelectorAll('button')) b.dataset.name = n;
      return r;
    }));
  }
  const note = (t) => { $('#note', settings).textContent = t; const n = $('#note', settings); if (t) n.scrollIntoView?.({ block: 'nearest' }); };

  // ---- report / clipboard ----
  function report() {
    const s = ctx.stats || {};
    const session = typeof play()?.session === 'function' ? play().session() : play()?.session;
    const shots = session?.shots || [];
    return JSON.stringify({
      game: 'glass-archery', build: window.PGS_BUILD || 'dev', seed: ctx.stage?.seed ?? ctx.seed ?? null,
      level: ctx.level || 'hall', levelName: WORLDS[ctx.level]?.name, view: ctx.view || 'top', unlocked: save.get('unlocked', {}),
      best: Object.fromEntries(LEVEL_IDS.map((id) => [id, save.best(id)])),
      stars: save.get('stars', {}), look: lookId(),
      stats: { fps: s.fps, p50: s.p50, p95: s.p95, tier: s.tier ?? ctx.tier, pr: s.pr, gpu: s.gpu, calls: s.calls, tris: s.tris,
        screen: innerWidth + 'x' + innerHeight, dpr: window.devicePixelRatio || 1 },
      session: session ? { ...session, shots: undefined } : null,
      shots: Array.isArray(shots) ? shots.slice(-40) : [],
      tweaksChanged: cfg.diff(),
    });
  }
  function copy(text, done) {
    const fallback = () => {
      const ta = el('<textarea rows="4" readonly aria-label="Copy this text"></textarea>');
      ta.value = text;
      $('#note', settings).replaceChildren(el('<p>Copy this text:</p>'), ta);
      ta.focus(); ta.select();
      ta.scrollIntoView?.({ block: 'nearest' });
    };
    try { navigator.clipboard.writeText(text).then(() => note(done), fallback); } catch (_) { fallback(); }
  }

  // ---- settings values ----
  const pref = {
    quality: save.get('quality', 'auto'), sound: save.get('sound', true), volume: save.get('volume', 0.8),
    reduced: save.get('reduced', sysReduced), haptics: save.get('haptics', true),
  };
  let audioSeen = null;
  function applyAudio() {
    const a = api().audio;
    if (!a) return;
    audioSeen = a;
    a.setVolume?.(pref.volume);
    a.setMuted?.(!pref.sound);
  }
  function applyPref(key) {
    if (key === 'sound' || key === 'volume') applyAudio();
    if (key === 'reduced') { ctx.reduced = !!pref.reduced; document.documentElement.classList.toggle('calm', !!pref.reduced); }
    if (key === 'quality') ctx.quality = pref.quality; // the engine's setter rebuilds its quality ladder
  }
  function setPref(key, v) { pref[key] = v; save.set(key, v); applyPref(key); paintPrefs(); }
  function paintPrefs() {
    for (const b of settings.querySelectorAll('[data-act=quality]')) b.setAttribute('aria-pressed', String(b.dataset.v === pref.quality));
    for (const k of ['sound', 'reduced', 'haptics']) $(`[data-act=${k}]`, settings).setAttribute('aria-pressed', String(!!pref[k]));
    $('#volume', settings).value = pref.volume;
  }
  $('#volume', settings).addEventListener('input', (e) => setPref('volume', +e.target.value));
  ctx.quality = pref.quality;
  if (save.get('reduced') !== undefined) ctx.reduced = !!pref.reduced;
  document.documentElement.classList.toggle('calm', !!(ctx.reduced ?? pref.reduced));
  const buzz = (p) => { if (pref.haptics && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(p); } catch (_) {} };

  // ---- projectile look: ctx.api.looks switches; this side shows the choice, also before that module stands
  const lookBtn = $('.lookbtn', hud);
  const lookId = () => api().looks?.id ?? cleanLook(save.get('look'));
  let lookNext = false, lookSeen = null;   // picked while an arrow flies and not in use yet
  function paintLook() {
    const l = lookOf(lookId()) || LOOKS[0];
    if (lookBtn.dataset.look !== l.id) {
      lookBtn.dataset.look = l.id;
      lookBtn.style.setProperty('--lc', hex(l.color));
      $('.lkicon', lookBtn).innerHTML = LOOK_ICON[l.id];
      $('.lkname', lookBtn).textContent = l.name;
      lookBtn.setAttribute('aria-label', `Projectile: ${l.name}. Tap for ${lookOf(nextLook(l.id)).name}`);
    }
    $('.lknext', lookBtn).hidden = !lookNext;
    for (const b of settings.querySelectorAll('[data-act=setlook]')) b.setAttribute('aria-pressed', String(b.dataset.v === l.id));
  }
  const waiting = () => { const a = api().looks; return !!a && a.shot !== a.id; };
  function pickLook(id) {
    const a = api().looks;
    if (id === undefined) a?.next?.();
    else if (a) a.pick?.(id);
    else save.set('look', id);
    lookNext = !!(ctx.flight || ctx.state === 'flight') && waiting();
    paintLook();
  }

  // a realm is built ahead of time: what was changed since then is read again when it comes on
  function syncSaved() {
    if (save.isBlocked()) return;
    syncing = true;
    try { applyTweaks(save.get('tweaks', {})); } finally { syncing = false; }
    for (const k of Object.keys(pref)) {
      const v = save.get(k, pref[k]);
      if (v !== pref[k]) { pref[k] = v; applyPref(k); }
    }
    applyAudio();
    const look = save.get('look');
    if (look !== undefined && api().looks && cleanLook(look) !== api().looks.id) api().looks.pick?.(cleanLook(look));
    paintLook();
    const view = save.get('view');
    if ((view === 'top' || view === 'third') && view !== ctx.view && !new URLSearchParams(location.search).has('view')) ctx.setView?.(view);
  }

  // ---- levels and view ----
  const level = LEVEL_IDS.includes(ctx.level) ? ctx.level : 'hall';
  const nextOf = (id) => LEVEL_IDS[(LEVEL_IDS.indexOf(id) + 1) % LEVEL_IDS.length];
  const levelRow = $('.levels', menu);
  let picked = level, nope = false;   // a tap picks a card, Play goes there: the page loads again only once
  for (const s of root.querySelectorAll('.school span:last-child')) s.textContent = WORLDS[level].cls;
  function paintLevels() {
    for (const b of levelRow.children) {
      const id = b.dataset.v, open = save.isOpen(id) || id === level;
      b.classList.toggle('locked', !open);
      b.classList.toggle('live', id === picked);
      b.setAttribute('aria-pressed', String(id === picked));
      const n = save.best(id), st = save.stars(id);
      $('span', b).innerHTML = !open ? PADLOCK + 'Locked'
        : n ? `Best ${n}` + (st ? `<em role="img" aria-label="${st} of 3 stars">${[1, 2, 3].map((i) => (i <= st ? MINI_STAR.replace('class=""', 'class="lit"') : MINI_STAR)).join('')}</em>` : '') : 'No score yet';
    }
    const all = save.isOpen('fields');
    $('.about', menu).textContent = nope ? LOCK_HINT : picked === 'hall' && !all ? `Break all ${DISC_COUNT} glass here to open nine worlds.` : about(picked);
  }
  function centerPicked() {
    const b = levelRow.querySelector('.live');
    if (b) levelRow.scrollLeft = b.offsetLeft - (levelRow.clientWidth - b.offsetWidth) / 2;
  }
  function paintView() {
    const third = ctx.view === 'third', to = third ? 'top' : 'third';
    hud.classList.toggle('topview', !third);      // from above the bow sits low on the screen: css lifts the hint clear of it
    const b = $('.viewbtn', hud);
    b.innerHTML = VIEW_ICON[to];
    b.setAttribute('aria-label', third ? 'View: from above' : 'View: behind bow');
    for (const s of settings.querySelectorAll('[data-act=setview]')) s.setAttribute('aria-pressed', String(s.dataset.v === (third ? 'third' : 'top')));
  }
  const setView = (v) => { ctx.setView?.(v); paintView(); };

  // ---- screens ----
  let current = 'load', back = 'menu', endData = null, endAt = 0, pendingEnd = null, over = false;
  function overlay(on) {   // the shell hides its own layer and stops the timer while the settings are open
    if (!host || on === over) return;
    over = on;
    host.overlay?.(on);
  }
  function show(name, data) {
    if (name === 'draw' || name === 'shatter' || IN_GAME.has(name)) name = 'hud';
    if (!screens[name]) return;
    if (name === 'how' || name === 'settings') {
      if (current !== 'how' && current !== 'settings') back = current === 'load' ? 'menu' : current;
    }
    if (host && current !== name && (name === 'hud' || name === 'settings')) syncSaved();
    if (name === 'end' && !host) {
      if (data) endData = data;
      paintEnd();
      if (current !== 'end') endAt = performance.now();
    }
    if (name === 'hud' || name === 'settings') paintView();
    if (name === 'settings') { paintPrefs(); paintLook(); paintTweaks(); paintPresets(); $('#note', settings).textContent = ''; $('#setMenu', settings).hidden = back === 'menu'; }
    if (name === 'menu') { back = 'menu'; pendingEnd = null; }
    const changed = current !== name;
    current = name;
    overlay(name === 'settings');
    for (const [k, s] of Object.entries(screens)) {
      const on = k === name && !(host && NOT_HERE.has(k));
      s.classList.toggle('on', on);
      s.inert = !on;
    }
    if (changed && name === 'settings') $('.scroll', settings).scrollTop = 0;
    if (changed && name !== 'hud') { drag(null); sayOff(); }
    if (name === 'menu') { nope = false; paintLevels(); if (changed) centerPicked(); }
    if (name === 'hud') paintHud();
  }
  function hide() {
    current = 'none';
    overlay(false);
    for (const s of Object.values(screens)) { s.classList.remove('on'); s.inert = true; }
    drag(null);
  }
  function goBack() {
    if (pendingEnd) { const d = pendingEnd; pendingEnd = null; show('end', d); return; }
    show(back === 'how' || back === 'settings' ? 'menu' : back);
  }
  function error(msg) {
    let e = $('#s-error');
    if (!e) {
      e = el('<section id="s-error" class="screen on" role="alertdialog"><div class="panel"><h2>The lantern went out</h2><p></p><button type="button" class="btn primary">Reload</button></div></section>');
      $('button', e).addEventListener('click', () => location.reload());
      root.append(e);
    }
    hide();
    $('p', e).textContent = msg || 'Something went wrong.';
  }
  let loadTimer = 0;
  function progress(v, label) {
    const p = Math.max(0, Math.min(1, +v || 0));
    $('.bar i', loadScreen).style.transform = `scaleX(${p})`;
    $('.bar', loadScreen).setAttribute('aria-valuenow', String(Math.round(p * 100)));
    if (label) $('#loadLabel', loadScreen).textContent = label;
    clearTimeout(loadTimer);
    if (p >= 1) loadTimer = setTimeout(() => { if (current === 'load') show('menu'); }, 900);
  }

  // ---- HUD ----
  const h = { discs: [], cover: [], arrows: cfg.get('arrows'), score: 0, mult: 1 };
  let hudSig = '', shot = false;
  function setHud(v = {}) {
    if (v.discs !== undefined) h.discs = Array.isArray(v.discs) ? v.discs.map((d) => (typeof d === 'object' ? d.up !== false : !!d)) : Array.from({ length: 4 }, (_, i) => i < v.discs);
    for (const k of ['arrows', 'score', 'mult']) if (Number.isFinite(v[k])) h[k] = v[k];
    paintHud();
  }
  function paintHud() {
    const sig = h.discs.join() + '|' + h.cover.join() + '|' + h.arrows + '|' + h.score;
    if (sig === hudSig) return;
    hudSig = sig;
    const pips = $('.pips', hud);
    if (pips.childElementCount !== h.discs.length) pips.innerHTML = ICON.pip.repeat(h.discs.length);
    h.discs.forEach((up, i) => { pips.children[i].classList.toggle('down', !up); pips.children[i].classList.toggle('cover', up && !!h.cover[i]); });
    const hidden = h.discs.filter((up, i) => up && h.cover[i]).length;
    pips.setAttribute('aria-label', h.discs.filter(Boolean).length + ' glasses standing' + (hidden ? `, ${hidden} hidden by plants` : ''));
    $('#hScore', hud).textContent = h.score;
    $('#hArrows', hud).textContent = h.arrows;
    $('.quiver', hud).setAttribute('aria-label', h.arrows + ' arrows left');
  }

  // ---- the twist of this world, one line under the bar; it fades by itself and takes no touch ----
  const say = $('.say', hud);
  let sayDue = true, sayTimer = 0;
  function sayOff() { clearTimeout(sayTimer); say.hidden = true; }
  // score mode: the shell's barrier line comes first (run.hintUntil, a Date.now() time), then this one
  const hintLeft = () => Math.max(0, (host?.run?.hintUntil || 0) - Date.now());
  function sayShow() {
    clearTimeout(sayTimer);
    const left = hintLeft();
    say.hidden = left > 0;
    sayTimer = left > 0 ? setTimeout(sayShow, left) : setTimeout(sayOff, SAY_MS);
  }
  function sayOn() {
    if (!sayDue) return;
    // score mode: what these lines tell of (drifting glass, lantern points, lids) is not so there
    const line = host && (['clouds', 'river', 'forge'].includes(level) || (BIG && ['desert', 'autumn'].includes(level))) ? '' : WORLDS[level].say;
    // the first round with plants tells of them, once ever; the world's own line waits for the next round
    const plants = !save.get('plantSaid') && h.cover.some(Boolean);
    if (!plants && !line) return;
    sayDue = false;
    if (plants) save.set('plantSaid', true);
    else {
      const said = save.get('said', {}), n = Number(said[level]) || 0;
      if (n >= SAY_TIMES) return;
      save.set('said', { ...said, [level]: n + 1 });
    }
    say.textContent = plants ? PLANT_HINT : line;
    sayShow();
  }

  // ---- world-space labels ----
  function project(p) {
    const c = ctx.camera;
    if (!c || !p) return null;
    const v = c.matrixWorldInverse.elements, m = c.projectionMatrix.elements;
    const x = v[0] * p.x + v[4] * p.y + v[8] * p.z + v[12], y = v[1] * p.x + v[5] * p.y + v[9] * p.z + v[13], z = v[2] * p.x + v[6] * p.y + v[10] * p.z + v[14];
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (!(w > 0)) return null;
    return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * innerWidth, y: (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * innerHeight };
  }
  /* From above, the bow's height on the screen follows the aspect: the hint goes under it when there is room, else over it. */
  const hintEl = $('.hint', hud), bowAt = { x: BOW.x, y: AH, z: BOW.z }; let hintB = -1;
  hintEl.classList.add('wait');
  function placeHint() {
    if (hintEl.hidden || ctx.view === 'third' || ctx.state !== 'aim') return;
    const q = project(bowAt); if (!q) return;
    const h = hintEl.offsetHeight || 56, b = Math.round(innerHeight - q.y > 40 + h + 22 ? 14 : innerHeight - q.y + 42);
    if (Math.abs(b - hintB) > 3) { hintB = b; hintEl.style.setProperty('--hb', b + 'px'); }
    hintEl.classList.remove('wait');
  }
  const inX = (x, m) => Math.max(m, Math.min(innerWidth - m, x));
  const inY = (y) => Math.max(host?.run?.hintUntil > Date.now() ? 150 : 92, Math.min(innerHeight - 30, y));
  let lastPop = '', lastPopAt = 0;
  function pop(text, worldPos, big, kind) {
    if (/^\s*[x×]\s*\d/.test(String(text))) return; // the multiplier chip already says it
    const now = performance.now(), same = String(text) + '|' + (worldPos ? worldPos.x.toFixed(1) + worldPos.z.toFixed(1) : '');
    if (same === lastPop && now - lastPopAt < 80) return;   // play and the bus may both tell of one lantern or lid
    lastPop = same; lastPopAt = now;
    const q = project(worldPos) || { x: innerWidth / 2, y: innerHeight * 0.4 };
    const p = el('<b class="pop"></b>');
    p.textContent = text;
    if (big) p.classList.add('big');
    if (kind) p.classList.add(kind);
    if (/×[\d.]+ ring/.test(p.textContent)) p.classList.add('x2');
    p.style.top = inY(q.y) + 'px';
    pops.append(p);
    let w = p.offsetWidth;   // a long one (the ring's bonus) shrinks to the screen and stays inside it
    if (w > innerWidth - 16) { p.style.fontSize = parseFloat(getComputedStyle(p).fontSize) * (innerWidth - 16) / w + 'px'; w = innerWidth - 16; }
    p.style.left = inX(q.x, Math.max(w / 2 + 8, big || kind === 'bull' ? 120 : 50)) + 'px';
    while (pops.childElementCount > 6) pops.firstChild.remove();
    setTimeout(() => p.remove(), 1100);
  }
  const chip = $('.multchip', hud);
  let chipMult = 1;
  function follow(pos, mult) {
    const q = !host && mult > 1 ? project(pos) : null;
    if (!q) { if (!chip.hidden) chip.hidden = true; chipMult = 1; return; }
    if (mult !== chipMult) {
      chipMult = mult;
      chip.textContent = '×' + +mult.toFixed(2);
      chip.hidden = false;
      chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
    }
    chip.style.transform = `translate(${inX(q.x + 26, 40)}px, ${inY(q.y - 34)}px)`;
  }

  const flame = $('.flame', hud);
  let burning = false;
  function burn(on, pos) {
    if (on !== burning) { burning = on; flame.hidden = !on; }
    const q = on && project(pos);
    if (q) flame.style.transform = `translate(${inX(q.x + 26, 40) - 46}px, ${inY(q.y - 34)}px)`;   // left of the multiplier chip
  }

  // ---- drag line ----
  const [zone, shadow, line, tip] = dragSvg.children;
  let dragging = false;
  function drag(d) {
    dragging = !!d;
    dragSvg.style.display = d ? '' : 'none';
    $('.hint', hud).hidden = shot || dragging;
    if (!d) return;
    const r = dragSvg.getBoundingClientRect();
    const sx = d.sx - r.left, sy = d.sy - r.top, x = d.x - r.left, y = d.y - r.top;
    dragSvg.classList.toggle('ok', !!d.ok);
    zone.setAttribute('cx', sx); zone.setAttribute('cy', sy); zone.setAttribute('r', cfg.get('pullMin'));
    for (const l of [shadow, line]) { l.setAttribute('x1', sx); l.setAttribute('y1', sy); l.setAttribute('x2', x); l.setAttribute('y2', y); }
    tip.setAttribute('cx', x); tip.setAttribute('cy', y);
  }

  // ---- end card ----
  function paintEnd() {
    const d = endData || {};
    const win = !!d.win, stars = d.stars || 0, score = d.score ?? h.score;
    const lv = d.level || level;
    const best = d.best ?? Math.max(score, save.best(lv));
    const opened = !!d.unlocked, next = nextOf(lv), goOn = win && !opened && save.isOpen(next);
    $('.unlocked', end).hidden = !opened;
    $('[data-act=pick]', end).hidden = !opened;
    const nb = $('[data-act=next]', end);
    nb.hidden = !goOn; nb.dataset.v = next; nb.textContent = 'Next: ' + WORLDS[next].name;
    $('[data-act=newglass]', end).classList.toggle('primary', !opened && !goOn);
    end.classList.toggle('opened', opened);
    const per = cfg.get('spareBonus'), spare = win ? h.arrows : 0;
    $('#endTitle', end).textContent = win ? 'Every glass broken' : 'The quiver is empty';
    end.classList.toggle('lost', !win);
    [...end.querySelectorAll('.stars svg')].forEach((s, i) => s.classList.toggle('lit', i < stars));
    $('.stars', end).setAttribute('aria-label', stars + ' of 3 stars');
    $('#endScore', end).textContent = score;
    $('#endBest', end).textContent = d.isBest ? best + ' new' : best;
    $('#endSpareL', end).textContent = 'Spare bonus';
    $('#endSpare', end).textContent = '+' + (d.spareBonus ?? spare * per);
  }

  // ---- actions ----
  // play.toAim resumes a half-played round and grows new glass when the last one is finished
  function startPlay() {
    if (picked !== level && ctx.goLevel) { if (ctx.goLevel(picked, 'aim') !== false) return; picked = level; }
    show('hud'); play()?.toAim?.();
  }
  function newRound(same, seed) {
    endData = null; pendingEnd = null;
    show('hud');
    if (same) play()?.retry?.(); else if (seed === undefined) play()?.newStage?.(); else play()?.newStage?.(seed);
  }
  const acts = {
    play: startPlay,
    level: (b) => {
      const id = b.dataset.v;
      nope = !save.isOpen(id) && id !== level;
      if (!nope) picked = id;
      paintLevels();
      if (!nope) { b.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: ctx.reduced ? 'auto' : 'smooth' }); return; }
      b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      buzz(30);
    },
    pick: () => { picked = nextOf(level); acts.menu(); },
    next: (b) => { if (ctx.goLevel?.(b.dataset.v, 'aim') === false) acts.menu(); },
    look: () => {
      pickLook();
      lookBtn.classList.remove('bump'); void lookBtn.offsetWidth; lookBtn.classList.add('bump');
    },
    setlook: (b) => pickLook(b.dataset.v),
    view: () => setView(ctx.view === 'third' ? 'top' : 'third'),
    setview: (b) => setView(b.dataset.v),
    how: () => show('how'),
    settings: () => show('settings'),
    back: goBack,
    menu: () => { show('menu'); if (host) host.menu(); else play()?.toMenu?.(); },
    reload: () => (window.parent || window).location.reload(),
    newglass: () => newRound(false),
    sameglass: () => newRound(true),
    quality: (b) => setPref('quality', b.dataset.v),
    sound: () => setPref('sound', !pref.sound),
    reduced: () => setPref('reduced', !pref.reduced),
    haptics: () => { setPref('haptics', !pref.haptics); buzz(20); },
    playseed: () => {
      const raw = $('#seed', settings).value.trim();
      if (!/^\d{1,10}$/.test(raw)) { note('A seed is a whole number.'); return; }
      newRound(false, Number(raw) >>> 0);
      if (ctx.state === 'menu') play()?.toAim?.();
    },
    group: (b) => { const open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); b.nextElementSibling.hidden = !open; },
    reset: (b) => cfg.reset(b.dataset.key),
    resetall: () => { cfg.reset(); note('All tweaks reset.'); },
    presetsave: () => {
      const presets = save.get('presets', {});
      const name = $('#presetName', settings).value.trim() || 'Preset ' + (Object.keys(presets).length + 1);
      Object.defineProperty(presets, name, { value: cfg.diff(), enumerable: true, writable: true, configurable: true });
      save.set('presets', presets); paintPresets(); note('Saved ' + name + '.');
    },
    presetload: (b) => { applyTweaks(save.get('presets', {})[b.dataset.name]); note('Loaded ' + b.dataset.name + '.'); },
    presetdel: (b) => { const p = save.get('presets', {}); delete p[b.dataset.name]; save.set('presets', p); paintPresets(); note('Deleted ' + b.dataset.name + '.'); },
    copycode: () => copy(JSON.stringify(cfg.diff()), 'Preset code copied.'),
    applycode: () => { const o = parseCode($('#pasteCode', settings).value); if (!o) { note('That code is not valid.'); return; } applyTweaks(o); note('Code applied.'); },
    report: () => copy(host ? host.report() : report(), 'Report copied.'),
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !root.contains(b)) return;
    // the end card ignores taps for its first second, so a late flight tap never skips it
    if (end.contains(b) && performance.now() - endAt < 1000) return;
    ctx.bus?.emit('ui', { name: b.dataset.act });
    acts[b.dataset.act]?.(b);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && (current === 'settings' || current === 'how')) goBack(); });

  // ---- bus ----
  const bus = ctx.bus;
  const fromStage = () => { const d = ctx.stage?.discs || []; h.discs = d.map((x) => x.up !== false); h.cover = d.map((x) => !!x.cover); };
  // play counts the extra arrows for the hidden glass; before it exists (its first 'stage') the same sum is made here
  const startArrows = () => play()?.arrows ?? cfg.get('arrows') + h.cover.filter(Boolean).length * (cfg.get('plantArrows') || 0);
  bus?.on('stage', () => { sayDue = true; burn(false); fromStage(); h.score = 0; h.mult = 1; h.arrows = startArrows(); follow(null, 1); paintHud(); });
  bus?.on('release', () => { shot = true; sayOff(); h.arrows = Math.max(0, h.arrows - 1); drag(null); paintHud(); });
  for (const n of ['lastsec', 'timeup']) bus?.on(n, sayOff);   // score mode: the world hint leaves the big timer and the end card alone
  bus?.on('break', (e) => { if (h.discs[e.disc] !== undefined) h.discs[e.disc] = false; h.score += e.pts || 0; paintHud(); buzz(e.last ? [30, 40, 70] : 18); });
  bus?.on('cover', (e) => { h.cover[e?.disc] = false; paintHud(); buzz(12); });
  bus?.on('bounce', () => buzz(7));
  // extras of the worlds; play's own setHud follows and has the last word on the score
  bus?.on('lantern', (e) => { if (host) return; h.score += e?.pts || 0; paintHud(); pop('+' + (e?.pts ?? 0), e?.pos, false, 'small'); buzz(12); });
  bus?.on('lid', (e) => { if (host) return; h.score += e?.pts || 0; paintHud(); pop(e?.pts ? 'Lid +' + e.pts : 'Lid off', e?.pos, false, 'lid'); buzz([12, 30, 12]); });
  bus?.on('fire', (e) => { burn(true, e?.pos); buzz([8, 20, 25]); });
  bus?.on('arrowmove', (e) => { follow(e.pos, e.mult); if (burning) burn(true, e.pos); });
  bus?.on('arrowend', () => { follow(null, 1); burn(false); });
  // hold = the tail camera: the HUD steps back; the hint teaches it in the first flights only
  const ride = $('.ridehint', hud);
  const rideOff = () => { ride.hidden = true; };
  const holdOff = () => { rideOff(); hud.classList.remove('holding'); };
  bus?.on('release', () => {
    const n = Number(save.get('rideShown', 0)) || 0;
    if (save.get('rideDone') || n >= RIDE_HINTS) return;
    save.set('rideShown', n + 1);
    ride.hidden = false;
  });
  bus?.on('hold', (e) => {
    const on = !!e?.on;
    hud.classList.toggle('holding', on);
    if (on) { rideOff(); save.set('rideDone', true); }
  });
  bus?.on('arrowend', holdOff);
  bus?.on('state', ({ s }) => { if (s === 'aim' || s === 'menu' || s === 'end' || s === 'regrow') holdOff(); });
  bus?.on('view', paintView);
  bus?.on('look', paintLook);
  bus?.on('end', (d) => {
    if (host) return;   // score mode writes no best, stars or unlock
    if (d?.unlocked) save.unlock('fields');
    if (d?.win) save.setStars(d.level || level, d.stars);
    endData = { ...d };
    if (current === 'settings' || current === 'how') pendingEnd = endData; else show('end', endData);
  });
  bus?.on('state', ({ s }) => {
    hud.classList.toggle('flying', s === 'flight');
    if (s !== 'flight') { follow(null, 1); burn(false); }
    const overlay = current === 'settings' || current === 'how';
    if (s === 'menu') { if (!overlay) show('menu'); }
    else if (IN_GAME.has(s)) { if (current === 'load' || current === 'menu' || current === 'end' || current === 'none') show('hud'); if (s === 'aim' && current === 'hud') sayOn(); }
    else if (s === 'end') { if (!overlay) show('end'); }
  });

  if (host) for (const n of [$('#seed', settings).parentElement.previousElementSibling, $('#seed', settings).parentElement]) n.hidden = true;   // the run picks its own seeds
  fromStage();
  paintTweaks();
  paintPrefs();
  paintLevels();
  paintView();
  paintLook();
  show('load');

  return {
    progress, pop, drag, show, hide, error, setHud, save,
    screen: () => current,
    overlay: () => current === 'settings' || current === 'how',
    report,
    update() {
      if (!audioSeen && api().audio) applyAudio();
      // play is the truth for discs and arrows when it exposes them
      const d = ctx.stage?.discs;
      if (d) {
        if (h.discs.length !== d.length) fromStage();
        for (let i = 0; i < d.length; i++) {   // 'stage' raises them again
          if (d[i].up === false) h.discs[i] = false;
          if (d[i].cover === false) h.cover[i] = false;
        }
      }
      if (!lookSeen && api().looks) { lookSeen = api().looks; paintLook(); }
      if (lookNext && !waiting()) { lookNext = false; paintLook(); }
      if (current === 'hud') { paintHud(); placeHint(); }
      if (!say.hidden && hintLeft()) sayShow();   // the barrier line came after ours
    },
    setTier() {},
  };
}
export default createUI;
