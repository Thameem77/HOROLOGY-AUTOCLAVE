(() => {
  "use strict";

  let rafId = null;
  let lastTimestamp = 0;

  function init(canvasElement) {
    const state = window.GameState.data;
    if (state.initialized) return;

    window.Renderer.setup(canvasElement);
    window.GameState.reset();
    state.initialized = true;
    window.GameState.setPhase(window.GameState.STATES.MENU);

    startLoop();
  }

  function startLoop() {
    const state = window.GameState.data;
    if (state.running) return;

    state.running = true;
    lastTimestamp = performance.now();
    rafId = window.requestAnimationFrame(loop);
  }

  function stopLoop() {
    const state = window.GameState.data;
    state.running = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function loop(timestamp) {
    const state = window.GameState.data;
    if (!state.running) return;

    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), window.GameState.CONFIG.MAX_DELTA_SECONDS);

    update(dt);
    window.Renderer.render(state);

    rafId = window.requestAnimationFrame(loop);
  }

  function update(dt) {
    const state = window.GameState.data;
    const { STATES } = window.GameState;

    state.elapsedTime += dt;
    state.metrics.deltaTime = dt;
    state.metrics.frameCount += 1;
    state.metrics.fpsTimer += dt;

    if (state.metrics.fpsTimer >= 0.5) {
      state.metrics.fps = Math.round(state.metrics.frameCount / state.metrics.fpsTimer);
      state.metrics.frameCount = 0;
      state.metrics.fpsTimer = 0;
    }

    if (state.phase === STATES.PLAYING) {
      state.runTime += dt;
      if (window.Player) {
        window.Player.update(dt, state);
      }
      if (window.Valves) {
        window.Valves.update(dt, state);
      }
      if (window.Autoclave) {
        window.Autoclave.update(dt, state);
      }
      if (window.Escapement) {
        window.Escapement.update(dt, state);
      }
      if (window.Mirrors) {
        window.Mirrors.update(dt, state);
      }
      if (window.Trays) {
        window.Trays.update(dt, state);
      }
    }
  }

  function startGame() {
    const { STATES } = window.GameState;
    window.GameState.reset();
    window.GameState.setPhase(STATES.PLAYING);
  }

  function togglePause() {
    const state = window.GameState.data;
    const { STATES } = window.GameState;

    if (state.phase === STATES.PLAYING) {
      window.GameState.setPhase(STATES.PAUSED);
    } else if (state.phase === STATES.PAUSED) {
      window.GameState.setPhase(STATES.PLAYING);
    }
  }

  function resetToMenu() {
    window.GameState.reset();
    window.GameState.setPhase(window.GameState.STATES.MENU);
  }

  window.Game = {
    init,
    startLoop,
    stopLoop,
    startGame,
    togglePause,
    resetToMenu,
  };
})();
