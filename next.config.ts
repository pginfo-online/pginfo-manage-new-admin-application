import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
      ],
    }, {
      source: '/api/v1/:path*',
      headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
    }];
  },
  async rewrites() {
    const defaultBackend =
      process.env.NODE_ENV === 'production'
        ? 'https://app.pginfo.business'
        : 'http://127.0.0.1:3009';
    const backend = (process.env.PGINFO_BACKEND_ORIGIN ?? defaultBackend).replace(/\/+$/, '');
    return [{ source: '/api/v1/:path*', destination: `${backend}/api/v1/:path*` }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
