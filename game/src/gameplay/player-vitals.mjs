/* Shared bounded vital transaction; intentionally depends on no subsystem. */
export const clampVital=n=>Math.min(100,Math.max(0,n));
export function damage(state,amount,bleeding=0){
 if(!Number.isFinite(amount)||amount<0||!Number.isFinite(bleeding)||bleeding<0)throw Error('Invalid damage');
 const p=state.player;p.health=clampVital(p.health-amount);p.bleeding=clampVital(p.bleeding+bleeding);
}


// Existing Hillview development rates: vital units per simulation second.
// World time is game seconds, not a browser or render-frame counter.
export const VITAL_TUNING=Object.freeze({
 gameSecondsPerSecond:48,walkingRecovery:6,restRecovery:13,sprintDrain:11,swimDrain:8,
 idleHunger:.015,exertionHunger:.035,idleThirst:.025,exertionThirst:.09,
 idleFatigue:.015,exertionFatigue:.06,restFatigueRecovery:.2,deprivationDamage:.4,bleedDamagePerUnit:.01,
 sprintMinimum:1,
});
