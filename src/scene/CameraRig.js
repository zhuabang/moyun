import { OrthographicCamera, Vector2, MathUtils } from 'three'

// Each plane moves by a different fraction of the same camera offset.
export class CameraRig {
  camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  offset = new Vector2()
  target = new Vector2()
  drag = new Vector2()

  constructor(canvas) {
    this.camera.position.z = 1
    let pointer
    const start = new Vector2()
    canvas.onpointerdown = e => {
      if (!e.isPrimary) return
      pointer = e.pointerId
      canvas.setPointerCapture(pointer)
      start.set(e.clientX, e.clientY)
    }
    canvas.onpointermove = e => {
      if (pointer !== e.pointerId) return
      this.target.set(
        MathUtils.clamp((e.clientX - start.x) / canvas.clientWidth, -0.5, 0.5) * 0.055,
        MathUtils.clamp((start.y - e.clientY) / canvas.clientHeight, -0.5, 0.5) * 0.028,
      )
    }
    canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = e => {
      if (pointer !== e.pointerId) return
      pointer = undefined
      this.target.set(0, 0)
    }
  }

  update(t, dt) {
    this.drag.lerp(this.target, 1 - Math.exp(-6 * dt))
    this.offset.set(0.0016 * Math.sin(t * 0.34), 0.0015 * Math.sin(t * 0.51)).add(this.drag)
  }
}
