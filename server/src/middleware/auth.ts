import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { store } from "../db/store.js";
import type { AppUser, UserRole } from "../db/types.js";

export interface AuthTokenPayload {
  sub: string;
  jti: string;
  roles: UserRole[];
}

export interface AuthedRequest extends Request {
  user?: AppUser;
  tokenJti?: string;
}

const revokedTokens = new Set<string>();

export function issueSessionToken(user: AppUser): { token: string; expiresInSeconds: number } {
  const jti = crypto.randomUUID();
  const expiresInSeconds = env.SESSION_TTL_MINUTES * 60;
  const token = jwt.sign(
    { sub: user.id, jti, roles: user.roles } satisfies AuthTokenPayload,
    env.JWT_SECRET,
    { expiresIn: expiresInSeconds }
  );
  return { token, expiresInSeconds };
}

export function revokeSessionToken(jti?: string): void {
  if (jti) revokedTokens.add(jti);
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next();
  }
  const token = header.slice(7).trim();
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    if (revokedTokens.has(decoded.jti)) return next();
    const user = store.getUserById(decoded.sub);
    if (user && user.is_active) {
      req.user = user;
      req.tokenJti = decoded.jti;
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  const token = header.slice(7).trim();
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    if (revokedTokens.has(decoded.jti)) {
      res.status(401).json({ error: "Session has been signed out. Please sign in again." });
      return;
    }
    const user = store.getUserById(decoded.sub);
    if (!user || !user.is_active) {
      res.status(401).json({ error: "Account not found or inactive" });
      return;
    }
    req.user = user;
    req.tokenJti = decoded.jti;
    next();
  } catch {
    res.status(401).json({ error: "Session expired or invalid. Please sign in again." });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    const permitted = req.user.roles.some((r) => allowedRoles.includes(r));
    if (!permitted) {
      store.addAuditLog({
        actor_user_id: req.user.id,
        actor_role: req.user.roles.join(","),
        action: "unauthorized_access_blocked",
        resource_type: "route",
        resource_id: req.path,
        metadata: { required_roles: allowedRoles },
      });
      res.status(403).json({ error: "Forbidden: insufficient role permissions" });
      return;
    }
    next();
  };
}
