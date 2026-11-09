/**
 * The single Prisma client used by every service (data layer access point).
 * Controllers never talk to the database directly; they call services.
 */
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();
