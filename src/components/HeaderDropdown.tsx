"use client";

import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

export function HeaderDropdown({
  label,
  children,
  accountIcon = false,
}: {
  label: string;
  children: ReactNode;
  accountIcon?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelId = `header-dropdown-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  const cancelClose = () => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };

  const supportsDesktopHover = () =>
    window.matchMedia("(hover: hover) and (min-width: 1400px)").matches;

  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        if (closeTimer.current !== null) clearTimeout(closeTimer.current);
        closeTimer.current = null;
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  useEffect(() => () => cancelClose(), []);

  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 350);
  };

  const closeWhenFocusLeaves = (event: FocusEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget;
    if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
      setOpen(false);
    }
  };

  const closeAfterSelection = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a, button")) {
      setOpen(false);
    }
  };

  const toggleFromClick = () => {
    if (supportsDesktopHover()) {
      cancelClose();
      setOpen(true);
      return;
    }
    setOpen((currentlyOpen) => !currentlyOpen);
  };

  return (
    <div
      className={`header-dropdown${open ? " header-dropdown-open" : ""}${accountIcon ? " header-dropdown-account" : ""}`}
      ref={rootRef}
      onMouseEnter={() => {
        if (supportsDesktopHover()) {
          cancelClose();
          setOpen(true);
        }
      }}
      onMouseLeave={() => {
        if (supportsDesktopHover()) scheduleClose();
      }}
      onFocus={() => {
        if (supportsDesktopHover()) {
          cancelClose();
          setOpen(true);
        }
      }}
      onBlur={closeWhenFocusLeaves}
    >
      <button ref={triggerRef} type="button" className="header-dropdown-trigger"
        aria-label={accountIcon ? label : undefined}
        aria-expanded={open} aria-controls={panelId} onClick={toggleFromClick}>
        {accountIcon && (
          <svg
            className="header-dropdown-account-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 21a7 7 0 0 1 14 0" />
          </svg>
        )}
        <span className="header-dropdown-account-label">{label}</span>
        <span className="header-dropdown-chevron" aria-hidden="true">⌄</span>
      </button>
      <div
        id={panelId}
        className="header-dropdown-panel"
        aria-hidden={!open}
        onClick={closeAfterSelection}
      >
        {children}
      </div>
    </div>
  );
}
