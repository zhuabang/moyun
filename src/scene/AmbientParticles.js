import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial } from 'three'

export function makeParticles(shared, random) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(Array.from({length: 48*3},random),3))
  return new Points(geometry,new ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      uniform float time, ratio;
      uniform vec2 offset;
      varying float light;
      void main() {
        float seed = position.z;
        vec2 p = position.xy + offset*(1.+seed);
        p.x += .037*sin(time*.36+seed*72.)+.008*time;
        p.y -= time*(.016+.026*seed);
        light = (.6+.36*sin(time*1.7+seed*79.))*(.45+.55*seed);
        gl_Position = vec4(fract(p)*2.-1.,0.,1.);
        gl_PointSize = (4.+10.*seed)*ratio;
      }
    `,
    fragmentShader: `
      varying float light;
      void main() {
        float r = length(gl_PointCoord-.5);
        float alpha = (1.-smoothstep(.03,.14,r))+.36*(1.-smoothstep(.0,.5,r));
        gl_FragColor = vec4(1.,.84,.43,alpha*light);
      }
    `,
  }))
}
