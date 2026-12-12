// Required on the independently successful source provenance job
// 48736986533. Add new check-*.mjs files automatically; deletion of a
// mandatory verifier remains a reported failure rather than reducing coverage.
export const mandatorySourceVerifiers=Object.freeze([
 'check-adventurer-r02-source.mjs','check-apartment-source.mjs','check-bedroom-lab-source.mjs','check-clothing-r01-source.mjs','check-climbing-r01-source.mjs','check-climbing-r02-source.mjs','check-conifer-r03-source.mjs','check-shrubs-r02-source.mjs','check-ground-clutter-source.mjs','check-bedroom-foundry-r02-source.mjs','check-clutter-r01-source.mjs','check-dumpster-r05-source.mjs','check-food-equipment-r03-source.mjs','check-market-v5-source.mjs','check-medical-r04-source.mjs','check-office-r01-source.mjs','check-resources-r01-source.mjs','check-retail-r02-source.mjs','check-shelving-source.mjs','check-traffic-source.mjs','check-utility-r02-source.mjs','check-wearable-r05-source.mjs','check-workshop-r03-source.mjs','extract-terrain-foundry.mjs','extract-oak-kitchen.mjs','check-wildlife-source.py','check-bamboo-r01-source.mjs','check-woodland-r03-source.mjs','check-grassland-r01-source.mjs'
]);
export function sourceVerifierSpecs(names,{node=process.execPath,python=process.env.PZ_PYTHON??'python3'}={}){
 const present=new Set(names),required=new Set(mandatorySourceVerifiers);
 for(const name of present)if(/^check-.*\.mjs$/.test(name))required.add(name);
 return [...required].sort().map(name=>({command:name.endsWith('.py')?python:node,args:['tools/extraction/'+name,...(name.startsWith('extract-')?['--check']:[])],missing:!present.has(name)}));
}
