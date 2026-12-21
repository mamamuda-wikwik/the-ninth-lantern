// state.js — the single source of truth for one escape attempt.
// Everything the room, the puzzles and the inventory need to agree on
// lives here, so a screenshot preset is just a state with flags set.

export const SAFE_CODE = "4193"; // stopped hour (4) + leaning books (1, 9, 3)
export const DIAL_TARGET = ["moon", "wave", "lantern"]; // the keeper's note
export const DIAL_SYMBOLS = ["star", "moon", "wave", "lantern"];

export function freshState() {
  return {
    startedAt: null, // ms timestamp of the first meaningful click
    finishedAt: null,
    moves: 0,
    hintsUsed: 0,
    hintReadyAt: 0,
    examine: "Rain hammers the glass. The iron door is chained shut, and the ninth lantern in the painting is dark.",
    objective: "Find a way out before dawn",
    overlay: null, // null | "keypad" | "dial" | "note" | "win"
    keypadEntry: "",
    keypadShakeUntil: 0,
    dial: [0, 1, 2], // star, moon, wave — none of them right yet
    found: { brassKey: false, crank: false, note: false, silverKey: false, fuse: false },
    flags: {
      drawerOpen: false, // LOCK 1 beaten
      safeOpen: false, // LOCK 2 beaten
      fuseIn: false,
      crankOn: false,
      padlockOpen: false,
      chainDropped: false, // LOCK 3 beaten
      escaped: false,
    },
    selected: null, // inventory item id currently in hand
    hover: null, // hotspot id under the pointer
    focusIndex: -1, // keyboard hotspot cursor
    lastActionAt: 0,
  };
}

// The objective tracker always names the next unsolved link in the chain,
// so the room reads as one argument instead of a pile of clickable props.
export function refreshObjective(state) {
  const f = state.flags;
  const has = state.found;
  if (f.escaped) state.objective = "Out — the dawn ferry is waiting";
  else if (f.chainDropped) state.objective = "The chain is down — open the iron door";
  else if (f.padlockOpen && f.fuseIn && f.crankOn) state.objective = "Set the chain dial, then turn the crank";
  else if (has.silverKey) state.objective = "Silver key, fuse, crank: wake the door";
  else if (f.drawerOpen) state.objective = "The note points at the safe — read the room";
  else if (has.brassKey) state.objective = "A brass key. Something small and locked wants it";
  else state.objective = "Find a way out before dawn";
  return state.objective;
}

export function elapsedSeconds(state, now) {
  if (!state.startedAt) return 0;
  const end = state.finishedAt || now;
  return Math.max(0, Math.floor((end - state.startedAt) / 1000));
}

export function formatClock(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

// Rating rewards a clean solve: fast, few moves, no hints.
export function escapeRating(state, now) {
  const seconds = elapsedSeconds(state, now);
  const score = seconds + state.moves * 6 + state.hintsUsed * 90;
  if (score <= 420) return "Keeper of the Ninth Lantern";
  if (score <= 720) return "Sharp-eyed lodger";
  if (score <= 1200) return "Out by first light";
  return "Soaked, but free";
}
