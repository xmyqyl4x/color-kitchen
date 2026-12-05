import { colorCss } from '../color/css.js';
import { colorName } from '../color/name.js';
import { wrapHue } from '../color/parse.js';
import type { Gradient, GradientBounds } from '../gradient/gradient.js';
import {
  addStopAtPoint,
  applyAngleHandlePointer,
  applyCanvasPointer,
  computeGradientOverlay,
  moveStopToPosition,
  stopPositionFromPoint,
  type Point,
} from '../gradient/interactive.js';
import type { Locale } from '../model/locales.js';
import { gradientText } from './gradient-tools-text.js';

const svgNs = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) {
  const el = document.createElementNS(svgNs, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

type DragTarget =
  | { kind: 'canvas' }
  | { kind: 'angle' }
  | { kind: 'center' }
  | { kind: 'stop'; stopId: string };

export type GradientPreviewOptions = Readonly<{
  preview: HTMLElement;
  readout: HTMLElement;
  hint: HTMLElement;
  locale: Locale;
  getGradient: () => Gradient;
  onChange: (gradient: Gradient, redrawStops: boolean, activeStopId?: string) => void;
  onSelectStop: (stopId: string | null) => void;
}>;

export function createGradientPreview(options: GradientPreviewOptions) {
  const { preview, readout, hint, locale, getGradient, onChange, onSelectStop } = options;
  const t = (key: Parameters<typeof gradientText>[1]) => gradientText(locale, key);
  const percentFmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const degreeFmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  const guide = svgEl('svg', { class: 'gr-guide', 'aria-hidden': 'true' });
  const handlesLayer = document.createElement('div');
  handlesLayer.className = 'gr-handles';
  preview.replaceChildren(guide, handlesLayer);

  let selectedStopId: string | null = null;
  let drag: DragTarget | null = null;
  let activePointerId: number | null = null;
  let activeCaptureTarget: Element | null = null;
  let grabOffset: Point = { x: 0, y: 0 };
  let beforeCanvasClick: Gradient | null = null;
  let canvasMoved = false;
  let canvasClickOrigin: Point | null = null;
  let lastCanvasDownAt = 0;
  const stopButtons = new Map<string, HTMLButtonElement>();
  let centerButton: HTMLButtonElement | null = null;
  let angleButton: HTMLButtonElement | null = null;

  const getBounds = (): GradientBounds => {
    const rect = preview.getBoundingClientRect();
    return { width: Math.max(rect.width, 1), height: Math.max(rect.height, 1) };
  };

  const toLocalPoint = (event: PointerEvent | MouseEvent, clamp = false): Point => {
    const rect = preview.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (!clamp) return { x, y };
    return {
      x: Math.min(Math.max(0, x), Math.max(rect.width, 1)),
      y: Math.min(Math.max(0, y), Math.max(rect.height, 1)),
    };
  };

  const setActiveStop = (stopId: string | null) => {
    selectedStopId = stopId;
    onSelectStop(stopId);
  };

  const renderReadout = (gradient: Gradient) => {
    const nodes: (string | Node)[] = [t(gradient.type)];
    const sep = () => ' · ';
    const ltr = (value: string) => {
      const bdi = document.createElement('bdi');
      bdi.dir = 'ltr';
      bdi.textContent = value;
      return bdi;
    };
    const angle = wrapHue(gradient.angle ?? (gradient.type === 'linear' ? 180 : 0));
    const [cx, cy] = gradient.center ?? [0.5, 0.5];
    if (gradient.type === 'linear' || gradient.type === 'conic') {
      nodes.push(sep(), ltr(`${degreeFmt.format(angle === 360 ? 0 : angle)}°`));
    }
    if (gradient.type === 'radial' || gradient.type === 'conic') {
      nodes.push(sep(), `${t('center')} `, ltr(`${percentFmt.format(cx * 100)}%, ${percentFmt.format(cy * 100)}%`));
    }
    const activeIndex = selectedStopId ? gradient.stops.findIndex(s => s.id === selectedStopId) : -1;
    if (activeIndex >= 0) {
      const stop = gradient.stops[activeIndex]!;
      nodes.push(sep(), `${t('stop')} ${activeIndex + 1}`, sep(), colorName(stop.color, locale), sep(), ltr(`${percentFmt.format(stop.position * 100)}%`));
    }
    readout.replaceChildren(...nodes);
  };

  const applyPointer = (target: DragTarget, point: Point) => {
    const current = getGradient();
    const bounds = getBounds();
    if (target.kind === 'canvas') {
      const next = applyCanvasPointer(current, point, bounds);
      onChange(next, false);
      return;
    }
    if (target.kind === 'center') {
      const next = applyCanvasPointer(current, point, bounds);
      onChange(next, false);
      return;
    }
    if (target.kind === 'angle') {
      const next = applyAngleHandlePointer(current, point, bounds);
      onChange(next, false);
      return;
    }
    const nextPos = stopPositionFromPoint(current, point, bounds);
    const { gradient, reordered } = moveStopToPosition(current, target.stopId, nextPos);
    onChange(gradient, reordered, target.stopId);
  };

  const detachWindowDrag = () => {
    window.removeEventListener('pointermove', onWindowPointerMove);
    window.removeEventListener('pointerup', onWindowPointerUp);
    window.removeEventListener('pointercancel', onWindowPointerUp);
    window.removeEventListener('blur', onWindowBlur);
  };

  const endDrag = (pointerId?: number) => {
    if (!drag) return;
    const ended = drag;
    const capture = activeCaptureTarget;
    const releaseId = pointerId ?? activePointerId;
    drag = null;
    activePointerId = null;
    activeCaptureTarget = null;
    grabOffset = { x: 0, y: 0 };
    detachWindowDrag();
    delete preview.dataset.grDragging;
    if (capture && releaseId !== null) {
      try { capture.releasePointerCapture(releaseId); } catch { /* ignore */ }
    }
    if (ended.kind === 'stop') {
      onChange(getGradient(), false, ended.stopId);
    }
  };

  const onWindowPointerMove = (event: PointerEvent) => {
    if (!drag) return;
    if (activePointerId !== null && event.pointerId !== activePointerId) return;
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      endDrag(event.pointerId);
      return;
    }
    event.preventDefault();
    const raw = toLocalPoint(event, false);
    if (drag.kind === 'canvas' && canvasClickOrigin && Math.hypot(raw.x - canvasClickOrigin.x, raw.y - canvasClickOrigin.y) > 4) {
      canvasMoved = true;
    }
    applyPointer(drag, { x: raw.x + grabOffset.x, y: raw.y + grabOffset.y });
  };

  const onWindowPointerUp = (event: PointerEvent) => {
    if (!drag) return;
    if (activePointerId !== null && event.pointerId !== activePointerId) return;
    endDrag(event.pointerId);
  };

  const onWindowBlur = () => endDrag();

  const handleAnchorPoint = (target: DragTarget): Point | null => {
    if (target.kind === 'canvas' || target.kind === 'angle') return null;
    const current = getGradient();
    if (target.kind === 'stop' && current.type === 'conic') return null;
    const layout = computeGradientOverlay(current, getBounds());
    if (target.kind === 'center') return layout.center;
    const marker = layout.stops.find(item => item.id === target.stopId);
    return marker ? { x: marker.x, y: marker.y } : null;
  };

  const startDrag = (event: PointerEvent, target: DragTarget, captureTarget: Element) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    if (drag) endDrag();
    const raw = toLocalPoint(event, false);
    if (target.kind === 'canvas') {
      const clamped = toLocalPoint(event, true);
      const now = performance.now();
      const isSecondClick = Boolean(
        beforeCanvasClick && canvasClickOrigin && now - lastCanvasDownAt < 500 &&
        Math.hypot(clamped.x - canvasClickOrigin.x, clamped.y - canvasClickOrigin.y) <= 8,
      );
      if (isSecondClick) return;
      beforeCanvasClick = getGradient();
      canvasMoved = false;
      canvasClickOrigin = clamped;
      lastCanvasDownAt = now;
      grabOffset = { x: 0, y: 0 };
    } else {
      beforeCanvasClick = null;
      const anchor = handleAnchorPoint(target);
      grabOffset = anchor ? { x: anchor.x - raw.x, y: anchor.y - raw.y } : { x: 0, y: 0 };
    }
    drag = target;
    activePointerId = event.pointerId;
    activeCaptureTarget = captureTarget;
    preview.dataset.grDragging = target.kind;
    if (target.kind === 'stop') {
      setActiveStop(target.stopId);
      sync(getGradient());
    }
    window.addEventListener('pointermove', onWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    window.addEventListener('blur', onWindowBlur);
    try { captureTarget.setPointerCapture(event.pointerId); } catch { /* synthetic events may not have active pointerId */ }
    if (target.kind === 'canvas') {
      applyPointer(target, raw);
    }
  };

  const ensureCenterButton = () => {
    if (centerButton) return centerButton;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gr-handle gr-handle-center';
    btn.dataset.grHandle = 'center';
    const tag = document.createElement('span');
    tag.className = 'gr-handle-tag';
    tag.setAttribute('aria-hidden', 'true');
    btn.append(tag);
    btn.addEventListener('pointerdown', e => startDrag(e, { kind: 'center' }, btn));
    btn.addEventListener('keydown', event => {
      const step = event.shiftKey ? 0.05 : 0.02;
      const current = getGradient();
      const [cx, cy] = current.center ?? [0.5, 0.5];
      let nx = cx, ny = cy;
      if (event.key === 'ArrowLeft') nx = Math.max(0, Math.round((cx - step) * 100) / 100);
      else if (event.key === 'ArrowRight') nx = Math.min(1, Math.round((cx + step) * 100) / 100);
      else if (event.key === 'ArrowUp') ny = Math.max(0, Math.round((cy - step) * 100) / 100);
      else if (event.key === 'ArrowDown') ny = Math.min(1, Math.round((cy + step) * 100) / 100);
      else return;
      event.preventDefault();
      onChange({ ...current, center: [nx, ny] }, false);
    });
    centerButton = btn;
    return btn;
  };

  const ensureAngleButton = () => {
    if (angleButton) return angleButton;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gr-handle gr-handle-angle';
    btn.dataset.grHandle = 'angle';
    const arrow = svgEl('svg', { class: 'gr-angle-arrow', viewBox: '0 0 16 16', 'aria-hidden': 'true' });
    arrow.append(svgEl('path', {
      d: 'M8 2.25L12.75 7.5H9.6V13.75H6.4V7.5H3.25L8 2.25Z',
      fill: 'currentColor',
    }));
    const tag = document.createElement('span');
    tag.className = 'gr-handle-tag';
    tag.setAttribute('aria-hidden', 'true');
    btn.append(arrow, tag);
    btn.addEventListener('pointerdown', e => startDrag(e, { kind: 'angle' }, btn));
    btn.addEventListener('keydown', event => {
      const step = event.shiftKey ? 15 : 5;
      const current = getGradient();
      const base = current.angle ?? (current.type === 'linear' ? 180 : 0);
      let delta = 0;
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') delta = step;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') delta = -step;
      else return;
      event.preventDefault();
      const nextAngle = wrapHue(Math.round(base + delta));
      onChange({ ...current, angle: nextAngle === 360 ? 0 : nextAngle }, false);
    });
    angleButton = btn;
    return btn;
  };

  const ensureStopButton = (stopId: string) => {
    const existing = stopButtons.get(stopId);
    if (existing) return existing;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gr-handle gr-handle-stop';
    btn.dataset.grStopHandle = stopId;
    const fill = document.createElement('span');
    fill.className = 'gr-stop-fill';
    fill.setAttribute('aria-hidden', 'true');
    const tag = document.createElement('span');
    tag.className = 'gr-handle-tag';
    tag.setAttribute('aria-hidden', 'true');
    btn.append(fill, tag);
    btn.addEventListener('pointerdown', e => startDrag(e, { kind: 'stop', stopId }, btn));
    btn.addEventListener('focus', () => {
      setActiveStop(stopId);
      sync(getGradient());
    });
    btn.addEventListener('keydown', event => {
      const step = event.shiftKey ? 0.05 : 0.01;
      const current = getGradient();
      const stop = current.stops.find(item => item.id === stopId);
      if (!stop) return;
      let delta = 0;
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') delta = step;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') delta = -step;
      else return;
      event.preventDefault();
      const { gradient, reordered } = moveStopToPosition(current, stopId, stop.position + delta);
      onChange(gradient, reordered, stopId);
    });
    stopButtons.set(stopId, btn);
    return btn;
  };

  // Direct preview canvas pointer handling (click or drag anywhere on the gradient)
  preview.addEventListener('pointerdown', event => {
    if ((event.target as HTMLElement).closest('button')) return;
    startDrag(event, { kind: 'canvas' }, preview);
  });
  preview.addEventListener('dblclick', event => {
    if ((event.target as HTMLElement).closest('button')) return;
    const base = !canvasMoved && beforeCanvasClick ? beforeCanvasClick : getGradient();
    beforeCanvasClick = null;
    const id = crypto.randomUUID();
    const next = addStopAtPoint(base, toLocalPoint(event, true), getBounds(), id);
    if (!next) return;
    setActiveStop(id);
    onChange(next, true, id);
  });

  const sync = (gradient: Gradient) => {
    const bounds = getBounds();
    const layout = computeGradientOverlay(gradient, bounds);
    if (selectedStopId && !gradient.stops.some(s => s.id === selectedStopId)) {
      selectedStopId = null;
    }

    // Update SVG guide layer
    guide.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
    const shapes: SVGElement[] = [];
    const addDualLine = (x1: number, y1: number, x2: number, y2: number, dashed = false) => {
      const dash: Record<string, string> = dashed ? { 'stroke-dasharray': '5 4' } : {};
      shapes.push(svgEl('line', { x1, y1, x2, y2, class: 'gr-guide-shadow', ...dash }));
      shapes.push(svgEl('line', { x1, y1, x2, y2, class: 'gr-guide-line', ...dash }));
    };

    if (layout.type === 'linear') {
      addDualLine(layout.lineStart.x, layout.lineStart.y, layout.angleHandle!.x, layout.angleHandle!.y);
      shapes.push(svgEl('circle', { cx: layout.center.x, cy: layout.center.y, r: 3.5, class: 'gr-guide-origin' }));
    } else if (layout.type === 'radial') {
      addDualLine(layout.center.x, layout.center.y, layout.lineEnd.x, layout.lineEnd.y, true);
    } else {
      shapes.push(svgEl('circle', { cx: layout.center.x, cy: layout.center.y, r: layout.ringRadius!, class: 'gr-guide-ring-shadow' }));
      shapes.push(svgEl('circle', { cx: layout.center.x, cy: layout.center.y, r: layout.ringRadius!, class: 'gr-guide-ring' }));
      addDualLine(layout.center.x, layout.center.y, layout.angleHandle!.x, layout.angleHandle!.y);
    }
    guide.replaceChildren(...shapes);

    // Sync active handles without destroying buttons mid-drag
    const desiredButtons: HTMLButtonElement[] = [];

    if (layout.type === 'radial' || layout.type === 'conic') {
      const btn = ensureCenterButton();
      const [cx, cy] = gradient.center ?? [0.5, 0.5];
      const coords = `${percentFmt.format(cx * 100)}%, ${percentFmt.format(cy * 100)}%`;
      btn.style.transform = `translate(${layout.center.x}px, ${layout.center.y}px)`;
      btn.dataset.grTagFlip = layout.center.y < 42 ? 'below' : 'above';
      const tag = btn.querySelector<HTMLElement>('.gr-handle-tag');
      if (tag) tag.textContent = coords;
      btn.setAttribute('aria-label', `${t('centerHandle')}: ${coords}`);
      btn.title = btn.getAttribute('aria-label')!;
      desiredButtons.push(btn);
    }

    if ((layout.type === 'linear' || layout.type === 'conic') && layout.angleHandle) {
      const btn = ensureAngleButton();
      const angle = wrapHue(gradient.angle ?? (gradient.type === 'linear' ? 180 : 0));
      const cleanAngle = angle === 360 ? 0 : angle;
      const degText = `${degreeFmt.format(cleanAngle)}°`;
      btn.style.transform = `translate(${layout.angleHandle.x}px, ${layout.angleHandle.y}px)`;
      btn.dataset.grTagFlip = layout.angleHandle.y < 42 ? 'below' : 'above';
      const arrow = btn.querySelector<HTMLElement>('.gr-angle-arrow');
      if (arrow) arrow.style.transform = `rotate(${cleanAngle}deg)`;
      const tag = btn.querySelector<HTMLElement>('.gr-handle-tag');
      if (tag) tag.textContent = degText;
      btn.setAttribute('aria-label', `${t('angleHandle')}: ${degText}`);
      btn.title = btn.getAttribute('aria-label')!;
      desiredButtons.push(btn);
    }

    const activeIds = new Set(gradient.stops.map(s => s.id));
    for (const [id, btn] of stopButtons) {
      if (!activeIds.has(id)) {
        btn.remove();
        stopButtons.delete(id);
      }
    }

    for (const marker of layout.stops) {
      const stop = gradient.stops[marker.index]!;
      const btn = ensureStopButton(stop.id);
      const pct = `${percentFmt.format(stop.position * 100)}%`;
      const name = colorName(stop.color, locale);
      btn.style.transform = `translate(${marker.x}px, ${marker.y}px)`;
      btn.dataset.grStopActive = String(selectedStopId === stop.id);
      btn.dataset.grTagFlip = marker.y < 42 ? 'below' : 'above';
      const fill = btn.querySelector<HTMLElement>('.gr-stop-fill');
      if (fill) fill.style.backgroundColor = colorCss(stop.color);
      const tag = btn.querySelector<HTMLElement>('.gr-handle-tag');
      if (tag) tag.textContent = pct;
      const label = `${t('stop')} ${marker.index + 1} · ${name} · ${pct}`;
      btn.setAttribute('aria-label', label);
      btn.title = label;
      desiredButtons.push(btn);
    }

    // Reconcile DOM children minimally so pointer capture and focus remain intact
    for (const child of [...handlesLayer.children]) {
      if (!desiredButtons.includes(child as HTMLButtonElement)) child.remove();
    }
    for (const btn of desiredButtons) {
      if (btn.parentElement !== handlesLayer) handlesLayer.append(btn);
    }

    renderReadout(gradient);
    hint.textContent = gradient.type === 'linear' ? t('hintLinear') : gradient.type === 'radial' ? t('hintRadial') : t('hintConic');
  };

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(() => sync(getGradient()));
    observer.observe(preview);
  }

  return {
    sync,
    selectStop(stopId: string | null) {
      selectedStopId = stopId;
      sync(getGradient());
    },
  };
}
