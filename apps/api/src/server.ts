import "dotenv/config";
import { randomBytes, createHash } from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import argon2 from "argon2";
import { z } from "zod";
import { PrismaClient, UserRole, UserStatus } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();
const port = Number(process.env.PORT ?? 3333);
const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:5173";
const isProduction = process.env.NODE_ENV === "production";
const sessionCookie = "ived_session";
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;
const invitationDurationMs = 48 * 60 * 60 * 1000;

type AuthUser = { id: string; name: string; email: string; role: UserRole; institutionId: string };
declare global {
  namespace Express { interface Request { authUser?: AuthUser } }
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
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30,
  standardHeaders: "draft-7", legacyHeaders: false,
});
const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");
const cookieOptions = {
  httpOnly: true, secure: isProduction, sameSite: "lax" as const,
  path: "/", maxAge: sessionDurationMs,
};
function requireSameOrigin(req: Request, res: Response, next: NextFunction) {
  if (req.get("origin") !== webOrigin) {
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
function requireRoles(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      res.status(403).json({ error: "Você não tem permissão para esta operação." });
      return;
    }
    next();
  };
}
function safeUser(user: { id: string; name: string; email: string; role: UserRole; status: UserStatus; createdAt: Date; lastLoginAt: Date | null }) {
  return {
    id: user.id, name: user.name, email: user.email, role: user.role,
    status: user.status, createdAt: user.createdAt, lastLoginAt: user.lastLoginAt,
  };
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
      res.status(400).json({ error: "Informe a instituição, um e-mail válido e a senha." });
      return;
    }
    const user = await prisma.user.findFirst({
      where: { email: parsed.data.email.toLowerCase(), institution: { slug: parsed.data.institutionSlug } },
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

app.post("/api/auth/activate", authLimiter, requireSameOrigin, async (req, res, next) => {
  try {
    const parsed = z.object({
      token: z.string().min(32).max(200),
      password: z.string().min(12).max(128),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Token inválido ou senha fora dos critérios mínimos." });
      return;
    }
    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const invitation = await tx.passwordResetToken.findUnique({
        where: { tokenHash: hashToken(parsed.data.token) },
      });
      if (!invitation || invitation.usedAt || invitation.expiresAt <= now) return null;
      const consumed = await tx.passwordResetToken.updateMany({
        where: { id: invitation.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) return null;
      const passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id });
      const user = await tx.user.update({
        where: { id: invitation.userId },
        data: { passwordHash, status: UserStatus.ACTIVE },
      });
      await tx.auditEvent.create({
        data: { actorId: user.id, action: "USER_ACTIVATED", entityType: "User", entityId: user.id, ipAddress: req.ip },
      });
      return user;
    });
    if (!result) {
      res.status(400).json({ error: "Convite inválido, expirado ou já utilizado." });
      return;
    }
    res.status(200).json({ message: "Conta ativada. Você já pode entrar no portal." });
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

app.get("/api/admin/overview", authenticate, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), adminLimiter, async (req, res, next) => {
  try {
    const institutionId = req.authUser!.institutionId;
    const [students, teachers, courses, classes, activeEnrollments] = await Promise.all([
      prisma.user.count({ where: { institutionId, role: UserRole.STUDENT } }),
      prisma.user.count({ where: { institutionId, role: UserRole.TEACHER } }),
      prisma.course.count({ where: { institutionId } }),
      prisma.classGroup.count({ where: { institutionId } }),
      prisma.enrollment.count({ where: { status: "ACTIVE", class: { institutionId } } }),
    ]);
    res.json({ students, teachers, courses, classes, activeEnrollments });
  } catch (error) { next(error); }
});

// All user-management operations are scoped to the authenticated institution.
app.get("/api/admin/users", authenticate, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), adminLimiter, async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: { institutionId: req.authUser!.institutionId },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true, lastLoginAt: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    res.json({ users });
  } catch (error) { next(error); }
});

app.post("/api/admin/users", authenticate, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), adminLimiter, requireSameOrigin, async (req, res, next) => {
  try {
    const parsed = z.object({
      name: z.string().trim().min(3).max(120),
      email: z.string().trim().email().max(254),
      role: z.nativeEnum(UserRole).refine((role) => role !== UserRole.SUPER_ADMIN && role !== UserRole.ADMIN, "Papel não permitido para convite."),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dados inválidos. Administradores não podem ser convidados por este formulário." });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { institutionId_email: { institutionId: req.authUser!.institutionId, email } },
    });
    if (existing) {
      res.status(409).json({ error: "Já existe um cadastro com este e-mail nesta instituição." });
      return;
    }
    const temporaryHash = await argon2.hash(randomBytes(48).toString("base64url"), { type: argon2.argon2id });
    const rawInvitation = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + invitationDurationMs);
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          institutionId: req.authUser!.institutionId,
          name: parsed.data.name,
          email,
          passwordHash: temporaryHash,
          role: parsed.data.role,
          status: UserStatus.INVITED,
        },
      });
      await tx.passwordResetToken.create({
        data: { userId: user.id, tokenHash: hashToken(rawInvitation), expiresAt },
      });
      await tx.auditEvent.create({
        data: {
          actorId: req.authUser!.id, action: "USER_INVITED", entityType: "User",
          entityId: user.id, metadata: { invitedRole: user.role },
          ipAddress: req.ip, userAgent: req.get("user-agent"),
        },
      });
      return user;
    });
    res.status(201).json({
      user: safeUser({ ...created, lastLoginAt: created.lastLoginAt }),
      invitation: { token: rawInvitation, expiresAt, delivery: "manual_pending_email_integration" },
    });
  } catch (error) { next(error); }
});

app.patch("/api/admin/users/:userId/status", authenticate, requireRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN), adminLimiter, requireSameOrigin, async (req, res, next) => {
  try {
    const userId = String(req.params.userId);
    const parsed = z.object({ status: z.enum(["ACTIVE", "SUSPENDED", "DISABLED"]) }).safeParse(req.body);
    if (!parsed.success || userId === req.authUser!.id) {
      res.status(400).json({ error: "Situação inválida ou operação não permitida para o próprio usuário." });
      return;
    }
    const target = await prisma.user.findFirst({
      where: { id: userId, institutionId: req.authUser!.institutionId },
    });
    if (!target || target.status === UserStatus.INVITED || target.role === UserRole.ADMIN || target.role === UserRole.SUPER_ADMIN) {
      res.status(404).json({ error: "Usuário não encontrado ou fora do escopo de gerenciamento." });
      return;
    }
    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({ where: { id: target.id }, data: { status: parsed.data.status } });
      if (parsed.data.status !== "ACTIVE") {
        await tx.session.deleteMany({ where: { userId: target.id } });
      }
      await tx.auditEvent.create({
        data: {
          actorId: req.authUser!.id, action: "USER_STATUS_CHANGED", entityType: "User",
          entityId: target.id, metadata: { from: target.status, to: parsed.data.status }, ipAddress: req.ip,
        },
      });
      return user;
    });
    res.json({ user: safeUser({ ...updated, lastLoginAt: updated.lastLoginAt }) });
  } catch (error) { next(error); }
});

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
