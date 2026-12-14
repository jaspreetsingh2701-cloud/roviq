import type { NextConfig } from 'next';

// Keep framework settings in one typed configuration object.
// React Strict Mode enables additional development checks for unsafe React patterns.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // PDF.js resolves its Node worker relative to its installed package files.
  // Keep it external so Next.js does not rewrite that path into a missing .next chunk.
  serverExternalPackages: ['pdfjs-dist'],
};

export default nextConfig;
