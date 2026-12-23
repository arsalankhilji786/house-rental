import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionButton } from "@/components/ActionButton";
import { ApplicantCard } from "@/components/admin/ApplicantCard";
import { StatusPill } from "@/components/ui";
import { propertyHref } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { listMine } from "@/server/services/property.service";
import { getApplicant } from "@/server/services/verification.service";

export const metadata = { title: "User" };

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requirePageUser("/admin/users", "admin");
  const { id } = await params;
  const user = z.uuid().safeParse(id).success ? await getApplicant(id) : null;
  if (!user) notFound();
  const listings = await listMine(id);

  return (
    <>
      <ApplicantCard applicant={user} currentAdminId={admin.id} />
      {listings.length > 0 && (
        <section className="card">
          <h2>Listings</h2>
          <ul className="documents">
            {listings.map((p) => (
              <li key={p.id} className="row">
                <div>
                  <Link href={propertyHref(p)}>{p.title}</Link>
                  {p.blockedReason && <p className="field-error">Taken down: {p.blockedReason}</p>}
                </div>
                <div className="row-end">
                  <StatusPill status={p.availabilityStatus} />
                  {p.blockedReason && (
                    <ActionButton url={`/api/admin/properties/${p.id}`} method="PATCH"
                      body={{ blockedReason: "" }} variant="secondary">Lift takedown</ActionButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
