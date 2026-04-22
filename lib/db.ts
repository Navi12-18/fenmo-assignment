import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// Re-use the same sql client across invocations in the same Lambda container.
const client = neon(process.env.DATABASE_URL!);

export const db = drizzle({ client, schema });
