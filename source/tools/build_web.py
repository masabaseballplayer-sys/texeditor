#!/usr/bin/env python3
# 試作（site/）から、GitHub Pagesに置ける圏外対応の版を作る。 build_web.py <site> <web> <出力先>
import sys,os,re,shutil,hashlib,json
S,W,O=sys.argv[1:4]
NAME='TeXeditor' # 画面・アイコン・説明の名前はここだけ
shutil.rmtree(O,ignore_errors=True); shutil.copytree(S,O)
shutil.copyfile(W+'/web.js',O+'/js/web.js'); shutil.copytree(W+'/icons',O+'/icons'); open(O+'/README.md','w',encoding='utf-8').write(open(W+'/README.md',encoding='utf-8').read().replace('__NAME__',NAME)); shutil.copytree(W+'/source',O+'/source'); shutil.copytree(W+'/licenses',O+'/licenses'); open(O+'/.nojekyll','w').close()
s=open(O+'/index.html',encoding='utf-8').read()
def once(a,b):
    global s; assert s.count(a)==1,a; s=s.replace(a,b)
s=re.sub('<title>[^<]*</title>','<title>'+NAME+'</title>',s); s=re.sub('<h1>[^<]*</h1>','<h1>'+NAME+'</h1>',s)
i=s.index('<meta name="claude:search"'); j=s.index('\n',i); s=s[:i]+'<meta name="description" content="ブラウザの中だけでpLaTeXを動かし、TeXをPDFにするアプリ。文章は端末の外に送りません。">'+s[j:]
once('<meta charset="utf-8">','''<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; connect-src 'self'; manifest-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="'''+NAME+'''">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/icon2-180.png"><link rel="icon" type="image/png" href="icons/icon2-192.png">''')
once('<main>','<p id="home" hidden style="margin:0;padding:8px 16px;font-size:14px">圏外で使うときは、先に共有ボタン →「ホーム画面に追加」。取りこみは、ホーム画面から開いた時にもう一度だけ行います。</p>\n<main>')
once('/*WEB*/</script>','</script>\n<script src="js/web.js"></script>')
open(O+'/index.html','w',encoding='utf-8').write(s)
json.dump({"name":NAME,"short_name":NAME,"lang":"ja","start_url":"./","scope":"./","display":"standalone","background_color":"#ffffff","theme_color":"#0b5d73","icons":[{"src":"icons/icon2-192.png","sizes":"192x192","type":"image/png"},{"src":"icons/icon2-512.png","sizes":"512x512","type":"image/png"}]},open(O+'/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
F={};BIG={};OPT={}
OPTIONAL=('js/pdftex.js','js/bibtex.js','bin/pdftex.wasm','bin/bibtex.wasm','bin/pdf.bin','bin/pdf.json') # pdfLaTeXを使う人だけ
for r,ds,fs in os.walk(O):
    for f in fs:
        p=os.path.relpath(os.path.join(r,f),O)
        if p in('sw.js','README.md') or f.startswith('.') or p.startswith(('source/','licenses/')): continue
        h=hashlib.sha256(open(os.path.join(O,p),'rb').read()).hexdigest()
        if p.endswith('.bin') and os.path.getsize(os.path.join(O,p))>5e6: BIG[p]={'sha':h,'size':os.path.getsize(os.path.join(O,p))}
BIG=dict(sorted(BIG.items()))
s=open(O+'/index.html',encoding='utf-8').read(); s=s.replace('<script src="js/web.js">','<script>window.BIG='+json.dumps(BIG)+';</script>\n<script src="js/web.js">'); open(O+'/index.html','w',encoding='utf-8').write(s)
for r,ds,fs in os.walk(O):
    for f in fs:
        p=os.path.relpath(os.path.join(r,f),O)
        if p in('sw.js','README.md') or f.startswith('.') or p.startswith(('source/','licenses/')) or p in BIG: continue
        (OPT if p in OPTIONAL else F)[p]=hashlib.sha256(open(os.path.join(O,p),'rb').read()).hexdigest()
F=dict(sorted(F.items())); t=open(W+'/sw.js',encoding='utf-8').read()
v='1-'+hashlib.sha256((json.dumps(F)+json.dumps(BIG)+json.dumps(OPT)+t).encode()).hexdigest()[:10]
open(O+'/sw.js','w',encoding='utf-8').write(t.replace('__VER__',v).replace('__FILES__',json.dumps(F,indent=1)).replace('__BIG__',json.dumps(BIG,indent=1)).replace('__OPT__',json.dumps(OPT,indent=1)))
assert len(OPT)==len(OPTIONAL)
print(v,len(F),'files',round(sum(os.path.getsize(O+'/'+p) for p in F)/1e6,1),'MB ＋ 大きなファイル',round(sum(b['size'] for b in BIG.values())/1e6,1),'MB')
