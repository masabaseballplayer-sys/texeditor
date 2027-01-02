'use strict';
// 候補の中身：TeXの命令の一覧と、文書の中のラベル・文献・ファイルをさがす所。画面には触らない
self.Words=(()=>{
  // ---- 命令。「‸」の所にカーソルが来る。よく使うものが先
  const CMD=[];
  const add=(kind,s)=>{for(const l of s.trim().split('\n')){const i=l.indexOf('\t'),t=(i<0?l:l.slice(0,i)).trim();CMD.push({name:t.match(/^\\[a-zA-Z@]+\*?/)[0],put:t,note:i<0?'':l.slice(i+1).trim(),kind});}};
  add('形',`
\\begin{‸}	環境
\\end{‸}	環境の終わり
\\section{‸}	節
\\subsection{‸}	小節
\\subsubsection{‸}	小々節
\\section*{‸}	番号なしの節
\\subsection*{‸}	番号なしの小節
\\chapter{‸}	章
\\paragraph{‸}	段落の見出し
\\item	箇条書きの項目
\\label{‸}	目印
\\ref{‸}	番号で参照
\\eqref{‸}	式の番号
\\pageref{‸}	ページで参照
\\cite{‸}	文献を引く
\\textbf{‸}	太字
\\textit{‸}	斜体
\\emph{‸}	強調
\\textrm{‸}	ローマン体
\\texttt{‸}	等幅
\\textsf{‸}	サンセリフ
\\textsc{‸}	小さい大文字
\\underline{‸}	下線
\\footnote{‸}	脚注
\\caption{‸}	図や表の説明
\\centering	中央に寄せる
\\includegraphics[width=0.6\\linewidth]{‸}	画像
\\input{‸}	別のTeXを読む
\\include{‸}	章のTeXを読む
\\usepackage{‸}	パッケージ
\\documentclass{‸}	文書の種類
\\newcommand{‸}{}	命令を作る
\\renewcommand{‸}{}	命令を作り直す
\\newtheorem{‸}{}	定理の環境を作る
\\theoremstyle{‸}	定理の見た目
\\newenvironment{‸}{}{}	環境を作る
\\DeclareMathOperator{‸}{}	作用素の名前を作る
\\numberwithin{equation}{section}	式番号を節ごとに
\\title{‸}	題名
\\author{‸}	著者
\\date{‸}	日付
\\today	今日の日付
\\maketitle	題名を出す
\\tableofcontents	目次
\\appendix	付録
\\bibliography{‸}	文献ファイル
\\bibliographystyle{‸}	文献の形
\\bibitem{‸}	文献の項目
\\thanks{‸}	謝辞や所属
\\newpage	改ページ
\\clearpage	図を出して改ページ
\\noindent	字下げしない
\\hspace{‸}	横の空き
\\vspace{‸}	縦の空き
\\hfill	横いっぱいの空き
\\vfill	縦いっぱいの空き
\\smallskip	小さい空き
\\medskip	中くらいの空き
\\bigskip	大きい空き
\\hline	表の横線
\\cline{‸}	一部の横線
\\multicolumn{‸}{}{}	表の横つなぎ
\\linewidth	行の幅
\\textwidth	本文の幅
\\columnwidth	段の幅
\\url{‸}	URL
\\href{‸}{}	リンク
\\index{‸}	索引に載せる
\\color{‸}	色を変える
\\textcolor{‸}{}	文字の色
\\small	小さい字
\\footnotesize	もっと小さい字
\\large	大きい字
\\Large	もっと大きい字
\\normalsize	ふつうの大きさ
\\bfseries	太字にする
\\itshape	斜体にする
\\setlength{‸}{}	長さを決める
\\setcounter{‸}{}	番号を決める
\\allowdisplaybreaks	式の途中の改ページを許す
\\qedhere	証明の終わりの印をここに
\\pagestyle{‸}	ページの形
\\thispagestyle{‸}	このページの形
\\protect
\\par	段落を変える`);
  add('数',`
\\frac{‸}{}	分数
\\dfrac{‸}{}	大きい分数
\\tfrac{‸}{}	小さい分数
\\sqrt{‸}	根号
\\int	∫ 積分
\\iint	∬
\\iiint	∭
\\oint	∮
\\sum	∑ 和
\\prod	∏ 積
\\lim	極限
\\limsup	上極限
\\liminf	下極限
\\sup	上限
\\inf	下限
\\max	最大
\\min	最小
\\partial	∂
\\nabla	∇
\\Delta	Δ
\\infty	∞
\\left
\\right
\\bigl
\\bigr
\\Bigl
\\Bigr
\\biggl
\\biggr
\\Biggl
\\Biggr
\\middle
\\mathbb{‸}	黒板太字
\\mathbf{‸}	数式の太字
\\mathcal{‸}	花文字
\\mathscr{‸}	筆記体
\\mathfrak{‸}	フラクトゥール
\\mathrm{‸}	立体
\\mathsf{‸}	サンセリフ
\\mathit{‸}	数式の斜体
\\boldsymbol{‸}	記号も太字
\\bm{‸}	太字（bm）
\\operatorname{‸}	作用素の名前
\\text{‸}	数式の中の文字
\\overline{‸}	上線
\\widetilde{‸}	広い波
\\widehat{‸}	広い山
\\tilde{‸}	波
\\hat{‸}	山
\\bar{‸}	短い上線
\\vec{‸}	矢印
\\dot{‸}	上の点
\\ddot{‸}	上の点2つ
\\overbrace{‸}	上の波かっこ
\\underbrace{‸}	下の波かっこ
\\overset{‸}{}	上に重ねる
\\underset{‸}{}	下に重ねる
\\stackrel{‸}{}	上に重ねる
\\substack{‸}	添え字を何行も
\\binom{‸}{}	二項係数
\\tag{‸}	式の番号を決める
\\notag	番号を付けない
\\nonumber	番号を付けない
\\quad	空き
\\qquad	広い空き
\\displaystyle	大きい形
\\textstyle
\\scriptstyle
\\limits
\\nolimits
\\phantom{‸}	見えない字
\\xrightarrow{‸}	字を載せた矢印
\\xleftarrow{‸}
\\intertext{‸}	式の間の文章`);
  const sym=s=>{const a=s.trim().split(/\s+/);for(let i=0;i<a.length;i+=2)CMD.push({name:'\\'+a[i],put:'\\'+a[i],note:a[i+1],kind:'記'});};
  sym(`alpha α beta β gamma γ delta δ epsilon ϵ varepsilon ε zeta ζ eta η theta θ vartheta ϑ iota ι kappa κ lambda λ mu μ nu ν xi ξ pi π varpi ϖ rho ρ varrho ϱ sigma σ varsigma ς tau τ upsilon υ phi ϕ varphi φ chi χ psi ψ omega ω
 Gamma Γ Theta Θ Lambda Λ Xi Ξ Pi Π Sigma Σ Upsilon Υ Phi Φ Psi Ψ Omega Ω
 leq ≤ geq ≥ le ≤ ge ≥ neq ≠ ne ≠ leqslant ⩽ geqslant ⩾ leqq ≦ geqq ≧ ll ≪ gg ≫ lesssim ≲ gtrsim ≳ prec ≺ succ ≻ preceq ⪯ succeq ⪰ equiv ≡ sim ∼ simeq ≃ approx ≈ cong ≅ propto ∝ asymp ≍ doteq ≐ coloneqq ≔
 in ∈ notin ∉ ni ∋ subset ⊂ supset ⊃ subseteq ⊆ supseteq ⊇ subsetneq ⊊ cap ∩ cup ∪ bigcap ⋂ bigcup ⋃ setminus ∖ emptyset ∅ varnothing ∅ forall ∀ exists ∃ nexists ∄ neg ¬ land ∧ lor ∨ wedge ∧ vee ∨
 to → rightarrow → leftarrow ← leftrightarrow ↔ Rightarrow ⇒ Leftarrow ⇐ Leftrightarrow ⇔ longrightarrow ⟶ longleftarrow ⟵ Longrightarrow ⟹ Longleftrightarrow ⟺ iff ⟺ implies ⟹ mapsto ↦ longmapsto ⟼ hookrightarrow ↪ rightharpoonup ⇀ overset weak uparrow ↑ downarrow ↓ nearrow ↗ searrow ↘ leadsto ⇝ twoheadrightarrow ↠
 cdot · cdots ⋯ ldots … dots … vdots ⋮ ddots ⋱ times × div ÷ pm ± mp ∓ ast ∗ star ⋆ circ ∘ bullet ∙ oplus ⊕ otimes ⊗ bigoplus ⨁ bigotimes ⨂ perp ⊥ parallel ∥ mid ∣ nmid ∤ angle ∠ triangle △ square □ Box □ blacksquare ■ dagger † prime ′ hbar ℏ ell ℓ Re ℜ Im ℑ aleph ℵ wp ℘ because ∵ therefore ∴ langle ⟨ rangle ⟩ lfloor ⌊ rfloor ⌋ lceil ⌈ rceil ⌉ lVert ‖ rVert ‖ lvert | rvert | Vert ‖ vert | checkmark ✓
 sin 正弦 cos 余弦 tan 正接 cot 余接 sec 正割 csc 余割 arcsin 逆正弦 arccos 逆余弦 arctan 逆正接 sinh 双曲線 cosh 双曲線 tanh 双曲線 exp 指数 log 対数 ln 自然対数 det 行列式 dim 次元 ker 核 deg 次数 gcd 最大公約数 arg 偏角 Pr 確率`.replace(' overset weak',''));
  // 同じ頭の文字なら、これらが先（並んでいる順）。ほかは短い順
  const TOP=new Map('frac alpha beta gamma delta varepsilon lambda mu nu sigma tau phi varphi psi omega theta rho eta xi zeta kappa chi Omega Delta Phi Gamma int partial nabla infty sum sup inf lim max min to le ge leq geq in subset cap cup cdot cdots ldots times left right mathbb mathcal mathrm begin end section subsection item label ref eqref cite textbf text emph sqrt overline widetilde quad qquad rightarrow Rightarrow hookrightarrow forall exists log exp caption centering includegraphics input usepackage newcommand newtheorem footnote'.split(' ').map((x,i)=>['\\'+x,i]));
  const byName=new Map();for(const c of CMD)if(!byName.has(c.name))byName.set(c.name,c);
  // ---- 環境。[名前, \begin{名前} のすぐ後ろ, 中身]
  const ENV=[['equation'],['align'],['align*'],['equation*'],['gather'],['gather*'],['multline'],['multline*'],['split'],['aligned'],['cases'],['pmatrix'],['bmatrix'],['vmatrix'],['matrix'],['array','{‸}'],['itemize','','\\item ‸'],['enumerate','','\\item ‸'],['description','','\\item[‸] '],['figure','[htbp]','\\centering\n\\includegraphics[width=0.6\\linewidth]{‸}\n\\caption{}\\label{fig:}'],['table','[htbp]','\\centering\n\\caption{‸}\\label{tab:}\n'],['tabular','{‸}'],['proof'],['center'],['flushleft'],['flushright'],['quote'],['abstract'],['thebibliography','{99}','\\bibitem{‸} '],['verbatim'],['minipage','{‸\\linewidth}'],['document'],['subequations'],['alignat','{‸}'],['eqnarray'],['frame','{‸}'],['block','{‸}'],['columns'],['column','{‸\\linewidth}'],['tikzpicture'],['tcolorbox'],['theorem'],['lemma'],['proposition'],['corollary'],['definition'],['remark'],['example']];
  const THM=new Set(['theorem','lemma','proposition','corollary','definition','remark','example']); // 文書の中で作ってあるときだけ出す
  const LISTS=new Set(['itemize','enumerate']);
  const PKG='amsmath amssymb amsthm graphicx color xcolor hyperref pxjahyper bm mathtools ascmac fancybox geometry enumerate enumitem tikz pgfplots tcolorbox booktabs multirow multicol longtable tabularx array float caption subcaption wrapfig url cite natbib cleveref autonum mathrsfs amsfonts physics siunitx otf comment ulem setspace fancyhdr titlesec appendix lastpage listings algorithm algorithmic pdfpages makeidx showkeys here textcomp fontenc inputenc lmodern mathptmx okumacro plext subfiles tikz-cd braket cancel empheq esint stmaryrd dcolumn rotating lscape framed mdframed'.split(' ');
  const CLS='jsarticle jsbook jsreport jlreq article amsart report book beamer standalone bxjsarticle ltjsarticle'.split(' ').filter(c=>c!=='ltjsarticle');
  const BST='plain abbrv alpha unsrt jplain jabbrv jalpha junsrt amsplain amsalpha siam'.split(' ');
  // ---- 文書の中をさがす。同じ中身のファイルは、もう一度は読まない
  const cache=new Map(),bare=s=>s.replace(/(^|[^\\])%.*/g,'$1'),tidy=s=>s.replace(/\\[a-zA-Z]+\s*|[{}$\\~]/g,' ').replace(/\s+/g,' ').trim();
  function scan(path,text){
    const c=cache.get(path);if(c&&c.text===text)return c;const o={text,at:Date.now(),labels:[],cites:[],cmds:new Map(),defs:new Map(),envs:new Map()};cache.set(path,o);if(cache.size>200)cache.delete(cache.keys().next().value);
    if(/\.bib$/i.test(path)){for(const m of text.matchAll(/@(\w+)\s*[{(]\s*([^,\s{}]+)\s*,([^@]*)/g)){if(/^(string|comment|preamble)$/i.test(m[1]))continue;const f=k=>{const r=m[3].match(new RegExp('(?:^|[,\\s])'+k+'\\s*=\\s*(?:\\{((?:[^{}]|\\{(?:[^{}]|\\{[^{}]*\\})*\\})*)\\}|"([^"]*)"|(\\w+))','i'));return r?tidy(r[1]||r[2]||r[3]||''):'';};
      const au=f('author').split(/\s+and\s+/).map(a=>a.includes(',')?a.split(',')[0]:a.split(' ').pop()).filter(Boolean);o.cites.push([m[2],[au.length>2?au[0]+'ら':au.join('・'),f('year'),f('title')].filter(Boolean).join(' ')]);}return o;}
    const s=bare(text);
    for(const m of s.matchAll(/\\(label|bibitem|(?:re)?newcommand|providecommand|DeclareMathOperator|DeclarePairedDelimiter|newtheorem|(?:re)?newenvironment|def|section|subsection|subsubsection|chapter|begin|caption)\*?\s*(?:\[[^\]]*\]\s*)?(?:\{([^{}]*)|(\\[a-zA-Z@]+))/g)){
      const k=m[1],v=(m[2]||m[3]||'').trim();if(!v)continue;
      if(k==='label')o.labels.push([v,o.near||'']);else if(k==='bibitem')o.cites.push([v,tidy(s.slice(m.index+m[0].length+1,m.index+m[0].length+90).split('\\bibitem')[0]).slice(0,60)]);
      else if(/newcommand|providecommand|Declare|^def$/.test(k)){if(/^\\[a-zA-Z@]+$/.test(v)){const r=s.slice(m.index+m[0].length,m.index+m[0].length+12).match(/^\}?\s*\[(\d)\]/);o.defs.set(v,r?+r[1]:0);}}
      else if(k==='newtheorem'||/newenvironment/.test(k)){const r=s.slice(m.index+m[0].length,m.index+m[0].length+60).match(/^\}\s*(?:\[[^\]]*\]\s*)?\{([^{}]*)\}/);o.envs.set(v,k==='newtheorem'&&r?tidy(r[1]):'');}
      else if(k==='begin'){if(v!=='document'){o.near=v;if(!o.envs.has(v)&&!THM.has(v))o.envs.set(v,'');}}
      else o.near=(k==='caption'?'':'節 ')+tidy(v).slice(0,30);}
    delete o.near;for(const m of s.matchAll(/\\[a-zA-Z@]{2,}\*?/g))o.cmds.set(m[0],(o.cmds.get(m[0])||0)+1);
    return o;
  }
  const JA={equation:'式',align:'式',gather:'式',multline:'式',eqnarray:'式',figure:'図',table:'表',itemize:'箇条書き',enumerate:'箇条書き'};
  const gatherAll=(files,cur,text)=>{const out=[];for(const [p,v] of files)if(typeof v==='string'&&/\.(tex|ltx|sty|cls|bib|bbl|txt|tikz)$/i.test(p)&&v.length<3e6){if(p!==cur)out.push([p,scan(p,v)]);}
    if(cur&&files.has(cur)){const c=cache.get(cur);out.unshift([cur,c&&text.length>2e5&&Date.now()-c.at<2000?c:scan(cur,text)]);}return out;}; // とても長いファイルは、読み直しを2秒に1回まで
  const keyed=(L,q)=>{const a=q.toLowerCase(),h=L.filter(x=>x.label.toLowerCase().startsWith(a)).sort((x,y)=>(y.label===q)-(x.label===q)),r=L.filter(x=>!h.includes(x)&&(x.label+' '+(x.detail||'')).toLowerCase().includes(a));return h.concat(r).slice(0,60);};
  /** いま書いている行の、カーソルより前（head）から、何の候補を出すかを決める。返すのは {len:置きかえる文字数, kind, list} か null */
  function look(head,files,cur,text,pos,explicit){
    if(/(^|[^\\])(\\\\)*%/.test(head))return null;let m;const all=()=>gatherAll(files,cur,text),names=re=>[...files.keys()].filter(p=>re.test(p));
    const last=s=>s.slice(s.lastIndexOf(',')+1).replace(/^\s+/,'');
    if(m=head.match(/\\([a-zA-Z]*)\*?\s*((?:\[[^\]]*\]\s*)*)\{([^{}]*)$/)){
      const c=m[1],q=m[3];let list=null,kind='key',k=q;
      if(/ref$/i.test(c)&&c!=='href'){k=last(q);list=all().flatMap(([p,o])=>o.labels.map(([l,n])=>{const e=n.replace(/\*$/,'');let nm=JA[e];if(nm===undefined){nm=n;for(const [,x] of all())if(x.envs.get(e))nm=x.envs.get(e);}return{label:l,detail:[nm,p===cur?'':p].filter(Boolean).join('　')};}));}
      else if(/cite/i.test(c)){k=last(q);kind='cite';list=all().flatMap(([,o])=>o.cites.map(([l,n])=>({label:l,detail:n})));}
      else if(c==='begin'){kind='begin';const E=new Map();for(const [,o] of all())for(const [e,n] of o.envs)E.set(e,n||E.get(e)||'');for(const [e] of ENV)if(!E.has(e)&&!THM.has(e))E.set(e,'');if(!E.get(q)&&!ENV.some(x=>x[0]===q)&&text.split('\\begin{'+q+'}').length<3&&![...all()].some(([p,o])=>p!==cur&&o.envs.has(q)))E.delete(q);const at=e=>{const i=ENV.findIndex(x=>x[0]===e);return i<0?-1:i;};list=[...E].map(([e,n])=>({label:e,detail:n,i:at(e)})).sort((a,b)=>a.i-b.i);}
      else if(c==='end'){kind='end';const e=openEnv(text,pos);list=e?[{label:e,detail:''}]:[];}
      else if(c==='includegraphics'){kind='file';list=names(/\.(png|jpe?g|pdf)$/i).map(p=>({label:p,detail:'画像'}));}
      else if(/^(input|include|subfile|subfileinclude)$/.test(c)){kind='file';list=names(/\.(tex|ltx|tikz)$/i).filter(p=>p!==cur).map(p=>({label:p.replace(/\.tex$/i,''),detail:p}));}
      else if(/^(no)?bibliography$/.test(c)){k=last(q);kind='file';list=names(/\.bib$/i).map(p=>({label:p.replace(/\.bib$/i,''),detail:p}));}
      else if(c==='bibliographystyle')list=BST.map(x=>({label:x}));
      else if(c==='usepackage'||c==='RequirePackage'){k=last(q);kind='cite';list=names(/\.sty$/i).map(p=>({label:p.replace(/\.sty$/i,''),detail:'この文書'})).concat(PKG.map(x=>({label:x})));}
      else if(c==='documentclass')list=names(/\.cls$/i).map(p=>({label:p.replace(/\.cls$/i,''),detail:'この文書'})).concat(CLS.map(x=>({label:x})));
      if(list){const seen=new Set();list=keyed(list.filter(x=>!seen.has(x.label)&&seen.add(x.label)),k);return list.length?{len:k.length,kind,list}:null;}
    }
    if((m=head.match(/(\\+)([a-zA-Z@]*\*?)$/))&&m[1].length%2&&(m[2]||explicit)){
      const q='\\'+m[2],low=q.toLowerCase(),n=new Map(),defs=new Map();for(const [,o] of all()){for(const [c,k] of o.cmds)n.set(c,(n.get(c)||0)+k);for(const [c,k] of o.defs)defs.set(c,k);}
      n.set(q,(n.get(q)||1)-1); // いま打っている途中のものは数えない
      const L=CMD.map(c=>({label:c.name,show:c.put.replace('‸',''),put:c.put,detail:c.note,i:0}));
      for(const [c,k] of n)if(k>0&&!byName.has(c))L.push({label:c,show:c+'{}'.repeat(defs.get(c)||0),put:c+(defs.get(c)?'{‸}'+'{}'.repeat(defs.get(c)-1):''),detail:'この文書',i:defs.has(c)?-1:0});
      const hit=L.filter(c=>c.label.toLowerCase().startsWith(low));
      const score=c=>(c.label===q?0:c.label.startsWith(q)?1:2)*1e6-Math.min(50,n.get(c.label)||0)*40+(c.i<0?-500:TOP.has(c.label)?TOP.get(c.label):1000+c.label.length*10);
      const list=hit.sort((a,b)=>score(a)-score(b)).slice(0,60);return list.length?{len:q.length,kind:'cmd',list}:null;
    }
    return null;
  }
  /** pos より前で、まだ閉じていない、いちばん内側の環境 */
  function openEnv(text,pos){const st=[];for(const m of bare(text.slice(0,pos)).matchAll(/\\(begin|end)\{([^{}]+)\}/g))if(m[1]==='begin')st.push(m[2]);else{const i=st.lastIndexOf(m[2]);if(i>=0)st.length=i;}return st.pop()||'';}
  /** 引数のない、打ち終わった命令か */
  const known=(name,files,cur,text)=>byName.has(name)?!byName.get(name).put.includes('‸'):gatherAll(files,cur,text).some(([,o])=>o.defs.get(name)===0);
  /** \begin{e} の後ろに入れるもの。indent は行の頭の空き */
  function body(e,indent=''){const t=ENV.find(x=>x[0]===e)||[e],arg=t[1]||'',b=t[2]===undefined?(arg.includes('‸')?'':'‸'):t[2];return arg+'\n'+b.split('\n').map(l=>indent+l).join('\n')+'\n'+indent+'\\end{'+e+'}';}
  /** カーソルの前が、数式（$…$、$$…$$）の中か。空の行より前は見ない */
  function inMath(before){const i=before.lastIndexOf('\n\n'),s=bare(i<0?before:before.slice(i));let on='';for(let k=0;k<s.length;k++){if(s[k]==='\\'){k++;continue;}if(s[k]!=='$')continue;if(on==='$')on='';else if(s[k+1]==='$'){k++;on=on==='$$'?'':'$$';}else if(on==='$$')return true;else on='$';}return!!on;}
  return {look,known,openEnv,body,inMath,CMD,PKG,CLS,BST,LISTS};
})();
