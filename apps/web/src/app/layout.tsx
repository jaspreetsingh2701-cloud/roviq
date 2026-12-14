import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Roviq — Resumes, refined.',
  description: 'Find better-fit roles, make your resume relevant, and prepare with confidence. Honest progress, grounded in your experience.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
