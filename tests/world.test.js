import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, step } from '../src/world.js'
import { relay } from '../levels/relay.js'

test('a running jump clears each gap and reaches the relay',()=>{
  const w = createWorld(relay)
  let roof=0
  for(let tick=0;tick<1800 && !w.won;tick++){
    const [x,,width]=relay.roofs[roof]
    const jump = w.ground && w.x>=x+width-12
    if(jump) roof++
    step(w,1,jump,1/120)
  }
  assert.equal(w.won,true)
  assert.equal(w.collected.size,relay.shards.length)
})

test('falling resets position and pickups',()=>{
  const w=createWorld(relay)
  w.y=301
  w.collected.add(0)
  step(w,0,false,1/120)
  assert.deepEqual(w,createWorld(relay))
})
