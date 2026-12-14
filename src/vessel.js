// Curved hull sections, copperwork and buildings. +Z is the bow, +Y is up.
import * as T from 'three'
import {Batch,vec,rgb,tint,blend} from './art.js'
import {random,mix} from './land.js'
const {sin,cos,PI}=Math,tau=2*PI
export const iron='#554643',black='#292830',steel='#646167',copper='#ab6340',oak='#78412e',brass='#cb8651',patina='#5c7979',lip='#be8e59'
const eaves='#4c302a',red='#b74d32',bone='#f4dca8',dusk='#483437'
const rivet=new T.IcosahedronGeometry(1,0)
const plus=(a,b,f=1)=>a.map((v,i)=>v+b[i]*f)
const along=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f))
let rng=random(923)
export function bolt(b,p,r=.05,c=brass){b.geom(rivet,c,p,[r,r,r])}
function point(o,a,r=0,h=0){return [o[0]+r*sin(a),o[1]+h,o[2]+r*cos(a)]}
function skin(b,ps,faces,c,reverse=false){
  const id=b.p.length/3
  const {p,n,i}=b
  const a=vec().fromArray(ps[1]).sub(vec().fromArray(ps[0]))
  const d=vec().fromArray(ps[ps.length-1]).sub(vec().fromArray(ps[0]))
  a.cross(d).normalize()
  if(reverse)a.negate()
  for(const pos of ps){p.push(...pos);n.push(a.x,a.y,a.z);b.c.push(...rgb(c))}
  for(const k of faces)i.push(id+k)
}
function quad(b,c,a,d,e,f,flip=false){
  skin(b,[a,d,e,f],flip?[2,1,0,0,3,2]:[0,1,2,2,3,0],c,flip)
}
// Each profile row contains height, lateral and longitudinal radii,
// and an optional fore/aft shift. An individual plate spans 3 facets.
function plates(b,o,rows,n,color,seams=true){
  const at=(j,a,out=0)=>{
    const [h,x,z,shift=0]=rows[j]
    return [o[0]+sin(a)*(x+out),o[1]+h,o[2]+cos(a)*(z+out)+shift]
  }
  for(let j=0;j<rows.length-1;j++){
    const base=typeof color==='function'?color(j):color
    for(let k=0;k<n;k++){
      const a=tau*(k+(j%2)*.5)/n,c=tint(base,.93+rng()*.135)
      for(let q=0;q<3;q++){
        const l=a+tau*q/(3*n),r=l+tau/(3*n)
        quad(b,c,at(j,l),at(j,r),at(j+1,r),at(j+1,l))
        if(seams&&j>0)b.link(dusk,at(j,l),at(j,r),.021,.021,4)
      }
      if(seams){
        b.link(iron,at(j,a),at(j+1,a),.024,.024,4)
        const w=a+.027
        for(const t of [.146,.854])bolt(b,along(at(j,w,.007),at(j+1,w,.007),t),.048,lip)
      }
    }
  }
}
function band(b,x,y,z,r,h,count,color=lip){
  b.cyl(iron,[x,y-.075,z],r+.04,r-.1,h*.69,36)
  b.ring(bronzeShade,[x,y-h*.42,z],r,.055)
  for(let j=0;j<count;j++){
    const a=tau*j/count,hh=h*(j%4===1?.64:1),p=point([x,y,z],a,r,(hh-h)*.5)
    const c=tint(color,.83+rng()*.31)
    b.box(c,p,[2*r*Math.tan(PI/count)*.989,hh,.146],[0,a,0])
    for(let k of [-1,1])bolt(b,point(p,a,.079,k*hh*.313),.049,brass)
    if(j%2)b.link(iron,point(p,a,0,-hh*.47),point(p,a,-.16,-hh*.47-.254),.065)
  }
}
const bronzeShade='#734532'
function bricks(b,p,r,h,count,rows){
  b.cyl(dusk,p,r*.97,r*.97,h,26)
  for(let k=0;k<rows;k++)for(let j=0;j<count;j++){
    const a=(j+k*.5)*tau/count
    b.box(blend('#763625','#c26039',rng()),point(p,a,r,(k+.5-rows/2)*h/rows),[Math.tan(PI/count)*r*1.93,h/rows*.921,.157],[0,a,0])
  }
}
function socket(b,p,dir,r,len){
  const at=t=>plus(p,dir,len*t)
  b.link(dusk,at(-.13),at(.32),r*1.37,r*1.21,14)
  b.link(copper,at(.23),at(.39),r*1.32,r*1.29,14)
  b.link(iron,at(.645),at(.736),r*1.13,r*1.13,16)
  b.link(lip,at(.689),at(.722),r*1.16,r*1.16,16)
  b.link(steel,at(.36),at(.97),r*1.05,r,16)
  b.link(brass,at(.85),at(1),r*1.091,r*1.091,16)
  b.link('#211f26',at(.99),at(1.013),r*.768,r*.768,16)
}
function dome(b,x,y,z,r,a,color){
  const o=[x,y,z]
  const curve=[]
  for(let j=0;j<=6;j++){
    const t=j*PI/12
    curve.push([sin(t)*.829*r,Math.max(.015,cos(t)*r),Math.max(.015,cos(t)*r)])
  }
  plates(b,o,curve,12,j=>tint(color,.847+j*.044),false)
  for(let k=0;k<12;k++){
    const a=k*tau/12
    for(let j=0;j<6;j++){
      const at=(t,f)=>point(o,a+f,cos(t*PI/12)*r,sin(t*PI/12)*.829*r)
      b.link(iron,at(j,0),at(j+1,0),.022,.022,4)
      if(j<5)bolt(b,at(j+.2,.049),.049,lip)
    }
  }
  b.cyl(iron,[x,y-.26*r,z],r,r*.72,r*.49,24)
  band(b,x,y-.053*r,z,r*1.006,r*.279,28,blend(lip,patina,.31))
  for(const s of [-1,1]){
    const f=a+s*.36
    socket(b,point(o,f,.818*r,.377*r),[sin(f)*.93,.37,cos(f)*.93],.125*r,.254*r)
  }
  for(let i=0;i<7;i++){
    const f=a+i*tau/7
    b.link(iron,point(o,f,r*.911,-r*.351),point(o,f,r*.962,-r*.174),.081,.132,6)
  }
  b.cyl(iron,[x,y+.825*r,z],.183*r,.204*r,.106,14)
}
function duct(b,ps,r,c){
  const curve=new T.CatmullRomCurve3(ps.map(p=>vec(...p)))
  const seg=ps.length*4
  b.geom(new T.TubeGeometry(curve,seg,r,10,false),c,[0,0,0])
  for(let j=0;j<ps.length+1;j++){
    const t=(j+.44)/(ps.length+1)
    const p=curve.getPointAt(t),v=curve.getTangentAt(t)
    const at=f=>p.clone().addScaledVector(v,f*r).toArray()
    b.link(dusk,at(-.186),at(.186),r*1.127,r*1.127,12)
    b.link(j%3===1?brass:blend(c,lip,.313),at(-.123),at(.12),r*1.169,r*1.169,12)
  }
}
// Crooked plaster houses bolted to the curved hull.
function house(b,x,y,z,a,w=1.9,h=.96,d=1.07,roof=red){
  const pt=(u,v,f)=>[x+u*cos(a)+f*sin(a),y+v,z-u*sin(a)+f*cos(a)]
  const wall=blend('#d09a5d','#fff2cc',rng())
  const q=(c,u,v,f,W,H,D,tilt=0)=>b.box(c,pt(u,v,f),[W,H,D],[0,a,0].map((val,i)=>i===0?tilt:val),.185)
  q(wall,0,h/2,0,w,h,d)
  q(eaves,0,0,0,w+.079,.109,d+.124)
  const count=Math.max(2,Math.round(w/.54))
  for(let j=0;j<count;j++){
    const u=((j+.5)/count-.5)*w
    q(oak,u,-.18,-.093,.085,.287,d+.213)
    b.link(eaves,pt(u,-.09,d*.39),pt(u,-.54,-d*.44),.041)
    q(iron,u,h*.553,d*.51,.246,.437,.056)
    q(j===1&&rng()>.48?'#ffb459':'#263138',u,h*.565,d*.51+.036,.19,.36,.035)
    q(bone,u,h*.582,d*.51+.061,.218,.031,.025)
    q(bone,u,h*.556,d*.51+.064,.026,.369,.026)
    q(oak,u,h*.56-.244,d*.51+.05,.29,.052,.089)
  }
  for(const s of [-1,1]){
    q(woodTrim,w*s*.48,h*.5,d*.502,.057,h,.058)
    q(dusk,w*s*.504,h*.5,0,.055,.385,.24)
    b.box(eaves,pt(0,h+.132,s*d*.291),[w+.236,.104,d*.81],new T.Quaternion().setFromEuler(new T.Euler(s*.55,a,0,'YXZ')))
    for(let j=0;j<3;j++){
      const f=j*.224
      b.box(tint(roof,1.093-j*.047),pt(0,h+d*(.401-f*.613),s*d*(.127+f)),[w+.245,.083,d*.326],new T.Quaternion().setFromEuler(new T.Euler(s*.55,a,0,'YXZ')))
    }
    for(let k=0;k<w*4;k++){
      const u=-w/2+.244*k
      b.link(tint(roof,.77+rng()*.55),pt(u,h+d*.481,0),pt(u,h+d*.056,s*d*.708),.034,.042,5)
    }
  }
  q(roof,0,h+d*.427,0,w+.284,.123,.135)
  if(w>1.72){
    q(wall,-.314*w,h+.399,-.038,.156,.794,.183)
    q(oak,-.314*w,h+.815,-.038,.209,.104,.222)
  }
}
const woodTrim='#906145'
function prow(b){
  // Deep mouth, recessed masonry and overlapping segmented jaw.
  b.oval('#392830',[0,4.976,5.272],[3.127,1.766,1.43],undefined,24)
  for(let i=0;i<6;i++)for(let j=-4;j<=4;j++){
    if(Math.abs(j)<2&&i<4)continue
    const x=(j+.5*(i%2))*.479
    b.box(blend('#512823','#99492c',rng()),[x,4.28+i*.224,6.699-.091*x*x],[.451,.205,.116],[0,.139*x,0])
  }
  b.box('#221924',[0,4.664,6.71],[1.51,1.082,.12])
  for(let k of [-1,1])b.box('#c26c37',[k*.68,4.75,6.811],[.112,1.268,.141],[0,0,-k*.113])
  plates(b,[0,0,4.91],[[2.12,.09,.09,-.86],[2.372,1.746,2.055,-.74],[2.893,2.748,2.873,-.39],[3.412,3.082,3.04,-.16],[3.97,3.23,3.25],[4.24,3.072,3.028]],15,j=>[iron,steel,bronzeShade,copper,oak][j])
  b.oval(iron,[0,4.113,4.732],[3.119,.112,3.245],undefined,22)
  for(const y of [3.59,4.065]){
    const pts=[]
    for(let k=0;k<13;k++){
      const a=(k-6)*.261
      pts.push([sin(a)*3.17,y,4.803+3.25*cos(a)])
    }
    duct(b,pts,.147,y>4?brass:bronzeShade)
  }
  b.box(lip,[0,4.104,7.925],[1.37,.13,1.03],[.35,0,0])
  b.oval(brass,[0,3.925,8.346],[.697,.123,.555],[.365,0,0],16)
  b.box(iron,[0,4.189,7.922],[.045,.039,1.042],[.35,0,0])
  plates(b,[0,0,4.516],[[5.596,3.36,3.641],[6.334,3.357,3.546],[7.435,3.22,3.202,-.111],[8.545,2.877,2.925,-.112],[9.242,2.71,2.713,-.13],[10.67,2.702,2.43,-.11]],17,j=>[copper,'#a3674e','#965943','#925b40',iron][j])
  b.oval(iron,[0,5.65,4.516],[3.365,.133,3.636],undefined,22)
  for(let j=-10;j<=10;j++){
    const a=j*.14,p=[sin(a)*3.317,5.708,4.516+cos(a)*3.634]
    const h=.54+rng()*.377
    b.box(tint(copper,.82+.24*rng()),p,[.438,h,.149],[0,a,0])
    bolt(b,point(p,a,.089,.12),.051,lip)
    if(j%2===1||j%2===-1)b.cyl('#c89753',point(p,a,-.179,-h*.721),.212,.094,.55+rng()*.295,5,[.068,a,0])
  }
  for(const s of [-1,1]){
    socket(b,[s*1.549,7.82,6.954],[s*.137,.118,.984],.466,1.495)
    socket(b,[s*.42,6.429,7.799],[s*.08,.235,.97],.139,.347)
    b.link(bronzeShade,[0,7.233,7.845],[s*1.409,6.503,7.753],.085)
    b.oval(iron,[s*2.957,5.138,4.958],[.687,1.168,1.102])
    socket(b,[s*3.27,5.141,5.031],[s,0,0],.419,.506)
    duct(b,[[s*3.21,5.043,5.02],[s*3.15,4.484,5.51],[s*2.93,3.965,5.856],[s*2.38,3.133,6.035]],.19,patina)
  }
  dome(b,0,10.16,4.649,2.936,.023,'#74605a')
}
function flank(b,s){
  const O=[s*3.21,10.628,.328],angle=s*1.134
  b.oval(iron,[s*2.84,8.955,.328],[2.443,3.421,2.591],undefined,24)
  plates(b,O,[[-4.234,1.369,1.78],[-3.389,1.949,2.015],[-2.628,2.265,2.331],[-1.196,2.343,2.471],[0,2.21,2.279]],13,j=>[iron,bronzeShade,'#ab674a','#986149'][j])
  bricks(b,[O[0],6.434,O[2]],1.721,1.335,19,5)
  band(b,O[0],5.94,O[2],1.789,.357,17,steel)
  dome(b,...O,2.461,angle,s>0?'#9b6350':'#817065')
  house(b,...point(O,angle,2.401,-1.434),angle,2.153,.832,.914)
  house(b,...point(O,angle+s*.762,2.377,-1.962),angle+s*.699,1.396,.937,.93,'#b47735')
  house(b,...point(O,angle-s*.81,2.197,-1.175),angle-s*.821,1.373,.78,.87)
  house(b,4.933*s,6.538,1.796,angle,1.451,.883,.91)
  house(b,s*4.12,5.119,2.732,angle,2.143,.895,1.056)
  const pipe=(p,r,c)=>duct(b,p.map(([x,y,z])=>[s*x,y,z]),r,c)
  pipe([[3.39,3.74,2.932],[4.575,3.674,2.083],[4.955,3.722,-.261],[5.017,4.527,-1.736],[5.049,5.971,-2.039],[4.475,7.03,-2.186],[3.244,7.25,-2.266]],.436,patina)
  pipe([[4.535,6.336,.461],[5.27,6.294,.382],[5.617,5.826,.013],[5.578,5.103,-.581],[5.228,4.764,-1.926],[4.771,5.03,-3.024],[4.35,6.503,-3.274]],.361,'#936046')
  pipe([[4.277,6.716,-1.523],[5.271,6.291,-1.914],[5.437,6.114,-2.873],[4.682,5.677,-3.522],[3.321,5.8,-3.993]],.257,'#a86a46')
  pipe([[3.118,7.275,2.215],[3.794,7.476,2.416],[3.897,8.619,2.53],[4.058,9.891,2.483],[4.385,10.147,1.937]],.214,'#875744')
  pipe([[1.939,2.497,3.911],[3.511,2.977,1.885],[3.972,3.196,-.659],[3.897,3.126,-3.374],[2.194,3.36,-5.53]],.213,brass)
  house(b,s*4.158,3.201,-2.153,s*1.63,2.105,.771,.862)
  house(b,s*3.633,6.474,-3.966,s*1.91,1.826,.884,1.117,'#be5234')
  pipe([[4.081,7.725,2.023],[4.778,7.392,1.68],[5.361,6.213,1.283],[5.877,5.628,.899],[5.801,5.184,.166],[5.421,4.945,-.46]],.259,'#bb7459')
  pipe([[3.656,4.461,3.705],[4.53,4.133,2.776],[5.239,3.351,1.487],[5.008,3.081,-1.067],[4.344,3.011,-2.412],[3.586,3.701,-4.284]],.148,'#99614a')
  pipe([[3.685,10.21,3.071],[3.688,9.244,3.152],[3.261,8.129,3.762],[3.406,7.962,4.374],[3.328,7.146,4.966],[3.237,5.129,4.516]],.161,bronzeShade)
  for(let j=0;j<7;j++){
    const a=.299+j*.075
    b.box(iron,[s*3.63,4.286+j*.178,3.968+j*.104],[.36,.071,.416],[0,s*a,0])
  }
  const tip=[s*6.554,8.628,-3.12]
  for(let h of [0,.282]){
    b.link(iron,[s*3.197,8.615+h*2,-3.127],plus(tip,[0,h,0]),.052)
  }
  for(let j=0;j<9;j++){
    b.link(lip,[s*(3.44+j*.336),8.64+j%2*.4,-3.12],[s*(3.44+(j+1)*.336),8.64+(1-j%2)*.4,-3.12],.036)
  }
  b.link(oak,plus(tip,[0,-.445,0]),plus(tip,[0,.778,0]),.048)
  for(let f of [-.37,.43,.7])b.ring(lip,plus(tip,[0,f,0]),.164,.032,undefined,10)
  b.link(iron,[s*3.732,6.17,-4.278],tip,.019)
}
function stern(b){
  plates(b,[0,0,-3.19],[[2.168,1.427,1.814],[2.694,2.954,2.726],[3.538,3.691,3.255],[4.478,4.111,3.641],[5.224,4.226,3.836],[6.11,4.182,3.692],[6.996,3.583,3.376]],19,j=>[iron,steel,bronzeShade,'#8b6047',copper,bronzeShade][j])
  bricks(b,[0,6.381,-3.006],3.954,1.097,32,4)
  b.cyl('#625451',[0,6.914,-3],3.886,4.078,.17,32)
  for(let k=-4;k<=4;k++){
    const a=k*.377+PI
    const p=point([0,0,-3.012],a,3.688,6.789)
    house(b,...p,a,1.343,.701+rng()*.86,.974,k%3===0?'#a96633':red)
  }
  for(const s of [-1,1]){
    duct(b,[[s*3.74,5.644,-4.081],[s*3.168,4.839,-5.571],[s*2.073,4.733,-6.549],[s*.989,4.875,-6.981],[s*.194,4.917,-7.079],[0,4.919,-7.08]],.379,'#91603d')
    duct(b,[[s*3.58,4.41,-3.823],[s*3.035,3.27,-4.716],[s*1.54,3.321,-6.024],[s*.848,3.049,-6.408]],.226,patina)
  }
  b.box(dusk,[0,3.127,-6.519],[1.94,1.956,1.073])
  b.oval(iron,[0,3.914,-6.57],[1.008,.727,.567])
  for(let j=-4;j<=4;j++){
    const h=1.368+.606*Math.sqrt(1-(j*.219)**2)
    b.box(tint('#94542e',.863+rng()*.311),[j*.147,2.16+h/2,-7.141],[.138,h,.156])
  }
  for(let j=0;j<9;j++){
    const a=(j-4)*PI/9
    b.box(j%2?lip:copper,[.817*sin(a),3.513+.803*cos(a),-7.201],[.279,.262,.318],[0,0,-a])
  }
  for(const s of [-1,1]){
    b.box(copper,[s*.826,2.865,-7.162],[.233,1.556,.345])
    b.box(steel,[0,2.93+s*.481,-7.251],[1.37,.107,.123])
    for(const k of [-1,1])bolt(b,[s*.501,2.93+k*.481,-7.322],.06)
    b.box(iron,[s*1.376,3.684,-6.572],[.33,.606,.424])
    b.box('#ffcc62',[s*1.376,3.684,-6.794],[.231,.475,.29])
  }
  b.ring(lip,[.448,2.951,-7.341],.107,.032,[0,0,0],12)
  b.box('#a78d6b',[0,2.091,-6.812],[2.12,.209,1.776])
}
function superstructure(b){
  b.oval(iron,[-.418,9.131,-1.697],[3.721,4.642,3.717],undefined,24)
  plates(b,[-.872,0,1.197],[[8.47,2.915,2.707],[11.28,3.63,3.077],[13.211,3.317,3.172]],15,j=>j?bronzeShade:steel)
  bricks(b,[-.872,12.468,1.197],3.287,1.197,31,4)
  dome(b,-.872,13.457,1.197,3.405,.223,'#925448')
  house(b,-.822,15.863,.956,.479,2.087,1.071,1.058,'#a26a36')
  house(b,1.278,13.496,-1.114,1.19,1.93,1.436,1.118)
  house(b,-2.19,12.251,-2.231,-2.761,2.109,1.629,1.291,'#ad6343')
  house(b,-3.793,11.872,-.86,-1.962,1.796,1.096,.976)
  for(const s of [-1,1]){
    const p=[s*3.363,11.872,2.76],end=[s*5.861,12.042,3.631]
    b.link(iron,p,end,.059)
    b.link(iron,plus(p,[0,.346,0]),end,.054)
    b.link(bronzeShade,end,[s*3.234,13.096,2.249],.02)
    b.ring(iron,end,.468,.037,undefined,14)
    b.link(lip,plus(end,[0,-.291,0]),plus(end,[0,.489,0]),.04)
  }
  b.cyl(bone,[.512,14.421,-1.125],.685,.727,1.865,12)
  b.cyl(red,[.512,15.785,-1.125],.078,.928,1.108,12)
  for(let i=0;i<9;i++){
    const a=tau*i/9
    b.box(black,point([.512,14.696,-1.125],a,.693),[.19,.477,.114],[0,a,0])
  }
  house(b,.782,12.07,-2.886,2.671,3.311,1.551,1.375)
  plates(b,[0,0,-3.919],[[7.33,2.844,2.888],[8.23,3.287,3.141],[9.389,3.42,3.206],[10.27,3.596,3.277],[10.956,3.31,3.281],[11,0.02,.02]],18,j=>[iron,bronzeShade,steel,'#81432e',iron][j])
  for(const s of [-1,1]){
    const pipe=(ps,r,c)=>duct(b,ps.map(([x,y,z])=>[s*x,y,z]),r,c)
    pipe([[1.2,9.91,-5.878],[1.411,9.728,-7.153],[1.933,9.261,-7.331],[2.589,9.07,-6.934],[3.269,8.29,-6.038],[3.472,7.78,-5.098]],.276,'#a06448')
    pipe([[.482,10.421,-6.232],[.524,10.167,-7.324],[.524,9.093,-7.521],[1.564,8.922,-7.176],[2.18,7.477,-6.394]],.178,patina)
    b.cyl(steel,[s*2.838,10.97,-4.637],.259,.367,2.894,12)
    b.cyl(lip,[s*2.838,12.451,-4.637],.364,.352,.287,12)
    socket(b,[s*2.397,10.142,-6.13],[s*.6,.123,-.8],.393,.745)
    b.link(copper,[s*4.071,5.566,-3.88],[s*3.754,8.433,-3.849],.142,.191)
    for(let j=0;j<9;j++){
      const a=PI+s*j*.161
      const h=point([0,8.664,-3.92],a,3.944)
      b.link(iron,h,plus(h,[0,.53,0]),.029)
      for(let v of [.333,.534])b.link(brass,plus(h,[0,v,0]),point([0,8.664+v,-3.92],a+s*.161,3.944),.034)
    }
  }
  b.cyl(oak,[0,8.655,-3.92],4.017,3.841,.142,32)
  b.ring(brass,[0,8.672,-3.92],4.011,.061)
  for(const s of [-1,1])b.link(lip,[s*.28,6.125,-7.877],[s*.28,8.934,-7.973],.034)
  for(let j=0;j<12;j++)b.link(iron,[-.299,6.137+.232*j,-7.883-.008*j],[.299,6.137+.232*j,-7.883-.008*j],.044)
  for(const y of [6.29,8.59])b.link(iron,[0,y,-6.785],[0,y,-7.872],.061)
  house(b,.232,10.976,-6.592,PI,1.529,1.396,.914)
  band(b,0,10.811,-3.921,3.38,.566,27,bronzeShade)
  const flues=[]
  for(let j=0;j<3;j++){
    const x=(j-1)*2.012,z=[-5.092,-5.382,-3.551][j],h=[16.453,16.831,15.925][j]
    const dx=(j-1)*1.168,dz=[-1.756,-1.44,-3.094][j],r=j===1?.636:.547
    const at=f=>[x+dx*f,10.926+f*(h-10.926),z+dz*f]
    b.oval(iron,at(.025),[1.073,1.19,1.09])
    b.link('#82513d',at(.036),at(1),r*1.274,r*.81,18)
    for(const t of [.11,.194,.432,.706,.901]){
      const R=(1.386-t*.499)*r
      b.link(dusk,at(t-.018),at(t+.031),R,R,16)
      b.link(t<.3?brass:'#bd8056',at(t),at(t+.017),R*1.04,R*1.04,16)
      for(let i=0;i<12;i++)bolt(b,point(at(t+.06),i*tau/12,R*.896),.067,lip)
    }
    b.link(copper,at(.866),at(1),r*.853,r*1.233,18)
    b.link(iron,at(.971),at(1.023),r*1.268,r*1.268,18)
    b.link(brass,at(1.017),at(1.034),r*1.28,r*1.28,18)
    b.link('#251f20',at(1.033),at(1.038),r*1.078,r*1.078,18)
    flues.push(at(1.043))
    duct(b,[[x,11.778,z],[x*1.53,10.217,z-.511],[x*1.548,9.473,z-.739],[x*1.01,9.002,z-1.135],[x*.791,7.852,z-.983]],.306,steel)
  }
  for(let j=0;j<5;j++){
    const x=-3.368+j*.527,y=13.38+sin(j*1.36)*1.631,z=-1.659-j*.316
    b.cyl(steel,[x,y-1.488,z],.202,.294,3.27,10)
    b.cyl(copper,[x,y+.122,z],.299,.268,.274,10)
  }
  const base=[.971,12.718,-1.849],top=[1.439,17.723,-2.807]
  b.link(oak,base,top,.229,.123)
  b.cyl(bronzeShade,top,.816,.619,.981,12)
  b.cyl(copper,plus(top,[0,.533,0]),.714,.886,.181,12)
  b.ring(lip,plus(top,[0,.533,0]),.847,.085)
  b.cyl(brass,plus(top,[0,.896,0]),.049,.066,.792,8)
  for(let j=0;j<12;j++){
    const a=j*tau/12
    b.box(black,point(top,a,.742,.086),[.277,.354,.059],[0,a,0])
  }
  for(const s of [-1,1]){
    const tip=[1.22+s*2.138,16.944+s*.325,-2.623-s*2.685]
    b.link(bronzeShade,along(base,top,.735),tip,.084,.072)
    b.link(iron,tip,plus(top,[0,.564,0]),.023)
    b.link(iron,tip,[s*2.785,11.128,-4.92],.019)
    for(let j=0;j<9;j++){
      const p=f=>plus(along(along(base,top,.735),tip,f),[0,-.445*sin(PI*f),0])
      b.link(iron,p(j/9),p((j+1)/9),.019)
    }
  }
  return flues
}
// Looped ribs share their edges with a scalloped, slightly sagging membrane.
function wing(b,s){
  const hub=[0,0,0]
  const sample=(u,t)=>{
    const scallop=sin((u-Math.floor(u))*PI)
    const r=2.456-.146*(u-1.31)**2-.231*scallop
    return [s*r*t,(2-u)*(.568+.659*t)-.127*scallop*t,-(r+.736)*t-.203*scallop*sin(PI*t)]
  }
  for(let j=0;j<5;j++){
    let p=sample(j,0)
    b.link(iron,hub,p,.087)
    for(let k=0;k<8;k++){
      const v=sample(j,(k+1)/8)
      b.link(j===0?brass:copper,p,v,.119-.008*k,.108-.008*k,7)
      if(k%3===0)bolt(b,p,.131-.008*k,lip)
      p=v
    }
  }
  for(let j=0;j<24;j++){
    const u=j/6,v=(j+1)/6
    b.link(bronzeShade,sample(u,1),sample(v,1),.062)
    for(let k=0;k<6;k++){
      const color=tint(blend('#793936','#c57259',k/7),.936+sin(PI*(j+.5)/6)**2*.101)
      for(const f of [true,false])quad(b,color,sample(u,k/6),sample(v,k/6),sample(v,(k+1)/6),sample(u,(k+1)/6),f)
    }
  }
}
export function vessel(root,mat){
  rng=random(923)
  const b=new Batch()
  b.oval(dusk,[0,5.283,0],[4.388,3.291,6.312],undefined,24)
  plates(b,[0,0,.173],[[1.854,.149,.229],[2.012,1.94,3.886],[2.563,3.387,5.419],[3.864,4.42,6.074],[5.192,4.516,6.385],[6.156,4.593,6.981],[7.45,3.659,5.846],[8.55,2.557,4.016]],19,j=>[iron,steel,'#785141',bronzeShade,copper,iron,steel][j])
  stern(b)
  prow(b)
  const wings=[]
  for(const s of [-1,1]){
    flank(b,s)
    const f=new Batch()
    wing(f,s)
    const fin=f.mesh(mat,root)
    fin.position.set(s*3.859,4.875,-4.961)
    wings.push(fin)
    for(const k of [-1,1]){
      const p=[2.446*s,2.746,3.514*k]
      b.oval(iron,p,[.774,.696,.729])
      b.cyl(copper,p,.684,.523,.892,12)
      b.ring(lip,plus(p,[0,-.367,0]),.56,.086)
    }
  }
  const flues=superstructure(b)
  b.mesh(mat,root)
  return {flues,wings}
}
