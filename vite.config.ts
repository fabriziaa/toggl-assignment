import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative asset paths, so the build works from any host or subfolder.
export default defineConfig({
  base: './',
  plugins: [react()],
});
