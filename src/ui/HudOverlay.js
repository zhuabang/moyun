function brush(canvas) {
  const ctx = canvas.getContext('2d')
  for (let i=0;i<750;i++) {
    const y = 12+Math.random()*118
    const taper = Math.pow((y-71)/60, 4)
    ctx.beginPath()
    ctx.moveTo(12+Math.random()*74+35*taper,y+Math.random()*5)
    ctx.quadraticCurveTo(240,y-8,490-Math.random()*74-40*taper,y-3+Math.random()*9)
    ctx.strokeStyle = 'rgba(6, 32, 33, .32)'
    ctx.lineWidth = Math.random()*3
    ctx.stroke()
  }
}

export function makeHud() {
  const hud = document.createElement('main')
  hud.innerHTML = `
    <header><h1>墨蘊</h1><p>天地為紙，揮毫引靈</p></header>
    <button id="fps" aria-label="顯示幀率" aria-pressed="false">FPS</button>
    <div class="action">
      <output aria-live="polite"></output>
      <button id="summon"><canvas width="500" height="144" aria-hidden="true"></canvas>
        <span>揮毫引靈</span>
      </button>
    </div>`
  document.body.append(hud)
  brush(hud.querySelector('canvas'))
  const message = hud.querySelector('output')
  let timer
  hud.querySelector('#summon').onclick = () => {
    message.textContent = '揮毫畫布待啟用'
    clearTimeout(timer)
    timer = setTimeout(() => { message.textContent = '' }, 1800)
  }

  const fps = hud.querySelector('#fps')
  let visible = false, start = 0, count = 0
  fps.onclick = () => {
    visible = !visible
    fps.setAttribute('aria-pressed',String(visible))
    fps.textContent = visible ? '— FPS' : 'FPS'
    start = performance.now()
    count = 0
  }
  return {
    frame(ms) {
      if (!visible) return
      count++
      if (ms-start >= 700) {
        fps.textContent = Math.round(1000*count/(ms-start))+' FPS'
        count = 0
        start = ms
      }
    },
  }
}
