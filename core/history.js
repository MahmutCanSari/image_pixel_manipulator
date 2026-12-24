// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Undo/redo stacks of image snapshots: { w, h, data: Uint8ClampedArray }.
// Pure data structure; App decides when to take snapshots.
const History = {
  undoStack: [],
  redoStack: [],
  maxBytes: 300 * 1024 * 1024, // memory budget for all snapshots together

  push(snapshot) {
    this.undoStack.push(snapshot);
    this.redoStack.length = 0;
    this.trim();
  },

  // `current` is the state being left, so it can be restored by redo/undo.
  undo(current) {
    if (!this.undoStack.length) return null;
    this.redoStack.push(current);
    return this.undoStack.pop();
  },

  redo(current) {
    if (!this.redoStack.length) return null;
    this.undoStack.push(current);
    return this.redoStack.pop();
  },

  canUndo() {
    return this.undoStack.length > 0;
  },

  canRedo() {
    return this.redoStack.length > 0;
  },

  clear() {
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  },

  bytes() {
    let total = 0;
    for (const s of this.undoStack) total += s.data.length;
    for (const s of this.redoStack) total += s.data.length;
    return total;
  },

  // Drop the oldest undo steps until we fit the budget (always keep one).
  trim() {
    while (this.undoStack.length > 1 && this.bytes() > this.maxBytes) {
      this.undoStack.shift();
    }
  },
};
