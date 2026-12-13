import type { Metadata } from 'next';
import './globals.css';

// The root layout wraps every route in the App Router.
// Keep document-wide metadata and global styles here rather than repeating them per page.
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
