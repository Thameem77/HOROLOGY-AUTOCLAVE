(() => {
  "use strict";

  const TRAY_STATES = Object.freeze({
    WAITING: "WAITING",
    STERILIZING: "STERILIZING",
    PAUSED: "PAUSED",
    COMPLETE: "COMPLETE",
  });

  const STATE_COLORS = Object.freeze({
    WAITING: "#8fa3b0",
    STERILIZING: "#5cb85c",
    PAUSED: "#f0ad4e",
    COMPLETE: "#ffd97d",
  });

  const STERILIZE_RATE = 8.5; // % per second when chamber is NOMINAL
  const INTERACT_RANGE = 62;

  let prevKeyF = false;
  let prevPointerDown = false;

  function createTrays() {
    return [
      {
        id: "T1",
        label: "CHRONO-01",
        x: 270,
        y: 120,
        chamberId: "A",
        carried: false,
        progress: 28,
        status: TRAY_STATES.STERILIZING,
      },
      {
        id: "T2",
        label: "SPRING-02",
        x: 412,
        y: 410 - 18,
        chamberId: null,
        carried: false,
        progress: 0,
        status: TRAY_STATES.WAITING,
      },
    ];
  }

  function findChamberById(state, id) {
    const chambers = state.autoclave ? state.autoclave.chambers : [];
    for (let i = 0; i < chambers.length; i++) {
      if (chambers[i].id === id) return chambers[i];
    }
    return null;
  }

  function findNearestChamber(state, x, y, maxDist) {
    const chambers = state.autoclave ? state.autoclave.chambers : [];
    let best = null;
    let bestDist = maxDist;
    for (let i = 0; i < chambers.length; i++) {
      const ch = chambers[i];
      const d = Math.hypot(x - ch.x, y - ch.y);
      if (d <= bestDist) {
        bestDist = d;
        best = ch;
      }
    }
    return best;
  }

  function update(dt, state) {
    const trays = state.trays;
    const player = state.player;
    if (!trays) return;

    const keyF = Boolean(state.input.keys.KeyF);
    const fJustPressed = keyF && !prevKeyF;
    prevKeyF = keyF;

    const pointer = state.input.pointer;
    const pointerDown = Boolean(pointer && pointer.down);
    const clickJustPressed = pointerDown && !prevPointerDown;
    prevPointerDown = pointerDown;

    const px = player ? player.x + player.w / 2 : -999;
    const py = player ? player.y + player.h / 2 : -999;

    const carriedTray = trays.find((t) => t.carried) || null;

    // Handle pick up / place with F or mouse click
    if (fJustPressed || clickJustPressed) {
      const refX = clickJustPressed && pointer ? pointer.x : px;
      const refY = clickJustPressed && pointer ? pointer.y : py;

      if (carriedTray) {
        // Try placing into a nearby chamber first
        const targetChamber = findNearestChamber(state, refX, refY, 95);
        if (targetChamber) {
          const occupied = trays.some((t) => t !== carriedTray && t.chamberId === targetChamber.id);
          if (!occupied) {
            carriedTray.carried = false;
            carriedTray.chamberId = targetChamber.id;
            carriedTray.x = targetChamber.x;
            carriedTray.y = targetChamber.y + 8;
          }
        } else if (fJustPressed && player) {
          // Drop tray near the player
          carriedTray.carried = false;
          carriedTray.x = px;
          carriedTray.y = player.y + player.h - 14;
        }
      } else {
        // Try picking up a tray
        for (let i = 0; i < trays.length; i++) {
          const t = trays[i];
          if (Math.hypot(refX - t.x, refY - t.y) <= (clickJustPressed ? 34 : INTERACT_RANGE)) {
            t.carried = true;
            t.chamberId = null;
            break;
          }
        }
      }
    }

    // Update each tray position and sterilization progress
    for (let i = 0; i < trays.length; i++) {
      const t = trays[i];

      if (t.carried && player) {
        t.x = px;
        t.y = player.y - 12;
        if (t.progress < 100) {
          t.status = TRAY_STATES.WAITING;
        }
        continue;
      }

      if (t.chamberId) {
        const ch = findChamberById(state, t.chamberId);
        if (ch) {
          t.x = ch.x;
          t.y = ch.y + 6;
          if (t.progress >= 100) {
            t.progress = 100;
            t.status = TRAY_STATES.COMPLETE;
          } else if (ch.status === "NOMINAL") {
            t.status = TRAY_STATES.STERILIZING;
            t.progress = Math.min(100, t.progress + STERILIZE_RATE * dt);
            if (t.progress >= 100) {
              t.status = TRAY_STATES.COMPLETE;
              state.score += 100;
            }
          } else {
            t.status = TRAY_STATES.PAUSED;
          }
        }
      } else if (t.progress >= 100) {
        t.status = TRAY_STATES.COMPLETE;
      } else {
        t.status = TRAY_STATES.WAITING;
      }
    }
  }

  function renderTray(ctx, t, elapsedTime) {
    const color = STATE_COLORS[t.status];
    const pulse = t.status === TRAY_STATES.STERILIZING ? 0.65 + 0.35 * Math.sin(elapsedTime * 6) : 1;

    ctx.save();
    ctx.translate(t.x, t.y);

    const w = 44;
    const h = 22;

    // Sealed steel canister body
    ctx.fillStyle = "#3a3f44";
    ctx.strokeStyle = "#c9a054";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 4);
    ctx.fill();
    ctx.stroke();

    // Top & bottom locking clasps
    ctx.fillStyle = "#8c6d3f";
    ctx.fillRect(-w / 2 + 5, -h / 2 - 2, 6, 4);
    ctx.fillRect(w / 2 - 11, -h / 2 - 2, 6, 4);

    // Status strip window
    ctx.globalAlpha = pulse;
    ctx.fillStyle = color;
    ctx.fillRect(-w / 2 + 7, -3, w - 14, 6);
    ctx.globalAlpha = 1;

    // Progress bar underneath tray
    const barW = 46;
    const barY = h / 2 + 4;
    ctx.fillStyle = "rgba(16, 14, 12, 0.9)";
    ctx.fillRect(-barW / 2, barY, barW, 5);
    ctx.fillStyle = color;
    ctx.fillRect(-barW / 2 + 1, barY + 1, ((barW - 2) * t.progress) / 100, 3);

    // Compact label & % badge
    ctx.font = "700 8.5px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = color;
    ctx.fillText(`${t.id} ${Math.round(t.progress)}%`, 0, -h / 2 - 4);

    if (t.status === TRAY_STATES.COMPLETE) {
      ctx.fillStyle = "#ffd97d";
      ctx.fillText("DONE", 0, -h / 2 - 13);
    }

    ctx.restore();
  }

  function render(ctx, state) {
    const trays = state.trays;
    if (!trays) return;

    for (let i = 0; i < trays.length; i++) {
      renderTray(ctx, trays[i], state.elapsedTime);
    }
  }

  window.Trays = {
    STATES: TRAY_STATES,
    createTrays,
    update,
    render,
  };
})();
