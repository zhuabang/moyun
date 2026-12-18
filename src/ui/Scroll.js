import { activeSpirit, collection, collectionKey } from '../entities/partner.js'
import { summon, spirits } from '../systems/summonEngine.js'
import { brushPad, vortex } from '../gameplay/ink.js'
import { crest } from './crest.js'

export function makeScroll() {
  const dialog = document.createElement('dialog')
  dialog.innerHTML = `
    <button class="close" aria-label="關閉">×</button>
    <section id="write">
      <h2>星墨符籙</h2>
      <small>隨心書寫，或留白聽天命</small>
      <div class="paper"><canvas aria-label="揮毫畫布"></canvas></div>
      <input placeholder="字詞輔助（選填 1–2 字）" aria-label="字詞輔助" maxlength="2" autocomplete="off">
      <footer><button id="clear">重寫</button><button id="cast">落筆引靈</button></footer>
    </section>
    <section id="result"></section>
    <section id="book"></section>`
  document.body.append(dialog)
  const find = selector => dialog.querySelector(selector)
  const canvas = find('canvas')
  const pad = brushPad(canvas)
  const input = find('input')
  function show(id) {
    for (const section of dialog.querySelectorAll('section')) section.hidden = section.id !== id
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
  }
  function reset() {
    input.value = ''
    pad.reset()
  }
  function close() { dialog.close() }
  find('.close').onclick = close
  find('#clear').onclick = reset
  dialog.oncancel = e => { if (dialog.inert) e.preventDefault() }
  function card(spirit,level) {
    const { name, race, element, rarity, lore } = spirit
    find('#result').innerHTML = `
      <small>${level}</small>
      ${crest(spirit)}
      <h2>${name}</h2>
      <b>${race} · ${element} · ${rarity}</b>
      <p>${lore}</p>
      <button>${level ? '收入墨卷' : '返回墨卷'}</button>`
    if (!level) {
      const equip = document.createElement('button')
      equip.textContent = activeSpirit().id === spirit.id ? '出戰中' : '設為出戰'
      equip.onclick = () => {
        try {
          localStorage.setItem('moyun.partner',spirit.id)
          book()
        } catch { equip.textContent = '無法儲存' }
      }
      find('#result').append(equip)
    }
    show('result')
    find('#result button').onclick = () => {
      if (level) {
        const ids = collection()
        ids.add(spirit.id)
        try { localStorage.setItem(collectionKey,JSON.stringify([...ids])) }
        catch {
          find('#result small').textContent = '無法儲存，請允許網站儲存資料'
          return
        }
      }
      book()
    }
  }
  function book() {
    const ids = collection()
    const selected = activeSpirit()
    const list = spirits.filter(s => ids.has(s.id))
    find('#book').innerHTML = `<h2>墨卷</h2><small>已結緣　${list.length} ／ ${spirits.length}</small>
      ${list.map(s=>`<button>${crest(s)}${s.name}　·　${s.element}${s.id===selected.id?'　出戰':''}</button>`).join('') || '<p>尚未結緣，試著揮毫引靈。</p>'}`
    find('#book').querySelectorAll('button').forEach((button,i) => {
      button.onclick = () => card(list[i],'')
    })
    show('book')
  }
  find('#cast').onclick = () => {
    const { spirit,level } = summon(input.value.trim(),pad.strokes)
    dialog.inert = true
    vortex(canvas,spirit.palette,() => {
      dialog.inert = false
      card(spirit,level)
    })
  }
  return { book, write() { show('write'); reset() }, dialog }
}
