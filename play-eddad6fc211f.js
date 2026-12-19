Object.assign(modules,{"game/audioManager":function(module,exports,require){
const paths={
  "drop": "assets/merge/drop.wav",
  "tap": "assets/merge/tap.wav",
  "squeeze": "assets/merge/squeeze.wav",
  "crack": "assets/merge/crack.wav",
  "burst": "assets/merge/burst.wav",
  "scatter": "assets/merge/scatter.wav",
  "melt": "assets/merge/melt.wav",
  "pop": "assets/merge/pop.wav",
  "combo": "assets/merge/combo.wav",
  "planet": "assets/merge/planet.wav"
}
const levels=require("game/mergeConfig")
module.exports=function audio(volume,muted){
 const tracks={},last={}
 function stop(){Object.values(tracks).forEach(t=>t.stop())}
 return {
  play(event,level){
   if(muted||!volume||!paths[event])return
   const now=Date.now()
   if(now-last[event]<(event==='tap'?120:65))return
   last[event]=now
   // Give pastry a dry, high-frequency shell and mochi a muted impact.
   const dry=[1,3,4,10].includes(level)&&['burst','crack'].includes(event)
   const key=dry?'pastry'+event:event
   let track=tracks[key]
   if(!track){
    if(Object.keys(tracks).length>=8){
     const first=Object.keys(tracks)[0]
     tracks[first].destroy();delete tracks[first]
    }
    track=tracks[key]=wx.createInnerAudioContext()
    track.onError(e=>console.warn('合成音效',key,e.errCode))
    track.src=dry?(event==='burst'?'assets/sounds/roll-burst.wav':'assets/sounds/roll-crack.wav'):paths[event]
   }else if(!track.paused)track.stop()
   track.volume=volume/100*(event==='tap'?.42:event==='scatter'?.35:.8)
   track.playbackRate=event==='planet'?1:levels[level].pitch*(.97+Math.random()*.06)
   track.play()
  },
  set(v,m){volume=v;muted=m;if(m||!v)stop();else Object.values(tracks).forEach(t=>{t.volume=v/100*.6})},
  stop,
  destroy(){Object.values(tracks).forEach(t=>t.destroy())}
 }
}

},
"game/bakery":function(module,exports,require){
const levels=require("game/mergeConfig")
const pi=Math.PI
function point(id,a){
 const x=Math.cos(a),y=Math.sin(a),l=levels.rank(id)
 if(id===12){const r=.84*(Math.abs(x)**4+Math.abs(y)**4)**(-.25);return [x*r,y*r]}
 if(id===14){const r=.948+.045*Math.cos(9*a);return [x*r,y*r]}
 if(l===1)return [x*(1-.095*y*y),.826*y+.14*x]
 if(l===2||l===6||l===8){
  const p=l===8?3.4:4.5,r=.885*Math.pow(Math.abs(x)**p+Math.abs(y)**p,-1/p)
  const u=x*r,v=y*r
  return [u*(l===6?1-.054*v:1),v-(l===6?.075*Math.exp(-Math.pow((v+.86)*5,2))*Math.pow(Math.sin(3*u),2):0)]
 }
 if(l===3)return [x,.866*y+.102*x*x]
 if(l===7)return [x*(.98+.017*Math.cos(8*a)),.914*y]
 if(l===9){const r=.937+.062*Math.cos(7*a);return [x*r,y*r]}
 return [x,y*(l===5?.94:.97)]
}
function oval(c,x,y,w,h,color,a=0){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w,h);c.beginPath();c.arc(0,0,1,0,2*pi);c.fillStyle=typeof color==='function'?color(c):color;c.fill();c.restore()
}
function fill(c,v){c.fillStyle=v;c.fill()}
function grad(g,...colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function line(c,x,y,u,v,X,Y,w,color){
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
// Fixed crumb positions keep the cut surface stable as the roll turns.
function matchaCrumb(c,detail){
 let seed=1337
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const pores=[]
 for(let i=0;i<(detail?3300:560);i++){
  const a=rand()*pi*2,r=99*Math.sqrt(rand()),size=.28+1.43*rand()**4
  pores.push([r*Math.cos(a),r*.97*Math.sin(a),size,size*(.42+rand()*.67),rand()-.5])
 }
 // A pale lower lip and a darker upper wall give larger air pockets depth.
 for(const [color,offset] of [['#faf4a56b',.65],['#4259167a',0]]){
  c.beginPath()
  for(const [x,y,w,h,s] of pores){
   const v=y+h*offset
   c.moveTo(x-w,v)
   c.bezierCurveTo(x-w,v-h,x+w*s,v-h*1.2,x+w,v)
   c.bezierCurveTo(x+w,v+h,x-w*.65,v+h,x-w,v)
  }
  fill(c,color)
 }
}
function creamCrumb(c,detail){
 let seed=417
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 for(const color of ['#adc264aa','#778f3d8c','#fffde5dc','#dbbf844d']){
  c.fillStyle=color
  for(let i=0;i<(detail?420:85);i++){
   const a=Math.sqrt(rand())*16.8,r=3+4.33*a
   const edge=color==='#dbbf844d'?(rand()-.5)*11:(rand()>.5?1:-1)*(5.6+rand()*2.7)
   const x=(r+edge)*Math.cos(a+.28),y=(r+edge)*Math.sin(a+.28)
   c.fillRect(x,y,.4+rand()*1.1,.4+rand()*.95)
  }
 }
}
function paint(c,id,detail=false){
 const l=levels.rank(id),m=levels[id]
 const light=['#fffdfa','#d68787','#fff8db','#ffcf83','#ffdf89','#e9d8f1','#fbd095','#ffcd69','#fff1ad','#fff8fc','#fff2a8','#ffefec','#ffedce','#ebfab9','#ffdf95'][id]
 const rim=['#c59887','#76344e','#d18f46','#9f4b1d','#ad5922','#764d91','#9a5024','#b04e16','#b95823','#9778bb','#b06413','#977fb3','#a24529','#3b6235','#8e4113'][id]
 c.fillStyle=grad(c.createRadialGradient(-31,-47,3,0,0,115),light,m.color,rim)
 c.fillRect(-150,-150,300,300)
 if(l===1){
  for(let j=0;j<7;j++){
   const x=65*Math.sin(j*9.4+1),y=48*Math.cos(j*8)
   line(c,x-4,y-1,x,y+1,x+4,y,1.2,'#56223a66')
  }
  c.beginPath();c.moveTo(-69,-20)
  c.bezierCurveTo(-42,-9,-36,-42,7,-24)
  c.bezierCurveTo(30,-15,47,3,70,8)
  c.bezierCurveTo(39,9,21,26,-7,7)
  c.bezierCurveTo(-29,-3,-48,3,-69,-20)
  c.closePath()
  c.strokeStyle='#77382f88';c.lineWidth=5;c.stroke()
  fill(c,grad(c.createLinearGradient(0,-31,-7,14),'#b96228','#ffb634','#ffe291','#ffbf5c'))
  line(c,-57,-16,4,3,47,11,2,'#fff5bcaa')
 }else if(l===2){
  for(let j=0;j<10;j++){
   const r=12+j%5*4
   oval(c,66*Math.sin(13*j),64*Math.cos(16*j),r,r*.82,g=>grad(g.createRadialGradient(0,0,.1,0,0,1),'#ad5c2cc9','#dc8e3b85','#ffaf4100'))
  }
 }else if(l===3){
  for(let s of [-1,1])for(let i=0;i<2;i++){
   const x=s*(21+i*36)
   line(c,x,-84,x+s*42,0,x-s*9,90,7,'#8a3f1d96')
   line(c,x,-84,x+s*39,0,x-s*12,90,4,'#ffdf9abb')
  }
 }else if(l===4){
  for(let s of [-1,1])for(let j=-5;j<=5;j++){
   const x=j*60
   line(c,x-120*s,-120,x*1.25,0,x+120*s,120,6,'#a4511fac')
   line(c,x-120*s,-115,x*1.25,5,x+120*s,125,3,'#ffe6a9')
  }
 }else if(l===5){
  oval(c,0,2,44,37,g=>grad(g.createRadialGradient(0,0,.35,0,0,1),'#492339','#67365e','#efceff'))
  oval(c,0,5,26,20,'#ffedce')
 }else if(l===6){
  c.beginPath();c.moveTo(-71,70);c.lineTo(-71,-31)
  c.bezierCurveTo(-101,-80,-37,-83,0,-67);c.bezierCurveTo(43,-87,94,-75,71,-31)
  c.lineTo(71,70);c.closePath();fill(c,grad(c.createLinearGradient(0,-80,0,70),'#ffdd97','#fff8d9','#ffdf9e'))
 }else if(l===7){
  for(let j=-2;j<=2;j++){
   const x=j*32
   oval(c,x,0,24,83,g=>grad(g.createLinearGradient(-1,0,1,0),'#b04b18','#ffae32','#f78617','#bb4519'),-.13*j)
  }
  oval(c,1,-73,14,18,'#67713c',.25)
 }else if(l===8){
  for(let j=1;j>=-1;j--){
   const y=j*47
   oval(c,0,y+14,96,33,'#98401b')
   oval(c,0,y,98,33,g=>grad(g.createLinearGradient(0,-1,0,1),'#ad4315','#ffcd65','#ffe7a5'))
   oval(c,0,y-13,92,22,'#be5b22')
  }
  c.save();c.translate(-7,-62);c.rotate(.2);c.fillStyle='#ffea89';c.fillRect(-22,-12,44,24);c.restore()
 }else if(id===12){
  napoleon(c,detail)
 }else if(id===13){
  oval(c,0,0,91,90,g=>grad(g.createRadialGradient(-.34,-.42,0,0,0,1),'#cada86','#abc25d','#829d42'))
  matchaCrumb(c,detail)
  c.save()
  c.lineCap='round';c.lineJoin='round'
  c.beginPath()
  for(let i=0;i<=280;i++){
   const a=i*.06+.28,r=3+4.33*i*.06+.37*Math.sin(i*.31)+.18*Math.cos(i*.81)
   c.lineTo(r*Math.cos(a),r*Math.sin(a))
  }
  c.strokeStyle='#859c4e66';c.lineWidth=16;c.stroke()
  c.strokeStyle=grad(c.createLinearGradient(0,-85,0,85),'#fffef1','#fff7d9','#f8e6b9')
  c.lineWidth=14;c.stroke()
  creamCrumb(c,detail)
  for(let i=0;i<5;i++)pipe(c,8+i*11,-81+i*5,9,13,.22+i*.13,true)
  c.restore()
 }else if(id===14){
  choux(c)
 }else if(l>=9){
  c.fillStyle=grad(c.createLinearGradient(-45,-90,45,90),...(l===9?['#a8deff','#fff4f4','#ffc4dc','#a493f9']:['#ff82b8','#ffcf78','#fff492','#87e7bf','#7bc6ff','#cd94ff']))
  c.fillRect(-150,-150,300,300)
  for(let j=0;j<8;j++)oval(c,64*Math.sin(j*2.69),64*Math.cos(j*2.69),44,44,g=>grad(g.createRadialGradient(-.3,-.5,0,0,0,1),'#ffffff81','#ffffff00'))
 }
 const salt=l===3||l===5
 for(let j=1;j<=(salt?48:l===6?49:28);j++){
  const x=99*Math.sin(j*32.86),y=96*Math.cos(j*7.67)
  if(l===5&&x*x+y*y<1800)continue
  const size=salt&&j%4===0?4:l===6?2.6:1.6
  oval(c,x,y,size,size*(l===5?.42:.85),salt||l===0?'#fffdfaa1':j%3?'#83431b22':'#fff8d260',j)
 }
 if(id>=9&&id<12)for(let j=0;j<4;j++){
  c.save();c.translate(59*Math.sin(j*7),55*Math.cos(j*7));c.beginPath()
  for(let k=0;k<8;k++){const r=k%2?3:12;c.lineTo(r*Math.cos(k*pi/4),r*Math.sin(k*pi/4))}
  fill(c,'#fffbd6');c.restore()
 }
}
// Store the surface only. The deforming silhouette is clipped at draw time.
const maps={}
function surface(c,id,angle=0){
 if(maps[id]===undefined&&typeof wx!=='undefined'&&wx.createOffscreenCanvas){
  try{
   const layer=wx.createOffscreenCanvas({type:'2d',width:id>=12?640:320,height:id>=12?640:320})
   const ctx=layer.getContext('2d');const half=id>=12?320:160;ctx.translate(half,half);ctx.scale(half/133,half/133)
   paint(ctx,id,true);maps[id]=layer
  }catch(e){maps[id]=false}
 }
 if(maps[id])c.drawImage(maps[id],-133,-133,266,266)
 else paint(c,id)
 c.save();c.rotate(-angle)
 c.fillStyle=grad(c.createRadialGradient(-32,-41,5,0,0,111),"#fff6df53","#fff8ec0a","#6822250e","#521d2647")
 c.fillRect(-155,-155,310,310);c.restore()
}
module.exports={surface,point}

// Fluted piping, oriented from the broad base towards the tip.
function pipe(c,x,y,w,h,a,green=false){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w,h)
 const colors=green?['#415b20','#b9d77b','#74953c','#d8eb9e','#688934','#aac75d','#455f22']:['#ac763e','#fff1c7','#efd29e','#fffdf0','#eacf98','#fff6d6','#b47c43']
 c.beginPath();c.moveTo(-1,.44)
 c.bezierCurveTo(-.96,-.35,.16,-.46,.21,-1)
 c.bezierCurveTo(.6,-.5,1,.02,1,.54)
 c.bezierCurveTo(.7,1.1,-.9,1.08,-1,.44)
 fill(c,grad(c.createLinearGradient(-.88,-.31,.88,.26),...colors))
 line(c,-.55,.74,-.63,.12,.17,-.84,.06,'#ffffe48c')
 c.restore()
}
function napoleon(c,detail){
 c.save()
 c.fillStyle='#a6642e';c.fillRect(-100,-100,200,200)
 for(const y of [-7,42]){
  c.fillStyle=grad(c.createLinearGradient(0,y-18,0,y+22),'#c18a4b','#ffdf9c','#fff4cd','#eec787')
  c.fillRect(-81,y-18,162,40)
  for(let j=-1;j<=1;j++){
   const x=j*50+3*Math.sin(y+j)
   c.save();c.translate(x,y+12);c.rotate(.05*Math.sin(j+y))
   c.beginPath();c.moveTo(-23,0);c.bezierCurveTo(-17,-26,12,-28,24,0);c.quadraticCurveTo(0,3,-23,0)
   fill(c,grad(c.createRadialGradient(0,0,1,0,-3,21),'#ffdec0','#fa9372','#b4161b'))
   for(let l=-3;l<=3;l++)line(c,l,0,l*4,-6,l*5,-14+Math.abs(l)*2,.76,'#fff6d960')
   c.restore()
  }
  for(const x of [-26,25])oval(c,x,y-5,6,10,'#ffe7ae',.2)
 }
 for(const y of [-29,20,69]){
  for(let j=0;j<7;j++){
   c.beginPath()
   for(let x=-89;x<=89;x+=3)c.lineTo(x,y+j*1.72+1.3*Math.sin(.13*x+y)+.75*Math.sin(x*6.4+j))
   c.strokeStyle=['#8f491d','#f3bc63','#c87e38','#ffdf94'][j%4];c.lineWidth=2;c.stroke()
  }
 }
 c.fillStyle=grad(c.createLinearGradient(0,-85,0,-28),'#b2682b','#ecb667','#cd8544')
 c.fillRect(-90,-90,180,61)
 let seed=919
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<(detail?1450:250);i++){
  const x=rand()*170-85,y=rand()*55-84
  c.fillStyle=i%3?'#fffce5bf':'#9a4c1c6b'
  c.fillRect(x,y,rand()*1.8+.4,rand()+.6)
  if(i%4===0){
   c.fillStyle=i%8?'#ffe399':'#d5974b'
   c.fillRect((i%3?-1:1)*(77+rand()*8),rand()*105-30,2+rand()*3,1+rand()*3)
  }
 }
 c.translate(-20,-53);c.rotate(-.96)
 c.beginPath();c.moveTo(0,33);c.bezierCurveTo(-9,33,-37,-10,-19,-23);c.bezierCurveTo(-11,-30,24,-29,24,-9);c.quadraticCurveTo(24,12,0,33)
 fill(c,grad(c.createRadialGradient(-10,-12,1,1,0,30),'#ff8567','#ef2132','#920e20'))
 c.save();c.clip()
 for(let i=0;i<8;i++)for(let j=-3;j<=3;j++){
  const x=j*7+i%2*3,y=-22+i*7
  oval(c,x,y,1.6,2.3,'#8907188c');oval(c,x-.3,y-.6,.75,1.35,'#ffcb84')
 }
 oval(c,-11,-12,7,2,'#fff6ebae',-.7);c.restore();c.restore()
}
function choux(c){
 c.fillStyle=grad(c.createRadialGradient(0,-5,10,0,0,102),'#fff8d8','#ddad65','#8e411c')
 c.fillRect(-110,-110,220,220)
 function puff(x,y,r){
  oval(c,x,y+3,r+1,r,'#783315')
  oval(c,x,y,r,r,g=>grad(g.createRadialGradient(-.36,-.45,.03,0,0,1),'#ffcd6f','#d96318','#9e3009','#692007'))
  for(let i=0;i<30;i++){
   const a=i*2.4,d=r*.9*Math.sqrt(i/30)
   oval(c,x+d*Math.cos(a),y+d*Math.sin(a),1.5,.85,i%2?'#ffbb595a':'#6524076e',a)
  }
  oval(c,x-r*.35,y-r*.52,r*.26,r*.09,'#fff9d5db',-.58)
  oval(c,x-r*.62,y-r*.21,1.7,1.7,'#fff9de')
 }
 for(let i=0;i<10;i++){
  const a=i*pi/5
  puff(73*Math.cos(a),70*Math.sin(a),21)
 }
 for(let i=0;i<10;i++){
  const a=(i+.5)*pi/5
  pipe(c,55*Math.cos(a),54*Math.sin(a),14,39,a-pi/2)
 }
 for(let i=0;i<5;i++){
  const a=i*pi*.4+.3
  puff(39*Math.cos(a),38*Math.sin(a),14)
  pipe(c,24*Math.cos(a+.6),24*Math.sin(a+.6),11,24,a+.6-pi/2)
 }
 puff(0,3,18)
 c.beginPath()
 ;[[-28,-23],[-36,-55],[-15,-42],[0,-68],[15,-42],[36,-55],[28,-23]].forEach(([x,y])=>c.lineTo(x,y))
 c.closePath();fill(c,grad(c.createLinearGradient(-32,0,32,0),'#bf7314','#ffeb8f','#eba42b','#fff0a4','#d68918'))
 c.strokeStyle='#a9621c';c.lineWidth=1.5;c.stroke()
 for(const x of [-36,0,36])oval(c,x,x?-55:-68,3.6,3.6,'#ffe994')
 line(c,-28,-28,0,-22,28,-28,3,'#fff4bb')
 oval(c,0,-37,5,7,'#c02135');oval(c,-1,-40,2,2,'#ffb29e')
}

},
"game/crackEngine":function(module,exports,require){
function grow(x,y,rays){
 const lines=[]
 function ray(x,y,a,count,start){
  for(let i=0;i<count;i++){
   const angle=a+(Math.random()-.5)*1.2,len=9+Math.random()*10
   const X=x+len*Math.cos(angle),Y=y+len*Math.sin(angle)
   lines.push({x,y,X,Y,t:start+i*.052})
   if(i===3&&count>6)ray(X,Y,a+1,5,start+.21)
   x=X;y=Y
  }
 }
 for(let i=0;i<rays;i++)ray(x,y,i*2*Math.PI/rays+Math.random()*.3,13,.08+Math.random()*.22)
 return lines
}
function draw(c,lines,p,ink){
 c.beginPath()
 for(const l of lines){
  if(l.t>=p)continue
  const f=Math.min(1,(p-l.t)/.052)
  c.moveTo(l.x,l.y);c.lineTo(l.x+(l.X-l.x)*f,l.y+(l.Y-l.y)*f)
 }
 c.lineWidth=3.8;c.strokeStyle='#ffefc9';c.stroke()
 c.lineWidth=1.7;c.strokeStyle=ink;c.stroke()
}
// Find the nearest scored junction, then follow the 72 x 70 tile channels.
function tiles(x,y){
 const X=x<0?-36:36,Y=y<0?-35:35,lines=[]
 function branch(a,b,u,v,t){
  const n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/11))
  let prevX=a,prevY=b
  for(let j=1;j<=n;j++){
   const k=j/n,q=j<n?1.6:0
   const A=a+(u-a)*k+q*(Math.random()-.5),B=b+(v-b)*k+q*(Math.random()-.5)
   const endX=j===n?u:A,endY=j===n?v:B
   lines.push({x:prevX,y:prevY,X:endX,Y:endY,t:t+k*.28})
   prevX=endX;prevY=endY
  }
 }
 branch(x,y,X,Y,.02)
 for(const [u,v] of [[-112,Y],[112,Y],[X,-109],[X,109]]){
  branch(X,Y,u,v,.29)
 }
 branch(-X,Y,-X,-Y,.55)
 branch(X,-Y,-X,-Y,.6)
 return lines
}
module.exports={grow,draw,tiles}

},
"game/materialConfig":function(module,exports,require){
// Springs are [stiffness, damping, dent, swell]. Debris is [count, size, aspect, gravity].
module.exports={
 peach:{follow:5, chips:['#e9879b','#ffd1c4','#f7aaba'],shell:[118,18,39,12],core:[36,8.6,65,21],hold:1.7,reach:73,drag:76,rays:9,debris:[48,.68,.86,580],ink:'#9c415b'},
 brick:{follow:3.5,chips:["#653624","#814535","#45221b"],shell:[225,26,14,4],core:[55,14,42,10],hold:1.95,reach:57,drag:48,rays:5,debris:[24,1,.95,930],ink:'#491b22'},
 roll:{follow:6,chips:["#ffc36b","#d38a43","#f8d796"],shell:[88,15,45,9],core:[36,9,54,15],hold:1.43,reach:62,drag:59,rays:13,debris:[73,.58,.31,325],ink:'#ad551b'},
 berry:{follow:4,chips:["#f38692","#cc435c","#ffe7d7"],shell:[92,16,43,14],core:[28,10,68,20],hold:1.58,reach:78,drag:82,rays:8,debris:[42,.61,.72,475],ink:'#bb3652'},
 jelly:{follow:8,film:true,shell:[78,8,48,17],core:[66,6,66,22],hold:1.8,reach:81,drag:87,rays:6,debris:[32,.81,.84,385],ink:'#6254ad'},
 egg:{follow:3,flow:17,film:true,shell:[192,23,21,6],core:[24,9,61,19],hold:1.24,reach:68,drag:74,rays:11,debris:[39,.8,.54,760],ink:'#b07337'}
}

},
"game/mergeEngine":function(module,exports,require){
const cracks=require("game/crackEngine")
const particles=require("game/particleEngine")
const ring=require("game/physics").create()
const {W,body,solve,LINE}=require("game/physicsEngine")
const levels=require("game/mergeConfig")
class Game{
 constructor(emit=()=>{}){
  this.rescue=false;this.used=false;this.score=0;this.count=0;this.high=0;this.danger=0;this.started=false
  this.combo=0;this.lastMerge=-10;this.labels=[]
  this.emit=emit;this.items=[];this.current=0;this.next=0;this.x=W/2
  this.effects=[];this.cool=0;this.time=0;this.over=false
 }
 aim(x){
  const pad=levels[this.current].r+1
  this.x=Math.max(pad,Math.min(W-pad,x))
 }
 drop(){
  if(this.over||this.rescue||this.cool>0)return false
  if(!this.started){this.started=true;this.emit('start',0)}
  this.items.push(body(this.current,this.x,Math.max(38,levels[this.current].r+2)))
  this.emit('drop',this.current)
  this.current=this.next;const roll=Math.random()
  this.next=roll<.035?levels.wild:roll<.085?levels.gold:Math.floor(Math.random()*3)
  this.cool=.48;this.aim(this.x)
  return true
 }
 saveSpace(target){
  if(!this.rescue||this.used)return false
  if(target){
   const i=this.items.indexOf(target)
   if(i<0||target.lock)return false
   this.items.splice(i,1)
   this.scatter(target,target.level)
   this.emit('burst',target.level)
   this.danger=0
  }
  this.rescue=false;this.used=true
  this.emit('saved',0)
  return true
 }
 tick(dt){
  if(this.over||this.rescue)return
  this.time+=dt;this.cool=Math.max(0,this.cool-dt)
  const born=[]
  solve(this.items,dt,(a,b)=>{
   const n=body(levels.result(a.level,b.level),(a.x+b.x)/2,(a.y+b.y)/2)
   n.vx=(a.vx+b.vx)*.35;n.vy=Math.min(0,(a.vy+b.vy)*.24)
   n.lock=.86
   n.fusion={pair:[a.level,b.level],angle:Math.atan2(b.y-a.y,b.x-a.x),lines:cracks.grow(0,0,6),phase:0}
   this.count++;this.high=Math.max(this.high,n.level)
   this.combo=this.time-this.lastMerge<2.15?this.combo+1:1
   this.lastMerge=this.time
   const bonus=a.level===levels.gold||b.level===levels.gold
   const gain=(bonus?2:1)*(5*2**levels.stage(n.level)+(n.level===9?1000:n.level===levels.top?5000:0))*Math.min(8,this.combo)
   this.score+=gain
   this.labels.push({start:this.time,x:n.x,y:n.y,gain,bonus,combo:this.combo,lv:n.level})
   if(this.combo>1)this.emit('combo',n.level)
   if(n.level===levels.top)this.emit('planet',levels.top)
   this.emit('squeeze',a.level);born.push(n);this.emit('merge',n.level)
  })
  for(const b of this.items){
   if(b.dead)continue
   if(b.hit>80)this.emit('tap',b.level)
   b.hit=0
   if(!b.fusion)continue
   const f=b.fusion
   while(f.phase<5&&b.age>=[.09,.24,.28,.36,.50][f.phase]){
    const event=['crack','burst','scatter','melt','pop'][f.phase++]
    this.emit(event,f.pair[0])
    if(event==='burst')this.scatter(b)
   }
   if(!b.lock)delete b.fusion
  }
  this.labels=this.labels.filter(l=>this.time-l.start<(l.lv===levels.top?2.6:1.18))
  this.effects=this.effects.filter(e=>this.time-e.start<1.2)
  if(born.length)this.items=this.items.filter(b=>!b.dead).concat(born)
  const full=this.items.some(b=>b.age>.85&&!b.lock&&b.y-b.r<LINE&&Math.abs(b.vy)<90)
  this.danger=full?this.danger+dt:0
  if(!this.used&&this.danger>=.85){this.rescue=true;this.emit('rescue',0)}
  if(this.danger>=2.5){this.over=true;this.emit('over',0)}
 }
 scatter(b,source=b.fusion?b.fusion.pair[0]:b.level){
  const big=b.level===levels.top
  const left=108-this.effects.reduce((n,e)=>n+e.bits.length,0)
  if(left<=0)return
  const bits=particles.burst(ring,[Math.min(left,big?62:18),b.r/175,[3,4].includes(source)?.32:.8,420])
  for(const p of bits){
   p.x*=b.r/210;p.y*=b.r/210
   p.vx*=big?.84:.46;p.vy=p.vy*.53-55
   p.color=big?['#fc91ac','#85dccf','#ffdc65','#bda5ff'][Math.floor(Math.random()*4)]:Math.random()<.4?levels[source].core:levels[source].color
  }
  this.effects.push({x:b.x,y:b.y,bits,start:this.time})
 }
}
module.exports=Game

},
"game/outline":function(module,exports,require){
// Equal arc-length samples keep spring spacing independent of curve parameters.
function sample(shape,n=128){
 const path=[],lengths=[0],points=[]
 for(let i=0;i<=n*4;i++){
  const a=i*Math.PI/(2*n),p=shape(Math.sin(a),Math.cos(a))
  path.push(p)
  if(i)lengths.push(lengths[i-1]+Math.hypot(p[0]-path[i-1][0],p[1]-path[i-1][1]))
 }
 let j=1
 for(let i=0;i<n;i++){
  const d=i*lengths[n*4]/n
  while(lengths[j]<d)j++
  const a=path[j-1],b=path[j],t=(d-lengths[j-1])/(lengths[j]-lengths[j-1])
  points.push({x:a[0]+t*(b[0]-a[0]),y:a[1]+t*(b[1]-a[1]),u:0,v:0,du:0,dv:0})
 }
 return points
}
// Midpoint quadratic B-spline stays inside the local convex hull.
function trace(c,nodes){
 let p=nodes[nodes.length-1],x=p.x+p.u,y=p.y+p.v
 c.beginPath()
 for(let i=0;i<=nodes.length;i++){
  const q=nodes[i%nodes.length],X=q.x+q.u,Y=q.y+q.v
  if(i)c.quadraticCurveTo(x,y,(x+X)/2,(y+Y)/2)
  else c.moveTo((x+X)/2,(y+Y)/2)
  x=X;y=Y
 }
 c.closePath()
}
function smooth(c){
 c.imageSmoothingEnabled=true
 if('imageSmoothingQuality' in c)c.imageSmoothingQuality='high'
}
function shadow(c,x,y,w,h,opacity){
 c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha=opacity
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,'#67373180');g.addColorStop(.55,'#82443639');g.addColorStop(1,'#97532b00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
module.exports={sample,trace,smooth,shadow}

},
"game/particleEngine":function(module,exports,require){
function burst(nodes,[count,size,aspect,gravity],contact){
 return Array.from({length:count},(_,i)=>{
  const n=nodes[Math.floor(i*128/count)],r=.28+Math.random()*.7
  const edgeX=n.x+n.u,edgeY=n.y+n.v
  // Keep flakes close to the source surface, including the crescent tips.
  const weight=contact ? .54+.46*r:r
  const x=edgeX*weight+(contact?contact.x*(1-weight):0)
  const y=edgeY*weight+(contact?contact.y*(1-weight):0)
  return {x,y,gravity,vx:x*3+120*Math.random()-60,vy:y*3-150,a:0,w:Math.random()*18-9,
   color:['#ffa089','#ffe1ad','#ff746f'][i%3],
   points:Array.from({length:5},(_,j)=>{
    const s=(5+Math.random()*19)*size
    return [s*Math.cos(j*1.257),aspect*s*Math.sin(j*1.257)]
   })}
 })
}
function draw(c,pieces,dt,time){
 for(const p of pieces){
  p.vy+=p.gravity*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.w*dt
  c.save();c.translate(p.x,p.y);c.rotate(p.a)
  c.globalAlpha=Math.min(1,Math.max(0,(1.2-time)*2))
  c.beginPath();p.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.closePath();c.fillStyle=p.color;c.fill();c.strokeStyle='#fff6ce';c.lineWidth=1.1;c.stroke();c.restore()
 }
}
module.exports={burst,draw}

},
"game/physics":function(module,exports,require){
const {sample}=require("game/outline")
function peach(s,c){
 const notch=23*Math.exp(-Math.pow((s-.034)/.237,2))*Math.max(0,c)
 return [119*s*(1+.165*c),-113*c+notch+4*Math.pow(Math.max(0,-c),10)]
}
function create(shape=peach){return sample(shape)}
function step(nodes,f,soft,dt,m){
 const [k,damping,dent,swell]=soft?m.core:m.shell
 const drag=Math.max(damping,Math.sqrt(k)*(f?1.24:1.46))
 for(const n of nodes){
  let u=0,v=0
  if(f){
   const d=Math.hypot(n.x-f.x,n.y-f.y)
   const near=Math.exp(-d*d/(m.reach*m.reach+800))
   const push=(f.pressure||1)*(swell*Math.exp(-Math.pow((d-105)/67,2))-dent*near)
   u=n.x/120*push*.84+f.dx*(.25+.52*near)
   v=n.y/120*push*.84+f.dy*(.25+.52*near)
  }
  if(soft&&m.flow){v+=m.flow*(1+n.y/120)*(f?f.pressure:0)}
  n.du+=((u-n.u)*k-drag*n.du)*dt
  n.dv+=((v-n.v)*k-drag*n.dv)*dt
  n.u+=n.du*dt
  n.v+=n.dv*dt
  if(!f&&Math.abs(n.u)+Math.abs(n.v)+Math.abs(n.du)+Math.abs(n.dv)<.035)n.u=n.v=n.du=n.dv=0
 }
}
function hit(nodes,x,y){
 let inside=false
 for(let i=0,j=nodes.length-1;i<nodes.length;j=i++){
  const a=nodes[i],b=nodes[j],ay=a.y+a.v,by=b.y+b.v
  if((ay>y)!==(by>y)&&x<a.x+a.u+(b.x+b.u-a.x-a.u)*(y-ay)/(by-ay))inside=!inside
 }
 return inside
}
module.exports={create,step,hit}

},
"game/physicsEngine":function(module,exports,require){
const levels=require("game/mergeConfig")
const W=340,H=486,LINE=88
const floor={},left={},right={}
let sequence=0
function body(level,x,y){
 const r=levels[level].r
 return {level,x,y,r,vx:0,vy:0,age:0,lock:0,angle:0,dent:0,rate:0,normal:0,
  id:++sequence,inv:1/(r*r*(levels.rank(level)===1?1.55:1)),contacts:new Map(),quiet:0}
}
function impact(b,x,y,speed){
 if(speed<45||speed<(b.hit||0))return
 b.hit=speed;b.normal=Math.atan2(y,x)
 b.rate=Math.min(5,speed/130)*(1+levels[b.level].bounce)
}
function apply(k,j){
 const {a,b,x,y}=k
 a.vx-=x*j*a.inv;a.vy-=y*j*a.inv
 if(b){b.vx+=x*j*b.inv;b.vy+=y*j*b.inv}
}
function approach(a,b,x,y){
 return (a.vx-(b?b.vx:0))*x+(a.vy-(b?b.vy:0))*y
}
// Carry support impulses across frames. Only a fresh approach can bounce or make sound.
function contact(rows,a,b,key,x,y){
 const prev=a.contacts.get(key),speed=approach(a,b,x,y)
 const fresh=!prev||prev.missing>3
 const e=Math.min(levels[a.level].bounce,levels[b?b.level:a.level].bounce)
 if(fresh&&speed>45){
  impact(a,x,y,speed)
  if(b)impact(b,-x,-y,speed)
 }
 const k={a,b,x,y,missing:0,mass:1/(a.inv+(b?b.inv:0)),
  bounce:fresh&&speed>35?speed*e:0,j:prev&&!prev.missing&&!prev.bounce?prev.j*.94:0}
 a.next.set(key,k);rows.push(k)
}
function solve(list,dt,merge){
 if(!list.length)return
 const sleeping=list.every(a=>a.quiet>=.45&&!a.lock&&a.support===list.length)
 for(const b of list){
  b.age+=dt;b.lock=Math.max(0,b.lock-dt)
  const mat=levels[b.level]
  b.rate-=(mat.damping*b.rate+(100+mat.bounce*180)*b.dent)*dt
  b.dent+=b.rate*dt
  if(sleeping)continue
  if(b.support!==list.length)b.quiet=0
  b.ox=b.x;b.oy=b.y;b.next=new Map()
  // Integrate the resolved velocity before adding gravity for the next contact solve.
  // A supported stack must not be pushed into its neighbours on every step.
  b.vx*=mat.damping>=13?.985:.997
  b.x+=b.vx*dt;b.y+=b.vy*dt
  b.vy+=880*dt
 }
 if(sleeping)return
 const rows=[],skin=.16
 // Stable ID order prevents contact normals from flipping when left edges cross.
 const ordered=list.slice().sort((a,b)=>(a.x-a.r)-(b.x-b.r))
 for(let i=0;i<ordered.length;i++){
  const first=ordered[i]
  if(first.dead)continue
  for(let j=i+1;j<ordered.length;j++){
   const other=ordered[j]
   if(other.x-other.r>first.x+first.r+skin)break
   if(other.dead)continue
   const a=first.id<other.id?first:other,b=a===first?other:first
   const x=b.x-a.x,y=b.y-a.y,r=a.r+b.r
   if(x*x+y*y>(r+skin)**2)continue
   if(!a.lock&&!b.lock&&levels.result(a.level,b.level)>=0){
    a.dead=b.dead=true;merge(a,b);break
   }
   const d=Math.hypot(x,y)
   contact(rows,a,b,b,d?x/d:1,d?y/d:0)
  }
 }
 for(const b of list){
  if(b.dead)continue
  if(b.y+b.r>=H-skin){contact(rows,b,null,floor,0,1);b.vx*=.78}
  if(b.x<=b.r+skin)contact(rows,b,null,left,-1,0)
  if(b.x+b.r>=W-skin)contact(rows,b,null,right,1,0)
 }
 const active=rows.filter(k=>!k.a.dead&&!(k.b&&k.b.dead))
 for(const k of active)if(k.j)apply(k,k.j)
 for(let pass=0;pass<12;pass++){
  for(const k of active){
   const {a,b,x,y}=k
   const j=Math.max(0,k.j+(approach(a,b,x,y)+k.bounce)*k.mass)
   apply(k,j-k.j);k.j=j
   if(pass<7&&b){
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)
    const gap=a.r+b.r-d
    if(gap>0){
     const shift=gap*k.mass
     a.x-=x*shift*a.inv;a.y-=y*shift*a.inv
     b.x+=x*shift*b.inv;b.y+=y*shift*b.inv
    }
   }
  }
  if(pass<7)for(const b of list){
   b.x=Math.min(W-b.r,Math.max(b.r,b.x));b.y=Math.min(H-b.r,b.y)
  }
 }
 for(const b of list){
  for(const [key,k] of b.contacts)if(!b.next.has(key)&&!key.dead&&k.missing<4){
   k.missing++;k.j=0;b.next.set(key,k)
  }
  b.contacts=b.next;b.next=null
  const dx=b.x-b.ox,dy=b.y-b.oy
  if(Math.abs(dx)>.015)b.angle+=dx/b.r*.42
  // Allow tiny corrective impulses but never park a rolling or falling piece.
  if(!b.quiet){b.anchorX=b.x;b.anchorY=b.y}
  const local=Math.abs(b.x-b.anchorX)+Math.abs(b.y-b.anchorY)<.65
  b.quiet=!b.lock&&local&&Math.abs(dx)+Math.abs(dy)<.16&&Math.abs(b.vx)+Math.abs(b.vy)<16?b.quiet+dt:0
  b.support=list.length
  if(b.quiet>=.45)b.vx=b.vy=0
 }
}
module.exports={W,H,LINE,body,solve}

},
"game/squishyRenderer":function(module,exports,require){
const {point,surface}=require("game/bakery")
const levels=require("game/mergeConfig")
const cracks=require("game/crackEngine")
const particles=require("game/particleEngine")
const {W,H,LINE}=require("game/physicsEngine")
const pi=Math.PI
function oval(c,x,y,w,h,color,a=0){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w,h)
 c.beginPath();c.arc(0,0,1,0,pi*2);c.fillStyle=color;c.fill();c.restore()
}
function stroke(c,color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function star(c,x,y,r,color){
 c.beginPath()
 for(let i=0;i<10;i++){
  const a=i*pi/5-pi/2,k=i%2?.46*r:r
  c.lineTo(x+k*Math.cos(a),y+k*Math.sin(a))
 }
 c.closePath();c.fillStyle=color;c.fill()
}
const {sample,trace,shadow,smooth}=require("game/outline")
// Rest contours are shared. Each draw overwrites displacement, never the rest coordinates.
const shapes=levels.map(m=>sample((x,y)=>point(m.id,Math.atan2(y,x)).map(t=>100*t),64))
function toy(c,l,x,y,r,angle=0,dent=0,normal=0,lines=null,progress=0,contacts=null){
 if(r<=0)return
 const nodes=shapes[l],ca=Math.cos(angle),sa=Math.sin(angle)
 const dx=Math.cos(normal-angle),dy=Math.sin(normal-angle)
 const squeeze=Math.max(-.043,Math.min(.195,dent))
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r/100,r/100)
 for(const n of nodes){
  const dot=Math.min(1,Math.max(0,(n.x*dx+n.y*dy)*.01))
  const pull=dot*dot*dot*dot
  const q=1+squeeze*(.24-1.16*pull*pull)
  let u=n.x*q,v=n.y*q
  if(contacts){
   let X=u*ca-v*sa,Y=u*sa+v*ca
   // Ease into each shared tangent plane without a sharp clipped edge.
   for(const plane of contacts){
    const d=X*plane.x+Y*plane.y-plane.limit
    if(d<=-9)continue
    const excess=d>=9?d:(d+9)*(d+9)/36
    X-=excess*plane.x;Y-=excess*plane.y
   }
   u=X*ca+Y*sa;v=Y*ca-X*sa
  }
  n.u=u-n.x;n.v=v-n.y
 }
 trace(c,nodes);c.clip()
 surface(c,l,angle)
 if(lines)cracks.draw(c,lines,progress,'#733549')
 c.restore()
}
// Physics sorts by left edge. A new fusion may have just been appended.
function contacts(items){
 const ordered=items.slice().sort((a,b)=>a.x-a.r-b.x+b.r)
 for(const b of ordered){
  b.planes=[]
  if(b.x<1.2*b.r)b.planes.push({x:-1,y:0,limit:b.x*100/b.r})
  if(W-b.x<1.2*b.r)b.planes.push({x:1,y:0,limit:(W-b.x)*100/b.r})
  if(H-b.y<1.2*b.r)b.planes.push({x:0,y:1,limit:(H-b.y)*100/b.r})
 }
 for(let i=0;i<ordered.length;i++){
  const a=ordered[i]
  for(let j=i+1;j<ordered.length;j++){
   const b=ordered[j],x=b.x-a.x,y=b.y-a.y,sum=a.r+b.r
   if(x-sum>32)break
   if(Math.abs(y)>sum*1.22)continue
   const d=Math.hypot(x,y)
   if(!d||d>1.22*sum)continue
   const limit=d*100/sum
   a.planes.push({x:x/d,y:y/d,limit})
   b.planes.push({x:-x/d,y:-y/d,limit})
  }
 }
}
function drawBody(c,b){
 const {x,y,r,level:l,age:t,fusion:f}=b
 if(!f)return toy(c,l,x,y,r,b.angle,b.dent+.005*Math.sin(3*t+l)*Math.exp(-t*.42),b.normal,null,0,b.planes)
 
 c.save();c.translate(x,y)
 if(t<.5){
  c.save();c.rotate(f.angle)
  for(const sign of [-1,1]){
   const source=f.pair[sign<0?0:1],old=levels[source]
   const p=Math.min(1,t/.24)
   if(t<.24){
    c.save();c.translate(sign*old.r*(1-.52*p),0);c.scale(1-.42*p,1+.22*p)
    toy(c,source,0,0,old.r,-f.angle,.19*p,sign===1?pi:0,f.lines,(t-.04)*5.5)
    c.restore()
   }else{
    const k=(t-.24)/.26
    const gel=c.createRadialGradient(-old.r*.25,-old.r*.37,0,0,0,old.r*1.45)
    gel.addColorStop(0,'#fffdf5');gel.addColorStop(.62,old.core);gel.addColorStop(1,old.color)
    oval(c,sign*old.r*.55*(1-k),0,old.r*(.64+.47*k),old.r*(1.17-.29*k),gel)
    oval(c,sign*old.r*.5,-old.r*.46,old.r*.23,old.r*.12,'#ffffffbb')
   }
  }
  c.restore()

 }
 if(t>.42){
  const p=Math.min(1,(t-.42)/.17),u=Math.max(0,t-.55)
  const s=.185*Math.cos(u*29)*Math.exp(-u*levels[l].damping*.72)
  toy(c,l,0,0,r*Math.sqrt(p),0,s,pi/2,null,0,b.planes)
 }
 c.restore()
}
function draw(c,g,dt){
 c.clearRect(0,0,W,H)
 // Clear the native layer before the WXML result card covers the playfield.
 if(g.over)return
 c.save();c.setLineDash([5,5]);strokeLine(c,0,LINE,W,LINE,g.danger?'#e34a54':'#df9987');c.restore()
 c.fillStyle='#a35f50';c.font='10px sans-serif';c.fillText('满线',9,LINE-6)
 smooth(c)
 contacts(g.items)
 for(const b of g.items){
  const gap=H-b.y-b.r
  if(gap<b.r*.65)shadow(c,b.x,H-2,b.r*1.14,b.r*.22,.66*(1-Math.max(0,gap)/(b.r*.65)))
  shadow(c,b.x+b.r*.09,b.y+b.r*.51,b.r*1.06,b.r*.64,.37)
 }
 for(const b of g.items)drawBody(c,b)
 for(const e of g.effects){
  c.save();c.translate(e.x,e.y);particles.draw(c,e.bits,dt,g.time-e.start);c.restore()
 }
 messages(c,g)
 if(g.rescue){
  c.save();c.fillStyle='#523328';c.font='bold 15px sans-serif';c.textAlign='center'
  c.fillText('满线救援 · 长按一个点心捏碎它',170,40)
  if(g.target){
   const b=g.target
   c.beginPath();c.arc(b.x,b.y,b.r+3,-pi/2,2*pi*g.hold-pi/2)
   stroke(c,'#f24a72',4)
  }
  c.restore()
 }else if(!g.over&&!g.cool){
  c.save();c.setLineDash([2,6]);strokeLine(c,g.x,42,g.x,H,'#97555255');c.restore()
  toy(c,g.current,g.x,Math.max(38,levels[g.current].r+2),levels[g.current].r)
 }
}
function strokeLine(c,x,y,X,Y,color){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);stroke(c,color,1.3)
}
module.exports={draw,toy}

function messages(c,g){
 c.save();c.textAlign='center'
 for(const l of g.labels){
  const t=g.time-l.start
  const x=Math.min(W-67,Math.max(67,l.x)),y=Math.max(110,l.y-25-40*t)
  c.globalAlpha=Math.max(0,Math.min(1,(1.18-t)*3))
  c.font='bold 15px sans-serif';c.fillStyle='#82385d'
  c.fillText((l.combo>1?'Combo ×'+l.combo+'  ':'')+(l.bonus?'黄金 ×2 ':'')+'+'+l.gain,x,y)
  if(l.lv===levels.top){
   c.globalAlpha=Math.min(1,(2.6-t)*2)
   c.font='bold 19px sans-serif';c.fillText('✦ '+levels[l.lv].name+' ✦',170,142)
   for(let i=0;i<26;i++)star(c,170+Math.sin(i*7+t)*143,((i*75+t*115)%H),5+Math.sin(t*8+i)*3,i%2?'#ffc53c':'#fa81ad')
  }
 }
 if(g.danger&&!g.rescue){
  c.globalAlpha=1;c.fillStyle='#ad344b';c.font='bold 13px sans-serif'
  c.fillText('快满啦 · '+Math.max(0.1,2.5-g.danger).toFixed(1)+' 秒',170,LINE-5)
 }
 c.restore()
}

},
"game/surprises":function(module,exports,require){
// Per-capsule materials use the same ring solver as free play.
const rows={
 yam:['brick',['#e59880','#ad4857','#822f48','#531e37'],[145,19,24,9],[19,8,71,23],1.52,78,59,[23,.92,.38,465],'撕开薯皮 · 揉松金黄薯泥',.81],
 tea:['berry',['#e4efad','#aec573','#87a85e','#597139'],[64,12,52,16],[21,8,65,25],1.8,88,102,[14,.55,.7,225],'拉开糯皮 · 按压红豆馅',.88],
 comb:['brick',['#fff0a7','#ffce55','#e28826','#b15b1a'],[246,25,19,6],[61,11,48,13],1.05,49,42,[43,.63,.92,684],'挤压蜂巢 · 小孔逐个塌陷',1.24],
 puff:['peach',['#fffefa','#ffd9e7','#ecaaca','#ce8bb1'],[43,10,61,22],[16,7,74,26],1.65,99,87,[12,.45,.7,130],'揉揉棉絮 · 松手慢慢蓬起',.78],
 cookie:['roll',['#ffdf9c','#e6a45b','#c2793d','#97532b'],[196,22,22,6],[40,12,51,17],1.22,61,55,[56,.55,.76,875],'饼干碎屑 · 压扁香草夹心',1.09],
 snow:['jelly',['#ffffff','#e8f7ff','#c3dbe9','#98b5cf'],[90,13,43,13],[72,7,54,17],1.38,72,72,[64,.31,.59,184],'椰蓉飘雪 · 蓝莓心弹一弹',1.18]
}
const shapes={
 yam:(s,c)=>[135*s,-85*c+21*s+8*s*s],
 tea:(s,c)=>[119*s*(1-.13*c),-94*c+9*Math.pow(Math.max(0,-c),5)],
 comb:(s,c)=>{const r=108+5*Math.cos(6*Math.atan2(s,c));return [s*r,-c*r]},
 puff:(s,c)=>{const r=1/Math.pow(s**4+c**4,.25);return [103*s*r+6*c,-105*c*r]},
 cookie:(s,c)=>[115*s,-110*c],
 snow:(s,c)=>[111*s,-110*c]
}
const catalog={}
for(const id of Object.keys(rows)){
 const [audio,colors,shell,core,hold,reach,drag,debris,hint,pitch]=rows[id]
 catalog[id]={audio,pitch,hint,profile:{colors,shape:shapes[id]},
  mat:{shell,core,hold,reach,drag,debris,follow:core[0]/10+2,rays:id==='yam'?3:id==='cookie'?10:6,
   chips:id==='snow'?['#fff','#eaf9ff','#d5e8fc']:[colors[2],colors[1],colors[3]],ink:colors[3],film:id==='tea'||id==='puff'}}
}
module.exports=Object.assign(catalog,require("game/pouches"),require("game/secrets"))

},
"game/wax":function(module,exports,require){
// Local, pre-lit height maps. Each Canvas owns its native image handles.
const files={peach:'assets/images/peach.jpg',roll:'assets/images/roll.jpg',berry:'assets/images/berry.jpg',brick:'assets/images/brick.jpg',egg:'assets/images/egg.jpg',jelly:'assets/images/jelly.jpg'}
function load(canvas,key,ready){
 const image=wx.createImage()
 image.onload=()=>ready(image)
 image.onerror=()=>console.warn('材质未载入',key)
 image.src=files[key]
}
function wash(c,x,y,r,stops){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v))
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function relief(c,x,y,r,power){
 c.save();c.globalAlpha=power
 wash(c,x-4,y-6,r,['#5921277a','#50203067','#65233526','#fff9e900'])
 wash(c,x+5,y+8,r,['#ffedda00','#fff0bf0a','#fffbdd65','#fff9e900'])
 c.restore()
}
function shell(c,img,b){
 if(!img)return
 c.save()
 if(b.kind==='jelly')c.globalAlpha=.76
 if(b.depth<.01)c.drawImage(img,-144,-144,288,288)
 else{
  // Displace contiguous scan lines around the actual contact, leaving the rim pinned.
  const offset=b.flowX*.32
  const ax=b.px,ay=b.py
  const lift=b.depth*(b.mat.shell[2]*.16)
  const shift=y=>Math.exp(-((y-ay)*(y-ay))/3200)
  for(let y=-144;y<144;y+=4){
   const q=shift(y),v=y+lift*q
   const stretch=q*lift*.013
   const x=offset*q-ax*stretch
   c.drawImage(img,0,(144+y)*2,img.width,8,x-144*(1+stretch),v,288*(1+stretch),4+lift*(shift(y+4)-q)+.4)
  }
 }
 c.restore()
}
module.exports={load,wash,relief,shell}

},
"lab/board":function(module,exports,require){
const art=require("lab/render")
function mount(page){
 {const info=page.layers.material
  if(!info||!info.width||page.closed)return
  const node=page.node=info.node
  const ratio=Math.min(3,wx.getWindowInfo().pixelRatio)
  node.width=Math.round(info.width*ratio);node.height=Math.round(info.height*ratio)
  const ctx=page.ctx=node.getContext('2d')
  ctx.translate(node.width/2,node.height/2)
  ctx.scale(node.width/360,node.height/260)
  page.rect=info
  if(page.v)art.draw(ctx,page.v)
 }
}
function show(page,s){
 page.v=art.scene(s)
 if(page.ctx)art.draw(page.ctx,page.v)
}
module.exports={mount,show}

function position(page,t){
 const rect=page.rect
 const x=Number.isFinite(t.x)?t.x:t.clientX-rect.left
 const y=Number.isFinite(t.y)?t.y:t.clientY-rect.top
 return {id:t.identifier,x:(x/rect.width-.5)*360,y:(y/rect.height-.5)*260}
}
function pause(page){
 if(page.frame!=null)page.node.cancelAnimationFrame(page.frame)
 page.frame=null;page.last=null
}
function animate(page,step){
 if(!page.node||page.frame!=null||page.hidden||page.closed)return
 let last=Date.now()
 const frame=()=>{
  page.frame=null
  if(page.hidden||page.closed)return
  const now=Date.now(),dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now
  const more=step(dt)
  art.draw(page.ctx,page.v)
  if(more)page.frame=page.node.requestAnimationFrame(frame)
 }
 page.frame=page.node.requestAnimationFrame(frame)
}
Object.assign(module.exports,{position,pause,animate})

},
"lab/diy":function(module,exports,require){
const nav=require("nav")
const model=require("lab/model")
const {mix}=require("lab/mixer")
module.exports=({
 ...mix,
 data:{bases:model.bases,base:model.bases[0],color:['blue'],ingredients:[]},
 onLoad(){this.preview()},
 preview(){
  const d=this.data
  const mark=(arr,ids)=>arr.map(item=>({...item,on:ids.includes(item.id)}))
  this.setData({palette:mark(model.palette,d.color),extras:mark(model.extras,d.ingredients)})
  this.resetMix(model.make(d.base.id,d.color,d.ingredients))
 },
 choose(e){
  const base=model.byBase(e.currentTarget.dataset.id)
  this.setData({base,color:[{clear:'blue',cloud:'pink',butter:'yellow',foam:'green'}[base.id]]})
  this.preview()
 },
 toggle(e){
  const {key,id}=e.currentTarget.dataset
  const ids=this.data[key].slice(),i=ids.indexOf(id)
  if(i>=0){
   if(key==='color'&&ids.length===1)return
   ids.splice(i,1)
  }else{
   if(key==='ingredients'&&ids.length>=3)return wx.showToast({title:'最多添加三种配料',icon:'none'})
   ids.push(id)
  }
  this.setData({[key]:ids});this.preview()
 },
 another(){this.preview()}
})

},
"lab/fusion":function(module,exports,require){
const nav=require("nav")
const model=require("lab/model")
const {mix}=require("lab/mixer")
const {blend,fuse}=require("lab/genetics")
module.exports=({
 ...mix,
 data:{items:[],selected:[],ready:false},
 onLoad(options){this.initial=options.id},
 onShow(){
  const items=model.all().map(s=>({id:s.id,name:s.name,shade:require("lab/pigment").shade(s),recipe:model.describe(s)}))
  if(this.initial&&items.some(i=>i.id===this.initial))this.setData({selected:[this.initial]})
  this.initial=null
  this.setData({items});this.mark()
  mix.onShow.call(this)
 },
 mark(){
  const {items,selected}=this.data
  this.setData({items:items.map(s=>({...s,slot:selected.indexOf(s.id)+1}))})
 },
 pick(e){
  if(this.data.ready)return
  const id=e.currentTarget.dataset.id,ids=this.data.selected.slice()
  if(ids.includes(id))ids.splice(ids.indexOf(id),1)
  else if(ids.length===2)return wx.showToast({title:'先点选中项取消',icon:'none'})
  else ids.push(id)
  this.setData({selected:ids});this.mark()
  if(ids.length===2){
   nav.pageScrollTo({scrollTop:0,duration:160})
   this.parents=ids.map(model.get)
   this.resetMix(blend(...this.parents))
   this.v.parents=this.parents
   this.v.sources=this.parents.map(require("lab/pigment").shade)
   this.result=fuse(...this.parents)
   this.result.appearanceConfig.seed=this.v.s.appearanceConfig.seed
   this.v.target=this.result.appearanceConfig.shade
   nav.nextTick(()=>require("lab/board").mount(this))
  }else this.another(false)
 },
 finish(){return this.result},
 another(clear=true){
  require("lab/board").pause(this)
  this.v=null;this.auto=0;this.output=null
  if(this.ctx)this.ctx.clearRect(-190,-160,380,320)
  this.setData({ready:false,saved:false,percent:0,selected:clear?[]:this.data.selected})
  this.onShow()
 }
})

},
"lab/gel":function(module,exports,require){
const {hypot,sin,cos,PI,min,max}=Math
const tau=2*PI
function pop(v,t){
 const air=v.air||[]
 for(let i=air.length-1;i>=0;i--){
  const b=air[i]
  if(b.r<5||hypot(t.x-b.x,t.y-b.y)>b.r+4)continue
  air.splice(i,1)
  v.rings.push({x:b.x,y:b.y,r:b.r,life:1,popped:true})
  return true
 }
 return false
}
function grow(v,f,dt){
 if(v.hands.length!==1||f.puncture||f.path>14)return
 f.age=(f.age||0)+dt
 if(f.age<.32)return
 if(!f.dome){
  const air=v.air||(v.air=[])
  if(air.length>=9)air.shift()
  const r={clear:56,cloud:32,butter:38,foam:27}[v.s.baseType]
  f.dome={x:f.x,y:f.y,r:1,max:min(r,174-Math.abs(f.x),124-Math.abs(f.y))}
  air.push(f.dome)
  v.inflated=true
 }
 const b=f.dome
 b.r+=(b.max-b.r)*(1-Math.exp(-dt*2.6))
}
function transport(v,f,dx,dy){
 for(const b of v.air||[]){
  const w=.78*Math.exp(-((f.x-b.x)**2+(f.y-b.y)**2)/2600)
  const clamp=(x,m)=>max(-m,min(m,x))
  b.x=clamp(b.x+dx*w,175-b.r);b.y=clamp(b.y+dy*w,125-b.r)
 }
}
function ribbon(c,v,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,L=hypot(dx,dy)
 if(L<27)return
 const kind=v.s.baseType,p=v.s.physicsConfig
 const w=(13+16*p.viscosity)*min(1,80/L)
 const sag=min(L*.29,26)*(1-.55*p.stretchability)
 c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(dy,dx))
 c.globalAlpha=min(1,(L-27)/29)
 const bend=sag*dx/L
 const grad=c.createLinearGradient(0,-w,0,w+bend)
 grad.addColorStop(0,'#ffffffcc');grad.addColorStop(.38,v.target);grad.addColorStop(.83,v.target+'cc');grad.addColorStop(1,'#70386266')
 c.beginPath();c.moveTo(0,-w)
 c.bezierCurveTo(.22*L,bend,.78*L,bend,L,-w)
 c.lineTo(L,w);c.bezierCurveTo(.77*L,bend,.23*L,bend,0,w)
 c.closePath();c.fillStyle=grad;c.fill()
 c.lineCap='round'
 const count={clear:15,cloud:10,butter:6,foam:7}[kind]
 for(let i=0;i<count;i++){
  const y=w*(i/(count-1)*2-1)*1.28
  const arc=bend+y*(.25+.14*cos(i))+sin(i*17)*2
  c.beginPath();c.moveTo(0,y)
  c.bezierCurveTo(L*.26,arc,L*.7,arc+sin(i*7)*2,L,y*.82)
  c.strokeStyle=i%3?'#ffffff98':'#69357244'
  c.lineWidth=(kind==='butter'?3.4:kind==='cloud'?2:.95)*min(1,115/L)
  c.stroke()
  if(kind==='foam'){
   c.beginPath();c.arc(L*(.2+i*.09),arc,2.8,0,tau)
   c.fillStyle=i%2?'#ffbad6':'#fff7cd';c.fill()
  }
 }
 c.restore()
}
function draw(c,v,ellipse){
 const hands=v.hands
 if(!hands)return
 if(hands.length===2)ribbon(c,v,hands[0],hands[1])
 else if(hands.length){
  const f=hands[0]
  ribbon(c,v,{x:f.ox,y:f.oy},f)
 }
 for(const b of v.air||[]){
  const {x,y,r}=b
  const g=c.createRadialGradient(x-.32*r,y-.4*r,0,x,y,r)
  g.addColorStop(0,'#ffffffbd');g.addColorStop(.42,v.target+'66')
  g.addColorStop(.78,v.target+'93');g.addColorStop(.94,'#6c4c8561');g.addColorStop(1,'#ffffffdb')
  ellipse(c,x,y,r,r,g)
  c.save();c.translate(x,y)
  for(let j=-5;j<=5;j++){
   const u=j*r*.14,w=Math.sqrt(.87*r*r-u*u)
   c.beginPath();c.moveTo(-w,u);c.quadraticCurveTo(0,u*1.5,w,u)
   c.strokeStyle='#ffffff48';c.lineWidth=.75;c.stroke()
  }
  c.beginPath();c.arc(0,0,r*.8,3.56,4.5);c.lineCap='round'
  c.lineWidth=max(1,r*.083);c.strokeStyle='#ffffffed';c.stroke()
  ellipse(c,.43*r,.58*r,.21*r,.055*r,'#ffffffc9',-.65)
  c.restore()
 }
 for(const b of v.rings)if(b.r){
  c.save();c.globalAlpha=b.life
  for(let j=0;j<12;j++){
   const a=tau*j/12,d=b.r*(1.5-.65*b.life)+sin(j*9)*4
   ellipse(c,b.x+d*cos(a),b.y+d*sin(a),3*b.life,1.5,'#ffffff',a)
  }
  c.restore()
 }
}
module.exports={pop,grow,transport,draw}

},
"lab/genetics":function(module,exports,require){
const pigment=require("lab/pigment")
const {make,genes,adjust,describe}=require("lab/model")
const {select}=require("lab/recipes")
function blend(a,b){
 if(!a||!b||a.id===b.id)throw Error('请选择两只不同的作品')
 const union=key=>Array.from(new Set(a[key].concat(b[key])))
 const s=make(a.baseType,union('color'),union('ingredients'))
 s.parentIds=[a.id,b.id]
 s.recipeHistory=[a,b].map(p=>({id:p.id,at:p.createdAt,name:p.name,recipe:describe(p),method:p.mutationType}))
 for(const g of genes)s.physicsConfig[g]=.5*(a.physicsConfig[g]+b.physicsConfig[g])
 s.appearanceConfig.colors=[...new Set(a.appearanceConfig.colors.concat(b.appearanceConfig.colors))].slice(0,10)
 s.appearanceConfig.shade=pigment.blend([pigment.shade(a),pigment.shade(b)])
 s.appearanceConfig.finish='blend'
 return s
}
function fuse(a,b,random=Math.random){
 const s=blend(a,b),m=select(a,b,random)
 s.name=m.name;s.species=m.id;s.rarity=m.rarity
 s.mutationType=m.needs?'固定配方':'随机变异'
 const look=s.appearanceConfig
 look.shade=pigment.tint(look.shade,m.tint,.32)
 look.inherited=[...new Set([a,b].flatMap(parent=>(parent.appearanceConfig.inherited||[]).concat(parent.appearanceConfig.bonus||[])))]
 look.finish=m.id;look.colors=[m.tint,...look.colors.filter(c=>c!==m.tint)].slice(0,10)
 look.bonus=m.extra
 adjust(s.physicsConfig,m.gene,m.needs?.19:.29)
 if(!m.needs){
  adjust(s.physicsConfig,'recoverySpeed',(random()-.5)*.22)
  if(m.id==='comet')adjust(s.physicsConfig,'glossiness',.32)
 }
 return s
}
module.exports={blend,fuse}

},
"lab/inclusions":function(module,exports,require){
const {sin,cos,PI}=Math
function decorate(c,v,ellipse,pearl){
 const ids=Array.from(new Set(v.s.ingredients.concat(v.s.appearanceConfig.bonus||[],v.s.appearanceConfig.inherited||[])))
 for(let j=0;j<ids.length;j++){
  const id=ids[j]
  for(let i=0;i<(id==='dust'?42:id==='powder'?24:10);i++){
   const d=v.dots[(j*57+i*11+29)%230]
   const x=d.x+d.u,y=d.y+d.v
   c.save();c.translate(x,y);c.rotate(d.a+v.turn*.24)
   if(id==='citrus'||id==='melon'){
    const fruit=id==='melon'
    c.beginPath();c.arc(0,0,8,0,fruit?PI:PI*2);c.closePath()
    c.fillStyle=fruit?'#ff8794':'#ffdf65';c.fill()
    c.lineWidth=2;c.strokeStyle=fruit?'#50b78a':'#fffbce';c.stroke()
    if(fruit)for(let n=-1;n<=1;n++)ellipse(c,n*3,3,.6,1,'#743245')
    else for(let n=0;n<6;n++){c.rotate(PI/3);c.fillStyle='#fffae0';c.fillRect(0,0,1,7)}
   }else if(id==='sprinkle'){
    for(let n=0;n<3;n++){c.rotate(2.1);ellipse(c,0,5,1.7,4.6,['#ff7592','#ffd352','#5bb7f0'][n])}
   }else if(id==='moon'){
    c.beginPath();c.arc(0,0,8,.8,5.48);c.quadraticCurveTo(-7,0,5.57,5.74);c.fillStyle='#ffe68e';c.fill()
   }else if(id==='cookie'){
    c.fillStyle='#9b6047';c.fillRect(-5,-4,10,8)
    ellipse(c,-2,-1,1.6,1.4,'#492336');ellipse(c,2,2,1.3,1,'#492336')
   }else if(id==='marsh'){
    ellipse(c,0,0,6,8,'#ffb9d2');c.fillStyle='#ffdeec';c.fillRect(-6,-4,12,9);ellipse(c,0,-4,6,3,'#fff')
   }else if(id==='shell'){
    for(let n=-2;n<=2;n++)ellipse(c,n*2,-2,2.7,6,n%2?'#ffc1af':'#fff0d6',n*.26)
   }else if(id==='mint'||id==='petal'){
    ellipse(c,0,0,4,8,id==='mint'?'#5cbf90':'#ff94c1')
    ellipse(c,0,-1,.75,6,'#ffffff9a')
    if(id==='petal')ellipse(c,2,1,4,7,'#ffd8e8',-.45)
   }else if(id==='pearl'||id==='beads'||id==='crystal'){
    if(id==='crystal')c.globalAlpha=.56
    pearl(c,0,0,id==='beads'?5:7,id==='pearl'?'#fff3db':id==='crystal'?'#d8f6ff':['#fd97ba','#79cbc1','#ffd367'][i%3])
   }else if(id==='flower'){
    for(let k=0;k<5;k++){c.rotate(PI*.4);ellipse(c,0,-4,3,4,'#fff8f3')}
    ellipse(c,0,0,3,3,'#ffbd45')
   }else if(id==='heart'||id==='strawberry'){
    c.beginPath();c.moveTo(0,8);c.bezierCurveTo(-17,-3,-7,-12,0,-5);c.bezierCurveTo(7,-12,17,-3,0,8)
    c.fillStyle=id==='heart'?'#ff77a3':'#dc455c';c.fill()
    if(id==='strawberry'){
     ellipse(c,0,-6,5,2,'#60a56f');for(let k=-1;k<=1;k++)ellipse(c,k*3,k%2?0:3,.7,1,'#ffe5a6')
    }
   }else if(id==='powder')ellipse(c,0,0,4,3,'#ffffff8a')
   else{
    const n=id==='star'?10:8,r=id==='star'?8:2.8
    c.beginPath()
    for(let k=0;k<n;k++){const q=k%2?r*.43:r;c.lineTo(q*cos(k*2*PI/n),q*sin(k*2*PI/n))}
    c.closePath();c.fillStyle=id==='dust'?'#fffefa':'#ffdb65';c.fill()
   }
   c.restore()
  }
 }
}
module.exports=decorate

},
"lab/material":function(module,exports,require){
const {sin,cos,PI}=Math
const {tint}=require("lab/pigment")
const tau=2*PI
function skin(c,v,ellipse,ramp,color){
 const {s,dots,turn}=v,k=s.baseType
 const phase=turn*.17
 c.save()
 c.lineCap='round'
 if(k==='clear'){
  // Wet meniscus with an inner line of reflected light.
  const g=ramp(c.createRadialGradient(-20,-15,6,0,0,130),'#ffffff00','#ffffff09','#638cc64a','#edffffad')
  c.fillStyle=g;c.fillRect(-180,-140,360,280)
  c.scale(1,.72)
  for(let i=0;i<4;i++){
   const a=phase+i*1.7
   c.beginPath();c.arc(0,0,106-i*11,a,a+.38+i*.08)
   c.lineWidth=i===0?5:2;c.strokeStyle='#ffffffc4';c.stroke()
  }
 }else if(k==='cloud'){
  for(let i=0;i<31;i++){
   const d=dots[i],r=24+14*d.size
   const x=d.x+d.u,y=d.y+d.v+3*sin(phase+i)
   const g=ramp(c.createRadialGradient(x-r*.19,y-r*.28,1,x,y,r),'#ffffffe0','#fff9fb90',color+'20','#fff9ff00')
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  for(let i=0;i<185;i++){
   const d=dots[i]
   c.fillStyle=i%4?'#fffdf9a1':'#96709826'
   c.fillRect(d.x+d.u,d.y+d.v,1.2+d.size,1.6)
  }
 }else if(k==='butter'){
  c.rotate(-.26+.2*sin(phase))
  for(let j=-3;j<=3;j++){
   c.save();c.translate(0,34*j+5*sin(phase+j))
   const bend=24*sin(phase+j*.65)
   c.beginPath();c.moveTo(-162,8)
   c.bezierCurveTo(-88,-55+bend,65,39-bend,162,-14)
   c.bezierCurveTo(71,75-bend,-88,-16+bend,-162,43)
   c.fillStyle=ramp(c.createLinearGradient(0,-16,0,28),'#fff3d000','#fff3d070','#fff6ddab','#69302740','#69302700')
   c.fill();c.restore()
  }
 }else{
  for(let i=0;i<70;i++){
   const d=dots[i];ellipse(c,d.x+d.u+2,d.y+d.v+4,7,5,'#592d681f')
  }
 }
 c.restore()
}
function marble(c,v,colors){
 const t=v.mix
 if(colors.length<2||t>=1)return
 const fade=t*t*(3-2*t),kind=v.s.baseType
 const twist={clear:8,cloud:3.6,butter:4.7,foam:6}[kind]
 c.save();c.scale(1,.73)
 c.globalAlpha*=1-fade
 // Soft overlapping pigment washes, with no outlined sectors or stroke seams.
 for(let j=0;j<colors.length;j++){
  const ink=tint(colors[j],v.target,fade*.9)
  const start=tau*j/colors.length-.48+v.turn*.14
  for(let i=0;i<6;i++){
   const u=(i+.7)/6
   const angle=start+.38*sin(u*4+j*1.7)+twist*t*(1-u)
   const r=13+u*(104-28*fade)
   c.save()
   c.translate(r*cos(angle),r*sin(angle))
   c.rotate(angle-Math.atan(twist*t*u))
   c.scale(1.32+.33*t,1-.45*t)
   const radius=(88-36*u)*(1-.29*t)
   const g=c.createRadialGradient(0,0,0,0,0,radius)
   g.addColorStop(0,ink+'a8');g.addColorStop(.34,ink+'77')
   g.addColorStop(.75,ink+'24');g.addColorStop(1,ink+'00')
   c.fillStyle=g;c.fillRect(-radius,-radius,radius*2,radius*2)
   c.restore()
  }
 }
 c.restore()
}
function flow(kind,r,turn,p){
 const depth=Math.max(0,1-r/160)
 if(kind==='cloud')return [.19*turn+depth*sin(turn*.5)*.95,1+.14*sin(turn*.65+r*.041)]
 if(kind==='butter')return [.14*turn+depth*.63*sin(turn*.33),1+.18*cos(turn*.33+r*.035)]
 if(kind==='foam')return [turn*(.22+.18*depth)+.13*sin(turn+r),1+.07*sin(turn+r*.1)]
 return [turn*(.16+depth*.63)*(.98-.26*p.viscosity),1+.08*sin(turn*.53+r*.033)]
}
module.exports={skin,marble,flow}

},
"lab/mixer":function(module,exports,require){
const nav=require("nav")
const clay=require("lab/touch")
const sound=require("lab/sound")
const board=require("lab/board")
const model=require("lab/model")
const {flow}=require("lab/material")
const phases={
 clear:['分层','拉出水纹','旋涡交织','水色融匀'],
 cloud:['分层','卷入空气','层层翻叠','绵密蓬松'],
 butter:['分层','推开奶油','折叠压匀','细滑成团'],
 foam:['分层','滚动小珠','颗粒散开','均匀包裹']
}
const home='/lab/'
function go(dest){
 if(dest==='shelf'){
  const stack=nav.pages(),prev=stack[stack.length-2]
  if(prev&&prev.route==='pages/collection/collection'&&prev.data.group==='slime')return nav.navigateBack()
  const url='/pages/collection/collection?group=slime'
  return stack.length>=8?nav.redirectTo({url}):nav.navigateTo({url})
 }
 const route=home+dest
 const stack=nav.pages()
 const index=stack.findIndex(p=>'/'+p.route===route)
 if(index>=0&&index<stack.length-1)return nav.navigateBack({delta:stack.length-index-1})
 // Reuse stack entries on repeated play → fusion → play.
 if(stack.length>=8)return nav.redirectTo({url:route})
 nav.navigateTo({url:route})
}
const mix={
 ...sound.controls,
 onReady(){board.mount(this)},
 onHide(){this.hidden=true;sound.stop(this);board.pause(this);this.finger=null;this.probe=null},
 onShow(){this.hidden=false;sound.sync(this);if(this.v){this.v.hands=[];this.v.rings=[];this.spin()}},
 onUnload(){this.closed=true;sound.stop(this);board.pause(this)},
 shelf(){go('shelf')},
 fusion(){go('fusion')},
 diy(){go('diy')},
 resetMix(s){
  board.pause(this);this.finger=null;this.probe=null;this.auto=0
  this.output=null;this.rounds=this.finish?10:8
  this.setData({percent:0,phase:'分层',ready:false,saved:false,title:'',found:''})
  board.show(this,s)
 },
 begin(e){
  if(this.data.ready||!this.v||!this.rect||this.finger)return
  this.finger=board.position(this,e.touches[0])
  this.probe={angle:0,...this.finger,ox:this.finger.x,oy:this.finger.y,pressure:0,dx:0,dy:0}
  sound.play(this,'press');this.spin()
 },
 move(e){
  const a=this.finger
  if(!a||this.data.ready)return
  const t=e.touches.find(f=>f.identifier===a.id)
  if(!t)return
  const b=board.position(this,t)
  if(!Number.isFinite(b.x)||!Number.isFinite(b.y))return
  this.finger=b
  if(this.probe){const f=this.probe;f.x=b.x;f.y=b.y;f.dx=b.x-f.ox;f.dy=b.y-f.oy}
  if(Math.hypot(a.x,a.y)<17||Math.hypot(b.x,b.y)<17)return
  const turn=Math.atan2(a.x*b.y-a.y*b.x,a.x*b.x+a.y*b.y)
  if(!Number.isFinite(turn)||Math.abs(turn)>1.6)return
  if(this.probe)this.probe.angle+=Math.abs(turn)
  this.advance(turn);this.spin()
 },
 end(){
  if(this.v&&this.probe&&!this.probe.stirring)clay.imprint(this.v,this.probe)
  this.finger=null;this.probe=null
  if(this.v&&!this.data.ready)this.spin()
 },
 stir(){
  if(!this.v||this.data.ready||!this.ctx)return
  this.auto=Math.min(this.rounds*2*Math.PI,(this.auto||0)+Math.PI*2)
  this.spin()
 },
 advance(turn){
  const v=this.v
  if(!v||this.data.ready)return
  if(Math.abs(turn)>.005)sound.play(this,"stir")
  v.turn+=turn
  v.mix=Math.min(1,v.mix+Math.abs(turn)/(this.rounds*2*Math.PI))
  const p=v.s.physicsConfig
  for(const d of v.dots){
   const r=Math.hypot(d.x,d.y/.704),[spin,scale]=flow(v.s.baseType,r,v.turn,p)
   const a=Math.atan2(d.y/.704,d.x)+spin
   d.homeX=d.u=cos(a)*r*scale-d.x;d.homeY=d.v=sin(a)*r*scale*.704-d.y
  }
  const percent=v.mix>.9999?100:Math.floor(v.mix*100+1e-7)
  if(percent!==this.data.percent)this.setData({percent,phase:phases[v.s.baseType][Math.min(3,Math.floor(v.mix*4+1e-7))]})
  if(percent===100){
   this.auto=0;this.finger=null;this.probe=null
   const s=this.finish?this.finish():v.s
   this.output=model.complete(s)
   this.output.appearanceConfig.turn=v.turn
   this.output.appearanceConfig.shade=v.target
   this.output.appearanceConfig.flowVersion=2
   this.v=require("lab/render").scene(this.output)
   this.v.reveal=1
   sound.play(this,'fuse')
   this.setData({ready:true,title:s.name,found:s.mutationType==='DIY'?'制作完成':s.rarity+' · '+s.name})
  }
 },
 spin(){
  board.animate(this,dt=>{
   if(this.auto>0){
    const delta=Math.min(this.auto,dt*6.8)
    this.auto-=delta;this.advance(delta)
   }
   const v=this.v,p=v.s.physicsConfig
   const f=this.probe
   if(f&&f.angle>.55){
    f.stirring=true
    f.pressure=Math.min(1,f.pressure+dt*8)
   }else if(f)clay.sculpt(v,f,dt)
   v.hands=f?[f]:[];v.rings=[]
   v.reveal=Math.max(0,(v.reveal||0)-dt*1.3)
   if(this.auto>0||f&&f.stirring){
    v.marks=[]
    for(const n of v.nodes){
     const a=Math.atan2(n.y,n.x)
     const mode=v.s.baseType
     const wave=mode==='cloud'?.1*sin(5*a-v.turn*.6):mode==='butter'?.09*cos(a*2-v.turn*.46):mode==='foam'?.05*sin(7*a-v.turn):.065*sin(3*a-v.turn)
     const h=wave-(f?.19*Math.exp(-((n.x-f.x)**2+(n.y-f.y)**2)/3000):0)
     n.u+=(n.x*h-n.u)*dt*8;n.v+=(n.y*h-n.v)*dt*8
    }
   }
   return !!this.probe||this.auto>0||v.reveal>0
  })
 },
 rename(e){this.setData({title:e.detail.value})},
 save(){
  if(!this.output||this.data.saved||!this.data.ready)return
  const name=this.data.title.trim()
  if(!name)return wx.showToast({title:'给作品取个名字吧',icon:'none'})
  this.output.name=name
  try{model.save(this.output);this.setData({saved:true});wx.showToast({title:'已放入我的收藏'})}
  catch(e){wx.showToast({title:'保存失败，请检查本机空间',icon:'none'})}
 },
 play(){if(this.data.saved)go('play?id='+this.output.id)}
}
const {cos,sin}=Math
module.exports={mix,go}

},
"lab/pigment":function(module,exports,require){
// A small pigment palette. Mix the two finished shades equally in fusion.
function tint(a,b,t){
 if(t<=0)return a
 if(t>=1)return b
 let out='#'
 for(let i=1;i<7;i+=2){
  const x=parseInt(a.slice(i,i+2),16),y=parseInt(b.slice(i,i+2),16)
  out+=('0'+Math.round(x+(y-x)*t).toString(16)).slice(-2)
 }
 return out
}
function blend(colors){
 if(colors.length===2&&colors.includes('#83c9ff')&&colors.includes('#ffda79'))return '#91dec0'
 return colors.reduce((a,v,i)=>tint(a,v,1/(i+1)))
}
function shade(s){
 return s.appearanceConfig.shade||blend(s.appearanceConfig.colors)
}
module.exports={tint,blend,shade}

},
"lab/play":function(module,exports,require){
const nav=require("nav")
const sound=require("lab/sound")
const model=require("lab/model")
const board=require("lab/board")
const touch=require("lab/touch")
const {go}=require("lab/mixer")
const labels={press:'轻轻按下',rub:'来回揉搓',stretch:'拉长一条软丝',pop:'啵！气泡破了',fold:'折叠软团',release:'已定型 · 继续揉或恢复原状'}
module.exports=({
 ...sound.controls,
 data:{hint:'长按鼓泡 · 松手再戳破',pops:0},
 onLoad({id}){
  const s=model.get(id)
  if(!s){wx.showToast({title:'未找到作品',icon:'none'});return}
  this.id=id
  this.setData({name:s.name,recipe:model.describe(s),rarity:s.rarity})
  this.reset()
 },
 onReady(){board.mount(this)},
 reset(){
  if(!this.id)return
  board.pause(this)
  board.show(this,model.get(this.id))
  Object.assign(this.v,{interactive:true,air:[],hands:[],rings:[],settle:0})
  this.setData({pops:0,hint:'长按鼓泡 · 松手再戳破'})
 },
 feedback(action){
  if(!action)return
  if(action!=='release')sound.play(this,action)
  if(action==='pop')this.setData({pops:this.data.pops+1})
  if(this.data.hint!==labels[action])this.setData({hint:labels[action]})
 },
 update(){
  board.animate(this,dt=>{
   const steps=Math.max(1,Math.ceil(dt*90))
   let more
   for(let i=0;i<steps;i++)more=touch.step(this.v,dt/steps)
   if(this.v.inflated){
    this.v.inflated=false
    sound.play(this,'stretch')
    this.setData({hint:'气泡鼓起来啦 · 松手再戳'})
   }
   return more
  })
 },
 begin(e){
  if(!this.rect||!this.v)return
  for(const t of e.touches){
   if(this.v.hands.length>=2||this.v.hands.some(f=>f.id===t.identifier))continue
   this.feedback(touch.start(this.v,board.position(this,t)))
  }
  this.update()
 },
 move(e){
  if(!this.rect||!this.v)return
  for(const t of e.touches){
   const f=board.position(this,t)
   if(Number.isFinite(f.x)&&Number.isFinite(f.y))this.feedback(touch.move(this.v,f))
  }
 },
 end(e){
  if(!this.v)return
  for(const f of this.v.hands.slice()){
   if(!e||e.type==='touchcancel'||!e.touches.some(t=>t.identifier===f.id))touch.end(this.v,f.id)
  }
  if(!this.v.hands.length&&this.v.settle){
   if(this.v.air.length)this.setData({hint:'轻戳大泡泡 · 滑动连爆'})
   else if(this.data.hint!==labels.pop)this.feedback('release')
  }
  this.update()
 },
 onHide(){this.hidden=true;sound.stop(this);this.end();board.pause(this)},
 onShow(){this.hidden=false;sound.sync(this);if(this.v&&this.v.settle>0)this.update()},
 onUnload(){this.closed=true;sound.stop(this);board.pause(this)},
 shelf(){go('shelf')},
 fuse(){go('fusion?id='+this.id)}
})

},
"lab/render":function(module,exports,require){
const pigment=require("lab/pigment")
const material=require("lab/material")
const decorate=require("lab/inclusions")
const {sample,trace,shadow}=require("game/outline")
const {sin,cos,PI,sqrt}=Math
const TAU=PI*2
function ellipse(c,x,y,w,h,fill,a=0){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w,h);c.beginPath()
 c.arc(0,0,1,0,TAU);c.fillStyle=fill;c.fill();c.restore()
}
function ramp(g,...colors){
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function mist(c,x,y,r,color){
 const g=ramp(c.createRadialGradient(x,y,0,x,y,r),color,'#ffffff00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function pearl(c,x,y,r,color){
 const g=ramp(c.createRadialGradient(x-r*.35,y-r*.48,.1,x,y,r),'#ffffff',color,color,'#83538188')
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=g;c.fill()
}
function bead(c,x,y,r){
 c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle='#5946754d';c.lineWidth=.85;c.stroke()
 ellipse(c,x-r*.32,y-r*.55,r*.46,r*.19,'#ffffffea',-.54)
 ellipse(c,x+.35*r,y+.61*r,r*.33,r*.12,'#ffffffaa',-.54)
}
function scene(s){
 const p=s.physicsConfig
 const nodes=sample((x,y)=>{
  const a=Math.atan2(y,x);let r=1+.055*sin(3*a+.4)+.04*cos(5*a)+p.fluffiness*.039*cos(10*a)
  const k=s.baseType
  if(k==='cloud')return [123*x*r*(1+.067*cos(8*a)),99*y*r*(1+.067*cos(8*a))]
  if(k==='butter'){
   const q=.94*r/Math.pow(x**4+y**4,.25)
   return [135*x*q,85*y*q+10*x]
  }
  if(k==='foam')r*=1+.024*sin(26*a)
  return [133*x*r*(1-.07*y),(k==='clear'?87:98)*y*r]
 },112)
 let seed=s.appearanceConfig.seed+1
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const angle=s.appearanceConfig.turn||0
 const dots=Array.from({length:240},(_,i)=>{
  const r=sqrt(rand()),a=i*2.39996+angle*(1.2-r*.65)*(.95-.44*p.viscosity)
  if(s.appearanceConfig.flowVersion===2){
   const [spin,scale]=material.flow(s.baseType,r*125,angle,p)
   const theta=i*2.39996+spin
   return {x:125*r*scale*cos(theta),y:88*r*scale*sin(theta),size:rand(),a:i*2.39996,u:0,v:0}
  }
  return {x:125*r*cos(a),y:88*r*sin(a),size:rand(),a,u:0,v:0}
 })
 // Anchor one renewable bubble near the center for quick taps.
 dots[170].x=9;dots[170].y=-6;dots[170].size=.91
 return {s,nodes,dots,target:pigment.shade(s),turn:s.appearanceConfig.turn||0,mix:s.id?1:0,time:0}
}
const candy=['#ff98b0','#fff19c','#96ddfa','#ffeff4','#b5a1fb','#9de2cb']
function draw(c,v){
 c.clearRect(-190,-160,380,320)
 if(v.parents&&v.mix<.78){
  if(!v.twins)v.twins=v.parents.map(scene)
  for(let i=0;i<2;i++){
   c.save();c.translate((i?1:-1)*(84-108*v.mix),sin(v.turn+i*PI)*16);c.scale(.55+.47*v.mix,.68+.34*v.mix)
   const twin=v.twins[i]
   twin.turn=v.turn
   twin.rings=[];twin.hands=v.hands&&v.hands.map(f=>({...f,x:(f.x-(i?1:-1)*(84-108*v.mix))/(.55+.47*v.mix),y:(f.y-sin(v.turn+i*PI)*16)/(.68+.34*v.mix)}))
   for(const d of twin.dots){
    const r=Math.hypot(d.x,d.y/.704),[a,q]=material.flow(twin.s.baseType,r,v.turn*.55,twin.s.physicsConfig)
    const angle=Math.atan2(d.y/.704,d.x)+a
    d.u=cos(angle)*r*q-d.x;d.v=sin(angle)*r*q*.704-d.y
   }
   paint(c,v.twins[i],Math.min(1,(.78-v.mix)/.4));c.restore()
  }
  if(v.mix<.25)return
 }
 paint(c,v,v.parents?Math.min(1,(v.mix-.25)/.45):1)
}
function paint(c,v,opacity){
 const {nodes,s,dots,turn}=v,p=s.physicsConfig
 const colors=v.sources||s.appearanceConfig.colors

 shadow(c,5,78,155,36,.47*opacity)
 trace(c,nodes);c.save();c.clip()
 c.globalAlpha=opacity*(1-.56*p.transparency)
 const base=c.createLinearGradient(-100,-55,110,55)
 const shade=v.target
 ramp(base,pigment.tint(shade,'#ffffff',.24),shade,pigment.tint(shade,'#634462',.13))
 c.fillStyle=base;c.fillRect(-190,-160,380,320)
 c.globalAlpha=opacity
 material.marble(c,v,colors)
 material.skin(c,v,ellipse,ramp,shade)
 if(p.fluffiness>.32&&s.baseType!=='cloud'){
  c.globalAlpha=p.fluffiness*opacity
  for(let i=0;i<49;i++){
   const d=dots[i];mist(c,d.x+d.u-4,d.y+d.v-6,23+d.size*21,'#fffdf8c2')
  }
 }
 c.globalAlpha=opacity
 for(let i=0;i<Math.floor(164*p.particleDensity);i++){
  const d=dots[i];pearl(c,d.x+d.u,d.y+d.v,(s.baseType==="foam"?5.6:4)+d.size*5,candy[i%6])
 }
 for(let i=0;i<Math.ceil(38*p.bubbleDensity);i++){
  const d=dots[170+i];if(!d.popped)bead(c,d.x+d.u,d.y+d.v,2+6*d.size)
 }
 decorate(c,v,ellipse,pearl)
 const lighting=ramp(c.createRadialGradient(-32,-43,1,0,0,145),'#fffaf65c','#fffaff12','#63427713','#53335d6b')
 c.fillStyle=lighting;c.fillRect(-190,-165,380,330)
 if(v.hands)require("lab/touch").overlay(c,v)
 c.globalAlpha=p.glossiness*opacity
 ellipse(c,-63,-53,29,5,'#ffffffc9',-.37);ellipse(c,-94,-36,7,3,'#fff',-.61)
 ellipse(c,78,45,19,2,'#ffffffab',-.57)
 c.restore()
 c.save();c.globalAlpha=opacity
 if(v.interactive)require("lab/gel").draw(c,v,ellipse)
 trace(c,nodes);c.lineWidth=2;c.strokeStyle='#ffffff88';c.stroke()
 if(v.reveal>0){
  c.globalAlpha=v.reveal
  for(let i=0;i<22;i++){const a=i*TAU/22,r=128+41*(1-v.reveal);ellipse(c,r*cos(a),r*sin(a)*.7,4,2,i%2?'#fff':'#e6a355',a)}
 }
 c.restore()
}
module.exports={scene,draw}

},
"lab/sound":function(module,exports,require){
// Short local Foley clips. Reuse a channel per gesture and dispose on hide.
const key='crunchy.lab.audio'
const tones={clear:1.04,cloud:.92,butter:.86,foam:1.12}
const delays={press:85,pop:62,stretch:225,fold:270,rub:155,stir:265,fuse:480,release:145}
function sync(page){
 const prefs=wx.getStorageSync(key)||{volume:55,muted:false}
 page.setData(prefs)
}
function stop(page){
 for(const t of Object.values(page.channels||{}))t.destroy()
 page.channels={};page.lastSound={}
}
function set(page,volume,muted){
 const prefs={volume,muted}
 page.setData(prefs)
 if(muted)stop(page)
 try{wx.setStorageSync(key,prefs)}catch(e){console.warn('音量未保存',e)}
}
function play(page,event){
 if(!page.v||page.hidden||page.closed||page.data.muted||!page.data.volume)return
 const time=Date.now(),s=page.v.s,p=s.physicsConfig
 if(!page.channels)stop(page)
 if(!delays[event]||time<(page.lastSound[event]||0))return
 const drag=page.v.hands&&page.v.hands[0]
 const motion=drag?Math.min(1,Math.hypot(drag.dx,drag.dy)/100):Math.min(1,Math.abs(page.v.turn)/18)
 const wait=event==='stir'?395+82*p.viscosity:delays[event]
 page.lastSound[event]=time+wait*(1+Math.random()*.17-.09*motion)
 const source=event==='rub'?({clear:'stretch',cloud:'release',butter:'fold',foam:'rub'})[s.baseType]:event
 let track=page.channels[event]
 if(!track){
  track=page.channels[event]=wx.createInnerAudioContext()
  track.onError(e=>console.warn('SLIME 音效失败',event,e.errCode))
 }
 const personal=['press','stir','fuse'].includes(event)
 const path='lab/audio/'+(personal?s.baseType+'-':'')+source+'.wav'
 if(track.src!==path)track.src=path
 else if(!track.paused)track.stop()
 track.playbackRate=tones[s.baseType]+.12*p.elasticity-.1*p.viscosity+.07*motion+.1*(Math.random()-.5)
 track.volume=page.data.volume*.01*(event==='rub'?.46:event==='stir'?.58:.75)*(.9+.1*Math.random())
 track.play()
}
const controls={
 toggleSound(){set(this,this.data.volume||55,!this.data.muted)},
 volume(e){set(this,e.detail.value,e.detail.value===0)}
}
module.exports={sync,stop,play,controls}

},
"lab/touch":function(module,exports,require){
const gel=require("lab/gel")
const {hit}=require("game/physics")
const {hypot,exp,min,max,sin}=Math
const limit=(x,r)=>max(-r,min(r,x))
function bubble(v,t,range){
 let nearest=null
 const count=Math.ceil(38*v.s.physicsConfig.bubbleDensity)
 for(let i=0;i<count;i++){
  const d=v.dots[170+i]
  const distance=hypot(t.x-d.x-d.u,t.y-d.y-d.v)
  if(!d.popped&&distance<range){range=distance;nearest=d}
 }
 if(nearest)nearest.popped=1.5
 return !!nearest
}
function start(v,t){
 const puncture=gel.pop(v,t)
 if(!puncture&&!hit(v.nodes,t.x,t.y))return
 const f={...t,puncture,ox:t.x,oy:t.y,dx:0,dy:0,pressure:0,path:0,lastPop:v.time}
 v.hands.push(f)
 if(puncture)return "pop"
 const popped=v.s.baseType==='clear'&&bubble(v,t,18)
 v.rings.push({x:t.x,y:t.y,life:1,popped})
 if(v.rings.length>14)v.rings.shift()
 return popped?'pop':v.hands.length>1?'stretch':'press'
}
function move(v,t){
 const f=v.hands.find(h=>h.id===t.id)
 if(!f)return
 const dist=hypot(f.x-t.x,f.y-t.y)
 let burst=false
 if(!f.dome&&v.air&&v.air.length){
  const steps=Math.max(1,Math.ceil(dist/6))
  for(let j=1;j<=steps&&!burst;j++)burst=gel.pop(v,{x:f.x+(t.x-f.x)*j/steps,y:f.y+(t.y-f.y)*j/steps})
 }
 gel.transport(v,f,t.x-f.x,t.y-f.y)
 f.path+=dist
 f.x=limit(t.x,169);f.y=limit(t.y,118)
 f.dx=f.x-f.ox;f.dy=f.y-f.oy
 sculpt(v,f,0)
 const length=hypot(f.dx,f.dy)
 if(burst)return 'pop'
 if(v.time-f.lastPop>.095&&bubble(v,t,11)){
  f.lastPop=v.time;v.rings.push({x:f.x,y:f.y,life:1,popped:true})
  return 'pop'
 }
 if(length>53&&f.ox*f.x+f.oy*f.y<0){
  v.fold={x:f.x*.54,y:f.y*.54,angle:Math.atan2(f.dy,f.dx),life:1}
  return 'fold'
 }
 if(v.hands.length>1||length>54)return 'stretch'
 if(dist>1)return 'rub'
}
// Integrate only the change since the previous input. The resting shape is
// the last manipulated surface, including its beads, folds and fingerprints.
function sculpt(v,f,dt){
 const p=v.s.physicsConfig
 const x=f.lastX==null?f.ox:f.lastX,y=f.lastY==null?f.oy:f.lastY
 const dx=f.x-x,dy=f.y-y
 f.lastX=f.x;f.lastY=f.y
 const old=f.pressure
 f.pressure=min(1,old+dt*(9-4*p.viscosity))
 const amount=f.pressure-old
 if(!dx&&!dy&&!amount)return
 const steps=Math.ceil(hypot(dx,dy)/6)||1
 const grip=.51+.37*p.stretchability+.1*p.viscosity
 for(let j=0;j<steps;j++){
  const X=x+dx*j/steps,Y=y+dy*j/steps
  for(const n of v.nodes){
   const u=n.x+n.u,w=n.y+n.v
   const r=(u-X)**2+(w-Y)**2
   const near=exp(-r/(3400+1500*p.fluffiness))
   const pressure=amount*(.095*exp(-((Math.sqrt(r)-96)**2)/3000)-.34*near)/steps
   n.u=limit(u+dx*grip*near/steps+u*pressure,170)-n.x
   n.v=limit(w+dy*grip*near/steps+w*pressure,118)-n.y
  }
  for(const d of v.dots){
   const u=d.x+d.u-X,w=d.y+d.v-Y,r=u*u+w*w
   const drag=grip*exp(-r/3700)/steps
   const push=amount*(.55+p.particleDensity*.7)*exp(-r/1400)/steps
   d.u=limit(d.x+d.u+dx*drag+u*push,169)-d.x
   d.v=limit(d.y+d.v+dy*drag+w*push,117)-d.y
  }
  for(const m of v.marks||[]){
   const local=exp(-((m.x-X)**2+(m.y-Y)**2)/2600)
   m.x+=dx*local*.65/steps;m.y+=dy*local*.65/steps
   m.pressure*=exp(-local*(amount+hypot(dx,dy)/64)/steps)
  }
 }
 // Smooth adjacent samples only while the material is being worked.
 for(const n of v.nodes){n.tx=n.x+n.u;n.ty=n.y+n.v}
 const count=v.nodes.length
 const weight=min(.17,.07*amount+.008*hypot(dx,dy))
 v.nodes.forEach((n,i)=>{
  const a=v.nodes[(i+1)%count],b=v.nodes[(i+count-1)%count]
  n.u+=weight*(a.tx+b.tx-2*n.tx);n.v+=weight*(a.ty+b.ty-2*n.ty)
 })
}
function imprint(v,f){
 if(!f)return
 sculpt(v,f,f.pressure?0:.03)
 v.marks=(v.marks||[]).filter(m=>m.pressure>.07).slice(-7)
 v.marks.push({...f,pressure:f.pressure})
}
function step(v,dt){
 v.time+=dt
 for(const f of v.hands){sculpt(v,f,dt);gel.grow(v,f,dt)}
 for(const d of v.dots)if(d.popped)d.popped=max(0,d.popped-dt)
 v.rings=v.rings.filter(r=>(r.life-=dt*2.45)>0)
 if(!v.hands.length)v.settle=max(0,v.settle-dt)
 return v.hands.length||v.settle>0||v.rings.length
}
function end(v,id){
 imprint(v,v.hands.find(f=>f.id===id))
 v.hands=v.hands.filter(f=>f.id!==id)
 v.settle=1.55
}
function overlay(c,v){
 const p=v.s.physicsConfig
 if(v.fold&&v.fold.life){
  const f=v.fold
  c.save();c.translate(f.x,f.y);c.rotate(f.angle);c.globalAlpha=f.life
  const g=c.createLinearGradient(-40,0,26,0)
  ;['#fffcf000','#fffef89f','#71355752','#66386300'].forEach((s,i)=>g.addColorStop(i/3,s))
  c.beginPath();c.moveTo(-42,-109);c.quadraticCurveTo(47,0,-42,109)
  c.lineTo(-5,109);c.quadraticCurveTo(80,0,-5,-109);c.fillStyle=g;c.fill();c.restore()
 }
 for(const f of (v.marks||[]).concat(v.hands)){
  const kind=v.s.baseType,r=kind==='foam'?27:kind==='cloud'?61:kind==='butter'?48:37
  c.save();c.globalAlpha=f.pressure
  if(kind==='butter'){
   c.lineCap='round'
   for(let j=-2;j<=2;j++){
    c.beginPath();c.moveTo(f.ox,f.oy+j*9)
    c.quadraticCurveTo((f.x+f.ox)*.5,(f.y+f.oy)*.5+j*12+9,f.x,f.y+j*9)
    c.strokeStyle=j%2?'#fffae87a':'#7d403d33';c.lineWidth=9;c.stroke()
   }
  }else if(kind==='cloud'){
   for(let j=0;j<7;j++){
    const x=f.x+sin(j*.898)*44,y=f.y+Math.cos(j*.898)*37
    const puff=c.createRadialGradient(x,y,1,x,y,26)
    puff.addColorStop(0,'#fffdfbd6');puff.addColorStop(1,'#fffefb00')
    c.fillStyle=puff;c.fillRect(x-26,y-26,52,52)
   }
  }
  c.restore()
  const g=c.createRadialGradient(f.x-4,f.y-7,1,f.x,f.y,r)
  g.addColorStop(0,kind==='cloud'?'#98759765':kind==='foam'?'#4b3659a0':'#4e305c99');g.addColorStop(.53,'#89638c35');g.addColorStop(.78,'#fff9fb68');g.addColorStop(1,'#fffefa00')
  c.save();c.globalAlpha=f.pressure;c.fillStyle=g;c.fillRect(f.x-r,f.y-r,2*r,2*r);c.restore()
 }
 for(const r of v.rings){
  if(r.r)continue
  if(!r.popped&&v.s.baseType!=='clear')continue
  c.save();c.globalAlpha=r.life;c.beginPath()
  c.arc(r.x,r.y,4+(1-r.life)*(r.popped?39:25),0,Math.PI*2)
  c.lineWidth=r.popped?3:1.6;c.strokeStyle='#fff';c.stroke();c.restore()
 }
}
module.exports={start,move,end,step,overlay,sculpt,imprint}

},
"utils/audio":function(module,exports,require){
const paths={
  "berry": {
    "burst": "assets/sounds/berry-burst.wav",
    "crack": "assets/sounds/berry-crack.wav",
    "knead": "assets/sounds/berry-knead.wav",
    "press": "assets/sounds/berry-press.wav",
    "release": "assets/sounds/berry-release.wav"
  },
  "brick": {
    "burst": "assets/sounds/brick-burst.wav",
    "crack": "assets/sounds/brick-crack.wav",
    "knead": "assets/sounds/brick-knead.wav",
    "press": "assets/sounds/brick-press.wav",
    "release": "assets/sounds/brick-release.wav"
  },
  "egg": {
    "burst": "assets/sounds/egg-burst.wav",
    "crack": "assets/sounds/egg-crack.wav",
    "knead": "assets/sounds/egg-knead.wav",
    "press": "assets/sounds/egg-press.wav",
    "release": "assets/sounds/egg-release.wav"
  },
  "jelly": {
    "burst": "assets/sounds/jelly-burst.wav",
    "crack": "assets/sounds/jelly-crack.wav",
    "knead": "assets/sounds/jelly-knead.wav",
    "press": "assets/sounds/jelly-press.wav",
    "release": "assets/sounds/jelly-release.wav"
  },
  "peach": {
    "burst": "assets/sounds/peach-burst.wav",
    "crack": "assets/sounds/peach-crack.wav",
    "knead": "assets/sounds/peach-knead.wav",
    "press": "assets/sounds/peach-press.wav",
    "release": "assets/sounds/peach-release.wav"
  },
  "roll": {
    "burst": "assets/sounds/roll-burst.wav",
    "crack": "assets/sounds/roll-crack.wav",
    "knead": "assets/sounds/roll-knead.wav",
    "press": "assets/sounds/roll-press.wav",
    "release": "assets/sounds/roll-release.wav"
  }
}
function create(kind,bag,pitch=1,wrap,secret){
 const sources=Object.assign({},paths[kind],{stretch:'assets/sounds/wax-stretch.wav'})
 if(bag){
  sources.press='assets/sounds/bag-press.wav'
  sources.rustle=wrap?'assets/sounds/'+wrap+'.wav':'assets/sounds/bag-rustle.wav'
  const tone=['brick','roll'].includes(kind)?'crisp':['egg','jelly'].includes(kind)?'bubble':'cream'
  sources.burst='assets/sounds/pop-'+tone+'.wav'
 }else if(kind!=='egg'&&kind!=='jelly')sources.fall='assets/sounds/wax-fall.wav'
 if(secret){
  sources.burst='assets/sounds/'+secret+'.wav'
  sources.press='assets/sounds/'+secret+'-tap.wav'
 }
 const tracks={},last={}
 const gain={press:.46,crack:.32,burst:bag?.8:.57,knead:.39,stretch:.33,release:.36,fall:.27,rustle:.3}
 if(secret)Object.assign(gain,{rustle:.13,release:.16,press:.56,burst:.88})
 for(const event of Object.keys(sources)){
  const t=tracks[event]=wx.createInnerAudioContext()
  t.onError(e=>console.warn('音效加载失败',event,e.errCode))
  t.src=sources[event]
 }
 return {
  play(event,force,speed,progress){
   const now=Date.now(),t=tracks[event]
   const pop=bag&&event==='burst'
   if(!t||(!pop&&now-last[event]<(event==='rustle'?155:210)))return
   if(bag&&event!=='burst'&&now-last.burst<(secret?255:130))return
   if(pop&&tracks.rustle&&!tracks.rustle.paused)tracks.rustle.stop()
   last[event]=now
   if(!t.paused)t.stop()
   const strength=event==='crack'?progress:Math.min(1,force*.75+speed*.65)
   const liquidPop=pop&&(secret==='orbit'||secret==='aurora')
   t.volume=liquidPop ? .86+.11*strength : gain[event]*(.51+.49*strength)
   t.playbackRate=secret?.97+.06*Math.random():pitch*(.86+.17*Math.random()+.14*strength)
   t.play()
  },
  stop(){Object.values(tracks).forEach(t=>t.stop())},
  destroy(){Object.values(tracks).forEach(t=>t.destroy())}
 }
}
module.exports={create}

},
"components/squishy-canvas/cake":function(module,exports,require){
const {sin,cos,PI}=Math
const {trace}=require("game/outline")
const berries=[[0,-6]]
for(let i=0;i<6;i++){
 const a=i*PI/3+.16
 berries.push([77*cos(a),58*sin(a)-6])
}
exports.seed=add=>{
 for(const [x,y] of berries)add(.8*x,.8*y,20)
 for(let j=0;j<3;j++)add(32*cos(j*2*PI/3+.72),29*sin(j*2*PI/3+.72),15)
 for(let i=0;i<6;i++){
  const a=i*PI/3+.68
  add(68*cos(a),58*sin(a),17)
 }
}
exports.flavor=(x,y)=>berries.some(([u,v])=>Math.hypot(x/.8-u,y/.8-v)<23)?'fruit':Math.hypot(x/92,y/80)>.64?'cream':'cake'
function oval(c,x,y,w,h,col,a=0){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w,h)
 c.beginPath();c.arc(0,0,1,0,PI*2)
 if(Array.isArray(col)){
  const g=c.createRadialGradient(-.34,-.44,0,0,0,1)
  col.forEach((color,i)=>g.addColorStop(i/(col.length-1),color));col=g
 }
 c.fillStyle=col;c.fill();c.restore()
}
const milk=['#fffefa','#fff2cc','#ddaa68'],red=['#ff9875','#ef293a','#b00c24','#730d1c']
function berry(c,x,y,a){
 c.save();c.translate(x,y);c.rotate(a)
 oval(c,2,4,24,26,'#91341655')
 c.beginPath();c.moveTo(0,26)
 c.bezierCurveTo(-8,26,-34,-9,-16,-21);c.bezierCurveTo(-8,-27,14,-25,19,-17)
 c.bezierCurveTo(30,-5,7,26,0,26);c.closePath();c.clip()
 oval(c,0,-2,26,31,red)
 for(let i=0;i<6;i++)for(let j=-3;j<4;j++){
  const u=j*7+(i%2)*3,v=i*7-18+sin(j*3+i)
  oval(c,u,v,1.45,2.1,'#8d0c1e91',-.025*u)
  oval(c,u-.4,v-.4,.7,1.25,'#ffd78d',-.025*u)
 }
 oval(c,-10,-12,7,2.5,'#fff5df94',-.68)
 c.restore()
}
exports.shell=function(c,b,nodes){
 c.save();trace(c,nodes);c.clip()
 c.fillStyle='#a55325';c.fillRect(-140,-120,280,240)
 oval(c,0,13,116,91,['#ffdc8e','#e79645','#924624'])
 oval(c,0,5,115,87,milk)
 oval(c,0,-8,115,88,['#ffefd4','#f9cd88','#b96d32'])
 for(let i=0;i<32;i++){
  const a=i*PI/16
  oval(c,95*cos(a),73*sin(a)-6,24,12,milk,a+.52)
  oval(c,95*cos(a),73*sin(a)-8,19,6,milk,a+.42)
 }
 for(let i=0;i<7;i++){
  const [x,y]=berries[i],dx=x-(b.px||0)/.8,dy=y-(b.py||0)/.8
  const q=b.depth*Math.exp(-(dx*dx+dy*dy)/1400)
  c.save();c.translate(x+dx*q*.18,y+dy*q*.18);c.scale(1+q*.16,1-q*.32)
  berry(c,0,0,i*PI/3+.46);c.restore()
 }
 for(let i=1;i<=186;i++){
  const a=i*2.4,r=Math.sqrt((i*43%187)/187)
  c.save();c.translate(99*r*cos(a),72*r*sin(a)-6);c.rotate(i)
  c.fillStyle=i%7===0?'#653628':i%11===0?'#ffcc54':'#fffdf0d9'
  c.fillRect(0,0,1.3+i%4,1+i%3);c.restore()
 }
 c.restore()
}
exports.crumbs=function(c,parts){
 for(const p of parts)if(p.open>0&&p.open<1){
  const u=p.open,t=p.tear
  c.save();c.globalAlpha=1-u
  for(let i=0;i<15;i++){
   const a=i*2.4+p.x,d=(8+i%6*3)*(1-(1-u)**3)
   const x=t.x+cos(a)*d,y=t.y+sin(a)*d+19*u*u
   c.save();c.translate(x,y);c.rotate(a+5*u)
   c.fillStyle=i%4===0?'#fff6a2':p.flavor==='fruit'?'#e33141':p.flavor==='cream'?'#fffdf4':'#d99438'
   c.fillRect(-2,-1,2+i%4,1+i%3)
   if(i%4===0)c.fillRect(-.5,-3,1,7)
   c.restore()
  }
  c.restore()
 }
}
exports.mix=function(c,parts){
 for(const p of parts)if(!p.bridge){
  const m=p.grains[8],fruit=p.flavor==='fruit',cream=p.flavor==='cream'
  c.save();c.globalAlpha=p.open
  for(let i=0;i<8;i++){
   const g=p.grains[i]
   c.beginPath();c.moveTo(m.x,m.y)
   c.quadraticCurveTo(m.x+sin(i)*12,m.y+cos(i)*10,g.x,g.y)
   c.lineCap='round';c.lineWidth=fruit?10:cream?14:7
   c.strokeStyle=fruit?'#e12b49b5':cream?'#fffdf4d9':'#e59b478c';c.stroke()
   c.lineWidth=2;c.strokeStyle=fruit?'#ffac91a1':'#fffad4be';c.stroke()
   if(!cream)oval(c,g.x,g.y,1,1.6,fruit?'#ffdf90':'#ac5f29',i)
  }
  c.restore()
 }
}

},
"components/squishy-canvas/characterBag":function(module,exports,require){
const {sample,trace}=require("game/outline")
const {hit}=require("game/physics")
const {cell}=require("components/squishy-canvas/peel")
const plush=require("components/squishy-canvas/plush")
const paste=require("components/squishy-canvas/paste")
const scale=.8
const {sin,cos,random}=Math

function prepare(parts,profile){
 if(!parts.nodes){
  parts.nodes=sample(profile.shape)
  partition(parts,parts.nodes)
  parts.rest=parts.nodes.map(n=>({...n,x:n.x*scale,y:n.y*scale}))
 }
 return parts.nodes
}
// Keep one set of fracture edges for the lifetime of the tear.
function start(b,p,f){


 const a=random()*Math.PI, length=16+random()*7
 const point=(u,v)=>({x:f.x+u*cos(a)-v*sin(a),y:f.y+u*sin(a)+v*cos(a)})
 const lines=[],top=[],bottom=[]
 for(const sign of [-1,1]){
  const path=[point(0,0)],span=length*(.8+.45*random())
  for(let i=1;i<=6;i++){
   const t=i/6,u=sign*span*t,v=(random()-.5)*6
   path.push(point(u,v))
  }
  lines.push(path)
  const q=path[3],side=random()<.5?1:-1
  const branch=[q]
  for(let j=1;j<=3;j++){
   const k=a+side*(.65+random()*.65)
   branch.push({x:q.x+sign*j*4*cos(k),y:q.y+sign*j*4*sin(k)})
  }
  lines.push(branch)
 }
 const spine=lines[0].slice(1).reverse().concat(lines[2])
 spine.forEach((q,i)=>{
  const w=Math.sin(Math.PI*i/12)**.65*(4+random()*5)
  const edge=d=>({x:q.x-sin(a)*d,y:q.y+cos(a)*d})
  top.push(edge(-w));bottom.unshift(edge(w*(.45+random())))
 })
 p.tear={x:f.x,y:f.y,lines,edge:top.concat(bottom),spine}
 return true
}
function release(p){
 const t=p.tear
 p.grains=[2,3,4,5,7,8,9,10,6].map((j,i)=>{
  const q=t.spine[j],a=random()*Math.PI*2
  return {x:q.x+cos(a)*2,y:q.y+sin(a)*2,r:i===8?13:7+random()*3,angle:a}
 })
}
// Cover the full silhouette, including narrow ears and petals. Every seed is
// inside the toy and doubles as a reachable target for the last bits of shell.
function partition(parts,nodes){
 const seeds=parts.filter(p=>hit(nodes,p.x/scale,p.y/scale))
 parts.length=0
 parts.push(...seeds)
 const candidates=[]
 for(let y=-96;y<=96;y+=7)for(let x=-96;x<=96;x+=7){
  const u=x+random()*5,v=y+random()*5
  if(hit(nodes,u/scale,v/scale)&&nodes.every(n=>Math.hypot(n.x*scale-u,n.y*scale-v)>8))candidates.push({x:u,y:v,dist:Infinity})
 }
 let from=0
 while(parts.length<34){
  let best=null
  for(const q of candidates){
   for(let i=from;i<parts.length;i++){
    const p=parts[i]
    q.dist=Math.min(q.dist,(p.x-q.x)**2+(p.y-q.y)**2)
   }
   if(!best||q.dist>best.dist)best=q
  }
  if(!best||best.dist<29**2)break
  from=parts.length
  parts.push({x:best.x,y:best.y,w:19,h:19,press:0,open:0,done:false})
 }
 const bounds=[[-120,-120],[120,-120],[120,120],[-120,120]].map(([x,y])=>({x,y}))
 for(const p of parts){
  p.patch=cell(bounds,p,parts).map(q=>({...q,u:0,v:0}))
 }
}
function step(b,f,dt){
 const a=b.parts,nodes=prepare(a,b.special.character)
 const dx=f.x-(f.prevX==null?f.x0:f.prevX),dy=f.y-(f.prevY==null?f.y0:f.prevY)
 f.prevX=f.x;f.prevY=f.y
 if(Math.hypot(f.x-f.x0,f.y-f.y0)>9)f.dragging=true
 if(f.dragging||f.spent){
  if(dx||dy)move(b,a,f,dx,dy)
  return
 }
 if(f.part===undefined){
  const x=f.x/scale,y=f.y/scale
  const inside=hit(a.rest,f.x,f.y)||hit(nodes,x,y)||nodes.some(n=>Math.hypot(n.x+n.u-x,n.y+n.v-y)<5)
  f.part=inside?a.find(p=>hit(p.patch,f.x,f.y))||null:null
 }
 const p=f.part
 if(!p||p.done){
  if(!a.some(q=>q.done))return
  if(!f.kneading){b.play('knead');f.kneading=true}
  for(const q of a)if(q.grains)for(const g of q.grains){
   const u=g.x-f.x,v=g.y-f.y
   const pressure=dt*1.55*Math.exp(-(u*u+v*v)/1050)
   g.x=Math.max(-94,Math.min(94,g.x+u*pressure))
   g.y=Math.max(-91,Math.min(91,g.y+v*pressure))
  }
  return
 }
 if(!p.tear)start(b,p,f)
 const old=p.press
 p.press=Math.min(1,old+dt*(.8+.2*b.power)/(.29*b.mat.hold))
 if(old<.48&&p.press>=.48)b.play('rustle')
 if(p.press<1)return
 f.spent=p.done=true
 release(p)
 if(b.kind==='sakura'){
  p.flavor=require("components/squishy-canvas/cake").flavor(f.x,f.y)
  b.play(p.flavor==='cream'?'knead':p.flavor==='fruit'?'burst':'crack')
 }else b.play('burst')
 const left=a.filter(q=>!q.done).length
 if(left){
  b.setData({hint:left<=5?'还剩 '+left+' 小片 · 按住剥掉':'按住剩下的壳 · 滑动揉馅'})
 }else{
  b.soft=true;b.time=0
  b.setData({hint:'外壳剥完啦 · 推揉整团软馅'})
 }
}
// A single displacement field pulls neighbouring material along with the finger.
function move(b,a,f,dx,dy){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6))
 for(let i=0;i<n;i++){
  const x=f.x-dx*(1-i/n),y=f.y-dy*(1-i/n)
  for(const p of a)if(p.grains){
   const m=p.grains[8],u=m.x,v=m.y
   const follow=Math.exp(-((u-x)**2+(v-y)**2)/4400)
   for(const g of p.grains){
    const local=Math.exp(-((g.x-x)**2+(g.y-y)**2)/1900)
    const w=(follow*.46+local*.5)/n
    g.x=Math.min(94,Math.max(-94,g.x+dx*w))
    g.y=Math.min(91,Math.max(-91,g.y+dy*w))
    const r=Math.max(1,Math.hypot(g.x-u,g.y-v)/23)
    g.x=u+(g.x-u)/r;g.y=v+(g.y-v)/r
   }
   if(follow>.18&&!f.mixing){f.mixing=true;b.play('knead')}
  }
 }
}

// Join every new opening to its nearest neighbour in the same paste surface.
// Intermediate samples only affect the contour, never add dots or surface creases.
function connect(parts){
 const count=parts.length,grains=[]
 function join(a,b,r){
  const dx=b.x-a.x,dy=b.y-a.y,n=Math.ceil(Math.hypot(dx,dy)/5)
  for(let j=1;j<n;j++){
   const t=j/n,bend=t*(1-t)*.34
   grains.push({x:a.x+dx*t-dy*bend,y:a.y+dy*t+dx*bend,r:r*(1+.28*Math.cos(t*Math.PI*2))})
  }
 }
 for(let i=0;i<count;i++){
  const p=parts[i],m=p.grains[8]
  for(const g of p.grains)join(m,g,9*Math.sqrt(p.open))
  let near=null,best=Infinity
  for(let j=0;j<i;j++){
   const q=parts[j].grains[8],d=Math.hypot(q.x-m.x,q.y-m.y)
   if(d<best){best=d;near=q}
  }
  if(near)join(m,near,Math.min(23,16+90/(best+1))*Math.sqrt(p.open))
 }
 if(grains.length)parts.push({x:0,y:0,open:1,grains,bridge:true})
}

// Draw the filling underneath so pushing it never hides an unpeeled patch.
function draw(c,b,parts,oval){
 prepare(parts,b.special.character)
 const filling=[]
 for(const p of parts)if(p.open)filling.push({...p,x:p.tear.x,y:p.tear.y})
 if(filling.length){
  connect(filling)
  paste(c,b,filling)
 }
 if(parts.some(p=>p.open<1))drawShell(c,b,parts,oval)
 if(b.kind==='sakura')require("components/squishy-canvas/cake").crumbs(c,parts)
}

function drawShell(c,b,parts,oval){
 const nodes=parts.nodes
 const px=(b.px||0)/scale,py=(b.py||0)/scale
 for(const n of nodes){
  const force=b.depth*Math.exp(-((px-n.x)**2+(py-n.y)**2)/3500)
  n.u=(b.flowX*.5-n.x*.21)*force
  n.v=(b.flowY*.5-n.y*.21)*force
 }
 c.save()
 c.beginPath()
 for(const p of parts){
  if(p.open>=1)continue
  const r=1-p.open*p.open
  p.patch.forEach((q,i)=>{
   const x=p.x+(q.x-p.x)*r,y=p.y+(q.y-p.y)*r
   if(i)c.lineTo(x,y);else c.moveTo(x,y)
  })
  c.closePath()
 }
 c.clip()
 c.scale(scale,scale)
 if(b.kind==='sakura')require("components/squishy-canvas/cake").shell(c,b,nodes)
 else plush(c,{...b,px,py,profile:b.special.character,nodes,inBag:true},oval)
 trace(c,nodes);c.clip();c.scale(1/scale,1/scale)
 c.lineJoin='round';c.lineCap='round'

 for(const p of parts){
  const t=p.tear
  if(!t||p.open>=1)continue
  const open=1-(1-p.open)**2
  c.save();c.globalAlpha=1-p.open
  for(let i=0;i<t.lines.length;i++){
   const path=t.lines[i],n=path.length-1
   const progress=Math.max(0,Math.min(1,(p.press-(i%2?.49:.08))*(i%2?2:1.25)))*n
   if(!progress)continue
   c.beginPath();c.moveTo(path[0].x,path[0].y)
   for(let j=1;j<=Math.ceil(progress);j++){
    const q=path[j-1],r=path[j],u=Math.min(1,progress-j+1)
    c.lineTo(q.x+(r.x-q.x)*u,q.y+(r.y-q.y)*u)
   }
   c.strokeStyle='#fff3d9';c.lineWidth=i%2?1.9:3;c.stroke()
   c.strokeStyle='#70372e';c.lineWidth=i%2?.85:1.45;c.stroke()
  }
  if(!open){c.restore();continue}
  c.beginPath()
  t.edge.forEach((q,j)=>{
   const r=t.spine[j<13?j:25-j]
   const x=r.x+(q.x-r.x)*open,y=r.y+(q.y-r.y)*open
   if(j)c.lineTo(x,y);else c.moveTo(x,y)
  })
  c.closePath();c.strokeStyle='#fff4db';c.lineWidth=3;c.stroke()
  c.strokeStyle='#733823b0';c.lineWidth=1.3;c.stroke()
  c.restore()
 }
 c.restore()
}
module.exports=Object.assign(draw,{step})

},
"components/squishy-canvas/clay":function(module,exports,require){
// Blend adjacent softened pieces with narrow bands inside the shared contour.
exports.connect=function(parts){
 const out=parts.filter(p=>p.open),grains=[]
 for(let i=0;i<out.length;i++){
  const p=out[i],m=p.grains[8]
  for(let j=0;j<i;j++){
   const q=out[j],n=q.grains[8],d=Math.hypot(n.x-m.x,n.y-m.y)
   if(d>1.55*(p.w+q.w))continue
   const r=Math.min(p.w,q.w)*.74*Math.min(p.open,q.open)
   for(let l=7;l<d;l+=7)grains.push({x:m.x+(n.x-m.x)*l/d,y:m.y+(n.y-m.y)*l/d,r})
  }
 }
 if(grains.length)out.push({x:0,y:0,open:1,bridge:true,grains})
 out.field=parts.field
 return out
}
exports.fold=function(c,p,k){
 const snow=k==='frost',m=p.grains[8]
 c.save();c.globalAlpha=p.open;c.lineCap='round'
 for(let i=0;i<4;i++){
  const a=p.grains[i],z=p.grains[i+4]
  const dx=(i-1.5)*p.w*.31
  for(let j=0;j<2;j++){
   c.beginPath();c.moveTo(a.x,a.y)
   c.bezierCurveTo(m.x+dx,m.y-p.h*.58+j*6,m.x-dx,m.y+p.h*.54+j*6,z.x,z.y)
   c.lineWidth=j?5:11
   c.strokeStyle=j?(snow?'#ffffffa3':'#ffe0a85c'):(snow?'#639ac12b':'#74371035')
   c.stroke()
  }
 }
 for(const g of p.grains)for(let j=0;j<6;j++){
  const a=j*2.4+g.angle,d=g.r*(.3+.11*j)
  c.fillStyle=snow?'#ffffff9e':j%2?'#88421888':'#ffdda597'
  c.fillRect(g.x+d*Math.cos(a),g.y+d*Math.sin(a),snow?1:1.8,1)
 }
 c.restore()
}

},
"components/squishy-canvas/deliArt":function(module,exports,require){
const {sin,cos,PI}=Math
module.exports=function(c,k,i,oval){
 const cream='#fff6d7',toast='#8c432a',seed='#4a2636',leaf='#518349'
 const dot=(x,y,w,h,col,a=0)=>oval(c,x,y,w,h,col,a)
 function ring(count,r,w,h,col,offset=0){
  for(let j=0;j<count;j++){
   const a=offset+2*PI*j/count
   dot(r*cos(a),r*sin(a),w,h,col,a)
  }
 }
 function scatter(n,col,w,h){
  for(let j=1;j<=n;j++){
   const a=2.4*j+i,r=.85*Math.sqrt(j/n)
   dot(r*cos(a),r*sin(a),w,h,col,j)
  }
 }
 function line(x,y,u,v,w,col){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 switch(k){
  case 'kiwi':
   ring(23,.53,.31,.033,'#f6ffbda6');ring(19,.46,.074,.034,seed);dot(0,0,.26,.38,cream);break
  case 'fig':
   dot(0,.15,.78,.74,cream);dot(0,.17,.69,.65,'#e9757e');ring(22,.47,.13,.025,'#ffcea0');scatter(19,'#ffdc85',.03,.022);break
  case 'blueberry':
   ring(5,.2,.18,.09,'#352e60',i);dot(0,0,.17,.16,'#554677');dot(-.41,-.5,.2,.09,'#ffffff9c',-.6);break
  case 'dragon':
   dot(0,0,1.09,1.07,'#fff5fc');scatter(28,seed,.035,.062);break
  case 'pear':
   scatter(38,'#c7934966',.024,.024);line(0,-.68,.1,-1,.07,toast);dot(-.18,-.71,.22,.09,leaf,.36);break
  case 'melon':
   for(let j=-5;j<=5;j++)for(const d of [-1,1])line(-1,j*.34-d,1,j*.34+d,.043,'#fcf4bdab')
   dot(0,0,.14,.12,leaf);break
  case 'passion':
   dot(0,0,.84,.84,cream);dot(0,0,.74,.74,'#ffbb2c');scatter(18,'#87441f',.064,.047);break
  case 'waffle':
   for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){
    c.fillStyle='#fff4aeac';c.fillRect(x*.36-.12,y*.36-.08,.245,.245)
    c.fillStyle='#95431880';c.fillRect(x*.36-.12,y*.36-.14,.245,.245)
   }break
  case 'lemonpie':
   ring(19,.85,.14,.12,'#ffda8a');dot(0,0,.76,.76,cream);dot(0,0,.66,.66,'#ffdd42');dot(-.22,-.33,.26,.09,'#fffac6',-.5);break
  case 'canel':
   ring(12,.71,.33,.096,'#571e1980');dot(0,0,.34,.31,'#733118');dot(-.07,-.05,.2,.14,'#f2ae5d');break
  case 'pistachio':
   dot(0,-.13,.99,.58,'#adc865');for(let j=-5;j<=5;j++)dot(j*.16,.19*sin(j*8),.04,.16,j%2?leaf:cream,j*.21);break
  case 'financier':
   for(let j=-2;j<=2;j++)dot(sin(j*8)*.32,j*.32,.33,.107,cream,j*.3);break
  case 'nougat':
   scatter(8,'#af2859',.14,.085);ring(5,.62,.15,.08,'#afbd69',i);break
  case 'palmier':
   for(const d of [-1,1]){
    c.beginPath()
    for(let j=0;j<80;j++){const a=j*.19,r=j*.0055;c.lineTo(d*(.42+r*cos(a)),-.1+r*sin(a))}
    c.lineTo(0,.79);c.lineWidth=.075;c.strokeStyle=toast;c.stroke()
   }break
  case 'octopus':
   dot(0,-.19,.85,.69,toast);for(let j=-2;j<=2;j++)line(-.73,j*.29+.12,.73,j*.29-.18,.085,cream)
   scatter(10,leaf,.066,.036);break
  case 'corn':
   dot(0,.76,.49,.3,'#fff5bb');dot(-.31,-.48,.28,.1,'#fffce5',-.4);break
  case 'dumpling':
   ring(10,.67,.32,.13,cream);dot(0,0,.47,.46,'#ed8034');ring(8,.28,.12,.1,'#ffb246');dot(.12,-.04,.15,.15,leaf);break
  case 'lotus':
   ring(8,.56,.239,.124,'#936745');ring(8,.54,.202,.1,'#ffeac9');dot(0,0,.12,.12,'#a36b45');break
  case 'edamame':
   dot(.16,.23,.39,.14,'#427645',-.51);dot(.2,.27,.36,.09,'#cdf2a2',-.51);break
  case 'tofu':
   for(let j=-2;j<=2;j++)line(-.8,j*.32+.21,.8,j*.32-.21,.09,'#a34c259e')
   scatter(10,leaf,.06,.025);break
  case 'mushroom':
   ring(29,.59,.26,.041,'#805137ac');dot(0,0,.38,.38,'#bc855c');dot(-.06,-.08,.34,.32,cream);break
 }
}

},
"components/squishy-canvas/details":function(module,exports,require){
const peel=require("components/squishy-canvas/peel")
const dough=require("components/squishy-canvas/dough")
const fillings=require("components/squishy-canvas/fillings")
const bakery=require("game/bakery")
const egg=require("components/squishy-canvas/egg")
const film=require("components/squishy-canvas/film")
const wax=require("game/wax")
const cracks=require("game/crackEngine")
const shards=require("game/particleEngine")
const cores={
 peach:['#fffcf6','#ffe3e5','#ffbccb','#df8d9d'],
 berry:['#fffef7','#fff6e2','#fbe7d8','#edacac'],
 roll:['#fffde0','#ffedb3','#f6cd83','#ba7338'],
 brick:['#b67754','#80422f','#55291d','#371712'],
 jelly:['#e6fbff','#abcff3','#d5a4e9','#9c81dc']
}
const {trace:contour,shadow}=require("game/outline")
function core(c,b,oval){
 const x=b.flowX,y=b.flowY
 const g=c.createRadialGradient(x-43,y-58,4,x,y,146)
 const colors=b.bake!=null?['#fffdf2',b.profile.colors[0],b.profile.colors[0],b.profile.colors[2]]:cores[b.kind]
 colors.forEach((v,i)=>g.addColorStop([0,.35,.77,1][i],v))
 c.save()
 if(b.kind==='jelly')c.globalAlpha=.73
 c.fillStyle=g;c.fillRect(-220,-220,440,440)
 c.translate(x,y)
 wax.wash(c,-41,-53,71,['#fffdf68c','#fffdf629','#fffdf600'])
 if(b.bake==null&&!b.bag){
  if(b.kind==='berry'){
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    oval(c,44*Math.cos(a),44*Math.sin(a),52,18,'#fffefaad',a+.6)
   }
   wax.wash(c,-6,-9,46,['#fff','#fff5e6','#ffe4d500'])
  }else if(b.kind==='brick'){
   for(let i=0;i<4;i++){
    c.beginPath();c.moveTo(-128,-88+i*44)
    c.bezierCurveTo(-25,-32+i*44,25,-136+i*44,128,-68+i*44)
    c.lineWidth=12;c.strokeStyle='#3c170e56';c.stroke()
    c.lineWidth=3;c.strokeStyle='#df936240';c.stroke()
   }
  }else if(b.kind==='roll'){
   for(let i=0;i<46;i++){
    const u=Math.sin(i*12)*124,v=Math.cos(i*5)*48+86*(u/136)**2-26
    oval(c,u,v,2+i%5,1+i%3,'#af612940',u/100)
   }
   oval(c,0,-21,77,21,'#fff7dcae')
  }
 }
 if(b.kind==='jelly'){
  for(let i=0;i<18;i++)oval(c,94*Math.sin(i*43),95*Math.cos(i*13)+Math.sin(i+b.clock*4)*3,2+i%4,2+i%4,['#ffd7f8','#fff5aa','#8e7cef','#fff'][i%4])
 }
 oval(c,-51,-53,19,4,'#ffffff88',-.62)
 oval(c,-77,-29,5,2,'#ffffff96',-.81)
 oval(c,55,52,17,3,'#ffffff8c',-.7)
 c.restore()
}
function draw(c,b,oval,dt){
 if(b.special&&b.special.foam)return require("components/squishy-canvas/plush")(c,b,oval)
 if(b.special&&b.special.wrap)return require("components/squishy-canvas/pouch")(c,b,oval)
 const {nodes,kind,depth,mat}=b
 c.clearRect(-400,-400,800,800)
 let bottom=-200,left=200,right=-200
 for(const n of nodes){
  bottom=Math.max(bottom,n.y+n.v);left=Math.min(left,n.x+n.u);right=Math.max(right,n.x+n.u)
 }
 shadow(c,(left+right)/2+6,bottom-2,(right-left)*.61,22,.62)
 shadow(c,(left+right)/2,bottom-1,(right-left)*.37,9,.44)
 contour(c,nodes)
 c.save();c.clip()
 const base=c.createRadialGradient(-52,-66,5,0,0,145)
 const palette=b.profile?b.profile.colors:['#ffded3','#ffb5b9','#e88394','#c16175']
 palette.forEach((s,i)=>base.addColorStop(i/3,s))
 const liquid=kind==='egg'&&b.soft
 if(liquid&&!b.peel)c.globalAlpha=Math.max(0,1-b.time/.48)
 c.fillStyle=base;c.fillRect(-240,-240,480,480)
 c.globalAlpha=1
 if(!b.soft){
  if(b.bag){
   core(c,b,oval)
   for(let i=0;i<20;i++){
    let x=88*Math.sin(i*42)+b.flowX*.5,y=80*Math.cos(7*i)+b.flowY*.5
    const d=Math.hypot(x-b.px,y-b.py)||1
    const push=b.depth*Math.exp(-d*d/2500)*.78
    x+=(x-(b.px||0))*push;y+=(y-(b.py||0))*push
    wax.wash(c,x,y,24+i%4*4,['#fff7e6','#ffc2ce','#ef96ab67','#c2759400'])
   }
  }else if(b.bake!=null){
   c.save();c.scale(1.18,1.18);bakery.surface(c,b.bake);c.restore()
  }else if(b.special)fillings.shell(c,b,oval)
  else wax.shell(c,b.skin,b)
 }else{
  const opening=!b.peel&&b.film&&!b.bag&&b.time<.48
  if(opening){
   if(liquid)c.globalAlpha=1-b.time/.48
   if(b.special)fillings.shell(c,b,oval)
   else if(!b.bag)wax.shell(c,b.skin,b)
   c.globalAlpha=1
   c.save()
   c.beginPath()
   for(let i=0;i<42;i++){
    const a=i*Math.PI/21,r=(b.time/.48)*(328+18*Math.sin(7*a)+11*Math.cos(11*a))
    c.lineTo(b.holeX+Math.cos(a)*r,b.holeY+Math.sin(a)*r)
   }
   c.closePath();c.strokeStyle='#fff8dfcc';c.lineWidth=3;c.stroke();c.clip()
  }
  const right=nodes[32],left=nodes[96]
  c.save();c.translate((right.u+left.u)*.34,(nodes[0].v+nodes[64].v)*.34)
  if(b.dough&&b.dough.snow){
   peel.paint(c,b)
   dough.surface(c,b,oval)
  }
  else if(liquid)egg.draw(c,b,oval)
  else if(b.special)fillings.core(c,b,oval)
  else core(c,b,oval)
  c.restore()
  if(b.peel&&!(b.dough&&b.dough.snow)&&b.time<.38){
   c.save();c.globalAlpha=(1-b.time/.38)**2;peel.paint(c,b);c.restore()
  }
  if(!b.dough||!b.dough.snow)dough.surface(c,b,oval)
  if(liquid&&b.dough)egg.seep(c,b,oval)
  if(opening)c.restore()
 }
 if(b.peel&&!b.soft)peel.paint(c,b)
 if(liquid){contour(c,nodes);c.strokeStyle='#bc753655';c.lineWidth=3;c.stroke()}
 if(depth>.002&&!(b.peel&&b.peel.lock))wax.relief(c,b.px,b.py,(b.soft?62:31+mat.shell[2]*.49)*Math.sqrt(depth),depth)
 if(!b.peel&&!b.soft&&!b.film)cracks.draw(c,b.lines,b.progress,mat.ink)
 c.restore()
 if(b.bag)film.pouch(c,b,oval)
 if(b.film&&!b.bag&&!b.peel){
  contour(c,nodes);c.save();c.clip();film.tension(c,b);c.restore()
 }
 if(b.special&&b.soft&&!(b.dough&&b.dough.snow))fillings.burst(c,b,oval)
 if(b.peel)peel.flakes(c,b)
 if(b.pieces.length)shards.draw(c,b.pieces,dt,b.time)
}
module.exports=draw

},
"components/squishy-canvas/dough":function(module,exports,require){
// Light, body, folded shadow, pore count, threads, brush softness.
const materials={
 egg:['#ffffff','#fff5e2','#debfa1',96,6,.38],
 peach:['#fff9ec','#ffd1d1','#bc576c',85,6,.32],
 berry:['#fffff6','#ffe7dd','#d28e92',55,7,.36],
 brick:['#dc956a','#89432f','#361422',24,4,.42],
 roll:['#ffffeb','#ffe692','#c48244',145,6,.32],
 jelly:['#f6faff','#c2c4ff','#7355b2',15,4,.17],
 yam:['#fff2b2','#ffcd53','#ac561f',195,7,.44],
 tea:['#ffede4','#cc8083','#69263d',55,8,.41],
 comb:['#fff7b7','#ffc24d','#9e4e1e',90,5,.24],
 puff:['#fffaff','#ffe1f3','#ae80b6',180,9,.48],
 cookie:['#fffdf0','#ffe6bd','#b07854',135,5,.35],
 snow:['#fdfbff','#d3d3ff','#7665aa',106,6,.23]
}
const {sin,cos,exp,hypot,PI}=Math
function create(b){
 const m=materials[b.kind]
 if(!m||b.bag||b.bake!=null)return null
 // Work in material coordinates: each stroke starts from the last sculpted shape.
 for(const n of b.nodes){
  n.x+=n.u;n.y+=n.v;n.u=n.v=n.du=n.dv=0
 }
 const grains=Array.from({length:m[3]},()=>({x:Math.random()*246-123,y:Math.random()*228-114,r:.45+Math.random()*1.65}))
 const folds=Array.from({length:6},()=>({x:Math.random()*154-77,y:Math.random()*136-68,a:Math.random()*PI,r:Math.random(),strength:.38}))
 const state={m,folds,grains,marks:[],touch:null}
 if(b.kind!=='jelly'){
  state.snow=true
  state.tufts=[]
  if(b.kind==='egg')state.seep={x:b.holeX*.38,y:b.holeY*.32,pressure:0,mixed:0}
 }
 return state
}
function deform(b,x,y,dx,dy,press){
 const s=b.dough
 const radius=s.snow?63:37+s.m[5]*46
 const move=p=>{
  const u=p.x-x,v=p.y-y,q=(u*u+v*v)/(radius*radius)
  const w=exp(-q)
  // The outer shoulder bulges slightly as the material under the finger moves.
  const spread=press*exp(-q*.58)+.003*(u*dx+v*dy)/radius*w
  p.x+=(dx*.94*w+u*spread)
  p.y+=(dy*.94*w+v*spread)
  if(Math.abs(p.x)>151)p.x=Math.sign(p.x)*(151+15*Math.tanh((Math.abs(p.x)-151)/15))
  if(Math.abs(p.y)>151)p.y=Math.sign(p.y)*(151+15*Math.tanh((Math.abs(p.y)-151)/15))
 }
 for(const n of b.nodes)move(n)
 if(s.snow){
  for(const p of s.tufts){
   move(p)
   for(const g of p.grains)move(g)
  }
  if(s.seep){
   const o=s.seep
   o.pressure=Math.min(1,o.pressure+press*1.6+Math.hypot(dx,dy)*.001)
   if(o.pulp)for(const g of o.pulp)move(g)
   else move(o)
  }
 }else for(const n of s.grains)move(n)
 for(const n of s.folds)move(n)
 for(const n of s.marks)move(n)
}
// Re-space contour samples along the sculpted edge only during a stroke.
function resample(nodes){
 const lengths=[0]
 for(let i=0;i<nodes.length;i++){
  const a=nodes[i],b=nodes[(i+1)%nodes.length]
  lengths.push(lengths[i]+hypot(a.x-b.x,a.y-b.y))
 }
 const old=nodes.map(n=>({x:n.x,y:n.y}))
 let k=0
 for(let i=0;i<nodes.length;i++){
  const arc=i*lengths[nodes.length]/nodes.length
  while(k<nodes.length-1&&lengths[k+1]<arc)k++
  const t=(arc-lengths[k])/Math.max(1e-8,lengths[k+1]-lengths[k])
  const a=old[k],b=old[(k+1)%nodes.length]
  nodes[i].x=a.x+(b.x-a.x)*t;nodes[i].y=a.y+(b.y-a.y)*t
 }
}
function step(b,dt){
 const s=b.dough,f=b.finger
 if(!s||!f)return
 const fresh=f!==s.touch
 if(fresh){
  s.canMix=b.time>=3.45;s.touch=f;s.x=f.x0;s.y=f.y0;s.force=0
  s.mark={x:s.x,y:s.y,r:18,p:.25}
  s.marks.push(s.mark)
  if(s.marks.length>10)s.marks.shift()
  s.fold={x:s.x,y:s.y,a:Math.random()*PI,r:.2,strength:.64}
  s.folds.push(s.fold)
  if(s.folds.length>16)s.folds.shift()
 }
 const u=f.x-s.x,v=f.y-s.y,length=hypot(u,v)
 const steps=Math.max(1,Math.ceil(length/6))
 if(s.snow){
  const count=Math.max(1,Math.ceil(length/13))
  for(let j=1;j<=count;j++){
   const x=s.x+u*j/count,y=s.y+v*j/count
   const dose=(fresh?.26:0)+dt*1.16/count+length*.019/count
   if(dose>0)soften(b,x,y,dose)
  }
 }
 const pressure=Math.max(0,b.power-s.force)
 if(length<.01&&pressure<.001)return
 s.force+=pressure
 for(let i=0;i<steps;i++)deform(b,s.x+u*i/steps,s.y+v*i/steps,u/steps,v/steps,pressure*.13/steps)
 s.distance=(s.distance||0)+length
 if(s.distance>33){resample(b.nodes);s.distance=0}
 s.mark.p=s.force;s.mark.r=21+16*s.force
 if(length>1){
  s.fold.a=Math.atan2(v,u)
  s.fold.r=Math.min(1,s.fold.r+length*.009)
  if(hypot(s.fold.x-f.x,s.fold.y-f.y)>24){
   s.fold={x:f.x,y:f.y,a:s.fold.a,r:.25,strength:.67}
   s.folds.push(s.fold)
   if(s.folds.length>16)s.folds.shift()
  }
 }
 s.x=f.x;s.y=f.y
}
// A soft crease has a shadow on the inside and a broad, raised lip.
function crease(c,x,y,a,w,h,m,strength,bend){
 c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=strength
 const g=c.createLinearGradient(0,-h,0,h)
 ;[m[2]+'00',m[2]+'96',m[1],m[0],m[0]+'00'].forEach((v,i)=>g.addColorStop([0,.32,.45,.68,1][i],v))
 c.fillStyle=g;c.beginPath();c.moveTo(-w,0)
 c.bezierCurveTo(-w*.48,-h*1.26,w*.33,-h*1.1+bend,w,0)
 c.bezierCurveTo(w*.44,h*1.25+bend,-w*.58,h*1.38,-w,0)
 c.fill();c.restore()
}
function surface(c,b,oval){
 const s=b.dough
 if(!s)return
 const {m}=s
 c.save()
 if(s.snow){
  if(s.seep&&s.seep.pulp){
   const o=s.seep
   require("components/squishy-canvas/filling").paint(c,{x:o.x,y:o.y,open:o.mixed,grains:o.pulp,fill:{texture:'snow',colors:['#fff3b5','#ffbd51','#eb8118']}})
  }
  for(const p of s.tufts)if(!p.gold)tuft(c,p,b.clock)
 }else{
 for(const f of s.folds)crease(c,f.x,f.y,f.a,19+40*f.r,12+10*f.r,m,f.strength,10*sin(f.a*3))
 for(const g of s.grains){
  c.globalAlpha=.39;oval(c,g.x,g.y+.7,g.r,g.r*.66,m[0],g.x*.1)
  c.globalAlpha=.25;oval(c,g.x,g.y,g.r,g.r*.66,m[2],g.x*.1)
 }
 }
 for(const mark of s.marks){
  const {x,y,r,p}=mark
  const g=c.createRadialGradient(x-4,y-5,1,x,y,r)
  ;[m[2],m[2]+'bf',m[1]+'66',m[0]+'ab',m[0]+'00'].forEach((color,i)=>g.addColorStop(i/4,color))
  c.globalAlpha=p*(s.snow?.34:.73);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 if(s.snow){c.restore();return}
 // Fine strands become shallow ridges in the clay, held in the last drag direction.
 for(const f of s.folds){
  if(f.r<.5)continue
  c.save();c.translate(f.x,f.y);c.rotate(f.a);c.globalAlpha=.47
  for(let j=0;j<m[4];j++){
   const y=(j-m[4]/2)*3
   c.beginPath();c.moveTo(-29,y);c.quadraticCurveTo(-4,y*.35+sin(j)*4,31,y*.74)
   c.strokeStyle=j%2?m[0]:m[1];c.lineWidth=.7+1.4*f.r;c.stroke()
  }
  c.restore()
 }
 c.restore()
}
module.exports={create,step,surface}

// Persistent strokes in material coordinates. Repeated presses grow only the nearby tuft.
function soften(b,x,y,dose){
 const s=b.dough,o=s.seep
 let gold=false
 if(o&&s.canMix&&o.mixed<1){
  const dx=x-o.x,dy=y-o.y
  const hit=b.eggType===1?[-1,1].some(a=>hypot(dx-a*19,dy-a*42-6)<41):hypot(dx,dy-6)<65
  if(hit||(dy>0&&dy<104&&Math.abs(dx)<26)){
   gold=true
   o.mixed=Math.min(1,o.mixed+dose*.63)
   // Keep a broad yolk-coloured base as liquid is absorbed.
   if(!o.pulp){
    o.pulp=[]
    for(let i=0;i<9;i++){
     const a=i*PI/4
     o.pulp.push({x:o.x+36*cos(a),y:o.y+(i===8?76:40*sin(a)+8),r:22})
    }
   }
  }
 }
 let p=s.tufts.find(q=>q.gold===gold&&hypot(x-q.x,y-q.y)<19)
 if(!p){
  if(s.tufts.length>=96){
   p=s.tufts.reduce((a,z)=>hypot(a.x-x,a.y-y)<hypot(z.x-x,z.y-y)?a:z)
  }else{
   const colors=gold?['#fff3ae','#ffb330','#ea7718']:s.m.slice(0,3)
   p={x,y,gold,open:0,fill:{colors,texture:'snow'},grains:[]}
   for(let i=0;i<9;i++){
    const a=i*PI/4+x*.12,r=i===8?0:16+3*sin(i*23+y)
    p.grains.push({x:x+r*cos(a),y:y+r*sin(a),r:13+2*cos(i)})
   }
   s.tufts.push(p)
  }
 }
 p.open=Math.min(1,p.open+dose)
}
function tuft(c,p,clock){
 const u=Math.sqrt(p.open)
 require("components/squishy-canvas/filling").paint(c,p)
 for(let i=0;i<3;i++){
  const g=p.grains[i*3]
  require("components/squishy-canvas/starCloud").jewel(c,p.x+(g.x-p.x)*u,p.y+(g.y-p.y)*u,u*(1.8+.75*sin(clock*3+i+p.x)),4)
 }
}
module.exports.tuft=tuft

},
"components/squishy-canvas/egg":function(module,exports,require){
// Cumulative odds. Roll once on rupture, never while repainting.
const types=[
 [0.60,'单黄蛋'],[0.85,'双黄蛋'],[0.95,'坏蛋'],
 [0.99,'松花蛋'],[1,'星辰蛋']
]
function pick(u=Math.random()){return types.findIndex(t=>u<t[0])}
function label(i){return (i>=3?'隐藏款 · ':'')+types[i][1]}
const orange=['#ffcb46','#ff9009','#f66100','#b53702','#ffb429']
const palettes=[orange,orange,['#b7ae66','#817635','#575029','#40371c','#968948'],
 ['#a1ac83','#677451','#314840','#142620','#94722e'],
 ['#fff4bb','#60dcff','#7967ec','#30206b','#dfacff']]
function stops(g,a){
 a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g
}
function decoration(c,i){
 for(let k=0;k<9;k++){
  c.save()
  c.rotate(k*2.4);c.translate(17+4*k,0)
  c.beginPath()
  if(i===3){
   for(let j=0;j<6;j++){
    c.rotate(Math.PI/3);c.moveTo(0,0);c.lineTo(0,10)
    c.moveTo(-3,7);c.lineTo(0,4);c.lineTo(3,7)
   }
   c.strokeStyle='#fff5ceae';c.lineWidth=.8;c.stroke()
  }else{
   for(let j=0;j<8;j++){
    const r=j%2?1.6:4+k%4
    c.lineTo(r*Math.cos(j*Math.PI/4),r*Math.sin(j*Math.PI/4))
   }
   c.fillStyle='#fff7cc';c.fill()
  }
  c.restore()
 }
}
function yolk(c,b,oval,side,pulse){
 const i=b.eggType,dx=b.flowX,dy=b.flowY
 c.save()
 c.translate(dx*.56+side*19,dy*.56+side*42+6+pulse*12)
 const size=side?.62:1
 c.scale(size*(1+b.depth*.1),size*(1+Math.abs(dy)*.004-b.depth*.11))
 c.beginPath()
 for(let j=0;j<80;j++){
  const a=j*Math.PI/40
  const r=65+3*Math.sin(3*a+b.time*4)*pulse+2*Math.cos(5*a)+1.6*Math.sin(8*a)
  const pull=Math.pow(Math.max(0,(dx*Math.cos(a)+dy*Math.sin(a))/46),3)
  c.lineTo(r*Math.cos(a)+dx*pull*.65,r*Math.sin(a)+dy*pull*.65+9*pull)
 }
 c.closePath()
 c.fillStyle=stops(c.createRadialGradient(-24,-30,1,0,0,71),palettes[i])
 c.fill();c.clip()
 oval(c,7,38,49,19,'#ffcb502e',-.28)
 if(i>=3)decoration(c,i)
 for(let j=0;j<22;j++){
  const x=53*Math.sin(j*34),y=52*Math.cos(j*21),r=.6+j%4*.36
  oval(c,x,y,r,r,'#72381233');oval(c,x-.3,y-.5,r*.65,r*.48,'#fffbe896')
 }
 oval(c,-28,-41,17,4.6,'#ffffffbc',-.52)
 oval(c,-48,-23,4,2.6,'#ffffffeb',-.94)
 oval(c,43,27,13,1.8,'#fffde1ae',-.95)
 c.restore()
}
function draw(c,b,oval){
 const i=b.eggType
 const pulse=Math.sin(Math.min(1,b.time/1.3)*Math.PI)
 const tint=i===3?'#995117af':i===4?'#9985ed78':i===2?'#94885480':'#ffbd5459'
 c.fillStyle=stops(c.createRadialGradient(-12,-8,14,0,0,128),
 ['#ffffff19',tint,'#ffffff73',tint,'#97562688'])
 c.fillRect(-240,-240,480,480)
 c.save()
 c.translate(b.flowX*.34,b.flowY*.34)
 for(let j=0;j<28;j++){
  const x=83*Math.sin(j*17),y=102*Math.cos(j*23),r=1+j%5*.7
  oval(c,x,y,r,r,'#a25a282d')
  oval(c,x-.4,y-.7,r*.7,r*.58,'#fffef2db')
 }
 if(i>=3){c.save();c.scale(1.52,1.86);decoration(c,i);c.restore()}
 c.restore()
 if(i===1){yolk(c,b,oval,-1,pulse);yolk(c,b,oval,1,pulse)}
 else yolk(c,b,oval,0,pulse)
 // Curved reflections along the moving albumen.
 for(const s of [-1,1]){
  c.beginPath();c.moveTo(s*37,-89)
  c.bezierCurveTo(s*83,-63,s*98+b.flowX*.32,26,s*68,67)
  c.strokeStyle='#ffffffab';c.lineWidth=s<0?3:1.6;c.stroke()
 }
 // Broken ivory shell cups the liquid as the opening widens.
 const h=80+10*pulse+b.flowY*.45
 c.beginPath();c.moveTo(-170,170)
 for(let j=-12;j<=12;j++)c.lineTo(j*10,h-j*j*.35+7*Math.sin(31*j+1)+5*Math.cos(13*j))
 c.lineTo(170,170);c.closePath()
 c.strokeStyle='#fffdf0';c.lineWidth=4;c.stroke()
 c.fillStyle=stops(c.createLinearGradient(-100,70,100,120),['#c99677','#fffdf3','#ffebd1','#d69e77'])
 c.fill()
}
module.exports={pick,label,draw}

// The syrup emerges from a sculpted point and remains inside the egg contour.
module.exports.seep=function(c,b,oval){
 const o=b.dough.seep
 const t=Math.max(0,Math.min(1,(b.time-.25)/3.2))
 if(!t)return
 const u=t*t*(3-2*t),i=b.eggType
 c.save();c.globalAlpha=1-o.mixed;c.translate(o.x,o.y)
 const size=(.84+.19*o.pressure)*Math.sqrt(u)
 c.scale(size,size)
 const drop=51*u+15*o.pressure
 c.beginPath();c.moveTo(-35,0)
 c.bezierCurveTo(-1,26,-45,drop+43,-3,drop+49)
 c.bezierCurveTo(44,drop+51,4,34,26,0)
 c.fillStyle=stops(c.createLinearGradient(-18,0,18,0),i<2?['#ed7809','#ffbe29','#ff9407','#ec6106']:palettes[i])
 c.fill()
 oval(c,-6,drop+35,3,7,'#fffcdac7',.16)
 const pulse=.52*Math.sin(Math.PI*u)
 if(i===1){yolk(c,b,oval,-1,pulse);yolk(c,b,oval,1,pulse)}
 else yolk(c,b,oval,0,pulse)
 c.restore()
 for(const p of b.dough.tufts)if(p.gold)require("components/squishy-canvas/dough").tuft(c,p,b.clock)
}

},
"components/squishy-canvas/filling":function(module,exports,require){
// Shell palette, press resistance, paste grip, spread and texture
const types={
 mist:['fffdfd e9e3ff bca5ed',1.09,1.04,0,'snow'],
 noodle:['fff9c0 ffc956 cb681c',1.15,1.35,12,'strand'],
 sausage:['ff9b75 db3630 851828',1.42,.83,15,'mash'],
 white:['ffffff fff3da e3bf88',.94,1.2,18,'silk'],
 yolk:['ffdc71 ff8913 c64604',.64,1.32,46,'liquid'],
 fish:['fff6f3 ff94ae e85785',1.1,1.04,13,'coil'],
 corn:['fffaa8 ffcd13 dc8000',.78,.76,10,'crumb'],
 blue:['ecffff 39c7f1 1474b3',.85,1.17,43,'bubble'],
 pearl:['ffffff fff3dc d9b88c',1.05,.81,14,'silk'],
 lemon:['fffda8 ffdf31 d9950c',.73,1.1,36,'liquid'],
 ice:['ffffff e6f7ff 99c9ee',.93,.68,12,'snow'],
 heart:['ffffff fff9ed ebca9a',1.2,1.29,20,'strand']
}
exports.setup=(a,names)=>{
 a.forEach((p,i)=>{
  const name=names[i], [colors,hold,grip,spread,texture]=types[name]
  p.fill={name,colors:colors.split(' ').map(x=>'#'+x),hold,grip,spread,texture}
 })
 return a
}
exports.paint=function(c,p){
 const {colors:[l,m,d],texture:t}=p.fill
 const center=p.grains[8],u=Math.sqrt(p.open)
 c.save();c.globalAlpha=u
 for(let i=0;i<9;i++){
  const g=p.grains[i],x=p.x+(g.x-p.x)*u,y=p.y+(g.y-p.y)*u,r=g.r*u*1.85
  const grad=c.createRadialGradient(x-r*.2,y-r*.25,0,x,y,r)
  grad.addColorStop(0,l);grad.addColorStop(.42,m);grad.addColorStop(.72,m+'df');grad.addColorStop(1,d+'00')
  c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r)
 }
 for(let i=0;i<8;i++){
  const g=p.grains[i],z=p.grains[(i+(p.ring?1:4))%8]
  const x=g.x,y=g.y,r=g.r
  if(['strand','silk','coil'].includes(t)){
   c.beginPath();c.moveTo(x,y)
   const bend=t==='coil'?17:t==='strand'?11:5
   if(p.ring)c.lineTo(z.x,z.y);else c.bezierCurveTo(center.x+bend,center.y-r,center.x-bend,center.y+r,z.x,z.y)
   c.lineCap='round';c.strokeStyle=d+'80';c.lineWidth=t==='silk'?7:4;c.stroke()
   c.strokeStyle=l;c.lineWidth=t==='strand'?2.6:1.6;c.stroke()
  }else{
   const wet=t==='bubble'||t==='liquid'
   for(let j=0;j<(wet?1:6);j++){
    const a=j*2.4+i
    c.beginPath();c.arc(x+r*.54*Math.cos(a),y+r*.54*Math.sin(a),wet?r*.28:1.1+j*.33,wet?.94*Math.PI:0,t==='liquid'?4.65:6.284)
    if(wet){c.strokeStyle=l;c.lineWidth=t==='bubble'?1:2;c.stroke()}
    else{c.fillStyle=(j%2||t==='snow'?l:d)+'99';c.fill()}
   }
  }
 }
 c.restore()
}

},
"components/squishy-canvas/fillings":function(module,exports,require){
const {wash}=require("game/wax")
const {sin,cos,PI,exp}=Math
const TAU=2*PI
function stripe(c,x,y,X,Y,u,v,color,w){
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(X,Y,u,v)
 c.lineWidth=w;c.strokeStyle=color;c.lineCap='round';c.stroke()
}
function cells(c,b,open){
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
  const x=i*31+j%2*15.5,y=j*27
  if(x*x+y*y>15100)continue
  const press=open?b.depth*exp(-((b.px-x)**2+(b.py-y)**2)/1480):0
  const r=open?12-9*press:15
  c.beginPath()
  for(let k=0;k<6;k++)c.lineTo(x+sin(k*PI/3)*r,y+cos(k*PI/3)*r)
  c.closePath();c.lineWidth=open?3:1.6;c.strokeStyle=open?'#fff0a6':'#a955225f';c.stroke()
  c.fillStyle=open?'#b75c1ba6':'#ffe3993a';c.fill()
 }
}
function specks(c,oval,n,r,color,sz){
 for(let i=0;i<n;i++){
  const a=i*2.39996,d=r*Math.sqrt((i+.5)/n)
  oval(c,cos(a)*d,sin(a)*d,sz*(.5+i%3*.3),sz*.4,color,a)
 }
}
function shell(c,b,oval){
 const k=b.kind
 c.save()
 c.translate(b.flowX*.36,b.flowY*.36)
 if(k==='yam'){
  for(let i=0;i<9;i++){
   const x=102*sin(i*3.82),y=55*cos(i*7)+x*.14
   stripe(c,x-10,y-2,x,y+3,x+8,y,'#60203a65',1.6)
   stripe(c,x-5,y,x,y+3,x+5,y+2,'#ffe39469',1)
  }
  stripe(c,-65,-27,-25,-34,58,8,'#692337',6)
  stripe(c,-64,-27,-24,-31,58,8,'#ffca61',3)
 }else if(k==='comb')cells(c,b,false)
 else if(k==='tea'){
  specks(c,oval,105,116,'#fffcea67',2)
  for(const s of [-1,1])oval(c,12*s,-54,19,8,s<0?'#799648':'#69863e',-s*.55)
 }else if(k==='cookie'){
  specks(c,oval,150,115,'#85472252',1.5)
  for(let i=0;i<17;i++){
   const d=22*Math.sqrt(i+1),x=d*cos(i*2.4),y=d*sin(i*2.4)
   oval(c,x,y,8+i%4,7,'#693929',i)
   oval(c,x-2,y-2,4,2,'#af7756',-.4)
  }
 }else if(k==='puff'){
  for(let i=-2;i<=2;i++)stripe(c,-140,i*74-54,0,i*74+45,140,i*74-24,'#fffaf199',32)
 }else specks(c,oval,360,118,'#ffffffc9',3.4)
 wash(c,-53,-57,96,['#fffdf052','#fffaf625','#ffffff00'])
 c.restore()
}
const tones={
 yam:['#fff3a4','#ffc550','#cd6824'],tea:['#fffbec','#fff7d8','#99b561'],
 cookie:['#fffcf3','#fff2d4','#dbac77'],comb:['#fff6be','#ffca66','#bb6822'],
 puff:['#fffdfd','#f6e5ff','#c3aadf'],snow:['#e8e5ff','#b9b1f4','#7869b8']
}
function core(c,b,oval){
 const k=b.kind,t=b.time,dx=b.flowX,dy=b.flowY
 const bloom=1-Math.exp(-t*7)
 const g=c.createRadialGradient(-38+dx,-42+dy,0,0,0,139)
 tones[k].forEach((v,i)=>g.addColorStop(i*.5,v))
 c.fillStyle=g;c.fillRect(-230,-230,460,460)
 c.save();c.translate(dx*.53,dy*.53)
 if(k==='yam'||k==='puff'){
  const yam=k==='yam'
  // Soft clumps flatten under the contact, then slowly refill.
  for(let i=yam?61:19;i>=0;i--){
   const a=i*2.4,d=Math.sqrt(i)*(yam?16:27)
   const x=d*cos(a),y=d*sin(a)*(yam?.73:1)+(yam?x*.16:0)
   const pressure=b.depth*exp(-((x-b.px)**2+(y-b.py)**2)/2000)
   c.save();c.translate(x+dx*pressure*.36,y+dy*pressure*.36)
   c.scale(1+.22*pressure,1-.52*pressure)
   const size=(yam?19+i%8:44+i%5)*(.52+.48*bloom)
   wash(c,-3,-4,size,yam?['#fff4aece','#ffd56a99','#db7d2833','#de8e2400']:['#fff','#fff6fdba','#ccade638','#ae8ec900'])
   c.restore()
  }
  if(yam){
   specks(c,oval,185,122,'#a660234c',1.7)
   for(const s of [-1,1]){
    const y=s*(17+57*bloom)
    stripe(c,-150,y-35,-12,y+s*22,150,y+22,'#90344c',23)
    stripe(c,-150,y-35,-12,y+s*22,150,y+22,'#d77a56',5)
   }
  }
 }else if(k==='tea'){
  c.scale(.34+.66*bloom+Math.abs(dx)/105,.38+.62*bloom+Math.abs(dy)/110)
  oval(c,0,0,68,52,'#883d51')
  for(let i=0;i<32;i++){
   const a=i*2.4,d=10*Math.sqrt(i)
   oval(c,d*cos(a),.73*d*sin(a),10,7,i%3?'#a55864':'#c97b80',a)
  }
  for(const side of [-1,1])stripe(c,-86,side*22,dx,side*(84-b.depth*57),89,side*25,'#fffbeddd',7)
 }else if(k==='cookie'){
  const r=109-15*b.depth
  for(let i=0;i<16;i++){
   const a=TAU*i/16
   oval(c,r*cos(a),r*sin(a),20,11,'#bb733f',a)
  }
  specks(c,oval,57,89,'#704130',4)
  specks(c,oval,70,94,'#b67743',2)
 }else if(k==='comb')cells(c,b,true)
 else if(k==='snow'){
  for(let i=0;i<11;i++){
   const a=i*2.4,r=Math.sqrt(i)*24
   const x=r*cos(a),y=r*sin(a)+6*sin(t*11+i)*exp(-t*2)
   wash(c,x,y,28,['#b7b4fc','#7c75c7','#473c9055','#62558100'])
   oval(c,x-6,y-10,5,2,'#fffaffaa',-.55)
  }
  specks(c,oval,88,113,'#fffdf7cf',3)
 }
 c.restore()
}
function burst(c,b,oval){
 const t=b.time
 if(t>=1.15)return
 c.save();c.globalAlpha=Math.max(0,1-t/.99)
 if(b.kind==='yam'){
  for(let i=0;i<4;i++){
   const y=-52-t*88-i*8,x=(i-1.5)*32+8*sin(t*6+i)
   stripe(c,x,y,x+17,y-16,x+5,y-30,'#fffcf6c7',4)
  }
 }else if(b.kind==='puff'||b.kind==='snow'){
  for(let i=0;i<26;i++){
   const d=63+84*t,a=i*2.4
   oval(c,d*cos(a),d*sin(a)+(b.kind==='snow'?42:-34)*t,2+i%4,2+i%4,'#fffdf7c9')
  }
 }
 c.restore()
}
module.exports={shell,core,burst}

},
"components/squishy-canvas/film":function(module,exports,require){
// Flexible seams are anchored at both ends, with local creases at the fingertip.
function pouch(c,b,oval){
 c.save()
 const dx=b.flowX*.38,dy=b.flowY*.38
 c.translate(dx,dy)
 c.beginPath();c.moveTo(-122,-137)
 c.quadraticCurveTo(0,-144,122,-136)
 c.bezierCurveTo(110,-60,135,41,119,137)
 c.lineTo(-120,137);c.bezierCurveTo(-140,42,-107,-61,-122,-137)
 c.closePath()
 const g=c.createLinearGradient(-127,-88,132,67)
 ;['#958e933b','#ffffff99','#ffffff12','#cbc4bc22','#ffffff69','#96929e44'].forEach((v,i)=>g.addColorStop(i/5,v))
 c.fillStyle=g;c.fill();c.strokeStyle='#9d8b885e';c.lineWidth=1;c.stroke()
 c.clip()
 for(const sign of [-1,1]){
  c.fillStyle='#fffdfc99';c.fillRect(-126,sign*129-8,252,16)
  for(let i=-123;i<126;i+=3){
   c.fillStyle='#897a7647';c.fillRect(i,sign*129-6,1,12)
  }
  for(let j=0;j<3;j++){
   c.fillStyle=j%2?'#ffffffca':'#836e6e52'
   c.fillRect(-125,sign*(118+j*2),250,1)
  }
  for(let j=0;j<19;j++){
   const x=-117+j*13
   c.beginPath();c.moveTo(x,sign*118)
   c.lineTo(x*.83+Math.sin(j)*9,sign*(67+35*Math.sin(j*7))+dy)
   c.lineTo(x+6,sign*119);c.fillStyle=j%3?'#ffffff58':'#867e812b';c.fill()
  }
 }
 for(let i=0;i<6;i++){
  const x=(i<3?-1:1)*(91+i%3*9)
  c.beginPath();c.moveTo(x,-117);c.bezierCurveTo(x+18,-33,x-17,27,x,118)
  c.strokeStyle=i%2?'#fffeffbd':'#94879245';c.lineWidth=i%3+1;c.stroke()
 }
 c.restore()
}
function tension(c,b){
 if(b.soft&&b.time>.55||!b.depth&&!b.soft)return
 const fade=b.soft?1-b.time/.55:b.depth
 c.save();c.translate(b.soft?b.holeX:b.px,b.soft?b.holeY:b.py)
 c.globalAlpha=fade
 for(let i=0;i<13;i++){
  const r=44+28*Math.sin(i*7)
  c.rotate(.483)
  c.beginPath();c.moveTo(13,0);c.lineTo(r+30,6);c.lineTo(33,3)
  c.fillStyle=i%2?'#fffefaaf':'#6544544c';c.fill()
 }
 if(b.soft){
  c.beginPath()
  for(let i=0;i<30;i++){
   const a=i*.20944,r=(1-fade)*(53+7*Math.sin(i*4))
   c.lineTo(r*Math.cos(a),r*Math.sin(a))
  }
  c.closePath();c.lineWidth=3;c.strokeStyle='#ffffffc9';c.stroke()
 }
 c.restore()
}
module.exports={pouch,tension}

},
"components/squishy-canvas/gift":function(module,exports,require){
const {cos,sin,PI}=Math
const cream=['#fffef6','#fff4da','#d3ac85'],snow=['#fff','#f7fbff','#9bc0dd'],berry=['#ffad88','#e92841','#880d29'],cocoa=['#bd7950','#72331f','#301415'],biscuit=['#ffd687','#d38736','#94431c'],mint=['#9cd9ae','#4c9469','#194d38']
function dot(c,x,y,r,col){
 c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill()
}
function ball(c,x,y,w,h,p,a=0){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w,h)
 const g=c.createRadialGradient(-.34,-.45,0,0,0,1)
 p.forEach((col,i)=>g.addColorStop(i/(p.length-1),col))
 dot(c,0,0,1,g);c.restore()
}
function line(c,col,w,fn){
 c.beginPath();fn();c.lineCap='round';c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
exports.bow=function(c,b,x,y){
 if(b.kind==='aurora')return lace(c,x,y)
 const p={frost:snow,nectar:berry,sakura:mint,orbit:biscuit,aurora:cream}[b.kind]
 c.save();c.translate(x,y+4);c.rotate(-.1)
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  const g=c.createLinearGradient(0,-20,0,16)
  p.forEach((col,i)=>g.addColorStop(i/(p.length-1),col))
  c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(48,12);c.lineTo(36,16);c.lineTo(39,25);c.lineTo(0,6);c.fill()
  line(c,g,10,()=>{c.moveTo(0,0);c.bezierCurveTo(57,-45,53,19,0,0)})
  line(c,'#ffe6ad',1,()=>{c.moveTo(0,0);c.bezierCurveTo(57,-45,53,19,0,0)})
  c.restore()
 }
 ball(c,0,0,11,8,p);dot(c,-2,-2,3,'#ffdf94');c.restore()
}
function face(c,frost){
 for(const x of [-14,14]){
  dot(c,x,-4,3.8,'#40241d');dot(c,x-1,-5,1,'white')
  ball(c,x*1.5,4,6,3,['#ffd3c2','#f79b86','#e27c68'])
 }
 if(frost)ball(c,3,2,8,4,biscuit,.24)
 else line(c,'#fff9dd',3,()=>c.arc(0,3,9,.24,PI-.24))
}
function piece(c,k,i,p){
 const r=p.w
 c.scale(1,p.h/r)
 if(k==='frost'){
  ball(c,0,0,r,r,i>1?['#c3fcff','#5eb3e2','#28568b']:snow)
  for(let j=0;j<110;j++){
   const a=j*2.4,d=r*.94*Math.sqrt((j*37%111)/111)
   dot(c,d*cos(a),d*sin(a),.35+j%3*.15,j%3?'#ffffffba':'#7096bc42')
  }
  if(i>1)frostStitch(c,0,0,11,'#f6ffff')
  if(i===1){
   frostStitch(c,20,-23,7,'#78acd0')
   face(c,true)
   line(c,'#e97927',2,()=>{c.moveTo(0,1);c.lineTo(7,3)})
  }
  if(!i){
   for(let j=0;j<3;j++)ball(c,0,4+j*14,4,4,cocoa)
   line(c,'#569cd4',13,()=>{c.moveTo(-39,-33);c.quadraticCurveTo(0,-14,39,-33)})
   for(let j=-4;j<=4;j++){
    const x=j*8,y=-23-10*(x/39)**2
    line(c,'#bfeaff',2,()=>{c.moveTo(x-1,y-5);c.lineTo(x+2,y+5)})
   }
   frostStitch(c,-25,9,12,'#85bbdb')
   frostStitch(c,22,24,8,'#91c7e1')
   for(const x of [-23,0,23])frostStitch(c,x,-23-10*(x/39)**2,5,'#ffffff')
   line(c,'#95d9ee',10,()=>{c.moveTo(24,-26);c.lineTo(32,4)})
  }
 }else if(k==='nectar'){
  baked(c,r,i)
  if(i===5){face(c,false);ball(c,11,-22,9,4,mint,-.5);ball(c,22,-14,8,4,mint,.8);ball(c,15,-16,4,4,berry)}
  else if(i===4)christmas(c)
  else line(c,'#fff1ce',3,()=>{for(let j=-14;j<=14;j++)c.lineTo(i<2?(i?10:-10)+3*sin(j*.48):j,i<2?j:10+3*sin(j*.48))})
 }else if(k==='sakura'){
  ball(c,0,0,r,r,['#fffdf5','#ffdfdc','#da8d90'])
  ball(c,0,0,r*.81,r*.79,cream)
  ball(c,0,1,21,26,berry)
  for(let j=0;j<23;j++)ball(c,16*sin(j*21),1+19*cos(j*21)*sin(j*9),.9,1.7,biscuit)
  for(let j=-1;j<=1;j++)ball(c,j*8,-21,10,4,mint,j*.55)
 }else if(k==='orbit'){
  ball(c,0,0,r,r,cocoa)
  line(c,'#ffe3b0',6,()=>{for(let j=0;j<110;j++)c.lineTo(.29*j*cos(j*.13),.29*j*sin(j*.13))})
  for(let j=-1;j<=1;j++)ball(c,14*j,-r*.63+3*j*j,8,7,biscuit)
  for(let j=0;j<13;j++){c.fillStyle='#ffda76';c.fillRect(29*cos(j*11),25*sin(j*11),3,1.6)}
 }else{
  ball(c,0,0,r,r,p.layer?cream:biscuit)
  for(let j=0;j<5;j++){
   const a=j*2.4
   ball(c,14*cos(a),14*sin(a),12,11,p.layer===1?cream:['#fff493','#ffb21d','#dd6900'])
  }
 }
 for(let j=0;j<60;j++)dot(c,r*.91*cos(j*17)*sin(j),r*.91*sin(j*17)*sin(j),.55,j%2?'#ffffff83':'#85471c26')
 if(k!=='nectar')ball(c,-r*.49,-r*.55,r*.13,1.6,['#fff','#ffffff99','#ffffff00'],-.7)
}
exports.draw=function(c,b,parts){
 const k=b.kind
 if(k==='aurora')iceBed(c,b)
 if(k==='orbit')broth(c)
 require("components/squishy-canvas/paste")(c,b,parts)
 parts.forEach((p,i)=>{
  if(p.strands){loosen(c,p);return}
  if(p.open>=1)return
  const q=p.press,u=p.open,r=p.w
  c.save();c.translate(p.x,p.y)
  const dent=p.fill ? .29/p.fill.hold:k==='nectar'||k==='orbit'?.12:.29
  c.scale(1+q*dent*.55,1-q*dent)
  const soft=k==='frost'||k==='nectar'||p.fill&&p.fill.texture!=='liquid'
  if(soft){
   const t=sin(PI*u)
   if(p.fill&&p.fill.texture==='coil')c.rotate(u*1.4)
   c.scale(1+.19*t,1-.16*t)
  }
  c.globalAlpha=Math.max(0,1-u*(soft?1.12:3))
  if(k==='aurora')crystal(c,i,p)
  else if(k==='orbit')ramen(c,p)
  else piece(c,k,i,p)
  if((q>.25||p.layer)&&!p.ring&&(!soft||p.layer||k==="nectar")){
   const x=p.jet?p.jet.x-p.x:b.finger&&b.finger.part===p?b.finger.x-p.x:0
   const y=p.jet?p.jet.y-p.y:b.finger&&b.finger.part===p?b.finger.y-p.y:0
   c.translate(x*.63,y*.63)
   for(let j=0;j<5;j++){
    c.rotate(1.28)
    line(c,k==='orbit'?'#ffd385':'#8f452873',1.3,()=>{c.moveTo(0,0);for(let l=1;l<6;l++)c.lineTo(r*.13*l*(p.layer?1:q),3*sin(l*7+j))})
   }
  }
  c.restore()
  if(u&&k==='nectar'){
   c.save();c.globalAlpha=1-u;c.fillStyle='#aa5d26'
   for(let j=0;j<14;j++){
    const a=j*2.4,d=r*(.62+.38*sin(j*61))
    c.fillRect(p.x+d*cos(a),p.y+d*sin(a)+11*u,1+j%3,1+j%2)
   }
   c.restore()
  }
  if(u&&p.jet){
   c.save();c.globalAlpha=1-u
   for(let j=0;j<16;j++){
    const a=j*2.4+p.jet.seed,d=(r+19*sin(j))*(1-(1-u)**4)
    const x=p.jet.x+d*cos(a),y=p.jet.y+d*sin(a)+32*u*u
    if(p.fill)dot(c,x,y,(2+j%4)*(1-u),p.fill.colors[j%2])
    else if(k==='nectar'){c.fillStyle=j%3?'#ad652c':'#ffda7a';c.fillRect(x,y,4,2+j%4)}
    else dot(c,x,y,(2+j%4)*(1-u),k==='sakura'&&j%2?'#ff4768':'#fffbe1')
   }
   c.restore()
  }
 })
}

function iceBed(c,b){
 const g=c.createRadialGradient(-26,-26,9,0,0,116)
 g.addColorStop(0,'#c6f9ff8c');g.addColorStop(.66,'#258ccdb5');g.addColorStop(1,'#003869f2')
 c.fillStyle=g;c.fillRect(-150,-150,300,300)
 for(let i=0;i<49;i++){
  const x=96*sin(i*38),y=79+12*cos(i*24)+6*sin(i)
  c.save();c.translate(x,y);c.rotate(i+.1*b.clock)
  c.fillStyle=['#fff3bb','#79fdff','#bbaaff','#f2fcff'][i%4]
  c.fillRect(-2,-1,3+i%4,2);c.restore()
 }
}
function lace(c,x,y){
 c.save();c.translate(x,y+6);c.rotate(-.16)
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  for(let n=0;n<2;n++){
   c.save()
   if(n)c.rotate(.94)
   for(let j=0;j<=16;j++){
    const h=(j-8)*1.65
    line(c,j===0||j===16?'#fff3d9dc':'#fff6e68a',j%4?.55:1.2,()=>{
     c.moveTo(0,0)
     for(let i=1;i<=44;i++){
      const t=i/44
      c.lineTo(t*(n?62:57)+1.1*sin(i*1.7+j),h*Math.sqrt(t)-13*sin(t*2)+1.5*cos(i*1.7+j))
     }
    })
   }
   for(let i=1;i<6;i++){
    const u=i/6
    line(c,'#fff6e6aa',1,()=>c.arc(57*u,-13*sin(u*2),u*7,0,PI*2))
   }
   c.restore()
  }
  c.restore()
 }
 ball(c,0,0,9,7,cream);ball(c,-1,-1,4,4,['#fff','#ffedae','#bb9452'])
 c.restore()
}
function crystal(c,i,p){
 const r=p.w
 if(i<3){
  c.scale(1,p.h/r)
  ball(c,0,0,r,r,p.fill.colors)
  line(c,'#fff8df98',1.6,()=>c.arc(0,0,r*.91,3.5,5.3))
  ball(c,-.34*r,-.52*r,5,2,snow,-.6)
  if(i===0){
   dot(c,0,8,6,'#fffdfa');dot(c,0,0,5,'#fffdfa')
   dot(c,-2,-1,1,'#35272a');dot(c,2,-1,1,'#35272a')
   line(c,'#d52b36',3,()=>{c.moveTo(-5,4);c.lineTo(6,4)})
  }
 }else if(p.branch!=null){
  c.rotate(p.branch)
  const path=()=>{
   c.moveTo(0,25);c.lineTo(0,-19)
   for(const s of [-1,1])for(const y of [-5,9]){
    c.moveTo(0,y);c.lineTo(13*s,y-12)
   }
  }
  c.lineJoin='round'
  line(c,'#17558e55',16,path)
  line(c,p.fill.colors[1],13,path)
  line(c,'#fffffff0',8,path)
  line(c,'#cceaffaa',3,path)
  for(const x of [-13,0,13])ball(c,x,x?-17:-20,5,6,snow)
 }else{
  for(let j=0;j<6;j++){c.rotate(PI/3);ball(c,0,-14,8,12,snow)}
  ball(c,0,0,14,14,p.fill.colors)
  dot(c,-4,-6,3,'#fff')
 }
 for(let j=0;j<8;j++)dot(c,r*.46*sin(j*38),r*.6*cos(j*9),.85,'#ffffffdd')
}

function broth(c){
 const g=c.createRadialGradient(-27,-40,3,0,0,118)
 g.addColorStop(0,'#ffbf58');g.addColorStop(.7,'#ed6023');g.addColorStop(1,'#a42e11')
 c.fillStyle=g;c.fillRect(-150,-150,300,300)
 for(let i=0;i<85;i++){
  const x=98*sin(i*29),y=89*cos(i*41)
  dot(c,x,y,1+i%5,'#ffb83988');dot(c,x-1,y-1,1,'#ffe3a1')
  if(i%3===0){c.fillStyle='#496430';c.fillRect(x,y,5,2)}
 }
}
function ramen(c,p){
 const {name,colors}=p.fill,r=p.w
 if(name==='white'){
  // Trace the yolk opening in the opposite winding direction.
  c.beginPath()
  for(let i=0;i<=100;i++){
   const a=PI*i/50,d=42+2*sin(a*9)+2*cos(a*5)
   c.lineTo(d*cos(a),d*sin(a))
  }
  c.closePath();c.moveTo(23,0);c.arc(0,0,23,0,-2*PI,true)
  const g=c.createRadialGradient(0,0,20,0,0,45)
  g.addColorStop(0,'#edd5a4');g.addColorStop(.45,'#fffef0');g.addColorStop(1,'#f6c48c')
  c.fillStyle=g;c.fill()
 }else if(name==='noodle'){
  c.rotate(p.h>r?-.21:1.31)
  for(let j=-3;j<=3;j++){
   const path=()=>{for(let i=-37;i<=37;i++)c.lineTo(j*7+4*sin(i*.32)+2*cos(j+i*.16),i+3*sin(j))}
   line(c,colors[2],9,path);line(c,colors[1],7,path);line(c,colors[0],2,path)
  }
 }else if(name==='fish'){
  ball(c,0,0,r,r,cream)
  for(let i=0;i<18;i++)ball(c,22*cos(i*PI/9),22*sin(i*PI/9),5,5,cream)
  line(c,colors[1],5,()=>{for(let i=0;i<100;i++)c.lineTo(.19*i*cos(i*.14),.19*i*sin(i*.14))})
 }else{
  c.rotate(name==='sausage'?-.27:.18)
  ball(c,0,0,r,p.h,colors)
  if(name==='sausage')for(let j=-1;j<=1;j++)line(c,'#ffac79',3,()=>{c.moveTo(-13,15*j+4);c.quadraticCurveTo(0,15*j-6,11,15*j-5)})
  ball(c,-r*.35,-p.h*.51,r*.23,r*.09,snow,-.55)
 }
}

// Interpolate the original curled bundle into seven loose, kneadable strands.
function loosen(c,p){
 const u=p.open,t=u*u*(3-2*u),a=p.h>p.w?-.21:1.31
 for(let j=-3;j<=3;j++){
  const path=()=>{
   for(let i=-37;i<=37;i+=2){
    const h=(i+37)/37,row=Math.min(1,Math.floor(h)),v=h-row
    const s=(j+3)/3,col=Math.min(1,Math.floor(s)),w=s-col
    const k=row*3+col,g=p.grains
    const blend=key=>(1-v)*((1-w)*g[k][key]+w*g[k+1][key])+v*((1-w)*g[k+3][key]+w*g[k+4][key])
    const x=j*7+4*sin(i*.32)+2*cos(j+i*.16),y=i+3*sin(j)
    const bend=t*(6*sin(i*.18+j*1.8)+j*2+3*sin(u*PI))
    c.lineTo((1-t)*(p.x+x*cos(a)-y*sin(a))+t*blend('x')+bend*cos(a),
     (1-t)*(p.y+x*sin(a)+y*cos(a))+t*blend('y')+bend*sin(a)+t*5*sin(j*3+i*.1))
   }
  }
  line(c,'#bb571b',8-2*t,path)
  line(c,'#ffbd43',6-1.5*t,path)
  line(c,'#fff2a8',2,path)
 }
}

function baked(c,r,i){
 dot(c,0,1,r,'#84401e')
 ball(c,0,-1,r*.98,r*.97,['#efb869','#d68a42','#bd6829','#8f431c'])
 for(let j=1;j<145;j++){
  const a=j*2.4+i,d=r*.92*Math.sqrt((j*47%145)/145)
  const x=d*cos(a),y=d*sin(a)
  if(j%6===0)dot(c,x,y+.65,1.12,'#ffdc8f99')
  dot(c,x,y,j%6===0?1:.46,j%3?'#72321368':'#ffde9dab')
 }
 line(c,'#fff1d8',1.9,()=>c.arc(0,0,r*.83,0,PI*2))
}

function frostStitch(c,x,y,r,color){
 c.save();c.translate(x,y)
 line(c,color,r*.145,()=>{
  for(let j=0;j<6;j++){
   c.rotate(PI/3);c.moveTo(0,0);c.lineTo(0,-r)
   for(const s of [-1,1]){c.moveTo(0,-r*.52);c.lineTo(s*r*.27,-r*.78)}
  }
 })
 dot(c,0,0,r*.18,'#fffde8');c.restore()
}
function christmas(c){
 c.save()
 line(c,'#924529',6,()=>{c.moveTo(0,14);c.lineTo(0,21)})
 for(let j=2;j>=0;j--){
  const y=-6+j*11,w=10+j*5
  c.beginPath();c.moveTo(0,y-15);c.quadraticCurveTo(-w*.6,y-3,-w,y)
  c.quadraticCurveTo(0,y+7,w,y);c.quadraticCurveTo(w*.6,y-3,0,y-15)
  c.fillStyle=['#549e66','#318453','#256346'][j];c.fill()
  line(c,'#fffbe1',2.4,()=>{c.moveTo(-w,y);c.quadraticCurveTo(0,y+7,w,y)})
  for(let s=-1;s<=1;s++)ball(c,s*w*.56,y-(s?2:0),2.4,2.4,(s+j)%2?berry:biscuit)
 }
 c.beginPath()
 for(let j=0;j<10;j++){
  const a=j*PI/5-PI/2,r=j%2?3:6.5
  c.lineTo(r*cos(a),-20+r*sin(a))
 }
 c.closePath();c.fillStyle='#ffdc55';c.fill();c.strokeStyle='#fff8be';c.lineWidth=1;c.stroke()
 c.restore()
}

},
"components/squishy-canvas/glaze":function(module,exports,require){
const {sin,cos,PI}=Math
const juice={luna:'#ff6587',frost:'#aae6ff',nectar:'#df5800',sakura:'#d82038',orbit:'#804321',aurora:'#17cede'}
function ramp(g,...colors){
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 return g
}
function oval(c,x,y,w,h,color,a=0){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w,h)
 c.beginPath();c.arc(0,0,1,0,PI*2);c.fillStyle=color;c.fill();c.restore()
}
function sparkle(c,x,y,r){
 oval(c,x,y,r,.27*r,'#fff3aa')
 oval(c,x,y,.24*r,r*1.35,'#fffdf0')
}
function peach(c,r){
 c.save();c.scale(r/50,r/50);c.rotate(-.21)
 const flesh=ramp(c.createRadialGradient(0,-8,6,0,-8,47),'#a92a3d','#ff8994','#ffd0ab','#fff0da','#ffaca7')
 // Stable peach fuzz along the exposed blush skin.
 for(let j=0;j<3;j++){
  c.beginPath()
  for(let i=j;i<980;i+=3){
   const a=i*2.4,d=34+15*(.5+.5*sin(i*73))
   const x=d*cos(a),y=d*sin(a)
   if((x/48)**2+((y+6)/40)**2<1)continue
   c.moveTo(x,y);c.lineTo(x+1.3*cos(a+.35),y+1.8*sin(a+.35))
  }
  c.strokeStyle=['#fff4dcab','#ffccdb9e','#a92b423d'][j];c.lineWidth=.55;c.stroke()
 }
 oval(c,0,-6,48,40,flesh)
 for(let i=0;i<86;i++){
  const a=i*2.4,d=13+10*(1+sin(i*37))
  c.beginPath();c.moveTo(10*cos(a),-8+12*sin(a))
  c.quadraticCurveTo(17*cos(a+.09),-8+17*sin(a),d*cos(a),-8+d*sin(a))
  c.strokeStyle=i%3?'#ae312846':'#fffbdd88';c.lineWidth=.52;c.stroke()
 }
 oval(c,1,-6,14,18,'#94231962')
 oval(c,0,-9,12,16,ramp(c.createRadialGradient(-5,-16,0,0,-9,16),'#ffb384','#bf5037','#691a18'))
 for(let i=0;i<30;i++){
  const x=9*sin(i*43),y=-9+10*cos(i*7)*Math.sqrt(1-x*x/110)
  oval(c,x,y,.65,2+i%3,i%2?'#6e151990':'#ffac7688',-.32+.35*sin(i))
 }
 oval(c,-4,-15,1,4,'#fff7dfa6',-.5)
 for(let i=1;i<74;i++)oval(c,42*cos(i*11),-6+34*sin(i*17),.45,.6,'#fffbe48a')
 c.restore()
}
exports.surface=function(c,b,p,r){
 const k=b.kind
 if(k==='luna'){
  peach(c,r)
  for(let j=0;j<66;j++){
   const a=j*2.4,d=r*(.42+.55*((j*19)%67)/67)
   c.fillStyle=['#fff6cee0','#ffe192cf','#fffdf3e8'][j%3]
   c.fillRect(d*cos(a),d*sin(a),.8+.55*cos(j+b.clock*4),1.2)
  }
 }
 const g=ramp(c.createLinearGradient(0,-r,0,r),'#ffffff99','#ffffff00','#6e153100','#610b3352','#fff5d780')
 c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2)
 for(let i=0;i<21;i++){
  const x=r*.86*cos(i*27),y=r*.84*sin(i*47)
  if(k==='nectar'||k==='orbit')oval(c,x,y,1.6,.67,'#ffda78',i)
  if(i%4===0)sparkle(c,x,y,1.6+sin(i+4*b.clock))
 }
 oval(c,-r*.44,-r*.54,r*.23,r*.055,'#fffef4ce',-.62)
 oval(c,-r*.67,-r*.31,r*.067,r*.04,'#fffef4ed',-.87)
 oval(c,r*.63,r*.44,r*.12,r*.027,'#fff7dcad',-.9)
}
// The syrup follows the same material points as the kneaded paste.
exports.syrup=function(c,b,parts){
 const t=b.clock,k=b.kind,col=juice[k]
 for(const p of parts)if(p.open){
  const m=p.grains[8],u=p.open
  c.save();c.globalAlpha=u
  for(let i=0;i<8;i++){
   const z=p.grains[i],x=m.x+(z.x-m.x)*u,y=m.y+(z.y-m.y)*u
   const r=z.r*(.56+.09*sin(t*3+i))
   const tint=k==='aurora'?['#38c9ef','#fffefa','#9aaaff'][i%3]:col
   const bend=(k==='nectar'?10:5)*sin(t*1.7+i)
   c.beginPath();c.moveTo(m.x,m.y)
   c.quadraticCurveTo((x+m.x)/2+bend,(y+m.y)/2+6,x,y)
   c.lineCap='round';c.lineWidth=r*1.35;c.strokeStyle=tint+'58';c.stroke()
   c.lineWidth=r*.14;c.strokeStyle='#fff3ba75';c.stroke()
   const g=ramp(c.createRadialGradient(x-r*.24,y-r*.35,0,x,y,r*1.6),'#fff8b69e',tint+'ba',tint+'00')
   c.fillStyle=g;c.fillRect(x-r*2,y-r*2,r*4,r*4)
   oval(c,x-r*.24,y-r*.36,r*.29,r*.066,'#fffdf6bf',-.5)
   for(let j=0;j<4;j++){
    const a=i*5+j*1.54+.25*sin(t+i)
    oval(c,x+r*cos(a),y+r*sin(a),1,.47,'#ffec98df',a+t)
   }
   if(i%2===0)sparkle(c,x,y,1.7+1.4*sin(5*t+i+p.x))
  }
  c.restore()
 }
}

exports.leaves=function(c,r){
 c.save();c.scale(r/50,r/50)
 for(const side of [-1,1]){
  c.save();c.translate(9,-40);c.rotate(side<0?-2.83:-.46)
  if(side<0)c.scale(.72,.74)
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(9,-17,26,-9,36,-2)
  c.bezierCurveTo(24,1,14,14,0,0);c.closePath()
  c.fillStyle=ramp(c.createLinearGradient(0,-9,0,8),'#dcf39f','#8bb85b','#386b42');c.fill()
  c.clip();c.lineWidth=.8;c.strokeStyle='#edf6acbc';c.beginPath()
  c.moveTo(0,0);c.quadraticCurveTo(16,-3,36,-2)
  for(let i=5;i<28;i+=5)for(const d of [-1,1]){
   c.moveTo(i,-1.6);c.lineTo(i+7,7*d)
  }
  c.stroke();c.restore()
 }
 c.restore()
}

},
"components/squishy-canvas/paste":function(module,exports,require){
// Blend the moving filling samples into a single surface, including across pockets.
const tones={
 paw:['#fff3ed','#ffa8b3','#c75c82'],chick:['#fff7cf','#ffce61','#c87720'],
 salmon:['#fff4dd','#ffae83','#d46245'],swirl:['#ffe4c5','#ad694e','#582c2b'],
 bearbun:['#fff3c1','#e9ae62','#a66034'],blossom:['#fffef3','#ffe6a2','#c88d41'],
 bunny:['#fff1fb','#ffa8ca','#c35382'],
 muscat:['#ffffdf','#d4ec8c','#84b14a'],
 matchastick:['#fffde7','#cfe49a','#688743'],sesamebar:['#ffefdc','#a69894','#463c48'],
 mangopuff:['#fff5d6','#ffbd55','#e76d39'],tamago:['#fff8c9','#ffda75','#c38a41'],
 pinkbun:['#fff7ed','#ffb9c7','#cf587c'],roastyam:['#ffe9ae','#ffa33b','#ae5120'],
 mandarin:['#fff9bc','#ff973b','#e55d29'],pepper:['#fffce7','#f7dcaa','#ac7640'],
 chestnut:['#ffefcf','#efb373','#a66036'],taro:['#fff2e3','#d3abd8','#86568a'],
 glutinous:['#fffef0','#ffe9b5','#cf9f60'],boba:['#fff4de','#c89267','#654038'],
 macaron:['#fff2f0','#ffaabb','#b86e97'],grapeball:['#fff2fc','#bc86da','#743b8c'],
 cacao:['#e7ba95','#94503c','#472429'],osmanthus:['#d4b39c','#835f51','#39282b'],
 soda:['#eefaff','#a5d6fb','#7694cd'],minty:['#effff8','#99dfd1','#438e91'],
 rice:['#fff1ce','#ffa66c','#cc5938'],buttercube:['#fffbe1','#ffd16a','#ca8733'],
 milk:['#ffffff','#fff5e0','#cdab92'],soy:['#fffef3','#ffe6b9','#cda068'],
 bun:['#fff2ce','#f4bb78','#bb7847'],flan:['#fff8cd','#ffcc67','#d2833c']
}
for(const [id,item] of Object.entries(require("game/deli").items))tones[id]=item.tones
const N=65,H=5,R=160
function surface(c,parts){
 const field=parts.field||(parts.field=new Float32Array(N*N))
 field.fill(0)
 for(const p of parts)if(p.open&&!p.strands){
  const t=Math.sqrt(p.open)
  for(const g of p.grains){
   const x=(p.x+(g.x-p.x)*t+R)/H,y=(p.y+(g.y-p.y)*t+R)/H,r=Math.max(1.5,g.r*t*1.96/H)
   for(let j=Math.max(1,Math.floor(y-r));j<=Math.min(N-2,y+r);j++){
    for(let i=Math.max(1,Math.floor(x-r));i<=Math.min(N-2,x+r);i++){
     const a=1-((i-x)**2+(j-y)**2)/(r*r)
     if(a>0)field[j*N+i]+=a*a*a
    }
   }
  }
 }
 // Fill enclosed gaps between folded portions of the character filling.
 if(parts.some(p=>p.bridge)){
  const outside=new Uint8Array(field.length),queue=new Uint16Array(field.length)
  let tail=1
  outside[0]=1
  function visit(j){
   if(!outside[j]&&field[j]<=.4){outside[j]=1;queue[tail++]=j}
  }
  for(let i=0;i<tail;i++){
   const j=queue[i]
   if(j>=N)visit(j-N)
   if(j+N<field.length)visit(j+N)
   if(j%N)visit(j-1)
   if(j%N<N-1)visit(j+1)
  }
  for(let i=0;i<field.length;i++)if(!outside[i]&&field[i]<=.4)field[i]=.5
 }
 // Join threshold crossings into loops. Shared edge IDs prevent hairline seams.
 const links=[],points=[]
 function edge(id,a,b){
  if(!points[id]){
   const t=(.4-field[a])/(field[b]-field[a])
   points[id]=[(a%N+(b-a===1?t:0))*H-R,(Math.floor(a/N)+(b-a===N?t:0))*H-R]
   links[id]=[]
  }
  return id
 }
 for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){
  const a=j*N+i,b=a+1,d=a+N,e=d+1
  const A=field[a]>.4,B=field[b]>.4,D=field[d]>.4,E=field[e]>.4
  if(A===B&&A===D&&A===E)continue
  const ids=[]
  if(A!==B)ids.push(edge(2*a,a,b))
  if(B!==E)ids.push(edge(2*b+1,b,e))
  if(D!==E)ids.push(edge(2*d,d,e))
  if(A!==D)ids.push(edge(2*a+1,a,d))
  if(ids.length===4&&!A)ids.push(ids.shift())
  for(let n=0;n<ids.length;n+=2){
   const x=ids[n],y=ids[n+1];links[x].push(y);links[y].push(x)
  }
 }
 c.beginPath()
 links.forEach((pair,start)=>{
  if(!pair)return
  let id=start,last=-1
  do{
   const next=links[id][0]===last?links[id][1]:links[id][0]
   const [x,y]=points[id],[u,v]=points[next]
   if(last===-1)c.moveTo((x+u)/2,(y+v)/2)
   else c.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2)
   links[id]=null;last=id;id=next
  }while(id!==start)
  const [x,y]=points[start],[u,v]=points[pair[0]]
  c.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2);c.closePath()
 })
}
module.exports=function paste(c,b,parts){
 if(!parts.some(p=>p.open&&!p.strands))return
 const [light,mid,dark]=parts[0].fill?parts.find(p=>p.open&&!p.strands).fill.colors:(b.special&&b.special.cream)||tones[b.kind]||['#fffdf1','#ffe8bf','#d79f69']
 const clay=b.kind==='nectar'||b.kind==='frost'
 if(clay)parts=require("components/squishy-canvas/clay").connect(parts)
 c.save();surface(c,parts)
 c.lineWidth=5;c.strokeStyle=dark+'52';c.stroke()
 c.clip()
 const bg=c.createLinearGradient(-60,-100,60,120)
 bg.addColorStop(0,light);bg.addColorStop(.56,mid);bg.addColorStop(1,dark)
 c.fillStyle=bg;c.fillRect(-180,-180,360,360)
 const filling=require("components/squishy-canvas/filling")
 const jewel=require("components/squishy-canvas/starCloud").jewel
 const clock=b.clock||0
 const density=parts.length>12?1:3
 for(const p of parts){
  if(!p.open||p.strands||p.bridge)continue
  if(b.kind==='luna'||p.fill&&p.fill.texture==='liquid'){
   filling.paint(c,p)
   continue
  }
  // Keep the native pigment and the original touch metadata.
  const colors=p.fill?p.fill.colors:[light,mid,dark]
  filling.paint(c,{...p,fill:{colors,texture:'snow'}})
  const m=p.grains[8],u=Math.sqrt(p.open)
  for(let i=0;i<density;i++){
   const g=p.grains[i*3],a=clock*3+i+p.x
   const x=p.x+((g.x+m.x)*.5-p.x)*u,y=p.y+((g.y+m.y)*.5-p.y)*u
   jewel(c,x,y,u*(1.85+.84*Math.sin(a)),4)
  }
 }
 if(b.kind==='sakura')require("components/squishy-canvas/cake").mix(c,parts)
 c.restore()
}

},
"components/squishy-canvas/peel":function(module,exports,require){
const cracks=require("game/crackEngine")
const {hypot,cos}=Math
// Clip the rest contour against the bisectors of the neighbouring shell centres.
function cell(nodes,p,seeds){
 let poly=nodes.map(({x,y})=>({x,y}))
 for(const q of seeds){
  if(q===p)continue
  const u=q.x-p.x,v=q.y-p.y,k=((p.x+q.x)*u+(p.y+q.y)*v)/2
  const out=[]
  let a=poly[poly.length-1],da=a.x*u+a.y*v-k
  for(const b of poly){
   const db=b.x*u+b.y*v-k
   if((da>0)!==(db>0)){
    const t=da/(da-db)
    out.push({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)})
   }
   if(db<=0)out.push(b)
   a=b;da=db
  }
  poly=out
 }
 // Use the same notches in reverse on each side of a shared fracture.
 const edge=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length]
  edge.push(a)
  const dx=b.x-a.x,dy=b.y-a.y,len=hypot(dx,dy)
  if(len<9)continue
  const sign=dx>0?1:-1
  for(let j=1;j<4;j++){
   const x=a.x+dx*j/4,y=a.y+dy*j/4
   const offset=sign*Math.sin(x*3.13+y*4.57)*Math.min(2.1,len*.08)
   edge.push({x:x-dy*offset/len,y:y+dx*offset/len})
  }
 }
 return edge
}
const tones={
 peach:['#fffaf4','#ffd5d9','#da8590'],berry:['#fffefa','#fff3d8','#dfaa95'],
 brick:['#d99a68','#8e4f35','#48202a'],egg:['#fffefa','#fff3d4','#d6af81'],
 roll:['#fffdf3','#ffe499','#ce8038'],yam:['#fff5b1','#ffd257','#bb642a'],
 jelly:['#f5ffff','#b2d8ff','#8b78da'],snow:['#fffaff','#d4cfff','#9681cb'],
 tea:['#ffefe2','#c47c83','#703045'],comb:['#ffface','#ffc355','#b46628'],
 puff:['#fffaff','#ffe1f6','#bd88ac'],cookie:['#fffdf4','#ffeac6','#cc935c']
}
function create(b){
 if(b.bag||b.bake!=null||!tones[b.kind])return null
 const seeds=[],target=43+Math.floor(Math.random()*15)
 const hit=require("game/physics").hit
 // Uneven spacing produces a mixture of crumbs and larger plates.
 for(let tries=0;tries<1800&&seeds.length<target;tries++){
  const x=Math.random()*280-140,y=Math.random()*260-130
  if(!hit(b.nodes,x,y))continue
  const gap=10+Math.random()*13
  if(seeds.every(q=>hypot(q.x-x,q.y-y)>gap))seeds.push({x,y})
 }
 for(const p of seeds)p.poly=cell(b.nodes,p,seeds)
 return {stage:'shell',cells:seeds,falling:[],left:seeds.length,pressure:0,clock:0,next:0}
}
function hint(b,msg){if(b.data.hint!==msg)b.setData({hint:msg})}
function fracture(p,x,y){
 if(p.lines)return
 p.age=0
 p.lines=cracks.grow(x,y,3).filter(l=>hypot(l.X-x,l.Y-y)<44)
 for(const l of p.lines)l.t=(l.t-.08)*.5
}
function chip(b,f){
 const s=b.peel
 const distance=p=>hypot(p.x-f.x,p.y-f.y)
 const batch=s.cells.filter(p=>!p.gone&&p.due==null).sort((a,b)=>distance(a)-distance(b))
 const radius=s.left<=4?300:62
 if(!batch.length)return
 if(distance(batch[0])>radius){hint(b,"滑到剩下的蜡壳上继续刮");return}
 if(s.next>s.clock+.58)return
 let at=Math.max(s.clock+.12,s.next)
 for(const p of batch.slice(0,3+Math.floor(Math.random()*4))){
  if(distance(p)>radius)break
  p.due=at;p.sourceX=f.x;p.sourceY=f.y
  at+=.052+Math.random()*.098
 }
 s.next=at
}
function touch(b,f){
 const s=b.peel
 if(s.stage==='heart'){
  if(s.lock===f)return
  s.lock=null;s.pressure=Math.min(.92,s.pressure+.17)
  b.play('knead')
  return
 }
 const p=s.cells.reduce((a,q)=>hypot(q.x-f.x,q.y-f.y)<hypot(a.x-f.x,a.y-f.y)?q:a)
 const repeated=!!p.lines||p.gone
 if(!p.gone&&!p.lines){
  fracture(p,f.x,f.y)
  b.play('crack')
 }
 f.lastX=f.x;f.lastY=f.y;f.next=s.clock+(repeated?.22:.36)
 if(repeated)chip(b,f)
 hint(b,'再点或沿边刮开 · 剩 '+s.left+' 片')
}
function drop(b,p){
 const s=b.peel
 p.gone=true;p.time=0;p.spin=(Math.random()-.5)*13
 p.vx=(p.x-p.sourceX)*1.25+(Math.random()-.5)*98
 p.vy=16+Math.random()*101;p.gravity=345+Math.random()*380
 p.life=.58+Math.random()*.29
 s.falling.push(p);s.left--;b.play(s.left%5?'crack':'burst')
 if(s.left)hint(b,'点掉剩余蜡壳 · 还剩 '+s.left+' 片')
 else{
  s.stage='heart';s.lock=b.finger
  b.depth=0;b.flowX=b.flowY=0
  hint(b,b.kind==='egg'?'完整蛋心 · 松手再按，揭晓蛋黄':'完整内馅 · 松手再按，揉松软心')
 }
}
function step(b,dt){
 const s=b.peel,f=b.finger
 if(s.stage==='heart'&&!f&&s.lock){s.lock=null;hint(b,b.kind==='egg'?'完整蛋心 · 按住揭晓蛋黄':'完整内馅 · 再按住揉松软心')}
 for(const p of s.falling){
  p.time+=dt
  if(p.time>=.37&&!p.landed){p.landed=true;b.play('fall')}
 }
 s.falling=s.falling.filter(p=>p.time<p.life)
 if(s.stage==='shell'){
  s.clock+=dt
  if(f&&(s.clock>=f.next||hypot(f.lastX-f.x,f.lastY-f.y)>22)){
   chip(b,f);f.lastX=f.x;f.lastY=f.y;f.next=s.clock+.3
  }
  for(const p of s.cells){
   if(p.gone)continue
   if(p.due!=null&&p.due-s.clock<.18)fracture(p,p.x,p.y)
   if(!p.lines)continue
   p.age+=dt
   if(p.due!=null&&s.clock>=p.due&&p.age>.1)drop(b,p)
  }
 }else if(s.stage==='heart'&&f&&s.lock!==f){
  s.pressure+=dt*(1.22+b.speed*.6)
  if(s.pressure>=1){
   s.stage='dough';b.progress=1
   f.x0=f.x;f.y0=f.y;f.dx=f.dy=0
  }else hint(b,'按揉内馅 · '+Math.floor(s.pressure*100)+'%')
 }
}
function path(c,p){
 c.moveTo(p.poly[0].x,p.poly[0].y)
 for(let i=1;i<p.poly.length;i++)c.lineTo(p.poly[i].x,p.poly[i].y)
 c.closePath()
}
function paint(c,b){
 const s=b.peel,heart=s.stage!=='shell'
 c.save()
 if(!heart){
  c.beginPath()
  for(const p of s.cells)if(p.gone)path(c,p)
  c.clip()
 }
 const g=c.createRadialGradient(-37,-48,3,0,4,142)
 tones[b.kind].forEach((v,i)=>g.addColorStop(i/2,v))
 c.fillStyle=g;c.fillRect(-230,-230,460,460)
 if(heart&&s.pressure>0&&s.stage==='heart'){
  const r=25+64*s.pressure
  const dent=c.createRadialGradient(b.px,b.py,0,b.px,b.py,r)
  dent.addColorStop(0,'#63272b77');dent.addColorStop(.56,'#ac65553d')
  dent.addColorStop(.8,'#fffef5ae');dent.addColorStop(1,'#ffffff00')
  c.fillStyle=dent;c.fillRect(b.px-r,b.py-r,r*2,r*2)
 }
 c.restore()
 if(heart)return
 for(const p of s.cells){
  if(!p.lines||p.gone)continue
  c.save();c.beginPath();path(c,p);c.clip()
  cracks.draw(c,p.lines,p.age+.085,b.mat.ink||'#794355')
  if(p.age>.14){
   c.globalAlpha=Math.min(1,(p.age-.14)*5)
   c.beginPath();path(c,p);c.strokeStyle='#fff6dd';c.lineWidth=2.6;c.stroke()
   c.strokeStyle=b.mat.ink||'#794355';c.lineWidth=1.1;c.stroke()
  }
  c.restore()
 }
}
function flakes(c,b){
 for(const p of b.peel.falling){
  const t=p.time
  c.save();c.globalAlpha=Math.min(1,(p.life-t)*5)
  c.translate(p.x+p.vx*t,p.y-p.vy*t+p.gravity*t*t)
  c.rotate(p.spin*t);c.scale(1-.33*t,Math.max(.12,Math.abs(cos(t*(3+Math.abs(p.spin))))));c.translate(-p.x,-p.y)
  const colors=b.profile?b.profile.colors:['#ffdfd5','#ffb5b9','#e88394','#c16175']
  const g=c.createLinearGradient(p.x-26,p.y-40,p.x+22,p.y+36)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  c.beginPath();path(c,p);c.fillStyle=g;c.fill()
  c.strokeStyle='#fff5d9';c.lineWidth=2.4;c.stroke();c.restore()
 }
}
module.exports={cell,create,touch,step,paint,flakes}

},
"components/squishy-canvas/plush":function(module,exports,require){
const {shadow,trace}=require("game/outline")
const {cos,sin,PI}=Math
module.exports=function draw(c,b,oval){
 const {nodes,kind:k,depth:d}=b,[mid,dark]=b.profile.colors
 const ink='#603439',cream='#fff3d9',pink='#ff91a3'
 if(!b.inBag)c.clearRect(-400,-400,800,800)
 const bottom=Math.max(...nodes.map(n=>n.y+n.v))
 if(!b.inBag)shadow(c,3,bottom,142,24,.68)
 c.save();trace(c,nodes);c.clip()
 const g=c.createRadialGradient(-41,-55,3,-20,-30,157)
 g.addColorStop(0,k==='swirl'?'#da9872':'#fffdf3');g.addColorStop(.56,mid);g.addColorStop(.94,dark);g.addColorStop(1,mid)
 c.fillStyle=g;c.fillRect(-220,-220,440,440)
 // Carry embroidery and foam pores with the nearest surface springs.
 function pos(x,y){
  const i=(Math.round(Math.atan2(x,-y)*nodes.length/(2*PI))+nodes.length)%nodes.length,n=nodes[i]
  const t=Math.min(1,Math.hypot(x,y)/110),u=x-(b.px||0),v=y-(b.py||0)
  const q=d*Math.exp(-(u*u+v*v)/3300)*(1-t)
  return [x+n.u*t+(b.flowX||0)*(1-t)+u*q*.52,y+n.v*t+(b.flowY||0)*(1-t)+v*q*.52]
 }
 function dot(x,y,w,h,color,angle=0){
  const [X,Y]=pos(x,y)
  oval(c,X,Y,w,h,color,angle)
 }
 function pad(x,y,w,h,color,angle=0){
  const [X,Y]=pos(x,y)
  const paint=c.createRadialGradient(X-w*.28,Y-h*.42,0,X,Y,Math.max(w,h))
  paint.addColorStop(0,'#fff6e9');paint.addColorStop(.55,color);paint.addColorStop(1,dark)
  oval(c,X,Y+3,w,h,'#783b3230',angle);oval(c,X,Y,w,h,paint,angle)
 }
 function line(color,width,points){
  c.beginPath();c.lineCap='round';c.lineJoin='round'
  points.forEach(([x,y],i)=>{const p=pos(x,y);if(i)c.lineTo(...p);else c.moveTo(...p)})
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 let y=1,eye=26,face=ink
 if(k==='paw'){
  for(const s of [-1,1]){
   pad(32*s,-70,22,27,pink,s*.23);pad(76*s,-38,19,24,pink,s*.51)
  }
  pad(0,25,65,51,pink);y=23
 }else if(k==='chick'){
  for(const s of [-1,1])pad(s*88,24,22,32,'#ffc044',.45*s)
  line('#cc7d32',5,[[-14,-65],[0,-54],[10,-69]])
  dot(0,7,17,11,'#f68c36');y=-8
 }else if(k==='salmon'){
  for(let i=0;i<420;i++)dot(109*sin(i*17),107*cos(i*39),4,2.5,i%2?'#be864c23':'#ffffffb0',i)
  y=-39
  for(let j=-1;j<=1;j++)line('#ff8754',25,[[-34,25+j*20],[0,19+j*20],[34,25+j*20]])
  for(let j=-1;j<=1;j++)line('#ffe5bf',4,[[-34,18+j*20],[0,13+j*20],[34,18+j*20]])
 }else if(k==='swirl'){
  const pts=[]
  for(let i=0;i<=125;i++){const a=i*.1,r=3+i*.58;pts.push([r*cos(a),r*sin(a)-3])}
  line('#78402e',21,pts);line(cream,14,pts);y=17;eye=37
 }else if(k==='bearbun'){
  for(const s of [-1,1])pad(74*s,-75,22,22,'#ce7851')
  pad(0,5,84,79,'#ffe6ab');dot(0,18,25,19,cream)
  dot(0,12,7,5,ink);y=0
 }else if(k==='blossom'){
  for(let i=0;i<6;i++)pad(71*sin(i*PI/3),-71*cos(i*PI/3),33,39,cream,i*PI/3)
  pad(0,0,51,51,'#ffce55');eye=20;y=-5
 }else{
  for(const s of [-1,1])dot(44*s,-91,13,34,'#f589a7',s*.18)
  y=15;dot(0,24,6,4,'#c55675')
 }
 for(const s of [-1,1]){
  dot(s*(eye+10),y+13,10,5,'#f36e8288')
  if(d>.63)line(face,4,[[s*(eye+4),y-3],[s*(eye-3),y],[s*(eye+4),y+3]])
  else{dot(s*eye,y,5,6,face);dot(s*eye-1,y-2,1.6,1.6,'#fff')}
 }
 if(k!=='chick')line(face,3,[[-7,y+14],[-4,y+17],[0,y+15],[4,y+17],[7,y+14]])
 for(let i=0;i<720;i++){
  const r=130*Math.sqrt(i/720)
  const [X,Y]=pos(r*cos(i*2.4),r*sin(i*2.4))
  c.fillStyle=i%2?"#8a45271c":"#ffffff60";c.fillRect(X,Y,1+i%3*.45,1.3)
 }
 if(!b.inBag&&d>.005){
  const x=b.px,y=b.py,m=c.createRadialGradient(x-6,y-8,1,x,y,61)
  m.addColorStop(0,'#61273499');m.addColorStop(.55,'#90381c36');m.addColorStop(.77,'#ffffff75');m.addColorStop(1,'#ffffff00')
  c.globalAlpha=d;c.fillStyle=m;c.fillRect(x-62,y-62,124,124)
 }
 c.restore()
}

},
"components/squishy-canvas/pockets":function(module,exports,require){
// Rest positions double as touch targets. Only one pocket can open per gesture.
const deli=require("game/deli")
const decorate=require("components/squishy-canvas/deliArt")
function create(k){
 const a=[]
 function add(x,y,w,h=w){a.push({x,y,w,h,press:0,open:0,done:false})}
 function grid(cols,rows,sx,sy,w,h){
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)add((i-(cols-1)/2)*sx,(j-(rows-1)/2)*sy,w,h)
 }
 a.discrete=true
 if(deli.items[k]){deli.place(deli.items[k].layout,add,grid);return a}
 switch(k){
  case 'luna':
   add(-55,5,38,40);add(56,1,37,41);add(-27,-27,40,37);add(23,-34,42,40)
   add(-30,31,43,32);add(31,30,44,34);add(0,0,38,37)
   return require("components/squishy-canvas/filling").setup(a,['ice','mist','mist','ice','mist','ice','mist'])
  case 'frost':add(0,34,58,54);add(0,-40,43);add(-59,9,21);add(59,9,21);return a
  case 'nectar':add(-51,-4,31,21);add(51,-4,31,21);add(-28,54,24,34);add(28,54,24,34);add(0,14,37,44);add(0,-46,37);return a
  case 'sakura':require("components/squishy-canvas/cake").seed(add);return a
  case 'orbit':{
   add(-63,27,29,44);add(51,51,36,29);add(-34,-36,24,42)
   add(39,-34,46,43);a[a.length-1].ring=true;add(39,-34,24)
   add(-9,38,27);add(-7,-3,12);add(21,13,11);add(-71,-35,11)
   return require("components/squishy-canvas/filling").setup(a,['noodle','noodle','sausage','white','yolk','fish','corn','corn','corn'])
  }
  case 'aurora':{
   add(-69,-13,30,37);add(50,-51,29);add(83,3,21)
   for(let i=0;i<6;i++){
    const angle=i*Math.PI/3+.24
    add(44*Math.sin(angle),14-44*Math.cos(angle),19,21)
    a[a.length-1].branch=angle
   }
   add(0,14,23);return require("components/squishy-canvas/filling").setup(a,['blue','pearl','lemon',...Array(6).fill('ice'),'heart'])
  }
  case 'paw':
   add(-61,-30,26);add(-26,-56,26);add(26,-56,26);add(61,-30,26)
   add(0,21,52);break
  case 'blossom':
   for(let j=0;j<6;j++)add(57*Math.sin(j*Math.PI/3),-57*Math.cos(j*Math.PI/3),32)
   add(0,0,37);break
  case 'chick':
   add(-65,13,32);add(0,-36,39);add(65,13,32);add(0,28,40);break
  case 'salmon':
   add(0,-48,40);add(-53,5,32);add(0,13,32);add(53,5,32);add(0,60,33);break
  case 'swirl':
   for(let j=0;j<5;j++)add(56*Math.cos(j*1.257),56*Math.sin(j*1.257),35)
   add(0,0,33);break
  case 'bearbun':
   add(-57,-55,34);add(57,-55,34);add(0,0,42)
   add(-46,48,42);add(46,48,42);break
  case 'bunny':
   add(-34,-66,29);add(34,-66,29);add(-46,9,35);add(46,9,35);add(0,57,38);break
  case 'muscat':
   for(const [x,y,r] of [[-29,-57,28],[28,-54,29],[-57,-9,29],[0,-6,30],[57,-7,28],[-29,40,29],[28,39,28],[0,78,22]])add(x,y,r,r*1.05)
   break
  case 'matchastick':grid(2,3,96,61,43,34);break
  case 'sesamebar':grid(3,2,65,90,29,46);break
  case 'tamago':grid(2,2,98,80,48,37);break
  case 'mangopuff':add(0,-47,45,42);add(-48,32,47);add(48,32,47);break
  case 'pinkbun':grid(2,2,86,79,44,41);break
  case 'roastyam':add(-61,4,34,44);add(0,0,37,58);add(61,-4,34,44);break
  case 'mandarin':
   for(let i=0;i<7;i++){
    const angle=i*2*Math.PI/7
    add(55*Math.sin(angle),-55*Math.cos(angle),25,25)
    a[i].angle=angle
   }
   break
  case 'pepper':
   for(const [x,y,w,h] of [[-51,-55,44,34],[38,-61,41,36],[-65,15,33,38],[9,8,40,32],[73,3,26,34],[-31,72,48,28],[54,66,35,31]])add(x,y,w,h)
   break
  case 'chestnut':grid(2,2,98,97,51,49);break
  case 'taro':add(0,-47,54);add(-52,44,52);add(52,44,52);break
  case 'glutinous':grid(2,2,97,98,48,48);break
  case 'boba':
   for(let i=0;i<8;i++)add(69*Math.cos(i*Math.PI/4),69*Math.sin(i*Math.PI/4),30)
   add(0,0,37);break
  case 'macaron':grid(4,1,47,0,24,70);break
  case 'grapeball':add(-36,-32,35);add(36,-32,35);for(let i=-1;i<=1;i++)add(i*69,35,35);break
  case 'osmanthus':
   for(let j=0;j<3;j++)for(let i=0;i<=j;i++)add((i-j/2)*66,j*58-51,33)
   break
  case 'sticks':grid(3,3,66,58,31,35);break
  case 'rice':grid(3,4,57,46,33,21);break
  case 'soda':grid(2,3,76,55,41,31);break
  case 'buttercube':grid(3,3,56,55,27,26);break
  case 'cacao':grid(3,3,70,68,35,34);break
  case 'minty':
   for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++)add(i*(j?30:39),j*40,20)
   break
  default:
   a.discrete=false
   grid(3,3,67,k==='flan'?43:61,36)
 }
 if(k==='bun'||k==='flan'){
  // Assign each visible pearl to the same nearest target used for touch.
  for(const p of a)p.beads=[]
  function attach(x,y,r,index){
   const dist=p=>(p.x-x)**2+(p.y-y)**2
   const owner=a.reduce((p,q)=>dist(p)<dist(q)?p:q)
   owner.beads.push({x,y,r,index})
  }
  if(k==='bun'){
   for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)attach(48*i+j*14,j*44,29,5*j+i+12)
  }else for(let i=1;i<=42;i++){
   const t=i*2.4,r=Math.sqrt(i/42)
   attach(-52+r*Math.cos(t)*46,r*Math.sin(t)*74,8+i%5,i)
  }
  if(k==='flan')for(let j=-1;j<=1;j++)attach(60,j*42,20,44+j)
 }
 return a
}
function distance(f,p){
 const x=(f.x-p.x)/p.w,y=(f.y-p.y)/p.h
 if(p.angle==null)return Math.hypot(x,y)
 const u=Math.cos(p.angle),v=Math.sin(p.angle)
 return Math.hypot(x*u+y*v,(y*u-x*v)/1.65)
}
function step(b,dt){
 const a=b.parts,f=b.finger
 for(const p of a)if(p.done){
  const duration=p.strands ? .74:p.jet ? .32:.54
  p.open=Math.min(1,p.open+dt/duration)
 }
 if(!f)return
 if(b.special.character)return require("components/squishy-canvas/characterBag").step(b,f,dt)
 if((b.soft||f.part&&f.part.done)&&!f.spent&&b.hold<.65&&!f.mixing){
  for(const p of a)if(p.grains)for(const g of p.grains){
   const u=g.x-f.x,v=g.y-f.y
   const spread=dt*1.45*Math.exp(-(u*u+v*v)/900)
   g.x+=u*spread;g.y+=v*spread
  }
  for(const p of a)if(p.grains)bound(b,p.grains)
 }
 if(b.soft||f.spent||Math.hypot(f.x-f.x0,f.y-f.y0)>9)knead(b,f)
 if(b.soft||f.spent||f.mixing)return
 if(!f.part){
  let best=1.55
  for(const p of a){
   const dist=Math.hypot(f.x-39,f.y+34)
   if(p.fill&&(p.fill.name==='white'&&dist<25||p.fill.name==='yolk'&&dist>=25))continue
   const r=distance(f,p)
   if(r<best){best=r;f.part=p}
  }
 }
 const p=f.part
 if(!p||p.done||distance(f,p)>1.55)return
 const old=p.press
 p.press=Math.min(1,old+dt*(.8+.2*b.power)/(.29*(p.fill?p.fill.hold:b.mat.hold)))
 if(old<.48&&p.press>=.48)b.play('rustle')
 if(p.press<1)return
 if(b.kind==='aurora'&&(p.layer||0)<2){
  p.layer=(p.layer||0)+1;p.press=0;f.spent=true
  b.play(p.layer===1?'crack':'knead')
  b.setData({hint:p.layer===1?'冰衣裂开 · 松手再按':'夹心露出 · 再按一次捏开'})
  return
 }
 if(b.special.secret&&p.fill&&p.fill.texture==='liquid'){
  const len=Math.max(1,Math.hypot((f.x-p.x)/p.w,(f.y-p.y)/p.h)/.8)
  p.jet={x:p.x+(f.x-p.x)/len,y:p.y+(f.y-p.y)/len,start:b.clock,seed:Math.random()*6}
 }
 f.spent=p.done=true
 release(p,a.indexOf(p))
 f.lastX=f.x;f.lastY=f.y
 const sounds={strand:'stretch',silk:'stretch',coil:'knead',mash:'knead',crumb:'crack',snow:'rustle',bubble:'release'}
 b.play(b.kind==='luna'||b.kind==='frost'?'knead':b.kind==='nectar'?'crack':p.fill?sounds[p.fill.texture]||'burst':'burst')
 const left=a.filter(q=>!q.done).length
 if(left&&b.special.secret)b.setData({hint:'还剩 '+left+' 处 · '+b.special.hint})
 else if(left)b.setData({hint:'按住捏开 · 把两团馅推到一起'})
 else{
  b.soft=true;b.time=0;b.holeX=p.x;b.holeY=p.y
  b.setData({hint:'全部捏开啦 · 推揉、拉开再混合'})
 }
}
// The filling lives in bag coordinates, independent of the original shell cells.
function release(p,index){
 p.grains=[]
 if(p.fill&&p.fill.name==='noodle'){
  p.strands=true
  // Three rows of draggable anchors keep each ribbon continuous.
  const a=p.h>p.w?-.21:1.31
  for(let i=0;i<9;i++){
   const x=(i%3-1)*22,y=(Math.floor(i/3)-1)*37
   p.grains.push({x:p.x+x*Math.cos(a)-y*Math.sin(a),y:p.y+x*Math.sin(a)+y*Math.cos(a),angle:a,r:13,fill:p.fill})
  }
  return
 }
 for(let i=0;i<9;i++){
  const angle=i*Math.PI/4+index*1.7,dist=p.ring ? .79:i===8?0:.62+.07*Math.sin(index+i)
  p.grains.push({fill:p.fill,angle,x:p.x+p.w*dist*Math.cos(angle),y:p.y+p.h*dist*Math.sin(angle),r:Math.sqrt(p.w*p.h)*(p.ring ? .33:i===8?.75:.57)})
 }
}
function knead(b,f){
 const x=f.lastX==null?f.x0:f.lastX,y=f.lastY==null?f.y0:f.lastY
 const dx=f.x-x,dy=f.y-y,len=Math.hypot(dx,dy)
 if(!len)return
 f.lastX=f.x;f.lastY=f.y
 const points=[]
 for(const p of b.parts)if(p.grains)points.push(...p.grains)
 if(!points.length)return
 const n=Math.ceil(len/7)
 const grip=.96
 for(let j=0;j<n;j++){
  const X=x+dx*j/n,Y=y+dy*j/n
  let moved=false
  for(const g of points){
   const u=g.x-X,v=g.y-Y,d=(u*u+v*v)/(44+g.r)**2
   if(d>=1)continue
   if(g.gripId!==f.mixId||!f.mixId){
    if(!f.mixId)f.mixId={}
    g.gripId=f.mixId;g.weight=.15+.85*Math.exp(-((g.x-f.x0)**2+(g.y-f.y0)**2)/1200)
   }
   const liquid=g.fill&&g.fill.texture==='liquid'
   const noodle=g.fill&&g.fill.name==='noodle'
   const drag=liquid||noodle||b.kind==='luna'?g.fill.grip:grip
   const amount=g.weight*drag*(1-d)**2/n
   g.x+=dx*amount;g.y+=dy*amount
   const m=amount*len/42
   if(liquid)g.y+=m*9
   else if(!noodle){g.x-=u*m*.28;g.y-=v*m*.28}
   moved=true
  }
  if(!moved)continue
  if(!f.mixing)b.play('knead')
  f.mixing=true
  // Resist packing all the paste into a single dot, even across different balls.
  for(let i=0;i<points.length;i++){
   const a=points[i]
   for(let k=0;k<i;k++){
    const z=points[k],u=a.x-z.x,v=a.y-z.y,r=(a.r+z.r)*.46
    const d2=u*u+v*v
    if(d2>=r*r)continue
    const m=.29*(r/Math.sqrt(d2+.001)-1)
    a.x+=u*m;a.y+=v*m;z.x-=u*m;z.y-=v*m
   }
  }
  bound(b,points)
 }
}
function bound(b,points){
 const {w,h,wrap}=b.special
 for(const g of points){
   const power=wrap==='seal'?5:2.2
   const limit=Math.max(1,(Math.abs(g.x/(w-g.r*.5))**power+Math.abs(g.y/(h-g.r*.5))**power)**(1/power))
   g.x/=limit;g.y/=limit
 }
}
function draw(c,b,a,oval,palette,dx,dy){
 const k=b.kind,cream=['#ffffff','#fff8e3','#cda980']
 const milk=['sticks','osmanthus','rice'].includes(k)
 c.fillStyle=milk&&k!=='sticks'?palette[1]:k==='cacao'?'#ebd2bc':'#fff9ef'
 c.fillRect(-190,-180,380,360)
 if(k==='muscat'){
  const mist=c.createLinearGradient(0,-105,0,106)
  mist.addColorStop(0,'#f1f5cb');mist.addColorStop(1,'#c8dc89')
  c.fillStyle=mist;c.fillRect(-120,-110,240,220)
  c.beginPath();c.moveTo(6,-100);c.quadraticCurveTo(-8,-72,0,-55)
  c.strokeStyle='#88914a';c.lineWidth=4;c.stroke()
  oval(c,21,-81,19,8,'#8cb951',-.35)
  oval(c,-13,-80,13,6,'#a0c763',.4)
 }
 if(k==='osmanthus'||k==='rice')for(let i=0;i<65;i++)
  oval(c,110*Math.sin(i*19),101*Math.cos(i*21),3,1,k==='rice'?'#301b14':'#955112',i)
 require("components/squishy-canvas/paste")(c,b,a,oval)
 a.forEach((p,i)=>{
  if(p.open>=1)return
  const t=p.open,q=p.press*(1-t),wave=Math.sin(t*Math.PI)
  const u=p.x-(b.px||0),v=p.y-(b.py||0),s=b.depth*Math.exp(-(u*u+v*v)/2000)
  c.save()
  c.globalAlpha=1-t;c.translate(p.x+dx*(.14+t*.6)+u*s*.44,p.y+dy*(.14+t*.6)+v*s*.44)
  c.scale(p.w*(1+.08*q+.1*wave),p.h*(1-.22*q-.12*t))
  if(k==='mandarin'){c.rotate(i*2*Math.PI/7);c.scale(1,1.65)}
  if(k==='pepper')c.rotate(.35*Math.sin(i*3.7))
  const colors=k==='macaron'?[
   ['#fffada','#9be0c7','#409c97'],['#fff5f4','#ffb1bd','#c36481'],
   ['#fffcd8','#ffe274','#e69933'],['#fffbff','#c7b3fc','#9473b9']
  ][i]:k==='boba'&&i!==8?cream:milk||k==='minty'&&i%3?cream:palette
  const g=c.createRadialGradient(-.33,-.43,0,0,0,1.06)
  colors.forEach((color,j)=>g.addColorStop(j/2,color))
  function shape(fill){
   c.beginPath()
   for(let j=0;j<=64;j++){
    const angle=j*Math.PI/32,x=Math.cos(angle),y=Math.sin(angle)
    const n=deli.items[k]?deli.items[k].n:['tamago','sesamebar','matchastick','glutinous','buttercube','sticks','rice','cacao'].includes(k)?5:2
    const r=(1+.06*t*Math.sin(7*angle+i))/(Math.abs(x)**n+Math.abs(y)**n)**(1/n)
    if(k==='pear'||k==='fig')c.lineTo(x*r*(.84+.27*y),y*r)
    else if(k==='palmier')c.lineTo(x*r*(1-y*.32),y*r+.33*Math.exp(-x*x*18)*Math.max(0,-y))
    else if(k==='lemonpie'||k==='dumpling'||k==='canel'){
     const edge=1+.046*Math.cos(angle*(k==='lemonpie'?19:k==='canel'?12:10))
     c.lineTo(x*r*edge,y*r*edge)
    }else if(k==='edamame')c.lineTo(x*r,.77*y*r+.31*x*x-.08)
    else c.lineTo(x*r*(k==='chestnut'?1+y*.18:k==='mandarin'?1-y*.46:1),y*r)
   }
   c.closePath();c.fillStyle=fill;c.fill()
  }
  shape(g);c.clip()
  if(deli.items[k])decorate(c,k,i,oval)
  else if(k==='matchastick'){
   for(let j=0;j<3;j++)oval(c,-.5+j*.3,.05,.065,1.1,'#fffbdc30',.08)
   for(let j=0;j<18;j++)oval(c,.83*Math.cos(j*8+i),.94*Math.sin(12*j),.026,.031,'#445a3366')
  }else if(k==='sesamebar'){
   for(let j=0;j<6;j++)oval(c,-.96+j*.4,-.91,.27,.16+.24*Math.abs(Math.sin(i+j)),cream[1])
   for(let j=0;j<15;j++)oval(c,.91*Math.sin(18*j+i),.81*Math.cos(j*12),.04,.07,j%3?'#23191c':'#f9d9a2',j)
  }else if(k==='tamago'){
   c.lineWidth=.095;c.strokeStyle='#b3603080';c.beginPath()
   for(let j=0;j<115;j++){
    const a=j*.15,r=.05+j*.008
    c.lineTo(r*Math.cos(a),.8*r*Math.sin(a))
   }
   c.stroke();c.fillStyle='#99491f66';c.fillRect(-1,.73,2,.27)
  }else if(k==='mangopuff'){
   for(let j=0;j<13;j++)oval(c,.75*Math.cos(j*8),.62*Math.sin(j*11),.092,.09,j%3?'#fffbe2bc':'#f4734b',j)
   oval(c,-.17,-.32,.55,.26,'#fff8e4b0',-.46)
  }else if(k==='pinkbun'){
   oval(c,0,.17,1.1,.24,'#fff4df',-.14)
   oval(c,.01,.08,.44,.34,'#dc3358',-.1)
   for(let j=0;j<7;j++)oval(c,.31*Math.cos(j*4),.08+.21*Math.sin(j*4),.025,.043,'#ffe4aa',j)
  }else if(k==='roastyam'){
   c.lineWidth=.07;c.strokeStyle='#faae40';c.beginPath();c.moveTo(-1,.22)
   c.lineTo(-.4,.06);c.lineTo(.22,.18);c.lineTo(1,.03);c.stroke()
   for(let j=0;j<13;j++)oval(c,.83*Math.cos(j*8),.77*Math.sin(j*19),.08,.02,'#ffb28270',-.3)
  }else if(k==='mandarin'){
   for(let j=-2;j<=2;j++)oval(c,j*.31,-.12,.085,.6,'#fff6ad63',j*.13)
  }else if(k==='pepper'){
   for(let j=0;j<22;j++)oval(c,.83*Math.cos(j*7+i),.77*Math.sin(j*23),.035,.061,j%4?'#412828a8':'#60743e',j)
  }else if(k==='chestnut'){
   oval(c,0,.84,.95,.27,'#e8a94e')
   oval(c,-.29,-.25,.51,.71,'#ffab2c99',.55)
  }else if(k==='boba'){
   for(let j=0;j<4;j++){
    const a=j*1.57+i
    oval(c,.53*Math.cos(a),.53*Math.sin(a),.17,.17,'#3e211a')
   }
  }else if(k==='taro'){
   for(let j=-1;j<=1;j++)oval(c,j*.63,.21,.1,.52,'#ac70b879',.45+j)
  }else if(k==='macaron'){
   c.fillStyle='#fff2d6';c.fillRect(-.15,-1,.3,2)
  }else if(k==='glutinous'){
   for(let j=0;j<39;j++)oval(c,.86*Math.sin(j*23),.85*Math.cos(j*17),.045,.022,'#c98b4138',j)
  }else if(k==='muscat'){
   oval(c,.12,.22,.78,.71,i%2?'#e9f7824d':'#fff38745')
   oval(c,-.35,-.5,.26,.105,'#ffffffbe',-.57)
   oval(c,-.61,-.23,.066,.09,'#ffffffa0',.4)
   c.beginPath();c.arc(0,0,.85,.3,1.39)
   c.strokeStyle='#ffffc384';c.lineWidth=.055;c.stroke()
  }else if(k==='grapeball'){
   oval(c,-.29,-.48,.22,.09,'#ffffffaa',-.52)
  }
  if(!t&&k==='buttercube')for(const x of [-.5,.5])for(const y of [-.5,.5])oval(c,x,y,.075,.075,'#ab712b88')
  c.restore()
 })
}
module.exports={create,step,draw}

},
"components/squishy-canvas/pouch":function(module,exports,require){
const pockets=require("components/squishy-canvas/pockets")
const {trace,shadow}=require("game/outline")
const {sin,cos,PI}=Math
function ramp(g,...stops){
 stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col))
 return g
}
function poly(c,color,...pts){
 c.beginPath();c.moveTo(pts[0],pts[1])
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
 c.closePath();c.fillStyle=color;c.fill()
}
// Pleated gussets radiate from the pinched end of twist and tied wrappers.
function knot(c,x,y,a,size){
 c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
 for(let i=0;i<9;i++){
  const u=57+3*sin(i*1.6),v=-43+i*10
  poly(c,ramp(c.createLinearGradient(0,0,u,v),'#968991aa','#ffffffbb',i%2?'#c2bdccaa':'#fffdf5dc'),0,-9,u,v,u+2,v+15,0,9)
  poly(c,'#ffffffad',0,0,u,v,u-4,v+3)
 }
 c.fillStyle='#f8f1d9';c.fillRect(-4,-11,6,22);c.restore()
}
// The wave and all loose crumbs are drawn under the continuous film.
function pack(c,b,oval){
 const {kind,special:t,depth:d,nodes,flowX,flowY}=b
 const {w,h,wrap,name}=t,[light,mid,dark]=t.profile.colors
 const pulse=b.soft&&!b.parts?sin(PI*Math.min(1,b.time/.46)):0
 const x=b.px||0,y=b.py||0
 const dx=flowX*.56,dy=flowY*.56
 c.clearRect(-400,-400,800,800)
 shadow(c,5,h+8,w*1.39,24,.55)
 c.save()
 if(wrap==='twist'){
  for(const sign of [-1,1]){
   const n=nodes[sign>0?32:96]
   knot(c,n.x+n.u-sign*9,n.y+n.v,sign===1?dy*.012:PI-dy*.012,1)
  }
 }else if(wrap==='tie'){
  knot(c,nodes[0].u,nodes[0].v-h+6,-PI/2+dx*.008,.89)
 }else{
  for(const sign of [-1,1]){
   c.save();c.scale(1,sign)
   const seam=nodes[sign>0?64:0]
   c.translate(seam.u,h-19+sign*seam.v)
   const g=ramp(c.createLinearGradient(0,0,0,42),'#c6c1c090','#fffefdce','#cdc6bb94','#ffffffd9')
   poly(c,g,-99,0,103,-6,117,40,28,37,-48,41,-117,39)
   c.fillStyle='#ffffffad'
   for(let i=0;i<4;i++)c.fillRect(-109,20+i*2,217,1)
   for(let i=-105;i<108;i+=4)c.fillRect(i,20,1,7)
   c.restore()
  }
 }
 c.restore()
 trace(c,nodes);c.save();c.clip()
 const body=ramp(c.createRadialGradient(-42,-49,3,3,16,w*1.23),light,mid,dark)
 c.fillStyle=t.secret?'#fff2de77':kind==='cacao'?'#ead7bf':body;c.fillRect(-240,-240,480,480)
 const bump=(u,v,r,color,ratio=1)=>{
  const dist=Math.hypot(u-x,v-y),push=d*Math.exp(-dist*dist/3400)
  const j=pulse*sin(u*43+v)*8
  const X=u+(u-x)*push*.65+dx*(.5+push)+j,Y=v+(v-y)*push*.62+dy*(.5+push)-j
  r*=1-push*.27
  c.save();c.translate(X,Y);c.rotate(.16*sin(u));c.scale(r,r*ratio)
  c.fillStyle=ramp(c.createRadialGradient(-.36,-.42,0,0,0,1.06),...color)
  c.beginPath();c.arc(0,0,1,0,PI*2);c.fill();c.restore()
 }
 const palette=[light,mid,dark]
 const parts=b.parts||pockets.create(kind)
 if(t.secret&&!t.character)require("components/squishy-canvas/treasure")(c,b,parts)
 else if(t.character)require("components/squishy-canvas/characterBag")(c,b,parts,oval)
 else if(parts.discrete)pockets.draw(c,b,parts,oval,palette,dx,dy)
 else {
 if(kind==='milk'){
  for(let i=0;i<5;i++)bump(-87+i*44,8*sin(i*3),61,palette,1.9)
 }else if(kind==='soy'){
  bump(0,4,108,palette,.93)
  for(let i=1;i<58;i++)oval(c,85*sin(i*21),68*cos(i*43),1.4,.8,'#b9835061',i)
 }
 }
 if(kind==='bun'||kind==='flan'){
  const bread=kind==='bun'
  require("components/squishy-canvas/paste")(c,b,parts,oval)
  for(const p of parts)for(const bead of p.beads){
   const {x:X,y:Y,r,index:i}=bead,t=p.open
   if(t>=1)continue
   const colors=i>42?['#fffbee','#ffe39a','#eba743']:bread?['#ffeab4','#f6b366','#c97c40']:['#fff5ab','#ffbc28','#bc5b0b']
   const z=Math.min(1,t*2.6)
   if(z<1){
    bump(X,Y,r*(1+.24*sin(z*PI)-z*z),colors,.94-.36*z)
    if(bread)for(let j=0;j<4;j++)oval(c,X+12*sin(i+j*2),Y+14*cos(i*3+j),3*(1-z),1.5,'#365538bc',i+j)
   }

  }
 }else if(!parts.discrete){
  require("components/squishy-canvas/paste")(c,b,parts,oval)
 }

 if(kind!=='luna'){
  const jewel=require("components/squishy-canvas/starCloud").jewel
  for(const p of parts){
   if(!p.open||p.open>=1||p.jet||p.strands)continue
   const u=p.open,o=p.tear||p
   c.save();c.globalAlpha=sin(PI*u)
   for(let j=0;j<4;j++)jewel(c,o.x+15*sin(3*j+u+p.x),o.y-29*u+8*cos(j*4),1.7+1.6*sin(PI*u),4)
   c.restore()
  }
 }
 // A pressure shadow rises into a narrow rim around the finger.
 if(d>.01){
  c.globalAlpha=d
  c.fillStyle=ramp(c.createRadialGradient(x-5,y-5,0,x,y,53),'#48243383','#66343849','#ffffff70','#ffffff00')
  c.fillRect(x-60,y-60,120,120);c.globalAlpha=1
 }
 c.restore()
 if(wrap==='tie'){
  c.save();c.translate(nodes[0].u,nodes[0].v-h)
  poly(c,'#f9f6f0aa',-18,-15,-59,19,0,7,62,17,21,-15)
  c.fillStyle='#ac8261';c.fillRect(-15,-6,30,5);c.restore()
 }
 c.save()
 // The bag stays sealed, including the seam, print and creases.
 trace(c,nodes);c.clip()
 c.fillStyle=ramp(c.createLinearGradient(-w,-h,w,h),'#a79eacbb','#ffffff88','#f6f4ff43','#ffffff69','#91849493')
 if(t.secret)c.globalAlpha=.27
 c.fillRect(-230,-230,460,460)
 c.globalAlpha=1
 for(let i=0;i<16;i++){
  if(i%5===1)continue
  const n=nodes[i*8],X=n.x+n.u,Y=n.y+n.v
  const a=.64+.19*sin(i*47),U=X*a+dx*.45,V=Y*a+dy*.45
  const width=t.secret?2.7:6+5*sin(i*3.7)
  c.save();c.translate(X,Y);c.rotate(Math.atan2(V-Y,U-X))
  const len=Math.hypot(U-X,V-Y),bend=9*sin(i*31)
  c.fillStyle=ramp(c.createLinearGradient(0,-width,0,width),'#65566b00','#77657844','#fffefaac','#fffafa00')
  c.beginPath();c.moveTo(-6,-width);c.quadraticCurveTo(len*.6,bend-width*.32,len,0)
  c.quadraticCurveTo(len*.35,bend+width*.62,-6,width);c.fill();c.restore()
 }
 if(d>.02){
  c.globalAlpha=d*.67
  for(let i=0;i<11;i++){
   const a=i*2.4,r=47+18*sin(i*51)
   poly(c,'#fffdfaaa',x+17*cos(a),y+17*sin(a),x+r*cos(a)+dx,y+r*sin(a)+dy,x+24*cos(a+.19),y+24*sin(a+.19))
  }
 }
 c.globalAlpha=1
 c.globalAlpha=d>.08?.12:parts.some(p=>p.done)?.32:.82;c.translate(dx*.35,dy*.35);c.rotate(-.035+dx*.003)
 if(t.character||t.secret){c.translate(0,-90);c.scale(.62,.62)}
 if(!t.secret){
 c.textAlign='center'
 c.fillStyle=kind==='cacao'?'#fff6de':'#56372e'
 c.font='bold 16px sans-serif';c.fillText(name,0,6)
 c.font='8px sans-serif';c.fillText(t.secret?'✦  PRIVATE  RESERVE  ✦':'C R U N C H Y   •   D E L I',0,19)
 if(!t.character&&!t.secret){
 c.fillStyle=kind==='bun'?'#a1432f':'#49786a';c.fillRect(-20,-26,40,12)
 c.fillStyle='#fffaf0';c.fillText('SOFT',0,-17)
 }
 }
 c.restore()
 if(t.secret&&kind!=="luna")require("components/squishy-canvas/gift").bow(c,b,nodes[0].u,nodes[0].v-h)
 trace(c,nodes);c.strokeStyle='#ffffffbd';c.lineWidth=2;c.stroke()
}
module.exports=pack

},
"components/squishy-canvas/squishy-canvas":function(module,exports,require){
const nav=require("nav")
const pockets=require("components/squishy-canvas/pockets")
const peel=require("components/squishy-canvas/peel")
const dough=require("components/squishy-canvas/dough")
const surprises=require("game/surprises")
const bakery=require("game/bakery")
const levels=require("game/mergeConfig")
const egg=require("components/squishy-canvas/egg")
const wax=require("game/wax")
const materials=require("game/materialConfig")
const audio=require("utils/audio")
const toys=require("data/toys")
const details=require("components/squishy-canvas/details")
const physics=require("game/physics")
const cracks=require("game/crackEngine")
const shards=require("game/particleEngine")
const hint='长按桃子，捏碎脆皮'
function oval(c,x,y,w,h,color,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h)
 c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fillStyle=color;c.fill();c.restore()
}
module.exports=({
 properties:{bag:Boolean,choice:{type:Object,value:null}},
 data:{hint,done:false,muted:false},
 lifetimes:{
  ready(){
   nav.nextTick(()=>this.mount(0))
  },
  detached(){this.dead=true;clearTimeout(this.retry);this.stop();if(this.sound)this.sound.destroy()}
 },
 pageLifetimes:{
  hide(){this.hidden=true;this.end();this.stop();if(this.sound)this.sound.stop()},
  show(){this.hidden=false;if(this.ctx)this.wake()}
 },
 methods:{
  reveal(){if(this.data.gift)nav.redirectTo({url:'/pages/squishy/squishy?secret='+this.data.gift})},
  complete(){
   const c=this.data.choice
   let reward={}
   if(c&&c.bake==null&&!(this.special&&this.special.secret)){
    try{reward=require("data/vault").finish()}catch(e){console.warn(e)}
   }
   this.setData({done:true,...reward})
  },
  mount(attempt){
   if(this.dead)return
   {const info=this.layers.peach
    if(this.dead)return
    if(!info||!info.node||!info.width||!info.height){
     if(attempt<4)this.retry=setTimeout(()=>this.mount(attempt+1),40)
     return
    }
    const canvas=this.canvas=info.node
    const dpr=Math.min(3,(wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync()).pixelRatio)
    canvas.width=info.width*dpr;canvas.height=info.height*dpr
    this.scale=Math.min(info.width,info.height)/360
    this.left=info.left;this.top=info.top
    this.cx=info.width/2;this.cy=info.height*.5
    const c=this.ctx=canvas.getContext('2d')
    require("game/outline").smooth(c)
    const sx=canvas.width/info.width,sy=canvas.height/info.height
    c.setTransform(sx*this.scale,0,0,sy*this.scale,sx*this.cx,sy*this.cy)
    this.reset()
   }
  },
  toggleSound(){
   if(this.sound)this.sound.stop()
   this.setData({muted:!this.data.muted})
  },
  play(event){
   if(this.hidden||this.data.muted||!this.sound)return
   this.sound.play(event,this.power,this.speed,this.progress)
  },
  again(){this.triggerEvent('again')},
  change(){this.triggerEvent('change')},
  stop(){
   if(this.frame!=null)this.canvas.cancelAnimationFrame(this.frame)
   this.frame=null
  },
  reset(){
   if(!this.ctx)return
   this.stop()
   this.dough=null;this.lines=[];this.pieces=[]
   this.finger=null;this.progress=0;this.soft=false;this.depth=0;this.time=0
   this.kind=this.data.choice?this.data.choice.id:'peach'
   this.eggType=null
   this.profile=toys[this.kind]
   this.bag=this.data.bag
   this.mat=this.bag?{...materials.peach,film:true,shell:[64,12,52,19],core:[32,9,72,24],drag:86,hold:.65}:materials[this.kind]
   this.bake=this.data.choice?this.data.choice.bake:null
   if(this.bake!=null){
    const m=levels[this.bake]
    this.profile={shape:(x,y)=>bakery.point(m.id,Math.atan2(-y,x)).map(v=>v*118),colors:[m.core,m.core,m.color,m.color]}
    this.mat={...this.mat,ink:'#77341d',chips:[m.color,m.core,'#ffe7b3'],hold:1.25+m.damping*.036,core:[24+m.bounce*95,m.damping,65,19]}
   }
   this.special=surprises[this.kind]
   if(this.special){
    this.mat=this.special.mat
    if(this.special.wrap)this.bag=true
    this.profile=this.special.profile
   }
   this.film=this.mat.film
   this.px=this.py=0;this.flowX=this.flowY=this.speed=this.hold=0
   this.fell=this.finished=false
   this.power=.45
   if(!this.special&&this.bake==null&&!this.skin)wax.load(this.canvas,this.kind,img=>{
    if(this.dead)return
    this.skin=img
    if(!this.hidden)this.paint(0)
   })
   this.clock=0;this.crackIndex=0
   if(!this.sound)this.sound=audio.create(this.special?this.special.audio:this.kind,this.bag,this.special?this.special.pitch:1,this.special&&this.special.wrap,this.special&&this.special.secret)
   else this.sound.stop()
   this.nodes=physics.create(this.profile?this.profile.shape:undefined)
   this.foam=!!(this.special&&this.special.foam)
   this.settle=0
   this.peel=this.foam?null:peel.create(this)
   this.parts=this.special&&this.special.wrap?pockets.create(this.kind):null
   this.setData({gift:'',remaining:0,hint:this.special&&this.special.secret?this.special.hint:this.foam?'轻压揉一揉 · 松手慢慢鼓起来':this.peel?'轻点开裂 · 按住滑动刮掉碎壳':this.parts?'按住一处捏开 · 滑动揉馅':this.bag?'隔袋轻揉 · 长按捏松内馅':this.kind==='egg'?'长按捏开，看看是哪种蛋':this.film?'拖动揉捏 · 长按撑开薄膜':this.profile?'长按'+this.data.choice.toy+'，捏碎脆皮':hint,done:false});this.paint(0)
  },
  point(t){
   if(!t||!(this.scale>0))return null
   const x=Number.isFinite(t.x)?t.x:(Number.isFinite(t.pageX)?t.pageX:t.clientX)-this.left
   const y=Number.isFinite(t.y)?t.y:(Number.isFinite(t.pageY)?t.pageY:t.clientY)-this.top
   if(!Number.isFinite(x)||!Number.isFinite(y))return null
   return {x:(x-this.cx)/this.scale,y:(y-this.cy)/this.scale}
  },
  start(e){
   if(!this.nodes||this.finger)return
   const t=e.touches[0],point=this.point(t)
   if(!point)return
   const {x,y}=point
   if(!physics.hit(this.nodes,x,y)&&!(this.parts&&this.parts.rest&&physics.hit(this.parts.rest,x,y)))return
   this.hold=0;this.speed=0;this.moved=Date.now();this.force=t.force||0;this.power=this.force||.45
   this.finger={x,y,id:t.identifier,x0:x,y0:y,dx:0,dy:0}
   if(this.peel&&!this.soft){
    peel.touch(this,this.finger)
    if(this.peel.stage==='heart'&&this.kind!=='jelly'){
     this.peel.stage='dough';this.progress=1;this.paint(0)
    }
    this.wake();return
   }
   if(!this.foam&&!this.soft&&!this.film&&!this.lines.length){
    this.lines=this.kind==="brick"&&this.bake==null?cracks.tiles(x,y):cracks.grow(x,y,this.mat.rays)
    if(this.kind==='yam'){
     for(const l of this.lines){
      l.y=y+(l.y-y)*.24+(l.x-x)*.16
      l.Y=y+(l.Y-y)*.24+(l.X-x)*.16
     }
    }
    if(this.kind==='roll'){
     const fold=(u,v)=>x+(u-x)*.35+(v-y)*.19*Math.sign(x||1)
     for(const l of this.lines){l.x=fold(l.x,l.y);l.X=fold(l.X,l.Y)}
    }
   }
   this.play(this.soft?"knead":"press")
   this.wake()
  },
  move(e){
   const f=this.finger
   if(!f)return
   const t=e.touches.find(t=>t.identifier===f.id)
   if(!t)return
   const point=this.point(t)
   if(!point)return
   const {x,y}=point
   if(!this.soft&&!physics.hit(this.nodes,x,y)&&Math.hypot(x,y)>124)return this.end()
   const k=Math.min(1,(this.dough?158:130)/Math.max(1,Math.hypot(x,y)))
   const now=Date.now()
   this.speed=Math.min(1,Math.hypot(f.x-x*k,f.y-y*k)/Math.max(8,now-this.moved)*1.9)
   this.moved=now;this.force=t.force||0
   if(this.speed>.08){
    if(this.bag&&(!this.soft||this.speed>.24))this.play('rustle')
    if(this.foam)this.play('knead')
    if(this.soft)this.play(this.speed>.52?'stretch':'knead')
   }
   f.x=x*k;f.y=y*k
   const s=Math.min(1,(this.soft||this.foam?this.mat.drag:this.mat.shell[2]*.45)/Math.max(1,Math.hypot(x-f.x0,y-f.y0)))
   f.dx=(x-f.x0)*s;f.dy=(y-f.y0)*s
  },
  end(e){
   if(!this.finger)return
   if(e&&e.type==='touchend'&&e.touches.some(t=>t.identifier===this.finger.id))return
   if(this.parts)pockets.step(this,0)
   if(this.dough)dough.step(this,0)
   else if(!this.soft||this.time>.45)this.play('release')
   if(this.foam&&this.hold>.18&&(!e||e.type!=='touchcancel'))this.finished=true
   this.finger=null;this.settle=this.dough?0:this.foam?4:2.6
   if(this.dough)this.wake()
  },
  wake(){
   if(this.frame!=null||this.hidden||this.dead)return
   let last=Date.now()
   const tick=()=>{
    this.frame=null
    if(this.dead||this.hidden)return
    const now=Date.now(),dt=Math.max(0,Math.min(.05,(now-last)/1000))
    last=now
    this.paint(dt)
    if(this.finger||(this.soft&&this.time<(this.kind==='egg'?3.7:1.6))||this.pieces.length||this.settle>0)this.frame=this.canvas.requestAnimationFrame(tick)
   }
   this.frame=this.canvas.requestAnimationFrame(tick)
  },
  paint(dt){
   const c=this.ctx,f=this.finger
   this.settle=(this.settle||0)-dt
   if(f){
    this.hold+=dt
    this.power=Math.min(1,this.force>0?.42+this.force*.58:.42+this.hold*.84)
    f.pressure=this.power
    this.px=f.x;this.py=f.y
   }
   if(!this.dough)this.depth+=((f?this.power:0)-this.depth)*Math.min(1,dt*(f?12:this.foam?2.5:4))
   if(this.peel)peel.step(this,dt)
   if(this.parts)pockets.step(this,dt)
   else if(!this.foam&&f&&!this.soft&&(!this.peel||this.peel.stage==="dough")){
    this.progress+=dt*(.85+.15*this.power)/this.mat.hold
    if(!(this.peel&&this.kind!=='jelly')&&this.progress>.15+this.crackIndex*.34 && this.crackIndex<3){
     this.crackIndex++;this.play(this.bag?'rustle':this.film?'stretch':'crack')
    }
    if(this.progress>=1){
     if(this.kind==='egg')this.eggType=egg.pick()
     this.soft=true;this.play(this.peel?'knead':'burst')
     this.holeX=f.x;this.holeY=f.y
     this.dough=dough.create(this)
     if(this.dough)this.depth=0
     this.pieces=this.film||this.peel?[]:shards.burst(this.nodes,this.mat.debris,f)
     if(!this.dough)for(const n of this.nodes){
      n.du+=n.x*((this.bag||this.peel)?.24:.6+Math.random()*.42)
      n.dv+=n.y*((this.bag||this.peel)?.24:.6+Math.random()*.42)
     }
     this.pieces.forEach((p,i)=>{
      p.color=this.mat.chips[i%this.mat.chips.length]
      p.vx+=(p.x-f.x)*.6;p.vy+=(p.y-f.y)*.48
     })
     this.setData({hint:this.dough&&this.dough.snow?(this.kind==='egg'?egg.label(this.eggType)+' · 流完再按蛋黄揉匀':'点哪里，哪里变雪泥 · 滑动揉匀'):this.dough?'按出指印 · 推拉塑形 · 松手定型':this.special?this.special.hint:this.bag?'蜜桃软心已揉松 · 隔袋慢慢捏':this.kind==='egg'?egg.label(this.eggType)+' · 拖动揉捏':this.profile?'拖动软心，松手慢慢回弹':'果冻软心 · 拖动揉捏，松手慢慢回弹'})
    }
   }
   this.clock+=dt
   const steps=Math.max(1,Math.ceil(dt*90))
   const shell=this.peel&&!this.soft
   const contact=shell&&f?(this.peel.stage==='shell'||this.peel.lock===f?null:{...f,dx:f.dx*.22,dy:f.dy*.22,pressure:f.pressure*.4}):f
   if(!this.dough)for(let i=0;i<steps;i++)physics.step(this.nodes,contact,this.soft||(this.foam&&!f),dt/steps,this.mat)
   // Keep the sealed wrapper within the playfield while the filling moves farther.
   if(this.bag){
    for(const n of this.nodes){
     const limit=this.special&&this.special.wrap==='twist'?14:26
     if(Math.abs(n.u)>limit){n.u=Math.sign(n.u)*limit;n.du=0}
     if(Math.abs(n.v)>21){n.v=Math.sign(n.v)*21;n.dv=0}
    }
   }
   const response=1-Math.exp(-dt*(this.mat.follow||5))
   const follow=(value,delta)=>{
    const start=Number.isFinite(value)?value:0
    const target=Number.isFinite(delta)?delta*.62:0
    return start+(target-start)*response
   }
   this.flowX=this.dough?0:follow(this.flowX,f&&f.dx)
   this.flowY=this.dough?0:follow(this.flowY,f&&f.dy)
   if(this.soft){
    this.time+=dt
    if(!this.peel&&!this.film&&this.time>=.26&&!this.fell){this.play('fall');this.fell=true}
    if(this.time>=1.2&&!this.finished){
     this.finished=true;this.pieces=[]
     if(this.data.choice)this.complete()
    }
   }
   if(this.foam&&this.finished&&!f&&!this.data.done&&this.settle<3.1)this.complete()
   dough.step(this,dt)
   details(c,this,oval,dt)
  }
 }
})

},
"components/squishy-canvas/starCloud":function(module,exports,require){
const {sin,cos,PI}=Math
function ramp(g,...colors){
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 return g
}
function jewel(c,x,y,r,type){
 c.save();c.translate(x,y);c.scale(r,r)
 c.fillStyle=ramp(c.createLinearGradient(-.7,-.8,.6,.8),'#53638e','#fff','#93a5d1','#475578','#fdfcff')
 c.beginPath()
 if(type===1){
  c.moveTo(0,.94);c.bezierCurveTo(-2,-.4,-.65,-1.4,0,-.48)
  c.bezierCurveTo(.65,-1.4,2,-.4,0,.94)
 }else if(type===2){
  c.arc(0,0,1,-.4,4.23)
  c.bezierCurveTo(-.84,.1,.38,.66,.93,-.39)
 }else{
  for(let i=0;i<2*type;i++){
   const a=PI*i/type-PI/2,d=i%2?.41:1
   c.lineTo(d*cos(a),d*sin(a))
  }
 }
 c.closePath();c.fill();c.strokeStyle='#fffef2';c.lineWidth=.11;c.stroke()
 c.restore()
}
module.exports=function cloud(c,b,parts){
 const t=b.clock||0
 c.fillStyle=ramp(c.createLinearGradient(0,-106,0,110),'#c6eaff44','#6495df88','#236fadc9','#273576e6')
 c.fillRect(-150,-150,300,300)
 for(let i=1;i<95;i++){
  const x=103*cos(i*17),y=89*sin(i*7)
  c.fillStyle=i%3?'#bcffff97':'#fff4b7'
  c.fillRect(x,y,1.3,1.3)
  if(i%9===0)jewel(c,x,y,3+sin(i+t*3),4)
 }
 require("components/squishy-canvas/paste")(c,b,parts)
 parts.forEach((p,i)=>{
  if(p.open){
   const m=p.grains[8]
   for(let j=0;j<3;j++){
    const g=p.grains[j*3]
    jewel(c,(g.x+m.x)/2,(g.y+m.y)/2,p.open*(2.4+sin(t*3+i+j)),4)
   }
  }
  if(p.open>=1)return
  const u=p.open,q=p.press*(1-u),w=p.w*(1+.15*q),h=p.h*(1-.24*q)
  c.save();c.translate(p.x,p.y+5*q);c.globalAlpha=(1-u)**2
  c.save();c.scale(w,h)
  c.fillStyle=ramp(c.createRadialGradient(-.25,-.37,0,0,0,1),'#fffef5','#fffbee','#f8f6f5',i===6?'#f8f6f200':'#d8dcef')
  c.beginPath();c.arc(0,0,1,0,2*PI);c.fill()
  c.restore()
  for(let j=1;j<50;j++){
   const d=.9*Math.sqrt(j/50)
   c.fillStyle=j%3?'#ffffffb0':'#b6a5cd38'
   c.fillRect(w*d*cos(j*2.4),h*d*sin(j*2.4),.7,.8)
  }
  jewel(c,[-9,10,-7,8,-7,8,0][i],i===6?0:p.y*.2,[6,7,7,10,6,6,10][i],[5,1,1,2,4,5,5][i])
  c.restore()
  if(u>0){
   c.save();c.globalAlpha=sin(PI*u)
   for(let j=0;j<5;j++)jewel(c,p.x+19*sin(3*j+u),p.y-34*u+9*cos(j*4),2+2*sin(PI*u),4)
   c.restore()
  }
 })
}

module.exports.jewel=jewel

},
"components/squishy-canvas/treasure":function(module,exports,require){
const {sin,cos,PI}=Math
const tau=PI*2
function ring(c,x,y,r,color,w){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 else{c.fillStyle=color;c.fill()}
}
module.exports=function render(c,b,parts){
 if(b.kind==='luna')return require("components/squishy-canvas/starCloud")(c,b,parts)
 require("components/squishy-canvas/gift").draw(c,b,parts)
 for(const p of parts)if(p.jet)splash(c,b,p)
}

// Draw over neighbouring shells, still clipped by the sealed wrapper.
function splash(c,b,p){
 const j=p.jet,k=b.kind
 const t=(b.clock-j.start)/(.28+.52*b.special.duration)
 if(t>=1){p.jet=null;return}
 const wet=p.fill.colors[1],rise=1-Math.pow(1-t,7),fall=t*t
 const m=p.ring?j:p.grains[8],size=Math.min(42,p.w*.69+9)
 c.save()
 c.translate(j.x+(m.x-j.x)*fall,j.y+(m.y-j.y)*fall)
 c.globalAlpha=Math.min(1,(1-t)*3)
 const r=size*(.28+rise*.92-.48*fall)
 const pool=c.createRadialGradient(-r*.3,-r*.4,0,0,0,r)
 pool.addColorStop(0,'#fff6cf');pool.addColorStop(.33,wet);pool.addColorStop(1,wet+'00')
 ring(c,0,0,r,pool)
 for(let i=0;i<13;i++){
  const a=j.seed+i*2.4, v=.72+.28*sin(i*37+j.seed)
  const len=(size+(p.fill?p.fill.spread:k==='frost'?31:45))*v*rise*(1-.73*fall)
  const x=cos(a)*len,y=sin(a)*len+24*fall
  const w=(p.fill?Math.min(1,p.w/30):1)*(i%3===0?10:5)*v*(1-.6*t)
  const col=wet
  c.save();c.rotate(Math.atan2(y,x))
  const d=Math.hypot(x,y),neck=d*Math.max(.22,1-t*(i%3===0?.6:1.8))
  c.beginPath();c.moveTo(0,-w*1.7)
  c.quadraticCurveTo(neck*.52,w*.33,neck,-w*.52)
  c.lineTo(neck,w*.6);c.quadraticCurveTo(neck*.48,w*.45,0,w*1.7)
  const g=c.createLinearGradient(0,-w,0,w)
  g.addColorStop(0,'#fff7dccc');g.addColorStop(.39,col);g.addColorStop(1,col+'99')
  c.fillStyle=g;c.fill()
  ring(c,d,0,w,g);ring(c,d+w*.28,-w*.36,w*.29,'#ffffffdf')
  ring(c,d*1.18,3,w*.31,col)
  c.restore()
 }
 c.restore()
}

},
"pages/challenge/challenge":function(module,exports,require){
const nav=require("nav")
const album=require("game/album")
const Game=require("game/mergeEngine")
const {W,H}=require("game/physicsEngine")
const levels=require("game/mergeConfig")
const render=require("game/squishyRenderer")
const audio=require("game/audioManager")
const KEY='crunchy.merge.v1'
module.exports=({
 data:{current:'小糯米团',next:'小糯米团',score:0,best:0,volume:55,muted:false,over:false},
 onLoad(){
  this.record={bakeryHigh:1,best:0,total:0,games:0,unlocked:1,volume:55,muted:false}
  try{Object.assign(this.record,wx.getStorageSync(KEY)||{})}catch(e){console.warn(e)}
  if(this.record.volume===0&&!this.record.muted)this.record.volume=this.record.audibleVolume||55
  const {best,volume,muted}=this.record
  this.setData({best,volume,muted,previewEnabled:levels.preview,crown:!!this.record.crown})
  this.sound=audio(volume,muted)
 },
 onReady(){this.layout()},
 layout(){
  this.views=['board','now','next'].map((k,i)=>{
    const n=this.layers[k].node,c=n.getContext('2d')
    c.scale(n.width/(i?50:W),n.height/(i?50:H))
    return c
  })
  this.rect=this.layers.board;this.board=this.rect.node;this.fresh()
 },
 save(){
  try{wx.setStorageSync(KEY,this.record)}catch(e){console.warn('合成记录保存失败',e)}
 },
 trial(){
  if(!levels.preview||!this.game)return
  if(this.testing)return this.fresh()
  if(this.game.started)return wx.showToast({title:'请在新局首次投放前试玩',icon:'none'})
  wx.showActionSheet({itemList:levels.slice(12).map(m=>'合成 '+m.name),success:r=>{
   if(!this.closed&&!this.game.started)this.fresh([9,12,13][r.tapIndex])
  }})
 },
 praise(msg){
  clearTimeout(this.noteTimer)
  this.setData({note:msg})
  this.noteTimer=setTimeout(()=>{if(!this.closed)this.setData({note:''})},3200)
 },
 fresh(parent){
  clearTimeout(this.noteTimer)
  this.testing=levels.preview&&[9,12,13].includes(parent)
  this.peak=0;this.beaten=false;this.previous=this.record.best
  this.pause();this.sound.stop()
  this.game=new Game((event,level)=>{
   const g=this.game,r=this.record
   if(this.testing){
    if(event==='merge')this.setData({score:g.score,note:'试玩成功 · '+levels[level].name})
    else if(event==='rescue'||event==='saved')this.setData({rescue:g.rescue,used:g.used})
    else if(event==='over')this.setData({over:true,highest:'试玩结束',count:g.count,games:r.games,total:r.total,unlocked:r.bakeryHigh})
    else if(event!=='start')this.sound.play(event,level)
    return
   }
   if(event==='start'){r.games++;this.save()}
   else if(event==='rescue'||event==='saved'){
    this.cancel();this.setData({rescue:g.rescue,used:g.used})
   }else if(event==='merge'){
    album.earn(level,true);r.bakeryHigh=Math.max(r.bakeryHigh,levels.stage(level)+1)
    r.best=Math.max(r.best,g.score);r.total++;r.unlocked=Math.max(r.unlocked,levels.stage(level)+1)
    this.peak=Math.max(this.peak,g.combo)
    const msgs=[]
    if(this.previous>0&&!this.beaten&&g.score>this.previous){
     this.beaten=true;msgs.push('刷新纪录！超越历史最高分 '+this.previous)
    }
    if(g.count===10||g.count===25||g.count%50===0)msgs.push('第 '+g.count+' 次合成，手感真好！')
    if(level>=12)msgs.push('新鲜出炉 · '+levels[level].name)
    if(!r.crown&&g.score>=60000&&g.count>=120&&this.peak>=6){
     r.crown=true;msgs.unshift('荣获「烘焙大满贯」')
     this.sound.play('planet',levels.top)
    }
    if(msgs.length)this.praise(msgs[0])
    this.save();this.setData({score:g.score,best:r.best,peak:this.peak,count:g.count,crown:!!r.crown})
   }else if(event==='over'){
    this.setData({over:true,count:g.count,highest:g.count?'Lv.'+(levels.stage(g.high)+1)+' '+levels[g.high].name:'尚未合成',games:r.games,total:r.total,unlocked:r.bakeryHigh})
   }else{
    if(event==='drop')album.earn(level,false)
    this.sound.play(event,level)
   }
  })
  if(this.testing){
   const g=this.game
   g.items.push(require("game/physicsEngine").body(parent,W/2,H-levels[parent].r))
   g.current=parent;g.next=0
  }
  this.setData({testing:this.testing,note:this.testing?'对准同款松手 · 不存档':'',count:0,peak:0,score:0,over:false,rescue:false,used:false});this.sync()
  render.draw(this.views[0],this.game,0)
 },
 sync(){
  const g=this.game
  this.setData({current:levels[g.current].name,next:levels[g.next].name})
  ;[g.current,g.next].forEach((l,i)=>{
   const c=this.views[i+1];c.clearRect(0,0,50,50);render.toy(c,l,25,26,19)
  })
 },
 start(e){
  const g=this.game
  if(!g||g.over||g.cool||this.touch!=null)return
  this.touch=e.touches[0].identifier
  if(g.rescue){
   const t=e.touches[0],x=(t.x==null?t.clientX-this.rect.left:t.x)*W/this.rect.width
   const y=(t.y==null?t.clientY-this.rect.top:t.y)*H/this.rect.height
   g.target=g.items.slice().reverse().find(b=>!b.lock&&Math.hypot(b.x-x,b.y-y)<=b.r+3)
   g.hold=0
   return
  }
  this.aim(e.touches[0])
 },
 aim(t){
  const x=typeof t.x==='number'?t.x:t.clientX-this.rect.left
  if(Number.isFinite(x))this.game.aim(x*W/this.rect.width)
  if(this.frame==null)render.draw(this.views[0],this.game,0)
 },
 move(e){
  const t=e.touches.find(t=>t.identifier===this.touch)
  if(this.game.rescue){
   const b=this.game.target
   if(b&&t&&Math.hypot((t.x==null?t.clientX-this.rect.left:t.x)*W/this.rect.width-b.x,(t.y==null?t.clientY-this.rect.top:t.y)*H/this.rect.height-b.y)>b.r+9)this.cancel()
   return
  }
  if(t&&this.touch!=null)this.aim(t)
 },
 skip(){this.game.saveSpace(null)},
 cancel(){this.touch=null;if(this.game)this.game.target=null},
 end(e){
  if(this.touch==null)return
  const t=e.changedTouches.find(t=>t.identifier===this.touch)
  if(!t)return
  if(this.game.rescue)return this.cancel()
  this.aim(t);this.cancel()
  if(this.game.drop()){this.sync();this.resume()}
 },
 resume(){
  if(this.frame!=null||!this.board||this.hidden||this.closed||this.game.over||!this.game.started)return
  let last=Date.now(),debt=0
  const step=()=>{
   this.frame=null
   if(this.hidden||this.closed)return
   const now=Date.now(),dt=Math.min(.075,Math.max(0,(now-last)/1000))
   last=now;debt+=dt
   const g=this.game
   if(g.rescue&&g.target){
    g.hold+=dt/.53
    if(g.hold>=1)g.saveSpace(g.target)
   }
   while(debt>=1/90){this.game.tick(1/90);debt-=1/90}
   render.draw(this.views[0],this.game,dt)
   if(!this.game.over)this.frame=this.board.requestAnimationFrame(step)
  }
  this.frame=this.board.requestAnimationFrame(step)
 },
 pause(){
  this.cancel()
  if(this.frame!=null)this.board.cancelAnimationFrame(this.frame)
  this.frame=null
 },
 onHide(){this.hidden=true;this.pause();this.sound.stop()},
 onShow(){this.hidden=false;this.resume()},
 onUnload(){clearTimeout(this.noteTimer);this.closed=true;this.pause();this.sound.destroy()},
 toggle(){this.settings(this.data.volume||this.record.audibleVolume||55,!this.data.muted)},
 volumeChange(e){this.settings(e.detail.value,e.detail.value===0)},
 settings(volume,muted){
  if(this.data.volume>0)this.record.audibleVolume=this.data.volume
  Object.assign(this.record,{volume,muted});this.sound.set(volume,muted)
  this.setData({volume,muted});this.save()
 },
 restart(){
  if(!this.game)return
  if(this.game.over||!this.game.started)return this.fresh()
  this.pause()
  wx.showModal({title:'重新开始？',content:'本局进度会清空，最高分会保留。',success:r=>r.confirm?this.fresh():this.resume(),fail:()=>this.resume()})
 }
})

},
"pages/collection/collection":function(module,exports,require){
const nav=require("nav")
const model=require("lab/model")
const art=require("lab/render")
const {recipes,mutations}=require("lab/recipes")
const {go}=require("lab/mixer")
const catalog=model.bases.map(b=>({id:b.id,name:b.name,hint:'用'+b.name+'底料制作'})).concat(recipes,mutations.map(m=>({...m,hint:'尝试没有固定配方的组合 · '+m.rarity})))
function time(ms){
 const t=new Date(ms)
 return [t.getFullYear(),t.getMonth()+1,t.getDate()].join('.')+' '+[t.getHours(),t.getMinutes()].map(i=>('0'+i).slice(-2)).join(':')
}
function history(s){
 const seen=new Set(),log=[],queue=[[s,0]]
 while(queue.length){
  const [obj,n]=queue.shift()
  if(!obj||seen.has(obj.id))continue
  seen.add(obj.id)
  log.push({id:obj.id,title:(n?'上溯 '+n+' 代 · ':'')+obj.name,recipe:model.describe(obj),when:time(obj.createdAt)+' · '+obj.mutationType})
  for(const id of obj.parentIds)queue.push([model.get(id),n+1])
 }
 return log
}
const album=require("game/album")
const bakery=require("game/squishyRenderer")
const capsules=require("data/capsules")
const toys=require("data/toys")
const specials=require("game/surprises")
const physics=require("game/physics")
const draw=require("components/squishy-canvas/details")
function oval(c,x,y,w,h,color,a=0){
 c.save();c.translate(x,y);c.rotate(a);c.scale(w,h)
 c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fillStyle=color;c.fill();c.restore()
}
function miniature(n,group,m,skin){
 n.width=300;n.height=224
 const c=n.getContext('2d')
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,300,224)
 if(group==='merge')return bakery.toy(c,m.id,150,112,96)
 c.translate(150,112)
 if(group==='slime'){
  const s=m.open?model.get(m.first):model.make('clear',['purple'],m.extra?[m.extra]:[])
  if(!m.open)s.appearanceConfig.seed=123
  return art.draw(c,art.scene(s))
 }
 const scale=specials[m.id]&&specials[m.id].wrap?.62:.78
 c.scale(scale,scale)
 const kind=m.id,special=specials[kind],profile=special?special.profile:toys[kind]
 const b={skin,kind,profile,special,nodes:physics.create(profile&&profile.shape),depth:0,mat:{},pieces:[],lines:[],progress:0,clock:0,time:0,flowX:0,flowY:0}
 draw(c,b,oval,0)
}
const tabs=[
 {id:'mood',name:'情绪捏捏',action:'去扭蛋',url:'/pages/mood/mood'},
 {id:'slime',name:'史莱姆',action:'去制作',url:'/lab/diy'},
 {id:'merge',name:'合成屋',action:'去合成',url:'/pages/challenge/challenge'}
]
module.exports=({
 data:{group:'mood',cards:[],detail:null},
 onLoad(q){this.cache={};if(tabs.some(t=>t.id===q.group))this.setData({group:q.group})},
 onShow(){
  const owned=capsules.owned()
  this.list=model.all();const baked=album.cards()
  this.groups={
   mood:[...require("data/vault").cards(),...Object.keys(capsules.names).map(id=>({id,name:capsules.names[id],open:owned.includes(id),hint:'在情绪碎碎机里扭一颗，每轮不重复'}))],
   slime:catalog.map(m=>{
    const items=this.list.filter(s=>s.species===m.id)
    return {...m,open:!!items.length,count:items.length,first:items.length?items[0].id:''}
   }),
   merge:baked.map(m=>({...m,hint:m.id>=12?'在正式对局中合成两份 Lv.'+(m.id-2)+' 烘焙捏捏':m.id>=10?'随机出现在投放队列，投下即可点亮':m.id<3?'投放或合成即可点亮':'合成两份'+baked[m.id-1].name}))
  }
  let total=0,found=0
  this.tabs=tabs.map(t=>{
   const items=this.groups[t.id],count=items.filter(m=>m.open).length
   total+=items.length;found+=count
   return {...t,count,total:items.length}
  })
  this.setData({hiddenCount:this.groups.mood.filter(m=>m.secret&&m.open).length,tabs:this.tabs,total,found,percent:100*found/total})
  this.showGroup(this.data.group)
 },
 top(){this.setData({anchor:""},()=>this.setData({anchor:"albumTop"}))},
 tab(e){this.top();this.showGroup(e.currentTarget.dataset.id)},
 showGroup(group){
  const cards=this.groups[group].map(m=>{
   const key=group+'-'+m.id+'-'+(m.first||'')
   return {...m,key,src:this.cache[key]||''}
  })
  this.token={}
  this.setData({group,cards,current:this.tabs.find(t=>t.id===group),detail:null})
 },
 miniature,
 onUnload(){this.token=null;this.closed=true;this.stamp=null},
 open(e){
  const m=this.data.cards[e.currentTarget.dataset.i],group=this.data.group
  if(group==='merge'&&m.preview)return nav.navigateTo({url:'/pages/squishy/squishy?bakery='+m.id})
  if(m.secret&&m.ready)return nav.navigateTo({url:'/pages/squishy/squishy?secret='+m.id})
  if(!m.open)return wx.showModal({title:'点亮线索',content:m.hint,confirmText:this.data.current.action,cancelText:'知道了',success:r=>{if(r.confirm)this.visit()}})
  if(group==='slime')return this.choose(m.first)
  nav.navigateTo({url:'/pages/squishy/squishy?'+(group==='merge'?'bakery=':'owned=')+m.id})
 },
 variant(e){this.choose(this.data.variants[e.detail.value].id)},
 choose(id){
  const s=model.get(id),m=catalog.find(v=>v.id===s.species)
  const variants=this.list.filter(v=>v.species===s.species).map((v,i)=>({id:v.id,name:(i+1)+' · '+v.name+' · '+time(v.createdAt)}))
  this.setData({variants,selected:variants.findIndex(v=>v.id===id),detail:{...s,speciesName:m.name,recipe:model.describe(s),when:time(s.createdAt),count:variants.length},expanded:false})
  this.top()
 },
 visit(){
  const url=this.data.current.url,stack=nav.pages(),prev=stack[stack.length-2]
  if(prev&&'/'+prev.route===url)return nav.navigateBack()
  if(stack.length>=8)return nav.redirectTo({url})
  nav.navigateTo({url})
 },
 close(){this.setData({detail:null})},
 history(){this.setData({expanded:!this.data.expanded,log:history(this.data.detail)})},
 rename(){
  const s=model.get(this.data.detail.id)
  wx.showModal({title:'重新命名',editable:true,placeholderText:s.name,success:r=>{
   if(!r.confirm)return
   const name=(r.content||'').trim()
   if(!name||name.length>24)return wx.showToast({title:'请输入 1 至 24 个字',icon:'none'})
   try{model.save({...s,name});this.setData({'detail.name':name,expanded:false});this.onShow();this.choose(s.id)}
   catch(e){wx.showToast({title:'保存失败',icon:'none'})}
  }})
 },
 knead(){go('play?id='+this.data.detail.id)},
 fuse(){go('fusion?id='+this.data.detail.id)},
})

},
"pages/squishy/squishy":function(module,exports,require){
const nav=require("nav")
const capsules=require("data/capsules")
const moods=require("data/moods")
module.exports=({
 data:{bag:false,choice:null,loaded:false},
 onLoad(options){
  if(options.secret&&require("data/vault").claim(options.secret)){
   const t=require("game/secrets")[options.secret]
   this.setData({choice:{id:t.secret,toy:t.name,name:'星球秘藏',icon:'✦',feedback:'已收入星球秘藏馆，随时可以再捏。',color:'#ffe4ac'}})
   return
  }
  if(options.owned && capsules.owned().includes(options.owned)){
   const id=options.owned
   this.setData({choice:{id,toy:capsules.names[id],name:'我的收藏',icon:'♡',feedback:'今天也给自己一点放松的时间。',color:'#ffdfcf'}})
   return
  }
  const mood=moods.find(m=>m.id===options.draw)
  if(mood){
   const id=capsules.draw(mood.id,options.bags==='1',options.foam==='1')
   const choice={...mood,id,toy:capsules.names[id],random:true,moodId:mood.id}
   this.setData({choice})
   return
  }
  if(options.bakery!=null){
   const card=require("game/album").cards()[Number(options.bakery)]
   if(card&&(card.open||card.preview)){
    const id=['peach','brick','berry','roll','roll','berry','roll','peach','roll','peach','brick','peach','berry','roll','peach'][card.id]
    const choice={id,bake:card.id,toy:card.name,name:'我的收藏',color:'#ffe4ae',feedback:card.detail,icon:'✦'}
    this.setData({choice})
    return
   }
  }
  const choice=moods.find(m=>m.id===options.id || m.name===decodeURIComponent(options.mood||''))
  this.setData({choice:choice||null})
 },
 // Mount the native layer only after the destination page has laid out.
 onReady(){nav.nextTick(()=>{if(!this.closed)this.setData({loaded:true})})},
 onUnload(){this.closed=true},
 switchBag(){this.setData({bag:!this.data.bag})},
 again(){
  if(this.returning)return
  this.returning=true
  const channel=this.getOpenerEventChannel()
  channel.emit('again')
  nav.navigateBack({fail:()=>{this.returning=false}})
 },
 change(){
  if(this.data.choice&&this.data.choice.bake!=null)return nav.navigateBack()
  const stack=nav.pages()
  if(stack.length>1 && stack[stack.length-2].route==='pages/mood/mood')nav.navigateBack()
  else nav.redirectTo({url:'/pages/mood/mood'})
 }
})

}})