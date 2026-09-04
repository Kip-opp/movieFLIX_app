import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import apiDevPlugin from './vite/apiDevPlugin.js';

export default defineConfig({
  plugins: [react(), apiDevPlugin()],
});