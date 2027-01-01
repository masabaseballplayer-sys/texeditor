export EM_PKG_CONFIG_PATH=/w/pfx/lib/pkgconfig
mkdir -p /w/bld/texk/dvipdfm-x; cd /w/bld/texk/dvipdfm-x; grep '^  \$ ' ../web2c/config.log
emconfigure /w/src/tl/texk/dvipdfm-x/configure --host=wasm32-unknown-emscripten --build=x86_64-pc-linux-gnu --disable-native-texlive-build --with-system-zlib --with-zlib-includes=/w/pfx/include --with-zlib-libdir=/w/pfx/lib --with-system-libpng --with-libpng-includes=/w/pfx/include --with-libpng-libdir=/w/pfx/lib --with-system-libpaper --with-libpaper-includes=/w/pfx/include --with-libpaper-libdir=/w/pfx/lib CFLAGS=-O3 && emmake make -j4 xdvipdfmx V=1
