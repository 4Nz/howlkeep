import {graphics,vec} from './art.js'
import {height,starts,move,clamp,snow,mix} from './land.js'
import {world} from './world.js'
import {castle} from './castle.js'
import {ui,el,sound} from './ui.js'
function run(){
  const view=el('view')
  const ctx=graphics(view), {camera}=ctx
  const terrain=world(ctx),walk=castle(ctx.scene,ctx.mats.MODEL),hud=ui(),audio=sound()
  const p={x:0,z:0,yaw:0,vx:0,vz:0}
  const held=new Set()
  let angle=0,tilt=.18,zoom=39.6,currentZoom=zoom,level=0,t=0,last=0,scale=1,drag=null
  let orbit=false,frames=0,total=0,lastWall=-10,reset=true
  const center=vec()
  function resetView(){
    orbit=false;angle=0;tilt=.115;zoom=39.6;currentZoom=zoom
  }
  function dismiss(page=''){
    held.clear();drag=null
    audio.pause(!!page||document.hidden)
    hud.show(page,p,angle);last=0
  }
  function travel(index){
    dismiss()
    const [x,z]=starts[index]
    Object.assign(p,{x,z,vx:0,vz:0,yaw:-.918})
    resetView();reset=true;lastWall=-10
  }
  function map(){dismiss(hud.panel==='map'?'':'map')}
  function pause(){dismiss(hud.panel?'':'pause')}
  el('pause').onclick=pause;el('resume').onclick=()=>dismiss();el('close').onclick=()=>dismiss()
  el('miniButton').onclick=map;el('openMap').onclick=map;el('audio').onclick=audio.toggle
  document.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>travel(+b.dataset.index))
  const keys=['KeyA','KeyD','KeyS','KeyW','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    const k=e.code
    if(keys.includes(k)){e.preventDefault();if(!hud.panel)held.add(k);return}
    if(e.repeat)return
    if(k==='Escape')pause()
    else if(k==='KeyM')map()
    else if(/^Digit[123]$/.test(k))travel(+k.slice(-1)-1)
    else if(!hud.panel){
      if(k==='KeyC'){orbit=!orbit;hud.message(orbit?'环绕欣赏 · 移动即可退出':'已退出环绕')}
      if(k==='KeyH')hud.toggle()
      if(k==='KeyR')resetView()
      if(k==='KeyV')audio.toggle()
    }
  })
  window.addEventListener('keyup',e=>held.delete(e.code))
  window.addEventListener('blur',()=>{held.clear();drag=null})
  document.addEventListener('visibilitychange',()=>{audio.pause(document.hidden||!!hud.panel);last=0;held.clear()})
  view.addEventListener('contextmenu',e=>e.preventDefault())
  view.addEventListener('pointerdown',e=>{
    view.setPointerCapture(e.pointerId)
    orbit=false
    drag={x:e.clientX,y:e.clientY,a:angle,t:tilt}
  })
  view.addEventListener('pointermove',e=>{
    if(!drag)return
    angle=drag.a+(e.clientX-drag.x)*.0056
    tilt=clamp(drag.t+(e.clientY-drag.y)*.004,-.108,1.095)
  })
  view.addEventListener('lostpointercapture',()=>drag=null)
  view.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom=clamp(zoom*Math.exp(clamp(e.deltaY*(e.deltaMode?.03:.0018),-.35,.35)),16,65)
  },{passive:false})
  window.addEventListener('resize',()=>{ctx.resize(scale);frames=0;total=0;render(0)})
  function render(dt){
    t+=dt
    const side=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'))
    const ahead=Number(held.has('KeyW')||held.has('ArrowUp'))-Number(held.has('KeyS')||held.has('ArrowDown'))
    if(side||ahead)orbit=false
    if(orbit)angle+=.276*dt
    const sn=Math.sin(angle),cs=Math.cos(angle)
    const {distance,hit}=move(p,ahead*sn+side*cs,-ahead*cs+side*sn,dt,held.has('ShiftLeft')||held.has('ShiftRight'))
    if(hit&&(ahead||side)&&t-lastWall>4){hud.message('已到达地图边界');lastWall=t}
    const y=walk(p,t,dt,distance,reset)
    level=reset?y:mix(level,y,1-Math.exp(-dt*9))
    const winter=snow(p.x,p.z)
    terrain(p,t,winter)
    center.set(p.x,level+9.01,p.z)
    currentZoom=mix(currentZoom,zoom,1-Math.exp(-dt*10))
    const d=currentZoom*Math.max(1,.93/camera.aspect)
    const r=d*Math.cos(tilt)
    let lift=Math.sin(tilt)*d
    for(let j=1;j<=12;j++){
      const f=j/12
      lift=Math.max(lift,(height(p.x-sn*r*f,p.z+cs*r*f)+2.4-center.y)/f)
    }
    camera.position.set(p.x-sn*r,center.y+lift,p.z+cs*r)
    camera.lookAt(center)
    ctx.draw(t,center,winter)
    hud.refresh(p,angle,t,reset);audio.update(dt,distance)
    reset=false
  }
  function tick(time){
    if(!hud.panel&&!document.hidden){
      const delta=last?Math.max(.001,(time-last)*.001):.016
      last=time
      render(Math.min(.095,delta))
      if(frames>5)total+=delta
      if(++frames===100){
        const fps=94/total
        if(fps<34&&scale>.66){scale=Math.max(.64,scale*.81);ctx.resize(scale)}
        frames=0;total=0
      }
    }
    requestAnimationFrame(tick)
  }
  ctx.resize(1)
  travel(0);render(0)
  el('loading').hidden=true
  requestAnimationFrame(tick)
}
function fail(err){
  console.error(err)
  el('loading').hidden=false
  el('loadText').textContent='无法绘制场景，请在支持 WebGL 2 的浏览器中打开。'+err.message
}
window.addEventListener('error',e=>{if(e.error)fail(e.error)})
requestAnimationFrame(()=>{try{run()}catch(e){fail(e)}})
