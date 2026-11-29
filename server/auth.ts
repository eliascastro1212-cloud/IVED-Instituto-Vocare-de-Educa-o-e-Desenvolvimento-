import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export type UserRole = 'admin' | 'professor' | 'aluno';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createToken(user: AuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 12 // 12h
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): AuthUser | null {
  try {
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AuthUser & { exp: number };
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    const userRow = db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(decoded.id) as AuthUser | undefined;
    return userRow || null;
  } catch {
    return null;
  }
}

export function createVideoStreamTicket(userId: number, lessonId: number): string {
  const payload = Buffer.from(
    JSON.stringify({
      kind: 'video_stream',
      uid: userId,
      lid: lessonId,
      exp: Date.now() + 1000 * 60 * 15 // 15 min scoped media ticket
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`video_ticket_v1:${payload}`)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyVideoStreamTicket(ticket: string, lessonId: number): AuthUser | null {
  try {
    const [payload, sig] = ticket.split('.');
    if (!payload || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(`video_ticket_v1:${payload}`)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      kind?: string;
      uid?: number;
      lid?: number;
      exp?: number;
    };
    if (
      decoded.kind !== 'video_stream' ||
      decoded.lid !== lessonId ||
      !decoded.uid ||
      !decoded.exp ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    const userRow = db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(decoded.uid) as AuthUser | undefined;
    return userRow || null;
  } catch {
    return null;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autenticação necessária. Faça login no Portal Acadêmico.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: 'Sessão expirada ou inválida. Faça login novamente.' });
    return;
  }
  req.user = user;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Não autenticado.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Permissão insuficiente para este recurso.' });
      return;
    }
    next();
  };
}

export function isInitialSetupRequired(): boolean {
  const envPasscode = (process.env.IVED_ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) return false;
  const admin = db
    .prepare("SELECT password_hash FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1")
    .get() as { password_hash: string | null } | undefined;
  return !admin || !admin.password_hash;
}
