import { PrismaClient } from '../../generated/prisma';

// Global variable to prevent multiple Prisma instances in development
declare global {
  var __prisma: PrismaClient | undefined;
}

// Connection pooling configuration
// Note: Don't add query params here - they should be in DATABASE_URL itself
const prismaClient = globalThis.__prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prismaClient;
}

export const prisma = prismaClient;
export default prismaClient;
