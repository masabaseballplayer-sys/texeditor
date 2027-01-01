// Node用の共通読み込み
const fs=require('fs'),P=process.env.OUT||'/home/user/w/root/w/out/';
require(__dirname+'/engine.js'); const X=globalThis.PTeX;
exports.X=X; exports.load=async(kinds=['core','wide'],fmt=true)=>{
  const u=f=>new Uint8Array(fs.readFileSync(P+f));
  const z=await require(P+'zstd.js')({wasmBinary:u('zstd.wasm')});
  const packs=kinds.map(k=>new X.Pack(z,JSON.parse(fs.readFileSync(P+k+'.json','utf8')),u(k+'.bin')));
  const mk=async n=>({factory:require(P+n+'.js'),wasm:await WebAssembly.compile(u(n+'.wasm'))});
  const e=new X.Engine({tex:await mk('euptex'),dvi:await mk('dvipdfmx'),packs,fmt:null});let tp;e.tools=()=>tp=tp||(async()=>({bib:await mk('pbibtex'),idx:await mk('mendex'),packs:[packs[0],new X.Pack(z,JSON.parse(fs.readFileSync(P+'bib.json','utf8')),u('bib.bin'))]}))();return e;
};
