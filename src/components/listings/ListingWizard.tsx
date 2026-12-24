"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { usesRoomCounts, DOCUMENT_LABELS, PROPERTY_LOCATION_DOCUMENT_TYPES, MAX_UPLOAD_BYTES, type DocumentType } from "@/lib/constants";
import { api } from "@/lib/api-client";
import { ApiClientError } from "@/lib/api-client";

// ─── Types ───────────────────────────────────────────────────────────────────

type Furnishing = "unfurnished" | "semi_furnished" | "fully_furnished";

interface WizardData {
  propertyType: string;
  city: string;
  area: string;
  phase: string;
  address: string;
  latitude: string;
  longitude: string;
  areaValue: string;
  areaUnit: "marla" | "kanal" | "sqft" | "sqyd";
  bedrooms: number;
  bathrooms: number;
  floors: string;
  furnishing: Furnishing;
  monthlyRent: string;
  securityDeposit: string;
  advanceAmount: string;
  advanceTerms: string;
  amenities: string[];
  title: string;
  description: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STEP_LABELS = ["Category", "Location", "Area & Specs", "Price", "Amenities", "Photos", "Verification", "Publish"];

const WIZARD_TYPES = [
  { value: "house",         label: "House",         desc: "Independent home" },
  { value: "apartment",     label: "Apartment",     desc: "Flat / multi-story" },
  { value: "upper_portion", label: "Upper Portion", desc: "Top floor portion" },
  { value: "lower_portion", label: "Lower Portion", desc: "Ground floor portion" },
  { value: "room",          label: "Room",          desc: "Single room" },
  { value: "villa",         label: "Villa",         desc: "Luxury villa" },
  { value: "penthouse",     label: "Penthouse",     desc: "Top floor luxury" },
  { value: "farm_house",    label: "Farm House",    desc: "Rural / farm property" },
  { value: "office",        label: "Office",        desc: "Corporate workspace" },
  { value: "shop",          label: "Shop",          desc: "Retail space" },
];

const TOP_CITIES = ["Lahore", "Islamabad", "Rawalpindi", "Karachi", "Faisalabad", "Multan", "Peshawar"];
const ALL_CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Hyderabad", "Sialkot", "Gujranwala"];

const AREA_UNITS = [
  { value: "marla", label: "Marla (225 sq ft)",    sqft: 225 },
  { value: "kanal", label: "Kanal (4500 sq ft)",   sqft: 4500 },
  { value: "sqft",  label: "Square Feet",           sqft: 1 },
  { value: "sqyd",  label: "Square Yards (9 sq ft)", sqft: 9 },
] as const;

const AMENITY_META: Record<string, { label: string; desc: string }> = {
  parking:            { label: "Parking",          desc: "Car parking available" },
  gas:                { label: "Sui Gas",           desc: "Active pipeline connection" },
  electricity_backup: { label: "Backup Power",      desc: "UPS / generator wiring" },
  solar:              { label: "Solar Panels",      desc: "On-grid solar system" },
  water_boring:       { label: "Water Boring",      desc: "Private water bore" },
  security:           { label: "Security Guard",    desc: "24/7 guard service" },
  lift:               { label: "Lift / Elevator",   desc: "Building lift installed" },
  furnished:          { label: "Furnished",         desc: "Furniture included" },
  servant_quarter:    { label: "Servant Quarter",   desc: "Separate servant room" },
  lawn:               { label: "Lawn",              desc: "Private garden / lawn" },
  rooftop:            { label: "Rooftop Access",    desc: "Open rooftop terrace" },
  internet:           { label: "Fibre Internet",    desc: "High-speed broadband ready" },
};

// ─── SVG Icons ────────────────────────────────────────────────────────────────

function TypeIcon({ type }: { type: string }) {
  const s = { width: 28, height: 28, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (type) {
    case "house":         return <svg {...s}><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
    case "apartment":     return <svg {...s}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>;
    case "upper_portion": return <svg {...s}><path d="M3 17l9-7 9 7"/><path d="M5 17v4h14v-4"/></svg>;
    case "lower_portion": return <svg {...s}><path d="M3 7l9 7 9-7"/><path d="M5 7V3h14v4"/></svg>;
    case "room":          return <svg {...s}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>;
    case "villa":         return <svg {...s}><path d="M2 10l10-7 10 7"/><path d="M4 10v10h16V10"/><path d="M9 15h6v5H9z"/></svg>;
    case "penthouse":     return <svg {...s}><path d="M2 20h20M4 20V8l8-6 8 6v12M9 20v-6h6v6"/></svg>;
    case "farm_house":    return <svg {...s}><path d="M2 11l10-8 10 8M4 11v9h16v-9"/><path d="M9 20v-5h6v5"/><path d="M12 3v8"/></svg>;
    case "office":        return <svg {...s}><rect x="2" y="3" width="20" height="18" rx="2"/><path d="M8 3v18M2 9h20M2 15h20"/></svg>;
    case "shop":          return <svg {...s}><path d="M6 2h12l2 7H4L6 2z"/><path d="M4 9v11a2 2 0 002 2h12a2 2 0 002-2V9"/><path d="M9 9v4M15 9v4"/></svg>;
    default:              return <svg {...s}><rect x="3" y="3" width="18" height="18" rx="2"/></svg>;
  }
}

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

// ─── Helper ───────────────────────────────────────────────────────────────────

function areaToSqft(value: string, unit: string): number {
  const v = parseFloat(value) || 0;
  const factors: Record<string, number> = { marla: 225, kanal: 4500, sqft: 1, sqyd: 9 };
  return Math.round(v * (factors[unit] ?? 1));
}

function formatPkrDisplay(raw: string): string {
  const n = parseInt(raw, 10);
  if (!n || isNaN(n)) return "—";
  if (n >= 10_000_000) return `${(n / 10_000_000).toFixed(2)} Crore`;
  if (n >= 100_000)    return `${(n / 100_000).toFixed(1)} Lakh`;
  return `${n.toLocaleString("en-PK")}`;
}

function autoTitle(d: WizardData): string {
  const type = WIZARD_TYPES.find((t) => t.value === d.propertyType)?.label ?? "";
  const unit = AREA_UNITS.find((u) => u.value === d.areaUnit)?.value ?? "marla";
  const unitLabel = unit === "marla" ? "Marla" : unit === "kanal" ? "Kanal" : unit === "sqft" ? "Sq Ft" : "Sq Yd";
  const areaStr = d.areaValue ? `${d.areaValue} ${unitLabel} ` : "";
  const loc = [d.area, d.city].filter(Boolean).join(", ");
  return `${areaStr}${type} for Rent${loc ? ` in ${loc}` : ""}`.trim();
}

// ─── Live Preview Card ────────────────────────────────────────────────────────

function LivePreviewCard({ data, coverUrl }: { data: WizardData; coverUrl?: string | null }) {
  const rent = parseInt(data.monthlyRent, 10);
  const type = WIZARD_TYPES.find((t) => t.value === data.propertyType)?.label ?? "Property";
  const title = data.title || autoTitle(data);
  const loc = [data.area, data.phase, data.city].filter(Boolean).join(", ");
  const areaDisp = data.areaValue ? `${data.areaValue} ${AREA_UNITS.find(u => u.value === data.areaUnit)?.value === "marla" ? "Marla" : data.areaUnit}` : null;
  const needsRooms = usesRoomCounts(data.propertyType as Parameters<typeof usesRoomCounts>[0] || "house");

  return (
    <div className="wizard-preview-panel">
      <div className="wz-preview-label">
        <span>✦ LIVE LISTING PREVIEW CARD</span>
        <span className="wz-preview-realtime">Real-time update</span>
      </div>
      <div className="wz-preview-card">
        <div
          className="wz-preview-photo"
          style={coverUrl ? { backgroundImage: `url(${coverUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : {}}
        >
          <span className="wz-preview-badge">FOR RENT</span>
          {!coverUrl && <span className="wz-preview-photo-text">No Photo Yet</span>}
        </div>
        <div className="wz-preview-body">
          {rent ? (
            <div className="wz-preview-price">
              PKR {formatPkrDisplay(data.monthlyRent)}<span className="wz-preview-freq"> / month</span>
            </div>
          ) : (
            <div className="wz-preview-price wz-placeholder">PKR — / month</div>
          )}
          {areaDisp && <div className="wz-preview-area">{areaDisp} ({areaToSqft(data.areaValue, data.areaUnit).toLocaleString()} sq ft)</div>}
          <div className="wz-preview-title">{title || `${type} for Rent`}</div>
          {loc && (
            <div className="wz-preview-loc">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              {loc}
            </div>
          )}
          {needsRooms && (data.bedrooms > 0 || data.bathrooms > 0) && (
            <div className="wz-preview-specs">
              {data.bedrooms > 0 && <span>{data.bedrooms} Beds</span>}
              {data.bathrooms > 0 && <span>{data.bathrooms} Baths</span>}
              {areaDisp && <span>{areaDisp}</span>}
            </div>
          )}
          <div className="wz-trust-note">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            Direct Owner &amp; Agent Listings — 100% Free
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Wizard Header ────────────────────────────────────────────────────────────

function WizardHeader({ step }: { step: number }) {
  const pct = Math.round((step / 8) * 100);
  return (
    <div className="wizard-header">
      <div className="wizard-header-inner">
        <div className="wizard-header-top">
          <span className="wizard-free-badge">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            100% FREE PROPERTY LISTING
          </span>
          <div className="wizard-step-counter">
            <span>Step {step} of 8</span>
            <span className="wizard-pct">{pct}% Completed</span>
          </div>
        </div>
        <h1 className="wizard-title">Post a Property on Basjao.com</h1>
        <div className="wizard-progress">
          <div className="wizard-progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="wizard-tabs">
          {STEP_LABELS.map((label, i) => {
            const n = i + 1;
            const cls = n === step ? "wizard-tab wz-active" : n < step ? "wizard-tab wz-done" : "wizard-tab";
            return (
              <div key={n} className={cls}>
                <span className="wizard-tab-num">{n}.</span>
                <span className="wizard-tab-label">{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Main Wizard ──────────────────────────────────────────────────────────────

const DEFAULT_DATA: WizardData = {
  propertyType: "",
  city: "Lahore",
  area: "",
  phase: "",
  address: "",
  latitude: "",
  longitude: "",
  areaValue: "",
  areaUnit: "marla",
  bedrooms: 3,
  bathrooms: 2,
  floors: "1",
  furnishing: "unfurnished",
  monthlyRent: "",
  securityDeposit: "",
  advanceAmount: "",
  advanceTerms: "",
  amenities: [],
  title: "",
  description: "",
};

export function ListingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [data, setData] = useState<WizardData>(DEFAULT_DATA);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [stepError, setStepError] = useState("");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [verifyDocType, setVerifyDocType] = useState<DocumentType | "">("");
  const [verifyDocNumber, setVerifyDocNumber] = useState("");
  const [verifyFile, setVerifyFile] = useState<File | null>(null);
  const [verifyTooBig, setVerifyTooBig] = useState(false);

  const set = (patch: Partial<WizardData>) => setData((d) => ({ ...d, ...patch }));

  const toggleAmenity = (key: string) => {
    set({
      amenities: data.amenities.includes(key)
        ? data.amenities.filter((a) => a !== key)
        : [...data.amenities, key],
    });
  };

  const addPhotos = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith("image/"));
    setPhotoFiles((prev) => [...prev, ...arr].slice(0, 10));
    setPhotoPreviewUrls((prev) => {
      const urls = arr.map((f) => URL.createObjectURL(f));
      return [...prev, ...urls].slice(0, 10);
    });
  }, []);

  const removePhoto = (i: number) => {
    URL.revokeObjectURL(photoPreviewUrls[i]);
    setPhotoFiles((prev) => prev.filter((_, idx) => idx !== i));
    setPhotoPreviewUrls((prev) => prev.filter((_, idx) => idx !== i));
  };

  function validateStep(): string {
    switch (step) {
      case 1: return data.propertyType ? "" : "Please select a property type to continue.";
      case 2:
        if (!data.city) return "Please select a city.";
        if (!data.area.trim()) return "Please enter the society / area name.";
        if (!data.address.trim()) return "Please enter the street address.";
        return "";
      case 3: return parseFloat(data.areaValue) > 0 ? "" : "Please enter a valid area size.";
      case 4: return parseInt(data.monthlyRent, 10) >= 1000 ? "" : "Monthly rent must be at least PKR 1,000.";
      case 5: return "";
      case 6: return "";
      case 7:
        if (verifyDocType && !verifyFile) return "Please select a file for the chosen document type.";
        if (verifyFile && verifyTooBig) return "File is larger than 5 MB. Please choose a smaller file.";
        return "";
      case 8: {
        const t = data.title.trim();
        const d = data.description.trim();
        if (t.length < 10) return "Title must be at least 10 characters.";
        if (d.length < 30) return "Description must be at least 30 characters.";
        return "";
      }
      default: return "";
    }
  }

  function handleContinue() {
    const err = validateStep();
    if (err) { setStepError(err); return; }
    setStepError("");
    if (step === 8) { handleSubmit(); return; }
    // Auto-fill title on reaching step 8 (Publish)
    if (step === 7 && !data.title) {
      set({ title: autoTitle(data) });
    }
    setStep((s) => s + 1);
  }

  async function handleSubmit() {
    setBusy(true);
    setError("");
    try {
      const amenities = [...data.amenities];
      if (data.furnishing === "fully_furnished" && !amenities.includes("furnished")) {
        amenities.push("furnished");
      }
      const needsRooms = usesRoomCounts(data.propertyType as Parameters<typeof usesRoomCounts>[0] || "house");
      const areaSqFt = Math.max(50, areaToSqft(data.areaValue, data.areaUnit));

      const body = {
        title: data.title.trim(),
        description: data.description.trim(),
        propertyType: data.propertyType,
        city: data.city,
        area: [data.area, data.phase].filter(Boolean).join(", "),
        address: data.address.trim(),
        latitude: data.latitude ? parseFloat(data.latitude) : null,
        longitude: data.longitude ? parseFloat(data.longitude) : null,
        monthlyRent: parseInt(data.monthlyRent, 10),
        securityDeposit: parseInt(data.securityDeposit, 10) || 0,
        advanceAmount: parseInt(data.advanceAmount, 10) || 0,
        advanceTerms: data.advanceTerms.trim() || "",
        bedrooms: needsRooms ? data.bedrooms : 0,
        bathrooms: needsRooms ? data.bathrooms : 0,
        areaSqFt,
        amenities,
      };

      const result = await api<{ id: string }>("/api/properties", "POST", body);

      // Upload photos; individual errors are ignored so creation isn't blocked
      for (const file of photoFiles) {
        try {
          const formData = new FormData();
          formData.append("file", file);
          await fetch(`/api/properties/${result.id}/photos`, { method: "POST", body: formData });
        } catch {
          // ignore
        }
      }

      // Upload verification document if provided
      if (verifyDocType && verifyFile) {
        try {
          const fd = new FormData();
          fd.append("propertyId", result.id);
          fd.append("documentType", verifyDocType);
          fd.append("file", verifyFile);
          if (verifyDocNumber.trim()) fd.append("documentNumber", verifyDocNumber.trim());
          await fetch("/api/verification/documents", { method: "POST", body: fd });
        } catch {
          // ignore — non-blocking
        }
      }

      router.push("/dashboard/listings");
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  const needsRooms = usesRoomCounts((data.propertyType || "house") as Parameters<typeof usesRoomCounts>[0]);

  return (
    <div className="wizard">
      <WizardHeader step={step} />

      <div className="wizard-body">
        {/* ── Left: Form ── */}
        <div className="wizard-form-panel">
          <div className="wizard-step-card">

            {/* Step 1: Property Type */}
            {step === 1 && (
              <>
                <h2 className="wizard-step-title">Step 1: Property Type</h2>
                <p className="wizard-step-desc">Choose the type of property you want to list for rent.</p>
                <div className="wizard-rent-only-badge">For Rent Only</div>
                <div className="wizard-type-grid">
                  {WIZARD_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      className={`wizard-type-card${data.propertyType === t.value ? " wz-sel" : ""}`}
                      onClick={() => set({ propertyType: t.value })}
                    >
                      <span className="wizard-type-icon"><TypeIcon type={t.value} /></span>
                      <span className="wizard-type-label">{t.label}</span>
                      <span className="wizard-type-desc">{t.desc}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Step 2: Location */}
            {step === 2 && (
              <>
                <h2 className="wizard-step-title">Step 2: Location in Pakistan</h2>
                <p className="wizard-step-desc">Pick city and society to connect with local tenants.</p>

                <div className="wizard-field-label">CITY</div>
                <div className="wizard-city-chips">
                  {TOP_CITIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`wizard-city-chip${data.city === c ? " wz-sel" : ""}`}
                      onClick={() => set({ city: c })}
                    >{c}</button>
                  ))}
                </div>
                <select
                  className="wizard-select"
                  value={data.city}
                  onChange={(e) => set({ city: e.target.value })}
                >
                  {ALL_CITIES.map((c) => <option key={c}>{c}</option>)}
                </select>

                <div className="wizard-field-label" style={{ marginTop: "1rem" }}>SOCIETY / AREA</div>
                <input
                  className="wizard-input"
                  placeholder="e.g. DHA Phase 6"
                  value={data.area}
                  onChange={(e) => set({ area: e.target.value })}
                />

                <div className="wizard-field-label" style={{ marginTop: "1rem" }}>PHASE / SECTOR <span className="wizard-optional">(optional)</span></div>
                <input
                  className="wizard-input"
                  placeholder="e.g. Block A"
                  value={data.phase}
                  onChange={(e) => set({ phase: e.target.value })}
                />

                <div className="wizard-field-label" style={{ marginTop: "1rem" }}>STREET ADDRESS</div>
                <input
                  className="wizard-input"
                  placeholder="e.g. Street 14, Main Boulevard"
                  value={data.address}
                  onChange={(e) => set({ address: e.target.value })}
                />
                <p className="wizard-hint">Only you and Basjao admins can see the full address.</p>

                <div className="wizard-latlong-row">
                  <div>
                    <div className="wizard-field-label">LATITUDE <span className="wizard-optional">optional</span></div>
                    <input
                      className="wizard-input"
                      type="number"
                      step="any"
                      placeholder="e.g. 31.5204"
                      value={data.latitude}
                      onChange={(e) => set({ latitude: e.target.value })}
                    />
                  </div>
                  <div>
                    <div className="wizard-field-label">LONGITUDE <span className="wizard-optional">optional</span></div>
                    <input
                      className="wizard-input"
                      type="number"
                      step="any"
                      placeholder="e.g. 74.3587"
                      value={data.longitude}
                      onChange={(e) => set({ longitude: e.target.value })}
                    />
                  </div>
                </div>
                <p className="wizard-hint">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ verticalAlign: "middle", marginRight: 4 }}><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  Google Maps → right-click on exact location → &ldquo;Copy coordinates&rdquo;
                </p>
              </>
            )}

            {/* Step 3: Area & Specs */}
            {step === 3 && (
              <>
                <h2 className="wizard-step-title">Step 3: Area Size &amp; Specifications</h2>
                <p className="wizard-step-desc">Pakistani native area units (Marla, Kanal, Square Yards).</p>

                <div className="wizard-row-2">
                  <div>
                    <div className="wizard-field-label">AREA VALUE</div>
                    <input
                      className="wizard-input"
                      type="number"
                      min="1"
                      placeholder="e.g. 10"
                      value={data.areaValue}
                      onChange={(e) => set({ areaValue: e.target.value })}
                    />
                  </div>
                  <div>
                    <div className="wizard-field-label">AREA UNIT</div>
                    <select
                      className="wizard-select"
                      value={data.areaUnit}
                      onChange={(e) => set({ areaUnit: e.target.value as WizardData["areaUnit"] })}
                    >
                      {AREA_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                    </select>
                  </div>
                </div>

                {needsRooms && (
                  <div className="wizard-row-3" style={{ marginTop: "1rem" }}>
                    <div>
                      <div className="wizard-field-label">BEDROOMS</div>
                      <select className="wizard-select" value={data.bedrooms} onChange={(e) => set({ bedrooms: Number(e.target.value) })}>
                        {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i === 0 ? "Studio" : `${i} Bed${i > 1 ? "s" : ""}`}</option>)}
                      </select>
                    </div>
                    <div>
                      <div className="wizard-field-label">BATHROOMS</div>
                      <select className="wizard-select" value={data.bathrooms} onChange={(e) => set({ bathrooms: Number(e.target.value) })}>
                        {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i} Bath{i !== 1 ? "s" : ""}</option>)}
                      </select>
                    </div>
                    <div>
                      <div className="wizard-field-label">FLOORS</div>
                      <select className="wizard-select" value={data.floors} onChange={(e) => set({ floors: e.target.value })}>
                        <option value="1">1 Storey</option>
                        <option value="2">2 Storey</option>
                        <option value="3">3 Storey</option>
                        <option value="4+">4+ Storey</option>
                      </select>
                    </div>
                  </div>
                )}

                <div style={{ marginTop: "1.25rem" }}>
                  <div className="wizard-field-label">FURNISHING</div>
                  <div className="wizard-furnishing">
                    {(["unfurnished", "semi_furnished", "fully_furnished"] as Furnishing[]).map((f) => {
                      const labels: Record<Furnishing, string> = {
                        unfurnished: "Unfurnished",
                        semi_furnished: "Semi-Furnished",
                        fully_furnished: "Fully Furnished",
                      };
                      return (
                        <button
                          key={f}
                          type="button"
                          className={`wizard-furnish-btn${data.furnishing === f ? " wz-sel" : ""}`}
                          onClick={() => set({ furnishing: f })}
                        >{labels[f]}</button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Step 4: Price */}
            {step === 4 && (
              <>
                <h2 className="wizard-step-title">Step 4: Price &amp; Payment Terms</h2>
                <p className="wizard-step-desc">Provide price in PKR with automatic Lakh &amp; Crore calculations.</p>

                <div className="wizard-field-label">MONTHLY RENT (PKR)</div>
                <div className="wizard-price-wrap">
                  <span className="wizard-price-prefix">PKR</span>
                  <input
                    className="wizard-input wizard-price-input"
                    type="number"
                    min="1000"
                    placeholder="85000"
                    value={data.monthlyRent}
                    onChange={(e) => set({ monthlyRent: e.target.value })}
                  />
                </div>
                {data.monthlyRent && (
                  <div className="wizard-price-display">
                    Formatted: <strong>PKR {formatPkrDisplay(data.monthlyRent)} / month</strong>
                  </div>
                )}

                <div className="wizard-row-2" style={{ marginTop: "1.25rem" }}>
                  <div>
                    <div className="wizard-field-label">SECURITY DEPOSIT (PKR)</div>
                    <input
                      className="wizard-input"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={data.securityDeposit}
                      onChange={(e) => set({ securityDeposit: e.target.value })}
                    />
                  </div>
                  <div>
                    <div className="wizard-field-label">ADVANCE AMOUNT (PKR) <span className="wizard-optional">optional</span></div>
                    <input
                      className="wizard-input"
                      type="number"
                      min="0"
                      placeholder="0"
                      value={data.advanceAmount}
                      onChange={(e) => set({ advanceAmount: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ marginTop: "1rem" }}>
                  <div className="wizard-field-label">ADVANCE TERMS <span className="wizard-optional">optional</span></div>
                  <input
                    className="wizard-input"
                    placeholder="e.g. 2 months advance adjusted against rent"
                    value={data.advanceTerms}
                    onChange={(e) => set({ advanceTerms: e.target.value })}
                  />
                </div>
              </>
            )}

            {/* Step 5: Amenities */}
            {step === 5 && (
              <>
                <h2 className="wizard-step-title">Step 5: Features &amp; Utilities</h2>
                <p className="wizard-step-desc">Crucial for Pakistani tenants (Sui Gas, Backup Power, Solar).</p>
                <div className="wizard-amenity-grid">
                  {Object.entries(AMENITY_META).map(([key, meta]) => (
                    <button
                      key={key}
                      type="button"
                      className={`wizard-amenity-card${data.amenities.includes(key) ? " wz-sel" : ""}`}
                      onClick={() => toggleAmenity(key)}
                    >
                      <span className="wizard-amenity-icon"><AmenityIcon type={key} /></span>
                      <span className="wizard-amenity-label">{meta.label}</span>
                      <span className="wizard-amenity-desc">{meta.desc}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Step 6: Photos */}
            {step === 6 && (
              <>
                <h2 className="wizard-step-title">Step 6: Property Photos</h2>
                <p className="wizard-step-desc">Add up to 10 photos. First photo becomes the cover image.</p>

                <div
                  className="wizard-photo-drop"
                  onClick={() => photoInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); addPhotos(e.dataTransfer.files); }}
                >
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                  <div className="wizard-photo-drop-text">
                    <strong>Click to add photos</strong>
                    <span>or drag &amp; drop here</span>
                  </div>
                  <div className="wizard-photo-drop-hint">JPG · PNG · WEBP &nbsp;·&nbsp; Max 10 photos &nbsp;·&nbsp; First photo = cover</div>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: "none" }}
                    onChange={(e) => { if (e.target.files) addPhotos(e.target.files); e.target.value = ""; }}
                  />
                </div>

                {photoPreviewUrls.length > 0 && (
                  <div className="wizard-photo-grid">
                    {photoPreviewUrls.map((url, i) => (
                      <div key={i} className="wizard-photo-thumb">
                        {i === 0 && <span className="wizard-photo-cover-badge">Cover</span>}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`Photo ${i + 1}`} />
                        <button
                          type="button"
                          className="wizard-photo-remove"
                          onClick={(e) => { e.stopPropagation(); removePhoto(i); }}
                          aria-label="Remove photo"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                      </div>
                    ))}
                    {photoFiles.length < 10 && (
                      <button type="button" className="wizard-photo-add-more" onClick={() => photoInputRef.current?.click()}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        <span>Add more</span>
                      </button>
                    )}
                  </div>
                )}
                <p className="wizard-hint">Photos are optional — you can also add them later from your listing dashboard.</p>
              </>
            )}

            {/* Step 7: Verification */}
            {step === 7 && (
              <>
                <h2 className="wizard-step-title">Step 7: Location Verification</h2>
                <p className="wizard-step-desc">Upload a document to get a Verified badge — 3× more tenant inquiries.</p>

                <div className="wizard-verify-banner" style={{ marginBottom: "1.25rem" }}>
                  <div className="wizard-verify-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
                  </div>
                  <div className="wizard-verify-content">
                    <strong>What documents are accepted?</strong>
                    <p>Sale deed · Fard · Allotment letter · Electricity or gas bill — any one is enough for a Verified badge.</p>
                  </div>
                </div>

                <div className="wizard-field-label">DOCUMENT TYPE <span className="wizard-optional">optional — skip if not ready</span></div>
                <select
                  className="wizard-select"
                  value={verifyDocType}
                  onChange={e => { setVerifyDocType(e.target.value as DocumentType | ""); setVerifyFile(null); }}
                >
                  <option value="">Skip verification for now</option>
                  {PROPERTY_LOCATION_DOCUMENT_TYPES.map(t => (
                    <option key={t} value={t}>{DOCUMENT_LABELS[t]}</option>
                  ))}
                </select>

                {verifyDocType && (
                  <>
                    <div className="wizard-field-label" style={{ marginTop: "1rem" }}>DOCUMENT NUMBER <span className="wizard-optional">optional</span></div>
                    <input
                      className="wizard-input"
                      placeholder="Reference number (stored encrypted)"
                      value={verifyDocNumber}
                      onChange={e => setVerifyDocNumber(e.target.value)}
                    />

                    <div className="wizard-field-label" style={{ marginTop: "1rem" }}>FILE <span className="wizard-optional">(PDF · JPG · PNG · WEBP · Max 5 MB)</span></div>
                    <label
                      className="wizard-doc-drop"
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => {
                        e.preventDefault();
                        const f = e.dataTransfer.files[0];
                        if (f) { setVerifyFile(f); setVerifyTooBig(f.size > MAX_UPLOAD_BYTES); }
                      }}
                    >
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        style={{ display: "none" }}
                        onChange={e => {
                          const f = e.target.files?.[0] ?? null;
                          setVerifyFile(f);
                          setVerifyTooBig(f ? f.size > MAX_UPLOAD_BYTES : false);
                        }}
                      />
                      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
                      {verifyFile ? (
                        <div className="wizard-doc-drop-text">
                          <strong>{verifyFile.name}</strong>
                          <span>{(verifyFile.size / 1024 / 1024).toFixed(1)} MB {verifyTooBig ? "— too large!" : "✓"}</span>
                        </div>
                      ) : (
                        <div className="wizard-doc-drop-text">
                          <strong>Click to select file</strong>
                          <span>or drag &amp; drop here</span>
                        </div>
                      )}
                    </label>
                    {verifyTooBig && <p className="wizard-step-error">File exceeds 5 MB. Please choose a smaller file.</p>}
                  </>
                )}

                <p className="wizard-hint">You can also upload verification documents later from your listing dashboard.</p>
              </>
            )}

            {/* Step 8: Publish */}
            {step === 8 && (
              <>
                <h2 className="wizard-step-title">Step 8: Title &amp; Description</h2>
                <p className="wizard-step-desc">Your account will be automatically linked with this listing.</p>

                <div className="wizard-field-label">PROPERTY LISTING TITLE</div>
                <input
                  className="wizard-input"
                  value={data.title}
                  onChange={(e) => set({ title: e.target.value })}
                  placeholder="e.g. 10 Marla House for Rent in DHA Phase 6"
                  maxLength={140}
                />

                <div className="wizard-field-label" style={{ marginTop: "1rem" }}>PROPERTY DESCRIPTION</div>
                <textarea
                  className="wizard-textarea"
                  rows={5}
                  value={data.description}
                  onChange={(e) => set({ description: e.target.value })}
                  placeholder="Brand new construction, prime location, imported fittings, designer kitchen…"
                  maxLength={5000}
                />
                <p className="wizard-hint">Minimum 30 characters ({data.description.length}/5000)</p>

                {error && <div className="wizard-error">{error}</div>}
              </>
            )}

            {/* Step error */}
            {stepError && <div className="wizard-step-error">{stepError}</div>}

            {/* Navigation */}
            <div className="wizard-nav">
              {step > 1 ? (
                <button
                  type="button"
                  className="wizard-back-btn"
                  onClick={() => { setStepError(""); setStep((s) => s - 1); }}
                  disabled={busy}
                >
                  ← Back
                </button>
              ) : <div />}
              <button
                type="button"
                className="wizard-continue-btn"
                onClick={handleContinue}
                disabled={busy}
              >
                {busy ? "Publishing…" : step === 8 ? "Publish Listing Free →" : "Continue →"}
              </button>
            </div>
          </div>
        </div>

        {/* ── Right: Preview ── */}
        <LivePreviewCard data={data} coverUrl={photoPreviewUrls[0] ?? null} />
      </div>
    </div>
  );
}
