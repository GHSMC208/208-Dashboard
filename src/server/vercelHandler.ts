import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from './createApiApp.ts';

const app = createApiApp();

/**
 * Vercel Serverless Function entrypoint for /api/*.
 * Restores the full /api/<subpath> URL when vercel.json rewrites /api/(.*) -> /api?__vercel_path=$1,
 * while preserving any additional query parameters and direct /api/* invocations.
 */
export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const rawUrl = req.url || '/api';

  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    const rewrittenPath = parsed.searchParams.get('__vercel_path');

    if (rewrittenPath !== null) {
      parsed.searchParams.delete('__vercel_path');
      const cleanSubpath = rewrittenPath.replace(/^\/+/, '');
      const targetPath =
        parsed.pathname === '/api' || parsed.pathname === '/api/' || parsed.pathname === '/'
          ? cleanSubpath
            ? `/api/${cleanSubpath}`
            : '/api'
          : parsed.pathname;
      const remainingQuery = parsed.searchParams.toString();
      req.url = remainingQuery ? `${targetPath}?${remainingQuery}` : targetPath;
    }
  } catch {
    // Preserve original req.url if URL parsing fails
  }

  app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
