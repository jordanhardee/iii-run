import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/config.js'
import '../levels/relay.js'
import '../levels/campaign.js'
import '../src/guardian.js'
import '../src/systems.js'
import '../src/world.js'
import '../src/props.js'
import '../src/runner.js'
import '../src/render.js'
const {campaign,stages,enter,step,draw}=globalThis.IIIRun
const {activate,interactable,locked,spend,switchGun}=globalThis.IIIRun
const routes=[
 [158,283,408,606,737,837,1032,1146,1278],
 [700,901,1054],
 [430,574,1005,1135],
 [85,163,697,770,885],
 [158,272,470,625,816,912,988,1151,1255,1369],
 [315,568,1000,1196],
 [269,527,1046,1278],
 [197,346]
]
const canvas={createLinearGradient:()=>({addColorStop(){}}),fillRect(){},save(){},restore(){},
    translate(){},scale(){},fillText(){}}
function play(i,route,peace=false){
  const w=enter(i)
  let n=0
  for(let t=0;t<3000&&!w.won;t++){
    const jump=w.ground && w.x>=route[n]
    if(jump) n++
    const action=interactable(w)
    if(w.ground && ['crack','rescue','relay','breaker'].includes(action)) activate(w,action)
    const stop=!peace && w.boss && w.x>=800 || i===7 && w.x>=902 && !w.lifts[0].arrived
    step(w,stop?0:1,jump,1/120,!peace)
    if(t%240===0) draw(canvas,w)
    assert.ok(!w.death && !w.god)
  }
  assert.ok(w.won)
  return w
}
for(const [position,i] of campaign.entries()){
  const l=stages[i]
  test(l.id+' can be cleared without losing a life',()=>{
    const w=play(i,routes[position])
    if(i===1) assert.ok(w.open)
    if(i===2) assert.ok(w.lifts.every(f=>f.arrived))
    if(i===3) assert.equal(w.saved.size,3)
    if(i===5) assert.ok(!w.boss && !w.peace)
  })
}
test('guardian bypass can be reached without firing',()=>{
  const w=play(5,[197,346,490,580,696],true)
  assert.ok(w.peace && w.standby && !w.boss)
  assert.equal(w.disabledBreakers,3)
})
test('mandatory objectives lock the exit',()=>{
  for(const i of [1,3,5]) assert.ok(locked(enter(i)))
})
test('Nano, upgrades and Nanogun pickups',()=>{
  const w=enter(1)
  for(const item of [...w.items]){
    Object.assign(w,{x:item.x,y:item.y})
    step(w,0,false,1/120)
  }
  assert.equal(w.weapon,'scatter')
  step(w,0,false,1/120,true)
  assert.equal(w.shots.length,3)
  switchGun(w)
  assert.equal(w.weapon,'pistol')
  assert.equal(w.points,1)
  assert.ok(spend(w,'Health'))
  assert.equal(w.hp,3)
  assert.ok(!spend(w,'Attack'))
})
test('turret rounds strip armor, then health',()=>{
  const w=enter(5)
  w.x=180
  for(const expected of [[50,2],[100,1]]){
    w.immune=0
    w.hostile.push({x:w.x,y:w.y-9,vx:0,vy:0,life:1})
    step(w,0,false,1/120)
    assert.deepEqual([w.armor,w.hp],expected)
  }
})
test('rooftop climb still reaches all three ledges',()=>{
  const w=enter(0),heights=[]
  for(let t=0;t<200;t++){
    step(w,1,w.ground,1/120)
    if(w.ground) heights.push(w.level.spawn[1]-w.y)
  }
  assert.deepEqual(heights,[52,107,142])
})
test('stage changes keep run progress and reset the checkpoint',()=>{
  const w=Object.assign(enter(1),{score:3250,lives:1,checkpoint:true,tommy:true,shield:true})
  for(const i of [2,3,4,5]){
    const next=enter(i,w)
    assert.equal(next.score,3250)
    assert.equal(next.lives,1)
    assert.ok(next.tommy && next.shield && !next.checkpoint)
    assert.equal(enter(i).score,0)
  }
})
test('god mode prevents enemy damage and recovers from pits',()=>{
  const w=enter(3)
  w.god=true
  w.drones=[{home:w.x,y:w.y,range:0}]
  step(w,0,false,1/120)
  assert.ok(!w.small)
  w.y=310
  step(w,0,false,1/120)
  assert.equal(w.lives,3)
  assert.equal(w.y,w.level.spawn[1])
})

test('quick taps hop while holding reaches the upper lane',()=>{
  const height=held=>{
    const w=enter(0)
    let apex=w.y
    for(let i=0;i<100;i++){
      step(w,0,!i,1/120,false,held)
      apex=Math.min(apex,w.y)
    }
    return 216-apex
  }
  assert.ok(height(false)<34)
  assert.ok(height(true)>55)
})

test('dash turns incoming fire against its source and restores charge',()=>{
  const w=enter(5)
  const gun=w.turrets[0]
  Object.assign(w,{x:gun.x-80,y:gun.y})
  w.hostile.push({source:gun,x:w.x+15,y:w.y-12,vx:-108,vy:0,life:2})
  step(w,1,false,1/120,false,false,true)
  assert.ok(w.events.includes('reflect'))
  assert.equal(w.recharge,0)
  assert.equal(w.armor,100)
  for(let i=0;i<36;i++) step(w,0,false,1/120)
  assert.equal(w.turrets.length,0)
})

test('dash cannot bypass a shutter or immediately repeat',()=>{
  const w=enter(1)
  const [x,y]=w.level.gate
  Object.assign(w,{x:x-26,y})
  for(let i=0;i<35;i++) step(w,1,false,1/120,false,false,true)
  assert.ok(w.x<x && !w.open)
  assert.ok(!w.dashing && w.recharge>0)
})

test('the rescue train waits for three shelters, then departs before results',()=>{
  const w=enter(3)
  w.x=w.level.finish
  step(w,0,false,1/120)
  assert.ok(!w.won && !w.departure)
  w.saved=new Set([0,1,2])
  for(let t=0;t<60&&!w.departure;t++) step(w,1,false,1/120)
  assert.ok(w.departure && !w.won)
  assert.ok(w.events.includes('train'))
  for(let t=0;t<280;t++) step(w,0,false,1/120)
  assert.ok(w.won)
})

for(const i of [0,3,4]) test('Ride, walk straight off and collect '+stages[i].poster[2],()=>{
  const w=enter(i)
  const f=w.lifts[0]
  const [px,py]=w.level.poster
  Object.assign(w,{x:f.base,y:f.floor})
  for(let t=0;t<320;t++){
    step(w,0,false,1/120)
    assert.ok(w.ground && w.x===f.x && w.y===f.y)
  }
  assert.equal(w.x,f.end)
  assert.equal(w.y,py)
  draw(canvas,w)
  for(let t=0;t<150;t++){
    step(w,w.x<px-8?1:0,false,1/120)
    assert.ok(w.ground && w.y===py)
  }
  assert.ok(w.poster && w.score>=750 && !w.death)
  for(let t=0;t<240;t++) step(w,0,false,1/120)
  assert.equal(f.progress,0)
  assert.equal(f.y,f.floor)
})
test('Running into the practice gap allows a jump out without damage',()=>{
  const w=enter(0)
  for(let t=0;t<200;t++) step(w,1,false,1/120)
  assert.equal(w.y,236)
  for(let t=0;t<80;t++) step(w,1,t===0,1/120)
  assert.equal(w.y,193)
  assert.equal(w.lives,3)
})
test('Five shards protect the player and the next five power up a shielded player',()=>{
  const w=enter(1)
  w.open=true
  for(const [n,[x,y]] of w.level.shards.entries()){
    Object.assign(w,{x,y:y+13,vy:0})
    step(w,0,false,1/120)
    assert.equal(w.shield,n>=4)
  }
  assert.equal(w.rapid,10)
  assert.equal(w.lives,4)
})

test('A rider walking off early can board the returning platform again',()=>{
  const w=enter(0)
  const f=w.lifts[0]
  Object.assign(w,{x:f.x,y:f.y})
  for(let t=0;t<86;t++) step(w,0,false,1/120)
  assert.ok(w.y<208)
  for(let t=0;t<240;t++) step(w,t<34?-1:0,false,1/120)
  assert.equal(f.progress,0)
  assert.equal(w.y,208)
  for(let t=0;t<90;t++) step(w,w.x<f.base-6?1:0,false,1/120)
  assert.ok(w.y<208 && w.ground)
})
test('Red exit doors physically stop the runner until the rescue is complete',()=>{
  const w=enter(3)
  w.x=w.level.finish-32
  for(let t=0;t<60;t++) step(w,1,false,1/120)
  assert.equal(w.x,w.level.finish-24)
  assert.ok(!w.departure && !w.won)
})

test('four deliberate jumps from spawn power a continuous upper crossing',()=>{
  const w=enter(0)
  let jumps=0,links=0
  for(let i=0;i<450 && w.x<500;i++){
    const jump=w.ground && jumps<4
    if(jump) jumps++
    step(w,1,jump,1/120)
    if(w.events.includes('unlock')) links++
    assert.ok(w.y+Math.round(w.headroom)>=32,'runner remains below the top edge')
    if(w.x>385) assert.ok(w.ground && w.y===106)
  }
  assert.equal(links,1)
  assert.ok(w.x>=500 && w.linked && w.lives===3)
  assert.equal(w.platforms.filter(p=>p===w.level.bridge.deck).length,1)
  assert.equal(enter(0).platforms.includes(w.level.bridge.deck),false)
})
test('lab pulses cannot hurt, and dashing into one awards a shield once',()=>{
  const w=enter(2)
  Object.assign(w,{x:666,y:221,armor:50})
  let fired=0,returns=0
  for(let t=0;t<880;t++){
    const dash=fired===2 && w.hostile.some(b=>b.x-w.x<43)
    step(w,0,false,1/120,false,false,dash)
    if(w.events.includes('link')) fired++
    if(w.events.includes('reflect')) returns++
  }
  assert.equal(fired,2)
  assert.equal(returns,1)
  assert.equal(w.score,500)
  assert.equal(w.armor,50)
  assert.ok(w.shield && w.trainer.done && !w.recharge)
})
test('holding right or dashing at a shaft leaves the lift usable',()=>{
  const w=enter(2)
  for(let t=0;t<210;t++) step(w,1,false,1/120,false,false,t===144)
  assert.ok(w.ground && w.y<227)
  for(let t=0;t<210;t++) step(w,1,false,1/120)
  assert.ok(w.y===106 && w.x>220)
})
test('reflect live turret fire to cool the casting line for this sector only',()=>{
  const w=enter(4)
  Object.assign(w,{x:361,y:190})
  for(let t=0;t<360;t++){
    const dash=w.hostile.some(b=>b.x-w.x<42)
    step(w,0,false,1/120,false,false,dash)
  }
  assert.ok(w.cooled)
  assert.equal(globalThis.IIIRun.ventPhase(w,0),0)
  assert.ok(!enter(4).cooled)
})

test('underworks lift responds only after the floor relay supplies power',()=>{
  const w=enter(7)
  const [lift]=w.lifts
  Object.assign(w,{x:lift.x,y:lift.y})
  for(let t=0;t<35;t++) step(w,0,false,1/120)
  assert.equal(lift.progress,0)
  assert.ok(locked(w))
  ;[w.x,w.y]=w.level.relays[0]
  activate(w,'relay')
  assert.ok(w.linkedRelays.has(0) && locked(w))
  Object.assign(w,{x:lift.x,y:lift.y})
  for(let t=0;t<250;t++) step(w,0,false,1/120)
  assert.ok(lift.arrived)
})
test('bulwarks block regular shots behind their closed armor',()=>{
  const w=enter(8)
  const gun=w.turrets[0]
  function shoot(kind){
    w.shots=[{x:gun.x,y:gun.y-13,life:1,vx:0,vy:0,gun:kind,damage:3}]
    step(w,0,false,1/120)
  }
  shoot('pulse')
  assert.equal(gun.hp,7)
  shoot('return')
  assert.equal(gun.hp,4)
  gun.aim=Math.PI
  shoot('pulse')
  assert.equal(gun.hp,1)
})
test('hunter telegraphs its new position before blinking after a shot',()=>{
  const w=enter(7)
  const hunter=w.turrets[0]
  Object.assign(w,{x:hunter.x-155,y:hunter.y})
  hunter.timer=.02
  for(let t=0;t<4;t++) step(w,0,false,1/120)
  assert.equal(hunter.x,hunter.home)
  assert.ok(hunter.destination>hunter.home)
  const destination=hunter.destination
  for(let t=0;t<63;t++) step(w,0,false,1/120)
  assert.equal(hunter.x,destination)
  assert.equal(hunter.destination,undefined)
})

test('the weapons test can be completed from the catwalk with a reflected shot',()=>{
  const w=enter(8)
  const [x,y,home]=w.level.range
  Object.assign(w,{x,y})
  assert.equal(interactable(w),'range')
  activate(w,'range')
  const target=w.turrets.find(unit=>unit.home===home)
  for(let t=0;t<500&&!w.rangeCleared;t++){
    const incoming=w.hostile.some(b=>b.source===target && Math.abs(w.x-b.x)<24 && Math.abs(w.y-12-b.y)<20)
    step(w,0,false,1/120,false,true,incoming)
  }
  assert.ok(w.rangeCleared && !w.rangeArmed && w.shield)
  assert.equal(w.score,750)
  assert.equal(interactable(w),'')
})
