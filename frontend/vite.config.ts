import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';
import { seoPrerender } from './seo-prerender';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendTarget = env.VITE_BACKEND_PROXY_URL || 'http://localhost:5000';

  return {
    // seoPrerender writes dist/seo/*.html so each page has its own title and text for Google.
    plugins: [react(), tailwindcss(), seoPrerender()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
      // Never let two copies of React load (that causes "Invalid hook call").
      dedupe: ['react', 'react-dom'],
    },
    optimizeDeps: {
      // Many pages are lazy-loaded. Scan all of them at startup so Vite pre-bundles every
      // library up front, instead of re-bundling mid-session when a page is first opened.
      // The backend runs Vite without HMR, so the browser would never be told to reload and
      // would mix old and new copies of React.
      entries: ['index.html', 'src/**/*.{ts,tsx}'],
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'motion/react',
        'lucide-react',
        'gsap',
        'gsap/ScrollTrigger',
        'lenis',
        'jspdf',
        'qrcode',
      ],
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
