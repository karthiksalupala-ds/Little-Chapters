import bcrypt from "bcryptjs";
import { put } from "@vercel/blob";
import { PrismaClient } from "@prisma/client";
import { copyFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();
const root = process.cwd();
const demoEmail = "demo@littlechapters.app";
const demoPassword = "LittleChaptersDemo26!";
const demoChildId = "demo-child-mira";

function date(value) {
  return new Date(`${value}T12:00:00.000Z`);
}

async function copyDemoAsset(source, target, category, userId) {
  const sourcePath = path.join(root, source);
  if (process.env.MEDIA_STORAGE_DRIVER === "vercel-blob") {
    const extension = path.extname(target).toLowerCase();
    const contentTypes = {
      ".jpg": "image/jpeg",
      ".mp4": "video/mp4",
    };
    const contentType = contentTypes[extension];
    if (!contentType) throw new Error(`Unsupported demo asset type: ${extension}`);
    const pathname = `users/${userId}/${category}/${randomUUID()}${extension}`;
    const blob = await put(pathname, await readFile(sourcePath), { access: "private", contentType });
    return blob.pathname;
  }

  const directory = path.join(root, "storage", category);
  await mkdir(directory, { recursive: true });
  await copyFile(sourcePath, path.join(directory, target));
  return target;
}

async function seedDemo() {
  if (process.env.DEMO_SEED_ENABLED !== "true") {
    throw new Error("Demo seed blocked. Set DEMO_SEED_ENABLED=true only for a dedicated demo database.");
  }
  if (process.env.VERCEL === "1" && process.env.MEDIA_STORAGE_DRIVER !== "vercel-blob") {
    throw new Error("Vercel demo seeding requires MEDIA_STORAGE_DRIVER=vercel-blob.");
  }

  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: { name: "Demo Parent", passwordHash },
    create: { id: "demo-parent", name: "Demo Parent", email: demoEmail, passwordHash },
  });

  const memoryDirectory = path.join(root, "storage", "memories");
  const childDirectory = path.join(root, "storage", "children");
  if (process.env.MEDIA_STORAGE_DRIVER !== "vercel-blob") {
    await Promise.all([mkdir(memoryDirectory, { recursive: true }), mkdir(childDirectory, { recursive: true })]);
  }
  const profilePhotoPath = await copyDemoAsset("public/images/demo/demo-family-05.jpg", "demo-mira-profile.jpg", "children", user.id);

  await prisma.child.upsert({
    where: { id: demoChildId },
    update: {
      ownerId: user.id,
      name: "Mira",
      dateOfBirth: date("2023-06-08"),
      photoPath: profilePhotoPath,
      notes: "Fictional sample profile for the hackathon walkthrough. No real child or family details.",
    },
    create: {
      id: demoChildId,
      ownerId: user.id,
      name: "Mira",
      dateOfBirth: date("2023-06-08"),
      photoPath: profilePhotoPath,
      notes: "Fictional sample profile for the hackathon walkthrough. No real child or family details.",
    },
  });

  const milestones = [
    {
      id: "demo-milestone-first-smile",
      title: "First smile",
      category: "Firsts",
      expectedAgeMonths: 3,
      scheduledOn: date("2023-09-09"),
      completedOn: date("2023-09-09"),
      status: "completed",
      notes: "A fictional sample milestone from Mira's demo timeline.",
    },
    {
      id: "demo-milestone-first-steps",
      title: "First steps",
      category: "Firsts",
      expectedAgeMonths: 12,
      scheduledOn: date("2024-06-02"),
      completedOn: date("2024-06-02"),
      status: "completed",
      notes: "A fictional sample milestone, linked to a saved memory.",
    },
    {
      id: "demo-milestone-first-birthday",
      title: "First birthday",
      category: "Celebrations",
      expectedAgeMonths: 12,
      scheduledOn: date("2024-06-08"),
      completedOn: date("2024-06-08"),
      status: "completed",
      notes: "A fictional sample birthday milestone.",
    },
    {
      id: "demo-milestone-next-chapter",
      title: "Another year of little firsts",
      category: "Looking ahead",
      expectedAgeMonths: 48,
      scheduledOn: date("2027-06-08"),
      remindAt: date("2027-06-01"),
      status: "upcoming",
      notes: "An upcoming sample milestone with an in-app reminder.",
    },
  ];

  for (const milestone of milestones) {
    const { id, ...data } = milestone;
    await prisma.milestone.upsert({
      where: { id },
      update: { ...data, childId: demoChildId },
      create: { id, ...data, childId: demoChildId },
    });
  }

  const memories = [
    {
      id: "demo-memory-first-days",
      type: "photo",
      title: "All the little firsts",
      body: "A fictional sample memory about the early days at home, told through a family photo collage.",
      capturedAt: date("2023-06-10"),
      tags: ["family", "early days", "photo"],
      mediaPath: "demo-mira-first-days.jpg",
      mediaMime: "image/jpeg",
      asset: "public/images/demo/demo-family-01.jpg",
    },
    {
      id: "demo-memory-first-smile",
      type: "written",
      title: "That first bright smile",
      body: "The whole room seemed to pause for one small grin. A gentle reminder that ordinary mornings can turn into favorite memories.",
      capturedAt: date("2023-09-09"),
      tags: ["firsts", "family", "little moments"],
      milestoneId: "demo-milestone-first-smile",
    },
    {
      id: "demo-memory-family-days",
      type: "photo",
      title: "Days we'll always keep",
      body: "A fictional family-photo collage for trying the private memory timeline.",
      capturedAt: date("2023-12-23"),
      tags: ["family", "adventures", "photo"],
      mediaPath: "demo-mira-family-days.jpg",
      mediaMime: "image/jpeg",
      asset: "public/images/demo/demo-family-04.jpg",
    },
    {
      id: "demo-memory-little-photographer",
      type: "photo",
      title: "Tiny lens, big ideas",
      body: "Mira set out to capture all the little things she noticed around the room. A fictional sample of a curious afternoon.",
      capturedAt: date("2024-02-14"),
      tags: ["play", "curiosity", "photo"],
      mediaPath: "demo-mira-little-photographer.jpg",
      mediaMime: "image/jpeg",
      asset: "public/images/demo/demo-family-02.jpg",
    },
    {
      id: "demo-memory-painting-day",
      type: "photo",
      title: "A masterpiece in every color",
      body: "Paint on the paper, paint on little fingers, and one very proud artist. Fictional demo memory.",
      capturedAt: date("2024-03-23"),
      tags: ["art", "play", "photo"],
      mediaPath: "demo-mira-painting-day.jpg",
      mediaMime: "image/jpeg",
      asset: "public/images/demo/demo-family-03.jpg",
    },
    {
      id: "demo-memory-first-steps",
      type: "written",
      title: "One step, then another",
      body: "A few wobbly steps, a lot of cheering, and a moment the family wanted to keep. This is fictional sample text for the demo.",
      capturedAt: date("2024-06-02"),
      tags: ["firsts", "milestone", "family"],
      milestoneId: "demo-milestone-first-steps",
    },
    {
      id: "demo-memory-first-birthday",
      type: "photo",
      title: "A year of little moments",
      body: "A fictional sample keepsake marking Mira's first birthday and all the small moments around it.",
      capturedAt: date("2024-06-08"),
      tags: ["birthday", "family", "photo"],
      mediaPath: "demo-mira-first-birthday.jpg",
      mediaMime: "image/jpeg",
      asset: "public/images/demo/demo-family-05.jpg",
      milestoneId: "demo-milestone-first-birthday",
    },
    {
      id: "demo-memory-memory-gallery",
      type: "photo",
      title: "One tower at a time",
      body: "Mira and her family made a colorful tower together, one block at a time. Fictional demo memory.",
      capturedAt: date("2024-10-12"),
      tags: ["family", "play", "photo"],
      mediaPath: "demo-mira-memory-gallery.jpg",
      mediaMime: "image/jpeg",
      asset: "public/images/demo/demo-family-06.jpg",
    },
    {
      id: "demo-memory-outdoor-adventures",
      type: "written",
      title: "A playful family afternoon",
      body: "A sunny afternoon filled with games, laughter and time together at home. Fictional demo memory.",
      capturedAt: date("2024-11-10"),
      tags: ["family", "play", "little moments"],
      mediaPath: null,
      mediaMime: null,
    },
    {
      id: "demo-memory-bedtime-story",
      type: "written",
      title: "One more bedtime story",
      body: "The book was closed, the room was quiet, and then came the familiar request: one more story. A fictional little family ritual.",
      capturedAt: date("2025-02-02"),
      tags: ["everyday", "stories", "home"],
    },
    {
      id: "demo-memory-zoo-day",
      type: "written",
      title: "A curious little moment",
      body: "Mira explored her favorite toys while her family shared a quiet afternoon together. Fictional demo memory.",
      capturedAt: date("2025-03-18"),
      tags: ["family", "play", "little moments"],
      mediaPath: null,
      mediaMime: null,
    },
    {
      id: "demo-memory-new-adventures",
      type: "video",
      title: "Little memories in motion",
      body: "A short sample video from the Little Chapters visual collection.",
      capturedAt: date("2025-05-18"),
      tags: ["family", "video", "keepsake"],
      mediaPath: "demo-mira-family-story.mp4",
      mediaMime: "video/mp4",
      asset: "public/little-chapters-finale.mp4",
    },
    {
      id: "demo-memory-tiny-details",
      type: "photo",
      title: "The tiniest details",
      body: "A soft blanket and the smallest toes, saved as a gentle sample of the details families love to remember.",
      capturedAt: date("2023-06-12"),
      tags: ["early days", "family", "photo"],
      mediaPath: "demo-mira-tiny-details.jpg",
      mediaMime: "image/jpeg",
      asset: "public/images/demo/demo-family-09.jpg",
    },
    {
      id: "demo-memory-small-wonders",
      type: "written",
      title: "The little things we notice",
      body: "Small discoveries, familiar voices, and the everyday details that make a childhood feel like its own world. Sample demo writing.",
      capturedAt: date("2025-08-23"),
      tags: ["everyday", "family", "little moments"],
    },
    {
      id: "demo-memory-everyone-together",
      type: "photo",
      title: "A sunset with everyone",
      body: "One warm evening, a whole family gathered by the water. Fictional sample photo memory for the demo.",
      capturedAt: date("2025-09-12"),
      tags: ["family", "together", "photo"],
      mediaPath: "demo-mira-everyone-together.jpg",
      mediaMime: "image/jpeg",
      asset: "public/images/demo/demo-family-10.jpg",
    },
  ];

  for (const memory of memories) {
    const { id, asset, ...data } = memory;
    const mediaPath = asset
      ? await copyDemoAsset(asset, data.mediaPath, "memories", user.id)
      : data.mediaPath;
    const serialized = {
      ...data,
      mediaPath,
      childId: demoChildId,
      createdById: user.id,
      tags: JSON.stringify(data.tags),
      status: "approved",
    };
    await prisma.memory.upsert({
      where: { id },
      update: serialized,
      create: { id, ...serialized },
    });
  }

  const storyMemoryIds = [
    "demo-memory-first-days",
    "demo-memory-first-smile",
    "demo-memory-family-days",
    "demo-memory-first-steps",
    "demo-memory-first-birthday",
  ];
  await prisma.story.upsert({
    where: { id: "demo-story-little-firsts" },
    update: {
      childId: demoChildId,
      createdById: user.id,
      title: "Mira's Little Big Year",
      ageLabel: "A year of firsts",
      body: "A home full of new beginnings.\n\nOne small smile brought the whole room together. Soon there were first steps, family days, and a birthday that gathered a year of little moments into one happy chapter.\n\nThe days moved quickly, but the photographs and notes kept them close. This sample story is ready for a parent to review, edit, and approve.",
      memoryIds: JSON.stringify(storyMemoryIds),
      providerModel: "demo-sample",
    },
    create: {
      id: "demo-story-little-firsts",
      childId: demoChildId,
      createdById: user.id,
      title: "Mira's Little Big Year",
      ageLabel: "A year of firsts",
      body: "A home full of new beginnings.\n\nOne small smile brought the whole room together. Soon there were first steps, family days, and a birthday that gathered a year of little moments into one happy chapter.\n\nThe days moved quickly, but the photographs and notes kept them close. This sample story is ready for a parent to review, edit, and approve.",
      memoryIds: JSON.stringify(storyMemoryIds),
      providerModel: "demo-sample",
      draftStatus: "draft",
      consentGiven: false,
    },
  });

  console.log("Hackathon demo data is ready.");
  console.log(`Login: ${demoEmail}`);
  console.log(`Password: ${demoPassword}`);
  console.log(`${memories.length} memories, ${milestones.length} milestones, and one parent-review story draft were added.`);
}

try {
  await seedDemo();
} finally {
  await prisma.$disconnect();
}
