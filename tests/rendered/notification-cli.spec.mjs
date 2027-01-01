import { test, expect } from '@playwright/test';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { recordFailure } from './evidence.mjs';

// These subprocesses launch resized desktop Chromium, not the enclosing project's device.
const execute = promisify(execFile);
const directory = 'examples/notification-settings';
const contractPath = `${directory}/DESIGN.md`;
const contract = await readFile(contractPath, 'utf8');
const digest = text => createHash('sha256').update(text).digest('hex');
const sourceHashes = Object.fromEntries(await Promise.all(
  ['DESIGN.md', 'before.html', 'after.html', 'settings.js', 'styles.css'].map(async name =>
    [name, digest(await readFile(`${directory}/${name}`))])));
let server, origin, base;

test.beforeAll(async ({ baseURL }) => {
  base = `${baseURL}/${directory}`;
  const assets = Object.fromEntries(await Promise.all(['after.html', 'settings.js', 'styles.css'].map(async name =>
    [name, await readFile(`${directory}/${name}`, 'utf8')])));
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname.slice(1);
    if (['settings.js', 'styles.css'].includes(path)) {
      res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'text/css');
      res.end(assets[path]); return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    // Same notification content and behavior; only decoration plus an explicitly scrollable box.
    const decoration = `<style>body { background: #f4f0fd; }
      #save { background: linear-gradient(120deg, #6534a4, #3c52a7); }
      #allowed-scroll { width: 120px; font-size: 16px; line-height: 1.6;
        overflow-x: auto; white-space: nowrap; }</style>
      <div id="allowed-scroll">通知設定とは独立した横スクロールを許可する長い補足情報</div>`;
    res.end(assets['after.html'].replace('</body>', `${decoration}</body>`));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(async () => { if (server) await new Promise(resolve => server.close(resolve)); });
test.afterEach(async ({}, testInfo) => { await recordFailure(testInfo, 'notification-cli'); });

async function cli(testInfo, url, extra = [], contractFile = contractPath) {
  const output = testInfo.outputPath('ui-evidence');
  let code = 0, stdout, stderr;
  try {
    ({ stdout, stderr } = await execute(process.execPath, ['validators/overflow.mjs', '--url', url,
      '--ready-selector', '[data-ui-ready]', '--output', output,
      ...(contractFile === null ? [] : ['--contract', contractFile]), ...extra], { timeout: 25000 }));
  } catch (error) {
    if (typeof error.code !== 'number') throw error;
    code = error.code; stdout = error.stdout; stderr = error.stderr;
  }
  const match = stdout.match(/^Evidence: (.+)$/m);
  expect(match, stderr).not.toBeNull();
  const run = match[1];
  const report = JSON.parse(await readFile(join(run, 'report.json'), 'utf8'));
  await testInfo.attach(`cli-${(await readdir(output)).length}-report`, { path: join(run, 'report.json'), contentType: 'application/json' });
  if (report.screenshot) {
    await testInfo.attach(`cli-${(await readdir(output)).length}-viewport`, { path: join(run, report.screenshot), contentType: 'image/png' });
  }
  await testInfo.attach('cli-context', { contentType: 'application/json', body: Buffer.from(JSON.stringify({
    sourceHashes, code, stdout, stderr, browserScope: 'Resized desktop Chromium only; no Pixel 7 emulation',
    synthetic: true,
  })) });
  return { code, report, run, output };
}

function verifyContractReport(report) {
  expect(report.schemaVersion).toBe(2);
  expect(report.contract).toMatchObject({ path: contractPath, sha256: sourceHashes['DESIGN.md'] });
  expect(report.contract.targets).toHaveLength(4);
  expect(report.checks.map(check => check.id)).toEqual(['document-horizontal-overflow', 'measured-elements']);
  expect(report.notChecked.join(' ')).toContain('Full DESIGN.md conformance');
  expect(report.notChecked.join(' ')).toContain('Ancestor clipping');
}

for (const width of [320, 412, 1440]) {
  test(`notification CLI: defective long label fails at ${width}px`, async ({}, testInfo) => {
    const { code, report } = await cli(testInfo, `${base}/before.html?state=long`, ['--width', String(width)]);
    expect(code).toBe(1);
    expect(report.status).toBe('FAIL');
    verifyContractReport(report);
    expect(report.checks[0].status).toBe('PASS');
    const label = report.checks[1].elements.find(element => element.selector === '#delivery-label');
    expect(label.status).toBe('FAIL');
    expect(label.horizontalExcess).toBeGreaterThan(1);
    expect(report.screenshot).toBe('viewport.png');
  });
  for (const state of ['normal', 'long', 'empty', 'error']) {
    test(`notification CLI: repaired ${state} state passes at ${width}px`, async ({}, testInfo) => {
      const { code, report } = await cli(testInfo, `${base}/after.html?state=${state}`, ['--width', String(width)]);
      expect(code).toBe(0);
      expect(report.status).toBe('PASS');
      verifyContractReport(report);
      expect(report.viewport.width).toBe(width);
      expect(report.checks[1].elements.every(element => element.status === 'PASS')).toBe(true);
      expect(report.screenshot).toBe('viewport.png');
    });
  }
}

test('notification CLI: opt-in preserves legacy scope and separate Evidence runs', async ({}, testInfo) => {
  const url = `${base}/before.html?state=long`;
  const legacy = await cli(testInfo, url, [], null);
  const measured = await cli(testInfo, url);
  expect(legacy.code).toBe(0);
  expect(legacy.report.schemaVersion).toBe(1);
  expect(legacy.report.checks).toHaveLength(1);
  expect(legacy.report.contract).toBeUndefined();
  expect(measured.code).toBe(1);
  expect(measured.run).not.toBe(legacy.run);
  expect(await readdir(legacy.output)).toHaveLength(2);
  expect(JSON.parse(await readFile(join(legacy.run, 'report.json'), 'utf8'))).toEqual(legacy.report);
});

test('notification CLI: decoration and declared scroll-x are not false failures', async ({}, testInfo) => {
  const file = testInfo.outputPath('scroll-DESIGN.md');
  const source = contract.replace('| #reset | 16 | 1.5 | fit |',
    '| #reset | 16 | 1.5 | fit |\n| #allowed-scroll | 16 | 1.5 | scroll-x |');
  await writeFile(file, source);
  const allowed = await cli(testInfo, `${origin}/allowed.html?state=long`, [], file);
  expect(allowed.code).toBe(0);
  expect(allowed.report.contract.sha256).toBe(digest(source));
  expect(allowed.report.checks[0].status).toBe('PASS');
  const scroll = allowed.report.checks[1].elements.find(element => element.selector === '#allowed-scroll');
  expect(scroll.status).toBe('PASS');
  expect(scroll.horizontalExcess).toBeGreaterThan(1);
  expect(scroll.overflowX).toBe('auto');
  // The same geometry must fail if the contract requires fit; this is not a blanket exemption.
  await writeFile(file, source.replace('| scroll-x |', '| fit |'));
  const forbidden = await cli(testInfo, `${origin}/allowed.html?state=long`, [], file);
  expect(forbidden.code).toBe(1);
  expect(forbidden.report.checks[1].elements.find(element => element.selector === '#allowed-scroll').status).toBe('FAIL');
  await testInfo.attach('counterexample-source', { contentType: 'text/plain', body: Buffer.from(source) });
});

test('notification CLI: unreadable or malformed contracts and invalid selectors are ERROR, never PASS', async ({}, testInfo) => {
  const file = testInfo.outputPath('invalid-DESIGN.md');
  const missing = await cli(testInfo, `${base}/after.html`, [], file);
  expect(missing.code).toBe(2);
  expect(missing.report.status).toBe('ERROR');
  expect(missing.report.checks).toHaveLength(0);
  expect(missing.report.error).toContain('ENOENT');
  // Assert the error cause, so an unrelated runtime failure cannot satisfy these cases.
  for (const [source, cause, checkIds] of [
    ['# No measured table', 'Exactly one Measured Elements section is required', []],
    // The document check completes before the invalid selector throws in the browser.
    [contract.replace('| #reset |', '| [ |'), 'valid selector', ['document-horizontal-overflow']],
  ]) {
    await writeFile(file, source);
    const result = await cli(testInfo, `${base}/after.html`, [], file);
    expect(result.code).toBe(2);
    expect(result.report.status).toBe('ERROR');
    expect(result.report.contract.sha256).toBe(digest(source));
    expect(result.report.error).toContain(cause);
    expect(result.report.checks.map(check => check.id)).toEqual(checkIds);
  }
});

test('notification CLI: absent and ambiguous targets fail rather than disappearing from the report', async ({}, testInfo) => {
  const file = testInfo.outputPath('target-DESIGN.md');
  for (const [selector, count] of [['#missing', 0], ['button', 2]]) {
    await writeFile(file, contract.replace('| #reset |', `| ${selector} |`));
    const result = await cli(testInfo, `${base}/after.html`, [], file);
    expect(result.code).toBe(1);
    expect(result.report.checks[1].elements.find(element => element.selector === selector)).toMatchObject({
      status: 'FAIL', count, reason: 'Expected exactly one element',
    });
  }
});
