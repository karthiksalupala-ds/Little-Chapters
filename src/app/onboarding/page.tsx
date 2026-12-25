import { requireUser } from "@/lib/auth";

export default async function OnboardingPage() {
  const user = await requireUser();

  return (
    <main>
      <h1>Welcome, {user.name}</h1>
      <p>Next, we&apos;ll create your child&apos;s private profile.</p>
    </main>
  );
}
