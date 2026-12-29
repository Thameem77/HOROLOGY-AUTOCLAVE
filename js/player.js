(() => {
  "use strict";

  const PLAYER_CONFIG = Object.freeze({
    WIDTH: 34,
    HEIGHT: 56,
    MOVE_SPEED: 265,
    GROUND_ACCEL: 2200,
    GROUND_DECEL: 2400,
    AIR_ACCEL: 1450,
    AIR_DECEL: 650,
    JUMP_FORCE: -535,
    JUMP_CUT_MULTIPLIER: 0.48,
    GRAVITY: 1320,
    MAX_FALL_SPEED: 760,
    COYOTE_TIME: 0.1,
    JUMP_BUFFER_TIME: 0.12,
    INTERACT_DURATION: 0.45,
    FLOOR_Y: 568,
  });

  function createPlayer() {
    return {
      x: 150,
      y: 465 - PLAYER_CONFIG.HEIGHT,
      vx: 0,
      vy: 0,
      w: PLAYER_CONFIG.WIDTH,
      h: PLAYER_CONFIG.HEIGHT,
      facing: 1, // 1 = right, -1 = left
      onGround: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpHeldPrev: false,
      landSquash: 0,
      animState: "idle", // idle | walking | jumping | falling | interacting
      animTime: 0,
      interactTimer: 0,
    };
  }

  function approach(value, target, maxDelta) {
    if (value < target) return Math.min(value + maxDelta, target);
    if (value > target) return Math.max(value - maxDelta, target);
    return target;
  }

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function update(dt, state) {
    const p = state.player;
    if (!p) return;

    const keys = state.input.keys;
    const left = keys.ArrowLeft || keys.KeyA;
    const right = keys.ArrowRight || keys.KeyD;
    const jumpHeld = Boolean(keys.Space || keys.ArrowUp || keys.KeyW);
    const jumpJustPressed = jumpHeld && !p.jumpHeldPrev;
    const jumpJustReleased = !jumpHeld && p.jumpHeldPrev;
    p.jumpHeldPrev = jumpHeld;
    const interact = keys.KeyE;

    p.animTime += dt;

    if (p.interactTimer > 0) {
      p.interactTimer = Math.max(0, p.interactTimer - dt);
    }
    if (p.landSquash > 0) {
      p.landSquash = Math.max(0, p.landSquash - dt * 5);
    }

    // Trigger interaction animation on E when grounded
    if (interact && p.onGround && p.interactTimer === 0) {
      p.interactTimer = PLAYER_CONFIG.INTERACT_DURATION;
    }

    // Update coyote & jump buffer timers
    if (p.onGround) {
      p.coyoteTimer = PLAYER_CONFIG.COYOTE_TIME;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (jumpJustPressed) {
      p.jumpBufferTimer = PLAYER_CONFIG.JUMP_BUFFER_TIME;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    // Horizontal acceleration & smooth deceleration
    const moveDir = (right ? 1 : 0) - (left ? 1 : 0);
    const accel = p.onGround ? PLAYER_CONFIG.GROUND_ACCEL : PLAYER_CONFIG.AIR_ACCEL;
    const decel = p.onGround ? PLAYER_CONFIG.GROUND_DECEL : PLAYER_CONFIG.AIR_DECEL;

    if (p.interactTimer > 0) {
      p.vx = approach(p.vx, 0, PLAYER_CONFIG.GROUND_DECEL * dt);
    } else if (moveDir !== 0) {
      p.vx = approach(p.vx, moveDir * PLAYER_CONFIG.MOVE_SPEED, accel * dt);
      p.facing = moveDir;
    } else {
      p.vx = approach(p.vx, 0, decel * dt);
    }

    // Jump using coyote time + jump buffer
    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0 && p.interactTimer === 0) {
      p.vy = PLAYER_CONFIG.JUMP_FORCE;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
    }

    // Variable jump height on early release
    if (jumpJustReleased && p.vy < 0) {
      p.vy *= PLAYER_CONFIG.JUMP_CUT_MULTIPLIER;
    }

    const platforms = window.Environment ? window.Environment.PLATFORMS : [];
    const wasOnGround = p.onGround;

    // 1. Horizontal movement + solid AABB collision resolution
    p.x += p.vx * dt;

    // Chamber side wall bounds (inside side autoclave pipes)
    const minX = 68;
    const maxX = window.GameState.CONFIG.LOGICAL_WIDTH - 68 - p.w;
    if (p.x < minX) {
      p.x = minX;
      if (p.vx < 0) p.vx = 0;
    }
    if (p.x > maxX) {
      p.x = maxX;
      if (p.vx > 0) p.vx = 0;
    }

    for (let i = 0; i < platforms.length; i++) {
      const plat = platforms[i];
      if (aabbOverlap(p, plat)) {
        if (p.vx > 0) {
          p.x = plat.x - p.w;
          p.vx = 0;
        } else if (p.vx < 0) {
          p.x = plat.x + plat.w;
          p.vx = 0;
        }
      }
    }

    // 2. Vertical movement (gravity + terminal velocity) + solid AABB collision resolution
    p.vy = Math.min(p.vy + PLAYER_CONFIG.GRAVITY * dt, PLAYER_CONFIG.MAX_FALL_SPEED);
    p.y += p.vy * dt;
    p.onGround = false;

    for (let i = 0; i < platforms.length; i++) {
      const plat = platforms[i];
      if (aabbOverlap(p, plat)) {
        if (p.vy >= 0) {
          // Landing on top of the platform
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
        } else {
          // Hitting underside of the platform
          p.y = plat.y + plat.h;
          p.vy = 0;
        }
      }
    }

    // Chamber ceiling bound
    const ceilingY = 44;
    if (p.y < ceilingY) {
      p.y = ceilingY;
      if (p.vy < 0) p.vy = 0;
    }

    // Chamber floor collision
    if (p.y + p.h >= PLAYER_CONFIG.FLOOR_Y) {
      p.y = PLAYER_CONFIG.FLOOR_Y - p.h;
      p.vy = 0;
      p.onGround = true;
    }

    // Landing squash feedback
    if (!wasOnGround && p.onGround) {
      p.landSquash = 1;
    }

    // Determine animation state
    if (p.interactTimer > 0) {
      p.animState = "interacting";
    } else if (!p.onGround) {
      p.animState = p.vy < 0 ? "jumping" : "falling";
    } else if (Math.abs(p.vx) > 8) {
      p.animState = "walking";
    } else {
      p.animState = "idle";
    }
  }

  function render(ctx, p) {
    if (!p) return;

    const t = p.animTime;
    const cx = p.x + p.w / 2;
    const footY = p.y + p.h;

    // Animation pose parameters
    let bob = 0;
    let bodyTilt = 0;
    let legSwing = 0;
    let frontArmAngle = 0;
    let backArmAngle = 0;
    let kneeLift = 0;

    switch (p.animState) {
      case "walking":
        bob = Math.abs(Math.sin(t * 11)) * -3.5;
        bodyTilt = 0.08;
        legSwing = Math.sin(t * 11) * 0.55;
        frontArmAngle = -Math.sin(t * 11) * 0.5;
        backArmAngle = Math.sin(t * 11) * 0.5;
        break;
      case "jumping":
        bob = -2;
        bodyTilt = 0.05;
        legSwing = 0.3;
        kneeLift = 5;
        frontArmAngle = -1.25;
        backArmAngle = -0.8;
        break;
      case "falling":
        bob = 0;
        bodyTilt = -0.06;
        legSwing = -0.25;
        frontArmAngle = -0.6 + Math.sin(t * 14) * 0.12;
        backArmAngle = 0.45;
        break;
      case "interacting": {
        const progress = 1 - p.interactTimer / PLAYER_CONFIG.INTERACT_DURATION;
        bob = Math.sin(progress * Math.PI) * 2;
        bodyTilt = 0.16;
        frontArmAngle = -1.45 + Math.sin(progress * Math.PI * 2) * 0.25;
        backArmAngle = 0.25;
        break;
      }
      case "idle":
      default:
        bob = Math.sin(t * 2.8) * 1.4;
        frontArmAngle = Math.sin(t * 2.8) * 0.06;
        backArmAngle = -Math.sin(t * 2.8) * 0.06;
        break;
    }

    ctx.save();
    ctx.translate(cx, footY);
    ctx.scale(p.facing, 1);

    // Ground contact shadow
    if (p.onGround) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(0, bob);

    if (p.landSquash > 0) {
      const s = p.landSquash * 0.12;
      ctx.scale(1 + s, 1 - s);
    }

    // Back leg
    drawLeg(ctx, -4, -18 - kneeLift * 0.3, -legSwing, "#2d241c", "#4d3c2b");

    // Back arm
    drawArm(ctx, -3, -37, backArmAngle, "#59432d", false);

    // Torso pivot
    ctx.save();
    ctx.translate(0, -18);
    ctx.rotate(bodyTilt);

    // Brass steam backpack tank
    ctx.fillStyle = "#8a6835";
    ctx.strokeStyle = "#3a2a19";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-15, -20, 9, 18);
    ctx.strokeRect(-15, -20, 9, 18);
    ctx.fillStyle = "#e8c882";
    ctx.fillRect(-13, -17, 2, 12);

    // Coat / torso
    ctx.fillStyle = "#3d2c20";
    ctx.strokeStyle = "#8c6d3f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-9, -22, 18, 24, 4);
    ctx.fill();
    ctx.stroke();

    // Brass harness band
    ctx.strokeStyle = "#c9a054";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -20);
    ctx.lineTo(7, -4);
    ctx.stroke();

    // Head
    ctx.fillStyle = "#d9b894";
    ctx.strokeStyle = "#59422b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(1, -30, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Watchmaker cap
    ctx.fillStyle = "#2b2119";
    ctx.beginPath();
    ctx.arc(0, -33, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8c6d3f";
    ctx.fillRect(-10, -34, 21, 3.5);

    // Glowing brass goggles
    ctx.fillStyle = "#1f1914";
    ctx.beginPath();
    ctx.arc(5, -30, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.animState === "interacting" ? "#ffd97d" : "#80d8ff";
    ctx.beginPath();
    ctx.arc(5.5, -30, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Front leg
    drawLeg(ctx, 4, -18 - kneeLift * 0.6, legSwing, "#3b2e23", "#735837");

    // Front arm (holds a small brass wrench when interacting)
    drawArm(ctx, 4, -37, frontArmAngle, "#735837", p.animState === "interacting");

    ctx.restore();
  }

  function drawLeg(ctx, x, y, angle, pantColor, bootColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = pantColor;
    ctx.fillRect(-4, 0, 8, 13);

    ctx.fillStyle = bootColor;
    ctx.fillRect(-4, 12, 10, 6);
    ctx.restore();
  }

  function drawArm(ctx, x, y, angle, color, showWrench) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = color;
    ctx.fillRect(-3.5, 0, 7, 15);

    // Brass cuff / glove
    ctx.fillStyle = "#c9a054";
    ctx.fillRect(-3.5, 12, 7, 4);

    if (showWrench) {
      // Brass wrench
      ctx.fillStyle = "#e8c882";
      ctx.fillRect(0, 14, 16, 4);
      ctx.beginPath();
      ctx.arc(17, 16, 4.5, 0.4, Math.PI * 2 - 0.4);
      ctx.fill();

      // Interaction spark glow
      ctx.fillStyle = "rgba(255, 224, 130, 0.75)";
      ctx.beginPath();
      ctx.arc(21, 16, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  window.Player = {
    CONFIG: PLAYER_CONFIG,
    createPlayer,
    update,
    render,
  };
})();
