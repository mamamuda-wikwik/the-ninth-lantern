// inventory.js — what you have found, drawn as a brass-rimmed tray
// along the bottom of the frame. Clicking an item puts it in hand;
// the puzzles decide what it opens.

export const ITEMS = [
  { id: "brassKey", name: "Brass key", hint: "Small, warm, fern-scented" },
  { id: "crank", name: "Crank handle", hint: "Fits a square socket" },
  { id: "note", name: "Keeper's note", hint: "Click to read it again" },
  { id: "silverKey", name: "Silver key", hint: "Cold as harbour water" },
  { id: "fuse", name: "Glass fuse", hint: "The door mechanism is dead without it" },
];

export const TRAY = { x: 318, y: 628, w: 644, h: 76, slot: 118, gap: 8 };

export function slotRect(index) {
  return {
    x: TRAY.x + 14 + index * (TRAY.slot + TRAY.gap),
    y: TRAY.y + 10,
    w: TRAY.slot,
    h: TRAY.h - 20,
  };
}

export function itemAt(state, px, py) {
  for (let i = 0; i < ITEMS.length; i++) {
    const r = slotRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
      return state.found[ITEMS[i].id] ? ITEMS[i] : null;
    }
  }
  return null;
}

function drawKeyGlyph(g, cx, cy, colour) {
  g.strokeStyle = colour;
  g.lineWidth = 5;
  g.beginPath(); g.arc(cx - 16, cy, 11, 0, Math.PI * 2); g.stroke();
  g.beginPath();
  g.moveTo(cx - 5, cy); g.lineTo(cx + 30, cy);
  g.moveTo(cx + 18, cy); g.lineTo(cx + 18, cy + 11);
  g.moveTo(cx + 29, cy); g.lineTo(cx + 29, cy + 14);
  g.stroke();
}

function drawItemGlyph(g, id, cx, cy) {
  if (id === "brassKey") drawKeyGlyph(g, cx, cy, "#e8b34b");
  else if (id === "silverKey") drawKeyGlyph(g, cx, cy, "#d7e3ea");
  else if (id === "crank") {
    g.strokeStyle = "#c98a4b"; g.lineWidth = 6; g.lineCap = "round";
    g.beginPath();
    g.moveTo(cx - 26, cy + 12); g.lineTo(cx + 2, cy + 12); g.lineTo(cx + 2, cy - 14); g.lineTo(cx + 28, cy - 14);
    g.stroke();
    g.fillStyle = "#8a5a2b"; g.beginPath(); g.arc(cx + 28, cy - 14, 7, 0, Math.PI * 2); g.fill();
  } else if (id === "note") {
    g.fillStyle = "#efe3c2"; g.fillRect(cx - 20, cy - 16, 40, 32);
    g.strokeStyle = "#7a6a45"; g.lineWidth = 2;
    [0, 1, 2].forEach((i) => {
      g.beginPath(); g.moveTo(cx - 13, cy - 7 + i * 8); g.lineTo(cx + 13, cy - 7 + i * 8); g.stroke();
    });
  } else if (id === "fuse") {
    g.fillStyle = "#bfe6ef"; g.fillRect(cx - 24, cy - 8, 48, 16);
    g.fillStyle = "#9aa7ad"; g.fillRect(cx - 30, cy - 9, 8, 18); g.fillRect(cx + 22, cy - 9, 8, 18);
    g.strokeStyle = "#e8b34b"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx - 20, cy); g.lineTo(cx - 6, cy - 5); g.lineTo(cx + 6, cy + 5); g.lineTo(cx + 20, cy); g.stroke();
  }
}

export function drawInventory(g, state) {
  g.save();
  g.fillStyle = "rgba(10, 16, 20, 0.88)";
  g.strokeStyle = "#b98a3e"; g.lineWidth = 2;
  roundRect(g, TRAY.x, TRAY.y, TRAY.w, TRAY.h, 12); g.fill(); g.stroke();
  g.fillStyle = "#e8c87a";
  g.font = "bold 13px Georgia, serif";
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("INVENTORY — what you have found", TRAY.x + 14, TRAY.y - 12);

  ITEMS.forEach((item, i) => {
    const r = slotRect(i);
    const owned = state.found[item.id];
    const inHand = state.selected === item.id;
    g.fillStyle = inHand ? "rgba(232, 179, 75, 0.28)" : "rgba(255, 255, 255, 0.05)";
    g.strokeStyle = inHand ? "#ffd97a" : "rgba(185, 138, 62, 0.55)";
    g.lineWidth = inHand ? 3 : 1.5;
    roundRect(g, r.x, r.y, r.w, r.h, 9); g.fill(); g.stroke();
    if (owned) {
      drawItemGlyph(g, item.id, r.x + r.w / 2, r.y + 20);
      g.fillStyle = "#f4e8c8";
      g.font = "bold 14px Georgia, serif";
      g.textAlign = "center";
      g.fillText(item.name, r.x + r.w / 2, r.y + 46);
    } else {
      g.fillStyle = "rgba(220, 210, 180, 0.35)";
      g.font = "20px Georgia, serif";
      g.textAlign = "center";
      g.fillText("· ? ·", r.x + r.w / 2, r.y + r.h / 2 + 1);
    }
  });
  g.restore();
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
