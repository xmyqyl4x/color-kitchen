import { openWorkspaceDatabase } from '../browser/database.js';
import type { GradientDocument, PaletteDocument } from '../browser/document.js';
import { createGradientEditing } from '../browser/editing.js';
import { workspaceRepository } from '../browser/repository.js';
import { colorCss } from '../color/css.js';
import { toHex } from '../color/convert.js';
import { colorName } from '../color/name.js';
import { parseColor } from '../color/parse.js';
import { prepareGradient, type Gradient, type GradientStop } from '../gradient/gradient.js';
import { collectionText } from './collection-text.js';
import { readActiveDraft, readGradientDraft, storeActivePalette, storeGradientDraft } from './draft.js';
import { colorInput } from './color-controls.js';
import { openExportDrawer } from './export-drawer.js';
import { createGradientPreview } from './gradient-preview.js';
import { gradientText } from './gradient-tools-text.js';
import { screenTitle } from './strings.js';
import { clientLocale, get, node, press } from './ui.js';

const locale = clientLocale();
const t = (key: Parameters<typeof gradientText>[1]) => gradientText(locale, key);
const c = (key: Parameters<typeof collectionText>[1]) => collectionText(locale, key);
const studio = !!document.querySelector('[data-gradient-mode="gradient-studio"]');
const select = (id: string) => get<HTMLSelectElement>(id);
const input = (id: string) => get<HTMLInputElement>(id);
const text = get<HTMLTextAreaElement>('gr-css');
const preview = get('gr-preview');
const status = get('gr-status');
const initial: GradientDocument = readGradientDraft() ?? { kind: 'gradient', schemaVersion: 1, id: crypto.randomUUID(),
  name: screenTitle(locale, 'gradient-studio'), revision: 1, updatedAt: Date.now(), type: 'linear', angle: 90, interpolation: 'srgb',
  stops: ['#213C35', '#6F8F7B', '#E4B363'].map((color, index) => ({ id: 'stop-' + index, position: index / 2, color: parseColor(color) })) };
const api = createGradientEditing(initial);
const snapshot = () => api.snapshot().document;
const count = () => studio ? 5 : input('gr-count').valueAsNumber;
const percentages = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });
let activeStopId: string | null = null;
function allowed(action: () => void) {
  try { action(); } catch { status.textContent = t('invalid'); }
}
function highlightActiveStop(stopId: string | null) {
  activeStopId = stopId;
  if (!studio) return;
  for (const row of get('gr-stops').querySelectorAll<HTMLElement>('fieldset[data-stop]')) {
    row.dataset.stopActive = String(row.dataset.stop === stopId);
  }
}
function syncStopPositionInputs(stops: readonly GradientStop[], preserveActive = false) {
  const container = get('gr-stops');
  for (const stop of stops) {
    const field = container.querySelector<HTMLInputElement>(`[data-stop-focus="${stop.id}:position"]`);
    if (field && (!preserveActive || document.activeElement !== field)) {
      field.value = String(Math.round(stop.position * 1000) / 10);
    }
  }
}
function write(gradient: Gradient, redraw = true, preserveActive = false) {
  api.edit({ type: 'replace', gradient }, api.snapshot().version);
  render(redraw, preserveActive);
}

const interactivePreview = studio ? createGradientPreview({
  preview,
  readout: get('gr-readout'),
  hint: get('gr-hint'),
  locale,
  getGradient: snapshot,
  onChange: (gradient, redraw, stopId) => allowed(() => {
    write(gradient, redraw, false);
    if (stopId) highlightActiveStop(stopId);
  }),
  onSelectStop: highlightActiveStop,
}) : null;

function drawStops(stops: readonly GradientStop[]) {
  const target = get('gr-stops');
  const previous = (document.activeElement as HTMLElement | null)?.dataset.stopFocus;
  target.replaceChildren(...stops.map((stop, index) => {
    const row = node('fieldset');
    row.dataset.stop = stop.id;
    row.dataset.stopActive = String(activeStopId === stop.id);
    const legend = node('legend', t('stop') + ' ' + (index + 1) + ' · ' + colorName(stop.color, locale));
    row.append(legend);
    const fields = node('div', undefined, 'gradient-stop');
    const addField = (key: 'position' | 'color' | 'opacity', value: string, numeric: boolean) => {
      const label = node('label', t(key));
      const control = node('input');
      control.type = numeric ? 'number' : 'text';
      control.value = value;
      if (numeric) { control.min = '0'; control.max = '100'; control.step = 'any'; }
      control.dataset.stopFocus = stop.id + ':' + key;
      label.append(control);
      fields.append(label);
      return control;
    };
    const position = addField('position', String(Math.round(stop.position * 1000) / 10), true);
    const color = addField('color', colorCss(stop.color), false);
    const refreshColor = colorInput(color);
    const opacity = addField('opacity', String(Math.round(stop.color.alpha * 1000) / 10), true);
    const change = (fromColor: boolean, live = false) => {
      const apply = () => {
        const posVal = position.valueAsNumber;
        const opVal = opacity.valueAsNumber;
        if (!position.validity.valid || !opacity.validity.valid ||
            !Number.isFinite(posVal) || posVal < 0 || posVal > 100 ||
            !Number.isFinite(opVal) || opVal < 0 || opVal > 100) {
          if (live) return;
          throw new RangeError('Invalid stop.');
        }
        let parsed;
        try {
          parsed = parseColor(color.value);
        } catch (error) {
          if (live) return;
          throw error;
        }
        const next = { id: stop.id, position: posVal / 100,
          color: { ...parsed, alpha: fromColor ? parsed.alpha : opVal / 100 } };
        const current = snapshot();
        const updated = current.stops.map(item => item.id === next.id ? next : item).sort((a, b) => a.position - b.position);
        const reordered = updated.some((item, idx) => item.id !== current.stops[idx]!.id);
        write({ ...current, stops: updated }, reordered, live);
        if (!reordered) {
          if (!live || document.activeElement !== color) color.value = colorCss(next.color);
          if (!live || document.activeElement !== opacity) opacity.value = String(Math.round(next.color.alpha * 1000) / 10);
          const updatedIndex = updated.findIndex(item => item.id === stop.id);
          legend.textContent = t('stop') + ' ' + ((updatedIndex >= 0 ? updatedIndex : index) + 1) + ' · ' + colorName(next.color, locale);
          refreshColor();
        }
      };
      if (live) {
        try { apply(); } catch { /* ignore incomplete values while typing */ }
      } else {
        allowed(apply);
      }
    };
    row.addEventListener('focusin', () => {
      highlightActiveStop(stop.id);
      interactivePreview?.selectStop(stop.id);
    });
    position.addEventListener('input', () => change(false, true));
    opacity.addEventListener('input', () => change(false, true));
    color.addEventListener('input', () => change(true, true));
    position.addEventListener('change', () => change(false, false));
    opacity.addEventListener('change', () => change(false, false));
    color.addEventListener('change', () => change(true, false));
    const remove = press(t('remove'), () => allowed(() => {
      const current = snapshot();
      write({ ...current, stops: current.stops.filter(item => item.id !== stop.id) });
      get('gr-add').focus();
    }));
    remove.disabled = stops.length <= 2;
    row.append(fields, remove);
    return row;
  }));
  if (previous) [...target.querySelectorAll<HTMLElement>('[data-stop-focus]')].find(el => el.dataset.stopFocus === previous)?.focus();
}

function setFieldValue(field: HTMLInputElement, value: string, preserveActive: boolean) {
  if (preserveActive && document.activeElement === field) return;
  field.value = value;
}

function render(redraw = true, preserveActive = false) {
  const current = snapshot();
  const css = api.css();
  preview.style.backgroundImage = css;
  text.value = css;
  select('gr-space').value = current.interpolation;
  select('gr-hue').value = current.huePath ?? 'shorter';
  select('gr-hue').disabled = current.interpolation !== 'oklch';
  if (studio) {
    select('gr-type').value = current.type;
    setFieldValue(input('gr-angle'), String(current.angle ?? (current.type === 'linear' ? 180 : 0)), preserveActive);
    setFieldValue(input('gr-center-x'), String(Math.round((current.center?.[0] ?? 0.5) * 1000) / 10), preserveActive);
    setFieldValue(input('gr-center-y'), String(Math.round((current.center?.[1] ?? 0.5) * 1000) / 10), preserveActive);
    input('gr-angle').disabled = current.type === 'radial';
    input('gr-center-x').disabled = input('gr-center-y').disabled = current.type === 'linear';
    get<HTMLButtonElement>('gr-add').disabled = current.stops.length >= 12;
    if (redraw) drawStops(current.stops);
    else syncStopPositionInputs(current.stops, preserveActive);
    interactivePreview?.sync(current);
  } else {
    const swatches = api.sample(count());
    get('gr-samples').replaceChildren(...swatches.map(sample => {
      const item = node('li', undefined, 'image-color');
      const tile = node('span');
      const hex = toHex(sample.color).hex;
      tile.style.backgroundColor = colorCss(sample.color);
      item.append(tile, node('p', colorName(sample.color, locale), 'color-name'), node('code', hex), node('p', percentages.format(sample.position)));
      return item;
    }));
  }
  status.textContent = storeGradientDraft(current) ? '' : c('storage');
}

function settings(live = false) {
  const current = snapshot();
  const nextType = studio ? select('gr-type').value as Gradient['type'] : current.type;
  const angleField = studio ? input('gr-angle') : null;
  const cxField = studio ? input('gr-center-x') : null;
  const cyField = studio ? input('gr-center-y') : null;
  let angle = current.angle;
  let center = current.center;
  if (studio && angleField && cxField && cyField) {
    if (nextType !== 'radial') {
      const rawAngle = angleField.valueAsNumber;
      if (!Number.isFinite(rawAngle)) {
        if (live) return;
        throw new RangeError('Invalid angle.');
      }
      angle = rawAngle;
    }
    if (nextType !== 'linear') {
      const rawCx = cxField.valueAsNumber;
      const rawCy = cyField.valueAsNumber;
      if (!Number.isFinite(rawCx) || rawCx < 0 || rawCx > 100 || !Number.isFinite(rawCy) || rawCy < 0 || rawCy > 100) {
        if (live) return;
        throw new RangeError('Invalid center.');
      }
      center = [rawCx / 100, rawCy / 100] as const;
    }
  }
  write({
    ...current,
    type: nextType,
    interpolation: select('gr-space').value as Gradient['interpolation'],
    huePath: select('gr-hue').value as Gradient['huePath'],
    ...(studio ? { angle, center } : {}),
  }, false, live);
}
for (const id of ['gr-space', 'gr-hue', ...(studio ? ['gr-type', 'gr-angle', 'gr-center-x', 'gr-center-y'] : [])]) {
  get(id).addEventListener('change', () => allowed(() => settings(false)));
}
if (studio) {
  for (const id of ['gr-angle', 'gr-center-x', 'gr-center-y']) {
    get(id).addEventListener('input', () => {
      try { settings(true); } catch { /* ignore incomplete input mid-typing */ }
    });
  }
}
get('gr-reverse').addEventListener('click', () => allowed(() => {
  api.edit({ type: 'reverse' }, api.snapshot().version); render();
}));
get('gr-export').addEventListener('click', () => openExportDrawer(locale, snapshot()));
if (studio) {
  get('gr-add').addEventListener('click', () => allowed(() => {
    const current = snapshot();
    const stops = [...current.stops, { id: crypto.randomUUID(), position: 0.5, color: prepareGradient(current)(0.5) }]
      .sort((a, b) => a.position - b.position);
    write({ ...current, stops });
  }));
  const save = get<HTMLButtonElement>('gr-save');
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      const db = await openWorkspaceDatabase();
      try {
        await workspaceRepository(db).saveDocument({ ...snapshot(), id: crypto.randomUUID() }, { expectedRevision: null, updatedAt: Date.now() });
        status.textContent = t('saved');
      } finally { db.close(); }
    } catch { status.textContent = c('storage'); }
    finally { save.disabled = false; }
  });
} else {
  input('gr-count').addEventListener('change', () => allowed(() => render()));
  get('gr-use').addEventListener('click', () => allowed(() => {
    const current = readActiveDraft();
    if (current && current.saved?.editRevision !== current.document.revision && !confirm(c('confirmOpen'))) return;
    const next: PaletteDocument = { kind: 'palette', schemaVersion: 1, revision: 1, id: crypto.randomUUID(),
      name: snapshot().name, updatedAt: Date.now(), palette: { roles: {}, swatches: api.sample(count()).map((sample, index) =>
        ({ id: 'step-' + index, color: sample.color, locked: false })) } };
    if (storeActivePalette(next)) location.href = '/' + locale + '/palette-studio';
    else status.textContent = c('storage');
  }));
}
render();
