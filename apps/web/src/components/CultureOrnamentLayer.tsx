"use client";

import React from "react";
import { useCulture } from "@/context/CultureContext";

interface CultureOrnamentLayerProps {
  variant?: "pill" | "tile";
  className?: string;
}

/**
 * Lapisan corak budaya transparan untuk tombol atau kartu.
 * Parent elemen sebaiknya memiliki class `relative overflow-hidden`.
 */
export function CultureOrnamentLayer({
  variant = "pill",
  className = "opacity-20 bg-white",
}: CultureOrnamentLayerProps) {
  const { config } = useCulture();
  const orn = config.ornaments;

  const usePill = variant === "pill" && Boolean(orn.pill);
  const src = usePill ? orn.pill! : orn.tile;
  const size = usePill ? orn.pillSize : (orn.tileSize ?? "160px 160px");
  const repeat = usePill ? (orn.pillRepeat ?? "repeat-x") : "repeat";

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${className}`}
      style={{
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskSize: size,
        WebkitMaskSize: size,
        maskRepeat: repeat,
        WebkitMaskRepeat: repeat,
        maskPosition: "center",
        WebkitMaskPosition: "center",
      }}
    />
  );
}

