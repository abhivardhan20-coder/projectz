import {parse} from 'acorn';

// Check the actual output bytes, including lazy paths and worker entries.
// Never expand the allowlist to satisfy an import.
export function verifyPublicImports(files) {
 const base='https://build.invalid/';
 function requireFile(from,source){
  if(typeof source!=='string'||!/^\.{1,2}\//.test(source))throw Error('Non-relative or computed public import in '+from);
  const url=new URL(source,base+from);
  if(url.origin!==base.slice(0,-1)||!files.has(url.pathname.slice(1)))throw Error('Missing public dependency '+source+' from '+from);
 }
 for(const [file,bytes] of files){
  if(file!=='index.html'&& !/\.m?js$/.test(file))continue;
  const code=bytes.toString('utf8');
  if(file==='index.html'){
   for(const [,src] of code.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)) requireFile(file,'./'+src);
  }
  if(!/\.m?js$/.test(file))continue;
  function visit(node){
   if(!node?.type)return;
   switch(node.type){
    case 'ImportDeclaration':case 'ExportNamedDeclaration':case 'ExportAllDeclaration':
     if(node.source)requireFile(file,node.source.value);
     break;
    case 'ImportExpression':requireFile(file,node.source.value);break;
    case 'NewExpression':{
     const [src,baseURL]=node.arguments;
     if(node.callee.name==='URL' && baseURL?.object?.type==='MetaProperty' && baseURL.property.name==='url')requireFile(file,src.value);
     break;
    }
   }
   for(const value of Object.values(node))if(Array.isArray(value))value.forEach(visit);else if(value?.type)visit(value);
  }
  visit(parse(code,{sourceType:'module',ecmaVersion:'latest'}));
 }
}
