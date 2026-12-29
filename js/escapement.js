(() => {
  "use strict";

  const TEETH = 15;
  const TOOTH_STEP = (Math.PI * 2) / TEETH;

  function createSystem() {
    return {
      x: 480,
      y: 295,
      wheelAngle: 0,
      targetWheelAngle: 0,
      palletAngle: -0.22,
      targetPalletAngle: -0.22,
      palletSide: -1, // -1 left lock, +1 right lock
      beatTimer: 0,
      beatInterval: 0.5,
      tickFlash: 0,
      mode: "SYNCED", // SLUGGISH | SYNCED | STRESSED | OVERDRIVE
      modeColor: "#5cb85c",
    };
  }

  function update(dt, state) {
    const esc = state.escapement;
    if (!esc) return;

    const avgP = state.autoclave ? state.autoclave.avgPressure : 50;
    const anyCritical = state.autoclave
      ? state.autoclave.chambers.some((c) => c.status === "CRITICAL")
      : false;
    const anyHigh = state.autoclave
      ? state.autoclave.chambers.some((c) => c.status === "HIGH")
      : false;
    const anyLow = state.autoclave
      ? state.autoclave.chambers.some((c) => c.status === "LOW")
      : false;
    const anySterilizing = state.trays
      ? state.trays.some((t) => t.status === "STERILIZING")
      : false;

    // Couple escapement frequency & mode to autoclave pressure
    let ticksPerSec = 1.6 + (avgP / 100) * 1.4;
    if (anyCritical) {
      esc.mode = "OVERDRIVE";
      esc.modeColor = "#d9534f";
      ticksPerSec = 6.0;
    } else if (anyHigh) {
      esc.mode = "STRESSED";
      esc.modeColor = "#f0ad4e";
      ticksPerSec = 3.6;
    } else if (anyLow) {
      esc.mode = "SLUGGISH";
      esc.modeColor = "#5bc0de";
      ticksPerSec = 0.75;
    } else {
      esc.mode = anySterilizing ? "SYNCED" : "IDLE";
      esc.modeColor = anySterilizing ? "#5cb85c" : "#c9a054";
      ticksPerSec = anySterilizing ? 2.2 : 1.4;
    }

    esc.beatInterval = 1 / ticksPerSec;
    esc.beatTimer += dt;

    if (esc.beatTimer >= esc.beatInterval) {
      esc.beatTimer -= esc.beatInterval;
      esc.palletSide *= -1;
      esc.targetPalletAngle = esc.palletSide * 0.24;
      esc.targetWheelAngle += TOOTH_STEP * 0.5;
      esc.tickFlash = 1.0;
    }

    // Crisp mechanical easing toward next tick position
    const snap = Math.min(1, dt * (anyCritical ? 24 : 16));
    esc.wheelAngle += (esc.targetWheelAngle - esc.wheelAngle) * snap;
    esc.palletAngle += (esc.targetPalletAngle - esc.palletAngle) * snap;

    if (esc.tickFlash > 0) {
      esc.tickFlash = Math.max(0, esc.tickFlash - dt * 4.5);
    }
  }

  function renderEscapeWheel(ctx, radius, angle, accentColor, tickFlash) {
    ctx.save();
    ctx.rotate(angle);

    // Ratcheted sawtooth escape wheel
    ctx.beginPath();
    for (let i = 0; i < TEETH; i++) {
      const a0 = i * TOOTH_STEP;
      const aTip = a0 + TOOTH_STEP * 0.28;
      const aBack = a0 + TOOTH_STEP * 0.55;
      const rInner = radius * 0.76;
      const rTip = radius;

      if (i === 0) ctx.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
      else ctx.lineTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);

      ctx.lineTo(Math.cos(aTip) * rTip, Math.sin(aTip) * rTip);
      ctx.lineTo(Math.cos(aBack) * rInner, Math.sin(aBack) * rInner);
    }
    ctx.closePath();

    // Inner cutout
    ctx.moveTo(radius * 0.6, 0);
    ctx.arc(0, 0, radius * 0.6, 0, Math.PI * 2, true);

    ctx.fillStyle = "#5c4324";
    ctx.fill("evenodd");
    ctx.strokeStyle = "#c9a054";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = "#7a5b32";
    ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * radius * 0.62, Math.sin(a) * radius * 0.62);
      ctx.stroke();
    }

    // Center arbor + jewel bearing
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#221a13";
    ctx.fill();
    ctx.strokeStyle = "#e8c882";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = tickFlash > 0.3 ? accentColor : "#9c2832";
    ctx.fill();

    ctx.restore();
  }

  function renderPalletFork(ctx, pivotY, angle, accentColor, tickFlash) {
    ctx.save();
    ctx.translate(0, pivotY);
    ctx.rotate(angle);

    // Anchor arms curving up toward the escape wheel
    ctx.strokeStyle = "#a99985";
    ctx.lineWidth = 5.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(-26, -34);
    ctx.lineTo(-22, -16);
    ctx.lineTo(0, 0);
    ctx.lineTo(22, -16);
    ctx.lineTo(26, -34);
    ctx.stroke();

    // Pallet stem + counterweight bob extending down
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 26);
    ctx.stroke();

    ctx.fillStyle = "#c9a054";
    ctx.beginPath();
    ctx.arc(0, 26, 6, 0, Math.PI * 2);
    ctx.fill();

    // Ruby pallet jewels
    const jewelColor = tickFlash > 0.25 ? accentColor : "#b82936";
    ctx.fillStyle = jewelColor;
    ctx.fillRect(-30, -39, 8, 5);
    ctx.fillRect(22, -39, 8, 5);

    // Pallet pivot hub
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = "#221b15";
    ctx.fill();
    ctx.strokeStyle = "#c9a054";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();
  }

  function render(ctx, state) {
    const esc = state.escapement;
    if (!esc) return;

    ctx.save();
    ctx.translate(esc.x, esc.y);

    // Subtle mounting ring halo
    ctx.strokeStyle = "rgba(212, 175, 55, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -14, 52, 0, Math.PI * 2);
    ctx.stroke();

    // Escape wheel positioned slightly above the pallet fork pivot
    ctx.save();
    ctx.translate(0, -18);
    renderEscapeWheel(ctx, 42, esc.wheelAngle, esc.modeColor, esc.tickFlash);
    ctx.restore();

    // Animated pallet fork
    renderPalletFork(ctx, 28, esc.palletAngle, esc.modeColor, esc.tickFlash);

    // Compact escapement status badge
    ctx.font = "700 9px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = esc.modeColor;
    ctx.fillText(`ESCAPEMENT: ${esc.mode}`, 0, 64);

    ctx.restore();
  }

  window.Escapement = {
    createSystem,
    update,
    render,
  };
})();
