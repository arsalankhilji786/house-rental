"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiClientError } from "@/lib/api-client";

/** Runs a request, tracks busy/error state and refreshes server data afterwards. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  async function run<T>(task: () => Promise<T>, then?: (result: T) => void): Promise<boolean> {
    setBusy(true);
    setError("");
    setFields({});
    try {
      const result = await task();
      then?.(result);
      router.refresh();
      return true;
    } catch (e) {
      const known = e instanceof ApiClientError;
      setError(known ? e.message : "Something went wrong. Try again.");
      setFields(known ? e.fields : {});
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { run, busy, error, fields, router };
}
