// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Crop: drag a box, adjust it with the handles, Enter or Apply to crop, Esc to cancel.
ToolRegistry.register({
  id: 'crop',
  name: 'Crop',
  group: 'top',
  section: 'view',
  kind: 'mode',
  icon: '⛶',
  order: 40,
  cursor: 'crosshair',
  description: 'Drag on the image to select an area. Drag the handles or the box to adjust it. Enter to crop, Esc to cancel.',

  rect: null,   // { x, y, w, h } in image pixels
  drag: null,
  handleSize: 8, // screen px

  panelButtons: [
    { label: 'Crop', primary: true, enabled: () => !!ToolRegistry.get('crop').rect, run: () => ToolRegistry.get('crop').apply() },
    { label: 'Cancel', run: () => ToolRegistry.get('crop').cancel() },
  ],

  info() {
    return this.rect ? `${this.rect.w} × ${this.rect.h} px` : '';
  },

  // ---------- geometry helpers (pure, tested) ----------

  // Rectangle from two corner points, clamped to the image and rounded.
  rectFromPoints(x0, y0, x1, y1, imgW, imgH) {
    const cx = v => Math.min(imgW, Math.max(0, Math.round(v)));
    const cy = v => Math.min(imgH, Math.max(0, Math.round(v)));
    const ax = cx(x0), bx = cx(x1), ay = cy(y0), by = cy(y1);
    return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
  },

  // Move the edges named in `handle` ('n','s','e','w' combos) by (dx, dy).
  resizeRect(r, handle, dx, dy, imgW, imgH) {
    let x0 = r.x, y0 = r.y, x1 = r.x + r.w, y1 = r.y + r.h;
    if (handle.includes('w')) x0 += dx;
    if (handle.includes('e')) x1 += dx;
    if (handle.includes('n')) y0 += dy;
    if (handle.includes('s')) y1 += dy;
    return this.rectFromPoints(x0, y0, x1, y1, imgW, imgH);
  },

  // Move the whole box, keeping it inside the image.
  moveRect(r, dx, dy, imgW, imgH) {
    const x = Math.min(imgW - r.w, Math.max(0, Math.round(r.x + dx)));
    const y = Math.min(imgH - r.h, Math.max(0, Math.round(r.y + dy)));
    return { x, y, w: r.w, h: r.h };
  },

  // Copy a region out of an RGBA buffer.
  cropPixels(src, srcW, r) {
    const out = new Uint8ClampedArray(r.w * r.h * 4);
    for (let row = 0; row < r.h; row++) {
      const start = ((r.y + row) * srcW + r.x) * 4;
      out.set(src.subarray(start, start + r.w * 4), row * r.w * 4);
    }
    return out;
  },

  // ---------- interaction ----------

  screenRect() {
    const a = View.toScreen(this.rect.x, this.rect.y);
    return { x: a.x, y: a.y, w: this.rect.w * View.zoom, h: this.rect.h * View.zoom };
  },

  handles() {
    const s = this.screenRect();
    const mx = s.x + s.w / 2, my = s.y + s.h / 2;
    return [
      ['nw', s.x, s.y], ['n', mx, s.y], ['ne', s.x + s.w, s.y],
      ['e', s.x + s.w, my], ['se', s.x + s.w, s.y + s.h], ['s', mx, s.y + s.h],
      ['sw', s.x, s.y + s.h], ['w', s.x, my],
    ];
  },

  hitTest(sx, sy) {
    if (!this.rect) return null;
    const hs = this.handleSize;
    for (const [name, x, y] of this.handles()) {
      if (Math.abs(sx - x) <= hs && Math.abs(sy - y) <= hs) return name;
    }
    const s = this.screenRect();
    if (sx > s.x && sx < s.x + s.w && sy > s.y && sy < s.y + s.h) return 'move';
    return null;
  },

  cursorFor(hit) {
    const map = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize',
      nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', move: 'move' };
    return map[hit] || null;
  },

  mouseMove(e) {
    Input.setCursor(this.cursorFor(this.hitTest(e.sx, e.sy)));
  },

  mouseDown(e) {
    if (!App.img) return;
    const hit = this.hitTest(e.sx, e.sy);
    if (hit) {
      this.drag = { mode: hit, startX: e.ix, startY: e.iy, rect0: { ...this.rect } };
    } else {
      this.drag = { mode: 'new', startX: e.ix, startY: e.iy };
      this.rect = this.rectFromPoints(e.ix, e.iy, e.ix, e.iy, App.img.width, App.img.height);
    }
    App.emit('panel');
  },

  mouseDrag(e) {
    if (!this.drag) return;
    const W = App.img.width, H = App.img.height;
    const d = this.drag;
    const dx = e.ix - d.startX, dy = e.iy - d.startY;
    if (d.mode === 'new') {
      this.rect = this.rectFromPoints(d.startX, d.startY, e.ix, e.iy, W, H);
    } else if (d.mode === 'move') {
      this.rect = this.moveRect(d.rect0, dx, dy, W, H);
    } else {
      this.rect = this.resizeRect(d.rect0, d.mode, dx, dy, W, H);
    }
    App.emit('panel');
  },

  mouseUp() {
    this.drag = null;
    if (this.rect && (this.rect.w < 1 || this.rect.h < 1)) this.rect = null;
    App.emit('panel');
  },

  keyDown(e) {
    if (e.key === 'Enter' && this.rect) {
      this.apply();
      return true;
    }
    if (e.key === 'Escape') {
      this.cancel();
      return true;
    }
    return false;
  },

  apply() {
    const r = this.rect;
    if (!r || !App.img) return;
    App.saveHistory();
    const img = createImage(r.w, r.h);
    img.loadPixels();
    img.pixels.set(this.cropPixels(App.img.pixels, App.img.width, r));
    img.updatePixels();
    // Keep the cropped area where it was on screen.
    View.panX += r.x * View.zoom;
    View.panY += r.y * View.zoom;
    this.rect = null;
    App.replaceImage(img);
    App.emit('view');
    App.emit('panel');
  },

  cancel() {
    this.rect = null;
    this.drag = null;
    App.emit('panel');
    App.requestRedraw();
  },

  deactivate() {
    this.cancel();
  },

  onImageChange() {
    // Undo/redo while cropping may change the size; drop the old box.
    if (this.rect && (this.rect.x + this.rect.w > App.img.width || this.rect.y + this.rect.h > App.img.height)) {
      this.rect = null;
    }
  },

  drawOverlay() {
    if (!this.rect) return;
    const s = this.screenRect();
    push();
    noStroke();
    fill(0, 150);
    // Darken everything outside the box.
    rect(0, 0, width, s.y);
    rect(0, s.y + s.h, width, height - s.y - s.h);
    rect(0, s.y, s.x, s.h);
    rect(s.x + s.w, s.y, width - s.x - s.w, s.h);

    noFill();
    stroke(255, 60);
    strokeWeight(1);
    for (let i = 1; i < 3; i++) {
      line(s.x + (s.w * i) / 3, s.y, s.x + (s.w * i) / 3, s.y + s.h);
      line(s.x, s.y + (s.h * i) / 3, s.x + s.w, s.y + (s.h * i) / 3);
    }
    stroke(255);
    rect(s.x, s.y, s.w, s.h);

    fill(255);
    stroke(0);
    const hs = this.handleSize;
    for (const [, x, y] of this.handles()) rect(x - hs / 2, y - hs / 2, hs, hs);
    pop();
  },
});
