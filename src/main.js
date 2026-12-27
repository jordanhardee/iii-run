import { relay } from '../levels/relay.js'
import { createWorld, step } from './world.js'
import { draw } from './render.js'

const get = selector => document.querySelector(selector)
const ctx = get('canvas').getContext('2d')
let world = createWorld(relay)
let paused = false, jump = false
const held = new Set()
function sync() {
  held.clear()
  jump = false
  get('#overlay').hidden = !paused && !world.won
  get('strong').textContent = world.won ? 'Relay reached' : 'Paused'
  get('#resume').textContent = world.won ? 'Play again' : 'Resume'
  get('#pause').textContent = paused ? '▶' : 'Ⅱ'
  get('#pause').setAttribute('aria-label',paused?'Resume':'Pause')
  get('#pause').disabled = world.won
}
function restart() {
  world = createWorld(relay)
  paused = false
  sync()
}
function toggle() {
  if (world.won) return
  paused = !paused
  sync()
}
get('#pause').onclick = toggle
get('#reset').onclick = restart
get('#resume').onclick = () => world.won ? restart() : toggle()
function press(code) {
  held.add(code)
  if (['Space','ArrowUp','KeyW'].includes(code)) jump = true
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey || e.altKey || e.metaKey) return
  if(['ArrowUp','ArrowRight','ArrowLeft','Space'].includes(e.code)) e.preventDefault()
  if(e.repeat) return
  if(e.code==='KeyP' || e.code==='Escape') toggle()
  else if(e.code==='KeyR') restart()
  else press(e.code)
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>{ if(!paused && !world.won) toggle() })
for(const button of document.querySelectorAll('[data-key]')){
  button.onpointerdown=e=>{
    button.setPointerCapture(e.pointerId)
    press(button.dataset.key)
  }
  button.onlostpointercapture=()=>held.delete(button.dataset.key)
}

const dt = 1/120
let previous = performance.now(), pending = 0
function frame(now) {
  pending += Math.min(.1,(now-previous)/1000)
  previous = now
  while(pending >= dt) {
    if(!paused && !world.won) {
      const right = held.has('ArrowRight') || held.has('KeyD')
      const left = held.has('ArrowLeft') || held.has('KeyA')
      step(world,Number(right)-Number(left),jump,dt)
      jump = false
      if(world.won) sync()
    }
    pending -= dt
  }
  draw(ctx,world)
  const score = world.collected.size+' / '+relay.shards.length
  if(get('output').value!==score) get('output').value=score
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
