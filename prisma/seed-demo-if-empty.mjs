import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

try {
  if (process.env.DEMO_SEED_ENABLED === "true") {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      await prisma.$disconnect();
      const result = spawnSync(process.execPath, ["prisma/seed-demo.mjs"], {
        env: process.env,
        stdio: "inherit",
      });
      if (result.error) throw result.error;
      if (result.status !== 0) {
        throw new Error(`Initial demo seed failed with exit code ${result.status ?? "unknown"}.`);
      }
    }
  }
} finally {
  await prisma.$disconnect();
}
