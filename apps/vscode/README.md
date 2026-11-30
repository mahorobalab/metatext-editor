# MetaText Editor

High-performance CSV, TSV, JSONL/NDJSON & Log editor and viewer for VS Code — powered by `.metatext.jsonc` sidecar metadata.

Try out the Web Playground before installing.  
Please try the "100,000 Rows Benchmark" from the hamburger menu.

[MetaText Editor Web app](https://mahorobalab.github.io/metatext-editor/app/)


Keep your raw data files clean and Git-friendly while saving column widths, cell/row styles, conditional formatting, sort order, row markers, and filter presets in an adjacent `<filename>.metatext.jsonc` file.

## Key Features

- **100k+ Rows at 60fps**: Smooth Canvas-based data grid built for large CSV, TSV, JSONL/NDJSON, and log files.
![...](https://raw.githubusercontent.com/mahorobalab/metatext-editor/main/apps/vscode/media/01_100000x10.gif)
- **Clean, Git-Friendly Sidecar (`.metatext.jsonc`)**: Never pollutes your raw CSV/JSONL/LOG files. Comments and formatting in `.metatext.jsonc` are preserved on every edit, with built-in JSON Schema validation & autocompletion.

![...](https://raw.githubusercontent.com/mahorobalab/metatext-editor/main/apps/vscode/media/02_Clean_Git-Friendly_Sidecar.png)

- **Rich Visual Styling**: 5-layer style cascade (table, columns, conditional rules, ranges, rows/cells), zebra striping, number formatting, text wrapping, and row markers with notes.

![...](https://raw.githubusercontent.com/mahorobalab/metatext-editor/main/apps/vscode/media/03_style.gif)

- **Powerful Filtering & Facets**: Instant query filtering (`col:val`, `OR`, `-not`, `>100`, `/regex/`), context rows (`grep -C`), consecutive duplicate collapse, column value facets, and reusable filter presets.

![...](https://raw.githubusercontent.com/mahorobalab/metatext-editor/main/apps/vscode/media/06_filter.gif)

- **Non-Destructive View Sort**: Sort any column in the view without mutating the underlying file order.
- **Live Tail Mode**: Follow appended lines in real time for log and JSONL files.

- **2-Layer History (Undo/Redo + Shadow Git Snapshots)**: Instant in-memory undo/redo plus persistent save snapshots stored in a lightweight local Shadow Git repository (`.metatext.history/`).

- **Portable Bundles (`.metatext.zip`)**: Open, edit, and export self-contained `.metatext.zip` archives bundling data, metadata, and optional snapshot history.

![...](https://raw.githubusercontent.com/mahorobalab/metatext-editor/main/apps/vscode/media/07_history.gif)
![...](https://raw.githubusercontent.com/mahorobalab/metatext-editor/main/apps/vscode/media/09_snapshot_shadow_git.gif)


- **Encoding & Dialect Preservation**: Automatically detects and preserves UTF-8, UTF-8 BOM, Shift-JIS, LF/CRLF, and delimiters.
- **8 Languages**: English, Japanese, Simplified Chinese, Traditional Chinese, Korean, German, French, and Spanish.

## Supported Formats

- `.csv` (Comma-Separated Values)
- `.tsv` (Tab-Separated Values)
- `.jsonl` / `.ndjson` (JSON Lines with automatic key flattening)
- `.log` (IIS W3C, Docker/JSON logs, and custom regex presets)
- `.metatext.zip` (Portable MetaText Bundle — default editor)

## Links

- **MetaText Specification & Schema**: https://mahorobalab.github.io/metatext-spec/
- **Desktop App (Microsoft Store)**: https://apps.microsoft.com/detail/9NSTR10L2L6W
- **GitHub Repository**: https://github.com/mahorobalab/metatext-editor
