"use client";

import { useReportWebVitals } from "next/web-vitals";

const report: Parameters<typeof useReportWebVitals>[0] = ({ name, value }) => {
  if (location.pathname === "/" || location.pathname === "/offline-survival") {
    // Never log entries, DOM targets, identifiers, URLs or query strings.
    console.info("[PERMATA]", name, value);
  }
};

export function PublicVitals() {
  useReportWebVitals(report);
  return null;
}
