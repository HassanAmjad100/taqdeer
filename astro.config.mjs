import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

// SITE_URL sets canonical and share links. BASE_PATH is for hosts that serve from a subfolder.
export default defineConfig({
  site: process.env.SITE_URL ?? 'http://localhost:4321',
  base: process.env.BASE_PATH ?? '/',
  output: 'static',
  trailingSlash: 'always',
  // Pages load when a link is pointed at or touched, so moving around feels instant.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [preact()],
  build: { inlineStylesheets: 'never' },
  security: {
    csp: {
      directives: [
        "default-src 'none'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "manifest-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
    },
  },
});
