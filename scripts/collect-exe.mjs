// Tauri が生成した exe を dist/ にコピーする。
import { copyFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = resolve(root, "apps/desktop/src-tauri/target/release/MetaTextEditor.exe");
const out = resolve(root, "dist");
mkdirSync(out, { recursive: true });
copyFileSync(src, resolve(out, "MetaTextEditor.exe"));
console.log("copied MetaTextEditor.exe -> dist/");