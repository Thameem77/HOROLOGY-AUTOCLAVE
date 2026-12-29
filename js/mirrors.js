(() => {
  "use strict";

  const STEP_DEG = 45;
  const PANEL_W = 68;
  const PANEL_H = 10;

  let prevKeyG = false;
  let prevPointerDown = false;

  function computeBounds(m) {
    const rad = (m.angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const hw = m.w / 2;
    const hh = m.h / 2;

    const corners = [
      { x: m.x + (-hw * cos - -hh * sin), y: m.y + (-hw * sin + -hh * cos) },
      { x: m.x + (hw * cos - -hh * sin), y: m.y + (hw * sin + -hh * cos) },
      { x: m.x + (hw * cos - hh * sin), y: m.y + (hw * sin + hh * cos) },
      { x: m.x + (-hw * cos - hh * sin), y: m.y + (-hw * sin + hh * cos) },
    ];

    let minX = corners[0].x;
    let maxX = corners[0].x;
    let minY = corners[0].y;
    let maxY = corners[0].y;
    for (let i = 1; i < corners.length; i++) {
      minX = Math.min(minX, corners[i].x);
      maxX = Math.max(maxX, corners[i].x);
      minY = Math.min(minY, corners[i].y);
      maxY = Math.max(maxY, corners[i].y);
    }

    m.corners = corners;
    m.bounds = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }

  function createMirror(id, switchId, x, y, switchX, switchY, initialDeg) {
    const m = {
      id,
      switchId,
      x,
      y,
      w: PANEL_W,
      h: PANEL_H,
      switchX,
      switchY,
      angleDeg: initialDeg,
      visualAngleRad: (initialDeg * Math.PI) / 180,
      toggleFlash: 0,
      switchOn: false,
      corners: [],
      bounds: { x: 0, y: 0, w: 0, h: 0 },
    };
    computeBounds(m);
    return m;
  }

  function createSystem() {
    return [
      createMirror("M1", "SW-1", 195, 225, 195, 286, 0),
      createMirror("M2", "SW-2", 765, 225, 765, 286, 45),
    ];
  }

  function rotateMirror45(m) {
    m.angleDeg = (m.angleDeg + STEP_DEG) % 360;
    m.switchOn = !m.switchOn;
    m.toggleFlash = 0.45;
    // Immediately update collision boundaries for the new 45° angle
    computeBounds(m);
  }

  function update(dt, state) {
    const mirrors = state.mirrors;
    const player = state.player;
    if (!mirrors) return;

    const keyG = Boolean(state.input.keys.KeyG);
    const gJustPressed = keyG && !prevKeyG;
    prevKeyG = keyG;

    const pointer = state.input.pointer;
    const pointerDown = Boolean(pointer && pointer.down);
    const clickJustPressed = pointerDown && !prevPointerDown;
    prevPointerDown = pointerDown;

    const px = player ? player.x + player.w / 2 : -999;
    const py = player ? player.y + player.h / 2 : -999;

    for (let i = 0; i < mirrors.length; i++) {
      const m = mirrors[i];

      const nearSwitch = Math.hypot(px - m.switchX, py - m.switchY) <= 58;
      const clickedSwitch =
        clickJustPressed && pointer && Math.hypot(pointer.x - m.switchX, pointer.y - m.switchY) <= 24;
      const clickedMirror =
        clickJustPressed && pointer && Math.hypot(pointer.x - m.x, pointer.y - m.y) <= 38;

      if ((nearSwitch && gJustPressed) || clickedSwitch || clickedMirror) {
        rotateMirror45(m);
      }

      // Smooth visual catch-up toward target angle
      const targetRad = (m.angleDeg * Math.PI) / 180;
      let diff = targetRad - m.visualAngleRad;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      m.visualAngleRad += diff * Math.min(1, dt * 14);

      if (m.toggleFlash > 0) {
        m.toggleFlash = Math.max(0, m.toggleFlash - dt);
      }
    }
  }

  function renderMirror(ctx, m) {
    ctx.save();

    // Dashed collision boundary box (updates on every 45° rotation)
    ctx.strokeStyle =
      m.toggleFlash > 0 ? "rgba(255, 224, 130, 0.75)" : "rgba(128, 216, 255, 0.25)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(m.bounds.x, m.bounds.y, m.bounds.w, m.bounds.h);
    ctx.setLineDash([]);

    // Rotating mirror panel
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.visualAngleRad);

    // Brass backing frame
    ctx.fillStyle = "#8c6d3f";
    ctx.strokeStyle = "#e8c882";
    ctx.lineWidth = 1.4;
    ctx.fillRect(-m.w / 2, -m.h / 2, m.w, m.h);
    ctx.strokeRect(-m.w / 2, -m.h / 2, m.w, m.h);

    // Reflective glass face
    ctx.fillStyle = m.toggleFlash > 0 ? "#d6f5ff" : "#80d8ff";
    ctx.fillRect(-m.w / 2 + 4, -m.h / 2 + 2, m.w - 8, 3.5);

    // Center pivot pin
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#211912";
    ctx.fill();
    ctx.strokeStyle = "#e8c882";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();

    // Angle readout label
    ctx.font = "700 9px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "#e8c882";
    ctx.fillText(`${m.id} ${m.angleDeg}°`, m.x, m.bounds.y - 4);

    // Designated toggle switch
    ctx.fillStyle = "#2d241c";
    ctx.strokeStyle = "#c9a054";
    ctx.lineWidth = 1.4;
    ctx.fillRect(m.switchX - 10, m.switchY - 10, 20, 20);
    ctx.strokeRect(m.switchX - 10, m.switchY - 10, 20, 20);

    ctx.fillStyle = m.switchOn ? "#5cb85c" : "#f0ad4e";
    ctx.beginPath();
    ctx.arc(m.switchX, m.switchY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "700 8px Consolas, monospace";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#c8b99e";
    ctx.fillText(`[G] ${m.switchId}`, m.switchX, m.switchY + 12);

    ctx.restore();
  }

  function render(ctx, state) {
    const mirrors = state.mirrors;
    if (!mirrors) return;

    for (let i = 0; i < mirrors.length; i++) {
      renderMirror(ctx, mirrors[i]);
    }
  }

  window.Mirrors = {
    STEP_DEG,
    createSystem,
    update,
    render,
  };
})();
