import { AppSidebar } from '@/components/app-sidebar';
import { CreateNomenclatureForm } from '@/components/nomenclature/create-nomenclature-form';
import { ThemeToggle } from '@/components/theme-toggle';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';

export default function CreateNomenclaturePage() {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <header className='bg-background sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b px-4'>
                    <SidebarTrigger />
                    <Separator orientation='vertical' className='mr-2 h-4' />
                    <div className='flex flex-1 items-center justify-between'>
                        <div>
                            <h1 className='text-sm font-semibold'>Конструктор номенклатуры</h1>
                        </div>
                        <ThemeToggle />
                    </div>
                </header>

                <div className='flex flex-1 flex-col gap-6 p-4 lg:p-6'>
                    <div className='space-y-1'>
                        <h2 className='text-2xl font-semibold tracking-tight'>Создание карточки продавца</h2>
                        <p className='text-muted-foreground text-sm'>
                            Заполните разделы, проверьте предпросмотр и безопасно отправьте данные в TableCRM.
                        </p>
                    </div>

                    <CreateNomenclatureForm />
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
