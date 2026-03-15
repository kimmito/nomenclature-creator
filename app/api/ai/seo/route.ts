import { NextResponse } from 'next/server';
import { z } from 'zod';

import { generateAiJson } from '@/lib/ai';

const requestSchema = z.object({
    name: z.string().min(2),
    type: z.string().optional(),
    description_short: z.string().optional(),
});

const responseSchema = z.object({
    seo_title: z.string().min(3),
    seo_description: z.string().min(10),
    seo_keywords: z.array(z.string().min(1)).min(1),
});

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const parsed = requestSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                {
                    message: 'Неверные данные для генерации SEO',
                    details: parsed.error.flatten(),
                },
                { status: 400 },
            );
        }

        const result = await generateAiJson({
            system: 'Ты помощник e-commerce. Верни только JSON без пояснений.',
            user: `Сгенерируй SEO для карточки товара. Поля в ответе: seo_title, seo_description, seo_keywords (массив строк).
Название: ${parsed.data.name}
Тип: ${parsed.data.type ?? ''}
Краткое описание: ${parsed.data.description_short ?? ''}
Тон: деловой, понятный, без кликбейта.`,
            schema: responseSchema,
        });

        return NextResponse.json({
            message: 'SEO сгенерировано',
            data: result,
        });
    } catch (error) {
        return NextResponse.json(
            {
                message: 'Не удалось сгенерировать SEO через AI',
                details: error instanceof Error ? error.message : error,
            },
            { status: 500 },
        );
    }
}
