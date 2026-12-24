// Sepia filter.

test('sepia: registered as a filter and listed in the filter brush', () => {
  const t = ToolRegistry.get('sepia');
  assert(t && t.group === 'filter');
  const opts = ToolRegistry.get('filter-brush').settings.find(s => s.key === 'filter').options();
  assert(opts.some(o => o.value === 'sepia'));
});

test('sepia: grays become warm browns (red > green > blue)', () => {
  for (const v of [40, 100, 150]) {
    const [r, g, b] = runFilter('sepia', [v, v, v]);
    assert(r > g && g > b, `${v} -> ${[r, g, b]}`);
  }
  assertEqual(runFilter('sepia', [100, 100, 100]), [135, 120, 94]);
});

test('sepia: black stays black, white becomes light cream', () => {
  assertEqual(runFilter('sepia', [0, 0, 0]), [0, 0, 0]);
  assertEqual(runFilter('sepia', [255, 255, 255]), [255, 255, 239]);
});

test('sepia: known color', () => {
  // r = .393*200 + .769*50 + .189*20 = 120.83 -> 121
  // g = .349*200 + .686*50 + .168*20 = 107.46 -> 107
  // b = .272*200 + .534*50 + .131*20 =  83.72 -> 84
  assertEqual(runFilter('sepia', [200, 50, 20]), [121, 107, 84]);
});

test('sepia: intensity blends with the original', () => {
  assertEqual(runFilter('sepia', [200, 50, 20], { intensity: 0 }), [200, 50, 20]);
  assertEqual(runFilter('sepia', [200, 50, 20], { intensity: 50 }), [160, 79, 52]); // halfway: 200->160.4, 50->78.7, 20->51.9
});

test('sepia: every color becomes a brown tone', () => {
  // Outputs always have red >= green >= blue: brownish, never e.g. blue or green.
  for (const rgb of [[255, 0, 0], [0, 255, 0], [0, 0, 255], [30, 200, 220]]) {
    const [r, g, b] = runFilter('sepia', rgb);
    assert(r >= g && g >= b, `${rgb} -> ${[r, g, b]}`);
  }
});
