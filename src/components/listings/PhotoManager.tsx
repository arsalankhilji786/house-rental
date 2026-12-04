"use client";

import { api } from "@/lib/api-client";
import { MAX_IMAGES_PER_PROPERTY } from "@/lib/constants";
import { mediaUrl } from "@/lib/format";
import { ErrorNote } from "../ui";
import { useAction } from "../use-action";

export function PhotoManager({ propertyId, images }: { propertyId: string; images: string[] }) {
  const { run, busy, error } = useAction();
  const url = `/api/properties/${propertyId}/photos`;

  return (
    <section className="card stack">
      <h2>Photos</h2>
      <div className="thumbs">
        {images.map((key, i) => (
          <figure key={key}>
            <img src={mediaUrl(key)} alt={`Photo ${i + 1}`} />
            <button type="button" className="button button-small button-quiet" disabled={busy}
              onClick={() => run(() => api(url, "DELETE", { key }))}>
              Remove
            </button>
          </figure>
        ))}
      </div>
      {images.length < MAX_IMAGES_PER_PROPERTY && (
        <label className="field">
          <span className="field-label">Add photos</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy}
            onChange={(e) => {
              const input = e.currentTarget;
              const files = [...(input.files ?? [])];
              run(async () => {
                for (const file of files) {
                  const body = new FormData();
                  body.set("file", file);
                  await api(url, "POST", body);
                }
              }).then(() => (input.value = ""));
            }} />
          <span className="hint">
            {busy ? "Uploading…" : "JPG, PNG or WebP, up to 5 MB each. The first photo is the cover."}
          </span>
        </label>
      )}
      <ErrorNote message={error} />
    </section>
  );
}
