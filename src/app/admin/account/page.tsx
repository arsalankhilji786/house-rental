import { AdminPasswordForm } from "@/components/admin/AdminPasswordForm";
import { AdminProfileForm } from "@/components/admin/AdminProfileForm";
import { requirePageUser } from "@/server/auth/guards";

export const metadata = { title: "My admin account" };

export default async function AdminAccountPage() {
  const admin = await requirePageUser("/admin/account", "admin");
  return (
    <div className="stack">
      <header>
        <h1>My admin account</h1>
        <p className="muted">Manage your profile details and sign-in password.</p>
      </header>
      <AdminProfileForm initial={{ fullName: admin.fullName, email: admin.email, phone: admin.phone }} />
      <AdminPasswordForm />
    </div>
  );
}
