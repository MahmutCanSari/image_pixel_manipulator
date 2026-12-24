// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Core: registry, history, view math, filter engine.

test('registry: all scripts registered the top bar tools', () => {
  const ids = ToolRegistry.byGroup('top').map(t => t.id);
  for (const id of ['upload', 'save', 'undo', 'redo', 'reset', 'compare', 'zoom-out', 'zoom-in', 'pan', 'crop']) {
    assert(ids.includes(id), 'missing ' + id);
  }
});

test('registry: duplicate ids are rejected', () => {
  let threw = false;
  try { ToolRegistry.register({ id: 'pan', group: 'top' }); } catch (e) { threw = true; }
  assert(threw);
});

test('registry: every tool has valid settings with defaults', () => {
  for (const t of ToolRegistry.all()) {
    for (const s of t.settings) {
      assert(['range', 'select', 'color', 'checkbox'].includes(s.type), `${t.id}.${s.key} bad type`);
      assert(s.default !== undefined, `${t.id}.${s.key} has no default`);
      if (s.type === 'range') assert(s.default >= s.min && s.default <= s.max, `${t.id}.${s.key} default out of range`);
    }
  }
});

test('registry: filter group rejects a filter without pixel()', () => {
  let threw = false;
  try { ToolRegistry.register({ id: '__bad', group: 'filter' }); } catch (e) { threw = true; }
  assert(threw);
});

test('history: undo/redo order and redo cleared on new push', () => {
  History.clear();
  const s = n => ({ w: 1, h: 1, data: new Uint8ClampedArray([n, 0, 0, 255]) });
  History.push(s(1));
  History.push(s(2));
  assertEqual(History.undo(s(3)).data[0], 2);
  assertEqual(History.undo(s(2)).data[0], 1);
  assert(!History.canUndo());
  assertEqual(History.redo(s(1)).data[0], 2);
  History.push(s(9));
  assert(!History.canRedo(), 'redo should be cleared');
  History.clear();
});

test('history: memory budget drops oldest steps', () => {
  History.clear();
  const old = History.maxBytes;
  History.maxBytes = 10;
  for (let i = 0; i < 5; i++) History.push({ w: 1, h: 1, data: new Uint8ClampedArray(4).fill(i) });
  assertEqual(History.undoStack.length, 2);
  assertEqual(History.undoStack[0].data[0], 3);
  History.maxBytes = old;
  History.clear();
});

test('view: fit centers the image', () => {
  View.fit(100, 50, 600, 400, 0);
  assertEqual(View.zoom, 4); // capped at 4x
  assertEqual(View.panX, 100);
  assertEqual(View.panY, 100);
});

test('view: zoomAt keeps the point under the cursor fixed', () => {
  View.zoom = 1; View.panX = 10; View.panY = 20;
  const before = View.toImage(200, 150);
  View.zoomAt(2.5, 200, 150);
  const after = View.toImage(200, 150);
  assertNear(after.x, before.x, 1e-9);
  assertNear(after.y, before.y, 1e-9);
  const s = View.toScreen(after.x, after.y);
  assertNear(s.x, 200, 1e-9);
});

test('view: zoom is clamped', () => {
  View.setZoom(1000, 0, 0);
  assertEqual(View.zoom, View.maxZoom);
  View.setZoom(0, 0, 0);
  assertEqual(View.zoom, View.minZoom);
});

test('filter engine: applies pixel(), keeps alpha, blends with strength', () => {
  const tool = { pixel: (r, g, b, ctx, out) => { out[0] = 255 - r; out[1] = 255 - g; out[2] = 255 - b; } };
  const src = new Uint8ClampedArray([0, 100, 200, 77]);
  const dst = new Uint8ClampedArray(4);
  FilterEngine.apply(src, dst, tool, {});
  assertEqual([...dst], [255, 155, 55, 77]);
  FilterEngine.apply(src, dst, tool, {}, 0.5);
  assertEqual([...dst], [128, 128, 128, 77]);
});

test('filter engine: prepare() result is passed as ctx; values are clamped', () => {
  const tool = {
    prepare: s => ({ add: s.n * 2 }),
    pixel: (r, g, b, ctx, out) => { out[0] = r + ctx.add; out[1] = g - 500; out[2] = b; },
  };
  const src = new Uint8ClampedArray([10, 10, 10, 255]);
  const dst = new Uint8ClampedArray(4);
  FilterEngine.apply(src, dst, tool, { n: 200 });
  assertEqual([...dst], [255, 0, 10, 255]);
});

test('crop: rectFromPoints normalizes and clamps', () => {
  const crop = ToolRegistry.get('crop');
  assertEqual(crop.rectFromPoints(50, 40, -10, 10.4, 100, 100), { x: 0, y: 10, w: 50, h: 30 });
  assertEqual(crop.rectFromPoints(90, 90, 150, 120, 100, 100), { x: 90, y: 90, w: 10, h: 10 });
});

test('crop: resize by handle and move stay inside image', () => {
  const crop = ToolRegistry.get('crop');
  const r = { x: 10, y: 10, w: 20, h: 20 };
  assertEqual(crop.resizeRect(r, 'se', 5, 5, 100, 100), { x: 10, y: 10, w: 25, h: 25 });
  assertEqual(crop.resizeRect(r, 'w', -50, 0, 100, 100), { x: 0, y: 10, w: 30, h: 20 });
  assertEqual(crop.resizeRect(r, 'n', 0, 30, 100, 100), { x: 10, y: 30, w: 20, h: 10 }); // flipped
  assertEqual(crop.moveRect(r, 500, -500, 100, 100), { x: 80, y: 0, w: 20, h: 20 });
});

test('crop: cropPixels copies the right region', () => {
  const crop = ToolRegistry.get('crop');
  // 3x2 image, red channel = pixel index
  const src = new Uint8ClampedArray(3 * 2 * 4);
  for (let i = 0; i < 6; i++) src[i * 4] = i;
  const out = crop.cropPixels(src, 3, { x: 1, y: 0, w: 2, h: 2 });
  assertEqual([out[0], out[4], out[8], out[12]], [1, 2, 4, 5]);
});
