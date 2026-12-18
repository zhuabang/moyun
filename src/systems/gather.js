import rules from '../data/combatConfig.json' with { type:'json' }
import { spirits } from './summonEngine.js'

export function gather(defeated,random=Math.random) {
  const {base,perExtra,max,fusion}=rules.gather
  const pool=defeated.map(s=>s.element)
  const chance=pool.length?Math.min(max,base+perExtra*(pool.length-1)):0
  const counts={}
  for(const e of pool)counts[e]=(counts[e]||0)+1
  const result={counts,chance}
  if(random()>=chance)return result
  const pick=list=>list[Math.floor(random()*list.length)]
  const primary=pick(pool)
  const others=pool.filter(e=>e!==primary)
  const secondary=others.length && random()<fusion ? pick(others) : null
  result.spirit=spirits.find(s=>s.element===primary)
  if(secondary)result.spirit=fuse(result.spirit,secondary)
  return result
}

export function fuse(s,secondary) {
  const aux=spirits.find(p=>p.element===secondary)
  return {...s,id:s.id+'+'+aux.id,baseId:s.id,secondary,name:s.name+'・'+secondary+'相',
    palette:[s.palette[0],aux.palette[1]],appearanceNote:s.appearanceNote+'兼具'+secondary+'相靈氣。'}
}
