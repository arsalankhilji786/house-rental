import Link from "next/link";
import { FlagActions } from "@/components/admin/FlagActions";
import { FLAG_REASONS } from "@/lib/constants";
import { formatDate, propertyHref } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { listOpenFlags } from "@/server/services/moderation.service";

export const metadata = { title: "Reported listings" };

export default async function FlagsPage() {
  await requirePageUser("/admin/flags", "admin");
  const flags = await listOpenFlags();
  return (
    <>
      <h1>Reported listings</h1>
      {flags.length === 0 && <p className="card empty">No open reports.</p>}
      {flags.map((f) => (
        <section key={f.id} className="card">
          <h2><Link href={propertyHref(f.property)}>{f.property.title}</Link></h2>
          <p><strong>{FLAG_REASONS[f.reason]}</strong></p>
          {f.details && <p>{f.details}</p>}
          <p className="muted">
            Reported by {f.reporter.fullName} on {formatDate(f.createdAt)}. Listed by{" "}
            <Link href={`/admin/users/${f.property.lister.id}`}>{f.property.lister.fullName}</Link>.
          </p>
          <FlagActions flagId={f.id} />
        </section>
      ))}
    </>
  );
}
