// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Hand tool. Also used for Space-drag and middle-mouse panning with any tool.
ToolRegistry.register({
  id: 'pan',
  name: 'Pan',
  group: 'top',
  section: 'view',
  kind: 'mode',
  icon: '✋',
  order: 30,
  cursor: 'grab',
  enabled: () => true,
  description: 'Drag to move around the image. Scroll to zoom. Hold Space or use the middle mouse button to pan while using any tool.',

  mouseDown(e) {
    this.last = { x: e.sx, y: e.sy };
    Input.updateCursor();
  },

  mouseDrag(e) {
    if (!this.last) return;
    View.panX += e.sx - this.last.x;
    View.panY += e.sy - this.last.y;
    this.last = { x: e.sx, y: e.sy };
    App.emit('view');
  },

  mouseUp() {
    this.last = null;
  },
});
