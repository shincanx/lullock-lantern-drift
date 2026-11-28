// Lullock — Lantern Drift: everything the eye sees.
// One canvas, one calm palette: a night sky, a dark river, a wooden wheel
// turning slowly, paper lanterns glowing warm against it. As lanterns dock,
// the whole scene darkens step by step — the veil thickens, the glows
// shrink, the stars fade — and the breathing cue closes the night with a
// single slow circle of light. No text lives on the canvas; the words are
// in the page, so they stay crisp and readable as the scene darkens.

import { CONFIG } from './config.js';
import { breathFullness } from './breath.js';
import { lanternWorldAngle } from './river.js';

const TAU = Math.PI * 2;

function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

// A seeded scatter of faint stars, fixed for the life of the page.
function makeStars(seed, count, width, height) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: next() * width,
      y: next() * height * 0.55,
      r: 0.6 + next() * 1.1,
      twinkle: next() * TAU,
      speed: 0.2 + next() * 0.5,
    });
  }
  return stars;
}

let starsCache = null;
let starsKey = '';

export function drawScene(ctx, river, breath, width, height) {
  const palette = CONFIG.palette;
  const dim = river.dim;
  const cx = width / 2;
  const cy = height * 0.46;
  const wheelRadius = Math.min(width, height) * 0.3;
  const postRadius = wheelRadius * 1.52;

  // --- sky and river ---
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.6, palette.skyBottom);
  sky.addColorStop(0.6, palette.riverTop);
  sky.addColorStop(1, palette.riverBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // --- stars, fading as the night deepens ---
  const key = `${river.seed}:${width}x${height}`;
  if (starsKey !== key) {
    starsCache = makeStars(river.seed, 90, width, height);
    starsKey = key;
  }
  for (const star of starsCache) {
    const twinkle = 0.5 + 0.5 * Math.sin(river.time * star.speed + star.twinkle);
    ctx.globalAlpha = (0.25 + 0.45 * twinkle) * (1 - dim * 0.7);
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // --- river ripples: slow rings drifting outward ---
  ctx.strokeStyle = palette.ripple;
  ctx.globalAlpha = 0.35 * (1 - dim * 0.5);
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const rippleY = height * (0.68 + i * 0.06);
    const rippleW = width * (0.2 + 0.12 * i);
    const wobble = Math.sin(river.time * 0.4 + i * 1.7) * 8;
    ctx.beginPath();
    ctx.ellipse(cx + wobble, rippleY, rippleW, 9 + i * 2, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // --- mooring posts: small wooden posts standing in the dark ---
  for (const lantern of river.lanterns) {
    const angle = lantern.postAngle;
    const px = cx + Math.cos(angle) * postRadius;
    const py = cy + Math.sin(angle) * postRadius;
    const near =
      river.hintLantern === lantern && river.phase === 'play';
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = palette.mooringWood;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-3, -26, 6, 52);
    ctx.beginPath();
    ctx.arc(0, -26, 5, 0, TAU);
    ctx.fill();
    if (near) {
      // The soft hint: this post is where the next lantern belongs.
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
      glow.addColorStop(0, 'rgba(245, 201, 138, 0.5)');
      glow.addColorStop(1, 'rgba(245, 201, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // --- the wheel: a wooden ring turning at a gentle pace ---
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(river.wheelAngle);
  ctx.strokeStyle = palette.wheelWoodDark;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = palette.wheelRim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius - 8, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius + 8, 0, TAU);
  ctx.stroke();
  // Six slow spokes, one per lantern.
  ctx.strokeStyle = palette.wheelWood;
  ctx.lineWidth = 5;
  for (let i = 0; i < CONFIG.lanternCount; i++) {
    const a = (i * TAU) / CONFIG.lanternCount;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * (wheelRadius - 6), Math.sin(a) * (wheelRadius - 6));
    ctx.stroke();
  }
  // The hub: a quiet moon of wood.
  ctx.fillStyle = palette.wheelWoodDark;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, TAU);
  ctx.fill();
  ctx.fillStyle = palette.lanternGlow;
  ctx.globalAlpha = 0.5 * (1 - dim * 0.6);
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // --- lanterns: warm paper lights riding the rim, or embers at rest ---
  for (const lantern of river.lanterns) {
    drawLantern(ctx, river, lantern, cx, cy, wheelRadius, postRadius);
  }

  // --- the dimming veil: the night itself, thickening one step at a time ---
  if (dim > 0) {
    ctx.fillStyle = `rgba(4, 6, 16, ${dim * 0.72})`;
    ctx.fillRect(0, 0, width, height);
  }

  // --- the breathing cue: one slow circle of light ---
  if (river.phase === 'breathe' || river.phase === 'goodnight') {
    const fullness = breath.done ? 0 : breathFullness(breath);
    const base = Math.min(width, height) * 0.16;
    const radius = base + fullness * base * 0.55;
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 1.9);
    glow.addColorStop(0, 'rgba(245, 201, 138, 0.34)');
    glow.addColorStop(0.55, 'rgba(245, 201, 138, 0.12)');
    glow.addColorStop(1, 'rgba(245, 201, 138, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.9, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 224, 208, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
  }
}

function drawLantern(ctx, river, lantern, cx, cy, wheelRadius, postRadius) {
  const palette = CONFIG.palette;
  const dim = river.dim;
  const sway =
    Math.sin(river.time * lantern.swaySpeed + lantern.swayPhase) * 0.03;

  // Where the lantern is: on the rim, gliding out, or at rest on its post.
  let x;
  let y;
  let glowScale = 1;
  if (lantern.docked) {
    x = cx + Math.cos(lantern.postAngle) * postRadius;
    y = cy + Math.sin(lantern.postAngle) * postRadius;
    glowScale = 0.45;
  } else if (lantern.docking) {
    const t = easeInOut(Math.min(1, lantern.dockProgress));
    const rimAngle = lanternWorldAngle(river, lantern);
    const rimX = cx + Math.cos(rimAngle) * wheelRadius;
    const rimY = cy + Math.sin(rimAngle) * wheelRadius;
    const postX = cx + Math.cos(lantern.postAngle) * postRadius;
    const postY = cy + Math.sin(lantern.postAngle) * postRadius;
    x = rimX + (postX - rimX) * t;
    y = rimY + (postY - rimY) * t;
    glowScale = 1 - t * 0.55;
  } else {
    const angle = lanternWorldAngle(river, lantern) + sway;
    x = cx + Math.cos(angle) * wheelRadius;
    y = cy + Math.sin(angle) * wheelRadius;
  }

  const size = 30 * lantern.size;
  const glowRadius = size * 3.1 * glowScale * (1 - dim * 0.45) * lantern.warmth;
  const near = river.hintLantern === lantern && river.phase === 'play';

  // Its reflection on the river, a soft smear of warm light.
  ctx.save();
  ctx.globalAlpha = 0.16 * (1 - dim * 0.6) * glowScale;
  ctx.fillStyle = palette.lanternGlow;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 1.9, size * 0.5, size * 0.9, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // The glow itself.
  const glow = ctx.createRadialGradient(x, y, size * 0.2, x, y, glowRadius);
  const core = lantern.docked ? palette.emberGlow : palette.lanternGlow;
  glow.addColorStop(0, hexWithAlpha(core, 0.5 * lantern.warmth));
  glow.addColorStop(1, hexWithAlpha(core, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, glowRadius, 0, TAU);
  ctx.fill();

  // The paper body: a soft rounded lantern, ribs and all.
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lantern.docked ? '#d8a06a' : palette.lanternPaper;
  ctx.globalAlpha = lantern.docked ? 0.75 : 0.95;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.62, size * 0.78, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 1;
  for (const offset of [-0.32, 0, 0.32]) {
    ctx.beginPath();
    ctx.ellipse(offset * size, 0, size * 0.18, size * 0.74, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Caps top and bottom, and the little flame within.
  ctx.fillStyle = palette.mooringWood;
  ctx.fillRect(-size * 0.22, -size * 0.86, size * 0.44, size * 0.12);
  ctx.fillRect(-size * 0.22, size * 0.74, size * 0.44, size * 0.12);
  if (!lantern.docked) {
    const flicker = 0.85 + 0.15 * Math.sin(river.time * 3 + lantern.swayPhase * 5);
    ctx.fillStyle = `rgba(255, 214, 140, ${0.9 * flicker})`;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.16 * flicker, 0, TAU);
    ctx.fill();
  } else {
    // An ember at rest: a small coal of light.
    ctx.fillStyle = 'rgba(214, 120, 60, 0.9)';
    ctx.beginPath();
    ctx.arc(0, size * 0.1, size * 0.1, 0, TAU);
    ctx.fill();
  }
  if (near) {
    ctx.strokeStyle = 'rgba(245, 201, 138, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.85, size * 1.0, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function hexWithAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
