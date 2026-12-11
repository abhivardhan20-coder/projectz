import assert from 'node:assert/strict';
import test from 'node:test';
import {groundAt, canOccupy, movePlayer} from '../game/src/player/navigation.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';

test('native MID road route crosses its real streamed seam in both directions', async () => {
  const world = createNativeWorld({
    siteOptions: {textureSize: 64, utilityQuality: 'mobile'},
    streamOptions: {radius: 1, maxNewTerrain: 9, maxNewSites: 1},
  });
  const left = 147, right = 153.9, z = 159;
  try {
    const start = [left, groundAt(world, left, z, 8), z];
    assert.equal(canOccupy(world, start), false, 'walkable geography without an active sector is not yet traversable');
    await world.update(left, z);
    const a = [left, groundAt(world, left, z, 8), z];
    assert.ok(canOccupy(world, a));
    const b = movePlayer(world, a, right - left, 0);
    assert.ok(Math.hypot(b[0] - right, b[2] - z) < .01, 'eastbound crosses x=150 m');
    assert.ok(Math.abs(b[1] - groundAt(world, right, z, b[1])) < .01);
    await world.update(right, z);
    const c = movePlayer(world, b, left - right, 0);
    assert.ok(Math.hypot(c[0] - left, c[2] - z) < .01, 'westbound returns across the same seam');
    assert.ok(Math.abs(c[1] - a[1]) < .01);
  } finally {
    await world.close();
  }
});
