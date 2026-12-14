import {test} from 'node:test'
import assert from 'node:assert/strict'
import {height,region,regions,LIMIT,starts,move,sights,lake,waterY} from '../src/land.js'
function player(x,z){return {x,z,vx:0,vz:0,yaw:0}}
function walk(p,x,z,t,fast=false){
  let hit=false
  for(let k=0;k<t*60;k++){
    const s=move(p,x,z,1/60,fast)
    hit ||= s.hit
    assert.ok(Number.isFinite(s.distance)&&s.distance<.31)
    assert.ok(Number.isFinite(p.yaw))
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))<=LIMIT)
  }
  return hit
}
test('Three distinct starts and landmarks within the travel area',()=>{
  assert.equal(starts.length,3)
  starts.forEach(([x,z],k)=>{
    assert.equal(region(x,z),k,regions[k])
    assert.equal(region(sights[k].x,sights[k].z),k)
    assert.ok(lake(x,z)>1)
  })
})
test('Heights stay finite on land, at the shoreline and beyond the wall',()=>{
  for(let z=-310;z<310;z+=3)for(let x=-310;x<310;x+=3)assert.ok(Number.isFinite(height(x,z)))
  assert.ok(height(-55,16)<waterY)
})
test('Walking, acceleration, diagonal normalization and stopping',()=>{
  const a=player(0,100),b=player(0,100),c=player(0,100)
  walk(a,0,-1,2);walk(b,1,-1,2);walk(c,0,-1,2,true)
  assert.ok(100-a.z>15&&100-c.z>31)
  assert.ok(Math.abs(100-a.z-Math.hypot(b.x,b.z-100))<1e-6)
  walk(b,0,0,2)
  assert.ok(Math.hypot(b.vx,b.vz)<1e-5)
})
test('Continuous walk from grass to snow and west to mountains',()=>{
  const p=player(0,100)
  walk(p,0,-1,15,true);assert.equal(region(p.x,p.z),2)
  walk(p,0,1,15,true);assert.equal(region(p.x,p.z),0)
  walk(p,-1,0,10,true);assert.equal(region(p.x,p.z),1)
})
test('Air walls stop the player on all sides without trapping it',()=>{
  for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const p=player(x*234,z*234)
    assert.equal(walk(p,x,z,2,true),true)
    assert.equal(Math.hypot(p.x,p.z),LIMIT)
    walk(p,-x,-z,1)
    assert.ok(Math.hypot(p.x,p.z)<LIMIT-3)
  }
})
test('A stamp can be earned without entering the landmark',()=>{
  for(const s of sights){
    const p=player(s.x,s.z+25)
    walk(p,0,-1,3,true)
    const d=Math.hypot(s.x-p.x,s.z-p.z)
    assert.ok(d>12&&d<18)
  }
})
