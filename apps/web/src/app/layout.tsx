import type { Metadata } from 'next';
import './globals.css';

// Centralise document metadata and global styles at the App Router root.
// Providers and shared application chrome can be introduced here when needed.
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
