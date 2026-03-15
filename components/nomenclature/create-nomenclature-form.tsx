'use client';

import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Copy, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import {
    cashbackTypeOptions,
    categoryOptions,
    createSeoKeywords,
    defaultNomenclatureValues,
    globalCategoryOptions,
    improveDescription,
    nomenclatureSchema,
    normalizeCommissionPercent,
    slugifyForCode,
    type NomenclaturePayload,
    unitOptions,
} from '@/lib/nomenclature';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

type ApiErrorPayload = {
    message: string;
    details?: unknown;
    status?: number;
};

type SuccessResponse = {
    message: string;
    data: unknown;
    qr_hash?: string;
};

type NumberOption = {
    value: number;
    label: string;
};

const DRAFT_KEY = 'tablecrm-nomenclature-draft-v1';
const LIST_URL = process.env.NEXT_PUBLIC_NOMENCLATURE_LIST_URL ?? '';

function SearchableNumberSelect({
    title,
    placeholder,
    options,
    value,
    onChange,
}: {
    title: string;
    placeholder: string;
    options: NumberOption[];
    value: number;
    onChange: (value: number) => void;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');

    const selected = options.find((option) => option.value === value);
    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter((option) => option.label.toLowerCase().includes(q) || String(option.value).includes(q));
    }, [options, query]);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger
                render={
                    <Button variant='outline' className='w-full justify-start'>
                        {selected ? selected.label : placeholder}
                    </Button>
                }
            />
            <DialogContent className='sm:max-w-lg'>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>Введите часть названия или id для быстрого поиска.</DialogDescription>
                </DialogHeader>
                <Input placeholder='Поиск...' value={query} onChange={(event) => setQuery(event.target.value)} />
                <div className='max-h-72 space-y-1 overflow-auto rounded-md border p-1'>
                    {filtered.length === 0 ? (
                        <p className='text-muted-foreground p-3 text-sm'>Ничего не найдено</p>
                    ) : (
                        filtered.map((option) => (
                            <button
                                key={option.value}
                                type='button'
                                className={cn(
                                    'hover:bg-muted w-full rounded-md px-3 py-2 text-left text-sm',
                                    option.value === value && 'bg-muted font-medium',
                                )}
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                    setQuery('');
                                }}
                            >
                                {option.label}
                            </button>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

export function CreateNomenclatureForm() {
    const [apiError, setApiError] = useState<ApiErrorPayload | null>(null);
    const [result, setResult] = useState<SuccessResponse | null>(null);
    const [isClearingDraft, setIsClearingDraft] = useState(false);
    const [aiBusy, setAiBusy] = useState(false);

    const form = useForm<NomenclaturePayload>({
        resolver: zodResolver(nomenclatureSchema),
        defaultValues: defaultNomenclatureValues,
        mode: 'onTouched',
    });

    const { reset, setValue, getValues } = form;
    const watchedValues = useWatch({ control: form.control });
    const previewData = useMemo(() => ({ ...defaultNomenclatureValues, ...watchedValues }), [watchedValues]);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        localStorage.setItem(DRAFT_KEY, JSON.stringify(previewData));
    }, [previewData]);

    const checklist = useMemo(() => {
        const hasMain =
            !!previewData.name &&
            !!previewData.code &&
            !!previewData.type &&
            !!previewData.category &&
            !!previewData.manufacturer;
        const hasDescription =
            (previewData.description_short?.length ?? 0) >= 10 && (previewData.description_long?.length ?? 0) >= 20;
        const hasSeo =
            !!previewData.seo_title && !!previewData.seo_description && (previewData.seo_keywords?.length ?? 0) >= 1;
        const hasPriceAndGeo =
            previewData.marketplace_price >= 0 &&
            previewData.latitude >= -90 &&
            previewData.latitude <= 90 &&
            previewData.longitude >= -180 &&
            previewData.longitude <= 180;

        return [
            {
                label: 'Основные поля',
                done: hasMain,
            },
            {
                label: 'Качество описания',
                done: hasDescription,
            },
            {
                label: 'Полнота SEO',
                done: hasSeo,
            },
            {
                label: 'Цена и местоположение',
                done: hasPriceAndGeo,
            },
        ];
    }, [previewData]);

    async function onSubmit(values: NomenclaturePayload) {
        setApiError(null);

        try {
            const response = await fetch('/api/nomenclature', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(values),
            });

            const responseJson = (await response.json()) as SuccessResponse | ApiErrorPayload;

            if (!response.ok) {
                const responseError = responseJson as ApiErrorPayload;
                setApiError({
                    message:
                        responseError.message ??
                        'Не удалось создать номенклатуру. Проверьте данные и повторите попытку.',
                    details: responseError.details,
                    status: response.status,
                });
                return;
            }

            const success = responseJson as SuccessResponse;
            if (success.qr_hash) {
                setValue('qr_hash', success.qr_hash, { shouldValidate: true });
            }
            setResult(success);
            toast.success('Номенклатура создана');
        } catch (error) {
            setApiError({
                message: 'Сетевая ошибка при создании номенклатуры.',
                details: error instanceof Error ? error.message : error,
            });
        }
    }

    function restoreDraft() {
        if (typeof window === 'undefined') return;

        const raw = localStorage.getItem(DRAFT_KEY);
        if (!raw) {
            toast.info('Черновик не найден');
            return;
        }

        try {
            const parsed = JSON.parse(raw) as NomenclaturePayload;
            reset({ ...defaultNomenclatureValues, ...parsed });
            toast.success('Черновик восстановлен');
        } catch {
            toast.error('Черновик поврежден и не может быть восстановлен');
        }
    }

    function clearDraft() {
        if (typeof window === 'undefined') return;

        setIsClearingDraft(true);
        localStorage.removeItem(DRAFT_KEY);
        reset(defaultNomenclatureValues);
        setTimeout(() => {
            setIsClearingDraft(false);
            toast.success('Черновик очищен');
        }, 200);
    }

    async function runSeoGenerator() {
        const name = getValues('name');
        if (!name.trim()) {
            toast.warning('Сначала введите название товара');
            return;
        }

        setAiBusy(true);
        try {
            const response = await fetch('/api/ai/seo', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name,
                    type: getValues('type'),
                    description_short: getValues('description_short'),
                }),
            });

            if (!response.ok) {
                throw new Error('AI SEO endpoint returned non-200');
            }

            const json = (await response.json()) as {
                data?: {
                    seo_title: string;
                    seo_description: string;
                    seo_keywords: string[];
                };
            };

            if (!json.data) {
                throw new Error('AI SEO payload is empty');
            }

            setValue('seo_title', json.data.seo_title, { shouldValidate: true });
            setValue('seo_description', json.data.seo_description, { shouldValidate: true });
            setValue('seo_keywords', json.data.seo_keywords, { shouldValidate: true });
            toast.success('SEO сгенерировано через AI');
        } catch {
            const keywords = createSeoKeywords(name);
            setValue('seo_title', `${name} | Предложение маркетплейса`, { shouldValidate: true });
            setValue('seo_description', `Купите ${name} с прозрачной ценой, поддержкой продавца и быстрой доставкой.`, {
                shouldValidate: true,
            });
            setValue('seo_keywords', keywords, { shouldValidate: true });
            toast.info('AI недоступен, применен локальный генератор SEO');
        } finally {
            setAiBusy(false);
        }
    }

    async function runDescriptionPolish() {
        const shortDesc = getValues('description_short');
        const longDesc = getValues('description_long');

        if (!shortDesc.trim() || !longDesc.trim()) {
            toast.warning('Сначала заполните краткое и длинное описание');
            return;
        }

        setAiBusy(true);
        try {
            const response = await fetch('/api/ai/rewrite', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: getValues('name'),
                    description_short: shortDesc,
                    description_long: longDesc,
                }),
            });

            if (!response.ok) {
                throw new Error('AI rewrite endpoint returned non-200');
            }

            const json = (await response.json()) as {
                data?: {
                    description_short: string;
                    description_long: string;
                };
            };

            if (!json.data) {
                throw new Error('AI rewrite payload is empty');
            }

            setValue('description_short', json.data.description_short, {
                shouldValidate: true,
            });
            setValue('description_long', json.data.description_long, {
                shouldValidate: true,
            });

            toast.success('Описания улучшены через AI');
        } catch {
            setValue('description_short', improveDescription(shortDesc), {
                shouldValidate: true,
            });
            setValue('description_long', improveDescription(longDesc), {
                shouldValidate: true,
            });
            toast.info('AI недоступен, применена локальная обработка текста');
        } finally {
            setAiBusy(false);
        }
    }

    async function runAutoFill() {
        const name = getValues('name');
        if (!name.trim()) {
            toast.warning('Сначала введите название товара');
            return;
        }

        setAiBusy(true);
        try {
            const response = await fetch('/api/ai/autofill', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name }),
            });

            if (!response.ok) {
                throw new Error('AI autofill endpoint returned non-200');
            }

            const json = (await response.json()) as {
                data?: {
                    code: string;
                    manufacturer: string;
                    tags: string[];
                    description_short: string;
                    seo_title: string;
                    seo_description: string;
                    seo_keywords: string[];
                    category: number;
                    global_category_id: number;
                    unit: number;
                    reason: string;
                };
            };

            if (!json.data) {
                throw new Error('AI autofill payload is empty');
            }

            if (!getValues('code')) setValue('code', json.data.code, { shouldValidate: true });
            if (!getValues('manufacturer')) setValue('manufacturer', json.data.manufacturer, { shouldValidate: true });
            if ((getValues('tags')?.length ?? 0) === 0) setValue('tags', json.data.tags, { shouldValidate: true });
            if (!getValues('description_short')) {
                setValue('description_short', json.data.description_short, { shouldValidate: true });
            }
            if (!getValues('seo_title')) setValue('seo_title', json.data.seo_title, { shouldValidate: true });
            if (!getValues('seo_description')) {
                setValue('seo_description', json.data.seo_description, { shouldValidate: true });
            }
            if ((getValues('seo_keywords')?.length ?? 0) === 0) {
                setValue('seo_keywords', json.data.seo_keywords, { shouldValidate: true });
            }

            setValue('category', json.data.category, { shouldValidate: true });
            setValue('global_category_id', json.data.global_category_id, { shouldValidate: true });
            setValue('unit', json.data.unit, { shouldValidate: true });

            toast.success(`Поля заполнены через AI. Категория: ${json.data.reason}`);
        } catch {
            const slug = slugifyForCode(name);
            if (!getValues('code')) {
                setValue('code', slug || 'kod-tovara', { shouldValidate: true });
            }
            if (!getValues('seo_title')) {
                setValue('seo_title', `${name} для вашего маркетплейса`, {
                    shouldValidate: true,
                });
            }
            if (!getValues('description_short')) {
                setValue(
                    'description_short',
                    `${name} подготовлен для размещения на маркетплейсе с понятным ценностным предложением.`,
                    {
                        shouldValidate: true,
                    },
                );
            }
            if (!getValues('manufacturer')) {
                setValue('manufacturer', 'Бренд поставщика', { shouldValidate: true });
            }
            if ((getValues('tags')?.length ?? 0) === 0) {
                setValue('tags', createSeoKeywords(name), { shouldValidate: true });
            }

            toast.info('AI недоступен, применено локальное автозаполнение');
        } finally {
            setAiBusy(false);
        }
    }

    async function copyJson(payload: unknown) {
        await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
        toast.success('JSON скопирован');
    }

    if (result) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className='flex items-center gap-2 text-xl'>
                        <CheckCircle2 className='text-emerald-600' />
                        Номенклатура успешно создана
                    </CardTitle>
                    <CardDescription>
                        Запрос к API выполнен через серверный прокси, токен остался на бэкенде.
                    </CardDescription>
                </CardHeader>
                <CardContent className='space-y-4'>
                    <div className='bg-muted rounded-md p-3 text-sm'>
                        <p className='font-medium'>Сообщение ответа</p>
                        <p className='text-muted-foreground'>{result.message}</p>
                    </div>

                    <div className='bg-muted rounded-md p-3 text-sm'>
                        <p className='font-medium'>QR-hash</p>
                        <p className='text-muted-foreground'>{result.qr_hash || 'Не сгенерирован'}</p>
                    </div>

                    <div className='flex flex-wrap gap-2'>
                        <Button
                            onClick={() => {
                                setResult(null);
                                setApiError(null);
                                reset(defaultNomenclatureValues);
                            }}
                        >
                            Создать еще одну
                        </Button>
                        <Button variant='outline' onClick={() => copyJson(result.data)}>
                            <Copy className='size-4' />
                            Копировать JSON
                        </Button>
                        <Button
                            variant='secondary'
                            disabled={!LIST_URL}
                            onClick={() => {
                                if (!LIST_URL) return;
                                window.open(LIST_URL, '_blank', 'noopener,noreferrer');
                            }}
                        >
                            Открыть страницу списка
                        </Button>
                    </div>

                    <pre className='bg-muted max-h-96 overflow-auto rounded-md p-3 text-xs'>
                        {JSON.stringify(result.data, null, 2)}
                    </pre>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]'>
            <div className='space-y-6'>
                <Tabs defaultValue='form' className='w-full'>
                    <TabsList>
                        <TabsTrigger value='form'>Форма продавца</TabsTrigger>
                        <TabsTrigger value='preview'>Предпросмотр JSON</TabsTrigger>
                    </TabsList>

                    <TabsContent value='form' className='space-y-6 pt-4'>
                        <Card>
                            <CardHeader>
                                <CardTitle>Ассистенты продавца</CardTitle>
                                <CardDescription>
                                    Помощники, которые ускоряют подготовку данных перед отправкой.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className='flex flex-wrap gap-2'>
                                <Button variant='outline' onClick={runAutoFill} disabled={aiBusy}>
                                    <Sparkles className='size-4' />
                                    {aiBusy ? 'AI обрабатывает...' : 'Автозаполнение по названию'}
                                </Button>
                                <Button variant='outline' onClick={runSeoGenerator} disabled={aiBusy}>
                                    <Wand2 className='size-4' />
                                    Сгенерировать SEO
                                </Button>
                                <Button variant='outline' onClick={runDescriptionPolish} disabled={aiBusy}>
                                    <Sparkles className='size-4' />
                                    Улучшить описания
                                </Button>
                                <Button variant='ghost' onClick={restoreDraft}>
                                    Восстановить черновик
                                </Button>
                                <Dialog>
                                    <DialogTrigger render={<Button variant='ghost'>Очистить черновик</Button>} />
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Очистить локальный черновик?</DialogTitle>
                                            <DialogDescription>
                                                Это удалит сохраненные данные формы из localStorage.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <DialogFooter>
                                            <Button
                                                variant='destructive'
                                                onClick={clearDraft}
                                                disabled={isClearingDraft}
                                            >
                                                {isClearingDraft ? 'Очищаем...' : 'Да, очистить'}
                                            </Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </CardContent>
                        </Card>

                        <Form {...form}>
                            <form className='space-y-6' onSubmit={form.handleSubmit(onSubmit)}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Основное</CardTitle>
                                        <CardDescription>Базовые поля идентификации и классификации.</CardDescription>
                                    </CardHeader>
                                    <CardContent className='grid gap-4 md:grid-cols-2'>
                                        <FormField
                                            control={form.control}
                                            name='name'
                                            render={({ field }) => (
                                                <FormItem className='md:col-span-2'>
                                                    <FormLabel>Название</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder='Название товара' {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name='type'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Тип</FormLabel>
                                                    <FormControl>
                                                        <Select value={field.value} onValueChange={field.onChange}>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder='Выберите тип' />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value='product'>Товар</SelectItem>
                                                                <SelectItem value='service'>Услуга</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name='tags'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Теги</FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            placeholder='Красный, Белый, Чёрный'
                                                            value={field.value.join(', ')}
                                                            onChange={(event) => {
                                                                const tags = event.target.value
                                                                    .split(',')
                                                                    .map((item) => item.trim())
                                                                    .filter(Boolean);
                                                                field.onChange(tags);
                                                            }}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name='code'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Код</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder='SKU / артикул' {...field} />
                                                    </FormControl>
                                                    <FormDescription>
                                                        Можно автоматически сгенерировать из названия товара.
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name='unit'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Единица измерения</FormLabel>
                                                    <FormControl>
                                                        <SearchableNumberSelect
                                                            title='Выбор единицы измерения'
                                                            placeholder='Выберите единицу'
                                                            options={unitOptions}
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name='category'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Категория</FormLabel>
                                                    <FormControl>
                                                        <SearchableNumberSelect
                                                            title='Выбор категории'
                                                            placeholder='Выберите категорию'
                                                            options={categoryOptions}
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name='manufacturer'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Производитель</FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            placeholder='Название бренда или производителя'
                                                            {...field}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name='cashback_type'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Тип кэшбэка</FormLabel>
                                                    <FormControl>
                                                        <Select value={field.value} onValueChange={field.onChange}>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder='Выберите тип кэшбэка' />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {cashbackTypeOptions.map((option) => (
                                                                    <SelectItem key={option.value} value={option.value}>
                                                                        {option.label}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle>Описание</CardTitle>
                                        <CardDescription>
                                            Краткое и полное описание товара для карточки.
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className='grid gap-4'>
                                        <FormField
                                            control={form.control}
                                            name='description_short'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Краткое описание</FormLabel>
                                                    <FormControl>
                                                        <Textarea rows={3} placeholder='Краткое описание' {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name='description_long'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Длинное описание</FormLabel>
                                                    <FormControl>
                                                        <Textarea
                                                            rows={6}
                                                            placeholder='Полный текст карточки'
                                                            {...field}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle>SEO</CardTitle>
                                        <CardDescription>
                                            Поисковые метаданные, заполняемые вручную или с помощником.
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className='grid gap-4'>
                                        <FormField
                                            control={form.control}
                                            name='seo_title'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>SEO-заголовок</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder='SEO-заголовок' {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name='seo_description'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>SEO-описание</FormLabel>
                                                    <FormControl>
                                                        <Textarea rows={3} placeholder='SEO-описание' {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name='seo_keywords'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>SEO-ключевые слова</FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            placeholder='ключ1, ключ2'
                                                            value={field.value.join(', ')}
                                                            onChange={(event) => {
                                                                const keywords = event.target.value
                                                                    .split(',')
                                                                    .map((item) => item.trim())
                                                                    .filter(Boolean);
                                                                field.onChange(keywords);
                                                            }}
                                                        />
                                                    </FormControl>
                                                    <FormDescription>
                                                        Ключевые слова через запятую преобразуются в массив строк.
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle>Категория и цена</CardTitle>
                                    </CardHeader>
                                    <CardContent className='grid gap-4 md:grid-cols-3'>
                                        <FormField
                                            control={form.control}
                                            name='global_category_id'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Глобальная категория</FormLabel>
                                                    <FormControl>
                                                        <SearchableNumberSelect
                                                            title='Выбор глобальной категории'
                                                            placeholder='Выберите глобальную категорию'
                                                            options={globalCategoryOptions}
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name='marketplace_price'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Цена маркетплейса</FormLabel>
                                                    <FormControl>
                                                        <div className='relative'>
                                                            <span className='text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2 text-sm'>
                                                                ₽
                                                            </span>
                                                            <Input
                                                                className='pl-7'
                                                                type='number'
                                                                value={field.value}
                                                                onChange={(event) =>
                                                                    field.onChange(Number(event.target.value))
                                                                }
                                                            />
                                                        </div>
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name='chatting_percent'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Комиссия маркета</FormLabel>
                                                    <FormControl>
                                                        <div className='relative'>
                                                            <span className='text-muted-foreground absolute top-1/2 right-3 -translate-y-1/2 text-sm'>
                                                                %
                                                            </span>
                                                            <Input
                                                                className='pr-7'
                                                                type='number'
                                                                value={field.value}
                                                                onChange={(event) =>
                                                                    field.onChange(Number(event.target.value))
                                                                }
                                                                onBlur={() => {
                                                                    const normalized = normalizeCommissionPercent(
                                                                        Number(getValues('chatting_percent')),
                                                                    );
                                                                    setValue('chatting_percent', normalized, {
                                                                        shouldValidate: true,
                                                                    });
                                                                }}
                                                            />
                                                        </div>
                                                    </FormControl>
                                                    <FormDescription>
                                                        Минимум 4%. Значение приводится к ближайшему кратному 4%.
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name='qr_hash'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>QR-hash</FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            placeholder='Сгенерируется автоматически после создания'
                                                            {...field}
                                                            readOnly
                                                        />
                                                    </FormControl>
                                                    <FormDescription>
                                                        Поле заполняется автоматически после успешной отправки.
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle>Местоположение</CardTitle>
                                    </CardHeader>
                                    <CardContent className='grid gap-4 md:grid-cols-2'>
                                        <FormField
                                            control={form.control}
                                            name='address'
                                            render={({ field }) => (
                                                <FormItem className='md:col-span-2'>
                                                    <FormLabel>Адрес</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder='Улица, город, страна' {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name='latitude'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Широта</FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            type='number'
                                                            step='any'
                                                            value={field.value}
                                                            onChange={(event) =>
                                                                field.onChange(Number(event.target.value))
                                                            }
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name='longitude'
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Долгота</FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            type='number'
                                                            step='any'
                                                            value={field.value}
                                                            onChange={(event) =>
                                                                field.onChange(Number(event.target.value))
                                                            }
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </CardContent>
                                </Card>

                                {apiError ? (
                                    <Alert variant='destructive'>
                                        <AlertTitle>{apiError.message}</AlertTitle>
                                        <AlertDescription>
                                            Проверьте обязательные поля и повторите попытку.
                                        </AlertDescription>
                                        <Accordion className='mt-3 w-full'>
                                            <AccordionItem value='technical-details'>
                                                <AccordionTrigger>Технические детали</AccordionTrigger>
                                                <AccordionContent>
                                                    <pre className='bg-background overflow-auto rounded-md p-2 text-xs'>
                                                        {JSON.stringify(apiError, null, 2)}
                                                    </pre>
                                                </AccordionContent>
                                            </AccordionItem>
                                        </Accordion>
                                    </Alert>
                                ) : null}

                                <Card>
                                    <CardHeader>
                                        <CardTitle>Отправка</CardTitle>
                                        <CardDescription>
                                            Запрос отправляется в серверный прокси /api/nomenclature.
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <Button type='submit' disabled={form.formState.isSubmitting}>
                                            {form.formState.isSubmitting ? (
                                                <>
                                                    <Loader2 className='size-4 animate-spin' />
                                                    Создаем...
                                                </>
                                            ) : (
                                                'Создать номенклатуру'
                                            )}
                                        </Button>
                                    </CardContent>
                                </Card>
                            </form>
                        </Form>
                    </TabsContent>

                    <TabsContent value='preview' className='pt-4'>
                        <Card>
                            <CardHeader>
                                <CardTitle>Предпросмотр JSON</CardTitle>
                                <CardDescription>Предпросмотр payload перед отправкой данных в API.</CardDescription>
                            </CardHeader>
                            <CardContent className='space-y-3'>
                                <Button variant='outline' onClick={() => copyJson(previewData as NomenclaturePayload)}>
                                    <Copy className='size-4' />
                                    Копировать текущий JSON
                                </Button>
                                <pre className='bg-muted max-h-130 overflow-auto rounded-md p-3 text-xs'>
                                    {JSON.stringify(previewData, null, 2)}
                                </pre>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>

            <div className='space-y-6'>
                <Card>
                    <CardHeader>
                        <CardTitle>Чек-лист готовности</CardTitle>
                        <CardDescription>Быстрая проверка качества перед отправкой в API TableCRM.</CardDescription>
                    </CardHeader>
                    <CardContent className='space-y-3'>
                        {checklist.map((item) => (
                            <div key={item.label} className='flex items-center justify-between rounded-md border p-2'>
                                <span className='text-sm'>{item.label}</span>
                                <Badge variant={item.done ? 'default' : 'secondary'}>
                                    {item.done ? 'Готово' : 'В ожидании'}
                                </Badge>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Предпросмотр карточки маркетплейса</CardTitle>
                        <CardDescription>Макет для продавца для быстрой визуальной проверки.</CardDescription>
                    </CardHeader>
                    <CardContent className='space-y-3'>
                        <div className='bg-muted rounded-lg border p-4'>
                            <p className='text-base font-semibold'>{previewData.name || 'Название вашего товара'}</p>
                            <p className='text-muted-foreground mt-1 text-sm'>
                                {previewData.description_short || 'Здесь будет краткое описание'}
                            </p>
                            <div className='mt-3 flex flex-wrap items-center gap-2 text-xs'>
                                <Badge variant='secondary'>Код: {previewData.code || '-'}</Badge>
                                <Badge variant='secondary'>Цена: {previewData.marketplace_price || 0}</Badge>
                                <Badge variant='secondary'>Кэшбэк: {previewData.chatting_percent || 0}%</Badge>
                            </div>
                        </div>
                        <p className='text-muted-foreground text-xs'>
                            Тип:{' '}
                            {previewData.type === 'product' ? 'Товар' : previewData.type === 'service' ? 'Услуга' : '-'}{' '}
                            | ID категории: {previewData.category || 0}
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
