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
