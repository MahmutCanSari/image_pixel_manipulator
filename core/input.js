// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Mouse/keyboard on the canvas, forwarded to the active tool.
//
// Mode tools may define:
//   mouseDown(e), mouseDrag(e), mouseUp(e), mouseMove(e)
//     e = { sx, sy (canvas px), ix, iy (image px), button, shift, alt, ctrl, event }
//   keyDown(event) -> return true if handled
//   drawOverlay()   draw on top of the image (screen coordinates)
//   cursor          CSS cursor, or 'none' to hide it
//
// Middle mouse or holding Space pans with any tool. The mouse wheel zooms.
const Input = {
  el: null,
  mouse: { sx: 0, sy: 0, ix: 0, iy: 0, inside: false },
  spaceDown: false,
  dragTool: null, // the tool receiving the current drag
  cursorOverride: null,

  init(el) {
    this.el = el;

    el.addEventListener('pointerdown', e => {
      const ev = this.makeEvent(e);
      const usePan = e.button === 1 || this.spaceDown;
      const tool = usePan ? ToolRegistry.get('pan') : App.activeTool;
      if (!tool || (!usePan && e.button !== 0)) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      this.dragTool = tool;
      if (tool.mouseDown) tool.mouseDown(ev);
      App.requestRedraw();
    });

    el.addEventListener('pointermove', e => {
      const ev = this.makeEvent(e);
      if (this.dragTool) {
        if (this.dragTool.mouseDrag) this.dragTool.mouseDrag(ev);
      } else if (App.activeTool && App.activeTool.mouseMove) {
        App.activeTool.mouseMove(ev);
      }
      App.requestRedraw();
    });

    const end = e => {
      if (!this.dragTool) return;
      const tool = this.dragTool;
      this.dragTool = null;
      if (tool.mouseUp) tool.mouseUp(this.makeEvent(e));
      this.updateCursor();
      App.requestRedraw();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);

    el.addEventListener('pointerenter', () => {
      this.mouse.inside = true;
      App.requestRedraw();
    });
    el.addEventListener('pointerleave', () => {
      this.mouse.inside = false;
      App.requestRedraw();
    });

    el.addEventListener('wheel', e => {
      e.preventDefault();
      if (!App.hasImage()) return;
      const p = this.canvasPos(e);
      View.zoomAt(Math.exp(-e.deltaY * 0.0015), p.x, p.y);
      this.makeEvent(e); // keep image coords under the cursor up to date
      App.emit('view');
      App.requestRedraw();
    }, { passive: false });

    el.addEventListener('contextmenu', e => e.preventDefault());

    window.addEventListener('keydown', e => {
      if (this.isTyping(e)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!this.spaceDown) {
          this.spaceDown = true;
          this.updateCursor();
        }
        return;
      }
      const tool = App.activeTool;
      if (tool && tool.keyDown && tool.keyDown(e)) {
        e.preventDefault();
        App.requestRedraw();
      }
    });

    window.addEventListener('keyup', e => {
      if (e.code === 'Space') {
        this.spaceDown = false;
        this.updateCursor();
      }
    });
  },

  isTyping(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA') && t.type !== 'range';
  },

  canvasPos(e) {
    const r = this.el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  },

  makeEvent(e) {
    const p = this.canvasPos(e);
    const ip = View.toImage(p.x, p.y);
    Object.assign(this.mouse, { sx: p.x, sy: p.y, ix: ip.x, iy: ip.y });
    return {
      sx: p.x, sy: p.y, ix: ip.x, iy: ip.y,
      button: e.button, shift: e.shiftKey, alt: e.altKey, ctrl: e.ctrlKey || e.metaKey,
      event: e,
    };
  },

  // Tools can set a temporary cursor (e.g. resize arrows over a crop handle).
  setCursor(css) {
    this.cursorOverride = css;
    this.updateCursor();
  },

  updateCursor() {
    if (!this.el) return;
    let c = 'default';
    if (this.spaceDown || (this.dragTool && this.dragTool.id === 'pan')) {
      c = this.dragTool ? 'grabbing' : 'grab';
    } else if (this.cursorOverride) {
      c = this.cursorOverride;
    } else if (App.activeTool && App.activeTool.cursor) {
      c = App.activeTool.cursor;
    }
    this.el.style.cursor = c;
  },
};

// The cursor override belongs to one tool; clear it when tools change.
App.on('tool', () => {
  Input.cursorOverride = null;
  Input.updateCursor();
});
