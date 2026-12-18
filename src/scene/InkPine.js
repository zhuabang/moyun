import { CanvasTexture, Mesh, PlaneGeometry, MeshBasicMaterial } from 'three'

// A foreground pine, built from crooked limbs and fans of individual needles.
export function makePine(random) {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 720
  const ctx = canvas.getContext('2d')
  const ink = '#061d1e'

  function stroke(x,y,u,v,width,color) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(u,v)
    ctx.stroke()
  }

  function tuft(x,y,size) {
    for (let j=0;j<26;j++) {
      const a = random()*Math.PI*2
      const r = Math.sqrt(random())*size
      const u = x+r*Math.cos(a), v = y+r*.42*Math.sin(a)
      stroke(x,y+18,u,v,3,ink)
      const color = random()<.23 ? '#13322af0' : '#061d1ee8'
      for (let i=0;i<44;i++) {
        const angle = random()*4-.48
        const length = 7+random()*22
        stroke(u,v,u+length*Math.cos(angle),v-length*Math.sin(angle),.7+random()*1.8,color)
      }
    }
  }

  function bough(x,y,u,v,width,level) {
    const mx = (x+u)*.5+(random()-.5)*width*2
    const my = (y+v)*.5+(random()-.5)*width*2
    stroke(x,y,mx,my,width,ink)
    stroke(mx,my,u,v,width*.73,ink)
    stroke(x,y-width*.34,mx,my-width*.34,width*.1,'#42605780')
    if (level>0) {
      bough(mx,my,mx-20-random()*80,my-random()*93,width*.39,level-1)
      bough(u,v,u-30-random()*95,v+random()*55-54,width*.54,level-1)
    } else tuft(u,v,38+random()*58)
  }
  ctx.lineCap = 'round'
  bough(990,660,635,395,68,2)
  bough(666,407,439,420,28,2)
  bough(885,568,766,209,37,2)
  bough(976,656,676,585,34,2)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = 'srgb'
  const pine = new Mesh(new PlaneGeometry(2,2),new MeshBasicMaterial({
    map: texture, transparent: true, depthTest: false, depthWrite: false,
  }))
  pine.renderOrder = 1
  return pine
}
