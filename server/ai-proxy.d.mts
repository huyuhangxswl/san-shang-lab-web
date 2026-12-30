import type { IncomingMessage, ServerResponse } from 'node:http';

export function createAiProxyMiddleware(): (
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void
) => void | Promise<void>;
