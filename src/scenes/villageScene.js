import * as T from 'three'
import { terrain } from './terrain.js'
import { createPlayer } from '../entities/playerAndSpirit.js'
import { combatSystem } from '../systems/combatSystem.js'
import { combatHud } from '../ui/combatHud.js'

export function createVillage(shared,exit) {
  const scene=new T.Scene()
  scene.background=new T.Color()
  scene.fog=new T.FogExp2(scene.background,.018)
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,85)
  camera.rotation.x=-Math.PI/4
  const position=new T.Vector3(0,0,4)
  const center=position.clone()
  const tint=terrain(scene,shared,{value:position})
  const player=createPlayer(scene,position)
  const hud=combatHud(camera,exit)
  const combat=combatSystem(scene,player,hud)
  const motes=new T.BufferAttribute(new Float32Array(144),3)
  const dust=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
    size:.065,color:'#fff2af',transparent:true,opacity:.84,fog:false,depthWrite:false,
  }))
  dust.geometry.setAttribute('position',motes)
  dust.frustumCulled=false
  scene.add(dust)
  let time=0
  function frame(renderer,dt) {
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
    const shake=combat.update(dt,time)
    center.lerp(position,1-Math.exp(-8*dt))
    camera.position.set(center.x+Math.sin(time*147)*shake,14,center.z+14+Math.cos(time*128)*shake)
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
    enter(partner){ combat.equip(partner);hud.attach(partner,combat.act) },
    leave(){ hud.detach() },
  }
}
