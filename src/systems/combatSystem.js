import { gather } from './gather.js'
import { resolveSpirit } from '../entities/partner.js'
import roster from '../data/spirits.json' with {type:'json'}
import mantras from '../data/mantras.json' with {type:'json'}
import config from '../data/combatConfig.json' with {type:'json'}

export {config,mantras,roster}
export const cells=config.formation
const living=u=>u.hp>0
const neighbors=(a,b)=>{
  const i=cells.indexOf(a), j=cells.indexOf(b)
  return Math.max(Math.abs(i%3-j%3),Math.abs(Math.floor(i/3)-Math.floor(j/3)))===1
}
export function spawn(id,team,cell,evolved=false) {
  const s=resolveSpirit(id)??roster.find(p=>p.id===id)
  if (!s || !cells.includes(cell) || ![0,1].includes(team)) throw Error('無效墨寵或格位')
  return {...s,team,side:team,cell,home:cell,size:evolved?s.evolvedSize:s.size,
    name:evolved?s.evolvedName:s.name,hp:s.baseStats.hp,ink:config.ink.initial,shield:0,
    cd:[0,0,0],uses:0,extra:0,root:0,returnAt:0}
}

export function battle(teams,word,random=Math.random) {
  const mantra=mantras.find(m=>m.word===word)
  const units=teams.flatMap((team,i)=>team.map(p=>spawn(p.id,i,p.cell,p.evolved)))
  if(teams.length!==2||teams.some(team=>!team.length||team.length>config.teamSize||
    new Set(team.map(u=>u.cell)).size!==team.length)) throw Error('陣位重疊或隊伍數量錯誤')
  let round=0,queue=[],events=[],shared=mantra?.shared??0,extended=false,pushed=false
  for(const u of units) {
    if(u.team && u.id==='dog')u.skills=[u.skills[0],config.encounters.grabSkill,u.skills[1]]
  }
  let finished=false
  const allies=u=>units.filter(p=>living(p)&&p.team===u.team&&p!==u)
  const foes=u=>units.filter(p=>living(p)&&p.team!==u.team)
  const near=u=>allies(u).filter(p=>p.side===u.side&&neighbors(p.cell,u.cell))
  const passengers=u=>{
    const i=cells.indexOf(u.cell)
    const adjacent=[i+(u.team===0?-3:3),i%3?i-1:-1,i%3<2?i+1:-1]
    return adjacent.map(j=>near(u).find(p=>p.cell===cells[j])).filter(Boolean)
  }
  const at=(side,cell)=>units.find(u=>living(u)&&u.side===side&&u.cell===cell)
  const has=(u,e)=>u.team===0&&mantra?.effect===e
  const bonus=u=>Number(u.side===u.team&&u.cell===mantra?.cell)
  const timed=(u,e)=>has(u,e)&&round<=mantra.turns[bonus(u)]
  const emit=(type,u,text,other)=>events.push({type,u,text,other})
  const ink=(u,n)=>{u.ink=Math.min(config.ink.max,u.ink+n)}
  const heal=(u,r)=>{u.hp=Math.min(u.baseStats.hp,u.hp+Math.ceil(u.baseStats.hp*r))}
  const shield=(u,rate,until)=>{
    u.shield=Math.ceil(u.baseStats.hp*rate)
    u.until=until
  }
  for(const u of units) {
    if(has(u,'ink'))ink(u,mantra.amount[bonus(u)])
    if(has(u,'shield'))shield(u,mantra.rate[bonus(u)],mantra.turns[bonus(u)])
    if((has(u,'anchor')||has(u,'cleanse'))&&bonus(u))u.extra=mantra.extra
  }
  function protect(u,effect) {
    if(!has(u,effect)||!(u.extra||shared))return false
    if(u.extra)u.extra--
    else shared--
    if(effect==='cleanse')heal(u,mantra.rate)
    emit('stamp',u,mantra.word)
    return true
  }
  function relocate(u,side,preferred,mark) {
    const cell=[preferred,...cells].find(c=>cells.includes(c)&&!at(side,c))
    if(!cell)return
    const source={side:u.side,cell:u.cell}
    u.side=side
    u.cell=cell
    u.returnAt=side!==u.team?round+1:0
    events.push({type:'flight',u,text:mark,source,dest:{side,cell}})
  }
  function shove(u) {
    if(!living(u)||protect(u,'anchor'))return
    const i=cells.indexOf(u.cell)
    relocate(u,u.side,cells[(i+(u.team===0?3:6))%9],'暈')
  }
  function nextRound() {
    round++
    for(const u of units.filter(living)) {
      if(u.returnAt && round>=u.returnAt)relocate(u,u.team,u.home,'歸')
      if(round>u.until)u.shield=0
      u.cd=u.cd.map(n=>Math.max(0,n-1))
      if(u.ability==='forest')heal(u,config.effects.forest)
      const base=u.baseStats.agi*config.order.agiWeight+config.order.sizeMod[u.size]
      u.order=base+(u.traitBonus??0)+(timed(u,'speed')?base*mantra.rate:0)
    }
    queue=units.filter(living).sort((a,b)=>b.order-a.order)
  }
  function wound(from,to,amount,canDodge=true) {
    if(!living(to))return false
    if(canDodge&&to.ability==='evade'&&random()<config.chance.evade){
      emit('stamp',to,'閃')
      return false
    }
    const n=Math.max(config.damage.minimum,Math.round((amount-to.baseStats.def*config.damage.defenseWeight)*
      (to.ability==='stout'?config.effects.stout:1)))
    const blocked=Math.min(to.shield,n)
    to.shield-=blocked
    to.hp=Math.max(0,to.hp-n+blocked)
    ink(to,config.ink.hit)
    emit('hit',to,'−'+(n-blocked),from)
    if(!living(to))emit('stamp',to,'暈')
    return true
  }
  function status(from,to) {
    if(!living(to)||random()>=config.chance.bind+(timed(from,'status')?mantra.rate:0))return
    const extra=has(from,'status')&&!extended
    if(extra)extended=true
    if(protect(to,'cleanse'))return
    to.root=config.effects.rootTurns+(extra?mantra.extra:0)
    emit('stamp',to,'愣')
  }
  function launch(from,to,skill,power,chance) {
    const throwing=skill==='throw'
    const passenger=throwing?passengers(from)[0]:to
    if(!passenger||random()>=config.chance[skill]+chance) {
      emit('stamp',from,'慌')
      return wound(from,to,power*config.effects.failedLaunchPower)
    }
    const other=throwing?to:from
    const side=other.side
    // Prefer the free landing square with the most adjacent helpers.
    const free=cells.filter(c=>!at(side,c))
    const count=c=>allies(from).filter(p=>p.side===side&&neighbors(p.cell,c)).length
    const dest=free.filter(c=>neighbors(c,other.cell)).sort((a,b)=>count(b)-count(a))[0]??free[0]
    const landing={side,cell:dest}
    if(throwing) {
      emit('stamp',passenger,'愣')
      relocate(passenger,side,dest,'義')
      emit('stamp',to,'慌')
      wound(from,to,power*(1+config.effects.impact[passenger.size]))
      if(has(from,'launch')&&!pushed){pushed=true;shove(to)}
      return
    }
    if(protect(to,'anchor'))return
    const source={side:to.side,cell:to.cell}
    if(to.size===from.size && to.baseStats.agi>=from.baseStats.agi*config.effects.agilityRatio &&
       random()<config.chance.escape) {
      events.push({type:'escape',u:to,source,dest:landing,text:'脫'})
      return
    }
    const ambush=allies(from).filter(p=>p.side===side&&neighbors(p.cell,dest)).slice(0,config.effects.assistLimit)
    // Direct damage only. A counter cannot recursively trigger a second reaction.
    if(from.size!=='large' && (to.size==='large'||to.ability==='bowl') &&
       config.effects.reactionLimit && random()<config.chance.bowl) {
      events.push({type:'escape',u:to,source,dest:landing,text:'危',bowl:true})
      for(const victim of ambush) {
        if(protect(victim,'anchor'))continue
        wound(to,victim,to.baseStats.atk*config.effects.bowl,false)
        if(living(victim)&&!protect(victim,'cleanse')) {
          victim.root=config.effects.stunTurns
          emit('stamp',victim,'暈')
        }
      }
      return
    }
    relocate(to,side,dest,'慌')
    wound(from,to,power)
    for(const helper of ambush) {
      if(!living(to)||at(side,dest)!==to)break
      emit('assist',helper,'圍',to)
      wound(helper,to,helper.baseStats.atk*config.effects.assist)
    }
    if(living(to))relocate(to,source.side,source.cell,'歸')
  }
  function legal(u,i) {
    const s=u.skills[i]
    return !!s && u.ink>=s.cost && !u.cd[i] && (s.effect!=='throw'||passengers(u).length>0)
  }
  function play(u,i,to) {
    const s=u.skills[i]
    u.ink-=s.cost
    u.cd[i]=s.cd
    if(i===0)ink(u,config.ink.attack)
    let power=u.baseStats.atk*s.power
    if(i>0&&has(u,'skill')&&u.uses<mantra.uses[bonus(u)]) {
      power*=1+mantra.rate
      emit('stamp',u,mantra.word)
    }
    if(i>0)u.uses++
    if(has(u,'power')&&config.damage.physical.includes(s.effect)&&
      (to.shield>0||to.hp/to.baseStats.hp>mantra.threshold[bonus(u)])) { power*=1+mantra.rate; emit('stamp',u,mantra.word) }
    const chance=timed(u,'launch')?mantra.rate:0
    emit('move',u,s.name,s.power===0?u:to)
    switch(s.effect) {
      case 'heal': for(const p of [u,...allies(u)])heal(p,config.effects.heal);return
      case 'guard': for(const p of [u,...allies(u)])shield(p,config.effects.guard,round+config.effects.guardDuration-1);return
      case 'armor': shield(u,config.effects.armor,round+config.effects.armorDuration-1);return
      case 'kidnap': case 'throw': return launch(u,to,s.effect,power,chance)
      default: if(!wound(u,to,power))return
    }
    if(s.effect==='bell')for(const p of allies(u))ink(p,config.effects.bell)
    if(['bind','crush'].includes(s.effect))status(u,to)
    if(s.effect==='wave')shove(to)
    const helper=allies(u).find(p=>p.side===to.side&&neighbors(p.cell,to.cell))??near(u)[0]
    if(helper&&living(to)&&random()<config.chance.assist+chance){
      emit('assist',helper,'義',to)
      wound(helper,to,helper.baseStats.atk*config.effects.assist)
    }
    else if(u.ability==='chase'&&living(to)&&random()<config.chance.chase)wound(u,to,u.baseStats.atk*config.effects.chasePower)
  }
  function winner() {
    return !units.some(u=>living(u)&&u.team===1)?0:!units.some(u=>living(u)&&u.team===0)?1:null
  }
  function advance(index,target) {
    events=[]
    if(finished||winner()!==null)return events
    const u=queue[0]
    if(timed(u,'speed')||timed(u,'status')||timed(u,'launch')||
      (round===1&&(has(u,'shield')||has(u,'ink'))))emit('stamp',u,mantra.word)
    const opponents=foes(u)
    const to=opponents.includes(target)?target:opponents.sort((a,b)=>a.hp-b.hp)[0]
    const i=index??[2,1,0].find(j=>legal(u,j))
    if(u.root>0){u.root--;emit('stamp',u,'暈')}
    else {
      if(!legal(u,i))throw Error('此技能尚未就緒')
      play(u,i,to)
    }
    queue.shift()
    queue=queue.filter(living)
    if(!queue.length&&winner()===null)nextRound()
    return events
  }
  function settle() {
    if(finished||winner()===null)return null
    finished=true
    const defeated=units.filter(u=>u.team&&!living(u))
    const victory=winner()===0
    const reward=gather(victory?defeated:[],random)
    for(const u of units.filter(u=>!u.team)){
      u.hp=u.baseStats.hp
      u.ink=config.ink.max
      u.cd=[0,0,0]
      u.root=u.shield=0
    }
    return {victory,...reward}
  }
  nextRound()
  return {units,advance,settle,winner,legal,mantra,get current(){return queue[0]},get round(){return round},get queue(){return [...queue]},get shared(){return shared}}
}
