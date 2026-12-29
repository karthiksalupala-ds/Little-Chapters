import { spawnSync } from "node:child_process";

if (process.env.VERCEL_ENV !== "production") {
  throw new Error("Demo database inspection refused outside a Production Vercel build.");
}

const generated = spawnSync("npx", ["prisma", "generate", "--schema", "prisma/postgres/schema.prisma"], {
  stdio: "ignore",
  env: process.env,
});
if (generated.error || generated.status !== 0) {
  console.log("Production database inspection could not prepare Prisma.");
  process.exit(1);
}

const { PrismaClient } = await import("@prisma/client");
const prisma = new PrismaClient();
const demoEmail = "demo@littlechapters.app";

try {
  const [userCount, demoUser, childCount, memoryCount, milestoneCount, storyCount] = await Promise.all([
    prisma.user.count(),
    prisma.user.findUnique({ where: { email: demoEmail }, select: { id: true } }),
    prisma.child.count(),
    prisma.memory.count(),
    prisma.milestone.count(),
    prisma.story.count(),
  ]);
  const nonDemoUserCount = await prisma.user.count({ where: { email: { not: demoEmail } } });
  const empty = userCount === 0 && childCount === 0 && memoryCount === 0 && milestoneCount === 0 && storyCount === 0;
  const demoOnly = userCount === 1 && Boolean(demoUser) && nonDemoUserCount === 0;
  const state = empty ? "empty" : demoOnly ? "demo-only" : "contains-other-data";
  console.log(`Production demo database: state=${state}, users=${userCount}, demoAccountPresent=${Boolean(demoUser)}, children=${childCount}, memories=${memoryCount}, milestones=${milestoneCount}, stories=${storyCount}`);
  console.log(`Seed storage prerequisites: blobDriver=${process.env.MEDIA_STORAGE_DRIVER === "vercel-blob"}, readWriteTokenPresent=${Boolean(process.env.BLOB_READ_WRITE_TOKEN)}`);
} finally {
  await prisma.$disconnect();
}

process.exit(1);
