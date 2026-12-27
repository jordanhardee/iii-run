import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/config.js'
import '../levels/relay.js'
import '../src/systems.js'
import '../src/world.js'
const { createWorld, step, relay } = globalThis.IIIRun

test('the lower route clears every patrol and collects all 13 street-level shards',()=>{
  const w = createWorld(relay)
  const takeoff=[12,20,12,12,12,44,12,12,12,0]
  let roof=0
  for(let tick=0;tick<1800 && !w.won;tick++){
    const [x,,width]=relay.roofs[roof]
    const jump = w.ground && w.x>=x+width-takeoff[roof]
    if(jump) roof++
    step(w,1,jump,1/120,true)
  }
  assert.equal(w.won,true)
  assert.equal(w.score,2900)
  assert.equal(w.lives,3)
  assert.equal(w.drones.length,0)
  assert.deepEqual([...w.collected],Array.from({length:13},(_,i)=>i))
})

test('three reserves, then a playable zero before game over',()=>{
  const w=createWorld(relay)
  for (const lives of [2,1,0]) {
    w.y=301
    tick(w)
    assert.equal(w.lives,lives)
    assert.ok(w.death)
    for(let i=0;i<140;i++) tick(w)
    assert.deepEqual([w.x,w.y],relay.spawn)
    assert.ok(!w.over)
  }
  w.y=301
  tick(w)
  assert.ok(w.over)
  assert.ok(w.events.includes("gameover"))
})

const tick=(w,jump=false,fire=false)=>step(w,0,jump,1/120,fire)

test('jumping into each block awards its power once',()=>{
  for (const blockIndex of [0,1,2]) {
    const w=createWorld(relay)
    w.drones=[]
    const b=w.blocks[blockIndex]
    w.x=b.x
    w.y=b.y+32
    let powers=0
    for(let i=0;i<240;i++){
      tick(w,i===0 || i===120)
      if(w.events.includes('power')) powers++
    }
    assert.equal(powers,1)
    assert.ok(b.power==='shield'? w.shield : w.rapid>0)
  }
})

test('shield absorbs a side hit, stomp bounces, shots destroy drones',()=>{
  for(const mode of ['shield','stomp','fire']){
    const w=createWorld(relay)
    w.drones=[{x:120,home:120,range:0,y:216}]
    w.x=mode==='fire'?70:120
    if(mode==='shield') w.shield=true
    if(mode==='stomp') Object.assign(w,{y:197,vy:160,ground:false})
    for(let i=0;i<20;i++) tick(w,false,mode==='fire')
    assert.equal(w.lives,3)
    assert.equal(w.shield,false)
    assert.equal(w.drones.length,0)
    if(mode==='stomp') assert.ok(w.vy<0)
  }
})

test('checkpoint restores the player after falling',()=>{
  const w=createWorld(relay)
  w.x=700
  w.y=175
  tick(w)
  w.y=310
  for(let i=0;i<140;i++) tick(w)
  assert.deepEqual([w.x,w.y],relay.checkpoint)
})

test('each fresh or spent block can be jumped onto and jumped off',()=>{
  for(const index of [0,1,2]) for(const used of [false,true]){
    const w=createWorld(relay)
    w.drones=[]
    const b=w.blocks[index]
    b.used=used
    w.x=b.x-40
    w.y=b.y+32
    for(let i=0;i<80;i++) step(w,i<37?1:0,i===0,1/120)
    assert.equal(w.y,b.y-20)
    assert.ok(w.ground)
    assert.equal(b.used,used)
    tick(w,true)
    assert.ok(w.vy<0)
  }
})

test('both sides block airborne movement without activating a boost',()=>{
  for(const direction of [-1,1]){
    const w=createWorld(relay)
    const b=w.blocks[0]
    w.blocks=[b]
    Object.assign(w,{x:b.x-15*direction,y:b.y,ground:false,vx:128*direction})
    step(w,direction,false,1/120)
    assert.equal(w.x,b.x-14*direction)
    assert.equal(w.vx,0)
    assert.equal(b.used,false)
  }
})

test('shield breaks, next hit shrinks, then another costs a life',()=>{
  const w=createWorld(relay)
  const drone={home:120,x:120,y:216,range:0}
  w.x=120
  w.shield=true
  w.drones=[{...drone}]
  tick(w)
  assert.equal(w.lives,3)
  assert.equal(w.score,200)
  assert.ok(!w.shield)
  for(let i=0;i<170;i++) tick(w)
  w.drones=[{...drone}]
  tick(w)
  assert.equal(w.lives,3)
  assert.ok(w.small && w.immune>0)
  for(let i=0;i<120;i++) tick(w)
  assert.equal(w.lives,3)
  for(let i=0;i<40;i++) tick(w)
  assert.equal(w.lives,2)
  assert.ok(w.death)
  assert.equal(w.score,200)
  assert.equal(w.drones.length,1)
  for(let i=0;i<140;i++) tick(w)
  assert.ok(!w.small)
})

test('a collected shard stays counted through a retry',()=>{
  const w=createWorld(relay)
  w.x=132
  tick(w)
  assert.equal(w.score,100)
  w.y=301
  for(let i=0;i<140;i++) tick(w)
  w.x=132
  tick(w)
  assert.equal(w.score,100)
})

test('left path reveals the blue box and unlocks sustained, toggleable fire',()=>{
  const w=createWorld(relay)
  const {toggleTommy}=globalThis.IIIRun
  const box=w.blocks.find(b=>b.power==='tommy')
  assert.ok(box.x+10<w.camera)
  toggleTommy(w)
  assert.ok(!w.auto)
  for(let i=0;i<140;i++) step(w,-1,false,1/120)
  for(let i=0;i<20;i++) tick(w)
  assert.ok(box.x>w.camera && Math.abs(w.x-box.x)<14)
  tick(w,true)
  for(let i=0;i<15;i++) tick(w)
  assert.ok(w.tommy && !w.auto)
  toggleTommy(w)
  let shots=0
  for(let i=0;i<120;i++){
    tick(w)
    if(w.events.includes('tommy')) shots++
  }
  assert.ok(shots>=12)
  toggleTommy(w)
  for(let i=0;i<120;i++) tick(w)
  assert.equal(w.shots.length,0)
  toggleTommy(w)
  w.y=310
  tick(w)
  assert.ok(!w.auto && w.tommy)
})

test('plain bricks stop upward motion, support landing and never grant boosts',()=>{
  const w=createWorld(relay)
  const b=w.blocks.find(b=>!b.power)
  w.x=b.x
  tick(w,true)
  for(let i=0;i<5;i++) tick(w)
  assert.ok(w.vy>=0 && !b.used && !w.shield && !w.rapid && !w.tommy)
  Object.assign(w,{y:b.y-21,vy:180,ground:false})
  tick(w)
  assert.equal(w.y,b.y-20)
  assert.ok(w.ground)
})

test('stomp triggers its own sound event',()=>{
  const w=createWorld(relay)
  w.x=140
  w.y=197
  w.vy=160
  w.drones=[{home:140,range:0,y:216}]
  tick(w)
  assert.ok(w.events.includes('stomp'))
})
