// Exercise the shipped scripts through the input handlers. Observe the current
// world for timing, but never write to it or call internal progression helpers.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'
const html=readFileSync('index.html','utf8')
const scripts=Array.from(html.matchAll(/<script defer src="([^"]+)"/g),m=>[m[1],readFileSync(m[1],'utf8')])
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
function run(offset,peace){
  const ui=new Map(),handlers={},storage=new Map(),heard=new Set()
  const ctx={createLinearGradient:()=>({addColorStop(){}}),fillRect(){},save(){},restore(){},scale(){},translate(){},fillText(){}}
  function el(selector){
    if(!ui.has(selector)){
      if(selector.startsWith('#'))assert.ok(html.includes('id="'+selector.slice(1)+'"'),selector)
      ui.set(selector,{getContext:()=>ctx,children:[],append(b){this.children.push(b)},
        replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}})
    }
    return ui.get(selector)
  }
  let next,world,time=0
  class Audio{
    constructor(file){this.file=file}
    play(){heard.add(this.file);this.paused=false;return Promise.resolve()}
    pause(){this.paused=true}
  }
  const context=createContext({
    Audio,clearInterval,document:{querySelector:el,querySelectorAll:()=>[],createElement:()=>({})},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    window:{addEventListener:(k,f)=>handlers[k]=f},performance:{now:()=>0},
    requestAnimationFrame:f=>{next=f}
  })
  for(const [file,code] of scripts){
    if(file.endsWith('main.js')){
      const original=context.IIIRun.enter
      context.IIIRun.enter=(...args)=>world=original(...args)
    }
    runInContext(code,context,{filename:file})
  }
  const down=code=>handlers.keydown({code,preventDefault(){}})
  const up=code=>handlers.keyup({code})
  const tap=code=>{down(code);up(code)}
  const frame=()=>next(time+=1000/60)
  if(offset===0 && !peace){
    el('#choices').children.find(b=>b.textContent==='Sound test').onclick()
    for(let page=0;page<4;page++){
      for(let index=0;index<5;index++) el('#choices').children[index].onclick()
      el('#choices').children.find(b=>b.textContent==='Next page').onclick()
    }
    const selected=[...heard].filter(file=>file.endsWith('.mp3'))
    assert.equal(selected.length,20)
    const expected='secintro relay sec2 sec3 sec4 sec5 boss tor ending mainmenu clear darkstroke lightstroke calm dark sad asha gameover hero3d doom'
    assert.deepEqual(selected.sort(),expected.split(' ').map(name=>'./assets/'+name+'.mp3').sort())
    tap('Enter')
  }
  for(let i=0;i<8;i++){
    tap('Enter')
    for(let j=0;j<5&&el('#overlay')['data-mode']==='scene';j++)tap('Enter')
    const route=i===7 && peace?[197,346,490,580,696]:routes[i]
    assert.equal(world.level.number,'0'+(i+1))
    let n=0,release=-1,stop=false,liftWait=false
    down('KeyD')
    if(!peace || i!==7) down('KeyX')
    for(let t=0;t<1700&&!world.won;t++){
      if(t===release) up('Space')
      if(world.ground && world.x>=route[n]+offset){
        down('Space')
        release=t+13
        n++
      }
      if(!el('#use').hidden && /shelter|Crack|Power relay|Switch off breaker/.test(el('#use').textContent)){
        tap('KeyC')
        if(el('#overlay')['data-mode']==='crack'){
          const path='UURRRDDRRDDRRRUU'
          for(const a of path)tap({U:'ArrowUp',D:'ArrowDown',R:'ArrowRight'}[a])
          assert.ok(el('#overlay').hidden)
          if(!stop)down('KeyD')
          if(i!==5 || !peace)down('KeyX')
        }
      }
      if(i===5 && world.x>=902 && !world.lifts[0].arrived && !liftWait){up('KeyD');liftWait=true}
      if(liftWait && world.lifts[0].arrived){down('KeyD');liftWait=false}
      if(!peace && world.boss && world.x>=800 && !stop){up('KeyD');stop=true}
      // React to the telegraph with a full jump, leaving the earlier
      // platform jumps at the requested timing offset.
      if(stop && world.ground && world.boss?.phase===1 && world.boss.timer<.4){
        down('Space')
        release=t+13
      }
      if(!world.boss && stop){down('KeyD');stop=false}
      frame()
      assert.ok(!world.death && !world.god && !world.over,'Death in '+i+' at '+world.x)
    }
    assert.ok(world.won,'Blocked in '+i+' at '+world.x)
    up('Space'); up('KeyD'); up('KeyX')
  }
  assert.equal(world.rescued,3)
  assert.equal(world.peace,peace)
  if(peace) assert.ok(world.standby && world.disabledBreakers===3)
  assert.equal(el('#overlay')['data-mode'],'scene')
  tap('Enter')
  assert.equal(el('strong').textContent,'All clear')
  for(const file of heard)if(file.endsWith('.wav'))assert.ok(existsSync(file),file)
  for(const name of ['jump','fire','boom','checkpoint','lift','rescue','unlock','train','win']){
    assert.ok(heard.has('./assets/sfx/'+name+'.wav'),name)
  }
}
for(const offset of [-6,0,6]) test('keyboard campaign at 60 fps, jump bias '+offset+' px',()=>run(offset,false))
test('keyboard campaign with no firing on command deck',()=>run(0,true))
