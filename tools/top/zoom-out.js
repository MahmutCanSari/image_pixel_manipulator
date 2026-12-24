// This code was written by AI (Claude) and is made only for testing and learning how AI works.

ToolRegistry.register({
  id: 'zoom-out',
  name: 'Zoom out',
  group: 'top',
  section: 'view',
  kind: 'action',
  icon: '−',
  order: 10,
  run() {
    View.zoomAt(1 / 1.25, width / 2, height / 2);
    App.emit('view');
    App.requestRedraw();
  },
});
