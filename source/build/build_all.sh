# ファイルを集める → まとめる → フォーマットを作る → それも入れてまとめ直す
set -e
cd /home/user/w/root/w
chroot .. sh -c 'python3 /w/tools/stage.py && python3 /w/tools/pack.py core wide'
rm -f out/platex.fmt; node tools/mkfmt.cjs ini/files.txt /home/user/w/root | head -1 | cut -c1-120
mkdir -p tree/core/web2c/euptex; cp out/platex.fmt tree/core/web2c/euptex/; mv out/platex.fmt platex.fmt
chroot .. python3 /w/tools/pack.py core
