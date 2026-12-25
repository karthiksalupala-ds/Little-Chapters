import { requireUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <main>
      <h1>{user.name}&apos;s family dashboard</h1>
      <p>Your memories will appear here once a child profile is ready.</p>
    </main>
  );
}
