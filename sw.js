// 圏外でも開けるように、アプリの画面を端末にしまっておく所。書いた文章には触らない。
// 大きな2つ（bin/ の .bin）は、時間切れで止まらないよう画面の側（js/web.js）が取りこむ。
// 下の VER・FILES・BIG は build_web.py が書く。中身が変わると VER も変わり、新しい版として配られる。
"use strict";
const VER = "1-a194d12577";
const FILES = {
 "LICENSES.txt": "0893f3d1690682e3e2012946588ac297244b5c6ed5a28d8bbd254882fa6642f3",
 "bin/core.json": "0375a126a95b44fcb5b97c813e4fd2837ba982f527549272ab7931b7a78f33ff",
 "bin/dvipdfmx.wasm": "127f06233e105f813c8a81fbb236a996de9e65eb8b171d19d06461e7e9a401f2",
 "bin/euptex.wasm": "a5212a613085971749167d177a1c5d5c4f79a560509f97bc225b456d25cd6d3f",
 "bin/wide.json": "6712da9bc7a3651d46a6540e88fe76a5339368117d24b9298fcf315c833eb90a",
 "bin/zstd.wasm": "6866f7ce9a8ce185230319815169108784fd66d64dc5917401d988f9c47a66de",
 "icons/icon-180.png": "7f538783de0fd21aaab0e0959bd7a84a43381fb6a9103fb7e219675feb7c7ad0",
 "icons/icon-192.png": "b5c791e4fb87bcf738e37d7f7db0d73990ff5bf6bdcfa445b294635e66ed1de1",
 "icons/icon-512.png": "89d9abe26da1764359adc673bb8f851c92fa3cbaff015193066b41c465e02890",
 "index.html": "4e21ad92e5842580507fbf0746f9590628067740eb128c06909779c743e33877",
 "js/app.js": "e06568508090de7e1797c9a56e3ec6e5a416f660599208750bfed4ddbb6c26d9",
 "js/dvipdfmx.js": "3114e017aa10d07ed70e7d2e29dd3f1b3edb8baead0f881ae39254a945ff3da5",
 "js/editor.js": "9c62020d2e3a3ce19eb71a0571be001dd8beef18bb0d295d266ef5f92bb92d94",
 "js/engine.js": "11153e77b188771dca236fbc0b5d146c5ec23c92a74f6264bb5877c0bb324c68",
 "js/euptex.js": "73ce7c8ec5bd080bb55abc4ea801e4e07787094911906ebc7120dac6ae9a7627",
 "js/pdfview.js": "4b57b5e84e0bd5f962f3108b590c405e76124dcb83ab8d98bdc70c1152f3a87c",
 "js/store.js": "2672a9e60fe103876836912df054450cc4d928f44b4f9871d06c07ab25d522e4",
 "js/sync.js": "6917fcb64addaad3e60ac2907eca201c7b3e8e22aa74679db623fd22f44fc346",
 "js/text.js": "3e013550eb5ab3b0c38e018d1580e1ed964002cc61cae42fb554bbc10e0b0a9c",
 "js/web.js": "de008a5a97abfabc289f0fbf97bed1e79f2c4dbe2408cd5ae04e63505d9f46cd",
 "js/worker.js": "ac35617659df02eccf4e85937970fa8aad9dcd7ecfeaf83bfd76fe093238313f",
 "js/write.js": "16a848ac674f0b226f73ba29ee004b6b59876d638c79b17defac61f3c65b055a",
 "js/zstd.js": "5f8b9bd3512c1965399bb016b7e9f0a20cbc40be064275f71b958349f61132c5",
 "lib/cm.js": "62651cb18c6f1dda823cf9cec28858aa4a04370439c53e05761aba079a05e70a",
 "lib/pdf-data.js": "20014820cb8bc21d535e0b6000fbea685327732378cad9b0702ace4d6e5b0f7c",
 "lib/pdf.min.js": "978fd1b2d134a98e98966186a97777bebf87d8e770dadab1ece3687e21a5aa6c",
 "lib/pdf.worker.min.js": "38cde5311957b86bc3669f93e7d2566de333a90055ed6635bef60d9bf00e96f2",
 "manifest.webmanifest": "5d19d91ff60f3d321e882f61319001171a5f5e6d9a0ab3ff2178de4a62fe98c0",
 "sample/mihon1.tex": "5738db5390229743b2b4b459bfe4450a2af25db0611986656b82a1632d0d8b4e",
 "sample/mihon2.tex": "93765764fd0ba2294e75b8f2f1972fc6f8c007f358fb47bf7dbdcdd1d838d8c4",
 "sample/zu.png": "cace0529aa92c4e57ded623f014d8160d69b03380cfac20fe13a7d498f749fd1"
};
const BIG = {
 "bin/core.bin": {
  "sha": "6ab7ccf48a696c360f3977f202a99c1908d2d486e51eeb07d78eb65169a88292",
  "size": 15602399
 },
 "bin/wide.bin": {
  "sha": "ae8e63a0edd0be5894dcf985d77f22a26f08753ab2a88471e60c8ec90b0d1a6f",
  "size": 31136308
 }
};
// 同じ github.io のほかのアプリと保存場所が共通なので、この名前で始まるものだけを扱う
const PRE = "platex-web:", CACHE = PRE + VER, BIGC = PRE + "big";
const ROOT = self.registration.scope, urlOf = (f) => new URL(f, ROOT).href, bigUrl = (f) => urlOf(f) + "?h=" + BIG[f].sha.slice(0, 16);
const hashOf = async (b) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b)), (n) => n.toString(16).padStart(2, "0")).join("");

/** 1つのファイルを手に入れる。前の版と同じ中身なら使い回し、違えば取り寄せて、中身が合うか確かめる */
async function take(f, olds) {
  for (const c of olds) { const r = await c.match(urlOf(f)); if (r && r.headers.get("x-sha") === FILES[f]) return r; }
  const r = await fetch(urlOf(f) + "?v=" + FILES[f].slice(0, 12), { cache: "no-store" });
  if (!r.ok) throw new Error(f + " " + r.status);
  const b = await r.arrayBuffer();
  if ((await hashOf(b)) !== FILES[f]) throw new Error("まだ古いものが配られています: " + f); // 次に確かめるときにやり直す
  return new Response(b, { headers: { "content-type": r.headers.get("content-type") || "application/octet-stream", "x-sha": FILES[f] } });
}
async function fill() {
  const c = await caches.open(CACHE), olds = [];
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== CACHE && k !== BIGC) olds.push(await caches.open(k));
  for (const f of Object.keys(FILES)) if (!(await c.match(urlOf(f)))) await c.put(urlOf(f), await take(f, olds));
}
async function tellWhy(e) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: "window" })) c.postMessage({ why: String((e && e.message) || e).slice(0, 120) });
  throw e;
}
self.addEventListener("install", (e) => e.waitUntil(fill().catch(tellWhy)));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== CACHE && k !== BIGC) await caches.delete(k);
  const c = await caches.open(BIGC), ok = new Set(Object.keys(BIG).map(bigUrl)); // 使わなくなった大きなファイルを片づける
  for (const q of await c.keys()) if (!ok.has(q.url)) await c.delete(q);
  await self.clients.claim();
})()));
self.addEventListener("message", (e) => {
  if (e.data === "go") self.skipWaiting(); // 「新しい版にする」が押された
  const port = e.ports && e.ports[0]; if (!port) return;
  if (e.data === "big?") port.postMessage(BIG);
  if (e.data === "ready?") e.waitUntil((async () => { await fill(); const c = await caches.open(BIGC); for (const f of Object.keys(BIG)) if (!(await c.match(bigUrl(f)))) return false; return true; })().then((v) => port.postMessage(v), () => port.postMessage(false)));
});
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
self.addEventListener("fetch", (e) => {
  const q = e.request, u = q.url.split(/[?#]/)[0];
  if (q.method !== "GET" || !u.startsWith(ROOT) || /[?&](v|h)=/.test(q.url)) return;
  const f = u.slice(ROOT.length) || "index.html";
  if (has(BIG, f)) e.respondWith(caches.open(BIGC).then((c) => c.match(bigUrl(f))).then((r) => r || fetch(q)));
  else if (has(FILES, f)) e.respondWith(caches.open(CACHE).then((c) => c.match(urlOf(f))).then((r) => r || fetch(q)));
  else if (q.mode === "navigate") e.respondWith(fetch(q).catch(() => caches.open(CACHE).then((c) => c.match(urlOf("index.html"))).then((r) => r || Response.error())));
});
