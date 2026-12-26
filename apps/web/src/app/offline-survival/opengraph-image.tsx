import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { OgImage } from "@/lib/seo/OgImage";

export const alt =
  "PERMATA Nusantara — Panduan Siaga Offline saat bencana, tanpa koneksi internet";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";

const interRegular = await readFile(
  join(process.cwd(), "src/assets/fonts/seo/Inter-Regular.ttf"),
);
const interSemiBold = await readFile(
  join(process.cwd(), "src/assets/fonts/seo/Inter-SemiBold.ttf"),
);
const jakartaBold = await readFile(
  join(process.cwd(), "src/assets/fonts/seo/PlusJakartaSans-Bold.ttf"),
);
const jakartaExtraBold = await readFile(
  join(process.cwd(), "src/assets/fonts/seo/PlusJakartaSans-ExtraBold.ttf"),
);
const logoBase64 = await readFile(
  join(process.cwd(), "src/app/icon.png"),
  "base64",
);
const logoSrc = `data:image/png;base64,${logoBase64}`;

export default async function Image() {
  return new ImageResponse(
    <OgImage
      title="Panduan Siaga Offline"
      description="Panduan keselamatan fisik dan pertolongan psikologis awal (PFA) saat bencana yang dapat diakses tanpa koneksi internet dan tanpa login."
      logoSrc={logoSrc}
    />,
    {
      ...size,
      fonts: [
        { name: "Inter", data: interRegular, style: "normal" as const, weight: 400 },
        { name: "Inter", data: interSemiBold, style: "normal" as const, weight: 600 },
        { name: "Plus Jakarta Sans", data: jakartaBold, style: "normal" as const, weight: 700 },
        { name: "Plus Jakarta Sans", data: jakartaExtraBold, style: "normal" as const, weight: 800 },
      ],
    },
  );
}
