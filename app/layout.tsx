import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Arabio AI | Sua IA meio fofa, meio sem-vergonha',
  description: 'Um chatbot com vários modelos, memória e pesquisa.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
