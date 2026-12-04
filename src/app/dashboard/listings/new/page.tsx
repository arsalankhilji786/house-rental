import { PropertyForm } from "@/components/listings/PropertyForm";
import { requirePageUser } from "@/server/auth/guards";

export const metadata = { title: "Add listing" };

export default async function NewListingPage() {
  await requirePageUser("/dashboard/listings/new", "home_owner", "agent");
  return (
    <div className="page">
      <h1>Add a listing</h1>
      <p className="muted">It is saved as a private draft. Add photos on the next screen, then publish.</p>
      <PropertyForm />
    </div>
  );
}
