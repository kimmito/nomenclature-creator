import Link from 'next/link';
import { LayoutDashboard, PlusSquare } from 'lucide-react';

import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';

const navItems = [
    {
        title: 'Главная',
        href: '/',
        icon: LayoutDashboard,
    },
    {
        title: 'Создать номенклатуру',
        href: '/nomenclature/create',
        icon: PlusSquare,
    },
];

export function AppSidebar() {
    return (
        <Sidebar variant='inset' collapsible='icon'>
            <SidebarHeader className='px-3 py-4'>
                <div className='flex items-center gap-2 px-2'>
                    <div className='bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-md font-semibold'>
                        TC
                    </div>
                    <div className='group-data-[collapsible=icon]:hidden'>
                        <p className='text-sm font-semibold'>Продавец TableCRM</p>
                    </div>
                </div>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Навигация</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {navItems.map((item) => (
                                <SidebarMenuItem key={item.href}>
                                    <SidebarMenuButton tooltip={item.title} render={<Link href={item.href} />}>
                                        <item.icon />
                                        <span>{item.title}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    );
}
