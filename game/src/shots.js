// Screenshot mode: ?shot=start|play|map|end (with ?seed=) stages a deterministic
// moment of the game so the screenshots are real renders of this code —
// the title, a mid-survey flight, the galaxy map, and the completed Grand Survey.
import { GAME } from './config.js';
import { logFind } from './scan.js';

export function applyShot(state, shot) {
  state.shot = shot || null;
  if (!shot) return;
  if (shot === 'start') {
    state.screen = 'title';
    state.elapsed = 1.0;
    return;
  }
  if (shot === 'play') {
    stageMidSurvey(state);
    return;
  }
  if (shot === 'map') {
    stageMidSurvey(state);
    state.screen = 'map';
    return;
  }
  if (shot === 'end') {
    stageVictory(state);
  }
}

function stageMidSurvey(state) {
  // A busy mid-game: 5 systems charted, 14 sites surveyed, 2 relics home,
  // the Cinderwing thrusting past a ringed gas giant with the log full.
  state.screen = 'play';
  state.day = 9;
  state.elapsed = 640;
  state.fuel = 68;
  state.hull = 92;
  state.data = 1240;
  state.salvage = 85;
  state.systemsCharted = 5;
  state.sitesSurveyed = 14;
  state.relicsFound = 2;
  state.stats.scans = 11;
  state.stats.surveys = 14;
  state.stats.anomalies = 4;
  const world = state.world;
  const veyl = world.systems.find((s) => s.name === 'Veyl');
  const gas = veyl.planets.find((p) => p.type === 'gas') || veyl.planets[0];
  state.ship.x = gas.x + 150;
  state.ship.y = gas.y + 90;
  state.ship.angle = -0.7;
  state.ship.vx = 42;
  state.ship.vy = -18;
  state.ship.thrusting = true;
  state.ship.trail = [];
  for (let i = 0; i < 18; i++) {
    state.ship.trail.push({ x: state.ship.x - i * 7, y: state.ship.y + i * 3 });
  }
  // Chart the first five systems and mark their sites surveyed.
  world.systems.slice(0, 5).forEach((sys) => {
    sys.charted = true;
    sys.planets.forEach((pl) => { pl.scanned = true; });
  });
  let counted = 0;
  outer: for (const sys of world.systems.slice(0, 5)) {
    for (const pl of sys.planets) {
      for (const site of pl.sites) {
        if (counted >= 14) break outer;
        site.found = true;
        counted++;
      }
    }
  }
  world.anomalies.slice(0, 4).forEach((an) => { an.found = true; });
  world.relics.slice(0, 2).forEach((r) => { r.found = true; });
  // A scan pulse mid-flight and a survey in progress on the giant's moon-site.
  state.scanPulse = { x: gas.x, y: gas.y, r: gas.r, t: state.elapsed - 0.25 };
  const site = gas.sites[0];
  if (site) {
    site.found = false;
    state.survey = { site, planet: gas, system: veyl, progress: 0.62 };
    state.ship.x = site.x + 40;
    state.ship.y = site.y + 30;
    state.toast = `Surveying ${site.name} — hold E to finish the scan.`;
    state.toastAt = state.elapsed;
  }
  state.log.length = 0;
  const entries = [
    'Surveyed Crystal spire on Vesper, Threnos — +95 data, +20 salvage.',
    'RELIC RECOVERED — The First Beacon, lost near Nostos. +300 data, +60 salvage.',
    'Scanned Juno (Ocean world) — 2 sites revealed, +40 data.',
    'System Kessari charted (4/12). Twin suns; traders call it the Twin Lanterns.',
    'Derelict freighter “Moth of Meridian” — crew log recovered, cargo intact. (+120 data, +40 salvage)',
    'Contract complete: Field Notes — +35 salvage.',
  ];
  entries.forEach((text, i) => state.log.push({ day: 9 - Math.floor(i / 2), text }));
  state.contracts.find((c) => c.id === 'c1').done = true;
  state.contracts.find((c) => c.id === 'c1').progress = 3;
  state.contracts.find((c) => c.id === 'c2').progress = 5;
  state.contracts.find((c) => c.id === 'c2').done = true;
  state.contracts.find((c) => c.id === 'c6').progress = 2;
  state.contracts.find((c) => c.id === 'c6').done = true;
  state.contracts.find((c) => c.id === 'c7').progress = 5;
  state.contracts.find((c) => c.id === 'c8').progress = 1;
  state.contracts.find((c) => c.id === 'c8').done = true;
  state.contracts.find((c) => c.id === 'c9').progress = 14;
  state.toast = state.toast || 'Surveying — hold E to finish the scan.';
  state.toastAt = state.elapsed;
}

function stageVictory(state) {
  state.screen = 'victory';
  state.day = 14;
  state.elapsed = 1050;
  state.fuel = 41;
  state.hull = 88;
  state.data = 4860;
  state.salvage = 320;
  state.systemsCharted = 12;
  state.sitesSurveyed = 42;
  state.relicsFound = 3;
  state.stats.scans = 28;
  state.stats.surveys = 42;
  state.stats.anomalies = 18;
  state.stats.distance = 48200;
  state.world.systems.forEach((sys) => {
    sys.charted = true;
    sys.planets.forEach((pl) => {
      pl.scanned = true;
      pl.sites.forEach((s) => { s.found = true; });
    });
  });
  state.world.anomalies.forEach((an) => { an.found = true; });
  state.world.relics.forEach((r) => { r.found = true; });
  state.contracts.forEach((c) => { c.done = true; c.progress = c.goal; });
  state.log.length = 0;
  logFind(state, 'GRAND SURVEY COMPLETE — all 12 systems charted, all 3 relics home.');
  logFind(state, 'RELIC RECOVERED — The Ember Crown, lost near Varkesh. +300 data, +60 salvage.');
  logFind(state, 'System Qara charted (12/12). The far system — nobody has charted Qara and come back rich.');
}
