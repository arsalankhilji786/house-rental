import { redirect } from "next/navigation";
import { ChangeTemporaryPasswordForm } from "@/components/auth/ChangeTemporaryPasswordForm";
import { getCurrentUser } from "@/server/auth/session";

export const metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fchange-password");
  if (!user.mustChangePassword) redirect(user.role === "admin" ? "/admin" : "/dashboard");

  return (
    <div className="narrow">
      <h1>Choose a new password</h1>
      <p className="muted">
        This temporary password can only be used to sign in and change your password.
        Set a new password to continue.
      </p>
      <ChangeTemporaryPasswordForm role={user.role} />
    </div>
  );
}
