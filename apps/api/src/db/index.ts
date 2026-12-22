import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "./schema";
import fs from "node:fs";

// Garantir que a pasta exista
fs.mkdirSync("data", { recursive: true });

const sqlite = new Database("data/app.db");
export const db = drizzle(sqlite, { schema });
