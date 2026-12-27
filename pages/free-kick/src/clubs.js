// PURE. Nine invented clubs over three tiers (1 = lowest). r is any () => [0,1) stream.
// Each tier holds one rich/weak, one strong/low-paid and one middling/patient club. // admin default
const club = (id, name, short, tier, role, strength, wage, patience, colors, shorts, motto, crest) =>
  ({ id, name, short, tier, role, strength, wage, patience, colors, shorts, motto, crest });

export const CLUBS = [
  club('biscuit', 'Biscuit Works United', 'BWU', 1, 'rich', 1, 70, 2, ['#e8a33d', '#3b2414'], '#3b2414',
    'There is usually enough.', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM8 9h2v2H8zM14 8h2v2h-2zM11 14h2v2h-2z'),
  club('gravel', 'Gravel Lane Rovers', 'GLR', 1, 'strong', 3, 35, 1, ['#6b7280', '#f4d35e'], '#1f2937',
    'Payment to follow.', 'M4 4h16v9l-8 8l-8-8zM6 12l4-5l3 4l2-2l3 3'),
  club('harbour', 'Harbour Lights FC', 'HLF', 1, 'steady', 2, 50, 3, ['#14998a', '#f2ead8'], '#0f3f46',
    'Still on, mostly.', 'M10 8h4l2 13H8zM9 5l3-3l3 3v3H9zM3 5l4 1M21 5l-4 1'),
  club('velvet', 'Velvet Mill FC', 'VMF', 2, 'rich', 2, 130, 2, ['#6d2e75', '#f2c6de'], '#f2ead8',
    'Soft hands, hard invoices.', 'M12 2l9 5v10l-9 5l-9-5V7zM7 9l5 8l5-8'),
  club('ironvale', 'Ironvale Athletic', 'IVA', 2, 'strong', 4, 75, 1, ['#a3152f', '#2b2d33'], '#2b2d33',
    'Bend, then complain.', 'M4 3h16v10c0 4-4 7-8 8c-4-1-8-4-8-8zM7 8h10M10 8v6H8h8h-2V8'),
  club('saltmarsh', 'Saltmarsh Wanderers', 'SMW', 2, 'steady', 3, 100, 3, ['#2f6f4f', '#d9e7c5'], '#1d3b2c',
    'We have been wetter.', 'M2 15q3-3 5 0t5 0t5 0t5 0M2 19q3-3 5 0t5 0t5 0t5 0M12 12V3M12 4l6 3l-6 2'),
  club('marble', 'Marble Crown City', 'MCC', 3, 'rich', 3, 240, 2, ['#f4f1ea', '#c8a24a'], '#1b2a4a',
    'History available on request.', 'M3 18L2 6l6 5l4-8l4 8l6-5l-1 12zM4 21h16'),
  club('northreach', 'Northreach Albion', 'NRA', 3, 'strong', 5, 150, 1, ['#10233f', '#7fd0ff'], '#10233f',
    'Smiling is optional.', 'M12 2l3 7l7 3l-7 3l-3 7l-3-7l-7-3l7-3z'),
  club('kestrel', 'Kestrel Heights', 'KSH', 3, 'steady', 4, 190, 3, ['#d9531e', '#1c1c1c'], '#f2ead8',
    'Hover, wait, regret.', 'M2 7l7 3l3-6l3 6l7-3l-6 8l-4 6l-4-6z'),
];

// The academy club for ranks 1 to 3. Not one of the nine.
export const HOME = club('lantern', 'Lantern Town', 'LTN', 1, 'home', 2, 40, 0, ['#f6c453', '#173049'], '#173049',
  'Somebody left a light on.', 'M9 3h6M12 3v3M7 9l5-3l5 3v9l-5 3l-5-3zM10 10v8M14 10v8');

export const clubById = (id) => (id === HOME.id ? HOME : CLUBS.find((c) => c.id === id) || null);

/** 3 club ids of one tier: tier follows reputation; the 'agent' unlock lifts the first free agent season by one. */
export function offerClubs(r, rep = 0, first = false, owned = []) {
  let tier = rep >= 66 ? 3 : rep >= 33 ? 2 : 1; // admin default
  if (first && owned.includes('agent')) tier = Math.min(3, tier + 1);
  const ids = CLUBS.filter((c) => c.tier === tier).map((c) => c.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

/** closer = metres nearer to goal; extraTry and wallLess are chances 0..1 per kick node. */
export function strengthEffect(strength = 1) {
  const s = Math.max(1, Math.min(5, strength)) - 1;
  return { closer: s * 0.4, extraTry: s * 0.08, wallLess: s * 0.12 };
}

const SMALL_FRY = ['Old Quarry Town', 'Lockgate Casuals', 'Fernhollow', 'Tannery Road', 'Pylon Park Rangers', 'Dyke End Social'];

/** Opponent name for one match; never the player's own club. */
export function opponentFor(r, clubId) {
  const pool = [...SMALL_FRY, ...CLUBS.filter((c) => c.id !== clubId).map((c) => c.name)];
  return pool[Math.floor(r() * pool.length)];
}
