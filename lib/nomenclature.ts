import { z } from 'zod';

export const cashbackTypeOptions = [
    { value: 'lcard_cashback', label: 'По карте лояльности' },
    { value: 'percent', label: 'Проценты' },
    { value: 'constant', label: 'Постоянный' },
    { value: 'none', label: 'Отсутствует' },
] as const;

export const unitOptions = [
    { value: 116, label: 'Штука (116)' },
    { value: 112, label: 'Литр (112)' },
    { value: 166, label: 'Килограмм (166)' },
    { value: 796, label: 'Упаковка (796)' },
    { value: 778, label: 'Набор (778)' },
];

export const categoryOptions = [
    { value: 2477, label: 'Одежда' },
    { value: 2481, label: 'Обувь' },
    { value: 2510, label: 'Косметика' },
    { value: 2588, label: 'Электроника' },
    { value: 2620, label: 'Дом и интерьер' },
];

export const globalCategoryOptions = [
    { value: 127, label: 'Общая категория' },
    { value: 129, label: 'Бытовые товары' },
    { value: 130, label: 'Красота и уход' },
    { value: 131, label: 'Аксессуары' },
    { value: 132, label: 'Техника' },
];

const priceRowSchema = z.object({
    id: z.string(),
    price_type: z.string().min(1, 'Укажите тип цены.'),
    price: z.number().nonnegative('Цена не может быть отрицательной.'),
    address: z.string().min(1, 'Укажите адрес для цены.'),
    active_from: z.string().optional(),
    active_to: z.string().optional(),
});

const videoRowSchema = z.object({
    id: z.string(),
    url: z.string().url('Введите корректную ссылку на видео.'),
    description: z.string().min(1, 'Добавьте описание видео.'),
    tags: z.array(z.string().min(1)),
    created_at: z.string(),
});

export const nomenclatureSchema = z.object({
    name: z.string().min(3, 'Название должно содержать минимум 3 символа.'),
    type: z.string().min(1, 'Укажите тип.'),
    tags: z.array(z.string().min(1)),
    description_short: z.string().min(10, 'Краткое описание должно содержать минимум 10 символов.'),
    description_long: z.string().min(20, 'Полное описание должно содержать минимум 20 символов.'),
    code: z.string().min(2, 'Укажите код.'),
    unit: z.number().int().positive('Единица измерения должна быть положительным числом.'),
    category: z.number().int().positive('Категория должна быть положительным числом.'),
    manufacturer: z.string().min(2, 'Укажите производителя.'),
    cashback_type: z.string().min(1, 'Укажите тип кэшбэка.'),
    seo_title: z.string().min(3, 'Укажите SEO-заголовок.'),
    seo_description: z.string().min(10, 'SEO-описание должно содержать минимум 10 символов.'),
    seo_keywords: z
        .array(z.string().min(1, 'Ключевое слово не может быть пустым.'))
        .min(1, 'Нужно указать минимум одно SEO-ключевое слово.'),
    global_category_id: z.number().int().positive('ID глобальной категории должен быть положительным числом.'),
    marketplace_price: z.number().nonnegative('Цена маркетплейса не может быть отрицательной.'),
    chatting_percent: z
        .number()
        .min(4, 'Комиссия должна быть от 4 до 100.')
        .max(100, 'Комиссия должна быть от 4 до 100.'),
    qr_hash: z.string(),
    address: z.string().min(8, 'Укажите адрес.'),
    latitude: z
        .number()
        .min(-90, 'Широта должна быть в диапазоне от -90 до 90.')
        .max(90, 'Широта должна быть в диапазоне от -90 до 90.'),
    longitude: z
        .number()
        .min(-180, 'Долгота должна быть в диапазоне от -180 до 180.')
        .max(180, 'Долгота должна быть в диапазоне от -180 до 180.'),
    price_rows: z.array(priceRowSchema),
    video_rows: z.array(videoRowSchema),
});

export type NomenclaturePayload = z.infer<typeof nomenclatureSchema>;

export const defaultNomenclatureValues: NomenclaturePayload = {
    name: '',
    type: 'product',
    tags: [],
    description_short: '',
    description_long: '',
    code: '',
    unit: 116,
    category: 2477,
    manufacturer: '',
    cashback_type: 'lcard_cashback',
    seo_title: '',
    seo_description: '',
    seo_keywords: [],
    global_category_id: 127,
    marketplace_price: 500,
    chatting_percent: 4,
    qr_hash: '',
    address: '',
    latitude: 55.7711953,
    longitude: 49.10211795,
    price_rows: [],
    video_rows: [],
};

export type NomenclatureApiPayload = {
    name: string;
    type: string;
    description_short: string;
    description_long: string;
    code: string;
    unit: number;
    category: number;
    cashback_type: string;
    seo_title: string;
    seo_description: string;
    seo_keywords: string[];
    global_category_id: number;
    marketplace_price: number;
    chatting_percent: number;
    address: string;
    latitude: number;
    longitude: number;
};

export function toNomenclatureApiPayload(values: NomenclaturePayload): NomenclatureApiPayload {
    return {
        name: values.name,
        type: values.type,
        description_short: values.description_short,
        description_long: values.description_long,
        code: values.code,
        unit: values.unit,
        category: values.category,
        cashback_type: values.cashback_type,
        seo_title: values.seo_title,
        seo_description: values.seo_description,
        seo_keywords: values.seo_keywords,
        global_category_id: values.global_category_id,
        marketplace_price: values.marketplace_price,
        chatting_percent: values.chatting_percent,
        address: values.address,
        latitude: values.latitude,
        longitude: values.longitude,
    };
}

export function normalizeCommissionPercent(value: number) {
    if (!Number.isFinite(value)) return 4;
    const clamped = Math.min(100, Math.max(4, value));
    return Math.round(clamped / 4) * 4;
}

export function slugifyForCode(input: string) {
    return input
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 48);
}

export function createSeoKeywords(name: string) {
    const raw = name.trim().toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);

    return Array.from(new Set(raw));
}

export function improveDescription(value: string) {
    const text = value.trim();
    if (!text) return value;

    const normalized = text
        .replace(/\s+/g, ' ')
        .replace(/\s+([,.!?;:])/g, '$1')
        .trim();

    const withCapital = normalized.charAt(0).toUpperCase() + normalized.slice(1);

    return /[.!?]$/.test(withCapital) ? withCapital : `${withCapital}.`;
}
