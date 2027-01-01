// 公開版だけの部分：端末に取りこんで、圏外でも開けるようにする
'use strict';
window.WEB=true;
window.WEBREADY=(async()=>{
  const $=i=>document.getElementById(i),net=t=>{$('net').textContent=t;},sw=navigator.serviceWorker,ROOT=new URL('./',document.baseURI).href;
  if(navigator.standalone===false) $('home').hidden=false;
  if(!sw||!self.caches) return net('このブラウザでは圏外で使えません');
  let why='';sw.addEventListener('message',e=>{if(e.data&&e.data.why)why=e.data.why;});sw.startMessages&&sw.startMessages();
  const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
  const ask=(w,q,ms)=>new Promise(r=>{const c=new MessageChannel(),t=setTimeout(r,ms,null);c.port1.onmessage=e=>{clearTimeout(t);r(e.data);};w.postMessage(q,[c.port2]);});
  // 大きなファイルを1つずつ取りこむ。途中で切れたら、そのファイルだけ3回までやり直す
  async function big(B){
    const c=await caches.open('platex-web:big'),names=Object.keys(B),all=names.reduce((a,f)=>a+B[f].size,0);let done=0;
    for(const f of names){
      const u=ROOT+f+'?h='+B[f].sha.slice(0,16);
      if(!(await c.match(u))) for(let k=1;;k++){ try{
        const r=await fetch(u,{cache:'no-store'}); if(!r.ok) throw new Error(f+' '+r.status);
        const rd=r.body.getReader(),out=[];let n=0;
        for(;;){const {done:e,value}=await rd.read();if(e)break;out.push(value);n+=value.length;$('bar').hidden=false;$('bar').value=(done+n)/all;$('info').textContent='端末に取りこんでいます '+((done+n)/1e6).toFixed(0)+' / '+(all/1e6).toFixed(0)+'MB（はじめの1回だけ）';}
        const b=await new Blob(out).arrayBuffer();
        if(hex(await crypto.subtle.digest('SHA-256',b))!==B[f].sha) throw new Error(f+' の中身が合いません');
        await c.put(u,new Response(b,{headers:{'content-type':'application/octet-stream'}}));break;
      }catch(e){if(k>2)throw e;await new Promise(r=>setTimeout(r,1500*k));} }
      done+=B[f].size;
    }
  }
  try{
    const reg=await sw.register('sw.js',{updateViaCache:'none'}).catch(e=>{if(sw.controller)return sw.getRegistration();throw e;});
    if(!sw.controller){ // はじめて：画面の取りこみが終わり、この画面が受け持たれるまで待つ
      const w=reg.installing||reg.waiting||reg.active;
      const ok=await new Promise(r=>{const f=()=>{if(w.state==='activated')r(true);else if(w.state==='redundant')r(false);};w.addEventListener('statechange',f);f();});
      if(!ok) throw new Error(why||'取りこみが途中で止まりました');
    }
    const now=sw.controller||reg.active;
    await big(window.BIG);
    if(navigator.standalone&&navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{}); // 消されにくくしてもらう
    net(await ask(now,'ready?',60000)?'圏外でも使えます':'圏外の準備がまだです。電波のある所で開き直してください');
    const offer=()=>{if($('newver'))return;const b=document.createElement('button');b.type='button';b.id='newver';b.textContent='新しい版にする';
      b.onclick=async()=>{b.disabled=true;const w=reg.waiting;if(!w)return location.reload();try{await big(await ask(w,'big?',10000)||window.BIG);sw.addEventListener('controllerchange',()=>location.reload());w.postMessage('go');}catch(e){b.disabled=false;net('新しい版を取りこめませんでした。電波のある所で押してください');}finally{$('bar').hidden=true;}};
      $('net').after(b);};
    if(reg.waiting) offer();
    reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&sw.controller)offer();});});
  }catch(e){net('圏外の準備ができませんでした。電波のある所で開き直してください（'+(why||e.message)+'）');}
  finally{$('bar').hidden=true;}
})();
