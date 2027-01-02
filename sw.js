// 圏外でも開けるように、アプリの画面を端末にしまっておく所。書いた文章には触らない。
// 大きな2つ（bin/ の .bin）は、時間切れで止まらないよう画面の側（js/web.js）が取りこむ。
// 下の VER・FILES・BIG は build_web.py が書く。中身が変わると VER も変わり、新しい版として配られる。
"use strict";
const VER = "1-20a480d01e";
const FILES = {
 "LICENSES.txt": "7152f14306b1ebf6fd2b8a3a1c157d343c62ce1898a429ce2f71f91e130e6727",
 "bin/bib.bin": "f5a6e725b84a973553921ba62005c3b9a054d8d0c2160e5250ce2cb31896c23b",
 "bin/bib.json": "baf2889b2be005c5e73b5cbfa9852e36b21a42d895fd96c525f3ee953da017fc",
 "bin/core.json": "0375a126a95b44fcb5b97c813e4fd2837ba982f527549272ab7931b7a78f33ff",
 "bin/dvipdfmx.wasm": "127f06233e105f813c8a81fbb236a996de9e65eb8b171d19d06461e7e9a401f2",
 "bin/euptex.wasm": "a5212a613085971749167d177a1c5d5c4f79a560509f97bc225b456d25cd6d3f",
 "bin/mendex.wasm": "0dbbac018e2a7701c6de5379c79bef231bf7d641e569300c0d8636fbc5577895",
 "bin/pbibtex.wasm": "4955324d4c81467a75d0976c1a9864cffb9fe34711656c33adc1d10de70a6133",
 "bin/plus.bin": "6b825fe9760506a7c563c2ecc88a520e65686e069ea03887e1bf99ef47caf361",
 "bin/plus.json": "1001a9931a49080883bd5339db010fbef51bc48dfb5e1110c5ba5fa02914401d",
 "bin/wide.json": "6712da9bc7a3651d46a6540e88fe76a5339368117d24b9298fcf315c833eb90a",
 "bin/zstd.wasm": "6866f7ce9a8ce185230319815169108784fd66d64dc5917401d988f9c47a66de",
 "icons/icon2-180.png": "8282e5da44903df0f9cd48f45b98348d00bcfe443bb53097a99aec6a073a05ff",
 "icons/icon2-192.png": "597f0027584572dbc64e4fc0d8913ed2495fa14e9438311a26e75722dc21ec7e",
 "icons/icon2-512.png": "fe5e628756704e7eefc90e8b21672b72d982dc9b6945e1c2ccd933b56331dfa1",
 "index.html": "fa5df262c9c7e53645060191cbb60778cce48b32780348f5148ede6d23f4e886",
 "js/app.js": "140e340ca48a9c37705755f853c0371e579caa2cda88799a1d5870b6eddb1605",
 "js/dvipdfmx.js": "3114e017aa10d07ed70e7d2e29dd3f1b3edb8baead0f881ae39254a945ff3da5",
 "js/editor.js": "53412f46687849337f065897bf3f71f0b03dcd15794a21b2241272021ed60446",
 "js/engine.js": "477ac04bf4965ad8be3fe7f5ba989003d52cca0b55b0d38c12e584ae82dc2a62",
 "js/euptex.js": "73ce7c8ec5bd080bb55abc4ea801e4e07787094911906ebc7120dac6ae9a7627",
 "js/mendex.js": "f58054a27092880b585573abf06745be290f5baccfb079881a0b9b0ebd7e15ac",
 "js/pbibtex.js": "19d2f784b7662403b07db4d1a40270f1a5b66a9eec2584d8a18e1b8e72455317",
 "js/pdfview.js": "4b57b5e84e0bd5f962f3108b590c405e76124dcb83ab8d98bdc70c1152f3a87c",
 "js/store.js": "5068d9242b7f4ac1025a2a4785aed6d098ab382c1e13043307d794d1a5d7bd43",
 "js/sync.js": "28b1549a99f5a0c9e4da3f12ca7f10499aa6dc7a3f755b8ce4cf3d31ba01f48c",
 "js/text.js": "3377dd71edfa45276c909162ff769c7cd77722e8fb7fad183d05bba688e14d14",
 "js/web.js": "de008a5a97abfabc289f0fbf97bed1e79f2c4dbe2408cd5ae04e63505d9f46cd",
 "js/words.js": "f6d2bb9b6e154117f14fe666cecb63bf891ed7bd9aa21b010fbf12c8d8d2b035",
 "js/worker.js": "e5c5cb72b0dd4ebc06b88fbde2ac08d56f391804c46e6220330b638719d6c701",
 "js/write.js": "5e7ec923184ad30c083bd523d303cd96cdca462b61f7f2bfc4e1bad1ffb54d76",
 "js/zstd.js": "5f8b9bd3512c1965399bb016b7e9f0a20cbc40be064275f71b958349f61132c5",
 "lib/cm.js": "dd0b26de074e1c8d4f3850cc487f4d6d5c4421295a3045834d01eac8641eed9a",
 "lib/pdf-data.js": "20014820cb8bc21d535e0b6000fbea685327732378cad9b0702ace4d6e5b0f7c",
 "lib/pdf.min.js": "978fd1b2d134a98e98966186a97777bebf87d8e770dadab1ece3687e21a5aa6c",
 "lib/pdf.worker.min.js": "38cde5311957b86bc3669f93e7d2566de333a90055ed6635bef60d9bf00e96f2",
 "manifest.webmanifest": "861950112a44b717fedb2047d81a380707c2916fdc851dad990fe6b69685703e",
 "sample/mihon1.tex": "5738db5390229743b2b4b459bfe4450a2af25db0611986656b82a1632d0d8b4e",
 "sample/mihon2.tex": "93765764fd0ba2294e75b8f2f1972fc6f8c007f358fb47bf7dbdcdd1d838d8c4",
 "sample/mihon3.bib": "f5c783a29e764062d37e0a96fc6702a66906487e5f94b4baaed49352b4ec5421",
 "sample/mihon3.tex": "f36bb2ee3402b949b0d08e5e27e94e3f15f5508f4bff36fbcb6c4ba05aa77838",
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
// 使う人だけが取りこむもの（pdfLaTeXの部品）。はじめて使ったときにしまい、以後は圏外でも使える
const OPT = {
 "bin/pdftex.wasm": "5bd2d8bd088e3f974c781057b29efa3ab90a4b32902d991b0ddc22d05298f97e",
 "bin/bibtex.wasm": "8262af1a780bf0c4c9137f15f4df1b9b4335781c07e4e1876e85e8835cb4ee2a",
 "bin/pdf.json": "73816ae61d502aba97de1b768ec9c0a581ab3ca175cf99ea5b74e5fea1b0a297",
 "bin/pdf.bin": "9609da5e957582561db1ff06131d66a385a8b2497e6c661080d2481f6cd3fc08",
 "js/bibtex.js": "b88e99473e10f3f19c2a6d4826151da065c642d17519af25ce54c7b30e014614",
 "js/pdftex.js": "74563f66f9c5cdcbd1c3fc470a89b4acf6add432a3652f1bf2e7399a60dad35d"
};
// 同じ github.io のほかのアプリと保存場所が共通なので、この名前で始まるものだけを扱う
const PRE = "platex-web:", CACHE = PRE + VER, BIGC = PRE + "big", OPTC = PRE + "opt";
const ROOT = self.registration.scope, urlOf = (f) => new URL(f, ROOT).href, bigUrl = (f) => urlOf(f) + "?h=" + BIG[f].sha.slice(0, 16), optUrl = (f) => urlOf(f) + "?h=" + OPT[f].slice(0, 16);
const hashOf = async (b) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b)), (n) => n.toString(16).padStart(2, "0")).join("");

/** 1つのファイルを手に入れる。前の版と同じ中身なら使い回し、違えば取り寄せて、中身が合うか確かめる */
async function take(f, olds, L = FILES) {
  for (const c of olds) { const r = await c.match(urlOf(f)); if (r && r.headers.get("x-sha") === L[f]) return r; }
  const r = await fetch(urlOf(f) + "?v=" + L[f].slice(0, 12), { cache: "no-store" });
  if (!r.ok) throw new Error(f + " " + r.status);
  const b = await r.arrayBuffer();
  if ((await hashOf(b)) !== L[f]) throw new Error("まだ古いものが配られています: " + f); // 次に確かめるときにやり直す
  return new Response(b, { headers: { "content-type": r.headers.get("content-type") || "application/octet-stream", "x-sha": L[f] } });
}
async function fill() {
  const c = await caches.open(CACHE), olds = [];
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== CACHE && k !== BIGC && k !== OPTC) olds.push(await caches.open(k));
  for (const f of Object.keys(FILES)) if (!(await c.match(urlOf(f)))) await c.put(urlOf(f), await take(f, olds));
  const o = await caches.open(OPTC), ks = (await o.keys()).map((q) => q.url); // 前の版で使っていた人には、新しい版のものも入れておく
  for (const f of Object.keys(OPT)) if (!ks.includes(optUrl(f)) && ks.some((u) => u.startsWith(urlOf(f) + "?h="))) await o.put(optUrl(f), await take(f, [], OPT));
}
async function tellWhy(e) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: "window" })) c.postMessage({ why: String((e && e.message) || e).slice(0, 120) });
  throw e;
}
self.addEventListener("install", (e) => e.waitUntil(fill().catch(tellWhy)));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== CACHE && k !== BIGC && k !== OPTC) await caches.delete(k);
  const c = await caches.open(BIGC), ok = new Set(Object.keys(BIG).map(bigUrl)); // 使わなくなった大きなファイルを片づける
  for (const q of await c.keys()) if (!ok.has(q.url)) await c.delete(q);
  const o = await caches.open(OPTC), oo = new Set(Object.keys(OPT).map(optUrl)); for (const q of await o.keys()) if (!oo.has(q.url)) await o.delete(q);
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
  else if (has(OPT, f)) e.respondWith(caches.open(OPTC).then(async (c) => { const r = await c.match(optUrl(f)); if (r) return r; const n = await take(f, [], OPT); await c.put(optUrl(f), n.clone()); return n; }));
  else if (has(FILES, f)) e.respondWith(caches.open(CACHE).then((c) => c.match(urlOf(f))).then((r) => r || fetch(q)));
  else if (q.mode === "navigate") e.respondWith(fetch(q).catch(() => caches.open(CACHE).then((c) => c.match(urlOf("index.html"))).then((r) => r || Response.error())));
});
