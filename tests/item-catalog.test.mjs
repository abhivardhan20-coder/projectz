import assert from 'node:assert/strict';
import test from 'node:test';
import {items,recipes,newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {FOOD_VISUALS,EQUIPMENT_VISUALS} from '../game/src/gameplay/food-equipment-r03.mjs';
import {materialItems} from '../game/src/gameplay/resource-stock.mjs';
import {TOOL_ITEMS} from '../game/src/gameplay/workshop-state.mjs';

test('canonical counted definitions have immutable names, positive kg and valid recipe references',()=>{
 assert.ok(Object.isFrozen(items));
 for(const [id,d] of Object.entries(items)){
  assert.match(id,/^[a-z][a-z0-9_]*$/);
  assert.ok(d.name.trim().length&&Number.isFinite(d.weight)&&d.weight>0,id);
  assert.ok(Object.isFrozen(d),id);
  for(const key of ['food','drink','heal'])if(Object.hasOwn(d,key))assert.ok(Number.isFinite(d[key])&&d[key]>0&&d[key]<=100,id);
 }
 for(const recipe of Object.values(recipes))for(const side of [recipe.inputs,recipe.outputs]){
  for(const [id,count] of Object.entries(side))assert.ok(Object.hasOwn(items,id)&&Number.isSafeInteger(count)&&count>0,id);
 }
 for(const id of [...Object.keys(FOOD_VISUALS),...Object.keys(EQUIPMENT_VISUALS)])assert.ok(Object.hasOwn(items,id),id);
 for(const source of [materialItems,TOOL_ITEMS])for(const [id,expected] of Object.entries(source))assert.deepEqual(items[id],expected);
 assert.throws(()=>{items.water.weight=-1;},TypeError);
 assert.deepEqual(validateSave(newGame([64,6,74])),newGame([64,6,74]));
});
