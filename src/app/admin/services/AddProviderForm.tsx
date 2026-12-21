"use client";

import { api } from "@/lib/api-client";
import { useAction } from "@/components/use-action";

export function AddProviderForm({ categories }: {
  categories: { id: string; name: string; displayName: string }[];
}) {
  const { run, busy, error, router } = useAction();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    run(
      () => api("/api/admin/services", "POST", {
        name: data.get("name"),
        phone: data.get("phone"),
        city: data.get("city"),
        categoryId: data.get("categoryId"),
        description: data.get("description"),
      }),
      () => {
        form.reset();
        router.refresh();
      },
    );
  }

  return (
    <div className="card" style={{ padding: "1.5rem" }}>
      <h2 style={{ marginBottom: "1rem" }}>Add Service Provider</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "0.75rem" }}>
          <label className="field">
            <span className="field-label">Name</span>
            <input name="name" type="text" required minLength={2} maxLength={120} placeholder="Business name" />
          </label>
          <label className="field">
            <span className="field-label">Phone</span>
            <input name="phone" type="text" required minLength={6} maxLength={16} placeholder="+923001234567" />
          </label>
          <label className="field">
            <span className="field-label">City</span>
            <input name="city" type="text" required minLength={2} maxLength={80} placeholder="Lahore" />
          </label>
          <label className="field">
            <span className="field-label">Category</span>
            <select name="categoryId" required>
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.displayName}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="field" style={{ marginTop: "0.75rem" }}>
          <span className="field-label">Description</span>
          <textarea name="description" required minLength={10} maxLength={2000} rows={2} placeholder="Describe services offered..." />
        </label>
        {error && <p className="field-error" role="alert">{error}</p>}
        <button type="submit" className="button button-small" disabled={busy} style={{ marginTop: "0.75rem" }}>
          {busy ? "Adding..." : "Add Provider"}
        </button>
      </form>
    </div>
  );
}
