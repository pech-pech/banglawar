// Figures (maker fig4): INNER svg, viewBox 0 0 96 72. Colours: var(--ink/--gnd/--acc) only.
const F = d => `<path d="${d}" fill="var(--ink)"/>`;
const A = d => `<path d="${d}" fill="var(--acc)"/>`;
const L = (d, c, w) => `<path d="${d}" fill="none" stroke="var(--${c})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const cut = (d, w = 1.2) => L(d, 'gnd', w);
const dot = (x, y, r, c = 'acc') => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--${c})"/>`;

export const FIG = {
  // hammer: broad head, short wrapped grip, strap loop, lightning both sides
  mjolnir:
    F('M20 6H76L82 12V30L76 36H56L54 41H42L40 36H20L14 30V12Z') +
    F('M43 40H53L52 58H44Z') +
    L('M44 58Q34 72 48 69Q62 72 52 58', 'ink', 3) +
    cut('M22 12H74L76 15V27L74 30H22L20 27V15Z') +
    cut('M27 26Q33 12 40 21Q48 32 56 21Q63 12 69 26M27 17Q33 30 40 21M56 21Q63 30 69 17') +
    cut('M43 45l10 4M43 51l10 4') + dot(48, 21, 2.6) +
    L('M9 4L3 18H10L4 34M87 4L93 18H86L92 34', 'acc', 2.6),

  // ship prow, bronze siphon with open beast jaws, jet of fire over the waves
  'greek-fire':
    F('M2 24Q4 14 14 12Q8 18 9 26Q10 40 22 46L50 46L44 58Q36 64 20 62Q4 52 2 24Z') +
    F('M12 30L24 30L30 18L33 26L40 21Q48 22 50 27L40 30L50 36Q44 42 34 39L32 46H24L22 39L12 38Z') +
    A('M41 29.6l3-.6-1.4 3zM40.5 30.6l3.5 2.4-3.5 .8z') + dot(37, 25.5, 1.7) +
    F('M47 30Q58 27 62 14Q65 22 69 21Q72 9 90 3Q83 13 87 19Q91 17 95 12Q92 24 95 31Q90 30 89 33Q97 41 92 56Q88 45 82 45Q85 54 76 62Q76 50 69 49Q64 52 60 60Q61 47 55 41Q52 38 47 34Z') +
    A('M48 31Q62 31 74 24Q72 30 82 26Q88 23 91 19Q85 33 92 38Q82 36 79 43Q75 37 67 42Q64 36 48 33Z') +
    cut('M7 40q12 14 38 10M14 34h9M27 40v5') + A('M10 48q5-4 10 0q-5 4-10 0z') + dot(15, 48, 1.4, 'gnd') +
    L('M2 69q7-6 14 0t14 0t14 0t14 0t14 0t14 0t10 0', 'ink', 2.8),

  // one great feather with a peacock eye, sparks around it
  simurgh:
    F('M14 68Q20 58 25 52Q18 38 32 26L30 36Q36 18 54 11L50 19Q64 4 90 3Q92 22 80 36L72 34Q77 41 69 49L63 46Q65 54 53 59Q42 64 28 56Q22 62 18 70Z') +
    L('M14 69Q34 46 52 34Q70 22 87 6', 'gnd', 2) +
    cut('M32 50L27 36M40 44L36 28M48 38L46 22M56 32L55 16M36 48L50 57M45 41L62 49M54 34L73 40') +
    `<ellipse cx="72" cy="19" rx="10" ry="8" transform="rotate(-38 72 19)" fill="var(--acc)"/>` +
    `<ellipse cx="72" cy="19" rx="6" ry="4.6" transform="rotate(-38 72 19)" fill="var(--gnd)"/>` +
    dot(73, 18, 2.6, 'ink') +
    A('M16 10l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM82 50l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z') +
    dot(34, 8, 1.8) + dot(70, 66, 1.8),

  // giant wolf, jaws wide, hackles up, broken chain
  fenrir:
    F('M94 8L76 14L71 2L65 14L56 6L55 18L45 13L45 24L34 21L36 31Q24 32 18 40Q4 40 3 24Q-1 44 14 50L12 58L4 68H16L22 58L30 56L28 68H38L40 54Q48 52 54 46L58 56L70 68H80L68 52L68 42Q72 38 74 34L94 40L92 34L74 27L92 17Z') +
    A('M90 18l-3 6-2-4.6zM84 21.6l-2 5-2.4-3.4zM90 37l-3-5-1.6 4.4zM83 34.6l-2.6-4-1.6 3.4z') +
    dot(70, 19, 2) + cut('M65 16l9 2M62 22Q58 36 68 40M24 44q10 0 10 10M50 30q4 8-2 14') +
    L('M55 23Q58 38 72 37', 'acc', 3) +
    `<g fill="none" stroke="var(--ink)" stroke-width="2"><ellipse cx="73" cy="45" rx="3" ry="4.5"/><ellipse cx="77" cy="52" rx="4.5" ry="3"/><ellipse cx="85" cy="55" rx="3" ry="4.5" transform="rotate(-60 85 55)"/></g>` +
    L('M90 61l5 4M90 50l5-3', 'acc', 1.8),

  // pharaoh bust, profile right: striped nemes, cobra, false beard, broad collar
  hatshepsut:
    F('M8 72Q12 56 30 54H62Q80 56 84 72Z') +
    F('M38 40H54V56H38Z') +
    F('M46 14H62L63 24L69 33L63 35L64 38L62 40L63 43Q62 48 54 47L46 44Z') +
    F('M62 47L68 47L71 62L63 62Z') +
    F('M20 58Q28 44 25 28Q24 4 46 3Q62 3 64 17L48 18Q44 24 46 36Q46 48 50 60L38 62Z') +
    F('M63 16Q70 14 70 8Q70 3 75 4L73 7L76 9Q73 10 73 13Q73 19 63 19Z') +
    cut('M46 5Q34 10 32 22M55 6Q42 12 40 24M28 16L42 24M26 26L44 33M27 36L44 43M27 45L47 51M23 54L48 59M63 50h6M64 54h6M64 58h6') +
    L('M26 20Q42 10 62 18', 'acc', 2.4) +
    A('M52 27Q56 23 61 27Q56 30 52 27Z') + dot(58, 27, 1.5, 'gnd') + cut('M52 27L46 26M51 22l11 1') +
    L('M16 70Q46 52 76 70', 'acc', 2.6) + L('M26 72Q46 60 66 72', 'gnd', 1.6) + L('M10 71Q46 46 82 71', 'gnd', 1.4),

  // frontal bust: tall fur hat, looped braids, long moustache and forked beard
  genghis:
    F('M6 72Q8 52 30 48L48 56L66 48Q88 52 90 72Z') +
    F('M31 22H65V36Q64 50 48 56Q32 50 31 36Z') +
    F('M28 17Q34 4 45 6L48 0L51 6Q62 4 68 17Z') +
    F('M22 16q4-4 8-1q4-4 9-1q4-4 9-1q5-3 9 1q5-3 9 1q5-3 8 1q4 5-1 10q-25-5-50 0q-5-4-1-10z') +
    L('M29 30Q14 32 19 46Q26 54 30 42M67 30Q82 32 77 46Q70 54 66 42', 'ink', 4.5) +
    A('M34 30l12 2-1 3-11-2zM62 30l-12 2 1 3 11-2z') + dot(41, 33, 1.6, 'gnd') + dot(55, 33, 1.6, 'gnd') +
    cut('M33 28l12 2.4M63 28l-12 2.4M48 32v9l-3 1.6h6') +
    L('M48 44Q40 43 37 48Q35 54 33 60M48 44Q56 43 59 48Q61 54 63 60', 'acc', 2.8) +
    F('M42 52L48 69L54 52Z') + cut('M48 54v10M26 23Q48 18 70 23') +
    cut('M14 62l10 10M22 55l17 17M74 55l-17 17M82 62l-10 10M30 49l18 13 18-13') +
    dot(48, 12, 3),

  // queen, profile left: tall crown, two long braids, torc, magpie on the shoulder
  medb:
    F('M10 72Q12 54 32 50H58Q76 54 78 72Z') +
    F('M36 36H50V52H36Z') +
    F('M50 16H34L33 24L27 33L33 35L32 37L34 39L33 42Q34 47 42 46L50 42Z') +
    F('M34 16Q52 8 60 20Q66 30 62 38L48 42Q44 32 44 22Z') +
    F('M30 16L26 1L34 8L38 0L43 7L50 0L52 8L60 3L56 17Q42 12 30 16Z') +
    L('M53 32Q62 42 55 50Q49 58 56 68', 'gnd', 11) + L('M53 32Q62 42 55 50Q49 58 56 68', 'ink', 8) +
    cut('M52 36l9 3M53 44l8 4M50 51l8 3M50 58l8 3M51 64l8 4M46 20Q58 22 57 36') +
    L('M32 14Q43 10 56 15', 'acc', 2) + dot(38, 5.5, 1.6) + dot(49, 6, 1.6) +
    A('M35 27Q39 23 44 27Q39 29.5 35 27Z') + dot(38, 26.8, 1.5, 'gnd') +
    L('M34 49Q43 56 52 48', 'acc', 2.8) + dot(34, 49, 2.4) + dot(52, 48, 2.4) +
    F('M66 38Q68 32 75 34L81 36L77 39Q85 41 87 49L95 62L91 64L81 54Q70 56 67 47Q66 43 68 40L62 38Z') +
    L('M72 54v5M77 54v5', 'ink', 1.6) + A('M70 45Q77 43 82 51Q74 53 70 45Z') + dot(72, 37, 1.3) +
    cut('M24 62Q34 56 44 66Q52 72 58 62') + dot(30, 64, 2.6) + dot(56, 69, 2),

  // war queen, profile right: wind-blown mane, war cry, spear held upright
  boudica:
    F('M22 72Q22 54 40 49L58 50Q68 56 68 72Z') +
    F('M42 36H55V52H42Z') +
    F('M46 12H60L61 22L68 30L62 32L63 35L57 37L63 41Q60 48 50 45L44 40Z') +
    F('M62 14Q58 2 42 5L45 8Q30 3 18 12L27 13Q12 15 4 28L17 24Q8 34 2 48L18 38Q14 50 8 62L24 50Q24 58 20 66Q36 58 42 46L48 40Q46 26 50 18Z') +
    cut('M52 9Q34 12 20 24M48 14Q32 22 18 40M46 22Q36 34 22 50M45 32Q40 44 28 56') +
    L('M46 16Q54 10 63 15', 'acc', 2.6) +
    A('M50 23Q55 20 60 24Q55 26.5 50 23Z') + dot(56.5, 23.4, 1.5, 'gnd') + cut('M50 19l11 2') +
    L('M40 50Q50 57 59 49', 'acc', 2.8) + dot(59, 49, 2.4) +
    L('M82 72V13', 'ink', 3.2) + F('M82 0Q89 9 84 17H80Q75 9 82 0Z') + cut('M82 3v11') +
    L('M78 19h8', 'acc', 2) +
    F('M56 54L67 62L80 52L86 56L71 71L58 68Z') + F('M78 47Q87 45 88 52Q88 58 80 58Q76 52 78 47Z') +
    cut('M80 50h7M80 54h7M32 64q10-8 26-6'),
};
