import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="en">
      <body className="bg-neutral-50 text-neutral-900">
        {children}
      </body>
    </html>
  );
}
