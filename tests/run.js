// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Runs the tests in Node: `node tests/run.js` (or `node tests/run.js grayscale` to filter).
// Loads every non-library script from index.html into one shared context, like the
// browser does, so each tool file is also checked to register without errors.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)]
  .map(m => m[1])
  .filter(src => !src.startsWith('libraries/') && src !== 'sketch.js');

const ctx = vm.createContext({ console, Math, Uint8ClampedArray, Float32Array, Map, Set });
ctx.window = ctx;
ctx.requestAnimationFrame = fn => fn();

for (const src of scripts) {
  vm.runInContext(fs.readFileSync(path.join(root, src), 'utf8'), ctx, { filename: src });
}

// ---- tiny test API ----
const tests = [];
ctx.test = (name, fn) => tests.push({ name, fn });
ctx.assert = (cond, msg) => { if (!cond) throw new Error(msg || 'assertion failed'); };
ctx.assertEqual = (a, b, msg) => {
  const sa = JSON.stringify(a), sb = JSON.stringify(b);
  if (sa !== sb) throw new Error(`${msg || 'not equal'}: got ${sa}, expected ${sb}`);
};
ctx.assertNear = (a, b, tol = 1, msg) => {
  if (Math.abs(a - b) > tol) throw new Error(`${msg || 'not near'}: got ${a}, expected ${b} ±${tol}`);
};
// Runs a filter tool on one pixel with given (or default) settings; returns [r,g,b].
// (Defined inside the context: top-level consts like ToolRegistry are not ctx properties.)
vm.runInContext(`
  function runFilter(id, rgb, settings) {
    const tool = ToolRegistry.get(id);
    const s = Object.assign(ToolRegistry.defaults(tool), settings);
    const src = new Uint8ClampedArray([...rgb, 255]);
    const dst = new Uint8ClampedArray(4);
    FilterEngine.apply(src, dst, tool, s);
    return [dst[0], dst[1], dst[2]];
  }

  // A fake p5.Image good enough for brush code (no p5 in Node).
  function fakeImage(w, h, rgb = [100, 100, 100]) {
    const pixels = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < pixels.length; i += 4) pixels.set([...rgb, 255], i);
    return { width: w, height: h, pixels, updated: [], updatePixels(...a) { this.updated.push(a); } };
  }

  function useFakeImage(w, h, rgb) {
    App.img = fakeImage(w, h, rgb);
    App.original = App.img;
    App.activeTool = null;
    History.clear();
    return App.img;
  }

  // Pixel [r,g,b] at (x, y) of the working image.
  function pixelAt(x, y) {
    const o = (y * App.img.width + x) * 4;
    return [App.img.pixels[o], App.img.pixels[o + 1], App.img.pixels[o + 2]];
  }
`, ctx);

const filter = process.argv[2];
const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js'))
  .filter(f => !filter || f.includes(filter));
for (const f of files) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), ctx, { filename: 'tests/' + f });
}

let failed = 0;
for (const t of tests) {
  try {
    t.fn();
    console.log('  ok   ' + t.name);
  } catch (e) {
    failed++;
    console.log('  FAIL ' + t.name + '\n       ' + e.message);
  }
}
console.log(`\n${tests.length - failed}/${tests.length} passed (${files.join(', ')})`);
process.exit(failed ? 1 : 0);
