export interface Template {
  /** Dipakai di URL: #/editor?template=<id> */
  id: string
  title: string
  description: string
  /** Isi naskah */
  script: string
}
