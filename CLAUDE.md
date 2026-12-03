# VR Homes — 引き継ぎメモ（Claude Code 用）

情報システム科3年B組 5班の卒業研究。**ブラウザだけで部屋の中を歩ける、不動産のVR内見サイト**。
担当者はしま。やりとりはくだけた日本語で、すぐ使える完成したコードを渡す。

## 大事な方針
- いらない機能は消して、**使いやすさとわかりやすさを一番**にする。
- VR内見は **Webだけ**（Babylon.js）。Unity（FloorPlayVR6）への受け渡しはもう使わない。
- スマホ対応は必須。PC・スマホ・Meta Quest・スマホ用VRゴーグルで動くこと。
- 秘密の値（SESSION_SECRET・SETUP_KEY・ADMIN_CODE・MASTER_CODE）は **Lambda の環境変数だけ**。コードやチャットに書かない。
- 管理者のパスワードを Claude が入力することはしない。ログインと「登録する」はしまが押す。

## 公開・リポジトリ
- GitHub: `cs3b-5/vr-homes`（**公開リポジトリ**。秘密は入れない）
- 公開サイト: https://cs3b-5.github.io/vr-homes/ （main から GitHub Pages で自動公開）
- 進め方: ブランチを作る → PR → main にマージ（しまの了承済み）。
- **サイトのファイルを変えたら `sw.js` の `CACHE_NAME` の数字を1つ上げる**（今は `vr-homes-v52`）。上げないと古い画面が出る。
- Lambda（`lambda_function.py`, Python）は **このリポジトリに入っていない**。最新版は AWS のコンソールにある。学校のAWSルートアカウントしかない。
- Lambda を直すとき: しまが `AWSCode/` にコードを置く（`.gitignore` 済み）→ Claude が直したファイルを作る → しまがコンソールに貼って Deploy。アクセスキーは絶対にコードに書かない。

## ファイル
| ファイル | 中身 |
|---|---|
| `index.html` | サイト本体（画面の骨組み） |
| `app.js` | 本体の処理（物件・ログイン・地図・物件フォーム・実写データの下ごしらえ `processSpz` / `plyToSpz`） |
| `features.js` | 追加機能（予約・間取りから探す・物件フォームの使いやすさ・トップの「学校の1号館を体験する」・学校デモの登録 `?demo=school` など） |
| `theme.css` / `site.css` | 見た目 |
| `vr-viewer.html` | VRビューア（Babylon.js 9.29）。最初に見えるボタンは 模型・測る・家具・日当たり（＋上の「間取りで見る／実写」）。地図・ツアー・チェック・360° は「もっと見る」の中。実写・位置合わせ・スマホVR・WebXR |
| `floor-editor.html` | 間取りエディタ（間取り図の画像から自動で作る、OCRは tesseract.js） |
| `mascot.js` | キャラ「やどかりん」の SVG |
| `demo/` | 学校のデモ（1号館3階の間取り `1gokan_3F.json`、ホールの実写 `1gokan_hall2.spz`。古い `1gokan_hall.spz` は消した。まだ古い方を指す物件は `features.js` の `fixOldSplat` で新しい方と正しい位置に切り替わる） |
| `poster/` | 卒研ポスター（A1）。下に説明 |
| `docs/` | 発表・展示の資料（`アンケート案.md`・`実機チェック表.md`・`技術の説明.md`） |

間取りデータ: 50px = 1m。部屋は `wx,wy,ww,wh`（長方形）か `vertices`（多角形、斜めの壁OK）。開口は `wall`（North/East/South/West）か `edgeIndex`。

## 実写（ガウシアンスプラット）
- 入れられる形式: **.spz**（Scaniverse で「Splat」を選んで撮る）と **.ply**（PCソフトで作った3DGS形式）。.ply はブラウザで .spz に変換してから登録。
- .usdz（Mesh）や SPZ v4（Postshot の新形式）は不可。PCソフトからは .ply で書き出す。
- 位置合わせは自動（床の高さ → 壁の向き → 間取りの壁と一番重なる位置）。「撮った部屋」を選ぶとその部屋の中だけで合わせる。
- Scaniverse のスキャンはモヤが出やすい。きれいにするなら、スマホで動画（2〜3分）→ PCの GPU（しまのPCは RTX 3060）で Spirula Studio か RealityScan→Brush → .ply。
- **作業場所は D ドライブ**（2026/12/1 から。C がいっぱいになったため）。撮った写真は `D:\vr-homes\img\171`・`172`（RealityScan が落ちたので半分にした `172_half` も）・`176`・`ホール_1`、RealityScan の書き出しは `D:\vr-homes\Real\output\<部屋>`（今は `171` と `ho-ru` が済み。`172` は落ちて書き出しなし、`176` はまだ）、Brush 本体は `D:\vr-homes\Real\brush-app-x86_64-pc-windows-msvc`、Brush の結果は `D:\vr-homes\Real\out`（今は `171_30000.ply` と `hall_30000.ply`。どちらもまだサイトに入れていない）。`D:\vr-homes` はリポジトリを丸ごとコピーしたものだが、**コードを直すのは C の方だけ**。C には写真や書き出しを置かない（1回の書き出しで数GB〜数十GBになる）。
- RealityScan → Brush の手順: Align → Export → **Registration → COLMAP**（画像も書き出す。JPG にする。PNG だと1枚60MBになる）→ `<部屋>/images/` と `<部屋>/sparse/0/`（cameras・images・points3D の .txt）ができる → Brush: `brush_app.exe D:\vr-homes\Real\output\<部屋> --with-viewer --max-splats 2000000 --export-path D:\vr-homes\Real\out --export-name <部屋>_{iter}.ply` → 最後の `_30000.ply` をサイトに入れる。RealityScan の **Model の書き出し（メッシュの .ply）は使えない**。172教室は645枚のうち435枚が位置合わせできた。
- **RealityScan→Brush の .ply は大きさがメートルでなく、向きも傾いている**（サイトの変換は「1単位=1m・床が水平」のつもり）。2026/11/28 のホール（写真164枚、`img/` はリポジトリに入れない）は、床・天井・壁の面を探して水平にし、ホールの幅 5.12m と天井 3m から 0.36倍してから .spz にした（60万点・9.6MB）。間取りの位置は {x:11.077, y:0, z:-34.942, rotY:0.38, flip:true}。ベンチが東の壁の南側（ベランダの窓の横）に来るのが正しい向き。
- v48 から、サイトの .ply 変換（`levelSplat`）が同じことを自動でやる：床・天井・壁の面を探して水平にし、間取りの天井の高さ（なければ2.4m）で大きさをそろえる。間引きは「不透明度×見かけの面積」が大きい点から残す（均等に間引くと穴だらけで暗くなる）。
- ホールのような長方形の部屋は、自動の位置合わせで **180°逆**になることがある。「撮った部屋」を選んで合わせたあと、ベンチや窓の位置で向きを確かめ、違えば「90°回す」を2回。
- デモ物件（id 488）は 2026/11/28 に `demo/1gokan_hall2.spz` と上の位置で保存し直した。
- 実写の軽さ（v50）: 重さはほぼ点の数に比例する。ビューアで、スマホ10万点・Quest 15万点・PC 35万点まで減らして表示（目立つ点から残す）。スマホの実写は解像度1倍まで、かくかくしたら自動でさらに下げる。VRゴーグルの画面は0.7倍。
- 部屋ごとの実写（v52）: 1つの物件に実写をいくつでも入れられる（教室・廊下・ホールを別々に撮ったとき）。物件には `splats: [{url, transform, room}]`（`room` は間取りの部屋の名前）で保存し、1つ目は前からの `splatURL` / `splatTransform` にも入れる。フォームで実写ごとに「撮った部屋」を選んで位置合わせする（ファイル名に部屋の名前が入っていれば自動で選ぶ）。ビューアは今いる部屋の実写だけを表示して、実写のない部屋は間取りで見せる。点の多い部屋（廊下から教室まで続けて撮ったときなど）もその実写の部屋になる。読み込んだ実写はスマホ・Quest 2つ・PC 4つまで覚えておく（1つずつの点の上限は上と同じ）。

## ポスター（`poster/`）
- `poster.html` → `VR_Homes_ポスター_A1.pdf`。A1縦（594×841mm）、提出はPDF。載せるのはシステム名・概要・クラス名と班番号だけ（氏名は載せない）。
- 画像はすべて印刷で 300dpi 以上（`assets/`）。影（box-shadow）はPDFで粗い画像になるので使わない。
- はみ出す飾りがあると Chrome が中身を縮めるので、`html, body { overflow: hidden }` は消さない。
- PDFを作る: `cd poster/tools` → `npm i playwright` → `npx playwright install chromium` → `node make_pdf.js`
- 画面を撮り直す: `python demo_plan.py` → `python draw_madori.py` → `node capture.js vr`（`ed` `phone` `yk` `feat` も）。サイトをローカルで動かさなくても、リポジトリの中のファイルを直接開いて撮る。

## 予定（2026年度）
- 11月末: ポスター提出・システム制作完了 / 12/4: プレ展示 / 12月中: 紹介動画提出（1分の動画は作成済み）
- 1/22: 中間発表（システム・ポスター・動画・アンケート） / 2/4: 展示会
- アンケートは案だけ（`docs/アンケート案.md`）。Googleフォームはまだ。

## これからやること
- ホールの実写の天井・床のモヤを減らす（撮り直すなら天井と床もゆっくり撮る）
- スマホVR・iPhone・Android・Quest を実機で確認
- 展示会用のアンケート（案は `docs/アンケート案.md`。Googleフォームを作ってURLを入れる）

## 2026/11/28 の整理（`卒研_必要と不要リスト.md` でチェックした項目）
- 消した: 間取り診断、一緒に内見（物件ページのボタン・VRの「一緒に」・`?live=`・予約の「オンラインで一緒にVR内見」）、ルートの重複画像（`doll/furn/live/measure/sun.webp`。使うのは `img/` の方）、`img/live.webp`、`demo/1gokan_hall.spz`。
- 追加: トップの「学校の1号館を体験する」（ログインもサーバーも使わず、`demo/` のファイルからすぐ VR が開く）。アンケートのリンクの場所（`index.html` の `id="he-survey"` の `href` に URL を入れると出る）。
- 管理者の物件フォームは、最初は必ず入れる項目（物件名・間取り・住所・エリア・家賃・間取り（VR））だけ。「くわしく入れる」で全部出る。編集・下書きを戻す・学校デモのときは最初から全部出る。
- Lambda の `liveCreate` `liveInfo` `liveSync` `liveEnd` は 2026/11/29 に消した（しまが Deploy）。`splats` は保存の前に中身をそろえる（https の URL・位置・部屋の名前）。
