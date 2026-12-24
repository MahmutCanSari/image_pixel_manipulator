// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Brush system: falloff, circle iteration, stroke spacing, one undo step per stroke.

test('brush engine: falloff is 1 in the core, 0 at the edge, smooth between', () => {
  assertEqual(BrushEngine.falloff(0, 0.5), 1);
  assertEqual(BrushEngine.falloff(0.5, 0.5), 1);
  assertEqual(BrushEngine.falloff(1, 0.5), 0);
  assertNear(BrushEngine.falloff(0.75, 0.5), 0.5, 1e-9);
  assert(BrushEngine.falloff(0.6, 0.5) > BrushEngine.falloff(0.9, 0.5), 'should decrease');
  assertEqual(BrushEngine.falloff(0.99, 1), 1); // hardness 100%: hard edge
  assert(BrushEngine.falloff(0.01, 0) < 1 && BrushEngine.falloff(0.01, 0) > 0.99); // hardness 0: soft from the center
});

test('brush engine: forEachInCircle covers a disc and stays inside the image', () => {
  let count = 0, maxIdx = -1;
  BrushEngine.forEachInCircle(10, 10, 5, 1, 20, 20, (i, w) => { count++; maxIdx = Math.max(maxIdx, i); assertEqual(w, 1); });
  assertNear(count, Math.PI * 25, 6, 'about pi*r^2 pixels');
  // At the corner only a quarter is inside the image.
  const seen = [];
  BrushEngine.forEachInCircle(0, 0, 5, 1, 20, 20, i => seen.push(i));
  for (const i of seen) assert(i >= 0 && i % 20 < 6 && Math.floor(i / 20) < 6, 'out of bounds ' + i);
  assertNear(seen.length, (Math.PI * 25) / 4, 4);
  // A tiny brush still hits the pixel under it.
  const tiny = [];
  BrushEngine.forEachInCircle(3.5, 2.5, 0.1, 1, 10, 10, i => tiny.push(i));
  assertEqual(tiny, [2 * 10 + 3]);
});

test('brush engine: interpolate spaces dabs evenly across mouse moves', () => {
  const a = BrushEngine.interpolate(0, 0, 10, 0, 4);
  assertEqual(a.points.map(p => p.x), [4, 8]);
  assertEqual(a.rest, 2);
  // Next move continues the spacing: next dab 2px in.
  const b = BrushEngine.interpolate(10, 0, 13, 0, 4, a.rest);
  assertEqual(b.points.map(p => p.x), [12]);
  assertEqual(b.rest, 1);
  const c = BrushEngine.interpolate(13, 0, 14, 0, 4, b.rest);
  assertEqual(c.points.length, 0);
  assertEqual(c.rest, 2);
});

test('brush engine: brushes get the common settings and a hidden cursor', () => {
  const t = ToolRegistry.register({ id: '__brush', name: 'Test brush', group: 'brush', settings: [{ key: 'x', type: 'checkbox', default: false }, { key: 'y', type: 'checkbox', default: false, top: true }], dab() {} });
  assertEqual(t.settings.map(s => s.key), ['y', 'size', 'strength', 'hardness', 'x']);
  assertEqual(t.cursor, 'none');
  assertEqual(t.kind, 'mode');
});

test('brush engine: a brush without dab() is rejected', () => {
  let threw = false;
  try { ToolRegistry.register({ id: '__nodab', group: 'brush' }); } catch (e) { threw = true; }
  assert(threw);
});

test('brush engine: a stroke is one undo step and dabs follow the mouse', () => {
  const img = useFakeImage(50, 50);
  const dabs = [];
  const t = ToolRegistry.register({
    id: '__brush2', group: 'brush',
    strokeStart() { dabs.push('start'); }, strokeEnd() { dabs.push('end'); },
    dab(x, y) { dabs.push([x, y]); img.pixels[(Math.round(y) * 50 + Math.round(x)) * 4] = 0; },
  });
  App.getSettings('__brush2').size = 8; // radius 4 -> spacing 1
  t.mouseDown({ ix: 10, iy: 10 });
  t.mouseDrag({ ix: 13, iy: 10 });
  t.mouseDrag({ ix: 15, iy: 10 });
  t.mouseUp({});
  assertEqual(dabs, ['start', [10, 10], [11, 10], [12, 10], [13, 10], [14, 10], [15, 10], 'end']);
  assertEqual(History.undoStack.length, 1, 'one undo step');
  assert(img.updated.some(a => a.length === 4), 'partial display updates during the stroke');
  assertEqual(img.pixels[(10 * 50 + 12) * 4], 0);
  // Undo brings the original pixels back.
  const snap = History.undo(App.snapshot());
  assertEqual(snap.data[(10 * 50 + 12) * 4], 100);
  History.clear();
});
