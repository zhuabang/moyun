import {test} from 'node:test'
import assert from 'node:assert/strict'
import {battle,config,mantras} from '../src/systems/combatSystem.js'
import {gather} from '../src/systems/gather.js'
import {summon} from '../src/systems/summonEngine.js'

const p=(id,cell,evolved=false)=>({id,cell,evolved})
const unit=(id,cell=5)=>[p(id,cell)]
const rivals=[p('roc',8),p('dog',5),p('yak',6)]

test('confirmed text only: direct, weighted components, race, then chance',()=>{
  assert.equal(summon('狗水').spirit.id,'carp')
  assert.equal(summon('狗').spirit.id,'dog')
  assert.equal(summon('淋',()=>.32).spirit.element,'水')
  assert.equal(summon('淋',()=>.34).spirit.element,'木')
  assert.equal(summon('狗羽',()=>.9).level,'種族感應')
  assert.equal(summon('夢',()=>0).level,'天命偶遇')
})

test('size order, opening effects and independent resources',()=>{
  const a=battle([[p('dog',3),p('bear',5,true)],rivals],'皆')
  assert.deepEqual(a.queue.map(u=>u.order),[45,45,14,5,3])
  assert.deepEqual(a.units.map(u=>u.ink),[35,20,0,0,0])
  assert.equal(a.units.filter(u=>u.size==='large').length,3)
  const b=battle([[p('bear',5),p('carp',3)],unit('dog')],'臨')
  assert.deepEqual(b.units.map(u=>u.shield),[34,16,0])
  assert.equal(b.units[0].until,3)
  const c=battle([unit('dog',4),unit('bear')],'前',()=>.99)
  assert.equal(c.current.order,54)
  c.advance(0)
  assert.equal(c.units[0].ink,25)
  assert.equal(c.units[1].ink,10)
})
test('throw allows front or sides only and preserves occupancy',()=>{
  const a=battle([[p('dog',3),p('bear',5,true)],unit('yak')],'列',()=>0)
  a.current.ink=50
  assert.ok(a.legal(a.current,2))
  const actions=a.advance(2)
  assert.equal(a.units[1].side,1)
  assert.notEqual(a.units[1].cell,a.units[2].cell)
  assert.equal(a.units[0].ink,0)
  assert.equal(a.units[0].cd[2],3)
  assert.ok(actions.some(e=>e.text==='義'))
  for(const pos of [4,8,6,1]){
    const b=battle([[p('dog',5),p('bear',pos)],unit('roc')],'列')
    b.current.ink=100
    assert.equal(b.legal(b.current,2),false)
  }
})
test('kidnap returns survivor, bowl stuns only surrounding helpers, anchor cancels',()=>{
  for(const roll of [.1,.67]){
    const a=battle([unit('bear'),rivals],'鬥',()=>roll)
    const actions=a.advance(1)
    assert.equal(a.units[0].side,0)
    assert.equal(a.units[0].cell,5)
    if(roll<.65) {
      assert.deepEqual(a.units.map(u=>u.root),[0,1,0,1])
      assert.equal(actions.filter(e=>e.bowl).length,1)
    } else assert.equal(actions.filter(e=>e.type==='assist').length,2)
  }
  const b=battle([unit('bear',1),rivals],'陣',()=>0)
  assert.ok(b.advance(1).some(e=>e.text==='陣'))
  assert.equal(b.shared,2)
  assert.equal(b.units[0].extra,0)
})
test('midline escape prevents every subsequent hit',()=>{
  const a=battle([unit('sparrow'),rivals],'皆',()=>0)
  a.advance(0)
  const events=a.advance(1)
  assert.ok(events.some(e=>e.type==='escape'))
  assert.ok(events.every(e=>e.type!=='hit'&&e.type!=='assist'))
})
test('gathering respects victory chance, element counts and distinct fusion',()=>{
  const pool=['木','木','火'].map(element=>({element}))
  const values=[.45,.66,.079,.2]
  const prize=gather(pool,()=>values.shift())
  assert.equal(prize.spirit.element,'木')
  assert.equal(prize.spirit.secondary,'火')
  assert.equal(gather(pool,()=>.46).spirit,undefined)
  assert.equal(gather(pool.slice(0,1),()=>0).spirit.secondary,undefined)
  assert.equal(gather([...pool,...pool],()=>1).chance,.6)
})
test('all nine formations finish with no overlapping living units or repeated settlement',()=>{
  for(const {word} of mantras) {
    const a=battle([[p('dog',3),p('bear',5,true),p('deer',7)],rivals],word,()=>.27)
    let turns=0
    while(a.winner()===null&&turns++<250) {
      a.advance()
      const slots=a.units.filter(p=>p.hp).map(p=>p.side+'-'+p.cell)
      assert.equal(new Set(slots).size,slots.length)
    }
    assert.ok(a.settle())
    assert.equal(a.settle(),null)
    assert.ok(a.units.filter(u=>!u.team).every(u=>u.hp===u.baseStats.hp&&u.ink===config.ink.max))
  }
})

test('九宮格的異常延時、解除與生命回復',()=>{
  const v=battle([unit('deer',2),unit('bear')],'在',()=>.75)
  v.advance(1)
  assert.equal(v.units[1].root,2)
  const c=battle([unit('bear',6),unit('deer')],'者',()=>.2)
  c.units[0].hp=150
  const result=c.advance(1)
  assert.ok(result.some(e=>e.text==='者'))
  assert.equal(c.units[0].root,0)
  assert.equal(c.units[0].extra,0)
  assert.equal(c.shared,2)
})
test('無戰果不可聚靈，五行比例與尺寸皆不受筆跡影響',()=>{
  assert.equal(gather([],()=>0).spirit,undefined)
  const a=battle([unit('dog'),unit('yak')],'臨')
  assert.equal(a.settle(),null)
  a.units[0].hp=0
  assert.equal(a.settle().spirit,undefined)
  assert.equal(a.settle(),null)
})
