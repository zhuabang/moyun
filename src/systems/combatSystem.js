import * as T from 'three'
import { createArc, inkDrops } from './arc.js'
import { createEnemy, demonArt } from '../entities/inkEnemy.js'

export function combatSystem(scene,player,hud) {
  const {position,direction}=player
  const map=demonArt()
  const enemies=[[3.4,3],[-7,-2],[7,9]].map(([x,z],i)=>createEnemy(scene,map,x,z,i))
  const arc=createArc(scene)
  const drops=inkDrops(scene)
  const spray=new T.Vector3()
  const brushColors=['#101e20','#14252c','#fef7d4']
  const smokeColors=['#231525','#311535','#190e26']
  const delta=new T.Vector3(), dashDir=new T.Vector3(), impact=new T.Vector3(), dive=new T.Vector3()
  const stats={hp:100,ink:0,dash:0,skill:0}
  let dash=0,freeze=0,shake=0,cool=0,combo=0,windowLeft=0,peace=0,immune=0
  let partner,queued=false,queuedAim
  function hit(n) {
    if(dash>0||immune>0)return
    stats.hp-=n
    peace=0
    immune=.48
    shake=.11
    hud.damage(position,n,true)
    if(stats.hp<=0) {
      stats.hp=100
      position.set(0,0,4)
      immune=3
      hud.flash('復甦')
    }
  }
  function strike(skill,aim) {
    if(skill) {
      if(stats.skill>0)return
      if(stats.ink<40) {
        hud.flash('需四成墨氣')
        return
      }
      stats.ink-=40
      stats.skill=.86
    }
    if(aim) direction.copy(aim)
    else {
      let closest=skill?6:3.6
      for(const e of enemies) {
        const dist=e.position.distanceTo(position)
        if(e.hp>0 && dist<closest && dist>.01) {
          closest=dist
          direction.subVectors(e.position,position).normalize()
        }
      }
    }
    const kind=skill?3:combo
    if(!skill) {
      combo=(combo+1)%3
      windowLeft=.95
    }
    cool=skill?.82:.33
    impact.copy(position)
    if(skill) impact.addScaledVector(direction,1.5)
    arc.start(impact,direction,kind,partner)
    spray.copy(impact)
    if(!skill)spray.addScaledVector(direction,2.2)
    drops.burst(spray,skill?[...partner.palette,'#fbe785']:brushColors)
    for (const e of enemies) {
      if(e.hp<=0||e.state==='appear')continue
      delta.subVectors(e.position,impact)
      if(delta.length() > [3.45,3.45,3.9,5.75][kind]) continue
      if(delta.lengthSq()<.001) delta.copy(direction)
      delta.normalize()
      if(!skill && delta.dot(direction)<(kind===2?-.93:-.11))continue
      const interrupt=skill && e.state==='charge'
      const n=[16,20,29,86][kind]
      if(interrupt) {
        freeze=.07
        shake=.21
        hud.flash('破')
      }
      e.hurt(n,delta,interrupt,skill)
      if(e.hp<=0)drops.burst(e.position,smokeColors,true)
      hud.damage(e.position,n,false)
      if(!skill) stats.ink=Math.min(100,stats.ink+20)
      peace=0
    }
  }
  function act(action,aim) {
    if(freeze>0)return
    if(action==='step' && stats.dash<=0) {
      dashDir.copy(hud.move.lengthSq()?hud.move:direction).normalize()
      dash=.19
      stats.dash=1.1
      immune=Math.max(immune,.29)
    } else if(action==='skill') {
      queued=false
      strike(true)
    } else if(action==='attack') {
      if(cool<=0)strike(false,aim)
      else if(cool<.2) {
        queued=true
        queuedAim=aim
      }
    }
  }
  function update(dt,time) {
    if(freeze>0) {
      const paused=Math.min(dt,freeze)
      freeze-=paused
      dt-=paused
      if(dt<=0)return 0
    }
    cool-=dt
    if((windowLeft-=dt)<=0)combo=0
    if(queued && cool<=0) {
      queued=false
      strike(false,queuedAim)
    }
    stats.dash=Math.max(0,stats.dash-dt)
    stats.skill=Math.max(0,stats.skill-dt)
    immune-=dt
    shake=Math.max(0,shake-dt)
    const moving=hud.move.lengthSq()>.001
    if(dash>0) {
      position.addScaledVector(dashDir,Math.min(dt,dash)*18)
      dash-=dt
    } else if(moving) {
      direction.copy(hud.move).normalize()
      position.addScaledVector(hud.move,dt*5.5)
    }
    position.clampScalar(-20,20)
    for(const enemy of enemies)enemy.update(dt,time,position,hit)
    if((peace+=dt)>4 && !enemies.some(e=>['charge','lunge','alert'].includes(e.state))) {
      stats.hp=Math.min(100,stats.hp+dt*5)
    }
    dive.copy(impact)
    dive.y=.32+Math.max(0,stats.skill-.51)*5
    player.update(dt,time,moving,dash>0,stats.skill>.42?dive:null)
    arc.update(dt)
    drops.update(dt)
    hud.refresh(stats,time)
    return shake
  }
  return {
    act, update, stats, enemies,
    equip(s) {
      queued=false
      partner=s
      player.equip(s)
    },
  }
}
