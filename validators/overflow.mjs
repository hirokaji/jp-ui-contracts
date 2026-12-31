import { chromium } from '@playwright/test';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { parseMeasuredElements, inspectMeasuredElements } from './measured-elements.mjs';

export const scope = 'Document-level horizontal overflow at one viewport in Chromium';
export const notChecked = [
  'DESIGN.md conformance, typography and reading comfort',
  'Clipped or hidden content, local component overflow and accessibility compliance',
  'Native IME operation, other states, viewports and browsers',
];
const measuredNotChecked = [
  'Full DESIGN.md conformance, unlisted elements and reading comfort',
  'Ancestor clipping, overlap, descendant fonts, glyphs, contrast and accessibility compliance',
  'Native IME operation, user interactions, other states, viewports and browsers',
  'Visual taste and usability of allowed horizontal scrolling',
];

function boundedInteger(value, name, min, max) {
  if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return Number(value);
}

export function parseOptions(args) {
  const { values } = parseArgs({ args, options: {
    url: { type: 'string' }, width: { type: 'string', default: '412' },
    height: { type: 'string', default: '839' },
    timeout: { type: 'string', default: '15000' },
    'ready-selector': { type: 'string' },
    contract: { type: 'string' },
    output: { type: 'string', default: 'ui-evidence' },
    help: { type: 'boolean', short: 'h' },
  } });
  if (values.help) return { help: true };
  if (!values.url) throw new Error('--url is required');
  const url = new URL(values.url);
  if (!['http:', 'https:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.username || url.password) {
    throw new Error('--url must be a local HTTP(S) URL without embedded credentials (localhost, 127.0.0.1 or [::1])');
  }
  if (values['ready-selector'] !== undefined && !values['ready-selector'].trim()) {
    throw new Error('--ready-selector must not be empty');
  }
  if (values.contract !== undefined && !values.contract.trim()) throw new Error('--contract must not be empty');
  return {
    url: url.href,
    width: boundedInteger(values.width, '--width', 240, 4096),
    height: boundedInteger(values.height, '--height', 240, 4096),
    timeout: boundedInteger(values.timeout, '--timeout', 100, 120000),
    readySelector: values['ready-selector'] ?? 'body', output: values.output,
    ...(values.contract !== undefined ? { contract: values.contract } : {}),
  };
}

export function measureDocument(doc = document) {
  const root = doc.documentElement;
  // In quirks mode body.clientWidth includes any reserved scrollbar gutter.
  const useBody = doc.scrollingElement === doc.body && doc.body &&
    doc.defaultView.getComputedStyle(root).scrollbarGutter === 'auto';
  const scroller = useBody ? doc.body : root;
  return {
    title: doc.title, lang: root.lang,
    clientWidth: scroller.clientWidth,
    scrollWidth: scroller.scrollWidth,
    bodyScrollWidth: doc.body?.scrollWidth ?? null,
  };
}

// Optional table measurements do not certify the rest of a DESIGN.md contract.
export async function checkOverflow(options) {
  const root = resolve(options.output);
  await mkdir(root, { recursive: true });
  const directory = await mkdtemp(join(root, 'run-'));
  const report = {
    schemaVersion: options.contract ? 2 : 1, status: 'ERROR',
    scope: options.contract ? `${scope}; explicit Measured Elements table` : scope,
    notChecked: options.contract ? measuredNotChecked : notChecked,
    startedAt: new Date().toISOString(), targetUrl: options.url,
    viewport: { width: options.width, height: options.height },
    readiness: { selector: options.readySelector, fonts: 'loaded', timeoutMs: options.timeout },
    checks: [],
  };
  let browser;
  try {
    let targets;
    if (options.contract) {
      report.contract = { path: options.contract };
      const source = await readFile(resolve(options.contract));
      report.contract.sha256 = createHash('sha256').update(source).digest('hex');
      targets = parseMeasuredElements(source.toString('utf8'));
      report.contract.targets = targets;
    }
    browser = await chromium.launch();
    report.browser = { name: 'chromium', version: browser.version() };
    const page = await browser.newPage({ viewport: report.viewport, locale: 'ja-JP' });
    const response = await page.goto(options.url, { waitUntil: 'load', timeout: options.timeout });
    report.finalUrl = page.url();
    report.httpStatus = response?.status() ?? null;
    if (!response || !response.ok()) throw new Error(`Navigation did not return HTTP 2xx (${report.httpStatus})`);
    if (new URL(page.url()).origin !== new URL(options.url).origin) {
      throw new Error('Navigation left the requested origin; the requested UI was not verified');
    }
    await page.locator(options.readySelector).first().waitFor({ state: 'visible', timeout: options.timeout });
    await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: options.timeout });
    const metrics = await page.evaluate(measureDocument);
    report.metrics = metrics;
    if (metrics.clientWidth <= 0) throw new Error('Document has no measurable viewport width');
    const excessPx = metrics.scrollWidth - metrics.clientWidth;
    const status = excessPx <= 1 ? 'PASS' : 'FAIL';
    report.checks.push({ id: 'document-horizontal-overflow', status, excessPx, tolerancePx: 1 });
    if (targets) {
      const elements = await inspectMeasuredElements(page, targets);
      report.checks.push({ id: 'measured-elements',
        status: elements.every(element => element.status === 'PASS') ? 'PASS' : 'FAIL', elements });
    }
    await page.screenshot({ path: join(directory, 'viewport.png'), fullPage: false, timeout: options.timeout });
    report.screenshot = 'viewport.png';
    report.status = report.checks.every(check => check.status === 'PASS') ? 'PASS' : 'FAIL';
  } catch (error) {
    report.status = 'ERROR';
    report.error = error.message;
  } finally {
    if (browser) {
      try { await browser.close(); } catch (error) {
        report.status = 'ERROR'; report.error = `Browser cleanup failed: ${error.message}`;
      }
    }
    report.finishedAt = new Date().toISOString();
    await writeFile(join(directory, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  }
  return { report, directory, exitCode: { PASS: 0, FAIL: 1, ERROR: 2 }[report.status] };
}

async function main() {
  try {
    const options = parseOptions(process.argv.slice(2));
    if (options.help) {
      console.log('Usage: npm run check:ui -- --url http://127.0.0.1:3000/ [--contract path/to/DESIGN.md] [--width 412] [--height 839] [--ready-selector "[data-ui-ready]"] [--timeout 15000] [--output ui-evidence]');
      console.log('Checks document horizontal overflow; --contract adds only the Measured Elements table. Exit codes: 0 PASS, 1 FAIL, 2 ERROR. No full contract certification.');
      return;
    }
    const { report, directory, exitCode } = await checkOverflow(options);
    console.log(`${report.status} ${options.contract ? 'document-and-measured-elements' : 'document-horizontal-overflow'}`);
    if (options.contract) for (const check of report.checks) console.log(`${check.status} ${check.id}`);
    if (report.metrics) console.log(`clientWidth=${report.metrics.clientWidth} scrollWidth=${report.metrics.scrollWidth}`);
    if (report.error) console.error(report.error);
    console.log(`Evidence: ${directory}`);
    console.log('Not checked: ' + report.notChecked.join('; '));
    process.exitCode = exitCode;
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
