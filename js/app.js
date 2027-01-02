'use strict';{
const $=i=>document.getElementById(i),OLD='platex-web.text.v1',DRAFT='platex-web.draft',LAST='platex-web.last',mb=n=>(n/1e6).toFixed(1)+'MB';
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);if(t==='button')e.type='button';e.append(...k);return e;};
const ls={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);return true;}catch(e){return false;}},del(k){try{localStorage.removeItem(k);}catch(e){}}};
const enc=s=>new TextEncoder().encode(s),JOB='bunsho'; // 組版するときの名前。日本語の名前でも困らないように、いつもこれに置きかえる
// 何がどの順で起きたかの控え。「記録をコピー」で写せる
const trail=[],t0=Date.now(),note=m=>{trail.push(((Date.now()-t0)/1000).toFixed(1)+'秒 '+m);if(trail.length>80)trail.splice(1,1);};
addEventListener('error',e=>note('画面のエラー: '+e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno));
addEventListener('unhandledrejection',e=>note('画面のエラー: '+(e.reason&&e.reason.message||e.reason)));
let w,ready=false,busy=false,pdf=null,sync=null,doc=null,url='',view=0,loads={};
let cur=null,F=new Map(),all=[],dirty=false,timer=0; // いまの文書、その中身、文書の一覧
const info=(s,bad)=>{if(!/MB \/ /.test(s))note(s);$('info').textContent=s;$('info').classList.toggle('bad',!!bad);};
const paint=()=>{$('go').disabled=!ready||!cur;$('go').textContent=busy?'止める':'PDFにする';$('save').disabled=!pdf;};
pdfjsLib.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.min.js',document.baseURI).href;
const PLAIN='platex-web.plain',ASSIST='platex-web.assist',typed=()=>{dirty=true;clearTimeout(timer);timer=setTimeout(()=>keep(),400);};
let ed;const setEd=plain=>{const had=ed&&cur,v=had?ed.get():'';if(ed)ed.close();ed=self.theEditor=makeEditor($('edit'),typed,{plain,help:ls.get(ASSIST)==='0'?null:{files:()=>F,open:()=>cur&&cur.open}});Write.use(ed);if(had)ed.set(v,cur.id+'/'+cur.open);};
setEd(ls.get(PLAIN)==='1');

// ---- 文書をしまう
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const isT=p=>typeof F.get(p)==='string',size=v=>typeof v==='string'?enc(v).length:v.length;
const fail=e=>{note('しまえません: '+(e&&e.message||e));info('この端末に書いたものを残せませんでした。上の「設定」から、zipで書き出しておいてください。',true);};
/** いまの文章を端末にしまう */
async function keep(more=[],del=[]){
  clearTimeout(timer);if(!cur)return;const put=[...more];
  if(dirty&&cur.open){const s=ed.get();F.set(cur.open,s);put.push([cur.open,s]);dirty=false;}
  const d=cur;if(put.length||del.length)d.at=Date.now();if(!all.includes(d))all.push(d);
  try{await Store.save(d,put,del);const q=JSON.parse(ls.get(DRAFT)||'null');if(q&&q.id===d.id&&q.at<=d.at)ls.del(DRAFT);}catch(e){fail(e);}
}
// 閉じる直前は、しまい終わるのを待てないことがある。すぐ終わる方にも控えを置く
const leave=()=>{if(!dirty||!cur)return;ls.set(DRAFT,JSON.stringify({id:cur.id,path:cur.open,text:ed.get(),at:Date.now()}));keep();};
addEventListener('pagehide',leave);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')leave();});
const fresh=n=>{const has=new Set(all.map(d=>d.name));let m=n;for(let i=2;has.has(m);i++)m=n+' '+i;return m;};
const pickMain=(files,hint)=>{const t=[...files.keys()].filter(k=>/\.(tex|ltx|txt)$/i.test(k)&&typeof files.get(k)==='string'),m=t.filter(k=>Text.isMain(files.get(k)));return (hint&&files.has(hint)?hint:null)||m[0]||t[0]||null;};
async function create(name,files,main){
  if(busy)stop();await keep();const d={id:newId(),name:fresh(name),made:Date.now(),at:Date.now(),main:pickMain(files,main),engine:'platex'};d.open=d.main;if(/\\documentclass\s*\[[^\]]*\buplatex\b/.test(files.get(d.main)||''))d.engine='uplatex';
  all.push(d);try{await Store.save(d,[...files]);}catch(e){fail(e);}
  show0(d,new Map(files));return d;
}
const hello=()=>{$('pages').replaceChildren(el('p',{textContent:'「PDFにする」を押すと、ここにPDFが出ます。文章はどこにも送らず、この端末の中だけで組版します。'}));$('errs').replaceChildren();$('log').textContent='';};
function show0(d,files){ // 画面をこの文書にする
  cur=d;F=files;ls.set(LAST,d.id);pdf=sync=null;view++;if(self.seenOld)self.seenOld.disconnect();
  hello();
  openFile(d.open&&isT(d.open)?d.open:d.main,0,true);paint();
}
async function change(d){if(d===cur)return true;if(busy)stop();await keep();try{show0(d,await Store.load(d));info(ready?'使えます':'準備しています');return true;}catch(e){note('読めません: '+e);info('「'+d.name+'」を読めませんでした',true);return false;}}
function openFile(p,line,force){
  if(cur.open!==p||force){if(dirty)keep();cur.open=p;ed.set(p?F.get(p)||'':'',cur.id+'/'+p);dirty=false;Store.save(cur).catch(fail);}
  list();if(line)ed.line(line,fine);
}
/** ファイルの並び。元のTeXが先、あとは名前の順 */
const order=()=>[...F.keys()].sort((a,b)=>(b===cur.main)-(a===cur.main)||isT(b)-isT(a)||a.localeCompare(b,'ja',{numeric:true}));
function list(){
  if(!cur)return;$('docname').textContent=cur.name;
  $('chips').replaceChildren(...order().filter(isT).map(p=>{const b=el('button',{textContent:p,onclick:()=>openFile(p)});b.setAttribute('aria-pressed',p===cur.open);return b;}));
  const on=$('chips').querySelector('[aria-pressed=true]');on&&on.scrollIntoView&&on.scrollIntoView({block:'nearest',inline:'nearest'});
  files();if($('panel').open)panel();
}

const fine=!self.matchMedia||matchMedia('(pointer:fine)').matches; // 指で使うときは、飛んだだけではキーボードを出さない

// ---- 文書とファイルの窓
const day=t=>{const d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate()+' '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');};
const kb=n=>n<1000?n+'B':n<1e6?Math.round(n/1e3)+'KB':mb(n);
/** その場で、名前の入力や「消しますか」をたずねる */
function ask(row,text,value,yes,act){
  const keepRow=[...row.childNodes],back=()=>row.replaceChildren(...keepRow),i=value===null?null:el('input',{value,type:'text'});if(i){i.setAttribute('aria-label',text);i.setAttribute('autocapitalize','off');i.setAttribute('autocorrect','off');i.spellcheck=false;}
  const say=el('span',{className:'say'}),ok=async()=>{const m=await act(i?i.value.trim():null);if(typeof m==='string')say.textContent=m;},go=el('button',{textContent:yes,className:i?'main':'bad',onclick:ok});
  if(!i){go.disabled=true;setTimeout(()=>{go.disabled=false;},600);} // 続けて2回触っただけでは消えないように、少し待ってから押せるようにする
  row.replaceChildren(el('div',{className:'ask'},el('b',{textContent:text}),...(i?[i]:[]),go,el('button',{textContent:'やめる',onclick:back}),say));
  if(i){i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();ok();}};i.focus();const k=value.lastIndexOf('.');i.setSelectionRange(0,k>0?k:value.length);}
}
function item(name,sub,onopen,mark,acts){
  const row=el('li'),menu=el('div',{className:'acts',hidden:true},...acts.map(([t,f,c])=>el('button',{textContent:t,className:c||'',onclick:()=>f(row)}))),more=el('button',{textContent:'…',className:'more',onclick:()=>{menu.hidden=!menu.hidden;more.setAttribute('aria-expanded',!menu.hidden);}});
  more.setAttribute('aria-label',name+' の操作');more.setAttribute('aria-expanded','false');
  const open=el('button',{className:'open',disabled:!onopen,onclick:onopen||null},el('span',{textContent:name}),el('small',{textContent:sub}));if(mark)open.append(el('em',{textContent:mark}));
  row.append(open,more,menu);return row;
}
const badName=(n,was)=>!n?'名前を入れてください':/[\\{}%#~"|<>:*?]|^\/|\/$|\/\/|(^|\/)\.\.?(\/|$)/.test(n)?'使えない記号が入っています':n!==was&&F.has(n)?'同じ名前のファイルがあります':'';
function panel(){$('pname').value=cur.name;$('kind').value=kindOf();}
// ---- ファイルの並び（文書の中）
const sort=p=>isT(p)?(/\.(tex|ltx)$/i.test(p)?'TeX':/\.bib$/i.test(p)?'文献':'文字'):/\.(png|jpe?g)$/i.test(p)?'画像':/\.pdf$/i.test(p)?'PDF':'その他';
const dirOf=p=>p.slice(0,p.lastIndexOf('/')+1);
function files(){
  const names=order(),dirs=[...new Set(names.map(dirOf))].sort((a,b)=>a.localeCompare(b,'ja',{numeric:true})),out=[]; // フォルダの外のものが先
  for(const d of dirs){if(d)out.push(el('li',{className:'dir',textContent:d}));for(const p of names)if(dirOf(p)===d){const r=fileRow(p);if(d)r.classList.add('in');if(p===cur.open){r.classList.add('on');r.querySelector('.open').setAttribute('aria-current','true');}out.push(r);}}
  $('flist').replaceChildren(...out);$('filesb').textContent='ファイル '+names.length;
}
function fileRow(p){
  const t=isT(p),v=F.get(p),acts=[];
  if(t&&p!==cur.main&&/\.(tex|ltx|txt)$/i.test(p))acts.push(['PDFの元にする',()=>{cur.main=p;keep();list();}]);
  acts.push(['名前を変える',row=>ask(row,'新しい名前（「fig/」を前に付けると、フォルダに入ります）',p,'変える',async n=>{const b=badName(n,p);if(b)return b;if(n===p)return list();if(t&&!Text.isText(n))return '名前の終わり（.tex など）は残してください';
    if(dirty)await keep();const v=F.get(p);F.delete(p);F.set(n,v);if(cur.main===p)cur.main=n;if(cur.open===p)cur.open=n;await keep([[n,v]],[p]);list();})]);
  acts.push(['書き出す',()=>give(t?[p.split('/').pop(),enc(text(p))]:[p.split('/').pop(),v])]);
  acts.push(['消す',row=>ask(row,'「'+p+'」を消しますか？元に戻せません。',null,'消す',async()=>{
    if(p===cur.main&&order().filter(isT).length<2)return 'PDFの元になるTeXは、1つは残してください';
    F.delete(p);if(cur.open===p){dirty=false;cur.open=null;}if(cur.main===p)cur.main=pickMain(F);await keep([],[p]);if(!cur.open)openFile(cur.main,0,true);else list();}),'bad']);
  const r=item(p.slice(dirOf(p).length),sort(p)+'　'+kb(size(v)),t?()=>{toTeX0();openFile(p);}:()=>look(p),p===cur.main?'PDFの元':'',acts);r.dataset.p=p;return r;
}
/** 画像とPDFは、中身を見せる */
async function look(p){
  const v=F.get(p),box=$('lookin');$('lookname').textContent=p;box.replaceChildren(el('p',{textContent:'読んでいます'}));$('look').showModal();
  try{
    if(sort(p)==='画像'){const u=URL.createObjectURL(new Blob([v],{type:/png$/i.test(p)?'image/png':'image/jpeg'})),i=el('img',{alt:p});i.onload=()=>{box.replaceChildren(i,el('p',{textContent:i.naturalWidth+' × '+i.naturalHeight+'　'+kb(v.length)}));URL.revokeObjectURL(u);};i.onerror=()=>{box.replaceChildren(el('p',{textContent:'この画像は開けませんでした。'}));URL.revokeObjectURL(u);};i.src=u;}
    else if(sort(p)==='PDF'){const d=await openPdf(v),g=await d.getPage(1),b=g.getViewport({scale:1}),s=g.getViewport({scale:Math.min(1100/b.width,1100/b.height)}),c=el('canvas',{width:s.width,height:s.height});await g.render({canvasContext:c.getContext('2d'),viewport:s}).promise;box.replaceChildren(c,el('p',{textContent:d.numPages+'ページ'+(d.numPages>1?'（1ページ目）':'')+'　'+kb(v.length)}));}
    else box.replaceChildren(el('p',{textContent:'この種類のファイルは、ここでは中身を見られません。'}));
  }catch(e){note('中身: '+(e&&e.message||e));box.replaceChildren(el('p',{textContent:'このファイルは開けませんでした。'}));}
}
// ---- 画面の切り替え：一覧（list）と文書（doc）。広い画面では、ファイルの並びを出したまま書ける
const big=matchMedia('(min-width:1001px)'),FILES='platex-web.files',body=document.body,inList=()=>body.dataset.view==='list';
const showFiles=on=>{body.dataset.files=on?'on':'off';};
/** TeXを書く側へ。中くらいの画面では、上に重なっているファイルの並びを閉じる */
function toTeX0(){body.dataset.tab='src';tabs();if(!big.matches)showFiles(false);}
let seen=null; // さっきまで見ていた文書
function toDoc(write){ // ほかの文書から移ってきたら、まずファイルの並びを見せる（write：すぐ書きはじめる）。同じ文書に戻ったら、前のまま
  body.dataset.view='doc';if(seen!==cur){seen=cur;body.dataset.tab=write?'src':'files';showFiles(big.matches?ls.get(FILES)!=='0':!write);}
  tabs();if(ed.view)ed.view.requestMeasure();
}
big.addEventListener&&big.addEventListener('change',()=>showFiles(big.matches&&ls.get(FILES)!=='0'));
async function toList(){
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();if(!busy)info(ready?'使えます':'準備しています');await keep();body.dataset.view='list';shelf();$('shelf').scrollTop=0;
}
let counts=new Map();
async function shelf(){drawShelf();try{counts=await Store.counts();}catch(e){note('数: '+e);}drawShelf();}
function drawShelf(){
  if($('dlist').querySelector('.ask'))return; // 名前を打っている途中は、描き直さない
  $('none').hidden=all.length>0;
  $('dlist').replaceChildren(...all.slice().sort((a,b)=>b.at-a.at).map(d=>{const n=d===cur?F.size:counts.get(d.id),again=()=>{$('dlist').replaceChildren();return shelf();};return item(d.name,day(d.at)+(n?'　ファイル '+n:'')+'　'+KIND[kindOf(d)],async()=>{if(await change(d))toDoc();},'',[
    ['名前を変える',row=>ask(row,'文書の名前',d.name,'変える',async n=>{if(!n)return '名前を入れてください';d.name=n;d===cur?await keep():await Store.save(d).catch(fail);list();await again();})],
    ['zipで書き出す',()=>pack(d)],
    ['消す',row=>ask(row,'「'+d.name+'」を、中のファイル'+(n?n+'個':'')+'ごと消しますか？元に戻せません。',null,'消す',async()=>{
      if(d===cur&&busy)stop();try{await Store.drop(d);}catch(e){fail(e);return '消せませんでした';}
      all=all.filter(x=>x!==d);if(d===cur){dirty=false;clearTimeout(timer);cur=null;F=new Map();pdf=sync=null;view++;ed.set('');dirty=false;clearTimeout(timer);$('docname').textContent='';hello();paint();}await again();}),'bad']]);}));
}
const text=p=>p===cur.open?ed.get():F.get(p);
const safe=s=>s.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,80)||'bunsho';
async function pack(d){if(d===cur)await keep();const f=d===cur?F:await Store.load(d);await give([safe(d.name)+'.zip',Text.zip([...f].map(([k,v])=>[k,typeof v==='string'?enc(v):v]))]);}
const kindOf=(d=cur)=>d&&KIND[d.engine]?d.engine:'platex',KIND={platex:'pLaTeX',uplatex:'upLaTeX',pdflatex:'pdfLaTeX'};
const NEW='\\documentclass[dvipdfmx,11pt]{jsarticle}\n\\usepackage{amsmath,amssymb,amsthm}\n\\usepackage{graphicx}\n\n\\title{題名}\n\\author{}\n\\date{\\today}\n\n\\begin{document}\n\\maketitle\n\nここに書きます。\n\n\\end{document}\n';
const NEWS={platex:NEW,uplatex:NEW.replace('[dvipdfmx,','[uplatex,dvipdfmx,'),pdflatex:'\\documentclass[11pt,a4paper]{article}\n\\usepackage[T1]{fontenc}\n\\usepackage{amsmath,amssymb,amsthm}\n\\usepackage{graphicx}\n\n\\title{Title}\n\\author{}\n\\date{\\today}\n\n\\begin{document}\n\\maketitle\n\nWrite here.\n\n\\end{document}\n'};
const blank0=(n='新しい文書')=>create(n,new Map([['main.tex',NEW]]));
const grab=async f=>{const r=await fetch('sample/'+f);if(r.ok===false)throw new Error(f+' '+r.status);return r;};
async function sample(n){const f=new Map([['mihon'+n+'.tex',await(await grab('mihon'+n+'.tex')).text()]]);if(n===1)f.set('zu.png',new Uint8Array(await(await grab('zu.png')).arrayBuffer()));if(n===3)f.set('mihon3.bib',await(await grab('mihon3.bib')).text());return create('見本'+n,f);}

// ---- ファイルを入れる
async function read(fs){const out=new Map(),msg=[];
  for(const f of fs){const u=new Uint8Array(await f.arrayBuffer());
    if(Text.isText(f.name)){const r=Text.decode(u);out.set(f.name,r.text);if(r.enc==='?')msg.push(f.name+' の文字コードがわかりませんでした。文字が化けているかもしれません。');else if(r.enc)msg.push(f.name+' は '+r.enc+' だったので、UTF-8に直して入れました。');}
    else out.set(f.name,u);}
  return [out,msg];}
let intoNew=false;
async function take(fs,name){
  const [got,msg]=await read(fs);if(!got.size)return;const asNew=intoNew;intoNew=false;
  const mains=[...got].filter(([k,v])=>typeof v==='string'&&/\.(tex|ltx|txt)$/i.test(k)&&Text.isMain(v)).map(x=>x[0]).sort((a,b)=>a.split('/').length-b.split('/').length);
  const fin=()=>{$('choose').open&&$('choose').close();info(msg.length?msg.join(' '):[...got.keys()].slice(0,3).join('、')+(got.size>3?' ほか'+(got.size-3)+'個':'')+' を入れました');};
  const neu=async()=>{await create(name||Text.stem(Text.base(mains[0]||[...got.keys()][0])),got,mains[0]);toDoc();fin();};
  const add=async()=>{if(dirty)await keep();for(const [k,v] of got)F.set(k,v);if(!cur.main)cur.main=pickMain(F);
    if(got.has(cur.open)){dirty=false;ed.set(F.get(cur.open),cur.id+'/'+cur.open);}await keep([...got]);if(!cur.open&&cur.main)openFile(cur.main,0,true);else list();fin();};
  if(asNew){if(!mains.length&&![...got.values()].some(v=>typeof v==='string'))got.set('main.tex',NEW);return neu();}
  const same=[...got.keys()].filter(k=>F.has(k));
  if(!mains.length&&!same.length)return add();
  $('ctext').textContent=[...got.keys()].join('、');$('csame').textContent=same.length?'この文書に足すと、同じ名前の '+same.join('、')+' は置きかわります。':'';
  $('cnew').hidden=!mains.length;$('cnew').onclick=neu;$('cadd').onclick=add;$('cadd').textContent=same.length?'この文書に入れて置きかえる':'この文書に足す';$('choose').showModal();
}

// ---- PDFを画面に出す
async function show(u){
  const my=++view;if(self.seenOld)self.seenOld.disconnect();const d=await openPdf(u),box=$('pages'); if(my!==view) return;doc=d;
  const top=box.scrollTop,dpr=Math.min(3,window.devicePixelRatio||1),seen=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)draw(e.target).catch(x=>{note('ページ'+e.target.dataset.n+'の表示: '+x.message);info('ページ'+e.target.dataset.n+'を画面に出せませんでした：'+x.message,true);});else if(e.target.width>1){e.target.width=e.target.height=1;e.target.dataset.on='';}}},{root:box,rootMargin:'600px'}); // 離れたページの絵は捨てる（iPadのメモリのため）
  async function draw(c){if(c.dataset.on)return;c.dataset.on='1';const p=await d.getPage(+c.dataset.n);if(my!==view||!c.dataset.on)return;const wd=Math.max(200,box.clientWidth-24),b=p.getViewport({scale:1}),v=p.getViewport({scale:Math.min(wd/b.width*dpr,Math.sqrt(12e6/(b.width*b.height)))});c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;}
  const v=(await d.getPage(1)).getViewport({scale:1}),els=[];if(my!==view)return;
  for(let i=1;i<=d.numPages;i++){const c=document.createElement('canvas');c.dataset.n=i;c.style.aspectRatio=v.width+'/'+v.height;c.setAttribute('aria-label',i+'ページ');els.push(c);}
  box.replaceChildren(el('small',{id:'tip',textContent:'PDFを2回続けて触ると、TeXのその行へ飛びます'}),...els.map(c=>el('div',{className:'pg'},c))); self.seenOld=seen;els.forEach(c=>seen.observe(c)); box.scrollTop=top; return d.numPages;
}

// ---- PDFとTeXの行き来
const syncOf=()=>{if(sync&&!(sync instanceof Sync)){const t=performance.now();sync=new Sync(sync,kindOf()==='pdflatex');note('行の対応 '+Math.round(performance.now()-t)+'ms');}return sync;};
const toMine=f=>f===JOB+'.tex'?cur.main:last.alias.get(f)||f,toTeX=p=>p===cur.main?JOB+'.tex':([...last.alias].find(([,g])=>g===p)||[p])[0];
/** PDFの n ページ目の (x,y) ポイントを書いた所へ飛ぶ */
async function jump(n,x,y){
  const S=syncOf();if(!S||busy)return;const r=S.find(n,x,y);let p=r&&toMine(r.file),w='',at=0,word=null,line=r&&r.line;
  const srcOf=q=>q===cur.open?ed.get():F.get(q);
  try{const pg=await doc.getPage(n),H=pg.getViewport({scale:1}).height,X=pg.view[0];let best=1e9;for(const i of (await pg.getTextContent()).items){const t=i.transform,h=Math.hypot(t[2],t[3])||10,l=t[4]-X,b=H-t[5];if(x<l-1||x>l+i.width+1||y<b-h-1||y>b+h*.35)continue;const d=Math.abs(y-b+h/3);if(d<best){best=d;const g=i.str.replace(/\s/g,'');w=g;at=Math.floor((x-l)/Math.max(1,i.width)*g.length);}}
    if(F.has(p))word=w&&Write.refine(srcOf(p),line,w,at);
    else for(const q of order())if(!word&&isT(q)&&/\.(tex|ltx|txt)$/i.test(q)&&(word=w&&Write.refine(srcOf(q),1,w,at,1e9))){p=q;line=1;}}catch(e){note('文字での位置合わせ: '+e.message);} // 目次などは、もとの見出しを文字でさがす
  if(!F.has(p))return info('この場所は、TeXの行がわかりませんでした');
  const src=srcOf(p);toTeX0();openFile(p);if(word)ed.select(word.from,word.to,fine);else ed.line(Write.inner(src,line),fine);
}
/** いま書いている行を、PDFで見せる */
function reveal(){
  const S=syncOf();if(!S||!pdf)return info('先に「PDFにする」を押してください');const r=S.where(toTeX(cur.open),ed.at()),box=$('pages');if(!r)return info('この行は、PDFに出ていません');
  document.body.dataset.tab='pdf';tabs();const c=box.querySelector('canvas[data-n="'+r.page+'"]');if(!c)return;const pg=c.parentNode;doc.getPage(r.page).then(p=>{const k=100/p.getViewport({scale:1}).height;for(const o of box.querySelectorAll('.here'))o.remove();
    const m=el('div',{className:'here'});m.style.top=(r.top-2)*k+'%';m.style.height=(r.bottom-r.top+4)*k+'%';pg.append(m);box.scrollTop=pg.offsetTop+pg.clientHeight*r.y*k/100-box.clientHeight*.4;setTimeout(()=>m.remove(),3000);}).catch(e=>note('PDFの行: '+e.message));
}
let tap=null; // 2回続けて触ったのを見分ける。1回目と近い所で、0.4秒以内
$('pages').addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('canvas');if(!c){tap=null;return;}const t=e.timeStamp;
  if(tap&&tap.c===c&&t-tap.t<400&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<24){tap=null;const b=c.getBoundingClientRect();doc.getPage(+c.dataset.n).then(p=>{const k=p.getViewport({scale:1}).width/b.width;return jump(+c.dataset.n,(e.clientX-b.left)*k,(e.clientY-b.top)*k);}).catch(x=>note('飛べません: '+x.message));}
  else tap={c,t,x:e.clientX,y:e.clientY};});
$('see').onclick=reveal;

// ---- 組版
function errors(log){ // 「! …」と、-file-line-error の「./x.tex:12: …」
  const out=[]; for(const l of log.split('\n')){ const m=l.match(/^(?:\.\/)?([^\s:][^:]*\.\w+):(\d+): (.*)/);
    if(m){const a=last.alias.get(m[1])||m[1],p=a===JOB+'.tex'?cur.main:a;out.push({p:F.has(p)?p:null,n:+m[2],s:F.has(p)?m[3]:l});}else if(/^! /.test(l)) out.push({s:l}); if(out.length>7) break; } return out;
}
// pBibTeXの記録から、直す所だけを日本語にする
function bibNotes(t){const out=[];for(const l of t.split('\n')){let m;
  if(m=l.match(/I didn't find a database entry for "(.+)"/))out.push({s:'文献 '+m[1]+' が、.bib の中にありません'});
  else if(m=l.match(/I couldn't open style file (\S+)/))out.push({s:'文献のスタイル '+m[1]+' が入っていません'});
  else if(m=l.match(/^(.*)---line (\d+) of file (.+\.bib)$/)){const p=last.alias.get(m[3])||m[3];out.push({p:F.has(p)?p:null,n:+m[2],s:(/Repeated entry/.test(m[1])?'同じ名前の文献が2つあります':'.bib の書き方に間違いがありそうです（'+m[1].trim()+'）')+(F.has(p)?'':' '+m[3])});}
  if(out.length>5)break;}return out;}
// 無い画像の場所に置く灰色の四角。これがないと、ほかのページまでPDFにならない
const gray=()=>new Promise((ok,ng)=>{const c=document.createElement('canvas');c.width=240;c.height=160;const x=c.getContext('2d');x.fillStyle='#d9dde0';x.fillRect(0,0,240,160);x.strokeStyle='#59636d';x.strokeRect(1,1,238,158);x.fillStyle='#1b1f23';x.font='20px sans-serif';x.textAlign='center';x.fillText('画像がありません',120,87);
  c.toBlob(b=>b?b.arrayBuffer().then(a=>ok(new Uint8Array(a)),ng):ng(new Error('四角を作れません')),'image/png');});
let last={alias:new Map(),images:[],inputs:[],kana:[],bibs:[]};
async function make(){
  if(!ready||busy||!cur||inList()) return; busy=true;paint();await keep();info('始めています');
  if(!F.has('zu.png')&&/\{zu\.png\}/.test(F.get(cur.main)||'')) await grab('zu.png').then(r=>r.arrayBuffer()).then(b=>{const u=new Uint8Array(b);F.set('zu.png',u);list();return keep([['zu.png',u]]);}).catch(e=>note('見本の画像: '+e));
  last=Text.refs(F);last.id=cur.id;const f={};
  for(const [k,v] of F){const u=typeof v==='string'?enc(v.replace(/\r\n?/g,'\n')):v;f[k]=u;}
  for(const [a,g] of last.alias) f[a]=f[g];
  f[JOB+'.tex']=f[cur.main];const b=Text.stem(cur.main);if(f[b+'.bbl']&&last.bibs.length)f[JOB+'.bbl']=f[b+'.bbl'];else delete f[JOB+'.bbl']; // .bib が無くて .bbl があるときは、それを使う
  const can=last.images.filter(n=>!/^\/|\.\.\//.test(n)&&(!/\.[a-z]+$/i.test(n)||/\.(png|jpe?g)$/i.test(n))&&/^[\x20-\x7e]+$/.test(n));
  if(can.length) try{const g=await gray();for(const n of can) f[/\.[a-z]+$/i.test(n)?n:n+'.png']=g;}catch(e){note('代わりの四角: '+e.message);}
  w.postMessage({t:'make',files:f,main:JOB+'.tex',key:cur.id,kind:kindOf()});
}
async function done(r){
  if(!busy||!cur||last.id!==cur.id) return; busy=false; let er=errors(r.log);
  const pre=last.images.map(n=>({s:/\.e?ps$/i.test(n)?'画像 '+n+' は使えません。EPSはまだ読めないので、PNGかPDFにしてください。':'画像 '+n+' が入っていません。「ファイルを入れる」で入れてください。'})).concat(last.inputs.map(n=>({s:n+' が入っていません。「ファイルを入れる」で入れてください。'})),last.kana.map(n=>({s:'画像 '+n+' は、名前が日本語なのでPDFに入れられません（pLaTeXの決まりです）。「ファイル」の並びの「…」で、英字と数字の名前に変えてください。'})),F.has(Text.stem(cur.main)+'.bbl')?[]:last.bibs.map(n=>({s:'文献 '+n+' が入っていません。「ファイルを入れる」で入れてください。'})));
  const tx=F.get(cur.main)||'',k=kindOf();
  if(k==='pdflatex'&&er.some(x=>/Unicode character/.test(x.s)))er.unshift({s:'pdfLaTeXでは、日本語はそのままでは出ません。日本語の文書なら、「設定」でTeXの種類をpLaTeXかupLaTeXにしてください。'});
  else if(k!=='uplatex'&&/\\documentclass\s*\[[^\]]*\buplatex\b/.test(tx))er.unshift({s:'この文書はupLaTeX用です。「設定」でTeXの種類をupLaTeXにしてください。'});
  else if(k==='pdflatex'&&/\\documentclass[^{]*\{(js|jlreq|u?j(article|book|report)|bxjs)/.test(tx))er.unshift({s:'この文書は日本語用の形です。「設定」でTeXの種類をpLaTeXかupLaTeXにしてください。'});
  const bn=last.bibs.length?[]:bibNotes(r.notes&&r.notes.bib||'');
  if(last.images.length) er=er.filter(x=>!/pipe command|size of graphic/.test(x.s)); er=pre.concat(er);
  if(!r.pdf){const m=r.dlog.match(/fatal: (.*)/);if(m&&!pre.length)er.push({s:'PDFにする所で止まりました: '+m[1]});}
  const hard=er.length;er=er.concat(bn);
  er.forEach(x=>note('TeX: '+(x.p?x.n+'行目 ':'')+x.s)); r.steps.forEach(s=>note(s.name+' '+Math.round(s.run)+'ms 終わり方'+s.code));
  const many=[...F.keys()].filter(isT).length>1;
  $('errs').replaceChildren(...er.map(x=>x.p?el('li',{},el('button',{textContent:(many?x.p+' の':'')+x.n+'行目へ',onclick:()=>{toTeX0();openFile(x.p,x.n);}}),' '+x.s):el('li',{textContent:x.s})));
  $('log').textContent=r.log+(r.dlog?'\n\n---- dvipdfmx ----\n'+r.dlog:'')+(r.notes&&r.notes.bib?'\n\n---- 文献 ----\n'+r.notes.bib:'');
  const heap=Math.max(0,...r.steps.map(s=>s.heap||0)),sec=(r.ms/1000).toFixed(1);
  if(r.pdf){document.body.dataset.tab='pdf';tabs();pdf=r.pdf;sync=r.sync; // 先にPDFの側を出す（幅が決まらないと、ぼやけた絵になる）
   if(url)URL.revokeObjectURL(url);url='';
    const n=await show(r.pdf).catch(e=>{note('PDFの表示: '+e.message);info('PDFはできましたが、画面に出せませんでした：'+e.message,true);return -1;});
    if(n!==-1) info((hard?(last.images.length?'入っていない画像があります。そこは灰色にしてPDFにしました。':'エラーがありますが、できた所までをPDFにしました。'):bn.length?'PDFができました。文献に、確かめる所があります。':'PDFができました。')+(n||'?')+'ページ、'+sec+'秒',hard>0),note('組版'+r.runs+'回、メモリ'+Math.round(heap/1e6)+'MB');
  }else info('PDFになりませんでした（'+sec+'秒）。下のエラーを見てください。',true);
  paint();
}
function tabs(){for(const b of document.querySelectorAll('[data-to]'))b.setAttribute('aria-pressed',b.dataset.to===document.body.dataset.tab);}
// ふつうの係で始められない所（読み込みの決まりが違う場所）では、画面と同じ決まりで動く係に切り替える
function boot(alt){
  const base=new URL('./',document.baseURI).href,me=w=new Worker(alt?URL.createObjectURL(new Blob(['self.BASE='+JSON.stringify(base)+';importScripts(BASE+"js/worker.js")'],{type:'text/javascript'})):base+'js/worker.js');
  const lost=m=>{ if(w!==me) return; if(!ready&&!alt){me.terminate();return boot(true);} busy=false;paint();info((ready?'止まりました：':'動かせませんでした：')+m,true); };
  w.onmessage=e=>{const m=e.data;if(w!==me)return;
    if(m.t==='load'){loads[m.label]=m;$('bar').hidden=false;$('bar').value=m.n/m.size;if(!busy)info((m.label==='基本'?'はじめの読み込み ':'もう使えます。追加のパッケージを読み込み中 ')+mb(m.n)+' / '+mb(m.size));}
    else if(m.t==='core'){ready=true;paint();info('使えます');}
    else if(m.t==='wide'){$('bar').hidden=true;if(!busy&&!pdf)info('使えます（追加のパッケージも読み込みました）');}
    else if(m.t==='kind'){if(!busy)info(KIND[m.kind]+' が使えます');}
    else if(m.t==='widefail'){$('bar').hidden=true;note('追加のパッケージ: '+m.msg);}
    else if(m.t==='step')info(m.s);
    else if(m.t==='done')done(m.r).catch(x=>{busy=false;paint();note('画面: '+x);});
    else if(m.t==='fail')lost(m.msg);};
  w.onerror=e=>lost(e.message||'組版の係を始められません');
  w.postMessage({t:'start',size:window.SIZE,big:window.BIG});
}
function stop(){w.terminate();busy=ready=false;paint();boot();info('止めました。読み込み直しています');}
$('go').onclick=()=>busy?stop():make();
const pick=n=>{intoNew=n;$('file').click();};
$('pick').onclick=$('pfile').onclick=()=>pick(false);$('pnewfile').onclick=()=>pick(true);
$('file').onchange=async e=>{const fs=[...e.target.files];e.target.value='';try{await take(fs);}catch(x){note('入れられません: '+x);info('ファイルを読めませんでした',true);}};
Write.image=()=>{const i=[...F.keys()].filter(k=>/\.(png|jpe?g|pdf)$/i.test(k));return i.length===1?i[0]:'';};Write.setup(()=>{if(cur.open&&dirty)F.set(cur.open,ed.get());return F;});
$('plain').checked=ls.get(PLAIN)!=='1';$('plain').onchange=()=>{const p=!$('plain').checked;p?ls.set(PLAIN,'1'):ls.del(PLAIN);keep().then(()=>setEd(p));};
$('assist').checked=ls.get(ASSIST)!=='0';$('assist').onchange=()=>{$('assist').checked?ls.del(ASSIST):ls.set(ASSIST,'0');keep().then(()=>setEd(ls.get(PLAIN)==='1'));};
$('docs').onclick=()=>{if(cur){panel();$('panel').showModal();}};
$('back').onclick=toList;$('filesb').onclick=()=>{const on=body.dataset.files!=='on';showFiles(on);if(big.matches)ls.set(FILES,on?'1':'0');};$('hidefiles').onclick=()=>{showFiles(false);if(big.matches)ls.set(FILES,'0');};$('veil').onclick=()=>showFiles(false);
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
$('pname').onchange=()=>{const n=$('pname').value.trim();if(n){cur.name=n;keep();}list();};
$('kind').onchange=async()=>{const k=$('kind').value,was=kindOf();cur.engine=k;if(F.get(cur.main)===NEWS[was]&&(cur.open!==cur.main||ed.get()===NEWS[was])){F.set(cur.main,NEWS[k]);if(cur.open===cur.main){ed.set(NEWS[k],cur.id+'/'+cur.main);dirty=false;}await keep([[cur.main,NEWS[k]]]);}else await keep(); // まだ何も書いていない文書なら、ひな形も替える
  pdf=null;paint();if(k==='pdflatex'&&ready){info('pdfLaTeXの部品を読み込んでいます');w.postMessage({t:'need',kind:k});}else info(KIND[k]+' で組みます');};
$('pnew').onclick=()=>ask($('newrow'),'文書の名前',fresh('新しい文書'),'作る',async n=>{if(!n)return '名前を入れてください';$('newrow').querySelector('.ask button:last-of-type').click();await blank0(n);toDoc(true);});
$('pzip').onclick=()=>pack(cur);
const newName=()=>{for(let i=1;;i++)if(!F.has('sho'+i+'.tex'))return 'sho'+i+'.tex';};
$('ptex').onclick=()=>ask($('ptexrow'),'名前（.tex や .bib）',newName(),'足す',async n=>{const b=badName(n);if(b)return b;if(!Text.isText(n))n+='.tex';if(F.has(n))return '同じ名前のファイルがあります';if(dirty)await keep();F.set(n,'');await keep([[n,'']]);$('ptexrow').querySelector('.ask button:last-of-type').click();toTeX0();openFile(n);ed.focus();});
for(const n of [1,2,3])$('s'+n).onclick=async()=>{try{await sample(n);toDoc();}catch(e){info('見本を読めませんでした',true);}};
$('copy').onclick=async()=>{const t=document.title+' 版10 '+KIND[kindOf()]+'\n'+navigator.userAgent+'\n画面 '+innerWidth+'x'+innerHeight+' ファイル '+[...F.keys()].join(', ')+'\n'+trail.join('\n');
  try{await navigator.clipboard.writeText(t);$('copy').textContent='コピーしました';}catch(e){$('log').textContent=t+'\n\n'+$('log').textContent;$('copy').textContent='下に出しました';$('log').parentNode.open=true;}setTimeout(()=>{$('copy').textContent='記録をコピー';},3000);};
document.addEventListener('keydown',e=>{if(!(e.metaKey||e.ctrlKey))return;if(inList())return;if(e.key==='Enter'){e.preventDefault();make();}else if(e.key==='f'&&!e.shiftKey&&!e.altKey&&!document.querySelector('dialog[open]')){e.preventDefault();toTeX0();Write.find(true);}});
for(const b of document.querySelectorAll('[data-to]'))b.onclick=()=>{document.body.dataset.tab=b.dataset.to;tabs();};

// ---- ファイルやフォルダを、画面に置いて入れる（パソコンと、iPadのファイルのアプリから）
const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files'),dropOff=()=>body.classList.remove('drop');
/** 置かれたものを、フォルダの中まで見て並べる。名前は、フォルダからの道すじつき */
async function gather(dt){
  const ent=[...(dt.items||[])].filter(i=>i.kind==='file').map(i=>i.webkitGetAsEntry?i.webkitGetAsEntry():null),out=[];
  if(!ent.length||ent.some(x=>!x))return[...dt.files];
  const walk=async(x,at)=>{if(out.length>500)throw new Error('ファイルが多すぎます（500個まで）');if(/^\.|^__MACOSX$/.test(x.name))return;
    if(x.isFile){const f=await new Promise((a,b)=>x.file(a,b));out.push({name:(at+x.name).normalize('NFC'),arrayBuffer:()=>f.arrayBuffer()});}
    else{const r=x.createReader();for(;;){const l=await new Promise((a,b)=>r.readEntries(a,b));if(!l.length)break;for(const y of l)await walk(y,at+x.name+'/');}}};
  for(const x of ent)await walk(x,'');return out;
}
document.addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();e.stopPropagation();const no=document.querySelector('dialog[open]');e.dataTransfer.dropEffect=no?'none':'copy';if(!no&&!body.classList.contains('drop')){$('drop').textContent=inList()?'ここに置くと、新しい文書になります':'ここに置くと、「'+cur.name+'」に入ります';body.classList.add('drop');}},true);
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)dropOff();},true);
document.addEventListener('drop',async e=>{if(!hasFiles(e))return;e.preventDefault();e.stopPropagation();dropOff();if(document.querySelector('dialog[open]'))return;
  try{let fs=await gather(e.dataTransfer),name;if(!fs.length)return;const d=fs[0].name.split('/')[0]+'/';
    if(inList()){intoNew=true;if(fs.every(f=>f.name.startsWith(d))){name=d.slice(0,-1);fs=fs.map(f=>({name:f.name.slice(d.length),arrayBuffer:()=>f.arrayBuffer()}));}}
    else intoNew=false;
    await take(fs,name);}catch(x){intoNew=false;note('置けません: '+(x&&x.message||x));info(/多すぎ/.test(x&&x.message)?x.message:'ファイルを読めませんでした',true);}},true);
if(fine){$('fhint').textContent='TeX、bib、画像を入れられます。ファイルやフォルダを、この画面に置いてもかまいません。';$('shint').textContent='TeXのフォルダをこの画面に置くと、新しい文書になります。書いたものは、自動でこの端末に残ります。';}

// ---- 端末に渡す（保存・共有）
const dl=self.claude?.use?self.claude.use('downloads').catch(()=>null):Promise.resolve(null);
const MIME={pdf:'application/pdf',zip:'application/zip',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg'};
// 共有の画面を出すのは、iPhone・iPad・Androidだけ。パソコンは、画面に触れるものでも、ふつうにダウンロードする（iPadは Macintosh と名乗るので、触れるMacはiPadとみなす）
const handy=()=>/iPhone|iPad|iPod|Android/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
async function give([name,data]){
  const ext=(name.match(/\.(\w+)$/)||[])[1]||'';let blob=data instanceof Blob?data:new Blob([data],{type:MIME[ext.toLowerCase()]||'text/plain'});
  const d=window.WEB?null:await Promise.race([dl,new Promise(r=>setTimeout(r,1500,null))]);
  try{
    if(d){if(!/^(pdf|zip|png|jpe?g|txt|csv)$/i.test(ext)){blob=Text.zip([[name,new Uint8Array(await blob.arrayBuffer())]]);name=Text.stem(name)+'.zip';} // 試作のページは .tex のままでは渡せない
      return void await d.save({filename:name,data:blob});}
    if(!window.WEB) return info('この画面では保存できませんでした',true);
    const f=new File([blob],name,{type:blob.type});
    if(handy()&&navigator.canShare?.({files:[f]})) return void await navigator.share({files:[f]});
    const u=URL.createObjectURL(blob),a=el('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
  }catch(e){if(e&&e.name!=='AbortError'){note('書き出し: '+(e.code||e.message));info('書き出しませんでした',false);}}
}
$('save').onclick=()=>give([safe(cur.name)+'.pdf',new Blob([pdf],{type:'application/pdf'})]);

// キーボードが出たら、画面をその上の高さに合わせる（公開版のiPhone・iPad。試作の枠の中では高さがわからない）
if(window.WEB&&self.visualViewport){const vv=visualViewport,fit=()=>{const kb=innerHeight-vv.height>120&&vv.scale<1.05;document.body.style.height=kb?vv.height+'px':'';document.body.classList.toggle('kb',kb);if(kb)scrollTo(0,0);};vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);}
// ---- はじめに
(async()=>{
  all=await Store.list();
  const q=JSON.parse(ls.get(DRAFT)||'null'),qd=q&&all.find(d=>d.id===q.id); // 閉じる直前の控えが新しければ、そちらを使う
  if(qd&&q.at>=qd.at&&q.path){qd.at=q.at;await Store.save(qd,[[q.path,q.text]]).then(()=>ls.del(DRAFT)).catch(fail);}
  if(!all.length&&(Store.broken||!ls.get(LAST))){ // はじめての人と、前の版の人だけ。全部消した人には、見本を出し直さない
    const t=(ls.get(OLD)||'').trim()?ls.get(OLD):null; // 前の版で書いていたものを、1つの文書として引きつぐ
    if(t){const f=new Map([['bunsho.tex',t]]);for(const [k,v] of await Store.old().catch(()=>new Map()))f.set(k,v);await create('前に書いていた文書',f,'bunsho.tex');note('前の版から引きついだ: '+f.size+'個');}
    else await sample(1).catch(e=>{note('見本: '+e);return blank0();});
  }
  if(inList())await shelf();
  if(Store.broken)info('この画面では、閉じると書いたものが残りません',true);
})().catch(e=>{note('はじめ: '+(e&&e.message||e));body.classList.add('trouble');info('しまってある文書を読めませんでした。開き直してみてください',true);});
hello();paint();tabs();
(self.WEBREADY||Promise.resolve()).then(()=>boot()); // 公開版では、圏外の準備（端末への取りこみ）が先
}
