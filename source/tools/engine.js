/* pLaTeX → PDF をブラウザ（Worker）とNodeの両方で動かす共通部分 */
(function(g){
'use strict';
const TR='/tl/texmf';
class Pack{ // まとめファイル。中身は使う時だけほどく
  constructor(zstd,index,bin){this.z=zstd;this.ix=index;this.bin=bin;this.cache=new Map();this.opened=0;}
  block(i){
    let b=this.cache.get(i); if(b) return b;
    const [off,clen,ulen]=this.ix.blocks[i],z=this.z;
    const src=z._malloc(clen),dst=z._malloc(ulen);
    z.HEAPU8.set(this.bin.subarray(off,off+clen),src);
    const r=z._ZSTD_decompress(dst,ulen,src,clen);
    if(z._ZSTD_isError(r)||r!==ulen) throw new Error('まとめファイルが壊れています: '+i);
    b=z.HEAPU8.slice(dst,dst+ulen); z._free(src);z._free(dst);
    this.cache.set(i,b); this.opened+=ulen; return b;
  }
}
function mount(FS,packs){
  const dirs=new Map([['/',FS.root]]);
  const dir=p=>{let n=dirs.get(p); if(n) return n;
    const k=p.lastIndexOf('/'),par=dir(k<=0?'/':p.slice(0,k)),nm=p.slice(k+1);
    try{n=FS.lookupNode(par,nm);}catch(e){n=FS.createNode?par.node_ops.mknod(par,nm,16877,0):null;}
    dirs.set(p,n); return n;};
  const ls=[],old=mount.ls&&mount.key===packs?mount.ls:null;
  for(const pk of packs) for(const [d,files] of pk.ix.dirs){
    const dn=dir(TR+(d?'/'+d:'')); ls.push('./'+d+':\n'+files.map(f=>f[0]).join('\n')+'\n');
    for(const [name,bi,off,len] of files){
      const n=dn.node_ops.mknod(dn,name,33188,0);
      Object.defineProperty(n,'contents',{configurable:true,get(){return pk.block(bi).subarray(off,off+len)},set(){}});
      Object.defineProperty(n,'usedBytes',{configurable:true,get(){return len},set(){}});
    }
  }
  const t=old||'% ls-R -- filename database for kpathsea; do not change this line.\n'+ls.join('\n');
  mount.key=packs;mount.ls=typeof t==='string'?new TextEncoder().encode(t):t; FS.writeFile(TR+'/ls-R',mount.ls);
}
// 1回の実行ごとに新しい部屋を作り、作業ファイルだけ持ち越す。
// メモリの塊は使い回す（iPadで、使い終わった100MBがたまっていかないように）
let pool=null;
function memory(){
  const MAX=8192; // 512MB。大きく取るとiPadで始められないことがある
  if(!pool) pool=new WebAssembly.Memory({initial:512,maximum:MAX}); else new Uint8Array(pool.buffer).fill(0);
  return pool;
}
async function run(factory,wasm,packs,prog,args,files,keep){
  const out=[]; const t0=performance.now();
  const mem=memory();
  const M=await factory({wasmMemory:mem,
    instantiateWasm(im,cb){ WebAssembly.instantiate(wasm,im).then(i=>cb(i,wasm)); return {}; },
    print:s=>out.push(s),printErr:s=>out.push(s),thisProgram:'/tl/bin/'+prog,noInitialRun:true,preRun:[m=>{m.ENV.TEXMFCNF=TR+'/web2c';}],stdin:()=>null});
  const t1=performance.now();
  mount(M.FS,packs);
  M.FS.mkdir('/tl/bin'); M.FS.writeFile('/tl/bin/'+prog,''); M.FS.chmod('/tl/bin/'+prog,0o755);
  M.FS.mkdir('/work'); M.FS.chdir('/work');
  for(const k in files) M.FS.writeFile('/work/'+k,files[k]);
 
  const t2=performance.now(); let code;
  try{code=M.callMain(args);}catch(e){ if(e&&typeof e.status==='number') code=e.status; else {code=-1; out.push('中断: '+(e&&e.message||e));} }
  const t3=performance.now(); const res={};
  for(const f of M.FS.readdir('/work')) if(f!=='.'&&f!=='..'&&keep(f)) res[f]=M.FS.readFile('/work/'+f);
  const heap=mem.buffer.byteLength;
  return {code,out:out.join('\n'),files:res,t:{init:t1-t0,mount:t2-t1,run:t3-t2},heap};
}
const dec=u=>new TextDecoder().decode(u);
class Engine{
  constructor(o){Object.assign(this,o);} // tex:{factory,wasm}, dvi:{factory,wasm}, packs, fmt
  /* files: {名前: Uint8Array|文字列}, main: 'x.tex' */
  async compile(files,main,onstep=()=>{}){
    const T=performance.now(),job=main.replace(/\.tex$/,''),st=this.state||(this.state={}),steps=[];
    const all={...files};
    for(const k in st) if(!(k in all)&&k.startsWith(job+'.')) all[k]=st[k];
    for(const k in files) if(/\.(png|jpe?g|pdf)$/i.test(k)&&!files[k.replace(/\.[^.]+$/,'.xbb')]){
      const r=await run(this.dvi.factory,this.dvi.wasm,this.packs,'extractbb',['-x','-q',k],{[k]:files[k]},f=>/\.xbb$/.test(f));
      Object.assign(all,r.files); steps.push({name:'extractbb '+k,...r.t,code:r.code,out:r.out});
    }
    let log='',code=0,n=0;
    const aux=f=>/\.(aux|toc|lof|lot|out|idx|nav|snm|vrb|thm|dvi|log)$/.test(f);
    const sigOf=o=>Object.keys(o).filter(f=>f.startsWith(job+'.')&&aux(f)&&!/\.(dvi|log)$/.test(f)).sort().map(f=>f+':'+dec(o[f])).join('\0');
    let prev=sigOf(st);
    for(;n<4;){
      n++; onstep('組版 '+n+'回目');
      const r=await run(this.tex.factory,this.tex.wasm,this.packs,'platex',['-progname=platex','-fmt=platex','-interaction=nonstopmode','-file-line-error',main],this.fmt?{...all,'platex.fmt':this.fmt}:all,aux);
      Object.assign(all,r.files); code=r.code; log=r.files[job+'.log']?dec(r.files[job+'.log']):r.out;
      steps.push({name:'platex',...r.t,code,heap:r.heap});
      const sig=sigOf(r.files);
      const again=sig!==prev; prev=sig;
      if(!r.files[job+'.dvi']||code<0) break;
      if(!again&&!/Rerun to get|Rerun LaTeX/.test(log)) break;
    }
    for(const k in all) if(aux(k)&&!/\.(dvi|log)$/.test(k)) st[k]=all[k];
    let pdf=null,dlog='';
    if(all[job+'.dvi']){
      onstep('PDFにする');
      const r=await run(this.dvi.factory,this.dvi.wasm,this.packs,'dvipdfmx',['-o',job+'.pdf',job+'.dvi'],all,f=>f===job+'.pdf');
      pdf=r.files[job+'.pdf']||null; dlog=r.out;
      // 途中で止まると、こわれたPDFが残る。最後まで書けたものだけを渡す
      if(pdf&&(r.code!==0||!dec(pdf.subarray(-64)).includes('%%EOF'))) pdf=null; steps.push({name:'dvipdfmx',...r.t,code:r.code,heap:r.heap});
    }
    return {pdf,log,dlog,code,runs:n,steps,ms:performance.now()-T};
  }
}
g.PTeX={Pack,Engine,run,mount};
})(typeof self!=='undefined'?self:globalThis);
