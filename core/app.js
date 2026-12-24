// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Global editor state: the working image, the original, the preview,
// the active tool and every tool's settings.
//
// Events (App.on(name, fn)):
//   'image'    image pixels or size changed
//   'history'  undo/redo availability changed
//   'tool'     active tool changed
//   'settings' a setting changed     (data: { tool, key })
//   'view'     zoom or pan changed
//   'panel'    the active tool wants its settings panel info/buttons refreshed
const App = {
  config: {
    maxImageSize: 2000, // larger uploads are scaled down to keep brushes fast
  },

  img: null,          // working p5.Image (pixels always loaded)
  original: null,     // the image as uploaded (for reset and compare)
  preview: null,      // optional p5.Image drawn instead of img (filter preview)
  showOriginal: false,

  defaultTool: 'pan',
  activeTool: null,
  settings: {},
  listeners: {},
  redrawPending: false,

  // ---------- events ----------
  on(name, fn) {
    (this.listeners[name] = this.listeners[name] || []).push(fn);
  },

  emit(name, data) {
    for (const fn of this.listeners[name] || []) fn(data);
  },

  requestRedraw() {
    if (this.redrawPending || typeof redraw !== 'function') return;
    this.redrawPending = true;
    requestAnimationFrame(() => {
      this.redrawPending = false;
      redraw();
    });
  },

  // ---------- images ----------
  hasImage() {
    return !!this.img;
  },

  copyImage(src) {
    src.loadPixels();
    const c = createImage(src.width, src.height);
    c.loadPixels();
    c.pixels.set(src.pixels);
    c.updatePixels();
    return c;
  },

  loadFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      alert('Please choose an image file.');
      return;
    }
    const url = URL.createObjectURL(file);
    loadImage(
      url,
      img => {
        URL.revokeObjectURL(url);
        this.setNewImage(img);
      },
      () => {
        URL.revokeObjectURL(url);
        alert('Could not open that image.');
      }
    );
  },

  setNewImage(img) {
    const max = this.config.maxImageSize;
    if (img.width > max || img.height > max) {
      const scale = max / Math.max(img.width, img.height);
      img.resize(Math.round(img.width * scale), Math.round(img.height * scale));
    }
    this.original = this.copyImage(img);
    this.img = this.copyImage(img);
    this.preview = null;
    History.clear();
    this.fitView();
    this.setTool(this.defaultTool);
    this.emit('image', { newImage: true });
    this.emit('history');
    this.requestRedraw();
  },

  // Call after editing App.img.pixels directly.
  imageChanged() {
    this.img.updatePixels();
    if (this.activeTool && this.activeTool.onImageChange) this.activeTool.onImageChange();
    this.emit('image');
    this.requestRedraw();
  },

  // Swap in a new working image (e.g. a different size after crop).
  replaceImage(img) {
    img.loadPixels();
    this.img = img;
    this.imageChanged();
  },

  snapshot() {
    return { w: this.img.width, h: this.img.height, data: new Uint8ClampedArray(this.img.pixels) };
  },

  restore(snap) {
    if (snap.w === this.img.width && snap.h === this.img.height) {
      this.img.pixels.set(snap.data);
      this.imageChanged();
    } else {
      const img = createImage(snap.w, snap.h);
      img.loadPixels();
      img.pixels.set(snap.data);
      this.replaceImage(img);
      this.fitView(); // size changed (e.g. undoing a crop): re-center
    }
  },

  // ---------- history ----------
  // Call BEFORE changing the image, so the change can be undone.
  saveHistory() {
    if (!this.img) return;
    History.push(this.snapshot());
    this.emit('history');
  },

  undo() {
    if (!this.img) return;
    const snap = History.undo(this.snapshot());
    if (snap) this.restore(snap);
    this.emit('history');
  },

  redo() {
    if (!this.img) return;
    const snap = History.redo(this.snapshot());
    if (snap) this.restore(snap);
    this.emit('history');
  },

  resetToOriginal() {
    if (!this.img) return;
    this.saveHistory();
    this.replaceImage(this.copyImage(this.original));
    this.fitView();
  },

  // ---------- view ----------
  fitView() {
    if (!this.img) return;
    View.fit(this.img.width, this.img.height, width, height);
    this.emit('view');
    this.requestRedraw();
  },

  // ---------- tools ----------
  setTool(id) {
    const tool = ToolRegistry.get(id);
    if (!tool || tool.kind !== 'mode') return;
    const prev = this.activeTool;
    if (prev === tool) return;
    if (prev && prev.deactivate) prev.deactivate();
    this.activeTool = tool;
    if (tool.activate) tool.activate();
    Input.updateCursor();
    this.emit('tool', tool);
    this.requestRedraw();
  },

  getSettings(id) {
    if (!this.settings[id]) {
      this.settings[id] = ToolRegistry.defaults(ToolRegistry.get(id));
    }
    return this.settings[id];
  },

  setSetting(id, key, value) {
    this.getSettings(id)[key] = value;
    const tool = ToolRegistry.get(id);
    if (tool.onSettingsChange) tool.onSettingsChange(key, value);
    this.emit('settings', { tool, key });
    this.requestRedraw();
  },
};
