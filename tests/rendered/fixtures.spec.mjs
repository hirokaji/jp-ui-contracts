import { test, expect } from '@playwright/test';
import { browserScope, recordFailure } from './evidence.mjs';

test.afterEach(async ({ page }, testInfo) => {
  await recordFailure(testInfo, testInfo.title.split(':')[0], page);
});

const fixtures = [
  'long-paragraphs',
  'mixed-script-headings',
  'long-url-overflow',
  'forms-ime-errors',
  'dense-tables',
  'mobile-wrap-stress',
  'docs-prose-code',
  'motion-expand',
];

async function captureEvidence(page, testInfo, fixture) {
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return {
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio,
      },
      document: {
        clientWidth: root.clientWidth,
        scrollWidth: root.scrollWidth,
        bodyScrollWidth: body.scrollWidth,
      },
      title: document.title,
      lang: root.lang,
    };
  });

  const screenshotPath = testInfo.outputPath(`${fixture}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  await testInfo.attach('rendered-screenshot', {
    path: screenshotPath,
    contentType: 'image/png',
  });
  await testInfo.attach('render-evidence', {
    body: Buffer.from(JSON.stringify({ fixture, browserScope, ...metrics }, null, 2)),
    contentType: 'application/json',
  });

  return metrics;
}

async function localOverflowGeometry(locator) {
  return locator.evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
    overflowX: getComputedStyle(element).overflowX,
  }));
}

for (const fixture of fixtures) {
  test(`${fixture}: renders without document-level horizontal overflow`, async ({ page }, testInfo) => {
    await page.goto(`/fixtures/${fixture}/index.html`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.locator(`[data-fixture="${fixture}"]`)).toBeVisible();

    const metrics = await captureEvidence(page, testInfo, fixture);
    expect(metrics.document.scrollWidth).toBeLessThanOrEqual(metrics.document.clientWidth + 1);
  });
}

test('dense-tables: table overflow is contained locally', async ({ page }, testInfo) => {
  await page.goto('/fixtures/dense-tables/index.html');
  const scroller = page.locator('[data-table-scroll]');
  const table = scroller.locator('table');

  await expect(scroller).toBeVisible();
  await expect(table).toBeVisible();

  const geometry = await localOverflowGeometry(scroller);
  expect(['auto', 'scroll']).toContain(geometry.overflowX);

  await testInfo.attach('table-geometry', {
    body: Buffer.from(JSON.stringify(geometry, null, 2)),
    contentType: 'application/json',
  });
});

test('forms-ime-errors: labels, helper text, errors and controls remain inspectable', async ({ page }) => {
  await page.goto('/fixtures/forms-ime-errors/index.html');

  await expect(page.getByLabel('この設定を適用するワークスペース名')).toBeVisible();
  await expect(page.getByLabel(/外部システムへ変更を書き込む前に/)).toBeVisible();
  await expect(page.locator('.help').first()).toBeVisible();
  await expect(page.locator('.error')).toBeVisible();

  const controls = page.locator('input, textarea, button');
  await expect(controls.first()).toBeVisible();
  expect(await controls.count()).toBeGreaterThanOrEqual(4);
});

test('mobile-wrap-stress: mobile targets keep a minimum 44px action height', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'mobile-specific gate');
  await page.goto('/fixtures/mobile-wrap-stress/index.html');

  const targets = page.locator('[data-min-tap]');
  const count = await targets.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    const box = await targets.nth(index).boundingBox();
    expect(box, `target ${index} should have a bounding box`).not.toBeNull();
    expect(box.height, `target ${index} height`).toBeGreaterThanOrEqual(44);
  }
});

test('docs-prose-code: code and table overflow stay inside their own surfaces', async ({ page }, testInfo) => {
  await page.goto('/fixtures/docs-prose-code/index.html');

  const codeScroller = page.locator('[data-code-scroll]');
  const tableScroller = page.locator('[data-docs-table-scroll]');
  const callout = page.locator('[data-callout]');

  await expect(codeScroller).toBeVisible();
  await expect(tableScroller).toBeVisible();
  await expect(callout).toBeVisible();

  const codeGeometry = await localOverflowGeometry(codeScroller);
  const tableGeometry = await localOverflowGeometry(tableScroller);

  expect(['auto', 'scroll']).toContain(codeGeometry.overflowX);
  expect(['auto', 'scroll']).toContain(tableGeometry.overflowX);

  await testInfo.attach('docs-surface-geometry', {
    body: Buffer.from(JSON.stringify({ code: codeGeometry, table: tableGeometry }, null, 2)),
    contentType: 'application/json',
  });
});
