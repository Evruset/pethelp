import type { Metadata } from 'next';
import './globals.css';
import './clinic-desktop.css';

export const metadata: Metadata = {
  title: 'Vetora — Портал клиники',
  description: 'Очередь ручного подтверждения записей Vetora',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
