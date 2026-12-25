import Link from "next/link";

import { registerAction } from "@/app/(auth)/actions";

type RegisterPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const { error } = await searchParams;

  return (
    <main>
      <h1>Create your family account</h1>
      <p>Keep each little chapter private, organised, and close.</p>
      {error ? <p role="alert">{error}</p> : null}
      <form action={registerAction}>
        <label htmlFor="name">Your name</label>
        <input id="name" name="name" autoComplete="name" required />
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <button type="submit">Create account</button>
      </form>
      <p>Already have an account? <Link href="/login">Log in</Link></p>
    </main>
  );
}
