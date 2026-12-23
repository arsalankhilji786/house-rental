"use client";

import { useEffect } from "react";

function getOrCreateSessionId(): string {
  const key = "bsj_sid";
  try {
    let sid = localStorage.getItem(key);
    if (!sid || sid.length < 8) {
      sid = crypto.randomUUID();
      localStorage.setItem(key, sid);
    }
    return sid;
  } catch {
    return crypto.randomUUID();
  }
}

export function PropertyViewTracker({ propertyId }: { propertyId: string }) {
  useEffect(() => {
    const sid = getOrCreateSessionId();
    fetch(`/api/properties/${propertyId}/view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: sid }),
    }).catch(() => { /* silent fail — analytics must never break the page */ });
  }, [propertyId]);

  return null;
}
