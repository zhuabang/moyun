import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {combatSystem} from '../src/systems/combatSystem.js'

// Simulate game time without creating a browser or a WebGL context.
const noop=()=>{}
globalThis.document={createElement:()=>({getContext:()=>({
  scale:noop, beginPath:noop, arc:noop, ellipse:noop, fill:noop, stroke:noop,
})})}
globalThis.Path2D=class {}

function trial() {
  const player={position:new Vector3(0,0,4),direction:new Vector3(1,0,0),equip:noop,update:noop}
  const flashes=[]
  const hud={move:new Vector3(),damage:noop,refresh:noop,flash:word=>flashes.push(word)}
  const battle=combatSystem(new Scene(),player,hud)
  battle.equip({palette:['#abcdef','#123456']})
  let time=0
  function advance(frames) {
    for(let i=0;i<frames;i++)battle.update(1/60,time+=1/60)
  }
  return {...battle,advance,flashes,player,enemy:battle.enemies[0]}
}

test('two hits charge a counter; hit-stop precedes two seconds of stun',()=>{
  const {act,advance,stats,enemy,flashes}=trial()
  advance(42)
  assert.equal(enemy.state,'charge')
  act('attack')
  advance(21)
  act('attack')
  assert.equal(stats.ink,40)
  act('skill')
  assert.equal(stats.ink,0)
  assert.deepEqual(flashes,['破'])
  advance(4)
  assert.equal(enemy.timer,2)
  advance(119)
  assert.equal(enemy.state,'stun')
  advance(3)
  assert.equal(enemy.state,'alert')
  assert.equal(stats.hp,100)
})

test('three-hit sweep, defeat and respawn in the grove',()=>{
  const {act,advance,enemy,stats}=trial()
  advance(42)
  for (const hp of [129,109,80]) {
    act('attack')
    assert.equal(enemy.hp,hp)
    advance(21)
  }
  act('skill')
  assert.equal(stats.ink,20)
  assert.equal(enemy.state,'smoke')
  advance(210)
  assert.equal(enemy.state,'dead')
  advance(70)
  assert.equal(enemy.state,'patrol')
  assert.equal(enemy.hp,145)
})

test('lunge, recovery and dodge',()=>{
  const a=trial()
  a.advance(125)
  assert.equal(a.stats.hp,84)
  a.player.position.set(19,0,19)
  a.advance(300)
  assert.ok(a.stats.hp>84)
  const b=trial()
  b.advance(103)
  b.act('step')
  b.advance(15)
  assert.equal(b.stats.hp,100)
  assert.ok(b.player.position.x>3)
})
