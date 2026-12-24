// This code was written by AI (Claude) and is made only for testing and learning how AI works.

ToolRegistry.register({
  id: 'redo',
  name: 'Redo',
  group: 'top',
  section: 'history',
  kind: 'action',
  icon: '↷',
  order: 20,
  enabled: () => History.canRedo(),
  run: () => App.redo(),
});
