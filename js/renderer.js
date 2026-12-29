(() => {
  "use strict";

  let canvas = null;
  let ctx = null;
  let dpr = 1;

  function setup(canvasElement) {
    canvas = canvasElement;
    ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize 2D canvas context.");
    }
    resize();
  }

  function resize() {
    if (!canvas || !ctx) return;

    const { LOGICAL_WIDTH, LOGICAL_HEIGHT } = window.GameState.CONFIG;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(LOGICAL_WIDTH * dpr);
    canvas.height = Math.floor(LOGICAL_HEIGHT * dpr);

    // Keep logical drawing coordinates at LOGICAL_WIDTH x LOGICAL_HEIGHT.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clear() {
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT } = window.GameState.CONFIG;
    const gradient = ctx.createRadialGradient(
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2,
      40,
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2,
      LOGICAL_WIDTH * 0.65
    );
    gradient.addColorStop(0, "#241f1a");
    gradient.addColorStop(1, "#110f0d");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  function drawChamberFrame(elapsedTime) {
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT } = window.GameState.CONFIG;
    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;

    ctx.save();
    ctx.strokeStyle = "rgba(212, 175, 55, 0.2)";
    ctx.lineWidth = 2;

    // Outer autoclave ring
    ctx.beginPath();
    ctx.arc(cx, cy, 220, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle rotating horology dial ticks
    ctx.translate(cx, cy);
    ctx.rotate(elapsedTime * 0.08);
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const inner = i % 6 === 0 ? 196 : 206;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * 218, Math.sin(angle) * 218);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCenterPrompt(title, subtitle) {
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT } = window.GameState.CONFIG;
    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#e8c882";
    ctx.font = "600 42px Georgia, serif";
    ctx.fillText(title, cx, cy - 18);

    ctx.fillStyle = "#c8b99e";
    ctx.font = "400 18px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(subtitle, cx, cy + 28);
    ctx.restore();
  }

  function drawDebugHUD(state) {
    if (!window.GameState.CONFIG.SHOW_DEBUG) return;

    ctx.save();
    ctx.fillStyle = "rgba(232, 200, 130, 0.85)";
    ctx.font = "13px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    const lines = [
      `STATE: ${state.phase}`,
      `FPS: ${state.metrics.fps}`,
      `TIME: ${state.runTime.toFixed(1)}s`,
      `SCORE: ${state.score}`,
    ];
    if (state.player) {
      lines.push(`ANIM: ${state.player.animState.toUpperCase()}`);
    }
    if (state.autoclave && state.autoclave.chambers.length >= 2) {
      const a = state.autoclave.chambers[0];
      const b = state.autoclave.chambers[1];
      lines.push(`NODE A: ${Math.round(a.pressure)}% (${a.status})`);
      lines.push(`NODE B: ${Math.round(b.pressure)}% (${b.status})`);
      lines.push(`DELTA:  ${Math.round(state.autoclave.pressureDifferential)}%`);
    }
    lines.forEach((line, index) => {
      ctx.fillText(line, 16, 16 + index * 18);
    });
    ctx.restore();
  }

  function render(state) {
    if (!ctx) return;

    const { STATES } = window.GameState;
    if (window.Environment) {
      window.Environment.render(ctx, state);
    } else {
      clear();
      drawChamberFrame(state.elapsedTime);
    }

    if (window.Escapement) {
      window.Escapement.render(ctx, state);
    }

    if (window.Mirrors) {
      window.Mirrors.render(ctx, state);
    }

    if (window.Autoclave) {
      window.Autoclave.render(ctx, state);
    }

    if (window.Trays) {
      window.Trays.render(ctx, state);
    }

    if (window.Valves) {
      window.Valves.render(ctx, state);
    }

    switch (state.phase) {
      case STATES.MENU:
        if (window.Player) window.Player.render(ctx, state.player);
        drawCenterPrompt("HOROLOGY AUTOCLAVE", "Press Enter or Space to start");
        break;
      case STATES.PLAYING:
        if (window.Player) window.Player.render(ctx, state.player);
        break;
      case STATES.PAUSED:
        if (window.Player) window.Player.render(ctx, state.player);
        drawCenterPrompt("PAUSED", "Press P or Esc to resume  •  R to reset");
        break;
      case STATES.GAME_OVER:
        if (window.Player) window.Player.render(ctx, state.player);
        drawCenterPrompt("GAME OVER", "Press R or Enter to restart");
        break;
      default:
        drawCenterPrompt("INITIALIZING...", "Preparing autoclave chamber");
        break;
    }

    drawDebugHUD(state);
  }

  window.Renderer = {
    setup,
    resize,
    render,
  };
})();
