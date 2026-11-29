/**
 * Sumber tunggal ringkasan format naskah (dipakai cheat sheet di homepage).
 * Setiap contoh diuji di syntax.test.ts: harus bisa di-parse tanpa peringatan.
 */

export interface SyntaxItem {
  /** Kode yang ditampilkan & disalin */
  code: string
  desc: string
  /** Naskah pembungkus untuk pengujian (mis. tag [chat] di atas sintaks pesan) */
  context?: string
}

export const SCREEN_TAG_SYNTAX: SyntaxItem[] = [
  {
    code: '[chat: Kosan Lt. 2 | grup | 18:30]',
    desc: 'Chat. Opsi: grup / personal, jam awal, online, lastseen 17:00, foto: grup.jpg, ios / android.',
  },
  {
    code: '[tweet: Sena | 2j]\nisi tweet di sini\nlikes: 12rb | rt: 340 | reply: 89\n-- reply\nBima: balasan',
    desc: 'Tweet + statistik. Baris setelah "-- reply" jadi balasan.',
  },
  {
    code: '[thread: Raka | 1j]\ntweet pertama\n---\ntweet kedua',
    desc: 'Tweet bersambung dengan garis, dipisah "---".',
  },
  {
    code: '[dm: Tara | aktif 5 menit lalu]\nTara: kak',
    desc: 'DM Instagram. Dukung [story-reply:], [react:], [seen].',
  },
  {
    code: '[notif: 23:47 | Jumat, 27 November]\nChat | Raka | woy bangun',
    desc: 'Lock screen. Baris: Aplikasi | Judul | Isi. Wallpaper opsional.',
  },
  {
    code: '[telepon: Mama | masuk]',
    desc: 'Mode: masuk, keluar, berlangsung | 03:21, videocall, tak terjawab.',
  },
  {
    code: '[log-telepon]\nMama (3) | tak terjawab | 23:40',
    desc: 'Riwayat panggilan. Jenis: masuk / keluar / tak terjawab, + video.',
  },
  {
    code: '[iklan-story: Sena | foto.jpg | teks di story]',
    desc: 'Story bersponsor. Pakai [story: ...] untuk story biasa.',
  },
  {
    code: '[catatan: belanja besok]\n- [ ] indomie\n- [x] panci',
    desc: 'Aplikasi catatan. "- [ ]" checklist, "- " bullet, "# " subjudul.',
  },
  {
    code: '[narasi]\nMalam itu hujan turun deras.',
    desc: 'Kartu teks narasi polos di antara screenshot.',
  },
  {
    code: '[pencarian: cara minta maaf]\ncara minta maaf ke teman',
    desc: 'Riwayat pencarian. Baris "judul | url | cuplikan" = hasil.',
  },
]

const CHAT = '[chat: Kosan | grup]\nRaka: halo\n'

export const MESSAGE_SYNTAX: SyntaxItem[] = [
  { code: 'Raka: pesan', desc: 'Pesan masuk (kiri).', context: CHAT },
  { code: '> Aku: pesan', desc: 'Pesan keluar (kanan), centang biru.', context: CHAT },
  { code: 'Raka: oke (19:02)', desc: 'Jam pesan. Tanpa ini, jam naik 1 menit otomatis.', context: CHAT },
  { code: 'Raka: baris satu\\nbaris dua', desc: 'Baris baru di dalam satu gelembung.', context: CHAT },
  { code: '! Hari ini', desc: 'Pesan sistem di tengah.', context: CHAT },
  { code: '~ Raka sedang mengetik...', desc: 'Indikator mengetik di header.', context: CHAT },
  { code: 'Raka: [img: foto.jpg] caption', desc: 'Pesan gambar (upload di panel Gambar atau URL).', context: CHAT },
  { code: 'Raka: [vn: 0:12]', desc: 'Voice note.', context: CHAT },
  { code: 'Bima: [reply: Raka | halo] balasan', desc: 'Balas pesan dengan kutipan.', context: CHAT },
  { code: 'Raka: [deleted]', desc: '"Pesan ini telah dihapus".', context: CHAT },
  { code: 'Bima: [react: 😂]', desc: 'Reaksi emoji ke pesan sebelumnya.', context: CHAT },
  { code: '// catatan untuk diri sendiri', desc: 'Komentar, tidak dirender.', context: CHAT },
]
