import { makeSceneManager } from './core/sceneManager.js'
import * as THREE from 'three'
import { CameraRig } from './scene/CameraRig.js'
import { makeNoise } from './scene/InkSky.js'
import { makeMountains } from './scene/InkMountains.js'
import { makeWater } from './scene/InkWater.js'
import { makeParticles } from './scene/AmbientParticles.js'
import { makePine } from './scene/InkPine.js'
import { makeHud } from './ui/HudOverlay.js'
import './ui/style.css'

const canvas = document.querySelector('canvas')
const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'low-power' })
const rig = new CameraRig(canvas)
const hud = makeHud()
const reflection = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })
const random = THREE.MathUtils.seededRandom
random(508)
const shared = {
  phase: { value: new THREE.Vector3(1,0,0) },
  offset: { value: rig.offset },
  aspect: { value: 1 },
  ratio: { value: 1 },
  time: { value: 0 },
  sun: { value: new THREE.Vector2(.634,.54) },
  noiseMap: { value: makeNoise(random) },
}
const manager = makeSceneManager(renderer, shared, hud)
const lake = new THREE.Scene()
lake.add(makeWater(shared, reflection.texture), makeParticles(shared,random))
const pine = makePine(random)
lake.add(pine)
let mountains, paintedAspect
let quality = 1
let lastPaint = -Infinity
const paintedOffset = new THREE.Vector2()

function resize() {
  const { clientWidth: width, clientHeight: height } = canvas
  if (!width || !height) return
  const maxRatio = Math.min(window.devicePixelRatio, 2, Math.sqrt(2400000/(width*height)))
  const ratio = Math.min(maxRatio, Math.max(1, maxRatio * quality))
  lastPaint = -Infinity
  shared.ratio.value = ratio
  renderer.setDrawingBufferSize(width, height, ratio)
  reflection.setSize(canvas.width, Math.ceil(canvas.height*.54))
  const aspect = width/height
  const pineWidth = Math.min(.44,.45/aspect)
  pine.scale.set(pineWidth,pineWidth*aspect*.75,1)
  if (!mountains || Math.abs(aspect/paintedAspect-1)>.12) {
    paintedAspect = aspect
    mountains?.dispose()
    random(150)
    mountains = makeMountains(shared,aspect,random)
  }
  shared.aspect.value = aspect
}

resize()
new ResizeObserver(resize).observe(canvas)
// Step down only after sustained slow frames, to avoid reallocating on brief stalls.
let sampleStart = 0
let frames = 0
function trackPerformance(ms) {
  frames++
  if (ms - sampleStart < 3000) return
  if (frames < 150 && shared.ratio.value > 1) {
    quality *= .8
    resize()
  }
  sampleStart = ms
  frames = 0
}

let last = 0
let nextFrame = 0
function resetSampling() {
  sampleStart = performance.now()
  frames = 0
}
document.addEventListener('visibilitychange', resetSampling)
document.addEventListener('close', resetSampling, true)
renderer.setAnimationLoop(ms => {
  if (hud.paused || document.hidden || ms + .5 < nextFrame || !mountains) return
  nextFrame = Math.max(nextFrame + 1000 / 60, ms + 8)
  const dt = Math.min(.05, (ms - last) / 1000)
  last = ms
  shared.phase.value.lerp(hud.phase, 1 - Math.exp(-dt * 3))
  shared.time.value += dt
  if (!manager.render(dt)) renderLake(ms, dt)
  hud.frame(ms)
  trackPerformance(ms)
})

function renderLake(ms, dt) {
  rig.update(shared.time.value, dt)
  pine.position.set(
    1.09 - pine.scale.x + rig.offset.x * 2.8,
    pine.scale.y - 1.06 + rig.offset.y * 3,
    0,
  )

  // Slowly drifting mist can reuse a frame. Dragging refreshes the map immediately.
  if (ms - lastPaint >= 80 || paintedOffset.distanceTo(rig.offset) > .00025) {
    renderer.setRenderTarget(reflection)
    renderer.render(mountains, rig.camera)
    renderer.setRenderTarget(null)
    paintedOffset.copy(rig.offset)
    lastPaint = ms
  }
  renderer.render(lake, rig.camera)
}
