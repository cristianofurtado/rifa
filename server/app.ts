import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { exportPaidTicketsToCsv, exportPaidTicketsToJson } from '../src/utils/formatters';
import {
  createRequireAdminMiddleware,
  getAuthenticatedUser,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyAdminCredentials,
} from './auth/session';
import type { ServerConfig } from './config';
import type { JsonRaffleStore } from './db/jsonStore';
import { AppProblemError, sendProblem } from './errors';

const createReservationSchema = z.object({
  numbers: z.array(z.number().int().min(0).max(99)).min(1).max(100),
  participant: z.object({
    firstName: z.string().trim().min(1, 'Nome é obrigatório.').max(60),
    lastName: z.string().trim().min(1, 'Sobrenome é obrigatório.').max(60),
    nick: z.string().trim().max(40).optional(),
    contact: z.string().trim().min(3, 'Contato é obrigatório.').max(120),
  }),
  totalAmount: z.number().positive(),
  txid: z.string().trim().min(1).max(25),
  pixPayload: z.string().trim().min(10).max(512),
});

const updateStatusSchema = z.object({
  status: z.enum(['reserved', 'paid', 'cancelled']),
});

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Usuário é obrigatório.'),
  password: z.string().min(1, 'Senha é obrigatória.'),
});

export function createApp(config: ServerConfig, store: JsonRaffleStore) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Structured JSON logging with requestId and zero PII
  app.use((req, res, next) => {
    const requestId = crypto.randomUUID();
    res.locals.requestId = requestId;
    const start = Date.now();
    res.on('finish', () => {
      if (process.env.NODE_ENV !== 'test') {
        console.log(
          JSON.stringify({
            timestamp: new Date().toISOString(),
            requestId,
            method: req.method,
            path: req.path,
            status: res.statusCode,
            durationMs: Date.now() - start,
          })
        );
      }
    });
    next();
  });

  const requireAdmin = createRequireAdminMiddleware(config.sessionSecret);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/public/state', async (_req, res, next) => {
    try {
      const state = await store.getPublicState();
      res.json(state);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/reservations', async (req, res, next) => {
    try {
      const parsed = createReservationSchema.safeParse(req.body);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]?.message || 'Dados inválidos.';
        throw new AppProblemError(400, 'Dados inválidos', firstIssue);
      }

      const created = await store.createReservation(parsed.data);
      res.status(201).json({ reservation: created });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/session', (req, res) => {
    const username = getAuthenticatedUser(req, config.sessionSecret);
    if (!username) {
      res.json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, username });
  });

  app.post('/api/admin/login', (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppProblemError(400, 'Credenciais inválidas', 'Informe usuário e senha.');
      }

      const valid = verifyAdminCredentials(
        parsed.data.username,
        parsed.data.password,
        config.adminUser,
        config.adminPassword
      );

      if (!valid) {
        throw new AppProblemError(401, 'Falha na autenticação', 'Usuário ou senha inválidos.');
      }

      const token = signSessionToken(parsed.data.username, config.sessionSecret);
      res.cookie(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.isProduction,
        path: '/',
        maxAge: 8 * 60 * 60 * 1000,
      });

      res.json({ authenticated: true, username: parsed.data.username });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json({ authenticated: false });
  });

  app.get('/api/admin/reservations', requireAdmin, async (_req, res, next) => {
    try {
      const data = await store.getAllReservations();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/admin/reservations/:id', requireAdmin, async (req, res, next) => {
    try {
      const parsed = updateStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppProblemError(400, 'Status inválido', 'Status permitido: reserved, paid ou cancelled.');
      }

      const updated = await store.updateReservationStatus(String(req.params.id), parsed.data.status);
      res.json({ reservation: updated });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/report.html', requireAdmin, async (_req, res, next) => {
    try {
      const html = await store.getReportHtml();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/export.json', requireAdmin, async (_req, res, next) => {
    try {
      const { reservations } = await store.getAllReservations();
      const json = exportPaidTicketsToJson(reservations);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="rifa-pagos-bate-papo-nerd.json"');
      res.send(json);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/export.csv', requireAdmin, async (_req, res, next) => {
    try {
      const { reservations } = await store.getAllReservations();
      const csv = exportPaidTicketsToCsv(reservations);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="rifa-pagos-bate-papo-nerd.csv"');
      res.send(csv);
    } catch (err) {
      next(err);
    }
  });

  // RFC 7807 error handler
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppProblemError) {
      sendProblem(res, req, err.status, err.title, err.message, err.type);
      return;
    }

    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        requestId: res.locals.requestId,
        error: err instanceof Error ? err.message : 'Unknown error',
        stack: err instanceof Error ? err.stack : undefined,
      })
    );

    sendProblem(
      res,
      req,
      500,
      'Erro interno',
      'Ocorreu um erro inesperado ao processar a requisição.'
    );
  });

  return app;
}
