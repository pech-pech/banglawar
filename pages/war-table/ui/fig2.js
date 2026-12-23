// Black-figure silhouettes (fig2). INNER svg only, viewBox 0 0 96 72. Colours: var(--ink) body, var(--gnd) incision, var(--acc) white touch.
const R = 'stroke-linecap="round" stroke-linejoin="round"';
const body = d => `<path d="${d}" fill="var(--ink)"/>`;
const white = d => `<path d="${d}" fill="var(--acc)"/>`;
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="var(--${c})" stroke-width="${w}" ${R}/>`;
const cut = (d, w = 1.1) => line(d, 'gnd', w);
const dot = (x, y, r = 1.4, c = 'acc') => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--${c})"/>`;

export const FIG = {
  // two warrior women: double axe behind, drawn bow in front
  amazons:
    line('M20 62L9 8', 'ink', 2.6) +
    body('M10 13Q0 8 3 1Q7 7 10 7Q12 5 16 0Q22 8 13 15Z') +
    body('M23 24Q22 14 30 13Q38 13 37 22L40 25L37 26Q36 31 32 31L34 35L40 50L36 52L40 68H34L27 54L20 68H13L22 50L18 50L24 34L14 30L12 24L17 23L26 29Q22 28 23 24Z') +
    body('M57 22Q54 12 61 10Q66 2 73 7Q67 7 68 11Q72 15 71 19L74 22L71 23Q71 28 66 28L66 31L78 32V36L66 36L65 42L73 52L69 54L78 66V69H70L60 55L54 68H46L54 50L50 48L54 34L42 38L38 33L44 30L56 29Q58 27 57 22Z') +
    line('M76 8Q96 34 76 62', 'ink', 3) +
    line('M76 8L46 33L76 62', 'acc', 1) +
    line('M46 33H90', 'ink', 1.8) + body('M95 33L87 29V37Z') +
    cut('M24 40q7 3 13 0M23 46l14 1M54 41q6 3 13 0M52 46l19 3') +
    white('M57 16Q62 12 69 14L68 16Q62 15 58 19Z') + dot(67, 20) + dot(33, 20),

  // front view: bull head, wide horns, man body, fists
  minotaur:
    body('M39 17Q22 20 21 1Q28 11 42 10Q48 7 54 10Q68 11 75 1Q74 20 57 17L63 17L57 22L55 33L51 36H45L41 33L39 22L33 17Z') +
    body('M38 29Q24 30 18 38L11 52Q8 58 14 60Q19 61 20 55L27 45L34 46L36 52L32 54L26 68V71H37L43 58L48 55L53 58L59 71H70V68L64 54L60 52L62 46L69 45L76 55Q77 61 82 60Q88 58 85 52L78 38Q72 30 58 29L52 37H44Z') +
    cut('M38 36Q43 41 48 37Q53 41 58 36M48 37V52M44 44h8M44 49h8M35 52h26M27 40l7 5M69 40l-7 5M41 13l5 4M55 13l-5 4') +
    white('M42 26Q48 22 54 26L53 32Q48 35 43 32Z') +
    dot(45, 29, 1.3, 'gnd') + dot(51, 29, 1.3, 'gnd') + dot(43, 18, 1.8) + dot(53, 18, 1.8) +
    line('M45 32q3 6 6 0', 'ink', 1.6),

  // war elephant with howdah and tusk
  elephants:
    body('M18 34Q22 26 34 26H54Q58 16 68 17Q80 18 81 30Q82 42 85 48Q89 53 92 44L95 45Q94 60 84 59Q75 56 72 42L66 44L64 68H54L53 52Q46 54 40 52L38 68H28L27 50Q24 54 23 68H15L17 48Q14 40 18 34Z') +
    line('M18 36Q8 38 7 52', 'ink', 2) + dot(7, 54, 2.5, 'ink') +
    body('M26 26V7H30V11H35V7H40V11H45V7H49V26Z') +
    body('M55 14Q53 6 59 5Q64 5 63 11L67 17L61 16L63 22H54Z') +
    line('M62 20L84 2', 'ink', 1.8) + body('M89 0L81 2L85 7Z') +
    white('M72 40Q78 52 90 50Q80 58 70 45Z') +
    cut('M55 22Q50 32 58 42Q68 40 66 28Q62 22 55 22M30 16v6M38 16v6M45 16v6M25 27h26M31 58h5M56 58h7M83 49l4 4M80 45l5 1') +
    white('M27 29H48V41L44.500 37L41 42L37.500 37L34 42L30.500 37L27 41Z') + cut('M29 33h17') + dot(33, 36, 1, 'gnd') + dot(41, 36, 1, 'gnd') + dot(73, 26, 1.7),

  // Rostam: leopard helm, forked beard, ox-headed mace
  rostam:
    line('M68 68L70 22', 'ink', 3.4) +
    body('M63 12Q55 11 56 2Q60 8 66 7Q71 4 76 7Q82 8 86 2Q87 11 79 12L77 20L73 25H68L65 20Z') +
    body('M31 16Q29 4 41 4L44 1L45 5Q52 8 51 15L54 18L51 19L53 33L48 28L45 35L42 24Q36 24 34 20Z') +
    body('M34 22Q24 26 24 36L30 40L32 37L28 58H36L33 68V71H43L45 58H48L52 71H62V68L56 58H58L54 38L62 40L72 40V32L60 32L50 25L46 34L40 24Z') +
    cut('M32 14Q40 10 52 14M31 46l24 0M33 50l3 6M40 50l2 6M48 50l1 6M36 30l4 4M34 36l5 4M45 36l5 3M67 13l3 3M75 13l-3 3') +
    white('M33 10Q35 4 42 5Q47 6 49 11Q40 7 33 10Z') + dot(46, 15) + dot(68, 17, 1.1) + dot(74, 17, 1.1) +
    `<circle cx="22" cy="44" r="12" fill="var(--ink)" stroke="var(--gnd)" stroke-width="1.6"/>` +
    `<circle cx="22" cy="44" r="7" fill="none" stroke="var(--gnd)" stroke-width="1"/>` + dot(22, 44, 3),

  // Anubis: jackal head, was sceptre, ankh
  anubis:
    body('M38 25Q36 17 42 13L40 0L47 9L52 0L53 11Q57 13 60 15L74 19Q76 22 72 23L58 23Q52 24 52 29L62 32L72 40L71 45L66 44L58 38L54 37L53 44L62 58H55L60 68H68V71H54L48 56L43 68L46 68V71H32V68H36L40 50L38 44L42 34L36 38L34 48L29 47L31 34L39 29Z') +
    line('M74 70V16', 'ink', 2.4) + line('M74 16L68 12L68 8M74 66l-3 5M74 66l3 5', 'ink', 2.4) +
    line('M31 48V66M26 55H36', 'acc', 2.2) + `<ellipse cx="31" cy="49" rx="3.2" ry="4.4" fill="none" stroke="var(--acc)" stroke-width="2"/>` +
    white('M39 29Q46 35 54 29L53 33Q46 39 39 33Z') +
    cut('M42 15Q38 22 39 30M45 16Q42 22 43 28M40 45H55M42 46l-2 8M48 46v9M52 46l4 9M58 21H72') +
    line('M39 42H55', 'acc', 2) + dot(53, 17, 1.6),

  // wall snaking over hills, roofed watchtowers
  'great-wall':
    body('M0 72V56L14 44L26 55L48 30L66 46L80 34L96 46V72Z') +
    line('M0 57L14 45L27 56L48 31L66 47L80 35L96 47', 'gnd', 12) +
    line('M0 57L14 45L27 56L48 31L66 47L80 35L96 47', 'ink', 7) +
    line('M0 53L14 41L27 52L48 27L66 43L80 31L96 43', 'ink', 3).replace('fill="none"', 'fill="none" stroke-dasharray="1.5 3.5"') +
    body('M7 45V28H4L14 19L24 28H21V45Z') +
    body('M39 32V11H35L48 1L61 11H57V32Z') +
    body('M74 35V20H71L80 12L89 20H86V35Z') +
    cut('M6 28h16M37 11h22M72 20h16M3 66q10-6 20 0M36 62q12-12 26 0M70 62q10-8 22 0') +
    white('M12 37V33Q14 30 16 33V37Z') + white('M45 23V18Q48 14 51 18V23Z') + white('M78 28V25Q80 22 82 25V28Z') +
    dot(78, 7, 5),

  // lighthouse of Alexandria: three stages, fire, beams, sea
  pharos:
    body('M32 62L35 37H31V33H38L40 21H38V17H42V13H54V17H58V21H56L58 33H65V37H61L64 62Z') +
    body('M22 68V60H74V68Z') +
    white('M43 13Q40 7 46 4Q45 8 48 8Q47 3 51 0Q50 5 54 7Q56 10 53 13Z') +
    line('M36 8L10 2M35 13L8 16M61 8L86 2M62 13L88 16', 'acc', 2.2) +
    cut('M35 37h26M38 33h20M38 21h20M45 37l-2 23M51 37l2 23') +
    white('M45 29V26Q48 23 51 26V29Z') + white('M45 60V54Q48 50 51 54V60Z') +
    line('M2 66q5-6 10 0t10 0M74 66q5-6 10 0t10 0', 'ink', 2.6) +
    line('M4 71q6-4 12 0t12 0t12 0t12 0t12 0t12 0t12 0t10 0', 'ink', 2),
};
