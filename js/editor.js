'use strict';
// 文章を書く欄。画面のほかの部分は、ここの決まった口（get・set・line・insert・replace…）だけを使う。
// ふつうは色分けつき（lib/cm.js＝CodeMirror）。うまく動かない端末のために、ただの欄（plain）でも同じことができる
self.makeEditor=(host,onchange,o={})=>{
  const LABEL='TeXの文章',yen=s=>s==='¥'?'\\':s; // 日本語キーボードの ¥ は、TeXの \ にする
  if(o.plain||!self.CM){
    const t=document.createElement('textarea');t.id='src';t.spellcheck=false;t.setAttribute('autocapitalize','off');t.setAttribute('autocorrect','off');t.setAttribute('aria-label',LABEL);host.replaceChildren(t);t.oninput=onchange;
    t.addEventListener('beforeinput',e=>{if(e.data==='¥'&&!e.isComposing){e.preventDefault();E.insert('\\');}});
    const put=(a,b,s)=>{t.focus();t.setSelectionRange(a,b);let ok=false;try{ok=document.execCommand('insertText',false,s);}catch(e){}if(!ok||t.value.slice(a,a+s.length)!==s){t.setRangeText(s,a,b,'end');}onchange();};
    const E={plain:true,get:()=>t.value,set:s=>{t.value=s;t.scrollTop=0;},focus:()=>t.focus(),sel:()=>({from:t.selectionStart,to:t.selectionEnd}),select(a,b,f){if(f!==false)t.focus();t.setSelectionRange(a,b);const n=t.value.slice(0,a).split('\n').length;t.scrollTop=Math.max(0,(n-6)*parseFloat(getComputedStyle(t).lineHeight));},
      line(n,f){const L=t.value.split('\n');let a=0;for(let i=0;i<n-1&&i<L.length;i++)a+=L[i].length+1;E.select(a,a+(L[n-1]||'').length,f);},
      at:()=>t.value.slice(0,t.selectionStart).split('\n').length,insert(s,c=s.length){const {from,to}=E.sel();put(from,to,s);t.setSelectionRange(from+c,from+c);},
      replace(list){let s=t.value;for(const r of list.slice().reverse())s=s.slice(0,r.from)+r.insert+s.slice(r.to);put(0,t.value.length,s);},undo(){t.focus();document.execCommand('undo');},redo(){t.focus();document.execCommand('redo');},close(){host.replaceChildren();}};
    return E;
  }
  const {EditorState,EditorView,ViewPlugin,Decoration,keymap,StateEffect,StateField}=CM;
  const help=o.help?assist(o.help):null; // 候補と、閉じるかっこ
  // 色分け。見えている行だけを、1行ずつ見て色をつける（長い文書でも重くならないように）
  const C={};for(const k of ['cmd','env','com','math','br','ref'])C[k]=Decoration.mark({class:'t-'+k});
  const RE=/(%.*$)|(\\(?:begin|end)\s*)(\{[^{}\s]*\}?)|(\\(?:label|ref|eqref|pageref|cite|input|include|includegraphics)\*?)|(\\(?:[a-zA-Z@]+\*?|[^a-zA-Z@]|$))|(\$\$?)|([{}])/g;
  function paint(v){const B=[];for(const {from,to} of v.visibleRanges){let p=from;while(p<=to){const l=v.state.doc.lineAt(p),s=l.text.length>4000?l.text.slice(0,4000):l.text;RE.lastIndex=0;let m,open=-1;
      while((m=RE.exec(s))){const a=l.from+m.index,e=a+m[0].length;if(m[0]===''){RE.lastIndex++;continue;}
        if(m[1]!==undefined)B.push(C.com.range(a,e));else if(m[2]!==undefined){B.push(C.cmd.range(a,a+m[2].length));B.push(C.env.range(a+m[2].length,e));}
        else if(m[4]!==undefined)B.push(C.ref.range(a,e));else if(m[5]!==undefined)B.push(C.cmd.range(a,e));else if(m[6]!==undefined){if(open<0)open=a;else{B.push(C.math.range(open,e));open=-1;}}else B.push(C.br.range(a,e));}
      p=l.to+1;}}
    return Decoration.set(B,true);}
  const color=ViewPlugin.fromClass(class{constructor(v){this.d=paint(v);}update(u){
      if(u.view.composing){if(u.docChanged)this.d=this.d.map(u.changes);this.late=true;} // 変換の途中は塗り直さない（日本語入力を邪魔しないため）
      else if(u.docChanged||u.viewportChanged||this.late){this.d=paint(u.view);this.late=false;}}},{decorations:p=>p.d,eventHandlers:{compositionend(e,v){setTimeout(()=>v.dispatch({}),0);}}});
  const flash=StateEffect.define(),hit=StateField.define({create:()=>Decoration.none,update(d,t){d=d.map(t.changes);for(const e of t.effects)if(e.is(flash))d=e.value<0?Decoration.none:Decoration.set([Decoration.line({class:'t-hit'}).range(e.value)]);return d;},provide:f=>EditorView.decorations.from(f)});
  const wide=self.matchMedia&&matchMedia('(min-width:701px)').matches;
  const ext=[help?help.ext:[],CM.history(),keymap.of([...CM.historyKeymap,CM.indentWithTab,...CM.defaultKeymap.filter(k=>k.key!=='Mod-Enter')]),EditorView.lineWrapping,wide?CM.lineNumbers():[],CM.highlightActiveLine(),color,hit,
    EditorView.contentAttributes.of({spellcheck:'false',autocapitalize:'off',autocorrect:'off','aria-label':LABEL}),
    EditorView.inputHandler.of((v,a,b,s)=>{if(s!=='¥'||v.composing)return false;v.dispatch(v.state.replaceSelection('\\'),{userEvent:'input.type',scrollIntoView:true});return true;}),
    EditorView.updateListener.of(u=>{if(u.docChanged&&!u.transactions.some(t=>t.annotation(CM.Transaction.userEvent)==='set'))onchange();})];
  const make=s=>EditorState.create({doc:s,extensions:ext});
  const v=new EditorView({state:make(''),parent:host}),kept=new Map();let key=null,timer=0;
  const show=(a,b,f)=>{clearTimeout(timer);if(f!==false)v.focus();v.dispatch({selection:{anchor:a,head:b},effects:[EditorView.scrollIntoView(a,{y:'center'}),flash.of(v.state.doc.lineAt(a).from)]});timer=setTimeout(()=>v.dispatch({effects:flash.of(-1)}),2500);};
  const E={view:v,get:()=>v.state.doc.toString(),
    /** k は文書とファイルの目印。同じものに戻ったときは、取り消しの控えと場所も戻す */
    set(s,k){if(key!==null)kept.set(key,{st:v.state,top:v.scrollDOM.scrollTop});key=k===undefined?null:k;const o=kept.get(key);if(kept.size>12)kept.delete(kept.keys().next().value);
      if(o&&o.st.doc.toString()===s){v.setState(o.st);const t=o.top;v.requestMeasure({read(){},write(){v.scrollDOM.scrollTop=t;}});}else{v.setState(make(s));v.scrollDOM.scrollTop=0;}},
    focus:()=>v.focus(),sel:()=>({from:v.state.selection.main.from,to:v.state.selection.main.to}),select:show,
    line(n,f){const l=v.state.doc.line(Math.max(1,Math.min(n,v.state.doc.lines)));show(l.from,l.to,f);},at:()=>v.state.doc.lineAt(v.state.selection.main.head).number,
    insert(s,c=s.length){const {from,to}=E.sel();v.dispatch({changes:{from,to,insert:s},selection:{anchor:from+c},userEvent:'input',scrollIntoView:true,effects:help?help.holes(s.slice(c),from+c):[]});v.focus();},
    replace(list){v.dispatch({changes:list,userEvent:'input.replace'});},undo(){CM.undo(v);v.focus();},redo(){CM.redo(v);v.focus();},forget(){kept.clear();key=null;},close(){v.destroy();host.replaceChildren();}};
  return E;
};

// ---- 候補を出す所と、閉じるかっこを出す所。help.files()＝いまの文書のファイル、help.open()＝開いているファイルの名前
self.assist=help=>{
  const {EditorView,StateEffect,StateField,keymap}=CM,put=StateEffect.define(),IN={userEvent:'input.type',scrollIntoView:true};
  // 自動で出した「閉じる側」の控え。s＝残りの文字、a＝その始まり、o＝カーソルが入った所。同じ字を自分で打ったら、足さずに通りすぎる
  const holes=StateField.define({create:()=>[],update(L,t){
    if(t.docChanged)L=L.map(h=>({s:h.s,o:t.changes.mapPos(h.o,-1),a:t.changes.mapPos(h.a,1)}));
    for(const e of t.effects)if(e.is(put))L=e.value.keep?L.concat(e.value.add):e.value.add;
    if(!L.length)return L;const p=t.state.selection.main.head,d=t.state.doc;
    return L.filter(h=>p>=h.o&&p<=h.a+h.s.length&&h.a+h.s.length<=d.length&&d.sliceString(h.a,h.a+h.s.length)===h.s);}});
  const set=(add,keep=true)=>put.of({add,keep});
  /** カーソルの後ろに入れた文字から、閉じる側を拾う（「}{}」なら、}{ と } の2つ） */
  const after=(tail,pos)=>{const L=[];let a=pos;const m=tail.match(/^(?:[}\])][{[]?)+|^\$+|^\\(?:right\\?)?[\])}]/);if(!m)return L;for(const s of m[0][0]==='$'||m[0][0]==='\\'?[m[0]]:m[0].match(/[}\])][{[]?/g)){L.push({s,o:pos,a});a+=s.length;}return L;};
  const odd=s=>(s.match(/\\*$/)[0].length)%2===1,PAIR={'(':')','[':']','{':'}','$':'$'};
  const near=(st,p)=>st.doc.sliceString(Math.max(0,p-6000),p),lineTo=(st,p)=>{const l=st.doc.lineAt(p);return l.text.slice(0,p-l.from);};
  function typed(v,a,b,c){
    if(c==='¥')c='\\';if(v.compositionStarted||v.composing||v.state.readOnly||c.length!==1||v.state.selection.ranges.length>1)return false;
    const st=v.state,S=st.selection.main;if(a!==S.from||b!==S.to)return false;const L=st.field(holes),head=lineTo(st,a);
    if(!S.empty){ // 選んでいる文字を囲む
      if(!PAIR[c]||odd(head))return false;const t=st.sliceDoc(a,b);v.dispatch({...IN,changes:{from:a,to:b,insert:c+t+PAIR[c]},selection:{anchor:a+1,head:a+1+t.length}});return true;}
    const h=L.find(h=>h.a===a),rest=L.filter(x=>x!==h);
    if(h&&h.s[0]===c&&!(c==='$'&&h.o===a&&h.s==='$'&&st.sliceDoc(a-1,a)==='$'&&st.sliceDoc(a-2,a-1)!=='$'&&!Words.inMath(near(st,a-1)))){ // 出してある閉じる側を通りすぎる
      v.dispatch({selection:{anchor:a+1},scrollIntoView:true,userEvent:'select',effects:set(rest.concat(h.s.length>1?[{s:h.s.slice(1),o:h.o,a:a+1}]:[]),false)});return true;}
    if(/(^|[^\\])(\\\\)*%/.test(head))return false; // 説明文（%）の中では働かない
    if(h&&(c===')'&&h.s===']'||c===']'&&h.s===')')&&!odd(head)){v.dispatch({...IN,changes:{from:a,to:a+1,insert:c},selection:{anchor:a+1},effects:set(rest,false)});return true;} // [0,1) のような区間
    if(!PAIR[c])return false;
    if(!h&&/^(?:[A-Za-z0-9({\[$]|\\[A-Za-z({\[])/.test(st.sliceDoc(a,a+2)))return false; // すぐ後ろに続きがあるときは、足さない
    let close=PAIR[c];const esc=odd(head);
    if(c==='$'){if(esc||!(h&&h.s==='$'&&h.o===a)&&Words.inMath(near(st,a)))return false;}
    else if(esc)close='\\'+close;
    const big=head.match(/\\(left|[bB]igg?l)(\\?)$/);if(big&&!(big[2]&&c!=='{')&&!(!big[2]&&c==='{'))close=(big[1]==='left'?'\\right':'\\'+big[1].slice(0,-1)+'r')+(big[2]?'\\':'')+PAIR[c];
    v.dispatch({...IN,changes:{from:a,insert:c+close},selection:{anchor:a+1},effects:set([{s:close,o:a+1,a:a+1}])});return true;
  }
  /** 中が空の組で Backspace：両方消す */
  function back(v){const st=v.state,S=st.selection.main;if(!S.empty||!S.head)return false;const p=S.head,h=st.field(holes).find(h=>h.a===p&&h.o===p);if(!h||!/^(?:[)\]}$]|\\(?:right|[bB]igg?r)?\\?[)\]}])$/.test(h.s)||!PAIR[st.sliceDoc(p-1,p)])return false;
    v.dispatch({changes:{from:p-1,to:p+h.s.length},userEvent:'delete.backward',scrollIntoView:true});return true;}
  /** Tab：次のかっこの中か、かっこの外へ */
  function hop(v){const p=v.state.selection.main.head,L=v.state.field(holes).filter(h=>h.a>=p).sort((a,b)=>a.a-b.a);if(!v.state.selection.main.empty||!L.length)return false;const h=L[0];v.dispatch({selection:{anchor:h.a+h.s.length},scrollIntoView:true,userEvent:'select',effects:set(L.slice(1).map((x,i)=>i?x:{...x,o:h.a+h.s.length}),false)});return true;}
  const count=(s,x)=>s.split(x).length-1,spaces=s=>s.match(/^\s*/)[0];
  /** Enter：\[ と \] の間は3行に開く。閉じていない \begin{…} の行の終わりなら、\end{…} も出す */
  function enter(v){const st=v.state,S=st.selection.main;if(!S.empty||v.composing||v.compositionStarted)return false;const p=S.head,l=st.doc.lineAt(p),head=l.text.slice(0,p-l.from),ind=spaces(l.text);if(/(^|[^\\])(\\\\)*%/.test(head))return false;
    const h=st.field(holes).find(h=>h.a===p&&h.o===p&&h.s==='\\]');if(h){v.dispatch({...IN,userEvent:'input',changes:{from:p,insert:'\n'+ind+'\n'+ind},selection:{anchor:p+1+ind.length}});return true;}
    const m=head.match(/\\begin\{([^{}]+)\}(?:\[[^\]]*\]|\{[^{}]*\})*\s*$/);if(!m||p!==l.to)return false;const T=st.doc.toString().replace(/(^|[^\\])%.*/g,'$1');if(count(T,'\\begin{'+m[1]+'}')<=count(T,'\\end{'+m[1]+'}'))return false;
    const it=Words.LISTS.has(m[1])?'\\item ':'';v.dispatch({userEvent:'input',scrollIntoView:true,changes:{from:p,insert:'\n'+ind+it+'\n'+ind+'\\end{'+m[1]+'}'},selection:{anchor:p+1+ind.length+it.length}});return true;}

  // ---- 候補
  const info=(st,pos,ex)=>Words.look(lineTo(st,pos),help.files(),help.open(),st.doc.toString(),pos,ex);
  function accept(kind){return(v,c,from,to)=>{
    const st=v.state,x=c.item,L=st.field(holes),nx=st.sliceDoc(to,to+1),ev={annotations:CM.pickedCompletion.of(c),userEvent:'input.complete',scrollIntoView:true};let t,at,again=false,end=to,add=[];
    if(kind==='cmd'){t=x.put;const i=t.indexOf('‸');if(i<0)at=t.length;else if(nx==='{'||nx==='['){t=x.label;at=t.length;}else{t=t.replace('‸','');at=i;add=after(t.slice(i),from+i);again=/^\\(begin|end|[a-zA-Z]*ref|cite|input|include|includegraphics|usepackage|documentclass|bibliography|bibliographystyle)\b/.test(x.label);}
      if(i<0&&/^[A-Za-z]/.test(nx)){t+=' ';at++;}}
    else{t=x.label;at=t.length;const own=nx==='}';
      if(kind==='begin'){const l=st.doc.lineAt(to),rest=l.text.slice(to-l.from),mine=!own||L.some(h=>h.a===to&&h.s[0]==='}');if(mine&&/^\}?\s*$/.test(rest)){const b=Words.body(t,spaces(l.text)),i=b.indexOf('‸');t+='}'+b.replace('‸','');at=x.label.length+1+i;if(own)end=to+1;add=after(t.slice(at),from+at);}else if(own)at++;else{t+='}';at++;}}
      else if(kind!=='cite'){if(own)at++;else{t+='}';at++;}}}
    v.dispatch({...ev,changes:{from,to:end,insert:t},selection:{anchor:from+at},effects:set(add)});if(again)setTimeout(()=>CM.startCompletion(v),0);};}
  const source=c=>{const r=info(c.state,c.pos,c.explicit);if(!r)return null;const from=c.pos-r.len,ap=accept(r.kind);
    return{from,filter:false,getMatch:x=>x.item.label.toLowerCase().startsWith(c.state.sliceDoc(from,c.pos).toLowerCase())?[0,c.pos-from]:[],options:r.list.map(x=>({label:x.label,displayLabel:x.show||x.label,detail:x.detail||'',apply:ap,item:x}))};};
  /** 打ち終わった命令（\to など）の後ろの Enter は、候補ではなく改行にする */
  const whole=v=>{const p=v.state.selection.main.head,m=lineTo(v.state,p).match(/(\\+)([a-zA-Z@]+\*?)$/);return!!m&&m[1].length%2===1&&Words.known('\\'+m[2],help.files(),help.open(),v.state.doc.toString());};
  const shown=v=>CM.completionStatus(v.state)==='active';
  const ext=[holes,EditorView.inputHandler.of(typed),
    CM.autocompletion({override:[source],icons:false,defaultKeymap:false,maxRenderedOptions:60,activateOnTypingDelay:60}),
    CM.tooltips({tooltipSpace:v=>{const r=v.dom.getBoundingClientRect(),vv=self.visualViewport,b=vv?vv.offsetTop+vv.height:innerHeight;return{top:Math.max(0,r.top),bottom:Math.min(innerHeight,b),left:Math.max(0,r.left),right:Math.min(innerWidth,Math.max(r.right,r.left+300))};}}),
    CM.Prec.highest(keymap.of([
      {key:'ArrowDown',run:CM.moveCompletionSelection(true)},{key:'ArrowUp',run:CM.moveCompletionSelection(false)},{key:'Escape',run:CM.closeCompletion},{key:'Ctrl-Space',run:CM.startCompletion},
      {key:'Tab',run:v=>shown(v)&&CM.acceptCompletion(v)||hop(v)},
      {key:'Enter',run:v=>{if(shown(v)){if(!whole(v)&&CM.acceptCompletion(v))return true;CM.closeCompletion(v);}return enter(v);}},
      {key:'Backspace',run:back}]))];
  return{ext,holes:(tail,pos)=>{const L=after(tail,pos);return L.length?[set(L)]:[];}};
};
