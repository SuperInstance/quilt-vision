// test/test.js — Tests for quilt-vision.
//
// Run with: node test/test.js

import { VisionCell, PictureCell, VISION_KINDS, EXAMPLE_PHOTO_SHEET, searchSimilar } from '../src/index.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (e) {
    console.log(`  ✗ ${name}: ${e.message}`);
    failed++;
  }
}

function assertEq(a, b, msg = '') {
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    throw new Error(`${msg} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

test('a vision cell keeps its id, input, model and kind', () => {
  const c = new VisionCell({ id: 'caption.morning', input: 'photo.morning', model: 'blip-2', kind: 'caption' });
  assertEq(c.id, 'caption.morning');
  assertEq(c.input, 'photo.morning');
  assertEq(c.model, 'blip-2');
  assertEq(c.kind, 'caption');
  assertEq(c.value, null);
});

test('a vision cell defaults to the clip model and the caption kind', () => {
  const c = new VisionCell({ id: 'caption.default', input: 'photo.default' });
  assertEq(c.model, 'clip');
  assertEq(c.kind, 'caption');
});

test('a vision cell keeps its model-specific params', () => {
  const c = new VisionCell({ id: 'objects.morning', input: 'photo.morning', model: 'yolov8', kind: 'objects', params: { threshold: 0.5 } });
  assertEq(c.params, { threshold: 0.5 });
});

test('a picture cell holds its url as the cell value', () => {
  const p = new PictureCell({ id: 'photo.morning', url: 'https://example.com/photos/morning.jpg', alt: 'Morning' });
  assertEq(p.id, 'photo.morning');
  assertEq(p.value, 'https://example.com/photos/morning.jpg');
  assertEq(p.alt, 'Morning');
});

test('every vision kind declares an output type and a model family', () => {
  for (const [kind, spec] of Object.entries(VISION_KINDS)) {
    assert(typeof spec.output === 'string' && spec.output.length > 0, `${kind} must declare an output type`);
    assert(Array.isArray(spec.models) && spec.models.length > 0, `${kind} must declare models`);
    assert(typeof spec.description === 'string' && spec.description.length > 0, `${kind} must declare a description`);
  }
});

test('the example photo sheet wires vision cells to picture cells', () => {
  assert(EXAMPLE_PHOTO_SHEET.includes('kind: vision'), 'the example sheet must contain vision cells');
  assert(EXAMPLE_PHOTO_SHEET.includes('input: photo.morning'), 'vision cells must point at a picture cell');
  assert(EXAMPLE_PHOTO_SHEET.includes('kind: listener'), 'the example sheet must contain a listener cell');
});

test('searchSimilar ranks the closest embedding first', () => {
  const embeddings = new Map([['a', [1, 0]], ['b', [0, 1]], ['c', [0.9, 0.1]]]);
  const results = searchSimilar(embeddings, [1, 0], 3);
  assertEq(results.map((r) => r.cellId), ['a', 'c', 'b']);
  assertEq(results[0].score, 1);
});

test('searchSimilar honours topK', () => {
  const embeddings = new Map([['a', [1, 0]], ['b', [0, 1]], ['c', [0.9, 0.1]]]);
  const results = searchSimilar(embeddings, [1, 0], 2);
  assertEq(results.length, 2);
  assertEq(results.map((r) => r.cellId), ['a', 'c']);
});

test('searchSimilar returns nothing for an empty collection', () => {
  assertEq(searchSimilar(new Map(), [1, 0]), []);
});

console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
