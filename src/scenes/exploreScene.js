import { activeSpirit } from '../entities/partner.js'
import * as T from 'three'
import { stream, terrain } from './terrain.js'
import { createPlayer } from '../entities/playerAndSpirit.js'
import { exploreHud } from '../ui/exploreHud.js'
import { createArena } from './battleScene.js'
import { config } from '../systems/combatSystem.js'

export function createExplore(shared,exit,main) {
  const scene=new T.Scene()
  scene.background=new T.Color()
  scene.fog=new T.FogExp2(scene.background,.018)
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,85)
  camera.rotation.x=-Math.PI/4
  const position=new T.Vector3(0,0,4)
  const center=position.clone()
  const tint=terrain(scene,shared,{value:position})
  const player=createPlayer(scene,position)
  const hud=exploreHud(exit,()=>encounter(true))
  const arena=createArena()
  const rules=config.explore
  let companion,remaining
  const water=()=>Math.abs(position.z-stream(position.x))<rules.streamHalfWidth&&Math.abs(position.x)>rules.bridgeHalfWidth
  function resetEncounter() {
    remaining=rules.encounterMin+Math.random()*(rules.encounterMax-rules.encounterMin)
  }
  function encounter(practice) {
    if(arena.open)return
    hud.detach()
    arena.start(companion,practice,reward=>{
      resetEncounter()
      if(reward) {
        main.seal(reward)
        main.dialog.addEventListener('close',()=>{
          companion=activeSpirit()
          player.equip(companion)
          hud.attach(companion)
        },{once:true})
      } else hud.attach(companion)
    })
  }
  const motes=new T.BufferAttribute(new Float32Array(144),3)
  const dust=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
    size:.065,color:'#fff2af',transparent:true,opacity:.84,fog:false,depthWrite:false,
  }))
  dust.geometry.setAttribute('position',motes)
  dust.frustumCulled=false
  scene.add(dust)
  let time=0
  function frame(renderer,dt) {
    if(arena.open)return
    time+=dt
    const aspect=shared.aspect.value
    const h=Math.max(5.7,5.35/aspect)
    if(camera.top!==h || camera.right!==h*aspect) {
      camera.top=h
      camera.bottom=-h
      camera.right=h*aspect
      camera.left=-h*aspect
      camera.updateProjectionMatrix()
    }
    const land=companion.movement==='land'
    const speed=rules.speed*(water()?(companion.movement==='water'?rules.ferry:rules.swim):1)
    const move=hud.move
    const dx=position.x,dz=position.z
    position.addScaledVector(move,speed*dt).clampScalar(-20,20)
    const step=Math.hypot(position.x-dx,position.z-dz)
    if(step)player.direction.copy(move).normalize()
    const swimming=water()
    player.update(dt,time,step>0,swimming)
    hud.update(position,swimming?(land?'游泳 · 岸邊等候':companion.movement==='water'?'涉水渡流':'游泳 · 凌空隨行'):'溪谷同行')
    remaining-=step
    if(remaining<=0)encounter(false)
    center.lerp(position,1-Math.exp(-8*dt))
    camera.position.set(center.x,14,center.z+14)
    const {y,z}=shared.phase.value
    scene.background.setRGB(.8+.15*y-.76*z,.79+.21*y-.71*z,.62+.38*y-.48*z)
    scene.fog.color.copy(scene.background)
    tint()
    for(let i=0;i<48;i++) {
      motes.setXYZ(i,Math.sin(7*i)*9+Math.sin(time+i),4-(i*.74+time*.51)%4,Math.cos(i*31)*13)
    }
    motes.needsUpdate=true
    dust.position.copy(center)
    renderer.render(scene,camera)
  }
  return {
    frame,
    enter(partner){ companion=partner;player.equip(partner);hud.attach(partner);resetEncounter() },
    leave(){ hud.detach() },
  }
}
