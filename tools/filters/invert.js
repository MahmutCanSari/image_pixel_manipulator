// Invert: three ways to turn colors into their opposite.
//   Classic  - every channel becomes 255 - value (photo negative)
//   Hue      - the color turns to the opposite side of the color wheel,
//              brightness and saturation stay the same
//   Solarize - only channels brighter than the threshold are inverted
//              (the old darkroom effect of exposing a photo to light while developing)
ToolRegistry.register({
  id: 'invert',
  name: 'Invert',
  group: 'filter',
  icon: '◑',
  order: 20,
  settings: [
    {
      key: 'mode',
      label: 'Mode',
      type: 'select',
      default: 'classic',
      options: [
        { value: 'classic', label: 'Classic (negative)' },
        { value: 'hue', label: 'Hue (opposite color)' },
        { value: 'solarize', label: 'Solarize' },
      ],
    },
    {
      key: 'threshold', label: 'Threshold', type: 'range', min: 0, max: 255, default: 128,
      showIf: s => s.mode === 'solarize',
    },
    { key: 'red', label: 'Red', type: 'checkbox', default: true, showIf: s => s.mode !== 'hue' },
    { key: 'green', label: 'Green', type: 'checkbox', default: true, showIf: s => s.mode !== 'hue' },
    { key: 'blue', label: 'Blue', type: 'checkbox', default: true, showIf: s => s.mode !== 'hue' },
  ],

  pixel(r, g, b, s, out) {
    if (s.mode === 'hue') {
      // max + min - value mirrors each channel around the middle of the color's own range.
      // This is exactly a 180° hue rotation in HSL: (255, 0, 0) red -> (0, 255, 255) cyan,
      // and max and min stay the same, so lightness and saturation do not change.
      const sum = Math.max(r, g, b) + Math.min(r, g, b);
      out[0] = sum - r;
      out[1] = sum - g;
      out[2] = sum - b;
      return;
    }
    // Classic inverts always; solarize only above the threshold.
    const t = s.mode === 'solarize' ? s.threshold : -1;
    out[0] = s.red && r > t ? 255 - r : r;
    out[1] = s.green && g > t ? 255 - g : g;
    out[2] = s.blue && b > t ? 255 - b : b;
  },
});
