import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

test('traffic material generation preserves RGBA bytes and caches generated canvases', async () => {
  const source = await readFile(new URL('../game/src/assets/infrastructure/traffic.mjs', import.meta.url), 'utf8');
  const previousDocument = globalThis.document;
  let allocations = 0;
  globalThis.document = {createElement(name) {
    assert.equal(name, 'canvas');
    const canvas = {width: 0, height: 0, data: null, getContext(type) {
      assert.equal(type, '2d');
      return {
        createImageData(width, height) {
          allocations++;
          return {width, height, data: new Uint8ClampedArray(width * height * 4)};
        },
        putImageData(image) { canvas.data = image.data; }
      };
    }};
    return canvas;
  }};
  try {
    // Test-only access to the private factory, with no production API change.
    const {textureCanvas} = await import('data:text/javascript;base64,' + Buffer.from(source + '\nexport {textureCanvas};\n').toString('base64'));
    const keys = ['galv', 'aluminum', 'concrete', 'asphalt', 'rubber', 'reflect', 'lensRed', 'dark']
      .flatMap(slot => ['color', 'height', 'rough', 'metal'].map(channel => `${channel}:${slot}:2`));
    const hash = createHash('sha256');
    for (const key of keys) {
      const canvas = textureCanvas(key);
      assert.equal(canvas.width, 256);
      assert.equal(canvas.height, 256);
      assert.equal(canvas.data.length, 256 * 256 * 4);
      hash.update(canvas.data);
      assert.strictEqual(textureCanvas(key), canvas);
    }
    assert.equal(allocations, 32);
    // Golden bytes from the original factory at commit c8d58ca9.
    assert.equal(hash.digest('hex'), 'c1e6d8296bf8f4aa10f809fe2b83b67cb88f2432661a1ed2520d5d81bd7cdec7');
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
