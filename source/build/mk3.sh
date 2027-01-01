# 文献（upbibtex を pbibtex の名前で使う）と索引（mendex）
set -e
export EM_PKG_CONFIG_PATH=/w/pfx/lib/pkgconfig
cd /w/bld/texk/web2c; emmake make -j4 upbibtex-upbibtex.o V=1 | tail -1 | cut -c1-200
W=/w/bld/texk/web2c; K=/w/bld/texk/kpathsea/.libs/libkpathsea.a; PE=/w/bld/texk/ptexenc/.libs/libptexenc.a
F="-O3 -sMODULARIZE=1 -sALLOW_MEMORY_GROWTH=1 -sIMPORTED_MEMORY=1 -sMAXIMUM_MEMORY=1GB -sSTACK_SIZE=2MB -sEXIT_RUNTIME=1 -sINVOKE_RUN=0 -sFORCE_FILESYSTEM=1 -sEXPORTED_RUNTIME_METHODS=FS,callMain,ENV,HEAPU8 -sENVIRONMENT=web,worker,node -sINITIAL_MEMORY=33554432"
emcc $F -sEXPORT_NAME=pbibtexModule -o /w/out/pbibtex.js upbibtex-upbibtex.o libukanji.a $PE lib/lib.a $K
mkdir -p /w/bld/mendexk; cd /w/bld/mendexk; S=/w/src/tl/texk/mendexk
cat > c-auto.h <<'H'
#define HAVE_STRINGS_H 1
#define HAVE_STRING_H 1
#define HAVE_STDLIB_H 1
#define HAVE_UNISTD_H 1
#define STDC_HEADERS 1
#define PACKAGE_VERSION "3.10"
#define TL_VERSION "TeX Live 2026"
H
emcc -O2 $(echo $F | sed 's/-O3//') -I. -I/w/bld/texk -I/w/src/tl/texk -I/w/bld/texk/ptexenc -I/w/src/tl/texk/ptexenc -I/w/bld/texk/ptexenc -I/w/src/tl/texk/ptexenc -I$S -sEXPORT_NAME=mendexModule -o /w/out/mendex.js $S/{convert,fread,fwrite,kp,main,pageread,qsort,sort,styfile}.c $PE $K 2>&1 | grep -E "error|undefined" | head -20
ls -la /w/out/pbibtex.* /w/out/mendex.*
