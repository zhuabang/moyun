import { CanvasTexture, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { vertexShader, sky } from './InkSky.js'

// Hand-positioned summits leave an open pass below the sun.
const ranges = [
  [.42,.53,.47,.56,.43,.48,.55,.42,.35,.42,.32,.23,.18,.22,.29,.38,.46,.51,.39,.44,.56],
  [.36,.44,.55,.66,.58,.38,.40,.31,.24,.30,.22,.16,.11,.09,.17,.22,.31,.39,.49,.41,.35],
  [.39,.34,.38,.33,.22,.23,.19,.16,.12,.09,.045,.01,-.04,.03,.08,.15,.12,.27,.34,.49,.59],
  [.27,.21,.17,.12,.135,.115,.046,.025,-.025,-.1,-.1,-.1,-.1,-.1,-.08,-.02,.01,.045,.09,.13,.19],
]
const inks = ['#768e91','#47737a','#215559','#0e3336']

function ridge(points, width, random, roughness) {
  const path = new Float32Array(width)
  function divide(a,b,h,k,amp) {
    if (b-a <= 1) {
      path[a] = h
      return
    }
    const m = (a+b)>>1
    const mid = (h+k)*.5 + (random()-.5)*amp
    divide(a,m,h,mid,amp*.67)
    divide(m,b,mid,k,amp*.67)
  }
  const step = width/(points.length-1)
  for (let i=1; i<points.length; i++) {
    divide(Math.round((i-1)*step), Math.round(i*step), points[i-1], points[i], roughness)
  }
  return path
}

function pine(ctx,x,y,size,random) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size,size)
  ctx.rotate((random()-.5)*.52)
  ctx.fillStyle = ctx.strokeStyle = '#0b292a'
  ctx.beginPath()
  ctx.moveTo(-.021,.1)
  ctx.lineTo(0,-1)
  ctx.lineTo(.022,.1)
  ctx.fill()
  for (let i=0;i<22;i++) {
    const h = i/30
    const w = (.08+h*.33)*(.5+random()*.6)*(i%2 ? 1 : -1)
    ctx.beginPath()
    ctx.moveTo(0,h-.97)
    for (let j=0;j<=10;j++) ctx.lineTo(w*j/10,h-1+random()*.09+j*.004)
    ctx.lineTo(0,h-.84)
    ctx.fill()
  }
  ctx.restore()
}

function pagoda(ctx,x,y,s) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(s,s)
  for (let i=0;i<3;i++) {
    ctx.fillStyle = '#142e2b'
    ctx.fillRect(-12,-17,24,19)
    ctx.beginPath()
    ctx.moveTo(-26,-21)
    ctx.quadraticCurveTo(-16,-15,0,-33)
    ctx.quadraticCurveTo(16,-15,26,-21)
    ctx.lineTo(18,-14)
    ctx.lineTo(-18,-14)
    ctx.fill()
    ctx.fillStyle = '#ffca71'
    for (let j=-8;j<=8;j+=5) ctx.fillRect(j,-12,2.3,7)
    ctx.translate(0,-21)
    ctx.scale(.84,.86)
  }
  ctx.fillStyle = '#142e2b'
  ctx.fillRect(-1,-27,2,22)
  ctx.restore()
}

function paintLayer(layer, aspect, random) {
  const canvas = document.createElement('canvas')
  const w = canvas.width = Math.round(Math.min(2048, Math.max(900, 1440*aspect)))
  const h = canvas.height = Math.round(Math.min(1200, w*.52/aspect))
  const ctx = canvas.getContext('2d')
  ctx.scale(1,h*aspect/(w*.52))
  const height = w*.52/aspect
  const line = ridge(ranges[layer],w,random,[.09,.105,.065,.027][layer])
  const top = x => height*(1-line[x])
  ctx.beginPath()
  ctx.moveTo(0,height)
  for (let x=0;x<w;x++) ctx.lineTo(x,top(x))
  ctx.lineTo(w,height)
  ctx.fillStyle = inks[layer]
  ctx.fill()
  ctx.save()
  ctx.clip()

  // Broken, tapering dry-brush marks follow the folds of each peak.
  const tilt = x => .31*Math.sin(x*28/w+layer)+.24*Math.cos(x*67/w+layer*4)
  for (let pass=0;pass<3;pass++) {
    const scale = [18,4,1][pass]
    for (let x=0;x<w;x+=.6*scale) {
      const y = top(Math.floor(x))
      const length = height*(.02+random()*.38)*(1.-layer*.18)
      const slope = tilt(x)+(random()-.5)*.15
      const shadow = Math.sin(x*75/w+3*Math.sin(x*36/w)+layer*2) + random()-.5
      ctx.fillStyle = shadow>0 ? '#001f27' : '#82ac95'
      ctx.globalAlpha = random()*.105
      ctx.beginPath()
      ctx.moveTo(x,y-2)
      ctx.lineTo(x+random()*scale*1.8,y-2)
      ctx.quadraticCurveTo(x+length*slope*.2,y+length*.55,x+length*slope,y+length)
      ctx.fill()
      if (pass===2) {
        for (let j=0;j<12;j++) {
          const d = random()**2*length
          ctx.fillRect(x+d*slope,y+d,random()*2,random()*4)
        }
      }
    }
  }
  ctx.restore()
  if (layer>=2) {
    for (let x=0;x<w;x+=1+Math.floor(random()*5)) {
      const size = height*(layer===3 ? .065 : .022)*(.1+random()**3)
      if (line[x]>.015 && (layer!==3 || Math.abs(x/w-.204)>.028)) {
        pine(ctx,x,top(x)+size*.06,size,random)
      }
    }
    if (layer===3) {
      const x = Math.round(w*.204)
      pagoda(ctx,x,top(x)+2,Math.min(height/640,w/670))
    }
  }
  if (layer===0) {
    // A few distant swifts, with alternating wing angles.
    ctx.fillStyle = '#142e2b'
    for (const [u,v,s,bend] of [[.43,.55,1,4],[.468,.575,.77,-2],[.49,.53,.55,2],[.39,.57,.48,-1],[.455,.505,.4,3]]) {
      ctx.save()
      ctx.translate(w*u, height*(1-v))
      const scale = s*Math.min(w/710,height/440)
      ctx.scale(scale,scale)
      ctx.rotate(-.26)
      ctx.beginPath()
      ctx.moveTo(-10,-bend)
      ctx.quadraticCurveTo(-4,-3,0,0)
      ctx.quadraticCurveTo(4,-4,10,-bend-2)
      ctx.quadraticCurveTo(4,-2,0,2)
      ctx.quadraticCurveTo(-5,-2,-10,-bend)
      ctx.fill()
      ctx.restore()
    }
  }
  return new CanvasTexture(canvas)
}

export function makeMountains(shared, aspect, random) {
  const layers = ranges.map((_,i) => paintLayer(i,aspect,random))
  const uniforms = { ...shared }
  layers.forEach((value,i) => { uniforms['layer'+i] = { value } })
  const material = new ShaderMaterial({
    uniforms, vertexShader,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D noiseMap, layer0, layer1, layer2, layer3;
      uniform vec2 offset, sun;
      uniform vec3 phase;
      uniform float time, aspect;
      ${sky}
      vec3 ridge(vec3 base, sampler2D ink, float depth, float speed) {
        vec2 p = vUv - offset*depth*vec2(1.,vUv.y*3.);
        p.x = .5 + (p.x-.5)*.94;
        vec4 mark = texture2D(ink,p);
        float fog = texture2D(noiseMap,vec2(p.x*aspect*.59+time*speed,p.y*2.7+depth)).r;
        float bank = 1.-smoothstep(.0,.49-depth*.36,p.y+.16*(fog-.5));
        vec3 haze = mix(vec3(.77,.84,.80),vec3(1.,.86,.65),exp(-5.*abs(p.x-sun.x)));
        float distanceFog = (1.-depth)*.67*(1.-smoothstep(.46,.53,p.y)*.45);
        float rock = texture2D(noiseMap, p*vec2(4.*aspect,1.4)+depth).r;
        mark.rgb *= .72+.53*rock;
        mark.rgb += .085*smoothstep(.48,.78,rock);
        vec3 color = mix(mark.rgb,haze,distanceFog);
        color = mix(color,haze,bank*(1.1-depth*.84));
        vec3 result = mix(base,color,mark.a);
        float veil = 1.-smoothstep(.0,.14,abs(p.y-(.27-depth*.23)+.12*(fog-.5)));
        float mist = smoothstep(.29,.74,fog)*(bank*.6+veil*.82)*(1.-depth);
        vec3 air = mix(vec3(1.,.95,.82),vec3(.84,.97,1.),phase.y);
        return mix(result,air,mist);
      }
      void main() {
        vec3 color = paintSky(vUv);
        float high = smoothstep(.42,1.06,vUv.y);
        color = color*phase.x*mix(vec3(1.),vec3(.115,.23,.34),high)
          + phase.y*mix(color,vec3(.82,.93,.93),.38)
          + phase.z*color*mix(vec3(.43,.50,.68),vec3(.04,.09,.19),high);
        color = ridge(color,layer0,.10,.0012);
        color = ridge(color,layer1,.33,-.002);
        color = ridge(color,layer2,.62,.003);
        color = ridge(color,layer3,1.,-.004);
        color = mix(color,vec3(.71,.85,.88),phase.y*.18);
        color *= mix(vec3(1.),vec3(.48,.64,.82),phase.z);
        gl_FragColor = vec4(color,1.);
      }
    `,
  })
  const mesh = new Mesh(new PlaneGeometry(2,2),material)
  mesh.dispose = () => {
    layers.forEach(layer => layer.dispose())
    material.dispose()
    mesh.geometry.dispose()
  }
  return mesh
}
