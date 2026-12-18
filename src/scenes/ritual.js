import { wanderer } from '../entities/playerAndSpirit.js'
import { paint } from './painting.js'

// The caster appears only before initiative is resolved.
export function ritual(canvas,mantra,art) {
  const actor=paint(wanderer)
  const ctx=canvas.getContext('2d')
  canvas.width=canvas.height=Math.min(840,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)))
  ctx.scale(canvas.width/400,canvas.width/400)
  ctx.translate(200,200)
  return new Promise(resolve=>{
    const start=performance.now()
    function frame(now) {
      const t=(now-start)/1900
      ctx.clearRect(-200,-200,400,400)
      if(t>=1){actor.dispose();resolve();return}
      ctx.save()
      if(t<.32) {
        ctx.save()
        ctx.translate(-65,0)
        ctx.rotate(Math.sin(t*18)*.13)
        ctx.drawImage(actor.image,-83,-100,172,172)
        ctx.restore()
        ctx.beginPath()
        ctx.arc(28,-24,62,3,3+Math.min(4,t*18))
        ctx.lineWidth=9;ctx.strokeStyle='#172421';ctx.stroke()
        ctx.beginPath()
        ctx.arc(0,-84+Math.max(0,t-.18)*600,8,0,7)
        ctx.fillStyle='#0d2021';ctx.fill()
      } else {
        const r=Math.min(105,10+(t-.32)*420)
        ctx.rotate(t*22)
        ctx.globalAlpha=t>.66?.16:1
        for(const color of ['#142a2a','#fffdf1']) {
          ctx.rotate(Math.PI)
          ctx.fillStyle=color
          ctx.beginPath()
          ctx.arc(0,0,r,-1.57,1.57)
          ctx.arc(0,r/2,r/2,1.57,-1.57)
          ctx.arc(0,-r/2,r/2,1.57,-1.57,true)
          ctx.fill()
          ctx.fillStyle=color==='#142a2a'?'#fffdf1':'#142a2a'
          ctx.beginPath();ctx.arc(0,r/2,r*.105,0,7);ctx.fill()
          for(let i=0;i<20;i++){
            ctx.strokeStyle=color
            ctx.lineWidth=i%3+1
            ctx.beginPath()
            ctx.arc(0,0,r+3*i,i*.05,i*.05+1.3+i%5*.18)
            ctx.stroke()
          }
        }
      }
      ctx.restore()
      if(t>.59&&t<.83) {
        const scale=(t-.59)*900
        ctx.drawImage(art,-scale/2,-scale/2,scale,scale)
      }
      if(t>=.82) {
        ctx.fillStyle='#c93b2b'
        ctx.font='bold 122px serif'
        ctx.textAlign='center'
        ctx.fillText(mantra.word,0,36)
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  })
}

// A transient overlay; coordinates come from actual board cells after layout.
export async function flight(root,el,from,to,event) {
  const rect=node=>node.getBoundingClientRect()
  const a=rect(from),b=rect(to)
  const x=a.x+a.width/2,y=a.y+a.height/2,dx=b.x+b.width/2-x,dy=b.y-y+b.height/2
  const canvas=document.createElement('canvas')
  canvas.className='route'
  const ratio=Math.min(devicePixelRatio,2)
  canvas.width=innerWidth*ratio
  canvas.height=innerHeight*ratio
  root.append(canvas)
  const ctx=canvas.getContext('2d')
  ctx.scale(ratio,ratio)
  const start=performance.now()
  const back=event.type!=='flight'
  const end=event.type==='escape'&&!event.bowl?.5:1
  const apex=Math.min(76,Math.min(y,y+dy)-10)
  el.style.zIndex=12
  await new Promise(resolve=>{
    function frame(now) {
      const t=Math.min(1,(now-start)/520)
      const phase=back?1-Math.abs(2*t-1):t
      const v=phase*end
      const px=dx*v,py=dy*v-4*apex*v*(1-v)
      el.style.transform='translate('+px+'px,'+py+'px) rotate('+(event.bowl?t*720:0)+'deg) scale('+ (1+.21*Math.sin(t*Math.PI))+','+(1-.16*Math.sin(t*Math.PI))+')'
      ctx.clearRect(0,0,innerWidth,innerHeight)
      for(let i=0;i<11;i++) {
        const f=Math.max(0,v-.018*i)
        ctx.fillStyle=i%2?'#0d343562':'#fff6d4b5'
        ctx.fillRect(x+dx*f-12,y+dy*f-4*apex*f*(1-f)+(i%4-2)*4,23-i,1.5)
      }
      ctx.strokeStyle='#c93b2b'
      ctx.lineWidth=4
      ctx.beginPath();ctx.ellipse(x+dx*end,y+dy*end,28,14,0,0,7);ctx.stroke()
      for(let i=0;i<5;i++){
        ctx.beginPath()
        ctx.moveTo(x,y+i)
        ctx.quadraticCurveTo(x+dx*v/2,y+(dy/2-2*apex)*v+i*2,x+px,y+py)
        ctx.strokeStyle=['#73411b','#e8c574','#fff1a2','#cc8a27','#fff6d1'][i]
        ctx.lineWidth=i?1:4
        ctx.stroke()
      }
      if(t<1)requestAnimationFrame(frame)
      else resolve()
    }
    requestAnimationFrame(frame)
  })
  el.style.transform=el.style.zIndex=''
  canvas.remove()
}
