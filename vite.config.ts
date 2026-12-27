import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Sessiya cookie'si bir xil manzilda ishlaydi, shuning uchun dev'da ham /api proksilanadi.
  server: { proxy: { '/api': 'http://localhost:8000' } },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
