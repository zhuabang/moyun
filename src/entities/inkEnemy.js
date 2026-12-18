import * as T from 'three'
import { billboard, horizontal, paint } from '../scenes/painting.js'

export function demonArt() {
  return paint((c,path,oval)=>{
    for(let i=0;i<70;i++) {
      const a=i*.38
      oval(128+72*Math.cos(a),140+71*Math.sin(a),8+Math.random()*20,5+Math.random()*25,'#2b103670',a+.6)
    }
    path('M54 156Q8 94 65 18L79 87 130 73 186 85 206 17Q243 86 207 142Q170 223 81 219Z','#140d21')
    oval(128,149,80,74,'#190e23')
    path('M46 96Q93 51 139 81L93 83 154 91 78 98Z','#513751')
    c.shadowBlur=20
    c.shadowColor='#ff2727'
    path('M59 119L117 145Q91 166 59 119M197 119L139 145Q165 166 197 119','#ff3230','#ff613a',4)
    path('M84 138L106 147M172 138L151 147',null,'#ffeb92',4)
  })
}

export function createEnemy(scene,map,x,z,index) {
  const sprite=billboard(scene,map,1.95)
  const position=new T.Vector3(x,0,z)
  const home=position.clone()
  const aim=new T.Vector3()
  const from=new T.Vector3()
  const warning=horizontal(scene,new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,fog:false,
    map:paint((c,path,oval)=>{
      oval(128,128,124,124,'#e32a1355')
      for(let i=0;i<52;i++){
        c.beginPath()
        c.strokeStyle=i===0?'#b01209':'#da231969'
        c.lineWidth=i===0?5:Math.random()*5
        const a=Math.random()*6.28
        c.arc(128,128,107+Math.random()*16,a,a+(i===0?7:1))
        c.stroke()
      }
    }),
  }),4.2)
  warning.renderOrder=1
  warning.visible=false
  const enemy = { position, hp:145, state:'patrol', timer:0, update, hurt }
  function state(name,duration) {
    enemy.state=name
    enemy.timer=duration
    warning.visible=name==='charge'
  }
  function hurt(amount,dir,interrupt,skill) {
    enemy.hp-=amount
    if(enemy.hp<=0) {
      state('smoke',.46)
      return
    }
    position.addScaledVector(dir,skill?1.45:.12).clampScalar(-20,20)
    if(interrupt) state('stun',2)
    sprite.material.color.set('#ff9073')
  }
  function update(dt,time,player,damage) {
    enemy.timer-=dt
    const t=enemy.timer
    const distance=position.distanceTo(player)
    switch(enemy.state) {
      case 'smoke':
        sprite.material.opacity=Math.max(0,t/.46)
        sprite.scale.setScalar(2+(1-t/.46)*2)
        if(t<=0) state('dead',3.54)
        break
      case 'dead':
        if(t<=0) {
          home.set(...[[-6,0,-8],[8,0,-4],[-7,0,9]][index])
          position.copy(home)
          enemy.hp=145
          state('appear',.45)
        }
        break
      case 'appear':
        sprite.material.opacity=1-Math.max(0,t/.45)
        sprite.scale.setScalar(1.95*sprite.material.opacity)
        if(t<=0) state('patrol',0)
        break
      case 'patrol':
        if(distance<5.4) state('alert',.4)
        else {
          aim.copy(home)
          aim.x+=Math.sin(time*.82+index)*1.62
          aim.z+=Math.cos(time*.94+index)*.9
          position.lerp(aim,1-Math.exp(-dt*1.7))
        }
        break
      case 'alert':
        if(distance>8) state('patrol',0)
        else if (distance>3.25) position.lerp(player,Math.min(1,dt*2.6/distance))
        else if(t<=0) {
          aim.copy(player)
          warning.position.copy(aim)
          warning.position.y=.34
          state('charge',1.1)
        }
        break
      case 'charge':
        warning.material.opacity=.68+.32*Math.sin(t*20)
        if(t<=0) {
          from.copy(position)
          state('lunge',.2)
        }
        break
      case 'lunge':
        position.lerpVectors(from,aim,1-Math.max(0,t/.2))
        if(t<=0) {
          if(position.distanceTo(player)<2.1) damage(16)
          state('rest',1.65)
        }
        break
      case 'stun':
      case 'rest':
        if(t<=0) state('alert',.35)
    }
    sprite.visible=enemy.state!=='dead'
    sprite.position.copy(position)
    sprite.position.y=.29+.13*Math.sin(time*3+index)
    if(enemy.state==='smoke') sprite.position.y+=.46-t
    sprite.material.rotation=enemy.state==='stun'?.32*Math.sin(time*15):0
    sprite.material.color.lerp(white,Math.min(1,dt*7))
  }
  return enemy
}
const white=new T.Color(0xffffff)
