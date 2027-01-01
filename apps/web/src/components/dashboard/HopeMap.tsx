"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import DashboardChat from "./DashboardChat";

// Centres of the landmarks in the original illustration, in trail order.
const stops = [
  { x: 115, y: 623, name: "Siaga Offline", href: "/offline-survival" },
  { x: 218, y: 468, name: "Safety Passport", href: "/safety-passport" },
  { x: 241, y: 313, name: "Tele-Screening", href: "/tele-screening" },
  { x: 426, y: 526, name: "Sahabat AI", href: "/ai-companion" },
  { x: 541, y: 390, name: "Jurnal Hikmah", href: "/jurnal" },
  { x: 675, y: 535, name: "Napas Tenang", href: "/game-breath" },
  { x: 841, y: 334, name: "Roleplay Psikoedukasi", href: "/roleplay" },
  { x: 930, y: 554, name: "Sigap Bencana", href: "/game-quake" },
  { x: 1095, y: 425, name: "Tas Siaga Bencana", href: "/game-healing" },
  { x: 1234, y: 594, name: "Siaga Minang", href: "/game-siagaminang" },
  { x: 1379, y: 424, name: "Adventure Budaya", href: "/game-adventure" },
  { x: 1547, y: 242, name: "Pohon Harapan", href: "#pohon-harapan" },
];

export default function HopeMap() {
  const { canAccessRoute } = useAuth();
  const accessibleStops = stops.filter(
    ({ href }) => href.startsWith("#") || canAccessRoute(href),
  );
  return (
    <section
      aria-label="Peta interaktif Pohon Harapan"
      className="relative overflow-hidden rounded-[24px] border border-[#BDC9C6] bg-white shadow-sm"
    >
      <div className="relative">
        <Image
          src="/images/pohon-harapan-map.webp"
          alt="Jalur berkelok melewati pos aktivitas dan rumah adat menuju Pohon Harapan"
          width={1672}
          height={941}
          className="block h-auto w-full"
          unoptimized
          loading="eager"
          fetchPriority="high"
          draggable={false}
        />
        {accessibleStops.map(({ x, y, name, href }) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            aria-label={name}
            style={{ left: `${(x / 1672) * 100}%`, top: `${(y / 941) * 100}%` }}
            className="group absolute grid h-[16%] w-[10%] min-h-7 min-w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full hover:bg-white/15 hover:ring-2 hover:ring-white/85 focus-visible:ring-4 focus-visible:ring-white focus-visible:outline-[#005C55]"
          >
            <span
              className={`pointer-events-none absolute bottom-full mb-1 hidden whitespace-nowrap rounded-full bg-[#005C55] px-3 py-1.5 text-xs font-semibold text-white shadow-md group-hover:block group-focus-visible:block ${x < 250 ? "left-0" : x > 1350 ? "right-0" : ""}`}
            >
              {name}
            </span>
          </Link>
        ))}
      </div>
      {canAccessRoute("/ai-companion") && <DashboardChat />}
      <details className="border-t border-[#BDC9C6] text-sm md:hidden">
        <summary className="cursor-pointer px-4 py-3 font-semibold text-[#005C55]">
          Daftar pos di peta
        </summary>
        <div className="grid grid-cols-2 gap-1 px-3 pb-3">
          {accessibleStops.map(({ name, href }) => (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className="flex min-h-11 items-center rounded-xl bg-[#F1F4F3] px-3 py-2 text-xs font-medium"
            >
              {name}
            </Link>
          ))}
        </div>
      </details>
    </section>
  );
}
