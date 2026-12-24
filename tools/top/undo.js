// This code was written by AI (Claude) and is made only for testing and learning how AI works.

ToolRegistry.register({
  id: 'undo',
  name: 'Undo',
  group: 'top',
  section: 'history',
  kind: 'action',
  icon: '↶',
  order: 10,
  enabled: () => History.canUndo(),
  run: () => App.undo(),
});
