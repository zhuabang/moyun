import * as T from 'three'

export function createArc(scene) {
  const uniforms={age:{value:1},kind:{value:0},ink:{value:new T.Color()},light:{value:new T.Color()}}
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms, transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float age,kind;
      uniform vec3 ink, light;
      varying vec2 p;
      float hash(vec2 v){return fract(sin(dot(v,vec2(41.3,71.7)))*4324.);}
      void main(){
        float r=length(p);
        float a=atan(p.y,p.x);
        float bristle=hash(floor(vec2(r*155.,a*3.)));
        float speck=hash(floor(p*72.));
        float opacity=1.-smoothstep(.52,1.,age);
        vec3 black=vec3(.013,.027,.03);
        if(kind<3.){
          float span=kind==2.?2.72:1.62;
          float sweep=(kind==1.?-a:a)/span;
          float thickness=(1.-sweep*sweep)*.18;
          float edge=abs(r-.68-.12*age-.08*sweep-.06*bristle);
          if(abs(sweep)>1. || sweep>age*4.-.82)discard;
          if(edge>thickness+.06 && (speck<.975||edge>.32))discard;
          vec3 col=mix(black,vec3(1.,.98,.86),step(thickness*.58+.04*bristle,edge));
          if(edge>thickness && bristle<.48)discard;
          gl_FragColor=vec4(col,opacity);
        }else{
          float k=smoothstep(.22,.79,age);
          vec2 q=p/(.29+.32*k);
          float side=step(0.,q.x);
          float up=length(q-vec2(0.,.5)),dn=length(q+vec2(0.,.5));
          if(up<.5)side=1.;
          if(dn<.5)side=0.;
          if(min(up,dn)<.105)side=1.-side;
          vec3 col=mix(black,vec3(1.,.97,.84),side);
          float wave=abs(r-.28-.57*k-.08*sin(5.*a+r*8.)-.08*bristle);
          if(length(q)>1.||age>.6){
            if(wave>.14 && (speck<.96||wave>.23))discard;
            col=mix(ink,light,bristle);
            if(bristle>.8)col=vec3(1.,.82,.33);
          }
          gl_FragColor=vec4(col,opacity);
        }
      }`,
  }))
  mesh.visible=false
  mesh.renderOrder=5
  scene.add(mesh)
  let clock=0,duration=0
  function start(position,dir,kind,partner) {
    const skill=kind===3
    uniforms.kind.value=kind
    uniforms.ink.value.set(partner.palette[0]).convertLinearToSRGB()
    uniforms.light.value.set(partner.palette[1]).convertLinearToSRGB()
    mesh.position.copy(position)
    mesh.position.y=skill?.36:1.04
    mesh.rotation.set(-Math.PI/2,-Math.atan2(dir.z,dir.x),0,'YXZ')
    mesh.rotateX(kind===0?.29:kind===1?-.29:0)
    mesh.scale.setScalar(skill?5.75:kind===2?3.85:3.35)
    duration=skill?.82:.34
    clock=0
    mesh.visible=true
    uniforms.age.value=0
  }
  function update(dt) {
    if(!mesh.visible)return
    clock+=dt
    uniforms.age.value=clock/duration
    if(uniforms.kind.value===3)mesh.rotateZ(dt*13)
    mesh.visible=clock<duration
  }
  return {start,update}
}

// A fixed particle pool for sword spray, companion bursts and dissolving shadows.
export function inkDrops(scene) {
  const count=128
  const positions=new T.BufferAttribute(new Float32Array(count*3),3)
  const colors=new T.BufferAttribute(new Float32Array(count*3),3)
  const sizes=new T.BufferAttribute(new Float32Array(count),1)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',positions)
  geometry.setAttribute('tint',colors)
  geometry.setAttribute('diameter',sizes)
  const drops=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute float diameter;
      attribute vec3 tint;
      varying vec4 dye;
      void main() {
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=diameter;
        dye=vec4(tint,min(1.,diameter*.35));
      }`,
    fragmentShader:`
      varying vec4 dye;
      void main() {
        gl_FragColor=vec4(dye.rgb,dye.a*(1.-smoothstep(.27,.5,length(gl_PointCoord-.5))));
      }`,
  }))
  drops.renderOrder=6
  drops.frustumCulled=false
  drops.visible=false
  scene.add(drops)
  const pool=Array.from({length:count},()=>({p:new T.Vector3(),v:new T.Vector3(),age:0}))
  const color=new T.Color()
  let next=0
  function burst(origin,palette,smoke=false) {
    drops.visible=true
    for(let j=0;j<(smoke?38:23);j++) {
      const i=next++%count
      const dot=pool[i]
      const a=Math.random()*Math.PI*2
      const speed=(smoke?2:6)*Math.random()
      dot.v.set(Math.cos(a)*speed,Math.random()*3,Math.sin(a)*speed)
      dot.p.copy(origin)
      dot.p.y=.8
      dot.age=.25+Math.random()*.44
      dot.size=(smoke?38:13)*Math.random()+3
      dot.gravity=smoke?1:13
      color.set(palette[j%palette.length]).convertLinearToSRGB()
      colors.setXYZ(i,color.r,color.g,color.b)
    }
    colors.needsUpdate=true
  }
  function update(dt) {
    if(!drops.visible)return
    drops.visible=false
    for(let i=0;i<count;i++) {
      const dot=pool[i]
      if(dot.age<=0)continue
      dot.age-=dt
      dot.p.addScaledVector(dot.v,dt)
      dot.v.y-=dt*dot.gravity
      positions.setXYZ(i,dot.p.x,dot.p.y,dot.p.z)
      sizes.setX(i,Math.max(0,dot.age*dot.size))
      drops.visible=true
    }
    positions.needsUpdate=sizes.needsUpdate=true
  }
  return {burst,update}
}
