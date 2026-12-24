// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Download the working image as PNG (an unapplied filter preview is not included).
ToolRegistry.register({
  id: 'save',
  name: 'Save',
  group: 'top',
  section: 'file',
  kind: 'action',
  icon: '⬇',
  showLabel: true,
  order: 20,

  run() {
    if (App.hasImage()) App.img.save('edited-image', 'png');
  },
});
