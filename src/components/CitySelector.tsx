"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CITIES } from "@/lib/constants";

function CitySelectorInner() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentCity = searchParams.get("city") ?? "";
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (e.target instanceof Node && !ref.current?.contains(e.target)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const select = (city: string) => {
    setOpen(false);
    if (city) router.push(`/?city=${encodeURIComponent(city)}`);
    else router.push("/");
  };

  return (
    <div className={`city-sel${open ? " city-sel-open" : ""}`} ref={ref}>
      <button type="button" className="city-sel-btn" onClick={() => setOpen((o) => !o)}
        aria-expanded={open} aria-label="Select city">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          <circle cx="12" cy="9" r="2.5"/>
        </svg>
        <span className="city-sel-label">{currentCity || "Pakistan"}</span>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>

      {open && (
        <div className="city-sel-panel" role="dialog" aria-label="Select city">
          <div className="city-sel-panel-header">
            <div>
              <strong>Select City</strong>
              <span className="city-sel-count">{CITIES.length} Cities</span>
            </div>
            <button type="button" className="city-sel-close" onClick={() => setOpen(false)}
              aria-label="Close city selector">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2.5" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
          <div className="city-sel-grid">
            <button
              className={`city-sel-opt${!currentCity ? " city-sel-opt-active" : ""}`}
              onClick={() => select("")}
            >
              All Pakistan
            </button>
            {CITIES.map((city) => (
              <button
                key={city}
                className={`city-sel-opt${city === currentCity ? " city-sel-opt-active" : ""}`}
                onClick={() => select(city)}
              >
                {city}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CitySelector() {
  return (
    <Suspense fallback={
      <div className="city-sel">
        <div className="city-sel-btn city-sel-static" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
            <circle cx="12" cy="9" r="2.5"/>
          </svg>
          <span className="city-sel-label">Pakistan</span>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </div>
      </div>
    }>
      <CitySelectorInner />
    </Suspense>
  );
}
