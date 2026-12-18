import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paint, horizontal, cottage, bamboo } from './painting.js'

export const stream = x => .21*x+Math.sin(x*.48)*.66
const road = z => Math.sin(z*.44)*Math.min(1.6,Math.abs(z)*.14)
const houses = [[-4,-4,5],[3.8,-6,5.8],[11,6,6],[-13,3,5],[-8,-13,6],[8,14,6],[15,-8,5],[-15,14,6]]
function ground(c,path,oval,trees) {
  c.fillStyle='#ced2ae'
  c.fillRect(0,0,256,256)
  c.translate(128,128)
  c.scale(4,4)
  const rand = T.MathUtils.seededRandom
  for(let i=0;i<16000;i++) {
    const x=rand()*64-32,z=rand()*64-32
    const near = Math.abs(z-stream(x))<2.45
    const trail = Math.abs(x-road(z))<1.3+rand()*.65 || Math.abs(z-4)<.96
    const col = near?'#43685d45':trail?'#f9e6bc77':i%2?'#3c755219':'#ffffdb25'
    oval(x,z,.2+rand()*1.4,rand()*.85,col,rand()*3)
  }
  for(let i=0;i<26000;i++) {
    const x=rand()*56-28,z=rand()*56-28
    oval(x,z,.01+rand()*.09,.02,i%2?'#25463941':'#fffde789',rand()*4)
  }
  for(let z=-26;z<26;z+=.51) {
    if(Math.abs(z)<2) continue
    c.save()
    c.translate(road(z),z)
    c.rotate((rand()-.5)*.26)
    c.fillStyle='#5c625440'
    c.fillRect(-.73,-.22,1.5,.47)
    c.fillStyle='#e4e1c9'
    c.fillRect(-.72,-.22,1.44,.39)
    c.fillStyle='#aca991'
    c.fillRect(rand()-.55,-.22,.03,.4)
    c.restore()
  }
  for(const [x,z,w] of houses) {
    for (let i=1;i<=8;i++) oval(x,z-.25,w*(.24+i*.045),i*.14,'#34483b19')
  }
  for(const [x,z] of trees) {
    oval(x-.48,z+.25,1.16,.24,'#153b3022',-.5)
    oval(x,z,.39,.16,'#0b322f49')
    for(let i=0;i<22;i++) {
      const a=rand()*6.28, r=rand()*1.74
      oval(x+Math.cos(a)*r,z+Math.sin(a)*r,.128,.028,rand()<.5?'#c99b38ba':'#254d36bb',a)
    }
  }
  for(let i=0;i<1650;i++) {
    const x=rand()*54-27
    if(Math.abs(x)<1.48)continue
    const z=stream(x)+(i%2?1:-1)*(1.67+rand()*1.32)
    oval(x,z,.24,.08,'#2b463427')
    for(let j=0;j<6;j++){
      oval(x+rand()*.25,z,.05+rand()*.15,.02,j%3?'#306741b3':'#909938ca',rand()*3)
    }
  }
}

function bridge(scene) {
  const parts = []
  function block(x,y,z,w,h,d,color) {
    const g = new T.BoxGeometry(w,h,d).translate(x,y,z)
    const rgb = new T.Color(color)
    const colors = []
    for (let i=0;i<24;i++) colors.push(...rgb.clone().multiplyScalar(i<8?.55:i<16?1:.7).toArray())
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    parts.push(g)
  }
  for(let i=-12;i<=12;i++) {
    const z=i*.21, y=.19-.025*z*z
    block(0,y,z,2.35,.09,.197,i%3?'#715543':'#876d52')
    for (const x of [-1.09,1.09]) {
      block(x,y+.53,z,.085,.09,.22,'#422f29')
      if (i%6===0) {
        block(x,y+.34,z,.135,.68,.135,'#382f2b')
        block(x,y+.71,z,.16,.09,.16,'#ddb56f')
      }
    }
  }
  scene.add(new T.Mesh(mergeGeometries(parts),new T.MeshBasicMaterial({vertexColors:true})))
  parts.forEach(g=>g.dispose())
}

// Camera-facing cards, batched by texture. Fade near the player for readability.
function grove(scene,map,items,time,focus,wind) {
  const material = new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  material.onBeforeCompile = shader => {
    shader.uniforms.clock = time
    shader.uniforms.focus = focus
    shader.vertexShader = 'uniform float clock; uniform vec3 focus; varying float fade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed = position;
      vec2 origin = instanceMatrix[3].xz;
      vec2 delta = origin-focus.xz;
      fade = 1.-.86*(1.-smoothstep(.65,2.2,abs(delta.x)))*smoothstep(-.5,.5,delta.y)*(1.-smoothstep(3.,7.,delta.y));
      transformed.x += sin(clock*1.25+origin.x+origin.y)*uv.y*uv.y*${wind?'0.067':'0.'};
    `)
    shader.fragmentShader = 'varying float fade;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a *= fade;')
  }
  material.customProgramCacheKey = () => 'foliage'+wind
  const obj = new T.InstancedMesh(new T.PlaneGeometry(1,1).translate(0,.5,0),material,items.length)
  const tmp = new T.Object3D()
  items.sort((a,b)=>a[1]-b[1]).forEach(([x,z,w,h,lean],i)=>{
    tmp.position.set(x,.01,z)
    tmp.rotation.set(-Math.PI/4,0,lean || 0)
    tmp.scale.set(w,h,1)
    tmp.updateMatrix()
    obj.setMatrixAt(i,tmp.matrix)
  })
  scene.add(obj)
  return material
}

export function terrain(scene,shared,focus) {
  const rand = T.MathUtils.seededRandom
  rand(238)

  const water = horizontal(scene,new T.ShaderMaterial({
    uniforms:{...shared,bank:{value:null}},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=vec2(position.x,-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float time;
      uniform vec3 phase;
      uniform sampler2D noiseMap,bank;
      void main(){
        float v=p.y-.21*p.x-.66*sin(.48*p.x);
        vec2 uv=vec2(p.x,v);
        float a=texture2D(noiseMap,uv*vec2(.04,.22)+time*.014).r;
        float b=texture2D(noiseMap,uv*vec2(.019,.065)-vec2(.025,.002)*time).g;
        float edge=abs(v)+.43*(a-.5);
        if(edge>1.55)discard;
        vec3 col=mix(vec3(.12,.35,.34),vec3(.52,.79,.73),a+b*.28);
        float shine=texture2D(noiseMap,uv*vec2(.11,.79)+vec2(.026,-.14)*time).r;
        vec2 reflection=p+vec2(.28*(b-.5),sign(v)*(3.14-2.*abs(v))+.42*(shine-.5));
        vec3 pigment=texture2D(bank,.5+reflection*vec2(1.,-1.)/64.).rgb;
        col=mix(col,pigment*vec3(.73,.88,.86),smoothstep(.16,1.44,edge)*.46);
        col+=smoothstep(.59,.77,shine)*vec3(.45,.45,.32);
        col*=1.-.42*smoothstep(1.,1.5,edge);
        col+=vec3(.88,.80,.56)*(smoothstep(.88,.99,b)*a+smoothstep(1.45,1.55,edge)*.52);
        gl_FragColor=vec4(col*(phase.x+phase.y*1.14+phase.z*vec3(.46,.6,.76)),1.);
      }`,
  }),62,18)
  water.position.y=.015
  bridge(scene)
  const trees=[]
  for(let i=0;i<135;i++) {
    const x=rand()*50-25,z=rand()*50-25
    if(Math.abs(x-road(z))<3.7||Math.abs(z-stream(x))<2.6||Math.abs(z-4)<1.8) continue
    for(let j=0;j<5;j++) trees.push([x+rand()*2-1,z+rand()*2-1,2+rand(),2+rand()*4,(rand()-.5)*.45])
  }
  for (const x of [-4.8,4.8]) for(let i=0;i<9;i++)
    trees.push([x+rand()*1.7-.85,1.2+rand()*2,2.25,2.2+rand()*3,(rand()-.5)*.5])
  const map=paint((c,path,oval)=>ground(c,path,oval,trees),2048)
  water.material.uniforms.bank.value=map
  const floor=horizontal(scene,new T.MeshBasicMaterial({map}),64)
  const leaves=grove(scene,paint(bamboo,512),trees,shared.time,focus,true)
  const walls=grove(scene,paint(cottage,512),houses.map(([x,z,w])=>[x,z,w,w*.73]),shared.time,focus,false)
  const rocks = new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial(),350)
  const tmp=new T.Object3D()
  for(let i=0;i<350;i++) {
    const x=(rand()-.5)*52, s=.06+rand()**3*.38
    if(Math.abs(x)<1.36+s) {
      rocks.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0))
      continue
    }
    tmp.position.set(x,0,stream(x)+(i%2?1:-1)*(1.54+rand()*.65))
    tmp.rotation.y=rand()*5
    tmp.scale.set(s*1.5,s*.87,s)
    tmp.updateMatrix()
    rocks.setMatrixAt(i,tmp.matrix)
    rocks.setColorAt(i,new T.Color(i%4?'#506257':'#92a188'))
  }
  scene.add(rocks)
  const peaks=new T.InstancedMesh(new T.ConeGeometry(1,1,8),new T.MeshLambertMaterial({color:'#42655e'}),42)
  for(let i=0;i<42;i++) {
    tmp.position.set(i*1.6-34,0,-25-rand()*6)
    tmp.scale.set(3+rand()*4,6+rand()*12,4)
    tmp.updateMatrix()
    peaks.setMatrixAt(i,tmp.matrix)
  }
  scene.add(peaks)
  const light = new T.DirectionalLight(0xffefd5,2)
  light.position.set(4,9,-3)
  scene.add(light,new T.HemisphereLight(0xe6ffe6,0x354b47,1.6))
  return () => {
    const {y,z}=shared.phase.value
    leaves.color.setRGB(.77+.23*y-.65*z,.85+.15*y-.54*z,.74+.26*y-.32*z)
    walls.color.setRGB(.94+.06*y-.58*z,.89+.11*y-.5*z,.78+.22*y-.21*z)
    light.intensity=2+.2*y-1.5*z
    floor.material.color.setRGB(.91+.09*y-.76*z,.88+.12*y-.64*z,.72+.28*y-.43*z)
  }
}
