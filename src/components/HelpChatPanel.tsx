"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "./HelpChatPanel.module.css";

type HelpMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
  href?: string;
  action?: string;
};

type HelpAnswer = {
  text: string;
  href?: string;
  action?: string;
};

const QUICK_QUESTIONS = [
  "How do I find a rental?",
  "How can I rent safely?",
  "How do viewings work?",
  "How do I save a search?",
];

function answerQuestion(question: string): HelpAnswer {
  const text = question.toLowerCase();

  if (/\b(viewing|viewings|visit|appointment|schedule|dekhna)\b/.test(text)) {
    return {
      text: "Open a listing and check its available viewing slots. Request a time, then wait for the lister to confirm it in your Viewings dashboard.",
      href: "/#rental-results",
      action: "Browse rentals",
    };
  }
  if (/\b(save|saved|favorite|favourite|alert|notification|bookmark)\b/.test(text)) {
    return {
      text: "Sign in with a tenant account to save properties or filtered searches. New matches appear in Saved rentals; email alerts are not configured.",
      href: "/dashboard/saved",
      action: "Open saved rentals",
    };
  }
  if (/\b(map|location|address|pin|area)\b/.test(text)) {
    return {
      text: "Map markers show approximate areas only. Exact addresses and coordinates stay private to protect residents and listers.",
      href: "/?view=map#rental-results",
      action: "Explore the map",
    };
  }
  if (/\b(compare|comparison|cost|budget|deposit|advance|move.?in|upfront)\b/.test(text)) {
    return {
      text: "Property cards show rent, deposit, advance, and an estimated upfront total. Select up to three homes with Compare to review them side by side.",
      href: "/#rental-results",
      action: "Compare rentals",
    };
  }
  if (/\b(owner|agent|list|listing|advertise|publish|property for rent)\b/.test(text)) {
    return {
      text: "Owners and agents can create an account, add a listing, and submit the requested verification documents before publishing.",
      href: "/register?role=home_owner",
      action: "Start a listing",
    };
  }
  if (/\b(scam|safe(?:ly)?|safety|fraud|payment|pay|money|verify|verification|document|trust)\b/.test(text)) {
    return {
      text: "Meet the lister and inspect the property and original documents before paying. Account or location checks do not guarantee a property or transaction, and you should never share passwords or one-time codes.",
      href: "/#rental-results",
      action: "Browse rentals",
    };
  }
  if (/\b(message|contact|inquiry|inquiries|lister|landlord)\b/.test(text)) {
    return {
      text: "Open a listing to contact its lister. You can continue your conversations from the Messages area after signing in.",
      href: "/#rental-results",
      action: "Find a listing",
    };
  }
  if (/\b(account|sign.?up|register|login|log in|password)\b/.test(text)) {
    return {
      text: "Use Log in if you already have an account, or choose Add listing to register as an owner. Tenants can sign up from the registration page.",
      href: "/register",
      action: "Create an account",
    };
  }
  if (/\b(find|search|browse|rental|rent|home|house)\b/.test(text)) {
    return {
      text: "Use the city and neighborhood search, then refine results with rent, property type, bedrooms, and other filters. Open a listing for its full details.",
      href: "/#rental-results",
      action: "Search rentals",
    };
  }

  return {
    text: "I can help with finding rentals, viewing appointments, map privacy, comparing costs, saved searches, listing a property, and safe renting. Try one of the suggested questions.",
  };
}

export function HelpChatPanel({ initiallyOpen = false }: { initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<HelpMessage[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [open]);

  useEffect(() => {
    if (open && messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, open]);

  function ask(question: string) {
    const trimmed = question.trim().slice(0, 300);
    if (!trimmed) return;
    const answer = answerQuestion(trimmed);
    setMessages((current) => [
      ...current.slice(-38),
      { id: nextId.current++, role: "user", text: trimmed },
      { id: nextId.current++, role: "assistant", ...answer },
    ]);
    setInput("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(input);
  }

  return (
    <div className={`help-chat${open ? " help-chat-open" : ""}`} ref={rootRef}>
        <section id="help-chat-panel" className={styles.panel} role="dialog" aria-modal="false"
          aria-labelledby="help-chat-title" hidden={!open}>
          <header className={styles.header}>
            <div>
              <span className={styles.kicker}>House Rentals guide</span>
              <h2 id="help-chat-title">How can I help?</h2>
            </div>
            <div className={styles.headerActions}>
              {messages.length > 0 && (
                <button type="button" className={styles.reset} onClick={() => setMessages([])}>
                  New chat
                </button>
              )}
              <button type="button" className={styles.close} aria-label="Close help chat"
                onClick={() => {
                  setOpen(false);
                  launcherRef.current?.focus();
                }}>×</button>
            </div>
          </header>
          <div className={styles.messages} role="log" aria-live="polite" aria-relevant="additions"
            ref={messagesRef}>
            {messages.length === 0 ? (
              <div className={styles.welcome}>
                <p>Ask about finding a home, comparing costs, arranging viewings, or renting safely.</p>
                <div className={styles.suggestions}>
                  {QUICK_QUESTIONS.map((question) => (
                    <button type="button" key={question} onClick={() => ask(question)}>{question}</button>
                  ))}
                </div>
              </div>
            ) : messages.map((message) => (
              <div className={`${styles.message} ${message.role === "user" ? styles.user : styles.assistant}`} key={message.id}>
                <p>{message.text}</p>
                {message.href && message.action && (
                  <Link href={message.href}>{message.action} <span aria-hidden="true">→</span></Link>
                )}
              </div>
            ))}
          </div>
          <form className={styles.form} onSubmit={submit}>
            <label className="visually-hidden" htmlFor="help-chat-question">Ask a rental question</label>
            <input id="help-chat-question" ref={inputRef} value={input} maxLength={300}
              onChange={(event) => setInput(event.target.value)} placeholder="Type a question…" />
            <button type="submit" disabled={!input.trim()} aria-label="Send question">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m22 2-7 20-4-9-9-4Z" />
                <path d="M22 2 11 13" />
              </svg>
            </button>
          </form>
          <p className={styles.privacy}>Built-in tips only. Messages are not sent to an AI service or linked to account data.</p>
        </section>
      <button ref={launcherRef} type="button" className="help-chat-launcher"
        aria-label={open ? "Close rental help" : "Open rental help"} aria-expanded={open}
        aria-controls="help-chat-panel" onClick={() => setOpen((currentlyOpen) => !currentlyOpen)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-2 2v-6a7.5 7.5 0 1 1 17-3.5Z" />
          <path d="M8 11h8M8 14h5" />
        </svg>
        <span>Rental help</span>
      </button>
    </div>
  );
}
