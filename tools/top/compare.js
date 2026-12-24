// Hold to show the original image.
ToolRegistry.register({
  id: 'compare',
  name: 'Hold to compare with original',
  group: 'top',
  section: 'history',
  kind: 'hold',
  icon: '◧',
  order: 40,

  press() {
    App.showOriginal = true;
    App.requestRedraw();
  },

  release() {
    App.showOriginal = false;
    App.requestRedraw();
  },
});
