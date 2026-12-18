import { CanvasTexture, RepeatWrapping } from 'three'

export const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`

// Periodic value noise. Bake once for cloud washes, drifting mist and wave slopes.
export function makeNoise(random) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  const pixels = ctx.createImageData(512, 512)
  const grid = Float32Array.from({ length: 256 * 256 }, random)
  function sample(x, y, n) {
    const i = Math.floor(x), j = Math.floor(y)
    const a = x-i, b = y-j
    const u = a*a*(3-2*a), v = b*b*(3-2*b)
    const row = (j & (n-1))*256, next = ((j+1) & (n-1))*256
    const l = i & (n-1), r = (i+1) & (n-1)
    return (1-v)*(grid[row+l]*(1-u)+grid[row+r]*u)
      + v*(grid[next+l]*(1-u)+grid[next+r]*u)
  }
  for (let y=0; y<512; y++) {
    for (let x=0; x<512; x++) {
      const i = (y*512+x)*4
      let sum = 0
      for (let n=8, a=0.48; n<=256; n*=2, a*=0.54) {
        sum += a*sample(x*n/512, y*n/512, n)
      }
      pixels.data[i] = sum*255
      pixels.data[i+1] = sample(x/4, y/4, 128)*255
      pixels.data[i+2] = sample(y/4+31, x/4+7, 128)*255
      pixels.data[i+3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
}

// Coordinates cover the upper half, measured from the shoreline upward.
export const sky = `
  vec3 paintSky(vec2 p) {
    vec2 d = (p - sun) * vec2(aspect, 0.52);
    float radius = length(d);
    float clouds = texture2D(noiseMap, p*vec2(aspect*.55, 2.)).r;
    float wash = texture2D(noiseMap, p*vec2(aspect*.8, .9)).r;
    vec3 col = mix(vec3(1.,.79,.50), vec3(.97,.88,.72), smoothstep(.05,.56,p.y));
    col = mix(col, vec3(.38,.60,.62), smoothstep(.42,1.22,p.y+.18*(wash-.5)));
    col = mix(col, vec3(1.,.94,.81), smoothstep(.42,.82,clouds)*.56);
    col = mix(col, vec3(1.,.70,.32), .66*exp(-radius*6.));
    col += vec3(.27,.23,.13)*exp(-radius*15.);
    float r = min(.052, .083*aspect);
    return mix(col,vec3(1.,.996,.84),1.-smoothstep(r-.0015,r+.0015,radius));
  }
`
