import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "@/db/schema";

const queryClient = postgres(env.DATABASE_URL, {
  prepare: false,
  max: 10
});

export const db = drizzle(queryClient, { schema });

export type DB = typeof db;
