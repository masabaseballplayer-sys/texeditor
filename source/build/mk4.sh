# pdfTeX（pdfLaTeX用）と BibTeX
set -e
export EM_PKG_CONFIG_PATH=/w/pfx/lib/pkgconfig PKG_CONFIG_PATH=/w/pfx/lib/pkgconfig
mkdir -p /w/bld/libs/xpdf; cd /w/bld/libs/xpdf
[ -f Makefile ] || emconfigure /w/src/tl/libs/xpdf/configure --host=wasm32-unknown-emscripten --build=x86_64-pc-linux-gnu CFLAGS=-O2 CXXFLAGS=-O2 > conf.log 2>&1
emmake make -j6 > make.log 2>&1 || { tail -5 make.log; exit 1; }
ls -la *.a
cd /w/bld/texk/web2c; emmake make -j4 pdftex > pdftex.log 2>&1 || true; emmake make -j4 bibtex.o > bibtex.log 2>&1
K=/w/bld/texk/kpathsea/.libs/libkpathsea.a
F="-O3 -sMODULARIZE=1 -sALLOW_MEMORY_GROWTH=1 -sIMPORTED_MEMORY=1 -sMAXIMUM_MEMORY=1GB -sSTACK_SIZE=2MB -sEXIT_RUNTIME=1 -sINVOKE_RUN=0 -sFORCE_FILESYSTEM=1 -sEXPORTED_RUNTIME_METHODS=FS,callMain,ENV,HEAPU8 -sENVIRONMENT=web,worker,node -sINITIAL_MEMORY=33554432"
emcc $F -sEXPORT_NAME=bibtexModule -o /w/out/bibtex.js bibtex.o lib/lib.a $K &
em++ $F -sEXPORT_NAME=pdftexModule -o /w/out/pdftex.js pdftexdir/pdftex-pdftexextra.o synctexdir/pdftex-synctex.o pdftex-pdftexini.o pdftex-pdftex0.o pdftex-pdftex-pool.o libpdftex.a -L/w/pfx/lib /w/pfx/lib/libpng16.a -lz -lm /w/bld/libs/xpdf/libxpdf.a libmd5.a lib/lib.a $K
wait; ls -la /w/out/pdftex.* /w/out/bibtex.*
