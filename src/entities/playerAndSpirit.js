import * as T from 'three'
import {paint,billboard,horizontal} from '../scenes/painting.js'

import {portrait} from './portraits.js'
import { stream } from '../scenes/terrain.js'

export function wanderer(c,path,oval,withBrush=true) {
  const ink='#10272a'
  // 224 units from crown to sole, head height 33.
  path('M98 172L93 230 78 241 111 241 131 179 144 235 171 241 150 169Z',ink)
  path('M104 62Q119 115 36 203L71 196 42 219Q111 214 138 170L156 211 178 196 149 67Z','#2D7A78',ink,6)
  path('M124 60L108 107 131 123 85 203 144 178 170 198 143 99 151 74Z','#f2ead3',ink,4)
  path('M99 66Q95 127 50 142L94 142 127 74M139 70L169 142 190 118 153 68Z','#21464b',ink,5)
  path('M105 110L151 105M63 195L105 177',null,'#e8c574',4)
  path('M114 31Q80 128 24 85Q93 101 103 27Z',ink)
  oval(128,37,17,17,ink)
  oval(135,40,10,13,'#f0bf84')
  oval(117,16,10,10,ink)
  path('M110 34Q118 7 147 34L128 31 120 57Z',ink)
  path('M146 53Q83 70 30 40L6 58 33 51 21 69 66 59 146 68Z','#c93b2b')
  if (withBrush) floatingBrush(c,path)
}
function floatingBrush(c,path) {
  const ink='#10272a'
  path('M186 142L223 43',null,ink,8)
  path('M189 134L199 110',null,'#e8c574',9)
  path('M194 132Q202 149 166 176Q179 156 183 131Z',ink)
}

export function createPlayer(scene,position) {
  const hero = billboard(scene,paint((c,path,oval)=>wanderer(c,path,oval,false)),2.65)
  const brush = billboard(scene,paint(floatingBrush),2.65,2.65,4)
  const pet = billboard(scene,null,1.76,1.76,4)
  const aura = billboard(scene,paint((c,p,oval)=>{
    const halo=c.createRadialGradient(128,128,1,128,128,128)
    halo.addColorStop(0,'#ffffffcd')
    halo.addColorStop(1,'#ffffff00')
    oval(128,128,128,128,halo)
  },128),2.65,2.65,2)
  aura.center.y=.5
  const direction = new T.Vector3(0,0,-1)
  const target = new T.Vector3()
  const gold = new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xffdc71,size:.075,fog:false}))
  const sparks = new T.BufferAttribute(new Float32Array(36),3)
  gold.geometry.setAttribute('position',sparks)
  gold.frustumCulled=false
  scene.add(gold)
  const shade=paint((c,p,oval)=>oval(128,128,123,98,'#0a202688'),64)
  const shadow=horizontal(scene,new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),1.38,.85)
  const trail = Array.from({length:7},()=>{
    const ghost=billboard(scene,hero.material.map,2.22,2.22,2)
    const ring=horizontal(scene,new T.MeshBasicMaterial({transparent:true,depthWrite:false}),1)
    ring.geometry.dispose()
    ring.geometry=new T.RingGeometry(.46,.5,30)
    return {ghost,ring,life:0}
  })
  let step=0,movement,waiting=false
  function equip(spirit) {
    aura.material.color.set(spirit.palette[1])
    movement=spirit.movement
    pet.material.map=portrait(spirit).texture
    pet.material.needsUpdate=true
    pet.position.copy(position).add(new T.Vector3(-1,1,1))
  }
  function update(dt,time,moving,swimming) {
    const height = Math.abs(position.x)<1.23 && Math.abs(position.z)<2.7 ? .28 : .06
    hero.position.copy(position)
    hero.position.y=height-(swimming?.86:0)+(moving?.11*Math.abs(Math.sin(time*12)):0)
    shadow.position.copy(position)
    shadow.position.y=height
    if(Math.abs(direction.x)>.02) hero.scale.x=Math.sign(direction.x)*2.65
    hero.material.rotation = direction.x*-.08
    brush.position.copy(hero.position)
    brush.position.y+=.22+.14*Math.sin(time*3)
    brush.scale.x=hero.scale.x
    brush.material.rotation=.09*Math.sin(time*2)
    step-=dt
    if ((moving||swimming) && step<=0) {
      const t=trail.find(t=>t.life<=0)
      if (t) {
        t.life=.46
        t.ghost.position.copy(hero.position)
        t.ghost.scale.copy(hero.scale)
        t.strong=swimming
        t.ring.position.copy(shadow.position)
        t.ring.material.color.set(swimming?'#ffffd2':'#35575a')
      }
      step=swimming?.035:.12
    }
    for(const t of trail) {
      t.life-=dt
      t.ghost.visible=t.ring.visible=t.life>0
      if(t.life<=0) continue
      t.ghost.material.opacity=t.life*(t.strong?.92:.31)
      t.ring.scale.setScalar(1.32-2.4*t.life)
      t.ring.material.opacity=t.life
    }
    target.copy(position).addScaledVector(direction,-1.19)
    target.x+=direction.z*1.52
    target.z-=direction.x*1.52
    target.y=.84+.16*Math.sin(time*3)
    const onShore=movement==='land'
    const bank=point=>{
      if(Math.abs(point.x)<=1.15)return
      const z=stream(point.x)
      if(Math.abs(point.z-z)<1.9)point.z=z+(position.z>stream(position.x)?1:-1)*1.9
    }
    if(swimming&&onShore&&!waiting)bank(pet.position)
    if(!swimming&&waiting) {
      pet.position.copy(position)
      bank(pet.position)
    }
    waiting=swimming&&onShore
    if (!waiting) {
      if(onShore){target.y=.15;bank(target)}
      if(movement==='fly')target.y+=.5
      pet.position.lerp(target,1-Math.exp(-dt*5))
    }
    pet.scale.y=1.76+.1*Math.sin(time*5)
    aura.position.copy(pet.position)
    aura.position.y+=.86
    gold.position.copy(pet.position)
    for(let i=0;i<12;i++) {
      const a=time*2+i*13.7
      sparks.setXYZ(i,Math.cos(a)*.84,(i*.39+time*.66)%1.56,Math.sin(a)*.71)
    }
    sparks.needsUpdate=true
  }
  return {equip,update,position,direction,hero}
}
