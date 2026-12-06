import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    ...(mode === 'standalone' ? {
      modulePreload: false,
      outDir: 'work/standalone-dist',
      rolldownOptions: { output: { codeSplitting: false } },
    } : {}),
  },
}));
