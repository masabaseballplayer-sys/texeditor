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
    return {bib:{factory:pbibtexModule,wasm:bm},idx:{factory:mendexModule,wasm:mm},packs:[eng.packs[0],new PTeX.Pack(z,J(bi),bb)]};})().catch(e=>{tp=null;throw new Error('文献と索引の道具を読めません: '+e.message);});
  say('core',{ms:performance.now()-t});
  widePromise=(async()=>{const [wi,wb]=await Promise.all([bytes('wide.json'),bytes('wide.bin',S.wide,'追加のパッケージ')]); wide=new PTeX.Pack(z,J(wi),wb); say('wide',{ms:performance.now()-t});})();
  widePromise.catch(e=>say('widefail',{msg:e.message}));
}
async function make(m){
  if(wide&&eng.packs.length===1) eng.packs=[eng.packs[0],wide];
  let r=await eng.compile(m.files,m.main,s=>say('step',{s}),m.key);
  if(eng.packs.length===1&&/File `[^']+' not found|I can't find file|Font .* not loadable/.test(r.log)){
    say('step',{s:'追加のパッケージを待っています'}); await widePromise; eng.packs=[eng.packs[0],wide]; r=await eng.compile(m.files,m.main,s=>say('step',{s}),m.key);
  }
  say('done',{r});
}
onmessage=e=>{const m=e.data;(m.t==='start'?(BIG=m.big||{},start(m.size)):make(m)).catch(x=>say('fail',{msg:String(x&&x.message||x)}));};
