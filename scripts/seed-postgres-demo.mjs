import { spawnSync } from "node:child_process";

const windows = process.platform === "win32";
const prismaCommand = windows ? "npx.cmd" : "npx";

function runPrisma(args, env = process.env) {
  const result = spawnSync(prismaCommand, ["prisma", ...args], {
    stdio: "inherit",
    shell: windows,
    env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Prisma command failed: prisma ${args.join(" ")}`);
}

if (process.env.DEMO_SEED_ENABLED !== "true") {
  throw new Error("Demo seed blocked. Set DEMO_SEED_ENABLED=true only for a dedicated demo database.");
}
if (!/^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL_POOLED ?? "")) {
  throw new Error("PostgreSQL demo seeding requires DATABASE_URL_POOLED to point to a dedicated PostgreSQL database.");
}

let seedError;
let restoreError;
try {
  runPrisma(["generate", "--schema", "prisma/postgres/schema.prisma"]);
  runPrisma(["db", "seed", "--schema", "prisma/postgres/schema.prisma"]);
} catch (error) {
  seedError = error;
} finally {
  try {
    runPrisma(["generate", "--schema", "prisma/schema.prisma"], {
      ...process.env,
      DATABASE_URL1: "file:./demo.db",
    });
  } catch (error) {
    restoreError = error;
  }
}

if (seedError && restoreError) {
  throw new AggregateError([seedError, restoreError], "PostgreSQL demo seeding and SQLite Prisma client restoration both failed.");
}
if (seedError) throw seedError;
if (restoreError) throw restoreError;
