import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { PublicVitals } from "@/components/PublicVitals";
import { CultureProvider } from "@/context/CultureContext";
import { AuthProvider } from "@/context/AuthContext";
import ThemedContent from "@/components/ThemedContent";
import { getSiteUrl } from "@/lib/seo/siteUrl";
import { HOME_DESCRIPTION, SITE_NAME } from "@/lib/seo/routes";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_NAME,
    template: "%s | PERMATA Nusantara",
  },
  description: HOME_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "health",
  keywords: [
    "PERMATA Nusantara",
    "resiliensi bencana",
    "PFA",
    "Psychological First Aid",
    "kesiapsiagaan darurat",
    "pertumbuhan pascatrauma",
  ],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      {
        url: "/icon-light.png",
        type: "image/png",
        sizes: "64x64",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark.png",
        type: "image/png",
        sizes: "64x64",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
  },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1b4332",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const cultureCookie = cookieStore.get("culture")?.value;
  const initialCulture =
    cultureCookie === "kalimantan" ? "kalimantan" : "aceh";

  const hasSessionCookie = cookieStore.has("permata_ba.session_token") ||
    cookieStore.has("__Secure-permata_ba.session_token");

  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`motion-safe:scroll-smooth ${inter.variable} ${plusJakartaSans.variable}`}
      data-culture={initialCulture}
      suppressHydrationWarning
    >
      <body
        className="bg-canvas text-fg antialiased selection:bg-action selection:text-white"
        suppressHydrationWarning
      >
        <CultureProvider initialCulture={initialCulture}>
          <AuthProvider hasSessionCookie={hasSessionCookie}>
            <ThemedContent>{children}</ThemedContent>
          </AuthProvider>
        </CultureProvider>
        {process.env.SEO_DEBUG_VITALS === "true" && <PublicVitals />}
      </body>
    </html>
  );
}
