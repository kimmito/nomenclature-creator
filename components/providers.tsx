'use client';

import { ThemeProvider } from 'next-themes';

import { TooltipProvider } from '@/components/ui/tooltip';

type Props = {
    children: React.ReactNode;
};

export function Providers({ children }: Props) {
    return (
        <ThemeProvider attribute='class' defaultTheme='light' enableSystem>
            <TooltipProvider>{children}</TooltipProvider>
        </ThemeProvider>
    );
}
