import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/config.js'
import '../levels/relay.js'
import '../levels/campaign.js'
import '../src/express.js'
import '../src/systems.js'
import '../src/world.js'
import '../src/props.js'
import '../src/runner.js'
import '../src/render.js'
const {step,enter,expressIndex,nextIndex,locked,draw,expressHint}=globalThis.IIIRun
const ctx={createLinearGradient:()=>({addColorStop(){}}),fillRect(){},save(){},restore(){},
  translate(){},scale(){},fillText(){}}

test('normal and optional routes join at the foundry without changing the finale',()=>{
  assert.equal(nextIndex(3),4)
  assert.equal(nextIndex(expressIndex),4)
  assert.equal(nextIndex(5),null)
})

test('ride every carriage, lock and dodge three strikes, keep the reward',()=>{
  const w=enter(expressIndex)
  assert.ok(locked(w))
  let gap=0,locks=0,launches=0
  for(let tick=0;tick<3000 && !w.won;tick++){
    const [x,,width]=w.level.roofs[gap]
    const jump=w.ground && w.x>=x+width-12
    if(jump)gap++
    const wait=w.ship.targets.some(t=>!t.off && !w.ship.lock && w.x>=t.x-6 && w.x<=t.x+20)
    step(w,wait?0:1,jump,1/120,true)
    if(w.events.includes('siren')){
      locks++
      assert.match(expressHint(w),/LOCKED/)
    }
    if(w.ship.flash===.22) launches++
    if(tick%30===0) draw(ctx,w)
    assert.ok(!w.death && !w.god)
  }
  assert.equal(gap,6)
  assert.equal(locks,3)
  assert.equal(launches,3)
  assert.equal(w.ship.disabled,3)
  assert.equal(w.hp,2)
  assert.ok(w.won && w.shield)
  const next=enter(nextIndex(expressIndex),w)
  assert.ok(next.shield)
  assert.equal(w.score,next.score)
})

test('leaving before lock cancels targeting and staying too long damages the runner',()=>{
  const w=enter(expressIndex)
  const pad=w.ship.targets[0]
  w.x=pad.x
  w.y=pad.y
  for(let i=0;i<24;i++)step(w,0,false,1/120)
  assert.ok(w.ship.tracking)
  w.x+=31
  step(w,0,false,1/120)
  assert.ok(!w.ship.tracking && !w.ship.lock)
  w.x=pad.x
  for(let i=0;i<180;i++)step(w,0,false,1/120)
  assert.equal(w.hp,1)
  assert.ok(pad.off && locked(w))
})

test('falling cancels the current strike without undoing earlier trackers',()=>{
  const w=enter(expressIndex)
  w.ship.targets[0].off=true
  w.ship.disabled=1
  w.checkpoint=true
  w.ship.lock=w.ship.targets[1]
  w.ship.countdown=.4
  w.y=301
  for(let i=0;i<155;i++)step(w,0,false,1/120)
  assert.equal(w.lives,2)
  assert.equal(w.ship.disabled,1)
  assert.equal(w.ship.lock,null)
  assert.deepEqual([w.x,w.y],w.level.checkpoint)
})
