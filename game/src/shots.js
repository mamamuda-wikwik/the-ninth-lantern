// shots.js — screenshot presets (?scene=cover|keypad|dial|escaped).
// Each preset is the real game with a real state set up mid-solve,
// rendered by the same code a player sees. No editing, no mock-ups.

import { refreshObjective } from "./state.js";

function midSolve(state, now) {
  state.startedAt = now - 134000;
  state.moves = 9;
  state.found.brassKey = true;
  state.found.crank = true;
  state.found.note = true;
  state.flags.drawerOpen = true;
  state.selected = "note";
  state.examine = "The painting hid the brass key in the fern. LOCK 1 gave up the crank and the keeper's note.";
  refreshObjective(state);
}

export function applyScenePreset(state, scene, now) {
  if (scene === "cover") {
    midSolve(state, now);
  } else if (scene === "keypad") {
    midSolve(state, now);
    state.moves = 14;
    state.overlay = "keypad";
    state.keypadEntry = "41";
    state.selected = null;
    state.examine = "The clock stopped at 4. The leaning books read 1, 9, 3. The note says hour first — so the safe code is already in plain sight.";
    refreshObjective(state);
  } else if (scene === "dial") {
    midSolve(state, now);
    state.moves = 21;
    state.found.silverKey = true;
    state.found.fuse = true;
    state.flags.safeOpen = true;
    state.flags.fuseIn = true;
    state.flags.crankOn = true;
    state.flags.padlockOpen = true;
    state.dial = [1, 2, 0]; // moon, wave, star — one wheel from freedom
    state.overlay = "dial";
    state.selected = null;
    state.examine = "Fuse in, padlock open, crank fitted. Moon and wave are set; the third wheel still shows a star. Lantern wakes.";
    refreshObjective(state);
  } else if (scene === "escaped") {
    midSolve(state, now);
    state.startedAt = now - 286000;
    state.finishedAt = now;
    state.moves = 26;
    state.hintsUsed = 0;
    state.found.silverKey = true;
    state.found.fuse = true;
    state.flags.safeOpen = true;
    state.flags.fuseIn = true;
    state.flags.crankOn = true;
    state.flags.padlockOpen = true;
    state.flags.chainDropped = true;
    state.flags.escaped = true;
    state.dial = [1, 2, 3]; // moon, wave, lantern
    state.overlay = "win";
    state.selected = null;
    state.examine = "The iron door swings wide. Dawn, gulls, and the ferry bell — you are out.";
    refreshObjective(state);
  }
  return state;
}
