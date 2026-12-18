import { Vector3 } from 'three'
import { makeScroll } from './Scroll.js'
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
  const scroll = makeScroll()
  const phase = new Vector3(1,0,0)
  let hour = 0
  const hud = document.createElement('main')
  hud.innerHTML = `
    <header><h1>墨蘊</h1><p>天地為紙，揮毫引靈</p></header>
    <nav><button id="hour" aria-label="切換時辰">時辰</button><button id="fps" aria-label="顯示幀率" aria-pressed="false">FPS</button></nav><button id="album">墨卷</button>
    <div class="action">
      <output aria-live="polite"></output>
      <button id="summon"><canvas width="500" height="144" aria-hidden="true"></canvas>
        <span>揮毫引靈</span>
      </button>
      <button id="enter"><canvas width="500" height="144" aria-hidden="true"></canvas><span>踏查山河</span></button>
    </div>`
  document.body.append(hud)
  hud.querySelectorAll('canvas').forEach(brush)
  const message = hud.querySelector('output')
  const logo = new Image()
  logo.alt = '墨蘊'
  logo.onload = () => hud.querySelector('header').replaceChildren(logo)
  logo.src = `${import.meta.env.BASE_URL}assets/logo-moyun.png`
  hud.querySelector('#summon').onclick = scroll.write
  hud.querySelector('#album').onclick = scroll.book
  let timer
  hud.querySelector('#hour').onclick = () => {
    hour = (hour+1)%3
    phase.set(0,0,0).setComponent(hour,1)
    notify(['深暮','晨霧','夜墨'][hour])
  }
  function notify(text) {
    message.textContent = text
    clearTimeout(timer)
    timer = setTimeout(() => { message.textContent = '' }, 1300)
  }
  const paper = document.createElement('canvas')
  paper.width = paper.height = 256
  const ctx = paper.getContext('2d')
  for (let i=0;i<3800;i++) {
    const x = Math.random()*256, y = Math.random()*256
    ctx.strokeStyle = i%2 ? '#40280c0e' : '#ffffde21'
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+Math.random()*8-4,y+Math.random()*6-3)
    ctx.stroke()
  }
  document.body.style.setProperty('--paper','url('+paper.toDataURL()+')')
  const fps = hud.querySelector('#fps')
  let visible = false, start = 0, count = 0
  scroll.dialog.onclose = () => {
    start = performance.now()
    count = 0
  }
  fps.onclick = () => {
    visible = !visible
    fps.setAttribute('aria-pressed',String(visible))
    fps.textContent = visible ? '— FPS' : 'FPS'
    start = performance.now()
    count = 0
  }
  return {
    phase, notify, seal:scroll.seal, dialog:scroll.dialog,
    get paused() { return scroll.dialog.open },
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
