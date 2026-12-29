(() => {
  "use strict";

  const GAME_STATES = Object.freeze({
    INIT: "INIT",
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    GAME_OVER: "GAME_OVER",
  });

  const CONFIG = Object.freeze({
    LOGICAL_WIDTH: 960,
    LOGICAL_HEIGHT: 600,
    MAX_DELTA_SECONDS: 0.05,
    TARGET_FPS: 60,
    SHOW_DEBUG: true,
  });

  function createInitialState() {
    return {
      phase: GAME_STATES.INIT,
      previousPhase: null,
      initialized: false,
      running: false,
      elapsedTime: 0,
      runTime: 0,
      score: 0,
      level: 1,
      player: window.Player ? window.Player.createPlayer() : null,
      escapement: window.Escapement ? window.Escapement.createSystem() : null,
      mirrors: window.Mirrors ? window.Mirrors.createSystem() : [],
      autoclave: window.Autoclave ? window.Autoclave.createSystem() : null,
      trays: window.Trays ? window.Trays.createTrays() : [],
      valves: window.Valves ? window.Valves.createValves() : [],
      entities: [],
      input: {
        keys: {},
        pointer: {
          x: CONFIG.LOGICAL_WIDTH / 2,
          y: CONFIG.LOGICAL_HEIGHT / 2,
          down: false,
        },
      },
      metrics: {
        fps: 0,
        frameCount: 0,
        fpsTimer: 0,
        deltaTime: 0,
      },
    };
  }

  const state = createInitialState();

  window.GameState = {
    STATES: GAME_STATES,
    CONFIG,
    data: state,
    createInitialState,
    reset() {
      const fresh = createInitialState();
      fresh.initialized = state.initialized;
      fresh.running = state.running;
      fresh.input = state.input;
      Object.assign(state, fresh);
    },
    setPhase(nextPhase) {
      if (!Object.values(GAME_STATES).includes(nextPhase)) {
        throw new Error(`Invalid game state: ${nextPhase}`);
      }
      if (state.phase === nextPhase) return;
      state.previousPhase = state.phase;
      state.phase = nextPhase;
    },
  };
})();
