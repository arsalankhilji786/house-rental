"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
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
          {mapped.length ? (
            <RentalMap points={mapped} />
          ) : (
            <p className="note">These listings do not have approximate map coordinates yet.</p>
          )}
          {withoutLocation.length > 0 && (
            <p className="muted">{withoutLocation.length} matching listing(s) are shown by area in the list view because no map coordinates were provided.</p>
          )}
          {truncated && <p className="muted">Map shows the first 100 matching listings. Narrow your search to see more detail.</p>}
        </div>
      )}
    </>
  );
}
