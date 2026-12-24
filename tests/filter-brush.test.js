// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Filter brush.

function brushSettings(over) {
  const s = App.getSettings('filter-brush');
  Object.assign(s, { size: 10, strength: 100, hardness: 100, filter: 'grayscale' }, over);
  App.getSettings('grayscale').method = 'average';
  return s;
}

function strokeLine(x0, y0, x1, y1) {
  const t = ToolRegistry.get('filter-brush');
  t.mouseDown({ ix: x0, iy: y0 });
  t.mouseDrag({ ix: x1, iy: y1 });
  t.mouseUp({});
}

test('filter brush: registered with the common settings and a filter list', () => {
  const t = ToolRegistry.get('filter-brush');
  assertEqual(t.settings.map(s => s.key), ['filter', 'size', 'strength', 'hardness']);
  const opts = t.settings[0].options().map(o => o.value);
  assert(opts.includes('grayscale'), 'grayscale listed');
  assert(!opts.includes('filter-brush'), 'only filters listed');
});

test('filter brush: shows the chosen filter settings in its panel', () => {
  brushSettings();
  assertEqual(ToolRegistry.get('filter-brush').linkedTool().id, 'grayscale');
});

test('filter brush: paints grayscale only under the brush', () => {
  useFakeImage(40, 20, [200, 50, 20]);
  brushSettings();
  strokeLine(5, 10, 15, 10);
  assertEqual(pixelAt(10, 10), [90, 90, 90], 'painted (average of 200,50,20)');
  assertEqual(pixelAt(5, 10), [90, 90, 90], 'stroke start');
  assertEqual(pixelAt(30, 10), [200, 50, 20], 'far away untouched');
  assertEqual(pixelAt(10, 2), [200, 50, 20], 'above brush untouched');
  assertEqual(History.undoStack.length, 1);
});

test('filter brush: strength blends and does not build up within one stroke', () => {
  useFakeImage(40, 20, [200, 50, 20]);
  brushSettings({ strength: 50 });
  // Back and forth over the same spot in one stroke.
  const t = ToolRegistry.get('filter-brush');
  t.mouseDown({ ix: 10, iy: 10 });
  t.mouseDrag({ ix: 20, iy: 10 });
  t.mouseDrag({ ix: 10, iy: 10 });
  t.mouseDrag({ ix: 20, iy: 10 });
  t.mouseUp({});
  assertEqual(pixelAt(15, 10), [145, 70, 55], 'exactly half way');
  // A second stroke goes further (half of the remaining difference).
  strokeLine(10, 10, 20, 10);
  assertEqual(pixelAt(15, 10), [118, 80, 72]); // 72.5 rounds to even
  assertEqual(History.undoStack.length, 2);
});

test('filter brush: soft edge fades out', () => {
  useFakeImage(60, 60, [255, 0, 0]);
  brushSettings({ size: 40, hardness: 0, filter: 'grayscale' });
  strokeLine(30, 30, 30, 30);
  const center = pixelAt(30, 30), mid = pixelAt(40, 30), edge = pixelAt(49, 30);
  // Red channel goes from gray (85) at the center back to 255 at the edge.
  assert(center[0] < mid[0] && mid[0] < edge[0], `${center} ${mid} ${edge}`);
  assertEqual(pixelAt(55, 30), [255, 0, 0]);
});

test('filter brush: unknown filter falls back to the first filter', () => {
  useFakeImage(20, 20, [200, 50, 20]);
  brushSettings({ filter: 'does-not-exist' });
  strokeLine(10, 10, 10, 10);
  const [r, g, b] = pixelAt(10, 10);
  assert(r === g && g === b, 'still painted gray');
});
