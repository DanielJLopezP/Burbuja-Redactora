'use strict';

const bubble = document.getElementById('bubble');
let dragging = false;
let moved = 0;
let offsetX = 0;
let offsetY = 0;

bubble.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  dragging = true;
  moved = 0;
  offsetX = e.clientX;
  offsetY = e.clientY;
});

window.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  moved += Math.abs(e.movementX) + Math.abs(e.movementY);
  window.api.bubbleMove(e.screenX - offsetX, e.screenY - offsetY);
});

window.addEventListener('mouseup', (e) => {
  if (!dragging || e.button !== 0) return;
  dragging = false;
  if (moved < 6) window.api.bubbleClick();
});

window.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  window.api.bubbleMenu();
});
