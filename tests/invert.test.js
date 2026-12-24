// Invert filter.

test('invert: registered as a filter and listed in the filter brush', () => {
  const t = ToolRegistry.get('invert');
  assert(t && t.group === 'filter' && t.kind === 'mode');
  const opts = ToolRegistry.get('filter-brush').settings.find(s => s.key === 'filter').options();
  assert(opts.some(o => o.value === 'invert'), 'invert in filter brush list');
});

test('invert: all channels by default', () => {
  assertEqual(runFilter('invert', [0, 0, 0]), [255, 255, 255]);
  assertEqual(runFilter('invert', [255, 255, 255]), [0, 0, 0]);
  assertEqual(runFilter('invert', [200, 50, 20]), [55, 205, 235]);
});

test('invert: twice gives the original back', () => {
  for (const rgb of [[200, 50, 20], [1, 128, 254], [77, 77, 77]]) {
    assertEqual(runFilter('invert', runFilter('invert', rgb)), rgb);
  }
});

test('invert: single channels', () => {
  assertEqual(runFilter('invert', [200, 50, 20], { green: false, blue: false }), [55, 50, 20]);
  assertEqual(runFilter('invert', [200, 50, 20], { red: false, blue: false }), [200, 205, 20]);
  assertEqual(runFilter('invert', [200, 50, 20], { red: false, green: false }), [200, 50, 235]);
  assertEqual(runFilter('invert', [200, 50, 20], { red: false, green: false, blue: false }), [200, 50, 20]);
});

test('invert: works with the filter brush', () => {
  useFakeImage(20, 20, [200, 50, 20]);
  Object.assign(App.getSettings('filter-brush'), { size: 6, strength: 100, hardness: 100, filter: 'invert' });
  const t = ToolRegistry.get('filter-brush');
  t.mouseDown({ ix: 10, iy: 10 });
  t.mouseUp({});
  assertEqual(pixelAt(10, 10), [55, 205, 235]);
  assertEqual(pixelAt(2, 2), [200, 50, 20]);
});

// ---- Hue mode ----

test('invert hue: primary colors go to the opposite side of the color wheel', () => {
  const hue = rgb => runFilter('invert', rgb, { mode: 'hue' });
  assertEqual(hue([255, 0, 0]), [0, 255, 255]);   // red -> cyan
  assertEqual(hue([0, 255, 0]), [255, 0, 255]);   // green -> magenta
  assertEqual(hue([0, 0, 255]), [255, 255, 0]);   // blue -> yellow
  assertEqual(hue([255, 128, 0]), [0, 127, 255]); // orange -> azure
});

test('invert hue: grays, black and white do not change', () => {
  for (const v of [0, 77, 128, 255]) assertEqual(runFilter('invert', [v, v, v], { mode: 'hue' }), [v, v, v]);
});

test('invert hue: keeps lightness and saturation (same max and min)', () => {
  for (const rgb of [[200, 50, 20], [30, 140, 90], [120, 110, 250]]) {
    const out = runFilter('invert', rgb, { mode: 'hue' });
    assertEqual(Math.max(...out), Math.max(...rgb), 'max');
    assertEqual(Math.min(...out), Math.min(...rgb), 'min');
    assertEqual(runFilter('invert', out, { mode: 'hue' }), rgb, 'twice gives original');
  }
});

test('invert hue: ignores the channel checkboxes', () => {
  assertEqual(runFilter('invert', [255, 0, 0], { mode: 'hue', red: false, green: false, blue: false }), [0, 255, 255]);
});

// ---- Solarize mode ----

test('solarize: only channels above the threshold are inverted', () => {
  const sol = (rgb, threshold) => runFilter('invert', rgb, { mode: 'solarize', threshold });
  assertEqual(sol([200, 50, 128], 128), [55, 50, 128]); // 128 is not above 128
  assertEqual(sol([200, 50, 129], 128), [55, 50, 126]);
  assertEqual(sol([200, 50, 20], 255), [200, 50, 20]);  // nothing is above 255
  assertEqual(sol([200, 50, 20], 0), [55, 205, 235]);   // like classic (except 0 stays 0)
  assertEqual(sol([0, 0, 0], 0), [0, 0, 0]);
});

test('solarize: brightest part never goes above the threshold', () => {
  // Everything above t is flipped to 255 - value, so the result is at most max(t, 254 - t).
  for (let v = 0; v <= 255; v += 5) {
    const [r] = runFilter('invert', [v, 0, 0], { mode: 'solarize', threshold: 128 });
    assert(r <= 128, `${v} -> ${r}`);
  }
});

test('solarize: respects the channel checkboxes', () => {
  assertEqual(runFilter('invert', [200, 200, 200], { mode: 'solarize', threshold: 100, red: false }), [200, 55, 55]);
});

test('invert: threshold slider only shows in solarize mode, channels not in hue mode', () => {
  const t = ToolRegistry.get('invert');
  const show = (key, mode) => t.settings.find(s => s.key === key).showIf({ mode });
  assertEqual([show('threshold', 'classic'), show('threshold', 'hue'), show('threshold', 'solarize')], [false, false, true]);
  assertEqual([show('red', 'classic'), show('red', 'hue'), show('red', 'solarize')], [true, false, true]);
});
