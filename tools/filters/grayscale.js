// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Grayscale: turns every pixel into a shade of gray.
ToolRegistry.register({
  id: 'grayscale',
  name: 'Grayscale',
  group: 'filter',
  icon: '◐',
  order: 10,
  settings: [
    {
      key: 'method',
      label: 'Method',
      type: 'select',
      default: 'luminance',
      options: [
        { value: 'luminance', label: 'Luminance (natural)' },
        { value: 'average', label: 'Average' },
        { value: 'lightness', label: 'Lightness' },
      ],
    },
  ],

  pixel(r, g, b, s, out) {
    let v;
    if (s.method === 'average') {
      v = (r + g + b) / 3;
    } else if (s.method === 'lightness') {
      v = (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
    } else {
      // Rec. 709 weights: green looks brightest to the eye, blue darkest.
      v = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    out[0] = out[1] = out[2] = v;
  },
});
