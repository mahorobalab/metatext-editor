# MetaText Editor 技術スタックまとめ

MetaText Editor は、CSV / TSV / JSONL / ログを Git フレンドリーなまま編集・閲覧できるエディタです。レイアウト・スタイル・ソート順・列メタデータは、隣接する JSONC サイドカーファイル(`<filename>.metatext.jsonc`)に保存します。目標は 10 万行以上を 60fps で扱うことです。

## 全体構成

pnpm workspace によるモノレポです。UI とロジックを共通パッケージに集約し、3 つのアプリ(VS Code 拡張、デスクトップ、Web プレイグラウンド)から使い回します。

```text
packages/
  schema/      # metatext.schema.json に対応する TypeScript 型
  core/        # CSV 解析/シリアライズ、JSONC パッチ、スタイル解決、ソート、検索、Undo/Redo
  ui/          # React + Glide Data Grid(Canvas)の共通エディタコンポーネント
apps/
  vscode/      # VS Code / Antigravity カスタムエディタ拡張
  desktop/     # Tauri v2 デスクトップアプリ(Windows / macOS)
  playground/  # Vite 開発用プレイグラウンド兼 10 万行ベンチマーク(Web 版の土台)
```

```mermaid
flowchart TD
  schema --> core --> ui
  ui --> vscode
  ui --> desktop
  ui --> playground
```

## 言語・ビルド・開発基盤

| 領域 | 採用技術 |
|---|---|
| 言語 | TypeScript 5.8(`strict`、`noUncheckedIndexedAccess`、ES2022、Bundler 解決)、Rust(edition 2021) |
| パッケージ管理 | pnpm 11 workspace(`minimumReleaseAge: 1440` でサプライチェーン対策) |
| ランタイム | Node.js 22 |
| バンドラ | Vite 6(Web / デスクトップ / webview)、esbuild 0.25(VS Code 拡張本体) |
| テスト | Vitest(`core`、`ui`、`vscode`)、`@vitest/coverage-v8` |
| CI/CD | GitHub Actions(`ci.yml`: typecheck → test → build、`deploy-pages.yml`: GitHub Pages 公開) |

## パッケージ別

### `@metatext-editor/schema`
- 外部依存なし。JSON Schema(`docs/schema/metatext.schema.json`)に対応する型定義のみを持つ。
- スキーマは `scripts/sync-schema.mjs` で別リポジトリ `metatext-spec` から同期する。

### `@metatext-editor/core`(UI 非依存のロジック)
- **papaparse**: CSV のパース
- **jsonc-parser**: コメントと書式を保持した JSONC 更新(`modify` / `applyEdits`)
- **numfmt**: 数値フォーマット
- 自前実装: 方言検出(文字コード `utf-8` / `utf-8-bom` / `shift-jis`、改行 `lf` / `crlf`、区切り文字)、5 層スタイルカスケード、`Int32Array` による非破壊ビューソート、検索、コマンド方式の Undo/Redo、`FileSystemAdapter` インターフェース

### `@metatext-editor/ui`(共通 UI)
- **React 18** と **@glideapps/glide-data-grid**(Canvas 描画で大量行を高速化)
- **Radix UI**(`react-dialog`、`react-switch`)、**lucide-react**(アイコン)
- **marked**(Markdown 描画)、**lodash**

## アプリ別

### VS Code 拡張(`apps/vscode`)
- VS Code ^1.85 の **Custom Editor API**(`*.csv` `*.tsv` `*.jsonl` `*.ndjson` `*.log` と `*.metatext.zip`)
- 拡張本体: esbuild で CJS にバンドル。webview: Vite + React
- **isomorphic-git**: Git 連携、**fflate**: zip(bundle)処理
- 配布: `@vscode/vsce` による VSIX パッケージ、JSONC スキーマ補完
- 多言語: `package.nls.json` / `package.nls.ja.json`

### デスクトップ(`apps/desktop`)
- **Tauri v2**(`@tauri-apps/api`、`plugin-dialog`)に Vite + React のフロントエンドを載せる。ウィンドウはフレームレス。
- Rust クレート:
  - `tauri` / `tauri-plugin-dialog`
  - `serde` / `serde_json`
  - `arboard`(クリップボード)
  - `gix`(Git)
  - `zip`

### プレイグラウンド(`apps/playground`)
- Vite + React。**fflate** で zip を扱う。
- 10 万行ベンチマークと Web 版の土台を兼ねる。GitHub Pages へデプロイ。

## 設計上のルール
1. **I/O の厳格な抽象化**: `core` と `ui` は `vscode` や `@tauri-apps/*` を import しない。ファイル I/O はすべて `FileSystemAdapter` 経由。
2. **JSONC はコメント保持で更新**: 常に `patchMetaJsonc()` を使う。
3. **ソートは非破壊**: 元の行順は変えない。
4. **方言の保持**: 保存時に文字コード・改行・区切り文字を維持する。
5. **5 層スタイル**: `table` → `columns` → `rules` → `ranges` → `rows` / `cells`
6. **ファイル分割基準**: 目安 300〜500 行、800 行超は分割必須(上限 1,000 行)。`pnpm run metrics` で確認する。

## 主なコマンド

```powershell
pnpm.cmd install
pnpm.cmd typecheck
pnpm.cmd test
pnpm.cmd dev            # プレイグラウンド(15173)
pnpm.cmd dev:desktop    # Tauri(15174)
pnpm.cmd package:vsix   # VSIX 作成
pnpm.cmd build:pages    # GitHub Pages 用ビルド
```
