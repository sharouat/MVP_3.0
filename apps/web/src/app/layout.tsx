import type { Metadata } from 'next';
import { Inter, Manrope, Roboto_Mono } from 'next/font/google';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppShell } from '@/components/AppShell';
import './globals.css';

const manrope = Manrope({ subsets: ['latin'], display: 'swap', variable: '--font-manrope' });
const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });
const robotoMono = Roboto_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-roboto-mono' });

export const metadata: Metadata = {
  title: 'ARAMIS - ML Experimentation Platform',
  description: 'Low-cost V1 web application for ML demos and prospect meetings',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* Material Symbols Outlined — used by Sidebar nav icons */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={`${manrope.variable} ${inter.variable} ${robotoMono.variable} bg-surface text-on-surface`}>
        {/* Skip-to-content — WCAG 2.1 §2.4.1: allows keyboard users to bypass navigation */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary-container focus:text-white focus:text-sm focus:font-medium focus:rounded-lg focus:shadow-lg"
        >
          Skip to main content
        </a>
        <ErrorBoundary>
          <AppShell>
            {children}
          </AppShell>
        </ErrorBoundary>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
