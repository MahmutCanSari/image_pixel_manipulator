// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Filter brush: paints any filter from the Filters group onto part of the image.
// New filters show up here automatically.
//
// Within one stroke, painting over the same spot again does not make it stronger:
// each pixel remembers the highest brush coverage it got (the stroke mask), and the
// result is always blended from the pixels as they were when the stroke started.
ToolRegistry.register({
  id: 'filter-brush',
  name: 'Filter brush',
  group: 'brush',
  icon: '🖌',
  order: 20,
  description: 'Paint a filter onto parts of the image. One stroke = one undo step.',
  settings: [
    {
      key: 'filter',
      label: 'Filter',
      type: 'select',
      default: 'grayscale',
      top: true,          // shown first, above Size/Strength/Hardness
      rebuildPanel: true, // show the chosen filter's settings
      options: () => ToolRegistry.byGroup('filter').map(f => ({ value: f.id, label: f.name })),
    },
  ],

  // The filter this brush paints (falls back to the first filter if the saved one is gone).
  currentFilter(s) {
    return ToolRegistry.get(s.filter) || ToolRegistry.byGroup('filter')[0] || null;
  },

  linkedTool() {
    return this.currentFilter(App.getSettings(this.id));
  },

  strokeStart(s) {
    const filter = this.currentFilter(s);
    this.fn = filter ? FilterEngine.pixelFn(filter, App.getSettings(filter.id)) : null;
    this.src = new Uint8ClampedArray(App.img.pixels);
    this.mask = new Float32Array(App.img.width * App.img.height);
    this.out = [0, 0, 0];
  },

  dab(x, y, s) {
    if (!this.fn) return;
    const { fn, src, mask, out } = this;
    const px = App.img.pixels;
    const strength = s.strength / 100;
    BrushEngine.forEachInCircle(x, y, s.size / 2, s.hardness / 100, App.img.width, App.img.height, (i, w) => {
      const m = w * strength;
      if (m <= mask[i]) return;
      mask[i] = m;
      const o = i * 4;
      const r = src[o], g = src[o + 1], b = src[o + 2];
      fn(r, g, b, out);
      px[o] = r + (out[0] - r) * m;
      px[o + 1] = g + (out[1] - g) * m;
      px[o + 2] = b + (out[2] - b) * m;
    });
  },

  strokeEnd() {
    this.src = this.mask = this.fn = null;
  },
});
