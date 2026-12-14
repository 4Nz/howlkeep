export const LIMIT = 240
export const regions = ['风铃草原','苍岩山脉','白羽雪原']
export const starts = [[0,100],[-183,68],[40,-141]]
export const sights = [
  {x:34,z:28,name:'南风磨坊',kind:'mill'},
  {x:-161,z:-11,name:'山巅钟楼',kind:'bell'},
  {x:6,z:-194,name:'白松灯塔',kind:'light'}
]
export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
export const mix=(a,b,k)=>a+(b-a)*k
export function smooth(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export function random(seed=72){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
const villageRng=random(55)
export const houses=sights.flatMap(s=>Array.from({length:4},(_,j)=>({
  x:s.x+(j+1)*7.42,z:s.z-5.9-6.8*villageRng(),style:j%2
})))
const obstacles=[...sights.map(s=>({...s,radius:12.2})),...houses.map(h=>({...h,radius:10.64}))]
const rng=random(721)
const table=Float32Array.from({length:256*256},()=>rng()*2-1)
export function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z), a=smooth(0,1,x-i),b=smooth(0,1,z-j)
  const u=i&255,v=(i+1)&255,p=(j&255)*256,q=((j+1)&255)*256
  return mix(mix(table[p+u],table[p+v],a),mix(table[q+u],table[q+v],a),b)
}
const {sin,cos,hypot,abs,exp}=Math
export function snow(x,z){return smooth(61,114,-z+15*sin(.031*x)+14*noise(x*.024,z*.024))}
export function rock(x,z){return smooth(68,139,-x+15*sin(.043*z)+10*noise(x*.02,z*.02))}
export function region(x,z){return snow(x,z)>.46?2:rock(x,z)>.48?1:0}
export function trail(z){return 11+13*sin((z-6)*.051)+10*sin((z+10)*.021)}
export function pathDist(x,z){
  const fork=z-11-x*.42-12*sin(.038*x)
  return Math.min(abs(x-trail(z))*.86,abs(fork)*.91,abs(x+158-9*sin(z*.06))*.9)
}
export const waterY=-1.8
export function lake(x,z){return hypot((x+55)/47,(z-16)/53)+.05*noise(.077*x,.077*z)+.07*sin(z*.116+x*.065)}
function hill(x,z,cx,cz,w,d){return exp(-(((x-cx)/w)**2+((z-cz)/d)**2))}
export function height(x,z){
  const a=rock(x,z),b=snow(x,z)
  let h=1.5+1.35*sin(x*.048+z*.013)+1.17*cos(z*.049+x*.026)+1.6*noise(x*.025,z*.025)+.35*noise(x*.069,z*.069)
  h+=3.9*hill(x,z,0,110,44,23)+5*hill(x,z,34,28,18,21)+7*hill(x,z,84,63,22,33)
  h+=a*(13+6*sin(x*.067+z*.032)+5*cos(.076*z)+10*noise(.023*x,.026*z)+1.6*noise(.08*x,.06*z))
  h+=b*(11+7*noise(.018*x,.02*z)+1.1*sin(x*.089+z*.07))
  h+=22*hill(x,z,-116,7,21,30)+30*hill(x,z,-208,-51,25,36)+15*hill(x,z,-174,-11,32,28)
  h+=25*hill(x,z,118,-119,42,25)+22*hill(x,z,-46,-176,25,36)
  h+=smooth(175,310,Math.max(abs(x),abs(z)))*(23+17*noise(x*.021,z*.021)+7*noise(x*.071,z*.061))
  const f=lake(x,z)
  return mix(waterY-.55+Math.min(1,f)*.42,h,smooth(.96,1.33,f))
}
export function move(state,dx,dz,dt,fast){
  const speed=fast?17:8.2
  const len=hypot(dx,dz)||1
  const k=1-exp(-dt*8)
  state.vx=mix(state.vx,speed*dx/len,k)
  state.vz=mix(state.vz,speed*dz/len,k)
  const x=state.x+state.vx*dt,z=state.z+state.vz*dt
  const px=state.x,pz=state.z
  state.x=clamp(x,-LIMIT,LIMIT);state.z=clamp(z,-LIMIT,LIMIT)
  let hit=state.x!==x||state.z!==z
  for(const s of obstacles){
    const ax=state.x-s.x,az=state.z-s.z,d=hypot(ax,az)
    if(d<s.radius){
      state.x=s.x+(d?ax/d:0)*s.radius
      state.z=s.z+(d?az/d:1)*s.radius
    }
  }
  const distance=hypot(state.x-px,state.z-pz)
  if(distance>dt*.08){
    const d=Math.atan2(state.x-px,state.z-pz)-state.yaw
    state.yaw+=clamp(Math.atan2(sin(d),cos(d)),-dt*3.4,dt*3.4)
  }
  return {distance,hit}
}
