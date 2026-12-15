"use client";

import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from "react";

export function HeaderDropdown({ label, children }: { label: string; children: ReactNode }) {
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
      className={`header-dropdown${open ? " header-dropdown-open" : ""}`}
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
        aria-expanded={open} aria-controls={panelId} onClick={toggleFromClick}>
        {label} <span aria-hidden="true">⌄</span>
      </button>
      <div id={panelId} className="header-dropdown-panel" aria-hidden={!open}>
        {children}
      </div>
    </div>
  );
}
