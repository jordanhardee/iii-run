import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'

test('index loads classic scripts in order and draws the first frame', () => {
  const html = readFileSync('index.html', 'utf8')
  let frame, rectangles = 0
  const canvas = {
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect() { rectangles++ },
    fillText(){}, save() {}, restore() {}, translate() {}, scale() {}
  }
  const output = {}
  const stub={getContext:()=>canvas,setAttribute(){},removeAttribute(){},append(){},replaceChildren(){}}
  const context = createContext({
    clearInterval, window: { addEventListener() {} },
    document: {
      querySelector: key => key === 'output' ? output : stub,
      createElement:()=>({}),querySelectorAll: () => []
    },
    performance: { now: () => 0 },
    requestAnimationFrame(callback) { frame = callback }
  })
  for (const [,path] of html.matchAll(/<script defer src="([^"]+)"/g)) {
    runInContext(readFileSync(path, 'utf8'), context, {filename: path})
  }
  frame(16)
  assert.ok(rectangles > 0)
  assert.equal(output.value, '0 / '+context.IIIRun.levels[0].shards.length)
})

test('music starts on input, pauses and mutes with effects',()=>{
  let playing=false, notes=0
  const clips=[]
  const param={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}}
  class AudioContext {
    createOscillator(){return {frequency:param,start(){notes++},stop(){},connect(g){return g}}}
    createGain(){return {gain:param,connect(){}}}
  }
  class Audio {
    constructor(src){this.src=src;this.paused=true}
    play(){
      this.paused=false
      if(this.src.endsWith('.mp3')) playing=true
      else clips.push(this.src.split('/').pop())
      return Promise.resolve()
    }
    pause(){this.paused=true;if(this.src.endsWith('.mp3')) playing=false}
  }
  const context=createContext({IIIRun:{},window:{AudioContext},Audio,clearInterval})
  runInContext(readFileSync('src/audio.js','utf8'),context)
  const audio=context.IIIRun.sound
  audio.unlock(true)
  assert.ok(playing)
  audio.play('jump')
  audio.play('step')
  audio.toggle(true)
  audio.play('fire')
  assert.deepEqual(clips,['jump.wav','step.wav'])
  assert.ok(!playing)
  audio.toggle(true)
  assert.ok(playing)
  audio.music(false)
  assert.ok(!playing)
  audio.play('stomp')
  assert.equal(clips.at(-1),'stomp.wav')
  audio.play('gameover')
  assert.equal(clips.at(-1),'gameover.wav')
  assert.equal(notes,0)
})

test('admin, normal progression, logs and tunnel use the same stage loader',()=>{
  const buttons=new Map(), handlers={}
  let world, frame
  const canvas={createLinearGradient:()=>({addColorStop(){}}),fillRect(){},save(){},restore(){},
    translate(){},scale(){},fillText(){}}
  function get(key){
    if(!buttons.has(key)) buttons.set(key,{
      getContext:()=>canvas, setAttribute(){},removeAttribute(){}, children:[],
      replaceChildren(){this.children=[]},append(b){this.children.push(b)}
    })
    return buttons.get(key)
  }
  const storage=new Map()
  const context=createContext({
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    window:{addEventListener:(type,f)=>{handlers[type]=f}},
    document:{querySelector:get,querySelectorAll:()=>[],createElement:()=>({})},
    performance:{now:()=>0},requestAnimationFrame:f=>{frame=f},clearInterval
  })
  for(const [,path] of readFileSync('index.html','utf8').matchAll(/<script defer src="([^"]+)"/g)){
    if(path.endsWith('main.js')){
      const enter=context.IIIRun.enter
      context.IIIRun.enter=(...args)=>world=enter(...args)
    }
    runInContext(readFileSync(path,'utf8'),context)
  }
  const key=code=>handlers.keydown({code,preventDefault(){}})
  const choices=get('#choices')
  assert.equal(get('strong').textContent,'III RUN')
  choices.children[0].onclick()
  choices.children.find(b=>b.textContent.startsWith('Jump')).onclick()
  key('KeyJ')
  assert.equal(JSON.parse(storage.get('iii-run.v2.keys')).Jump,'KeyJ')
  get('#resume').onclick()
  get('#resume').onclick()
  assert.match(get('strong').textContent,/Medical/)
  get('#skip').onclick()
  key('KeyJ')
  frame(16)
  assert.ok(world.vy<0)
  key('KeyG')
  assert.equal(choices.children.length,10)
  choices.children[0].onclick()
  assert.ok(world.god)
  choices.children[1].onclick()
  world.score=1200
  world.x=world.level.finish
  world.y=world.level.roofs.at(-1)[1]
  frame(40)
  assert.ok(world.won)
  get('#resume').onclick()
  assert.equal(world.level.id,'1-2')
  ;[world.x,world.y]=world.level.checkpoint
  key('KeyC')
  assert.match(get('#brief').textContent,/grate/)
  get('#resume').onclick()
  ;[world.x,world.y]=world.level.tunnel
  key('ArrowDown')
  assert.equal(choices.children.length,4)
  choices.children[1].onclick()
  assert.equal(world.level.id,'3-1')
  assert.equal(world.score,1200)
  assert.ok(world.god)
  key('KeyG')
  choices.children[0].onclick()
  choices.children[2].onclick()
  world.x=world.level.gate[0]-10
  world.y=world.level.gate[1]
  key('KeyC')
  assert.equal(get('strong').textContent,'Route the signal')
  for(const arrow of 'UURRRDDRRDDRRRUU'){
    key({U:'ArrowUp',D:'ArrowDown',R:'ArrowRight'}[arrow])
  }
  assert.ok(world.open)
  world.x=world.level.finish
  world.y=world.level.roofs.at(-1)[1]
  frame(65)
  assert.ok(!storage.has('iii-run.v2.sector'))
  get('#home').onclick()
  get('#resume').onclick()
  get('#skip').onclick()
  world.weapon='scatter'
  world.weapons.push('scatter')
  world.score=2400
  world.x=world.level.finish
  world.y=world.level.roofs.at(-1)[1]
  frame(88)
  assert.doesNotMatch(get('#brief').textContent,/shelters/)
  assert.match(get('#brief').textContent,/First clear/)
  assert.equal(JSON.parse(storage.get('iii-run.v2.sector')).index,1)
  get('#resume').onclick()
  world.score+=400
  world.weapons.push('pulse')
  key('KeyR')
  assert.equal(world.score,2400)
  assert.equal(world.weapons.length,2)
  ;[world.x,world.y]=world.level.station
  frame(104)
  assert.equal(get('#use').hidden,false)
  assert.equal(get('#use').textContent,'C · Cyborg upgrades')
  key('KeyC')
  assert.equal(get('strong').textContent,'Cyborg station')
  get('#resume').onclick()
  world.open=true
  world.x=world.level.finish
  world.y=world.level.roofs.at(-1)[1]
  frame(120)
  assert.equal(JSON.parse(storage.get('iii-run.v2.sector')).index,2)
  get('#home').onclick()
  choices.children[0].onclick()
  assert.equal(world.level.id,'2-1')
  world.x=world.level.finish
  world.y=world.level.roofs.at(-1)[1]
  frame(150)
  get('#resume').onclick()
  get('#skip').onclick()
  world.saved=new Set([0,1,2])
  world.rescued=3
  world.x=world.level.finish
  world.y=world.level.roofs[0][1]
  for(let t=200;t<=2700;t+=50) frame(t)
  choices.children.find(b=>b.textContent.startsWith('Bonus')).onclick()
  assert.equal(world.level.id,'2-X')
  assert.equal(JSON.parse(storage.get('iii-run.v2.sector')).index,6)
  get('#skip').onclick()
  const score=world.score
  world.score+=500
  key('KeyP')
  choices.children.find(b=>b.textContent.startsWith('Leave train')).onclick()
  assert.equal(world.level.id,'3-1')
  assert.equal(world.score,score)
  assert.equal(JSON.parse(storage.get('iii-run.v2.sector')).index,4)
  // Simulate reaching the next sector on the last life.
  world.lives=0
  world.x=world.level.finish
  world.y=world.level.roofs.at(-1)[1]
  frame(2750)
  key('Enter')
  get('#skip').onclick()
  assert.equal(world.lives,0)
  world.y=320
  frame(2800)
  assert.ok(world.over)
  assert.equal(get('#resume').textContent,'Retry sector')
  key('Enter')
  assert.equal(world.level.number,'06')
  assert.equal(world.lives,3)
  assert.equal(world.hp,2+world.stats.Health)
  assert.equal(world.score,score)
})

test('gameplay uses audible PCM samples even when Web Audio is interrupted',()=>{
  const files=[]
  let resumed=0
  class AudioContext {
    state='interrupted'
    resume(){resumed++;return Promise.resolve()}
  }
  class Audio {
    constructor(src){this.src=src}
    play(){
      files.push(this.src)
      return Promise.resolve()
    }
    pause(){}
  }
  const context=createContext({IIIRun:{},window:{AudioContext},Audio,clearInterval})
  runInContext(readFileSync('src/audio.js','utf8'),context)
  const audio=context.IIIRun.sound
  audio.unlock(true)
  audio.music(false)
  audio.unlock(true)
  assert.equal(resumed,2)
  for(const file of readdirSync('assets/sfx').filter(f=>f.endsWith('.wav'))){
    const cue=file.slice(0,-4)
    audio.play(cue)
    assert.equal(files.at(-1),'./assets/sfx/'+cue+'.wav')
    const data=readFileSync(files.at(-1))
    assert.equal(data.toString('ascii',0,4),'RIFF')
    assert.equal(data.readUInt32LE(40),data.length-44)
    let energy=0
    for(let i=44;i<data.length;i+=2) energy+=data.readInt16LE(i)**2
    assert.ok(Math.sqrt(energy/((data.length-44)/2))>350,cue+' is too quiet')
  }
})

test('effects and music keep independent levels across reloads',()=>{
  const players=[],store=new Map()
  class Audio {
    constructor(){players.push(this)}
    play(){this.paused=false;return Promise.resolve()}
    pause(){this.paused=true}
  }
  const load=()=>{
    const context=createContext({IIIRun:{},window:{},Audio,clearInterval,
      localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}})
    runInContext(readFileSync('src/audio.js','utf8'),context)
    return context.IIIRun.sound
  }
  const audio=load()
  audio.unlock(true)
  audio.play('jump')
  audio.setLevel('music',0)
  assert.equal(players[0].volume,0)
  assert.ok(players[1].volume>0)
  audio.setLevel('effects',0)
  audio.play('boom')
  assert.equal(players[1].volume,0)
  assert.equal(players.length,2)
  audio.setLevel('effects',60)
  assert.equal(players[1].volume,.6)
  const saved=load()
  assert.equal(saved.mix.music,0)
  assert.equal(saved.mix.effects,60)
})

test('a sustained burst starts one media stream and stops before another can play',()=>{
  const starts=[],stops=[]
  class Audio {
    constructor(file){this.file=file}
    play(){starts.push(this.file);return Promise.resolve()}
    pause(){stops.push(this.file)}
  }
  const context=createContext({IIIRun:{},window:{},Audio,clearInterval})
  runInContext(readFileSync('src/audio.js','utf8'),context)
  const sound=context.IIIRun.sound
  for(let shot=0;shot<120;shot++){
    sound.continuous('tommy')
    sound.play('tommy')
  }
  assert.deepEqual(starts,['./assets/continuous/tommy.wav'])
  sound.continuous('pulse')
  assert.deepEqual(stops,['./assets/continuous/tommy.wav'])
  sound.setLevel('effects',0)
  assert.deepEqual(stops,['./assets/continuous/tommy.wav','./assets/continuous/pulse.wav'])
  sound.continuous('tommy')
  assert.equal(starts.length,2)
})
