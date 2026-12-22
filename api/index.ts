import type { Request, Response } from 'express';
import { createFahhemnyApp } from '../server.ts';

const appPromise = createFahhemnyApp();

export default async function handler(req: Request, res: Response) {
  const app = await appPromise;
  const incoming = req as unknown as {
    method?: string;
    body?: unknown;
    readableEnded?: boolean;
    on: (event: string, listener: (...args: unknown[]) => void) => unknown;
  };
  let parsedBody: unknown;
  let bodyTooLarge = false;
  if (incoming.method !== 'GET' && incoming.method !== 'HEAD') {
    let existingBody: unknown;
    try {
      existingBody = incoming.body;
    } catch {
      existingBody = undefined;
    }
    if (existingBody && typeof existingBody === 'object' && !Buffer.isBuffer(existingBody)) {
      parsedBody = existingBody;
    } else if (typeof existingBody === 'string' || Buffer.isBuffer(existingBody)) {
      try {
        const raw = Buffer.isBuffer(existingBody) ? existingBody.toString('utf8') : existingBody;
        parsedBody = raw ? JSON.parse(raw) : undefined;
      } catch {
        parsedBody = undefined;
      }
    } else if (!incoming.readableEnded) {
      const MAX_BYTES = 7 * 1024 * 1024;
      parsedBody = await new Promise<unknown>((resolve) => {
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        let settled = false;
        const finish = (value: unknown) => {
          if (settled) return;
          settled = true;
          resolve(value);
        };
        incoming.on('data', (chunk: unknown) => {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
          totalBytes += buf.length;
          if (totalBytes > MAX_BYTES) {
            bodyTooLarge = true;
            chunks.length = 0;
            return;
          }
          chunks.push(buf);
        });
        incoming.on('end', () => {
          if (bodyTooLarge) {
            finish(undefined);
            return;
          }
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            finish(raw ? JSON.parse(raw) : undefined);
          } catch {
            finish(undefined);
          }
        });
        incoming.on('error', () => finish(undefined));
      });
    }
  }
  if (bodyTooLarge) {
    res.status(413).json({
      error: 'حجم الطلب كبير جداً.',
      errorEn: 'Request payload is too large.',
    });
    return;
  }
  if (parsedBody && typeof parsedBody === 'object') {
    Object.defineProperty(req, 'body', {
      value: parsedBody,
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }
  await new Promise<void>((resolve) => {
    const outgoing = res as unknown as {
      once?: (event: string, listener: () => void) => unknown;
      writableEnded?: boolean;
    };
    if (outgoing.writableEnded || typeof outgoing.once !== 'function') {
      resolve();
      return;
    }
    outgoing.once('finish', resolve);
    outgoing.once('close', resolve);
    app(req as never, res as never);
  });
}
