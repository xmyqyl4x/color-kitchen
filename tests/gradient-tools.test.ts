import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { webHttp } from '../src/web/http.js';
import { withBrowserPage } from './browser.js';
import { withHttp } from './http.js';

test('gradient keyboard editing retains coincident stops, samples the last stop at the edge, and opens the same palette', async () => {
  const site = webHttp({ async withClient() { throw new Error('Gradient editing is local.'); } });
  await withHttp(site, origin => withBrowserPage(async page => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(origin + '/en/gradient-studio');
    await page.locator('[data-stop]').nth(2).waitFor();
    await page.locator('#gr-add').press('Enter');
    const edge = page.locator('[data-stop]').nth(2).getByRole('textbox');
    await edge.fill('rgb(255 0 0 / .5)');
    await edge.blur();
    assert.match(await page.locator('#gr-css').inputValue(), /color\(srgb 1 0 0 \/ 0.5\) 50%/);
    await page.locator('#gr-other').press('Enter');
    await page.locator('#gr-samples li').nth(4).waitFor();
    const count = page.locator('#gr-count');
    await count.fill('3');
    await count.blur();
    const sample = await page.locator('#gr-samples code').allTextContents();
    assert.deepEqual(sample, ['#213C35', '#FF000080', '#E4B363']);
    await page.locator('#gr-reverse').press('Enter');
    assert.equal(await page.locator('#gr-samples code').first().textContent(), '#E4B363');
    await page.locator('#gr-reverse').press('Enter');
    await page.locator('#gr-use').press('Enter');
    await page.waitForURL('**/palette-studio');
    assert.equal(await page.locator('[data-control="step-1:value"]').inputValue(), 'color(srgb 1 0 0 / 0.5)');
    await page.goto(origin + '/en/gradient-studio');
    await page.locator('[data-stop]').nth(3).waitFor();
    await page.locator('#gr-type').selectOption('conic');
    await page.locator('#gr-export').click();
    await page.locator('#export-format').selectOption('svg');
    await page.locator('#export-download').click();
    await page.getByText('This gradient needs a PNG to preserve its appearance. Select PNG.').waitFor();
    await page.locator('#export-format').selectOption('png');
    const downloaded = page.waitForEvent('download');
    await page.locator('#export-download').click();
    assert.equal((await readFile((await (await downloaded).path())!)).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  }));
});

test('interactive gradient preview updates angle, center, stop positions, and CSS on click, drag, double-click, and keyboard input', async () => {
  const site = webHttp({ async withClient() { throw new Error('Gradient editing is local.'); } });
  await withHttp(site, origin => withBrowserPage(async page => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(origin + '/en/gradient-studio');
    await page.locator('#gr-preview [data-gr-stop-handle]').nth(2).waitFor();
    assert.equal(await page.locator('#gr-preview [data-gr-handle="angle"]').count(), 1);

    // 1. Click near top center of linear preview -> rotates gradient to ~0deg and updates CSS & readout
    const box = await page.locator('#gr-preview').boundingBox();
    assert(box && box.width > 100 && box.height > 100);
    await page.mouse.click(box.x + box.width / 2, box.y + 24);
    assert.equal(await page.locator('#gr-angle').inputValue(), '0');
    assert.match(await page.locator('#gr-css').inputValue(), /^linear-gradient\(0deg in srgb/);
    assert.match((await page.locator('#gr-readout').textContent()) ?? '', /Linear · 0°/);

    // 2. Focus middle stop handle and nudge with ArrowRight -> moves stop position and CSS live
    const midPin = page.locator('#gr-preview [data-gr-stop-handle="stop-1"]');
    await midPin.focus();
    await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await page.locator('[data-stop-focus="stop-1:position"]').inputValue(), '55');
    assert.match(await page.locator('#gr-css').inputValue(), /55%/);

    // 3. Double-click preview -> inserts a 4th stop with localized name and updates CSS
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height * 0.72);
    assert.equal(await page.locator('[data-stop]').count(), 4);
    assert.equal(await page.locator('#gr-preview [data-gr-stop-handle]').count(), 4);

    // 4. Switch to radial -> center handle appears; clicking preview moves Center X/Y and CSS
    await page.locator('#gr-type').selectOption('radial');
    await page.locator('#gr-preview [data-gr-handle="center"]').waitFor();
    await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25);
    assert.equal(await page.locator('#gr-center-x').inputValue(), '25');
    assert.equal(await page.locator('#gr-center-y').inputValue(), '25');
    assert.match(await page.locator('#gr-css').inputValue(), /at 25% 25%/);

    // 5. Switch to conic -> both center and angle handles exist; arrow key on angle handle rotates conic start angle
    await page.locator('#gr-type').selectOption('conic');
    const conicAngle = page.locator('#gr-preview [data-gr-handle="angle"]');
    await conicAngle.waitFor();
    await conicAngle.focus();
    await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await page.locator('#gr-angle').inputValue(), '15');
    assert.match(await page.locator('#gr-css').inputValue(), /conic-gradient\(from 15deg at 25% 25%/);
  }));
});

test('preview markers and gradient settings stay tightly coupled in both directions during drag and live input', async () => {
  const site = webHttp({ async withClient() { throw new Error('Gradient editing is local.'); } });
  await withHttp(site, origin => withBrowserPage(async page => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(origin + '/en/gradient-studio');
    await page.locator('#gr-preview [data-gr-stop-handle="stop-1"]').waitFor();

    const previewBox = (await page.locator('#gr-preview').boundingBox())!;
    const centerOf = async (selector: string) => {
      const rect = (await page.locator(selector).boundingBox())!;
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    };

    // 1. Drag linear angle handle outside preview bounds to bottom center -> updates #gr-angle, tag, and CSS live
    const angleStart = await centerOf('#gr-preview [data-gr-handle="angle"]');
    await page.mouse.move(angleStart.x, angleStart.y);
    await page.mouse.down();
    await page.mouse.move(previewBox.x + previewBox.width / 2, previewBox.y + previewBox.height + 60, { steps: 6 });
    assert.equal(await page.locator('#gr-angle').inputValue(), '180');
    assert.match(await page.locator('#gr-css').inputValue(), /^linear-gradient\(180deg in srgb/);
    await page.mouse.up();

    // 2. Live input on #gr-angle (NO blur) -> immediately rotates angle handle and updates CSS
    const beforeAnglePos = await centerOf('#gr-preview [data-gr-handle="angle"]');
    const angleInput = page.locator('#gr-angle');
    await angleInput.click();
    await angleInput.fill('90');
    assert.match(await page.locator('#gr-css').inputValue(), /^linear-gradient\(90deg in srgb/);
    const afterAnglePos = await centerOf('#gr-preview [data-gr-handle="angle"]');
    assert(afterAnglePos.x > beforeAnglePos.x + 50);

    // 3. Drag middle stop pin right -> updates stop-1 position input and CSS while #gr-angle was still focused
    const stop1Start = await centerOf('#gr-preview [data-gr-stop-handle="stop-1"]');
    await page.mouse.move(stop1Start.x, stop1Start.y);
    await page.mouse.down();
    await page.mouse.move(stop1Start.x + 70, stop1Start.y - 40, { steps: 5 });
    const draggedPos = Number(await page.locator('[data-stop-focus="stop-1:position"]').inputValue());
    assert(draggedPos > 60 && draggedPos < 90, `expected dragged stop-1 between 60 and 90, got ${draggedPos}`);
    assert.equal(await page.locator('fieldset[data-stop="stop-1"]').getAttribute('data-stop-active'), 'true');
    assert.match(await page.locator('#gr-css').inputValue(), new RegExp(`${draggedPos}%`));
    await page.mouse.up();

    // 4. Drag stop-0 past stop-1 to far right -> reorders stops smoothly and updates stop-0 position input to 100
    const stop0Start = await centerOf('#gr-preview [data-gr-stop-handle="stop-0"]');
    await page.mouse.move(stop0Start.x, stop0Start.y);
    await page.mouse.down();
    await page.mouse.move(previewBox.x + previewBox.width + 40, stop0Start.y, { steps: 6 });
    await page.mouse.up();
    assert.equal(await page.locator('[data-stop-focus="stop-0:position"]').inputValue(), '100');

    // 5. Live input on stop-1 Position (%) and Color (NO blur) -> moves marker and updates swatch fill immediately
    const posInput = page.locator('[data-stop-focus="stop-1:position"]');
    const beforeStopPos = await centerOf('#gr-preview [data-gr-stop-handle="stop-1"]');
    await posInput.click();
    await posInput.fill('25');
    const afterStopPos = await centerOf('#gr-preview [data-gr-stop-handle="stop-1"]');
    assert(afterStopPos.x < beforeStopPos.x - 40);
    assert.match(await page.locator('#gr-css').inputValue(), /25%/);

    const colorField = page.locator('[data-stop-focus="stop-1:color"]');
    await colorField.click();
    await colorField.fill('#ff0000');
    assert.match(await page.locator('#gr-css').inputValue(), /color\(srgb 1 0 0\) 25%/);

    // 6. Radial mode: drag center reticle -> updates #gr-center-x/#gr-center-y; then live input -> moves reticle back
    await page.locator('#gr-type').selectOption('radial');
    await page.locator('#gr-preview [data-gr-handle="center"]').waitFor();
    const centerStart = await centerOf('#gr-preview [data-gr-handle="center"]');
    await page.mouse.move(centerStart.x, centerStart.y);
    await page.mouse.down();
    await page.mouse.move(previewBox.x + previewBox.width * 0.2, previewBox.y + previewBox.height * 0.8, { steps: 5 });
    await page.mouse.up();
    assert.equal(await page.locator('#gr-center-x').inputValue(), '20');
    assert.equal(await page.locator('#gr-center-y').inputValue(), '80');
    assert.match(await page.locator('#gr-css').inputValue(), /at 20% 80%/);

    await page.locator('#gr-center-x').click();
    await page.locator('#gr-center-x').fill('75');
    const movedCenter = await centerOf('#gr-preview [data-gr-handle="center"]');
    assert(Math.abs(movedCenter.x - (previewBox.x + previewBox.width * 0.75)) < 4);
    assert.match(await page.locator('#gr-css').inputValue(), /at 75% 80%/);
  }));
});

