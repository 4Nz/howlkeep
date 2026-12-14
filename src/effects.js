import * as T from 'three'
import {vec} from './art.js'
import {height,lake,random,snow,waterY,clamp} from './land.js'

// Camera-facing steam puffs with a ragged, slowly unfurling edge.
export function exhaust(scene,flues){
  const limit=94,particles=[],r=random(317),dummy=new T.Object3D()
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 at; varying float t,seed;
    void main(){
      t=instanceMatrix[1].y;
      seed=instanceMatrix[2].z;
      at=position.xy*2.;
      vec4 base=viewMatrix*instanceMatrix[3];
      base.xy+=position.xy*instanceMatrix[0].x;
      gl_Position=projectionMatrix*base;
    }`,
    fragmentShader:`varying vec2 at; varying float t,seed;
    void main(){
      float a=atan(at.y,at.x)+seed*6.+t*1.13;
      float edge=length(at)+.089*sin(a*5.)+.066*sin(a*9.+seed)+.045*cos(a*16.);
      float strength=(.82-.24*smoothstep(.6,.66,edge))*(1.-smoothstep(.67,.94,edge));
      vec3 soot=mix(vec3(.38,.32,.29),vec3(.98,.943,.846),smoothstep(.0,.77,t+seed*.18));
      vec3 c=soot+vec3(.13,.109,.09)*smoothstep(-.18,-.13,at.y-.133*sin(at.x*8.+seed));
      gl_FragColor=vec4(c,strength*(1.-smoothstep(.08,1.,t))*.82);
    }`
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),material,limit)
  mesh.frustumCulled=false;scene.add(mesh)
  let next=0
  return (root,dt,speed,reset)=>{
    if(reset){particles.length=0;next=0}
    next-=dt
    if(next<=0){
      next=.176-speed*.096
      for(const k of [0,1,2]){
        if(k===1&&speed<.5)continue
        const start=vec(...flues[k]).applyMatrix4(root.matrixWorld)
        particles.push({start,age:0,life:2.16+r()*.54,seed:r()})
      }
    }
    let i=0
    for(let j=particles.length-1;j>=0;j--){
      const p=particles[j],age=p.age+=dt,t=age/p.life
      if(t>1||i>=limit){particles.splice(j,1);continue}
      dummy.position.copy(p.start)
      dummy.position.x+=age*(.76+age*.691+p.seed*.414)
      dummy.position.y+=age*(2.642-age*.293+p.seed*.321)
      dummy.position.z+=age*(p.seed-1.148)
      dummy.scale.set((1.27+3.4*t)*(.96+p.seed*.354),t,p.seed)
      dummy.updateMatrix();mesh.setMatrixAt(i++,dummy.matrix)
    }
    mesh.count=i;mesh.instanceMatrix.needsUpdate=true
  }
}
// A fixed pool of shallow decals follows the ground tangent at each contact.
export function footsteps(scene){
  const limit=56,marks=[],dummy=new T.Object3D()
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 at;varying vec3 data;
    void main(){
      at=position.xy*2.;
      data=instanceColor;
      gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 at;varying vec3 data;
    float pad(vec2 a, vec2 b){
      return length(a-b*clamp(dot(a,b)/dot(b,b),0.,1.));
    }
    void main(){
      float f=data.x;
      float radius=length(at);
      if(data.y>.5){
        float ring=abs(radius-.75);
        float shine=(1.-smoothstep(.012,.036,ring))+.54*(1.-smoothstep(.017,.039,abs(radius-.536)));
        gl_FragColor=vec4(.95,1.,1.,.83*shine*(1.-f));
      }else{
        float d=min(pad(at,vec2(.0,.79)),pad(vec2(abs(at.x),at.y),vec2(.651,.312)));
        d=min(d,pad(at,vec2(.0,-.476)));
        float mark=1.-smoothstep(.067,.192,d);
        float edge=smoothstep(.08,.16,d)*(1.-smoothstep(.14,.22,d));
        vec3 c=mix(vec3(.294,.21,.101),vec3(.255,.433,.62),data.z);
        c=mix(c,vec3(.98,.966,.928),edge);
        gl_FragColor=vec4(c,(mark*.656+edge*.464)*(1.-smoothstep(.4,.998,f)));
      }
    }`
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,limit)
  mesh.frustumCulled=false;scene.add(mesh)
  const col=new T.Color()
  mesh.setColorAt(0,col)
  function land(foot){
    const {x,z}=foot.position,water=lake(x,z)<.994
    const n=vec(height(x-.45,z)-height(x+.45,z),.9,height(x,z-.45)-height(x,z+.45)).normalize()
    marks.push({x,z,y:water?waterY+.028:height(x,z)+.073,water,frost:snow(x,z),normal:water?vec(0,1,0):n,yaw:foot.rotation.y,age:0})
    if(marks.length>limit)marks.shift()
  }
  function update(dt,reset){
    if(reset)marks.length=0
    let count=0
    for(let j=marks.length-1;j>=0;j--){
      const m=marks[j],t=(m.age+=dt)/(m.water?1.88:3.2+m.frost*5.3)
      if(t>=1){marks.splice(j,1);continue}
      dummy.position.set(m.x,m.y,m.z)
      dummy.quaternion.setFromUnitVectors(vec(0,1,0),m.normal)
      dummy.rotateY(m.yaw);dummy.rotateX(Math.PI*.5)
      dummy.scale.setScalar(m.water?1.52+6.4*t:2.394)
      dummy.updateMatrix()
      mesh.setMatrixAt(count,dummy.matrix)
      mesh.setColorAt(count++,col.setRGB(t,m.water?1:0,clamp(m.frost,0,1)))
    }
    mesh.count=count;mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
  return {land,update}
}
