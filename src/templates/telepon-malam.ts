import type { Template } from './types'

const template: Template = {
  id: 'telepon-malam',
  title: 'Telepon Tengah Malam',
  description: 'Bangun tidur, 7 panggilan tak terjawab dari sahabat. Ada apa?',
  script: `// ===== AU: "Jam Dua Pagi" =====

[notif: 02:14 | Minggu, 9 November | dark]
Telepon | Juna | 7 panggilan tak terjawab
Chat | Juna | angkat plis
Chat | Juna | 12 pesan baru
Chat | Mama | jangan lupa sarapan besok ya nak

[telepon: Juna | tak terjawab | dark]

[log-telepon: dark]
Juna (7) | tak terjawab | 02:10
Juna | tak terjawab | 01:52
Mama | masuk | 21:30
Juna | keluar | Kemarin

[chat: Juna | personal | 01:48 | lastseen 02:11 | dark]
Juna: lo udah tidur?
Juna: gw butuh lo sekarang
Juna: angkat plis
Juna: [vn: 0:52]
Juna: gw di depan kosan lo (02:05)
Juna: [img: hujan.jpg] ujan deres banget
> Aku: JUN?? baru bangun (02:15)
> Aku: tunggu gw turun

[telepon: Juna | masuk | dark]

[telepon: Juna | berlangsung | 04:12 | dark]

[narasi: Subuh | dark]
Juna nggak bilang apa-apa malam itu. Dia cuma duduk, basah kuyup, sampai subuh.
Kadang yang dibutuhin orang bukan jawaban. Cuma ditemenin.
`,
}

export default template
