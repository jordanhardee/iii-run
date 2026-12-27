import { physics as p } from './config.js'

export function createWorld(level) {
  const [x,y] = level.spawn
  return {level,x,y,vx:0,vy:0,face:1,ground:true,grace:0,buffer:0,
          collected:new Set(),time:0,won:false,camera:0}
}

export function step(w, direction, jump, dt) {
  if (w.won) return
  w.time += dt
  w.grace = w.ground ? p.coyoteTime : w.grace - dt
  w.buffer = jump ? p.jumpBuffer : w.buffer - dt
  if (w.buffer > 0 && w.grace > 0) {
    w.vy = -p.jump
    w.buffer = w.grace = 0
  }
  if (direction) w.face = direction
  const change = p.acceleration * dt
  w.vx += Math.max(-change, Math.min(change, direction*p.speed - w.vx))
  w.x = Math.max(5, Math.min(w.level.finish+50, w.x+w.vx*dt))
  const previous = w.y
  w.vy += p.gravity * dt
  w.y += w.vy * dt
  w.ground = false
  for (const [x,y,width] of w.level.roofs) {
    if (w.x+4>x && w.x-4<x+width && previous<=y && w.y>=y) {
      w.y = y
      w.vy = 0
      w.ground = true
    }
  }
  if (w.y>300) return Object.assign(w,createWorld(w.level))
  w.level.shards.forEach(([x,y],i)=>{
    if (Math.abs(w.x-x)<11 && Math.abs(w.y-13-y)<19) w.collected.add(i)
  })
  w.camera = Math.round(Math.max(0,Math.min(w.x-148,w.level.finish-400)))
  w.won = w.ground && w.x>=w.level.finish
}
