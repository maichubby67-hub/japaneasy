import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { AI_EXTRACTION_MAX_TOKENS, AI_EXTRACTION_MODEL } from "@/constants/app";
import type { DraftDefaults } from "@/domain/pdf-template";
import { DraftQuestionSchema, type DraftQuestion } from "@/domain/schemas";

// Loose shape for the model's structured output; every item is then checked
// with DraftQuestionSchema, so invalid items are dropped rather than trusted.
const AiQuestionSchema = z.object({
  kind: z.enum(["choice", "fill"]),
  prompt: z.string(),
  passage: z.string().nullable(),
  choices: z.array(z.string()),
  correctIndex: z.number().int().nullable(),
  acceptedAnswers: z.array(z.string()),
});
const AiOutputSchema = z.object({ questions: z.array(AiQuestionSchema) });

const SYSTEM_PROMPT = `You extract Japanese-language exercise questions from a teacher's own worksheet PDF for a Vietnamese JLPT N5/N4 class.
Return every exercise question in reading order.
- Copy the Japanese text of each question and its options exactly as printed; do not translate or rewrite.
- Use "choice" when the question lists options, with the options in "choices" and the 0-based index of the right option in "correctIndex".
- Use "fill" when the student must write the answer; put every acceptable answer (kana and kanji forms) in "acceptedAnswers".
- If the worksheet has an answer key, use it. If not, give the answer a Japanese teacher would mark correct; the teacher will review every question.
- Put a reading passage that several questions share in "passage" of each of those questions; otherwise null.
- Skip instructions, headings, page numbers and anything that is not a question.`;

export async function extractWithAi(pdf: Uint8Array, defaults: DraftDefaults): Promise<DraftQuestion[]> {
  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: AI_EXTRACTION_MODEL,
    max_tokens: AI_EXTRACTION_MAX_TOKENS,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM_PROMPT,
    output_config: { format: betaZodOutputFormat(AiOutputSchema) },
    messages: [
      {
        role: "user",
        content: [
          {
            type: "document",
            source: {
              type: "base64",
              media_type: "application/pdf",
              data: Buffer.from(pdf).toString("base64"),
            },
          },
          { type: "text", text: "Extract the exercise questions from this worksheet." },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) return [];
  return response.parsed_output.questions.flatMap((q) => {
    const candidate =
      q.kind === "choice"
        ? { ...defaults, kind: q.kind, prompt: q.prompt, choices: q.choices, correctIndex: q.correctIndex }
        : { ...defaults, kind: q.kind, prompt: q.prompt, acceptedAnswers: q.acceptedAnswers };
    const parsed = DraftQuestionSchema.safeParse(
      q.passage ? { ...candidate, passage: q.passage } : candidate,
    );
    return parsed.success ? [parsed.data] : [];
  });
}
