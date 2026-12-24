// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Shared brush code. Every brush gets Size, Strength and Hardness settings,
// a cursor circle, smooth strokes (dabs spaced along the mouse path) and
// one undo step per stroke.
//
// A brush tool defines:
//   dab(x, y, settings)     paint one dab centered at image position (x, y)
//   strokeStart(settings)   optional, before the first dab of a stroke
//   strokeEnd(settings)     optional, after the mouse is released
//   spacing                 optional, dab distance as a fraction of the radius (default 0.25)
//   settings                extra settings; add `top: true` to one to show it above Size
//
// Inside dab(), use BrushEngine.forEachInCircle() to visit the pixels under the brush.
const BrushEngine = {
  commonSettings: [
    { key: 'size', label: 'Size', type: 'range', min: 1, max: 400, default: 40, unit: ' px' },
    { key: 'strength', label: 'Strength', type: 'range', min: 1, max: 100, default: 100, unit: '%' },
    { key: 'hardness', label: 'Hardness', type: 'range', min: 0, max: 100, default: 50, unit: '%' },
  ],

  // Brush weight at distance d (0 = center, 1 = edge): 1 inside the hard core,
  // then a smooth fade to 0 at the edge.
  falloff(d, hardness) {
    if (d >= 1) return 0;
    if (d <= hardness) return 1;
    const t = (d - hardness) / (1 - hardness);
    return 1 - t * t * (3 - 2 * t);
  },

  // Calls fn(pixelIndex, weight) for every image pixel under the brush.
  // pixelIndex is the pixel number (multiply by 4 for the RGBA array).
  forEachInCircle(cx, cy, radius, hardness, imgW, imgH, fn) {
    const r = Math.max(radius, 0.5);
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(imgW - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(imgH - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx;
        const d = Math.sqrt(dx * dx + dy * dy) / r;
        if (d >= 1) continue;
        fn(y * imgW + x, this.falloff(d, hardness));
      }
    }
  },

  // Points every `spacing` px from (x0,y0) towards (x1,y1), not including the start.
  // Returns { points, rest } where rest is the leftover distance to carry over.
  interpolate(x0, y0, x1, y1, spacing, carry = 0) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const points = [];
    let t = spacing - carry;
    while (t <= dist) {
      points.push({ x: x0 + ((x1 - x0) * t) / dist, y: y0 + ((y1 - y0) * t) / dist });
      t += spacing;
    }
    return { points, rest: dist - (t - spacing) };
  },

  // ---------- stroke handling (shared by all brushes) ----------
  stroke: null,

  begin(tool, e) {
    if (!App.img) return;
    const s = App.getSettings(tool.id);
    App.saveHistory();
    this.stroke = { tool, x: e.ix, y: e.iy, carry: 0, dirty: null };
    if (tool.strokeStart) tool.strokeStart(s);
    this.dabAt(tool, e.ix, e.iy, s);
    this.flush();
  },

  move(tool, e) {
    const st = this.stroke;
    if (!st || st.tool !== tool) return;
    const s = App.getSettings(tool.id);
    const radius = s.size / 2;
    const spacing = Math.max(0.5, radius * (tool.spacing || 0.25));
    const { points, rest } = this.interpolate(st.x, st.y, e.ix, e.iy, spacing, st.carry);
    for (const p of points) this.dabAt(tool, p.x, p.y, s);
    st.carry = rest;
    st.x = e.ix;
    st.y = e.iy;
    this.flush();
  },

  end(tool) {
    const st = this.stroke;
    if (!st || st.tool !== tool) return;
    if (tool.strokeEnd) tool.strokeEnd(App.getSettings(tool.id));
    this.stroke = null;
    App.imageChanged();
  },

  dabAt(tool, x, y, s) {
    tool.dab(x, y, s);
    // Remember which area changed so only that part is re-uploaded for display.
    const r = Math.ceil(s.size / 2) + 1;
    const d = this.stroke.dirty;
    const box = { x0: Math.floor(x - r), y0: Math.floor(y - r), x1: Math.ceil(x + r), y1: Math.ceil(y + r) };
    this.stroke.dirty = d
      ? { x0: Math.min(d.x0, box.x0), y0: Math.min(d.y0, box.y0), x1: Math.max(d.x1, box.x1), y1: Math.max(d.y1, box.y1) }
      : box;
  },

  // Show the changed area on screen.
  flush() {
    const d = this.stroke && this.stroke.dirty;
    if (!d) return;
    const img = App.img;
    const x0 = Math.max(0, d.x0), y0 = Math.max(0, d.y0);
    const x1 = Math.min(img.width, d.x1), y1 = Math.min(img.height, d.y1);
    if (x1 > x0 && y1 > y0) img.updatePixels(x0, y0, x1 - x0, y1 - y0);
    this.stroke.dirty = null;
    App.requestRedraw();
  },

  drawCursor(tool) {
    if (!Input.mouse.inside || !App.img) return;
    const s = App.getSettings(tool.id);
    const r = (s.size / 2) * View.zoom;
    const { sx, sy } = Input.mouse;
    push();
    noFill();
    strokeWeight(1);
    stroke(0, 160);
    circle(sx, sy, r * 2 + 2);
    stroke(255, 220);
    circle(sx, sy, r * 2);
    if (s.hardness < 100 && r > 6) {
      // Inner ring: where the soft edge starts.
      stroke(255, 90);
      circle(sx, sy, r * 2 * (s.hardness / 100));
    }
    stroke(255);
    point(sx, sy);
    pop();
  },
};

ToolRegistry.defineGroup('brush', tool => {
  if (typeof tool.dab !== 'function') {
    throw new Error(`Brush "${tool.id}" needs a dab(x, y, settings) function`);
  }
  tool.kind = 'mode';
  tool.cursor = 'none';
  // Settings marked `top: true` go above Size/Strength/Hardness, the rest below.
  const top = tool.settings.filter(s => s.top);
  const rest = tool.settings.filter(s => !s.top);
  tool.settings = [...top, ...BrushEngine.commonSettings, ...rest];
  tool.mouseDown = e => BrushEngine.begin(tool, e);
  tool.mouseDrag = e => BrushEngine.move(tool, e);
  tool.mouseUp = () => BrushEngine.end(tool);
  tool.drawOverlay = () => BrushEngine.drawCursor(tool);
});
