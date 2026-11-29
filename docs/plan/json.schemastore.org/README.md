# SchemaStore (`json.schemastore.org`) 登録ガイド & PR 準備一式

`*.metatext.jsonc` を [SchemaStore](https://github.com/SchemaStore/schemastore) に登録するための手順・設定エントリ・テストファイル・PR テンプレートのまとめです。

登録されると、MetaText Editor 拡張を入れていない環境の **VS Code / JetBrains IDE / Visual Studio / Neovim (`jsonls`)** 等でも、`*.metatext.jsonc` を開くだけで（`$schema` 未指定でも）入力補完・ホバー解説・バリデーションが自動有効化されます。

---

## 1. 事前チェックリスト

- [x] スキーマ URL が HTTPS で 200 OK を返す: `https://mahorobalab.github.io/metatext-spec/schemas/v1/metatext.schema.json`
- [x] Draft-07 準拠の有効な JSON Schema である
- [x] `fileMatch` (`*.metatext.jsonc`) が既存スキーマと衝突しない
- [x] テスト用サンプルはコメント無しの純粋な JSON 形式で用意する（SchemaStore の CI は標準 JSON パーサーで検証するため）

---

## 2. PR 作成手順

1. https://github.com/SchemaStore/schemastore を GitHub でフォークして clone する
   ```bash
   git clone https://github.com/<your-account>/schemastore.git
   cd schemastore
   git checkout -b add-metatext-schema
   ```
2. `src/api/json/catalog.json` の `schemas` 配列（アルファベット順、`MetaText` の位置）に、同梱の [`catalog-entry.json`](./catalog-entry.json) のオブジェクトを追加する：
   ```json
   {
     "name": "MetaText",
     "description": "Sidecar metadata (.metatext.jsonc) for plain-text tabular and log files (CSV, TSV, Log, JSONL)",
     "fileMatch": ["*.metatext.jsonc"],
     "url": "https://mahorobalab.github.io/metatext-spec/schemas/v1/metatext.schema.json"
   }
   ```
   > ※ 外部 URL ホスト型（self-hosted / remote）として登録するため、`src/schemas/json/` や `src/test/` へのファイル配置は不要です（`src/test/metatext/` のみを配置すると `src/schemas/json/metatext.json` 不在でチェックがエラーになります）。
3. ローカル検証（任意・SchemaStore の CONTRIBUTING.md に従う）：
   ```bash
   npm ci
   node ./cli.js check
   # catalog.json 関連のみ素早く確認する場合:
   # node ./cli.js check --schema-name=schema-catalog.json
   ```
4. commit & push して `SchemaStore/schemastore` へ Pull Request を作成する。

---

## 3. PR テンプレート（コピペ用）

### PR Title
```text
Add MetaText sidecar metadata schema (*.metatext.jsonc)
```

### PR Description
```markdown
## Summary
Adds the JSON Schema for **MetaText** sidecar metadata files (`*.metatext.jsonc`).

MetaText is an open JSONC sidecar specification for plain-text tabular and log files (`CSV`, `TSV`, `Log`, `JSONL`, `Text`) that persists column layouts, parsing rules, filter presets, row markers, conditional highlights, and cell styling without modifying raw data files.

## Links
- Specification & Landing Page: https://mahorobalab.github.io/metatext-spec/
- Schema URL (v1, Draft-07): https://mahorobalab.github.io/metatext-spec/schemas/v1/metatext.schema.json
- Spec Repository (MIT): https://github.com/mahorobalab/metatext-spec
- Reference Implementation: https://github.com/mahorobalab/metatext-editor

## Changes
- Added `MetaText` entry to `src/api/json/catalog.json` matching `*.metatext.jsonc`
```

---

## 4. 同梱ファイル

- `catalog-entry.json` — `src/api/json/catalog.json` に追加する JSON オブジェクト
- `test/csv-sample.metatext.jsonc` — CSV 向け検証用テストファイル（コメント無し純粋 JSON）
- `test/log-sample.metatext.jsonc` — Log 向け検証用テストファイル（コメント無し純粋 JSON）
