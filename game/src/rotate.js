// Lullock — Lantern Drift: turning the wheel.
// Drag anywhere on the canvas, or hold the arrow keys. The wheel never
// hurries: its speed is capped low and eased, so even a hasty flick
// settles into a slow turn. Nothing here can be rushed, which is the point.

import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

function pointerAngle(canvas, x, y) {
  const rect = canvas.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return Math.atan2(y - cy, x - cx);
}

export function attachWheelInput(canvas, river, onFirstGesture) {
  let dragging = false;
  let lastAngle = 0;
  let gestured = false;

  function firstGesture() {
    if (!gestured) {
      gestured = true;
      if (onFirstGesture) onFirstGesture();
    }
  }

  function turnBy(delta) {
    // Clamp the speed: the wheel may turn, but only ever gently.
    const target = Math.max(
      -CONFIG.maxTurnSpeed,
      Math.min(CONFIG.maxTurnSpeed, delta),
    );
    river.wheelSpeed += (target - river.wheelSpeed) * CONFIG.turnEase;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (river.phase !== 'play') return;
    firstGesture();
    dragging = true;
    lastAngle = pointerAngle(canvas, event.clientX, event.clientY);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || river.phase !== 'play') return;
    const angle = pointerAngle(canvas, event.clientX, event.clientY);
    let delta = angle - lastAngle;
    if (delta > Math.PI) delta -= TAU;
    if (delta < -Math.PI) delta += TAU;
    lastAngle = angle;
    // A drag is a burst of small moves; scale it into a calm angular speed.
    turnBy(delta * 2.2);
  });

  function endDrag() {
    dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Arrow keys (or A / D) turn the wheel a slow step at a time.
  const held = new Set();
  window.addEventListener('keydown', (event) => {
    if (river.phase !== 'play') return;
    if (
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'a' ||
      event.key === 'A' ||
      event.key === 'd' ||
      event.key === 'D'
    ) {
      event.preventDefault();
      firstGesture();
      held.add(event.key);
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.key);
  });

  // The held keys feed the wheel every frame, at the same gentle cap.
  return function pumpKeys() {
    if (river.phase !== 'play') return;
    let direction = 0;
    if (held.has('ArrowLeft') || held.has('a') || held.has('A')) direction -= 1;
    if (held.has('ArrowRight') || held.has('d') || held.has('D')) direction += 1;
    if (direction !== 0) turnBy(direction * CONFIG.maxTurnSpeed * 0.55);
  };
}
