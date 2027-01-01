# 公開版に添えるソース一式（web/source/）を作る。入れ物の外から、/home/user/w/root/w で動かす
set -e
W=/home/user/w/root/w; S=$W/web/source; rm -rf $S; mkdir -p $S/build $S/stub $S/tools
cd $W/src/tl
X=""; for d in luatexdir texprofdir hitexdir doc mplibdir mfluadir mfluajitdir xetexdir omegaware omegafonts tests triptrap alephdir cwebdir ctiedir pmpostdir otps; do X="$X --exclude=texk/web2c/$d"; done
E=""; for x in makeindexk; do [ -n "$WITH_INDEX" ] && E="$E texk/$x"; done
tar $X --exclude='*/tests' --exclude=autom4te.cache --sort=name --owner=0 --group=0 --numeric-owner --mtime=2026-03-03 -cf - configure configure.ac aclocal.m4 version.ac tardate.ac Makefile.am Makefile.in am README* build-aux m4 debian/copyright debian/changelog texk/README texk/kpathsea texk/ptexenc texk/dvipdfm-x texk/web2c $E | xz -9e > $S/texlive-src-used.tar.xz
cd $W; cp libs.sh tl.sh mk1.sh mk2.sh link.sh zstd.sh build_all.sh used.txt ec-lm.map ini/files.txt $S/build/; cp stub/*.c $S/stub/; for f in pfx/include/paper.h stub/paper.h; do [ -f $f ] && cp $f $S/stub/; done
cp tools/{stage.py,pack.py,eclm.py,mkfmt.cjs,node.cjs,engine.js,texmf-head.cnf,build_web.py,mk_source.sh} $S/tools/ 
mkdir -p $S/editor; cp cm/entry.js cm/package.json $S/editor/; [ -f mk3.sh ] && cp mk3.sh $S/build/; [ -f tools/stage_bib.py ] && cp tools/stage_bib.py $S/tools/
chroot .. dpkg-query -W -f '${Package} ${Version}\n' 'texlive*' lmodern 'cm-super*' 'fonts-haranoaji*' 'fonts-ipa*' 2>/dev/null | awk 'NF==2' > $S/packages.txt
cat > $S/README.md <<'R'
# ソースと作り方

このアプリに入っている、変換ずみの本体（`js/euptex.*`、`js/dvipdfmx.*`、`bin/`）のもとです。

- `texlive-src-used.tar.xz`：TeX Live 2026 のソースのうち、使った部分（kpathsea、ptexenc、web2c、dvipdfm-x）。Ubuntu のソースパッケージ `texlive-bin 2026.20260303.78225+ds-5ubuntu1` から、使わない部分を除いただけで、中身は変えていません
- `stub/`：ブラウザにない機能（用紙の設定、パスワードの入力）の小さな置きかえ
- `build/`、`tools/`：変換とまとめに使ったもの
- `packages.txt`：`bin/core.bin` と `bin/wide.bin` に入れたファイルのもと（Ubuntu のパッケージ名と版）。どのファイルが入っているかは `bin/core.json` と `bin/wide.json` にあります
- `editor/`：書く欄（`lib/cm.js`）のもと。CodeMirror 6 を esbuild で1つにまとめただけです
- そのほか：zlib 1.3.2、libpng 1.6.59、Zstandard 1.5.7（どれも Ubuntu のソースパッケージ）、Emscripten 6.0.5

## 手順
1. Ubuntu（TeX Live 2026 と Emscripten 6 が入る版）の箱を作り、`/w` を作業場所にして、`packages.txt` のものを入れます
2. `build/libs.sh`、`tl.sh`（設定まで）、`mk1.sh`、`mk2.sh`、`link.sh`、`zstd.sh` の順に動かします
3. `build/build_all.sh` でファイルを集めてまとめ、フォーマットを作ります
4. `tools/build_web.py` で、公開する形にします

元のソース全体は Ubuntu と TeX Live の配布元にもあります。
R
du -sh $S
