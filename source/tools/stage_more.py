#!/usr/bin/env python3
# あとから足した2組。plus：いつも入れる小さな組（TimesなどのType1、upLaTeXのフォーマット）。pdf：pdfLaTeXを使う人だけの組
# chroot内で python3 stage_more.py && python3 pack.py plus pdf（先に mkfmt2.cjs でフォーマットを作る）
import gzip,os,re,shutil
D='/usr/share/texlive/texmf-dist'; M='/usr/share/texmf'
def put(k,r,p=None,data=None):
    q=f'/w/tree/{k}/{r}'; os.makedirs(os.path.dirname(q),exist_ok=True)
    if r.endswith('.fmt'): open(q,'wb').write(gzip.open(p).read()) # 先にほどいておくと、まとめが小さくなる（読む側は、そのままでも読める）
    elif data is None: shutil.copyfile(p,q)
    else: open(q,'w').write(data)
for k in ('plus','pdf'): shutil.rmtree('/w/tree/'+k,ignore_errors=True)
for s in ('urw','adobe/utopia','bitstrea/charter'):
    for dp,_,fn in os.walk(f'{D}/fonts/type1/{s}'):
        for f in fn:
            if f.endswith(('.pfb','.pfa')): put('plus',os.path.relpath(f'{dp}/{f}',D),f'{dp}/{f}')
for s in ('fonts/tfm/bitstrea','fonts/vf/bitstrea'):
    for dp,_,fn in os.walk(f'{D}/{s}'):
        for f in fn: put('plus',os.path.relpath(f'{dp}/{f}',D),f'{dp}/{f}')
put('plus','web2c/euptex/uplatex.fmt','/w/out/uplatex.fmt')
put('pdf','web2c/pdftex/pdflatex.fmt','/w/out/pdflatex.fmt')
# ec-lm.map（dvipdfmxの書き方）を pdfTeX の書き方に
have={}
for dp,_,fn in os.walk(M+'/fonts/type1/public'):
    for f in fn:
        if f.endswith('.pfb'): have[f]=f'{dp}/{f}'
name={}; out=[]
for l in open('/w/ec-lm.map'):
    t,enc,pf=l.split()
    if pf not in name: name[pf]=re.search(rb'/FontName\s+/(\S+)',open(have[pf],'rb').read(4000))[1].decode()
    out.append(f'{t} {name[pf]} <{enc}.enc <{pf}')
put('pdf','fonts/map/pdftex/eclm/eclm.map',data='\n'.join(out)+'\n')
for k in ('plus','pdf'):
    print(k,sum(len(fn) for _,_,fn in os.walk('/w/tree/'+k)),'files')
