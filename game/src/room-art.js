// room-art.js — the whole room in one 1280x720 frame, drawn with canvas
// shapes: rain window, nine-lantern painting, stopped clock, leaning
// books, fern, desk drawer, safe, fuse box, chain dial and iron door.
// Overlays (keypad, dial, note, dawn) share their button rectangles
// with main.js through the exported layout helpers below.

import { DIAL_SYMBOLS, elapsedSeconds, formatClock, escapeRating } from "./state.js";
import { drawInventory, roundRect } from "./inventory.js";

export const HINT_BUTTON = { x: 1128, y: 14, w: 128, h: 38 };
export const KEYPAD_PANEL = { x: 440, y: 128, w: 400, h: 452 };
export const DIAL_PANEL = { x: 375, y: 118, w: 530, h: 472 };
export const NOTE_PANEL = { x: 415, y: 140, w: 450, h: 420 };
export const WIN_PANEL = { x: 365, y: 150, w: 550, h: 400 };
export const CRANK_BUTTON = { x: 490, y: 492, w: 300, h: 62 };
export const AGAIN_BUTTON = { x: 520, y: 452, w: 240, h: 56 };
export const CLOSE_BUTTON = { x: 1150, y: 76, w: 104, h: 40 };

export function keypadButtons() {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"];
  return keys.map((key, i) => ({
    key,
    x: KEYPAD_PANEL.x + 62 + (i % 3) * 98,
    y: KEYPAD_PANEL.y + 160 + Math.floor(i / 3) * 64,
    w: 80,
    h: 52,
  }));
}

export function dialWheels() {
  return [0, 1, 2].map((i) => ({
    wheel: i,
    cx: DIAL_PANEL.x + 105 + i * 160,
    cy: DIAL_PANEL.y + 205,
    r: 66,
  }));
}

const INK = "#f4e8c8";
const BRASS = "#e8b34b";
const PLAQUE = "rgba(12, 18, 22, 0.82)";

function plaque(g, cx, y, text, colour = "#ffd97a") {
  g.font = "bold 15px Georgia, serif";
  const w = g.measureText(text).width + 22;
  g.fillStyle = PLAQUE;
  roundRect(g, cx - w / 2, y, w, 26, 7); g.fill();
  g.strokeStyle = "rgba(232, 179, 75, 0.7)"; g.lineWidth = 1.2; g.stroke();
  g.fillStyle = colour;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, cx, y + 14);
}

function wrapText(g, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (g.measureText(trial).width > maxWidth && line) {
      g.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) g.fillText(line, x, cy);
  return cy;
}

export function drawSymbol(g, symbol, cx, cy, size, colour = BRASS) {
  g.save();
  g.strokeStyle = colour; g.fillStyle = colour; g.lineWidth = Math.max(2.5, size / 9);
  g.lineCap = "round";
  if (symbol === "moon") {
    g.beginPath(); g.arc(cx, cy, size * 0.62, Math.PI * 0.35, Math.PI * 1.65); g.stroke();
    g.beginPath(); g.arc(cx + size * 0.34, cy, size * 0.5, Math.PI * 1.5, Math.PI * 0.5, true); g.stroke();
  } else if (symbol === "wave") {
    for (const dy of [-0.32, 0.05, 0.42]) {
      g.beginPath();
      for (let t = 0; t <= 20; t++) {
        const px = cx - size * 0.75 + (t / 20) * size * 1.5;
        const py = cy + dy * size + Math.sin((t / 20) * Math.PI * 2) * size * 0.14;
        if (t === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.stroke();
    }
  } else if (symbol === "lantern") {
    g.strokeRect(cx - size * 0.42, cy - size * 0.55, size * 0.84, size * 1.1);
    g.beginPath();
    g.moveTo(cx - size * 0.2, cy - size * 0.55); g.lineTo(cx, cy - size * 0.85); g.lineTo(cx + size * 0.2, cy - size * 0.55);
    g.stroke();
    const glow = g.createRadialGradient(cx, cy, 2, cx, cy, size * 0.55);
    glow.addColorStop(0, "rgba(255, 217, 122, 0.95)");
    glow.addColorStop(1, "rgba(255, 160, 60, 0)");
    g.fillStyle = glow;
    g.beginPath(); g.arc(cx, cy, size * 0.55, 0, Math.PI * 2); g.fill();
  } else { // star
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? size * 0.72 : size * 0.3;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
  }
  g.restore();
}

function drawWallsAndFloor(g) {
  const wall = g.createLinearGradient(0, 60, 0, 600);
  wall.addColorStop(0, "#1d3038");
  wall.addColorStop(0.65, "#16242c");
  wall.addColorStop(1, "#101a20");
  g.fillStyle = wall;
  g.fillRect(0, 60, 1280, 540);
  g.strokeStyle = "rgba(120, 160, 170, 0.13)"; g.lineWidth = 2;
  for (let x = 40; x < 1280; x += 118) {
    g.strokeRect(x, 84, 96, 210);
    g.strokeRect(x, 318, 96, 210);
  }
  g.fillStyle = "#0d151a";
  g.fillRect(0, 556, 1280, 26);
  const floor = g.createLinearGradient(0, 582, 0, 720);
  floor.addColorStop(0, "#4a3220");
  floor.addColorStop(1, "#2a1c11");
  g.fillStyle = floor;
  g.fillRect(0, 582, 1280, 138);
  g.strokeStyle = "rgba(0, 0, 0, 0.45)"; g.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    g.beginPath();
    g.moveTo(90 + i * 122, 582);
    g.lineTo(-80 + i * 160, 720);
    g.stroke();
  }
  for (const y of [606, 640, 682]) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(1280, y); g.stroke();
  }
  // Worn harbour rug under the desk.
  g.fillStyle = "rgba(122, 44, 44, 0.75)";
  g.beginPath();
  g.moveTo(330, 600); g.lineTo(900, 600); g.lineTo(980, 672); g.lineTo(260, 672);
  g.closePath(); g.fill();
  g.strokeStyle = "rgba(232, 200, 122, 0.5)"; g.lineWidth = 3; g.stroke();
}

function drawWindow(g, now) {
  const { x, y, w, h } = { x: 58, y: 92, w: 196, h: 300 };
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#0b1c2c");
  sky.addColorStop(0.7, "#14304a");
  sky.addColorStop(1, "#1d4258");
  g.fillStyle = sky;
  g.fillRect(x, y, w, h);
  g.fillStyle = "#e9eef2";
  g.beginPath(); g.arc(x + 148, y + 52, 21, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#0b1c2c";
  g.beginPath(); g.arc(x + 159, y + 46, 18, 0, Math.PI * 2); g.fill();
  // Harbour lights below, smeared by rain.
  for (let i = 0; i < 9; i++) {
    const lx = x + 16 + i * 21;
    const ly = y + h - 34 - (i % 3) * 9;
    g.fillStyle = i % 2 ? "rgba(255, 196, 92, 0.9)" : "rgba(160, 220, 235, 0.85)";
    g.beginPath(); g.arc(lx, ly, 3, 0, Math.PI * 2); g.fill();
    g.fillRect(lx - 1, ly + 4, 2, 16);
  }
  // Rain streaks sliding down the glass.
  g.strokeStyle = "rgba(190, 225, 240, 0.55)"; g.lineWidth = 2; g.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const rx = x + 10 + ((i * 67) % (w - 20));
    const speed = 0.05 + (i % 5) * 0.016;
    const ry = y + ((i * 83 + now * speed) % (h - 40));
    g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 17); g.stroke();
  }
  g.strokeStyle = "#3d2c1c"; g.lineWidth = 10;
  g.strokeRect(x, y, w, h);
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h);
  g.moveTo(x, y + h / 3); g.lineTo(x + w, y + h / 3);
  g.moveTo(x, y + (2 * h) / 3); g.lineTo(x + w, y + (2 * h) / 3);
  g.stroke();
  // Iron bars: the window is not an exit.
  g.strokeStyle = "rgba(20, 26, 30, 0.9)"; g.lineWidth = 7;
  for (const bx of [x + 34, x + w - 34]) {
    g.beginPath(); g.moveTo(bx, y + 4); g.lineTo(bx, y + h - 4); g.stroke();
  }
  plaque(g, x + w / 2, y + h + 10, "RAIN WINDOW · BARRED", "#bcd6de");
}

function drawPainting(g, now) {
  const x = 330, y = 96, w = 236, h = 168;
  g.fillStyle = "#6d4c22";
  g.fillRect(x - 9, y - 9, w + 18, h + 18);
  g.fillStyle = "#8a642e";
  g.fillRect(x - 4, y - 4, w + 8, h + 8);
  const sea = g.createLinearGradient(0, y, 0, y + h);
  sea.addColorStop(0, "#0e2233");
  sea.addColorStop(1, "#050d16");
  g.fillStyle = sea;
  g.fillRect(x, y, w, h);
  // Nine lanterns, three by three. Eight burn; the ninth is dark.
  const flicker = 0.88 + Math.sin(now / 210) * 0.07 + Math.sin(now / 67) * 0.05;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const n = row * 3 + col + 1;
      const cx = x + 44 + col * 74;
      const cy = y + 36 + row * 50;
      if (n === 9) {
        drawSymbol(g, "lantern", cx, cy, 24, "#43525c");
        g.fillStyle = "#8fa5b0";
        g.font = "bold 13px Georgia, serif"; g.textAlign = "center";
        g.fillText("9th · dark", cx, cy + 34);
      } else {
        const glow = g.createRadialGradient(cx, cy, 2, cx, cy, 34 * flicker);
        glow.addColorStop(0, "rgba(255, 214, 120, 0.9)");
        glow.addColorStop(1, "rgba(255, 150, 50, 0)");
        g.fillStyle = glow;
        g.beginPath(); g.arc(cx, cy, 34 * flicker, 0, Math.PI * 2); g.fill();
        drawSymbol(g, "lantern", cx, cy, 20, "#ffd97a");
      }
    }
  }
  plaque(g, x + w / 2, y + h + 16, "“THE NINTH LANTERN” — clue in plain sight");
}

function drawClock(g) {
  const cx = 658, cy = 144, r = 52;
  g.fillStyle = "#3d2c1c";
  g.beginPath(); g.arc(cx, cy, r + 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#efe3c2";
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2a2118";
  g.font = "bold 17px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("12", cx, cy - r + 15);
  g.fillText("3", cx + r - 14, cy);
  g.fillText("6", cx, cy + r - 15);
  g.fillText("9", cx - r + 14, cy);
  // Stopped at 4:05 — the hour is the first safe digit.
  const hourA = ((4 + 5 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (5 / 60) * Math.PI * 2 - Math.PI / 2;
  g.strokeStyle = "#2a2118"; g.lineCap = "round";
  g.lineWidth = 7;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hourA) * 28, cy + Math.sin(hourA) * 28); g.stroke();
  g.lineWidth = 4.5;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(minA) * 40, cy + Math.sin(minA) * 40); g.stroke();
  g.fillStyle = "#8a2f2f";
  g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill();
  plaque(g, cx - 18, cy + r + 16, "CLOCK · 4:05", "#e8c87a");
}

function drawBooks(g) {
  const x = 736, y = 110, w = 170, h = 210;
  g.fillStyle = "#33241a";
  g.fillRect(x - 6, y - 6, w + 12, h + 12);
  const spines = ["#5d3a4a", "#2e4a5a", "#6d5a2e", "#3f5a3a", "#54382a", "#463a63", "#71563a"];
  for (let shelf = 0; shelf < 2; shelf++) {
    const sy = y + 14 + shelf * 100;
    g.fillStyle = "#241811";
    g.fillRect(x + 6, sy, w - 12, 84);
    let bx = x + 12;
    for (let i = 0; i < 6; i++) {
      const bw = 17 + ((i * 7 + shelf * 3) % 8);
      g.fillStyle = spines[(i + shelf * 3) % spines.length];
      g.fillRect(bx, sy + 12 + (i % 3) * 3, bw, 72 - (i % 3) * 3);
      g.fillStyle = "rgba(244, 232, 200, 0.75)";
      g.fillRect(bx + 3, sy + 22, bw - 6, 3);
      bx += bw + 3;
    }
    g.fillStyle = "#4a3220";
    g.fillRect(x + 2, sy + 84, w - 4, 8);
  }
  // Three leaning books on the lower shelf, stamped 1, 9, 3.
  const lean = [["1", "#7a2f2f"], ["9", "#2e5a6d"], ["3", "#6d5a2e"]];
  lean.forEach(([digit, colour], i) => {
    g.save();
    const bx = x + 104 + i * 22;
    const by = y + 196;
    g.translate(bx, by);
    g.rotate(-0.24);
    g.fillStyle = colour;
    g.fillRect(-10, -78, 20, 78);
    g.fillStyle = "#ffd97a";
    g.font = "bold 24px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(digit, 0, -48);
    g.restore();
  });
  plaque(g, x + w / 2 - 16, y + h + 14, "BOOKS · 1 9 3", "#e8c87a");
}

function drawFern(g, state, now) {
  const cx = 307, potY = 512;
  g.strokeStyle = "#2e6d46"; g.lineWidth = 5; g.lineCap = "round";
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI / 2 + (i - 5) * 0.24;
    const len = 74 + (i % 4) * 16;
    const tipX = cx + Math.cos(a) * len;
    const tipY = potY - 8 + Math.sin(a) * len + 26;
    g.beginPath();
    g.moveTo(cx, potY - 6);
    g.quadraticCurveTo(cx + Math.cos(a) * len * 0.5, potY - 8 + Math.sin(a) * len * 0.7, tipX, tipY);
    g.stroke();
    g.fillStyle = "#3d8a5a";
    g.beginPath(); g.ellipse(tipX, tipY, 9, 4.5, a, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "#9a5638";
  g.beginPath();
  g.moveTo(cx - 44, potY); g.lineTo(cx + 44, potY); g.lineTo(cx + 32, potY + 58); g.lineTo(cx - 32, potY + 58);
  g.closePath(); g.fill();
  g.fillStyle = "#b06a44";
  g.fillRect(cx - 48, potY - 10, 96, 16);
  g.fillStyle = "#3a2a1c";
  g.beginPath(); g.ellipse(cx, potY - 9, 42, 7, 0, 0, Math.PI * 2); g.fill();
  if (!state.found.brassKey) {
    // A shy glint in the soil: hidden, but in plain sight.
    const tw = 0.55 + Math.sin(now / 300) * 0.45;
    g.fillStyle = `rgba(255, 217, 122, ${tw})`;
    const gx = cx + 24, gy = potY - 12;
    g.beginPath();
    g.moveTo(gx, gy - 9); g.lineTo(gx + 3, gy - 3); g.lineTo(gx + 9, gy); g.lineTo(gx + 3, gy + 3);
    g.lineTo(gx, gy + 9); g.lineTo(gx - 3, gy + 3); g.lineTo(gx - 9, gy); g.lineTo(gx - 3, gy - 3);
    g.closePath(); g.fill();
  }
  plaque(g, cx, potY + 66, "FERN", "#a8d8b8");
}

function drawPadlock(g, cx, cy, size, bodyColour, open) {
  g.strokeStyle = "#c7d2d9"; g.lineWidth = size * 0.16; g.lineCap = "round";
  g.beginPath();
  if (open) g.arc(cx - size * 0.1, cy - size * 0.34, size * 0.34, Math.PI * 0.95, Math.PI * 2.15);
  else g.arc(cx, cy - size * 0.3, size * 0.34, Math.PI, 0);
  g.stroke();
  g.fillStyle = bodyColour;
  roundRect(g, cx - size * 0.52, cy - size * 0.3, size * 1.04, size * 0.92, size * 0.16);
  g.fill();
  g.strokeStyle = "rgba(0, 0, 0, 0.4)"; g.lineWidth = 2; g.stroke();
  g.fillStyle = "#14181c";
  g.beginPath(); g.arc(cx, cy + size * 0.08, size * 0.13, 0, Math.PI * 2); g.fill();
  g.fillRect(cx - size * 0.05, cy + size * 0.08, size * 0.1, size * 0.3);
}

function drawDesk(g, state) {
  const x = 384, y = 418, w = 262, h = 152;
  g.fillStyle = "#4a3220";
  g.fillRect(x - 8, y - 14, w + 16, 20);
  g.fillStyle = "#5d4028";
  g.fillRect(x, y + 6, w, h - 6);
  g.strokeStyle = "rgba(0, 0, 0, 0.4)"; g.lineWidth = 2;
  g.strokeRect(x + 14, y + 20, w - 28, 52);
  // The drawer itself, LOCK 1.
  const dx = 400, dy = 430, dw = 230, dh = 120;
  if (state.flags.drawerOpen) {
    g.fillStyle = "#241811";
    g.fillRect(dx, dy + 42, dw, dh - 42);
    g.fillStyle = "#6d4c2e";
    g.fillRect(dx - 6, dy + 66, dw + 12, 54);
    g.fillStyle = "#efe3c2";
    g.fillRect(dx + 30, dy + 74, 74, 34);
    g.fillStyle = "#3d2c1c";
    g.font = "11px Georgia, serif"; g.textAlign = "center";
    g.fillText("ferry times", dx + 67, dy + 94);
  } else {
    g.fillStyle = "#6d4c2e";
    g.fillRect(dx, dy + 42, dw, dh - 42);
    g.strokeStyle = "#3d2c1c"; g.lineWidth = 3;
    g.strokeRect(dx + 10, dy + 52, dw - 20, dh - 62);
    g.fillStyle = "#2a2118";
    g.beginPath(); g.arc(dx + dw / 2, dy + 66, 7, 0, Math.PI * 2); g.fill();
    drawPadlock(g, dx + dw / 2, dy + 104, 34, "#c9973f", false);
  }
  // Candle, papers and ink on the desktop.
  g.fillStyle = "#efe3c2";
  g.fillRect(x + 26, y - 34, 58, 22);
  g.fillRect(x + 180, y - 30, 44, 18);
  g.fillStyle = "#e8e0cc";
  g.fillRect(x + 118, y - 44, 12, 32);
  const flame = g.createRadialGradient(x + 124, y - 56, 2, x + 124, y - 56, 30);
  flame.addColorStop(0, "rgba(255, 220, 140, 0.95)");
  flame.addColorStop(1, "rgba(255, 150, 50, 0)");
  g.fillStyle = flame;
  g.beginPath(); g.arc(x + 124, y - 56, 30, 0, Math.PI * 2); g.fill();
  plaque(g, dx + dw / 2, dy + dh + 8, state.flags.drawerOpen ? "LOCK 1 · DRAWER OPEN" : "LOCK 1 · DESK DRAWER");
}

function drawSafe(g, state) {
  const x = 668, y = 404, w = 176, h = 176;
  g.fillStyle = "#232d33";
  roundRect(g, x, y, w, h, 14); g.fill();
  g.strokeStyle = "#4a5a63"; g.lineWidth = 4; g.stroke();
  if (state.flags.safeOpen) {
    g.fillStyle = "#0c1216";
    roundRect(g, x + 14, y + 14, w - 28, h - 28, 10); g.fill();
    const glow = g.createRadialGradient(x + w / 2, y + h / 2, 6, x + w / 2, y + h / 2, 84);
    glow.addColorStop(0, "rgba(255, 214, 120, 0.5)");
    glow.addColorStop(1, "rgba(255, 214, 120, 0)");
    g.fillStyle = glow;
    g.fillRect(x + 14, y + 14, w - 28, h - 28);
    g.fillStyle = "#39464e";
    roundRect(g, x + w - 42, y + 10, 46, h - 20, 8); g.fill();
    g.strokeStyle = "#5a6a73"; g.lineWidth = 3; g.stroke();
  } else {
    g.fillStyle = "#2e3a41";
    roundRect(g, x + 14, y + 14, w - 28, h - 28, 10); g.fill();
    g.strokeStyle = "#54656f"; g.lineWidth = 3; g.stroke();
    // Keypad: a 3x4 grid of brass-rimmed keys on the safe door.
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const kx = x + 38 + c * 36;
        const ky = y + 34 + r * 30;
        g.fillStyle = "#141c21";
        roundRect(g, kx, ky, 28, 22, 5); g.fill();
        g.strokeStyle = "rgba(232, 179, 75, 0.8)"; g.lineWidth = 1.6; g.stroke();
        g.fillStyle = "#ffd97a";
        g.font = "bold 13px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
        const label = r === 3 ? ["C", "0", "⌫"][c] : String(r * 3 + c + 1);
        g.fillText(label, kx + 14, ky + 12);
      }
    }
    g.fillStyle = "#0c1216";
    roundRect(g, x + 34, y + h - 34, w - 68, 20, 5); g.fill();
    g.fillStyle = "#7fe0a8";
    g.font = "bold 14px monospace"; g.textAlign = "center";
    g.fillText("• • • •", x + w / 2, y + h - 23);
  }
  plaque(g, x + w / 2, y + h + 8, state.flags.safeOpen ? "LOCK 2 · SAFE OPEN" : "LOCK 2 · SAFE KEYPAD");
}

function drawFuseBoxAndDial(g, state) {
  const f = state.flags;
  // Fuse box.
  g.fillStyle = "#2c3438";
  roundRect(g, 884, 300, 86, 110, 8); g.fill();
  g.strokeStyle = "#5a6a73"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#141c21";
  roundRect(g, 898, 330, 58, 34, 6); g.fill();
  if (f.fuseIn) {
    g.fillStyle = "#bfe6ef";
    g.fillRect(906, 340, 42, 14);
    g.strokeStyle = "#ffd97a"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(910, 347); g.lineTo(922, 342); g.lineTo(934, 352); g.lineTo(944, 347); g.stroke();
    const glow = g.createRadialGradient(927, 347, 2, 927, 347, 44);
    glow.addColorStop(0, "rgba(160, 230, 255, 0.55)");
    glow.addColorStop(1, "rgba(160, 230, 255, 0)");
    g.fillStyle = glow;
    g.beginPath(); g.arc(927, 347, 44, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = "#54656f";
    g.font = "bold 20px Georgia, serif"; g.textAlign = "center";
    g.fillText("∅", 927, 356);
  }
  plaque(g, 927, 372, f.fuseIn ? "FUSE IN" : "FUSE BOX", "#bcd6de");
  // Chain dial plate with three small wheels and the crank socket.
  g.fillStyle = "#33261a";
  roundRect(g, 884, 430, 96, 130, 10); g.fill();
  g.strokeStyle = "#b98a3e"; g.lineWidth = 3; g.stroke();
  state.dial.forEach((v, i) => {
    const cx = 908 + i * 24;
    g.fillStyle = f.fuseIn ? "#1d2a30" : "#14181c";
    g.beginPath(); g.arc(cx, 468, 13, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#b98a3e"; g.lineWidth = 2; g.stroke();
    drawSymbol(g, DIAL_SYMBOLS[v], cx, 468, 9, f.fuseIn ? "#ffd97a" : "#5a6a73");
  });
  // Crank socket, and the handle once fitted.
  g.fillStyle = "#14181c";
  g.fillRect(920, 502, 15, 15);
  g.strokeStyle = "#b98a3e"; g.lineWidth = 2; g.strokeRect(920, 502, 15, 15);
  if (f.crankOn) {
    g.strokeStyle = "#c98a4b"; g.lineWidth = 7; g.lineCap = "round";
    g.beginPath();
    g.moveTo(927, 509); g.lineTo(927, 538); g.lineTo(956, 538);
    g.stroke();
    g.fillStyle = "#8a5a2b";
    g.beginPath(); g.arc(956, 538, 8, 0, Math.PI * 2); g.fill();
  }
  plaque(g, 924, 566, f.chainDropped ? "LOCK 3 · DOWN" : "LOCK 3 · DIAL");
}

function drawDoor(g, state) {
  const x = 1010, y = 110, w = 200, h = 470;
  const f = state.flags;
  g.fillStyle = "#3d2c1c";
  g.fillRect(x - 10, y - 10, w + 20, h + 10);
  if (f.escaped) {
    const dawn = g.createLinearGradient(0, y, 0, y + h);
    dawn.addColorStop(0, "#f7c873");
    dawn.addColorStop(0.55, "#f2a65e");
    dawn.addColorStop(1, "#7fb2c9");
    g.fillStyle = dawn;
    g.fillRect(x, y, w, h);
    g.fillStyle = "#fff3d0";
    g.beginPath(); g.arc(x + w / 2, y + 150, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(38, 64, 84, 0.85)";
    g.beginPath();
    g.moveTo(x, y + h - 90);
    g.quadraticCurveTo(x + w / 2, y + h - 150, x + w, y + h - 80);
    g.lineTo(x + w, y + h); g.lineTo(x, y + h);
    g.closePath(); g.fill();
    // The iron door swung inward, against the wall.
    g.fillStyle = "#232d33";
    g.fillRect(x - 34, y + 6, 36, h - 12);
  } else {
    const iron = g.createLinearGradient(x, 0, x + w, 0);
    iron.addColorStop(0, "#2b363d");
    iron.addColorStop(0.5, "#39464e");
    iron.addColorStop(1, "#232d33");
    g.fillStyle = iron;
    g.fillRect(x, y, w, h);
    g.strokeStyle = "rgba(0, 0, 0, 0.5)"; g.lineWidth = 3;
    g.strokeRect(x + 16, y + 18, w - 32, 180);
    g.strokeRect(x + 16, y + 226, w - 32, 210);
    g.fillStyle = "#141c21";
    for (let i = 0; i < 6; i++) {
      g.beginPath(); g.arc(x + 12, y + 30 + i * 82, 5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + w - 12, y + 30 + i * 82, 5, 0, Math.PI * 2); g.fill();
    }
    // Ring handle.
    g.strokeStyle = "#c9973f"; g.lineWidth = 6;
    g.beginPath(); g.arc(x + 42, y + 248, 20, 0, Math.PI * 2); g.stroke();
    if (!f.chainDropped) {
      // The chain, wound diagonally through the dial plate's reach.
      g.strokeStyle = "#9fb2bc"; g.lineWidth = 5;
      for (let i = 0; i < 13; i++) {
        const t = i / 12;
        const cx = x + 8 + t * (w - 16);
        const cy = y + 196 + Math.sin(t * Math.PI) * 46 + t * 60;
        g.save();
        g.translate(cx, cy);
        g.rotate(0.5 + (i % 2) * 0.9);
        g.beginPath(); g.ellipse(0, 0, 11, 6.5, 0, 0, Math.PI * 2); g.stroke();
        g.restore();
      }
    } else {
      g.strokeStyle = "#9fb2bc"; g.lineWidth = 5;
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.ellipse(x + 30 + i * 19, y + h - 14 - (i % 2) * 7, 11, 6.5, i * 0.4, 0, Math.PI * 2);
        g.stroke();
      }
    }
    drawPadlock(g, x + w / 2, y + 292, 44, "#b9c9d2", f.padlockOpen);
  }
  plaque(g, x + w / 2, y + h + 8, f.escaped ? "OPEN · DAWN" : "IRON DOOR · CHAINED", f.escaped ? "#ffe9b0" : "#ffd97a");
}

function drawLanternAndDust(g, now) {
  const cx = 288, cy = 96;
  g.strokeStyle = "#14181c"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(cx, 60); g.lineTo(cx, cy - 26); g.stroke();
  const flicker = 0.9 + Math.sin(now / 180) * 0.06 + Math.sin(now / 53) * 0.04;
  const glow = g.createRadialGradient(cx, cy, 4, cx, cy, 210 * flicker);
  glow.addColorStop(0, "rgba(255, 205, 110, 0.34)");
  glow.addColorStop(1, "rgba(255, 160, 60, 0)");
  g.fillStyle = glow;
  g.beginPath(); g.arc(cx, cy, 210 * flicker, 0, Math.PI * 2); g.fill();
  drawSymbol(g, "lantern", cx, cy, 30, "#ffd97a");
  // Dust motes drifting in the lantern light.
  g.fillStyle = "rgba(255, 232, 180, 0.5)";
  for (let i = 0; i < 22; i++) {
    const dx = 120 + ((i * 173 + now * 0.008 * (1 + (i % 3))) % 1040);
    const dy = 110 + ((i * 97 + Math.sin(now / 900 + i) * 14) % 420);
    g.beginPath(); g.arc(dx, dy, 1.6, 0, Math.PI * 2); g.fill();
  }
}

function drawHud(g, state, now) {
  g.fillStyle = "rgba(8, 13, 17, 0.92)";
  g.fillRect(0, 0, 1280, 60);
  g.strokeStyle = "rgba(185, 138, 62, 0.6)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 60); g.lineTo(1280, 60); g.stroke();
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillStyle = "#ffd97a";
  g.font = "bold 27px Georgia, serif";
  g.fillText("THE NINTH LANTERN", 22, 31);
  g.fillStyle = "#bcd6de";
  g.font = "italic 16px Georgia, serif";
  g.fillText("a one-room escape", 352, 33);
  // Objective tracker, centre.
  g.fillStyle = "rgba(255, 255, 255, 0.06)";
  roundRect(g, 492, 12, 404, 38, 9); g.fill();
  g.strokeStyle = "rgba(185, 138, 62, 0.55)"; g.lineWidth = 1.4; g.stroke();
  g.fillStyle = INK;
  g.font = "bold 16.5px Georgia, serif";
  g.textAlign = "center";
  g.fillText(`◎ ${state.objective}`, 694, 32);
  // Timer and moves.
  g.fillStyle = INK;
  g.font = "bold 19px Georgia, serif";
  g.textAlign = "right";
  g.fillText(`⏱ ${formatClock(elapsedSeconds(state, now))}`, 1032, 32);
  g.font = "16px Georgia, serif";
  g.fillStyle = "#bcd6de";
  g.fillText(`${state.moves} moves`, 1114, 32);
  // Hint button, with its cooldown shown honestly.
  const ready = now >= state.hintReadyAt;
  g.fillStyle = ready ? "rgba(232, 179, 75, 0.22)" : "rgba(255, 255, 255, 0.05)";
  roundRect(g, HINT_BUTTON.x, HINT_BUTTON.y, HINT_BUTTON.w, HINT_BUTTON.h, 9); g.fill();
  g.strokeStyle = ready ? "#e8b34b" : "rgba(185, 138, 62, 0.4)"; g.lineWidth = 2; g.stroke();
  g.fillStyle = ready ? "#ffd97a" : "#8fa5b0";
  g.font = "bold 17px Georgia, serif";
  g.textAlign = "center";
  g.fillText(ready ? "💡 HINT (H)" : `HINT ${Math.ceil((state.hintReadyAt - now) / 1000)}s`, HINT_BUTTON.x + HINT_BUTTON.w / 2, HINT_BUTTON.y + HINT_BUTTON.h / 2 + 1);
}

function drawExamine(g, state) {
  const x = 20, y = 594, w = 284, h = 112;
  g.fillStyle = "rgba(10, 16, 20, 0.9)";
  roundRect(g, x, y, w, h, 11); g.fill();
  g.strokeStyle = "rgba(185, 138, 62, 0.65)"; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = "#e8c87a";
  g.font = "bold 12.5px Georgia, serif";
  g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.fillText("EXAMINE", x + 14, y + 22);
  g.fillStyle = INK;
  g.font = "15px Georgia, serif";
  wrapText(g, state.examine, x + 14, y + 42, w - 28, 18);
  // Controls, bottom right, out of the room's way.
  g.fillStyle = "rgba(188, 214, 222, 0.85)";
  g.font = "13.5px Georgia, serif";
  g.textAlign = "right";
  g.fillText("Click objects · click an item to hold it", 1260, 640);
  g.fillText("Tab + Enter · H hint · Esc close", 1260, 662);
  if (state.selected) {
    g.fillStyle = "#ffd97a";
    g.font = "bold 14.5px Georgia, serif";
    g.fillText(`In hand: ${state.selected.replace(/([A-Z])/g, " $1").toLowerCase()}`, 1260, 690);
  }
}

function drawHover(g, state, hotspots) {
  const id = state.hover || (state.focusIndex >= 0 ? hotspots[state.focusIndex]?.id : null);
  if (!id || state.overlay) return;
  const h = hotspots.find((s) => s.id === id);
  if (!h) return;
  g.strokeStyle = "rgba(255, 217, 122, 0.9)"; g.lineWidth = 2.5;
  g.setLineDash([8, 6]);
  roundRect(g, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 10); g.stroke();
  g.setLineDash([]);
  plaque(g, h.x + h.w / 2, Math.max(66, h.y - 36), h.label);
}

function dimRoom(g) {
  g.fillStyle = "rgba(4, 8, 11, 0.62)";
  g.fillRect(0, 60, 1280, 660);
}

function panelShell(g, panel, title, subtitle) {
  g.fillStyle = "#18242c";
  roundRect(g, panel.x, panel.y, panel.w, panel.h, 16); g.fill();
  g.strokeStyle = "#b98a3e"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#ffd97a";
  g.font = "bold 27px Georgia, serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(title, panel.x + panel.w / 2, panel.y + 40);
  g.fillStyle = "#bcd6de";
  g.font = "italic 16.5px Georgia, serif";
  g.fillText(subtitle, panel.x + panel.w / 2, panel.y + 72);
  // Close button.
  g.fillStyle = "rgba(255, 255, 255, 0.07)";
  roundRect(g, CLOSE_BUTTON.x, CLOSE_BUTTON.y, CLOSE_BUTTON.w, CLOSE_BUTTON.h, 9); g.fill();
  g.strokeStyle = "rgba(185, 138, 62, 0.7)"; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = INK;
  g.font = "bold 16px Georgia, serif";
  g.fillText("✕ Close", CLOSE_BUTTON.x + CLOSE_BUTTON.w / 2, CLOSE_BUTTON.y + CLOSE_BUTTON.h / 2 + 1);
}

function drawKeypadOverlay(g, state, now) {
  dimRoom(g);
  panelShell(g, KEYPAD_PANEL, "LOCK 2 · SAFE KEYPAD", "Four digits. The room already told you.");
  const shake = now < state.keypadShakeUntil ? Math.sin(now / 28) * 7 : 0;
  const dx = KEYPAD_PANEL.x + 70 + shake;
  g.fillStyle = "#0c1216";
  roundRect(g, dx, KEYPAD_PANEL.y + 96, 260, 54, 9); g.fill();
  g.strokeStyle = now < state.keypadShakeUntil ? "#e05a4b" : "#3f7a5a"; g.lineWidth = 2.5; g.stroke();
  g.font = "bold 34px monospace";
  g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 0; i < 4; i++) {
    g.fillStyle = state.keypadEntry[i] ? "#7fe0a8" : "rgba(127, 224, 168, 0.3)";
    g.fillText(state.keypadEntry[i] || "•", dx + 42 + i * 60, KEYPAD_PANEL.y + 124);
  }
  for (const b of keypadButtons()) {
    g.fillStyle = "rgba(255, 255, 255, 0.06)";
    roundRect(g, b.x, b.y, b.w, b.h, 10); g.fill();
    g.strokeStyle = "rgba(232, 179, 75, 0.75)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#ffd97a";
    g.font = "bold 24px Georgia, serif";
    const label = b.key === "clear" ? "C" : b.key === "back" ? "⌫" : b.key;
    g.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  g.fillStyle = "#bcd6de";
  g.font = "italic 16px Georgia, serif";
  g.fillText("“First the stopped hour, then the leaning books.”", KEYPAD_PANEL.x + KEYPAD_PANEL.w / 2, KEYPAD_PANEL.y + KEYPAD_PANEL.h - 24);
}

function drawDialOverlay(g, state) {
  dimRoom(g);
  panelShell(g, DIAL_PANEL, "LOCK 3 · CHAIN DIAL", "Click a wheel to turn it. Then the crank.");
  for (const { wheel, cx, cy, r } of dialWheels()) {
    const symbol = DIAL_SYMBOLS[state.dial[wheel]];
    g.fillStyle = "#101a20";
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#b98a3e"; g.lineWidth = 4; g.stroke();
    g.strokeStyle = "rgba(185, 138, 62, 0.4)"; g.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
      g.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
      g.stroke();
    }
    drawSymbol(g, symbol, cx, cy - 8, 40, "#ffd97a");
    g.fillStyle = INK;
    g.font = "bold 19px Georgia, serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(symbol.toUpperCase(), cx, cy + r - 20);
    g.fillStyle = "#bcd6de";
    g.font = "15px Georgia, serif";
    g.fillText(["first", "second", "third"][wheel], cx, cy + r + 18);
  }
  g.fillStyle = "#e8c87a";
  g.font = "italic 18px Georgia, serif";
  g.textAlign = "center";
  g.fillText("The note: “Moon drinks, wave carries, lantern wakes.”", DIAL_PANEL.x + DIAL_PANEL.w / 2, DIAL_PANEL.y + 352);
  const f = state.flags;
  g.fillStyle = f.crankOn ? "rgba(232, 179, 75, 0.3)" : "rgba(255, 255, 255, 0.07)";
  roundRect(g, CRANK_BUTTON.x, CRANK_BUTTON.y, CRANK_BUTTON.w, CRANK_BUTTON.h, 12); g.fill();
  g.strokeStyle = "#e8b34b"; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = "#ffd97a";
  g.font = "bold 23px Georgia, serif";
  g.fillText(f.crankOn ? "⟳  TURN THE CRANK" : "FIT THE CRANK HANDLE", CRANK_BUTTON.x + CRANK_BUTTON.w / 2, CRANK_BUTTON.y + CRANK_BUTTON.h / 2 + 1);
  g.fillStyle = "#bcd6de";
  g.font = "15px Georgia, serif";
  const status = [
    f.fuseIn ? "fuse in ✓" : "no fuse",
    f.padlockOpen ? "padlock open ✓" : "padlock shut",
    f.crankOn ? "crank fitted ✓" : "crank not fitted",
  ].join("   ·   ");
  g.fillText(status, DIAL_PANEL.x + DIAL_PANEL.w / 2, CRANK_BUTTON.y + CRANK_BUTTON.h + 26);
}

function drawNoteOverlay(g) {
  dimRoom(g);
  const p = NOTE_PANEL;
  g.fillStyle = "#efe3c2";
  roundRect(g, p.x, p.y, p.w, p.h, 8); g.fill();
  g.strokeStyle = "#a68a54"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#3a2e1c";
  g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.font = "bold 24px Georgia, serif";
  g.fillText("The keeper's note", p.x + 38, p.y + 58);
  g.font = "italic 19.5px Georgia, serif";
  const lines = [
    "If the chain has you, read the room,",
    "not the lock.",
    "",
    "The safe takes four numbers:",
    "first the hour the clock stopped,",
    "then the leaning books, left to right.",
    "",
    "Wake the dial with glass and silver,",
    "fit the crank, and set the wheels:",
    "moon drinks, wave carries,",
    "lantern wakes.",
    "",
    "— E. Vane, keeper",
  ];
  lines.forEach((line, i) => g.fillText(line, p.x + 38, p.y + 104 + i * 27));
  g.fillStyle = "rgba(255, 255, 255, 0.07)";
  roundRect(g, CLOSE_BUTTON.x, CLOSE_BUTTON.y, CLOSE_BUTTON.w, CLOSE_BUTTON.h, 9); g.fill();
  g.strokeStyle = "rgba(185, 138, 62, 0.7)"; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = INK;
  g.font = "bold 16px Georgia, serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("✕ Close", CLOSE_BUTTON.x + CLOSE_BUTTON.w / 2, CLOSE_BUTTON.y + CLOSE_BUTTON.h / 2 + 1);
}

function drawWinOverlay(g, state, now) {
  const p = WIN_PANEL;
  const dawn = g.createLinearGradient(0, p.y, 0, p.y + p.h);
  dawn.addColorStop(0, "rgba(247, 200, 115, 0.96)");
  dawn.addColorStop(1, "rgba(242, 166, 94, 0.96)");
  g.fillStyle = dawn;
  roundRect(g, p.x, p.y, p.w, p.h, 18); g.fill();
  g.strokeStyle = "#fff3d0"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#fff8e2";
  g.beginPath(); g.arc(p.x + p.w / 2, p.y + 86, 40, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#4a2e14";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 46px Georgia, serif";
  g.fillText("YOU ESCAPED", p.x + p.w / 2, p.y + 168);
  g.font = "italic 20px Georgia, serif";
  g.fillText("The ninth lantern burns again — for the next lodger.", p.x + p.w / 2, p.y + 206);
  g.font = "bold 22px Georgia, serif";
  const stats = `Time ${formatClock(elapsedSeconds(state, now))}   ·   ${state.moves} moves   ·   ${state.hintsUsed} hint${state.hintsUsed === 1 ? "" : "s"}`;
  g.fillText(stats, p.x + p.w / 2, p.y + 252);
  g.font = "bold 25px Georgia, serif";
  g.fillText(`★ ${escapeRating(state, now)} ★`, p.x + p.w / 2, p.y + 292);
  g.fillStyle = "rgba(74, 46, 20, 0.9)";
  roundRect(g, AGAIN_BUTTON.x, AGAIN_BUTTON.y, AGAIN_BUTTON.w, AGAIN_BUTTON.h, 12); g.fill();
  g.fillStyle = "#ffe9b0";
  g.font = "bold 21px Georgia, serif";
  g.fillText("↻  PLAY AGAIN", AGAIN_BUTTON.x + AGAIN_BUTTON.w / 2, AGAIN_BUTTON.y + AGAIN_BUTTON.h / 2 + 1);
}

// One frame: room first, then HUD, inventory, examine, hover, overlay.
export function drawScene(g, state, now, hotspots) {
  drawWallsAndFloor(g);
  drawWindow(g, now);
  drawPainting(g, now);
  drawClock(g);
  drawBooks(g);
  drawFern(g, state, now);
  drawDesk(g, state);
  drawSafe(g, state);
  drawFuseBoxAndDial(g, state);
  drawDoor(g, state);
  drawLanternAndDust(g, now);
  drawHud(g, state, now);
  drawInventory(g, state);
  drawExamine(g, state);
  drawHover(g, state, hotspots);
  if (state.overlay === "keypad") drawKeypadOverlay(g, state, now);
  else if (state.overlay === "dial") drawDialOverlay(g, state);
  else if (state.overlay === "note") drawNoteOverlay(g);
  else if (state.overlay === "win") drawWinOverlay(g, state, now);
}
