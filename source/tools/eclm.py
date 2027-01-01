#!/usr/bin/env python3
# EC/TC（T1・TS1の欧文、itemizeの●など）をLatin Modernの字形で埋め込む対応表。引数: tfmのec, lmのtype1
import os,re,sys
F={'rm':('lmr',''),'bx':('lmbx',''),'ti':('lmri',''),'sl':('lmro',''),'tt':('lmtt',''),'cc':('lmcsc',''),'ss':('lmss',''),'sx':('lmssbx',''),'si':('lmsso',''),'bl':('lmbxo',''),'bi':('lmbxi',''),'it':('lmtti',''),'st':('lmtto',''),'vt':('lmvtt',''),'so':('lmssbo',''),'rb':('lmb',''),'xc':('lmcsc',''),'sc':('lmcsco',''),'ui':('lmu',''),'tc':('lmtcsc',''),'vi':('lmvtto','')}
have={}
for n in os.listdir(sys.argv[2]):
    m=re.match(r'(lm[a-z]+?)(\d+)\.pfb$',n)
    if m: have.setdefault(m[1],[]).append(int(m[2]))
for n in sorted(os.listdir(sys.argv[1])):
    m=re.match(r'(ec|tc)([a-z]{2})(\d{4})\.tfm$',n)
    if not m or m[2] not in F: continue
    if m[1]=='tc': # TS1はcm-super（LMは丸数字の○の形が違う）。rmは近い大きさ、ほかは1種類
        G={'rm':'rm','bx':'bx','ti':'ti','sl':'sl','tt':'tt','ss':'ss','sx':'sx','si':'si','bl':'bl','bi':'bi','it':'it','st':'st','rb':'rb'}
        if m[2] not in G: continue
        z=min((700,800,900,1000,1095,1200),key=lambda x:abs(x-int(m[3]))) if m[2]=='rm' else 1000
        print(f"{n[:-4]} cm-super-ts1 sf{G[m[2]]}{z:04d}.pfb"); continue
    b=F[m[2]][0]
    if b not in have: continue
    s=int(m[3])/100; z=min(have[b],key=lambda x:(abs(x-s),x))
    print(f"{n[:-4]} {'lm-ec' if m[1]=='ec' else 'lm-ts1'} {b}{z}.pfb")
