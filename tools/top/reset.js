// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Go back to the uploaded image. This is itself undoable.
ToolRegistry.register({
  id: 'reset',
  name: 'Reset to original',
  group: 'top',
  section: 'history',
  kind: 'action',
  icon: '⟲',
  order: 30,
  run: () => App.resetToOriginal(),
});
