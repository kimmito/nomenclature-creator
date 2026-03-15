import { NextResponse } from 'next/server';
import { z } from 'zod';

import { generateAiJson } from '@/lib/ai';
import { categoryOptions, globalCategoryOptions, unitOptions } from '@/lib/nomenclature';

const requestSchema = z.object({
    name: z.string().min(2),
});

const responseSchema = z.object({
    code: z.string().min(2),
    manufacturer: z.string().min(2),
    tags: z.array(z.string().min(1)).min(1),
    description_short: z.string().min(10),
    seo_title: z.string().min(3),
    seo_description: z.string().min(10),
    seo_keywords: z.array(z.string().min(1)).min(1),
    category: z.number().int().positive(),
    global_category_id: z.number().int().positive(),
    unit: z.number().int().positive(),
    reason: z.string().min(3),
});

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const parsed = requestSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                {
                    message: 'Неверные данные для автозаполнения',
                    details: parsed.error.flatten(),
                },
                { status: 400 },
            );
        }

        const categoryList = categoryOptions.map((c) => `${c.value}: ${c.label}`).join(', ');
        const globalCategoryList = globalCategoryOptions.map((c) => `${c.value}: ${c.label}`).join(', ');
        const unitList = unitOptions.map((u) => `${u.value}: ${u.label}`).join(', ');

        const result = await generateAiJson({
            system: 'Ты ассистент карточек товаров. Верни только JSON без пояснений.',
            user: `Заполни поля карточки по названию товара.
Название: ${parsed.data.name}
Допустимые category: ${categoryList}
Допустимые global_category_id: ${globalCategoryList}
Допустимые unit: ${unitList}
Верни только поля: code, manufacturer, tags, description_short, seo_title, seo_description, seo_keywords, category, global_category_id, unit, reason.
Правила: category/global_category_id/unit выбирай только из допустимых id.`,
            schema: responseSchema,
        });

        return NextResponse.json({
            message: 'Автозаполнение выполнено',
            data: result,
        });
    } catch (error) {
        return NextResponse.json(
            {
                message: 'Не удалось выполнить автозаполнение через AI',
                details: error instanceof Error ? error.message : error,
            },
            { status: 500 },
        );
    }
}
