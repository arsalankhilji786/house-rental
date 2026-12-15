import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { CreateAdminForm } from "@/components/admin/CreateAdminForm";
import { StatusPill } from "@/components/ui";
import { ROLE_LABELS, type UserRole } from "@/lib/constants";
import { requirePageUser } from "@/server/auth/guards";
import { listUsers } from "@/server/services/moderation.service";

export const metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: {
  searchParams: Promise<{ q?: string; role?: string }>;
}) {
  const admin = await requirePageUser("/admin/users", "admin");
  const { q, role } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 100) : "";
  const roleFilter = role && Object.hasOwn(ROLE_LABELS, role) ? (role as UserRole) : undefined;
  const users = await listUsers(query, roleFilter);

  return (
    <>
      <h1>Users</h1>
      <CreateAdminForm />
      <form className="review" action="/admin/users">
        <input name="q" defaultValue={query} placeholder="Name, email or phone" aria-label="Search users" />
        <select name="role" defaultValue={roleFilter ?? ""} aria-label="Role">
          <option value="">All roles</option>
          {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="button button-small">Search</button>
      </form>
      <div className="card table-wrap">
        <table className="admin-users-table">
          <thead>
            <tr><th>Name</th><th>Role</th><th>Verification</th><th>Account</th><th>Listings</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <Link href={`/admin/users/${u.id}`}>{u.fullName}</Link>
                  <div className="muted">{u.email}</div>
                </td>
                <td>{ROLE_LABELS[u.role]}{u.agencyName ? `, ${u.agencyName}` : ""}</td>
                <td>{u.role === "home_owner" || u.role === "agent"
                  ? <StatusPill status={u.verificationStatus} /> : "Not needed"}</td>
                <td><StatusPill status={u.accountStatus} /></td>
                <td>{u._count.properties}</td>
                <td>{u.id === admin.id
                  ? <span className="muted">Your account</span>
                  : <ActionButton
                    url={`/api/admin/users/${u.id}`}
                    method="PATCH"
                    body={{ accountStatus: u.accountStatus === "active" ? "suspended" : "active" }}
                    confirm={u.accountStatus === "active" ? "Suspend this account and hide its listings?" : undefined}
                    variant={u.accountStatus === "active" ? "danger" : "secondary"}
                  >
                    {u.accountStatus === "active" ? "Disable" : "Enable"}
                  </ActionButton>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <p>No users match that search.</p>}
      </div>
    </>
  );
}
