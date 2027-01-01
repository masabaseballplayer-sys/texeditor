set -e
mkdir -p /w/out
W=/w/bld/texk/web2c; K=/w/bld/texk/kpathsea/.libs/libkpathsea.a; D=/w/bld/texk/dvipdfm-x
F="-O3 -sMODULARIZE=1 -sALLOW_MEMORY_GROWTH=1 -sIMPORTED_MEMORY=1 -sMAXIMUM_MEMORY=1GB -sSTACK_SIZE=2MB -sEXIT_RUNTIME=1 -sINVOKE_RUN=0 -sFORCE_FILESYSTEM=1 -sEXPORTED_RUNTIME_METHODS=FS,callMain,ENV,HEAPU8 -sENVIRONMENT=web,worker,node"
cd $W; emcc $F -sINITIAL_MEMORY=33554432 -sEXPORT_NAME=euptexModule -o /w/out/euptex.js euptexdir/euptex-euptexextra.o synctexdir/euptex-synctex.o euptex-euptexini.o euptex-euptex0.o euptex-euptex-pool.o libukanji.a lib/libp.a /w/bld/texk/ptexenc/.libs/libptexenc.a lib/lib.a $K libmd5.a -L/w/pfx/lib -lz &
cd $D; rm -f xdvipdfmx.o; emcc $F -sINITIAL_MEMORY=33554432 -sEXPORT_NAME=dvipdfmxModule -o /w/out/dvipdfmx.js *.o /w/stub/getpass.c $K -L/w/pfx/lib /w/pfx/lib/libpng16.a -lz -lpaper -lm &
wait; ls -la /w/out; for f in /w/out/*.wasm; do gzip -9c $f | wc -c; done
