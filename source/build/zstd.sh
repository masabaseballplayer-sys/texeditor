set -e
cd /w/src; apt-get source --download-only libzstd >/dev/null 2>&1; rm -rf zs; dpkg-source -x libzstd*.dsc zs >/dev/null 2>&1
cd zs/lib; emcc -O3 -DZSTD_DISABLE_ASM=1 -I. common/*.c decompress/*.c -o /w/out/zstd.js -sMODULARIZE=1 -sEXPORT_NAME=zstdModule -sFILESYSTEM=0 -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=16777216 -sENVIRONMENT=web,worker,node -sEXPORTED_FUNCTIONS=_ZSTD_decompress,_ZSTD_isError,_malloc,_free -sEXPORTED_RUNTIME_METHODS=HEAPU8
ls -la /w/out
