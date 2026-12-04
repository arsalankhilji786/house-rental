import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { createPrisma } from "./prisma";

// One client per process; reused across hot reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = (globalForPrisma.prisma ??= createPrisma());
