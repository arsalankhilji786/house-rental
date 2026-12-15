"use client";

import Link from "next/link";
import { useState } from "react";

const slides = [
  {
    label: "Move-in planner",
    title: "Know the likely upfront cost.",
    description: "See rent, deposit, and advance together, then adjust the estimate on any property.",
    href: "/explore#rental-results",
    action: "Explore rentals",
    icon: "01",
  },
  {
    label: "Side-by-side compare",
    title: "Compare up to three homes.",
    description: "Keep rent, upfront costs, size, and verification details in one view.",
    href: "/explore#rental-results",
    action: "Choose homes to compare",
    icon: "02",
  },
  {
    label: "Approximate map",
    title: "Explore areas without exposing exact pins.",
    description: "Switch between the list and an area map with privacy-safe approximate markers.",
    href: "/explore?view=map#rental-results",
    action: "Open map view",
    icon: "03",
  },
  {
    label: "Saved rentals",
    title: "Keep favorites and searches together.",
    description: "Save listings to your account and check the dashboard for new search matches.",
    href: "/dashboard/saved",
    action: "View saved rentals",
    icon: "04",
  },
  {
    label: "Viewing calendar",
    title: "Request a time that works for you.",
    description: "Choose a lister's available slot and track confirmation from your dashboard.",
    href: "/explore#rental-results",
    action: "Find a viewing",
    icon: "05",
  },
] as const;

export function RentalToolsShowcase() {
  const [active, setActive] = useState(0);
  const slide = slides[active]!;

  function move(direction: number) {
    setActive((current) => (current + direction + slides.length) % slides.length);
  }

  return (
    <section className="rental-tools-showcase" aria-label="Rental tools">
      <div className="showcase-intro">
        <span className="eyebrow">A better way to rent</span>
        <h2>Helpful tools for every step.</h2>
        <p>Plan your budget, compare options, and arrange a viewing with more confidence.</p>
        <div className="showcase-dots" role="group" aria-label="Choose a feature">
          {slides.map((item, index) => (
            <button key={item.label} type="button" aria-label={`Show ${item.label}`}
              aria-current={active === index ? "step" : undefined} onClick={() => setActive(index)} />
          ))}
        </div>
      </div>
      <div key={active} className="showcase-slide" aria-live="polite">
        <span className="showcase-number">{slide.icon} <span> / 05</span></span>
        <p className="showcase-label">{slide.label}</p>
        <h3>{slide.title}</h3>
        <p>{slide.description}</p>
        <div className="showcase-controls">
          <Link href={slide.href} className="showcase-link">{slide.action} <span aria-hidden="true">→</span></Link>
          <div className="showcase-arrows">
            <button type="button" aria-label="Previous feature" onClick={() => move(-1)}>←</button>
            <button type="button" aria-label="Next feature" onClick={() => move(1)}>→</button>
          </div>
        </div>
      </div>
    </section>
  );
}
