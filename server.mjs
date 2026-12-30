#!/usr/bin/env node
/**
 * 轻量生产服务器：静态托管 dist/，并提供同源 /api/ai/chat 代理。
 * 没有第三方依赖，Node 18+ 即可运行。
 *
 *   npm run build
 *   npm start
 *
 * 可通过 PORT（默认 4173）、HOST（默认 0.0.0.0）修改监听地址。
 * 若使用自定义模型域名，把域名加入逗号分隔的 AI_ALLOWED_HOSTS。
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAiProxyMiddleware } from './server/ai-proxy.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '0.0.0.0';
const proxy = createAiProxyMiddleware();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

function sendText(res, status, text) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end(text);
}

function safeJoin(base, requestPath) {
  const normalized = path.normalize(requestPath).replace(/^(\.\.[/\\])+/, '');
  const full = path.join(base, normalized);
  if (full !== base && !full.startsWith(base + path.sep)) return null;
  return full;
}

function serveFile(res, filePath, method) {
  const ext = path.extname(filePath).toLowerCase();
  const stat = fs.statSync(filePath);
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Cache-Control',
    filePath.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache'
  );
  res.setHeader('Content-Length', stat.size);
  if (method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).on('error', () => sendText(res, 500, '读取文件失败')).pipe(res);
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET';
  let pathname = '/';
  try {
    pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
  } catch {
    sendText(res, 400, '请求地址不正确');
    return;
  }

  if (pathname === '/api/ai/chat') {
    proxy(req, res, () => sendText(res, 404, 'API route not found'));
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed');
    return;
  }

  if (!fs.existsSync(distDir)) {
    sendText(res, 503, '请先执行 npm run build 生成 dist/，再启动服务。');
    return;
  }

  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const candidate = safeJoin(distDir, requested);
  if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    serveFile(res, candidate, method);
    return;
  }

  const ext = path.extname(pathname);
  if (ext && ext !== '.html') {
    sendText(res, 404, 'Not Found');
    return;
  }

  // SPA 路由回退到 index.html。
  serveFile(res, path.join(distDir, 'index.html'), method);
});

server.listen(port, host, () => {
  console.log(`自画像 Web 已启动：http://127.0.0.1:${port}/`);
  if (host === '0.0.0.0') console.log('同一局域网内的设备可通过 http://<本机IP>:' + port + '/ 访问');
});
