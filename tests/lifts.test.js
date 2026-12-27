import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/config.js'
import '../levels/relay.js'
import '../levels/campaign.js'
import '../src/guardian.js'
import '../src/systems.js'
import '../src/world.js'
const {stages,enter,step,interactable,activate}=globalThis.IIIRun
const tick=(w,dir=0,jump=false,fire=false)=>step(w,dir,jump,1/120,fire)
for(const [i,l] of stages.entries()) for(const [j,spec] of (l.lifts||[]).entries()){
  const tag=l.name+' / '+spec[4]
  test(tag+' supports a jumping, shooting rider and docks flush',()=>{
    const w=enter(i)
    const f=w.lifts[j]
    if(f.needsPower) w.linkedRelays.add(0)
    // Start to the left, walk onto the pressure switch and release movement.
    Object.assign(w,{x:f.base-45,y:f.floor})
    while(w.x<f.base-8 && w.time<1) tick(w,1)
    for(let n=0;n<70;n++) tick(w)
    assert.ok(f.y<f.floor && f.y>f.top && w.ground)
    tick(w,0,true,true)
    assert.ok(!w.ground && w.vy<0)
    assert.ok(w.events.includes('fire'))
    let landed=false
    for(let n=0;n<365;n++){
      tick(w)
      if(w.ground){
        landed=true
        assert.equal(w.y,f.y)
      }else assert.ok(!landed)
    }
    assert.ok(landed && f.arrived && !w.death && w.lives===3)
    assert.equal(w.y,f.top)
    assert.equal(f.x,f.end)
    assert.ok(w.platforms.some(([x,y])=>x===f.end+30 && y===f.top))
    // Stay at the top, then walk off. No jump, drop or invisible lip.
    for(let n=0;n<120;n++) tick(w)
    for(let n=0;n<54;n++){
      tick(w,1)
      assert.ok(w.ground && w.y===f.top)
    }
    assert.ok(w.x>f.end+30)
  })
  test(tag+' can launch immediately from the edge with Use',()=>{
    const w=enter(i)
    const f=w.lifts[j]
    if(f.needsPower) w.linkedRelays.add(0)
    Object.assign(w,{x:f.base-29,y:f.floor})
    assert.equal(interactable(w),'lift')
    activate(w,'lift')
    tick(w)
    assert.ok(w.y<f.floor && w.ground && w.x===f.base-29)
    assert.ok(w.events.includes('lift'))
    for(let n=0;n<310;n++) tick(w)
    assert.equal(w.x,f.end-29)
    assert.equal(w.y,f.top)
  })
}
test('the first shard arc makes a shield before enemy contact with varied takeoffs',()=>{
  for(const x of [140,150,160]){
    const w=enter(0)
    const notes=[]
    let jumped=false
    while(w.x<250 && w.time<3){
      const jump=!jumped && w.x>=x
      tick(w,1,jump)
      jumped||=jump
      notes.push(...w.events.filter(e=>e.startsWith('shard')))
    }
    assert.deepEqual(notes,['shard1','shard2','shard3','shard4','shard5'])
    assert.ok(w.ground && w.shield && w.x>=250 && w.lives===3)
  }
})
test('running forward reaches two recoverable nets before an open pit',()=>{
  const w=enter(0)
  for(const net of w.catches){
    for(let n=0;n<210;n++) tick(w,1,false,true)
    assert.equal(w.y,net.y)
    assert.ok(w.ground && w.lives===3)
    tick(w,1,true,true)
  }
  for(let n=0;n<230 && !w.death;n++) tick(w,1,false,true)
  assert.equal(w.lives,2)
  assert.equal(w.lastLoss,'fall')
})
test('three running jumps lead straight to the first lift and its poster from spawn',()=>{
  const w=enter(0)
  const jumps=[150,288,396]
  const f=w.lifts[0]
  for(let t=0;t<900 && !w.poster;t++){
    const jump=w.ground && w.x>=jumps[0]
    if(jump) jumps.shift()
    tick(w,w.x<502 || f.arrived?1:0,jump,true)
    assert.ok(!w.death && w.hp===2)
  }
  assert.ok(w.poster && f.arrived && !w.linked && w.lives===3)
})
