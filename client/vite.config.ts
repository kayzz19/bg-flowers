import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  define: {
    __FLOWERS_DEV_SERVER__: JSON.stringify(command === 'serve' && !isPreview),
  },
  server: {
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
}));
