// Tauri が生成した .msi のうち、現在の version のものだけを dist/ にコピーする。
// 古い version の .msi は bundle 出力先・dist/ の両方から削除する。
import { readdirSync, readFileSync, copyFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = resolve(root, "apps/desktop/src-tauri/target/release/bundle/msi");
const out = resolve(root, "dist");
const { version } = JSON.parse(
  readFileSync(resolve(root, "apps/desktop/package.json"), "utf8").replace(/^\uFEFF/, ""),
);
const isCurrent = (f) => f.includes(`_${version}_`);

mkdirSync(out, { recursive: true });
for (const dir of [src, out]) {
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".msi") && !isCurrent(f))) {
    rmSync(resolve(dir, f));
    console.log(`removed old ${f}`);
  }
}
const files = readdirSync(src).filter((f) => f.endsWith(".msi") && isCurrent(f));
if (files.length === 0) throw new Error(`No ${version} .msi found in ${src}`);
for (const f of files) {
  copyFileSync(resolve(src, f), resolve(out, f));
  console.log(`copied ${f} -> dist/`);
}