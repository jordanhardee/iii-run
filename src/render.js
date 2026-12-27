const lime = '#c0ff57', ink = '#16142d'
export function draw(c,w) {
  function box(x,y,b,h,color) {
    c.fillStyle=color
    c.fillRect(Math.round(x),Math.round(y),b,h)
  }
  const sky=c.createLinearGradient(0,0,0,195)
  sky.addColorStop(0,'#423383')
  sky.addColorStop(.45,'#c4649e')
  sky.addColorStop(.8,'#ff9878')
  sky.addColorStop(1,'#ffd595')
  box(0,0,480,270,sky)
  for(let i=0;i<56;i++) box(i*157%480,i*i*7%93,1,1,'#ffdfcd99')
  for(let i=-55;i<56;i++){
    if(i>5 && i%7<Math.floor(i/13)+1) continue
    const radius=Math.round(Math.sqrt(3025-i*i))
    box(342-w.camera*.04-radius,98+i,radius*2,1,i<10?'#fff1b1':'#ffce93')
  }
  for(let i=0;i<22;i++){
    const x=(i*197+650-w.camera*.09)%650-100,y=35+i*31%108
    box(x,y,38+i*13%60,2,'#ffb29c66')
    box(x+18,y-3,25,3,'#ffb29c66')
  }
  // Three skyline layers move at different fractions of the camera speed.
  ;['#a05586','#603e79','#332858'].forEach((color,k)=>{
    const width=17+k*12
    const shift=Math.floor(w.camera*(.15+.2*k))
    for(let i=Math.floor(shift/width);i*width<shift+480;i++){
      const x=i*width-shift
      const y=141+k*26+Math.floor(Math.cos(i*34+k)*29)
      box(x,y,width-2,180,color)
      box(x+4,y-7,9,8,color)
      if(i%3===1){
        box(x+7,y-39,2,35,color)
        box(x+7,y-40,2,2,'#ffb78e')
        box(x+3,y-22,10,2,color)
      }
      for(let row=0;row<9;row++) for(let j=4;j<width-5;j+=6)
        if((row*7+i*j+row*j)%11<3) box(x+j,y+6+row*7,3,2,'#ffc39188')
    }
  })
  c.save()
  c.translate(-w.camera,0)
  for(const [x,y,b] of w.level.roofs){
    box(x,y,b,150,ink)
    box(x,y,b,2,'#ffccaa')
    box(x,y+2,b,4,'#945781')
    box(x,y+8,b,1,'#493660')
    for(let j=4;j<b-12;j+=16){
      box(x+j,y+13,12,95,'#252040')
      box(x+j,y+17,12,2,ink)
      box(x+j,y+29,12,2,ink)
      box(x+j,y+45,12,2,ink)
    }
    box(x+3,y+3,7,2,lime)
    box(x+b-10,y+3,7,2,lime)
  }
  w.level.shards.forEach(([x,y],i)=>{
    if(w.collected.has(i)) return
    y+=Math.sin(w.time*4+i)*2
    for(let j=-6;j<=6;j++){
      const r=4-Math.ceil(Math.abs(j)*.65)
      box(x-r,y+j,2*r+1,1,ink)
      if(r) box(x-r+1,y+j,2*r-1,1,lime)
    }
  })
  const end=w.level.finish, floor=w.level.roofs.at(-1)[1]
  box(end,floor-63,3,63,ink)
  box(end+3,floor-63,24,15,lime)
  box(end+9,floor-63,3,15,ink)
  // Runner origin is centered between the feet.
  c.translate(Math.round(w.x),Math.round(w.y))
  c.scale(w.face,1)
  const stride=w.ground ? Math.round(Math.sin(w.time*19)*w.vx*.033) : 4
  box(-4-stride,-9,4,9,ink)
  box(1+stride,-9,4,9,ink)
  box(-5,-19,10,12,ink)
  box(-3,-16,5,7,'#7164ab')
  box(-4,-27,10,10,ink)
  box(-2,-26,7,2,'#978bd8')
  box(1,-23,6,3,'#a7faff')
  box(-6,-19,11,3,lime)
  box(-14,-20,9,3,lime)
  box(-19,-20+Math.round(Math.sin(w.time*9)*2),6,2,lime)
  c.restore()
}
