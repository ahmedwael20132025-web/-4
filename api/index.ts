import type { Request, Response } from 'express';
import { createFahhemnyApp } from '../server.ts';

const appPromise = createFahhemnyApp();

export default async function handler(req: Request, res: Response) {
  const app = await appPromise;
  let parsedBody: unknown;
  if ((req as unknown as { method?: string }).method !== 'GET' &&
      (req as unknown as { method?: string }).method !== 'HEAD') {
    parsedBody = await new Promise<unknown>((resolve) => {
      const chunks: Buffer[] = [];
      const incoming = req as unknown as {
        on: (event: string, listener: (...args: unknown[]) => void) => unknown;
      };
      incoming.on('data', (chunk: unknown) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      });
      incoming.on('end', () => {
        try {
          const raw = Buffer.concat(chunks).toString('utf8');
          resolve(raw ? JSON.parse(raw) : undefined);
        } catch {
          resolve(undefined);
        }
      });
    });
  }
  if (parsedBody && typeof parsedBody === 'object') {
    Object.defineProperty(req, 'body', {
      value: parsedBody,
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }
  app(req as never, res as never);
}
