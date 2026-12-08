import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { sendProblem } from '../errors.js';

export const SESSION_COOKIE_NAME = 'bpn_admin_session';
const DEFAULT_TTL_SECONDS = 8 * 60 * 60; // 8 hours

interface SessionPayload {
  sub: string;
  exp: number;
}

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function verifyAdminCredentials(
  username: string,
  password: string,
  expectedUser: string,
  expectedPassword: string
): boolean {
  const userMatch = crypto.timingSafeEqual(sha256(username), sha256(expectedUser));
  const passMatch = crypto.timingSafeEqual(sha256(password), sha256(expectedPassword));
  return userMatch && passMatch;
}

export function signSessionToken(
  username: string,
  secret: string,
  ttlSeconds = DEFAULT_TTL_SECONDS
): string {
  const payload: SessionPayload = {
    sub: username,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

export function verifySessionToken(token: string, secret: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const a = Buffer.from(sigB64, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.sub || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    const value = part.slice(eqIndex + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(value);
    }
  }
  return result;
}

export function getAuthenticatedUser(req: Request, secret: string): string | null {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  const payload = verifySessionToken(token, secret);
  return payload?.sub ?? null;
}

export function createRequireAdminMiddleware(sessionSecret: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = getAuthenticatedUser(req, sessionSecret);
    if (!user) {
      sendProblem(
        res,
        req,
        401,
        'Não autorizado',
        'Faça login como administrador para acessar os dados dos participantes.'
      );
      return;
    }
    res.locals.adminUser = user;
    next();
  };
}
