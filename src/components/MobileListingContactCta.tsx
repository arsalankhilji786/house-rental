"use client";

import { useEffect, useState } from "react";

export function MobileListingContactCta({ href, label }: { href: string; label: string }) {
  const [contactVisible, setContactVisible] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const contact = document.getElementById("contact-lister");
    const footer = document.querySelector(".site-footer");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === contact) setContactVisible(entry.isIntersecting);
        if (entry.target === footer) setFooterVisible(entry.isIntersecting);
      }
    });
    if (contact) observer.observe(contact);
    if (footer) observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  if (contactVisible || footerVisible) return null;

  return (
    <a className="mobile-search-cta mobile-listing-contact-cta" href={href}>
      <span>{label}</span>
      <span className="mobile-search-cta-arrow" aria-hidden="true">→</span>
    </a>
  );
}
