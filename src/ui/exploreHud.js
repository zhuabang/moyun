import * as T from 'three'
import { stream } from '../scenes/terrain.js'
import './explore.css'

export function exploreHud(exit,practice) {
  const root=document.createElement('div')
  root.id='village'
  root.hidden=true
  root.innerHTML=`
    <button id="back">‹　歸返山水</button>
    <button id="practice">演練對戰</button>
    <div id="map"><canvas width="208" height="208"></canvas>山河圖</div>
    <div id="stick" hidden><i></i></div>
    <div id="travel"><strong></strong>　<span></span></div>`
  document.body.append(root)
  const find=q=>root.querySelector(q)
  const stick=find('#stick'), knob=find('#stick i')
  const move=new T.Vector3(),keys=new Set()
  const fog=document.createElement('canvas')
  fog.width=fog.height=208
  const trail=fog.getContext('2d'), map=find('canvas').getContext('2d')
  let listener,joy,lastX,lastZ
  function reveal({x,z}) {
    const a=Math.round(104+x*4.6),b=Math.round(104+z*4.6)
    if(a===lastX&&b===lastZ)return
    lastX=a;lastZ=b
    trail.fillStyle='#f2ead3'
    trail.beginPath();trail.arc(a,b,28,0,7);trail.fill()
    map.clearRect(0,0,208,208)
    map.drawImage(fog,0,0)
    map.globalCompositeOperation='source-atop'
    map.strokeStyle='#2d7a78'
    map.lineWidth=14
    map.beginPath()
    for(let i=0;i<=208;i+=2)map.lineTo(i,104+4.6*stream((i-104)/4.6))
    map.stroke()
    map.fillStyle='#704d39'
    map.fillRect(98,91,12,26)
    map.globalCompositeOperation='source-over'
    map.beginPath();map.arc(a,b,7,0,7);map.fillStyle='#c93b2b';map.fill()
  }
  function keyboard() {
    const down=(a,b)=>Number(keys.has(a)||keys.has(b))
    move.set(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),0,down('KeyS','ArrowDown')-down('KeyW','ArrowUp')).normalize()
  }
  function release() {
    keys.clear()
    move.setScalar(0)
    joy=null
    stick.hidden=true
  }
  function attach(partner) {
    root.hidden=false
    find('strong').textContent=partner.name
    listener=new AbortController()
    const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:listener.signal})
    on(find('#back'),'click',exit)
    on(find('#practice'),'click',practice)
    on(window,'blur',release)
    on(document,'visibilitychange',release)
    on(window,'keydown',e=>{
      if(e.code==='Escape')return exit()
      keys.add(e.code)
      if(!joy)keyboard()
    })
    on(window,'keyup',e=>{keys.delete(e.code);if(!joy)keyboard()})
    on(root,'pointerdown',e=>{
      if(e.target.closest('button')||joy||e.clientX>innerWidth/2)return
      joy={id:e.pointerId,x:e.clientX,y:e.clientY}
      root.setPointerCapture(joy.id)
      stick.hidden=false
      stick.style.left=joy.x+'px'
      stick.style.top=joy.y+'px'
      knob.style.transform=''
    })
    on(root,'pointermove',e=>{
      if(joy?.id!==e.pointerId)return
      move.set((e.clientX-joy.x)/42,0,(e.clientY-joy.y)/42).clampLength(0,1)
      knob.style.transform='translate('+move.x*34+'px,'+move.z*34+'px)'
    })
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(root,type,e=>{
      if(joy?.id===e.pointerId){joy=null;stick.hidden=true;keyboard()}
    })
  }
  function update(position,label) {
    reveal(position)
    const status=find('span')
    if(status.textContent!==label)status.textContent=label
  }
  return {move,attach,update,detach(){listener?.abort();release();root.hidden=true}}
}
