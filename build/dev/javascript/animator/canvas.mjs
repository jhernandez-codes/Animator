// The canvas animation loop. The renderer is kept out of Lustre's virtual DOM:
// Gleam computes the full curve of every path once (whenever the code or
// `shape_slider` changes) and pushes it here via `setDrawing`. A single
// requestAnimationFrame loop owns the clock and, each frame, reveals a growing
// prefix of the precomputed points straight to the 2D context. So per frame
// there is no geometry work and no vdom diffing — just canvas strokes — which
// is what lets many paths animate at high frames per second.
//
// Values cross the Gleam/JS boundary directly — no JSON: a Gleam record arrives
// as an object with named fields, and a Gleam list is iterable.


let canvas = null;
let ctx = null;
// { paths: [{ pts: Float64Array [x0,y0,...], thickness, color, start, end }] }
let drawing = null;
let rate = 1; // a multiple of normal speed; negative plays the drawing backward
let clock = 0; // the drawing's time, in tenths of a second, in [0, endClock]
let lastTs = 0;
let running = false;
let framesWithoutCanvas = 0;

const TENTHS_PER_SECOND = 10;
// How many frames (about 10 seconds' worth) to wait for the canvas to appear
// before reporting that it hasn't.
const MAX_FRAMES_WITHOUT_CANVAS = 600;

// Replace the drawing being animated. `pathList` is the List(RenderPath) built
// by render.gleam; each path's points are packed into a flat Float64Array so
// the per-frame draw loop touches only contiguous numbers.
export function setDrawing(pathList) {
  const paths = [];
  for (const p of pathList) {
    const flat = [];
    for (const q of p.points) flat.push(q.x, q.y);
    paths.push({
      pts: new Float64Array(flat),
      thickness: p.thickness,
      color: p.color,
      start: p.start,
      end: p.end,
    });
  }
  // Keep the current clock across drawing swaps: dragging the shape slider on an
  // already-finished drawing shows the new shape complete, rather than restarting.
  // `endClock` is the moment the last path finishes drawing, past which the frame
  // loop holds time still (see frame).
  drawing = { paths, endClock: drawingEndClock(paths) };
  if (!running) {
    running = true;
    lastTs = performance.now();
    requestAnimationFrame(frame);
  }
}

// The clock at which every path has fully drawn — the largest per-path finish
// time (u = 1). A path finishes at its `end` time, or right at `start` when it
// has no positive duration (end ≤ start, an instant path). An empty drawing
// has nothing to finish, so time runs on unbounded (Infinity).
function drawingEndClock(paths) {
  let end = Infinity;
  for (const p of paths) {
    const finish = Math.max(p.start, p.end);
    end = end === Infinity ? finish : Math.max(end, finish);
  }
  return end;
}

export function setSpeed(r) {
  rate = r;
}

// Jump the animation back to the start (empty canvas).
export function resetClock() {
  clock = 0;
}

function frame(ts) {
  // Cap dt so a backgrounded/paused tab can't jump the clock far ahead.
  const dt = Math.min((ts - lastTs) / 1000, 0.1);
  lastTs = ts;
  stepGame(dt);
  // The clock runs forward, each path drawing in over its window and then
  // staying; there is no loop back to an empty canvas. It is bounded at both
  // ends: reverse rewinds only as far as the start (0), and forward stops the
  // instant the last path has fully drawn (endClock), so time never runs on past
  // a finished drawing.
  clock += dt * rate * TENTHS_PER_SECOND;
  clock = clamp(clock, 0, drawing.endClock);
  render();
  requestAnimationFrame(frame);
}

// Match the backing store to the element's CSS size (× device pixel ratio) so
// the drawing stays crisp; only touched when the size actually changes.
function ensureSize() {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(canvas.clientWidth * dpr);
  const h = Math.round(canvas.clientHeight * dpr);
  if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
    canvas.width = w;
    canvas.height = h;
  }
}

// Find the page's canvas, which Lustre can add to the page after the first drawing
// arrives. Returns whether it is there.
function findCanvas() {
  const el = document.getElementById("animation-canvas");
  if (!el) {
    framesWithoutCanvas += 1;
    if (framesWithoutCanvas === MAX_FRAMES_WITHOUT_CANVAS) {
      console.error('The page has no <canvas id="animation-canvas"> element to draw on.');
    }
    return false;
  }
  if (el !== canvas) {
    canvas = el;
    ctx = canvas.getContext("2d");
    canvas.addEventListener("click", beginDrop);
  }
  canvas.style.cursor = !started && !over ? "pointer" : "default";
  return true;
}

function render() {
  if (!findCanvas()) return;
  ensureSize();
  const w = canvas.width;
  const h = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  // Draw functions work in a 0..1000 world centred on the origin: scale it to
  // fill the canvas and translate (0, 0) to the middle, so positive coordinates
  // run toward the bottom-right corner.
  ctx.setTransform(w / 1000, 0, 0, h / 1000, w / 2, h / 2);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const p of drawing.paths) {
    // Each path is revealed by a parameter u ∈ [0, 1] that advances at a steady
    // rate. A path is complete once u reaches 1.
    const u = penU(p);
    // `u` clamps to 0 both before a path starts and at the very instant it
    // does, so it can't tell "not yet" from "just begun". Gate on the start
    // time instead, so a just-begun path is shown at rest at u = 0
    // rather than staying hidden until the clock advances.
    if (clock >= p.start) {
      drawUpToU(p, u);
    }
  }
  if (started) drawBasket();
  drawBall();
  drawStartPrompt();
  drawCountdown();
}

// How much of a path is revealed now: its parameter u ∈ [0, 1], advancing
// linearly from its start time to its end time — 0 before it starts, 1 once
// done. A path with no positive duration (end ≤ start) appears complete the
// moment it starts.
function penU(p) {
  const duration = p.end - p.start;
  if (duration <= 0) return clock >= p.start ? 1 : 0;
  const u = (clock - p.start) / duration;
  return u < 0 ? 0 : u > 1 ? 1 : u;
}

function clamp(x, lo, hi) {
  return x < lo ? lo : x > hi ? hi : x;
}

// Stroke the first `u` fraction of a path's polyline, interpolating the final
// partial segment so the curve reveals smoothly rather than a vertex at a time.
function drawUpToU(p, u) {
  const pts = p.pts;
  const count = pts.length / 2;
  if (count < 2) return;
  const segs = count - 1;
  const f = u * segs;
  const k = Math.min(segs, Math.floor(f));
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 1; i <= k; i++) ctx.lineTo(pts[2 * i], pts[2 * i + 1]);
  const frac = f - k;
  if (k < segs && frac > 0) {
    const ax = pts[2 * k];
    const ay = pts[2 * k + 1];
    const bx = pts[2 * k + 2];
    const by = pts[2 * k + 3];
    ctx.lineTo(ax + (bx - ax) * frac, ay + (by - ay) * frac);
  }
  ctx.lineWidth = p.thickness;
  ctx.strokeStyle = p.color;
  ctx.stroke();
}

// ── Ball drop ────────────────────────────────────────────────────────────────
// A ball is dropped from the top. The player's lines are the only thing that
// can steer it into the basket. Three slips out of the world end the game.

const BALL_R = 16;
const GRAVITY = 80;
const MAX_SPEED = 240;
// Fixed size so the mouth is wider than the ball. Position changes per drop.
const CUP_W = 140;
const CUP_D = 180;
const CUP = { left: 200, right: 340, rim: 200, floor: 380 };

const basketWalls = [
  { x1: CUP.left, y1: CUP.rim, x2: CUP.left, y2: CUP.floor, rad: 8 },
  { x1: CUP.right, y1: CUP.rim, x2: CUP.right, y2: CUP.floor, rad: 8 },
];

let segments = [];
let ball = null;
let hold = 0;
let stillFor = 0;
let anchorX = 0;
let anchorY = 0;
let lives = 5;
let score = 0;
let over = false;
let started = false;
let onGame = null;

export function setGameListener(fn) {
  onGame = fn;
  emitGame();
}

export function restartGame() {
  lives = 5;
  score = 0;
  over = false;
  started = false;
  hold = 0;
  ball = null;
  emitGame();
}

function beginDrop() {
  if (started || over) return;
  started = true;
  spawnBall();
  emitGame();
}

function emitGame() {
  if (onGame) onGame(lives, score, over, started && !over);
}

function spawnBall() {
  placeCup();
  // A little sideways speed so the ball cannot balance forever on a point.
  // It leans toward the basket, left or right, and then waits so the shape
  // can be set before it rolls.
  const cupX = (CUP.left + CUP.right) / 2;
  const toward = cupX < 0 ? -24 : 24;
  ball = { x: 0, y: -480, vx: toward, vy: 0, r: BALL_R, wait: 5 };
  stillFor = 0;
  anchorX = ball.x;
  anchorY = ball.y;
}

// A new mouth for this drop. It stays below the ball and inside the field,
// clear of the lines where a ball is already out, so the opening can be reached.
function placeCup() {
  const leftMin = -440;
  const leftMax = 440 - CUP_W;
  const rimMin = -300;
  const rimMax = 420 - CUP_D;
  const left = leftMin + Math.random() * (leftMax - leftMin);
  const rim = rimMin + Math.random() * (rimMax - rimMin);
  CUP.left = left;
  CUP.right = left + CUP_W;
  CUP.rim = rim;
  CUP.floor = rim + CUP_D;
  basketWalls[0].x1 = left;
  basketWalls[0].y1 = rim;
  basketWalls[0].x2 = left;
  basketWalls[0].y2 = CUP.floor;
  basketWalls[1].x1 = CUP.right;
  basketWalls[1].y1 = rim;
  basketWalls[1].x2 = CUP.right;
  basketWalls[1].y2 = CUP.floor;
}

// The part of each path that is on screen right now, matching drawUpToU.
// A stroke that has not been revealed yet is not something the ball can hit.
function visibleSegments() {
  const segs = [];
  if (!drawing) return segs;
  for (const p of drawing.paths) {
    if (clock < p.start) continue;
    const u = penU(p);
    const pts = p.pts;
    const count = pts.length / 2;
    if (count < 2 || u <= 0) continue;
    const nsegs = count - 1;
    const f = u * nsegs;
    const k = Math.min(nsegs, Math.floor(f));
    const rad = Math.max(1, p.thickness / 2);
    for (let i = 0; i < k; i++) {
      segs.push({
        x1: pts[2 * i],
        y1: pts[2 * i + 1],
        x2: pts[2 * i + 2],
        y2: pts[2 * i + 3],
        rad,
      });
    }
    const frac = f - k;
    if (k < nsegs && frac > 0) {
      const x1 = pts[2 * k];
      const y1 = pts[2 * k + 1];
      const x2 = pts[2 * k + 2];
      const y2 = pts[2 * k + 3];
      segs.push({
        x1,
        y1,
        x2: x1 + (x2 - x1) * frac,
        y2: y1 + (y2 - y1) * frac,
        rad,
      });
    }
  }
  return segs;
}

function stepGame(dt) {
  if (over || !started) return;
  if (!ball) {
    hold -= dt;
    if (hold <= 0) spawnBall();
    return;
  }
  if (ball.wait > 0) {
    ball.wait -= dt;
    if (ball.wait < 0) ball.wait = 0;
    return;
  }
  // Rebuild from the clock the last frame painted, so the ball meets the ink
  // that is actually showing, including a line that is still growing.
  segments = visibleSegments();
  const steps = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / steps;
  for (let s = 0; s < steps; s++) {
    if (!ball) return;
    ball.vy += GRAVITY * h;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > MAX_SPEED) {
      ball.vx *= MAX_SPEED / speed;
      ball.vy *= MAX_SPEED / speed;
    }
    ball.x += ball.vx * h;
    ball.y += ball.vy * h;
    for (let n = 0; n < 3; n++) {
      for (const seg of segments) collide(ball, seg);
      for (const seg of basketWalls) collide(ball, seg);
    }
    // A kick applies once per edge the ball arrives at, not on every line
    // that shares that point.
    if (!ball.onEdge) {
      ball.edgeFree = (ball.edgeFree || 0) + h;
      if (ball.edgeFree > 0.15) ball.edgeKick = false;
    } else {
      ball.edgeFree = 0;
    }
    ball.onEdge = false;
    if (inBasket(ball)) {
      score += 1;
      ball = null;
      // Three baskets wins. The score does not climb past that.
      if (score >= 3) {
        score = 3;
        over = true;
      } else {
        hold = 0.4;
      }
      emitGame();
      return;
    }
    const moved = Math.hypot(ball.x - anchorX, ball.y - anchorY);
    if (moved < 10) stillFor += h;
    else {
      stillFor = 0;
      anchorX = ball.x;
      anchorY = ball.y;
    }
    // Settled on the lines without reaching the basket: the drop is over.
    if (ball.y > 520 || ball.x < -540 || ball.x > 540 || stillFor > 2.5) {
      lives -= 1;
      ball = null;
      if (lives <= 0) {
        lives = 0;
        over = true;
      } else {
        hold = 0.55;
      }
      emitGame();
      return;
    }
  }
}

function inBasket(b) {
  return b.x > CUP.left + 16 && b.x < CUP.right - 16 && b.y > CUP.rim + 40 && b.y < CUP.floor + 10;
}

function collide(b, seg) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const len2 = dx * dx + dy * dy;
  let t = 0;
  if (len2 > 0) {
    t = ((b.x - seg.x1) * dx + (b.y - seg.y1) * dy) / len2;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  const cx = seg.x1 + dx * t;
  const cy = seg.y1 + dy * t;
  let ox = b.x - cx;
  let oy = b.y - cy;
  const dist = Math.hypot(ox, oy);
  const min = b.r + seg.rad;
  if (dist >= min) return;
  if (dist > 0.0001) {
    ox /= dist;
    oy /= dist;
  } else {
    ox = 0;
    oy = -1;
  }
  const pen = min - dist;
  b.x += ox * pen;
  b.y += oy * pen;
  // An endpoint of a line. Hitting one keeps the incoming speed and adds some.
  const atEdge = t <= 0 || t >= 1;
  if (atEdge) b.onEdge = true;
  const vn = b.vx * ox + b.vy * oy;
  if (vn < 0) {
    // Reflect the full speed into the line. The old response kept only a
    // quarter of it and then shaved off the speed along the line.
    b.vx -= 2 * vn * ox;
    b.vy -= 2 * vn * oy;
    if (atEdge && !b.edgeKick) {
      b.vx *= 1.3;
      b.vy *= 1.3;
      b.edgeKick = true;
    }
  }
}

function drawBasket() {
  ctx.beginPath();
  ctx.moveTo(CUP.left, CUP.rim);
  ctx.lineTo(CUP.left, CUP.floor);
  ctx.lineTo(CUP.right, CUP.floor);
  ctx.lineTo(CUP.right, CUP.rim);
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#7dcea0";
  ctx.stroke();
}

function drawBall() {
  if (!ball) return;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = "#f0c674";
  ctx.fill();
}

function drawStartPrompt() {
  if (started || over) return;
  ctx.font = "46px sans-serif";
  ctx.fillStyle = "#f0e6d0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Click to begin the ball drop", 0, -34);
  ctx.fillText("Score 3 to win", 0, 34);
}

function drawCountdown() {
  if (!ball || ball.wait <= 0) return;
  ctx.font = "220px sans-serif";
  ctx.fillStyle = "#f0c674";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(Math.ceil(ball.wait)), 0, 0);
}

