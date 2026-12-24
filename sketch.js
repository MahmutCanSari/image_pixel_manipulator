// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// p5 entry point: sets up the canvas and draws the image, preview and tool overlay.
// Drawing only happens when something changes (App.requestRedraw), not every frame.
let checkerPattern = null;

function setup() {
  const area = document.getElementById('canvas-area');
  const c = createCanvas(area.clientWidth, area.clientHeight);
  c.parent(area);
  noLoop();

  checkerPattern = makeChecker();
  Input.init(c.elt);
  UI.init();
  App.setTool(App.defaultTool);

  new ResizeObserver(() => {
    if (area.clientWidth !== width || area.clientHeight !== height) {
      resizeCanvas(area.clientWidth, area.clientHeight);
    }
  }).observe(area);
}

// Checkerboard behind the image so transparency is visible.
function makeChecker() {
  const size = 8;
  const tile = document.createElement('canvas');
  tile.width = tile.height = size * 2;
  const g = tile.getContext('2d');
  g.fillStyle = '#3a3a40';
  g.fillRect(0, 0, size * 2, size * 2);
  g.fillStyle = '#2e2e33';
  g.fillRect(0, 0, size, size);
  g.fillRect(size, size, size, size);
  return drawingContext.createPattern(tile, 'repeat');
}

function draw() {
  background('#17171a');

  if (!App.hasImage()) {
    drawEmptyState();
    return;
  }

  const src = App.showOriginal ? App.original : App.preview || App.img;
  const w = src.width * View.zoom;
  const h = src.height * View.zoom;

  drawingContext.fillStyle = checkerPattern;
  drawingContext.fillRect(View.panX, View.panY, w, h);

  // Sharp pixels when zoomed in, smooth when zoomed out.
  if (View.zoom >= 1) noSmooth();
  else smooth();
  image(src, View.panX, View.panY, w, h);

  if (!App.showOriginal && App.activeTool && App.activeTool.drawOverlay) {
    App.activeTool.drawOverlay();
  }

  if (App.showOriginal) drawBadge('Original');
  else if (App.preview) drawBadge('Preview');
}

function drawBadge(label) {
  push();
  textSize(12);
  const tw = textWidth(label) + 16;
  noStroke();
  fill(0, 170);
  rect(12, 12, tw, 24, 4);
  fill(255);
  textAlign(LEFT, CENTER);
  text(label, 20, 24);
  pop();
}

function drawEmptyState() {
  push();
  noFill();
  stroke(80);
  strokeWeight(2);
  drawingContext.setLineDash([8, 8]);
  const bw = Math.min(420, width - 64), bh = Math.min(220, height - 64);
  rect((width - bw) / 2, (height - bh) / 2, bw, bh, 12);
  drawingContext.setLineDash([]);
  noStroke();
  fill(170);
  textAlign(CENTER, CENTER);
  textSize(16);
  text('Drop an image here', width / 2, height / 2 - 12);
  textSize(13);
  fill(120);
  text('or click Upload in the top bar', width / 2, height / 2 + 14);
  pop();
}
