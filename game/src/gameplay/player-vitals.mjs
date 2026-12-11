/* Shared bounded vital transaction; intentionally depends on no subsystem. */
export const clampVital=n=>Math.min(100,Math.max(0,n));
export function damage(state,amount,bleeding=0){
 if(!Number.isFinite(amount)||amount<0||!Number.isFinite(bleeding)||bleeding<0)throw Error('Invalid damage');
 const p=state.player;p.health=clampVital(p.health-amount);p.bleeding=clampVital(p.bleeding+bleeding);
}
