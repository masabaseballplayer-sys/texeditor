#!/usr/bin/env python3
# /w/tree/{core,wide} → /w/out/{core,wide}.bin + .json（使う時だけほどけるよう、区切って圧縮）
import os,json,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
BL=6_000_000
def key(r):
    d,n=os.path.split(r); return (d.split('/')[0]!='fonts',os.path.splitext(r)[1] if r.startswith('fonts') else '',d,n)
for k in sys.argv[1:] or ('core','wide'):
    root=f'/w/tree/{k}'; fs=[]
    for dp,_,fn in os.walk(root): fs+= [os.path.relpath(f'{dp}/{f}',root) for f in fn]
    fs.sort(key=key); blocks=[];cur=bytearray();where={}
    for r in fs:
        b=open(f'{root}/{r}','rb').read()
        big=r.endswith('.otf')
        if cur and (len(cur)+len(b)>BL or big): blocks.append(bytes(cur));cur=bytearray()
        where[r]=(len(blocks),len(cur),len(b)); cur+=b
    if cur: blocks.append(bytes(cur))
    def z(b): return subprocess.run(['zstd','-q','--ultra','-22','--long=23','-c'],input=b,stdout=subprocess.PIPE,check=True).stdout
    with ThreadPoolExecutor(4) as ex: cs=list(ex.map(z,blocks))
    off=0;B=[]
    with open(f'/w/out/{k}.bin','wb') as o:
        for b,c in zip(blocks,cs): o.write(c);B.append([off,len(c),len(b)]);off+=len(c)
    dirs={}
    for r in fs:
        d,n=os.path.split(r); dirs.setdefault(d,[]).append([n,*where[r]])
    json.dump({'blocks':B,'dirs':sorted(dirs.items())},open(f'/w/out/{k}.json','w'),separators=(',',':'),ensure_ascii=False)
    print(k,len(fs),'files',sum(map(len,blocks))/1e6,'MB ->',off/1e6,'MB,',len(B),'blocks; index',os.path.getsize(f'/w/out/{k}.json')/1e6)
