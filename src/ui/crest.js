// Brush silhouettes inside a double-ring seal.
const shapes = {
  dragon: 'M24 92Q78 94 46 71C-6 43 34 12 66 29L57 7 76 26 94 18 86 33 106 48 81 51 66 41Q25 28 54 53C108 89 54 117 24 92M32 55L7 34 27 40 19 15 43 28Z',
  fox: 'M60 101Q4 87 8 43Q23 66 42 68Q13 48 22 19Q30 40 48 49L38 11 60 33 82 11 72 49Q90 40 98 19Q107 48 78 68Q97 66 112 43Q116 87 60 101M40 52L60 65 80 52 60 93Z',
  turtle: 'M10 73Q21 8 71 32Q86 40 91 59Q103 34 112 53Q113 70 87 77L95 92 72 86 66 77 40 77 24 94 16 91 24 76ZM36 50L51 69 68 51 51 33Z',
  bird: 'M57 60Q25 48 6 12L15 44 5 39Q21 68 48 69L15 92 47 83 30 109Q68 99 71 69Q101 66 116 27L100 39 111 8Q84 42 68 50L79 32 66 35 56 27Z',
  bai: 'M60 101L33 82 31 62 9 43 34 48Q10 24 28 9Q23 31 50 37L60 12 70 37Q97 31 92 9Q110 24 86 48L111 43 89 62 87 82ZM36 59L50 71 54 66ZM84 59L70 71 66 66Z',
}
export function crest({id,palette:[ink,tint]}) {
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="58" fill="${tint}" fill-opacity=".22" stroke="${ink}"/>
    <circle cx="60" cy="60" r="54" fill="none" stroke="${ink}" stroke-dasharray="2 5"/>
    <path fill-rule="evenodd" fill="${ink}" d="${shapes[id]}"/></svg>`
}
