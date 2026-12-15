"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import type { PropertyMapPoint } from "@/server/services/property.service";

export default function RentalMap({ points }: { points: PropertyMapPoint[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let map: LeafletMap | undefined;
    let cancelled = false;

    import("leaflet").then(({ default: L }) => {
      if (cancelled) return;
      map = L.map(element, { scrollWheelZoom: false });
      const tiles = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      tiles.on("tileerror", () => setError("Map tiles could not be loaded. The rental list is still available."));

      const bounds = L.latLngBounds([]);
      for (const point of points) {
        if (!point.location) continue;
        const location = [point.location.lat, point.location.lng] as [number, number];
        bounds.extend(location);
        const marker = L.circleMarker(location, {
          radius: 9,
          color: "#D5B99B",
          weight: 3,
          fillColor: "#632D3D",
          fillOpacity: 0.95,
        }).addTo(map);
        const link = document.createElement("a");
        link.href = `/properties/${point.id}`;
        link.textContent = point.title;
        const detail = document.createElement("p");
        detail.textContent = `${point.area}, ${point.city} · Rs ${point.monthlyRent.toLocaleString("en-PK")}/month`;
        const popup = document.createElement("div");
        popup.append(link, detail);
        marker.bindPopup(popup);
      }

      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [24, 24], maxZoom: 12 });
      } else {
        map.setView([30.3753, 69.3451], 5);
      }
    }).catch(() => {
      if (!cancelled) setError("Map could not be loaded. The rental list is still available.");
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points]);

  return (
    <div className="rental-map-wrap">
      {error && <p className="note" role="status">{error}</p>}
      <div ref={container} className="rental-map" aria-label="Approximate rental areas map" />
      <p className="map-disclaimer">
        Pins are approximate area markers, not exact addresses. Map tiles © OpenStreetMap contributors.
      </p>
    </div>
  );
}
