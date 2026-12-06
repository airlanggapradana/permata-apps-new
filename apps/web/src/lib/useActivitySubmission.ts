"use client";

import { useRef } from "react";

export function useActivitySubmission() {
  const active = useRef<{ body: string; requestId: string } | null>(null);
  const busy = useRef(false);

  return {
    begin(payload: object) {
      if (busy.current) return null;

      const body = JSON.stringify(payload);
      if (active.current?.body !== body) {
        active.current = { body, requestId: crypto.randomUUID() };
      }

      busy.current = true;
      return {
        body,
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": active.current.requestId,
        },
      };
    },
    finish(saved = false) {
      busy.current = false;
      if (saved) active.current = null;
    },
  };
}
