import { z } from "zod";

const memoryDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid memory date.")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Enter a valid memory date.")
  .refine((value) => new Date(`${value}T00:00:00.000Z`) <= new Date(), "Memory date cannot be in the future.");

export const memorySchema = z.object({
  childId: z.string().min(1, "Select a child."),
  type: z.enum(["photo", "video", "voice", "written"]),
  title: z.string().trim().min(2, "Enter a title.").max(120, "Use 120 characters or fewer."),
  body: z.string().trim().max(10000, "Keep the memory under 10,000 characters."),
  capturedAt: memoryDate,
  tags: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
  milestoneId: z.string().nullable().optional(),
});
