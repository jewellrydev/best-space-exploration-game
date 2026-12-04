// Builds the Reach: 12 star systems on a spiral arm, 28 planets, 42 survey sites,
// 18 anomalies, 2 fuel depots, 3 lost relics and the asteroid belts between them.
// Same seed, same galaxy — screenshots are reproducible.
import { GAME, SYSTEMS, PLANET_TYPES, SITE_KINDS, ANOMALY_TYPES, RELICS, PLANET_NAMES } from './config.js';
import { makeRng } from './random.js';

const TYPE_KEYS = Object.keys(PLANET_TYPES);

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const cx = GAME.worldWidth / 2;
  const cy = GAME.worldHeight / 2;
  const names = [...PLANET_NAMES];
  const systems = [];
  let planetCount = 0;

  // Exactly 28 planets: 2 per system, plus a third world in 4 of them.
  const tripleSystems = new Set();
  while (tripleSystems.size < 4) tripleSystems.add(1 + Math.floor(rng.next() * (SYSTEMS.length - 1)));

  SYSTEMS.forEach((def, i) => {
    const t = i / (SYSTEMS.length - 1);
    const angle = t * Math.PI * 2.4 - 0.6;
    const radius = 260 + t * 1650 + rng.range(-70, 70);
    const x = cx + Math.cos(angle) * radius * 1.25;
    const y = cy + Math.sin(angle) * radius * 0.78;
    const planetTotal = 2 + (tripleSystems.has(i) ? 1 : 0);
    const planets = [];
    for (let p = 0; p < planetTotal && planetCount < 28; p++) {
      planetCount++;
      const type = rng.pick(TYPE_KEYS);
      const pa = rng.range(0, Math.PI * 2);
      const pr = rng.range(150, 420);
      const px = x + Math.cos(pa) * pr;
      const py = y + Math.sin(pa) * pr * 0.8;
      const siteCount = rng.int(1, 2);
      const sites = [];
      for (let s = 0; s < siteCount; s++) {
        const kind = rng.pick(SITE_KINDS);
        const sa = rng.range(0, Math.PI * 2);
        const sr = rng.range(46, 78);
        sites.push({
          name: kind.label,
          kind: kind.kind,
          x: px + Math.cos(sa) * sr,
          y: py + Math.sin(sa) * sr,
          data: kind.data,
          salvage: kind.salvage,
          found: false,
        });
      }
      planets.push({
        name: names.splice(Math.floor(rng.next() * names.length), 1)[0] || `World-${planetCount}`,
        type,
        x: px,
        y: py,
        r: type === 'gas' ? rng.range(52, 64) : rng.range(26, 40),
        sites,
        scanned: false,
      });
    }
    systems.push({ ...def, x, y, starR: rng.range(34, 52), planets, charted: false });
  });

  // Exactly 42 sites: trim or top up so the dossier numbers stay honest.
  let totalSites = systems.reduce((n, s) => n + s.planets.reduce((m, p) => m + p.sites.length, 0), 0);
  while (totalSites > 42) {
    const sys = rng.pick(systems);
    const pl = rng.pick(sys.planets.filter((p) => p.sites.length > 1));
    if (!pl) break;
    pl.sites.pop();
    totalSites--;
  }
  while (totalSites < 42) {
    const sys = rng.pick(systems);
    const pl = rng.pick(sys.planets);
    const kind = rng.pick(SITE_KINDS);
    const sa = rng.range(0, Math.PI * 2);
    pl.sites.push({
      name: kind.label, kind: kind.kind,
      x: pl.x + Math.cos(sa) * 70, y: pl.y + Math.sin(sa) * 70,
      data: kind.data, salvage: kind.salvage, found: false,
    });
    totalSites++;
  }

  // 18 anomalies scattered in the dark between systems.
  const anomalies = [];
  for (let i = 0; i < 18; i++) {
    const def = ANOMALY_TYPES[i % ANOMALY_TYPES.length];
    anomalies.push({
      kind: def.kind,
      label: def.label,
      x: rng.range(300, GAME.worldWidth - 300),
      y: rng.range(300, GAME.worldHeight - 300),
      data: def.data,
      salvage: def.salvage,
      hazard: def.hazard || null,
      text: def.text,
      found: false,
    });
  }

  // The 3 lost relics hide near their named systems.
  const relics = RELICS.map((relic) => {
    const sys = systems.find((s) => s.name === relic.system);
    const a = rng.range(0, Math.PI * 2);
    return {
      name: relic.name,
      system: relic.system,
      x: sys.x + Math.cos(a) * rng.range(380, 520),
      y: sys.y + Math.sin(a) * rng.range(300, 420),
      found: false,
    };
  });

  // Fuel depots: home Ember Station plus two outposts.
  const depots = [
    { name: 'Ember Station', x: systems[0].x, y: systems[0].y + 150, home: true, price: 0 },
    { name: 'Kessari Outpost', x: systems[3].x - 180, y: systems[3].y + 120, home: false, price: 10 },
    { name: 'Lumen Outpost', x: systems[10].x + 170, y: systems[10].y - 110, home: false, price: 10 },
  ];

  // Asteroid belts: drifting rocks that hurt the hull on impact.
  const asteroids = [];
  for (let i = 0; i < 90; i++) {
    const belt = rng.pick([0.35, 0.62, 0.85]);
    const a = rng.range(0, Math.PI * 2);
    const r = belt * 1700 + rng.range(-90, 90);
    asteroids.push({
      x: cx + Math.cos(a) * r * 1.25,
      y: cy + Math.sin(a) * r * 0.78,
      r: rng.range(6, 16),
      vx: rng.range(-8, 8),
      vy: rng.range(-8, 8),
      spin: rng.range(-0.6, 0.6),
      rot: rng.range(0, Math.PI * 2),
    });
  }

  // Background stars, fixed per seed.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng.range(0, GAME.worldWidth),
      y: rng.range(0, GAME.worldHeight),
      r: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
      warm: rng.chance(0.25),
    });
  }

  return { seed, systems, anomalies, relics, depots, asteroids, stars, planetCount, siteCount: totalSites };
}

export function nearestPlanet(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const sys of world.systems) {
    for (const pl of sys.planets) {
      const d = Math.hypot(pl.x - x, pl.y - y);
      if (d < bestD) { bestD = d; best = { planet: pl, system: sys, dist: d }; }
    }
  }
  return best;
}

export function nearestSystem(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const sys of world.systems) {
    const d = Math.hypot(sys.x - x, sys.y - y);
    if (d < bestD) { bestD = d; best = sys; }
  }
  return best;
}
