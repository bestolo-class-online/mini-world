import { defineConfig } from 'vite';
import { SITE } from './src/site.js';
import { PALETTE } from './src/world/palette.js';

export default defineConfig({
  base: '/mini-world/',
  appType: 'mpa',
  build: {
    outDir: 'dist/mini-world',
  },
  plugins: [
    {
      name: 'island-html-inject',
      transformIndexHtml(html) {
        return html
          .replace(/__SITE_TITLE__/g, SITE.title)
          .replace(/__SITE_SUBTITLE__/g, SITE.subtitle)
          .replace(/__PALETTE_BG__/g, PALETTE.cream)
          .replace(/__PALETTE_INK__/g, PALETTE.ink)
          .replace(/__PALETTE_ACCENT__/g, PALETTE.accent)
          .replace(/__PALETTE_GRASS__/g, PALETTE.grassLight);
      },
    },
  ],
});
