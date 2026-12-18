import { Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { vertexShader } from './InkSky.js'

// Reuse the painted shore as the reflection map, without a second camera pass.
export function makeWater(shared, reflection) {
  return new Mesh(new PlaneGeometry(2,2), new ShaderMaterial({
    uniforms: { ...shared, landscape: { value: reflection } },
    vertexShader,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D landscape, noiseMap;
      uniform vec2 sun, offset;
      uniform vec3 phase;
      uniform float time, aspect;

      vec2 slope(vec2 p) {
        return texture2D(noiseMap,p).gb-.5;
      }

      vec3 lake(float depth) {
        float distanceScale = 1./(.36+depth);
        float dx = (vUv.x-sun.x)*aspect;
        vec2 p = vec2((vUv.x-.5)*aspect*.22, -.64)*distanceScale;
        vec2 a = slope(p+time*vec2(.006,.009));
        vec2 b = slope(p*vec2(2.3,1.83)+time*vec2(-.009,.012)+a*.008);
        vec2 c = slope(p*vec2(5.2,3.9)-time*vec2(.012,.018)+b*.006);
        vec3 normal = normalize(vec3(a*.52+b*.34+c*.19,1.));
        vec2 ripple = normal.xy*vec2(.086/aspect,.56)*(.12+depth);
        vec2 sampleUV = vec2(vUv.x,.86*depth)+ripple;
        vec3 reflected = texture2D(landscape,sampleUV).rgb;
        vec3 water = mix(vec3(.50,.71,.65),vec3(.026,.20,.23),pow(depth,.76));
        vec3 col = mix(reflected,water,.14+.78*depth);
        col += normal.y*.073;
        // The sun path broadens towards the viewer. Only aligned facets flash.
        float path = dx/(.031+.081*depth);
        float glow = exp(-abs(path)*1.23);
        float alignment = normal.x + path*.25;
        float flash = exp(-110.*alignment*alignment-38.*pow(abs(normal.y-.08+.22*depth),2.));
        col = mix(col,vec3(1.,.70,.35),glow*.43);
        col += vec3(1.,.86,.55)*flash*1.02*exp(-path*path*.32);
        col += vec3(1.,.91,.72)*smoothstep(.32,.46,normal.y)*.42;
        vec3 night = col*vec3(.24,.42,.68)+flash*vec3(.15,.32,.45)*exp(-path*path);
        return mix(mix(col,col*.8+vec3(.13,.18,.20),phase.y),night,phase.z);
      }
      void main() {
        float horizon = .48+offset.y;
        float y = (vUv.y-horizon)/(1.-horizon);
        vec3 col;
        if (y>=0.) col = texture2D(landscape,vec2(vUv.x,y)).rgb;
        else col = lake(1.-vUv.y/horizon);
        float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        col += (grain-.5)*.036;
        col *= 1.-.24*dot(vUv-.5,vUv-.5);
        gl_FragColor = vec4(col,1.);
      }
    `,
  }))
}
