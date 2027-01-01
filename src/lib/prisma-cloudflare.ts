import { env } from "cloudflare:workers";
import { PrismaClient } from "@prisma/client/wasm";
import { PrismaD1 } from "@prisma/adapter-d1";

function createD1Prisma(): PrismaClient {
  const binding = (env as unknown as { DB?: unknown }).DB;
  if (!binding) {
    throw new Error("[prisma-cloudflare] Missing Cloudflare D1 binding `DB`.");
  }
  const adapter = new PrismaD1(binding as ConstructorParameters<typeof PrismaD1>[0]);
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error"] : [],
  });
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = createD1Prisma() as unknown as Record<PropertyKey, unknown>;
    const val = client[prop];
    return typeof val === "function" ? val.bind(client) : val;
  },
});
