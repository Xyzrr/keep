import OpenAI from "openai";
import { env } from "@/lib/env";

export const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

export async function embedTexts(inputs: string[]) {
  if (inputs.length === 0) {
    return [] as number[][];
  }

  const response = await openai.embeddings.create({
    model: env.OPENAI_EMBEDDING_MODEL,
    input: inputs
  });

  return response.data.map((item) => item.embedding);
}
