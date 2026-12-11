/* Named, mutually exclusive subsets of the existing canonical tour. */
const suites=Object.freeze(Object.fromEntries(Object.entries({
 utility:['utility-workshop','utility-compound','utility-shed'],
 built:['residential-street','apartment-courtyard','apartment-b01-floor-1','apartment-b02-floor-3','clinic','residential-kitchen'],
 market:['supermarket','market-exterior','market-loading'],
 environment:['farm','woodland','workshop-night','estuary-wildlife','infected-road']
}).map(([k,v])=>[k,Object.freeze(v)])));
function selectSuite(rows,name){
 if(!Object.hasOwn(suites,name))throw Error('Unknown district suite '+name);
 const ids=suites[name],selected=rows.filter(r=>ids.includes(r.name));
 if(selected.length!==ids.length||new Set(selected.map(r=>r.name)).size!==ids.length)throw Error('District suite coverage mismatch: '+name);
 return selected;
}
module.exports={suites,selectSuite};
