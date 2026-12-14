import * as T from 'three'
import {random} from './land.js'
export const vec=(...v)=>new T.Vector3(...v)
const up=vec(0,1,0), shapes=new Map(), palette=new Map()
export function rgb(c){
  if(typeof c!=='string')return c
  if(!palette.has(c)) palette.set(c,new T.Color(c).convertLinearToSRGB().toArray())
  return palette.get(c)
}
export const tint=(c,f)=>rgb(c).map(n=>n*f)
export const blend=(c,d,f)=>rgb(c).map((v,i)=>v+(rgb(d)[i]-v)*f)
function cached(key,make){if(!shapes.has(key))shapes.set(key,make());return shapes.get(key)}
const rot=new T.Quaternion(),euler=new T.Euler(),m=new T.Matrix4(),nm=new T.Matrix3(),v=vec(),s=vec()
export class Batch {
  p=[];n=[];c=[];i=[]
  geom(g,color,pos,size=[1,1,1],angle=[0,0,0],shade=0){
    if(!angle.isQuaternion)rot.setFromEuler(euler.set(...angle))
    m.compose(v.fromArray(pos),angle.isQuaternion?angle:rot,s.fromArray(size))
    nm.getNormalMatrix(m)
    const {position:P,normal:N}=g.attributes,start=this.p.length/3,C=rgb(color)
    for(let j=0;j<P.count;j++){
      v.fromBufferAttribute(P,j)
      const k=1+v.y*shade
      v.applyMatrix4(m)
      this.p.push(v.x,v.y,v.z)
      v.fromBufferAttribute(N,j).applyMatrix3(nm).normalize()
      this.n.push(v.x,v.y,v.z)
      this.c.push(C[0]*k,C[1]*k,C[2]*k)
    }
    if(g.index){for(let j=0;j<g.index.count;j++)this.i.push(start+g.index.array[j])}
    else for(let j=0;j<P.count;j++)this.i.push(start+j)
  }
  box(c,p,size,r,shade=.1){this.geom(cached('box',()=>new T.BoxGeometry()),c,p,size,r,shade)}
  oval(c,p,size,r,seg=14,shade=.12){
    this.geom(cached('o'+seg,()=>new T.SphereGeometry(1,seg,Math.max(4,Math.ceil(seg*.62)))),c,p,size,r,shade)
  }
  cyl(c,p,rt,rb,h,segments=16,r,shade=.13){
    let k=rt/rb
    this.geom(cached('c'+segments+':'+k,()=>new T.CylinderGeometry(k,1,1,segments)),c,p,[rb,h,rb],r,shade)
  }
  link(c,a,b,r,t=r,seg=10,square=false){
    const d=vec().fromArray(b).sub(vec().fromArray(a)),l=d.length()
    const q=new T.Quaternion().setFromUnitVectors(up,d.normalize()),p=a.map((v,i)=>(v+b[i])*.5)
    if(square)this.box(c,p,[r,l,t],q)
    else this.cyl(c,p,t,r,l,seg,q)
  }
  ring(c,p,r,w,angle=[Math.PI/2,0,0],seg=24){
    this.geom(cached('r'+w/r+':'+seg,()=>new T.TorusGeometry(1,w/r,6,seg)),c,p,[r,r,r],angle)
  }
  mesh(material,parent){
    const g=new T.BufferGeometry()
    for(const [key,attr] of [['position',this.p],['normal',this.n],['color',this.c]])g.setAttribute(key,new T.Float32BufferAttribute(attr,3))
    g.setIndex(this.i)
    const o=new T.Mesh(g,material)
    parent.add(o)
    return o
  }
}
// A tileable multi-scale wash. The channels hold pigment, broad clouds and fine paper grain.
function wash(){
  const w=512,r=random(135),data=new Uint8Array(w*w*4)
  const grid=Float32Array.from({length:w*w},r)
  function sample(x,y,step){
    const a=x%step,b=y%step,i=x-a,j=y-b,u=(i+step)%w,t=(j+step)%w
    const f=a/step,g=b/step,A=f*f*(3-2*f),B=g*g*(3-2*g)
    return ((1-A)*grid[i+j*w]+A*grid[u+j*w])*(1-B)+((1-A)*grid[i+t*w]+A*grid[u+t*w])*B
  }
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4
    const a=sample(i,j,64),b=sample(i,j,32),c=sample(i,j,16),d=sample(i,j,8),e=sample(i,j,4),f=sample(i,j,2)
    data[k]=255*(a*.40+b*.24+c*.17+d*.10+e*.06+f*.03)
    data[k+1]=255*(c*.46+d*.26+e*.17+f*.11)
    data[k+2]=255*grid[j*w+i]
    data[k+3]=255*(a*.56+b*.25+c*.115+d*.057+e*.018)
  }
  const tex=new T.DataTexture(data,w,w)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true; tex.needsUpdate=true
  return tex
}
const vert=`
attribute vec3 color;
varying vec3 col, world, norm, localPos;
uniform float time;
void main(){
  localPos=position;
  col=color;
  world=(modelMatrix*vec4(position,1.)).xyz;
  norm=normalize(mat3(modelMatrix)*normal);
  #ifdef GRASS
    float h=max(0.,normal.x);
    world.x+=h*(.18*sin(time*2.1+world.x*.77+world.z*.52)+.22);
    world.z+=h*.09*cos(time*2.7+world.x*.97);
    norm=vec3(0.,1.,0.);
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const frag=`
varying vec3 col, world, norm, localPos;
uniform sampler2D washTex, depthMap;
uniform mat4 lightVP;
uniform vec3 sun,hero;
uniform float time, winter;
float occ(vec3 p){
  vec3 tc=(lightVP*vec4(p,1.)).xyz*.5+.5;
  float fade=1.-smoothstep(.42,.497,max(abs(tc.x-.5),abs(tc.y-.5)));
  if(fade<.01)return 0.;
  float sum=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    float d=texture2D(depthMap,tc.xy+vec2(float(x),float(y))*.00069).r;
    sum+=step(d+.00069,tc.z);
  }
  return fade*sum/9.;
}
void main(){
  float d=length(world-cameraPosition);
  #ifdef LANDMARK
    vec3 ray=normalize(hero-cameraPosition);
    vec3 delta=world-cameraPosition;
    float along=dot(delta,ray);
    float radius=length(delta-along*ray)*length(hero-cameraPosition)/max(.1,along);
    if(along<length(hero-cameraPosition)-4. && radius<12.)discard;
  #endif
  vec3 n=normalize(norm);
  vec3 c=col;
  float light=dot(n,sun);
  float shade=.46*smoothstep(-.2,.14,light)+.25*smoothstep(.10,.18,light)+.29*max(light,0.);
  float shadow=0.;
  #if !defined(FAR) && !defined(WATER)
  if(d<85.)shadow=occ(world+n*.04);
  #endif
  vec2 uv=(world.xz+vec2(.37,.9)*world.y)/28.;
  vec4 paper=texture2D(washTex,uv);
  #if defined(LAND) || defined(GRASS) || defined(TREE)
    float cloud=texture2D(washTex,world.xz/420.+vec2(time*.0016,0.)).r;
    float cloudShade=smoothstep(.56,.68,cloud);
    vec2 r=world.xz-hero.xz;
    float ao=1.-smoothstep(1.,5.9,length(r*vec2(.86,1.05)));
    shadow=max(shadow,max(ao*.76,cloudShade*.5));
    #ifdef LAND
      float fleck=texture2D(washTex,world.xz*vec2(.035,.091)).g;
      float stroke=smoothstep(.28,.68,paper.r);
      c+=vec3(.09,.062,-.02)*(stroke-.5)+.067*(fleck-.5)+.039*(paper.g-.5);
    #endif
  #endif
  #ifdef FAR
    c+=.20*(paper.r-.5)+.085*(paper.g-.5);
  #endif
  #if defined(MODEL) || defined(LANDMARK)
    vec2 paint=vec2(localPos.x+.677*localPos.z,localPos.y+localPos.z*.347-localPos.x*.12);
    vec4 pat=texture2D(washTex,paint*vec2(.14,.077));
    vec4 runs=texture2D(washTex,paint*vec2(.376,.054));
    float edgePatina=smoothstep(.6,.734,pat.g*.52+runs.g*.48);
    float rust=smoothstep(.61,.677,pat.r*.733+runs.r*.267);
    float metal=1.-smoothstep(.72,.91,c.g);
    c=mix(c,vec3(.336,.421,.425),metal*edgePatina*.79);
    c=mix(c,vec3(.65,.281,.124),metal*rust*.584);
    c+=.167*(pat.g-.5)+.148*(pat.r-.5)+.13*(runs.g-.5);
    c*=.94+smoothstep(0.,.7,n.y)*.045;
    float rim=pow(1.-abs(dot(normalize(cameraPosition-world),n)),3.);
    c+=vec3(1.,.76,.45)*rim*max(light,0.)*.26;
    c+=vec3(1.,.93,.68)*.171*smoothstep(.955,.99,dot(n,normalize(sun+normalize(cameraPosition-world))));
  #endif
  shade*=1.-.91*shadow;
  c=c*mix(vec3(.60,.69,.82),vec3(1.09,1.055,.97),shade);
  c+=vec3(.025,.029,.048)*(1.-shade);
  #ifdef WATER
    vec2 u=world.xz*vec2(.021,.19)+vec2(.004,-.032)*time;
    float rip=.22*texture2D(washTex,u*.36).r+.78*texture2D(washTex,u*vec2(.356,.193)+.09).g;
    float shore=length((world.xz+vec2(55.,-16.))/vec2(47.,53.));
    c=mix(vec3(.04,.49,.56),vec3(.64,.88,.94),smoothstep(.16,.86,rip));
    c+=.46*smoothstep(.68,.75,rip);
    c+=.13*smoothstep(.59,.61,rip);
    c+=.10*smoothstep(.81,1.,shore);
    c+=.05*sin(shore*23.+time*.48);
    float glint=texture2D(washTex,u*vec2(.661,.49)+.318).g;
    c+=smoothstep(.65,.76,glint)*.39;
  #endif
  float mist=1.-exp(-max(0.,d-32.)*.0034);
  vec3 haze=mix(vec3(.57,.8,.91),vec3(.8,.89,.97),winter);
  haze=mix(haze,vec3(.87,.95,.97),smoothstep(190.,620.,d)*.91);
  c=mix(c,haze,mist);
  gl_FragColor=vec4(c,1.);
}`
const skyFrag=`
varying vec3 dir;
uniform sampler2D washTex;
uniform float time,winter;
float density(vec2 q){
  vec4 w=texture2D(washTex,q);
  return .71*w.a+.19*texture2D(washTex,q*2.45+.126).r+.10*w.g;
}
void main(){
  vec3 d=normalize(dir);
  float h=clamp(d.y,0.,1.);
  vec3 sky=mix(vec3(.88,.969,1.),vec3(.25,.685,.943),smoothstep(-.08,.26,h));
  sky=mix(sky,vec3(.105,.367,.74),smoothstep(.15,.69,h));
  float x=atan(d.x,-d.z)/6.2831853;
  vec2 q=vec2(x*5.-time*.002,h*1.54+.42);
  float n=density(q);
  float z=n-.43-.21*smoothstep(.11,.48,h);
  float f=smoothstep(-.011,.008,z);
  float l=density(q+vec2(-.018,.039));
  float b=smoothstep(.48,.64,l);
  vec3 m=mix(vec3(1.,1.,.993),vec3(.79,.875,.96),b);
  m+=vec3(.06,.044,.01)*(1.-smoothstep(.0,.07,z));
  m+=.086*(texture2D(washTex,q*1.9).r-.5);
  float wisps=texture2D(washTex,q*vec2(.56,4.)).r;
  sky+=smoothstep(.52,.75,wisps)*.1;
  sky=mix(sky,m,f*smoothstep(.005,.115,h));
  sky=mix(sky,vec3(.84,.89,.955),.51*winter);
  gl_FragColor=vec4(sky,1.);
}`
export function graphics(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.42,1050)
  const shadowCam=new T.OrthographicCamera(-31,31,31,-31,.5,180)
  const shadow=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536)})
  const sun=vec(-.69,1,.49).normalize()
  const uniforms={washTex:{value:wash()},time:{value:0},winter:{value:0},sun:{value:sun},
    hero:{value:vec()},lightVP:{value:new T.Matrix4()},depthMap:{value:shadow.depthTexture}}
  const mats={}
  for(const key of ['MODEL','LANDMARK','LAND','FAR','GRASS','TREE','WATER']){
    mats[key]=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,defines:{[key]:1},
      side:key==='GRASS'||key==='FAR'?T.DoubleSide:T.FrontSide})
  }
  const sky=new T.Mesh(new T.SphereGeometry(850,48,24),new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:skyFrag}))
  sky.renderOrder=100
  scene.add(sky)
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
  const target=new T.WebGLRenderTarget(1,1,{samples:4,depthTexture:new T.DepthTexture(1,1)})
  const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const texel= new T.Vector2()
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{colorTex:{value:target.texture},zTex:{value:target.depthTexture},texel:{value:texel}},
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
varying vec2 v;
uniform sampler2D colorTex,zTex;
uniform vec2 texel;
float depth(vec2 u){return .42/(1.00040-texture2D(zTex,u).r);}
void main(){
  vec3 c=texture2D(colorTex,v).rgb;
  float z=depth(v);
  vec2 x=vec2(texel.x,0.),y=vec2(0.,texel.y);
  float edge=max(max(depth(v+x),depth(v-x)),max(depth(v+y),depth(v-y)))-z;
  float line=smoothstep(.005,.027,edge/z)*(1.-smoothstep(42.,72.,z));
  if(z<61.){
    float a=0.;
    for(int i=0;i<6;i++){
      float ang=float(i)*1.0472;
      vec2 delta=vec2(cos(ang),sin(ang))*texel*4.2;
      float dd=z-depth(v+delta);
      a+=smoothstep(.103,.51,dd)*(1.-smoothstep(.97,3.89,dd));
    }
    c*=1.-a*.068*(1.-smoothstep(42.,61.,z));
  }
  c=mix(c,c*vec3(.33,.31,.38)+vec3(.034,.027,.03),line*.876);
  vec3 aa=(texture2D(colorTex,v+x*.6).rgb+texture2D(colorTex,v-x*.6).rgb+texture2D(colorTex,v+y*.6).rgb+texture2D(colorTex,v-y*.6).rgb)*.25;
  c=mix(c,aa,.28);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  c+=grain*.029;
  c*=1.03-.145*dot(v-.5,v-.5);
  gl_FragColor=vec4(c,1.);
}`
  })))
  function resize(scale){
    const w=innerWidth,h=innerHeight
    camera.aspect=w/h;camera.updateProjectionMatrix()
    const ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(2400000/(w*h)))*scale
    const W=Math.floor(w*ratio),H=Math.floor(h*ratio)
    renderer.setSize(W,H,false)
    texel.set(1/W,1/H);target.setSize(W,H)
  }
  function draw(t,center,winter){
    uniforms.time.value=t
    uniforms.hero.value.copy(center)
    uniforms.winter.value=winter
    sky.position.copy(camera.position)
    shadowCam.position.copy(center).addScaledVector(sun,85)
    shadowCam.lookAt(center);shadowCam.updateMatrixWorld()
    uniforms.lightVP.value.multiplyMatrices(shadowCam.projectionMatrix,shadowCam.matrixWorldInverse)
    scene.overrideMaterial=depth
    shadowCam.layers.set(1)
    renderer.setRenderTarget(shadow);renderer.render(scene,shadowCam)
    scene.overrideMaterial=null
    renderer.setRenderTarget(target);renderer.render(scene,camera)
    renderer.setRenderTarget(null);renderer.render(screen,ortho)
  }
  return {scene,camera,mats,draw,resize,uniforms,renderer}
}
