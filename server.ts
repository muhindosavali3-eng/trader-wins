import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  analyzeCandidateWithGroq,
  getAiStatusPayload,
  runGroqConnectionTest,
  validateCandidate,
} from './server/groqService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const NEWS_SOURCE_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';
const CACHE_TTL_MS = 60_000;

interface CachedNews {
  payload: unknown;
  fetchedAt: number;
}

let newsCache: CachedNews | null = null;

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');

  // Strict JSON size limit for AI endpoints
  app.use('/api/ai', express.json({ limit: '32kb' }));

  // Handle malformed or oversized JSON bodies cleanly
  app.use('/api/ai', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err) {
      const type = String((err as { type?: unknown }).type);
      if (type === 'entity.too.large') {
        res.status(413).json({
          ok: false,
          errorCode: 'PAYLOAD_TOO_LARGE',
          message: 'Charge JSON trop volumineuse (limite : 32 Ko).',
        });
        return;
      }
      if (type === 'entity.parse.failed') {
        res.status(400).json({
          ok: false,
          errorCode: 'INVALID_JSON',
          message: 'JSON mal formé.',
        });
        return;
      }
    }
    next(err);
  });

  // --- AI Status ---
  app.get('/api/ai/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getAiStatusPayload());
  });

  // --- AI Connection Test ---
  app.post('/api/ai/test', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = await runGroqConnectionTest();
    if (!result.ok) {
      const httpStatus =
        result.errorCode === 'SECRET_ABSENT'
          ? 503
          : result.errorCode === 'CLE_REFUSEE'
          ? 401
          : 502;
      res.status(httpStatus).json(result);
      return;
    }
    res.json(result);
  });

  // --- AI Candidate Analysis ---
  app.post('/api/ai/analyze-candidate', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const validation = validateCandidate(req.body);
    if (!validation.ok) {
      res.status(400).json({
        ok: false,
        errorCode: 'INVALID_CANDIDATE',
        message: validation.error,
      });
      return;
    }

    const result = await analyzeCandidateWithGroq(validation.candidate);
    if (!result.ok) {
      const httpStatus =
        result.errorCode === 'SECRET_ABSENT'
          ? 503
          : result.errorCode === 'CLE_REFUSEE'
          ? 401
          : 502;
      res.status(httpStatus).json(result);
      return;
    }

    res.json(result);
  });

  // --- Economic News Proxy (existing) ---
  app.get('/api/news', async (req, res) => {
    const forceRefresh = req.query.refresh === '1';
    const now = Date.now();

    if (!forceRefresh && newsCache && now - newsCache.fetchedAt < CACHE_TTL_MS) {
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        events: newsCache.payload,
        fetchedAt: new Date(newsCache.fetchedAt).toISOString(),
        cached: true,
      });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      const response = await fetch(NEWS_SOURCE_URL, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'TradeBotPro/1.0',
        },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error('Format JSON inattendu');
      }

      newsCache = { payload: data, fetchedAt: now };
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        events: data,
        fetchedAt: new Date(now).toISOString(),
        cached: false,
      });
    } catch {
      res.status(502).json({
        error: 'Impossible de récupérer le calendrier économique depuis la source externe.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`TradeBot Pro server listening on http://localhost:${port}`);
  });
}

startServer();
