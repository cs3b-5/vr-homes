// サイト(app.js)と同じ .ply → .spz 変換を Node で動かす
// 使い方: node conv.mjs <app.js> <in.ply> <out.spz> <maxPoints> [ceilH] [compareWith.spz]
import fs from 'fs';
import zlib from 'zlib';
const [appJs, inPly, outSpz, maxPts, ceil = '3', cmp] = process.argv.slice(2);
const src = fs.readFileSync(appJs, 'utf8');
const a = src.indexOf('async function gunzipBytes'), b = src.indexOf('/* ── 物件フォーム: 実写データ');
const lib = new Function(src.slice(a, b) + '\nreturn { plyToSpz, processSpz };')();
const t0 = Date.now();
const buf = fs.readFileSync(inPly);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const spz = await lib.plyToSpz(ab, { ceilH: +ceil });
console.log('level', JSON.stringify(lib.plyToSpz.lastLevel && { s: lib.plyToSpz.lastLevel.s, h: lib.plyToSpz.lastLevel.height }), ((Date.now() - t0) / 1000).toFixed(0) + 's');
const r = await lib.processSpz(spz, { maxPoints: +maxPts });
fs.writeFileSync(outSpz, Buffer.from(await r.blob.arrayBuffer()));
console.log('points', r.info.pointsIn, '->', r.info.pointsOut, 'bytes', r.info.bytesOut, 'box', JSON.stringify(r.info.box));
if (cmp) {
  const A = zlib.gunzipSync(fs.readFileSync(cmp)), B = zlib.gunzipSync(fs.readFileSync(outSpz));
  console.log('same as', cmp, ':', A.equals(B), A.length, B.length);
}
