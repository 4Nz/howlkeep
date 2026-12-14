import * as T from 'three'
import {Batch,vec,tint,rgb,blend} from './art.js'
import {random,clamp,smooth,mix,noise,height,rock,snow,trail,waterY,lake,pathDist,sights,starts,houses} from './land.js'
import {millSails} from './castle.js'
const {sin,cos,PI,abs,hypot,floor}=Math,TAU=2*PI
function ground(scene,mats){
  const g=new T.PlaneGeometry(656,656,412,412).rotateX(-PI*.5)
  const p=g.attributes.position
  const colors=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    p.setY(i,height(x,z))
  }
  g.computeVertexNormals()
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=rock(x,z),b=snow(x,z)
    const slope=1-g.attributes.normal.getY(i)
    const moss=noise(x*.044,z*.053)*.35+noise(x*.195,z*.155)*.165
    const stone=smooth(.041,.204,slope+.055*moss)
    let color=blend('#659d48','#bbcf52',.5+moss)
    color=blend(color,blend('#6a994c','#afaf61',.5+moss),a)
    color=blend(color,blend('#677477','#ab9978',.53+moss),stone)
    color=blend(color,blend('#d1bf81','#f7d48f',.5+moss),1-smooth(.93,1.083,lake(x,z)))
    const path=1-smooth(1.31,3.51,pathDist(x,z)+.77*moss)
    color=blend(color,blend('#c09560','#ffda93',.58+moss),path*.91)
    color=blend(color,blend('#a1c2dc','#fdfdff',.678+.19*moss-.87*slope-.23*path),smooth(.12,.83,b+moss*.33))
    colors.set(tint(color,.972+.066*moss),i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  const o=new T.Mesh(g,mats.LAND)
  scene.add(o)
  const water=new Batch()
  water.box('#88ddf1',[-55,waterY-.09,16],[108,.18,119])
  water.mesh(mats.WATER,scene)
  return {colors,p}
}
function peaks(scene,mats){
  const rnd=random(115)
  for(let l=0;l<2;l++){
    const count=535,rows=66
    const g=new T.PlaneGeometry(1,1,count,rows),p=g.attributes.position
    const colors=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      const a=(i%(count+1))/count*TAU
      const f=floor(i/(count+1))/rows
      const r=283+f*265+l*142,x=r*sin(a),z=r*cos(a)
      const u=x*.0082,v=z*.0082
      let peak=68+73*l+48*noise(u,v)+28*noise(u*2.5,v*2.5)+17*noise(u*5,v*5)+9*noise(x*.087,z*.087)
      peak+=12*(1-abs(noise(x*.034,z*.032)))
      const ridge=1-abs(f*2-1)
      const y=-18+ridge*(peak*.623+27)+rnd()*2.6
      p.setXYZ(i,x,y,z)
      const cloud=smooth(52+24*l,63+31*l,y+noise(x*.08,z*.08)*18+18*sin(a*2))
      const c=blend(blend('#396873','#566887',l*.87+.2*noise(u,v)),blend('#d4e9fa','#fcfdff',rnd()),cloud)
      colors.set(tint(c,.82+.32*noise(x*.022,z*.022)),i*3)
    }
    g.computeVertexNormals()
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    scene.add(new T.Mesh(g,mats.FAR))
  }
}
// Paint a small atlas once. Individual tree cards rotate with the camera.
function forestAtlas(){
  const c=document.createElement('canvas')
  c.width=2048;c.height=512
  const g=c.getContext('2d'),rnd=random(102)
  function spot(x,y,rx,ry,color,a=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,a,0,TAU);g.fill()
  }
  function stem(x,y,tx,ty,w,color){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke()
  }
  for(let i=0;i<4;i++){
    g.save();g.translate(512*i,0)
    stem(252,505,258,143,i<2?23:13,'#61493b')
    stem(248,504,254,129,i<2?7:4,'#b17c42')
    if(i<2){
      const leaves=i?['#214849','#296151','#42815a','#6d9e4b','#9bbb52','#c8dc65']:['#224539','#386a39','#52823f','#86ac44','#adca4a','#dfde5b']
      for(let j=0;j<16;j++){
        const a=rnd()*TAU,tx=257+158*cos(a),ty=235+119*sin(a)
        stem(258,410-85*rnd(),tx,ty,6+rnd()*7,'#644931')
      }
      const clusters=[]
      for(let k=0;k<70;k++){
        const a=rnd()*TAU,r=Math.sqrt(rnd())
        clusters.push({x:249+161*r*cos(a),y:213+143*r*sin(a),w:34+39*rnd()})
      }
      clusters.sort((a,b)=>b.y-a.y)
      for(const {x,y,w} of clusters){
        const level=clamp(floor((382-y)/88+(255-x)/209+rnd()*.83),0,4)
        spot(x,y,w*.84,w*.73,leaves[Math.max(0,level-1)])
        for(let k=0;k<129;k++){
          const a=rnd()*TAU,r=Math.sqrt(rnd()),u=r*cos(a),v=r*sin(a)
          const l=clamp(floor(level+.15-u*.53-v*1.47+rnd()),0,5)
          spot(x+w*u,y+w*v*.72,rnd()*10+2,2+rnd()*6,leaves[l],-.58+rnd()*.76)
        }
      }
    }else{
      const pine=i===2?['#183d42','#245455','#30705c','#438663','#91ad60']:['#244157','#34616a','#6e98a9','#b8d9e9','#f0fbff']
      for(let k=0;k<49;k++){
        const f=1-k/49,y=7+f*373,w=15+177*f*(.5+.5*rnd())
        for(let side of [-1,1]){
          const q=w*(.81+rnd()*.26)
          for(let j=0;j<54;j++){
            const t=rnd(),x=256+side*t*q,v=y+q*.35*t+side*6
            const f=(1-t)*.65+.35
            stem(x,v,x+side*f*30,v+f*34,9*f,pine[0])
            stem(x,v,x+side*f*32,v+f*24,12*f,pine[side===1?1:2])
            if(rnd()>.28)stem(x,v-4,x+side*33*f,v+f*(rnd()*18+3),8*f,pine[side===1?2:3])
            if(rnd()>(i===2?.92:.35))spot(x,v-4,8*f,3+6*rnd(),pine[4],side*.39)
          }
        }
      }
    }
    g.restore()
  }
  const t=new T.CanvasTexture(c)
  return t
}
function trees(ctx,land){
  const rnd=random(33), data=[],{p,colors}=land
  function add(x,z,size,type){
    if(lake(x,z)<1.028||pathDist(x,z)<4||sights.some(s=>hypot(x-s.x,z-s.z)<12))return
    if(starts.some(([a,b])=>abs(x-a)<14&&z-b>-16&&z-b<48))return
    if(x>-29&&x<45&&z>40&&z<127&&z>87-abs(x)*1.1)return
    const y=height(x,z)
    data.push(x,y-.43,z,size,type)
    const r=size*.39
    const ix=Math.round((x+r*.44+328)*412/656),iz=Math.round((z-r*.33+328)*412/656)
    for(let j=-5;j<=5;j++)for(let k=-5;k<=5;k++){
      const i=(iz+j)*413+ix+k
      const d=hypot(p.getX(i)-x-r*.49,p.getZ(i)-z+r*.23)
      const f=smooth(0,r,d)
      if(f<1){
        const s=mix(.585,1,f)
        colors[i*3]*=s;colors[i*3+1]*=mix(.07,1,s);colors[i*3+2]*=mix(.43,1,s)
      }
    }
  }
  for(let j=0;j<247;j++){
    const cx=rnd()*543-272,cz=rnd()*543-272
    const size=rnd()*5+5,f=rock(cx,cz),n=snow(cx,cz)
    const type=n>.4?3:f>.42||rnd()>.63?2:floor(rnd()*2)
    for(let k=0;k<14;k++){
      const a=TAU*rnd(),r=25*rnd()
      add(cx+sin(a)*r,cz+cos(a)*r,size*(.41+.87*rnd()),type)
    }
  }
  for(const t of [[-28,86,13,0],[-21,79,7,1],[-34,84,9,0],[26,81,9,1],[32,76,8,0],[30,84,14,0],[61,45,12,0],[-14,49,9,0],[-9,44,7,1],[-37,71,7,0],[-42,74,11,1],[56,-160,13,3],[61,-163,8,3]])add(...t)
  const geo=new T.PlaneGeometry(1,1)
  const mat=new T.ShaderMaterial({
    uniforms:{atlas:{value:forestAtlas()},hero:ctx.uniforms.hero,winter:ctx.uniforms.winter},
    vertexShader:`varying vec2 tex; varying float dist,fade;
    uniform vec3 hero;
    void main(){
      vec3 p=instanceMatrix[3].xyz;
      float size=instanceMatrix[0][0];
      float kind=instanceMatrix[1][1];
      tex=vec2((uv.x+kind)*.25,uv.y);
      vec3 eye=cameraPosition-p;
      dist=length(eye);
      vec3 across=normalize(vec3(eye.z,0.,-eye.x));
      float crossPos=abs(dot(p-hero,across));
      fade=max(smoothstep(5.,10.,crossPos),smoothstep(-2.,5.,length(eye)-length(cameraPosition-hero)));
      fade*=smoothstep(1.,5.,length(p-hero));
      vec3 v=p+across*size*position.x*(kind>1.5?.76:1.)+vec3(0.,size*uv.y,0.);
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
    fragmentShader:`varying vec2 tex;varying float dist,fade;
    uniform sampler2D atlas; uniform float winter;
    void main(){
      vec4 c=texture2D(atlas,tex);
      if(c.a<.48||fade<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
      vec3 haze=mix(vec3(.57,.8,.91),vec3(.8,.89,.97),winter);
      gl_FragColor=vec4(mix(c.rgb,haze,1.-exp(-max(0.,dist-28.)*.0046)),1.);
    }`})
  const o=new T.InstancedMesh(geo,mat,data.length/5)
  for(let k=0;k<data.length;k+=5)o.setMatrixAt(k/5,new T.Matrix4().makeScale(data[k+3],data[k+4],1).setPosition(...data.slice(k,k+3)))
  o.frustumCulled=false
  ctx.scene.add(o)
}
function wildflowers(ctx){
  const tiles=new Map(),width=20
  let last=''
  function build(i,j){
    const p=[],c=[],n=[]
    const r=random((i+500)*70971+(j+600)*421)
    const vertex=(x,y,z,w,color,f)=>{
      p.push(x,y,z); n.push(w,1,0); c.push(color[0]*f,color[1]*f,color[2]*f)
    }
    const flowers=['#fffce8','#ffcf33','#f14525','#e9e3ff','#fffcdf','#ffb61d']
    for(let k=0;k<1790;k++){
      const x=(i+r())*width,z=(j+r())*width
      const frost=snow(x,z),path=pathDist(x,z),m=rock(x,z)
      if(frost>.85||path<2.08+r()*.83||lake(x,z)<1.02||r()<frost*.989||r()<m*.55)continue
      const y=height(x,z)-.059
      const clump=noise(x*.164,z*.187)
      const h=(.14+r()*.33)*(.96+clump*.64)
      const b=blend('#448341','#b9d84a',r()*.91+clump*.16)
      for(let q=0;q<3;q++){
        const a=r()*TAU,vx=x+.18*r(),vz=z+.18*r(),w=.034+r()*.055
        const top=y+h*(.75+r()*.66)
        vertex(vx-sin(a)*w,y,vz-cos(a)*w,0,b,.78)
        vertex(vx+sin(a)*w,y,vz+cos(a)*w,0,b,.81)
        vertex(vx+.26*sin(a),top,vz+.23*cos(a),h,b,1.38)
      }
      if(k>278||r()>.44+clump*.75||frost>.65)continue
      const color=rgb(flowers[clamp(floor(noise(x*.181,z*.213)*3+3+r()*.9),0,5)])
      const size=.074+r()*.11
      const py=y+h+.19,vx=x+.092
      vertex(x-.023,y,z,0,b,.58);vertex(x+.023,y,z,0,b,.62);vertex(vx,py,z,h,b,.8)
      const a0=r()*TAU
      for(let t=0;t<6;t++){
        const a=a0+t*TAU/6
        vertex(vx,py,z,h,rgb('#ffae19'),1)
        for(const d of [-.51,.51])vertex(vx+size*cos(a+d),py+size*(.43+.79*sin(a+d)),z+size*.68*sin(a+d),h,color,1.14)
      }
    }
    const g=new T.BufferGeometry()
    for(const [key,arr] of [['position',p],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(arr,3))
    const o=new T.Mesh(g,ctx.mats.GRASS)
    ctx.scene.add(o);return o
  }
  return (x,z)=>{
    const u=floor(x/width),v=floor(z/width)
    if(u+','+v===last)return
    last=u+','+v
    const keep=new Set()
    for(let i=u-3;i<=u+3;i++)for(let j=v-3;j<=v+3;j++){
      if((u-i)**2+(v-j)**2>11)continue
      const id=i+','+j;keep.add(id)
      if(!tiles.has(id))tiles.set(id,build(i,j))
    }
    for(const [id,o] of tiles)if(!keep.has(id)){ctx.scene.remove(o);o.geometry.dispose();tiles.delete(id)}
  }
}
function landmarks(ctx){
  const rnd=random(741),b=new Batch(),timber='#7e4b2b',roof='#c74627',white='#fff1bf'
  let sails
  const bFence=new Batch()
  for(const site of sights){
    const {x,z,kind}=site,y=height(x,z),mill=kind==='mill',tower=kind==='light'
    const h=tower?21:mill?10:15,R=mill?3.17:2.77
    b.cyl('#897e68',[x,y,z],R,R*1.52,3.8,14)
    b.cyl(white,[x,y+h/2,z],R*.76,R,h,16)
    for(let j=0;j<3;j++){
      if(tower)b.cyl(roof,[x,y+h*(.22+j*.275),z],R*(.92-j*.066),R*(.975-j*.066),h*.145,16)
      for(let i=0;i<8;i++){
        const a=i*PI/4
        b.box(i%3?'#274053':'#ffb635',[x+sin(a)*R*(.93-j*.069),y+h*(.269+j*.279),z+cos(a)*R*(.93-j*.069)],[.623,1.21,.367],[0,a,0])
      }
    }
    b.box(timber,[x,y+1.65,z+R*.965],[1.65,3.32,.31])
    if(!mill){
      b.cyl(timber,[x,y+h,z],R*1.09,R*.87,.58)
      if(tower)b.cyl('#fff283',[x,y+h+1.7,z],R*.65,R*.65,3)
      else {
        b.cyl('#f9aa37',[x,y+h+1.56,z],.61,1.1,1.55)
        b.oval('#ffbd57',[x,y+h+2.29,z],[.63,.59,.63])
        b.oval(timber,[x,y+h+.58,z],[.3,.31,.3])
      }
      for(let i=0;i<8;i++){
        const a=i*PI/4
        b.cyl(timber,[x+sin(a)*R*.75,y+h+1.58,z+cos(a)*R*.75],.122,.125,3.3,6)
      }
    }
    const top=y+h+(mill?0:3.12),cap=mill?4.42:6.57
    b.cyl(kind==='bell'?'#36716e':roof,[x,top+cap*.5,z],.085,R*1.15,cap)
    b.cyl(timber,[x,top,z],R*1.17,R*1.168,.29)
    b.cyl('#df9631',[x,top+cap,z],.069,.14,2.6)
    b.oval('#ffc443',[x,top+cap+.61,z],[.31,.48,.31])
    if(mill){
      const w=new Batch()
      millSails(w,7.91)
      sails=w.mesh(ctx.mats.LANDMARK,ctx.scene)
      sails.position.set(x,y+9.79,z+2.81)
      sails.layers.enable(1)
    }
  }
  for(const {x:px,z:pz,style:j} of houses){
      const py=height(px,pz)
      b.box(white,[px,py-.531,pz],[4.73,7,4.31])
      for(let q of [-1,1]){
        b.box(j%2?roof:'#43556a',[px+q*1.29,py+3.75,pz],[3.5,.35,5.02],[0,0,-q*.703])
        b.box('#325064',[px+q*1.27,py+1.65,pz+2.21],[.78,1.31,.2])
      }
      b.cyl('#eec98c',[px+1.41,py+4.65,pz-1.12],.28,.37,2.1,7)
  }
  b.mesh(ctx.mats.LANDMARK,ctx.scene).layers.enable(1)
  for(let side of [-1,1]){
    let prev
    for(let z=107;z>-187;z-=3.38){
      const x=trail(z)+side*4.503,y=height(x,z)
      if((z>94&&z<111)||lake(x,z)<1.13||abs(z-11-x*.42-12*sin(.038*x))<5||(z<68&&z>32)||sin(z*.077+side)>.443){prev=null;continue}
      const top=[x+.154*rnd(),y+1.54,z+.11]
      bFence.link(timber,[x,y-.27,z],top,.186,.164,5,true)
      if(prev)for(let dy of [.21,.83]){
        bFence.link('#b97b44',[x,y+1.54-dy,z],[prev[0],prev[1]-dy,prev[2]],.137,.155,5,true)
      }
      prev=top
    }
  }
  bFence.mesh(ctx.mats.TREE,ctx.scene).layers.enable(1)
  return t=>sails.rotation.z=-t*.284
}
function stones(ctx){
  const rnd=random(83),form=new T.DodecahedronGeometry(1,0)
  for(let q=0;q<8;q++){
    const b=new Batch()
    for(let k=0;k<143;k++){
      const x=rnd()*526-263,z=rnd()*526-263
      const m=rock(x,z),f=snow(x,z),shore=lake(x,z)
      if(pathDist(x,z)<4.6||shore<.98||starts.some(([a,b])=>hypot(a-x,b-z)<27))continue
      const r=(.4+rnd()*.89)*(shore<1.2?2.43:.8+m*3+f)
      for(let j=0;j<3;j++){
        const X=x+r*rnd()*2.65,Z=z+r*rnd()*1.2,s=r*(1-j*.27)
        b.geom(form,f>.48?'#8195a7':blend('#6c7766','#ab9b7a',rnd()),[X,height(X,Z),Z],[s,s*(.53+m*rnd()*.789),s*.878],[rnd()*.31,rnd()*5,rnd()*.38],.26)
      }
    }
    b.mesh(ctx.mats.TREE,ctx.scene).layers.enable(1)
  }
}
function air(ctx){
  const rnd=random(515)
  const pts=new Float32Array(2300*3)
  for(let i=0;i<pts.length;i++)pts[i]=rnd()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pts,3))
  const snowflakes=new T.Points(g,new T.ShaderMaterial({uniforms:ctx.uniforms,transparent:true,depthWrite:false,
    vertexShader:`uniform float time,winter;varying float a;
    void main(){
      vec3 w=position*49.+vec3(time*1.53,-time*2.79,sin(time+position.x*19.));
      vec3 rel=mod(w-cameraPosition+24.5,49.)-24.5;
      vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+rel,1.);
      gl_Position=p;gl_PointSize=clamp(38./p.w,1.,6.);
      a=(1.-smoothstep(14.,25.,length(rel)))*winter;
    }`,
    fragmentShader:`varying float a;
    void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,a*(1.-smoothstep(.27,.5,r)));}`}))
  snowflakes.frustumCulled=false;ctx.scene.add(snowflakes)
  const birds=[]
  const dark=new T.MeshBasicMaterial({color:'#36475a',side:T.DoubleSide})
  const wingGeom=new T.BufferGeometry()
  wingGeom.setAttribute('position',new T.Float32BufferAttribute([0,0,-.35,.68,.22,.04,0,0,.29,.68,.22,.04,1.7,.105,.47,0,0,.29],3))
  for(let i=0;i<7;i++){
    const obj=new T.Group()
    for(const j of [-1,1]){
      const wing=new T.Mesh(wingGeom,dark)
      wing.scale.x=j;obj.add(wing)
    }
    ctx.scene.add(obj);birds.push(obj)
  }
  return (t,winter)=>{
    snowflakes.visible=winter>.07
    birds.forEach((b,i)=>{
      const a=t*.053-.71-i*.061
      b.position.set(93*sin(a)+i%2*3,33+sin(i*12+t*.61)*1.74+i*.57,42-83*cos(a)+5*i%4)
      b.rotation.y=-PI/2-a
      b.rotation.z=sin(a+i)*.13
      b.children.forEach((w,j)=>w.rotation.z=(j===1?1:-1)*(.1+.35*sin(t*3+i)*smooth(-.1,.72,sin(t*.62+i))))
    })
  }
}
export function world(ctx){
  const land=ground(ctx.scene,ctx.mats)
  peaks(ctx.scene,ctx.mats)
  trees(ctx,land)
  const mill=landmarks(ctx),grass=wildflowers(ctx),weather=air(ctx)
  stones(ctx)
  return (p,t,winter)=>{
    grass(p.x,p.z)
    mill(t)
    weather(t,winter)
  }
}
