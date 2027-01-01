#!/usr/bin/env python3
# 文献と索引の組（bib）：使う人だけが読む小さなまとめ。chroot内で python3 stage_bib.py && python3 pack.py bib
import os,shutil
D='/usr/share/texlive/texmf-dist'; OUT='/w/tree/bib'; shutil.rmtree(OUT,ignore_errors=True); n=s=0
for sub in ('bibtex','pbibtex','makeindex'):
    for dp,_,fn in os.walk(f'{D}/{sub}'):
        for f in fn:
            p=f'{dp}/{f}'; r=os.path.relpath(p,D)
            if not f.endswith(('.bst','.bib','.ist','.sty','.mst')) or os.path.getsize(p)>400000: continue
            q=f'{OUT}/{r}'; os.makedirs(os.path.dirname(q),exist_ok=True); shutil.copyfile(p,q); n+=1; s+=os.path.getsize(p)
print('bib',n,'files',round(s/1e6,1),'MB')
