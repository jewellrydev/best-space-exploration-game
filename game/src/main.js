// Ember Reach — boot, game loop and screen flow.
// Title → play → (map / upgrades overlays) → victory or defeat → fly again.
// ?shot=start|play|map|end stages a screenshot moment; ?seed= picks the galaxy.
import { GAME, UPGRADES } from './config.js';
import { buildWorld } from './world.js';
import { createShip, stepShip } from './ship.js';
import { createInput, wasPressed, endFrame } from './input.js';
import { tryScan, updateSurvey, checkAnomalies, createLog } from './scan.js';
import { createContracts, checkVictory } from './missions.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').style.display = 'none';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'ember-1';

function newState() {
  const world = buildWorld(seed);
  const home = world.systems[0];
  const state = {
    screen: 'title',
    shot: null,
    seed,
    world,
    ship: createShip(home.x + 120, home.y + 120),
    input: createInput(canvas),
    audio: createAudio(),
    log: createLog(),
    contracts: createContracts(),
    upgradesOwned: [],
    fuel: GAME.startFuel,
    maxFuel: GAME.maxFuel,
    hull: GAME.startHull,
    maxHull: GAME.maxHull,
    data: 0,
    salvage: 0,
    day: 1,
    elapsed: 0,
    systemsCharted: 0,
    sitesSurveyed: 0,
    relicsFound: 0,
    camera: { x: 0, y: 0 },
    survey: null,
    scanPulse: null,
    toast: null,
    toastAt: 0,
    upgradesOpen: false,
    hurtAt: 0,
    dockMsgAt: 0,
    stats: { scans: 0, surveys: 0, anomalies: 0, distance: 0 },
    thrustMul: 1,
    fuelMul: 1,
    scanRangeMul: 1,
    salvageMul: 1,
    surveyMul: 1,
    dataMul: 1,
    shield: false,
    skipDrive: false,
  };
  state.log.push({ day: 1, text: `Welcome to the Reach, Captain. ${GAME.shipName} is fueled and ready at Ember Station.` });
  state.log.push({ day: 1, text: 'Scan planets with E, survey their sites, and chart all 12 systems.' });
  return state;
}

let state = newState();
applyShot(state, params.get('shot'));

function centerCamera() {
  const cam = state.camera;
  cam.x = Math.max(0, Math.min(GAME.worldWidth - GAME.viewWidth, state.ship.x - GAME.viewWidth / 2));
  cam.y = Math.max(0, Math.min(GAME.worldHeight - GAME.viewHeight, state.ship.y - GAME.viewHeight / 2));
  state.input.mouse.worldX = state.input.mouse.x + cam.x;
  state.input.mouse.worldY = state.input.mouse.y + cam.y;
}

function buyUpgrade(index) {
  const up = UPGRADES[index];
  if (!up || state.upgradesOwned.includes(up.id)) return;
  if (state.salvage < up.cost) {
    state.toast = `Not enough salvage for ${up.name} — ${up.cost} needed.`;
    state.toastAt = state.elapsed;
    return;
  }
  state.salvage -= up.cost;
  state.upgradesOwned.push(up.id);
  up.apply(state);
  state.audio.chime();
  state.log.unshift({ day: state.day, text: `Installed ${up.name} (${up.desc}).` });
}

function jumpToSystem(index) {
  if (!state.skipDrive) return;
  const sys = state.world.systems[index];
  if (!sys || !sys.charted) return;
  state.ship.x = sys.x + 140;
  state.ship.y = sys.y + 120;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.audio.scan();
  state.log.unshift({ day: state.day, text: `Skip drive jumped the Cinderwing to ${sys.name}.` });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const input = state.input;

  if (state.screen === 'title') {
    // A staged screenshot (?shot=) is a frozen frame: no drift, no live events.
    if (!state.shot) state.elapsed += dt;
    if (wasPressed(input, 'Enter') || wasPressed(input, 'Space')) {
      state.screen = 'play';
      state.audio.unlock();
      state.audio.chime();
    }
  } else if (state.screen === 'play' || state.screen === 'map') {
    if (!state.shot) {
      state.elapsed += dt;
      state.day = 1 + Math.floor(state.elapsed / GAME.daySeconds);
      if (state.screen === 'play') {
        stepShip(state.ship, input, state, dt);
        if (wasPressed(input, 'KeyE')) tryScan(state);
        updateSurvey(state, dt);
        checkAnomalies(state);
        if (state.scanPulse) state.scanPulse.t += dt;
        checkVictory(state);
      }
    }
    if (wasPressed(input, 'KeyM') || wasPressed(input, 'Escape')) {
      state.screen = state.screen === 'map' ? 'play' : 'map';
      state.audio.click();
    }
    if (wasPressed(input, 'KeyU')) {
      state.upgradesOpen = !state.upgradesOpen;
      state.audio.click();
    }
    if (state.upgradesOpen) {
      for (let i = 0; i < 9; i++) {
        if (wasPressed(input, `Digit${i + 1}`)) buyUpgrade(i);
      }
      if (wasPressed(input, 'Escape')) state.upgradesOpen = false;
    }
    if (state.skipDrive) {
      for (let i = 0; i < 9; i++) {
        if (wasPressed(input, `Digit${i + 1}`) && state.input.keys.has('KeyJ')) jumpToSystem(i);
      }
    }
    if (wasPressed(input, 'KeyJ') && state.skipDrive && state.systemsCharted > 0) {
      // J alone jumps to the nearest charted system ahead.
      const target = state.world.systems.find((s) => s.charted && s.name !== 'Ember');
      if (target) jumpToSystem(state.world.systems.indexOf(target));
    }
  } else if (state.screen === 'victory' || state.screen === 'defeat') {
    if (!state.shot) state.elapsed += dt;
    if (wasPressed(input, 'KeyR') || wasPressed(input, 'Enter')) {
      const fresh = newState();
      fresh.input = state.input;
      state = fresh;
      applyShot(state, params.get('shot'));
    }
  }

  centerCamera();
  render(ctx, state);
  endFrame(input);
  requestAnimationFrame(frame);
}

centerCamera();
render(ctx, state);
requestAnimationFrame(frame);
