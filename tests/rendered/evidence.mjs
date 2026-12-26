import { writeFile } from 'node:fs/promises';
import { stripVTControlCharacters } from 'node:util';

export const browserScope = 'Chromium only. Firefox/WebKit compatibility is not guaranteed.';

export function registerPageEvidence(test, fixtureFor) {
  test.afterEach(async ({ context }, testInfo) => {
    await recordFailure(testInfo, fixtureFor(testInfo.title), context.pages()[0]);
  });

  // Playwright skips the context-dependent hook if Chromium fails to launch.
  test.afterEach(async ({}, testInfo) => {
    if (!testInfo.attachments.some(item => item.name === 'failure-attribution')) {
      await recordFailure(testInfo, fixtureFor(testInfo.title));
    }
  });
}

export async function recordFailure(testInfo, fixture, page) {
  if (!['failed', 'timedOut'].includes(testInfo.status)) return;

  const viewport = page?.viewportSize();
  const failure = {
    fixture,
    condition: testInfo.title,
    project: testInfo.project.name,
    browserScope,
    viewport,
    url: page?.url(),
    retry: testInfo.retry,
    status: testInfo.status,
    errors: testInfo.errors.map(error => stripVTControlCharacters(error.message ?? error.value ?? '')),
    attribution: 'WARN: root cause requires review',
    screenshot: null,
  };

  if (page) {
    const condition = testInfo.title.replace(fixture + ': ', '');
    const check = condition.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60);
    const size = viewport ? `${viewport.width}x${viewport.height}` : 'unknown';
    const name = `failure-${fixture}-${check}-${failure.project}-${size}-retry${failure.retry}.png`;
    const path = testInfo.outputPath(name);
    try {
      await page.screenshot({ path, fullPage: true, timeout: 5000 });
      failure.screenshot = name;
      await testInfo.attach(name, { path, contentType: 'image/png' });
    } catch (error) {
      failure.screenshotError = error.message;
    }
  }

  const path = testInfo.outputPath('failure-attribution.json');
  await writeFile(path, JSON.stringify(failure, null, 2) + '\n');
  await testInfo.attach('failure-attribution', { path, contentType: 'application/json' });
  console.error('failure-attribution', JSON.stringify(failure));
}
