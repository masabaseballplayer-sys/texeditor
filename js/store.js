'use strict';
// 文書をこの端末の中（IndexedDB）にしまう所。docs＝文書の名札、data＝中身（TeXは文字、画像などはそのまま）。
// 前の版の入れ物 files には触らない（はじめて開いた時に写し取るだけ）
self.Store=(()=>{
  let mem=null; // しまえない端末では、開いている間だけ覚える
  const open=()=>new Promise((ok,ng)=>{const q=indexedDB.open('platex-web',2);
    q.onupgradeneeded=()=>{const d=q.result,has=n=>d.objectStoreNames.contains(n);if(!has('files'))d.createObjectStore('files');if(!has('docs'))d.createObjectStore('docs',{keyPath:'id'});if(!has('data'))d.createObjectStore('data');};
    q.onerror=()=>ng(q.error);q.onblocked=()=>ng(new Error('ほかの画面で開いています'));q.onsuccess=()=>ok(q.result);});
  const tx=async(names,mode,f)=>{const d=await open();try{return await new Promise((ok,ng)=>{const t=d.transaction(names,mode),r=f(...names.map(n=>t.objectStore(n)));t.oncomplete=()=>ok(r&&r.result!==undefined?r.result:r);t.onerror=t.onabort=()=>ng(t.error||new Error('しまえません'));});}finally{d.close();}};
  const span=id=>IDBKeyRange.bound(id+'/',id+'/\uffff'),key=(d,p)=>d.id+'/'+p;
  const M=()=>mem=mem||{docs:new Map(),data:new Map()};
  const S={
    broken:null,
    async list(){try{return await tx(['docs'],'readonly',d=>d.getAll());}catch(e){S.broken=e;return[...M().docs.values()];}},
    /** 名札と中身をまとめて書く。put: [[名前,中身]…]、del: [名前…] */
    async save(doc,put=[],del=[]){
      const plain=JSON.parse(JSON.stringify(doc));
      if(mem){M().docs.set(doc.id,plain);for(const p of del)mem.data.delete(key(doc,p));for(const [p,v] of put)mem.data.set(key(doc,p),v);return;}
      await tx(['docs','data'],'readwrite',(d,x)=>{d.put(plain);for(const p of del)x.delete(key(doc,p));for(const [p,v] of put)x.put(v,key(doc,p));});},
    async load(doc){ // 名前→中身
      if(mem)return new Map([...mem.data].filter(([k])=>k.startsWith(doc.id+'/')).map(([k,v])=>[k.slice(doc.id.length+1),v]));
      let ks,vs;await tx(['data'],'readonly',x=>{ks=x.getAllKeys(span(doc.id));vs=x.getAll(span(doc.id));});
      return new Map(ks.result.map((k,i)=>[k.slice(doc.id.length+1),vs.result[i]]));},
    async drop(doc){if(mem){mem.docs.delete(doc.id);for(const k of [...mem.data.keys()])if(k.startsWith(doc.id+'/'))mem.data.delete(k);return;}
      await tx(['docs','data'],'readwrite',(d,x)=>{d.delete(doc.id);x.delete(span(doc.id));});},
    /** 文書ごとのファイルの数。中身は読まない */
    async counts(){const out=new Map(),add=k=>{const i=k.slice(0,k.indexOf('/'));out.set(i,(out.get(i)||0)+1);};if(mem)[...mem.data.keys()].forEach(add);else(await tx(['data'],'readonly',x=>x.getAllKeys())).forEach(add);return out;},
    /** 前の版でしまった画像 */
    async old(){if(mem)return new Map();let ks,vs;await tx(['files'],'readonly',x=>{ks=x.getAllKeys();vs=x.getAll();});return new Map(ks.result.map((k,i)=>[k,new Uint8Array(vs.result[i])]));},
  };
  return S;
})();
