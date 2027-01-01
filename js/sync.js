'use strict';
// PDFの場所とTeXの行を結ぶ（SyncTeXの記録を読む）。場所の単位は、ページの左上からのポイント（1/72インチ）
self.Sync=class{
  constructor(bytes,pdf=false){ // pdf：pdfTeXの記録は、1インチの余白がもう足してある
    const O=pdf?0:72; // ファイル名だけ内部の文字コード（EUC）の行があるので、行ごとに読み分ける
    let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch(e){s=new TextDecoder('euc-jp').decode(bytes);}
    this.files=new Map();this.pages=[];let mag=1000,unit=1,cur=null,stack=[];
    const K=72/72.27/65536;let k=K;
    for(let i=0,n=s.length;i<n;){ let j=s.indexOf('\n',i);if(j<0)j=n;const c=s.charCodeAt(i);
      if(c===123){cur={n:this.pages.length+1,leaf:[],box:[]};this.pages.push(cur);stack=[];} // {
      else if(c===73&&s.startsWith('Input:',i)){const l=s.slice(i+6,j),p=l.indexOf(':');this.files.set(+l.slice(0,p),l.slice(p+1).replace(/^\/work\//,'').replace(/^(\.\/)+/,''));}
      else if(c===77&&s.startsWith('Magnification:',i))k=K*(mag=+s.slice(i+14,j))/1000*unit;
      else if(c===85&&s.startsWith('Unit:',i))k=K*mag/1000*(unit=+s.slice(i+5,j));
      else if(c===41||c===93)stack.pop();
      else if(cur&&(c===40||c===91||c===104||c===118||c===120||c===107||c===103||c===36||c===114)){ // ( [ h v x k g $ r
        const m=s.slice(i+1,j).split(/[,:]/),r={t:+m[0],l:+m[1],x:O+m[2]*k,y:O+m[3]*k};
        if(c===40||c===91||c===104||c===118||c===114){r.w=m[4]*k;r.h=m[5]*k;r.d=m[6]*k;}
        r.up=stack.length?stack[stack.length-1]:null;
        if(c===40||c===91){stack.push(r);if(c===40&&r.w>0&&r.h+r.d>0)cur.box.push(r);}else if(!(c===103||c===107)||r.up)cur.leaf.push(r);
      }
      i=j+1;
    }
    this.mine=new Set([...this.files].filter(([,f])=>!f.startsWith('/')).map(x=>x[0]));
  }
  /** ページ n の (x,y) を書いた場所。{file,line} か null */
  find(n,x,y){
    const p=this.pages[n-1];if(!p)return null;
    // その点を含む、いちばん小さな横の箱。その中の印のうち横に近いもの。無ければ上下に近い行
    const near=(L,f)=>{let b=null,s=Infinity;for(const r of L)if(this.mine.has(r.t)){const v=f(r);if(v<s){s=v;b=r;}}return b;};
    const hit=p.box.filter(b=>x>=b.x-2&&x<=b.x+b.w+2&&y>=b.y-b.h-2&&y<=b.y+b.d+2).sort((a,b)=>a.w*(a.h+a.d)-b.w*(b.h+b.d));
    for(const b of hit){const r=near(p.leaf.filter(r=>{for(let u=r.up;u;u=u.up)if(u===b)return true;return false;}),r=>Math.abs(r.x-x)+Math.abs(r.y-y)*.5+(r.x>x+1?1:0));if(r)return this.out(r);if(this.mine.has(b.t)&&b.w<400)return this.out(b);}
    const r=near(p.leaf,r=>Math.max(0,r.y-10-y,y-r.y-3)*20+Math.abs(r.x-x));return r?this.out(r):null;
  }
  out(r){return {file:this.files.get(r.t),line:r.l};}
  /** file の line が組まれた場所。{page,y,h} か null */
  where(file,line){
    const t=[...this.files].filter(([,f])=>f===file).map(x=>x[0]);if(!t.length)return null;let best=null,s=Infinity;
    for(const p of this.pages)for(const r of p.leaf)if(t.includes(r.t)){const d=r.l>=line?r.l-line:(line-r.l)*3;if(d<s){s=d;let u=r.up;best={page:p.n,y:r.y,top:r.y-(u&&u.h<60?Math.max(u.h,7):9),bottom:r.y+(u&&u.d<60?Math.max(u.d,2):3)};if(!d)return best;}}
    return best;
  }
};
