// Content lint (CONTRACT.md section 5): keeps cards and lords inside the house rules.
import { KINDS, TAGS, RULE_IDS } from './cards.js';

const MAX_YEAR = 1800;
const MAX_NAME = 16;
const MAX_TEXT = 40;
const SOURCES = ['history', 'myth', 'epic'];
const PERSONALITIES = ['zealot', 'warden', 'magpie'];

// Gods, prophets and revered figures of living faiths. Matched as whole words.
// Not a complete list: a human still reads every new name.
export const LIVING_FAITH = [
  // Hindu
  'Brahma', 'Vishnu', 'Shiva', 'Krishna', 'Rama', 'Sita', 'Hanuman', 'Ganesha', 'Ganesh', 'Kali', 'Durga',
  'Lakshmi', 'Saraswati', 'Parvati', 'Kartikeya', 'Murugan', 'Indra', 'Agni',
  // Buddhist, Jain
  'Buddha', 'Siddhartha', 'Gautama', 'Bodhisattva', 'Guanyin', 'Kuan Yin', 'Avalokiteshvara', 'Maitreya', 'Tara', 'Mahavira',
  // Abrahamic
  'God', 'Allah', 'Yahweh', 'Jehovah', 'Jesus', 'Christ', 'Virgin Mary', 'Muhammad', 'Mohammed', 'Mohammad', 'Prophet',
  'Adam', 'Noah', 'Abraham', 'Ibrahim', 'Isaac', 'Jacob', 'Moses', 'Musa', 'David', 'Solomon', 'Elijah', 'Isa', 'Gabriel', 'Archangel',
  // Sikh
  'Guru', 'Nanak', 'Gobind Singh',
  // Shinto
  'Amaterasu', 'Susanoo', 'Izanagi', 'Izanami', 'Tsukuyomi', 'Inari', 'Hachiman', 'Raijin', 'Fujin',
  // Yoruba and diaspora
  'Olodumare', 'Orisha', 'Obatala', 'Orunmila', 'Shango', 'Sango', 'Ogun', 'Oshun', 'Osun', 'Yemoja', 'Yemaya', 'Oya', 'Eshu',
  // Zoroastrian, Chinese, Baha'i, Rastafari
  'Ahura Mazda', 'Zoroaster', 'Zarathustra', 'Laozi', 'Jade Emperor', 'Mazu', 'Guan Yu', 'Guandi', 'Bahaullah', 'Haile Selassie',
];

// Lower case, accents and apostrophes dropped, so "Śiva"-style marks do not hide a name.
const plain = (s) => String(s).normalize('NFD').replace(/[\p{M}'’]/gu, '').toLowerCase();
const PATTERNS = LIVING_FAITH.map((name) => [name, new RegExp(`(?<![\\p{L}\\p{N}])${plain(name)}(?![\\p{L}\\p{N}])`, 'u')]);

function common(item, add) {
  const name = typeof item.name === 'string' ? item.name.trim() : '';
  if (!name) add('missing name');
  if (name.length > MAX_NAME) add(`name longer than ${MAX_NAME}`);
  const words = plain(`${item.name ?? ''} | ${item.title ?? ''}`);
  for (const [who, re] of PATTERNS) {
    if (re.test(words)) add(`living-faith name: ${who}`);
  }
  if (typeof item.culture !== 'string' || !item.culture.trim()) add('missing culture');
  if (!SOURCES.includes(item.source)) add('missing or bad source');
  // null year is for myth and epic only
  if (item.year === null) {
    if (item.source === 'history') add('history needs a year');
  } else if (!Number.isFinite(item.year)) add('bad year');
  else if (item.year > MAX_YEAR) add(`year after ${MAX_YEAR}`);
}

export function lintFigures(cards, lords) {
  const out = [];
  const seen = new Set();
  const adder = (item) => (problem) => out.push({ id: item.id, problem });
  const unique = (item, add) => {
    if (!item.id) add('missing id');
    else if (seen.has(item.id)) add('duplicate id');
    seen.add(item.id);
  };

  for (const c of cards) {
    const add = adder(c);
    unique(c, add);
    common(c, add);
    if (!KINDS.includes(c.kind)) add('bad kind');
    const tags = Array.isArray(c.tags) ? c.tags : [];
    if (tags.length < 1 || tags.length > 2 || new Set(tags).size !== tags.length || !tags.every((t) => TAGS.includes(t))) add('bad tags');
    if (!RULE_IDS.includes(c.rule?.id)) add('bad rule id');
    if (typeof c.text !== 'string' || !c.text) add('missing text');
    else if (c.text.length > MAX_TEXT) add(`text longer than ${MAX_TEXT}`);
  }
  seen.clear();
  for (const l of lords) {
    const add = adder(l);
    unique(l, add);
    common(l, add);
    if (!PERSONALITIES.includes(l.personality)) add('bad personality');
    if (!KINDS.includes(l.lean)) add('bad lean');
  }
  return out;
}
