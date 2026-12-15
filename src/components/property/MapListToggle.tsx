"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { formatPKR } from "@/lib/format";
import type { PropertyMapPoint } from "@/server/services/property.service";

const RentalMap = dynamic(() => import("./RentalMap"), {
  loading: () => <p className="card">Loading area map…</p>,
});

export function MapListToggle({
  children,
  initialView,
  points,
  truncated,
}: {
  children: ReactNode;
  initialView: "list" | "map";
  points: PropertyMapPoint[];
  truncated: boolean;
}) {
  const [view, setView] = useState<"list" | "map">(initialView);
  const mapped = points.filter((point) => point.location);
  const withoutLocation = points.filter((point) => !point.location);

  return (
    <>
      <div className="results-view-toggle" aria-label="Rental results view">
        <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
        <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>Map</button>
      </div>
      {view === "list" ? children : (
        <div className="map-view">
          {points.length === 0 ? (
            <p className="note">No properties match these filters.</p>
          ) : (
            <div className="map-results-layout">
              <div className="map-results-stage">
                {mapped.length ? (
                  <RentalMap points={mapped} />
                ) : (
                  <p className="note map-no-coordinates">
                    These properties do not have approximate coordinates yet. They are still listed here.
                  </p>
                )}
              </div>
              <section className="map-property-results" aria-label="Properties in this search">
                <header className="map-property-header">
                  <h3>Properties in this search</h3>
                  <span>{points.length}</span>
                </header>
                <p className="map-property-summary">
                  {mapped.length} shown on map
                  {withoutLocation.length > 0 && ` · ${withoutLocation.length} without map location`}
                </p>
                <ul className="map-property-list">
                  {points.map((point) => (
                    <li key={point.id}>
                      <Link href={`/properties/${point.id}`} className="map-property-link">
                        <span className="map-property-title">{point.title}</span>
                        <span className="map-property-location">{point.area}, {point.city}</span>
                        <span className="map-property-rent">{formatPKR(point.monthlyRent)} <small>/ month</small></span>
                        <span className={`map-property-pin${point.location ? "" : " is-unmapped"}`}>
                          {point.location ? "Approximate map pin" : "No map location"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
          {truncated && <p className="muted">Map shows the first 100 matching listings. Narrow your search to see more detail.</p>}
        </div>
      )}
    </>
  );
}
