"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const HelpChatPanel = dynamic(
  () => import("./HelpChatPanel").then((module) => module.HelpChatPanel),
  { loading: () => <HelpChatLauncher loading /> },
);

function HelpChatLauncher({ onClick, loading = false }: { onClick?: () => void; loading?: boolean }) {
  return (
    <div className="help-chat">
      <button
        type="button"
        className="help-chat-launcher"
        aria-label={loading ? "Opening rental help" : "Open rental help"}
        aria-expanded={loading}
        disabled={loading}
        onClick={onClick}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-2 2v-6a7.5 7.5 0 1 1 17-3.5Z" />
          <path d="M8 11h8M8 14h5" />
        </svg>
        <span>{loading ? "Opening…" : "Rental help"}</span>
      </button>
    </div>
  );
}

export function HelpChat() {
  const [opened, setOpened] = useState(false);

  if (opened) return <HelpChatPanel initiallyOpen />;

  return <HelpChatLauncher onClick={() => setOpened(true)} />;
}
