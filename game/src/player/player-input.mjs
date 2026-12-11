/* Physical key ownership outlives a rebind until that specific key is released. */
const heldActions=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','KeyC','KeyR']);
export function createPlayerInput(){
 const physical=new Map(),counts=new Map();
 function has(action){return (counts.get(action)??0)>0;}
 function press(code,action){
  if(!heldActions.has(action)||physical.has(code))return false;
  physical.set(code,action);counts.set(action,(counts.get(action)??0)+1);return true;
 }
 function release(code){
  const action=physical.get(code);if(action===undefined)return false;
  physical.delete(code);const n=counts.get(action)-1;if(n)counts.set(action,n);else counts.delete(action);return true;
 }
 function clear(){physical.clear();counts.clear();}
 function axes(){const forward=Number(has('KeyW')||has('ArrowUp'))-Number(has('KeyS')||has('ArrowDown'));
  const side=Number(has('KeyD'))-Number(has('KeyA'));return {forward,side,length:Math.hypot(forward,side)};}
 return {has,press,release,clear,axes};
}
export function isTextInput(target){return !!(target?.isContentEditable||target?.closest?.('input,textarea,select,[role="textbox"]'));}
