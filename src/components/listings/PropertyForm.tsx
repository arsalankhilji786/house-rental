"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { AMENITIES, CITIES, isPropertyType, PROPERTY_TYPES, usesRoomCounts } from "@/lib/constants";
import type { PropertyInput } from "@/server/validation/schemas";
import { ErrorNote, Field } from "../ui";
import { useAction } from "../use-action";

/** Creates a listing, or edits one when `id` is given. */
export function PropertyForm({
  id,
  initial,
  updateUrl,
}: {
  id?: string;
  initial?: PropertyInput;
  updateUrl?: string;
}) {
  const { run, busy, error, fields, router } = useAction();
  const [saved, setSaved] = useState(false);
  const [hasRoomCounts, setHasRoomCounts] = useState(usesRoomCounts(initial?.propertyType ?? "house"));

  const number = (name: keyof PropertyInput & string, label: string, min = 0, fallback?: number) => (
    <Field label={label} error={fields[name]}>
      <input name={name} type="number" min={min} required inputMode="numeric"
        defaultValue={(initial?.[name] as number | undefined) ?? fallback} />
    </Field>
  );

  return (
    <form
      className="card stack"
      onChange={() => setSaved(false)}
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const coordinate = (name: string) => (form.get(name) ? Number(form.get(name)) : null);
        const body = {
          ...Object.fromEntries(form),
          amenities: form.getAll("amenities"),
          latitude: coordinate("latitude"),
          longitude: coordinate("longitude"),
        };
        run(
          () => api<{ id: string }>(
            id ? updateUrl ?? `/api/properties/${id}` : "/api/properties",
            id ? "PATCH" : "POST",
            body,
          ),
          (result) => (id ? setSaved(true) : router.push(`/dashboard/listings/${result.id}`)),
        );
      }}
    >
      <Field label="Title" error={fields.title}
        hint={hasRoomCounts ? "e.g. 3 bedroom portion near NED University" : "Describe the location, size, and intended use."}>
        <input name="title" required minLength={10} maxLength={140} defaultValue={initial?.title} />
      </Field>
      <Field label="Description" error={fields.description}>
        <textarea name="description" required minLength={30} maxLength={5000} rows={6}
          defaultValue={initial?.description} />
      </Field>
      <div className="grid-3">
        <Field label="Property type" error={fields.propertyType}>
          <select name="propertyType" defaultValue={initial?.propertyType ?? "house"}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (isPropertyType(value)) setHasRoomCounts(usesRoomCounts(value));
            }}>
            {Object.entries(PROPERTY_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="City" error={fields.city}>
          <select name="city" defaultValue={initial?.city ?? "Karachi"}>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Area" error={fields.area}>
          <input name="area" required maxLength={120} defaultValue={initial?.area} />
        </Field>
      </div>
      <Field label="Street address" error={fields.address}
        hint="Only you and House Rentals admins can see the exact address and map pin.">
        <input name="address" required maxLength={300} defaultValue={initial?.address} />
      </Field>
      <div className="grid-3">
        <Field label="Latitude (optional)" error={fields.latitude}>
          <input name="latitude" type="number" step="any" defaultValue={initial?.latitude ?? ""} />
        </Field>
        <Field label="Longitude (optional)" error={fields.longitude}>
          <input name="longitude" type="number" step="any" defaultValue={initial?.longitude ?? ""} />
        </Field>
      </div>
      <div className="grid-3">
        {number("monthlyRent", "Monthly rent (Rs)", 1000)}
        {number("securityDeposit", "Security deposit (Rs)", 0, 0)}
        {number("advanceAmount", "Advance (Rs)", 0, 0)}
      </div>
      <Field label="Advance terms (optional)" error={fields.advanceTerms}
        hint="e.g. 2 months in advance, adjusted against rent">
        <input name="advanceTerms" maxLength={300} defaultValue={initial?.advanceTerms ?? ""} />
      </Field>
      <div className="grid-3">
        {!hasRoomCounts ? (
          <>
            <input type="hidden" name="bedrooms" value="0" />
            <input type="hidden" name="bathrooms" value="0" />
            <p className="note">This property type uses floor area instead of bedroom and bathroom counts.</p>
          </>
        ) : (
          <>
            {number("bedrooms", "Bedrooms")}
            {number("bathrooms", "Bathrooms")}
          </>
        )}
        {number("areaSqFt", "Covered area (sq ft)", 50)}
      </div>
      <fieldset>
        <legend>Amenities</legend>
        <div className="checks checks-wide">
          {Object.entries(AMENITIES).map(([value, label]) => (
            <label key={value}>
              <input type="checkbox" name="amenities" value={value}
                defaultChecked={initial?.amenities.includes(value as keyof typeof AMENITIES)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <ErrorNote message={error} />
      {saved && <p className="note note-good" role="status">Changes saved.</p>}
      <button className="button" disabled={busy}>
        {busy ? "Saving…" : id ? "Save changes" : "Save draft and add photos"}
      </button>
    </form>
  );
}
