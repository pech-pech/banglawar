// Projectile looks (owner U, pure): the one list of names, colours and the cycle of the HUD button.
export const LOOKS = [
  { id: 'wasps', name: 'Wasps', color: 0xffb01f },
  { id: 'fire', name: 'Fire arrow', color: 0xff7a24 },
  { id: 'water', name: 'Water', color: 0x4fc3ff },
  { id: 'butterflies', name: 'Butterflies', color: 0xff8fd0 },
  { id: 'snowflake', name: 'Snowflake', color: 0xbfeaff },
  { id: 'classic', name: 'Classic arrow', color: 0x6ff2e0 },
];
export const CYCLE = ['wasps', 'fire', 'water', 'butterflies', 'snowflake'];   // classic is picked in the settings only
export const nextLook = (id) => CYCLE[(CYCLE.indexOf(id) + 1) % CYCLE.length];   // classic or unknown: -1 + 1 = wasps
export const cleanLook = (id) => (LOOKS.some((l) => l.id === id) ? id : 'wasps');
