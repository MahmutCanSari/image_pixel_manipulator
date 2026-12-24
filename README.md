# Pixel Manipulator

> **Note:** This code was written by AI (Claude) and is made only for testing and learning how AI works.

A small image editor that runs in the browser, built with [p5.js](https://p5js.org/).
Upload an image, then change its pixels with **filters** (they change the whole image)
or **brushes** (they change only where you paint). Save the result as a PNG.

## What it does

**Top bar**

| Tool | What it does |
|---|---|
| ⬆ Upload | Open an image (you can also drag & drop it onto the page). Images over 2000 px are scaled down to keep brushes fast. |
| ⬇ Save | Download the edited image as PNG. |
| ↶ Undo / ↷ Redo | Step back and forward through your edits. |
| ⟲ Reset | Go back to the uploaded image (you can undo this too). |
| ◧ Compare | Hold to see the original image. |
| − / % / + | Zoom out, fit to screen, zoom in. The mouse wheel also zooms. |
| ✋ Pan | Drag to move around. Space + drag or the middle mouse button pans with any tool. |
| ⛶ Crop | Drag a box, adjust it with the handles, press Enter (or Crop) to cut. Esc cancels. |

**Filters** (left bar, group 1): pick one and see a live preview, then press **Apply** to keep it.

- **Grayscale**: methods *Luminance* (natural, weighted by how bright each color looks to the eye), *Average* and *Lightness*.
- **Invert**, with three modes:
  - *Classic*: every channel becomes `255 - value`, like a photo negative. Red, green and blue can be switched on and off separately.
  - *Hue*: each color turns to the opposite side of the color wheel (red to cyan) while brightness and saturation stay the same (`max + min - value` per channel).
  - *Solarize*: only channels brighter than the *Threshold* are inverted, like the old darkroom effect.
- **Sepia**: the warm brown look of old photos. Each new channel is a weighted mix of the old red, green and blue (more red, less blue). *Intensity* blends it with the original.

**Brushes** (left bar, group 2): every brush has these settings:

- **Size**: the brush diameter in image pixels.
- **Strength**: how much of the effect one stroke can give at most (like paint opacity). Going over the same spot in one stroke does not add up; a new stroke does.
- **Hardness**: where the edge starts to fade. 100% gives a sharp edge, 0% fades out from the center like an airbrush.

Available brushes:

- **Filter brush**: paints any filter onto part of the image. New filters appear in it automatically, and the chosen filter's settings show in the brush panel.

More filters and brushes are planned (see the roadmap below).

## How to run it

The app is plain HTML/CSS/JavaScript, so there is nothing to install or build.

1. Open the folder in VS Code.
2. Start it with the **Live Server** extension (or any local web server, e.g. `python -m http.server`).
3. Open the page in the browser.

Opening `index.html` directly as a file does not work: the p5.sound library fails to load from `file://`, and p5 then does not start.

## How it works

```
index.html          loads everything in order
sketch.js           p5 setup/draw: draws the image, preview and tool overlays
style.css           dark theme layout
core/
  registry.js       ToolRegistry: the list of all tools
  app.js            App: working image, original, preview, settings, events
  history.js        undo/redo snapshots (with a memory limit)
  view.js           zoom and pan math (screen <-> image coordinates)
  input.js          mouse, wheel and keyboard -> active tool
  filterEngine.js   runs a filter on every pixel; live preview + Apply
  brushEngine.js    shared brush code: size/strength/hardness, strokes, cursor
ui/
  ui.js             builds the top bar, tool lists and settings panel from the registry
tools/
  top/              upload, save, undo, redo, reset, compare, zoom, pan, crop
  filters/          one file per filter
  brushes/          one file per brush
tests/              unit tests (run with Node)
```

**The main idea: every tool is one file.** A tool file registers itself with
`ToolRegistry.register({...})`. It describes its name, icon, group and settings,
plus the code that does the work. The UI reads the registry and builds the buttons
and the setting controls (sliders, dropdowns, ...) by itself, so the UI code
never needs to know about a specific tool.

**Filters** only describe what happens to *one* pixel:

```js
pixel(r, g, b, settings, out) { /* write the new color into out[0], out[1], out[2] */ }
```

The filter engine runs that function over every pixel, shows it as a preview,
and on Apply writes it into the image (as one undo step). The filter brush reuses
the same function, which is why every filter also works as a brush.

**Brushes** describe one *dab* (one stamp of the brush). The brush engine spaces dabs evenly
along the mouse path, adds the shared settings, draws the cursor circle, and makes each stroke
one undo step. `BrushEngine.forEachInCircle()` gives the dab every pixel under the brush together
with its weight (1 in the hard core, fading to 0 at the edge).

**Undo** works by saving a copy of the image's pixels before each change.

## Adding a new tool

1. Create a file, e.g. `tools/filters/swap-red-blue.js`:

   ```js
   ToolRegistry.register({
     id: 'swap-red-blue',
     name: 'Swap red/blue',
     group: 'filter',
     icon: '⇄',
     order: 100,
     settings: [],
     pixel(r, g, b, s, out) {
       out[0] = b;
       out[1] = g;
       out[2] = r;
     },
   });
   ```

2. Add it to `index.html` in the matching section:

   ```html
   <script src="tools/filters/swap-red-blue.js"></script>
   ```

That's all: the button, its settings panel, the preview, Apply and the filter brush support
appear by themselves.

Setting types: `range` (slider: `min`, `max`, `step`, `unit`), `select` (`options`),
`color` and `checkbox`. Every setting needs a `default`. Double-click a slider to reset it.

## Tests

```bash
node tests/run.js              # all tests
node tests/run.js grayscale    # only test files whose name contains "grayscale"
```

The runner loads every script listed in `index.html` (except p5), so it also checks that
each tool registers without errors. Each tool gets its own test file in `tests/`.

## Roadmap

- [x] Core: layout, tool registry, auto-built UI, zoom/pan, upload/save, undo/redo, reset, compare, crop
- [x] Filter system (live preview + Apply) and brush system
- [x] Filters: Grayscale, Invert, Sepia
- [x] Filter brush
- [ ] Filters: Threshold, Brightness, Contrast, Saturation, Hue shift
- [ ] Brushes: Mix/smudge, Glitch (pixel sort, patterns, RGB shift)
- [ ] Keyboard shortcuts
- [ ] Polish and performance
