import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { safeNextPath } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/session";

export const metadata = {
  title: "Create account",
  robots: { index: false, follow: false },
};

export default async function RegisterPage({ searchParams }: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  const query = await searchParams;
  const user = await getCurrentUser();
  if (user?.mustChangePassword) redirect("/change-password");
  if (user) redirect("/dashboard");
  const role = query.role === "home_owner" || query.role === "agent" ? query.role : "tenant";
  return (
    <div className="narrow">
      <h1>Create your account</h1>
      <RegisterForm initialRole={role} next={safeNextPath(query.next, "/")} />
      <p>Already registered? <Link href="/login">Sign in</Link>.</p>
    </div>
  );
}
