import { colorTools } from '../browser/editing.js';
import { colorCss } from '../color/css.js';
import { convertColor } from '../color/convert.js';
import { colorName, nearestCssNamedColor } from '../color/name.js';
import { parseColor } from '../color/parse.js';
import type { ColorValue } from '../model/color.js';
import { colorChip, colorCode, colorInput, colorSelect } from './color-controls.js';
import { readActivePalette } from './draft.js';
import { colorToolsText } from './color-tools-text.js';
import { studioRoles, studioText } from './studio-text.js';
import { clientLocale, get, node } from './ui.js';

const locale = clientLocale();
const t = (key: Parameters<typeof colorToolsText>[1]) => colorToolsText(locale, key);
const contrast = document.querySelector<HTMLElement>('[data-color-mode]')?.dataset.colorMode === 'contrast';
const input = (id: string) => get<HTMLInputElement>(id);
const select = (id: string) => get<HTMLSelectElement>(id);
const action = (id: string) => get<HTMLButtonElement>(id);
const output = get('color-result');
const status = get('color-status');
const form = get<HTMLFormElement>('color-form');
const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
const ratioFormat = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function colorTile(color: ColorValue, heading: string, subtitle?: string) {
  const tile = node('div', undefined, 'color-tile');
  const strip = node('span');
  strip.style.backgroundColor = colorCss(color);
  tile.append(strip, node('p', heading, 'color-tile-title'));
  if (subtitle) tile.append(node('p', subtitle, 'color-name'));
  tile.append(node('code', colorTools.inspect(color).hex.hex));
  return tile;
}
function value(field: HTMLInputElement) {
  try {
    const result = parseColor(field.value);
    field.removeAttribute('aria-invalid');
    return result;
  } catch (error) {
    field.setAttribute('aria-invalid', 'true');
    throw error;
  }
}
function run(work: () => void) {
  try { work(); } catch { status.textContent = t('invalid'); }
}

function mountContrast() {
  const foreground = input('contrast-foreground');
  const background = input('contrast-background');
  const base = input('contrast-backing');
  const fgChoice = select('contrast-fg-swatch');
  const bgChoice = select('contrast-bg-swatch');
  const draft = readActivePalette();
  const palette = draft?.palette ?? { roles: {} as Record<string, string>,
    swatches: ['#213C35', '#6F8F7B', '#E4B363', '#E9DED0', '#F8F5EF'].map((hex, index) => ({ id: 'starter-' + index, color: parseColor(hex) })) };
  const swatches = new Map(palette.swatches.map(item => [item.id, item.color]));
  let pending: ReturnType<typeof colorTools.suggestForeground> = null;
  const undo: { value: string; swatch: string }[] = [];
  const inputs = [foreground, background, base].map(field => colorInput(field));
  const pickers = [[fgChoice, foreground, ['text', 'on-primary']], [bgChoice, background, ['background', 'surface']]] as const;
  const refreshPickers = pickers.map(([selection, field, roles]) => {
    for (const [id, color] of swatches) {
      const assigned = studioRoles.filter(role => palette.roles[role] === id).map(role => studioText(locale, role));
      selection.add(new Option(colorName(color, locale) + ' · ' + colorCode(color) + (assigned.length ? ' · ' + assigned.join(', ') : ''), id));
    }
    const assigned = roles.find(role => palette.roles[role] && swatches.has(palette.roles[role]!));
    if (assigned) {
      selection.value = palette.roles[assigned]!;
      field.value = colorCode(swatches.get(selection.value)!);
    } else {
      selection.value = [...swatches].find(([, color]) => colorCode(color) === field.value)?.[0] ?? '';
    }
    const picker = colorSelect(selection, value => swatches.get(value));
    selection.addEventListener('change', () => {
      const color = swatches.get(selection.value);
      if (color) field.value = colorCode(color);
      else field.focus();
      run(render);
    });
    field.addEventListener('input', () => { selection.value = ''; picker.refresh(); });
    return picker.refresh;
  });

  const pair = () => [value(foreground), value(background), base.value.trim() ? value(base) : undefined] as const;
  function render() {
    for (const refresh of [...inputs, ...refreshPickers]) refresh();
    pending = null;
    action('contrast-apply').disabled = true;
    const result = colorTools.checkContrast(...pair());
    const heading = node('h2', ratioFormat.format(result.ratio) + ' : 1');
    heading.id = 'contrast-ratio';
    const tiles = node('div', undefined, 'color-results');
    tiles.append(
      colorTile(result.foreground, t('foreground'), colorName(result.foreground, locale)),
      colorTile(result.background, t('background'), colorName(result.background, locale)),
    );
    if (result.backing) tiles.append(colorTile(result.backing, t('backing'), colorName(result.backing, locale)));
    const assessments = node('ul', undefined, 'contrast-assessments');
    for (const [type, levels] of [['normal', result.normal], ['large', result.large]] as const) {
      for (const [level, value] of Object.entries(levels)) {
        const row = node('li', t(type) + ' · ' + level.toUpperCase() + ' (' + number.format(value.threshold) + ':1) · ' +
          t(value.passes ? 'pass' : 'fail'));
        row.dataset.assessment = type + '-' + level;
        row.dataset.passes = String(value.passes);
        assessments.append(row);
      }
    }
    output.replaceChildren(heading, node('p', t('testScope') + (result.gamutMapped ? ' ' + t('gamut') : '')), tiles, assessments);
    status.textContent = '';
  }
  form.addEventListener('submit', event => { event.preventDefault(); run(render); });
  for (const field of [foreground, background, base]) field.addEventListener('input', () => {
    pending = null;
    action('contrast-apply').disabled = true;
    output.replaceChildren();
    status.textContent = '';
  });
  action('contrast-swap').addEventListener('click', () => {
    [foreground.value, background.value] = [background.value, foreground.value];
    [fgChoice.value, bgChoice.value] = [bgChoice.value, fgChoice.value];
    run(render);
  });
  action('contrast-fix').addEventListener('click', () => run(() => {
    render();
    const [fg, bg, backing] = pair();
    pending = colorTools.suggestForeground(fg, bg, { backing });
    if (!pending) { status.textContent = t('noFix'); return; }
    const tile = colorTile(pending.color, t('corrected') + ' · ' + ratioFormat.format(pending.ratio) + ' : 1', colorName(pending.color, locale));
    tile.id = 'suggested-color';
    output.append(tile);
    action('contrast-apply').disabled = false;
  }));
  action('contrast-apply').addEventListener('click', () => run(() => {
    if (!pending) return;
    undo.push({ value: foreground.value, swatch: fgChoice.value });
    foreground.value = colorCss(pending.color);
    fgChoice.value = '';
    action('contrast-undo').disabled = false;
    render();
  }));
  action('contrast-undo').addEventListener('click', () => run(() => {
    const earlier = undo.pop();
    if (earlier) {
      foreground.value = earlier.value;
      fgChoice.value = earlier.swatch;
    }
    action('contrast-undo').disabled = !undo.length;
    render();
  }));
  run(render);
}

function mountInspector() {
  const field = input('inspector-value');
  const refreshColor = colorInput(field);
  const mode = select('inspector-space');
  const channels = [0, 1, 2, 3].map(index => input('channel-' + index));
  type EyeDropperType = new () => { open(): Promise<{ sRGBHex: string }> };
  const EyeDropper = (window as Window & { EyeDropper?: EyeDropperType }).EyeDropper;
  const screen = action('inspector-screen');
  screen.disabled = !EyeDropper;
  if (!EyeDropper) status.textContent = t('screenUnavailable');
  let current = parseColor(field.value);
  const fragment = /^#color=(.*)$/.exec(location.hash)?.[1];
  if (fragment && fragment.length <= 500) {
    try { current = parseColor(decodeURIComponent(fragment)); field.value = colorCss(current); } catch { /* Keep visible default. */ }
  }
  function syncChannels() {
    const space = mode.value as ColorValue['space'] | 'hsl';
    const inspected = colorTools.inspect(current);
    const { hue, saturation, lightness } = inspected.hsl;
    const currentChannels = space === 'hsl' ? [hue, saturation * 100, lightness * 100] :
      space === 'oklch' ? inspected.oklch.components : space === 'display-p3' ?
        convertColor(current, 'display-p3').color.components : inspected.srgb.color.components;
    const labels = space === 'hsl' ? ['H (°)', 'S (%)', 'L (%)'] : space === 'oklch' ? ['L', 'C', 'H (°)'] : ['R (0–1)', 'G (0–1)', 'B (0–1)'];
    labels.forEach((label, index) => { get('channel-label-' + index).textContent = label; });
    [...currentChannels, current.alpha].forEach((amount, index) => { channels[index]!.value = String(amount); });
  }
  function render() {
    refreshColor();
    const inspected = colorTools.inspect(current);
    const { hue, saturation, lightness } = inspected.hsl;
    const nearest = nearestCssNamedColor(current, locale);
    const descriptions = node('dl', undefined, 'color-values');
    const rgb = inspected.srgb.color.components.map(value => number.format(value * 255)).join(' / ');
    for (const [label, value] of [['HEX', inspected.hex.hex], ['RGB', rgb],
      ['HSL', [hue, saturation * 100, lightness * 100].map(number.format).join(' / ')],
      ['OKLCH', inspected.oklch.components.map(number.format).join(' / ')], [t('alpha'), number.format(current.alpha)],
      [t('color'), inspected.css]] as const) {
      descriptions.append(node('dt', label), node('dd', value));
    }
    const named = node('dd');
    const namedToken = node('span', undefined, 'color-token');
    namedToken.append(colorChip(parseColor(nearest.hex)), node('span', nearest.name, 'color-name'), node('code', nearest.hex));
    named.append(namedToken, ' · ', node('code', nearest.keyword));
    descriptions.append(node('dt', t(nearest.exact ? 'exact' : 'nearest')), named);
    const tintColor = colorTools.tint(current, 0.4);
    const shadeColor = colorTools.shade(current, 0.4);
    const toneColor = colorTools.tone(current, 0.4);
    const alternate = node('div', undefined, 'color-results');
    alternate.append(
      colorTile(tintColor, t('tint'), colorName(tintColor, locale)),
      colorTile(shadeColor, t('shade'), colorName(shadeColor, locale)),
      colorTile(toneColor, t('tone'), colorName(toneColor, locale)),
    );
    const [l, c, h] = inspected.oklch.components;
    const complementary = colorTools.harmonyHues(h, 'complementary')[1]!;
    const harmonyColor: ColorValue = { space: 'oklch', components: [l, c, complementary], alpha: current.alpha };
    alternate.append(colorTile(harmonyColor, t('harmony'), colorName(harmonyColor, locale)));
    output.replaceChildren(colorTile(current, colorName(current, locale)), descriptions, node('h2', t('variants')), alternate);
    if (inspected.srgb.gamutMapped) output.append(node('p', t('gamut')));
    syncChannels();
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    run(() => { current = value(field); status.textContent = ''; render(); });
  });
  mode.addEventListener('change', syncChannels);
  for (const channel of channels) channel.addEventListener('change', () => run(() => {
    const [x, y, z, alpha] = channels.map(input => input.valueAsNumber);
    const source = mode.value === 'hsl' ? 'hsl(' + x + ' ' + y + '% ' + z + '% / ' + alpha + ')'
      : mode.value === 'oklch' ? 'oklch(' + [x, y, z].join(' ') + ' / ' + alpha + ')'
        : 'color(' + mode.value + ' ' + [x, y, z].join(' ') + ' / ' + alpha + ')';
    current = parseColor(source);
    field.value = colorCss(current);
    field.removeAttribute('aria-invalid');
    status.textContent = '';
    render();
  }));
  screen.addEventListener('click', async () => {
    if (!EyeDropper) return;
    const before = field.value;
    screen.disabled = true;
    try {
      const selected = parseColor((await new EyeDropper().open()).sRGBHex);
      if (field.value !== before) return;
      current = selected;
      field.value = colorTools.inspect(selected).hex.hex;
      status.textContent = '';
      render();
    } catch { status.textContent = t('cancelled'); }
    finally { screen.disabled = false; }
  });
  render();
}

if (contrast) mountContrast(); else mountInspector();
