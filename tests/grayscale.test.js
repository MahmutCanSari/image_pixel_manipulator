// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Grayscale filter.

test('grayscale: registered as a filter', () => {
  const t = ToolRegistry.get('grayscale');
  assert(t && t.group === 'filter' && t.kind === 'mode');
});

test('grayscale: output is always gray (r = g = b)', () => {
  for (const method of ['luminance', 'average', 'lightness']) {
    for (const rgb of [[255, 0, 0], [12, 200, 99], [0, 0, 0], [255, 255, 255]]) {
      const [r, g, b] = runFilter('grayscale', rgb, { method });
      assert(r === g && g === b, `${method} ${rgb} -> ${[r, g, b]}`);
    }
  }
});

test('grayscale: black, white and gray stay the same', () => {
  for (const method of ['luminance', 'average', 'lightness']) {
    assertEqual(runFilter('grayscale', [0, 0, 0], { method }), [0, 0, 0], method);
    assertEqual(runFilter('grayscale', [255, 255, 255], { method }), [255, 255, 255], method);
    assertEqual(runFilter('grayscale', [128, 128, 128], { method }), [128, 128, 128], method);
  }
});

test('grayscale: luminance weights green brightest, blue darkest', () => {
  const r = runFilter('grayscale', [255, 0, 0])[0];
  const g = runFilter('grayscale', [0, 255, 0])[0];
  const b = runFilter('grayscale', [0, 0, 255])[0];
  assertEqual([r, g, b], [54, 182, 18]);
});

test('grayscale: average and lightness methods', () => {
  assertEqual(runFilter('grayscale', [30, 60, 90], { method: 'average' }), [60, 60, 60]);
  assertEqual(runFilter('grayscale', [30, 60, 90], { method: 'lightness' }), [60, 60, 60]);
  assertEqual(runFilter('grayscale', [255, 0, 100], { method: 'average' }), [118, 118, 118]);
  assertEqual(runFilter('grayscale', [255, 0, 100], { method: 'lightness' }), [128, 128, 128]);
});
