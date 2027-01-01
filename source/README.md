# ソースと作り方

このアプリに入っている、変換ずみの本体（`js/euptex.*`、`js/dvipdfmx.*`、`js/pbibtex.*`、`js/mendex.*`、`js/pdftex.*`、`js/bibtex.*`、`bin/`）のもとです。

- `texlive-src-used.tar.xz`：TeX Live 2026 のソースのうち、使った部分（kpathsea、ptexenc、web2c、dvipdfm-x、mendexk、xpdf）。Ubuntu のソースパッケージ `texlive-bin 2026.20260303.78225+ds-5ubuntu1` から、使わない部分を除いただけで、中身は変えていません
- `stub/`：ブラウザにない機能（用紙の設定、パスワードの入力）の小さな置きかえ
- `build/`、`tools/`：変換とまとめに使ったもの
- `packages.txt`：`bin/core.bin` と `bin/wide.bin` に入れたファイルのもと（Ubuntu のパッケージ名と版）。どのファイルが入っているかは `bin/core.json` と `bin/wide.json` にあります
- `editor/`：書く欄（`lib/cm.js`）のもと。CodeMirror 6 を esbuild で1つにまとめただけです
- そのほか：zlib 1.3.2、libpng 1.6.59、Zstandard 1.5.7（どれも Ubuntu のソースパッケージ）、Emscripten 6.0.5

## 手順
1. Ubuntu（TeX Live 2026 と Emscripten 6 が入る版）の箱を作り、`/w` を作業場所にして、`packages.txt` のものを入れます
2. `build/libs.sh`、`tl.sh`（設定まで）、`mk1.sh`、`mk2.sh`、`link.sh`、`zstd.sh`、`mk3.sh`（文献と索引）、`mk4.sh`（pdfTeXとBibTeX）の順に動かします
3. `build/build_all.sh` でファイルを集めてまとめ、フォーマットを作ります。upLaTeX・pdfLaTeXの分は `tools/mkfmt2.cjs`、`tools/stage_bib.py`、`tools/stage_more.py` です
4. `tools/build_web.py` で、公開する形にします

元のソース全体は Ubuntu と TeX Live の配布元にもあります。
