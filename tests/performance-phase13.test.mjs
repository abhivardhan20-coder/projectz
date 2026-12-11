import test from 'node:test';
import assert from 'node:assert/strict';
import {createRenderBudget,framebufferPlan} from '../game/src/host/render-budget.mjs';

test('all current quality and viewport plans retain one native full HD framebuffer',()=>{
 for(const quality of ['low','auto','high'])for(const [w,h] of [[800,560],[1920,1080],[3440,1440]]){
  const p=framebufferPlan(w,h,quality);assert.deepEqual([p.width,p.height,p.ratio],[1920,1080,1]);
 }
});
