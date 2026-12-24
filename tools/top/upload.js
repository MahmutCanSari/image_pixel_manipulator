// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Open an image: button, or drag & drop anywhere on the page.
ToolRegistry.register({
  id: 'upload',
  name: 'Upload',
  group: 'top',
  section: 'file',
  kind: 'action',
  icon: '⬆',
  showLabel: true,
  order: 10,
  enabled: () => true,

  init() {
    this.input = document.createElement('input');
    this.input.type = 'file';
    this.input.accept = 'image/*';
    this.input.hidden = true;
    this.input.addEventListener('change', () => {
      App.loadFile(this.input.files[0]);
      this.input.value = '';
    });
    document.body.appendChild(this.input);

    const overlay = document.getElementById('drop-overlay');
    let depth = 0; // dragenter/leave fire for child elements too
    window.addEventListener('dragenter', e => {
      e.preventDefault();
      depth++;
      overlay.classList.add('visible');
    });
    window.addEventListener('dragleave', () => {
      depth = Math.max(0, depth - 1);
      if (!depth) overlay.classList.remove('visible');
    });
    window.addEventListener('dragover', e => e.preventDefault());
    window.addEventListener('drop', e => {
      e.preventDefault();
      depth = 0;
      overlay.classList.remove('visible');
      const file = e.dataTransfer.files[0];
      if (file) App.loadFile(file);
    });
  },

  run() {
    this.input.click();
  },
});
