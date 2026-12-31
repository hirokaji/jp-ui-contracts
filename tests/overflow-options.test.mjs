import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measureDocument, parseOptions } from '../validators/overflow.mjs';

test('requires an explicit local URL and rejects malformed arguments', () => {
  for (const args of [[], ['--url', 'file:///tmp/a.html'], ['--url', 'https://example.com'],
    ['--url', 'http://user:pass@localhost/'], ['--url', 'http://localhost', '--width', '412px'],
    ['--url', 'http://localhost', '--width', '0'], ['--url', 'http://localhost', '--timeout', '0'],
    ['--url', 'http://localhost', '--ready-selector', ''], ['--typo']]) {
    assert.throws(() => parseOptions(args));
  }
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    assert.equal(parseOptions(['--url', `http://${host}:8000/`]).width, 412);
  }
});

test('contract measurements are opt-in and require a nonempty path', () => {
  const base = ['--url', 'http://127.0.0.1:8000/'];
  assert.equal(parseOptions(base).contract, undefined);
  assert.equal(parseOptions([...base, '--contract', 'a directory/DESIGN.md']).contract, 'a directory/DESIGN.md');
  assert.throws(() => parseOptions([...base, '--contract', '  ']));
  assert.throws(() => parseOptions([...base, '--contract']));
});

// Quirks mode: a table can outgrow the viewport or just a narrow html box.
for (const { layout, htmlWidth, tableWidth, viewportScrollWidth } of [
  { layout: 'min-content', htmlWidth: 1008, tableWidth: 1008, viewportScrollWidth: 1008 },
  { layout: 'narrow', htmlWidth: 200, tableWidth: 257, viewportScrollWidth: 412 },
]) {
  test(`measures the scrolling body with a ${layout} html box in quirks mode`, () => {
    const body = { clientWidth: 412, scrollWidth: viewportScrollWidth };
    const metrics = measureDocument({
      documentElement: { clientWidth: htmlWidth, scrollWidth: tableWidth },
      defaultView: { getComputedStyle: () => ({ scrollbarGutter: 'auto' }) },
      body, scrollingElement: body,
    });
    assert.equal(metrics.clientWidth, body.clientWidth);
    assert.equal(metrics.scrollWidth, body.scrollWidth);
  });
}

test('excludes a reserved scrollbar gutter from the available width in quirks mode', () => {
  const body = { clientWidth: 412, scrollWidth: 410 };
  const metrics = measureDocument({
    documentElement: { clientWidth: 397, scrollWidth: 410 },
    defaultView: { getComputedStyle: () => ({ scrollbarGutter: 'stable' }) },
    body, scrollingElement: body,
  });
  assert.equal(metrics.clientWidth, 397);
  assert.equal(metrics.scrollWidth, 410);
});
