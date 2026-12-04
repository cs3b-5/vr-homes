// .spz の色の白を合わせる（点の色の平均が灰色になるように、赤・緑・青に倍率をかける）。点の数・位置は変えない
// 使い方: node tools/spz_whitebalance.mjs <in.spz> <out.spz>
// 2026/12/4: スマホ・Quest 用の軽い実写（*_lite.spz）がオレンジ寄りで、Quest で見るとさらにオレンジに見えたので作った
import fs from 'fs';
import zlib from 'zlib';
const [inp, out] = process.argv.slice(2);
const d = zlib.gunzipSync(fs.readFileSync(inp));
const n = d.readUInt32LE(8), cO = 16 + n * 9 + n, aO = 16 + n * 9, SH = 0.28209479177387814;
const toRgb = b => 0.5 + SH * ((b - 127.5) / (0.15 * 255));
const toByte = v => Math.max(0, Math.min(255, Math.round(((v - 0.5) / SH) * 0.15 * 255 + 127.5)));
const mean = () => { const s = [0, 0, 0]; let w = 0; for (let i = 0; i < n; i++) { const a = d[aO + i] / 255; for (let k = 0; k < 3; k++) s[k] += a * Math.min(1, Math.max(0, toRgb(d[cO + i * 3 + k]))); w += a; } return s.map(x => x / w); };
const m0 = mean(), g = (m0[0] + m0[1] + m0[2]) / 3, gain = m0.map(x => g / x);
for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const j = cO + i * 3 + k; d[j] = toByte(toRgb(d[j]) * gain[k]); }
const m1 = mean();
fs.writeFileSync(out, zlib.gzipSync(d, { level: 9 }));
console.log(inp, 'points', n, 'before', m0.map(x => x.toFixed(3)).join(' '), 'R/B', (m0[0] / m0[2]).toFixed(2), '-> after', m1.map(x => x.toFixed(3)).join(' '), 'R/B', (m1[0] / m1[2]).toFixed(2), 'gain', gain.map(x => x.toFixed(3)).join(' '));
