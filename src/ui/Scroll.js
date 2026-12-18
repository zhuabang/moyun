import { summon, spirits } from '../systems/summonEngine.js'
import { brushPad,vortex } from '../gameplay/ink.js'
import { suggest } from '../gameplay/recognize.js'
import { activeSpirit,collection,owned,equip,history,seen,record,discover,collect,legacy,resolveSpirit } from '../entities/partner.js'
import { icon } from '../entities/portraits.js'
import roster from '../data/spirits.json' with {type:'json'}
import rules from '../data/combatConfig.json' with {type:'json'}

export function makeScroll() {
  const dialog=document.createElement('dialog')
  dialog.innerHTML=`
    <button class="close" aria-label="關閉">×</button>
    <section id="write">
      <h2>星墨符籙</h2><small></small>
      <div class="paper"><canvas aria-label="揮毫畫布"></canvas></div>
      <div class="letters"></div>
      <input placeholder="確認字詞或輸入一至二字" aria-label="字詞輔助" maxlength="2" autocomplete="off">
      <footer><button id="clear">重寫</button><button id="cast">落筆引靈</button></footer>
    </section>
    <section id="result"></section>
    <section id="book"></section>`
  document.body.append(dialog)
  const find=q=>dialog.querySelector(q)
  const canvas=find('canvas'),pad=brushPad(canvas),input=find('input')
  const choices=find('.letters'),hint=find('#write small')
  let reward=null, busy=false
  function show(id) {
    for(const s of dialog.querySelectorAll('section'))s.hidden=s.id!==id
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  function reset() {
    input.value=''
    choices.replaceChildren()
    pad.reset()
    hint.textContent=reward?'聚靈僅此一次，請確認字詞':'寫下一字，再確認下方候選字'
  }
  function write(target=null) {
    reward=target
    find('#write h2').textContent=reward?'聚靈揮毫':'星墨符籙'
    find('#cast').textContent=reward?'落筆封印':'落筆引靈'
    show('write')
    reset()
  }
  canvas.addEventListener('pointerup',()=>{
    choices.replaceChildren()
    const guesses=suggest(pad.strokes)
    for(const char of guesses){
      const b=document.createElement('button')
      b.textContent=char
      b.onclick=()=>{input.value=char}
      choices.append(b)
    }
    input.value=guesses[0]??''
  })
  function close(){if(!busy)dialog.close()}
  find('.close').onclick=close
  dialog.oncancel=e=>{if(busy)e.preventDefault()}
  find('#clear').onclick=reset
  function card(s,label='',success=true,tab=0) {
    const result=find('#result')
    const saved=collection().has(s.id)
    result.innerHTML=`
      <small>${label||s.uniqueAbility}</small>
      ${icon(s)}<h2>${s.name}</h2>
      <b>${s.race} · ${s.element} · ${s.evolvedName}</b>
      <p>${s.appearanceNote}</p>
      <small class="details">${({fly:'飛行',land:'陸棲',water:'水生'})[s.movement]} · ${({small:'小型',medium:'中型',large:'大型'})[s.size]}<br>血 ${s.baseStats.hp}　攻 ${s.baseStats.atk}　防 ${s.baseStats.def}　敏 ${s.baseStats.agi}</small>
      <p>${s.skills.map(a=>a.name).join(' ／ ')}<br>獨立能力 · ${s.uniqueAbility}</p>
      <button>${label?(success?'收入墨卷':'返回山河'): '返回圖卷'}</button>`
    show('result')
    result.querySelector('button').onclick=()=>{
      if(label&&success)collect(s)
      if(label&&!success)close()
      else book(tab)
    }
    if(!label&&saved) {
      const b=document.createElement('button')
      b.textContent=activeSpirit().id===s.id?'出戰中':'設為出戰'
      b.onclick=()=>{equip(s);book()}
      result.append(b)
    }
  }
  function book(tab=0) {
    const tabs=['萬墨蘊靈圖卷','山海異聞錄','書寫紀錄']
    const root=find('#book')
    root.innerHTML='<h2>'+tabs[tab]+'</h2><div class="tabs">'+['圖卷','異聞','書寫'].map((x,i)=>'<button aria-pressed="'+(i===tab)+'">'+x+'</button>').join('')+'</div>'
    root.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>book(i))
    const note=text=>{
      const p=document.createElement('p')
      p.textContent=text
      root.append(p)
    }
    if(tab===2){
      const chars=history()
      note('已記錄 '+chars.length+' 字')
      note(chars.map(a=>a.char).reverse().join('　'))
    } else {
      const ids=seen()
      const list=tab===0?owned():[...ids].map(id=>resolveSpirit(id)??roster.find(p=>p.id===id)).filter(Boolean)
      const lead=activeSpirit()
      note(tab?'已見 '+list.length+' 種':'已結緣 '+list.length+' ／ 初始五行 '+spirits.filter(s=>collection().has(s.id)).length+' 種')
      for(const s of list){
        const b=document.createElement('button')
        b.innerHTML=icon(s)+s.name+'　·　'+s.element+(!tab&&s.id===lead.id?'　出戰':'')
        b.onclick=()=>card(s,'',true,tab)
        root.append(b)
      }
      if(!tab){
        const old=Object.keys(legacy).filter(id=>collection().has(id))
        if(old.length)note('舊卷留存 · '+old.map(id=>legacy[id]).join('、'))
      }
    }
    show('book')
  }
  find('#cast').onclick=async()=>{
    if(busy)return
    const word=input.value.trim()
    if(!/^\p{Script=Han}{1,2}$/u.test(word)){
      hint.textContent='請先確認一至二個漢字'
      return
    }
    busy=true
    dialog.inert=true
    record(word)
    const target=reward
    reward=null
    const {spirit,level}=target?{spirit:target,level:'戰後聚靈'}:summon(word)
    discover([spirit])
    const success=!target||Math.random()<rules.gather.seal
    if(level==='天命偶遇'){
      hint.textContent='墨跑偏了，還好靈獸認得路！'
      await new Promise(resolve=>setTimeout(resolve,1100))
    }
    hint.textContent='一滴墨入水，萬籟有回聲'
    vortex(canvas,spirit.palette,()=>{
      busy=false
      dialog.inert=false
      card(spirit,target?(success?'聚靈封印成功':'墨緣未定 · 已記錄書寫'):level,success)
    })
  }
  return {book:()=>book(),write:()=>write(),seal:write,dialog}
}
