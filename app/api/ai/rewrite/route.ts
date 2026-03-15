import { NextResponse } from 'next/server';
import { z } from 'zod';

import { generateAiJson } from '@/lib/ai';

const requestSchema = z.object({
    name: z.string().optional(),
    description_short: z.string().min(1),
    description_long: z.string().min(1),
});

const responseSchema = z.object({
    description_short: z.string().min(10),
    description_long: z.string().min(20),
});

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const parsed = requestSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                {
                    message: 'Неверные данные для улучшения текста',
                    details: parsed.error.flatten(),
                },
                { status: 400 },
            );
        }

        const result = await generateAiJson({
            system: 'Ты редактор карточек товаров. Верни только JSON без пояснений.',
            user: `Улучши текст для читабельности и структуры. Сохрани смысл и коммерческий стиль. Верни поля description_short и description_long.
Название: ${parsed.data.name ?? ''}
Краткое: ${parsed.data.description_short}
Длинное: ${parsed.data.description_long}`,
            schema: responseSchema,
        });

        return NextResponse.json({
            message: 'Текст улучшен',
            data: result,
        });
    } catch (error) {
        return NextResponse.json(
            {
                message: 'Не удалось улучшить текст через AI',
                details: error instanceof Error ? error.message : error,
            },
            { status: 500 },
        );
    }
}
