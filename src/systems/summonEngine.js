import roster from '../data/spirits.json' with {type:'json'}
import parts from '../data/characters.json' with {type:'json'}

export const spirits=roster.filter(s=>!s.enemyOnly)
const elements={金:'金',釒:'金',钅:'金',木:'木',艹:'木',艸:'木',水:'水',氵:'水',火:'火',灬:'火',土:'土',石:'土',山:'土'}
function components(char) {
  if(elements[char])return [elements[char]]
  return parts[char]?[...parts[char]].flatMap(components):[]
}
export function summon(word,random=Math.random) {
  const pick=list=>list[Math.floor(random()*list.length)]
  const choose=(element,level)=>({spirit:spirits.find(s=>s.element===element),level})
  const chars=[...word]
  const direct=chars.filter(c=>'金木水火土'.includes(c))
  if(direct.length)return choose(pick(direct),'直寫五行')
  const pool=chars.flatMap(components)
  if(pool.length)return choose(pick(pool),'拆字成靈')
  const family=spirits.filter(s=>[...s.keywords,...s.radicals].some(k=>word.includes(k)||
    chars.some(c=>parts[c]?.includes(k))))
  if(family.length)return {spirit:pick(family),level:'種族感應'}
  return {spirit:pick(spirits),level:'天命偶遇'}
}
