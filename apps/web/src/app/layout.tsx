import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Roviq — Resumes, refined.',
  description: 'Transparent, rule-based resume intelligence.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
