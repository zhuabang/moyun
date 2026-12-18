import * as T from 'three'

// All artwork uses a 256-unit design grid. Rasterize once, reuse across instances.
export function paint(draw, size = 256) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  c.scale(size/256,size/256)
  c.lineCap = 'round'
  const path = (d,fill,line,width=1) => {
    const p = new Path2D(d)
    if (fill) { c.fillStyle = fill; c.fill(p) }
    if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(p) }
  }
  const oval = (x,y,w,h,color,angle=0) => {
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,Math.PI*2)
    c.fillStyle = color
    c.fill()
  }
  draw(c,path,oval)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function billboard(scene, map, width, height=width, order=3) {
  const obj = new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,fog:false}))
  obj.scale.set(width,height,1)
  obj.center.y = 0
  obj.renderOrder = order
  scene.add(obj)
  return obj
}

export function horizontal(scene, material,w,h=w) {
  const obj = new T.Mesh(new T.PlaneGeometry(w,h),material)
  obj.rotation.x = -Math.PI/2
  scene.add(obj)
  return obj
}

export function cottage(c,path,oval) {
  const dark = '#172e30'
  c.fillStyle = '#e1d5b5'
  c.fillRect(37,108,182,135)
  c.fillStyle = '#927c59'
  c.fillRect(37,113,182,34)
  c.fillStyle = dark
  c.fillRect(102,150,52,94)
  c.fillRect(27,235,203,11)
  for (const x of [42,97,159,213]) c.fillRect(x-4,120,8,119)
  for (const x of [54,171]) {
    c.fillStyle = '#f8c475'
    c.fillRect(x,163,34,45)
    c.fillStyle = '#594536'
    for(let i=0;i<=4;i++) c.fillRect(x+i*8,162,2,48)
    for(let i=0;i<=3;i++) c.fillRect(x,162+i*15,34,3)
  }
  for(const [y,s] of [[-12,.77],[40,1]]) {
    c.save()
    c.translate(128,y)
    c.scale(s,1)
    path('M-127 53 Q-64 76 -56 17 L56 17 Q70 73 127 53 L111 93 Q0 106 -111 93Z',dark)
    for(let i=-10;i<=10;i++) {
      c.strokeStyle = '#6b807c'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(i*5.5,20)
      c.quadraticCurveTo(i*7,86,i*11.8,80-i*i*.12)
      c.stroke()
    }
    path('M-124 60 Q0 112 124 60 M-65 8 Q0 32 65 8',null,'#0a2024',6)
    path('M-122 68 Q0 114 122 68',null,'#baac80',2)
    c.restore()
  }
  for (const x of [24,232]) {
    c.fillStyle=dark
    c.fillRect(x-1,125,2,68)
    c.shadowBlur=18
    c.shadowColor='#ff9c43'
    oval(x,161,13,19,'#b63922')
    oval(x,161,7,17,'#fb8642')
    c.shadowBlur=0
    c.fillRect(x-7,140,14,5)
    c.fillRect(x-7,178,14,4)
  }
  c.fillStyle = '#edda99'
  c.font = 'bold 17px serif'
  c.fillText('竹溪',111,144)
}

export function bamboo(c,path,oval) {
  const green = '#153e36'
  for(let i=0;i<10;i++) {
    const y=256-i*26
    c.fillStyle = green
    c.fillRect(124+i*.28,y-25,8-i*.55,26)
    c.fillStyle='#8a9e67'
    c.fillRect(125+i*.28,y-25,1.5,25)
    oval(128,y-24,5-i*.23,1.2,'#0e2622')
    if (i<2) continue
    c.save()
    c.translate(128,y-24)
    c.scale(i%2?1:-1,1)
    const len = 46+Math.random()*45
    path('M0 0 Q32 -20 '+len+' -14',null,green,1.4)
    for(let j=0;j<17;j++) {
      c.save()
      const t = Math.random()
      c.translate(len*t,-36*t+22*t*t)
      c.rotate((Math.random()-.51)*2.8)
      c.scale(.5+Math.random()*.65,.65+Math.random()*.7)
      path('M0 0 Q12 -9 36 6 Q16 3 0 0',j%4 ? green : '#51754a')
      c.restore()
    }
    c.restore()
  }
}
