import "dotenv/config";
import argon2 from "argon2";
import { PrismaClient, UserRole, UserStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  if (process.env.IVED_ALLOW_BOOTSTRAP !== "YES") {
    throw new Error("Provisionamento bloqueado. Defina IVED_ALLOW_BOOTSTRAP=YES apenas durante a execução controlada.");
  }
  const name = process.env.BOOTSTRAP_INSTITUTION_NAME?.trim();
  const slug = process.env.BOOTSTRAP_INSTITUTION_SLUG?.trim().toLowerCase();
  const adminName = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

  if (!name || !slug || !adminName || !email || !password) {
    throw new Error("Informe nome/slug da instituição e nome/e-mail/senha do administrador nas variáveis de ambiente.");
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("O identificador da instituição deve conter apenas letras minúsculas, números e hífens.");
  }
  if (password.length < 14 || password.length > 128) {
    throw new Error("A senha inicial do administrador deve ter entre 14 e 128 caracteres.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("E-mail administrativo inválido.");
  }

  const existing = await prisma.institution.findUnique({ where: { slug } });
  if (existing) throw new Error("Já existe uma instituição com esse identificador. O bootstrap não altera cadastros existentes.");

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const institution = await prisma.$transaction(async (tx) => {
    const createdInstitution = await tx.institution.create({ data: { name, slug } });
    await tx.user.create({
      data: {
        institutionId: createdInstitution.id,
        name: adminName,
        email,
        passwordHash,
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
      },
    });
    return createdInstitution;
  });

  console.info(`Instituição e administrador inicial provisionados. Instituição: ${institution.slug}; e-mail: ${email}`);
}

main()
  .catch((error) => {
    console.error("Falha no provisionamento IVED:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
