import type { Character } from './types'
import { colorForName, defaultUsername, uid } from '../lib/util'

export function newCharacter(name: string): Character {
  return {
    id: uid(),
    name,
    username: defaultUsername(name),
    color: colorForName(name),
    verified: false,
  }
}

/** Karakter "Aku" (pemilik HP) */
export function newSelfCharacter(): Character {
  return { ...newCharacter('Aku'), username: 'aku', self: true }
}
