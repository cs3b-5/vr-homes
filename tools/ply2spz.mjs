// サイト(app.js)と同じ .ply → .spz 変換を Node で動かす
// 使い方: node --max-old-space-size=12000 tools/ply2spz.mjs <app.js> <in.ply> <out.spz> <点の数> [天井m] [くらべる.spz] [向きをそろえる.ply]
//   くらべる.spz: 付けると、できた .spz と中身が同じか出す（使わないときは - ）
//   向きをそろえる.ply: 同じ写真の位置合わせ(COLMAP)から作り直した .ply のとき、前の .ply で決めた
//     「水平・床の高さ・大きさ」をそのまま使う。こうすると schoolSplats() の位置をそのまま使える。
import fs from 'fs';
import zlib from 'zlib';
const [appJs, inPly, outSpz, maxPts, ceil = '3', cmp, levelFrom] = process.argv.slice(2);
const src = fs.readFileSync(appJs, 'utf8');
const a = src.indexOf('async function gunzipBytes'), b = src.indexOf('/* ── 物件フォーム: 実写データ');
let code = src.slice(a, b);
const hook = 'const lv = opts.level === false ? null : levelSplat(';
if (!code.includes(hook)) throw new Error('app.js の plyToSpz が変わっています: ' + hook);
code = code.replace(hook, 'const lv = opts.levelFix ? opts.levelFix : opts.level === false ? null : levelSplat(');
const lib = new Function(code + '\nreturn { plyToSpz, processSpz };')();
const readAB = p => { const buf = fs.readFileSync(p); return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength); };
let levelFix = null;
if (levelFrom) {
  await lib.plyToSpz(readAB(levelFrom), { ceilH: +ceil });
  levelFix = lib.plyToSpz.lastLevel;
  if (!levelFix) throw new Error(levelFrom + ' で床・天井が見つかりませんでした');
  console.log('向きをそろえる:', levelFrom, 's=' + levelFix.s);
}
const t0 = Date.now();
const spz = await lib.plyToSpz(readAB(inPly), { ceilH: +ceil, levelFix });
console.log('level', JSON.stringify(lib.plyToSpz.lastLevel && { s: lib.plyToSpz.lastLevel.s, h: lib.plyToSpz.lastLevel.height }), ((Date.now() - t0) / 1000).toFixed(0) + 's');
const r = await lib.processSpz(spz, { maxPoints: +maxPts });
fs.writeFileSync(outSpz, Buffer.from(await r.blob.arrayBuffer()));
console.log('points', r.info.pointsIn, '->', r.info.pointsOut, 'bytes', r.info.bytesOut, 'box', JSON.stringify(r.info.box));
if (cmp && cmp !== '-') {
  const A = zlib.gunzipSync(fs.readFileSync(cmp)), B = zlib.gunzipSync(fs.readFileSync(outSpz));
  console.log('same as', cmp, ':', A.equals(B), A.length, B.length);
}
