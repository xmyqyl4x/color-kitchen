import { clampUnit } from '../color/convert.js';
import { wrapHue } from '../color/parse.js';
import { prepareGradient, type Gradient, type GradientBounds, type GradientStop } from './gradient.js';

export type Point = Readonly<{ x: number; y: number }>;

export type StopMarker = Readonly<{
  id: string;
  index: number;
  position: number;
  x: number;
  y: number;
}>;

export type GradientOverlayLayout = Readonly<{
  type: Gradient['type'];
  center: Point;
  lineStart: Point;
  lineEnd: Point;
  angleHandle?: Point;
  ringRadius?: number;
  stops: readonly StopMarker[];
}>;

const defaultPadding = 22;

function roundPercent(unit: number) {
  return Math.round(clampUnit(unit) * 1000) / 1000;
}

function roundWholePercent(unit: number) {
  return Math.round(clampUnit(unit) * 100) / 100;
}

function roundAngle(degrees: number) {
  const normalized = wrapHue(Math.round(degrees));
  return normalized === 360 ? 0 : normalized;
}

function directionVector(angleDegrees: number) {
  const radians = wrapHue(angleDegrees) * Math.PI / 180;
  return { dx: Math.sin(radians), dy: -Math.cos(radians) };
}

function rayDistanceToPaddedBox(origin: Point, dx: number, dy: number, bounds: GradientBounds, pad: number) {
  const minX = Math.min(pad, bounds.width / 2);
  const maxX = Math.max(bounds.width - pad, bounds.width / 2);
  const minY = Math.min(pad, bounds.height / 2);
  const maxY = Math.max(bounds.height - pad, bounds.height / 2);
  let limit = Infinity;
  if (Math.abs(dx) > 1e-6) {
    const edgeX = dx > 0 ? maxX : minX;
    limit = Math.min(limit, (edgeX - origin.x) / dx);
  }
  if (Math.abs(dy) > 1e-6) {
    const edgeY = dy > 0 ? maxY : minY;
    limit = Math.min(limit, (edgeY - origin.y) / dy);
  }
  return Math.max(0, Number.isFinite(limit) ? limit : 0);
}

function clampPointToBox(point: Point, bounds: GradientBounds, pad: number): Point {
  const minX = Math.min(pad, bounds.width / 2);
  const maxX = Math.max(bounds.width - pad, bounds.width / 2);
  const minY = Math.min(pad, bounds.height / 2);
  const maxY = Math.max(bounds.height - pad, bounds.height / 2);
  return {
    x: Math.min(maxX, Math.max(minX, point.x)),
    y: Math.min(maxY, Math.max(minY, point.y)),
  };
}

function linearSegments(angleDegrees: number, bounds: GradientBounds, pad = defaultPadding) {
  const center: Point = { x: bounds.width / 2, y: bounds.height / 2 };
  const { dx, dy } = directionVector(angleDegrees);
  const halfX = Math.max(1, bounds.width / 2 - pad);
  const halfY = Math.max(1, bounds.height / 2 - pad);
  const tMax = Math.min(
    Math.abs(dx) > 1e-6 ? halfX / Math.abs(dx) : Infinity,
    Math.abs(dy) > 1e-6 ? halfY / Math.abs(dy) : Infinity,
  );
  const handleDist = Number.isFinite(tMax) ? tMax : Math.min(halfX, halfY);
  const stopDist = Math.max(16, handleDist - 34);
  return {
    center,
    dx,
    dy,
    handleDist,
    stopDist,
    lineStart: { x: center.x - dx * stopDist, y: center.y - dy * stopDist },
    lineEnd: { x: center.x + dx * stopDist, y: center.y + dy * stopDist },
    angleHandle: { x: center.x + dx * handleDist, y: center.y + dy * handleDist },
  };
}

function radialSegment(centerUnit: readonly [number, number], bounds: GradientBounds, pad = defaultPadding) {
  const center: Point = { x: bounds.width * clampUnit(centerUnit[0]), y: bounds.height * clampUnit(centerUnit[1]) };
  const clampedCenter = clampPointToBox(center, bounds, 14);
  const target: Point = {
    x: center.x <= bounds.width / 2 ? bounds.width - pad : pad,
    y: center.y <= bounds.height / 2 ? bounds.height - pad : pad,
  };
  const vx = target.x - clampedCenter.x;
  const vy = target.y - clampedCenter.y;
  const total = Math.hypot(vx, vy) || 1;
  const dx = vx / total;
  const dy = vy / total;
  const startOffset = Math.min(34, total * 0.26);
  const lineStart: Point = { x: clampedCenter.x + dx * startOffset, y: clampedCenter.y + dy * startOffset };
  const lineEnd: Point = { x: clampedCenter.x + dx * total, y: clampedCenter.y + dy * total };
  return { center: clampedCenter, lineStart, lineEnd, dx, dy, span: Math.max(1, total - startOffset) };
}

function conicGeometry(gradient: Gradient, bounds: GradientBounds, pad = defaultPadding) {
  const [cx, cy] = gradient.center ?? [0.5, 0.5];
  const center = clampPointToBox({ x: bounds.width * clampUnit(cx), y: bounds.height * clampUnit(cy) }, bounds, 16);
  const angle = wrapHue(gradient.angle ?? 0);
  const { dx, dy } = directionVector(angle);
  const preferredRing = Math.max(34, Math.min(Math.min(bounds.width, bounds.height) * 0.27, 70));
  const maxHandleDist = rayDistanceToPaddedBox(center, dx, dy, bounds, pad);
  const handleDist = Math.max(26, Math.min(preferredRing + 32, maxHandleDist));
  const angleHandle = clampPointToBox({ x: center.x + dx * handleDist, y: center.y + dy * handleDist }, bounds, pad);
  return { center, angle, dx, dy, ringRadius: preferredRing, angleHandle };
}

export function computeGradientOverlay(gradient: Gradient, bounds: GradientBounds, pad = defaultPadding): GradientOverlayLayout {
  if (gradient.type === 'linear') {
    const seg = linearSegments(gradient.angle ?? 180, bounds, pad);
    const stops = gradient.stops.map((stop, index) => ({
      id: stop.id,
      index,
      position: stop.position,
      x: seg.lineStart.x + (seg.lineEnd.x - seg.lineStart.x) * stop.position,
      y: seg.lineStart.y + (seg.lineEnd.y - seg.lineStart.y) * stop.position,
    }));
    return {
      type: 'linear',
      center: seg.center,
      lineStart: seg.lineStart,
      lineEnd: seg.lineEnd,
      angleHandle: seg.angleHandle,
      stops,
    };
  }

  if (gradient.type === 'radial') {
    const seg = radialSegment(gradient.center ?? [0.5, 0.5], bounds, pad);
    const stops = gradient.stops.map((stop, index) => ({
      id: stop.id,
      index,
      position: stop.position,
      x: seg.lineStart.x + (seg.lineEnd.x - seg.lineStart.x) * stop.position,
      y: seg.lineStart.y + (seg.lineEnd.y - seg.lineStart.y) * stop.position,
    }));
    return {
      type: 'radial',
      center: seg.center,
      lineStart: seg.lineStart,
      lineEnd: seg.lineEnd,
      stops,
    };
  }

  const conic = conicGeometry(gradient, bounds, pad);
  const stops = gradient.stops.map((stop, index) => {
    const stopAngle = conic.angle + stop.position * 360;
    const { dx, dy } = directionVector(stopAngle);
    const maxInside = rayDistanceToPaddedBox(conic.center, dx, dy, bounds, pad);
    const dist = Math.min(conic.ringRadius, Math.max(22, maxInside));
    const point = clampPointToBox({ x: conic.center.x + dx * dist, y: conic.center.y + dy * dist }, bounds, pad);
    return { id: stop.id, index, position: stop.position, x: point.x, y: point.y };
  });
  return {
    type: 'conic',
    center: conic.center,
    lineStart: conic.center,
    lineEnd: conic.angleHandle,
    angleHandle: conic.angleHandle,
    ringRadius: conic.ringRadius,
    stops,
  };
}

export function angleFromPoint(origin: Point, target: Point) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  if (Math.hypot(dx, dy) < 1e-4) return null;
  return roundAngle(Math.atan2(dx, -dy) * 180 / Math.PI);
}

export function centerFromPoint(point: Point, bounds: GradientBounds): readonly [number, number] {
  return [roundWholePercent(point.x / bounds.width), roundWholePercent(point.y / bounds.height)];
}

export function stopPositionFromPoint(gradient: Gradient, point: Point, bounds: GradientBounds, pad = defaultPadding) {
  if (gradient.type === 'linear') {
    const seg = linearSegments(gradient.angle ?? 180, bounds, pad);
    const vx = seg.lineEnd.x - seg.lineStart.x;
    const vy = seg.lineEnd.y - seg.lineStart.y;
    const denom = vx * vx + vy * vy || 1;
    const t = ((point.x - seg.lineStart.x) * vx + (point.y - seg.lineStart.y) * vy) / denom;
    return roundWholePercent(t);
  }
  if (gradient.type === 'radial') {
    const seg = radialSegment(gradient.center ?? [0.5, 0.5], bounds, pad);
    const vx = seg.lineEnd.x - seg.lineStart.x;
    const vy = seg.lineEnd.y - seg.lineStart.y;
    const denom = vx * vx + vy * vy || 1;
    const t = ((point.x - seg.lineStart.x) * vx + (point.y - seg.lineStart.y) * vy) / denom;
    return roundWholePercent(t);
  }
  const conic = conicGeometry(gradient, bounds, pad);
  const degrees = angleFromPoint(conic.center, point);
  if (degrees === null) return 0;
  return roundWholePercent(wrapHue(degrees - conic.angle) / 360);
}

export function applyCanvasPointer(gradient: Gradient, point: Point, bounds: GradientBounds): Gradient {
  if (gradient.type === 'linear') {
    const nextAngle = angleFromPoint({ x: bounds.width / 2, y: bounds.height / 2 }, point);
    return nextAngle === null ? gradient : { ...gradient, angle: nextAngle };
  }
  return { ...gradient, center: centerFromPoint(point, bounds) };
}

export function applyAngleHandlePointer(gradient: Gradient, point: Point, bounds: GradientBounds): Gradient {
  if (gradient.type === 'radial') return gradient;
  const origin: Point = gradient.type === 'linear'
    ? { x: bounds.width / 2, y: bounds.height / 2 }
    : { x: bounds.width * clampUnit((gradient.center ?? [0.5, 0.5])[0]), y: bounds.height * clampUnit((gradient.center ?? [0.5, 0.5])[1]) };
  const nextAngle = angleFromPoint(origin, point);
  return nextAngle === null ? gradient : { ...gradient, angle: nextAngle };
}

export function moveStopToPosition(gradient: Gradient, stopId: string, nextPosition: number): Readonly<{ gradient: Gradient; reordered: boolean }> {
  const clamped = roundPercent(nextPosition);
  const updated = gradient.stops
    .map(stop => stop.id === stopId ? { ...stop, position: clamped } : stop)
    .sort((a, b) => a.position - b.position);
  const reordered = updated.some((stop, index) => stop.id !== gradient.stops[index]!.id);
  return { gradient: { ...gradient, stops: updated }, reordered };
}

export function addStopAtPoint(gradient: Gradient, point: Point, bounds: GradientBounds, id: string): Gradient | null {
  if (gradient.stops.length >= 12) return null;
  const position = stopPositionFromPoint(gradient, point, bounds);
  const color = prepareGradient(gradient)(position);
  const nextStop: GradientStop = { id, position, color };
  const stops = [...gradient.stops, nextStop].sort((a, b) => a.position - b.position);
  return { ...gradient, stops };
}
