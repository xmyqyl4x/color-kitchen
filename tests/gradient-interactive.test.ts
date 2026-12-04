import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseColor } from '../src/color/parse.js';
import { gradientCss, type Gradient } from '../src/gradient/gradient.js';
import {
  addStopAtPoint,
  angleFromPoint,
  applyAngleHandlePointer,
  applyCanvasPointer,
  computeGradientOverlay,
  moveStopToPosition,
  stopPositionFromPoint,
} from '../src/gradient/interactive.js';

const baseStops = [
  { id: 'a', position: 0, color: parseColor('#213C35') },
  { id: 'b', position: 0.5, color: parseColor('#6F8F7B') },
  { id: 'c', position: 1, color: parseColor('#E4B363') },
] as const;

const bounds = { width: 400, height: 240 } as const;

test('linear overlay places stops along the direction axis inside bounds and clicking canvas rotates angle', () => {
  const linear: Gradient = { type: 'linear', angle: 90, interpolation: 'srgb', stops: baseStops };
  const layout = computeGradientOverlay(linear, bounds);
  assert.equal(layout.stops.length, 3);
  assert.equal(Math.round(layout.stops[1]!.x), 200);
  assert.equal(Math.round(layout.stops[1]!.y), 120);
  assert(layout.stops[0]!.x < layout.stops[1]!.x && layout.stops[1]!.x < layout.stops[2]!.x);
  assert(layout.angleHandle!.x > layout.stops[2]!.x);
  for (const point of [layout.angleHandle!, ...layout.stops]) {
    assert(point.x >= 0 && point.x <= bounds.width);
    assert(point.y >= 0 && point.y <= bounds.height);
  }

  // Click straight up from center -> 0deg, click bottom-right -> ~135deg
  const up = applyCanvasPointer(linear, { x: 200, y: 20 }, bounds);
  assert.equal(up.angle, 0);
  assert.match(gradientCss(up), /^linear-gradient\(0deg in srgb/);

  const diag = applyCanvasPointer(linear, { x: 260, y: 180 }, bounds);
  assert.equal(diag.angle, 135);
  assert.match(gradientCss(diag), /^linear-gradient\(135deg in srgb/);

  // Projecting a point back to stop position round-trips accurately
  const pos = stopPositionFromPoint(linear, { x: layout.stops[2]!.x, y: layout.stops[2]!.y }, bounds);
  assert.equal(pos, 1);
  const mid = stopPositionFromPoint(linear, { x: 200, y: 120 }, bounds);
  assert.equal(mid, 0.5);
});

test('radial overlay updates center from canvas click and maps stop dragging along the radial rail', () => {
  const radial: Gradient = { type: 'radial', center: [0.5, 0.5], interpolation: 'srgb', stops: baseStops };
  const moved = applyCanvasPointer(radial, { x: 100, y: 60 }, bounds);
  assert.deepEqual(moved.center, [0.25, 0.25]);
  assert.match(gradientCss(moved), /at 25% 25%/);

  const layout = computeGradientOverlay(moved, bounds);
  assert.equal(Math.round(layout.center.x), 100);
  assert.equal(Math.round(layout.center.y), 60);
  // Radial rail points toward farthest corner (bottom-right) so markers never clip off top-left
  assert(layout.lineEnd.x > layout.center.x && layout.lineEnd.y > layout.center.y);
  const draggedPos = stopPositionFromPoint(moved, {
    x: (layout.lineStart.x + layout.lineEnd.x) / 2,
    y: (layout.lineStart.y + layout.lineEnd.y) / 2,
  }, bounds);
  assert.equal(draggedPos, 0.5);
});

test('conic overlay updates center on canvas click, angle on arm drag, and stop position around the ring', () => {
  const conic: Gradient = { type: 'conic', angle: 0, center: [0.5, 0.5], interpolation: 'srgb', stops: baseStops };
  const moved = applyCanvasPointer(conic, { x: 280, y: 120 }, bounds);
  assert.deepEqual(moved.center, [0.7, 0.5]);

  const rotated = applyAngleHandlePointer(moved, { x: 340, y: 120 }, bounds);
  assert.equal(rotated.angle, 90);
  assert.match(gradientCss(rotated), /conic-gradient\(from 90deg at 70% 50%/);

  // At 90deg start angle, pointing straight down (180deg) is 90deg past start -> 25%
  const quarterPos = stopPositionFromPoint(rotated, { x: 280, y: 200 }, bounds);
  assert.equal(quarterPos, 0.25);

  const layout = computeGradientOverlay(rotated, bounds);
  for (const point of [layout.center, layout.angleHandle!, ...layout.stops]) {
    assert(point.x >= 0 && point.x <= bounds.width);
    assert(point.y >= 0 && point.y <= bounds.height);
  }
});

test('moveStopToPosition reorders cleanly and addStopAtPoint samples and caps at 12 stops', () => {
  const linear: Gradient = { type: 'linear', angle: 90, interpolation: 'srgb', stops: baseStops };
  const { gradient: slid, reordered } = moveStopToPosition(linear, 'b', 0.25);
  assert.equal(reordered, false);
  assert.equal(slid.stops[1]!.position, 0.25);

  const { gradient: crossed, reordered: didReorder } = moveStopToPosition(linear, 'a', 0.8);
  assert.equal(didReorder, true);
  assert.deepEqual(crossed.stops.map(s => s.id), ['b', 'a', 'c']);

  const added = addStopAtPoint(linear, { x: 240, y: 120 }, bounds, 'd');
  assert(added);
  assert.equal(added.stops.length, 4);
  assert(added.stops.some(s => s.id === 'd' && s.position > 0.5 && s.position < 1));

  // Caps at 12 stops
  const full: Gradient = {
    ...linear,
    stops: Array.from({ length: 12 }, (_, i) => ({ id: 's-' + i, position: i / 11, color: parseColor('#213C35') })),
  };
  assert.equal(addStopAtPoint(full, { x: 200, y: 120 }, bounds, 'extra'), null);
  assert.equal(angleFromPoint({ x: 100, y: 100 }, { x: 100, y: 100 }), null);
});
