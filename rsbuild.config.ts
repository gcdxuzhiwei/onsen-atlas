import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';

export default defineConfig({
  plugins: [pluginReact()],
  source: { entry: { index: './web/index.tsx' } },
  html: { title: '日本温泉手帐 · 选汤图鉴', template: './web/index.html', favicon: './web/favicon.png' },
  output: { distPath: { root: 'dist/web' } },
  server: { proxy: { '/api': 'http://127.0.0.1:8080' } },
});
