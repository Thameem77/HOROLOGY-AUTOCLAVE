(() => {
  "use strict";

  function bindEvents(canvas) {
    window.addEventListener("resize", () => {
      window.Renderer.resize();
    });

    window.addEventListener("keydown", (event) => {
      const state = window.GameState.data;
      const { STATES } = window.GameState;
      const key = event.code;

      if (
        key === "Space" ||
        key === "ArrowUp" ||
        key === "ArrowDown" ||
        key === "ArrowLeft" ||
        key === "ArrowRight"
      ) {
        event.preventDefault();
      }

      state.input.keys[key] = true;

      if (key === "Space" || key === "Enter") {
        if (state.phase === STATES.MENU || state.phase === STATES.GAME_OVER) {
          event.preventDefault();
          window.Game.startGame();
        }
      } else if (key === "KeyP" || key === "Escape") {
        window.Game.togglePause();
      } else if (key === "KeyR") {
        if (state.phase === STATES.PAUSED || state.phase === STATES.GAME_OVER) {
          window.Game.resetToMenu();
        }
      }
    });

    window.addEventListener("keyup", (event) => {
      window.GameState.data.input.keys[event.code] = false;
    });

    canvas.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      const { LOGICAL_WIDTH, LOGICAL_HEIGHT } = window.GameState.CONFIG;
      window.GameState.data.input.pointer.x = ((event.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
      window.GameState.data.input.pointer.y = ((event.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    });

    canvas.addEventListener("pointerdown", () => {
      window.GameState.data.input.pointer.down = true;
    });

    window.addEventListener("pointerup", () => {
      window.GameState.data.input.pointer.down = false;
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) {
      throw new Error("Canvas element #game-canvas not found.");
    }
    bindEvents(canvas);
    window.Game.init(canvas);
  });
})();
