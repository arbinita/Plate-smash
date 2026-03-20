console.log("Plate Smash loaded");

/* ===============================
   CANVAS & DOM
================================ */
const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
const game = document.getElementById("game");
const bar = document.getElementById("bar");
const sl = document.getElementById("sl");
const sc = document.getElementById("sc");
const pop = document.getElementById("pop");
const calm = document.getElementById("calm");
const rbtn = document.getElementById("rbtn");
const hint = document.getElementById("hint");

/* ===============================
   GAME STATE
================================ */
let W, H;
let plates = [];
let shards = [];
let cracks = [];
let stress = 100;
let smashed = 0;
let dragging = false;
let dragPlate = null;
let startX = 0;
let startY = 0;
let audioCtx = null;
let raf = null;

/* ===============================
   CONSTANTS
================================ */
const PLATE_COLORS = [
  "#e8c4a0", "#c4d4e8", "#e8c4c4",
  "#c4e8d4", "#e0dcc4", "#d4c4e8",
  "#f0d4b8", "#c8e0d4"
];

const CALM_WORDS = ["breathe...", "let go", "ahhhh", "release", "yes...", "better"];

/* ===============================
   AUDIO — Web Audio API (free, built into browser)
================================ */
function initAudio() {
  if (audioCtx) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    console.warn("Audio not supported:", e);
  }
}

function playShatter() {
  if (!audioCtx) return;
  try {
    const t = audioCtx.currentTime;

    // noise burst — the crack impact
    const bufLen = audioCtx.sampleRate * 0.18;
    const buf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.pow(1 - i / bufLen, 3);
      data[i] = (Math.random() * 2 - 1) * env * (i < bufLen * 0.05 ? 1 : 0.4);
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;

    const hpf = audioCtx.createBiquadFilter();
    hpf.type = "highpass";
    hpf.frequency.value = 2800;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(1.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    src.connect(hpf);
    hpf.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(t);

    // ceramic ring tones — the shimmer after impact
    for (let p = 0; p < 3; p++) {
      const osc = audioCtx.createOscillator();
      const og = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = 2200 + p * 600 + Math.random() * 400;
      og.gain.setValueAtTime(0.18, t + p * 0.02);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.25 + p * 0.05);
      osc.connect(og);
      og.connect(audioCtx.destination);
      osc.start(t + p * 0.02);
      osc.stop(t + 0.3 + p * 0.05);
    }
  } catch (e) {
    console.warn("Sound error:", e);
  }
}

/* ===============================
   RESIZE
================================ */
function resize() {
  const rect = game.getBoundingClientRect();
  W = rect.width;
  H = rect.height;
  canvas.width = W;
  canvas.height = H;
}

/* ===============================
   FACTORIES
================================ */
function makePlate(forceX, forceY) {
  const margin = 60;
  return {
    x: forceX !== undefined ? forceX : margin + Math.random() * (W - margin * 2),
    y: forceY !== undefined ? forceY : H * 0.55 + Math.random() * (H * 0.28),
    r: 24 + Math.random() * 10,
    color: PLATE_COLORS[Math.floor(Math.random() * PLATE_COLORS.length)],
    pattern: Math.floor(Math.random() * 3),
    vx: 0,
    vy: 0,
    thrown: false,
    broken: false,
    alpha: 1,
    spin: 0,
    spinV: 0
  };
}

function makeShard(x, y, color) {
  const angle = Math.random() * Math.PI * 2;
  const speed = 1.5 + Math.random() * 5;

  // random polygon shape for each shard
  const pts = 3 + Math.floor(Math.random() * 2);
  const verts = [];
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2 + Math.random() * 0.6;
    const d = 4 + Math.random() * 10;
    verts.push([Math.cos(a) * d, Math.sin(a) * d]);
  }

  return {
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - 2.5,
    rot: Math.random() * Math.PI * 2,
    rotV: (Math.random() - 0.5) * 0.25,
    color,
    alpha: 1,
    gravity: 0.1 + Math.random() * 0.1,
    verts,
    bounced: false
  };
}

function makeCracks(x, y) {
  // radiating crack lines from impact point
  const lines = [];
  const count = 5 + Math.floor(Math.random() * 5);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const length = 15 + Math.random() * 35;
    const segments = [];
    let cx = x, cy = y;
    const steps = 3 + Math.floor(Math.random() * 3);
    for (let s = 0; s < steps; s++) {
      const wobble = (Math.random() - 0.5) * 0.5;
      const dl = length / steps;
      cx += Math.cos(angle + wobble * (s + 1)) * dl;
      cy += Math.sin(angle + wobble * (s + 1)) * dl;
      segments.push([cx, cy]);
    }
    lines.push({ segments, alpha: 0.7, originX: x, originY: y });
  }
  return lines;
}

/* ===============================
   DRAW KITCHEN BACKGROUND
================================ */
function drawKitchen() {
  // wall
  ctx.fillStyle = "#f2e2c8";
  ctx.fillRect(0, 0, W, H * 0.65);

  // wall tiles
  const tileSize = 48;
  ctx.strokeStyle = "rgba(180, 140, 100, 0.18)";
  ctx.lineWidth = 0.5;
  for (let tx = 0; tx < W; tx += tileSize) {
    for (let ty = 0; ty < H * 0.65; ty += tileSize) {
      ctx.strokeRect(tx, ty, tileSize, tileSize);
    }
  }

  // floor
  ctx.fillStyle = "#dcc8a8";
  ctx.fillRect(0, H * 0.65, W, H * 0.35);

  // floor tiles
  ctx.strokeStyle = "rgba(160, 120, 80, 0.15)";
  ctx.lineWidth = 0.5;
  for (let tx = 0; tx < W; tx += 64) {
    ctx.beginPath();
    ctx.moveTo(tx, H * 0.65);
    ctx.lineTo(tx, H);
    ctx.stroke();
  }
  for (let ty = H * 0.65; ty < H; ty += 40) {
    ctx.beginPath();
    ctx.moveTo(0, ty);
    ctx.lineTo(W, ty);
    ctx.stroke();
  }

  // baseboard
  ctx.fillStyle = "#c8a878";
  ctx.fillRect(0, H * 0.65 - 6, W, 6);

  // counter
  ctx.fillStyle = "#e0c8a0";
  ctx.fillRect(0, H * 0.72, W, 14);
  ctx.fillStyle = "#c8a878";
  ctx.fillRect(0, H * 0.72, W, 3);
}

/* ===============================
   DRAW PLATE
================================ */
function drawPlate(p) {
  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.spin);

  // shadow underneath
  ctx.beginPath();
  ctx.ellipse(2, 6, p.r * 0.9, p.r * 0.25, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
  ctx.fill();

  // plate body
  ctx.beginPath();
  ctx.arc(0, 0, p.r, 0, Math.PI * 2);
  ctx.fillStyle = p.color;
  ctx.fill();
  ctx.strokeStyle = "rgba(0, 0, 0, 0.08)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // rim ring
  ctx.beginPath();
  ctx.arc(0, 0, p.r * 0.75, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // center circle
  ctx.beginPath();
  ctx.arc(0, 0, p.r * 0.28, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.07)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // decorative pattern
  if (p.pattern === 0) {
    // dots around rim
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * p.r * 0.48, Math.sin(a) * p.r * 0.48, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(100, 60, 20, 0.18)";
      ctx.fill();
    }
  } else if (p.pattern === 1) {
    // inner circle
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(100, 60, 20, 0.12)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    // cross lines
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(p.r * 0.3, 0);
      ctx.lineTo(p.r * 0.65, 0);
      ctx.strokeStyle = "rgba(100, 60, 20, 0.15)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

/* ===============================
   DRAW SHARD
================================ */
function drawShard(s) {
  ctx.save();
  ctx.globalAlpha = s.alpha;
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.beginPath();
  ctx.moveTo(s.verts[0][0], s.verts[0][1]);
  for (let i = 1; i < s.verts.length; i++) {
    ctx.lineTo(s.verts[i][0], s.verts[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = s.color;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.restore();
}

/* ===============================
   DRAW CRACKS ON WALL
================================ */
function drawCracks() {
  cracks.forEach(line => {
    if (line.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = line.alpha * 0.6;
    ctx.strokeStyle = "rgba(80, 40, 10, 0.7)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(line.originX, line.originY);
    line.segments.forEach(seg => ctx.lineTo(seg[0], seg[1]));
    ctx.stroke();
    ctx.restore();
  });
}

/* ===============================
   SMASH PLATE
================================ */
function smashPlate(p) {
  playShatter();

  // spawn shards
  const count = 10 + Math.floor(Math.random() * 8);
  for (let i = 0; i < count; i++) {
    shards.push(makeShard(p.x, p.y, p.color));
  }

  // crack lines only appear on the wall (not the floor)
  if (p.y < H * 0.65) {
    const newCracks = makeCracks(p.x, p.y);
    cracks.push(...newCracks);
  }

  // reduce stress
  stress = Math.max(0, stress - (10 + Math.random() * 10));
  smashed++;

  // remove plate and spawn a new one after delay
  plates = plates.filter(pl => pl !== p);
  showPopWord(p.x, p.y - 50);
  updateHUD();

  setTimeout(() => plates.push(makePlate()), 1000);

  // show calm screen if stress is fully drained
  if (stress <= 0) {
    setTimeout(() => { calm.style.display = "block"; }, 700);
  }
}

/* ===============================
   SHOW CALMING WORD
================================ */
function showPopWord(x, y) {
  const word = CALM_WORDS[Math.floor(Math.random() * CALM_WORDS.length)];
  pop.textContent = word;
  pop.style.left = Math.min(W - 90, Math.max(8, x - 35)) + "px";
  pop.style.top = Math.max(30, y) + "px";
  pop.style.opacity = "1";
  setTimeout(() => { pop.style.opacity = "0"; }, 900);
}

/* ===============================
   UPDATE HUD
================================ */
function updateHUD() {
  const s = Math.max(0, Math.round(stress));
  bar.style.width = s + "%";

  // bar color shifts from red-orange (stressed) to green (calm)
  const r = Math.round(80 + s * 1.1);
  const g = Math.round(60 + s * 0.5);
  bar.style.background = `rgb(${r}, ${g}, 60)`;

  sl.textContent = "Stress: " + s + "%";
  sc.textContent = "Smashed: " + smashed;
}

/* ===============================
   INIT
================================ */
function init() {
  resize();
  stress = 100;
  smashed = 0;
  plates = [];
  shards = [];
  cracks = [];
  dragging = false;
  dragPlate = null;

  calm.style.display = "none";
  hint.style.opacity = "1";

  for (let i = 0; i < 5; i++) {
    plates.push(makePlate());
  }

  updateHUD();

  if (raf) cancelAnimationFrame(raf);
  loop();
}

/* ===============================
   GAME LOOP
================================ */
function loop() {
  ctx.clearRect(0, 0, W, H);

  drawKitchen();
  drawCracks();

  // slowly fade crack marks
  cracks.forEach(line => {
    if (line.alpha > 0) line.alpha -= 0.0006;
  });

  // update and draw shards
  shards = shards.filter(s => s.alpha > 0.02);
  shards.forEach(s => {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += s.gravity;
    s.vx *= 0.98;
    s.rot += s.rotV;

    // bounce off floor once
    if (s.y > H * 0.64 && !s.bounced) {
      s.vy *= -0.35;
      s.vx *= 0.7;
      s.bounced = true;
    }

    s.alpha -= 0.013;
    drawShard(s);
  });

  // update and draw plates
  plates.forEach(p => {
    if (p.thrown && !p.broken) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.35;
      p.vx *= 0.995;
      p.spin += p.spinV;

      // detect wall collisions
      const hitLeft  = p.x < p.r && p.vx < 0;
      const hitRight = p.x > W - p.r && p.vx > 0;
      const hitTop   = p.y < p.r && p.vy < 0;
      const hitFloor = p.y > H * 0.65 && p.vy > 0;

      if ((hitLeft || hitRight || hitTop || hitFloor) && !p.broken) {
        p.broken = true;
        smashPlate(p);
        return;
      }

      // remove if off screen
      if (p.x < -80 || p.x > W + 80 || p.y > H + 80) {
        plates = plates.filter(pl => pl !== p);
        setTimeout(() => plates.push(makePlate()), 800);
      }
    }

    if (!p.broken) drawPlate(p);
  });

  // draw drag guide line
  if (dragging && dragPlate) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = "#c07850";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(dragPlate.x, dragPlate.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  raf = requestAnimationFrame(loop);
}

/* ===============================
   INPUT HELPERS
================================ */
function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  if (e.touches) {
    return {
      x: (e.touches[0].clientX - rect.left) * scaleX,
      y: (e.touches[0].clientY - rect.top) * scaleY
    };
  }
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY
  };
}

function getPlateAt(x, y) {
  for (let i = plates.length - 1; i >= 0; i--) {
    const p = plates[i];
    if (!p.thrown && !p.broken) {
      const dx = x - p.x;
      const dy = y - p.y;
      if (dx * dx + dy * dy < p.r * p.r) return p;
    }
  }
  return null;
}

function throwPlate(plate, endX, endY) {
  const dx = endX - startX;
  const dy = endY - startY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > 12) {
    const speed = Math.min(24, dist * 0.25);
    const angle = Math.atan2(dy, dx);
    plate.vx = Math.cos(angle) * speed;
    plate.vy = Math.sin(angle) * speed;
    plate.spinV = (Math.random() - 0.5) * 0.3;
    plate.thrown = true;
  }
}

/* ===============================
   MOUSE EVENTS
================================ */
canvas.addEventListener("mousedown", e => {
  initAudio();
  const pos = getPos(e);
  const p = getPlateAt(pos.x, pos.y);
  if (p) {
    dragging = true;
    dragPlate = p;
    startX = pos.x;
    startY = pos.y;
    hint.style.opacity = "0";
    e.preventDefault();
  }
});

canvas.addEventListener("mousemove", e => {
  const pos = getPos(e);
  if (dragging && dragPlate) {
    dragPlate.x = pos.x;
    dragPlate.y = pos.y;
  }
  canvas.style.cursor = getPlateAt(pos.x, pos.y) ? "grab" : "default";
});

canvas.addEventListener("mouseup", e => {
  if (dragging && dragPlate) {
    const pos = getPos(e);
    throwPlate(dragPlate, pos.x, pos.y);
    dragging = false;
    dragPlate = null;
  }
});

/* ===============================
   TOUCH EVENTS (mobile support)
================================ */
canvas.addEventListener("touchstart", e => {
  initAudio();
  const pos = getPos(e);
  const p = getPlateAt(pos.x, pos.y);
  if (p) {
    dragging = true;
    dragPlate = p;
    startX = pos.x;
    startY = pos.y;
    hint.style.opacity = "0";
  }
  e.preventDefault();
}, { passive: false });

canvas.addEventListener("touchmove", e => {
  const pos = getPos(e);
  if (dragging && dragPlate) {
    dragPlate.x = pos.x;
    dragPlate.y = pos.y;
  }
  e.preventDefault();
}, { passive: false });

canvas.addEventListener("touchend", e => {
  if (dragging && dragPlate) {
    throwPlate(dragPlate, dragPlate.x, dragPlate.y);
    dragging = false;
    dragPlate = null;
  }
}, { passive: false });

/* ===============================
   RESTART BUTTON
================================ */
rbtn.addEventListener("click", init);

/* ===============================
   WINDOW RESIZE
================================ */
window.addEventListener("resize", () => {
  resize();
});

/* ===============================
   START
================================ */
document.addEventListener("DOMContentLoaded", function () {
  init();
});
