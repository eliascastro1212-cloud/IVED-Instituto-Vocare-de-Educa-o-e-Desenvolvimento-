import "dotenv/config";
import { randomBytes, createHash } from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import argon2 from "argon2";
import { z } from "zod";
import { PrismaClient, UserStatus } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();
const port = Number(process.env.PORT ?? 3333);
const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:5173";
const isProduction = process.env.NODE_ENV === "production";
const sessionCookie = "ived_session";
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;

declare global {
  namespace Express {
    interface Request {
      authUser?: { id: string; name: string; email: string; role: string; institutionId: string };
    }
  }
}
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: webOrigin, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10,
  standardHeaders: "draft-7", legacyHeaders: false,
  message: { error: "Muitas tentativas. Aguarde alguns minutos e tente novamente." },
});
const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");
const cookieOptions = {
  httpOnly: true, secure: isProduction, sameSite: "lax" as const,
  path: "/", maxAge: sessionDurationMs,
};
function requireSameOrigin(req: Request, res: Response, next: NextFunction) {
  const origin = req.get("origin");
  if (origin && origin !== webOrigin) {
    res.status(403).json({ error: "Origem não autorizada." });
    return;
  }
  next();
}
async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const rawToken = req.cookies?.[sessionCookie];
    if (!rawToken || typeof rawToken !== "string") {
      res.status(401).json({ error: "Autenticação necessária." });
      return;
    }
    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(rawToken) }, include: { user: true },
    });
    if (!session || session.expiresAt <= new Date() || session.user.status !== UserStatus.ACTIVE) {
      if (session) await prisma.session.delete({ where: { id: session.id } });
      res.clearCookie(sessionCookie, { path: "/" });
      res.status(401).json({ error: "Sessão inválida ou expirada." });
      return;
    }
    req.authUser = {
      id: session.user.id, name: session.user.name, email: session.user.email,
      role: session.user.role, institutionId: session.user.institutionId,
    };
    next();
  } catch (error) { next(error); }
}

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRawUnsafe("SELECT 1");
    res.status(200).json({ status: "ok", database: "connected", service: "ived-api", timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: "degraded", database: "unavailable", service: "ived-api" });
  }
});

app.post("/api/auth/login", authLimiter, requireSameOrigin, async (req, res, next) => {
  try {
    const parsed = z.object({
      institutionSlug: z.string().trim().min(2).max(80).toLowerCase(),
      email: z.string().trim().email().max(254),
      password: z.string().min(1).max(128),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Informe um e-mail válido e a senha." });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findFirst({
      where: { email, institution: { slug: parsed.data.institutionSlug } },
    });
    const matches = user
      ? await argon2.verify(user.passwordHash, parsed.data.password).catch(() => false)
      : false;
    if (!user || !matches || user.status !== UserStatus.ACTIVE) {
      res.status(401).json({ error: "E-mail ou senha inválidos." });
      return;
    }
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + sessionDurationMs);
    await prisma.$transaction([
      prisma.session.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt } }),
      prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }),
      prisma.auditEvent.create({ data: {
        actorId: user.id, action: "AUTH_LOGIN", entityType: "User", entityId: user.id,
        ipAddress: req.ip, userAgent: req.get("user-agent"),
      } }),
    ]);
    res.cookie(sessionCookie, token, cookieOptions);
    res.json({ user: {
      id: user.id, name: user.name, email: user.email, role: user.role,
      institutionId: user.institutionId,
    } });
  } catch (error) { next(error); }
});

app.post("/api/auth/logout", requireSameOrigin, async (req, res, next) => {
  try {
    const token = req.cookies?.[sessionCookie];
    if (typeof token === "string") {
      await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
    }
    res.clearCookie(sessionCookie, {
      httpOnly: true, secure: isProduction, sameSite: "lax", path: "/",
    });
    res.status(204).end();
  } catch (error) { next(error); }
});

app.get("/api/auth/me", authenticate, (req, res) => res.json({ user: req.authUser }));

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("IVED API error:", error);
  res.status(500).json({ error: "Não foi possível concluir a operação." });
});
const server = app.listen(port, () => console.info(`IVED API listening on port ${port}`));
async function shutdown() {
  server.close();
  await prisma.$disconnect();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
