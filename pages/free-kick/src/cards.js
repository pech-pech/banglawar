// PURE: life event cards and the luck deck (contract section 6). Deck index 0 = top. No three, no DOM.

export const SUITS = ['Money', 'Body', 'Mind', 'Fame', 'Trouble'];
export const MAX_COPIES = 2; // admin default: an add is skipped when the deck already holds this many
export const MIN_DECK = 8; // admin default: cuts never take the deck below this
export const CARD_XP = 2; // kicker xp per point of a card's fx.xp

const o = (text, fx = {}, add = [], cut = [], odds) => (odds ? { text, fx, add, cut, odds } : { text, fx, add, cut });
const c = (id, suit, tone, name, text, a, b) => ({ id, suit, name, text, tone, options: [a, b] });

export const CARDS = [
  // ---------------- Money ----------------
  c('windfall', 'Money', 'good', 'Old Club Pays Up', 'A club that folded owes you wages. Its receiver has found a biscuit tin with your name on it.',
    o('Take the cash and say nothing', { money: 800 }),
    o('Split it with the old kit man', { money: 350, rep: 4, xp: { charm: 3 } }, ['mentor'])),
  c('badinvest', 'Money', 'mixed', 'Smoothie Franchise', 'A former teammate wants you in on a smoothie bar. His business plan is mostly a drawing of a mango.',
    o('Buy in. Mangoes never lie', { money: -650 }, ['sidehustle'], [], { p: 0.45, win: { money: 1800 }, lose: { fame: 2 } }),
    o('Decline and read about money instead', { points: 1 }, [], ['self'])),
  c('bootdeal', 'Money', 'good', 'Boot Deal, Sort Of', 'A new boot maker offers cash. The boots come in one colour, described in the email as "brave".',
    o('Wear the brave boots', { money: 1100, fame: 4 }, ['advert']),
    o('Keep your old pair and your dignity', { xp: { placement: 3 }, rep: 3 }, [], ['self'])),
  c('taxletter', 'Money', 'bad', 'A Brown Envelope', 'The tax office has noticed you. It writes warmly, at length, and with a number at the bottom.',
    o('Pay it today and sleep tonight', { money: -800, xp: { discipline: 3 } }, [], ['self']),
    o('Put it in the drawer with the others', { money: 200 }, ['leak'])),
  c('sidehustle', 'Money', 'mixed', 'Sunday Coaching', 'Parents will pay you to teach their kids to bend it. One child already bends it better than you.',
    o('Teach them and take the envelope', { money: 700, xp: { curl: 2 } }, ['windfall'], ['hamstring']),
    o('Stay after and learn from the child', { points: 1 }, ['fankid'])),
  c('agentfee', 'Money', 'mixed', 'Your Agent Calls', 'Your agent can get you a better rate. There is a fee for the call in which you were told this.',
    o('Pay the fee, chase the raise', { money: -450, wageMul: 1.12 }, ['bootdeal']),
    o('Negotiate it yourself', { xp: { charm: 4 } }, ['exagent'], [], { p: 0.5, win: { wageMul: 1.1 }, lose: { rep: -4 } })),

  // ---------------- Body ----------------
  c('hamstring', 'Body', 'bad', 'That Little Twinge', 'Your hamstring has sent a polite note. It would like a week off before it sends a rude one.',
    o('Rest it properly', { form: 1, money: -250 }, ['physio'], ['self']),
    o('Strap it up and keep earning', { money: 650 }, ['surgeon'], [], { p: 0.6, win: { xp: { nerve: 3 } }, lose: { form: -1 } })),
  c('physio', 'Body', 'good', 'The New Physio', 'She has hands like a bench vice and has never once said "you will barely feel this".',
    o('Book the full course', { money: -550, formMax: 1 }, ['mattress']),
    o('One brutal free session', { form: 1, xp: { cool: 2 } }, ['coldbath'])),
  c('coldbath', 'Body', 'mixed', 'Ice Bath, 6 a.m.', 'A wheelie bin, forty kilos of ice and a teammate filming. Sports science has spoken.',
    o('Get in. All of you', { form: 1, xp: { discipline: 3 } }, ['marathon'], ['nerves']),
    o('Get in for the camera only', { fame: 7, money: 200 }, ['podcast'])),
  c('surgeon', 'Body', 'mixed', 'A Very Keen Surgeon', 'He can tidy up that knee on Friday. He says "tidy up" the way a builder says "quick job".',
    o('Have it done privately', { money: -1350, formMax: 1, form: 1 }, [], ['hamstring', 'self']),
    o('Ice it and spend the fee on coaching', { points: 2 }, ['hamstring'])),
  c('marathon', 'Body', 'mixed', 'Charity Half Marathon', 'You signed up in January as a different, braver man. The bib has arrived. It is number one.',
    o('Run it flat out for the cause', { fame: 8, rep: 4, form: -1 }, ['statue']),
    o('Walk it and chat to everyone', { money: -200, xp: { charm: 3 } }, ['fankid', 'physio'])),
  c('mattress', 'Body', 'good', 'The Serious Mattress', 'It costs more than your first car and has an app. You have slept on a physio bed for a month.',
    o('Buy it and guard your bedtime', { money: -1000, formMax: 1 }, [], ['latenight']),
    o('Stay on the futon, bank the money', { money: 450, xp: { cool: 2 } }, ['hamstring'])),

  // ---------------- Mind ----------------
  c('nerves', 'Mind', 'bad', 'The Tunnel Wobble', 'Your legs have filed a formal complaint about big crowds. The next crowd is a big one.',
    o('Talk to someone who knows heads', { money: -450, xp: { cool: 4 } }, ['shrink'], ['self']),
    o('Hum loudly and take every free kick', { xp: { nerve: 4 } }, ['chess'], [], { p: 0.5, win: { fame: 6 }, lose: { fame: -4 } })),
  c('notebook', 'Mind', 'good', 'The Keeper Notebook', 'A retired scout sells you a notebook on every keeper he ever watched. Some are still playing.',
    o('Study it cover to cover', { money: -350, points: 1 }, ['chess']),
    o('Photocopy it and sell it on', { money: 800, rep: -3 }, ['leak'])),
  c('mumcall', 'Mind', 'mixed', 'Mum Has Notes', 'She watched all ninety minutes. She has timestamps. She would like to discuss your left foot.',
    o('Sit down and take the feedback', { xp: { placement: 3, discipline: 2 } }, ['mentor']),
    o('Let it ring and nap', { form: 1 }, ['parking'], ['self'])),
  c('mentor', 'Mind', 'good', 'The Old Specialist', 'He scored 61 free kicks and trusts nobody under forty. He will meet you at dawn, once a week.',
    o('Set the alarm and listen', { points: 2 }, ['notebook'], ['latenight']),
    o('Ask only for the knuckle secret', { perk: 'rare' }, [], ['self'])),
  c('shrink', 'Mind', 'good', 'The Quiet Room', 'The sports psychologist asks how you feel about missing. You talk for fifty minutes. Unpaid.',
    o('Keep going every week', { money: -700, xp: { cool: 4, wit: 2 } }, ['chess'], ['suit:Trouble']),
    o('Steal one breathing trick and leave', { xp: { nerve: 3 } }, [], ['nerves'])),
  c('chess', 'Mind', 'mixed', 'Chess With The Keeper', 'A rival keeper wants a weekly game of chess. He calls it friendship. He writes things down.',
    o('Play, and study how he thinks', { points: 1, xp: { trick: 2 } }, ['mentor']),
    o('Lose on purpose and feed him lies', { rep: 3, xp: { wit: 3 } }, ['brawl'], ['self'])),

  // ---------------- Fame ----------------
  c('chatshow', 'Fame', 'mixed', 'Late Sofa Booking', 'A chat show wants you between a weather presenter and a man who owns 400 kettles.',
    o('Go on and tell the dressing room story', { fame: 12, money: 550 }, ['leak']),
    o('Go on and talk only about kettles', { fame: 5, xp: { charm: 4 } }, ['podcast'])),
  c('fankid', 'Fame', 'good', 'The Biggest Fan', 'A nine year old has a shirt with your name on it, spelled almost right. Training starts in 5 min.',
    o('Stop, sign, have a kickabout', { fame: 4, rep: 5 }, ['mumcall'], ['parking']),
    o('Wave and get the extra reps in', { xp: { curl: 3, power: 2 } }, [], ['self'])),
  c('advert', 'Fame', 'mixed', 'Sausage Commercial', 'A sausage firm wants your face. Your line is "I always bring it home". There is a costume.',
    o('Wear the costume. Take the money', { money: 2000, fame: 6, rep: -4 }, ['documentary']),
    o('Refuse, and leak that you refused', { rep: 4 }, ['chatshow'], ['self'], { p: 0.6, win: { fame: 8 }, lose: { fame: -5 } })),
  c('documentary', 'Fame', 'mixed', 'A Film Crew Moves In', 'Six episodes about your comeback. The director keeps asking if you could look more broken.',
    o('Open the doors, all of them', { money: 2250, fame: 15 }, ['scandal', 'statue']),
    o('Training ground only, no kitchen', { money: 700, fame: 6, xp: { discipline: 3 } }, ['advert'])),
  c('statue', 'Fame', 'good', 'A Statue, Apparently', 'Supporters want to honour you in bronze. The sketch looks like a startled accountant.',
    o('Unveil it with a straight face', { fame: 14, rep: 5 }, ['chatshow'], ['self']),
    o('Ask them to fix the pitch instead', { points: 1, rep: 4 }, ['fankid'])),
  c('podcast', 'Fame', 'mixed', 'Your Own Podcast', 'Three of your mates have microphones. One of them has opinions about your next manager.',
    o('Launch it, keep the mates', { fame: 8, money: 650 }, ['scandal']),
    o('Do it solo, about set pieces', { fame: 3, points: 1 }, ['notebook'], ['self'])),

  // ---------------- Trouble ----------------
  c('latenight', 'Trouble', 'bad', 'Karaoke, 3 a.m.', 'There is footage. You are on a table. You are committing fully to a power ballad.',
    o('Own it and release a full version', { fame: 9, rep: -5 }, ['podcast', 'scandal']),
    o('Apologise and run laps at dawn', { form: -1, xp: { discipline: 4 } }, [], ['self'])),
  c('parking', 'Trouble', 'bad', '27 Parking Tickets', 'All one car, all outside the chip shop. The council has given your file a nickname.',
    o('Pay the lot', { money: -700 }, ['taxletter'], ['self']),
    o('Appeal, representing yourself', { xp: { wit: 3 } }, ['brawl'], [], { p: 0.4, win: { money: 450, fame: 5 }, lose: { money: -1100 } })),
  c('scandal', 'Trouble', 'bad', 'Back Page Splash', 'WANTAWAY STAR, says the headline. You only asked the tea lady where the other club was.',
    o('Hire a fixer to make it vanish', { money: -1250 }, ['shrink'], ['self', 'leak']),
    o('Answer it on the pitch', { fame: 6, rep: -6, xp: { nerve: 4 } }, ['nerves'])),
  c('exagent', 'Trouble', 'bad', 'The Previous Agent', 'He is back with a contract you signed on a napkin. It is, tragically, a very legal napkin.',
    o('Buy the napkin back', { money: -1600 }, ['agentfee'], ['self']),
    o('Fight it, and learn some law', { points: 1, rep: -3 }, ['taxletter'], [], { p: 0.5, win: { money: 550 }, lose: { wageMul: 0.9 } })),
  c('leak', 'Trouble', 'bad', 'Group Chat Leaks', 'Your notes on the manager are now public. "Human clipboard" is doing particularly well.',
    o('Apologise in person', { rep: -3, xp: { charm: 3, cool: 2 } }, ['mumcall'], ['self']),
    o('Claim you were hacked', { money: -250 }, ['exagent'], [], { p: 0.5, win: { fame: 7 }, lose: { rep: -9 } })),
  c('brawl', 'Trouble', 'bad', 'Car Park Summit', 'Their captain wants a word about that celebration. He has brought two large, quiet cousins.',
    o('Charm your way out', { xp: { charm: 4 } }, ['chess'], [], { p: 0.55, win: { rep: 5 }, lose: { form: -1 } }),
    o('Promise a rematch and sell the story', { money: 900, fame: 6, rep: -5 }, ['scandal'])),
];

// Mentor card id, for the cleaner-start unlock.
export const MENTOR_ID = 'mentor';

export const START_DECK = [
  'windfall', 'badinvest', 'bootdeal',
  'hamstring', 'physio', 'coldbath',
  'nerves', 'notebook', 'mumcall',
  'chatshow', 'fankid', 'advert',
  'latenight', 'parking',
];

export const SETS = {
  Money: { name: 'Solvent At Last', text: 'Three money stories and you still have some. Cash in hand and richer goals.', good: true, fx: { money: 1500 }, mods: { coinMul: 1.2 } },
  Body: { name: 'Built Different', text: 'The body has agreed to terms. More form and a heavier boot.', good: true, fx: { formMax: 1, form: 1 }, mods: { powerMul: 1.06 } },
  Mind: { name: 'Ice In The Head', text: 'You see the kick before you take it. A life point and a calmer strike.', good: true, fx: { points: 1 }, mods: { sweetMul: 1.2, aimPreview: 1.2 } },
  Fame: { name: 'Household Name', text: 'Strangers know your dog. Fame and better club offers.', good: true, fx: { fame: 15, rep: 8 }, mods: { coinMul: 1.1 } },
  Trouble: { name: 'Pattern Of Conduct', text: 'The club has opened a folder. Fines, lost form and a twitchy foot.', good: false, fx: { money: -900, fame: -8, form: -1 }, mods: { errorMul: 1.15 } },
};

const BY_ID = new Map(CARDS.map((k) => [k.id, k]));
export const cardById = (id) => BY_ID.get(id) || null;

export function checkSet(kept, fired = []) {
  const n = {};
  for (const id of kept) {
    const s = BY_ID.get(id)?.suit;
    if (!s) continue;
    n[s] = (n[s] || 0) + 1;
    if (n[s] >= 3 && !fired.includes(s)) return s;
  }
  return null;
}

export function draw(deck, n = 3) {
  const d = deck.slice();
  if (d.length < n) d.push(...START_DECK.filter((id) => !d.includes(id))); // admin default: a thin deck refills underneath
  const drawn = d.splice(0, n);
  return { drawn, deck: d };
}

export function keep(deck, drawn, i) {
  const k = i >= 0 && i < drawn.length ? Math.floor(i) : 0;
  return { deck: [...deck, ...drawn.filter((_, j) => j !== k)], card: cardById(drawn[k]) };
}

// selfId = the kept card's id; it lets cut:'self' remove any remaining copy.
export function applyDeck(deck, option, r, selfId) {
  const d = deck.slice();
  const added = [];
  const removed = [];
  for (const ref of option.cut || []) {
    let at = [];
    if (ref.startsWith('suit:')) at = d.map((id, i) => (BY_ID.get(id)?.suit === ref.slice(5) ? i : -1)).filter((i) => i >= 0);
    else {
      const i = d.indexOf(ref === 'self' ? selfId : ref);
      if (i >= 0) at = [i];
    }
    if (!at.length || d.length <= MIN_DECK) continue;
    const i = at[Math.min(at.length - 1, Math.floor(r() * at.length))];
    removed.push(BY_ID.get(d[i])?.name || d[i]);
    d.splice(i, 1);
  }
  for (const id of option.add || []) {
    if (!BY_ID.has(id) || d.filter((x) => x === id).length >= MAX_COPIES) continue;
    d.splice(Math.min(d.length, Math.floor(r() * (d.length + 1))), 0, id);
    added.push(BY_ID.get(id).name);
  }
  return { deck: d, added, removed };
}

// [{text, add}] for the lifeChoice view.
export function deckNotes(option) {
  const name = (ref) => (ref === 'self' ? 'this card' : ref.startsWith('suit:') ? `a ${ref.slice(5)} card` : BY_ID.get(ref)?.name || ref);
  return [
    ...(option.add || []).map((id) => ({ text: `Adds ${name(id)}`, add: true })),
    ...(option.cut || []).map((ref) => ({ text: `Cuts ${name(ref)}`, add: false })),
  ];
}

const sign = (v) => (v > 0 ? `+${v}` : `${v}`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function fxChips(fx = {}, T) {
  const out = [];
  const num = (v, label) => { if (v) out.push({ text: `${sign(v)} ${label}`, good: v > 0 }); };
  num(fx.money, 'cash');
  num(fx.fame, 'fame');
  num(fx.rep, 'rep');
  num(fx.form, 'form');
  num(fx.formMax, 'max form');
  const xp = Object.values(fx.xp || {}).reduce((a, v) => a + v, 0);
  num(Math.round(xp * CARD_XP * (T?.cardXp ?? 1)), 'kicker xp');
  num(fx.points, fx.points === 1 ? 'life point' : 'life points');
  if (fx.wageMul && fx.wageMul !== 1) out.push({ text: `Wage ${sign(Math.round((fx.wageMul - 1) * 100))}%`, good: fx.wageMul > 1 });
  if (fx.perk) out.push({ text: `${cap(fx.perk)} perk`, good: true });
  return out;
}

// T is optional: T.cardXp scales the xp shown.
export function optionChips(option, T) {
  const out = fxChips(option.fx, T);
  if (option.odds) {
    const { p, win, lose } = option.odds;
    const pct = Math.round(p * 100);
    for (const k of fxChips(win, T)) out.push({ text: `${pct}%: ${k.text}`, good: k.good });
    for (const k of fxChips(lose, T)) out.push({ text: `${100 - pct}%: ${k.text}`, good: k.good });
  }
  return out;
}
