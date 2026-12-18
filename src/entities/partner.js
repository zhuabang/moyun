import { spirits } from '../systems/summonEngine.js'

export const collectionKey = 'moyun.collection.v1'
export function collection() {
  try { return new Set(JSON.parse(localStorage.getItem(collectionKey) || '[]')) }
  catch { return new Set() }
}
export function activeSpirit() {
  const ids = collection()
  let selected
  try { selected = localStorage.getItem('moyun.partner') } catch { /* session without storage */ }
  return spirits.find(s => ids.has(s.id) && selected === s.id)
    ?? spirits.find(s => ids.has(s.id)) ?? spirits[0]
}
