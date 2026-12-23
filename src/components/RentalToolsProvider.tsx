"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api-client";
import { formatPKR, propertyHref } from "@/lib/format";
import { PROPERTY_TYPES, type UserRole } from "@/lib/constants";
import { ErrorNote } from "./ui";

export type CompareListing = {
  id: string;
  title: string;
  propertyType: keyof typeof PROPERTY_TYPES;
  city: string;
  area: string;
  monthlyRent: number;
  securityDeposit: number;
  advanceAmount: number;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  listerType: "home_owner" | "agent";
  isVerifiedLister: boolean;
  locationVerified: boolean;
};

type RentalToolsContextValue = {
  role: UserRole | null;
  favorites: Set<string>;
  toggleFavorite: (propertyId: string) => Promise<void>;
  compareItems: CompareListing[];
  toggleCompare: (listing: CompareListing) => void;
};

const RentalToolsContext = createContext<RentalToolsContextValue | null>(null);

function useRentalTools() {
  const context = useContext(RentalToolsContext);
  if (!context) throw new Error("Rental tools must be used inside RentalToolsProvider.");
  return context;
}

export function RentalToolsProvider({ children, role }: { children: ReactNode; role: UserRole | null }) {
  const router = useRouter();
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [compareItems, setCompareItems] = useState<CompareListing[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (role !== "tenant") return;
    let active = true;
    api<{ ids: string[] }>("/api/favorites")
      .then(({ ids }) => {
        if (active) setFavorites(new Set(ids));
      })
      .catch((error: unknown) => {
        if (active) setMessage(error instanceof ApiClientError ? error.message : "Could not load saved listings.");
      });
    return () => { active = false; };
  }, [role]);

  async function toggleFavorite(propertyId: string) {
    if (role !== "tenant") return;
    const saved = favorites.has(propertyId);
    try {
      if (saved) await api(`/api/favorites/${propertyId}`, "DELETE");
      else await api("/api/favorites", "POST", { propertyId });
      setFavorites((current) => {
        const next = new Set(current);
        if (saved) next.delete(propertyId);
        else next.add(propertyId);
        return next;
      });
      setMessage(saved ? "Removed from saved homes." : "Saved to your homes.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof ApiClientError ? error.message : "Could not update saved listings.");
    }
  }

  function toggleCompare(listing: CompareListing) {
    const selected = compareItems.some((item) => item.id === listing.id);
    if (selected) {
      setCompareItems((current) => current.filter((item) => item.id !== listing.id));
      setMessage("Removed from comparison.");
    } else if (compareItems.length >= 3) {
      setMessage("Compare up to three properties at a time.");
    } else {
      setCompareItems((current) => [...current, listing]);
      setMessage(`${listing.title} added to comparison.`);
    }
  }

  return (
    <RentalToolsContext.Provider value={{ role, favorites, toggleFavorite, compareItems, toggleCompare }}>
      {children}
      <CompareTray items={compareItems} onToggle={toggleCompare} />
      <span className="visually-hidden" role="status" aria-live="polite">{message}</span>
    </RentalToolsContext.Provider>
  );
}

export function FavoriteButton({ propertyId }: { propertyId: string }) {
  const { role, favorites, toggleFavorite } = useRentalTools();
  if (role !== "tenant") {
    const href = role ? "/register?role=tenant" : `/login?next=${encodeURIComponent("/dashboard/saved")}`;
    return <a className="listing-action" href={href}>Save</a>;
  }
  const saved = favorites.has(propertyId);
  return (
    <button type="button" className={`listing-action${saved ? " is-saved" : ""}`}
      aria-pressed={saved} onClick={() => void toggleFavorite(propertyId)}>
      {saved ? "Saved" : "Save"}
    </button>
  );
}

export function CompareButton({ listing }: { listing: CompareListing }) {
  const { compareItems, toggleCompare } = useRentalTools();
  const selected = compareItems.some((item) => item.id === listing.id);
  return (
    <button type="button" className={`listing-action${selected ? " is-saved" : ""}`}
      aria-pressed={selected} onClick={() => toggleCompare(listing)}>
      {selected ? "Comparing" : "Compare"}
    </button>
  );
}

function CompareTray({
  items,
  onToggle,
}: {
  items: CompareListing[];
  onToggle: (listing: CompareListing) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  if (!items.length) return null;

  return (
    <>
      <div className="compare-tray" role="region" aria-label="Property comparison">
        <div>
          <strong>{items.length} of 3 properties selected</strong>
          <span className="compare-tray-titles">{items.map((item) => item.title).join(" · ")}</span>
        </div>
        <div className="compare-tray-actions">
          <button type="button" className="button button-small" onClick={() => setOpen(true)}>
            Compare now
          </button>
          <button type="button" className="button button-secondary button-small"
            onClick={() => items.forEach(onToggle)}>
            Clear
          </button>
        </div>
      </div>
      <dialog ref={dialog} className="compare-dialog" aria-labelledby="compare-title"
        onClose={() => setOpen(false)}>
        <header className="row">
          <h2 id="compare-title">Compare rental costs and details</h2>
          <button type="button" className="button button-secondary button-small"
            onClick={() => dialog.current?.close()}>Close</button>
        </header>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Details</th>{items.map((item) => <th key={item.id}>{item.title}</th>)}</tr>
            </thead>
            <tbody>
              <tr><th>Location</th>{items.map((item) => <td key={item.id}>{item.area}, {item.city}</td>)}</tr>
              <tr><th>Property type</th>{items.map((item) => <td key={item.id}>{PROPERTY_TYPES[item.propertyType]}</td>)}</tr>
              <tr><th>Monthly rent</th>{items.map((item) => <td key={item.id}>{formatPKR(item.monthlyRent)}</td>)}</tr>
              <tr><th>Deposit + advance</th>{items.map((item) => (
                <td key={item.id}>{formatPKR(item.securityDeposit + item.advanceAmount)}</td>
              ))}</tr>
              <tr><th>Estimated move-in total</th>{items.map((item) => (
                <td key={item.id}>{formatPKR(item.monthlyRent + item.securityDeposit + item.advanceAmount)}</td>
              ))}</tr>
              <tr><th>Bedrooms / bathrooms</th>{items.map((item) => (
                <td key={item.id}>{item.bedrooms} / {item.bathrooms}</td>
              ))}</tr>
              <tr><th>Area</th>{items.map((item) => <td key={item.id}>{item.areaSqFt.toLocaleString()} sq ft</td>)}</tr>
              <tr><th>Lister verified</th>{items.map((item) => <td key={item.id}>{item.isVerifiedLister ? "Yes" : "No"}</td>)}</tr>
              <tr><th>Location verified</th>{items.map((item) => <td key={item.id}>{item.locationVerified ? "Yes" : "No"}</td>)}</tr>
              <tr><th>Listing</th>{items.map((item) => (
                <td key={item.id}><a href={propertyHref(item)}>View listing</a></td>
              ))}</tr>
            </tbody>
          </table>
        </div>
      </dialog>
    </>
  );
}

export function SavedSearchButton({ query, hasFilters }: { query: string; hasFilters: boolean }) {
  const { role } = useRentalTools();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function save() {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await api("/api/saved-searches", "POST", { query });
      setNotice("Search saved. New matches will appear in your dashboard.");
    } catch (error) {
      setError(error instanceof ApiClientError ? error.message : "Could not save this search.");
    } finally {
      setBusy(false);
    }
  }

  if (!hasFilters) return null;
  if (role !== "tenant") {
    const href = role ? "/register?role=tenant" : `/login?next=${encodeURIComponent("/dashboard/saved")}`;
    return <a href={href} className="button button-secondary">Save search</a>;
  }
  return (
    <span className="saved-search-action">
      <button type="button" className="button button-secondary" disabled={busy} onClick={() => void save()}>
        {busy ? "Saving…" : "Save search"}
      </button>
      {notice && <p className="note note-good" role="status">{notice}</p>}
      <ErrorNote message={error} />
    </span>
  );
}
