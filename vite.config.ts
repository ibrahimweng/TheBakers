import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative paths, so the built site works from any folder: GitHub Pages, Vercel, Netlify or a file share.
export default defineConfig({ plugins: [react()], base: './' });
