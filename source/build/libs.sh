set -e
export CFLAGS="-O2" 
P=/w/pfx; mkdir -p $P
cd /w/src/z && (CC=emcc AR=emar RANLIB=emranlib ./configure --static --prefix=$P && make -j4 libz.a && mkdir -p $P/lib/pkgconfig $P/include && cp libz.a $P/lib && cp zlib.h zconf.h $P/include && cp zlib.pc $P/lib/pkgconfig) 
cd /w/src/p && CPPFLAGS=-I$P/include LDFLAGS=-L$P/lib emconfigure ./configure --host=wasm32-unknown-emscripten --disable-shared --prefix=$P --disable-tools --disable-tests && emmake make -j4 libpng16.la && make install-libLTLIBRARIES install-nodist_includeHEADERS install-pkgincludeHEADERS install-data || true
ls -R $P | head -40
