"use client";

import React from "react";

export const PageReadyContext = React.createContext(true);

const BRAND_LETTERS = "PERMATA".split("");

/** The parent remounts this curtain only when changing application modules. */
export default function PageTransitionOverlay({ exiting }: { exiting: boolean }) {
  return (
    <div
      className={`motion-reduce:hidden fixed inset-0 z-[100] flex flex-col items-center justify-center bg-brand-950 transition-opacity duration-700 ease-out ${
        exiting ? "pointer-events-none" : "pointer-events-auto"
      }`}
      aria-hidden={exiting}
      role="status"
      aria-label="Memuat PERMATA Nusantara"
      style={{ opacity: exiting ? 0 : 1 }}
    >
      <div className="flex flex-col items-center justify-center">
        <div className="pm-logo-in relative">
          <span
            className="pm-ring absolute inset-0 rounded-full border border-white/40"
            aria-hidden="true"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/permata-logo.webp"
            alt=""
            width={128}
            height={128}
            className="relative w-28 h-28 sm:w-32 sm:h-32 brightness-0 invert object-contain drop-shadow-[0_2px_12px_rgba(255,255,255,0.2)]"
          />
        </div>

        <p
          aria-hidden="true"
          className="mt-7 flex pl-[0.35em] text-2xl sm:text-3xl font-semibold text-white tracking-[0.35em]"
          style={{
            opacity: exiting ? 0 : 1,
            transform: exiting ? "translateY(12px)" : "none",
            transition: "opacity 400ms ease, transform 400ms ease",
          }}
        >
          {BRAND_LETTERS.map((ch, i) => (
            <span
              key={i}
              className="pm-letter"
              style={
                {
                  "--d": `${220 + i * 55}ms`,
                } as React.CSSProperties
              }
            >
              {ch}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
