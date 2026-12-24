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
