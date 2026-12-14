import * as T from 'three'
import {exhaust,footsteps} from './effects.js'
import {Batch,vec} from './art.js'
import {height,mix,clamp} from './land.js'
const {sin,cos,PI,sqrt}=Math,TAU=PI*2
import {vessel,bolt,iron,steel,copper,oak,brass,lip} from './vessel.js'
const bronze='#995831',gold='#ffd374',front=[PI/2,0,0],Y=vec(0,1,0)
function axle(b,c,p,r,l,axis=front){b.cyl(c,p,r,r,l,18,axis)}
export function millSails(b,r,cloth='#ffedc6'){
  for(let i=0;i<4;i++){
    const a=i*PI/2+.23
    const p=(u,v,z)=>[r*(u*cos(a)-v*sin(a)),r*(u*sin(a)+v*cos(a)),z]
    b.box(oak,p(.51,0,0),[r*1.02,r*.036,.10],[0,0,a])
    b.box(cloth,p(.636,.092,0),[r*.68,r*.147,.05],[0,0,a])
    b.box('#ae4126',p(.908,.092,.045),[r*.048,r*.148,.026],[0,0,a])
    for(let j=0;j<5;j++)b.box(bronze,p(.298+.17*j,.089,.037),[r*.014,r*.175,.048],[0,0,a])
  }
  axle(b,bronze,[0,0,.061],.128*r,.32)
  bolt(b,[0,0,.245],.089*r,gold)
}
function strut(upper){
  const b=new Batch()
  const r=upper?.224:.147
  b.cyl(iron,[0,.5,0],r*.75,r,1)
  b.cyl(upper?copper:'#bb8151',[0,.465,0],r*.87,r*1.15,.702)
  for(let j of [.145,.308,.816])b.cyl(j>.2?brass:steel,[0,j,0],r*1.23,r*1.23,.062,12)
  for(let i of [-1,1])b.cyl(upper?steel:lip,[i*r,.49,0],.033,.039,.781,7)
  return b
}
function makeLeg(scene,mat,i,j){
  const b=new Batch()
  b.oval(iron,[0,.356,0],[.291,.248,.33])
  b.ring(brass,[0,.483,0],.236,.057)
  for(let k of [-1,0,1,2]){
    const a=k===2?PI:k*1.136
    const point=(r,h)=>[sin(a)*r,h,cos(a)*r]
    const tip=k===2?.633:k===0?1.019:.927
    const mid=point(.42*tip,.262)
    b.link(copper,[0,.333,0],mid,.139,.124)
    b.oval(steel,mid,[.153,.14,.156])
    b.link(brass,mid,point(.747*tip,.209),.119,.14)
    b.link('#d79a52',point(.72*tip,.222),point(tip,.041),.157,.019)
  }
  const joint=new Batch()
  bolt(joint,[0,0,0],.335,iron)
  const side=[0,0,PI/2]
  axle(joint,copper,[0,0,0],.318,.585,side)
  axle(joint,iron,[0,0,0],.252,.678,side)
  axle(joint,brass,[0,0,0],.174,.73,side)
  return {i,j,foot:b.mesh(mat,scene),knee:joint.mesh(mat,scene),thigh:strut(true).mesh(mat,scene),calf:strut(false).mesh(mat,scene),stance:vec(),swing:false}
}
function between(o,a,b){
  // Struts are modeled from y = 0 to 1. Their origin is the proximal joint.
  const dir=b.clone().sub(a)
  o.position.copy(a)
  o.scale.y=dir.length()
  o.quaternion.setFromUnitVectors(Y,dir.normalize())
}
export function castle(scene,mat){
  const root=new T.Group()
  scene.add(root)
  const {flues,wings}=vessel(root,mat)
  const legs=[]
  for(let i of [-1,1])for(let j of [-1,1])legs.push(makeLeg(scene,mat,i,j))
  for(const item of [root,...legs.flatMap(l=>[l.foot,l.knee,l.thigh,l.calf])])item.traverse(o=>o.layers.enable(1))
  const smoke=exhaust(scene,flues),tracks=footsteps(scene)
  let step=0,beat=0
  function update(p,t,dt,ds,reset){
    if(reset){step=0;beat=0}
    const yaw=p.yaw,cs=cos(yaw),sn=sin(yaw)
    const {x,z}=p
    const speed=clamp(ds/(dt||1)/7.5,0,1)
    beat=mix(beat,speed,1-Math.exp(-dt*9))
    step+=ds/5.7
    const floor=(dx,dz)=>height(x+dx*cs+dz*sn,z-dx*sn+dz*cs)
    const ground=(floor(-2.44,3.51)+floor(2.44,3.51)+floor(-2.44,-3.51)+floor(2.44,-3.51))*.25
    const pitch=clamp(Math.atan((floor(0,-4)-floor(0,4))*.115),-.395,.395)
    const roll=clamp(Math.atan((floor(3.5,0)-floor(-3.5,0))*.113),-.31,.31)
    const damp=reset?1:1-Math.exp(-dt*10)
    root.rotation.set(mix(root.rotation.x,pitch,damp),yaw,
      mix(root.rotation.z,roll+.034*beat*sin(TAU*step),damp),'YXZ')
    let support=ground
    for(const dx of [-2.6,0,2.6])for(const dz of [-5.2,0,5.2]){
      const rise=floor(dx,dz)-dx*sin(root.rotation.z)+dz*sin(root.rotation.x)
      support=Math.max(support,rise-1.87)
    }
    root.position.set(x,mix(root.position.y,support+.068*sin(2.06*t)+beat*.126*cos(step*TAU*2),damp),z)
    wings.forEach((w,i)=>{
      w.rotation.y=(i?1:-1)*(.091*sin(2.28*t)+beat*.162*sin(TAU*step+i*.53))
      w.rotation.x=.063*cos(1.74*t+i*.267)
    })
    root.updateMatrixWorld()
    for(const l of legs){
      const {i,j,stance,thigh,calf,knee,foot}=l
      const hip=vec(2.446*i,2.746,j*3.514).applyMatrix4(root.matrixWorld)
      const phase=(step+(i*j>0?.5:0))%1
      let lift=0,landed=false
      const X=2.698*i,Z=j*3.572
      const base=vec(x+X*cs+Z*sn,0,z-X*sn+Z*cs)
      const aim=base.clone().add(vec(sn,0,cs).multiplyScalar(1.39*beat))
      if(reset){stance.copy(base);l.swing=false}
      if(phase<.50&&beat>.046){
        if(!l.swing){l.from=stance.clone();l.swing=true}
        const f=.5-.5*cos(phase*TAU)
        stance.copy(l.from).lerp(aim,f)
        lift=sin(phase*TAU)*.702*beat
      }else{
        landed=l.swing&&speed>.15
        l.swing=false
        if(speed<.21)stance.lerp(base,1-Math.exp(-dt*4))
      }
      stance.y=0
      const err=stance.distanceTo(base)
      if(err>2.03)stance.lerp(base,1-2.03/err)
      foot.position.copy(stance);foot.position.y=height(stance.x,stance.z)-.034+lift
      const slope=(dx,dz)=>height(stance.x+cs*dx+sn*dz,stance.z-sn*dx+cs*dz)
      foot.rotation.set(clamp(slope(0,-.5)-slope(0,.5),-.5,.5)-.16*lift,yaw+i*.166,
        clamp(slope(.5,0)-slope(-.5,0),-.5,.5),'YXZ')
      if(landed)tracks.land(foot)
      const ankle=foot.position.clone().add(vec(0,.356,0))
      const axis=hip.clone().sub(ankle),length=axis.length()
      axis.normalize()
      const biv=vec(cs*i*.62+sn*j,0,-sn*i*.62+cs*j)
      biv.addScaledVector(axis,-axis.dot(biv)).normalize()
      knee.position.copy(hip).lerp(ankle,.385).addScaledVector(biv,clamp(sqrt(Math.max(.081,1.324**2-length*length*.25)),.284,1.012))
      knee.rotation.y=yaw
      between(thigh,hip,knee.position)
      between(calf,knee.position,ankle)
    }
    smoke(root,dt,beat,reset)
    tracks.update(dt,reset)
    return root.position.y
  }
  return update
}
