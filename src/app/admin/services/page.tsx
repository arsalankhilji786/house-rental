import { ActionButton } from "@/components/ActionButton";
import { formatDate } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { AddProviderForm } from "./AddProviderForm";

export const metadata = { title: "Service Providers" };

export default async function AdminServicesPage() {
  await requirePageUser("/admin/services", "admin");

  let providers: {
    id: string; name: string; phone: string; city: string;
    description: string; rating: unknown; reviewCount: number;
    isVerified: boolean; isActive: boolean; createdAt: Date;
    category: { displayName: string };
  }[] = [];
  let categories: { id: string; name: string; displayName: string }[] = [];

  try {
    [providers, categories] = await Promise.all([
      db.serviceProvider.findMany({
        orderBy: { createdAt: "desc" },
        include: { category: { select: { displayName: true } } },
      }),
      db.serviceCategory.findMany({
        select: { id: true, name: true, displayName: true },
        orderBy: { name: "asc" },
      }),
    ]);
  } catch {
    // tables may not exist
  }

  return (
    <>
      <h1>Service Providers</h1>

      <AddProviderForm categories={categories} />

      <div className="card table-wrap" style={{ marginTop: "1.5rem" }}>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>City</th>
              <th>Category</th>
              <th>Rating</th>
              <th>Verified</th>
              <th>Active</th>
              <th>Added</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {providers.map((p) => (
              <tr key={p.id}>
                <td>
                  {p.name}
                  <div className="muted" style={{ fontSize: "0.8rem", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.description}
                  </div>
                </td>
                <td>{p.phone}</td>
                <td>{p.city}</td>
                <td>{p.category.displayName}</td>
                <td>{String(p.rating)} ({p.reviewCount})</td>
                <td>
                  <span className={p.isVerified ? "pill pill-good" : "pill pill-muted"}>
                    {p.isVerified ? "Verified" : "Unverified"}
                  </span>
                </td>
                <td>
                  <span className={p.isActive ? "pill pill-good" : "pill pill-bad"}>
                    {p.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>{formatDate(p.createdAt)}</td>
                <td>
                  <span className="row-start">
                    <ActionButton
                      url={`/api/admin/services/${p.id}`}
                      method="PATCH"
                      body={{ isVerified: !p.isVerified }}
                      confirm={p.isVerified ? "Remove verification?" : "Verify this provider?"}
                    >
                      {p.isVerified ? "Unverify" : "Verify"}
                    </ActionButton>
                    <ActionButton
                      url={`/api/admin/services/${p.id}`}
                      method="PATCH"
                      body={{ isActive: !p.isActive }}
                      variant={p.isActive ? "danger" : undefined}
                      confirm={p.isActive ? "Deactivate this provider?" : "Activate this provider?"}
                    >
                      {p.isActive ? "Deactivate" : "Activate"}
                    </ActionButton>
                    <ActionButton
                      url={`/api/admin/services/${p.id}`}
                      method="DELETE"
                      variant="danger"
                      confirm="Delete this provider permanently?"
                    >
                      Delete
                    </ActionButton>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {providers.length === 0 && <p style={{ padding: "1rem" }}>No service providers yet. Add one above.</p>}
      </div>
    </>
  );
}
