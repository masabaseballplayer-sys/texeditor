// uplatex.fmt と pdflatex.fmt を、変換後の本体で作る：node mkfmt2.cjs uplatex|pdflatex <ini2のフォルダ> <入れ物の根>
const fs=require('fs'),path=require('path'),{X,load}=require('./node.cjs');
(async()=>{const k=process.argv[2],L=fs.readFileSync(process.argv[3]+'/'+k+'.txt','utf8').trim().split('\n'),R=process.argv[4],up=k==='uplatex',e=await load(['core'],false),F={};
 for(const l of L)if(/^\/(usr|var|etc)/.test(l)&&!/texmf\.cnf$/.test(l))F[l.split('/').pop()]=new Uint8Array(fs.readFileSync(R+l));
 let T=e.tex;if(!up){ // T1の欧文は、大きさごとのcm-superを入れずに、Latin Modernの字形で埋める（eclm.map）
  const P=process.env.OUT||'/home/user/w/root/w/out/';T={factory:require(P+'pdftex.js'),wasm:await WebAssembly.compile(fs.readFileSync(P+'pdftex.wasm'))};F['pdflatex.ini']=Buffer.from('\\catcode`\\{=1 \\catcode`\\}=2 \\let\\primdump\\dump\n\\def\\dump{\\everyjob\\expandafter{\\the\\everyjob\\pdfmapfile{=eclm.map}}\\let\\dump\\primdump\\dump}\n'+Buffer.from(F['pdflatex.ini']).toString());}
 const a=up?['-ini','-interaction=nonstopmode','-jobname=uplatex','-progname=uplatex','-kanji-internal=uptex','*uplatex.ini']:['-ini','-interaction=nonstopmode','-jobname=pdflatex','-progname=pdflatex','-translate-file=cp227.tcx','*pdflatex.ini'];
 const r=await X.run(T.factory,T.wasm,e.packs,up?'euptex':'pdftex',a,F,f=>new RegExp('^'+k+'\\.(fmt|log)$').test(f));console.log(k,r.code,Math.round(r.t.run),r.heap,Object.keys(r.files),r.out.slice(-300));
 if(r.files[k+'.fmt'])fs.writeFileSync((process.env.OUT||'/home/user/w/root/w/out/')+k+'.fmt',r.files[k+'.fmt']);else if(r.files[k+'.log'])console.log(Buffer.from(r.files[k+'.log']).toString().slice(-900));})();
