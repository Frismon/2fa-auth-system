import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '2FA System',
  description: 'Демонстраційна система двофакторної автентифікації',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
