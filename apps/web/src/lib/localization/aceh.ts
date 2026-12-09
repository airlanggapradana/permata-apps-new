import acehBackground from "@/assets/localization/Aceh/background.png";
import acehTile from "@/assets/localization/Aceh/aceh-bungong-jeumpa-tile.svg";
import offlineIllustration from "@/assets/localization/Aceh/OfflineSurvival.png";
import passportIllustration from "@/assets/localization/Aceh/SafetyPassport.png";
import jurnalIllustration from "@/assets/localization/Aceh/JurnalHikmah.png";
import screeningIllustration from "@/assets/localization/Aceh/ScreeningTriase.png";
import companionIllustration from "@/assets/localization/Aceh/SahabatAi.png";
import moodFoodIllustration from "@/assets/localization/Aceh/MoodFood.png";
import type { CultureConfig } from "./types";

export const acehCulture: CultureConfig = {
  id: "aceh",
  label: "Aceh",
  themeColor: "#1b4332",
  hero: {
    src: acehBackground.src,
    alt: "Anak-anak Aceh merangkul di zona rekonstruksi pascabencana",
    label: "Aceh",
  },
  ornaments: {
    tile: acehTile.src,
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
      "Katakanlah apa adanya, perbuatlah kebaikan. (Filosofi Kejujuran & Meuseuraya Aceh)",
    communityTitle: "Saweu Syedara",
    greetings: [
      "Saleum, Syedara!", // Salam, Saudara!
      "Peu haba?", // Apa kabar?
      "Meuseuraya, tanyoe saban-saban.", // Mari bergotong royong, kita bersama-sama.
      "Saba, tanyoe beu kuat.", // Sabar, kita harus kuat.
      "Tanyoe meusapat, beu teunang.", // Kita bersama, tetap tenang ya.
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
        subtitle: "Latihan mendampingi sesama dengan prinsip Meuseuraya.",
        actionLabel: "Mulai Latihan",
      },
    },
  },
};

