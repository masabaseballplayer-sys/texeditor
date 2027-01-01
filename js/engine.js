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
const LS=new WeakMap(); // ファイルの一覧は、組み合わせごとに1回だけ作る
function mount(FS,packs){
  const dirs=new Map([['/',FS.root]]);
  const dir=p=>{let n=dirs.get(p); if(n) return n;
    const k=p.lastIndexOf('/'),par=dir(k<=0?'/':p.slice(0,k)),nm=p.slice(k+1);
    try{n=FS.lookupNode(par,nm);}catch(e){n=FS.createNode?par.node_ops.mknod(par,nm,16877,0):null;}
    dirs.set(p,n); return n;};
  const ls=[],old=LS.get(packs);
  for(const pk of packs) for(const [d,files] of pk.ix.dirs){
    const dn=dir(TR+(d?'/'+d:'')); ls.push('./'+d+':\n'+files.map(f=>f[0]).join('\n')+'\n');
    for(const [name,bi,off,len] of files){
      const n=dn.node_ops.mknod(dn,name,33188,0);
      Object.defineProperty(n,'contents',{configurable:true,get(){return pk.block(bi).subarray(off,off+len)},set(){}});
      Object.defineProperty(n,'usedBytes',{configurable:true,get(){return len},set(){}});
    }
  }
  const t=old||'% ls-R -- filename database for kpathsea; do not change this line.\n'+ls.join('\n');
  const u=typeof t==='string'?new TextEncoder().encode(t):t; LS.set(packs,u); FS.writeFile(TR+'/ls-R',u);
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
    print:s=>out.push(s),printErr:s=>out.push(s),thisProgram:'/tl/bin/'+prog,noInitialRun:true,preRun:[m=>{m.ENV.TEXMFCNF=TR+'/web2c';m.ENV.max_print_line='2000';}],stdin:()=>null});
  const t1=performance.now();
  mount(M.FS,packs);
  M.FS.mkdir('/tl/bin'); M.FS.writeFile('/tl/bin/'+prog,''); M.FS.chmod('/tl/bin/'+prog,0o755);
  M.FS.mkdir('/work'); M.FS.chdir('/work');
  const made=new Set(),up=k=>{const d=k.slice(0,k.lastIndexOf('/'));if(!k.includes('/')||made.has(d))return;up(d);try{M.FS.mkdir('/work/'+d);}catch(e){}made.add(d);}; // 章のフォルダ
  for(const k in files){up(k);M.FS.writeFile('/work/'+k,files[k]);}
  const t2=performance.now(); let code;
  try{code=M.callMain(args);}catch(e){ if(e&&typeof e.status==='number') code=e.status; else {code=-1; out.push('中断: '+(e&&e.message||e));} }
  const t3=performance.now(); const res={};
  const take=d=>{for(const n of M.FS.readdir('/work/'+d)){if(n==='.'||n==='..')continue;const f=d+n;if(M.FS.isDir(M.FS.stat('/work/'+f).mode))take(f+'/');else if(keep(f))res[f]=M.FS.readFile('/work/'+f);}};take('');
  const heap=mem.buffer.byteLength;
  return {code,out:out.join('\n'),files:res,t:{init:t1-t0,mount:t2-t1,run:t3-t2},heap};
}
const dec=u=>new TextDecoder().decode(u);
// TeXの記録は、ファイル名だけが内部の文字コード（EUC）で出る行がある。行ごとに読み分ける
const decLog=u=>{const one=new TextDecoder('utf-8',{fatal:true});try{return one.decode(u);}catch(e){}const euc=new TextDecoder('euc-jp'),out=[];let a=0;
  for(let i=0;i<=u.length;i++)if(i===u.length||u[i]===10){const l=u.subarray(a,i);try{out.push(one.decode(l));}catch(e){out.push(euc.decode(l));}a=i+1;}return out.join('\n');};
class Engine{
  constructor(o){Object.assign(this,o);} // tex:{factory,wasm}, dvi:{factory,wasm}, packs, fmt
  /** pBibTeX と mendex を、要るときだけ回す。結果（.bbl・.ind）が変わったら true */
  async extra(all,files,st,job,notes,steps,onstep){
    let changed=false;const auxs=Object.keys(all).filter(k=>/\.aux$/.test(k)).sort(),want=auxs.map(k=>(dec(all[k]).match(/^\\(citation|bibdata|bibstyle|@input)\{.*$/gm)||[]).join('\n')).join('\n'),data=want.match(/\\bibdata\{([^}]*)\}/);
    const same=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>v===b[i]),sum=u=>{let h=5381;for(let i=0;i<u.length;i++)h=(h*33^u[i])>>>0;return u.length+'.'+h;};
    if(data&&!files[job+'.bbl']){
      const bibs=data[1].split(',').map(x=>x.trim().replace(/\.bib$/,'')+'.bib'),sig=want+'\0'+Object.keys(files).filter(k=>/\.(bib|bst)$/i.test(k)).map(k=>k+sum(files[k])).join();
      if(st.bibSig!==sig||!all[job+'.bbl']){
        onstep('文献をまとめています');const t=await this.tools(),r=await run(t.bib.factory,t.bib.wasm,t.packs,'pbibtex',['-kanji=utf8',job],all,f=>f===job+'.bbl'||f===job+'.blg');
        st.bibSig=sig;this.blg=(r.files[job+'.blg']?decLog(r.files[job+'.blg']):r.out).replace(/^/,'');steps.push({name:'pbibtex',...r.t,code:r.code,heap:r.heap});
        const b=r.files[job+'.bbl'];if(b&&r.code<3&&!same(b,all[job+'.bbl'])){all[job+'.bbl']=b;changed=true;}
      }
      notes.bib=this.blg;
    }
    for(const k of Object.keys(all).filter(k=>/\.idx$/.test(k)&&!(k in files)&&all[k].length)){
      const ind=k.replace(/\.idx$/,'.ind'),key='idx:'+k,ist=Object.keys(files).filter(f=>/\.ist$/i.test(f)),sig=sum(all[k])+ist.map(f=>f+sum(files[f])).join();
      if(files[ind]||st[key]===sig&&all[ind]) continue;
      onstep('索引をまとめています');const t=await this.tools(),ilg=k.replace(/\.idx$/,'.ilg'),r=await run(t.idx.factory,t.idx.wasm,t.packs,'mendex',['-U','-f',...(ist.length===1?['-s',ist[0]]:[]),'-o',ind,'-t',ilg,k],all,f=>f===ind||f===ilg);
      st[key]=sig;steps.push({name:'mendex',...r.t,code:r.code,heap:r.heap});notes.idx=(r.files[ilg]?decLog(r.files[ilg]):'')+r.out;
      if(r.files[ind]&&!same(r.files[ind],all[ind])){all[ind]=r.files[ind];changed=true;}
    }
    return changed;
  }
  /* files: {名前（フォルダつきも可）: Uint8Array|文字列}, main: 'x.tex', key: 文書ごとの目印（補助ファイルをほかの文書と混ぜない） */
  async compile(files,main,onstep=()=>{},key=''){
    if(this.key!==key){this.key=key;this.state={};}
    const T=performance.now(),job=main.replace(/\.tex$/,''),st=this.state||(this.state={}),steps=[];
    const all={};for(const k in st)if(st[k] instanceof Uint8Array)all[k]=st[k];Object.assign(all,files);
    for(const k in files) if(/\.(png|jpe?g|pdf)$/i.test(k)&&!files[k.replace(/\.[^.]+$/,'.xbb')]){
      const r=await run(this.dvi.factory,this.dvi.wasm,this.packs,'extractbb',['-x','-q',k],{[k]:files[k]},f=>/\.xbb$/.test(f));
      Object.assign(all,r.files); steps.push({name:'extractbb '+k,...r.t,code:r.code,out:r.out});
    }
    let log='',code=0,n=0;
    const aux=f=>/\.(aux|toc|lof|lot|out|idx|nav|snm|vrb|thm|dvi|log|synctex)$/.test(f);
    const keepSt=f=>/\.(bbl|ind)$/.test(f)||aux(f)&&!/\.(dvi|log|synctex)$/.test(f),notes=[];
    const sigOf=o=>Object.keys(o).filter(f=>!(f in files)&&aux(f)&&!/\.(dvi|log|synctex)$/.test(f)).sort().map(f=>f+':'+dec(o[f])).join('\0');
    let prev=sigOf(all);
    for(;n<6;){
      n++; onstep('組版 '+n+'回目');
      const r=await run(this.tex.factory,this.tex.wasm,this.packs,'platex',['-progname=platex','-fmt=platex','-interaction=nonstopmode','-file-line-error','-synctex=-1',main],this.fmt?{...all,'platex.fmt':this.fmt}:all,aux);
      Object.assign(all,r.files); code=r.code; log=r.files[job+'.log']?decLog(r.files[job+'.log']):r.out;
      steps.push({name:'platex',...r.t,code,heap:r.heap});
      const sig=sigOf(r.files);
      const again=sig!==prev; prev=sig;
      if(!r.files[job+'.dvi']||code<0) break;
      const more=await this.extra(all,files,st,job,notes,steps,onstep); // 文献と索引。作り直したら、もう一度組む
      if(!more&&!again&&!/Rerun to get|Rerun LaTeX/.test(log)) break;
    }
    if(all[job+'.dvi']) for(const k in all){if(keepSt(k)&&!(k in files)) st[k]=all[k];} else this.state={}; // だめだった時の補助ファイルは次に使わない
    let pdf=null,dlog='';
    if(all[job+'.dvi']){
      onstep('PDFにする');
      const r=await run(this.dvi.factory,this.dvi.wasm,this.packs,'dvipdfmx',['-o',job+'.pdf',job+'.dvi'],all,f=>f===job+'.pdf');
      pdf=r.files[job+'.pdf']||null; dlog=r.out;
      // 途中で止まると、こわれたPDFが残る。最後まで書けたものだけを渡す
      if(pdf&&(r.code!==0||!dec(pdf.subarray(-64)).includes('%%EOF'))) pdf=null; steps.push({name:'dvipdfmx',...r.t,code:r.code,heap:r.heap});
    }
    return {pdf,notes,sync:pdf&&all[job+'.synctex']||null,log,dlog,code,runs:n,steps,ms:performance.now()-T};
  }
}
g.PTeX={Pack,Engine,run,mount};
})(typeof self!=='undefined'?self:globalThis);
