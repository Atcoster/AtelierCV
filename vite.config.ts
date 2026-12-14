import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type PluginOption } from 'vite-plus';

export default defineConfig({
  plugins: [
    ...(react() as unknown as PluginOption[]),
    ...(tailwindcss() as unknown as PluginOption[]),
  ],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 3000,
    strictPort: true,
    allowedHosts: ['.app.github.dev', '.githubpreview.dev'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist/client',
    emptyOutDir: true,
  },
  lint: {
    plugins: ['react', 'typescript', 'jsx-a11y'],
    categories: {
      correctness: 'error',
    },
    rules: {
      'no-control-regex': 'off',
      'no-useless-escape': 'off',
      'react/set-state-in-effect': 'off',
      'react/refs': 'off',
      'react/immutability': 'off',
      'jsx-a11y/prefer-tag-over-role': 'off',
      'jsx-a11y/no-noninteractive-element-interactions': 'off',
      'jsx-a11y/control-has-associated-label': 'off',
      'jsx-a11y/no-autofocus': 'off',
      'jsx-a11y/no-noninteractive-element-to-interactive-role': 'off',
    },
    ignorePatterns: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      'desktop/node_modules/**',
      'desktop/app-bundle/**',
      'desktop/release/**',
    ],
  },
  fmt: {
    tabWidth: 2,
    singleQuote: true,
    ignorePatterns: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      'pnpm-lock.yaml',
      'desktop/node_modules/**',
      'desktop/app-bundle/**',
      'desktop/release/**',
    ],
  },
  check: {
    fmt: false,
    lint: true,
  },
  test: {
    environment: 'node',
    globals: true,
    testTimeout: 30_000,
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov'],
      include: ['src/lib/**/*.ts', 'src/server/**/*.ts', 'src/types/**/*.ts'],
      exclude: ['src/lib/**/__tests__/**', '**/*.d.ts'],
    },
  },
  pack: {
    entry: {
      index: 'src/server/index.ts',
    },
    format: 'esm',
    platform: 'node',
    target: 'node22',
    outDir: 'dist/server',
    clean: true,
    dts: false,
    fixedExtension: true,
    alias: {
      '@': resolve(import.meta.dirname, './src'),
    },
    deps: {
      neverBundle: [/^node:/, 'playwright-core', 'pdf-parse', 'mammoth', 'pdf-lib', 'jszip'],
      onlyBundle: false,
    },
  },
});
