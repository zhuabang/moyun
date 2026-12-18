import * as THREE from 'three'
import './ui/style.css'

const canvas = document.querySelector('canvas')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50)

const crystal = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1),
  new THREE.MeshStandardMaterial({ color: 0x245550, roughness: 0.4, flatShading: true }),
)
const light = new THREE.DirectionalLight(0xfff5dc, 3)
light.position.set(3, 5, 2)
scene.add(crystal, light, new THREE.HemisphereLight(0xe0ffff, 0x191321, 1.4))

function resize() {
  const { clientWidth: width, clientHeight: height } = canvas
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.position.z = 5 / Math.min(camera.aspect, 1)
  camera.updateProjectionMatrix()
}

resize()
new ResizeObserver(resize).observe(canvas)
renderer.setAnimationLoop(time => {
  crystal.rotation.set(time * 0.0003, time * 0.0006, 0)
  renderer.render(scene, camera)
})
