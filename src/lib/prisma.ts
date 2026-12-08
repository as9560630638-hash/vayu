import fs from "fs";
import os from "os";
import path from "path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function resolveDatabaseUrl(): string | undefined {
  const configured = process.env.DATABASE_URL;
  if (process.env.VERCEL) {
    const tmpDb = path.join(os.tmpdir(), "vayudrifters-portal.db");
    try {
      if (!fs.existsSync(tmpDb)) {
        const candidates = [
          path.join(process.cwd(), "prisma", "dev.db"),
          path.join(process.cwd(), "dev.db"),
        ];
        const sourceDb = candidates.find((p) => fs.existsSync(p));
        if (sourceDb) {
          fs.copyFileSync(sourceDb, tmpDb);
        }
      }
      if (fs.existsSync(tmpDb)) return `file:${tmpDb}`;
    } catch (err) {
      console.error("[prisma] Failed to initialize tmp DB:", err);
    }
  }
  return configured;
}

const resolvedUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error"] : [],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
