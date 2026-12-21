// main.js — wiring: canvas, pointer, keyboard and the render loop.
// The room art draws, puzzles.js decides, state.js remembers.

import { freshState, refreshObjective } from "./state.js";
import { HOTSPOTS, hotspotAt, activateHotspot, pressKeypad, turnDialWheel, turnCrank, requestHint } from "./puzzles.js";
import { ITEMS, itemAt } from "./inventory.js";
import {
  drawScene, HINT_BUTTON, CLOSE_BUTTON, CRANK_BUTTON, AGAIN_BUTTON,
  keypadButtons, dialWheels,
} from "./room-art.js";
import { applyScenePreset } from "./shots.js";
import { sfx } from "./audio.js";

const canvas = document.getElementById("room");
const g = canvas.getContext("2d");
let state = freshState();

const scene = new URLSearchParams(location.search).get("scene");
if (scene) applyScenePreset(state, scene, Date.now());
refreshObjective(state);

function toFrame(event) {
  const rect = canvas.getBoundingClientRect();
  const source = event.touches ? event.touches[0] : event;
  return {
    x: ((source.clientX - rect.left) / rect.width) * 1280,
    y: ((source.clientY - rect.top) / rect.height) * 720,
  };
}

function inside(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function pickUpItem(item) {
  if (item.id === "note") {
    state.overlay = "note";
    state.selected = "note";
    sfx.examine();
    return;
  }
  state.selected = state.selected === item.id ? null : item.id;
  state.examine = state.selected
    ? `${item.name} in hand. ${item.hint}. Click where it belongs.`
    : `${item.name} back in the tray.`;
  sfx.click();
}

function handleOverlayClick(px, py) {
  if (state.overlay === "win") {
    if (inside(px, py, AGAIN_BUTTON)) {
      state = freshState();
      refreshObjective(state);
      sfx.click();
    }
    return true;
  }
  if (inside(px, py, CLOSE_BUTTON)) {
    state.overlay = null;
    sfx.click();
    return true;
  }
  if (state.overlay === "keypad") {
    for (const b of keypadButtons()) {
      if (inside(px, py, b)) {
        pressKeypad(state, b.key);
        return true;
      }
    }
    return true; // clicks outside the panel do nothing, on purpose
  }
  if (state.overlay === "dial") {
    for (const w of dialWheels()) {
      if (Math.hypot(px - w.cx, py - w.cy) <= w.r) {
        turnDialWheel(state, w.wheel);
        return true;
      }
    }
    if (inside(px, py, CRANK_BUTTON)) {
      turnCrank(state);
      return true;
    }
    return true;
  }
  return true; // note overlay: only Close (handled above)
}

function handleClick(px, py) {
  if (inside(px, py, HINT_BUTTON) && state.overlay !== "win") {
    requestHint(state, Date.now());
    return;
  }
  if (state.overlay) {
    handleOverlayClick(px, py);
    return;
  }
  const item = itemAt(state, px, py);
  if (item) {
    pickUpItem(item);
    return;
  }
  const spot = hotspotAt(px, py);
  if (spot) activateHotspot(state, spot.id);
}

canvas.addEventListener("pointerdown", (event) => {
  canvas.focus();
  const { x, y } = toFrame(event);
  handleClick(x, y);
});

canvas.addEventListener("pointermove", (event) => {
  const { x, y } = toFrame(event);
  const spot = state.overlay ? null : hotspotAt(x, y);
  state.hover = spot ? spot.id : null;
  canvas.style.cursor = spot || itemAt(state, x, y) || inside(x, y, HINT_BUTTON) ? "pointer" : "default";
});

canvas.addEventListener("keydown", (event) => {
  const key = event.key;
  if (key === "Escape" && state.overlay && state.overlay !== "win") {
    state.overlay = null;
    sfx.click();
    return;
  }
  if ((key === "h" || key === "H") && state.overlay !== "win") {
    requestHint(state, Date.now());
    return;
  }
  if (state.overlay === "keypad") {
    if (/^[0-9]$/.test(key)) pressKeypad(state, key);
    else if (key === "Backspace") pressKeypad(state, "back");
    else if (key === "Delete") pressKeypad(state, "clear");
    return;
  }
  if (state.overlay === "dial") {
    if (key === "1" || key === "2" || key === "3") turnDialWheel(state, Number(key) - 1);
    else if (key === "Enter" || key === " ") turnCrank(state);
    return;
  }
  if (state.overlay) return;
  if (key === "Tab") {
    event.preventDefault();
    const step = event.shiftKey ? -1 : 1;
    state.focusIndex = (state.focusIndex + step + HOTSPOTS.length) % HOTSPOTS.length;
    const spot = HOTSPOTS[state.focusIndex];
    state.examine = `${spot.label}. Press Enter to look closer.`;
    sfx.click();
  } else if ((key === "Enter" || key === " ") && state.focusIndex >= 0) {
    event.preventDefault();
    activateHotspot(state, HOTSPOTS[state.focusIndex].id);
  } else if (/^[1-5]$/.test(key)) {
    const item = ITEMS[Number(key) - 1];
    if (state.found[item.id]) pickUpItem(item);
  }
});

function frame() {
  // Date.now(), not the rAF timestamp: state timestamps (timer, hint
  // cooldown, keypad shake) are epoch milliseconds, and the rain and
  // lantern flicker only need a steadily increasing clock.
  drawScene(g, state, Date.now(), HOTSPOTS);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
