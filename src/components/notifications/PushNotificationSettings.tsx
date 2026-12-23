"use client";

import { useEffect, useState } from "react";
import { ApiClientError, api } from "@/lib/api-client";
import { ErrorNote } from "../ui";

type PushSubscriptionResponse = {
  publicKey: string | null;
};

function toApplicationServerKey(value: string) {
  const padded = value + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function serializeSubscription(subscription: PushSubscription) {
  const serialized = subscription.toJSON();
  const p256dh = serialized.keys?.p256dh;
  const auth = serialized.keys?.auth;
  if (!subscription.endpoint || !p256dh || !auth) {
    throw new Error("This browser returned an incomplete push subscription.");
  }
  return { endpoint: subscription.endpoint, keys: { p256dh, auth } };
}

function getErrorMessage(error: unknown) {
  return error instanceof ApiClientError
    ? error.message
    : error instanceof Error
      ? error.message
      : "Could not update push notifications. Try again.";
}

export function PushNotificationSettings() {
  const [supported, setSupported] = useState(false);
  const [ready, setReady] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function initialize() {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        setReady(true);
        return;
      }

      setSupported(true);
      try {
        const [config, registration] = await Promise.all([
          api<PushSubscriptionResponse>("/api/push-subscriptions"),
          navigator.serviceWorker.register("/sw.js", { scope: "/" }),
        ]);
        const existing = await registration.pushManager.getSubscription();
        if (!active) return;
        setPublicKey(config.publicKey);
        setSubscription(existing);
        if (existing) {
          await api("/api/push-subscriptions", "POST", serializeSubscription(existing));
        }
      } catch (reason) {
        if (active) setError(getErrorMessage(reason));
      } finally {
        if (active) setReady(true);
      }
    }

    void initialize();
    return () => { active = false; };
  }, []);

  async function enable() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!publicKey) throw new Error("Push notifications are not configured on this website yet.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error(
          permission === "denied"
            ? "Notifications are blocked in your browser settings."
            : "Allow notifications in your browser to enable push alerts.",
        );
      }

      const registration = await navigator.serviceWorker.ready;
      const next = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: toApplicationServerKey(publicKey),
      });
      await api("/api/push-subscriptions", "POST", serializeSubscription(next));
      setSubscription(next);
      setNotice("Push alerts are enabled on this device.");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    if (!subscription) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api("/api/push-subscriptions", "DELETE", { endpoint: subscription.endpoint });
      await subscription.unsubscribe();
      setSubscription(null);
      setNotice("Push alerts are disabled on this device.");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card stack" aria-labelledby="push-settings-heading" style={{ minHeight: "9.5rem" }}>
      <div>
        <h2 id="push-settings-heading">Push notifications</h2>
        <p className="muted">Get alerts for new messages and viewing updates on this device.</p>
      </div>
      {!ready ? (
        <p className="muted" role="status">Checking notification support…</p>
      ) : !supported ? (
        <p className="note">This browser does not support web push notifications.</p>
      ) : subscription ? (
        <>
          <p className="note note-good" role="status">Push alerts are enabled on this device.</p>
          <button type="button" className="button button-secondary" disabled={busy} onClick={() => void disable()}>
            {busy ? "Updating…" : "Turn off on this device"}
          </button>
        </>
      ) : (
        <>
          {!publicKey && <p className="note">Push notifications are not configured on this website yet.</p>}
          {Notification.permission === "denied" && (
            <p className="note">Notifications are blocked in your browser settings. Allow them for this site to continue.</p>
          )}
          <button
            type="button"
            className="button button-secondary"
            disabled={busy || !publicKey || Notification.permission === "denied"}
            onClick={() => void enable()}
          >
            {busy ? "Enabling…" : "Enable push alerts"}
          </button>
        </>
      )}
      {notice && <p className="note note-good" role="status">{notice}</p>}
      <ErrorNote message={error} />
    </section>
  );
}
