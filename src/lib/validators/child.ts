import { z } from "zod";

const dateOfBirth = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth.")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Enter a valid date of birth.")
  .refine((value) => new Date(`${value}T00:00:00.000Z`) <= new Date(), "Date of birth cannot be in the future.");

export const childProfileSchema = z.object({
  name: z.string().trim().min(2, "Enter the child’s name.").max(80, "Use 80 characters or fewer."),
  dateOfBirth,
  notes: z.string().trim().max(500, "Keep the description to 500 characters or fewer."),
});

export type ChildProfileInput = z.infer<typeof childProfileSchema>;
