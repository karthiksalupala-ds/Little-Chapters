import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sqliteSchema = readFileSync(path.join(root, "prisma", "schema.prisma"), "utf8");
const postgresSchema = readFileSync(path.join(root, "prisma", "postgres", "schema.prisma"), "utf8");
const datasource = /datasource db\s*\{[^}]*\}\s*/s;
const models = (schema) => schema.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(datasource, "").trim();

if (!datasource.test(sqliteSchema) || !datasource.test(postgresSchema)) {
  throw new Error("Both Prisma schemas must declare a datasource block.");
}

if (models(sqliteSchema) !== models(postgresSchema)) {
  throw new Error("SQLite and PostgreSQL Prisma models have drifted. Keep both schema model sections in sync.");
}

console.log("SQLite and PostgreSQL Prisma models are in sync.");
