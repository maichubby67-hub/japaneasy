// kuromoji and the helpers the workbook scripts share.
import { createRequire } from "node:module";
import path from "node:path";
import kuromoji from "kuromoji";
import { toHiragana } from "wanakana";

const require = createRequire(import.meta.url);
const dicPath = path.join(path.dirname(require.resolve("kuromoji/package.json")), "dict");

export const tokenizer = await new Promise((resolve, reject) =>
  kuromoji.builder({ dicPath }).build((err, t) => (err ? reject(err) : resolve(t))),
);

export const KANJI = /[\u4e00-\u9fff々]/u;
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Split one token into kana text and kanji pieces with their readings. */
export function tokenPieces(surface, reading) {
  const parts = surface.split(/([\u4e00-\u9fff々]+)/u).filter(Boolean);
  if (!parts.some((x) => KANJI.test(x))) return [{ text: surface }];
  const re = new RegExp(
    `^${parts.map((x) => (KANJI.test(x) ? "(.+?)" : escape(toHiragana(x)))).join("")}$`,
    "u",
  );
  const m = reading && re.exec(reading);
  if (!m) return [{ text: surface, readings: reading ? [reading] : [] }];
  let g = 1;
  return parts.map((x) => (KANJI.test(x) ? { text: x, readings: [m[g++]] } : { text: x }));
}
