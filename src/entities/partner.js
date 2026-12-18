import { spirits } from '../systems/summonEngine.js'
import { fuse } from '../systems/gather.js'

export const collectionKey='moyun.collection.v1'
const historyKey='moyun.writing.v1', seenKey='moyun.seen.v1'
export const legacy={dragon:'青鱗墨龍',fox:'九尾青狐',turtle:'玄墨靈龜',bird:'赤羽朱雀',bai:'白澤幼獸'}
const memory=new Map()
function read(key) {
  try {
    const data=memory.get(key)??JSON.parse(localStorage.getItem(key)||'[]')
    return Array.isArray(data)?data:[]
  } catch {return []}
}
function save(key,data) {
  memory.set(key,data)
  try {localStorage.setItem(key,JSON.stringify(data))}
  catch {document.body.dataset.unsaved='true'}
}
export const history=()=>read(historyKey)
export const collection=()=>new Set(read(collectionKey))
export const seen=()=>new Set(read(seenKey))
export function record(word) {
  if(word)save(historyKey,[...history(),...[...word].map(char=>({char,time:Date.now()}))])
}
export function discover(list) {
  const ids=seen()
  for(const s of list)ids.add(s.id)
  save(seenKey,[...ids])
}
export function collect(s) {
  discover([s])
  save(collectionKey,[...collection().add(s.id)])
}
export function resolveSpirit(id) {
  const [base,aux]=id.split('+')
  const s=spirits.find(p=>p.id===base)
  if(!s)return
  return aux&&spirits.some(p=>p.id===aux)?fuse(s,spirits.find(p=>p.id===aux).element):s
}
export function owned(){return [...collection()].filter(id=>typeof id==='string').map(resolveSpirit).filter(Boolean)}
export function equip(s){save('moyun.lead.v2',[s.id])}
export function activeSpirit() {
  const list=owned()
  return list.find(s=>s.id===read('moyun.lead.v2')[0])??list[0]??spirits[0]
}
