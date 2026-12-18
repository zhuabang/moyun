export function brushPad(canvas) {
  const ctx = canvas.getContext('2d')
  const strokes = []
  let active, last
  function reset() {
    active = null
    strokes.length = 0
    canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(devicePixelRatio,2))
    ctx.setTransform(canvas.width,0,0,canvas.width,0,0)
    ctx.lineCap = 'round'
  }
  function paint(e) {
    const rect = canvas.getBoundingClientRect()
    const p = { x:(e.clientX-rect.left)/rect.width, y:(e.clientY-rect.top)/rect.height, t:e.timeStamp }
    strokes.at(-1).push(p)
    last ??= p
    const speed = Math.min(1,Math.hypot(p.x-last.x,p.y-last.y)*300/Math.max(4,p.t-last.t))
    const width = .046-.029*speed
    const angle = Math.atan2(p.y-last.y,p.x-last.x)
    const nx = -Math.sin(angle), ny = Math.cos(angle)
    ctx.strokeStyle = speed>.65 ? '#14232a80' : '#102326ef'
    for (let i=-7;i<=7;i++) {
      if (speed>.65 && Math.random()<.34) continue
      const shift = i*width/14
      ctx.lineWidth = width*(speed>.65 ? .065 : .18)
      ctx.beginPath()
      ctx.moveTo(last.x+shift*nx,last.y+shift*ny)
      ctx.lineTo(p.x+shift*nx+.0001,p.y+shift*ny)
      ctx.stroke()
    }
    if (speed>.72) {
      ctx.fillStyle = '#142628ae'
      ctx.beginPath()
      ctx.arc(p.x+(Math.random()-.5)*.12,p.y+(Math.random()-.5)*.12,Math.random()*.005,0,7)
      ctx.fill()
    }
    last = p
  }
  canvas.onpointerdown = e => {
    if (!e.isPrimary || active != null) return
    canvas.setPointerCapture(e.pointerId)
    active = e.pointerId
    last = null
    strokes.push([])
    paint(e)
  }
  canvas.onpointermove = e => { if (active === e.pointerId) paint(e) }
  canvas.onpointerup = canvas.onlostpointercapture = canvas.onpointercancel = e => {
    if (active === e.pointerId) active = null
  }
  return { reset, strokes }
}

export function vortex(canvas, palette, done) {
  const ink = document.createElement('canvas')
  ink.width = ink.height = canvas.width
  ink.getContext('2d').drawImage(canvas,0,0)
  const ctx = canvas.getContext('2d')
  const dots = Array.from({length:100},()=>[Math.random()*6.28,.23+Math.random()*.46,Math.random()*.016])
  const colors = [...palette,'#ebba52','#fffde4']
  const start = performance.now()
  function draw(now) {
    const t = Math.min(1,(now-start)/1400)
    ctx.clearRect(0,0,1,1)
    ctx.save()
    ctx.translate(.5,.5)
    ctx.rotate(t*t*30)
    const size = Math.max(0,1-t*2)
    if (size) ctx.drawImage(ink,-size/2,-size/2,size,size)
    if (t<.63) {
      const r = Math.min(.24,t*.68)
      for (const [a,b] of [['#132629','#fffbe7'],['#fffbe7','#132629']]) {
        ctx.rotate(Math.PI)
        ctx.fillStyle = a
        ctx.beginPath()
        ctx.arc(0,0,r,-Math.PI/2,Math.PI/2)
        ctx.arc(0,r/2,r/2,Math.PI/2,-Math.PI/2)
        ctx.arc(0,-r/2,r/2,Math.PI/2,-Math.PI/2,true)
        ctx.fill()
        ctx.fillStyle = b
        ctx.beginPath()
        ctx.arc(0,r/2,r*.11,0,7)
        ctx.fill()
      }
    } else {
      const f = (t-.63)/.37
      ctx.globalAlpha = 1-f
      for (const [i,[angle,r,w]] of dots.entries()) {
        ctx.strokeStyle = colors[i%4]
        ctx.lineWidth = w+.002
        ctx.beginPath()
        ctx.arc(0,0,.12+r*Math.sqrt(f),angle,angle+.07+w*31)
        ctx.stroke()
      }
    }
    ctx.restore()
    if (t<1) requestAnimationFrame(draw)
    else done()
  }
  requestAnimationFrame(draw)
}
