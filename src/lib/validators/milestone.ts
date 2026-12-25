import { z } from "zod";

export const milestoneSchema = z.object({
  childId: z.string().min(1, "Select a child."),
  title: z.string().trim().min(2, "Enter a milestone title.").max(120, "Use 120 characters or fewer."),
  category: z.string().trim().min(2, "Enter a category.").max(40, "Use 40 characters or fewer."),
  scheduledOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid milestone date."),
  remindAt: z.string().optional().nullable(),
  notes: z.string().trim().max(1000, "Keep notes under 1,000 characters."),
});
