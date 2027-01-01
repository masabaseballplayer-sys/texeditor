// platex.fmt を変換後のeuptexで作る。引数: iniで読むファイルの一覧, TeX Liveの根の置きかえ先
const fs=require('fs'),{X,load}=require('./node.cjs');
(async()=>{
  const R=process.argv[3]||'',e=await load(['core'],false),F={};
  for(const l of fs.readFileSync(process.argv[2],'utf8').trim().split('\n')){
    if(!/^\/(usr|var|etc)/.test(l)||/texmf\.cnf$/.test(l)) continue;
    F[l.split('/').pop()]=new Uint8Array(fs.readFileSync(R+l));
  }
  const r=await X.run(e.tex.factory,e.tex.wasm,e.packs,'euptex',['-ini','-interaction=nonstopmode','-jobname=platex','-progname=platex','-kanji-internal=euc','*platex.ini'],F,f=>/^platex\.(fmt|log)$/.test(f));
  console.log(r.code,r.t,r.heap,Object.keys(r.files),r.out.slice(-600));
  if(r.files['platex.fmt']) fs.writeFileSync((process.env.OUT||'/home/user/w/root/w/out/')+'platex.fmt',r.files['platex.fmt']);
  else if(r.files['platex.log']) console.log(Buffer.from(r.files['platex.log']).toString().slice(-800));
})();
