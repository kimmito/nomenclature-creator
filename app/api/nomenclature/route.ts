import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';

import { nomenclatureSchema, toNomenclatureApiPayload } from '@/lib/nomenclature';

function buildEndpointWithToken() {
    const endpoint = process.env.TABLECRM_API_ENDPOINT ?? 'https://app.tablecrm.com/api/v1/nomenclature/';
    const token = process.env.TABLECRM_TOKEN;

    if (!token) {
        throw new Error('Отсутствует TABLECRM_TOKEN');
    }

    const url = new URL(endpoint);
    url.searchParams.set('token', token);

    return url;
}

function tryParseJson(value: string) {
    try {
        return JSON.parse(value);
    } catch {
        return value;
    }
}

function generateQrHash(input: string) {
    return createHash('sha256').update(input).digest('hex').slice(0, 24);
}

export async function POST(request: Request) {
    try {
        const json = await request.json();
        const parsed = nomenclatureSchema.safeParse(json);

        if (!parsed.success) {
            return NextResponse.json(
                {
                    message: 'Проверка не пройдена. Проверьте поля формы.',
                    details: parsed.error.flatten(),
                },
                { status: 400 },
            );
        }

        const endpoint = buildEndpointWithToken();

        const payload = toNomenclatureApiPayload(parsed.data);

        const upstreamResponse = await fetch(endpoint.toString(), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify([payload]),
            cache: 'no-store',
        });

        const responseText = await upstreamResponse.text();
        const responsePayload = tryParseJson(responseText);

        if (!upstreamResponse.ok) {
            return NextResponse.json(
                {
                    message: 'Не удалось создать номенклатуру в TableCRM. Проверьте значения и повторите попытку.',
                    details: responsePayload,
                    status: upstreamResponse.status,
                },
                { status: upstreamResponse.status },
            );
        }

        const qrHash = parsed.data.qr_hash?.trim()
            ? parsed.data.qr_hash.trim()
            : generateQrHash(`${parsed.data.name}|${parsed.data.code}|${Date.now()}`);

        return NextResponse.json({
            message: 'Номенклатура успешно создана.',
            data: responsePayload,
            qr_hash: qrHash,
        });
    } catch (error) {
        const errorWithCause = error as Error & {
            cause?: { code?: string; message?: string };
        };

        return NextResponse.json(
            {
                message: 'Внутренняя ошибка прокси при создании номенклатуры.',
                details:
                    error instanceof Error
                        ? {
                              message: error.message,
                              causeCode: errorWithCause.cause?.code,
                              causeMessage: errorWithCause.cause?.message,
                          }
                        : error,
            },
            { status: 500 },
        );
    }
}
