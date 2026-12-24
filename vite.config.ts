import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Single source of truth for security headers: vercel.json.
// `vite preview` serves the same headers locally, so a CSP violation shows up before deploy.
type Rule = { source: string; headers: { key: string; value: string }[] };
const rules: Rule[] = JSON.parse(readFileSync('./vercel.json', 'utf-8')).headers;
const headers = Object.fromEntries(rules.find(r => r.source === '/(.*)')!.headers.map(h => [h.key, h.value]));

export default defineConfig({
  plugins: [svelte()],
  preview: { headers },
  build: { target: 'es2022', assetsInlineLimit: 0, cssCodeSplit: false },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
