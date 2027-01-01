'use strict';
// PDFを画面に描くための読み込み。日本語の字の対応表（lib/pdf-data.js）を渡さないと、日本語だけが画面から消える
const fromB64=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
class LocalCMaps{async fetch({name}){const b=self.PDF_CMAPS&&self.PDF_CMAPS[name];if(!b)throw new Error('文字の対応表がありません: '+name);return{cMapData:fromB64(b),compressionType:1};}}
class LocalFonts{async fetch({filename}){const b=self.PDF_FONTS&&self.PDF_FONTS[filename];if(!b)throw new Error('記号のフォントがありません: '+filename);return fromB64(b);}}
const PDF_OPTS={isEvalSupported:false,enableXfa:false,CMapReaderFactory:LocalCMaps,StandardFontDataFactory:LocalFonts,useWorkerFetch:false};
self.openPdf=(bytes,more)=>pdfjsLib.getDocument({data:bytes.slice(),...PDF_OPTS,...more}).promise;
