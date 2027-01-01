/* 組版の係。画面とは別の場所で動く */
const B=self.BASE||new URL('../',location.href).href;
importScripts(...['engine','zstd','euptex','dvipdfmx'].map(n=>B+'js/'+n+'.js'));
const say=(t,o)=>postMessage({t,...o});
let eng,wide,widePromise;
const got={};let BIG={}; // 公開版で端末にしまった大きなファイル（js/web.js が入れる）
async function bytes(f,size,label){
  const k=BIG['bin/'+f],c=k&&await (await caches.open('platex-web:big')).match(B+'bin/'+f+'?h='+k.sha.slice(0,16)).catch(()=>null); if(c) return new Uint8Array(await c.arrayBuffer());
  const r=await fetch(B+'bin/'+f); if(!r.ok) throw new Error(f+' を読めません（'+r.status+'）');
  if(!r.body||!size) return new Uint8Array(await r.arrayBuffer());
  const rd=r.body.getReader(),out=[];let n=0;
  for(;;){const {done,value}=await rd.read(); if(done) break; out.push(value); n+=value.length; got[f]=n; say('load',{label,n,size});}
  const u=new Uint8Array(n);let o=0; for(const c of out){u.set(c,o);o+=c.length;} return u;
}
async function start(S){
  const t=performance.now();
  const [zw,tw,dw,ci,cb]=await Promise.all([bytes('zstd.wasm'),bytes('euptex.wasm'),bytes('dvipdfmx.wasm'),bytes('core.json'),bytes('core.bin',S.core,'基本')]);
  const z=await zstdModule({instantiateWasm(im,cb){WebAssembly.instantiate(zw,im).then(r=>cb(r.instance,r.module));return {};}}),J=u=>JSON.parse(new TextDecoder().decode(u));
  const [tm,dm]=await Promise.all([WebAssembly.compile(tw),WebAssembly.compile(dw)]);
  eng=new PTeX.Engine({tex:{factory:euptexModule,wasm:tm},dvi:{factory:dvipdfmxModule,wasm:dm},packs:[new PTeX.Pack(z,J(ci),cb)]});
  let tp;eng.tools=()=>tp=tp||(async()=>{ // 文献と索引の道具は、使う文書のときだけ読む
    importScripts(B+'js/pbibtex.js',B+'js/mendex.js');const [bw,mw,bi,bb]=await Promise.all(['pbibtex.wasm','mendex.wasm','bib.json','bib.bin'].map(f=>bytes(f))),[bm,mm]=await Promise.all([WebAssembly.compile(bw),WebAssembly.compile(mw)]);
    return {bib:{factory:pbibtexModule,wasm:bm},get bib8(){return eng.bib8},idx:{factory:mendexModule,wasm:mm},packs:[eng.packs[0],new PTeX.Pack(z,J(bi),bb)]};})().catch(e=>{tp=null;throw new Error('文献と索引の道具を読めません: '+e.message);});
  // pdfLaTeXの部品は、使う文書のときだけ読む
  const pdf=self.pdfParts=()=>pp=pp||(async()=>{const [tw,bw,pi,pb]=await Promise.all([bytes('pdftex.wasm'),bytes('bibtex.wasm'),bytes('pdf.json'),bytes('pdf.bin')]);importScripts(B+'js/pdftex.js',B+'js/bibtex.js');
    const [tm,bm]=await Promise.all([WebAssembly.compile(tw),WebAssembly.compile(bw)]);eng.pdf={factory:pdftexModule,wasm:tm};eng.bib8={factory:bibtexModule,wasm:bm};await widePromise;join();return [...eng.packs,new PTeX.Pack(z,J(pi),pb)];})().catch(e=>{pp=null;throw new Error('pdfLaTeXの部品を読めません。電波のある所で、もう一度試してください（'+e.message+'）');});
  let pp;eng.packsFor=async k=>{if(k==='pdflatex'){if(!pp)say('step',{s:'pdfLaTeXの部品を読み込んでいます'});return pdf();}if(k==='uplatex'&&!wide){say('step',{s:'追加のパッケージを待っています'});await widePromise;}join();return eng.packs;};
  say('core',{ms:performance.now()-t});
  widePromise=(async()=>{const [wi,wb,pi,pb]=await Promise.all([bytes('wide.json'),bytes('wide.bin',S.wide,'追加のパッケージ'),bytes('plus.json'),bytes('plus.bin')]); wide=[new PTeX.Pack(z,J(wi),wb),new PTeX.Pack(z,J(pi),pb)]; say('wide',{ms:performance.now()-t});})();
  widePromise.catch(e=>say('widefail',{msg:e.message}));
}
const join=()=>{if(wide&&eng.packs.length===1) eng.packs=[eng.packs[0],...wide];};
async function make(m){
  join();
  let r=await eng.compile(m.files,m.main,s=>say('step',{s}),m.key,m.kind);
  if(eng.packs.length===1&&(/File `[^']+' not found|I can't find file|Font .* not loadable/.test(r.log)||!r.pdf&&/Could not locate/.test(r.dlog))){
    say('step',{s:'追加のパッケージを待っています'}); await widePromise; join(); r=await eng.compile(m.files,m.main,s=>say('step',{s}),m.key,m.kind);
  }
  say('done',{r});
}
onmessage=e=>{const m=e.data;(m.t==='start'?(BIG=m.big||{},start(m.size)):m.t==='need'?self.pdfParts().then(()=>say('kind',{kind:m.kind})):make(m)).catch(x=>say('fail',{msg:String(x&&x.message||x)}));};
