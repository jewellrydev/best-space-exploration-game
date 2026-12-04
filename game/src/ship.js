// The survey skiff SSV Cinderwing: thrust, drift, fuel burn and hull damage.
// Flying is Newtonian — thrust adds velocity, drag bleeds it, and every burn costs fuel,
// so a route is a decision, not a straight line.
import { GAME } from './config.js';

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    trail: [],
  };
}

export function stepShip(ship, input, state, dt) {
  const thrust = GAME.thrust * (state.thrustMul || 1);
  const turn = GAME.turnRate * dt;
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) ship.angle -= turn;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) ship.angle += turn;

  const wantThrust = input.keys.has('ArrowUp') || input.keys.has('KeyW');
  const wantBrake = input.keys.has('ArrowDown') || input.keys.has('KeyS');
  ship.thrusting = false;
  if (wantThrust && state.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * thrust * dt;
    ship.vy += Math.sin(ship.angle) * thrust * dt;
    state.fuel = Math.max(0, state.fuel - GAME.fuelPerThrustSecond * (state.fuelMul || 1) * dt);
    ship.thrusting = true;
    state.stats.distance += Math.hypot(ship.vx, ship.vy) * dt;
  }
  if (wantBrake) {
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
  }

  // Drag: the Reach is thin, but not empty.
  const drag = Math.max(0, 1 - GAME.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(GAME.worldWidth - 40, ship.x));
  ship.y = Math.max(40, Math.min(GAME.worldHeight - 40, ship.y));

  // Engine trail for the renderer's thrust plume.
  ship.trail.unshift({ x: ship.x, y: ship.y });
  if (ship.trail.length > 22) ship.trail.pop();

  // Asteroid impacts hurt the hull.
  for (const rock of state.world.asteroids) {
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.r + 12) {
      const dmg = (state.shield ? 3 : 7) * dt * 4;
      state.hull = Math.max(0, state.hull - dmg);
      // Shove the ship off the rock so it cannot sit inside it.
      const push = 60 * dt;
      ship.x += ((ship.x - rock.x) / (d || 1)) * push;
      ship.y += ((ship.y - rock.y) / (d || 1)) * push;
      if (!state.hurtAt || state.elapsed - state.hurtAt > 1.2) {
        state.hurtAt = state.elapsed;
        state.log.push({ day: state.day, text: 'Hull scrape on an asteroid — plating held, barely.' });
        state.audio.thud();
      }
    }
  }

  // Depot docking refuels the tanks.
  for (const depot of state.world.depots) {
    const d = Math.hypot(depot.x - ship.x, depot.y - ship.y);
    if (d < 90 && state.fuel < state.maxFuel) {
      if (depot.home || state.salvage >= depot.price) {
        if (!depot.home && !depot.paid) {
          state.salvage -= depot.price;
          depot.paid = true;
        }
        state.fuel = Math.min(state.maxFuel, state.fuel + 60 * dt);
        if (!state.dockMsgAt || state.elapsed - state.dockMsgAt > 6) {
          state.dockMsgAt = state.elapsed;
          state.log.push({ day: state.day, text: `Docked at ${depot.name} — tanks refilled${depot.home ? ' (home rates: free)' : ` (−${depot.price} salvage)`}.` });
          state.audio.chime();
        }
      }
    }
    if (d >= 90) depot.paid = false;
  }
}
