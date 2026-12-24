// This code was written by AI (Claude) and is made only for testing and learning how AI works.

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
