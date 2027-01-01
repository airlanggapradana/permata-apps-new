# Optimasi SEO PERMATA Nusantara

## Ringkasan

Hanya beranda dan panduan keselamatan offline yang boleh masuk indeks. Pada build produksi lokal keduanya memberi HTTP 200, judul dan deskripsi berbeda, satu H1, satu landmark utama, canonical HTTPS, serta gambar sosial yang valid. Sebanyak 13 halaman lain mengirim `noindex, nofollow` dan alias jurnal mengirim 308 ke halaman yang juga berstatus noindex. Build preview menolak pengindeksan pada semua halaman.

Domain `www.permataku.id` tercatat terverifikasi untuk produksi, tanpa pengalihan, pada proyek Vercel yang terhubung. Pemeriksaan Vercel hanya membaca konfigurasi. Pada audit awal belum ada deployment, perubahan domain, pemasangan token, atau pengajuan indeks.

## Tindak lanjut rilis

Deployment GitHub ee39973 menghasilkan HTTP 500 pada halaman publik karena modul metadata membaca font saat diimpor, sementara font hanya dibutuhkan untuk membuat gambar sosial. Kedua generator kini membaca aset di dalam fungsi Image. Tes regresi memuat metadata tanpa akses ke aset. Periksa kembali status halaman dan gambar pada domain produksi setiap rilis.

Perbaikan 4d4e236 memulihkan HTTP 200 pada kedua halaman dan empat PNG sosial. Pemeriksaan berikutnya mendeteksi 404 pada /_next/image di Vercel Services. Beranda kini menggunakan WebP statis dari gambar asli dengan kualitas 75 dan lebar 750, 1200 serta 1920 piksel untuk Aceh, 750 serta 1024 piksel untuk Kalimantan. Tes HTTP memeriksa setiap varian. Pengukuran Lighthouse di bawah berasal dari build lokal sebelum penyesuaian hosting ini.

## Audit awal dan tindakan

| Prioritas | Temuan awal | Perubahan dan batas verifikasi |
| --- | --- | --- |
| Kritis | Data anak dan kesehatan harus terlindungi sekalipun perayap meminta URL secara langsung. Tidak ditemukan bukti kebocoran dari HTML yang diperiksa. | Uji tanpa sesi memastikan API dasbor, jurnal, skrining, dan paspor menjawab 401. Kontrol sesi, izin dan kepemilikan tetap di server. Pemeriksaan terbatas ini tidak mencakup audit seluruh hak akses organisasi. |
| Tinggi | Layout mengizinkan indeks secara default. Halaman baru bisa mewarisi izin tersebut. | Layout dan helper memakai noindex jika rute tidak terdaftar. Tes mencocokkan seluruh file halaman dengan registri dan membatasi daftar publik ke dua URL. |
| Tinggi | Build awal lokal menunjuk localhost. URL deployment sementara dapat dipakai sebagai canonical. | Resolver origin, metadataBase, canonical, Open Graph, JSON-LD dan sitemap memakai sumber yang sama. Domain preview tidak menjadi fallback. |
| Tinggi | Preview dengan domain khusus bergantung pada perilaku platform. API Express bisa melewati Next. | Header noindex untuk preview, HTML statis dan sumber internal. Next serta Express menangani jalur API masing-masing. Periksa lagi header di tepi jaringan setelah deployment. |
| Tinggi | Pelacakan global berjalan di layar sensitif. Pengunjung anonim juga memicu pembacaan sesi dan persiapan tabel. | Komponen Vercel Analytics global dilepas. Diagnostik lokal opsional hanya menulis nama dan nilai metrik. Tanpa cookie sesi, akses publik awal melewati permintaan autentikasi. Server tetap memvalidasi sesi yang ada lewat Better Auth. |
| Tinggi | Delay splash minimal 2.200 ms, tambahan fade, gambar Aceh besar, impor layar aplikasi secara global dan navigasi manual. | App Router merender children per rute dan memperbarui metadata. Dua halaman publik langsung terlihat. Transisi modul, preferensi gerakan dan tema tetap tersedia. |
| Sedang | Robots memblokir alias sehingga perayap tak bisa membaca kebijakan halaman. Tiga dokumen HTML masih diperlukan PWA, satu halaman pratinjau terbuka. | Alias jurnal 308, tautan internal ke /jurnal. Tiga HTML game tetap tersedia dengan tag dan header noindex karena versi cache lama mengandalkannya. Dokumen preview dihapus. |
| Sedang | Sitemap memakai tanggal build sebagai tanggal suntingan. | Hanya URL registri publik yang dihasilkan. lastModified opsional diisi jika tersedia tanggal editorial yang dapat ditelusuri. priority dan changeFrequency dihapus. |
| Sedang | Panduan PFA dan kesiapan hanya terbuka setelah interaksi. Tautan footer tidak memiliki tujuan dan formulir buletin hanya menyimulasikan pendaftaran. | Ringkasan terlihat sejak HTML awal, navigasi tab mendukung panah, Home dan End. Footer menautkan informasi penggunaan dan panduan nyata. Formulir semu dan klaim jaminan privasi dihapus. |
| Sedang | Pemisahan JavaScript berisiko meninggalkan halaman offline tanpa kode interaktif. Ukuran ikon manifest berbeda dari berkas sebenarnya. | Worker menyimpan chunk, CSS dan font yang dirujuk HTML paket, menambahkan /game-healing, serta mempertahankan parameter gambar responsif. Ikon memakai PNG 192 dan WebP 1024 yang sudah ada. |
| Rendah | Metadata, ikon App Router, generator OG/Twitter, tiga tipe schema dan tes dasar sudah ada. Tes lama terutama memeriksa kode sumber. | Generator tetap dipakai. JSON-LD hanya pada beranda, berisi Organization, WebSite, WebApplication dan deskripsi publik. Tidak ada rating, afiliasi atau kredensial tambahan. Tes HTTP memeriksa keluaran asli. |

### Keputusan teknis

- `robots.txt` mengizinkan perayapan agar pengalihan dan `X-Robots-Tag` terbaca, termasuk pada API. Preview tidak mengiklankan sitemap. Sitemap preview tetap berisi dua URL produksi dan responsnya mendapat noindex. Lindungi lingkungan nonpublik dengan autentikasi deployment. [Panduan noindex Google](https://developers.google.com/search/docs/crawling-indexing/block-indexing) dan [header respons Vercel](https://vercel.com/docs/headers/response-headers).
- Next.js 16.5.1 menggunakan metadata statis. Satu audit antara sempat tidak mendeteksi deskripsi walau HTML dan DOM memuatnya. Streaming metadata dinonaktifkan untuk menempatkan tag di head secara konsisten dan pengujian memeriksa head. [Konfigurasi htmlLimitedBots](https://nextjs.org/docs/app/api-reference/config/next-config-js/htmlLimitedBots).
- Gambar utama memakai srcset, ukuran 100vw, dimensi eksplisit dan prioritas tinggi sesuai budaya. Sprite dan maskot tetap memakai aset lokal asli. WebGL menunggu simulator terlihat, lebar layar memadai dan preferensi gerakan. Phaser sudah diimpor dinamis ketika adegan dijalankan. Navbar, tema, form dan tab tetap interaktif. Layout, metadata, halaman pembungkus dan JSON-LD tetap di server.
- HTML aplikasi tersimpan hanya untuk jalur paket tanpa query. Cache tidak mengambil payload API atau percakapan. Berkas HTML yang diunduh pengguna bisa berisi kartu lokal dan diberi noindex. Pemilik perangkat tetap perlu menjaga salinannya.
- Informasi PFA dan keselamatan merujuk pada [panduan lapangan WHO](https://www.who.int/publications/i/item/9789241548205) dan [antisipasi gempa BMKG](https://www.bmkg.go.id/gempabumi/mitigasi/antisipasi-gempabumi). Tautan bacaan tidak menyiratkan afiliasi atau tinjauan klinis aplikasi.
- Tidak ada hierarki artikel atau breadcrumb yang ditampilkan, sehingga BreadcrumbList belum ditambahkan. Belum ada data kueri Search Console atau riset volume kata kunci. Frasa dipilih dari fitur yang ada.

## Pengukuran sebelum dan sesudah

Lighthouse 13.9.1, Chrome headless dengan profil terisolasi, simulasi seluler bawaan, Next produksi di loopback. Baseline memakai artefak produksi lokal sebelum perubahan. Kolom akhir memakai build hasil implementasi. Satu pengukuran per halaman per tahap, dengan variasi cache dan beban mesin. Angka ini adalah hasil laboratorium.

| Metrik | Beranda awal | Beranda akhir | Panduan awal | Panduan akhir |
| --- | ---: | ---: | ---: | ---: |
| Performa / 100 | 53 | 97 | 96 | 99 |
| SEO / 100 | 100 | 100 | 100 | 100 |
| Aksesibilitas / 100 | 100 | 100 | 100 | 100 |
| LCP | 12,47 dtk | 1,97 dtk | 1,90 dtk | 1,76 dtk |
| FCP | 2,05 dtk | 1,97 dtk | 1,90 dtk | 1,76 dtk |
| TBT | 902 ms | 77 ms | 176,5 ms | 31,5 ms |
| CLS | 0,00019 | 0,00009 | <0,00001 | 0,01286 |
| TTFB lokal median | 16,9 ms | 16,1 ms | 18,8 ms | 17,6 ms |
| JS awal tanpa kompresi | 1.971.250 B | 771.727 B | 1.988.372 B | 726.379 B |
| Jumlah skrip | 31 | 12 | 32 | 12 |

Transfer gambar utama Aceh pada simulasi turun dari 2.585.617 B PNG menjadi 46.608 B WebP. JS dihitung dari ukuran file unik pada tag script dengan src di HTML, termasuk skrip kompatibilitas, tanpa unduhan latar service worker. TTFB adalah median 11 permintaan hangat hingga header diterima. Pergeseran layout pada panduan meningkat sedikit dan masih di bawah 0,1. Periksa pembungkusan tombol dan status paket pada perangkat sempit.

Tidak ada INP lapangan, CrUX atau hasil PageSpeed produksi untuk versi ini. TBT tidak mengukur INP. Pantau persentil ke-75 per jenis perangkat dengan sasaran LCP ≤ 2,5 detik, INP ≤ 200 ms dan CLS ≤ 0,1. [Web Vitals](https://web.dev/articles/vitals).

## Validasi dan cara mengulang

Semua perintah dijalankan dari root monorepo. Next memakai webpack sesuai skrip proyek. Lighthouse dan Playwright Core dipasang di direktori sementara, tanpa perubahan dependensi monorepo.

| Pemeriksaan | Hasil |
| --- | --- |
| `pnpm --filter @permata/web test:seo` | 10 tes lulus tanpa server termasuk regresi impor font |
| Suite SEO dengan `SEO_TEST_URL` | 12 lulus pada produksi lokal dan 12 pada simulasi preview, termasuk 3 tes HTTP per build |
| `pnpm --filter @permata/web test:offline` | 12 lulus, termasuk varian gambar, chunk game dan pengecualian dokumen pribadi |
| `pnpm --filter @permata/web lint` | Lulus. Perbaikan React meliputi kalkulasi grafik, sinkronisasi budaya, kesiapan narasi dan callback roleplay |
| `pnpm --filter @permata/web build` | Lulus, termasuk TypeScript dan pembuatan gambar sosial |
| Web `test:rbac`, `test:origin`, `test:dass`, `test:chat`, `test:tree` | 6 + 10 + 4 + 7 + 3 lulus |
| Web `test:game`, `test:roleplay`, `test:roleplay:integration` | 73 + 13 + 1 lulus |
| `pnpm --filter @permata/api test` | 36 lulus dalam 5 berkas |

Tes integrasi memakai akun sintetis dan PostgreSQL 18 lokal sementara. Migrasi khusus RAG dilewati karena ekstensi pgvector tidak terpasang dan game tidak membutuhkannya. Layanan PostgreSQL pengguna tidak diubah. Uji awal gagal ketika server default tidak berjalan, lalu mengembalikan 401 karena fixture hanya mengambil Set-Cookie pertama yang menghapus sesi lama. Helper tes sekarang meneruskan seluruh cookie bernilai tanpa mengubah konfigurasi Better Auth. Kunci berkas sementara pnpm di Windows sempat mengganggu beberapa perintah. Pengulangan terpisah berhasil.

Pemeriksaan HTTP mencakup halaman publik dan privat, status 308 beserta query, HTML legacy, preview 404, schema JSON-LD, metadata di HTML asli dan empat PNG 1200 × 630. XML produksi juga dibaca dengan parser XML PowerShell. Pengujian Chrome memeriksa navigasi publik tanpa panggilan API sesi, penggantian canonical, fokus keyboard, paket yang dimuat ulang tanpa jaringan dan tiga alias game. Tema Kalimantan, teks hero dan bagian Tentang terlihat di layar 360 px tanpa JavaScript. Navigasi tab dan penyimpanan tetap membutuhkan JavaScript.

Untuk mengulang pengujian HTTP lokal, jalankan di terminal pertama dengan konfigurasi produksi yang sama selama build dan start.

```powershell
pnpm --filter @permata/web build
pnpm --filter @permata/web start -H 127.0.0.1 -p 3461
```

Di terminal kedua gunakan origin SEO yang sama jika mengatur domain sendiri.

```powershell
$env:SEO_TEST_URL = "http://127.0.0.1:3461"
pnpm --filter @permata/web test:seo
```

Untuk preview, hentikan server lalu ulangi build dan start dengan `VERCEL_ENV=preview`, `VERCEL_TARGET_ENV=staging` dan `SEO_SITE_URL=https://www.permataku.id`. Atur `SEO_TEST_PREVIEW=true` di terminal tes. Gunakan terminal bersih saat kembali ke produksi. Suite HTTP hanya menerima host lokal. Gunakan kategori performance, accessibility dan seo pada Lighthouse untuk kedua URL.

## Konfigurasi

| Variabel | Penggunaan |
| --- | --- |
| `SEO_SITE_URL` | Disarankan `https://www.permataku.id` untuk semua deployment proyek ini. Prioritas pertama. Masukkan origin produksi, tanpa kredensial, path, port, query atau fragmen. |
| `VERCEL_PROJECT_PRODUCTION_URL` | Prioritas kedua. Fallback tetap ke domain produksi terverifikasi jika tidak valid. Hanya development lokal tanpa konfigurasi memakai localhost. Fork harus mengatur domain sendiri. |
| `VERCEL_URL`, `VERCEL_BRANCH_URL` | Mengidentifikasi alamat sementara yang harus dihindari. |
| `VERCEL_ENV`, `VERCEL_TARGET_ENV` | Nilai nonproduksi mengaktifkan noindex termasuk saat preview menggunakan domain khusus. |
| `SEO_NOINDEX` | Wajib `true` untuk staging di luar Vercel atau bila sinyal environment tidak tersedia. Biarkan kosong atau `false` di produksi. |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Opsional, hanya isi nilai content dari tag verifikasi. Hanya tampil di beranda non-preview. |
| `SEO_DEBUG_VITALS` | Opsional, `true` mengaktifkan diagnostik di konsol untuk rute publik. Default mati. Tidak mengirim data ke vendor. |

Tidak perlu kunci SEO baru untuk menjalankan aplikasi. Pakai nilai yang konsisten di build dan runtime. Bangun ulang setelah perubahan. Jangan gunakan URL Better Auth untuk menentukan canonical. Matikan integrasi pelacakan tambahan yang mengirim URL lengkap, parameter, identitas atau data sensitif. Tinjau juga kebijakan log infrastruktur dan akses tim secara terpisah.

## Search Console dan pemantauan

1. Pemilik domain menambahkan properti Domain `permataku.id` di [Google Search Console](https://search.google.com/search-console/) dan memasang TXT DNS yang diberikan Google. Untuk properti URL-prefix `https://www.permataku.id/`, tersedia alternatif tag HTML melalui variabel Google. Pertahankan bukti kepemilikan setelah verifikasi. [Panduan verifikasi Google](https://support.google.com/webmasters/answer/9008080).
2. Setelah rilis yang disetujui, cek HTML produksi dan pilih Verify. Di Sitemaps kirim `https://www.permataku.id/sitemap.xml`. Periksa status pemrosesan serta dua URL yang ditemukan.
3. Gunakan URL Inspection untuk beranda dan panduan. Jalankan Test Live URL, periksa akses perayap, HTML dan canonical pilihan Google. Minta indeks hanya jika halaman itu siap. Periksa sampel URL privat tanpa parameter atau data pengguna untuk memastikan pengecualian.
4. Tinjau Pages, Core Web Vitals dan Performance setiap minggu setelah rilis. Selidiki URL publik yang dikecualikan atau canonical yang berbeda. Pantau impresi, klik dan CTR secara agregat. Hindari mencatat kueri atau peristiwa yang mengidentifikasi anak.
5. Jika memakai [Bing Webmaster Tools](https://www.bing.com/webmasters/), tambahkan situs, gunakan nilai msvalidate.01 atau verifikasi DNS, lalu kirim sitemap produksi yang sama.

## Persetujuan dan verifikasi tersisa

- Pemilik perlu mengonfirmasi nama pengelola, kontak publik, mekanisme persetujuan wali, retensi, penghapusan, kebijakan privasi dan syarat penggunaan resmi. Footer saat ini menyediakan panduan penggunaan praktis. Belum ada dokumen hukum yang disahkan dalam materi proyek.
- Mintakan peninjauan konten keselamatan, angka statistik, nomor dan cakupan layanan darurat, PFA dan skrining kepada penanggung jawab yang kompeten. Cantumkan tanggal tinjauan setelah ada catatan nyata.
- Setelah ada versi publik yang disetujui, periksa URL di [Schema Markup Validator](https://validator.schema.org/) dan [Rich Results Test](https://search.google.com/test/rich-results). Tes lokal memeriksa struktur, bukan kelayakan hasil kaya Google. Belum ada pengiriman ke layanan tersebut.
- Pertimbangkan `/tentang` setelah identitas dan kontak terverifikasi. Prioritaskan `/edukasi/psychological-first-aid` atau `/edukasi/kesiapsiagaan-bencana` jika data kueri dan materi orisinal cukup. Evaluasi `/edukasi/resiliensi-anak` dengan peninjau ahli sebelum menerbitkan. Buat indeks `/edukasi` setelah tersedia beberapa artikel. Seluruh usulan perlu persetujuan pemilik dan belum dibuat atau diindeks.

## Daftar periksa rilis

- [ ] Pastikan domain dan pengalihan apex menuju host utama, konfigurasi preview, proteksi akses staging, serta env build dan runtime sesuai.
- [ ] Jalankan kembali lint, build, suite SEO, offline dan integrasi pada revisi rilis. Tinjau diff dan pastikan tidak ada kredensial.
- [ ] Uji di preview Vercel nyata termasuk domain khusus, header API kedua service, kedua budaya, pembaca layar, gerakan terbatas, instalasi PWA, pembaruan dari cache versi lama dan penggunaan offline di perangkat fisik.
- [ ] Verifikasi perilaku sesi, keluar akun dan pergantian pengguna di perangkat bersama. Periksa kebijakan privasi dan materi keselamatan bersama pengelola.
- [ ] Setelah persetujuan rilis, periksa HTTP 200 publik, ketiadaan noindex di domain produksi, 308 alias, noindex privat, 401 anonim, manifest, sitemap, gambar sosial dan validasi schema.
- [ ] Lakukan verifikasi kepemilikan dan pengiriman sitemap, lalu ukur kembali dengan PageSpeed Insights dan laporan lapangan saat data cukup. Jika navigasi atau penyimpanan offline rusak, kembalikan deployment sebelumnya dan uji pembaruan worker.

## Berkas yang berubah

### Diubah

- `.env.example`
- `README.md`
- `apps/api/src/app.ts`
- `apps/web/.env.example`
- `apps/web/next.config.ts`
- `apps/web/public/Breathing.html`
- `apps/web/public/PickAndDrop.html`
- `apps/web/public/SiagaMinang.html`
- `apps/web/public/manifest.webmanifest`
- `apps/web/public/sw.js`
- `apps/web/src/app/globals.css`
- `apps/web/src/app/layout.tsx`
- `apps/web/src/app/offline-survival/opengraph-image.tsx`
- `apps/web/src/app/opengraph-image.tsx`
- `apps/web/src/app/page.tsx`
- `apps/web/src/app/robots.ts`
- `apps/web/src/app/sitemap.ts`
- `apps/web/src/components/Navbar.tsx`
- `apps/web/src/components/OfflineRuntime.tsx`
- `apps/web/src/components/PageMotion.tsx`
- `apps/web/src/components/PageTransitionOverlay.tsx`
- `apps/web/src/components/ThemedContent.tsx`
- `apps/web/src/components/games/BagGuideDialog.tsx`
- `apps/web/src/components/pages/AiCompanion.tsx`
- `apps/web/src/components/pages/Dashboard.tsx`
- `apps/web/src/components/pages/GameHealing.tsx`
- `apps/web/src/components/pages/LandingPage.tsx`
- `apps/web/src/components/pages/OfflineSurvival.tsx`
- `apps/web/src/components/pages/RoleplayPsy.tsx`
- `apps/web/src/components/pages/TeleScreening.tsx`
- `apps/web/src/context/AuthContext.tsx`
- `apps/web/src/context/CultureContext.tsx`
- `apps/web/src/lib/auth.ts`
- `apps/web/src/lib/offlineCache.ts`
- `apps/web/src/lib/seo/JsonLd.tsx`
- `apps/web/src/lib/seo/routes.ts`
- `apps/web/src/lib/seo/siteUrl.ts`
- `apps/web/tests/breathing.test.mjs`
- `apps/web/tests/emergency-bag.test.mjs`
- `apps/web/tests/offline-cache.test.mjs`
- `apps/web/tests/roleplay-live.test.mjs`
- `apps/web/tests/seo.test.mjs`
- `apps/web/tests/siaga-minang.test.mjs`
- `apps/web/tests/sigap-bencana.test.mjs`
- `turbo.json`

### Ditambahkan

- `apps/web/src/assets/localization/Aceh/hero-750.webp`
- `apps/web/src/assets/localization/Aceh/hero-1200.webp`
- `apps/web/src/assets/localization/Aceh/hero-1920.webp`
- `apps/web/src/assets/localization/Kalimantan/hero-750.webp`
- `apps/web/src/assets/localization/Kalimantan/hero-1024.webp`

- `apps/web/src/components/PublicVitals.tsx`
- `apps/web/src/lib/registerSurvivalWorker.ts`
- `apps/web/tests/response-cookies.mjs`
- `docs/SEO_OPTIMIZATION_REPORT.md`

### Dihapus

- `apps/web/public/preview-landing.html`
