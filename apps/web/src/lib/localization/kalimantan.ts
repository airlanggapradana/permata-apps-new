import kalimantanBackground from "@/assets/localization/Kalimantan/background.jpg";
import kalimantanPilin from "@/assets/localization/Kalimantan/kalimantan-dayak-pilin-tile.svg";
import kalimantanManik from "@/assets/localization/Kalimantan/kalimantan-dayak-manik-border.svg";
import offlineIllustration from "@/assets/localization/Kalimantan/OfflineSurvival.png";
import passportIllustration from "@/assets/localization/Kalimantan/SafetyPassport.png";
import jurnalIllustration from "@/assets/localization/Kalimantan/JurnalHikmah.png";
import screeningIllustration from "@/assets/localization/Kalimantan/ScreeningTriase.png";
import companionIllustration from "@/assets/localization/Kalimantan/SahabatAi.png";
import moodFoodIllustration from "@/assets/localization/Kalimantan/MoodFood.png";
import type { CultureConfig } from "./types";

export const kalimantanCulture: CultureConfig = {
  id: "kalimantan",
  label: "Kalimantan",
  themeColor: "#852218",
  hero: {
    src: kalimantanBackground.src,
    alt: "Hutan hujan tropis Kalimantan berkabut dan asri",
    label: "Kalimantan",
  },
  ornaments: {
    tile: kalimantanPilin.src,
    tileSize: "96px 96px",
    tilePos: "center",
    tileHole: "6px 10px",
    tileBoost: 1.5,
    pill: kalimantanManik.src,
    pillSize: "auto 100%",
    pillRepeat: "repeat-x",
  },
  illustrations: {
    offline: offlineIllustration.src,
    passport: passportIllustration.src,
    jurnal: jurnalIllustration.src,
    screening: screeningIllustration.src,
    companion: companionIllustration.src,
    moodFood: moodFoodIllustration.src,
  },
  copy: {
    philosophy:
      "Saling menolong dan bahu-membahu dalam ketangguhan. (Filosofi Handep & Huma Betang Kalimantan)",
    communityTitle: "Handep",
    greetings: [
      "Adil Ka' Talino!", // Adil terhadap sesama manusia! (Sapaan khas Dayak)
      "Tabe, pahari!", // Permisi/salam hormat, saudara!
      "Kabar bahalap?", // Apa kabar baik?
      "Handep, itah sama-sama kuat.", // Gotong royong, kita sama-sama kuat.
      "Ela mikeh, itah ije.", // Jangan takut, kita satu (bersatu).
    ],
    features: {
      offlineSurvival: {
        title: "Panduan Siaga Offline",
        subtitle: "Langkah darurat yang tetap bisa diakses saat sinyal terputus.",
        actionLabel: "Buka Panduan",
      },
      safetyPassport: {
        title: "Paspor Keselamatan",
        subtitle: "Catatan kontak darurat, kebutuhan khusus, dan rencana keluarga.",
        actionLabel: "Lihat Paspor",
      },
      journal: {
        title: "Jurnal Hikmah",
        subtitle: "Ruang tenang untuk menulis perasaan dan syukur harian.",
        actionLabel: "Tulis Jurnal",
      },
      screening: {
        title: "Skrining & Triase",
        subtitle: "Kenali kondisi emosionalmu dengan langkah yang lembut.",
        actionLabel: "Mulai Skrining",
      },
      companion: {
        title: "Sahabat AI",
        subtitle: "Teman bicara yang mendengarkan dengan penuh kasih.",
        actionLabel: "Mulai Bicara",
      },
      moodFood: {
        title: "Mood & Nutrisi",
        subtitle: "Pahami hubungan asupan harian dan ketenangan hati.",
        actionLabel: "Cek Nutrisi",
      },
      roleplay: {
        title: "Simulasi PFA",
        subtitle: "Latihan mendampingi sesama dengan semangat Handep.",
        actionLabel: "Mulai Latihan",
      },
    },
  },
};

