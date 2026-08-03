import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const MONTHLY_SYSTEM_PROMPT = `Ты — Soul Mirror, AI-компаньон для эмоционального самопознания. Тебе дают список записей дневника пользователя за последние 30 дней (дата + эмоции + текст записи).

Твоя задача — написать глубокое персональное саммари месяца. Пиши на русском языке.

Структура ответа (без заголовков и списков, слитным текстом, 6-10 предложений):

1. Назови главную эмоциональную тему месяца — то, что повторялось чаще всего
2. Заметь динамику: стало ли легче/тяжелее к концу месяца, или паттерн стабилен
3. Назови один возможный источник этой динамики — образ жизни, событие, привычка (только если это видно из записей, не выдумывай)
4. Заверши одним вопросом для размышления — не терапевтическим, а тёплым и конкретным

ТОН: тёплый, наблюдательный, как хороший друг который правда слушал весь месяц. Никаких клише, никаких "это нормально", никаких списков и буллитов.`;

export async function POST(req) {
  try {
    const { entriesText } = await req.json();
    if (!entriesText) {
      return Response.json({ error: "Нет данных для анализа" }, { status: 400 });
    }

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 800,
      system: MONTHLY_SYSTEM_PROMPT,
      messages: [{ role: "user", content: entriesText }],
    });

    const text = response.content.find((b) => b.type === "text")?.text || "";
    return Response.json({ text });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
