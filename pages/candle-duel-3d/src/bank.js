// Old 2D game's rules + question bank, reused unchanged. The classic scripts fill globalThis.TD
// (window.TD in the browser bundle, global.TD in node). engine.js must stay first.
import '../../trivia-duel/src/engine.js';
import '../../trivia-duel/src/q-spells.js';
import '../../trivia-duel/src/q-creatures.js';
import '../../trivia-duel/src/q-places.js';
import '../../trivia-duel/src/q-people.js';
import '../../trivia-duel/src/q-objects.js';
import '../../trivia-duel/src/q-school.js';
import '../../trivia-duel/src/q-plot.js';

const TD = globalThis.TD;
export const E = TD.engine;
export const QUESTIONS = TD.QUESTIONS;
export const RIVALS = TD.RIVALS;
export const TOPICS = TD.TOPICS;
export const GENERAL = TD.GENERAL;
export const DEFAULTS = TD.DEFAULTS;
