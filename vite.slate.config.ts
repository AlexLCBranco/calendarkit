import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { CALENDARKIT_BASE } from './src/data/address';
import { privateOnly } from './scripts/site';

// Round 10: slate.html — the Slate's self-contained part (src/slate/) on a page of its own — built on its own, after the
// app (`npm run build`), into the same dist/ (emptyOutDir off), so the app's own bundle is exactly what it was and this
// one shows what the part weighs by itself (React included).
// CK-120: private only; the public build never makes it (scripts/build.ts skips it, and this refuses).
export default defineConfig(({ mode }) => (privateOnly("slate.html (the Slate demo page)", mode), {
  base: CALENDARKIT_BASE,
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: false, rollupOptions: { input: { slate: 'slate.html' } } },
}));
