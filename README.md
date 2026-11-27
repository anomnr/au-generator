# AU Generator

Generator screenshot **fiksi** untuk konten AU (*alternate universe*) di Twitter/X.
Tulis naskah dalam format teks sederhana, lalu aplikasi merender setiap bagian menjadi
"screenshot" HP — chat, tweet, DM Instagram, notifikasi lock screen, telepon, story,
catatan, pencarian, dan kartu narasi — yang bisa diunduh sekaligus sebagai PNG dalam satu file `.zip`.

Semua berjalan di browser, tanpa backend. Naskah, karakter, gambar, dan pengaturan
tersimpan otomatis di `localStorage` browser kamu.

> Tampilan terinspirasi aplikasi aslinya, tetapi semua ikon dan logo dibuat generik
> (lucide-react). Gunakan untuk karya fiksi, dan sebaiknya tetap beri penanda fiksi
> (fitur watermark aktif secara default: "AU • fiksi").

---

## Daftar isi

- [Instalasi & menjalankan](#instalasi--menjalankan)
- [Homepage](#homepage)
- [Template siap pakai](#template-siap-pakai)
  - [Menambah template baru](#menambah-template-baru)
- [Cara pakai singkat](#cara-pakai-singkat)
- [Format naskah](#format-naskah)
  - [Aturan umum](#aturan-umum)
  - [1. Chat](#1-chat)
  - [2. Tweet & thread](#2-tweet--thread)
  - [3. DM Instagram](#3-dm-instagram)
  - [4. Notifikasi lock screen](#4-notifikasi-lock-screen)
  - [5. Telepon & riwayat telepon](#5-telepon--riwayat-telepon)
  - [6. Ekstra: story, catatan, narasi, pencarian](#6-ekstra-story-catatan-narasi-pencarian)
- [Karakter & gambar](#karakter--gambar)
- [Ekspor](#ekspor)
- [Deploy gratis](#deploy-gratis)
- [Struktur kode](#struktur-kode)

---

## Instalasi & menjalankan

Butuh [Node.js](https://nodejs.org) versi 20 ke atas.

```bash
npm install      # pasang dependensi
npm run dev      # jalankan di http://localhost:5173
```

Opsional: salin `.env.example` menjadi `.env` untuk mengatur alamat situs (dipakai gambar preview link,
lihat [Gambar preview link](#gambar-preview-link-open-graph)). Tanpa file ini aplikasi tetap berjalan normal.

Perintah lain:

```bash
npm test         # unit test parser, template, dan cheat sheet (Vitest)
npm run build    # build produksi ke folder dist/
npm run preview  # coba hasil build secara lokal
```

## Homepage

Aplikasi sekarang dibuka di **homepage**, lalu tombol **Mulai Bikin** membawa ke editor.
Routing memakai `HashRouter`, jadi aman di-deploy ke Vercel/Netlify tanpa aturan rewrite:

| Alamat | Halaman |
| --- | --- |
| `#/` | Homepage |
| `#/editor` | Editor |
| `#/editor?template=<id>` | Editor dengan naskah template tertentu (lihat daftar di bawah) |

Logo **AU** di toolbar editor membawa kembali ke homepage.

Isi homepage (berurutan):
- **Hero** dengan **demo hidup**: naskah mengetik sendiri, dan layar chat di sampingnya ikut bertambah.
  Yang tampil di sana adalah parser dan komponen layar asli, bukan gambar statis.
- **Lanjutkan AU terakhir kamu**: hanya muncul kalau sudah ada naskah tersimpan. Isinya judul (komentar
  pertama naskah), jumlah layar, dan kapan terakhir diedit.
- **Bisa bikin apa aja**: strip thumbnail semua jenis layar (render asli dari contoh naskah).
- **Fitur**, **Cara Pakai**, **Cheat sheet** format naskah (dengan tombol salin), **Template**, **FAQ**, dan CTA penutup.

Tema terang/gelap di homepage memakai setting yang sama dengan editor (tersimpan di `localStorage`).
Animasi otomatis dimatikan kalau perangkat memakai *reduce motion*.

Data cheat sheet ada di [`src/docs/syntax.ts`](src/docs/syntax.ts). Test memastikan setiap contohnya
bisa di-parse tanpa peringatan, jadi cheat sheet selalu cocok dengan parser.

## Template siap pakai

Klik kartu template di homepage, atau buka langsung `#/editor?template=<id>`.
Semua karakter dan ceritanya fiksi.

| id | Judul | Isi |
| --- | --- | --- |
| `contoh` | Contoh Lengkap | Misteri indomie kosan — memakai **semua** jenis layar |
| `drama-grup` | Drama Grup Chat | Patungan kado yang berubah jadi perang dingin satu grup |
| `salah-kirim` | Salah Kirim Chat | Curhat ke sahabat malah kekirim ke gebetan |
| `thread-curhat` | Thread Curhat di X | Thread "kosan horor" yang viral + balasan + DM |
| `dm-gebetan` | DM Gebetan di IG | Bales story gebetan, catatan, DM, notifikasi |
| `telepon-malam` | Telepon Tengah Malam | Notif + panggilan tak terjawab + riwayat + chat (tema gelap) |

**Naskah kamu tidak akan ditimpa diam-diam.** Kalau editor sudah berisi naskah buatanmu sendiri lalu
kamu membuka template, muncul dialog dengan pilihan **Ganti**, **Simpan naskah lama dulu (download .txt)**,
atau **Batal**. Kalau isi editor masih kosong atau sama persis dengan salah satu template, template langsung dimuat.

### Menambah template baru

1. Buat file baru di `src/templates/`, misalnya `src/templates/putus-cinta.ts`:

   ```ts
   import type { Template } from './types'

   const template: Template = {
     id: 'putus-cinta', // huruf kecil, angka, dan tanda minus (dipakai di URL)
     title: 'Putus Cinta',
     description: 'Satu kalimat singkat yang muncul di kartu template.',
     script: `// ===== AU: "Judul AU" =====

   [chat: Dimas | personal | 22:00 | online]
   Dimas: kita perlu ngomong
   > Aku: ngomong apa?
   `,
   }

   export default template
   ```

2. Daftarkan di `src/templates/index.ts`: import file tadi, lalu tambahkan ke array `TEMPLATES`
   (urutan array = urutan kartu di homepage).
3. Jalankan `npm test`. Template yang naskahnya menghasilkan peringatan akan membuat test gagal,
   lengkap dengan nomor baris dan pesannya.

## Cara pakai singkat

1. Di homepage, klik **Mulai Bikin** (atau pilih salah satu template).
   Di editor, tombol **Contoh Naskah** memuat contoh yang memakai semua jenis layar.
2. Edit naskah di panel kiri. Preview di kanan langsung berubah.
   Di HP, pindah antara tab **Naskah** dan **Preview**.
3. Buka **Karakter** untuk mengatur foto profil, username, warna nama, dan centang verified.
4. Buka **Gambar** untuk meng-upload foto yang dipanggil di naskah (`[img: nama.jpg]`).
5. Klik **Download Semua (.zip)**, atau tombol **PNG** di atas tiap layar.

Toolbar juga berisi pilihan tema **terang/gelap**, **ukuran ekspor** (1x / 2x / 3x),
**Frame** HP, dan pengaturan **Watermark** (teks, posisi, on/off).

Mengeklik sebuah layar di preview akan melompat ke barisnya di naskah, dan memindahkan
kursor di naskah akan menyorot layarnya di preview. Tombol **Download layar ini**
mengunduh layar yang sedang disorot.

---

## Format naskah

### Aturan umum

- Setiap layar diawali tag **`[jenis: ...]`**. Semua baris setelahnya, sampai tag berikutnya, adalah isi layar itu.
- Opsi di dalam tag dipisah dengan `|`.
- **Baris kosong diabaikan.**
- Baris yang diawali **`//`** adalah komentar dan tidak dirender.
- Baris yang formatnya salah tidak membuat aplikasi crash: barisnya ditandai ⚠ di editor,
  dan daftar peringatan (nomor baris + penjelasan) muncul di bawah editor. Klik peringatan untuk lompat ke barisnya.

**Opsi yang berlaku di semua tag:**

| Opsi | Arti |
| --- | --- |
| `dark` / `gelap` | paksa layar ini pakai tema gelap |
| `light` / `terang` | paksa layar ini pakai tema terang |
| `jam 21:30` | atur jam di status bar |

Jam status bar mengikuti jam layar. Kalau sebuah layar tidak menyebut jam, jamnya diteruskan
dari layar sebelumnya (default awal `09:41`).

**Gambar** (`[img: ...]`, wallpaper, story) bisa berupa:
- nama file yang sudah di-upload di panel **Gambar**, misalnya `dapur.jpg`
- URL `https://...` (gambar diambil dan disimpan sementara agar ikut terekspor)
- kalau tidak ditemukan, akan tampil kotak placeholder bertuliskan nama filenya.

---

### 1. Chat

Gaya aplikasi chat hijau.

```text
[chat: Grup Kosan | grup | 18:30]
! Hari ini
Jeno: woy siapa yang ngabisin indomie gw
Haechan: bukan gw
> Aku: bukan aku juga
Haechan: kucing kali (19:02)
Jeno: [img: indomie.jpg] liat nih
Jeno: [vn: 0:12]
Mark: [deleted]
Renjun: [reply: Jeno | woy siapa yang ngabisin] gw liat chenle tadi
Renjun: [react: 😂]
! Chenle keluar dari grup
~ Jaemin sedang mengetik...
```

**Header** `[chat: Nama | opsi | opsi ...]` — urutan opsi bebas:

| Opsi | Arti |
| --- | --- |
| `grup` / `personal` | jenis chat. Kalau tidak ditulis: otomatis `grup` jika ada lebih dari satu pengirim |
| `18:30` | jam awal chat |
| `online` | status "online" (chat personal) |
| `lastseen 17:00` | status "terakhir dilihat hari ini pukul 17.00" |
| teks lain | ditampilkan apa adanya sebagai status |

**Isi:**

| Baris | Hasil |
| --- | --- |
| `Nama: pesan` | pesan masuk (kiri). Di grup, nama tampil berwarna + avatar |
| `> Nama: pesan` | pesan keluar (kanan) dengan centang dua biru |
| `... (19:02)` | jam pesan. Tanpa ini, jam otomatis naik 1 menit dari pesan sebelumnya |
| `Nama: [img: foto.jpg] caption` | pesan gambar (caption opsional) |
| `Nama: [vn: 0:12]` | voice note |
| `Nama: [deleted]` | "Pesan ini telah dihapus" |
| `Nama: [reply: Target \| kutipan] teks` | balasan dengan kutipan |
| `Nama: [react: 😂]` | reaksi emoji di bawah pesan **sebelumnya** |
| `! teks` | pesan sistem di tengah ("Hari ini", "X keluar dari grup") |
| `~ teks` | indikator mengetik di header |

Pesan berurutan dari orang yang sama otomatis digabung (nama dan ekor gelembung hanya di pesan pertama).
Chat yang panjang **otomatis dipecah** menjadi beberapa layar dengan header yang sama
(`01_chat.png`, `02_chat.png`, ...). Jam status bar tiap halaman = jam pesan terakhir di halaman itu.

---

### 2. Tweet & thread

```text
[tweet: Jaemin | 2j]
gak ada yang lebih nyakitin dari indomie yang ilang #kosan
[img: foto.jpg]
[quote: Jeno | ITU INDOMIE GW]
likes: 12rb | rt: 340 | reply: 89 | views: 200rb
-- reply
Haechan: kasian bgt wkwk
Jeno: ITU INDOMIE GW (1j)
```

- Header: `[tweet: Nama | waktu]`. Waktu ditulis bebas (`2j`, `18:30`, `27 Nov`).
- Nama, username, foto, dan centang verified diambil dari panel **Karakter**.
- Isi tweet boleh beberapa baris. `@mention`, `#hashtag`, dan link otomatis berwarna.
- `[img: a.jpg]` — gambar 1–4 (bisa beberapa baris atau `[img: a.jpg, b.jpg]`), ditata grid seperti aslinya.
- `[quote: Nama | isi]` — quote tweet.
- Statistik: `likes:`, `rt:`, `reply:`, `views:`, `quote:`, `bookmark:` (pisahkan dengan `|`).
  Alias: `suka`, `repost`, `balasan`, `tayangan`, `kutipan`, `simpan`.
- `-- reply` — baris-baris sesudahnya adalah balasan `Nama: isi (waktu)`.
  Baris `[img: ...]` atau statistik setelah balasan akan menempel ke balasan itu.

**Thread** — beberapa tweet bersambung dengan garis penghubung, dipisah `---`:

```text
[thread: Jaemin | 1j]
thread: kronologi hilangnya indomie 🧵
---
jam 6 sore masih ada di lemari
---
jam 7 tinggal bungkusnya
[img: lemari.jpg, tong.jpg]
likes: 5rb | rt: 1rb
```

---

### 3. DM Instagram

```text
[dm: Renjun | aktif 5 menit lalu | 20:15]
Renjun: kak
> Aku: apa
Renjun: [story-reply: story.jpg] lucu bgt
Renjun: [react: ❤️]
Renjun: [seen]
```

- Header: `[dm: Nama | status | jam awal]`.
- Pesan keluar bergradasi ungu–biru, pesan masuk abu-abu.
- `[story-reply: gambar] teks` — balasan story dengan thumbnail.
- `[react: ❤️]` — reaksi emoji di bawah pesan sebelumnya.
- `[seen]` — label "Dilihat".
- Juga mendukung `[img: ...]`, `[vn: ...]`, `[deleted]`, `[reply: Nama | kutipan]`, `! teks` (keterangan di tengah),
  dan `~ teks` (gelembung sedang mengetik).

---

### 4. Notifikasi lock screen

```text
[notif: 23:47 | Jumat, 27 November | wallpaper.jpg]
Chat | Jeno | woy bangun
Chat | Jeno | 5 pesan baru
X | Jaemin | menyukai tweet kamu
Instagram | Renjun | mengirim kamu pesan
Telepon | Mama | 3 panggilan tak terjawab | 5 mnt lalu
```

- Header: `[notif: jam | tanggal | wallpaper]`. Tanggal dan wallpaper opsional
  (tanpa wallpaper → gradasi default; tanpa tanggal → tanggal hari ini).
- Baris: `Aplikasi | Judul | Isi | waktu (opsional)`.
- Aplikasi yang dikenali (ikon generik berwarna): `Chat`/`WA`, `X`/`Twitter`, `Instagram`/`IG`, `Telepon`,
  `SMS`/`Pesan`, `Email`, `Musik`, `Belanja`. Nama aplikasi lain memakai ikon huruf pertama.
- Maksimal 6 kartu tampil; sisanya diringkas jadi "+N notifikasi lainnya".

---

### 5. Telepon & riwayat telepon

```text
[telepon: Mama | masuk]
[telepon: Jeno | berlangsung | 03:21]
[telepon: Haechan | videocall | 00:47]
[telepon: Mark | tak terjawab]
[telepon: Renjun | keluar]
```

| Mode | Tampilan |
| --- | --- |
| `masuk` | panggilan masuk: foto besar, tombol tolak/terima |
| `keluar` | sedang memanggil… |
| `berlangsung` | panggilan berlangsung + durasi |
| `videocall` | video call: video lawan bicara (foto profil), preview kamera sendiri (karakter **Aku**) |
| `tak terjawab` | panggilan tak terjawab + tombol telepon balik |

**Riwayat telepon:**

```text
[log-telepon]
Mama (3) | tak terjawab | 23:40
Jeno | keluar | 22:10
Haechan | masuk | video | Kemarin
```

Format baris: `Nama (jumlah) | masuk/keluar/tak terjawab | waktu`, tambahkan `video` untuk panggilan video.
Panah hijau = masuk/keluar, panah merah = tak terjawab.

---

### 6. Ekstra: story, catatan, narasi, pencarian

**Story Instagram** (dengan progress bar di atas):

```text
[story: Renjun | pantai.jpg | lagi di pantai 🌊]
[iklan-story: Renjun | pantai.jpg | promo spesial hari ini]
```

`iklan-story` menambahkan label "Bersponsor" dan tombol "Pelajari selengkapnya".
Baris tambahan di bawah tag akan ikut menjadi teks story. Opsi waktu seperti `5j` boleh ditambahkan di header.

**Catatan** (aplikasi notes):

```text
[catatan: hal yang harus dilupain]
# Bulan ini
- [x] hapus fotonya
- [ ] unfollow
- jangan stalking lagi
note to self: kamu pantas bahagia
```

`- [ ]` / `- [x]` = checklist, `- ` = bullet, `# ` = subjudul.

**Narasi** (kartu teks polos di antara screenshot, tanpa frame HP):

```text
[narasi: Bab 2]
Malam itu hujan turun deras.
Dan pesan itu tidak pernah dibalas.
```

Judul opsional. Ukuran huruf otomatis mengecil kalau teksnya panjang.

**Pencarian browser:**

```text
[pencarian: cara move on]
cara move on cepat
cara move on dari teman sendiri
Cara Move On yang Sehat | contoh.com/move-on | 7 langkah sederhana untuk...
```

Baris biasa = riwayat pencarian. Baris dengan `|` = hasil pencarian (`judul | url | cuplikan`).

---

## Karakter & gambar

**Karakter** — klik tombol **Karakter**:
- Nama tampilan (dipakai untuk mencocokkan nama di naskah, tidak peka huruf besar/kecil — username juga bisa dipakai),
  username, foto profil (upload atau URL), warna nama untuk chat grup, dan centang verified.
- Nama yang muncul di naskah tapi belum didaftarkan otomatis memakai **avatar inisial berwarna**.
  Mereka muncul di bagian "Terdeteksi di naskah" — klik untuk mendaftarkan dan mengeditnya.
- Karakter bernama **Aku** dipakai untuk preview kamera di video call dan kolom balasan tweet.

**Gambar** — klik tombol **Gambar**, upload foto, lalu panggil namanya di naskah: `[img: dapur.jpg]`.
Tombol **+** di tiap gambar menyisipkan tag-nya ke posisi kursor.

Foto yang di-upload otomatis dikecilkan (maks. 1080 px, avatar 320 px) dan disimpan sebagai base64
di `localStorage`. Kapasitas `localStorage` browser sekitar 5 MB; kalau penuh, akan muncul peringatan —
hapus beberapa gambar atau gunakan URL.

## Ekspor

- **Download Semua (.zip)** → `01_narasi.png`, `02_chat.png`, `03_chat.png`, `04_tweet.png`, ... sesuai urutan preview.
- Tombol **PNG** di atas tiap layar mengunduh layar itu saja.
- Ukuran dasar layar 390×844. Skala **2x** (default) menghasilkan 780×1688 px — tajam di Twitter/X.
  Dengan **Frame** aktif, gambar menyertakan bingkai HP dengan latar transparan.
- Sebelum merender, aplikasi menunggu semua gambar dan font selesai dimuat agar hasilnya tidak kosong.
- Gambar dari URL situs lain kadang diblokir (CORS) sehingga kosong saat diekspor. Kalau itu terjadi,
  aplikasi memberi peringatan — upload gambarnya lewat panel **Gambar**.

---

## Deploy gratis

Aplikasi ini adalah situs statis (hasil `npm run build` ada di folder `dist/`), jadi bisa di-hosting gratis.

### Vercel

1. Push project ke GitHub.
2. Buka [vercel.com](https://vercel.com) → **Add New… → Project** → pilih repo.
3. Vercel otomatis mendeteksi Vite. Pastikan:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Klik **Deploy**.

Atau lewat terminal: `npm i -g vercel` lalu `vercel` (ikuti petunjuknya), dan `vercel --prod` untuk produksi.

### Netlify

1. Push project ke GitHub.
2. Buka [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project** → pilih repo.
3. Pengaturan build sudah ada di `netlify.toml` (build `npm run build`, publish `dist`). Klik **Deploy**.

Cara cepat tanpa Git: jalankan `npm run build`, lalu seret folder `dist/` ke [app.netlify.com/drop](https://app.netlify.com/drop).

### Gambar preview link (Open Graph)

Supaya link yang dibagikan di X/WhatsApp tampil dengan gambar `og.png`, isi alamat situsmu (tanpa `/` di akhir)
sebagai environment variable `VITE_SITE_URL`, lalu deploy ulang:

- **Vercel:** Project → Settings → Environment Variables → `VITE_SITE_URL` = `https://nama-proyek.vercel.app`
- **Netlify:** Site configuration → Environment variables → `VITE_SITE_URL` = `https://nama-situs.netlify.app`
- **Lokal / build manual:** salin `.env.example` menjadi `.env`, lalu isi nilainya:

  ```bash
  cp .env.example .env
  # lalu edit .env → VITE_SITE_URL=https://nama-situs.netlify.app
  ```

  File `.env` sengaja tidak ikut di-commit (ada di `.gitignore`). `.env.example` adalah contohnya.

Tanpa variabel ini, gambar tetap memakai alamat relatif `/og.png`, yang tidak selalu dibaca oleh X/WhatsApp.

---

## Struktur kode

```text
src/
├── parser/            # parser naskah → data bertipe (tanpa React)
│   ├── types.ts       #   tipe TypeScript untuk tiap jenis layar
│   ├── index.ts       #   parseScript(), collectNames(), dll.
│   ├── time.ts        #   utilitas jam
│   └── parser.test.ts #   unit test (Vitest)
├── screens/           # satu komponen per jenis layar
│   ├── ChatScreen.tsx, TweetScreen.tsx, IgDmScreen.tsx, LockScreen.tsx,
│   ├── CallScreen.tsx, ExtraScreens.tsx (story, catatan, narasi, pencarian)
│   ├── ScreenPage.tsx #   root layar 390×844 + frame HP + watermark + kartu preview
│   ├── Paginated.tsx  #   ukur tinggi pesan & pecah jadi beberapa layar
│   └── common.tsx     #   status bar, avatar, gambar, badge, dll.
├── pages/
│   ├── Editor.tsx     # halaman editor (#/editor), dimuat terpisah (lazy)
│   ├── Home/          # homepage (#/), satu file per section: Hero, LiveDemo, Features, ...
│   └── OgCard.tsx     # komposisi gambar og.png (khusus mode dev: #/og)
├── components/        # Editor, Toolbar, PreviewPane, CharacterPanel, ConfirmDialog,
│                      # ScreenThumbnail (thumbnail render asli, lazy via IntersectionObserver)
├── templates/         # template siap pakai, satu file per template + test
├── docs/syntax.ts     # data cheat sheet format naskah + test
├── export/            # render ke PNG (html-to-image) + zip (jszip, file-saver)
├── state/             # tipe pengaturan & penyimpanan localStorage
├── lib/               # utilitas umum, resolver gambar, meta halaman
├── App.tsx            # routing (HashRouter)
└── sample.ts          # contoh naskah lengkap
```

Saat `npm run dev`, tersedia parameter URL untuk pengecekan cepat di editor, bisa ditulis di query biasa
atau di hash (`#/editor?only=chat`): `?only=chat,tweet` (tampilkan jenis layar tertentu saja),
`?theme=dark`, `?frame=1`, `?tab=preview`. Parameter ini tidak aktif di build produksi.

### Memperbarui gambar `og.png`

`public/og.png` (1200×630) dibuat dari halaman `#/og` yang berisi mockup hero. Kalau tampilan hero berubah:
jalankan `npm run dev`, buka `http://localhost:5173/#/og` dengan ukuran jendela 1200×630,
lalu screenshot dan simpan ke `public/og.png`. Contoh dengan Chrome headless:

```bash
chrome --headless=new --window-size=1200,630 --virtual-time-budget=4000 \
  --screenshot=public/og.png "http://localhost:5173/#/og"
```
