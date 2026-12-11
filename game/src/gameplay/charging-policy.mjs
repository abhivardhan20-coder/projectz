/* Shared existing fixed-step game charge scale; not a physical power model. */
export const chargeRate=2;
export function chargedPercent(percent,dt){
 if(!Number.isFinite(percent)||!Number.isFinite(dt)||dt<=0)return percent;
 return Math.min(100,Math.max(0,percent+dt*chargeRate));
}
export function canUsePoweredBench(state,reachable){
 return !!(reachable&&state?.world?.power===true&&state.player.health>0);
}
