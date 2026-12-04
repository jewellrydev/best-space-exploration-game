// Every pixel of Ember Reach: the starfield, the planets, the Cinderwing, the HUD
// (fuel, hull, data, salvage, day, systems charted), the discovery log, the
// contracts, the galaxy map, and the title / victory / defeat screens.
import { GAME, PLANET_TYPES, UPGRADES } from './config.js';
import { activeContracts, victoryRank } from './missions.js';

const W = GAME.viewWidth;
const H = GAME.viewHeight;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg = '#1b2740') {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 0) { rr(ctx, x, y, fw, h, 4); ctx.fill(); }
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function hashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function render(ctx, state) {
  const cam = state.camera;
  ctx.clearRect(0, 0, W, H);
  drawSpace(ctx, state, cam);
  if (state.screen === 'title') { drawTitle(ctx, state); return; }
  drawWorld(ctx, state, cam);
  if (state.screen === 'map') { drawMap(ctx, state); return; }
  if (state.screen === 'victory') { drawEnd(ctx, state, true); return; }
  if (state.screen === 'defeat') { drawEnd(ctx, state, false); return; }
  drawHud(ctx, state);
  if (state.upgradesOpen) drawUpgrades(ctx, state);
  if (state.toast && state.elapsed - state.toastAt < 3.5) {
    ctx.globalAlpha = Math.min(1, (3.5 - (state.elapsed - state.toastAt)) / 0.8);
    text(ctx, state.toast, W / 2, H - 88, 15, '#ffe9b0', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawSpace(ctx, state, cam) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 900);
  g.addColorStop(0, '#0a1130');
  g.addColorStop(1, '#03040a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Nebula wash, tinted by the nearest systems.
  for (const sys of state.world.systems) {
    const sx = sys.x - cam.x;
    const sy = sys.y - cam.y;
    if (sx < -500 || sx > W + 500 || sy < -500 || sy > H + 500) continue;
    const ng = ctx.createRadialGradient(sx, sy, 10, sx, sy, 420);
    ng.addColorStop(0, `hsla(${sys.hue}, 70%, 45%, 0.10)`);
    ng.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = ng;
    ctx.fillRect(sx - 420, sy - 420, 840, 840);
  }
  // Stars with a slow twinkle.
  for (const st of state.world.stars) {
    const sx = st.x - cam.x;
    const sy = st.y - cam.y;
    if (sx < 0 || sx > W || sy < 0 || sy > H) continue;
    const a = 0.35 + 0.4 * Math.abs(Math.sin(state.elapsed * 0.7 + st.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = st.warm ? '#ffd9a0' : '#cfe0ff';
    ctx.beginPath();
    ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWorld(ctx, state, cam) {
  const toX = (x) => x - cam.x;
  const toY = (y) => y - cam.y;
  const ship = state.ship;

  // Asteroids.
  ctx.fillStyle = '#6d6a63';
  for (const rock of state.world.asteroids) {
    const x = toX(rock.x);
    const y = toY(rock.y);
    if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const r = rock.r * (0.75 + 0.25 * Math.sin(i * 2.7 + rock.r));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Stars and their planets.
  for (const sys of state.world.systems) {
    const sx = toX(sys.x);
    const sy = toY(sys.y);
    if (sx < -500 || sx > W + 500 || sy < -500 || sy > H + 500) continue;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, sys.starR * 3.2);
    glow.addColorStop(0, `hsla(${sys.hue}, 95%, 65%, 0.85)`);
    glow.addColorStop(0.35, `hsla(${sys.hue}, 90%, 55%, 0.22)`);
    glow.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - sys.starR * 3.2, sy - sys.starR * 3.2, sys.starR * 6.4, sys.starR * 6.4);
    ctx.fillStyle = `hsl(${sys.hue}, 90%, 68%)`;
    ctx.beginPath();
    ctx.arc(sx, sy, sys.starR * 0.55, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, sys.name + (sys.charted ? ' ✓' : ''), sx, sy - sys.starR - 16, 13, sys.charted ? '#8fe3a0' : '#cfe3ff', 'center');
    // Orbit rings.
    ctx.strokeStyle = 'rgba(160, 190, 255, 0.10)';
    ctx.lineWidth = 1;
    for (const pl of sys.planets) {
      const pr = Math.hypot(pl.x - sys.x, pl.y - sys.y);
      ctx.beginPath();
      ctx.arc(sx, sy, pr, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const pl of sys.planets) drawPlanet(ctx, state, pl, toX, toY);
  }

  // Depots.
  for (const depot of state.world.depots) {
    const x = toX(depot.x);
    const y = toY(depot.y);
    if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
    ctx.fillStyle = '#0e1a2e';
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2;
    rr(ctx, x - 22, y - 14, 44, 28, 6);
    ctx.fill();
    ctx.stroke();
    text(ctx, '⛽', x, y + 1, 15, '#ffb347', 'center');
    text(ctx, depot.name, x, y + 30, 11, '#ffb347', 'center');
  }

  // Anomalies and relics.
  for (const an of state.world.anomalies) {
    if (an.found) continue;
    const x = toX(an.x);
    const y = toY(an.y);
    if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
    const pulse = 0.6 + 0.4 * Math.sin(state.elapsed * 3 + an.x);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#c77dff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, '?', x, y + 1, 15, '#e0aaff', 'center');
    ctx.globalAlpha = 1;
  }
  for (const relic of state.world.relics) {
    if (relic.found) continue;
    const x = toX(relic.x);
    const y = toY(relic.y);
    if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
    const pulse = 0.6 + 0.4 * Math.sin(state.elapsed * 2.4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '✦', x, y + 1, 13, '#7a5b00', 'center');
    ctx.globalAlpha = 1;
    text(ctx, 'RELIC', x, y + 24, 10, '#ffd700', 'center');
  }

  // Scan pulse.
  if (state.scanPulse) {
    const p = state.scanPulse;
    const age = state.elapsed - p.t;
    if (age < 1.1) {
      ctx.strokeStyle = `rgba(120, 220, 255, ${1 - age / 1.1})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(toX(p.x), toY(p.y), p.r + age * 260, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawShip(ctx, state, toX(ship.x), toY(ship.y));
  // Survey progress reads next to the ship, never under another planet's label.
  if (state.survey) {
    text(ctx, `SURVEYING ${state.survey.site.name.toUpperCase()} — ${Math.round(state.survey.progress * 100)}% (hold E)`, toX(ship.x), toY(ship.y) + 46, 12, '#ffe066', 'center');
  }
}

function drawPlanet(ctx, state, pl, toX, toY) {
  const x = toX(pl.x);
  const y = toY(pl.y);
  if (x < -90 || x > W + 90 || y < -90 || y > H + 90) return;
  const type = PLANET_TYPES[pl.type];
  const g = ctx.createRadialGradient(x - pl.r * 0.35, y - pl.r * 0.35, pl.r * 0.1, x, y, pl.r);
  g.addColorStop(0, type.color);
  g.addColorStop(1, type.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, pl.r, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks, deterministic per planet name.
  const h = hashCode(pl.name);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 4; i++) {
    const a = ((h >> (i * 4)) % 360) * (Math.PI / 180);
    const d = pl.r * (0.3 + ((h >> (i * 2)) % 50) / 100);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, pl.r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pl.type === 'gas') {
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, pl.r * 1.5, pl.r * 0.36, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, pl.r * 1.8, pl.r * 0.5, -0.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (pl.type === 'ice' || pl.type === 'crystal') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, pl.r * 0.92, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  text(ctx, pl.name, x, y - pl.r - 13, 12, pl.scanned ? '#9fd8ff' : '#e8f1ff', 'center');
  // Survey sites: gold diamonds, grey once surveyed.
  for (const site of pl.sites) {
    const sx = toX(site.x);
    const sy = toY(site.y);
    const near = Math.hypot(site.x - state.ship.x, site.y - state.ship.y) < 120;
    ctx.fillStyle = site.found ? '#5a6b80' : (near ? '#ffe066' : '#ffb347');
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    const s = near ? 7 : 5;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
  // Survey progress ring around the planet being surveyed.
  if (state.survey && state.survey.planet === pl) {
    const s = state.survey;
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, pl.r + 10, -Math.PI / 2, -Math.PI / 2 + s.progress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawShip(ctx, state, x, y) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(x, y);
  // Engine trail.
  if (ship.trail.length > 2) {
    ctx.strokeStyle = 'rgba(255, 170, 80, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ship.trail[0].x - state.camera.x, ship.trail[0].y - state.camera.y);
    for (const p of ship.trail) ctx.lineTo(p.x - state.camera.x, p.y - state.camera.y);
    ctx.stroke();
  }
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 10 + Math.sin(state.elapsed * 42) * 5;
    const fg = ctx.createLinearGradient(-12, 0, -12 - flick - 12, 0);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flick - 10, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a slim survey dart.
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -9);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(4, -4);
  ctx.lineTo(4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, GAME.shipName, x, y + 30, 11, '#cfe3ff', 'center');
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(4, 8, 20, 0.82)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = '#ff7a3c';
  ctx.fillRect(0, 54, W, 2);
  text(ctx, 'EMBER REACH', 16, 20, 17, '#ffd9a0', 'left', '800');
  text(ctx, `${state.systemsCharted}/12 systems`, 16, 40, 11, '#8fe3a0');
  // Fuel + hull bars.
  text(ctx, 'FUEL', 210, 18, 11, '#9fb6dd');
  bar(ctx, 250, 10, 130, 14, state.fuel / state.maxFuel, state.fuel < 25 ? '#ff5252' : '#ffb347');
  text(ctx, `${Math.round(state.fuel)}`, 386, 18, 12, '#ffe9b0');
  text(ctx, 'HULL', 420, 18, 11, '#9fb6dd');
  bar(ctx, 460, 10, 130, 14, state.hull / state.maxHull, state.hull < 30 ? '#ff5252' : '#57c8ff');
  text(ctx, `${Math.round(state.hull)}`, 596, 18, 12, '#cfe3ff');
  text(ctx, '◈ DATA', 640, 18, 12, '#9fd8ff');
  text(ctx, String(state.data), 700, 18, 14, '#ffffff', 'left', '800');
  text(ctx, '⬢ SALVAGE', 780, 18, 12, '#ffd700');
  text(ctx, String(state.salvage), 866, 18, 14, '#ffffff', 'left', '800');
  text(ctx, `DAY ${state.day}`, 940, 18, 12, '#cfe3ff');
  text(ctx, 'SITES', 1010, 18, 11, '#9fb6dd');
  text(ctx, `${state.sitesSurveyed}/42`, 1050, 18, 13, '#ffffff', 'left', '800');
  text(ctx, 'RELICS', 1130, 18, 11, '#9fb6dd');
  text(ctx, `${state.relicsFound}/3`, 1180, 18, 13, '#ffd700', 'left', '800');
  text(ctx, 'M map · U upgrades · E scan / survey · J skip drive', 210, 40, 11, '#7d93bd');

  // Right panel: discovery log + contracts.
  const px = 968;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.78)';
  rr(ctx, px, 66, 296, 300, 8);
  ctx.fill();
  text(ctx, 'DISCOVERY LOG', px + 14, 86, 12, '#ffd9a0', 'left', '800');
  ctx.fillStyle = 'rgba(255, 217, 160, 0.4)';
  ctx.fillRect(px + 14, 98, 268, 1);
  if (state.log.length === 0) {
    text(ctx, 'No discoveries yet.', px + 14, 120, 12, '#7d93bd');
    text(ctx, 'Fly to a planet and press E', px + 14, 140, 12, '#7d93bd');
    text(ctx, 'to scan it.', px + 14, 158, 12, '#7d93bd');
  } else {
    let ly = 112;
    for (const entry of state.log.slice(0, 6)) {
      text(ctx, `DAY ${entry.day}`, px + 14, ly, 10, '#8fe3a0', 'left', '700');
      const lines = wrapText(ctx, entry.text, px + 14, ly + 12, 268, 12, '#dbe8ff', 15);
      ly += 12 + lines * 15 + 10;
      if (ly > 348) break;
    }
  }
  // Contracts.
  const cy = 378;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.78)';
  rr(ctx, px, cy, 296, 168, 8);
  ctx.fill();
  text(ctx, 'CONTRACTS', px + 14, cy + 20, 12, '#ffd9a0', 'left', '800');
  ctx.fillStyle = 'rgba(255, 217, 160, 0.4)';
  ctx.fillRect(px + 14, cy + 32, 268, 1);
  let cyy = cy + 52;
  for (const c of activeContracts(state.contracts)) {
    text(ctx, `${c.done ? '✓' : '○'} ${c.title}`, px + 14, cyy, 12, c.done ? '#8fe3a0' : '#dbe8ff', 'left', '700');
    text(ctx, `${Math.min(c.progress, c.goal)}/${c.goal}`, px + 268, cyy, 12, '#9fb6dd', 'right');
    text(ctx, c.desc, px + 14, cyy + 14, 11, '#7d93bd');
    cyy += 32;
  }
  const doneCount = state.contracts.filter((c) => c.done).length;
  text(ctx, `${doneCount}/12 contracts complete`, px + 14, cy + 152, 11, '#8fe3a0');

  // Minimap, bottom-left.
  drawMinimap(ctx, state);

  // Bottom hint.
  text(ctx, 'WASD / arrows — fly   ·   E — scan planet / survey site   ·   M — galaxy map   ·   U — upgrades', W / 2, H - 18, 12, '#7d93bd', 'center');
}

function wrapText(ctx, s, x, y, maxW, size, color, lineH) {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const words = s.split(' ');
  let line = '';
  let cy = y;
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineH;
      lines++;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, cy); lines++; }
  return lines;
}

function drawMinimap(ctx, state) {
  const mx = 16;
  const my = H - 150;
  const mw = 190;
  const mh = 124;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.78)';
  rr(ctx, mx, my, mw, mh, 8);
  ctx.fill();
  text(ctx, 'THE REACH', mx + 10, my + 14, 10, '#9fb6dd', 'left', '800');
  const sx = (x) => mx + 12 + (x / GAME.worldWidth) * (mw - 24);
  const sy = (y) => my + 24 + (y / GAME.worldHeight) * (mh - 36);
  for (const sys of state.world.systems) {
    ctx.fillStyle = sys.charted ? '#8fe3a0' : `hsl(${sys.hue}, 80%, 65%)`;
    ctx.beginPath();
    ctx.arc(sx(sys.x), sy(sys.y), sys.charted ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const depot of state.world.depots) {
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(sx(depot.x) - 2, sy(depot.y) - 2, 4, 4);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(state.ship.x), sy(state.ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(sx(state.ship.x), sy(state.ship.y), 6, 0, Math.PI * 2);
  ctx.stroke();
}

function drawTitle(ctx, state) {
  // Big planet on the right, ship silhouette, and the pitch.
  const px = 980;
  const py = 300;
  const g = ctx.createRadialGradient(px - 60, py - 60, 20, px, py, 190);
  g.addColorStop(0, '#e8b06a');
  g.addColorStop(1, '#7d4a16');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(px, py, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 230, 180, 0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(px, py, 215, 46, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(px - 50, py + 30, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px + 40, py - 60, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(4, 8, 20, 0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'MAKE.FUN PRESENTS', 90, 108, 14, '#8fb6e8', 'left', '700');
  text(ctx, 'EMBER', 88, 190, 92, '#ffd9a0', 'left', '900');
  text(ctx, 'REACH', 88, 278, 92, '#ff7a3c', 'left', '900');
  text(ctx, 'Chart the Unmapped Expanse', 90, 348, 26, '#dbe8ff');
  text(ctx, '12 star systems  •  28 planets  •  42 survey sites  •  18 anomalies', 90, 396, 17, '#9fd8ff');
  text(ctx, '9 ship upgrades  •  12 contracts  •  3 lost relics  •  1 survey skiff', 90, 424, 17, '#9fd8ff');
  text(ctx, 'Fly the SSV Cinderwing. Scan planets, survey their sites, mind your fuel,', 90, 478, 15, '#cfe3ff');
  text(ctx, 'and bring the Grand Survey home before the Reach runs you dry.', 90, 502, 15, '#cfe3ff');
  const blink = 0.55 + 0.45 * Math.sin(state.elapsed * 3);
  ctx.globalAlpha = blink;
  text(ctx, '▶  PRESS ENTER TO LAUNCH', 90, 566, 20, '#ffe066', 'left', '800');
  ctx.globalAlpha = 1;
  text(ctx, 'WASD / arrows fly  ·  E scan & survey  ·  M galaxy map  ·  U upgrades  ·  J skip drive', 90, 610, 13, '#7d93bd');
  text(ctx, 'Fuel is life: every burn costs it. Depots refuel — Ember Station is free.', 90, 636, 13, '#7d93bd');
}

function drawMap(ctx, state) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.97)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'GALAXY MAP — THE REACH', 60, 52, 22, '#ffd9a0', 'left', '800');
  text(ctx, `${state.systemsCharted}/12 systems charted  ·  ${state.sitesSurveyed}/42 sites surveyed  ·  ${state.relicsFound}/3 relics found`, 60, 82, 14, '#9fd8ff');
  text(ctx, 'Press M or Esc to close', 1120, 52, 12, '#7d93bd', 'right');
  const mapX = 60;
  const mapY = 110;
  const mapW = 760;
  const mapH = 520;
  const sx = (x) => mapX + (x / GAME.worldWidth) * mapW;
  const sy = (y) => mapY + (y / GAME.worldHeight) * mapH;
  ctx.strokeStyle = 'rgba(120, 160, 255, 0.25)';
  ctx.beginPath();
  ctx.rect(mapX, mapY, mapW, mapH);
  ctx.stroke();
  for (const sys of state.world.systems) {
    ctx.fillStyle = sys.charted ? '#8fe3a0' : `hsl(${sys.hue}, 85%, 65%)`;
    ctx.beginPath();
    ctx.arc(sx(sys.x), sy(sys.y), sys.charted ? 10 : 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a1130';
    ctx.beginPath();
    ctx.arc(sx(sys.x), sy(sys.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(state.ship.x), sy(state.ship.y), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(state.ship.x), sy(state.ship.y), 11, 0, Math.PI * 2);
  ctx.stroke();
  // System list on the right.
  let ly = 130;
  for (const sys of state.world.systems) {
    const surveyed = sys.planets.reduce((n, p) => n + p.sites.filter((s) => s.found).length, 0);
    const total = sys.planets.reduce((n, p) => n + p.sites.length, 0);
    text(ctx, sys.charted ? '✓' : '○', 860, ly, 15, sys.charted ? '#8fe3a0' : '#7d93bd', 'left', '800');
    text(ctx, sys.name, 886, ly, 15, sys.charted ? '#ffffff' : '#cfe3ff', 'left', '700');
    text(ctx, `${sys.planets.length} planets · ${surveyed}/${total} sites`, 886, ly + 17, 11, '#7d93bd');
    ly += 42;
  }
}

function drawUpgrades(ctx, state) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.9)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'SHIP UPGRADES — EMBER STATION OUTFITTERS', 60, 60, 20, '#ffd9a0', 'left', '800');
  text(ctx, `Salvage: ${state.salvage}   ·   press 1–9 to buy, U or Esc to close`, 60, 90, 14, '#9fd8ff');
  let y = 130;
  UPGRADES.forEach((up, i) => {
    const owned = state.upgradesOwned.includes(up.id);
    const afford = state.salvage >= up.cost;
    ctx.fillStyle = owned ? 'rgba(60, 120, 70, 0.35)' : 'rgba(10, 18, 40, 0.8)';
    rr(ctx, 60, y, 1160, 52, 8);
    ctx.fill();
    text(ctx, `${i + 1}`, 80, y + 26, 16, owned ? '#8fe3a0' : '#ffd9a0', 'left', '800');
    text(ctx, up.name, 116, y + 18, 16, '#ffffff', 'left', '700');
    text(ctx, up.desc, 116, y + 38, 12, '#7d93bd');
    text(ctx, owned ? 'INSTALLED ✓' : `${up.cost} salvage`, 1180, y + 26, 15, owned ? '#8fe3a0' : (afford ? '#ffd700' : '#ff7070'), 'right', '700');
    y += 62;
  });
}

function drawEnd(ctx, state, won) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.94)';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  if (won) {
    text(ctx, '★  GRAND SURVEY COMPLETE  ★', cx, 150, 34, '#ffd700', 'center', '900');
    text(ctx, `Rank: ${victoryRank(state)}`, cx, 200, 20, '#8fe3a0', 'center', '700');
  } else {
    text(ctx, 'THE SURVEY ENDS HERE', cx, 150, 34, '#ff7070', 'center', '900');
    text(ctx, 'The Reach keeps its secrets — for now.', cx, 200, 18, '#cfe3ff', 'center');
  }
  const rows = [
    ['Days in the Reach', String(state.day)],
    ['Systems charted', `${state.systemsCharted} / 12`],
    ['Planets scanned', `${state.stats.scans}`],
    ['Sites surveyed', `${state.sitesSurveyed} / 42`],
    ['Anomalies found', `${state.stats.anomalies} / 18`],
    ['Relics recovered', `${state.relicsFound} / 3`],
    ['Data banked', String(state.data)],
    ['Salvage held', String(state.salvage)],
    ['Contracts done', `${state.contracts.filter((c) => c.done).length} / 12`],
  ];
  let y = 260;
  for (const [k, v] of rows) {
    text(ctx, k, cx - 190, y, 15, '#9fb6dd');
    text(ctx, v, cx + 190, y, 15, '#ffffff', 'right', '700');
    y += 32;
  }
  const blink = 0.55 + 0.45 * Math.sin(state.elapsed * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'Press R to fly again', cx, 600, 18, '#ffe066', 'center', '800');
  ctx.globalAlpha = 1;
}
