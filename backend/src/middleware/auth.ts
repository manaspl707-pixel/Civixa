import type { NextFunction, Request, Response } from 'express';
import { db } from '../db/database.js';
import { verifyToken } from '../utils/crypto.js';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_demo: boolean;
  demo_persona: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  let token = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (typeof req.query.token === 'string') {
    token = req.query.token.trim();
  }

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in or enter Demo Mode.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid token. Please log in again.' });
    return;
  }

  const row = db
    .prepare('SELECT id, email, full_name, role, is_demo, demo_persona FROM users WHERE id = ?')
    .get(payload.sub) as
    | {
        id: string;
        email: string;
        full_name: string;
        role: string;
        is_demo: number;
        demo_persona: string | null;
      }
    | undefined;

  if (!row) {
    res.status(401).json({ error: 'User account not found.' });
    return;
  }

  req.user = {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
    is_demo: Boolean(row.is_demo),
    demo_persona: row.demo_persona,
  };
  next();
}
