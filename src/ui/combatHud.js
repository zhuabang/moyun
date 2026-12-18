import * as T from 'three'
import './combat.css'

function orb(canvas,red) {
  const ctx=canvas.getContext('2d')
  canvas.width=canvas.height=112
  ctx.scale(2,2)
  const color=ctx.createLinearGradient(0,0,12,56)
  color.addColorStop(0,red?'#f35c31':'#46c6b7')
  color.addColorStop(1,red?'#740e16':'#031c28')
  return (amount,time) => {
    ctx.clearRect(0,0,56,56)
    ctx.fillStyle=color
    for(let layer=0;layer<2;layer++){
      ctx.globalAlpha=layer?.96:.55
      ctx.beginPath()
      ctx.moveTo(0,56)
      for(let i=0;i<=56;i+=2) {
        ctx.lineTo(i,56-amount*.56+2*Math.sin(time*3+i*.12+layer*3))
      }
      ctx.lineTo(56,56)
      ctx.fill()
    }
    ctx.globalAlpha=1
    ctx.fillStyle='#fff6db'
    ctx.textAlign='center'
    ctx.font='bold 16px serif'
    ctx.shadowColor='#06100c'
    ctx.shadowBlur=5
    ctx.fillText(Math.floor(amount),28,34)
    ctx.shadowBlur=0
  }
}

export function combatHud(camera,exit) {
  const root=document.createElement('div')
  root.id='village'
  root.hidden=true
  root.innerHTML=`
    <button id="back">‹　歸返山水</button>
    <div class="place">竹溪村</div>
    <div id="stick" hidden><i></i></div>
    <div id="seals">
      <button data-act="skill">引靈<br>破陣</button>
      <button data-act="step">墨步</button>
      <button data-act="attack">揮毫</button>
    </div>
    <div id="vitals">
      <canvas aria-label="血氣"></canvas>
      <div><strong></strong><small></small></div>
      <canvas aria-label="墨氣"></canvas>
    </div>
    <div id="shatter"></div>`
  document.body.append(root)
  const find=s=>root.querySelector(s)
  const stick=find('#stick'), knob=find('#stick i')
  const [hp,ink]=[...root.querySelectorAll('canvas')].map((c,i)=>orb(c,!i))
  const skill=find('[data-act=skill]'),step=find('[data-act=step]'),status=find('small')
  const move=new T.Vector3(), projected=new T.Vector3()
  const keys=new Set()
  let listeners,joy,swipe
  function keyboard() {
    const down=(a,b)=>Number(keys.has(a)||keys.has(b))
    move.set(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),0,down('KeyS','ArrowDown')-down('KeyW','ArrowUp')).normalize()
  }
  function release() {
    keys.clear()
    move.setScalar(0)
    joy=swipe=null
    stick.hidden=true
  }
  function attach(partner,act) {
    root.hidden=false
    find('strong').textContent=partner.name
    listeners=new AbortController()
    const on=(element,name,fn)=>element.addEventListener(name,fn,{signal:listeners.signal})
    on(find('#back'),'click',exit)
    on(window,'blur',release)
    on(document,'visibilitychange',release)
    const actions={KeyJ:'attack',KeyK:'step',KeyL:'skill',Space:'attack'}
    on(window,'keydown',e=>{
      if(e.code==='Escape')return exit()
      if(actions[e.code]){
        e.preventDefault()
        if(!e.repeat)act(actions[e.code])
        return
      }
      keys.add(e.code)
      if(!joy)keyboard()
    })
    on(window,'keyup',e=>{keys.delete(e.code);if(!joy)keyboard()})
    on(root,'click',e=>{
      // Keyboard and accessibility activation have no preceding pointer event.
      if(e.detail===0 && e.target.dataset.act)act(e.target.dataset.act)
    })
    on(root,'pointerdown',e=>{
      const button=e.target.closest('button')
      if(button) {
        if(button.dataset.act)act(button.dataset.act)
        return
      }
      const p={id:e.pointerId,x:e.clientX,y:e.clientY}
      root.setPointerCapture(p.id)
      if(p.x<innerWidth/2) {
        if(joy)return
        joy=p
        stick.hidden=false
        stick.style.left=p.x+'px'
        stick.style.top=p.y+'px'
        knob.style.transform=''
      } else swipe=p
    })
    on(root,'pointermove',e=>{
      if(joy?.id===e.pointerId) {
        move.set((e.clientX-joy.x)/42,0,(e.clientY-joy.y)/42).clampLength(0,1)
        knob.style.transform='translate('+move.x*34+'px,'+move.z*34+'px)'
      } else if(swipe?.id===e.pointerId) {
        const dir=new T.Vector3(e.clientX-swipe.x,0,e.clientY-swipe.y)
        if(dir.length()>24){swipe=null;act('attack',dir.normalize())}
      }
    })
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(root,type,e=>{
      if(joy?.id===e.pointerId){joy=null;stick.hidden=true;keyboard()}
      if(swipe?.id===e.pointerId)swipe=null
    })
  }
  function refresh(s,t) {
    hp(s.hp,t)
    ink(s.ink,t)
    const ready=s.ink>=40 && !s.skill
    skill.classList.toggle('ready',ready)
    step.classList.toggle('cool',s.dash>0)
    const label=ready?'共鳴就緒':s.skill?'破陣中':'蓄墨中'
    if(status.textContent!==label)status.textContent=label
  }
  function damage(point,n,isPlayer) {
    projected.copy(point)
    projected.y+=1.65
    projected.project(camera)
    const el=document.createElement('b')
    el.className='damage'
    el.textContent='−'+n
    el.style.left=(50+projected.x*50)+'%'
    el.style.top=(50-projected.y*50)+'%'
    el.style.color=isPlayer?'#ec4527':'#fff3b3'
    root.append(el)
    el.animate([{transform:'translateY(0) scale(1.3)'},{transform:'translateY(-54px)',opacity:0}],700).onfinish=()=>el.remove()
  }
  function flash(word) {
    const el=find('#shatter')
    el.classList.toggle('hint',word.length>2)
    el.textContent=word
    el.animate([{opacity:1,transform:'scale(1.6)'},{opacity:1,offset:.6},{opacity:0,transform:'scale(.86)'}],760)
  }
  return {move,attach,damage,flash,refresh,detach(){listeners?.abort();release();root.hidden=true}}
}
