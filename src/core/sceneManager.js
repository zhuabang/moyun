import { activeSpirit } from '../entities/partner.js'

export function makeSceneManager(renderer, shared, hud) {
  let village, active = false, busy = false
  const curtain = document.createElement('div')
  curtain.id = 'ink-transition'
  document.body.append(curtain)

  async function switchScene(enter) {
    if (busy) return
    busy = true
    document.querySelector('main').inert = true
    curtain.hidden = false
    curtain.style.pointerEvents = 'auto'
    try {
      if (enter && !village) {
        const { createExplore } = await import('../scenes/exploreScene.js')
        village = createExplore(shared, () => switchScene(false),hud)
      }
      const bloom = [
        { transform:'scale(0) rotate(-12deg)', opacity:0 },
        { transform:'scale(1.3) rotate(0deg)', opacity:1 },
      ]
      await curtain.animate(bloom,{duration:300,fill:'forwards',easing:'ease-out'}).finished
      active = enter
      document.body.classList.toggle('exploring', enter)
      if (enter) village.enter(activeSpirit())
      else village.leave()
      await curtain.animate(bloom,{duration:300,direction:'reverse'}).finished
    } catch (error) {
      console.error(error)
      active = false
      document.body.classList.remove('exploring')
      village?.leave()
      hud.notify('未能進入溪谷，請重新整理')
    } finally {
      curtain.getAnimations().forEach(a => a.cancel())
      document.querySelector('main').inert = false
      curtain.hidden = true
      busy = false
    }
  }
  document.querySelector('#enter').onclick = () => switchScene(true)
  return {
    render(dt) {
      if (active) village.frame(renderer, dt)
      return active
    },
  }
}
