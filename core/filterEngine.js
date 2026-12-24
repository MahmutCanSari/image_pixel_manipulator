// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Shared per-pixel filter code, used by whole-image filters (live preview + Apply)
// and later by the filter brush.
//
// A filter tool defines:
//   pixel(r, g, b, ctx, out)  write the new color into out[0..2] (0-255, clamped later)
//   prepare(settings)         optional: precompute values once; the result is passed as ctx
//                             (without prepare, ctx is the settings object itself)
const FilterEngine = {
  // Runs the filter over every pixel of src (RGBA array) into dst (same length).
  // strength 0..1 blends between the source and the filtered color.
  apply(src, dst, tool, settings, strength = 1) {
    const ctx = tool.prepare ? tool.prepare(settings) : settings;
    const px = tool.pixel;
    const out = [0, 0, 0];
    const full = strength >= 1;
    for (let i = 0; i < src.length; i += 4) {
      const r = src[i], g = src[i + 1], b = src[i + 2];
      px(r, g, b, ctx, out);
      if (full) {
        dst[i] = out[0];
        dst[i + 1] = out[1];
        dst[i + 2] = out[2];
      } else {
        dst[i] = r + (out[0] - r) * strength;
        dst[i + 1] = g + (out[1] - g) * strength;
        dst[i + 2] = b + (out[2] - b) * strength;
      }
      dst[i + 3] = src[i + 3];
    }
  },

  // Returns fn(r, g, b, out) with the settings already prepared (for brushes).
  pixelFn(tool, settings) {
    const ctx = tool.prepare ? tool.prepare(settings) : settings;
    const px = tool.pixel;
    return (r, g, b, out) => px(r, g, b, ctx, out);
  },
};

// Live preview while a filter is selected; Apply makes it permanent.
const FilterMode = {
  pending: false,

  refresh(tool) {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => {
      this.pending = false;
      if (App.activeTool !== tool || !App.img) return;
      const img = App.img;
      if (!App.preview || App.preview.width !== img.width || App.preview.height !== img.height) {
        App.preview = createImage(img.width, img.height);
      }
      App.preview.loadPixels();
      FilterEngine.apply(img.pixels, App.preview.pixels, tool, App.getSettings(tool.id));
      App.preview.updatePixels();
      App.requestRedraw();
    });
  },

  apply(tool) {
    if (!App.img) return;
    App.saveHistory();
    FilterEngine.apply(App.img.pixels, App.img.pixels, tool, App.getSettings(tool.id));
    App.preview = null;
    App.imageChanged();
    App.setTool(App.defaultTool);
  },
};

ToolRegistry.defineGroup('filter', tool => {
  if (typeof tool.pixel !== 'function') {
    throw new Error(`Filter "${tool.id}" needs a pixel(r, g, b, ctx, out) function`);
  }
  tool.kind = 'mode';
  tool.cursor = 'default';
  tool.activate = () => FilterMode.refresh(tool);
  tool.deactivate = () => {
    App.preview = null;
    App.requestRedraw();
  };
  tool.onSettingsChange = () => FilterMode.refresh(tool);
  tool.onImageChange = () => FilterMode.refresh(tool);
  tool.panelButtons = [
    { label: 'Apply', primary: true, enabled: () => App.hasImage(), run: () => FilterMode.apply(tool) },
    { label: 'Cancel', run: () => App.setTool(App.defaultTool) },
  ];
  if (!tool.description) tool.description = 'Preview updates live. Apply to keep the change.';
});
