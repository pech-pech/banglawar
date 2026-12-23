// War Table lords (CONTRACT.md section 5). Pure data, no DOM.
export const LORDS = [
  { id: 'hatshepsut', name: 'Hatshepsut', title: 'Pharaoh of Egypt', culture: 'Egyptian', year: -1479, source: 'history', personality: 'warden', lean: 'TOWER', unlock: false },
  { id: 'genghis', name: 'Genghis Khan', title: 'Great Khan', culture: 'Mongol', year: 1206, source: 'history', personality: 'zealot', lean: 'TROOP', unlock: false },
  { id: 'medb', name: 'Queen Medb', title: 'Queen of Connacht', culture: 'Irish', year: null, source: 'epic', personality: 'magpie', lean: 'RELIC', unlock: false },
  { id: 'boudica', name: 'Boudica', title: 'Queen of the Iceni', culture: 'British', year: 60, source: 'history', personality: 'zealot', lean: 'TROOP', unlock: true },
];

export const LORD = Object.fromEntries(LORDS.map((l) => [l.id, l]));
