#!/usr/bin/env python3
# TeX Liveのファイルから「基本」と「追加」の2組を作る。chroot内で python3 stage.py
import os,shutil,sys
D='/usr/share/texlive/texmf-dist'; M='/usr/share/texmf'; V='/var/lib/texmf'; E='/etc/texmf'
OUT='/w/tree'
EXCL=set('''utfsym worldflags openmoji hwemoji twemojis ghsystem customenvs fithesis euromoney lwarp ucs vscodeicons
pgf-periodictable tablericons xcjk2uni mwe bootstrapicons realhats media9 doclicense figchild polyglossia pronunciation
beamertheme-npbt isosigns xymtex pgf-spectra ifmslide flowfram prosper lucide-icons duckuments tkz-grapheur stex
unicode-math texshade phonenumbers fontspec pdfx glossaries-extra datatool'''.split())
EXG=set('tex4ht unicode-data pgfornament borceux'.split())
ok=lambda p:not p.endswith(('.lua','.icc','.pdf','.png','.jpg','.eps'))
wide=[]
def tree(root,sub,f=lambda p:True):
    for dp,dn,fn in os.walk(os.path.join(root,sub),followlinks=True):
        for n in fn:
            p=os.path.join(dp,n)
            if f(p) and os.path.exists(p): wide.append((p,os.path.relpath(p,root)))
for d in sorted(os.listdir(D+'/tex/latex')):
    if d not in EXCL: tree(D,'tex/latex/'+d,ok)
for d in sorted(os.listdir(D+'/tex/generic')):
    if d not in EXG: tree(D,'tex/generic/'+d,ok)
for s in ('tex/platex','tex/uplatex','tex/ptex','tex/uptex'): tree(D,s,ok)
for s in 'adobe ptex-fonts uptex-fonts jknappen urw35vf'.split(): tree(D,'fonts/tfm/'+s)
BAD=set('cbfonts cbcoptic gfsbaskerville gfsporson kerkis ibygrk norasi-c90 garuda-c90 yannisgr levy knitting chemarrow casyl clock epiolmec morisawa scanpages niceframe trsym'.split())
for s in sorted(os.listdir(D+'/fonts/tfm/public')):
    if s not in BAD: tree(D,'fonts/tfm/public/'+s)
for s in 'amsfonts stmaryrd rsfs wasy-type1 esint-type1 eurosym txfonts pxfonts mathpazo fpl marvosym xypic mathalpha yhmath ascmac'.split(): tree(D,'fonts/type1/public/'+s)
for s in 'ptex-fonts uptex-fonts adobe urw35vf public/japanese-otf public/jlreq public/jlreq-deluxe public/ae public/txfonts public/pxfonts public/mathpazo public/pxchfon'.split(): tree(D,'fonts/vf/'+s)
tree(D,'fonts/enc',lambda p:os.path.getsize(p)<60000)
for s in ('fonts/cmap/ptex-fontmaps','fonts/cmap/uptex-fonts','fonts/cmap/dvipdfmx','fonts/cmap/adobemapping/aj16','fonts/cmap/adobemapping/identity-0','fonts/map/glyphlist'): tree(D,s)
tree(M,'tex/latex/lm'); tree(M,'fonts/tfm/public/lm'); tree(M,'fonts/enc/dvips/lm'); tree(M,'fonts/type1/public/lm')
# 基本：見本と実際の文書で使ったもの
core={}
for l in open('/w/used.txt'):
    p=l.strip()
    if not os.path.isfile(p) or p.endswith('ls-R') or p.endswith('texmf.cnf') or '/web2c/' in p: continue
    for r in (D,M,V,E):
        if p.startswith(r+'/'): core[os.path.relpath(p,r)]=p
# itemizeの●などに使うLatin Modern
for n in 'lmr5 lmr6 lmr7 lmr8 lmr9 lmr10 lmr12 lmr17 lmbx10 lmbx12 lmss10 lmssbx10 lmtt10 lmri10'.split(): core['fonts/type1/public/lm/'+n+'.pfb']=M+'/fonts/type1/public/lm/'+n+'.pfb'
core['fonts/enc/dvips/lm/lm-ec.enc']=M+'/fonts/enc/dvips/lm/lm-ec.enc'
core['fonts/enc/dvips/cm-super/cm-super-ts1.enc']=M+'/fonts/enc/dvips/cm-super/cm-super-ts1.enc'
for n in '0700 0800 0900 1000 1095 1200'.split(): core[f'fonts/type1/public/cm-super/sfrm{n}.pfb']=f'{M}/fonts/type1/public/cm-super/sfrm{n}.pfb'
for n in 'bx ti sl tt ss sx si bl bi it st rb'.split():
    f=f'{M}/fonts/type1/public/cm-super/sf{n}1000.pfb'
    if os.path.exists(f): wide.append((f,f'fonts/type1/public/cm-super/sf{n}1000.pfb'))
    else: print('なし',f)
W={}
for p,r in wide:
    if r not in core: W[r]=p
# フォーマット作成に要るもの
if os.path.exists('/w/inifiles.txt'):
    for l in open('/w/inifiles.txt'):
        r=l.strip()
        if r in W: core[r]=W.pop(r)
shutil.rmtree(OUT,ignore_errors=True)
def put(k,S):
    for r,p in S.items():
        q=f'{OUT}/{k}/{r}'; os.makedirs(os.path.dirname(q),exist_ok=True); shutil.copyfile(p,q)
put('core',core); put('wide',W)
os.makedirs(OUT+'/core/web2c',exist_ok=True)
cfg=OUT+'/core/dvipdfmx/dvipdfmx.cfg'
open(cfg,'a').write('\nf ec-lm.map\n')
os.makedirs(OUT+'/core/fonts/map/dvipdfmx',exist_ok=True); shutil.copyfile('/w/ec-lm.map',OUT+'/core/fonts/map/dvipdfmx/ec-lm.map')
c=open(D+'/web2c/texmf.cnf').read()
open(OUT+'/core/web2c/texmf.cnf','w').write(open('/w/tools/texmf-head.cnf').read()+c)
for k in ('core','wide'):
    n=s=0
    for dp,_,fn in os.walk(f'{OUT}/{k}'):
        for f in fn: n+=1; s+=os.path.getsize(f'{dp}/{f}')
    print(k,n,'files',round(s/1e6,1),'MB')
