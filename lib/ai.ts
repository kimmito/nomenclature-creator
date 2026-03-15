import { z } from 'zod';

const aiResponseEnvelopeSchema = z.object({
    content: z.string(),
});

type OpenAiResponse = {
    choices?: Array<{
        message?: {
            content?: string;
        };
    }>;
    error?: {
        message?: string;
    };
};

function getOpenAiConfig() {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
    const baseUrl = process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1';

    if (!apiKey) {
        throw new Error('Не задан OPENAI_API_KEY');
    }

    return {
        apiKey,
        model,
        baseUrl,
    };
}

async function requestOpenAi(system: string, user: string) {
    const { apiKey, model, baseUrl } = getOpenAiConfig();

    const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model,
            temperature: 0.2,
            response_format: {
                type: 'json_object',
            },
            messages: [
                {
                    role: 'system',
                    content: system,
                },
                {
                    role: 'user',
                    content: user,
                },
            ],
        }),
        cache: 'no-store',
    });

    const json = (await response.json()) as OpenAiResponse;

    if (!response.ok) {
        throw new Error(json.error?.message ?? 'OpenAI вернул ошибку');
    }

    return json.choices?.[0]?.message?.content ?? '';
}

export async function generateAiJson<T>({
    system,
    user,
    schema,
}: {
    system: string;
    user: string;
    schema: z.ZodType<T>;
}) {
    const rawContent = await requestOpenAi(system, user);
    const parsedEnvelope = aiResponseEnvelopeSchema.safeParse({ content: rawContent });

    if (!parsedEnvelope.success) {
        throw new Error('Некорректный формат ответа AI');
    }

    let payload: unknown;
    try {
        payload = JSON.parse(parsedEnvelope.data.content);
    } catch {
        throw new Error('AI вернул невалидный JSON');
    }

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
        throw new Error('AI вернул JSON в неверной структуре');
    }

    return parsed.data;
}
