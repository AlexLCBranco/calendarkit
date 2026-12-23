// ESLint: a small correctness-only rule set (no style rules: formatting is left alone). typescript-eslint's
// recommended rules plus React's two hooks rules, both errors.
import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default defineConfig(
  { ignores: ['.claude/**', 'dist/**', 'dist-public/**', 'node_modules/**', 'playwright-report/**', 'test-output/**', 'test-results/**', 'public/**'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      // `_name` marks a value left unused on purpose (a rest-destructured key, a required callback parameter)
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
    },
  },
  {
    // CK-120: private code (src/private/) is reached only through the one gate, src/gate.ts (the public build swaps the
    // gate for its stand-ins, so the private code is left out of the public site's files). Tests may import it.
    files: ['**/*.{ts,tsx,js,mjs}'],
    ignores: ['src/private/**', 'src/gate.ts', 'tests/**', 'e2e/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['**/private', '**/private/*', '**/private/**'], message: 'Private code is reached only through src/gate.ts (CK-120).' }] }],
    },
  },
  {
    // Playwright: a test that needs no fixture still destructures its first argument (async ({}, info) => …), and a
    // fixture's use() callback is not React's hook
    files: ['e2e/**'],
    rules: { 'no-empty-pattern': 'off', 'react-hooks/rules-of-hooks': 'off' },
  },
);
