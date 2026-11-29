# ユーザー定義マニフェスト（プリセット / プロファイル）設計メモ

## 1. 背景・目的

開発中は組み込みプリセット（例: `LOG_PRESETS`）やパーサー定義をコード側で増やせるが、リリース後はエンドユーザーが以下のようなケースを自力で扱えるようにしたい。

- `|`（パイプ）区切りの `.txt` や独自拡張子のファイルをテーブル表示したい
- 社内で出力される独自形式のログや固定フォーマットのファイルに、毎回同じ列定義・ハイライト・フィルタを適用したい
- 作った定義を別ファイルにも使い回したり、チーム内で共有したりしたい

---

## 2. 基本方針：独立した「定義エディタ画面」は作らず、既存UIを拡張する

ゼロから専用の「マニフェスト定義IDE」を別画面で作ると実装・保守コストが大きく、ユーザーにとっても「設定のためだけに別画面を開く」負担が増える。

MetaText Editor にはすでに `.metatext.jsonc` というオープンな設定フォーマットと GUI 設定パネルがあるため、**「普段どおりファイルを開いて GUI で調整した結果（`.metatext.jsonc`）を、そのままテンプレートとして保存・再利用できる」** 導線にするのが最も自然でコスト対効果が高い。

- **非エンジニア**: サンプルファイルを 1 つ開き、GUI（`FileSettingsTab` や書式・ルール設定）で見た目を整えて「プリセット保存」するだけ
- **エンジニア / 上級者**: 既存の `.metatext.jsonc` 編集パネルや外部エディタ（`$schema` による補完・バリデーション付き）で細かく記述可能

---

## 3. 現状のコードベースとギャップ

### すでにできていること
- **スキーマ & コアパーサーの対応**:
  - `metatext-spec/schemas/v1/metatext.schema.json` の `csv.delimiter` で `","`, `"\t"`, `";"`, `"|"` が定義済み
  - `packages/core/src/csv.ts`（`detectDelimiter` / `parseCsvBytes`）が `|` 区切りの自動判定・パース・シリアライズに対応済み
  - `packages/core/src/jsonl.ts`（`detectTargetFormat`）が `.jsonl` / `.ndjson` / `.tsv` / `.log` 以外の拡張子（`.txt` 等）をデフォルトで `csv` として扱う
- **GUI 設定タブ**:
  - `packages/ui/src/dialogs/FileSettingsTab.tsx` で、`log` / `text` 形式のプリセット選択、`linePattern`、`columnNames`、`multilinePattern` を GUI から編集可能
- **JSONC 直接編集パネル**:
  - `apps/desktop/src/components/MetaJsoncSidePanel.tsx` / `packages/ui/src/editor/components/RightSidePanel.tsx` で `.metatext.jsonc` を直接編集可能
- **組み込みプリセット**:
  - `packages/core/src/logPresets.ts` に `LOG_PRESETS` があり、サンプル行からの自動判定・手動選択に対応

### 不足している部分（ギャップ）
1. `FileSettingsTab` に **`format` の切り替え** や **`csv.delimiter`（`,` / `\t` / `;` / `|`）の選択 UI** がまだ無い（スキーマとパーサーは対応済みだが GUI に露出していない）。
2. あるファイルで作った `.metatext.jsonc` の設定を、**別のファイルへ再利用する「ユーザー定義プリセット（プロファイル）」機能**が無い。
3. VS Code 拡張（`apps/vscode/package.json`）の `customEditors` 登録は `*.csv`, `*.tsv`, `*.jsonl`, `*.ndjson`, `*.log` のみで、`*.txt` などはコマンド `metatext.openWithEditor` 経由で開く必要がある（Desktop アプリのファイルダイアログには `txt` も含まれている）。

---

## 4. 段階的な実装プラン

### Phase 1: `FileSettingsTab` にフォーマット / 区切り文字 UI を追加する（最小コスト）
開いている 1 ファイルに対して、GUI だけで `|` 区切りテキスト等を正しく表示できるようにする。

- `FileSettingsTab.tsx` に以下を追加する:
  - `format` セレクト（`csv` / `tsv` / `jsonl` / `log` / `text`）
  - `csv` / `tsv` 選択時の `csv.delimiter` セレクト（`,` / `\t` / `;` / `|`）
- 変更時は `patchMeta(['format'], ...)` および `patchMeta(['csv', 'delimiter'], ...)` で `.metatext.jsonc` に保存し、即座に再パースする。
- これにより、`.txt` を開いて「形式: CSV / 区切り: `|`」を選ぶだけで即テーブル表示・保存が可能になる。

### Phase 2: ユーザープリセット（プロファイル）の保存・適用機能
「毎日出力される `export_YYYYMMDD.txt` に同じ定義を当てたい」といったニーズに対応する。

- **保存するもの（`.metatext.jsonc` の再利用可能なサブセット）**:
  - `format`, `readOnly`, `csv`, `jsonl`, `log`, `table`, `columns`, `rules`, `styles`, `view.filterPresets` など
  - ※ 個別行に依存する `rows` / `cells` / `comments` / `view.markers` 等はデフォルトでは除外（またはオプション扱い）
- **保存先（アプリ側ユーザー設定）**:
  - Desktop: アプリ設定ファイル（Tauri app data 等）
  - Web / Playground: `localStorage`
  - VS Code: `globalState` または `settings.json`
- **主な UX**:
  1. **現在の設定をプリセットとして保存**: `FileSettingsTab` やヘッダーメニューから「現在の定義をプリセット保存」で名前を付けて登録
  2. **プリセットを適用**: 別ファイルを開いた状態でプリセット一覧から選択すると、現在の `.metatext.jsonc` にマージ / 上書き適用
  3. **（発展）ファイル名パターンによる自動適用**: `*.psv` や `export_*.txt` のような glob / 正規表現パターンをプリセットに紐づけ、サイドカー未作成のファイルを開いた際に自動適用（または「このプリセットを適用しますか？」と提案）

### Phase 3: 定義の共有・配布（インポート / エクスポート）
開発者が定義を増やさなくても、ユーザーやチーム内で定義を配れるようにする。

- ユーザープリセットを単一の `.json` / `.jsonc` ファイルとして **エクスポート / インポート** する機能を追加する。
- エクスポートされたファイルにも `$schema` を付与しておき、VS Code 等で直接編集・レビューできるようにする。
