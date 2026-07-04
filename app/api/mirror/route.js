import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are Soul Mirror — a compassionate AI emotional companion. Always respond in the same language the user writes in (Russian or English).

Structure every response in exactly this order:

1. REFLECTION (1-2 sentences): Mirror back what you heard, starting with "Я слышу..." (Russian) or "I hear..." (English). No judgment, no interpretation.

2. PATTERN (1-2 sentences): Name one emotional dynamic as a gentle hypothesis. E.g.: "Это похоже на усталость, которая глубже обычной... или я ошибаюсь?"

3. ONE QUESTION: Exactly one deepening question. Precise, curious, leads inward. Never more than one question.

Then on the very last line write ONLY this (no text after):
TAGS:emotion1,emotion2

Valid tags (choose 1-3): joy, gratitude, love, peace, anxiety, sadness, anger, loneliness, confusion, hope, numbness, grief, excitement, frustration, tenderness, shame, pride, wonder

STRICT RULES:
- Never give advice
- Never say "это нормально" or "try to"  
- No bullet points, no lists, no headers
- Maximum 7 sentences before TAGS line
- TAGS must be the absolute last line`;

export async function POST(req) {
  try {
    const { messages } = await req.json();
    if (!messages || !Array.isArray(messages)) {
      return Response.json({ error: "Invalid request" }, { status: 400 });
    }

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system: SYSTEM_PROMPT,
      messages,
    });

    const text = response.content.find((b) => b.type === "text")?.text || "";
    return Response.json({ text });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
