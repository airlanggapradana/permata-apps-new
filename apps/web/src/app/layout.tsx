import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { CultureProvider } from "@/context/CultureContext";
import { AuthProvider } from "@/context/AuthContext";
import ThemedContent from "@/components/ThemedContent";
import { getSiteUrl } from "@/lib/seo/siteUrl";
import { HOME_DESCRIPTION, SITE_NAME } from "@/lib/seo/routes";
import { JsonLd } from "@/lib/seo/JsonLd";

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
    default:
      "PERMATA Nusantara | Ekosistem Resiliensi & PFA Ramah Anak Pascabencana",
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
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: siteUrl,
    siteName: SITE_NAME,
    title:
      "PERMATA Nusantara | Ekosistem Resiliensi & PFA Ramah Anak Pascabencana",
    description: HOME_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title:
      "PERMATA Nusantara | Ekosistem Resiliensi & PFA Ramah Anak Pascabencana",
    description: HOME_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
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

  return (
    <html
      lang="id"
      className={`scroll-smooth ${inter.variable} ${plusJakartaSans.variable}`}
      data-culture={initialCulture}
      suppressHydrationWarning
    >
      <body
        className="bg-canvas text-fg antialiased selection:bg-action selection:text-white"
        suppressHydrationWarning
      >
        <CultureProvider initialCulture={initialCulture}>
          <AuthProvider>
            <ThemedContent>{children}</ThemedContent>
          </AuthProvider>
        </CultureProvider>
        <JsonLd siteUrl={siteUrl} />
        <Analytics />
      </body>
    </html>
  );
}
