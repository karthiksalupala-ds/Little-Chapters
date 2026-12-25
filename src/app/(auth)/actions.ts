"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";

import { createSession, destroySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema, registerSchema } from "@/lib/validators/auth";

function formError(path: "/login" | "/register", message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function registerAction(formData: FormData) {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) formError("/register", parsed.error.issues[0]?.message ?? "Please check your details.");

  const existingUser = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existingUser) formError("/register", "An account with that email already exists.");

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
    },
  });

  await createSession(user.id);
  redirect("/onboarding");
}

export async function loginAction(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) formError("/login", "Enter your email and password.");

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    formError("/login", "Email or password is incorrect.");
  }

  await createSession(user.id);
  const childCount = await prisma.child.count({ where: { ownerId: user.id } });
  redirect(childCount === 0 ? "/onboarding" : "/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
