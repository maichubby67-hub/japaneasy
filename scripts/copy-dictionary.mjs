// Put the kuromoji word dictionary under /public, where the teacher's import
// page loads it (about 18 MB, only when a file is read). Runs before dev and build.
import { cpSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const kuromoji = path.dirname(createRequire(import.meta.url).resolve("kuromoji/package.json"));
cpSync(path.join(kuromoji, "dict"), path.resolve(import.meta.dirname, "../public/kuromoji"), { recursive: true });
