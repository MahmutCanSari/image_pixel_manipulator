// Sepia: the warm brown look of old photographs.
//
// Each new channel is a weighted mix of the old red, green and blue
// (the widely used sepia matrix). Red gets the most, blue the least,
// which turns grays into warm browns. Intensity blends with the original.
ToolRegistry.register({
  id: 'sepia',
  name: 'Sepia',
  group: 'filter',
  icon: '◒',
  order: 30,
  settings: [
    { key: 'intensity', label: 'Intensity', type: 'range', min: 0, max: 100, default: 100, unit: '%' },
  ],

  prepare(s) {
    return { k: s.intensity / 100 };
  },

  pixel(r, g, b, ctx, out) {
    const sr = 0.393 * r + 0.769 * g + 0.189 * b;
    const sg = 0.349 * r + 0.686 * g + 0.168 * b;
    const sb = 0.272 * r + 0.534 * g + 0.131 * b;
    // Values above 255 are cut off later (bright areas become a light cream).
    const k = ctx.k;
    out[0] = r + (Math.min(255, sr) - r) * k;
    out[1] = g + (Math.min(255, sg) - g) * k;
    out[2] = b + (Math.min(255, sb) - b) * k;
  },
});
