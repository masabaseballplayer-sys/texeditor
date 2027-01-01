'use strict';
// 書きやすくする部品：記号の列、差し込み、検索と置きかえ、PDFとTeXの行き来
self.Write=(()=>{
  const $=i=>document.getElementById(i),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);if(t==='button')e.type='button';e.append(...k);return e;};
  let ed=null; // app.js が入れる
  // ---- 記号の列。「‸」の所にカーソルが来る。選んでいる文字があれば、そこに入る
  const SYM=[['\\','\\'],['{ }','{‸}'],['$ $','$‸$'],['^{ }','^{‸}'],['_{ }','_{‸}'],['&','&'],['\\\\','\\\\'],['( )','(‸)'],['[ ]','[‸]'],['=','='],['%','%'],['|','|'],['~','~'],['#','#'],["'","'"],['<','<'],['>','>'],['+','+'],['-','-'],['/','/'],['*','*']];
  const put=(s,block)=>{const {from,to}=ed.sel(),T=ed.get(),picked=T.slice(from,to);let pre='',post='';
    if(block){const a=T.lastIndexOf('\n',from-1)+1;let b=T.indexOf('\n',to);if(b<0)b=T.length;if(T.slice(a,from).trim())pre='\n';if(T.slice(to,b).trim())post='\n';}
    const i=s.indexOf('‸'),t=pre+(i<0?s:s.slice(0,i)+picked+s.slice(i+1))+post;ed.insert(t,i<0?pre.length+s.length:pre.length+i+picked.length);};
  // ---- 差し込み
  const MATH=[['別行の数式','\\[\n‸\n\\]',1],['番号つきの数式','\\begin{equation}\\label{eq:‸}\n\n\\end{equation}',1],['そろえた数式','\\begin{align}\n‸ &=  \\\\\n &= \n\\end{align}',1],['分数','\\frac{‸}{}'],['和','\\sum_{‸}^{}'],['積分','\\int_{‸}^{} \\,dx'],['極限','\\lim_{‸\\to\\infty}'],['ルート','\\sqrt{‸}'],['大きいかっこ','\\left(‸\\right)'],['絶対値','\\left|‸\\right|'],['ノルム','\\left\\|‸\\right\\|'],['偏微分','\\frac{\\partial ‸}{\\partial }'],['行列','\\begin{pmatrix}\n‸ &  \\\\\n & \n\\end{pmatrix}'],['場合分け','\\begin{cases}\n‸ & () \\\\\n & ()\n\\end{cases}'],['数式の中の文字','\\text{‸}']];
  const TEXT=[['節','\\section{‸}',1],['小節','\\subsection{‸}',1],['箇条書き','\\begin{itemize}\n\\item ‸\n\\item \n\\end{itemize}',1],['番号つき箇条書き','\\begin{enumerate}\n\\item ‸\n\\item \n\\end{enumerate}',1],['図',()=>'\\begin{figure}[htbp]\n\\centering\n\\includegraphics[width=0.6\\linewidth]{'+(Write.image()||'‸')+'}\n\\caption{'+(Write.image()?'‸':'')+'}\\label{fig:}\n\\end{figure}',1],['表','\\begin{table}[htbp]\n\\centering\n\\caption{‸}\\label{tab:}\n\\begin{tabular}{ccc}\n\\hline\n &  &  \\\\ \\hline\n &  &  \\\\ \\hline\n\\end{tabular}\n\\end{table}',1],['太字','\\textbf{‸}'],['脚注','\\footnote{‸}'],['目印（label）','\\label{‸}'],['番号で参照（ref）','\\ref{‸}'],['式の番号（eqref）','\\eqref{‸}'],['コメント','% ‸']];
  const THM=[['定理','thm'],['補題','lem'],['定義','df']];
  function thms(files){const out=[],seen=new Set();for(const [k,v] of files)if(typeof v==='string'&&/\.(tex|sty|ltx)$/i.test(k))for(const m of v.replace(/(^|[^\\])%.*/g,'$1').matchAll(/\\newtheorem\*?\s*\{([^{}]+)\}\s*(?:\[[^\]]*\]\s*)?\{([^{}]*)\}/g))if(!seen.has(m[1])){seen.add(m[1]);out.push([m[2].replace(/\\[a-zA-Z]+|[{}]/g,'').trim()||m[1],m[1]]);}return out;}
  function menu(files){
    const t=thms(files),env=(n,e)=>[n,'\\begin{'+e+'}\n‸\n\\end{'+e+'}',1],grp=(h,L)=>[el('h3',{textContent:h}),el('div',{className:'row'},...L.map(([n,s,b])=>el('button',{textContent:n,onclick:()=>{$('ins').close();put(typeof s==='function'?s():s,b);}})))];
    $('inslist').replaceChildren(...grp('数式',MATH),...grp('文章',TEXT),...grp('定理など',[...t.map(x=>env(...x)),env('証明','proof')]),...(t.length?[]:[el('p',{textContent:'\\newtheorem で決めた定理や補題があれば、ここに並びます。'})]));
    $('ins').showModal();
  }
  // ---- 検索と置きかえ
  let hits=[],now=-1;
  function seek(){const q=$('q').value,T=ed.get();hits=[];now=-1;if(q){const a=T.toLowerCase(),b=q.toLowerCase(),low=a.length===T.length;for(let i=(low?a:T).indexOf(low?b:q);i>=0&&hits.length<5000;i=(low?a:T).indexOf(low?b:q,i+q.length))hits.push(i);}count();}
  const count=()=>{$('qn').textContent=!$('q').value?'':hits.length?(now<0?'':now+1+' / ')+hits.length+'か所':'ありません';for(const i of ['qprev','qnext','rone','rall'])$(i).disabled=!hits.length;};
  function step(d){seek();if(!hits.length)return;const s=ed.sel(),L=$('q').value.length;let i;if(d>0){i=hits.findIndex(h=>h>=(s.to-s.from===L&&hits.includes(s.from)?s.from+1:s.from));if(i<0)i=0;}else{i=hits.length-1;while(i>=0&&hits[i]>=s.from)i--;if(i<0)i=hits.length-1;}now=i;ed.select(hits[i],hits[i]+L,false);count();}
  function one(){const s=ed.sel(),L=$('q').value.length,k=s.from;seek();if(hits.includes(k)&&s.to-k===L){const r=$('r').value;ed.replace([{from:k,to:k+L,insert:r}]);ed.select(k+r.length,k+r.length,false);}step(1);}
  function every(){seek();const n=hits.length,L=$('q').value.length,r=$('r').value;if(!n)return;ed.replace(hits.map(h=>({from:h,to:h+L,insert:r})));hits=[];now=-1;count();$('qn').textContent=n+'か所を置きかえました';}
  function find(open){$('find').hidden=!open;if(open){const s=ed.sel(),t=ed.get().slice(s.from,s.to);if(t&&t.length<80&&!t.includes('\n'))$('q').value=t;seek();$('q').focus();$('q').select();}else{hits=[];ed.focus();}}
  // ---- PDFで触った所の文字から、TeXの中の同じ文字を探して、行をもっと正しくする
  const squeeze=s=>{const m=[];let t='';for(let i=0;i<s.length;i++)if(!/[\s]/.test(s[i])){t+=s[i];m.push(i);}return{t,m};};
  /** src の line 行目の近くで、word（触った所のまわりの文字）と at（その中の何文字目か）が合う所。{from,to} か null */
  function refine(src,line,word,at,far=6000){
    const L=src.split('\n');let base=0;for(let i=0;i<line-1&&i<L.length;i++)base+=L[i].length+1;const {t,m}=squeeze(src);if(!t)return null;
    for(const n of [10,7,5,3]){if(word.length<n)continue;const a=Math.max(0,Math.min(word.length-n,at-(n>>1))),w=word.slice(a,a+n);if(!/[ぁ-んァ-ヶ一-龠]/.test(w)&&!(n>6&&/[A-Za-z]{4}/.test(w)))continue;let best=-1,s=far;
      for(let i=t.indexOf(w);i>=0;i=t.indexOf(w,i+1)){const d=Math.abs(m[i]-base);if(d<s){s=d;best=i;}}if(best>=0)return{from:m[best],to:m[best+n-1]+1};}
    return null;}
  /** \end{equation} などに当たったときは、式の中身の行にする */
  function inner(src,line){const L=src.split('\n'),m=(L[line-1]||'').match(/^\s*\\end\{([^{}]+)\}/);if(m&&/^(equation|align|gather|multline|eqnarray|alignat|flalign)\*?$/.test(m[1]))for(let i=line-2;i>=0;i--)if(L[i].includes('\\begin{'+m[1]+'}'))return Math.min(i+2,line);if(/^\s*\\\]/.test(L[line-1]||''))for(let i=line-2;i>=0;i--)if(/\\\[/.test(L[i]))return Math.min(i+2,line);return line;}

  return {image:()=>'',put,refine,inner,thms,find,menu,use(e){ed=e;},setup(files){
    const keep=e=>e.preventDefault(); // 押しても書く欄からカーソルが外れず、キーボードが閉じないように
    $('syms').append(...SYM.map(([n,s])=>{const b=el('button',{textContent:n,onclick:()=>put(s)});b.setAttribute('aria-label',n.replace(/ /g,'')+' を入れる');return b;}));
    for(const b of $('bar2').querySelectorAll('button')){b.addEventListener('pointerdown',keep);b.addEventListener('mousedown',keep);}
    $('undo').onclick=()=>ed.undo();$('redo').onclick=()=>ed.redo();$('insb').onclick=()=>menu(files());$('findb').onclick=()=>find($('find').hidden);
    $('q').oninput=seek;$('q').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();step(e.shiftKey?-1:1);}else if(e.key==='Escape')find(false);};$('r').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();one();}};
    $('qnext').onclick=()=>step(1);$('qprev').onclick=()=>step(-1);$('rone').onclick=one;$('rall').onclick=every;$('qx').onclick=()=>find(false);
  }};
})();
