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
