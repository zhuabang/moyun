import { battle,mantras,config,cells,roster } from '../systems/combatSystem.js'
import { spirits } from '../systems/summonEngine.js'
import { owned,discover,resolveSpirit } from '../entities/partner.js'
import { icon,portrait } from '../entities/portraits.js'
import { ritual,flight } from './ritual.js'
import '../ui/arena.css'

const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const pet=id=>resolveSpirit(id)??roster.find(s=>s.id===id)
const figure=(s,size=s.size)=>'<div class="figure" style="--size:'+config.grid.size[size]+'px">'+icon(s)+'</div>'
const grid=(side,mark)=>'<div class="matrix" data-side="'+side+'">'+cells.map(cell=>
  `<button class="tile ${mark===cell?'blessed':''}" data-cell="${cell}"><em>${cell}</em></button>`).join('')+'</div>'

export function createArena(){
  const root=document.createElement('dialog')
  root.id='arena'
  document.body.append(root)
  const q=s=>root.querySelector(s)
  const all=s=>[...root.querySelectorAll(s)]
  const tile=(side,cell)=>q('[data-side="'+side+'"] [data-cell="'+cell+'"]')
  let team,enemy,mantra,practice,done,match,selected,choices,auto,busy,skip,target
  let run=0
  const pieces=new Map()
  root.oncancel=e=>e.preventDefault()
  function start(lead,training,finish) {
    practice=training
    done=finish
    const pool=[lead,...owned(),...spirits]
    choices=pool.filter((p,i)=>pool.findIndex(s=>s.id===p.id)===i)
    if(!practice)choices=choices.slice(0,Math.max(config.teamSize,owned().length))
    const ids=practice?config.encounters.trial:choices.slice(0,config.teamSize).map(p=>p.id)
    team=ids.map((id,i)=>({id,cell:config.encounters.formation[i],evolved:practice&&id==='bear'}))
    const wild=config.encounters.wild
    const rivals=practice?config.encounters.large:wild[Math.floor(Math.random()*wild.length)]
    enemy=rivals.map((id,i)=>({id,cell:config.encounters.enemyCells[i]}))
    mantra=mantras[4]
    selected=team[0]
    skip=false
    auto=false
    target=null
    root.showModal()
    window.addEventListener('resize',resize)
    setup()
  }
  function resize(){sizeBoard(team.concat(enemy))}
  function finish(reward) {
    window.removeEventListener('resize',resize)
    run++
    root.close()
    root.replaceChildren()
    pieces.clear()
    done(reward)
  }
  function sizeBoard(units) {
    const large=units.some(u=>u.size==='large'||u.evolved||pet(u.id).size==='large')
    const pitch=large?'clamp(84px, '+(innerWidth>=640?'calc((100dvh - 100px) / 3)':'calc((100dvh - 144px) / 6)')+', '+config.grid.expanded+'px)':config.grid.base+'px'
    root.style.setProperty('--pitch',pitch)
  }
  function setup() {
    sizeBoard(team.concat(enemy))
    root.innerHTML=`<div class="folio">
      <div class="kicker">${practice?'巨獸演練':'溪谷遭遇'}　·　南上北下</div>
      <h2>布陣擇言</h2>
      <div class="pre-columns"><div>
      <div class="rivals">敵陣　${enemy.map(e=>pet(e.id).name).join(' · ')}</div>
      ${grid(0,mantra.cell)}
      <div class="tiny">拖曳換位或點空格 · 選下方墨寵換將</div>
      ${!practice&&owned().length<3?'<div class="tiny">不足三隻時，由溪谷靈獸暫援</div>':''}
      <div class="roster">${choices.map(s=>`<button data-pet="${s.id}" class="${selected.id===s.id?'picked':''}">${icon(s)}${s.name}</button>`).join('')}</div>
      <div class="tiny">${pet(selected.id).uniqueAbility}　·　${pet(selected.id).skills.slice(1).map(a=>a.name).join(' ／ ')}</div>
      </div><div>
      <h3>九字真言</h3>
      <div class="words">${mantras.map(m=>`<button data-word="${m.word}" class="${mantra===m?'chosen':''}">${m.cell}　${m.name}<b>${m.word}</b></button>`).join('')}</div>
      <div class="rule">${mantra.description}</div>
      <label><input type="checkbox" ${skip?'checked':''}> 跳過戰前演出</label>
      <div class="commands"><button id="withdraw">返回</button><button class="red" id="begin">開陣</button></div>
      </div></div></div>`
    for(const slot of team) {
      const s=pet(slot.id),node=tile(0,slot.cell)
      node.insertAdjacentHTML('beforeend',figure(s,slot.evolved?'large':s.size))
      node.classList.toggle('picked',slot===selected)
    }
    const swap=(slot,cell)=>{
      const other=team.find(s=>s.cell===cell)
      if(other)other.cell=slot.cell
      slot.cell=cell
      selected=slot
      setup()
    }
    for(const node of all('.tile')) {
      const cell=+node.dataset.cell
      const slot=team.find(p=>p.cell===cell)
      node.onclick=()=>{
        if(slot && slot!==selected){selected=slot;setup()}
        else if(!slot)swap(selected,cell)
      }
      node.onpointerdown=e=>{
        if(!slot||!e.isPrimary)return
        node.setPointerCapture(e.pointerId)
        const el=node.querySelector('.figure')
        node.onpointermove=p=>{
          el.style.transform='translate('+(p.clientX-e.clientX)+'px,'+(p.clientY-e.clientY)+'px)'
          el.style.zIndex=10
          el.style.pointerEvents='none'
        }
        node.onpointerup=p=>{
          node.onpointermove=null
          el.style.transform=el.style.zIndex=''
          const dest=document.elementFromPoint(p.clientX,p.clientY)?.closest('.tile')
          if(dest&&dest!==node)swap(slot,+dest.dataset.cell)
        }
        node.onpointercancel=()=>setup()
      }
    }
    for(const b of all('[data-pet]'))b.onclick=()=>{
      const other=team.find(u=>u.id===b.dataset.pet)
      if(other)swap(selected,other.cell)
      else {selected.id=b.dataset.pet;selected.evolved=practice&&selected.id==='bear';setup()}
    }
    for(const b of all('[data-word]'))b.onclick=()=>{
      mantra=mantras.find(m=>m.word===b.dataset.word)
      setup()
    }
    q('input').onchange=e=>{skip=e.target.checked}
    q('#withdraw').onclick=()=>finish()
    q('#begin').onclick=begin
  }
  async function begin(){
    if(!skip) {
      root.innerHTML='<div class="invocation"><canvas></canvas><h2>'+mantra.name+'・'+mantra.word+'</h2></div>'
      await ritual(q('canvas'),mantra,portrait(pet(team[0].id)).texture.image)
    }
    match=battle([team,enemy],mantra.word)
    discover(match.units)
    root.scrollTop=0
    root.innerHTML=`<div class="duel"><div class="battle-bar">
      <button id="flee">撤離</button><strong></strong><button id="auto">自動</button></div>
      <div class="queue"></div>
      <div class="fields"><div><div class="camp">敵方 · 點選目標</div>${grid(1)}</div>
      <div><div class="camp">我方 · ${mantra.name}「${mantra.word}」</div>${grid(0,mantra.cell)}</div></div>
      <div class="log" role="status"></div><div class="skills"></div></div>`
    for(const u of match.units) {
      const el=document.createElement('div')
      el.className='unit'
      el.innerHTML=figure(u)+'<div class="hp"></div><div class="qi"></div>'
      pieces.set(u,el)
      tile(u.side,u.cell).append(el)
      if(u.team)el.onclick=()=>{
        if(u.hp>0&&!busy){target=u;render()}
      }
    }
    q('#auto').onclick=()=>{
      auto=!auto
      q('#auto').textContent=auto?'手動':'自動'
      if(auto&&!busy)turn()
    }
    q('#flee').onclick=()=>finish()
    busy=false
    render()
    if(match.current.team)q('.log').textContent='真言展開　·　'+mantra.word
    if(match.current.team)turn()
  }
  function render() {
    const u=match.current
    if(!target?.hp)target=match.units.find(p=>p.team&&p.hp)
    for(const [p,el] of pieces) {
      el.hidden=!p.hp
      el.classList.toggle('current',u===p)
      el.classList.toggle('target',target===p)
      el.querySelector('.hp').style.width=100*p.hp/p.baseStats.hp+'%'
      el.querySelector('.qi').style.width=p.ink+'%'
      el.title=p.name+'　生命 '+p.hp+'　盾 '+p.shield+'　墨 '+p.ink
    }
    q('.battle-bar strong').textContent='第 '+match.round+' 回　·　'+mantra.word+(match.shared?' × '+match.shared:'')
    q('.queue').innerHTML=match.queue.map(p=>'<span class="'+(p.team?'foe':'')+'">'+icon(p)+Math.round(p.order)+'</span>').join(' › ')
    const bar=q('.skills')
    bar.replaceChildren()
    if(!u||u.team||busy||auto)return
    q('.log').textContent=u.name+'　血 '+u.hp+'　墨 '+u.ink+'　盾 '+u.shield+'　敵血 '+(target?.hp??0)
    u.skills.forEach((s,i)=>{
      const b=document.createElement('button')
      b.innerHTML=s.name+'<small>'+(u.cd[i]?'冷卻 '+u.cd[i]:s.effect==='throw'&&!match.legal(u,i)&&u.ink>=s.cost?'需鄰寵':i?'耗墨 '+s.cost:'墨 +25')+'</small>'
      b.disabled=!match.legal(u,i)
      b.onclick=()=>turn(i)
      bar.append(b)
    })
  }
  async function turn(index) {
    const token=run
    busy=true
    q('.skills').replaceChildren()
    do {
      const actor=match.current
      const victim=actor.team?(practice?match.units.find(p=>!p.team&&p.id==='bear'&&p.hp):null):target
      const events=match.advance(index,victim)
      index=undefined
      for(const event of events) {
        if(token!==run)return
        const {type,u,text,other}=event
        const el=pieces.get(u)
        if(type==='move') {
          q('.log').textContent=u.name+'　·　'+text+'　→　'+other.name
          el.animate([{transform:'scale(1.23,.74)'},{transform:'scale(.86,1.2) translateY(-12px)'},{transform:'none'}],300)
        } else {
          if(type==='hit')el.querySelector('.figure').animate([
            {transform:'scale(1.24,.72) rotate(-8deg)'},{transform:'scale(.9,1.16)'},{transform:'none'}
          ],350)
          const stamp=document.createElement('b')
          stamp.className='stamp'
          stamp.textContent=text
          el.append(stamp)
          stamp.animate([{opacity:1,transform:'scale(1.45) rotate(-12deg)'},{offset:.7,opacity:1},{opacity:0,transform:'translateY(-18px)'}],840).onfinish=()=>stamp.remove()
          if(type==='flight'||type==='escape'||type==='assist'){
            const dest=event.dest?tile(event.dest.side,event.dest.cell):pieces.get(other).parentElement
            await flight(root,el,el.parentElement,dest,event)
            if(token!==run)return
            if(type==='flight')dest.append(el)
          }
        }
        await wait(type==='move'?225:115)
      }
      if(token!==run)return
      render()
      if(match.winner()!==null) {
        await wait(480)
        if(token===run)summary(match.settle())
        return
      }
      await wait(180)
      if(token!==run)return
    }while(auto||match.current.team||match.current.root)
    busy=false
    render()
  }
  function summary({victory,chance,counts,spirit}){
    root.scrollTop=0
    root.innerHTML=`<div class="folio summary"><h2>${victory?'墨陣告捷':'墨陣散去'}</h2>
      <p>全隊氣血與墨氣已回滿</p>
      ${victory?'<p>本場靈氣　'+Object.entries(counts).map(([e,n])=>e+' × '+n).join('　')+'</p><p>聚靈觸發率 '+Math.round(chance*100)+'%</p>':''}
      ${spirit?icon(spirit)+'<h3>'+spirit.name+' · 靈氣凝聚</h3><button class="red" id="seal">聚靈揮毫 · 一次</button>':'<p>山風過澗，餘墨歸林。</p>'}
      <button id="resume">返回溪谷</button></div>`
    if(spirit) {
      discover([spirit])
      q('#seal').onclick=()=>finish(spirit)
    }
    q('#resume').onclick=()=>finish()
    if(!victory){
      const token=run
      setTimeout(()=>{if(run===token)finish()},2400)
    }
  }
  return {start,get open(){return root.open}}
}
