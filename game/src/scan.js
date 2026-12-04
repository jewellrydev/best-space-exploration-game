// Scanning, surveying and the discovery log — the heart of the game.
// Scan a planet to reveal its sites; hold E near a site to survey it; drift close
// to an anomaly or a relic and it answers. Every find lands in the log on the right.
import { GAME, PLANET_TYPES } from './config.js';
import { nearestPlanet, nearestSystem } from './world.js';

export function createLog() {
  return [];
}

export function logFind(state, text) {
  state.log.unshift({ day: state.day, text });
  if (state.log.length > 9) state.log.pop();
}

export function tryScan(state) {
  const range = GAME.scanRange * (state.scanRangeMul || 1);
  const found = nearestPlanet(state.world, state.ship.x, state.ship.y, range);
  if (!found) {
    state.toast = 'Nothing in scan range — fly closer to a planet.';
    state.toastAt = state.elapsed;
    return;
  }
  const { planet, system } = found;
  if (state.fuel < GAME.scanFuelCost) {
    state.toast = 'Not enough fuel to run a scan.';
    state.toastAt = state.elapsed;
    return;
  }
  state.fuel = Math.max(0, state.fuel - GAME.scanFuelCost);
  state.stats.scans++;
  state.audio.scan();
  state.scanPulse = { x: planet.x, y: planet.y, r: planet.r, t: 0 };
  if (!planet.scanned) {
    planet.scanned = true;
    const gain = Math.round(40 * (state.dataMul || 1));
    state.data += gain;
    logFind(state, `Scanned ${planet.name} (${PLANET_TYPES[planet.type].label}) — ${planet.sites.length} site${planet.sites.length > 1 ? 's' : ''} revealed, +${gain} data.`);
    bumpContract(state, 'scans', 1);
  } else {
    state.toast = `${planet.name} is already charted — its sites are on the map.`;
    state.toastAt = state.elapsed;
  }
  // Charting the system happens when its star is scanned from close in.
  const sysD = Math.hypot(system.x - state.ship.x, system.y - state.ship.y);
  if (sysD < 320 && !system.charted) {
    system.charted = true;
    state.systemsCharted++;
    logFind(state, `System ${system.name} charted (${state.systemsCharted}/12). ${system.note}`);
    bumpContract(state, 'systems', 1);
    if (system.name === 'Qara') bumpContract(state, 'qara', 1);
  }
}

export function updateSurvey(state, dt) {
  const ship = state.ship;
  // Find the nearest un-surveyed site in range.
  let best = null;
  let bestD = GAME.surveyRange;
  for (const sys of state.world.systems) {
    for (const pl of sys.planets) {
      for (const site of pl.sites) {
        if (site.found) continue;
        const d = Math.hypot(site.x - ship.x, site.y - ship.y);
        if (d < bestD) { bestD = d; best = { site, planet: pl, system: sys }; }
      }
    }
  }
  const surveying = state.input.keys.has('KeyE') || state.input.mouse.down;
  if (best && surveying) {
    if (!state.survey || state.survey.site !== best.site) {
      state.survey = { site: best.site, planet: best.planet, system: best.system, progress: 0 };
    }
    state.survey.progress += dt * (state.surveyMul || 1) / GAME.surveySeconds;
    if (state.survey.progress >= 1) {
      const { site, planet, system } = state.survey;
      site.found = true;
      state.survey = null;
      state.sitesSurveyed++;
      state.stats.surveys++;
      const dataGain = Math.round(site.data * (state.dataMul || 1));
      const salvageGain = Math.round(site.salvage * (state.salvageMul || 1));
      state.data += dataGain;
      state.salvage += salvageGain;
      state.audio.chime();
      logFind(state, `Surveyed ${site.name} on ${planet.name}, ${system.name} — +${dataGain} data, +${salvageGain} salvage.`);
      bumpContract(state, 'surveys', 1);
      if (planet.type === 'desert' || planet.type === 'ocean' || planet.type === 'ice') {
        bumpContract(state, planet.type, 1);
      }
      bumpContract(state, 'data', dataGain);
      if (state.sitesSurveyed >= 42) logFind(state, 'Every site in the Reach is surveyed. The chart is complete.');
    }
  } else {
    state.survey = null;
  }
}

export function checkAnomalies(state) {
  const ship = state.ship;
  for (const an of state.world.anomalies) {
    if (an.found) continue;
    const d = Math.hypot(an.x - ship.x, an.y - ship.y);
    if (d < 70) {
      an.found = true;
      state.stats.anomalies++;
      state.data += an.data;
      state.salvage += an.salvage;
      state.audio.chime();
      logFind(state, `${an.text} (+${an.data} data${an.salvage ? `, +${an.salvage} salvage` : ''})`);
      bumpContract(state, 'anomalies', 1);
      if (an.hazard === 'fuel') state.fuel = Math.max(0, state.fuel - 18);
      if (an.hazard === 'hull') state.hull = Math.max(0, state.hull - (state.shield ? 6 : 12));
    }
  }
  for (const relic of state.world.relics) {
    if (relic.found) continue;
    const d = Math.hypot(relic.x - ship.x, relic.y - ship.y);
    if (d < 80) {
      relic.found = true;
      state.relicsFound++;
      state.data += 300;
      state.salvage += 60;
      state.audio.chime();
      logFind(state, `RELIC RECOVERED — ${relic.name}, lost near ${relic.system}. +300 data, +60 salvage.`);
      bumpContract(state, 'relics', 1);
    }
  }
}

export function bumpContract(state, kind, amount) {
  for (const c of state.contracts) {
    if (c.kind !== kind) continue;
    if (c.done) continue;
    if (kind === 'data') c.progress = Math.min(c.goal, state.data);
    else c.progress = Math.min(c.goal, c.progress + amount);
    if (c.progress >= c.goal) {
      c.done = true;
      state.salvage += c.reward;
      logFind(state, `Contract complete: ${c.title} — +${c.reward} salvage.`);
      state.audio.chime();
    }
  }
}
