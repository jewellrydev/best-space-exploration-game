// Contracts and the win condition. Twelve contracts pay salvage as the survey
// grows; the Grand Survey is won by charting all 12 systems and recovering all
// 3 lost relics — then the Cinderwing flies home a legend.
import { CONTRACTS } from './config.js';

export function createContracts() {
  return CONTRACTS.map((c) => ({ ...c, progress: 0, done: false }));
}

export function activeContracts(contracts) {
  return contracts.filter((c) => !c.done).slice(0, 3);
}

export function checkVictory(state) {
  if (state.screen !== 'play') return;
  if (state.systemsCharted >= 12 && state.relicsFound >= 3) {
    state.screen = 'victory';
    state.audio.fanfare();
    state.log.unshift({ day: state.day, text: 'GRAND SURVEY COMPLETE — all 12 systems charted, all 3 relics home.' });
  } else if (state.hull <= 0) {
    state.screen = 'defeat';
    state.audio.thud();
    state.log.unshift({ day: state.day, text: 'Hull failure — the Cinderwing drifts, dark and silent.' });
  } else if (state.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 4) {
    const nearDepot = state.world.depots.some((d) => Math.hypot(d.x - state.ship.x, d.y - state.ship.y) < 120);
    if (!nearDepot) {
      state.screen = 'defeat';
      state.log.unshift({ day: state.day, text: 'Out of fuel, adrift between the stars. The survey ends here.' });
    }
  }
}

export function victoryRank(state) {
  if (state.day <= 12) return 'Master Cartographer';
  if (state.day <= 20) return 'Senior Surveyor';
  if (state.sitesSurveyed >= 42) return 'Thorough Chartmaker';
  return 'Journeyman of the Reach';
}
