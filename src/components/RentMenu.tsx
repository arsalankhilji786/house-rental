"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PropertyType } from "@/lib/constants";

type MenuIcon =
  | "house"
  | "flat"
  | "upper"
  | "lower"
  | "farm"
  | "penthouse"
  | "room"
  | "residential-plot"
  | "commercial-plot"
  | "agricultural"
  | "industrial-plot"
  | "office"
  | "shop"
  | "warehouse"
  | "factory"
  | "building"
  | "other";

type RentalMenuGroup = {
  id: string;
  navLabel: string;
  title: string;
  featuredType: PropertyType;
  items: { label: string; type: PropertyType; icon: MenuIcon }[];
};

const RENTAL_MENU_GROUPS = [
  {
    id: "homes",
    navLabel: "Homes",
    title: "Homes for Rent",
    featuredType: "house",
    items: [
      { label: "Houses", type: "house", icon: "house" },
      { label: "Flats", type: "apartment", icon: "flat" },
      { label: "Upper Portions", type: "upper_portion", icon: "upper" },
      { label: "Lower Portions", type: "lower_portion", icon: "lower" },
      { label: "Farm Houses", type: "farm_house", icon: "farm" },
      { label: "Penthouses", type: "penthouse", icon: "penthouse" },
      { label: "Rooms", type: "room", icon: "room" },
    ],
  },
  {
    id: "plots",
    navLabel: "Plots",
    title: "Plots for Rent",
    featuredType: "residential_plot",
    items: [
      { label: "Residential", type: "residential_plot", icon: "residential-plot" },
      { label: "Commercial", type: "commercial_plot", icon: "commercial-plot" },
      { label: "Agricultural Land", type: "agricultural_land", icon: "agricultural" },
      { label: "Industrial", type: "industrial_plot", icon: "industrial-plot" },
    ],
  },
  {
    id: "commercial",
    navLabel: "Commercial",
    title: "Commercial Properties for Rent",
    featuredType: "office",
    items: [
      { label: "Offices", type: "office", icon: "office" },
      { label: "Shops", type: "shop", icon: "shop" },
      { label: "Warehouses", type: "warehouse", icon: "warehouse" },
      { label: "Factories", type: "factory", icon: "factory" },
      { label: "Buildings", type: "building", icon: "building" },
      { label: "Other Commercial", type: "other_commercial", icon: "other" },
    ],
  },
] satisfies RentalMenuGroup[];

function CategoryIcon({ kind }: { kind: MenuIcon }) {
  let shape;
  switch (kind) {
    case "house":
      shape = <path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-7h6v7" />;
      break;
    case "flat":
      shape = <path d="M4 21V4h13v17M17 11h3v10M8 8h2m3 0h1M8 12h2m3 0h1M8 16h2m3 0h1M3 21h18" />;
      break;
    case "upper":
      shape = <path d="M5 21h14M7 21V4h10v17M9 7h2m2 0h2M9 11h2m2 0h2M9 16h2m2 0h2M4 4h16" />;
      break;
    case "lower":
      shape = <path d="M5 21h14M7 4v17h10V4M9 8h2m2 0h2M9 13h2m2 0h2M9 18h2m2 0h2M4 4h16" />;
      break;
    case "farm":
      shape = <path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6M3 7l2-3m14 3-2-3M7 17h1m8 0h1" />;
      break;
    case "penthouse":
      shape = <path d="M5 21V7h14v14M3 21h18M8 7V4h8v3M8 11h2m4 0h2m-8 4h2m4 0h2" />;
      break;
    case "room":
      shape = <path d="M3 20v-8h18v8M3 16h18M6 12V8h5a3 3 0 0 1 3 3M5 20v-2m14 2v-2" />;
      break;
    case "residential-plot":
      shape = <path d="M3 7 12 3l9 4v12l-9 3-9-3zM3 7l9 5 9-5M12 12v10m-3-7h6" />;
      break;
    case "commercial-plot":
      shape = <path d="M4 20V8l8-5 8 5v12M3 20h18M8 20v-7h8v7M8 9h8" />;
      break;
    case "agricultural":
      shape = <path d="M12 21v-9m0 4c-4 0-7-3-7-7 4 0 7 3 7 7Zm0-3c0-4 3-7 7-7 0 4-3 7-7 7ZM4 21h16" />;
      break;
    case "industrial-plot":
      shape = <path d="M3 20h18M5 20V9l5 4V9l5 4V6l4 3v11M16 6V3h3v5M8 17h1m3 0h1m3 0h1" />;
      break;
    case "office":
      shape = <path d="M5 21V3h14v18M3 21h18M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2M10 21v-3h4v3" />;
      break;
    case "shop":
      shape = <path d="M4 10v11h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 21v-6h6v6" />;
      break;
    case "warehouse":
      shape = <path d="M3 10 12 4l9 6v11H3zM7 13h10v8H7zM10 13v8m4-8v8M3 10h18" />;
      break;
    case "factory":
      shape = <path d="M3 21V11l5 3V9l5 3V7l8-4v18zM7 17h2m3 0h2m3 0h2M17 8h1m-1 3h1" />;
      break;
    case "building":
      shape = <path d="M4 21V5h16v16M2 21h20M8 9h2m4 0h2M8 13h2m4 0h2M8 17h2m4 0h2" />;
      break;
    case "other":
      shape = <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>;
      break;
  }

  return (
    <svg className="rent-category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {shape}
    </svg>
  );
}

export function RentMenu() {
  const router = useRouter();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };

  useEffect(() => {
    if (!openGroup) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        if (closeTimer.current !== null) clearTimeout(closeTimer.current);
        closeTimer.current = null;
        setOpenGroup(null);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [openGroup]);

  useEffect(() => () => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
  }, []);

  const showMenu = (groupId: string) => {
    cancelClose();
    setOpenGroup(groupId);
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpenGroup(null), 350);
  };

  const closeMenu = () => {
    cancelClose();
    setOpenGroup(null);
  };

  const supportsDesktopHover = () =>
    window.matchMedia("(hover: hover) and (min-width: 1400px)").matches;

  return (
    <div
      className="rent-menus"
      ref={rootRef}
      onMouseLeave={() => {
        if (supportsDesktopHover()) scheduleClose();
      }}
      onMouseEnter={cancelClose}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          closeMenu();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          closeMenu();
        }
      }}
    >
      {RENTAL_MENU_GROUPS.map((group) => {
        const isOpen = openGroup === group.id;
        const panelId = `rent-menu-${group.id}`;
        return (
          <div
            className={`rent-menu-item${isOpen ? " rent-menu-open" : ""}`}
            key={group.id}
            onMouseEnter={() => {
              if (supportsDesktopHover()) showMenu(group.id);
            }}
            onFocus={() => {
              if (window.matchMedia("(min-width: 1400px)").matches) showMenu(group.id);
            }}
          >
            <button type="button" className="rent-trigger" aria-expanded={isOpen} aria-controls={panelId}
              onClick={() => {
                if (window.matchMedia("(max-width: 1399px)").matches) {
                  setOpenGroup((current) => current === group.id ? null : group.id);
                } else {
                  closeMenu();
                  router.push(`/category/${group.featuredType}`);
                }
              }}>
              {group.navLabel} <span className="rent-chevron" aria-hidden="true">⌄</span>
            </button>
            <div className="rent-mega" id={panelId} aria-hidden={!isOpen}>
              <section className="rent-category">
                <h2>
                  <Link href={`/category/${group.featuredType}`} onClick={closeMenu}>
                    {group.title}<span aria-hidden="true">›</span>
                  </Link>
                </h2>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.type}>
                      <Link href={`/category/${item.type}`} onClick={closeMenu}>
                        <CategoryIcon kind={item.icon} />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        );
      })}
    </div>
  );
}
