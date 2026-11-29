# AGENTS.md: peta kode AU Generator

Catatan ini untuk agent AI (dan developer baru) supaya tidak perlu membaca ulang seluruh repo.
Baca ini dulu, lalu buka hanya file yang relevan dengan tugasmu. **Perbarui catatan ini kalau
arsitektur, kontrak, atau aturan di bawah berubah.**

## Ringkasan

AU Generator mengubah "naskah" teks berbahasa Indonesia menjadi screenshot HP palsu untuk cerita
fiksi/AU, lalu mengekspornya sebagai PNG atau zip. Layarnya: chat WA, tweet/thread, DM IG, lock
screen + notif, telepon, riwayat telepon, story/iklan, catatan, narasi, dan pencarian.

Semuanya berjalan di frontend (tanpa backend). Naskah, karakter, dan pengaturan ada di localStorage;
foto dan gambar di IndexedDB. UI-nya berbahasa Indonesia santai. Repo: `github.com/anomnr/au-generator`.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Dev server Vite di port 5173. Pemilik repo biasanya sudah menjalankannya sendiri, **jangan dimatikan**. Kalau port terkunci, pakai server yang sudah jalan. |
| `npm test` | Vitest (`vitest run`). Saat ini 151 test di 13 file. Test IndexedDB memakai `fake-indexeddb`. |
| `npx tsc --noEmit` | Type-check. |
| `npm run build` | `tsc --noEmit && vite build` ke `dist/`. |

Shell: Windows dengan PowerShell dan Git Bash. Untuk edit berisi backslash atau template literal,
pakai tool Edit/Write atau skrip `.mjs`. Jangan pakai `node -e` atau heredoc, karena escaping-nya
sering rusak.

## Stack

- Vite 8, React 19, TypeScript 7. tsconfig: `types: ["vite/client"]`, tanpa `@types/node`.
- Tailwind v4: `@import 'tailwindcss'` dan `@custom-variant dark` di `src/index.css`. Dark mode
  memakai class.
- react-router-dom 7 dengan **HashRouter**:
  - `#/` membuka homepage.
  - `#/editor` membuka editor (di-lazy-load).
  - `#/editor?template=<id>` membuka editor dengan naskah template.
  - `#/og` khusus dev, untuk merender `public/og.png`.
- Pustaka lain:
  - html-to-image untuk ekspor PNG;
  - jszip dan file-saver untuk zip;
  - `@dnd-kit/core`, `@dnd-kit/sortable`, dan `@dnd-kit/utilities` untuk drag di Mode Visual;
  - idb-keyval untuk IndexedDB dan react-easy-crop untuk crop foto;
  - lucide-react untuk ikon (tidak punya ikon merek, dan memang **tidak boleh pakai logo aplikasi asli**).
- Env: `VITE_SITE_URL` (lihat `.env.example`) untuk meta OG di `index.html` (`%VITE_SITE_URL%`).
  Default-nya diatur di `vite.config.ts`. File `.env` tidak di-commit.

## Alur data (paling penting)

```
script (string, localStorage "au-generator:script")   ← SATU-SATUNYA sumber kebenaran
   │ parseScript()                       ▲ serializeScreen() + scriptOps (edit per blok)
   ▼                                     │
ParseResult { screens, warnings, droppedLines }
   ├─► PreviewPane → ScreenRenderer → src/screens/* → [data-export-node] → export
   └─► VisualEditor (Mode Visual) → editor per jenis → onChange(screen baru)
```

- **Mode Naskah** (`src/components/Editor.tsx`) mengedit teks langsung.
- **Mode Visual** (`src/visual/`) tidak menyimpan state sendiri:
  1. Setiap edit membuat ulang objek `Screen`.
  2. `serializeScreen` mengubahnya menjadi teks.
  3. `scriptOps.replaceScreen` menulis ulang **hanya blok layar itu** di naskah.
- Komentar `//`, baris kosong, dan baris yang dibuang parser (`droppedLines`) wajib tetap ada,
  juga yang berada di dalam blok yang diedit.
- Undo/redo dipakai bersama oleh kedua mode: `useScriptHistory` di `src/visual/history.ts`,
  dipasang di `src/pages/Editor.tsx`.
- Semua perubahan naskah lewat `history.update(next, mergeKey?)`. Perubahan dengan mergeKey yang
  sama dalam 1,2 detik digabung jadi satu langkah undo.

## Peta direktori

### `src/parser/`: format naskah. Inti aplikasi, dan tidak boleh ada regresi.

- `index.ts`: `parseScript(src, { defaultClock })` menghasilkan `{ screens, warnings, droppedLines }`.
  - Isinya: tabel `SCREEN_TAGS` (tag beserta aliasnya), `splitBlocks`, parser per jenis,
    `parseStatsLine`, dan `splitMessageLine`.
  - Ekspor lainnya: `isScreenTag`, `KIND_SLUG` (dipakai untuk nama file ekspor),
    `screenIndexAtLine`, `collectNames`, dan `DEFAULT_CLOCK = '09:41'`.
- `types.ts`: tipe `Screen` sebagai union dari 11 `kind`:
  `chat`, `dm`, `tweet`, `thread`, `notif`, `call`, `calllog`, `story`, `notes`, `narration`,
  `search`. Tipe lainnya: `MessageItem`, `TweetPost`, dan seterusnya. Setiap screen punya `id`,
  `line`, dan `endLine`.
- `time.ts`: `parseTime`, `formatTime`, `addMinutes`, dan `normalizeTime`.
- `serialize.ts`: kebalikan parser, berisi `serializeScreen(s, prevClock)`, `serializeScript`, dan
  `statsLine`. **Wajib round-trip**: `parse(serialize(parse(x)))` harus sama dengan `parse(x)`
  (dicek di `serialize.test.ts`, termasuk untuk semua template dan demo).
- Test: `parser.test.ts` dan `serialize.test.ts`. Helper `strip()` membuang `id`, `line`, dan
  `endLine` sebelum hasil dibandingkan.

### `src/screens/`: komponen layar HP yang dirender dan diekspor

- `ScreenRenderer.tsx`: switch per `kind`, plus `screenTitle()`.
- Layar per jenis:
  - `ChatScreen.tsx` (WA);
  - `IgDmScreen.tsx`;
  - `TweetScreen.tsx` (tweet dan thread);
  - `LockScreen.tsx` (notif);
  - `CallScreen.tsx` (telepon dan riwayat telepon);
  - `ExtraScreens.tsx` (story, catatan, narasi, pencarian).
- Chat WA punya dua gaya: Android (bawaan) dan iOS. Dipilih **per layar** lewat `ChatScreenData.platform`
  (opsi `ios`/`iphone`/`android` di tag; field "Gaya HP" di Mode Visual). Tidak ada pengaturan global.
  `StatusBar`/`HomeIndicator` di `common.tsx` punya prop `variant: 'ios' | 'android'`.
- `ScreenPage.tsx`: bingkai satu halaman (status bar, watermark, `data-export-node`, `FRAME_PAD`)
  dan `PreviewContext` untuk klik di preview.
- `Paginated.tsx`: pemecah chat/DM/tweet/narasi/catatan panjang menjadi beberapa halaman. Narasi memakai
  `fixedArea` (isinya ditengahkan, jadi tinggi area dihitung manual, bukan diukur dari parent).
  - Tinggi item diukur di portal tersembunyi, sekali normal dan sekali sebagai awal halaman.
  - Ruang tersedia diukur dari parent list halaman pertama (`data-page-list`).
  - Fungsi murninya `paginate()` diuji di `paginate.test.ts`.
  - Kalau sebuah halaman terlihat kosong, biasanya item berikutnya memang tidak muat (misalnya
    foto + caption ±330 px). Itu bukan bug.
- `context.tsx`:
  - `RenderProvider` menyediakan karakter, aset, dan pengaturan.
  - `useCharacter` dan `resolveCharacter` mencocokkan nama di naskah dengan karakter (avatar,
    warna, username). Nama yang belum terdaftar mendapat warna dari hash nama.
  - `useImage` me-resolve `[img: nama.jpg]` ke aset upload atau URL.
  - `useScreenSlot` dan `useIsDark` mengatur tema per layar.
- `common.tsx` dan `appIcons.tsx`: avatar, status bar, dan ikon aplikasi generik buatan sendiri.

### Foto profil & penyimpanan gambar

- **Di mana disimpan**: foto profil ada di IndexedDB dengan key `img:<id>`, dan `Character.avatar`
  berisi rujukan `idb:<id>` (bisa juga URL, atau data URL format lama). Gambar panel Gambar disimpan
  di IndexedDB dengan key `assets` (`Asset[]`).
- `src/state/imageStore.ts`:
  - `ensureImageStore()` dijalankan sekali per sesi: migrasi dari localStorage, muat foto ke cache,
    lalu bersihkan foto yang tidak dipakai.
  - Fungsi lain: `saveImage`, `storeAvatar`, `loadAssets`/`saveAssets`, `migrateLegacyImages`, dan
    `storageErrorMessage` (pesan saat penyimpanan penuh).
  - Kalau IndexedDB tidak tersedia, aplikasi kembali ke cara lama (data URL di localStorage).
- `src/lib/imageCache.ts`: cache memori sinkron untuk rujukan `idb:` (dipakai `useImage` di layar),
  plus `whenStoredReady()` yang ditunggu ekspor PNG. Modul ini tidak bergantung ke IndexedDB.
- `src/state/useImageLibrary.ts`: state `assets` di Editor; memuat dan menyimpan ke IndexedDB.
- `src/state/project.ts`: `buildProjectZip`/`readProjectZip` untuk ekspor/impor proyek .zip
  (`naskah.txt`, `proyek.json`, `foto/`, `gambar/`). Modulnya murni, jadi bisa diuji di Node.
- `src/photos/`:
  - `PhotoProvider` (dipasang di Editor) menyediakan `usePhotoApi()`: `openMenu`, `choose`,
    `takeFile`, `setUrl`, dan `remove`.
  - `PhotoProvider` juga merender menu "Ganti/Hapus foto" dan `CropDialog` (256×256, WebP/JPEG 0,85).
  - `PhotoWidgets`: `PhotoButton` (avatar yang bisa diklik di Mode Visual), `PhotoDropZone`
    (panel Karakter: klik, seret, atau Ctrl+V), dan `CharacterPhoto`.
  - Ganti/hapus foto karakter memunculkan toast "Urungkan". Logikanya murni di `photoState.ts`
    (`setSubjectAvatar`/`undoAvatarChange`). Foto lama aman karena GC hanya jalan di `ensureImageStore`.
  - HEIC/HEIF: `isHeic` dan `convertHeic` di `lib/photo.ts`; heic2any di-import dinamis (chunk terpisah).
  - Subjek foto: `{kind:'character', name, id?}` atau `{kind:'group', title, photo, apply}`. Foto grup
    disimpan sebagai aset `foto-grup-<slug>.<ext>` dan opsi `foto:` di header chat.
- **Klik avatar di preview**: `PhotoActionsContext` di `screens/context.tsx` hanya dipasang di Editor
  (`PreviewPhotoBridge`), jadi homepage dan thumbnail tetap statis. `usePhotoTrigger` dan
  `CameraHint` ada di `screens/common.tsx`.
- Elemen bantu di preview yang tidak boleh ikut ekspor diberi `data-export-ignore` (difilter di
  `exportImage.ts`).
- **Karakter "Aku"**: `Character.self = true`. Nama `aku`, `saya`, `anda`, dan `me` di-resolve ke
  karakter ini lewat `findCharacter`.
- **Demo homepage**: avatar SVG ilustrasi di `src/pages/Home/demoCharacters.ts`. `ScreenThumbnail` dan
  `ThumbnailEnv` menerima prop `characters`/`assets` (default kosong).

### `src/export/exportImage.ts`

- `collectExportNodes()` mengambil semua `[data-export-node]` sesuai urutan preview.
- `fileNameFor()` menghasilkan nama seperti `01_chat.png`.
- `exportNodes` dan `exportAllAsZip` menyiapkan ekspor sebelum memanggil html-to-image:
  font-display block, normalisasi MIME woff2, render pemanasan, menunggu gambar dan font selesai
  dimuat, dan placeholder untuk gambar URL yang gagal.

### `src/components/`: UI editor (di luar Mode Visual)

- `Editor.tsx`: textarea Mode Naskah dengan highlight dan nomor baris.
  - `EditorHandle` menyediakan `setCaret(pos)` dan lompat ke baris.
  - Ekspor `highlightLine` juga dipakai homepage.
- `PreviewPane.tsx`: daftar layar dan sinkronisasi klik/scroll.
- `Toolbar.tsx`: logo (link ke `/`), tema, skala, bingkai, watermark, dan Download Semua
  (`data-onboarding="download"`).
- `CharacterPanel.tsx`: CRUD karakter (`newCharacter`), panel gambar/aset, dan sisip nama ke naskah.
- `ScreenThumbnail.tsx`: render layar yang diperkecil, dipakai homepage dan template.
- `ConfirmDialog.tsx`: dialog konfirmasi kustom.

### `src/pages/`

- `Editor.tsx`: halaman editor yang memegang semua state.
  - State tersimpan di localStorage: `script`, `editor-mode` (default `'visual'`), `characters`, dan
    `settings`. `assets` berasal dari `useImageLibrary` (IndexedDB).
  - `PhotoProvider`, `PreviewPhotoBridge`, serta ekspor/impor proyek (dengan konfirmasi) juga dipasang di sini.
  - Juga berisi: history dan shortcut global Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, yang melewati elemen
    `[data-native-undo]`.
  - Tab Visual|Naskah di desktop dan tab Visual/Naskah/Preview di HP.
  - `--app-h` diambil dari `visualViewport`, untuk keyboard HP.
  - Toast (dengan tombol aksi), penerapan template dari query, dan lompat ke peringatan.
- `Home/`: homepage berisi bagian-bagian berikut:
  - Navbar, Hero dan LiveDemo (`demoScript.ts`), ScreenStrip, Features;
  - HowTo ("Cara Pakai"), CheatSheet (dari `src/docs/syntax.ts`);
  - Templates, ContinueCard (membaca naskah tersimpan), Faq, Footer;
  - komponen pendukung di `ui.tsx` (Section, Reveal).
- `OgCard.tsx`: khusus dev, untuk membuat `public/og.png`.

### `src/visual/`: Mode Visual (GUI di atas naskah)

- `VisualEditor.tsx`:
  - banner peringatan;
  - kartu layar sortable dnd-kit (id `layar-<i>`) dengan tombol naik/turun, duplikat, dan hapus,
    plus toast "Urungkan";
  - dialog "+ Tambah Layar" (menyisip setelah layar aktif) dan onboarding.
- `scriptOps.ts`: operasi teks per layar, yaitu `replaceScreen`, `insertScreenAfter`,
  `deleteScreen`, `duplicateScreen`, dan `moveScreen`.
  - Satu "chunk" terdiri dari komentar yang menempel di atas tag, blok layarnya, dan baris dropped
    di belakangnya.
  - Baris asing di dalam blok ditambatkan ke indeks baris konten supaya tidak hilang.
- `history.ts`: `useScriptHistory` (batas 300 langkah) dan `firstDiff` (posisi caret setelah undo).
- `kinds.ts`:
  - `KIND_META` (label, ikon, warna) dan `KIND_ORDER`;
  - `summarize()` untuk ringkasan di kartu;
  - `newScreenSnippet()` untuk naskah awal layar baru.
- `context.tsx`: `VisualEnv` (karakter, aset, `notify`, nama-nama, jam) dan `useVisual()`.
- `ui.tsx`:
  - `useDraft`, `DraftInput`, `DraftTextarea`: state lokal saat fokus, commit setelah debounce
    350 ms atau saat blur, supaya spasi di ujung tidak hilang karena round-trip;
  - `TimeInput` (kosong berarti jam otomatis), `Segmented`, `Toggle`, `IconBtn`, dan `Field`.
- `pickers.tsx`: `NamePicker`, `NewCharacterRow`, `ImagePickerButton`/`ImagePickerPanel`,
  `EmojiPicker`, dan `Popover`.
- `Onboarding.tsx`:
  - Tur 4 langkah (target `data-onboarding`) yang hanya muncul sekali (key `onboarding-visual`).
  - Bisa dilewati dengan query `onboarding=0`.
- `editors/`: editor per jenis. Switch-nya ada di `index.tsx`, dengan prop
  `ScreenEditorProps { screen, onChange(next, mergeKey?) }`.
  - `MessageThread.tsx`: daftar pesan chat/DM dan composer.
    - Chip pengirim; Enter mengirim, Shift+Enter baris baru (disimpan sebagai `\n`), Tab berganti
      pengirim.
    - Menu "+" berisi gambar, VN, dihapus, balas, reaksi, sistem, dan mengetik.
    - Composer `sticky bottom-0`, dengan root `display: contents` supaya sticky berfungsi.
  - `messages.ts`: `toEntries`/`fromEntries` membedakan jam otomatis dan jam manual, supaya jam
    otomatis tetap otomatis setelah pesan disisipkan atau diurutkan ulang.
  - `ChatEditors.tsx` (chat, DM), `TweetEditors.tsx` (tweet, thread, statistik "Acak", balasan),
    `PhoneEditors.tsx` (notif, telepon, riwayat telepon), `ExtraEditors.tsx` (story, catatan,
    narasi, pencarian), `ListRows.tsx`, dan `common.tsx` (`ThemeField`).

### Lain-lain

- `src/state/`:
  - `types.ts` berisi `Character`, `Settings`, `Asset`, dan `DEFAULT_SETTINGS`.
  - `storage.ts` berisi `usePersistentState`. Prefix key-nya `au-generator:`; penyimpanan
    di-debounce, di-flush saat unmount atau pagehide, dan tidak menyimpan ulang nilai awal.
  - `settings.ts` berisi `useSharedSettings` (dipakai homepage) dan `SCRIPT_UPDATED_KEY`.
- `src/templates/`: 6 template (`contoh`, `drama-grup`, `salah-kirim`, `thread-curhat`,
  `dm-gebetan`, `telepon-malam`).
  - `index.ts` berisi `TEMPLATES`, `getTemplate`, dan `isPristineScript`.
  - Test-nya memastikan setiap template bisa di-parse tanpa peringatan.
- `src/docs/syntax.ts`: sumber cheat sheet. Setiap contoh diuji (lewat `context`) harus bisa
  di-parse tanpa peringatan.
- `src/lib/`:
  - `util.ts`: `cx`, `uid`, `colorForName`, `initials`, `todayLabel`, dan `fileToDataUrl`
    (resize gambar upload);
  - `images.ts`: cache status gambar URL;
  - `meta.ts`: judul halaman dan meta per route;
  - `scriptInfo.ts`: judul naskah dan "x menit lalu".
- `src/sample.ts`: contoh naskah bawaan.
- `src/assets/fonts/`: font Inter woff2 lokal, di-embed saat ekspor.

## Format naskah (ringkas)

- Blok layar dimulai dengan tag di baris sendiri: `[jenis: arg | arg | ...]`. Tag yang dikenal
  ada di `SCREEN_TAGS`.
- Opsi `| jam HH:MM` mengatur jam status bar. Jam itu terbawa ke layar-layar berikutnya.
- Pesan chat/DM:

  | Sintaks | Arti |
  | --- | --- |
  | `Nama: teks` | pesan masuk (kiri) |
  | `> Aku: teks` | pesan keluar (kanan) |
  | `! teks` | pesan sistem |
  | `~ teks` | indikator mengetik |

  - Jam otomatis naik 1 menit per pesan, kecuali ditulis `(HH:MM)` di akhir.
  - `\n` berarti baris baru dalam satu gelembung.
  - Sub-tag: `[img: x] caption`, `[vn: 0:12]`, `[reply: Nama | kutipan] teks`, `[deleted]`,
    `[react: 😂]` (reaksi ke pesan sebelumnya), dan khusus DM: `[seen]`, `[story-reply: ...]`.
- Tweet:
  - baris statistik `likes: 12rb | rt: 340 | reply: 89`;
  - baris setelah `-- reply` menjadi balasan;
  - thread dipisah dengan `---`.
- `// komentar` tidak dirender.
- Baris yang tidak dikenali menghasilkan peringatan (dan masuk `droppedLines`), tidak membuat
  error.
- Referensi lengkap: README.md dan `src/docs/syntax.ts`.

## Aturan dan jebakan

1. **html-to-image membulatkan ke bawah ukuran font pecahan**, jadi semua font-size di
   `src/screens/` harus bilangan bulat. Nilai `font-family` juga harus satu baris.
2. Jangan ubah perilaku parser, layar, atau ekspor secara diam-diam. Tambahan yang tidak memecah
   naskah lama boleh. Setelah mengubah parser, jalankan semua test, termasuk round-trip semua
   template.
3. Kalau menambah field atau sintaks di parser, **serializer juga harus diperbarui** dan test
   round-trip-nya ditambah. Kalau tidak, Mode Visual akan menghapus data itu.
4. Mode Visual tidak boleh menulis ulang seluruh naskah. Pakai `scriptOps` supaya komentar dan
   baris asing di naskah tetap ada.
5. Input teks di Mode Visual pakai `DraftInput`/`DraftTextarea`/`useDraft`, bukan `value` yang
   dihubungkan langsung ke naskah.
6. Composer yang punya undo native diberi `data-native-undo`, supaya shortcut global tidak
   menimpanya.
7. Logo dan ikon harus generik. Jangan memakai merek asli.
8. Teks UI berbahasa Indonesia santai, konsisten dengan yang sudah ada.
9. Privasi: tidak ada request ke server. Semua data tetap di browser (localStorage + IndexedDB).
10. Gambar jangan disimpan ke localStorage. Pakai `imageStore`; data karakter cukup menyimpan rujukan `idb:`.

### Menambah jenis layar baru

Ubah file-file berikut:

1. `types.ts`
2. Parser: `SCREEN_TAGS`, `KIND_SLUG`, dan fungsi parse-nya.
3. `serialize.ts`, plus test round-trip.
4. `ScreenRenderer` dan komponen di `src/screens/`.
5. `src/visual/kinds.ts`: `KIND_META`, `KIND_ORDER`, `summarize`, dan `newScreenSnippet`.
6. `src/visual/editors/index.tsx`, plus komponen editornya.
7. `src/docs/syntax.ts` dan README.

## Verifikasi

- Sebelum selesai, jalankan `npx tsc --noEmit`, `npm test`, dan `npm run build`.
- Pemeriksaan visual dilakukan lewat screenshot headless Chrome (CDP) di dev server
  `http://localhost:5173/#/editor`, pada lebar 1440 dan 390, dalam tema terang dan gelap.
  - Query `onboarding=0` melewati tur.
  - Tutup browser dengan `Browser.close`, jangan di-kill, supaya localStorage tersimpan.
- Console browser harus bersih dari error dan warning.

## Git

- Commit dan push hanya kalau diminta pemilik repo. Remote: `origin` ke `anomnr/au-generator`,
  branch `main`.
- Pesan commit berbahasa Indonesia, singkat.
- Jangan commit `.env`, `node_modules`, atau `dist`. Ketiganya sudah ada di `.gitignore`.
- Deploy: Vercel/Netlify sebagai situs statis (`netlify.toml` sudah ada). HashRouter dipakai supaya
  tidak perlu aturan rewrite.
