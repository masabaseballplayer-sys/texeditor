// Node用の共通読み込み
const fs=require('fs'),P=process.env.OUT||'/home/user/w/root/w/out/';
require(__dirname+'/engine.js'); const X=globalThis.PTeX;
exports.X=X; exports.load=async(kinds=['core','wide'],fmt=true)=>{
  const u=f=>new Uint8Array(fs.readFileSync(P+f));
  const z=await require(P+'zstd.js')({wasmBinary:u('zstd.wasm')});
  const packs=kinds.map(k=>new X.Pack(z,JSON.parse(fs.readFileSync(P+k+'.json','utf8')),u(k+'.bin')));
  const mk=async n=>({factory:require(P+n+'.js'),wasm:await WebAssembly.compile(u(n+'.wasm'))});
  const pk=k=>new X.Pack(z,JSON.parse(fs.readFileSync(P+k+'.json','utf8')),u(k+'.bin'));if(fs.existsSync(P+'plus.bin')&&kinds.includes('wide'))packs.push(pk('plus'));
  const e=new X.Engine({tex:await mk('euptex'),dvi:await mk('dvipdfmx'),packs});let tp,pp;e.tools=()=>tp=tp||(async()=>({bib:await mk('pbibtex'),bib8:await mk('bibtex'),idx:await mk('mendex'),packs:[packs[0],pk('bib')]}))();
  e.packsFor=async k=>{if(k!=='pdflatex')return e.packs;if(!pp){e.pdf=await mk('pdftex');pp=[...e.packs,pk('pdf')];}return pp;};return e;
};
