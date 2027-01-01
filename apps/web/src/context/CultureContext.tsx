"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import {
  getCultureConfig,
  isCultureId,
  type CultureConfig,
  type CultureId,
} from "@/lib/localization";

type Culture = CultureId;

interface CultureContextType {
  culture: Culture;
  config: CultureConfig;
  setCulture: (c: Culture) => void;
}

const CultureContext = createContext<CultureContextType>({
  culture: "aceh",
  config: getCultureConfig("aceh"),
  setCulture: () => {},
});

function syncThemeColorMeta(culture: Culture) {
  if (typeof document === "undefined") return;
  const color = getCultureConfig(culture).themeColor;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = color;
}

export function CultureProvider({
  children,
  initialCulture = "aceh",
}: {
  children: React.ReactNode;
  initialCulture?: Culture;
}) {
  const [culture, setCultureState] = useState<Culture>(initialCulture);

  useEffect(() => {
    // Cached offline HTML may predate the latest culture cookie.
    const stored = document.cookie
      .split("; ")
      .find((row) => row.startsWith("culture="))
      ?.split("=")[1];
    const resolved: Culture = isCultureId(stored) ? stored : "aceh";
    if (resolved !== initialCulture) queueMicrotask(() => setCultureState(resolved));
    document.documentElement.dataset.culture = resolved;
    syncThemeColorMeta(resolved);
  }, [initialCulture]);

  const setCulture = (next: Culture) => {
    document.documentElement.dataset.culture = next;
    document.cookie = `culture=${next}; path=/; max-age=31536000; samesite=lax`;
    syncThemeColorMeta(next);
    setCultureState(next);
  };

  const config = getCultureConfig(culture);

  return (
    <CultureContext.Provider value={{ culture, config, setCulture }}>
      {children}
    </CultureContext.Provider>
  );
}

export function useCulture() {
  return useContext(CultureContext);
}

export { CultureContext };

