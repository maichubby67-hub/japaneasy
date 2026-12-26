// Bundle each Supabase Edge Function into one file that Deno can run, so
// grading rules live only in src/domain. npm packages stay external and are
// pinned to the installed versions.
// Usage: npm run build:functions  ->  supabase/functions/dist/<name>/index.js
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { rolldown } from "rolldown";

const ROOT = path.resolve(import.meta.dirname, "..");
const FUNCTIONS_DIR = path.join(ROOT, "supabase/functions");
const DIST_DIR = path.join(FUNCTIONS_DIR, "dist");

function npmSpecifier(id) {
  const [, name, subpath] = /^((?:@[^/]+\/)?[^/]+)(\/.*)?$/u.exec(id);
  const { version } = JSON.parse(readFileSync(path.join(ROOT, "node_modules", name, "package.json"), "utf8"));
  return `npm:${name}@${version}${subpath ?? ""}`;
}

const names = readdirSync(FUNCTIONS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== path.basename(DIST_DIR))
  .map((d) => d.name);

for (const name of names) {
  const bundle = await rolldown({
    input: path.join(FUNCTIONS_DIR, name, "index.ts"),
    resolve: { alias: { "@": path.join(ROOT, "src") } },
    external: (id) => !id.startsWith(".") && !id.startsWith("@/") && !path.isAbsolute(id),
    // Zod schemas a function does not use have no side effects: leave them out.
    treeshake: { manualPureFunctions: ["z"] },
  });
  const file = path.join(DIST_DIR, name, "index.js");
  await bundle.write({ file, format: "esm", paths: npmSpecifier });
  console.log(`built ${path.relative(ROOT, file)}`);
}
