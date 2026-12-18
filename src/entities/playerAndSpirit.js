import * as T from 'three'
import {paint,billboard,horizontal} from '../scenes/painting.js'

function swordsman(c,path,oval) {
  const ink='#0c2024'
  path('M104 170L88 237 72 247 106 247 128 188 149 239 175 244 156 173Z',ink)
  path('M104 95Q98 157 30 204L74 197 47 217Q125 212 159 178L150 114Z','#173d40',ink,4)
  path('M114 115Q126 166 86 202L151 189 159 207 170 184 142 107Z','#dfdcc3',ink,3)
  path('M101 122L74 178 116 149 140 162 165 159 153 119Z',ink)
  path('M99 104Q81 153 63 169L91 164 133 111Z','#416c68')
  path('M129 103L148 147 181 160 189 134 152 110Z','#184c4a',ink,4)
  path('M148 178L242 85 207 135 153 182Z','#eaf6ef',ink,2)
  path('M168 151L183 169M144 183L172 163',null,'#9a6432',7)
  oval(125,85,30,33,ink)
  path('M131 84L154 79 150 102 137 108Z','#ebbe86')
  path('M143 91L151 88',null,ink,3)
  path('M150 105Q72 115 58 87L9 118 55 103 20 134 104 114 147 123Z','#b63421')
  path('M39 90L123 23 216 74Q135 63 39 90Z','#443920',ink,6)
  path('M36 87Q124 42 216 74Q84 113 36 87Z',ink)
  for(let i=0;i<21;i++) {
    const x=47+i*8
    path('M123 27L'+x+' '+(64+Math.abs(x-150)*.19),null,'#d6ac65',1.9)
  }
  path('M36 86Q123 50 215 73',null,'#eac886',4)
  oval(122,23,9,5,ink)
}

function familiar(spirit) {
  const [dark,light] = spirit.palette
  return paint((c,path,oval)=>{
    c.shadowBlur=12
    c.shadowColor=light
    if(spirit.id==='dragon') {
      path('M10 167C96 226 117 113 47 129S125 243 166 102',null,dark,29)
      path('M12 167C96 226 117 113 47 129S125 243 166 102',null,light,5)
      path('M133 135L110 69 139 80 135 27 176 69 224 34 199 84 246 113 215 138 162 125Z',dark)
      path('M175 93L205 99 192 107Z','#fff4ac')
    } else if(spirit.id==='bird') {
      path('M132 132Q48 87 10 23L29 109 9 91Q26 167 103 159L41 226 112 186 90 239Q164 217 165 144Q240 103 242 15L211 48 206 20 151 117 158 77 184 73 141 57Z',dark,light,3)
      path('M36 82L121 151 86 139M207 75L147 147',null,light,7)
    } else if(spirit.id==='turtle') {
      oval(112,151,89,53,dark)
      for(const x of [50,152]) oval(x,194,23,14,dark)
      oval(209,148,32,30,dark)
      oval(223,142,6,6,light)
      path('M26 165L193 165M76 161L65 122 111 99 154 122 141 161M65 122L43 123M154 122L173 123',null,light,6)
    } else {
      const fox=spirit.id==='fox'
      if(fox) for(let j=0;j<9;j++) {
        c.save()
        c.translate(115,161)
        c.rotate(j*.27-.7)
        path('M0 0Q-104 24 -99 -38Q-54 -34 0 0',dark,light,3)
        c.restore()
      }
      else path('M100 117Q39 79 66 18L92 58 104 30 138 111 191 33 190 59 223 15Q230 73 185 121Z',dark,light,4)
      oval(123,170,61,38,dark)
      path('M109 130L90 66 144 100 207 66 192 132 152 176Z',fox?dark:'#f5efd7',dark,5)
      path('M114 120L144 131 138 140ZM183 120L158 131 163 140Z',fox?light:dark)
      path('M86 174L65 211M150 173L167 209',null,dark,14)
    }
  })
}

export function createPlayer(scene,position) {
  const hero = billboard(scene,paint(swordsman),2.22)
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
  let step=0
  function equip(spirit) {
    aura.material.color.set(spirit.palette[1])
    pet.material.map?.dispose()
    pet.material.map=familiar(spirit)
    pet.material.needsUpdate=true
    pet.position.copy(position).add(new T.Vector3(-1,1,1))
  }
  function update(dt,time,moving,dashing,dive) {
    const height = Math.abs(position.x)<1.23 && Math.abs(position.z)<2.7 ? .28 : .06
    hero.position.copy(position)
    hero.position.y=height+(moving?.11*Math.abs(Math.sin(time*12)):0)
    shadow.position.copy(position)
    shadow.position.y=height
    if(Math.abs(direction.x)>.02) hero.scale.x=Math.sign(direction.x)*2.22
    hero.material.rotation = direction.x*-.08+(dashing?-.24*direction.x:0)
    step-=dt
    if ((moving||dashing) && step<=0) {
      const t=trail.find(t=>t.life<=0)
      if (t) {
        t.life=.46
        t.ghost.position.copy(hero.position)
        t.ghost.scale.copy(hero.scale)
        t.strong=dashing
        t.ring.position.copy(shadow.position)
        t.ring.material.color.set(dashing?'#ffffd2':'#35575a')
      }
      step=dashing?.035:.12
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
    if (dive) pet.position.copy(dive)
    else pet.position.lerp(target,1-Math.exp(-dt*5))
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
