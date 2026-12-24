"use client";

import { useState, useRef } from "react";
import { api, ApiClientError } from "@/lib/api-client";
import {
  PROPERTY_TYPES, CITIES, usesRoomCounts,
  AMENITIES, DOCUMENT_LABELS, PROPERTY_LOCATION_DOCUMENT_TYPES,
  MAX_UPLOAD_BYTES, MAX_IMAGES_PER_PROPERTY,
  type DocumentType,
} from "@/lib/constants";
import { mediaUrl, formatDate, formatDateTime } from "@/lib/format";
import { ActionButton } from "@/components/ActionButton";
import { ViewDocumentButton } from "@/components/verification/ViewDocumentButton";
import type { PropertyInput } from "@/server/validation/schemas";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Proof {
  id: string;
  documentType: string;
  status: string;
  rejectionReason: string | null;
  createdAt: string;
}

interface Request {
  id: string;
  message: string | null;
  tenant: { fullName: string };
}

interface ViewingSlot {
  id: string;
  startAt: string;
  endAt: string;
  status: "available" | "requested" | "booked";
  requests: Request[];
}

interface EditProperty {
  id: string;
  title: string;
  availabilityStatus: string;
  locationVerified: boolean;
  locationVerifiedAt: string | null;
  images: string[];
}

export interface EditListingClientProps {
  property: EditProperty;
  initial: PropertyInput;
  proofs: Proof[];
  viewingSlots: ViewingSlot[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const AREA_UNITS = [
  { value: "marla", label: "Marla", sqft: 225 },
  { value: "kanal", label: "Kanal", sqft: 4500 },
  { value: "sqft",  label: "Sq Ft", sqft: 1 },
  { value: "sqyd",  label: "Sq Yd", sqft: 9 },
] as const;

const AMENITY_META: Record<string, { label: string; desc: string }> = {
  parking:            { label: "Parking",         desc: "Car parking available" },
  gas:                { label: "Sui Gas",          desc: "Active pipeline connection" },
  electricity_backup: { label: "Backup Power",     desc: "UPS / generator wiring" },
  solar:              { label: "Solar Panels",     desc: "On-grid solar system" },
  water_boring:       { label: "Water Boring",     desc: "Private water bore" },
  security:           { label: "Security Guard",   desc: "24/7 guard service" },
  lift:               { label: "Lift / Elevator",  desc: "Building lift installed" },
  furnished:          { label: "Furnished",        desc: "Furniture included" },
  servant_quarter:    { label: "Servant Quarter",  desc: "Separate servant room" },
  lawn:               { label: "Lawn",             desc: "Private garden / lawn" },
  rooftop:            { label: "Rooftop Access",   desc: "Open rooftop terrace" },
  internet:           { label: "Fibre Internet",   desc: "High-speed broadband ready" },
};

function sqftToUnit(sqft: number): { value: string; unit: "marla" | "kanal" | "sqft" | "sqyd" } {
  if (sqft >= 4500 && sqft % 4500 === 0) return { value: (sqft / 4500).toString(), unit: "kanal" };
  if (sqft >= 225 && sqft % 225 === 0) return { value: (sqft / 225).toString(), unit: "marla" };
  if (sqft % 9 === 0) return { value: (sqft / 9).toString(), unit: "sqyd" };
  return { value: sqft.toString(), unit: "sqft" };
}

function areaToSqft(value: string, unit: string): number {
  const v = parseFloat(value) || 0;
  const factors: Record<string, number> = { marla: 225, kanal: 4500, sqft: 1, sqyd: 9 };
  return Math.round(v * (factors[unit] ?? 1));
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function AmenityIcon({ type }: { type: string }) {
  const s = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (type) {
    case "parking":            return <svg {...s}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 17V7h4a3 3 0 010 6H9"/></svg>;
    case "gas":                return <svg {...s}><path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7z"/></svg>;
    case "electricity_backup": return <svg {...s}><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>;
    case "solar":              return <svg {...s}><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>;
    case "water_boring":       return <svg {...s}><path d="M12 2v20M5 7c0-3 7-5 7-5s7 2 7 5"/><path d="M5 7v5c0 3 3 5 7 5s7-2 7-5V7"/></svg>;
    case "security":           return <svg {...s}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
    case "lift":               return <svg {...s}><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 10l3-3 3 3M9 14l3 3 3-3"/></svg>;
    case "furnished":          return <svg {...s}><rect x="2" y="8" width="20" height="10" rx="2"/><path d="M2 14h20M6 8V6a2 2 0 014 0v2M14 8V6a2 2 0 014 0v2"/></svg>;
    case "servant_quarter":    return <svg {...s}><circle cx="12" cy="7" r="4"/><path d="M6 21v-2a4 4 0 014-4h4a4 4 0 014 4v2"/></svg>;
    case "lawn":               return <svg {...s}><path d="M12 22V12"/><path d="M6 12c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M4 22h16"/></svg>;
    case "rooftop":            return <svg {...s}><path d="M3 9l9-7 9 7v2H3z"/><path d="M5 11v9h14v-9"/></svg>;
    case "internet":           return <svg {...s}><path d="M5 12.55a11 11 0 0114.08 0"/><path d="M1.42 9a16 16 0 0121.16 0"/><path d="M8.53 16.11a6 6 0 016.95 0"/><circle cx="12" cy="20" r="1"/></svg>;
    default:                   return <svg {...s}><circle cx="12" cy="12" r="9"/></svg>;
  }
}

// ─── Details + Verification Tab ───────────────────────────────────────────────

function DetailsTab({ propertyId, initial, locationVerified, locationVerifiedAt, initialProofs }: {
  propertyId: string;
  initial: PropertyInput;
  locationVerified: boolean;
  locationVerifiedAt: string | null;
  initialProofs: Proof[];
}) {
  const { value: initVal, unit: initUnit } = sqftToUnit(initial.areaSqFt);
  const [form, setForm] = useState({
    title: initial.title,
    description: initial.description,
    propertyType: initial.propertyType,
    city: initial.city,
    area: initial.area,
    address: initial.address,
    latitude: initial.latitude?.toString() ?? "",
    longitude: initial.longitude?.toString() ?? "",
    areaValue: initVal,
    areaUnit: initUnit as "marla" | "kanal" | "sqft" | "sqyd",
    bedrooms: initial.bedrooms.toString(),
    bathrooms: initial.bathrooms.toString(),
    monthlyRent: initial.monthlyRent.toString(),
    securityDeposit: initial.securityDeposit.toString(),
    advanceAmount: initial.advanceAmount.toString(),
    advanceTerms: initial.advanceTerms ?? "",
    amenities: initial.amenities as string[],
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // Verification state
  const [proofs, setProofs] = useState<Proof[]>(initialProofs);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [verifyMessage, setVerifyMessage] = useState("");
  const [tooBig, setTooBig] = useState(false);
  const verifyFormRef = useRef<HTMLFormElement>(null);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setVerifyBusy(true); setVerifyError(""); setVerifyMessage("");
    try {
      const fd = new FormData(e.currentTarget);
      await api("/api/verification/documents", "POST", fd);
      setVerifyMessage("Uploaded — waiting for location review.");
      verifyFormRef.current?.reset();
      setTooBig(false);
    } catch (err) {
      setVerifyError(err instanceof ApiClientError ? err.message : "Upload failed. Please try again.");
    } finally {
      setVerifyBusy(false);
    }
  }

  const hasRooms = usesRoomCounts((form.propertyType || "house") as Parameters<typeof usesRoomCounts>[0]);
  const set = (patch: Partial<typeof form>) => { setSaved(false); setForm(f => ({ ...f, ...patch })); };
  const toggleAmenity = (key: string) => set({
    amenities: form.amenities.includes(key)
      ? form.amenities.filter(a => a !== key)
      : [...form.amenities, key],
  });

  async function handleSave() {
    setBusy(true); setError(""); setSaved(false);
    try {
      await api(`/api/properties/${propertyId}`, "PATCH", {
        title: form.title.trim(),
        description: form.description.trim(),
        propertyType: form.propertyType,
        city: form.city,
        area: form.area.trim(),
        address: form.address.trim(),
        latitude: form.latitude ? parseFloat(form.latitude) : null,
        longitude: form.longitude ? parseFloat(form.longitude) : null,
        monthlyRent: parseInt(form.monthlyRent, 10),
        securityDeposit: parseInt(form.securityDeposit, 10) || 0,
        advanceAmount: parseInt(form.advanceAmount, 10) || 0,
        advanceTerms: form.advanceTerms.trim() || "",
        bedrooms: hasRooms ? parseInt(form.bedrooms, 10) || 0 : 0,
        bathrooms: hasRooms ? parseInt(form.bathrooms, 10) || 0 : 0,
        areaSqFt: Math.max(50, areaToSqft(form.areaValue, form.areaUnit)),
        amenities: form.amenities,
      });
      setSaved(true);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="edit-details-wrap">

      {/* Listing Info */}
      <div className="edit-section">
        <div className="edit-section-title">Listing Info</div>
        <div className="wizard-field-label">TITLE</div>
        <input
          className="wizard-input"
          value={form.title}
          maxLength={140}
          onChange={e => set({ title: e.target.value })}
        />
        <div className="wizard-field-label" style={{ marginTop: "1rem" }}>DESCRIPTION</div>
        <textarea
          className="wizard-textarea"
          rows={5}
          value={form.description}
          maxLength={5000}
          onChange={e => set({ description: e.target.value })}
        />
        <p className="wizard-hint">Minimum 30 characters ({form.description.length}/5000)</p>
      </div>

      {/* Location */}
      <div className="edit-section">
        <div className="edit-section-title">Location</div>
        <div className="wizard-field-label">CITY</div>
        <select className="wizard-select" value={form.city} onChange={e => set({ city: e.target.value as typeof form.city })}>
          {CITIES.map(c => <option key={c}>{c}</option>)}
        </select>

        <div className="wizard-field-label" style={{ marginTop: "1rem" }}>SOCIETY / AREA</div>
        <input className="wizard-input" value={form.area} maxLength={120} onChange={e => set({ area: e.target.value })} />

        <div className="wizard-field-label" style={{ marginTop: "1rem" }}>STREET ADDRESS</div>
        <input className="wizard-input" value={form.address} maxLength={300} onChange={e => set({ address: e.target.value })} />
        <p className="wizard-hint">Only you and Basjao admins can see the full address.</p>

        <div className="wizard-latlong-row">
          <div>
            <div className="wizard-field-label">LATITUDE <span className="wizard-optional">optional</span></div>
            <input className="wizard-input" type="number" step="any" placeholder="31.5204" value={form.latitude} onChange={e => set({ latitude: e.target.value })} />
          </div>
          <div>
            <div className="wizard-field-label">LONGITUDE <span className="wizard-optional">optional</span></div>
            <input className="wizard-input" type="number" step="any" placeholder="74.3587" value={form.longitude} onChange={e => set({ longitude: e.target.value })} />
          </div>
        </div>
        <p className="wizard-hint">Google Maps → right-click on exact location → &ldquo;Copy coordinates&rdquo;</p>
      </div>

      {/* Property Details */}
      <div className="edit-section">
        <div className="edit-section-title">Property Details</div>
        <div className="wizard-field-label">PROPERTY TYPE</div>
        <div className="edit-type-grid">
          {Object.entries(PROPERTY_TYPES).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`edit-type-btn${form.propertyType === value ? " wz-sel" : ""}`}
              onClick={() => set({ propertyType: value as PropertyInput["propertyType"] })}
            >{label}</button>
          ))}
        </div>

        <div className="wizard-row-2" style={{ marginTop: "1.25rem" }}>
          <div>
            <div className="wizard-field-label">AREA VALUE</div>
            <input className="wizard-input" type="number" min="1" placeholder="e.g. 10" value={form.areaValue} onChange={e => set({ areaValue: e.target.value })} />
          </div>
          <div>
            <div className="wizard-field-label">AREA UNIT</div>
            <select className="wizard-select" value={form.areaUnit} onChange={e => set({ areaUnit: e.target.value as typeof form.areaUnit })}>
              {AREA_UNITS.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </div>
        </div>

        {hasRooms && (
          <div className="wizard-row-2" style={{ marginTop: "1rem" }}>
            <div>
              <div className="wizard-field-label">BEDROOMS</div>
              <select className="wizard-select" value={form.bedrooms} onChange={e => set({ bedrooms: e.target.value })}>
                {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i === 0 ? "Studio" : `${i} Bed${i > 1 ? "s" : ""}`}</option>)}
              </select>
            </div>
            <div>
              <div className="wizard-field-label">BATHROOMS</div>
              <select className="wizard-select" value={form.bathrooms} onChange={e => set({ bathrooms: e.target.value })}>
                {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i} Bath{i !== 1 ? "s" : ""}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Pricing */}
      <div className="edit-section">
        <div className="edit-section-title">Pricing</div>
        <div className="wizard-field-label">MONTHLY RENT (PKR)</div>
        <div className="wizard-price-wrap">
          <span className="wizard-price-prefix">PKR</span>
          <input className="wizard-input wizard-price-input" type="number" min="1000" placeholder="85000" value={form.monthlyRent} onChange={e => set({ monthlyRent: e.target.value })} />
        </div>

        <div className="wizard-row-2" style={{ marginTop: "1.25rem" }}>
          <div>
            <div className="wizard-field-label">SECURITY DEPOSIT (PKR)</div>
            <input className="wizard-input" type="number" min="0" placeholder="0" value={form.securityDeposit} onChange={e => set({ securityDeposit: e.target.value })} />
          </div>
          <div>
            <div className="wizard-field-label">ADVANCE AMOUNT (PKR) <span className="wizard-optional">optional</span></div>
            <input className="wizard-input" type="number" min="0" placeholder="0" value={form.advanceAmount} onChange={e => set({ advanceAmount: e.target.value })} />
          </div>
        </div>

        <div style={{ marginTop: "1rem" }}>
          <div className="wizard-field-label">ADVANCE TERMS <span className="wizard-optional">optional</span></div>
          <input className="wizard-input" placeholder="e.g. 2 months advance adjusted against rent" value={form.advanceTerms} onChange={e => set({ advanceTerms: e.target.value })} />
        </div>
      </div>

      {/* Amenities */}
      <div className="edit-section">
        <div className="edit-section-title">Features &amp; Utilities</div>
        <div className="wizard-amenity-grid">
          {Object.entries(AMENITY_META).map(([key, meta]) => (
            <button
              key={key}
              type="button"
              className={`wizard-amenity-card${form.amenities.includes(key) ? " wz-sel" : ""}`}
              onClick={() => toggleAmenity(key)}
            >
              <span className="wizard-amenity-icon"><AmenityIcon type={key} /></span>
              <span className="wizard-amenity-label">{meta.label}</span>
              <span className="wizard-amenity-desc">{meta.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Save */}
      <div className="edit-actions-row">
        {error && <div className="wizard-error">{error}</div>}
        {saved && <div className="edit-saved-note">✓ Changes saved successfully.</div>}
        <button type="button" className="wizard-continue-btn" onClick={handleSave} disabled={busy}>
          {busy ? "Saving…" : "Save Changes"}
        </button>
      </div>

      {/* ── Verification (inline, same form) ── */}
      <div className="edit-section-divider">
        <span>Location Verification</span>
      </div>

      {/* Status banner */}
      <div className={`edit-verify-status${locationVerified ? " evs-verified" : ""}`}>
        <div className="edit-verify-status-icon">
          {locationVerified ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          )}
        </div>
        <div>
          <strong>{locationVerified ? "Location Verified ✓" : "Not Yet Verified"}</strong>
          {locationVerified && locationVerifiedAt && <p>Verified since {formatDate(locationVerifiedAt)}</p>}
          {!locationVerified && <p>Upload location proof below to get a Verified badge — 3× more tenant inquiries.</p>}
        </div>
      </div>

      {/* Upload form */}
      <div className="edit-section">
        <div className="edit-section-title">Upload Location Proof</div>
        <form ref={verifyFormRef} onSubmit={handleUpload}>
          <input type="hidden" name="propertyId" value={propertyId} />

          <div className="wizard-field-label">DOCUMENT TYPE</div>
          <select className="wizard-select" name="documentType" required defaultValue="">
            <option value="" disabled>Choose document type</option>
            {PROPERTY_LOCATION_DOCUMENT_TYPES.map(t => (
              <option key={t} value={t}>{DOCUMENT_LABELS[t as keyof typeof DOCUMENT_LABELS]}</option>
            ))}
          </select>

          <div className="wizard-field-label" style={{ marginTop: "1rem" }}>DOCUMENT NUMBER <span className="wizard-optional">optional</span></div>
          <input className="wizard-input" name="documentNumber" maxLength={60} autoComplete="off" placeholder="Reference number (stored encrypted)" />

          <div className="wizard-field-label" style={{ marginTop: "1rem" }}>FILE <span className="wizard-optional">(PDF · JPG · PNG · WEBP · Max 5 MB)</span></div>
          <input
            type="file"
            name="file"
            required
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            className="edit-verify-file-input"
            onChange={e => setTooBig((e.target.files?.[0]?.size ?? 0) > MAX_UPLOAD_BYTES)}
          />
          {tooBig && <p className="wizard-step-error">File is larger than 5 MB.</p>}
          <p className="wizard-hint">Only you and our review team can open this file.</p>

          {verifyError && <div className="wizard-error" style={{ marginTop: "0.75rem" }}>{verifyError}</div>}
          {verifyMessage && <div className="edit-saved-note" style={{ marginTop: "0.75rem" }}>✓ {verifyMessage}</div>}

          <button type="submit" className="wizard-continue-btn" disabled={verifyBusy || tooBig} style={{ marginTop: "1rem" }}>
            {verifyBusy ? "Uploading…" : "Upload for Review"}
          </button>
        </form>
      </div>

      {/* Upload history */}
      {proofs.length > 0 && (
        <div className="edit-section">
          <div className="edit-section-title">Upload History</div>
          <div className="edit-docs-list">
            {proofs.map(proof => (
              <div key={proof.id} className="edit-doc-item">
                <div className="edit-doc-info">
                  <strong>{DOCUMENT_LABELS[proof.documentType as keyof typeof DOCUMENT_LABELS] ?? proof.documentType}</strong>
                  <span className="edit-doc-date">Uploaded {formatDate(proof.createdAt)}</span>
                  {proof.rejectionReason && <p className="edit-doc-rejection">Admin note: {proof.rejectionReason}</p>}
                </div>
                <div className="edit-doc-actions">
                  <span className={`edit-doc-status edst-${proof.status}`}>{proof.status.replace("_", " ")}</span>
                  <ViewDocumentButton documentId={proof.id} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Photos Tab ───────────────────────────────────────────────────────────────

function PhotosTab({ propertyId, initialImages }: { propertyId: string; initialImages: string[] }) {
  const [images, setImages] = useState<string[]>(initialImages);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function removePhoto(key: string) {
    setBusy(true); setError("");
    try {
      await api(`/api/properties/${propertyId}/photos`, "DELETE", { key });
      setImages(prev => prev.filter(k => k !== key));
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not remove photo.");
    } finally {
      setBusy(false);
    }
  }

  async function addPhotos(files: FileList | File[]) {
    const arr = Array.from(files).filter(f => f.type.startsWith("image/"));
    if (!arr.length) return;
    setBusy(true); setError("");
    try {
      const newKeys: string[] = [];
      for (const file of arr) {
        const fd = new FormData();
        fd.append("file", file);
        const result = await api<{ key: string }>(`/api/properties/${propertyId}/photos`, "POST", fd);
        if (result?.key) newKeys.push(result.key);
      }
      if (newKeys.length) setImages(prev => [...prev, ...newKeys]);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Some photos could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="edit-photos-wrap">
      <p className="wizard-hint" style={{ marginBottom: "1.25rem" }}>
        First photo is the cover image. Max {MAX_IMAGES_PER_PROPERTY} photos. JPG · PNG · WEBP.
      </p>

      {images.length > 0 ? (
        <div className="wizard-photo-grid edit-photo-grid">
          {images.map((key, i) => (
            <div key={key} className="wizard-photo-thumb">
              {i === 0 && <span className="wizard-photo-cover-badge">Cover</span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(key)} alt={`Photo ${i + 1}`} />
              <button
                type="button"
                className="wizard-photo-remove"
                onClick={() => removePhoto(key)}
                disabled={busy}
                aria-label="Remove photo"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          ))}
          {images.length < MAX_IMAGES_PER_PROPERTY && (
            <button type="button" className="wizard-photo-add-more" onClick={() => fileInputRef.current?.click()} disabled={busy}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>{busy ? "Uploading…" : "Add more"}</span>
            </button>
          )}
        </div>
      ) : (
        <div
          className="wizard-photo-drop"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); addPhotos(e.dataTransfer.files); }}
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          <div className="wizard-photo-drop-text">
            <strong>Click to add photos</strong>
            <span>or drag &amp; drop here</span>
          </div>
          <div className="wizard-photo-drop-hint">JPG · PNG · WEBP &nbsp;·&nbsp; Max {MAX_IMAGES_PER_PROPERTY} photos</div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: "none" }}
        onChange={e => { if (e.target.files) addPhotos(e.target.files); e.target.value = ""; }}
      />

      {error && <div className="wizard-error" style={{ marginTop: "1rem" }}>{error}</div>}
    </div>
  );
}

// ─── Verification Tab ─────────────────────────────────────────────────────────

function VerifyTab({
  propertyId,
  locationVerified,
  locationVerifiedAt,
  initialProofs,
}: {
  propertyId: string;
  locationVerified: boolean;
  locationVerifiedAt: string | null;
  initialProofs: Proof[];
}) {
  const [proofs, setProofs] = useState<Proof[]>(initialProofs);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [tooBig, setTooBig] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const fd = new FormData(e.currentTarget);
      await api("/api/verification/documents", "POST", fd);
      setMessage("Uploaded. Your document is waiting for location review.");
      formRef.current?.reset();
      setTooBig(false);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="edit-verify-wrap">

      {/* Status banner */}
      <div className={`edit-verify-status${locationVerified ? " evs-verified" : ""}`}>
        <div className="edit-verify-status-icon">
          {locationVerified ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          )}
        </div>
        <div>
          <strong>{locationVerified ? "Location Verified" : "Not Yet Verified"}</strong>
          {locationVerified && locationVerifiedAt && (
            <p>Verified since {formatDate(locationVerifiedAt)}</p>
          )}
          {!locationVerified && (
            <p>Upload location proof below to get a Verified badge. Verified listings get 3× more inquiries.</p>
          )}
        </div>
      </div>

      {/* Upload form */}
      <div className="edit-section">
        <div className="edit-section-title">Upload Location Proof</div>
        <form ref={formRef} onSubmit={handleUpload}>
          <input type="hidden" name="propertyId" value={propertyId} />

          <div className="wizard-field-label">DOCUMENT TYPE</div>
          <select className="wizard-select" name="documentType" required defaultValue="">
            <option value="" disabled>Choose document type</option>
            {PROPERTY_LOCATION_DOCUMENT_TYPES.map(t => (
              <option key={t} value={t}>{DOCUMENT_LABELS[t as keyof typeof DOCUMENT_LABELS]}</option>
            ))}
          </select>

          <div className="wizard-field-label" style={{ marginTop: "1rem" }}>DOCUMENT NUMBER <span className="wizard-optional">optional</span></div>
          <input className="wizard-input" name="documentNumber" maxLength={60} autoComplete="off" placeholder="Reference number (stored encrypted)" />

          <div className="wizard-field-label" style={{ marginTop: "1rem" }}>FILE</div>
          <div className="edit-verify-file-row">
            <input
              type="file"
              name="file"
              required
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="edit-verify-file-input"
              onChange={e => setTooBig((e.target.files?.[0]?.size ?? 0) > MAX_UPLOAD_BYTES)}
            />
          </div>
          {tooBig && <p className="wizard-step-error">That file is larger than 5 MB.</p>}
          <p className="wizard-hint">PDF · JPG · PNG · WEBP · Max 5 MB. Only you and our review team can open this file.</p>

          {error && <div className="wizard-error" style={{ marginTop: "0.75rem" }}>{error}</div>}
          {message && <div className="edit-saved-note" style={{ marginTop: "0.75rem" }}>✓ {message}</div>}

          <button type="submit" className="wizard-continue-btn" disabled={busy || tooBig} style={{ marginTop: "1rem" }}>
            {busy ? "Uploading…" : "Upload for Review"}
          </button>
        </form>
      </div>

      {/* Upload history */}
      {proofs.length > 0 && (
        <div className="edit-section">
          <div className="edit-section-title">Upload History</div>
          <div className="edit-docs-list">
            {proofs.map(proof => (
              <div key={proof.id} className="edit-doc-item">
                <div className="edit-doc-info">
                  <strong>{DOCUMENT_LABELS[proof.documentType as keyof typeof DOCUMENT_LABELS] ?? proof.documentType}</strong>
                  <span className="edit-doc-date">Uploaded {formatDate(proof.createdAt)}</span>
                  {proof.rejectionReason && <p className="edit-doc-rejection">Admin note: {proof.rejectionReason}</p>}
                </div>
                <div className="edit-doc-actions">
                  <span className={`edit-doc-status edst-${proof.status}`}>{proof.status.replace("_", " ")}</span>
                  <ViewDocumentButton documentId={proof.id} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Schedule Tab ─────────────────────────────────────────────────────────────

function ScheduleTab({
  propertyId,
  available,
  viewingSlots,
}: {
  propertyId: string;
  available: boolean;
  viewingSlots: ViewingSlot[];
}) {
  const [slots, setSlots] = useState<ViewingSlot[]>(viewingSlots);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  async function handleAddSlot(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const startAt = new FormData(e.currentTarget).get("startAt") as string;
    if (!startAt) return;
    setBusy(true); setError("");
    try {
      const result = await api<ViewingSlot>(`/api/properties/${propertyId}/viewing-slots`, "POST", { startAt });
      if (result) setSlots(prev => [...prev, result].sort((a, b) => a.startAt.localeCompare(b.startAt)));
      formRef.current?.reset();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not add time slot.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveSlot(slotId: string) {
    setBusy(true); setError("");
    try {
      await api(`/api/properties/${propertyId}/viewing-slots/${slotId}`, "DELETE");
      setSlots(prev => prev.filter(s => s.id !== slotId));
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not remove slot.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="edit-schedule-wrap">
      <div className="edit-section">
        <div className="edit-section-title">Add Viewing Time</div>
        {available ? (
          <form ref={formRef} onSubmit={handleAddSlot} className="edit-schedule-add-form">
            <div>
              <div className="wizard-field-label">DATE &amp; TIME (Pakistan Standard Time)</div>
              <input className="wizard-input" type="datetime-local" name="startAt" required />
            </div>
            <button type="submit" className="wizard-continue-btn" disabled={busy} style={{ alignSelf: "flex-end" }}>
              {busy ? "Adding…" : "Add Time Slot"}
            </button>
          </form>
        ) : (
          <p className="wizard-hint">Publish this listing before offering viewing times.</p>
        )}
        {error && <div className="wizard-error" style={{ marginTop: "0.75rem" }}>{error}</div>}
      </div>

      <div className="edit-section">
        <div className="edit-section-title">Upcoming Slots</div>
        {slots.length === 0 ? (
          <p className="wizard-hint">No upcoming viewing times added yet.</p>
        ) : (
          <div className="edit-slots-list">
            {slots.map(slot => {
              const pending = slot.requests[0];
              return (
                <div key={slot.id} className="edit-slot-item">
                  <div className="edit-slot-info">
                    <strong>{formatDateTime(slot.startAt)} – {formatDateTime(slot.endAt)} PKT</strong>
                    <span className={`edit-slot-status esst-${slot.status}`}>{slot.status}</span>
                    {pending && (
                      <div className="edit-slot-request">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="7" r="4"/><path d="M6 21v-2a4 4 0 014-4h4a4 4 0 014 4v2"/></svg>
                        <strong>{pending.tenant.fullName}</strong>
                        {pending.message && <p>{pending.message}</p>}
                      </div>
                    )}
                  </div>
                  <div className="edit-slot-actions">
                    {pending ? (
                      <>
                        <ActionButton url={`/api/viewing-requests/${pending.id}`} method="PATCH" body={{ decision: "confirm" }}>Confirm</ActionButton>
                        <ActionButton url={`/api/viewing-requests/${pending.id}`} method="PATCH" body={{ decision: "decline" }} variant="secondary">Decline</ActionButton>
                      </>
                    ) : slot.status === "available" ? (
                      <button type="button" className="edit-slot-remove-btn" disabled={busy} onClick={() => handleRemoveSlot(slot.id)}>Remove</button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

type TabKey = "details" | "photos" | "schedule";

const TABS: { key: TabKey; label: string }[] = [
  { key: "details",  label: "Details & Verification" },
  { key: "photos",   label: "Photos" },
  { key: "schedule", label: "Schedule" },
];

export function EditListingClient({ property, initial, proofs, viewingSlots }: EditListingClientProps) {
  const [tab, setTab] = useState<TabKey>("details");

  return (
    <div className="edit-listing-wrap">

      {/* Header */}
      <div className="edit-listing-header">
        <div className="edit-listing-header-inner">
          <div className="edit-listing-title-row">
            <div>
              <h1 className="edit-listing-title">{property.title}</h1>
              <span className={`edit-listing-status-badge elb-${property.availabilityStatus}`}>
                {property.availabilityStatus.replace("_", " ").toUpperCase()}
              </span>
            </div>
            <a href="/dashboard/listings" className="edit-listing-back-link">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
              All Listings
            </a>
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="edit-listing-tabs">
        {TABS.map(t => (
          <button
            key={t.key}
            type="button"
            className={`edit-listing-tab${tab === t.key ? " elt-active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="edit-listing-body">
        {tab === "details"  && <DetailsTab propertyId={property.id} initial={initial} locationVerified={property.locationVerified} locationVerifiedAt={property.locationVerifiedAt} initialProofs={proofs} />}
        {tab === "photos"   && <PhotosTab propertyId={property.id} initialImages={property.images} />}
        {tab === "schedule" && <ScheduleTab propertyId={property.id} available={property.availabilityStatus === "available"} viewingSlots={viewingSlots} />}
      </div>
    </div>
  );
}
