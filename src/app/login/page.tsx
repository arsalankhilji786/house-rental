import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { safeNextPath } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/session";

export const metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next);
  const user = await getCurrentUser();
  if (user?.mustChangePassword) redirect("/change-password");
  if (user) redirect(next);
  return (
    <div className="narrow">
      <h1>Sign in</h1>
      <LoginForm next={next} />
      <p>New here? <Link href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link>.</p>
    </div>
  );
}
