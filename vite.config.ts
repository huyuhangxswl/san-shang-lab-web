import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createAiProxyMiddleware } from './server/ai-proxy.mjs';

const aiProxyPlugin = {
  name: 'zihua-ai-proxy',
  configureServer(server: { middlewares: { use: (fn: ReturnType<typeof createAiProxyMiddleware>) => void } }) {
    server.middlewares.use(createAiProxyMiddleware());
  },
  configurePreviewServer(server: { middlewares: { use: (fn: ReturnType<typeof createAiProxyMiddleware>) => void } }) {
    server.middlewares.use(createAiProxyMiddleware());
  },
};

export default defineConfig({
  plugins: [react(), aiProxyPlugin],
  server: { host: '127.0.0.1', port: 4173 },
  preview: { host: '127.0.0.1', port: 4173 },
});
