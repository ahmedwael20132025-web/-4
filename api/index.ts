import type { Request, Response } from 'express';
import { createFahhemnyApp } from '../server.ts';

const appPromise = createFahhemnyApp();

export default async function handler(req: Request, res: Response) {
  const app = await appPromise;
  app(req as never, res as never);
}
