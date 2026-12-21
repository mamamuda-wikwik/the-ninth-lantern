// puzzles.js — the chain of three locks and the clues that answer them.
// Painting -> fern -> brass key -> drawer (LOCK 1) -> crank + note.
// Note + stopped clock + leaning books -> safe keypad (LOCK 2)
// -> silver key + fuse. Note's last line -> chain dial (LOCK 3).

import { SAFE_CODE, DIAL_TARGET, DIAL_SYMBOLS, refreshObjective } from "./state.js";
import { sfx } from "./audio.js";

// Hotspots are rectangles in the 1280x720 frame. The room art draws
// exactly where these say, so what you see is what you can click.
export const HOTSPOTS = [
  { id: "painting", label: "Painting: nine lanterns", x: 330, y: 96, w: 236, h: 168 },
  { id: "window", label: "Rain window", x: 58, y: 92, w: 196, h: 300 },
  { id: "clock", label: "Stopped clock", x: 606, y: 92, w: 104, h: 104 },
  { id: "books", label: "Leaning books", x: 736, y: 110, w: 170, h: 210 },
  { id: "fern", label: "Fern in a clay pot", x: 252, y: 420, w: 110, h: 150 },
  { id: "drawer", label: "LOCK 1 · desk drawer", x: 400, y: 430, w: 230, h: 120 },
  { id: "safe", label: "LOCK 2 · safe keypad", x: 668, y: 404, w: 176, h: 176 },
  { id: "fusebox", label: "Fuse box", x: 884, y: 300, w: 86, h: 110 },
  { id: "dial", label: "LOCK 3 · chain dial", x: 884, y: 430, w: 96, h: 130 },
  { id: "door", label: "Iron door, chained", x: 1010, y: 110, w: 200, h: 470 },
];

export function hotspotAt(px, py) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i--) {
    const h = HOTSPOTS[i];
    if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) return h;
  }
  return null;
}

function say(state, text) { state.examine = text; }
function countMove(state) {
  state.moves += 1;
  if (!state.startedAt) state.startedAt = Date.now();
  state.lastActionAt = Date.now();
}

// One click on one hotspot. Returns true when the click meant something,
// so the caller can redraw. Every branch answers at once: a sound, a
// line of examine text, and an objective that moves when a lock falls.
export function activateHotspot(state, id) {
  const f = state.flags;
  const has = state.found;
  countMove(state);

  switch (id) {
    case "painting":
      sfx.examine();
      say(state, "Nine lanterns over a black harbour. Eight burn. The ninth is dark, and under it, painted small: “What the ninth cannot light, the fern keeps in shadow.”");
      break;
    case "window":
      sfx.examine();
      say(state, "Rain, harbour lights, a ferry bell somewhere below. The glass is barred with old iron — the door is the only way out.");
      break;
    case "clock":
      sfx.examine();
      say(state, "The clock stopped at 4:05, mid-tick, years ago. Someone has polished the glass over the hour hand, as if it mattered.");
      break;
    case "books":
      sfx.examine();
      say(state, "Logbooks, tide tables, a hymnal. Three lean together at the end of the shelf, spines stamped 1, 9 and 3, left to right.");
      break;
    case "fern":
      if (!has.brassKey) {
        has.brassKey = true;
        state.selected = "brassKey";
        sfx.pickup();
        say(state, "Under the fern's shadow, buried in damp soil: a brass key. The painting was telling the truth. It is in your hand — click a lock to use it.");
      } else {
        sfx.examine();
        say(state, "Only wet soil and roots now. The fern keeps no second secret.");
      }
      break;
    case "drawer":
      if (f.drawerOpen) {
        sfx.examine();
        say(state, "The drawer stands open: ink, string, a ferry timetable from a year nobody remembers.");
      } else if (has.brassKey) {
        f.drawerOpen = true;
        has.crank = true;
        has.note = true;
        state.selected = "note";
        sfx.unlock();
        say(state, "LOCK 1 opens. Inside: a crank handle and the keeper's note. The note is in your hand — click it in the inventory to read.");
      } else {
        sfx.locked();
        say(state, "LOCK 1: a brass padlock on the desk drawer. It wants a small brass key, and the room is hiding one in plain sight.");
      }
      break;
    case "safe":
      if (f.safeOpen) {
        sfx.examine();
        say(state, "The safe is open and empty. It smelled of cedar and harbour salt.");
      } else {
        state.overlay = "keypad";
        state.keypadEntry = "";
        sfx.click();
        say(state, "LOCK 2: a four-digit keypad. No brute force — the room already told you the code, if you read the note and looked up.");
      }
      break;
    case "fusebox":
      if (f.fuseIn) {
        sfx.examine();
        say(state, "The glass fuse glows faintly. The door mechanism has a pulse again.");
      } else if (has.fuse) {
        f.fuseIn = true;
        if (state.selected === "fuse") state.selected = null;
        sfx.unlock();
        say(state, "The fuse seats with a click. Somewhere in the wall, the chain dial wakes and hums.");
      } else {
        sfx.locked();
        say(state, "An empty fuse box, wired to the door. Whatever wakes the chain dial is locked away somewhere heavy.");
      }
      break;
    case "dial":
      if (f.chainDropped) {
        sfx.examine();
        say(state, "The dial rests at moon, wave, lantern. The chain lies coiled on the floorboards.");
      } else if (!f.fuseIn) {
        sfx.locked();
        say(state, "LOCK 3: three symbol wheels — star, moon, wave, lantern — but the plate is dead. No fuse, no turning.");
      } else {
        state.overlay = "dial";
        sfx.click();
        say(state, "LOCK 3 wakes. Three wheels, four symbols each. The keeper's note ends with the order — click a wheel to turn it.");
      }
      break;
    case "door":
      if (f.escaped) break;
      if (f.chainDropped && f.padlockOpen) {
        f.escaped = true;
        state.finishedAt = Date.now();
        state.overlay = "win";
        sfx.dawn();
        say(state, "The iron door swings wide. Dawn, gulls, and the ferry bell — you are out.");
      } else if (!f.padlockOpen && has.silverKey) {
        f.padlockOpen = true;
        if (state.selected === "silverKey") state.selected = null;
        sfx.unlock();
        say(state, "The silver key turns. The door's padlock falls open — but the chain still holds. That is the dial's job, with the crank fitted.");
      } else if (!f.padlockOpen) {
        sfx.locked();
        say(state, "An iron door, a silver padlock, and a chain wound through a dial plate. Two locks on one door: the keeper trusted nobody.");
      } else {
        sfx.locked();
        say(state, "Padlock open, chain taut. Fit the crank by the dial, set the three symbols from the note, and turn.");
      }
      break;
    default:
      return false;
  }
  refreshObjective(state);
  return true;
}

// Keypad: digits accumulate, the fourth submits itself.
export function pressKeypad(state, key) {
  countMove(state);
  if (key === "clear") {
    state.keypadEntry = "";
    sfx.click();
    return;
  }
  if (key === "back") {
    state.keypadEntry = state.keypadEntry.slice(0, -1);
    sfx.click();
    return;
  }
  if (!/^[0-9]$/.test(key) || state.keypadEntry.length >= 4) return;
  state.keypadEntry += key;
  sfx.keypadBeep(key);
  if (state.keypadEntry.length < 4) return;
  if (state.keypadEntry === SAFE_CODE) {
    state.flags.safeOpen = true;
    state.found.silverKey = true;
    state.found.fuse = true;
    state.selected = "silverKey";
    state.overlay = null;
    sfx.keypadOk();
    setTimeout(() => sfx.unlock(), 320);
    say(state, "LOCK 2 opens: the stopped hour, then the leaning books. Inside the safe — a silver key and a glass fuse.");
  } else {
    state.keypadShakeUntil = Date.now() + 420;
    state.keypadEntry = "";
    sfx.keypadBad();
    say(state, "The keypad buzzes red. Wrong code. The note said: first the stopped hour, then the leaning books, left to right.");
  }
  refreshObjective(state);
}

// Dial wheels cycle star -> moon -> wave -> lantern.
export function turnDialWheel(state, wheel) {
  countMove(state);
  state.dial[wheel] = (state.dial[wheel] + 1) % DIAL_SYMBOLS.length;
  sfx.dialTick();
  const names = state.dial.map((i) => DIAL_SYMBOLS[i]);
  say(state, `The wheels read ${names.join(", ")}. The note's last line: “Moon drinks, wave carries, lantern wakes.”`);
  refreshObjective(state);
}

export function dialIsSet(state) {
  return state.dial.every((v, i) => DIAL_SYMBOLS[v] === DIAL_TARGET[i]);
}

// The crank is the final verb: it only works when every earlier link
// in the chain has been understood — fuse in, padlock open, dial set.
export function turnCrank(state) {
  countMove(state);
  const f = state.flags;
  if (!state.found.crank) {
    sfx.locked();
    say(state, "A square socket beside the dial, empty. Its handle is locked in something wooden.");
    return;
  }
  if (!f.crankOn) {
    f.crankOn = true;
    if (state.selected === "crank") state.selected = null;
    sfx.unlock();
    say(state, "The crank handle fits the square socket. Now set the dial from the note, and turn.");
    refreshObjective(state);
    return;
  }
  if (!dialIsSet(state)) {
    sfx.crank();
    say(state, "You turn the crank. The chain strains, shudders — and holds. The symbols are wrong: moon, wave, lantern, in the note's order.");
    return;
  }
  if (!f.padlockOpen) {
    sfx.crank();
    say(state, "The chain slackens a finger's width, then the silver padlock bites. Unlock the door's padlock first.");
    return;
  }
  f.chainDropped = true;
  state.overlay = null;
  sfx.crank();
  setTimeout(() => sfx.chainFall(), 460);
  say(state, "Moon, wave, lantern — the crank turns sweet and heavy, and LOCK 3 lets go. The chain crashes to the floor. Open the door.");
  refreshObjective(state);
}

// Hints only once the room has stalled: one per 20 seconds, and each
// names the next link without handing over the whole chain.
export function requestHint(state, now) {
  if (now < state.hintReadyAt) {
    const wait = Math.ceil((state.hintReadyAt - now) / 1000);
    say(state, `The room keeps its counsel for ${wait} more seconds. Look again — the clue is in plain sight.`);
    sfx.click();
    return false;
  }
  state.hintsUsed += 1;
  state.hintReadyAt = now + 20000;
  const f = state.flags;
  const has = state.found;
  let text;
  if (!has.brassKey) text = "Hint: read the painting's caption, then search where the ninth lantern's shadow would fall — the fern.";
  else if (!f.drawerOpen) text = "Hint: the brass key fits the desk drawer's padlock, LOCK 1.";
  else if (!f.safeOpen) text = "Hint: read the keeper's note, then look at the stopped clock's hour and the three leaning books, left to right.";
  else if (!f.fuseIn) text = "Hint: the glass fuse belongs in the fuse box beside the door.";
  else if (!f.padlockOpen) text = "Hint: the silver key opens the iron door's padlock.";
  else if (!f.crankOn) text = "Hint: fit the crank handle into the square socket by the chain dial.";
  else if (!dialIsSet(state)) text = "Hint: the note's last line is the dial order — moon, wave, lantern.";
  else if (!f.chainDropped) text = "Hint: everything is set. Turn the crank.";
  else text = "Hint: the chain is down. Open the iron door.";
  say(state, text);
  sfx.examine();
  return true;
}
