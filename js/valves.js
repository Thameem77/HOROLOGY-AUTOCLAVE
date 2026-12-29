(() => {
  "use strict";

  const VALVE_STATES = Object.freeze({
    CLOSED: "CLOSED",
    OPEN: "OPEN",
    VENTING: "VENTING",
  });

  const STATE_ORDER = [VALVE_STATES.CLOSED, VALVE_STATES.OPEN, VALVE_STATES.VENTING];

  const STATE_META = Object.freeze({
    CLOSED: { color: "#d9534f", glow: "rgba(217, 83, 79, 0.45)", targetAngle: 0, pressure: 0.15, steamRate: 0 },
    OPEN: { color: "#5cb85c", glow: "rgba(92, 184, 92, 0.45)", targetAngle: Math.PI * 0.65, pressure: 0.6, steamRate: 0.45 },
    VENTING: { color: "#f0ad4e", glow: "rgba(240, 173, 78, 0.6)", targetAngle: Math.PI * 1.25, pressure: 1.0, steamRate: 1.0 },
  });

  const INTERACT_RANGE = 56;

  function createValves() {
    return [
      { id: "V1", label: "PORT", x: 118, y: 465 - 24, status: VALVE_STATES.OPEN, angle: STATE_META.OPEN.targetAngle, near: false, steam: [] },
      { id: "V2", label: "UPPER-L", x: 245, y: 305 - 24, status: VALVE_STATES.CLOSED, angle: 0, near: false, steam: [] },
      { id: "V3", label: "CORE", x: 480, y: 410 - 24, status: VALVE_STATES.VENTING, angle: STATE_META.VENTING.targetAngle, near: false, steam: [] },
      { id: "V4", label: "CROWN", x: 480, y: 205 - 24, status: VALVE_STATES.CLOSED, angle: 0, near: false, steam: [] },
      { id: "V5", label: "UPPER-R", x: 715, y: 305 - 24, status: VALVE_STATES.OPEN, angle: STATE_META.OPEN.targetAngle, near: false, steam: [] },
      { id: "V6", label: "STBD", x: 842, y: 465 - 24, status: VALVE_STATES.CLOSED, angle: 0, near: false, steam: [] },
    ];
  }

  let prevInteractHeld = false;

  function cycleValve(valve) {
    const idx = STATE_ORDER.indexOf(valve.status);
    valve.status = STATE_ORDER[(idx + 1) % STATE_ORDER.length];
  }

  function update(dt, state) {
    const valves = state.valves;
    const player = state.player;
    if (!valves) return;

    const interactHeld = Boolean(state.input.keys.KeyE);
    const interactJustPressed = interactHeld && !prevInteractHeld;
    prevInteractHeld = interactHeld;

    const px = player ? player.x + player.w / 2 : -999;
    const py = player ? player.y + player.h / 2 : -999;

    for (let i = 0; i < valves.length; i++) {
      const v = valves[i];
      const meta = STATE_META[v.status];

      // Smoothly rotate wheel toward target angle
      v.angle += (meta.targetAngle - v.angle) * Math.min(1, dt * 8);

      // Check player proximity
      const dx = px - v.x;
      const dy = py - v.y;
      v.near = Math.hypot(dx, dy) <= INTERACT_RANGE;

      if (v.near && interactJustPressed) {
        cycleValve(v);
        state.score += 10;
      }

      // Spawn steam puffs when OPEN or VENTING
      if (meta.steamRate > 0 && Math.random() < meta.steamRate * dt * 12) {
        v.steam.push({
          x: v.x + (Math.random() - 0.5) * 8,
          y: v.y - 16,
          vx: (Math.random() - 0.5) * (v.status === VALVE_STATES.VENTING ? 38 : 16),
          vy: -(v.status === VALVE_STATES.VENTING ? 68 : 34) - Math.random() * 18,
          life: 0,
          maxLife: v.status === VALVE_STATES.VENTING ? 0.65 : 0.9,
          radius: v.status === VALVE_STATES.VENTING ? 7 : 4.5,
        });
      }

      // Update steam particles
      for (let j = v.steam.length - 1; j >= 0; j--) {
        const s = v.steam[j];
        s.life += dt;
        if (s.life >= s.maxLife) {
          v.steam.splice(j, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.radius += dt * 14;
      }
    }
  }

  function renderValve(ctx, v, elapsedTime) {
    const meta = STATE_META[v.status];
    const pulse = v.status === VALVE_STATES.VENTING ? 0.65 + 0.35 * Math.sin(elapsedTime * 10) : 1;

    // Steam particles behind valve handle
    for (let i = 0; i < v.steam.length; i++) {
      const s = v.steam[i];
      const alpha = (1 - s.life / s.maxLife) * 0.35;
      ctx.fillStyle = `rgba(232, 224, 210, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(v.x, v.y);

    // Pipe mount pedestal
    ctx.fillStyle = "#4d3e2f";
    ctx.strokeStyle = "#8c6d3f";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-7, 6, 14, 18);
    ctx.strokeRect(-7, 6, 14, 18);

    // Top steam nozzle
    ctx.fillStyle = "#6e583b";
    ctx.fillRect(-4, -18, 8, 12);

    // Rotating brass wheel
    ctx.save();
    ctx.rotate(v.angle);
    ctx.strokeStyle = "#c9a054";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();

    // Spokes
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.restore();

    // Center hub + glowing state indicator lamp
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = "#221b15";
    ctx.fill();

    ctx.globalAlpha = pulse;
    ctx.fillStyle = meta.glow;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = meta.color;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Mini pressure bar indicator below badge
    const barW = 34;
    const barY = -30;
    ctx.fillStyle = "rgba(18, 15, 12, 0.85)";
    ctx.fillRect(-barW / 2, barY, barW, 5);
    ctx.fillStyle = meta.color;
    ctx.fillRect(-barW / 2 + 1, barY + 1, (barW - 2) * meta.pressure, 3);

    // Valve ID + state label
    ctx.font = "600 9px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "rgba(232, 200, 130, 0.9)";
    ctx.fillText(`${v.id}:${v.status[0]}`, 0, barY - 2);

    // Proximity prompt
    if (v.near) {
      ctx.fillStyle = "rgba(20, 16, 12, 0.9)";
      ctx.strokeStyle = "#e8c882";
      ctx.lineWidth = 1;
      ctx.fillRect(-26, -54, 52, 16);
      ctx.strokeRect(-26, -54, 52, 16);

      ctx.fillStyle = "#ffd97d";
      ctx.font = "700 10px Consolas, monospace";
      ctx.textBaseline = "middle";
      ctx.fillText("[E] TURN", 0, -46);
    }

    ctx.restore();
  }

  function render(ctx, state) {
    const valves = state.valves;
    if (!valves) return;

    for (let i = 0; i < valves.length; i++) {
      renderValve(ctx, valves[i], state.elapsedTime);
    }
  }

  window.Valves = {
    STATES: VALVE_STATES,
    createValves,
    update,
    render,
  };
})();
