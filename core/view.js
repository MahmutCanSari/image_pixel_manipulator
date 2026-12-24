// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Zoom and pan. Screen position = pan + imagePosition * zoom.
const View = {
  zoom: 1,
  panX: 0,
  panY: 0,
  minZoom: 0.05,
  maxZoom: 32,

  clampZoom(z) {
    return Math.min(this.maxZoom, Math.max(this.minZoom, z));
  },

  // Center the image in the canvas, as large as fits (never above 4x).
  fit(imgW, imgH, canvasW, canvasH, padding = 32) {
    const zx = (canvasW - padding * 2) / imgW;
    const zy = (canvasH - padding * 2) / imgH;
    this.zoom = this.clampZoom(Math.min(zx, zy, 4));
    this.panX = (canvasW - imgW * this.zoom) / 2;
    this.panY = (canvasH - imgH * this.zoom) / 2;
  },

  // Zoom keeping the image point under (sx, sy) in place.
  zoomAt(factor, sx, sy) {
    this.setZoom(this.zoom * factor, sx, sy);
  },

  setZoom(z, sx, sy) {
    const nz = this.clampZoom(z);
    const ix = (sx - this.panX) / this.zoom;
    const iy = (sy - this.panY) / this.zoom;
    this.zoom = nz;
    this.panX = sx - ix * nz;
    this.panY = sy - iy * nz;
  },

  toImage(sx, sy) {
    return { x: (sx - this.panX) / this.zoom, y: (sy - this.panY) / this.zoom };
  },

  toScreen(ix, iy) {
    return { x: this.panX + ix * this.zoom, y: this.panY + iy * this.zoom };
  },
};
