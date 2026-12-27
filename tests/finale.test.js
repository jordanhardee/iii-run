import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/config.js'
import '../src/guardian.js'
import '../src/circuit.js'
import '../src/systems.js'
const {circuit,route,guardian,updateGuardian}=globalThis.IIIRun

// Find a legal route without assuming that an upgrade has been purchased.
function solve(boss,rank){
  const board=circuit(boss,rank)
  const queue=[[board,0]]
  const seen=new Set()
  while(queue.length){
    const [state,distance]=queue.shift()
    const id=state.pos+':'+[...state.contacts].join(',')
    if(seen.has(id)) continue
    seen.add(id)
    for(const delta of [-1,1,-state.width,state.width]){
      const next={...state,path:new Set(state.path),contacts:new Set(state.contacts)}
      const result=route(next,next.pos+delta)
      if(result==='complete') return distance+1
      if(result==='step'||result==='contact') queue.push([next,distance+1])
    }
  }
  throw Error('Unreachable circuit exit')
}

for(const boss of [false,true]) test((boss?'guardian':'shutter')+' circuit works at every rank',()=>{
  const moves=[0,1,2,3].map(rank=>solve(boss,rank))
  assert.ok(moves.every((n,i)=>i===0 || n<=moves[i-1]))
  assert.ok(moves[3]<moves[0])
})

test('no skipping contacts, jumping across rows or passing through gates',()=>{
  const b=circuit(true,0)
  assert.equal(route(b,b.pos-1),'blocked')
  assert.equal(route(b,b.pos+1),'blocked')
  assert.equal(route(b,b.pos+2),'blocked')
  b.pos=b.cells.indexOf('E')-b.width
  assert.equal(route(b,b.cells.indexOf('E')),'locked')
})

function arena(phase=0){
  const boss=guardian(936,222)
  boss.phase=phase
  boss.hp=36-12*phase
  return {x:800,y:222,boss,shots:[],events:[],effects:[],hostile:[]}
}
function hitAt(phase,x,y){
  const w=arena(phase)
  w.boss.timer=.3
  let damage=0
  const tick=()=>updateGuardian(w,1/120,n=>{damage+=n})
  tick()
  assert.ok(w.boss.charging)
  w.x=x
  w.y=y
  for(let i=0;i<40;i++) tick()
  return damage
}

test('ground wave is avoidable above the gold strip',()=>{
  assert.equal(hitAt(1,800,203),50)
  assert.equal(hitAt(1,800,202),0)
  assert.equal(hitAt(1,800,177),0)
})
test('orbital strikes remain where telegraphed',()=>{
  assert.equal(hitAt(2,818,180),50)
  assert.equal(hitAt(2,820,180),0)
  assert.equal(hitAt(2,878,200),50)
})
test('even high damage cannot skip a ring or cancel its attack',()=>{
  const w=arena()
  w.score=0
  for(let i=0;i<900 && w.boss;i++){
    w.shots=[{x:930,y:194,life:1,damage:100}]
    updateGuardian(w,1/120,()=>{})
  }
  assert.equal(w.boss,null)
  assert.equal(w.score,1200)
  assert.deepEqual(w.events.filter(e=>['enemy','wave','strike'].includes(e)),['enemy','wave','strike'])
})
