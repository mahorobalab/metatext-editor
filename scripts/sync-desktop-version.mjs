// apps/desktop/package.json の version を tauri.conf.json / Cargo.toml に反映する。
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), "..", "apps", "desktop");
const { version } = JSON.parse(readFileSync(resolve(desktop, "package.json"), "utf8").replace(/^\uFEFF/, ""));
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) {
  throw new Error(`Invalid version in apps/desktop/package.json: ${version}`);
}

function update(file, pattern, replacement) {
  const path = resolve(desktop, file);
  const before = readFileSync(path, "utf8");
  if (!pattern.test(before)) throw new Error(`version field not found: ${file}`);
  const after = before.replace(pattern, replacement);
  if (after !== before) writeFileSync(path, after);
  console.log(`${after !== before ? "updated" : "ok     "} ${file} -> ${version}`);
}

update("src-tauri/tauri.conf.json", /("version"\s*:\s*")[^"]*(")/, `$1${version}$2`);
// [package] セクション内の最初の version のみ置換
update("src-tauri/Cargo.toml", /(\[package\][\s\S]*?^version\s*=\s*")[^"]*(")/m, `$1${version}$2`);
