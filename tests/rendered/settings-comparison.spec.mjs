import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { registerPageEvidence, browserScope } from './evidence.mjs';
registerPageEvidence(test, () => 'settings-comparison');
const directory = 'examples/notification-settings';
const sourceHashes = Object.fromEntries(await Promise.all(['compare.html', 'settings.js', 'styles.css', 'before.html', 'after.html', 'DESIGN.md'].map(async file => [file, createHash('sha256').update(await readFile(directory + '/' + file)).digest('hex')])));
for (const width of [320, 1440]) {
  test('comparison: eight independent states at ' + width, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/' + directory + '/compare.html');
    await expect(page.locator('iframe')).toHaveCount(8);
    for (const state of ['normal', 'long', 'empty', 'error']) {
      for (const variant of ['before', 'after']) {
        const frame = page.frameLocator('iframe[data-state="' + state + '"][data-variant="' + variant + '"]');
        await expect(frame.locator('[data-ui-ready]')).toBeVisible();
        await expect(frame.locator('#display-name')).toHaveValue(['empty', 'error'].includes(state) ? '' : '品質保証チーム');
        if (state === 'error') await expect(frame.getByRole('alert')).toBeVisible();
        else await expect(frame.getByRole('alert')).toBeHidden();
        if (state === 'long') await expect(frame.locator('#delivery-label')).toContainText('海外サービス拠点');
      }
    }
    expect(await page.evaluate(() => scrollY)).toBe(0);
    // Embedded initial errors must not steal focus; assert it directly, not only via scroll.
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
    for (const variant of ['before', 'after']) {
      const errorFrame = page.frameLocator('iframe[data-state="error"][data-variant="' + variant + '"]');
      await expect(errorFrame.locator('#display-name')).not.toBeFocused();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const boxes = await page.locator('section').first().locator('iframe').evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width }; }));
    if (width === 1440) { expect(boxes[0].y).toBe(boxes[1].y); expect(boxes[1].x).toBeGreaterThan(boxes[0].x); }
    else {
      expect(boxes[1].y).toBeGreaterThan(boxes[0].y);
      // Stacked frames span the content width; classic scrollbars make it narrower than the viewport.
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(boxes[0].width).toBe(clientWidth);
      expect(boxes[1].width).toBe(clientWidth);
    }
    const frame = page.frameLocator('iframe[data-state="empty"][data-variant="after"]');
    await frame.locator('#save').focus();
    await page.keyboard.press('Enter');
    await expect(frame.locator('#display-name')).toBeFocused();
    await page.keyboard.insertText('比較中の変更');
    await page.keyboard.press('Enter');
    await expect(frame.getByRole('status')).toContainText('保存しました');
    await expect(page.frameLocator('iframe[data-state="empty"][data-variant="before"]').locator('#display-name')).toHaveValue('');
    await frame.locator('#reset').focus();
    await page.keyboard.press('Enter');
    await expect(frame.locator('#display-name')).toHaveValue('');
    await expect(frame.getByRole('status')).toBeEmpty();
    const path = testInfo.outputPath('comparison.png');
    await page.screenshot({ path, fullPage: true });
    await testInfo.attach('comparison', {path, contentType:'image/png'});
    await testInfo.attach('comparison-context', {body:Buffer.from(JSON.stringify({browserScope, sourceHashes, width, boxes, notChecked:['native IME','screen reader','200% browser zoom','visual taste']})), contentType:'application/json'});
  });
}
