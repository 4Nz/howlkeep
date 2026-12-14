import {LIMIT,sights,random,noise,smooth,rock,snow,height,lake,pathDist,region,regions} from './land.js'
export const el=id=>document.getElementById(id)
const TAU=Math.PI*2
const fill=(g,c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function terrainMap(){
  const map=document.createElement('canvas'),res=768,size=640
  map.width=map.height=res
  const g=map.getContext('2d'),im=g.createImageData(res,res),rnd=random(28)
  const heights=new Float32Array(res*res)
  for(let i=0;i<heights.length;i++)heights[i]=height(((i%res)/res-.5)*size,(Math.floor(i/res)/res-.5)*size)
  for(let i=0;i<heights.length;i++){
    const x=((i%res)/res-.5)*size,z=(Math.floor(i/res)/res-.5)*size
    const h=heights[i],f=rock(x,z),w=snow(x,z),d=lake(x,z)
    let c=[163+f*24,188-f*41,93+f*25]
    const line=pathDist(x,z)
    let a=1+noise(x*.031,z*.04)*.114+(rnd()-.5)*.096
    a+=((heights[i-1]||h)-(heights[i+1]||h)+(heights[i+res]||h)-(heights[i-res]||h))*.211
    if(h%4<.25)a*=.947
    if(line<2.51)c=[154,121,75]
    if(line<1.74)c=[241,214,137]
    if(d<1.04)c=[238,226,163]
    if(d<1){c=[74+d*45,146+36*d,174+14*d];a=1+rnd()*.064}
    for(let k=0;k<3;k++)im.data[i*4+k]=a*(c[k]*(1-w)+[209,225,225][k]*w)
    im.data[i*4+3]=255
  }
  g.putImageData(im,0,0)
  g.save();g.translate(res/2,res/2);g.scale(res/size,res/size)
  for(let i=0;i<156;i++){
    const x=rnd()*490-245,z=rnd()*490-245
    for(let k=0;k<11;k++){
      const u=x+rnd()*20,v=z+rnd()*14
      if(lake(u,v)<1.02||pathDist(u,v)<3.2)continue
      const h=2+rnd()*3
      g.fillStyle=snow(u,v)>.46?'#52727983':'#345d388a'
      g.beginPath();g.moveTo(u-h*.56,v);g.lineTo(u,v-h);g.lineTo(u+h*.56,v);g.fill()
    }
  }
  for(let i=0;i<31;i++){
    const x=-209+rnd()*98,z=rnd()*415-196,s=rnd()*10+7
    for(const j of [-1,1]){
      g.fillStyle=j===1?'#604d389c':'#ffeece8c'
      g.beginPath();g.moveTo(x,z-s);g.lineTo(x+s*j,z);g.lineTo(x-2,z-1);g.fill()
    }
  }
  g.restore()
  return map
}
function pin(g,x,y,r,found){
  g.save();g.translate(x,y)
  g.lineWidth=r*.173;g.strokeStyle='#665339';g.fillStyle=found?'#ef9a2a':'#fff7d4'
  g.beginPath();g.moveTo(0,-r*1.35);g.lineTo(r,0);g.lineTo(0,r*1.35);g.lineTo(-r,0);g.closePath();g.fill();g.stroke()
  fill(g,found?'#fffbd9':'#cb8238',0,0,r*.39)
  g.restore()
}
function arrow(g,x,y,yaw,r){
  g.save();g.translate(x,y);g.rotate(yaw)
  g.shadowColor='#32321a';g.shadowBlur=7
  g.lineWidth=r*.109;g.lineJoin='round'
  g.strokeStyle='#503f30';g.fillStyle='#fff8d4'
  g.beginPath();g.moveTo(0,-r*1.19);g.lineTo(.81*r,.87*r);g.lineTo(0,.58*r);g.lineTo(-.81*r,.87*r);g.closePath();g.fill();g.stroke()
  g.restore()
}
export function ui(){
  let panel='',hide=false,toastUntil=0,nextDraw=0
  const found=new Set()
  const stampKey='howlkeep.stamps'
  try{
    // Read saves from the prototype when the new key is still empty.
    const saved=localStorage.getItem(stampKey)??localStorage.getItem('windward.stamps')
    for(const id of JSON.parse(saved||'[]'))if(sights.some(s=>s.kind===id))found.add(id)
    if(saved&&found.size)localStorage.setItem(stampKey,JSON.stringify([...found]))
  }catch{}
  const map=terrainMap()
  function paint(p,yaw,full){
    const canvas=el(full?'chart':'mini'),g=canvas.getContext('2d'),w=canvas.width
    const spread=full?LIMIT:94, k=w/(spread*2),x=full?0:p.x,z=full?0:p.z
    const px=u=>w/2+(u-x)*k,pz=v=>w/2+(v-z)*k
    g.fillStyle='#acbb85';g.fillRect(0,0,w,w)
    g.drawImage(map,px(-320),pz(-320),640*k,640*k)
    g.strokeStyle='#794c38a8';g.lineWidth=3;g.setLineDash([7,6])
    g.strokeRect(px(-LIMIT),pz(-LIMIT),2*LIMIT*k,2*LIMIT*k);g.setLineDash([])
    if(full){
      g.textAlign='center'
      g.font='bold 45px "Songti SC",serif';g.fillStyle='#3f452a'
      g.shadowColor='#ffedc5';g.shadowBlur=8
      for(const [i,a,b] of [[0,76,126],[1,-155,101],[2,73,-124]])g.fillText(regions[i],px(a),pz(b))
      g.shadowBlur=0
    }
    for(const s of sights){
      const u=px(s.x),v=pz(s.z),d=Math.hypot(u-w/2,v-w/2)
      if(!full&&d>w*.469)continue
      pin(g,u,v,full?23:13,found.has(s.kind))
      if(full){
        g.fillStyle='#283334de';g.beginPath();g.roundRect(u-101,v+32,202,51,8);g.fill()
        g.fillStyle='#fff7da';g.font='29px -apple-system,sans-serif';g.fillText((found.has(s.kind)?'✓ ':'')+s.name,u,v+68)
      }
    }
    if(!full){
      g.save();g.translate(w/2,w/2);g.rotate(yaw)
      const grad=g.createLinearGradient(0,0,0,-126)
      grad.addColorStop(0,'#fffbcbcf');grad.addColorStop(1,'#fffdc200')
      g.fillStyle=grad;g.beginPath();g.moveTo(0,0);g.lineTo(-93,-126);g.lineTo(93,-126);g.fill()
      g.restore()
    }
    arrow(g,px(p.x),pz(p.z),Math.PI-p.yaw,full?23:21)
  }
  function compass(p,yaw){
    const g=el('compass').getContext('2d')
    g.clearRect(0,0,832,128)
    const heading=yaw*360/TAU
    g.save();g.translate(416,54)
    const line=g.createLinearGradient(-414,0,414,0)
    for(let f of [0,.25,.75,1])line.addColorStop(f,f===0||f===1?'#fff5d500':'#fffadce6')
    g.fillStyle=line;g.fillRect(-416,0,832,2)
    g.textAlign='center'
    for(let a=Math.floor(heading/5)*5-80;a<heading+80;a+=5){
      const u=(a-heading)*5.48
      g.globalAlpha=1-smooth(204,405,Math.abs(u))
      if(a%45===0){
        g.font=a%90===0?'bold 31px Georgia':'22px Georgia'
        g.fillStyle='#fffdec';g.fillText(['N','NE','E','SE','S','SW','W','NW'][((a/45)%8+8)%8],u,-12)
      }
      g.fillStyle='#fffcf1';g.fillRect(u-1,0,2,a%15===0?15:7)
    }
    g.globalAlpha=1
    for(const s of sights){
      const d=Math.atan2(s.x-p.x,p.z-s.z)-yaw,u=Math.atan2(Math.sin(d),Math.cos(d))*872/TAU*2.262
      if(Math.abs(u)<377)pin(g,u,0,12,found.has(s.kind))
    }
    g.fillStyle='#ffe298'
    g.beginPath();g.moveTo(-10,31);g.lineTo(0,18);g.lineTo(10,31);g.fill()
    g.restore()
  }
  function message(text){
    el('toast').textContent=text;el('toast').classList.add('show')
    toastUntil=performance.now()+2480
  }
  function display(){
    el('hud').hidden=hide||!!panel
    el('overlay').hidden=!panel
    el('pauseMenu').hidden=panel!=='pause';el('mapMenu').hidden=panel!=='map'
  }
  function show(page,p,yaw){
    panel=page; display()
    if(panel==='map'){
      paint(p,yaw,true)
      el('found').textContent='地标印记  '+found.size+' / 3'
    }
    if(!panel)el('view').focus({preventScroll:true})
  }
  function refresh(p,yaw,t,force){
    const now=performance.now()
    if(!force&&now<nextDraw)return
    nextDraw=now+65
    const reg=region(p.x,p.z)
    el('region').textContent=regions[reg]
    el('weather').textContent=['晴朗','山风','小雪'][reg]
    el('sun').style.display=reg===2?'none':''
    el('flake').style.display=reg===2?'':'none'
    const time=624+Math.floor(t/6)%381
    el('time').textContent=Math.floor(time/60)+':'+String(time%60).padStart(2,'0')
    if(now>toastUntil)el('toast').classList.remove('show')
    for(const s of sights){
      if(!found.has(s.kind)&&Math.hypot(p.x-s.x,p.z-s.z)<18){
        found.add(s.kind)
        try{localStorage.setItem(stampKey,JSON.stringify([...found]))}catch{}
        message(found.size===3?'三枚印记已集齐 · 云野之旅': '发现 '+s.name+'  ·  '+found.size+' / 3')
      }
    }
    if(!hide){paint(p,yaw,false);compass(p,yaw)}
  }
  return {refresh,show,message,get panel(){return panel},toggle(){hide=!hide;display()}}
}
export function sound(){
  let ac,gain,active=false,beat=0,distance=0,index=0
  function toggle(){
    if(!ac){
      ac=new AudioContext()
      gain=ac.createGain();gain.gain.value=0;gain.connect(ac.destination)
      const len=ac.sampleRate*3,buf=ac.createBuffer(1,len,ac.sampleRate),ch=buf.getChannelData(0)
      for(let i=0;i<len;i++)ch[i]=Math.random()*2-1
      const air=ac.createBufferSource(),filter=ac.createBiquadFilter()
      air.buffer=buf;air.loop=true;filter.frequency.value=415;air.connect(filter);filter.connect(gain);air.start()
    }
    active=!active
    if(active)ac.resume()
    gain.gain.setTargetAtTime(active?.126:0,ac.currentTime,.064)
    const title=active?'关闭声音':'开启声音'
    el('audio').setAttribute('aria-label',title);el('audio').title=title+' (V)'
    el('wave').setAttribute('d',active?'M16 8Q20 12 16 16M19 5Q25 12 19 19':'M16 10L21 15M21 10L16 15')
  }
  function note(f,len,amp,end=f){
    const osc=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime
    osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+len)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.026);g.gain.exponentialRampToValueAtTime(.0001,t+len)
    osc.connect(g);g.connect(gain);osc.start();osc.stop(t+len)
  }
  function update(dt,ds){
    if(!active)return
    distance+=ds;beat-=dt
    if(distance>2.85){
      distance%=2.85;note(125,.34,1.54,35);note(280,.18,.26,102)
    }
    if(beat<0){
      const seq=[62,69,74,76,78,0,71,69,64,71,74,0,78,76,74,0,59,66,71,74,78,81,78,0,57,64,69,73,76,0,69,0]
      const n=seq[index%seq.length]
      if(n)note(440*2**((n-69)/12),2.44,.279)
      if(index%8===0)note(440*2**((n-81)/12),4.43,.413)
      beat=.56;index++
    }
  }
  return {toggle,update,pause(on){if(ac&&active)on?ac.suspend():ac.resume()}}
}
