## 技術スタックは？

(「技術スタックは？」の節にそのまま差し替え/追記できる読み物版です)

Visual Studio Code の Extension をリリースしたこともないので、TypeScript あたりでしょ？くらいに思っていたのですが、どうせ作るならマルチプラットフォームもやってみたい。
Electron? React Native? Flutter? と AI さんに相談していたら、Tauri を提案されました。

Rust ベースで、.NET もいらないし、Windows / Mac に対応しているらしい。いいじゃん、ということで採用です。
(あとから知りましたが、OS の WebView を使うので軽くできるらしいです)

とはいえ、「VS Code 拡張」「デスクトップ」「Web」と 3 つも作るのに、それぞれ別々に書くのは嫌です。
そこで、画面とロジックを共通パッケージに寄せて、3 つのアプリから使い回す構成にしてもらいました。

```text
packages/
  schema/      # メタデータ(JSONC)の型定義
  core/        # CSVの読み書き、メタデータ更新、スタイル、ソート、検索、Undo/Redo
  ui/          # グリッド画面(React)
apps/
  vscode/      # VS Code / Antigravity 拡張
  desktop/     # Tauri デスクトップ版
  playground/  # Web版 + 10万行ベンチマーク
```

```mermaid
flowchart TD
  schema --> core --> ui
  ui --> vscode["VS Code 拡張"]
  ui --> desktop["Tauri デスクトップ"]
  ui --> playground["Web 版"]
```

つまり、機能を足せば 3 つ全部に反映される、という作りです。

### ざっくり一覧

| 役割 | 使っているもの |
|---|---|
| 言語 | TypeScript(strict)、Rust(Tauri 側) |
| 画面 | React 18、Glide Data Grid、Radix UI、lucide-react |
| CSV / メタデータ | papaparse、jsonc-parser、numfmt |
| VS Code 拡張 | Custom Editor API、esbuild、isomorphic-git、fflate |
| デスクトップ | Tauri v2(Rust: gix、zip、arboard など) |
| ビルド・テスト | pnpm workspace、Vite 6、Vitest |
| CI / 公開 | GitHub Actions、GitHub Pages(Web 版) |

### 選んだ理由と、ハマりどころ

**グリッドは Canvas で描画する(Glide Data Grid)**
10 万行を普通の HTML のテーブルで描画したらまず重くなります。Glide Data Grid は Canvas に描画するので、表示している範囲だけを描けば済み、大量行でもスクロールが軽くなります。

**CSV はきれいなまま。メタデータは jsonc-parser で書き換える**
このアプリの肝は「CSV を汚さず、サイドカーの `.metatext.jsonc` に情報を持つ」ことです。
JSONC を普通に JSON として読み書きすると、ユーザーが書いたコメントや整形が消えます。そこで `jsonc-parser` の `modify` / `applyEdits` で差分だけ書き換えて、コメントを残しています。コメントを書けるのが売りの jsonc なので、これは外せません。

**ソートで元データを触らない**
表示上のソートは、行番号の対応表(`Int32Array`)を並べ替えるだけで、CSV の行順は変えません。
CSV を Git で管理している人にとって、ソートしただけで差分が大量に出るのは困るので、こうしました。

**文字コードや改行も保存時に維持**
UTF-8 / UTF-8 BOM / Shift-JIS、LF / CRLF、区切り文字を検出して、保存時にそのまま戻します。日本語環境で CSV を扱うなら、Shift-JIS で保存し直されて文字化けするのは避けたいところです。

**UI と I/O を分離する**
`core` と `ui` は `vscode` や `@tauri-apps/*` を import しない、というルールにしています。ファイルの読み書きは `FileSystemAdapter` というインターフェース越しに行い、実装を VS Code 用、Tauri 用、ブラウザ用で差し替えます。これのおかげで、同じ画面を 3 か所で動かせています。

**履歴(Shadow Git)**
Snapshots は、親リポジトリとは関係なく独立した Git リポジトリを作る仕組みです。VS Code 側は `isomorphic-git`(JavaScript)、デスクトップ側は Rust の `gix` を使っています。パッケージング(`.metatext.zip`)は `fflate` / `zip` です。

### 開発の進め方

- パッケージ管理は pnpm のワークスペース。`minimumReleaseAge` で、公開から 24 時間たっていないバージョンは入れないようにしています(サプライチェーン攻撃対策)
- TypeScript は `strict` に加えて `noUncheckedIndexedAccess` まで有効にしています。AI さんが書くコードの型の抜けを機械的に拾ってもらうためです
- ファイルが肥大化しないよう、「500 行を超えたら分割を検討、800 行超は分割してから機能追加」というルールを `AGENTS.md` に書いてあります。`pnpm run metrics` で確認できます
- push のたびに GitHub Actions で typecheck → test → build を回しています

AI さんに任せっぱなしだとファイルがどんどん太っていくので、ルールを `AGENTS.md` に書いておくのが、いまのところ一番効いている気がします。
