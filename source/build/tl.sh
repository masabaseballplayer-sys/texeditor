set -e
P=/w/pfx
emcc -O2 -I$P/include -c /w/stub/paper.c -o /w/stub/paper.o && rm -f $P/lib/libpaper.a && emar rcs $P/lib/libpaper.a /w/stub/paper.o
mkdir -p /w/bld && cd /w/bld
export EM_PKG_CONFIG_PATH=/w/pfx/lib/pkgconfig; export CFLAGS="-O3" CXXFLAGS="-O3" PKG_CONFIG_PATH=$P/lib/pkgconfig
emconfigure ../src/tl/configure --host=wasm32-unknown-emscripten --build=x86_64-pc-linux-gnu \
  --disable-all-pkgs --disable-native-texlive-build --enable-web2c --disable-tex --disable-etex --disable-ptex --disable-eptex --disable-uptex --enable-euptex \
  --disable-mf --disable-mf-nowin --disable-mp --disable-pmp --disable-upmp --disable-aleph --disable-pdftex --disable-luatex --disable-luahbtex --disable-luajittex --disable-luajithbtex --disable-xetex --disable-hitex --disable-web-progs --disable-omfonts --disable-mflua --disable-mfluajit --disable-mflua-nowin --disable-mfluajit-nowin \
  --enable-dvipdfm-x --enable-kpathsea --enable-ptexenc --disable-shared --enable-static --without-x --disable-dump-share \
  --with-system-zlib --with-zlib-includes=$P/include --with-zlib-libdir=$P/lib \
  --with-system-libpng --with-libpng-includes=$P/include --with-libpng-libdir=$P/lib \
  --with-system-libpaper --with-libpaper-includes=$P/include --with-libpaper-libdir=$P/lib \
  --prefix=/tl BUILDCC=gcc BUILDCXX=g++ 
emmake make -C /w/bld -j6
