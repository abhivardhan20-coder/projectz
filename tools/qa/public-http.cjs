/* Serve the real dist bytes with the configured Vercel response policy.
 * Synthetic public host routing is disposable and never reaches production. */
const fs=require('node:fs/promises'),path=require('node:path');
const config=require('../../vercel.json');
const headers=Object.fromEntries(config.headers.find(h=>h.source==='/(.*)').headers.map(h=>[h.key,h.value]));
const types={'.woff2':'font/woff2','.wasm':'application/wasm','.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.bin':'application/octet-stream','.txt':'text/plain'};
async function artifact(root,raw){
 const pathname=new URL(raw,'http://localhost').pathname,relative=pathname==='/'?'index.html':pathname.slice(1),file=path.resolve(root,relative);
 if(!file.startsWith(root+path.sep)||!types[path.extname(file)])throw Error('Outside public artifact');
 const stat=await fs.lstat(file);if(!stat.isFile()||stat.isSymbolicLink())throw Error('Nonregular public file');
 return {body:await fs.readFile(file),headers:{...headers,'Content-Type':types[path.extname(file)]}};
}
function servePublic(root){return async(req,res)=>{try{const a=await artifact(root,req.url);res.writeHead(200,a.headers);res.end(a.body);}catch{res.writeHead(404,headers);res.end();}};}
async function routePublic(root,route){try{const a=await artifact(root,route.request().url());await route.fulfill({status:200,...a});}catch{await route.fulfill({status:404,headers,body:''});}}
module.exports={servePublic,routePublic,headers};
