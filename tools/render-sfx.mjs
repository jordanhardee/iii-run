// Render short, original, mono PCM clips. No packages or audio device needed.
// Run from the project root with node tools/render-sfx.mjs.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
const rate=24000
const out='assets/sfx'
mkdirSync(out,{recursive:true})
let seed=37
function noise(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2147483648-1
}
const sine=x=>Math.sin(2*Math.PI*x)
const triangle=x=>2/Math.PI*Math.asin(sine(x))
const square=x=>Math.tanh(sine(x)*3)
function burst(lo,hi,length,strength,offset=0,shape=triangle){
  let phase=0
  return seconds=>{
    const t=seconds-offset
    if(t<0 || t>=length) return 0
    const u=t/length
    phase+=lo*(hi/lo)**u/rate
    return shape(phase)*strength*Math.min(1,t/.0025)*(1-u)**1.4
  }
}
function grit(length,level,smoothing){
  let value=0
  return t=>{
    value+=(noise()-value)*smoothing
    return value*level*Math.max(0,1-t/length)**2*Math.min(1,t/.001)
  }
}
function clip(name,duration,...layers){
  const samples=new Float32Array(Math.ceil(rate*duration))
  for(let i=0;i<samples.length;i++){
    for(const layer of layers) samples[i]+=layer(i/rate)
  }
  const size=samples.length*2,b=Buffer.alloc(44+size)
  b.write('RIFF');b.writeUInt32LE(36+size,4);b.write('WAVEfmt ',8)
  b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22)
  b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28)
  b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(size,40)
  samples.forEach((v,i)=>b.writeInt16LE(Math.round(30000*Math.tanh(v)),44+2*i))
  writeFileSync(out+'/'+name+'.wav',b)
  return samples
}
const jump=clip('jump',.24,burst(265,1010,.225,.55,0,square),burst(515,1230,.15,.24,.055))
const fire=clip('fire',.15,burst(1280,113,.14,.58,0,square),grit(.06,.45,.8))
const tommy=clip('tommy',.095,burst(540,87,.09,.45,0,square),grit(.07,.65,.72))
const pulse=clip('pulse',.32,burst(380,66,.3,.69,0,square),burst(910,112,.18,.43))
const scatter=clip('scatter',.24,grit(.23,1.4,.61),burst(270,57,.19,.72,0,square))
const boom=clip('boom',.36,grit(.34,1.75,.34),burst(274,48,.34,.91,0,square),burst(711,108,.14,.4))
clip('stomp',.26,burst(780,185,.12,.72),burst(335,920,.17,.65,.08,square))
clip('step',.07,grit(.061,.29,.5),burst(217,94,.052,.16))
clip('land',.15,grit(.13,.65,.4),burst(207,64,.14,.45))
clip('dash',.22,grit(.21,.62,.4),burst(620,113,.2,.47))
clip('pickup',.22,burst(812,815,.13,.42),burst(1218,1220,.15,.43,.06))
clip('hurt',.3,burst(390,80,.28,.51,0,square),burst(332,68,.26,.41,.02))
clip('power',.44,...[392,494,587,784].map((n,i)=>burst(n,n,.21,.48,i*.072)))
clip('check',1.28,...[jump,fire,boom].map((samples,i)=>t=>samples[Math.round((t-i*.43)*rate)]||0))

// Channel 37 motif. The fifth shard resolves the phrase into a chord.
const scale=[392,494,587,740,784]
function chime(name,notes,spacing=.083,length=.28,level=.42){
  clip(name,(notes.length-1)*spacing+length+.02,...notes.flatMap((n,i)=>[
    burst(n,n,length,level,i*spacing),
    burst(n*2,n*2,length*.6,level*.3,i*spacing+.009,sine)
  ]))
}
scale.forEach((n,i)=>chime('shard'+(i+1),i===4?[n,988,1175,1568]:[n,n*2],i===4?.065:.035,i===4?.46:.21,.34))
chime('perfect',[392,494,587,740,784,988,1175,1568],.068,.51)
chime('nano',[330,659,988])
chime('upgrade',[392,494,587,784,1175],.058,.43)
chime('heal',[440,554,660,880],.07,.35)
chime('checkpoint',[523,784,1046],.09,.42)
chime('rescue',[392,523,659,784,1046],.11,.38)
chime('link',[587,880],.042,.17,.31)
chime('unlock',[294,440,587,740,880],.064)
chime('reflect',[587,1175,1568],.045,.26)
chime('win',[392,494,587,740,784,1175],.095,.42)
chime('gameover',[392,330,294,220,196,131],.185,.53,.53)
chime('respawn',[196,392,587],.066,.25,.30)
clip('shieldbreak',.41,grit(.22,.53,.83),...[1568,1175,988,784].map((f,i)=>burst(f,f*.6,.24,.32,i*.047)))
clip('equip',.21,grit(.08,.44,.58),burst(170,380,.09,.31),burst(510,200,.11,.34,.077,square))
clip('switch',.14,grit(.05,.46,.94),burst(290,175,.08,.26,.047,square))
clip('fall',.55,burst(587,46,.54,.51,0,square))
clip('bump',.09,burst(245,97,.085,.42,0,square))
clip('lock',.31,burst(892,892,.11,.32),burst(1122,1122,.12,.32,.14,square))
clip('enemy',.25,burst(294,73,.23,.55,0,square),burst(441,109,.23,.33))
clip('siren',1,...[0,.27,.54,.74].map(d=>burst(520+d*400,740+d*450,.17,.38,d,square)))
clip('wave',.6,grit(.55,.68,.28),burst(156,43,.55,.61,0,square))
clip('strike',.4,burst(1810,81,.29,.44,0,square),grit(.39,.94,.57))
clip('fracture',.49,grit(.33,1.12,.82),burst(420,67,.46,.64,0,square))
clip('train',2,...[196,247,294].map(f=>burst(f,f*.95,1.9,.27,0,square)),grit(1.85,.49,.1))
clip('lift',1.4,burst(77,194,1.39,.21,0,square),grit(1.3,.4,.22),burst(440,440,.22,.3,1.17))
clip('vent',.56,grit(.54,.88,.42),burst(210,70,.44,.41))
clip('ping',.1,burst(760,380,.087,.28),grit(.065,.43,.83))

// Repeat existing shot samples as one seamless stream. The game starts
// and stops one audio element for the whole burst.
mkdirSync('assets/continuous',{recursive:true})
for(const [name,shot,interval] of [
  ['tommy',tommy,10/120],['fire',fire,.1],['pulse',pulse,.1],['scatter',scatter,.1]
]){
  const period=Math.round(rate*interval)
  const length=period*16
  const overlapped=new Float32Array(length)
  for(let beat=0;beat<16;beat++){
    shot.forEach((value,i)=>{
      overlapped[(period*beat+i)%length]+=value*.75
    })
  }
  const buffer=Buffer.alloc(44+length*2)
  const template=readFileSync(out+'/'+name+'.wav')
  template.copy(buffer,0,0,44)
  buffer.writeUInt32LE(buffer.length-8,4)
  buffer.writeUInt32LE(length*2,40)
  overlapped.forEach((sample,i)=>buffer.writeInt16LE(Math.round(30000*Math.tanh(sample)),44+2*i))
  writeFileSync('assets/continuous/'+name+'.wav',buffer)
}
