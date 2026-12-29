(() => {
  "use strict";

  const BACKGROUND_GEARS = [
    // Deep background wall gears
    { x: 140, y: 150, outerR: 135, innerR: 118, teeth: 24, speed: 0.08, color: "#2b2218", stroke: "#4d3b24", phase: 0.1 },
    { x: 318, y: 215, outerR: 82, innerR: 69, teeth: 16, speed: -0.12, color: "#261f17", stroke: "#463621", phase: 0.35 },
    { x: 820, y: 145, outerR: 145, innerR: 126, teeth: 26, speed: -0.07, color: "#2a2117", stroke: "#4b3922", phase: 0.2 },
    { x: 650, y: 220, outerR: 78, innerR: 65, teeth: 14, speed: 0.13, color: "#251e16", stroke: "#443420", phase: 0.0 },
    { x: 110, y: 470, outerR: 118, innerR: 102, teeth: 20, speed: -0.09, color: "#251e17", stroke: "#473723", phase: 0.4 },
    { x: 855, y: 485, outerR: 128, innerR: 110, teeth: 22, speed: 0.085, color: "#282018", stroke: "#4d3b24", phase: 0.15 },
    // Midground brass gears
    { x: 480, y: 300, outerR: 175, innerR: 156, teeth: 32, speed: 0.04, color: "#362819", stroke: "#75582e", phase: 0.0 },
    { x: 245, y: 355, outerR: 68, innerR: 56, teeth: 14, speed: 0.19, color: "#3a2a19", stroke: "#8a6835", phase: 0.25 },
    { x: 715, y: 355, outerR: 68, innerR: 56, teeth: 14, speed: -0.19, color: "#3a2a19", stroke: "#8a6835", phase: 0.25 },
    { x: 480, y: 120, outerR: 58, innerR: 47, teeth: 12, speed: -0.22, color: "#3e2d1a", stroke: "#96723b", phase: 0.1 },
  ];

  const PLATFORMS = [
    { x: 75, y: 465, w: 220, h: 18, rail: true },
    { x: 665, y: 465, w: 220, h: 18, rail: true },
    { x: 345, y: 410, w: 270, h: 20, rail: false },
    { x: 165, y: 305, w: 160, h: 15, rail: false },
    { x: 635, y: 305, w: 160, h: 15, rail: false },
    { x: 390, y: 205, w: 180, h: 14, rail: false },
  ];

  const ROMAN_NUMERALS = [
    "XII", "I", "II", "III", "IV", "V",
    "VI", "VII", "VIII", "IX", "X", "XI",
  ];

  function drawGear(ctx, gear, elapsedTime) {
    const angle = gear.phase + elapsedTime * gear.speed;
    const step = (Math.PI * 2) / gear.teeth;
    const hubR = gear.innerR * 0.34;
    const spokeCount = gear.outerR > 100 ? 6 : 5;

    ctx.save();
    ctx.translate(gear.x, gear.y);
    ctx.rotate(angle);

    // Gear teeth silhouette
    ctx.beginPath();
    for (let i = 0; i < gear.teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.52;
      const a3 = a0 + step * 0.74;
      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * gear.innerR, Math.sin(a0) * gear.innerR);
      } else {
        ctx.lineTo(Math.cos(a0) * gear.innerR, Math.sin(a0) * gear.innerR);
      }
      ctx.lineTo(Math.cos(a1) * gear.outerR, Math.sin(a1) * gear.outerR);
      ctx.lineTo(Math.cos(a2) * gear.outerR, Math.sin(a2) * gear.outerR);
      ctx.lineTo(Math.cos(a3) * gear.innerR, Math.sin(a3) * gear.innerR);
    }
    ctx.closePath();

    // Inner cutout using even-odd fill for spokes
    const ringInner = gear.innerR * 0.78;
    ctx.moveTo(ringInner, 0);
    ctx.arc(0, 0, ringInner, 0, Math.PI * 2, true);

    ctx.fillStyle = gear.color;
    ctx.fill("evenodd");
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = gear.stroke;
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = gear.color;
    ctx.lineWidth = Math.max(8, gear.outerR * 0.08);
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * hubR, Math.sin(a) * hubR);
      ctx.lineTo(Math.cos(a) * (ringInner + 3), Math.sin(a) * (ringInner + 3));
      ctx.stroke();
    }

    // Center hub + ruby bearing accent on larger gears
    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fillStyle = "#1b1510";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = gear.stroke;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, hubR * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = gear.outerR > 110 ? "#6e1f26" : "#5c4627";
    ctx.fill();

    ctx.restore();
  }

  function drawBackdrop(ctx, width, height) {
    const bg = ctx.createRadialGradient(width / 2, height * 0.52, 40, width / 2, height / 2, width * 0.68);
    bg.addColorStop(0, "#2f2317");
    bg.addColorStop(0.55, "#1d1712");
    bg.addColorStop(1, "#0e0c0a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle warm autoclave furnace glow from below
    const heatGlow = ctx.createRadialGradient(width / 2, height + 40, 20, width / 2, height + 40, 420);
    heatGlow.addColorStop(0, "rgba(214, 118, 42, 0.22)");
    heatGlow.addColorStop(0.5, "rgba(168, 84, 28, 0.08)");
    heatGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = heatGlow;
    ctx.fillRect(0, 0, width, height);
  }

  function drawAutoclaveRibsAndPipes(ctx, width, height) {
    ctx.save();

    // Left and right industrial autoclave pressure pipes
    const pipePositions = [26, 52, width - 52, width - 26];
    pipePositions.forEach((px, idx) => {
      const pipeW = idx === 0 || idx === 3 ? 16 : 10;
      const grad = ctx.createLinearGradient(px - pipeW / 2, 0, px + pipeW / 2, 0);
      grad.addColorStop(0, "#1c1815");
      grad.addColorStop(0.35, "#594a39");
      grad.addColorStop(0.6, "#3b3026");
      grad.addColorStop(1, "#161310");
      ctx.fillStyle = grad;
      ctx.fillRect(px - pipeW / 2, 0, pipeW, height);

      // Pipe flange collars
      ctx.fillStyle = "#6f5838";
      for (let fy = 75; fy < height; fy += 130) {
        ctx.fillRect(px - pipeW / 2 - 4, fy, pipeW + 8, 8);
      }
    });

    // Horizontal boiler seam girders
    [32, height - 32].forEach((gy) => {
      ctx.fillStyle = "#1c1814";
      ctx.fillRect(0, gy - 12, width, 24);
      ctx.strokeStyle = "rgba(182, 140, 74, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, gy - 12);
      ctx.lineTo(width, gy - 12);
      ctx.moveTo(0, gy + 12);
      ctx.lineTo(width, gy + 12);
      ctx.stroke();

      // Rivets
      ctx.fillStyle = "#8c6d3f";
      for (let rx = 24; rx < width; rx += 36) {
        ctx.beginPath();
        ctx.arc(rx, gy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Outer autoclave circular bulkhead framing
    ctx.strokeStyle = "rgba(128, 98, 56, 0.35)";
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 290, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(212, 175, 55, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 281, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 299, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawPocketwatchComponents(ctx, width, height, elapsedTime) {
    const cx = width / 2;
    const cy = height / 2;

    ctx.save();

    // Bezel ring with Roman numerals
    ctx.strokeStyle = "rgba(212, 175, 55, 0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 242, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 214, 0, Math.PI * 2);
    ctx.stroke();

    // Minute ticks
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      const r0 = major ? 214 : 220;
      const r1 = 228;
      ctx.strokeStyle = major ? "rgba(232, 200, 130, 0.42)" : "rgba(212, 175, 55, 0.16)";
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(220, 186, 118, 0.34)";
    ctx.font = "600 13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ROMAN_NUMERALS.forEach((label, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(label, cx + Math.cos(a) * 256, cy + Math.sin(a) * 256);
    });

    // Subtle decorative hairspring spiral at center
    ctx.strokeStyle = "rgba(212, 175, 55, 0.18)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const turns = 4.5;
    const maxR = 46;
    const samples = 120;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const a = t * turns * Math.PI * 2 + Math.sin(elapsedTime * 1.4) * 0.15;
      const r = 8 + t * maxR;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Sweeping giant second hand behind foreground elements
    const secAngle = elapsedTime * 0.35 - Math.PI / 2;
    ctx.strokeStyle = "rgba(196, 152, 74, 0.28)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(secAngle) * 38, cy - Math.sin(secAngle) * 38);
    ctx.lineTo(cx + Math.cos(secAngle) * 204, cy + Math.sin(secAngle) * 204);
    ctx.stroke();

    // Watchmaker's bridge strut curving across the lower chamber
    ctx.strokeStyle = "rgba(92, 70, 40, 0.45)";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 210, cy + 72);
    ctx.quadraticCurveTo(cx, cy + 125, cx + 210, cy + 72);
    ctx.stroke();

    ctx.restore();
  }

  function drawMetallicPlatform(ctx, plat) {
    const { x, y, w, h, rail } = plat;
    ctx.save();

    // Under-platform truss brackets
    ctx.strokeStyle = "#3c3024";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + h);
    ctx.lineTo(x + 34, y + h + 22);
    ctx.moveTo(x + w - 14, y + h);
    ctx.lineTo(x + w - 34, y + h + 22);
    ctx.stroke();

    // Optional catwalk guardrail
    if (rail) {
      ctx.strokeStyle = "rgba(166, 128, 72, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, y - 16);
      ctx.lineTo(x + w - 6, y - 16);
      ctx.stroke();

      for (let rx = x + 10; rx <= x + w - 10; rx += 42) {
        ctx.beginPath();
        ctx.moveTo(rx, y - 16);
        ctx.lineTo(rx, y);
        ctx.stroke();
      }
    }

    // Platform body metallic gradient
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, "#6e5a3d");
    grad.addColorStop(0.25, "#463829");
    grad.addColorStop(0.8, "#29211a");
    grad.addColorStop(1, "#18130f");

    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Top specular edge
    ctx.fillStyle = "rgba(232, 200, 130, 0.45)";
    ctx.fillRect(x, y, w, 2);

    // Outline border
    ctx.strokeStyle = "#8c6d3f";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, w, h);

    // Rivets
    ctx.fillStyle = "#b59154";
    for (let rx = x + 12; rx < x + w - 8; rx += 28) {
      ctx.beginPath();
      ctx.arc(rx, y + h * 0.55, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  let machineryPhase = 0;
  let lastElapsedTime = 0;
  let currentSpeedMult = 1;

  function drawMechanicalArm(ctx, pivotX, pivotY, crankR, armLen, phase, side) {
    const crankAngle = phase * 1.15 * side;
    const pinX = pivotX + Math.cos(crankAngle) * crankR;
    const pinY = pivotY + Math.sin(crankAngle) * crankR;
    const endX = pivotX + side * armLen;
    const endY = pivotY + Math.sin(crankAngle) * 18;

    ctx.save();

    // Crank wheel
    ctx.fillStyle = "#33261a";
    ctx.strokeStyle = "#8c6d3f";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, crankR + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Connecting linkage rod
    ctx.strokeStyle = "#9c7a44";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pinX, pinY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.strokeStyle = "#d4af5f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pinX, pinY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Pivot pins
    ctx.fillStyle = "#211912";
    ctx.strokeStyle = "#e8c882";
    ctx.lineWidth = 1.4;
    [
      [pinX, pinY],
      [endX, endY],
    ].forEach(([jx, jy]) => {
      ctx.beginPath();
      ctx.arc(jx, jy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.restore();
  }

  function render(ctx, state) {
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT } = window.GameState.CONFIG;
    const t = state.elapsedTime;
    const dt = Math.max(0, Math.min(0.1, t - lastElapsedTime));
    lastElapsedTime = t;

    // Synchronize background machinery speed to autoclave operating cycle
    let targetSpeed = 1.0;
    if (state.autoclave && state.autoclave.chambers.length > 0) {
      const ch = state.autoclave.chambers;
      if (ch.some((c) => c.status === "CRITICAL")) targetSpeed = 2.8;
      else if (ch.some((c) => c.status === "HIGH")) targetSpeed = 1.75;
      else if (ch.some((c) => c.status === "LOW")) targetSpeed = 0.45;
      else targetSpeed = 1.0;
    }
    if (state.trays && state.trays.some((tr) => tr.status === "STERILIZING")) {
      targetSpeed *= 1.25;
    }
    currentSpeedMult += (targetSpeed - currentSpeedMult) * Math.min(1, dt * 3);
    machineryPhase += dt * currentSpeedMult;

    drawBackdrop(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Layered synchronized gear walls
    for (let i = 0; i < BACKGROUND_GEARS.length; i++) {
      drawGear(ctx, BACKGROUND_GEARS[i], machineryPhase);
    }

    // Moving mechanical linkage arms flanking the autoclave
    drawMechanicalArm(ctx, 130, 360, 18, 92, machineryPhase, 1);
    drawMechanicalArm(ctx, LOGICAL_WIDTH - 130, 360, 18, 92, machineryPhase, -1);

    drawPocketwatchComponents(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, machineryPhase);
    drawAutoclaveRibsAndPipes(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Metallic platforms
    for (let i = 0; i < PLATFORMS.length; i++) {
      drawMetallicPlatform(ctx, PLATFORMS[i]);
    }
  }

  window.Environment = {
    PLATFORMS,
    render,
  };
})();
