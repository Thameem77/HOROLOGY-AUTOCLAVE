(() => {
  "use strict";

  const PRESSURE_LIMITS = Object.freeze({
    MIN: 0,
    SAFE_MIN: 25,
    SAFE_MAX: 68,
    HIGH_MAX: 88,
    MAX: 100,
  });

  const CHAMBER_STATES = Object.freeze({
    LOW: "LOW",
    NOMINAL: "NOMINAL",
    HIGH: "HIGH",
    CRITICAL: "CRITICAL",
  });

  const STATE_STYLE = Object.freeze({
    LOW: { color: "#5bc0de", glow: "rgba(91, 192, 222, 0.35)" },
    NOMINAL: { color: "#5cb85c", glow: "rgba(92, 184, 92, 0.38)" },
    HIGH: { color: "#f0ad4e", glow: "rgba(240, 173, 78, 0.45)" },
    CRITICAL: { color: "#d9534f", glow: "rgba(217, 83, 79, 0.65)" },
  });

  function classifyPressure(p) {
    if (p < PRESSURE_LIMITS.SAFE_MIN) return CHAMBER_STATES.LOW;
    if (p <= PRESSURE_LIMITS.SAFE_MAX) return CHAMBER_STATES.NOMINAL;
    if (p <= PRESSURE_LIMITS.HIGH_MAX) return CHAMBER_STATES.HIGH;
    return CHAMBER_STATES.CRITICAL;
  }

  function createSystem() {
    return {
      flowOffset: 0,
      flowRate: 0,
      avgPressure: 52,
      pressureDifferential: 12,
      chambers: [
        {
          id: "A",
          name: "CHAMBER A",
          x: 270,
          y: 112,
          w: 78,
          h: 108,
          pressure: 46,
          deltaPerSec: 0,
          peakPressure: 46,
          minPressure: 46,
          criticalTimer: 0,
          status: CHAMBER_STATES.NOMINAL,
          valveIds: ["V1", "V2", "V3"],
        },
        {
          id: "B",
          name: "CHAMBER B",
          x: 690,
          y: 112,
          w: 78,
          h: 108,
          pressure: 58,
          deltaPerSec: 0,
          peakPressure: 58,
          minPressure: 58,
          criticalTimer: 0,
          status: CHAMBER_STATES.NOMINAL,
          valveIds: ["V4", "V5", "V6"],
        },
      ],
    };
  }

  function getValveRate(status) {
    if (status === "CLOSED") return 5.5;    // Heat buildup
    if (status === "OPEN") return -1.8;     // Controlled release
    if (status === "VENTING") return -10.5; // Rapid depressurization
    return 0;
  }

  function update(dt, state) {
    const sys = state.autoclave;
    if (!sys) return;

    const valves = state.valves || [];
    const valveMap = {};
    for (let i = 0; i < valves.length; i++) {
      valveMap[valves[i].id] = valves[i];
    }

    const prevPressures = [sys.chambers[0].pressure, sys.chambers[1].pressure];

    // Apply valve influence to each chamber
    for (let i = 0; i < sys.chambers.length; i++) {
      const ch = sys.chambers[i];
      let delta = 2.0; // Base ambient boiler heat
      for (let j = 0; j < ch.valveIds.length; j++) {
        const v = valveMap[ch.valveIds[j]];
        if (v) delta += getValveRate(v.status);
      }
      ch.pressure += delta * dt;
    }

    // Pressure equalization across the connecting conduit
    const chA = sys.chambers[0];
    const chB = sys.chambers[1];
    const diff = chA.pressure - chB.pressure;
    const transfer = diff * 0.22 * dt;
    chA.pressure -= transfer;
    chB.pressure += transfer;
    sys.flowRate = diff;
    sys.flowOffset += diff * dt * 2.2;

    // Clamp, monitor rate-of-change, peaks, and classify operational state
    for (let i = 0; i < sys.chambers.length; i++) {
      const ch = sys.chambers[i];
      ch.pressure = Math.max(0, Math.min(100, ch.pressure));
      ch.deltaPerSec = dt > 0 ? (ch.pressure - prevPressures[i]) / dt : 0;
      if (ch.pressure > ch.peakPressure) ch.peakPressure = ch.pressure;
      if (ch.pressure < ch.minPressure) ch.minPressure = ch.pressure;
      ch.status = classifyPressure(ch.pressure);

      if (ch.status === CHAMBER_STATES.CRITICAL) {
        ch.criticalTimer += dt;
      } else {
        ch.criticalTimer = Math.max(0, ch.criticalTimer - dt * 0.5);
      }
    }

    sys.avgPressure = (chA.pressure + chB.pressure) / 2;
    sys.pressureDifferential = Math.abs(chA.pressure - chB.pressure);
  }

  function renderConduit(ctx, sys) {
    const chA = sys.chambers[0];
    const chB = sys.chambers[1];
    const x1 = chA.x + chA.w / 2;
    const x2 = chB.x - chB.w / 2;
    const cy = chA.y;

    ctx.save();

    // Outer brass pipe casing
    const pipeGrad = ctx.createLinearGradient(0, cy - 10, 0, cy + 10);
    pipeGrad.addColorStop(0, "#6e583b");
    pipeGrad.addColorStop(0.5, "#2b2219");
    pipeGrad.addColorStop(1, "#18130e");
    ctx.fillStyle = pipeGrad;
    ctx.fillRect(x1, cy - 9, x2 - x1, 18);

    ctx.strokeStyle = "#8c6d3f";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x1, cy - 9, x2 - x1, 18);

    // Glass sight tube with animated directional pressure pulses
    ctx.fillStyle = "#16191b";
    ctx.fillRect(x1 + 8, cy - 3.5, x2 - x1 - 16, 7);

    const pulseColor = Math.abs(sys.flowRate) > 12 ? "rgba(240, 173, 78, 0.85)" : "rgba(128, 216, 255, 0.65)";
    ctx.fillStyle = pulseColor;
    const span = x2 - x1 - 24;
    const count = 8;
    for (let i = 0; i < count; i++) {
      const raw = (i / count) * span + sys.flowOffset;
      const px = x1 + 12 + (((raw % span) + span) % span);
      ctx.beginPath();
      ctx.arc(px, cy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center flange collar
    const midX = (x1 + x2) / 2;
    ctx.fillStyle = "#755a34";
    ctx.strokeStyle = "#c9a054";
    ctx.lineWidth = 1;
    ctx.fillRect(midX - 6, cy - 13, 12, 26);
    ctx.strokeRect(midX - 6, cy - 13, 12, 26);

    ctx.restore();
  }

  function renderChamber(ctx, ch, elapsedTime) {
    const style = STATE_STYLE[ch.status];
    const ratio = ch.pressure / 100;
    const pulse = ch.status === CHAMBER_STATES.CRITICAL ? 0.6 + 0.4 * Math.sin(elapsedTime * 12) : 1;

    ctx.save();
    ctx.translate(ch.x, ch.y);

    // Ambient chamber glow behind glass
    ctx.globalAlpha = pulse;
    ctx.fillStyle = style.glow;
    ctx.beginPath();
    ctx.roundRect(-ch.w / 2 - 4, -ch.h / 2 - 4, ch.w + 8, ch.h + 8, 14);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Outer autoclave vessel frame
    ctx.fillStyle = "#1d1712";
    ctx.strokeStyle = "#a37e43";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-ch.w / 2, -ch.h / 2, ch.w, ch.h, 12);
    ctx.fill();
    ctx.stroke();

    // Inner glass chamber window
    const innerW = ch.w - 20;
    const innerH = ch.h - 40;
    const innerX = -innerW / 2;
    const innerY = -ch.h / 2 + 12;

    ctx.fillStyle = "#101213";
    ctx.fillRect(innerX, innerY, innerW, innerH);

    // Pressure fill column
    const fillH = Math.max(2, innerH * ratio);
    ctx.fillStyle = style.color;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(innerX + 2, innerY + innerH - fillH, innerW - 4, fillH);
    ctx.globalAlpha = 1;

    // Horizontal graduation ticks
    ctx.strokeStyle = "rgba(232, 200, 130, 0.35)";
    ctx.lineWidth = 1;
    for (let t = 0.25; t < 1; t += 0.25) {
      const ty = innerY + innerH * (1 - t);
      ctx.beginPath();
      ctx.moveTo(innerX, ty);
      ctx.lineTo(innerX + 10, ty);
      ctx.moveTo(innerX + innerW - 10, ty);
      ctx.lineTo(innerX + innerW, ty);
      ctx.stroke();
    }

    // Mini analog dial gauge at bottom
    const dialY = ch.h / 2 - 14;
    ctx.beginPath();
    ctx.arc(0, dialY, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#12100d";
    ctx.fill();
    ctx.strokeStyle = "#c9a054";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const needleAngle = Math.PI * 0.75 + ratio * Math.PI * 1.5;
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, dialY);
    ctx.lineTo(Math.cos(needleAngle) * 7, dialY + Math.sin(needleAngle) * 7);
    ctx.stroke();

    // Status lamp on top cap
    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.arc(0, -ch.h / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Text label badge above chamber with live rate trend
    const trend = ch.deltaPerSec > 0.3 ? "▲" : ch.deltaPerSec < -0.3 ? "▼" : "▬";
    const rateSign = ch.deltaPerSec >= 0 ? "+" : "";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.font = "700 10px Consolas, monospace";
    ctx.fillStyle = "#e8c882";
    ctx.fillText(`${ch.name}  ${trend}${rateSign}${ch.deltaPerSec.toFixed(1)}/s`, 0, -ch.h / 2 - 18);

    ctx.font = "700 10px Consolas, monospace";
    ctx.fillStyle = style.color;
    ctx.fillText(`${Math.round(ch.pressure)}% ${ch.status}`, 0, -ch.h / 2 - 7);

    ctx.restore();
  }

  function renderPressureMeterHUD(ctx, sys, elapsedTime) {
    const { LOGICAL_WIDTH } = window.GameState.CONFIG;
    const panelW = 310;
    const panelH = 62;
    const panelX = (LOGICAL_WIDTH - panelW) / 2;
    const panelY = 12;

    const barX = panelX + 58;
    const barW = panelW - 112;
    const barH = 10;

    const safeStart = barX + (PRESSURE_LIMITS.SAFE_MIN / 100) * barW;
    const safeEnd = barX + (PRESSURE_LIMITS.SAFE_MAX / 100) * barW;

    ctx.save();

    // Panel backdrop
    ctx.fillStyle = "rgba(18, 15, 12, 0.88)";
    ctx.strokeStyle = "#8c6d3f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 6);
    ctx.fill();
    ctx.stroke();

    // Header
    ctx.font = "700 9px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#e8c882";
    ctx.fillText(
      `SAFE RANGE: ${PRESSURE_LIMITS.SAFE_MIN}% – ${PRESSURE_LIMITS.SAFE_MAX}%`,
      panelX + panelW / 2,
      panelY + 6
    );

    sys.chambers.forEach((ch, idx) => {
      const style = STATE_STYLE[ch.status];
      const by = panelY + 21 + idx * 18;
      const ratio = ch.pressure / 100;
      const pulse = ch.status === CHAMBER_STATES.CRITICAL ? 0.55 + 0.45 * Math.sin(elapsedTime * 12) : 1;

      // Label
      ctx.font = "700 10px Consolas, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c8b99e";
      ctx.fillText(`NODE ${ch.id}`, panelX + 10, by + barH / 2);

      // Bar track
      ctx.fillStyle = "#101213";
      ctx.fillRect(barX, by, barW, barH);

      // Safe zone tint
      ctx.fillStyle = "rgba(92, 184, 92, 0.22)";
      ctx.fillRect(safeStart, by, safeEnd - safeStart, barH);

      // Current pressure fill
      ctx.globalAlpha = pulse;
      ctx.fillStyle = style.color;
      ctx.fillRect(barX, by + 1, Math.max(2, barW * ratio), barH - 2);
      ctx.globalAlpha = 1;

      // Safe limit markers
      ctx.strokeStyle = "#5cb85c";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(safeStart, by - 1);
      ctx.lineTo(safeStart, by + barH + 1);
      ctx.moveTo(safeEnd, by - 1);
      ctx.lineTo(safeEnd, by + barH + 1);
      ctx.stroke();

      // Status lamp + percentage
      ctx.fillStyle = style.color;
      ctx.beginPath();
      ctx.arc(barX + barW + 10, by + barH / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = "right";
      ctx.fillText(`${Math.round(ch.pressure)}%`, panelX + panelW - 10, by + barH / 2);
    });

    ctx.restore();
  }

  function render(ctx, state) {
    const sys = state.autoclave;
    if (!sys) return;

    renderConduit(ctx, sys);
    for (let i = 0; i < sys.chambers.length; i++) {
      renderChamber(ctx, sys.chambers[i], state.elapsedTime);
    }
    renderPressureMeterHUD(ctx, sys, state.elapsedTime);
  }

  window.Autoclave = {
    LIMITS: PRESSURE_LIMITS,
    STATES: CHAMBER_STATES,
    createSystem,
    update,
    render,
  };
})();
