import spirits from '../data/spirits.json' with { type: 'json' }
export { spirits }

// Normalized stroke coordinates, independent of screen density.
export function summon(word, strokes, random = Math.random) {
  const hit = (spirit, level) => ({ spirit, level })
  const direct = spirits.find(s => s.keywords.includes(word))
  if (direct) return hit(direct, '直寫感應')
  const radical = spirits.find(s => s.radicals.some(r => word.includes(r)))
  if (radical) return hit(radical, '拆字成靈')

  let length = 0, chord = 0, left = 1, right = 0, top = 1, bottom = 0
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
  for (const stroke of strokes) {
    chord += distance(stroke[0], stroke.at(-1))
    stroke.forEach(({x,y},i) => {
      left = Math.min(left,x)
      right = Math.max(right,x)
      top = Math.min(top,y)
      bottom = Math.max(bottom,y)
      if (i) length += distance(stroke[i-1],stroke[i])
    })
  }
  const area = (right-left)*(bottom-top)
  if (length > .12) {
    const curve = 1-chord/length
    let id = 'bai'
    if (curve > .72 && area > .06) id = 'turtle'
    else if (strokes.length >= 7) id = 'fox'
    else if (area > .24 && curve < .26) id = 'bird'
    else if (curve > .28 || length > 1.6) id = 'dragon'
    return hit(spirits.find(s => s.id === id), '筆勢引召')
  }
  return hit(spirits[Math.floor(random()*spirits.length)], '天命偶遇')
}
