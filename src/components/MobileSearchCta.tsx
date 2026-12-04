"use client";

import { useEffect, useState } from "react";

export function MobileSearchCta() {
  const [introVisible, setIntroVisible] = useState(true);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const intro = document.querySelector(".intro");
    const footer = document.querySelector(".site-footer");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === intro) setIntroVisible(entry.isIntersecting);
        if (entry.target === footer) setFooterVisible(entry.isIntersecting);
      }
    });
    if (intro) observer.observe(intro);
    if (footer) observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  if (introVisible || footerVisible) return null;

  return (
    <a className="mobile-search-cta" href="#rental-results">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 4.5 4.5" />
      </svg>
      <span>Search rentals</span>
      <span className="mobile-search-cta-arrow" aria-hidden="true">→</span>
    </a>
  );
}
