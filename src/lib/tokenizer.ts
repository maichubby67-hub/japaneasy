import { DICTIONARY_PATH } from "@/constants/app";
import type { Tokenize } from "@/domain/workbook-source";
import { withBasePath } from "./base-path";

let ready: Promise<Tokenize> | null = null;

/** Japanese word splitter with readings. The dictionary is large, so it loads once, on first use. */
export function loadTokenizer(): Promise<Tokenize> {
  ready ??= import("kuromoji")
    .then(
      ({ default: kuromoji }) =>
        new Promise<Tokenize>((resolve, reject) => {
          kuromoji.builder({ dicPath: withBasePath(DICTIONARY_PATH) }).build((error, tokenizer) => {
            if (error) reject(error);
            else resolve((text) => tokenizer.tokenize(text));
          });
        }),
    )
    .catch((error: unknown) => {
      // Not remembered: the next file tries again.
      ready = null;
      throw error;
    });
  return ready;
}
