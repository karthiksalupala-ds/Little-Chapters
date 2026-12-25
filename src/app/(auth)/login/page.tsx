import Link from "next/link";

import { loginAction } from "@/app/(auth)/actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;

  return (
    <main>
      <h1>Welcome back</h1>
      <p>Pick up where your family&apos;s story left off.</p>
      {error ? <p role="alert">{error}</p> : null}
      <form action={loginAction}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        <button type="submit">Log in</button>
      </form>
      <p>New here? <Link href="/register">Create an account</Link></p>
    </main>
  );
}
