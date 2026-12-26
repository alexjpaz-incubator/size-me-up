// Tries the camera view without a phone: a pretend WebXR session in headless Chromium, with a wall and
// then a counter under the middle of the screen. Checks each step and saves pictures.
//   npm run build && node tools/ar-check.mjs [folder for the pictures]
// Needs Playwright (not a dependency of the app). It cannot show what a real camera and ARCore do.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

// Found beside the app or, with NODE_PATH=$(npm root -g), where it is installed for everything.
const { chromium } = createRequire(import.meta.url)('playwright');

const out = process.argv[2] || '.';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://x').pathname;
  try {
    const body = await readFile(join('public', path === '/' ? 'index.html' : path));
    response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/html' }).end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(0);
await new Promise((done) => server.once('listening', done));

function pretendXR() {
  // The phone: 40 cm above the counter and 40 cm back from the spot, looking down at it.
  const eye = [0, 0, 0];
  const pitch = -Math.PI / 4;
  const [c, s] = [Math.cos(pitch), Math.sin(pitch)];
  const view = [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, ...eye, 1];
  const f = 1 / Math.tan((60 * Math.PI) / 360);
  const lens = (aspect) => [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, -1.0002, -1, 0, 0, -0.02, 0];
  const counter = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -0.4, -0.4, 1];
  const wall = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, -0.2, -0.6, 1];
  window.pretend = { surfaces: [], counter, wall, session: null };

  delete window.XRWebGLBinding;
  window.XRWebGLLayer = class {
    constructor(session, gl) { this.gl = gl; this.framebuffer = null; }
    get framebufferWidth() { return this.gl.drawingBufferWidth; }
    get framebufferHeight() { return this.gl.drawingBufferHeight; }
    getViewport() { return { x: 0, y: 0, width: this.gl.drawingBufferWidth, height: this.gl.drawingBufferHeight }; }
  };
  WebGL2RenderingContext.prototype.makeXRCompatible = async () => {};

  class Session extends EventTarget {
    renderState = { baseLayer: null };
    inputSources = [];
    enabledFeatures = ['hit-test', 'dom-overlay'];
    environmentBlendMode = 'alpha-blend';
    updateRenderState(next) { Object.assign(this.renderState, next); }
    async requestReferenceSpace(type) { return { type }; }
    async requestHitTestSource() { return { cancel() {} }; }
    requestAnimationFrame(callback) {
      return requestAnimationFrame((time) => {
        const layer = this.renderState.baseLayer;
        const pose = { matrix: view };
        callback(time, {
          session: this,
          getViewerPose: () => ({ transform: pose, views: [{ eye: 'none', transform: pose, projectionMatrix: lens(layer.framebufferWidth / layer.framebufferHeight) }] }),
          getHitTestResults: () => window.pretend.surfaces.map((matrix) => ({ getPose: () => ({ transform: { matrix } }) })),
          getPose: () => null,
        });
      });
    }
    cancelAnimationFrame(id) { cancelAnimationFrame(id); }
    async end() { this.dispatchEvent(new Event('end')); }
  }
  Object.defineProperty(navigator, 'xr', {
    value: {
      isSessionSupported: async (mode) => mode === 'immersive-ar',
      requestSession: async () => (window.pretend.session = new Session()),
      addEventListener() {},
    },
  });
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
await page.addInitScript(pretendXR);
await page.goto(`http://localhost:${server.address().port}/`);
// A kitchen-colored page behind the see-through picture, in place of the camera.
await page.addStyleTag({ content: 'body { background: linear-gradient(#c9b79c 35%, #8d7b66 35%) !important; }' });

const hint = () => page.textContent('#ar-hint');
const shot = (name) => page.screenshot({ path: join(out, `ar-${name}.png`) });
const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const surfaces = async (...names) => {
  await page.evaluate((list) => { window.pretend.surfaces = list.map((name) => window.pretend[name]); }, names);
  await frames();
};
const tap = async () => {
  await page.evaluate(() => window.pretend.session.dispatchEvent(new Event('select')));
  await frames();
};

await shot('0-before');
await page.click('#ar');
await page.waitForSelector('#ar-overlay:not([hidden])');
await page.addStyleTag({ content: 'main > :not(canvas) { visibility: hidden !important; }' }); // as on the phone: only the camera view shows
await frames();
assert.match(await hint(), /Point the camera/);
assert.equal(await page.isVisible('#ar-tools'), false);
await shot('1-looking');

await surfaces('wall');
assert.match(await hint(), /Point the camera/, 'a wall is not a place to set it down');

await surfaces('wall', 'counter');
assert.match(await hint(), /Tap to set it down/);
assert.equal(await page.isVisible('#ar-move'), false);
await shot('2-aiming');

await tap();
assert.match(await hint(), /Walk around/);
assert.equal(await page.isVisible('#ar-move'), true);
await page.click('#ar-right');
await frames();
await shot('3-placed-turned');

await page.click('#ar-things');
assert.equal(await page.getAttribute('#ar-things', 'aria-pressed'), 'false');
await frames();
await shot('4-item-only');

await page.click('#ar-sizes');
await frames();
await shot('5-no-sizes');

await page.click('#ar-move');
assert.match(await hint(), /Tap to set it down/);
await tap();
assert.match(await hint(), /Walk around/);

await page.click('#ar-done');
await page.waitForSelector('#ar-overlay', { state: 'hidden' });
await page.addStyleTag({ content: 'main > :not(canvas) { visibility: visible !important; }' });
await frames();
await shot('6-back');

await browser.close();
server.close();
assert.deepEqual(errors, []);
console.log('The camera view went through every step.');
