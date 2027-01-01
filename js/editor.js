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
  const ext=[CM.history(),keymap.of([...CM.historyKeymap,CM.indentWithTab,...CM.defaultKeymap.filter(k=>k.key!=='Mod-Enter')]),EditorView.lineWrapping,wide?CM.lineNumbers():[],CM.highlightActiveLine(),color,hit,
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
    insert(s,c=s.length){const {from,to}=E.sel();v.dispatch({changes:{from,to,insert:s},selection:{anchor:from+c},userEvent:'input',scrollIntoView:true});v.focus();},
    replace(list){v.dispatch({changes:list,userEvent:'input.replace'});},undo(){CM.undo(v);v.focus();},redo(){CM.redo(v);v.focus();},forget(){kept.clear();key=null;},close(){v.destroy();host.replaceChildren();}};
  return E;
};
