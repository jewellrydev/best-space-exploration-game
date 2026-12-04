// Content tables for Ember Reach: every name, number and rule the game ships with.
// The Reach holds 12 star systems, 28 planets, 42 survey sites, 18 anomalies,
// 9 ship upgrades, 12 contracts and 3 lost relics. All of it is original fiction.
export const GAME = {
  title: 'EMBER REACH',
  subtitle: 'Chart the Unmapped Expanse',
  shipName: 'SSV Cinderwing',
  worldWidth: 6400,
  worldHeight: 4200,
  viewWidth: 1280,
  viewHeight: 720,
  startFuel: 100,
  maxFuel: 100,
  startHull: 100,
  maxHull: 100,
  thrust: 260,
  turnRate: 3.4,
  drag: 0.55,
  fuelPerThrustSecond: 5.2,
  scanRange: 260,
  scanFuelCost: 2,
  surveyRange: 90,
  surveySeconds: 2.2,
  daySeconds: 75,
  winData: 0,
};

export const SYSTEMS = [
  { name: 'Ember', hue: 32, note: 'Home system — Ember Station orbits here.' },
  { name: 'Veyl', hue: 210, note: 'Blue giant; its light bends around the Veyl Shroud.' },
  { name: 'Threnos', hue: 280, note: 'A violet dwarf with a ringed giant.' },
  { name: 'Kessari', hue: 160, note: 'Twin suns; traders call it the Twin Lanterns.' },
  { name: 'Ombre', hue: 240, note: 'Dark system — the star barely outshines its planets.' },
  { name: 'Pyralis', hue: 12, note: 'Flare star; solar storms sweep the inner worlds.' },
  { name: 'Nostos', hue: 95, note: 'Green nebula light; old survey beacons still ping.' },
  { name: 'Iridia', hue: 190, note: 'Crystal world Iridia Prime glints from orbit.' },
  { name: 'Solmar', hue: 45, note: 'Golden star, three desert worlds in a row.' },
  { name: 'Varkesh', hue: 0, note: 'Red giant near the end of its burning.' },
  { name: 'Lumen', hue: 55, note: 'The brightest beacon on the far edge.' },
  { name: 'Qara', hue: 320, note: 'The far system — nobody has charted Qara and come back rich.' },
];

export const PLANET_TYPES = {
  desert:   { color: '#d9a066', dark: '#8a5f30', label: 'Desert world', blurb: 'Dune seas and buried riverbeds.' },
  ocean:    { color: '#3f8fd2', dark: '#1d4f7d', label: 'Ocean world', blurb: 'One sea, no shore in sight.' },
  ice:      { color: '#bfe6f2', dark: '#6fa8bd', label: 'Ice world', blurb: 'Glaciers over a black ocean.' },
  volcanic: { color: '#e05a2b', dark: '#7d2a10', label: 'Volcanic world', blurb: 'Lava rivers under a sulphur sky.' },
  jungle:   { color: '#58b368', dark: '#2c6b38', label: 'Jungle world', blurb: 'Canopy from pole to pole.' },
  gas:      { color: '#d8b96a', dark: '#8a6d2f', label: 'Gas giant', blurb: 'Storm bands wider than moons.' },
  barren:   { color: '#9a938a', dark: '#5c564e', label: 'Barren rock', blurb: 'Cratered, airless, honest.' },
  crystal:  { color: '#b48ce8', dark: '#6a3fa0', label: 'Crystal world', blurb: 'Spires that sing in the solar wind.' },
};

export const SITE_KINDS = [
  { kind: 'ruin', label: 'Ancient ruin', data: 90, salvage: 18 },
  { kind: 'crater', label: 'Impact crater', data: 60, salvage: 10 },
  { kind: 'vent', label: 'Thermal vent', data: 70, salvage: 12 },
  { kind: 'forest', label: 'Fungal forest', data: 80, salvage: 14 },
  { kind: 'lake', label: 'Methane lake', data: 65, salvage: 11 },
  { kind: 'spire', label: 'Crystal spire', data: 95, salvage: 20 },
  { kind: 'wreck', label: 'Old wreck', data: 75, salvage: 26 },
  { kind: 'spring', label: 'Hot spring', data: 55, salvage: 9 },
];

export const ANOMALY_TYPES = [
  { kind: 'derelict', label: 'Derelict freighter', data: 120, salvage: 40, text: 'Derelict freighter “Moth of Meridian” — crew log recovered, cargo intact.' },
  { kind: 'signal', label: 'Mystery signal', data: 150, salvage: 0, text: 'A signal repeats prime numbers in Old Cartographer code. Nobody sent it. Probably.' },
  { kind: 'monolith', label: 'Black monolith', data: 200, salvage: 0, text: 'A black monolith, warm to the scan, older than the Reach itself.' },
  { kind: 'comet', label: 'Comet tail', data: 70, salvage: 22, text: 'Comet tail rich in frozen volatiles — scooped clean.' },
  { kind: 'storm', label: 'Ion storm', data: 40, salvage: 0, hazard: 'fuel', text: 'Ion storm! It chews through the fuel lines — burn clear of it.' },
  { kind: 'minefield', label: 'Old minefield', data: 60, salvage: 30, hazard: 'hull', text: 'A minefield from the Border War. Salvage between the mines, carefully.' },
];

export const RELICS = [
  { name: 'The Cartographer’s Astrolabe', system: 'Qara' },
  { name: 'The First Beacon', system: 'Nostos' },
  { name: 'The Ember Crown', system: 'Varkesh' },
];

export const UPGRADES = [
  { id: 'tank', name: 'Extended Tanks', cost: 40, desc: '+40 max fuel', apply: (s) => { s.maxFuel += 40; s.fuel = s.maxFuel; } },
  { id: 'engine', name: 'Ion Thrusters', cost: 55, desc: '+35% thrust, −20% fuel burn', apply: (s) => { s.thrustMul = (s.thrustMul || 1) * 1.35; s.fuelMul = (s.fuelMul || 1) * 0.8; } },
  { id: 'scanner', name: 'Deep Scanner', cost: 45, desc: '+60% scan range', apply: (s) => { s.scanRangeMul = (s.scanRangeMul || 1) * 1.6; } },
  { id: 'hull', name: 'Ablative Plating', cost: 50, desc: '+40 max hull', apply: (s) => { s.maxHull += 40; s.hull = s.maxHull; } },
  { id: 'scoop', name: 'Volatile Scoop', cost: 35, desc: 'Surveys pay +50% salvage', apply: (s) => { s.salvageMul = (s.salvageMul || 1) * 1.5; } },
  { id: 'array', name: 'Survey Array', cost: 60, desc: 'Surveys finish twice as fast', apply: (s) => { s.surveyMul = (s.surveyMul || 1) * 2; } },
  { id: 'shield', name: 'Deflector Shield', cost: 70, desc: 'Asteroids and mines hurt half as much', apply: (s) => { s.shield = true; } },
  { id: 'computer', name: 'Chart Computer', cost: 48, desc: 'Scans pay +50% data', apply: (s) => { s.dataMul = (s.dataMul || 1) * 1.5; } },
  { id: 'drive', name: 'Skip Drive', cost: 90, desc: 'Jump to any charted system (press J)', apply: (s) => { s.skipDrive = true; } },
];

export const CONTRACTS = [
  { id: 'c1', title: 'First Light', desc: 'Scan any 3 planets', goal: 3, kind: 'scans', reward: 25 },
  { id: 'c2', title: 'Field Notes', desc: 'Survey 5 sites', goal: 5, kind: 'surveys', reward: 35 },
  { id: 'c3', title: 'Desert Crossing', desc: 'Survey 2 desert worlds', goal: 2, kind: 'desert', reward: 30 },
  { id: 'c4', title: 'Ocean Deep', desc: 'Survey 2 ocean worlds', goal: 2, kind: 'ocean', reward: 30 },
  { id: 'c5', title: 'Ice Breaker', desc: 'Survey 1 ice world', goal: 1, kind: 'ice', reward: 25 },
  { id: 'c6', title: 'Storm Chaser', desc: 'Trigger 2 anomalies', goal: 2, kind: 'anomalies', reward: 40 },
  { id: 'c7', title: 'Cartographer', desc: 'Chart 6 systems', goal: 6, kind: 'systems', reward: 60 },
  { id: 'c8', title: 'Relic Hunter', desc: 'Recover 1 lost relic', goal: 1, kind: 'relics', reward: 80 },
  { id: 'c9', title: 'Deep Survey', desc: 'Survey 15 sites', goal: 15, kind: 'surveys', reward: 70 },
  { id: 'c10', title: 'Far Edge', desc: 'Reach the Qara system', goal: 1, kind: 'qara', reward: 50 },
  { id: 'c11', title: 'Data Broker', desc: 'Bank 1,000 data', goal: 1000, kind: 'data', reward: 75 },
  { id: 'c12', title: 'Grand Survey', desc: 'Chart all 12 systems', goal: 12, kind: 'systems', reward: 150 },
];

export const PLANET_NAMES = [
  'Ashen', 'Boreal', 'Cinder', 'Dusk', 'Emberfall', 'Fable', 'Gallow', 'Hollow',
  'Iris', 'Juno', 'Kite', 'Lark', 'Merrow', 'Nadir', 'Ostro', 'Pell', 'Quill',
  'Rook', 'Sable', 'Tarn', 'Umbra', 'Vesper', 'Wren', 'Xanthe', 'Yara', 'Zephyr',
  'Alder', 'Brine',
];
