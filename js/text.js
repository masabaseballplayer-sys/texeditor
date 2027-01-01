'use strict';
// 文字コード、zip、TeXの中で呼んでいるファイルを調べる所。画面には触らない
self.Text=(()=>{
  const isText=n=>/\.(tex|sty|cls|bib|bst|ltx|def|clo|txt|tikz|dat|csv|ist|bbl|cfg|fd)$/i.test(n);
  const tryDec=(enc,u)=>{try{return new TextDecoder(enc,{fatal:true}).decode(u);}catch(e){return null;}};
  /** 文字コードを見分けて文字にする。返すのは {text, enc}。enc が空なら UTF-8 のまま */
  function decode(u){
    let r;
    if(u[0]===0xef&&u[1]===0xbb&&u[2]===0xbf) r={text:new TextDecoder().decode(u),enc:''};
    else if(u[0]===0xff&&u[1]===0xfe) r={text:new TextDecoder('utf-16le').decode(u),enc:'UTF-16'};
    else if(u[0]===0xfe&&u[1]===0xff) r={text:new TextDecoder('utf-16be').decode(u),enc:'UTF-16'};
    else{
      let esc=false;for(let i=0;i+2<u.length;i++)if(u[i]===0x1b&&u[i+1]===0x24&&(u[i+2]===0x42||u[i+2]===0x40)){esc=true;break;}
      const t=esc?tryDec('iso-2022-jp',u):null,v=t===null?tryDec('utf-8',u):null;
      if(t!==null) r={text:t,enc:'JIS'};
      else if(v!==null) r={text:v,enc:''};
      else{
        // かなと漢字が多く、半角カナや外字が少ない方を選ぶ
        const good=s=>s===null?-Infinity:(s.match(/[ぁ-んァ-ヶー、。，．「」（）]/g)||[]).length*2+(s.match(/[一-龠々]/g)||[]).length-(s.match(/[｡-ﾟ\ue000-\uf8ff]/g)||[]).length*4;
        const s=tryDec('shift_jis',u),e=tryDec('euc-jp',u);
        if(s===null&&e===null) r={text:new TextDecoder('windows-1252').decode(u),enc:'?'};
        else r=good(s)>=good(e)?{text:s,enc:'Shift_JIS'}:{text:e,enc:'EUC-JP'};
      }
    }
    return {text:r.text.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n'),enc:r.enc};
  }
  // ---- zip（圧縮せずに入れるだけ）
  const T=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n;});
  const crc=u=>{let c=-1;for(let i=0;i<u.length;i++)c=T[(c^u[i])&255]^(c>>>8);return(c^-1)>>>0;};
  function zip(list,when=new Date()){ // [[名前,Uint8Array]…]
    const out=[],dir=[];let at=0;const dt=((when.getFullYear()-1980)<<9|(when.getMonth()+1)<<5|when.getDate())&0xffff,tm=when.getHours()<<11|when.getMinutes()<<5|when.getSeconds()>>1;
    for(const [n,u] of list){const nm=new TextEncoder().encode(n),c=crc(u),h=new DataView(new ArrayBuffer(30)),d=new DataView(new ArrayBuffer(46));
      const body=(v,o)=>{v.setUint16(o,20,true);v.setUint16(o+2,0x800,true);v.setUint16(o+4,0,true);v.setUint16(o+6,tm,true);v.setUint16(o+8,dt,true);v.setUint32(o+10,c,true);v.setUint32(o+14,u.length,true);v.setUint32(o+18,u.length,true);v.setUint16(o+22,nm.length,true);};
      h.setUint32(0,0x04034b50,true);body(h,4);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);body(d,6);d.setUint32(42,at,true);
      out.push(new Uint8Array(h.buffer),nm,u);dir.push(new Uint8Array(d.buffer),nm);at+=30+nm.length+u.length;}
    const size=dir.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,list.length,true);e.setUint16(10,list.length,true);e.setUint32(12,size,true);e.setUint32(16,at,true);
    return new Blob([...out,...dir,new Uint8Array(e.buffer)],{type:'application/zip'});
  }
  // ---- 呼んでいるファイル
  const bare=s=>s.replace(/(^|[^\\])%.*/g,'$1'),base=p=>p.slice(p.lastIndexOf('/')+1),low=s=>s.normalize('NFC').toLowerCase(),stem=p=>p.replace(/\.[^./]+$/,'');
  const isMain=s=>/\\documentclass\b/.test(bare(s.slice(0,20000)));
  const IMG=['.png','.jpg','.jpeg','.pdf'];
  /** files: 名前→文字かUint8Array。TeXから呼ばれている名前と、手元の名前の食い違い（フォルダ、大文字小文字）を合わせる。
      alias: [呼ばれる名前,手元の名前]、images: 無い画像、inputs: 無い章、kana: 名前が日本語の画像 */
  function refs(files){
    const names=[...files.keys()],has=n=>files.has(n),alias=new Map(),images=new Set(),inputs=new Set(),kana=new Set(),bibs=new Set();
    const near=f=>{const hit=names.filter(k=>low(k)===low(f));if(hit.length)return hit[0];const h2=names.filter(k=>low(base(k))===low(base(f)));return h2.length?h2[0]:null;};
    const clean=n=>n.trim().replace(/^"|"$/g,'').replace(/^\.\//,'');
    for(const [k,v] of files){ if(typeof v!=='string'||!/\.(tex|ltx|tikz)$/i.test(k)) continue;
      const s=bare(v),dirs=[''];for(const m of s.matchAll(/\\graphicspath\s*\{((?:\s*\{[^{}]*\})+)\s*\}/g))for(const d of m[1].matchAll(/\{([^{}]*)\}/g))dirs.push(clean(d[1]));
      for(const m of s.matchAll(/\\(input|include|subfile|subfileinclude)\s*\{([^{}]+)\}/g)){const n=clean(m[2]);if(/[\\#]/.test(n))continue;
        if(has(n)||has(n+'.tex'))continue;const f=/\.[a-z]+$/i.test(n)?n:n+'.tex',g=near(f);if(g)alias.set(f,g);else if(m[1]!=='input'||!/\.(sty|cls|def|cfg|fd|tikz)$/i.test(n))inputs.add(f);}
      for(const m of s.matchAll(/\\(?:bibliography|nobibliography)\*?\s*\{([^{}]+)\}/g))for(const x of m[1].split(',')){const f=clean(x).replace(/\.bib$/,'')+'.bib';if(/[\\#]/.test(f)||has(f))continue;const g=near(f);if(g)alias.set(f,g);else bibs.add(f);}
      for(const m of s.matchAll(/\\includegraphics\s*\*?\s*(?:\[[^\]]*\]\s*)?\{([^{}]+)\}/g)){const n=clean(m[1]);if(/[\\#]/.test(n))continue;
        const ext=/\.(png|jpe?g|pdf|e?ps|bmp|gif|heic|webp|svg)$/i.test(n),cand=ext?[n]:IMG.map(e=>n+e).concat(n);let got=null;
        for(const d of dirs)for(const c of cand)if(!got&&has(d+c))got=d+c;
        if(!got)for(const c of cand){const g=near(c);if(g){alias.set(c,g);got=g;break;}}
        if(!got)images.add(n);else if(/[^\x20-\x7e]/.test(n))kana.add(n);}
    }
    return {alias,images:[...images],inputs:[...inputs],kana:[...kana],bibs:[...bibs]};
  }
  return {isText,decode,zip,crc,refs,isMain,base,stem};
})();
