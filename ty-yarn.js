/* TY  ·  一根线 · 弧线抛出。全部轮廓由同一套矢量坐标绘制，无外部媒体。 */
;(()=>{
 'use strict'
 const all=document,NS='http://www.w3.org/2000/svg',PI=Math.PI
 const clamp=u=>Math.max(0,Math.min(1,u)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
 const mix=(a,b,u)=>a+(b-a)*u
 const blend=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))
 const tone=(a,b,t)=>'rgb('+blend(a,b,t).map(Math.round).join(',')+')'
 // Start before the gallery scripts and resolve the same theme as the workbench.
 if(document.currentScript?.hasAttribute('data-ty-intro')&&!document.documentElement.dataset.theme){
  const opt=new URLSearchParams(location.search),root=document.documentElement
  let theme=opt.get('theme')
  if(theme!=='dark'&&theme!=='paper')try{theme=localStorage.getItem('aty_studio_2.theme')}catch{}
  root.dataset.theme=theme==='paper'?'paper':'dark'
  if(['bud','ivory'].includes(opt.get('paper')))root.dataset.paper=opt.get('paper')
  root.dataset.style=['film','blue'].includes(opt.get('style'))?opt.get('style'):'sage'
 }
 // Share the live workbench palette with its header and navigation.
 const ui=getComputedStyle(all.documentElement)
 function swatch(name,fallback){
  const value=ui.getPropertyValue(name).trim()||fallback
  const px=sheet(1);px.fillStyle=fallback;px.fillStyle=value;px.fillRect(0,0,1,1)
  return Array.from(px.getImageData(0,0,1,1).data.slice(0,3))
 }
 const dark=[83,53,46],silver=[204,201,194],warm=[251,241,216]
 let mint,threadRGB,base,sage,coal,chalk,paletteKey,glow,tipInk,lightPaper
 function readPalette(){
  const key=ui.getPropertyValue('--bg')+'|'+ui.getPropertyValue('--logo')
  if(paletteKey===key)return false
  paletteKey=key
  threadRGB=mint=swatch('--logo','#c6cca5');base=swatch('--bg','#141516')
  lightPaper=base[0]>150
  glow=ui.getPropertyValue('--yarn-glow').trim()||'#5d968b'
  tipInk=ui.getPropertyValue('--yarn-tip').trim()||'#e7ddd0'
  sage=tone(mint,mint,1);coal=tone(base,base,1);chalk=tone(mint,lightPaper?[49,121,123]:warm,.38)
  return true
 }
 readPalette()
 const keyHead=[217,82,218,63,219,34,214,21,211,8,201,6,188,14,159,35,136,30,104,30,81,35,52,14,39,6,29,8,26,21,21,34,22,63,23,82,-12,143,40,191,120,191,200,191,252,143,217,82]
 const keyMark=[205.5,82,202.66,64,199.84,46,197,28,195,18,191,16.33,185,23,154,59,131.33,53.67,108.67,53.67,86,59,55,23,49,16.33,45,18,43,28,40.16,46,37.34,64,34.5,82,10,146,55,176.5,120,176.5,185,176.5,230,146,205.5,82]
 function faceOutline(v){
  const C=(i,j)=>v.slice(i,j).join(' ')
  return 'M'+C(0,2)+'C'+C(2,14)+'L'+C(14,16)+'C'+C(16,22)+'L'+C(22,24)+'C'+C(24,48)
 }
 // Static paper tooth, soft dry pigments and a hand-coloured wash. All
 // marks have stable seeds so the paper stays still while the yarn moves.
 function noise(seed){
  const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  return next
 }
 function sheet(w,h=w){
  const p=document.createElement('canvas');p.width=w;p.height=h
  return p.getContext('2d',{willReadFrequently:true})
 }
 let tooth,shade
 function paper(w,h){
  if(!tooth){
   const rnd=noise(4810)
   const z=512,tex=sheet(z),p=tex.createImageData(z,z)
   const layers=[2,6,15,33,82].map(n=>({n,vals:Float32Array.from({length:n*n},()=>rnd()-.5)}))
   function field(i,x,y){
    const {n,vals}=layers[i],a=x*n/z,b=y*n/z,k=Math.floor(a),l=Math.floor(b)
    const x0=k%n,x1=(k+1)%n,y0=l%n*n,y1=(l+1)%n*n
    return mix(mix(vals[y0+x0],vals[y0+x1],a-k),mix(vals[y1+x0],vals[y1+x1],a-k),b-l)
   }
   for(let y=0;y<z;y++)for(let x=0;x<z;x++){
    const q=(y*z+x)*4
    const f=(rnd()+rnd()-1)*34+field(4,x,y)*21+field(3,x,y)*15+field(2,x,y)*11+field(1,x,y)*6+field(0,x,y)*6
    const bright=f>0
    p.data[q]=bright?230:54;p.data[q+1]=bright?232:46;p.data[q+2]=bright?211:42
    p.data[q+3]=Math.min(114,Math.abs(f)*(bright?.86:1.62))
   }
   tex.putImageData(p,0,0);tooth=tex.canvas
   const s=sheet(790,640)
   s.scale(3,3);s.translate(9,10)
   const pale=s.createRadialGradient(151,84,15,120,89,116)
   pale.addColorStop(0,'#fff4d349');pale.addColorStop(.7,'#f5eddd14');pale.addColorStop(1,'#6e576829')
   s.fillStyle=pale;s.fillRect(0,0,240,200)
   s.lineCap='round'
   for(let i=0;i<5800;i++){
    const x=10+rnd()*220,y=rnd()*205,side=x>120?1:-1
    const theta=1.60+side*(.15+rnd()*.76)+.18*Math.sin(y*.06),length=1+rnd()**2*13
    const light=rnd()>.38
    s.strokeStyle=light?'#fff3d3':'#705258'
    s.globalAlpha=rnd()*(light?.23:.087)
    s.lineWidth=.28+.84*rnd()
    s.beginPath();s.moveTo(x,y);s.lineTo(x+Math.cos(theta)*length,y+Math.sin(theta)*length);s.stroke()
   }
   shade=s.canvas
  }
  printWorkspace(w,h)
 }
 function fibre(x,y){
  return .43*Math.sin(x*.27+y*.113)+.26*Math.sin(y*.68-x*.733)+.22*Math.sin(x*2.57+y*2.91)+.18*Math.cos(x*4.8-y*2.18)
 }
 function pastel(a){
  const [x,y]=a
  return [x+.51*fibre(x,y),y+.55*fibre(y,-x)]
 }
 function design(t,now=null){
  // Preserve the original cat pigments. Transition to themed yarn only as the drawing unwinds.
  const u=now===null?sm(1.1,1.91,t):sm(.61,1.1,now)
  const mint=blend([152,182,159],threadRGB,u),sage=tone(mint,mint,1)
  let items=[]
  const writingNow=now!==null
  const clear=writingNow?sm(.60,1.13,now):sm(1.10,1.89,t)
  const pose=writingNow?sm(.44,.812,now):sm(1.02,1.96,t)
  const ink=writingNow?sm(.865,1.09,now):sm(1.30,1.91,t),color=tone(dark,mint,ink)
  const sn=writingNow?1-sm(.419,.752,now):1-sm(1.11,1.74,t)
  const away=sm(3.43,3.74,t)
  const angle=writingNow?(4.1+2.8*Math.sin(PI*sm(.02,.543,now)))*(1-sm(.342,.582,now)):
   4.1*(1-pose)+1.8*Math.sin(PI*sm(0,.62,t))-.85*Math.sin(PI*sm(.84,1.44,t))
  const add=(d,fill,stroke,width,opacity=1,matrix='')=>{
   if(opacity>.001)items.push({d,f:fill||'none',s:stroke||'none',w:width||0,a:opacity,m:matrix})
  }
  const outline=faceOutline(blend(keyHead,keyMark,pose))
  if(writingNow||t<1.94){add(outline,tone(silver,mint,clear),null,0,1-clear);items[0]&&(items[0].paper=true)}
  const core=items.length
  const mirror=['','translate(240 0) scale(-1 1)']
  for(const flip of mirror){
   add('M36 28C41 21 56 32 69 44C56 48 45 57 36.3 67Q31.3 43 36 28Z','#d5a18d',null,0,sn,flip)
   add('M16.5 99C23.9 96.4 35.4 96.1 45.3 99.7Q48.7 101.1 45.6 101.5C35.8 102.8 27.4 110.1 14.1 112.7Z M14.2 121.2C25.4 120.2 32.6 116.5 39.1 114.5Q41.9 113.7 40.5 116C35.4 124.7 26.5 130 16.3 132.6Z','#766c64',null,0,.88*sn,flip)
  }
  // One continuous ivory wash, spanning the centres of the eyes. Keep
  // the nose bridge low and the underside broad, with no crease at centre.
  const pads='M120 128.2'+
   ' C99.4 128.2 80 136.7 80 153.6'+
   ' C80 171.1 95.9 180.8 120 180.8'+
   ' C144.1 180.8 160 171.1 160 153.6'+
   ' C160 136.7 140.6 128.2 120 128.2Z'
  add(pads,'#f8f0df',null,0,.855*sn)
  const brow=writingNow?sm(.51,.904,now):sm(1.10,1.77,t)
  const stroke=tone([101,87,79],mint,writingNow?1:sm(1.15,1.85,t))
  const disappearing=1-sm(3.48,3.69,t)
  for(let j=0;j<3;j++){
   const x=100+20*j
   const s=blend([[93,33.6,92,46,100,58,103,70],[120,31.8,119,45,122,62,119,77],[147,33.6,149,46,140,60,138,69]][j],
    [x,j===1?54:55,x,63,x+(1-j)*.5,72,x+(1-j)*1.8,j===1?82:76],brow)
   const v=blend(s,[x,61,x,61,x,61,x,61],1-disappearing)
   const tuft=[]
   for(let i=0;i<=34;i++){
    const f=i/34,p=1-f
    const pt=[0,1].map(k=>p**3*v[k]+3*p*p*f*v[2+k]+3*p*f*f*v[4+k]+f**3*v[6+k])
    const w=mix((j===1?16.2:12.8)*(1-.13*Math.sin(f*PI*2.6+j*.6))*Math.pow(1-f**1.15,.59),10*Math.sin(PI*f)**.44,brow)
    tuft.push([...pt,w,.89,1.35])
   }
   if(writingNow){
    const cross=sm(1.038+j*.035,1.16+j*.035,now)
    const pre=1-sm(.56,.92,now)
    if(pre>0)add(pen(tuft),tone([101,87,79],mint,.14),null,0,pre)
    if(cross>0)add(pen(tuft.slice(0,Math.max(2,Math.ceil(35*cross)))),stroke,null,0,cross**.5)
   }else add(pen(tuft),stroke,null,0,disappearing)
  }
  if(writingNow)for(let i=core;i<items.length;i++)if(items[i].f!==sage)items[i].clipFace=outline
  for(const flip of mirror){
   const mx=79.9,my=111
   const eyeEnd=flip?1.967:1.809
   const shut=writingNow?sm(.56,.71,now):0
   const opened=writingNow?sm(eyeEnd-.012,eyeEnd+.069,now):sm(1.50,1.78,t)
   const small=writingNow?sm(.621,.912,now):0
   const gap=writingNow?1-shut:1
   // Soft upper and lower lids meet in an arc. The iris keeps its shape
   // until it passes behind them. The warm pen reopens each eye in turn.
   const eye=(d,col,drift=0)=>{
    if(gap<.002||(!writingNow&&t>1.2))return
    const gaze=writingNow?sm(.22,.52,now)*(1-sm(.55,.7,now)):0
    const x=(flip?1:-1)*drift*gaze
    add(d,col,null,0,1,flip+(x?' translate('+x+' 0)':''))
    if(shut>0){
     const inner=items.at(-1)
     const corner=115-1*shut,dx=18.6+11*gap**2
     const rise=corner-12*shut-40*gap,lower=corner-12*shut+36*gap**1.65
     inner.lid='M'+(mx-dx)+' '+corner+' C'+[mx-dx*.68,rise,mx+dx*.68,rise,mx+dx,corner,mx+dx*.68,lower,mx-dx*.68,lower,mx-dx,corner].join(' ')+'Z'
    }
   }
   // A lifted outer corner, a round lower lid and a dark inner corner.
   // Keep the green visible below the pupil as he looks toward the thread.
   eye('M57.5 99.1C65.1 89.4 81.8 88.1 91.8 95.9C99.5 101.7 100.7 111.3 101.6 121.8Q101.9 124.2 100.2 123.4Q97.6 121.5 95.9 123.4C89.6 130.7 78.4 131.3 69.7 126.6C61.7 122 58.6 112.4 58.6 105.4Q58.8 101.2 57.5 99.1Z','#392f2b')
   eye('M62.3 102.1C69.4 94.6 81.9 93.4 90.7 100.2C97.2 105.2 99.1 114.7 94 121.1C89.6 126.8 79.8 128.2 71.5 123.9C64.5 120 61.4 111.5 62.3 102.1Z','#a3b56e')
   eye('M64.1 112.7C70 123 86.5 125.9 95.6 115.8C93.7 125.9 81.2 129.1 71.8 123.4Q65.6 119.6 64.1 112.7Z','#d2d88e')
   eye('M66.1 105.8C66.6 98.7 71.4 94.4 79.2 94.4C87.6 94.7 93.7 101.6 93.8 109.4C93.6 116.9 88.4 122.1 81.1 122.1C72.5 122 66 114.5 66.1 105.8Z','#302825',2.3)
   const gx=flip?85.2:75.2
   eye('M'+gx+' 99.05a2.3 2.55 -19 1 0 .01 0Z','#fff9e6',2.3)
   if(writingNow){
    const width=mix(19,8.9,small)*(1-opened)
    const x=mix(mx,78.5,small),y=114-opened*2
    const seen=sm(.34,.77,shut)*(1-sm(.59,1,opened))
    add('M'+(x-width)+' '+y+' Q'+x+' '+(y-mix(16,10,small))+' '+(x+width)+' '+y,null,
      tone(dark,mint,sm(.832,1.027,now)),mix(4.1,7.3,small),seen,flip)
   }
   const h=5.25*opened
   add('M78.5 '+(111.75-h)+' V'+(111.75+h),null,sage,13.4*Math.sqrt(opened),opened*(1-away),flip)
  }
  const nose=writingNow?sm(.766,1.12,now):sm(1.25,1.84,t)
  const lost=writingNow?1:1-sm(3.4,3.6,t)
  if(nose<1){
   const faceInk=tone([66,49,43],mint,nose)
   const v=blend([105.7,134.1,111.2,132.6,126.9,132.4,134.1,133.9,130.1,139.4,126.9,137.5,123.9,143,122.8,145.4,120,147.4,117,145.4,115.9,143,113.6,138.7,109.6,139.6,105.7,134.1],
     [109,123.5,116,123.5,124,123.5,131,123.5,129.1,125.5,127.4,127.3,125.5,129.25,122.75,132.15,120,135,117.25,132.15,114.5,129.25,112.6,127.3,110.9,125.5,109,123.5],nose)
   const d='M'+v.slice(0,2).join(' ')+'C'+v.slice(2,14).join(' ')+'Q'+v.slice(14,22).join(' ')+'C'+v.slice(22).join(' ')+'Z'
   add(d,faceInk,faceInk,9*nose)
   const pink=blend([109.9,135.5,115.7,134.2,124.2,134.3,130.1,135.5,128.2,137.8,124,136.0,123.0,140.1,122.4,142.2,121.3,143.6,120.1,144.2,118.8,143.6,117.6,142.3,117,140.1,116.1,136,111.8,137.8,109.9,135.5],
    [111,124,115,124,125,124,129,124,128,125,126,127,125,128,123,130,121.5,132,120,133.5,118.5,132,117,130,115,128,114,127,112,125,111,124],nose)
   add('M'+pink.slice(0,2).join(' ')+'C'+pink.slice(2).join(' ')+'Z',tone([193,119,87],mint,nose),null,0,1-sm(.08,.73,nose))
   const stem=blend([120,145.1,120.3,147.25,119.72,150.3,120,152.4],[120,135,120,135,120,135,120,135],nose)
   add('M'+stem.slice(0,2).join(' ')+'C'+stem.slice(2).join(' '),null,faceInk,2.66,1-nose)
   for(const flip of mirror){
    const mouth=blend([120,152.13,116.8,155.5,111.7,157.4,106.1,158.2],[120,135,116.67,142,111.5,144.5,104.5,142.5],nose)
    add(flick(mouth,2.65,.37,.98,.11,.69,.92),faceInk,null,0,1-nose,flip)
    if(nose>0)add('M'+mouth.slice(0,2).join(' ')+'C'+mouth.slice(2).join(' '),null,faceInk,9*nose,1,flip)
   }
  }else{
   if(lost>.999)add('M109 123.5C116 123.5 124 123.5 131 123.5L120 135Z',sage,color,9*lost,lost)
   else if(lost>0)add('M109 119H131C135 119 137 123.6 134.3 126.6L123.3 138.1C121.4 140.1 118.6 140.1 116.7 138.1L105.7 126.6C103 123.6 105 119 109 119Z',sage,null,0,lost)
   for(const flip of mirror)add('M120 135C116.67 142 111.5 144.5 104.5 142.5',null,color,9*lost,lost,flip)
  }
  const marker=sm(1.11,1.91,t)
  if(writingNow){if(now<1.03)add(outlineInk(blend(keyHead,keyMark,pose),.3),tone([107,70,61],mint,sm(.61,.955,now)),null,0,1-sm(.60,1.03,now))}
  else if(t<1.94)add(outlineInk(blend(keyHead,keyMark,pose),t),tone([107,70,61],mint,marker))
  for(let i=0;i<2;i++){
   const flip=mirror[i]
   let k=sm(1.01+i*.18,1.77+i*.15,t),vanish=sm(3.62-i*.16,3.84-i*.21,t)
   const wcol=tone([255,245,221],mint,k)
   for(const [a,b] of [[[0,144,29,140,63,140,88,145],[10,110,22.5,111.67,35,113.33,47.5,115]],[[9,169,36,157,62,150,88,151],[14,145,26.17,141.17,38.33,137.33,50.5,133.5]]]){
    const z=blend(a,b,k),pts=blend(z,[36,128,36,128,36,128,36,128],vanish)
    if(writingNow){
     const lower=b[1]>125
     const join=i===0?(lower?touch:.734):(lower?1.415:1.36)
     const original=1-sm(.489,.778,now)
     if(original>0){
      const v=blend(a,b,sm(.38,.676,now))
      add(flick(v,2.4,.7,.015,.47,1,.68,1),'#fff5dd',null,0,original,flip)
     }
     if(i===0&&lower)continue // The passing thread draws this whole whisker.
     const grow=sm(join,join+(lower?.09:.14),now)
     if(grow<=0)continue
     const xy=lower?32.6:30.5
     const y=lower?139:112.8
     const v=blend([xy,y,xy,y,xy,y,xy,y],b,grow)
     add(flick(v,7.64,lower?.52:1.04,.015,.47,1,.68,1),sage,null,0,Math.min(1,3*grow),flip)
    }else if(i===0&&b[1]>125&&t>1.94){continue}
    else if(i===1&&b[1]>125&&t>1.94){
     const contract=sm(1.94,2.09,t)
     const rootOnly=blend(pts,[32.6,139,38,137.2,44,135.3,50.5,133.5],contract*(1-vanish))
     const merge=sm(3.024,3.263,t)
     const seated=blend(rootOnly,[32.6,139,32.6,139,32.6,139,32.6,139],merge)
     if(merge<.998)add(flick(seated,7.64*(1-.42*merge),.52,.015,.47,1,.68,1),wcol,null,0,1-merge,flip)
    }else add(flick(pts,mix(2.4,7.64,k),b[1]>125?.52:1.04,.015,.47,1,.68,1),wcol,null,0,1-vanish,flip)
   }
  }
  return {items,angle}
 }
 // Flatten once, then address curves by travelled length, independent of frame rate.
 // A broad nib. Angle and pressure travel along the stroke, so the hairlines
 // are part of the same curve as the heavier downstrokes.
 const unit=(x,y)=>Math.hypot(x,y)||1
 // Pigment on the yarn only. Each fibre has a fixed location in the
 // drawing. The colour flecks are independent of the background paper.
 let woolTile,woolInk,boil=0,softEdge=0
 function yarnMaterial(c,time){
  if(!woolTile){
   const rnd=noise(67302),side=172,p=sheet(side),px=p.createImageData(side,side)
   for(let i=0;i<px.data.length;i+=4){
    const t=(rnd()+rnd()+rnd()-1.5)*18.5
    const tooth=rnd(),fleck=tooth<.029?-(12+26*rnd()):tooth>.96?23*rnd():0
    for(let j=0;j<3;j++)px.data[i+j]=mint[j]+t+fleck
    px.data[i+3]=255
   }
   p.putImageData(px,0,0)
   p.lineCap='round'
   const woolDark=tone([18,34,35],mint,.27),woolLight=tone(mint,warm,.84)
   for(let i=0;i<770;i++){
    const x=rnd()*side,y=rnd()*side
    const ang=1.9+1.5*rnd()+.67*Math.sin(x*.27+y*.075)
    const d=1+rnd()**2*7
    p.beginPath();p.moveTo(x,y);p.lineTo(x+d*Math.cos(ang),y+d*Math.sin(ang))
    p.strokeStyle=i%3?woolLight:woolDark;p.globalAlpha=i%3?.125:.094;p.lineWidth=.43+rnd()*.62;p.stroke()
   }
   woolTile=p.canvas
  }
  if(!woolInk)woolInk=c.createPattern(woolTile,'repeat')
  // Hold each drawn contour briefly, then softly interpolate into the
  // next one. No random displacement of the drawing or its landmarks.
  const cell=time*7.5,beat=Math.floor(cell)
  boil=(beat+sm(.06,.94,cell-beat))*1.57
  softEdge=sm(.53,1.42,time)*(1-.75*sm(launchAt,edgeAt+.18,time))
 }
 function driftNib(x,y){
  const a=.31*Math.sin(x*.15+y*.081+boil)+.19*Math.cos(y*.273-x*.103-.75*boil)
  const b=.32*Math.cos(y*.139-x*.106+boil)+.17*Math.sin(x*.312+y*.11-boil*.8)
  return [x+a*softEdge,y+b*softEdge]
 }
 function threadNap(c,A,B){
  if(softEdge<.02||A.length<8)return
  c.save();c.lineCap='round'
  for(let layer=0;layer<2;layer++){
   c.beginPath()
   let i=2+layer*4
   while(i+5<A.length){
    const ix=(Math.imul(i+layer*378,2654435761)>>>0)/4294967296
    const a=ix<.5?A:B,b=ix<.5?B:A
    const [x,y]=a[i],t=a[i+3],dx=t[0]-x,dy=t[1]-y
    const w=Math.hypot(x-b[i][0],y-b[i][1])
    if(w>2&&Math.hypot(dx,dy)>.46){
     const lift=(layer?.63:1.05)*(.72+1.18*Math.sin(i*.7)**2)
     const vx=(x-b[i][0])/w,vy=(y-b[i][1])/w
     const travel=Math.min(2.1,6.2/Math.hypot(dx,dy))*(.78+.44*ix)
     c.moveTo(x-vx*.44,y-vy*.44)
     c.quadraticCurveTo(x+dx*.45+vx*lift,y+dy*.45+vy*lift,x+dx*travel+vx*lift*.55,y+dy*travel+vy*lift*.55)
    }
    i+=5+Math.floor(ix*6)
   }
   c.strokeStyle=layer?chalk:sage;c.globalAlpha=(layer?.49:.52)*softEdge
   c.lineWidth=layer?.61:.8;c.stroke()
  }
  // Short, overlapping strands inside the ink follow the drawn path,
  // including the tail. Never stamp a fixed diagonal across the image.
  for(let side=0;side<2;side++){
   c.beginPath()
   for(let i=side?5:1;i+8<A.length;){
    const seed=(Math.imul(i+side*29,1597334677)>>>0)/4294967296
    const run=8+Math.floor(12*seed)
    const x=.19+.58*Math.abs(Math.cos(i*4.03+.52*side))
    let d=0,prev=null
    for(let j=0;j<=run&&i+j<A.length;j++){
     const a=A[i+j],b=B[i+j]
     if(Math.hypot(a[0]-b[0],a[1]-b[1])<2.15)break
     const u=j/run,v=x+.14*(2*u-1)+.07*Math.sin(PI*u+i)
     const px=mix(a[0],b[0],v),py=mix(a[1],b[1],v)
     if(prev)d+=Math.hypot(px-prev[0],py-prev[1])
     if(d>17)break
     if(!j)c.moveTo(px,py)
     else c.lineTo(px,py)
     prev=[px,py]
    }
    i+=4+Math.round(7*seed)
   }
   c.lineWidth=side?.84:.68
   c.strokeStyle=side?tone(mint,warm,.93):tone(base,mint,.41)
   c.globalAlpha=(side?.325:.255)*softEdge
   c.stroke()
  }
  c.restore()
 }
 function pen(pts,closed=false,ctx=null,pigment=sage){
  const last=pts.length-1
  if(last<1)return ''
  const wool=Boolean(ctx&&pigment===sage&&woolInk)
  const A=[],B=[]
  for(let i=0;i<=last;i++){
   let [x,y,pressure,flat=.26,angle=.98]=pts[i]
   if(wool){
    const v=driftNib(x,y)
    x=v[0];y=v[1]
    pressure*=1+softEdge*(.024*Math.sin(.21*x+.187*y+boil)+.019*Math.sin(x*.069-y*.43+boil))
   }
   const a=pts[i>0?i-1:closed?last-1:0],b=pts[i<last?i+1:closed?1:last]
   const dx=b[0]-a[0],dy=b[1]-a[1],inv=1/unit(dx,dy)
   const tx=dx*inv,ty=dy*inv,k=tx*Math.cos(angle)+ty*Math.sin(angle)
   const d=pressure*.5*Math.sqrt(flat*flat+(1-flat*flat)*k*k)
   A.push(pastel([x-ty*d,y+tx*d]))
   B.push(pastel([x+ty*d,y-tx*d]))
  }
  const hull=A.concat(B.slice().reverse())
  if(ctx){
   ctx.beginPath();ctx.moveTo(...hull[0])
   for(let i=1;i<hull.length;i++)ctx.lineTo(...hull[i])
   ctx.closePath();ctx.fillStyle=wool?woolInk:pigment;ctx.fill()
   if(pigment!==sage)return
   ctx.save();ctx.globalAlpha=.34;ctx.lineWidth=.84;ctx.strokeStyle=chalk;ctx.stroke();ctx.translate(.5,.48);ctx.globalAlpha=.18;ctx.stroke();ctx.restore()
   if(wool)threadNap(ctx,A,B)
   return
  }
  return 'M'+hull.map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join('L')+'Z'
 }
 // Hand-led cubic strokes. The pressure peaks behind the tip.
 function flick(v,width,lean=.94,root=.04,tip=.02,bias=1,flat=.49,soft=0){
  const path=[]
  for(let i=0;i<=32;i++){
   const f=i/32,u=1-f,z=[0,1].map(k=>u*u*u*v[k]+3*u*u*f*v[2+k]+3*u*f*f*v[4+k]+f*f*f*v[6+k])
   const p=soft?Math.pow(Math.sin(PI*Math.pow(f,bias)),.45)*(.8+.24*root+.17*tip):mix(root,tip,f)+(1-(root+tip)*.5)*Math.pow(Math.sin(PI*Math.pow(f,bias)),.76)
   path.push([...z,width*p,flat,lean+.13*Math.sin(f*PI)])
  }
  return pen(path)
 }
 const WIRE=11.3,N=640
 function logoPen(u,release=0){
  const theta=2*PI*u
  const w=WIRE*(.94+.105*Math.cos(theta*3+.9)-.08*Math.sin(theta*5-.4))
  return [w*(1-release*.28),.51-.24*release,.99+.17*Math.sin(theta*2+.3)]
 }
 function outlineInk(v,t){
  const key=sm(1.14,1.91,t),path=[]
  // Exact same cubic landmarks as the coloured head.
  function cubic(q,steps){
   for(let j=1;j<=steps;j++){
    const u=j/steps,a=1-u
    path.push([0,1].map(k=>q[k]*a**3+q[k+2]*3*a*a*u+q[k+4]*3*a*u*u+q[k+6]*u**3))
   }
  }
  path.push(v.slice(0,2))
  cubic(v.slice(0,8),46);cubic(v.slice(6,14),28)
  for(let k=1;k<=40;k++)path.push(blend(v.slice(12,14),v.slice(14,16),k/40))
  cubic(v.slice(14,22),55)
  for(let k=1;k<=40;k++)path.push(blend(v.slice(20,22),v.slice(22,24),k/40))
  cubic(v.slice(22,30),28);cubic(v.slice(28,36),46)
  cubic(v.slice(34,42),120);cubic(v.slice(40,48),120)
  let accumulated=[0]
  for(let i=1;i<path.length;i++)accumulated.push(accumulated[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
  const length=accumulated.at(-1)
  return pen(path.map(([x,y],i)=>{
   const u=(1+seam-accumulated[i]/length)%1
   const [w,flat,angle]=logoPen(u)
   return [x,y,mix(3.9+1.5*Math.sin(8*PI*u),w,key),mix(.21,flat,key),angle]
  }),true)
 }
 function fireflies(c,t,x,y,fan,scale){
  if(t<0||t>.72)return
  const rays=[[0,0,56,11,.56],[-.7,.06,44,5.6,.52],[.61,.115,70,6.5,.56],[-.38,.11,76,2.3,.41],[.34,.035,38,1.75,.43]]
  for(let i=0;i<rays.length;i++){
   const [direction,delay,reach,size,duration]=rays[i]
   const f=clamp((t-delay)/duration)
   if(f===0||f===1)continue
   const theta=fan+direction,l=reach*(1-(1-f)**3)*scale
   const v=sm(0,.2,f)*(1-sm(.25,1,f)),r=size*v*scale
   c.save();c.translate(x+l*Math.cos(theta),y+l*Math.sin(theta)+9*f*f*scale)
   c.rotate(.2+.74*f+i*.32);c.scale(r*.86,r*1.18)
   c.globalAlpha=.94*(1-sm(.54,1,f));c.fillStyle=i%2?glow:tipInk
   c.beginPath()
   if(i<3){
    c.moveTo(0,-1)
    for(let k=0;k<4;k++){c.quadraticCurveTo(.095,-.095,1,0);c.rotate(PI/2)}
   }else c.arc(0,0,1,0,2*PI)
   c.fill();c.restore()
  }
 }
 function byDistance(d,scale=1){
  const el=all.createElementNS(NS,'path');el.setAttribute('d',d)
  const len=el.getTotalLength(),pts=[]
  for(let i=0;i<=N;i++){
   const a=el.getPointAtLength(i*len/N)
   pts.push([a.x/scale,a.y/scale])
  }
  const at=u=>{
   const v=clamp(u)*N,i=Math.min(N-1,Math.floor(v))
   return [mix(pts[i][0],pts[i+1][0],v-i),mix(pts[i][1],pts[i+1][1],v-i)]
  }
  at.lengthPx=len/scale
  return at
 }
 const outlineAt=byDistance(faceOutline(keyMark))
 let seam=0,dist=Infinity
 for(let k=0;k<N;k++){
  const [x,y]=outlineAt(k/N),d=(x-207)**2+(y-139)**2
  if(d<dist){dist=d;seam=k/N}
 }
 const ring=u=>outlineAt((seam+u)%1),whiskerRoot=ring(0),joint=[226,145]
 // Cubic Hermite timing with explicit velocities at each accent.
 function pace(t,keys){
  for(let i=1;i<keys.length;i++){
   const [a,x,m]=keys[i-1],[b,y,n]=keys[i]
   if(t<=b){
    const u=clamp((t-a)/(b-a))
    return x+(y-x)*u*u*(3-2*u)+(b-a)*u*(1-u)*((1-u)*m-u*n)
   }
  }
  return keys.at(-1)[1]
 }
 // The pen leads until release. Past that instant only the ball's horizontal
 // momentum and gravity carry it through the right edge without a landing.
 const step=.125,pickup=2*step
 const wind=.096,wrap=.25,release=4*step,flightTime=5*step
 let lastThrow
 function mechanics(span){
  if(lastThrow?.span===span)return lastThrow
  const scale=clamp((span-305)/300),R=mix(13.5,18.35,scale)
  // The last fibre of the right whisker is the bottom of the new coil.
  // Wind above it. The take-off centre is already level with the eyes.
  const aim=joint[0]+1.10*R,h=joint[1]-R
  // Sweep out from the cheek before the yarn lets go. Measure this
  // extension against the space still available to the right of the mark.
  const baseX=aim+R*1.25,room=120+span-baseX
  const reach=Math.min(3.26*R,room*.134)
  // Measure the visible arc in this layout. At p=1 the centre crosses the
  // frame while still moving, then continues on the same curve off stage.
  const x0=baseX+reach,run=120+span-x0,flight=flightTime
  // Give the throw a rising impulse. Gravity carries the ball below the
  // release point while the loose end is still lifting away from the cheek.
  const y0=h-1.39*R,apex=.436
  const rise=Math.min(138,Math.max(42,10+.205*run))
  const vx=run*1.064/flight,brake=.128*run/(flight*flight)
  const vy=-2*rise/(apex*flight),gravity=-vy/(apex*flight)
  const height=t=>y0+t*(vy+.5*gravity*t)
  const tilt=t=>Math.atan2(vy+gravity*t,vx-brake*t)
  const spin=Math.min(.53,13.7*R/run)
  const entry=byDistance('M226 145 C'+[232,147.2,aim-8,145,aim,145].join(' '))
  const approach=[[0,0,exitV/entry.lengthPx],[wind,1,264/entry.lengthPx]]
  // Centre and nib turn at different moments. On the final half turn the
  // centre is already travelling forwards while the nib cups it from below.
  const turns=[[wind,0,264/R],[wrap,2*PI,37],[.337,2*PI+3.03,29],
    [.414,2*PI+4.94,18],[release,2*PI+5.83,0]]
  // Let the thread wrap around a centre that is already leaving the
  // whisker. Both components reach the flight velocity at release.
  const sweep=release-wind,stride=x0-aim
  const powerX=(sweep*vx/stride-.48)/.76
  const powerY=(-sweep*vy/(h-y0)-.84)/.72
  function state(q){
   const dt=q-release,p=dt/flight
   const u=clamp((q-wind)/sweep)
   const X=aim+stride*(.24*u*u+.76*u**powerX)
   const Y=h+(y0-h)*(.28*u**3+.72*u**powerY)
   const x=dt<0?X:x0+dt*(vx-.5*brake*dt)
   const y=dt<0?Y:height(dt)
   // Spin is imparted at release. It coasts freely in the air.
   const angle=dt<0?spin*(x-aim)/R:spin*(stride+vx*dt*(1-.095*p))/R
   const arm=pace(q,turns)
   const base=PI/2+.42*sm(.21,.333,q)+.62*sm(.32,.52,q)
   const a=mix(base,PI+.87*tilt(dt),sm(.342,.515,q))
   const contact=q<=wind?entry(pace(q,approach)):[x+R*Math.cos(a),y+R*Math.sin(a)]
   // On the final half-turn the small light cups the yarn, braces, flicks
   // up with it and hangs in the air as the spun yarn carries on.
   const orbitRadius=R*(1+.21*sm(.225,.338,q)-.135*sm(.339,release,q))
   const point=q<wind?contact:[x+orbitRadius*Math.sin(arm),y+orbitRadius*Math.cos(arm)]
   if(dt>0){
    point[0]=x0+orbitRadius*Math.sin(arm)+vx*.15*(1-Math.exp(-dt/.15))-94*dt*dt
    point[1]=y0+orbitRadius*Math.cos(arm)+vy*.19*(1-Math.exp(-dt/.19))+110*dt*dt-11*sm(0,.082,dt)
   }
   return {x,y,p,q,angle,arm,a,contact,point}
  }
  lastThrow={span,R,flight,wind,h,entry,approach,run,x0,y0,vx,vy,state,height,rise,apex}
  return lastThrow
 }
 function spool(c,ball,b){
  const {R}=ball,{x,y,angle,q,arm}=b
  if(q<=wind||x>120+ball.span+R*1.5)return
  const turns=sm(.199,.324,q)
  c.save();c.translate(x,y)
  c.rotate(angle*sm(wrap,.38,q));c.scale(R/20,R/20)
  // The coil is open on paper. Shade the gaps once the gallery passes
  // beneath it, keeping the crossing filaments clear on bright pictures.
  if(b.p>.72){
   c.save();c.globalAlpha=.78*sm(.72,.971,b.p)
   c.beginPath();c.arc(0,0,20.65,0,PI*2);c.fillStyle=coal
   c.shadowColor=coal;c.shadowBlur=4;c.fill();c.restore()
  }
  const sweep=Math.min(PI*2,arm)
  const n=Math.max(1,Math.ceil(14*sweep))
  const rim=[]
  for(let i=0;i<=n;i++){
   const a=PI/2-sweep*i/n
   const r=19.78+.29*Math.sin(a*5+.24)+.16*Math.sin(a*9+1.2)
   rim.push([Math.cos(a)*r,Math.sin(a)*r,3.19+.32*Math.cos(3*a+1.3),.94,.79])
  }
  pen(rim,arm>=2*PI,c)
  if(turns>0){
   c.save();c.beginPath();c.arc(0,0,19.45,0,PI*2);c.clip()
   c.globalAlpha=.15*turns;c.fillStyle=sage;c.fillRect(-23,-23,46,46)
   c.globalAlpha=turns
   const strands=['M-20 -14 Q5 -13 22 12','M-15 -19 Q10 -16 23 5',
    'M-6 -23Q9 -17 24 -5','M-18 14Q-13 -2 0 -9','M-21 3Q-17 -7 -6 -12',
    'M-11 20 Q-8 4 5 -5','M-4 21 Q-3 8 10 -1',
    'M7 4Q14 8 22 6','M3 9 Q12 14 23 10','M0 14 Q7 19 19 16']
   for(let i=0;i<strands.length;i++){
    const f=sm(.188+i*.011,.275+i*.010,q)
    if(!f)break
    c.setLineDash([56*f,80]);c.lineWidth=2.81+.21*Math.sin(2.45*i)
    c.strokeStyle=i%4===0?chalk:(woolInk||sage)
    c.stroke(new Path2D(strands[i]))
   }
   c.restore()
  }
  c.restore()
 }
 function throwThread(path,b,ball,squeeze,cord){
  const {p,q,contact:K}=b
  const A=path.at(-1),[x,y]=A,[x1,y1]=K
  const [xp,yp]=cord(.992)
  const dx=x1-x
  const unitX=(x-xp)/unit(x-xp,y-yp),unitY=(y-yp)/unit(x-xp,y-yp)
  const headX=mix(.939,unitX,squeeze),headY=mix(.345,unitY,squeeze)
  const closeToBall=sm(1.04,1.29,p)*(1-sm(.22,.68,dx/(Math.min(ball.run,480)+60)))
  const drag=sm(.01,.8,p)*(1-sm(1.12,1.627,p))*(1-closeToBall)
  // Leave the leading and trailing tangents intact. The moving end
  // starts down before the free span has caught up with the ascent.
  const floating=sm(.21,.485,p)*(1-sm(.86,1.11,p))
  const transfer=sm(.615,.935,p)
  const load=ball.R*(1.21+.27*sm(.38,.62,p)-1.28*transfer)
  const pull=Math.min(1.36,Math.max(0,dx/195))
  const elapsed=Math.max(0,q-release)
  const current=ball.height(elapsed)
  function ink(xy,u){
   const free=sm(.39,.99,p)
   const draw=sm(.18,1.05,p)
   const w=6.24+1.51*Math.sin(PI*(u*(2.2+2.8*draw)-.29))+.47*Math.cos(u*PI*2)
   const air=mix(.65,.49,free)
   const pulled=sm(.97,1.45,p)
   const narrow=4.52+.6*Math.cos(PI*u)
   const width=mix(mix(4.28,w,sm(.425,.95,q)),narrow,pulled)
   path.push([...xy,mix(A[2],width,sm(0,mix(.78,.24,sm(.42,.955,q)),u)),mix(mix(.68,A[3],Math.max(pulled,squeeze)),air,sm(0,.46,u)),mix(mix(.76,A[4],Math.max(pulled,squeeze)),1.06+(1-pulled*.65)*.22*Math.cos(6.28*u),sm(0,.55,u))])
  }
  function bez(a,h,j,k,u,v,n){
   for(let i=1;i<=n;i++){
    const f=i/n,z=1-f
    const pt=[0,1].map(m=>a[m]*z**3+3*h[m]*z*z*f+3*j[m]*z*f*f+k[m]*f**3)
    if(floating>0){
     // A soft wave travels from the winding towards the trailing tip.
     // Only y changes; the line cannot reverse onto itself in flight.
     const r=clamp((pt[0]-x)/dx),s=1-r
     const lag=ball.flight*(.072+.219*s)
     const delay=ball.height(Math.max(0,elapsed-lag))-current
     const sway=load+.385*delay+ball.R*(.5-r)*(.65+2.21*transfer)
     pt[1]+=16*r*r*s*s*floating*pull*sway
    }
    ink(pt,mix(u,v,f))
   }
  }
  if(q<=wind){
   const n=pace(q,ball.approach)
   const steps=Math.ceil(n*42)
   for(let i=1;i<=steps;i++){
    ink(ball.entry(n*i/steps),n*i/steps)
    path.at(-1)[2]*=1-(1-sm(.71,1,n))*sm(.12,1,i/steps)
   }
   return
  }
  // A changing point of contact lets the whisker become the first winding.
  const cast=sm(.319,.507,q)
  const outward=cast*(1-sm(.29,.46,p))
  const lead=mix(Math.min(6.39,.405*dx),Math.max(9,dx*(.30-.075*drag+.055*outward)),cast)
  const h=[x+lead*headX,y+lead*headY]
  const j=[x1-mix(Math.min(8,.405*dx),dx*(.29+.115*outward),cast),
    y1+cast*mix(8+.125*dx*Math.sin(4.5*p+.5)*(1-sm(1.52,2.12,p)),Math.max(1,(y-y1)*.055),outward)]
  j[1]=mix(j[1],y1+.064*(y-y1)-1.25,floating)
  j[1]=mix(j[1],y1+.15*(y-y1),closeToBall)
  const mid=[0,1].map(i=>.125*A[i]+.375*h[i]+.375*j[i]+.125*K[i])
  const bend=[0,1].map(i=>.25*(K[i]+j[i]-A[i]-h[i]))
  // Split the open strand once. Both halves share a tangent and neither
  // one needs a fixed point halfway between the cheek and the ball.
  const L=mid
  const H1=blend(A.slice(0,2),h,.5),H4=blend(j,K,.5)
  const H2=[L[0]-.5*bend[0],L[1]-.5*bend[1]]
  const H3=[L[0]+.5*bend[0],L[1]+.5*bend[1]]
  // The outgoing whisker bends along with the take-off.
  // A de Casteljau split preserves the brush-pressure samples at the join.
  const soften=sm(.096,.268,q)*(1-sm(.01,.88,squeeze))
  if(soften>0&&path.length>N+1){
   const root=path[N],width=L[0]-root[0],drop=L[1]-root[1]
   const run=Math.max(1,width)
   const pull=sm(0,1.2,-drop/run)
   const lead=Math.max(5,Math.min(56,run*(.49+.12*pull)))
   const grip=[root[0]+lead,root[1]+lead*.315]
   const endLen=Math.max(1,Math.hypot(L[0]-H2[0],L[1]-H2[1]))
   const end=blend(L,H2,Math.min(1.16,Math.hypot(run,drop)*.325/endLen))
   const cut=clamp((A[0]-root[0])/(run*1.18))
   const f=blend(root.slice(0,2),grip,cut),g=blend(grip,end,cut),h=blend(end,L,cut)
   const a=blend(f,g,cut),b=blend(g,h,cut),o=blend(a,b,cut)
   const count=path.length-1-N
   for(let i=1;i<=count;i++){
    const pt=path[N+i],u=i/count,v=1-u
    for(let j=0;j<2;j++){
     const dest=root[j]*v*v*v+3*f[j]*v*v*u+3*a[j]*v*u*u+o[j]*u*u*u
     pt[j]=mix(pt[j],dest,soften)
    }
   }
   for(let i=0;i<2;i++){
    H1[i]=mix(H1[i],b[i],soften)
    H2[i]=mix(H2[i],h[i],soften)
   }
  }
  bez(A,H1,H2,L,0,.5,110)
  bez(L,H3,H4,K,.5,1,128)
 }
 const knots=[0,.156,.276,.356,.416,.516,.606,.656,.711,.801,.896,.957,1]
 const rest=knots.map(u=>ring(1-u))
 const poses=[
  [3.27,rest],
  [3.43,[[201,151],[121,177],[49,158],[28,115],[35,78],[49,19],[86,59],[119,55],[154,59],[191,20],[206,76],[212,114],[219,139]]],
  [3.62,[[182,169],[119,181],[49,158],[28,115],[35,78],[49,19],[86,59],[119,55],[156,59],[200,30],[209,83],[226,125],[256,141]]],
  [3.82,[[164,185],[100,185],[47,153],[28,115],[35,78],[49,19],[87,58],[123,52],[161,50],[213,69],[247,113],[291,143],[341,143]]],
  [4.01,[[148,198],[78,177],[42,128],[45,80],[62,49],[101,29],[155,47],[189,67],[220,90],[266,129],[322,151],[383,154],[432,144]]],
  [4.21,[[131,177],[98,131],[112,86],[155,64],[191,66],[242,89],[289,118],[316,131],[353,142],[400,145],[451,137],[499,124],[540,116]]],
  [4.42,[[177,106],[235,86],[298,95],[340,110],[371,123],[418,139],[469,145],[500,143],[534,139],[584,128],[629,117],[672,112],[712,113]]],
  [4.63,[[282,123],[339,141],[397,150],[438,151],[471,148],[525,138],[576,126],[607,120],[641,115],[693,113],[742,117],[784,125],[824,133]]],
  [5.07,[[453,142],[510,117],[569,101],[609,96],[642,96],[695,101],[746,111],[775,119],[808,127],[856,138],[907,141],[948,141],[990,138]]]
 ]
 function cardinal(a,b,c,d,u){
  const k=1-u
  return [0,1].map(i=>b[i]+(c[i]-b[i])*u*u*(3-2*u)+.5*u*k*((c[i]-a[i])*k-(d[i]-b[i])*u))
 }
 function released(t,span){
  const i=Math.min(poses.length-2,Math.max(0,poses.findLastIndex(p=>t>=p[0])))
  const u=clamp((t-poses[i][0])/(poses[i+1][0]-poses[i][0]))
  const run=clamp((t-4.39)/.63),tail=Math.max(215,span-225)*run*run*(1.5-.5*run)
  const shape=rest.map((_,j)=>{
   const [x,y]=cardinal(poses[Math.max(0,i-1)][1][j],poses[i][1][j],poses[i+1][1][j],poses[Math.min(poses.length-1,i+2)][1][j],u)
   return [x+tail,y]
  })
  return a=>{
   const j=Math.min(knots.length-2,knots.findLastIndex(v=>v<=a))
   const f=(a-knots[j])/(knots[j+1]-knots[j])
   const s=cardinal(shape[Math.max(0,j-1)],shape[j],shape[j+1],shape[Math.min(j+2,shape.length-1)],f)
   const start=3.26+.46*(1-3.12*(a-.44)**2)-.17*sm(.52,.78,a)
   const weight=sm(start,start+.235,t)
   if(weight>=1)return s
   const home=cardinal(rest[Math.max(0,j-1)],rest[j],rest[j+1],rest[Math.min(j+2,rest.length-1)],f)
   const here=ring(1-a)
   return [s[0]+(here[0]-home[0])*(1-weight),s[1]+(here[1]-home[1])*(1-weight)]
  }
 }
 function smoothSilk(path,unwind=0){
  // Round the nib over tight bends without blunting the pointed tail.
  const positions=path.map(p=>[p[0],p[1]])
  const reach=Math.round(unwind*25)
  for(let i=1;i<N+reach;i++){
   const proximity=1-sm(0,42,Math.abs(i-N))
   const r=Math.max(1,Math.min(i,path.length-i-1,Math.min(5,Math.max(0,N-i))+Math.round(reach*proximity)))
   let x=0,y=0
   for(let j=-r;j<=r;j++){
    const k=r+1-Math.abs(j)
    x+=k*positions[i+j][0];y+=k*positions[i+j][1]
   }
   path[i][0]=x/(r+1)**2;path[i][1]=y/(r+1)**2
  }
 }
 // Replace the last part of the cheek and the first part of the loose
 // strand with a single cubic, tangent to both. Distances are measured in
 // drawing units, independent of how many samples fit in the winding.
 function easePeel(path,t){
  const open=sm(3.26,3.442,t)*(1-sm(4.356,4.632,t))
  if(open<.0001)return
  const s=new Float64Array(path.length)
  const d=i=>Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
  for(let i=N+1;i<path.length;i++)s[i]=s[i-1]+d(i)
  for(let i=N-1;i>=0;i--)s[i]=s[i+1]-d(i+1)
  const sweep=sm(3.39,3.96,t)
  const start=Math.min(-s[0]*.42,mix(33,79,sweep))
  const end=Math.min(s[N+110]*.83,mix(23,39,sweep))
  if(start<2||end<2)return
  const lo=s.findIndex(v=>v>=-start),hi=s.findLastIndex(v=>v<=end)
  const a=path[lo],b=path[hi],len=s[hi]-s[lo]
  if(len<6)return
  function tangent(i){
   let u=i,v=i
   while(u>0&&s[u]>s[i]-3.4)u--
   while(v<path.length-1&&s[v]<s[i]+3.4)v++
   const dx=path[v][0]-path[u][0],dy=path[v][1]-path[u][1],m=unit(dx,dy)
   return [dx/m,dy/m]
  }
  const ta=tangent(lo),tb=tangent(hi)
  // A round yarn transitions from the broad downstroke into the loose strand.
  // Measure actual projected width, including the tilt of the pen.
  function projected(pt,v){
   const k=v[0]*Math.cos(pt[4])+v[1]*Math.sin(pt[4])
   return pt[2]*Math.sqrt(pt[3]**2+(1-pt[3]**2)*k*k)
  }
  const aw=projected(a,ta),bw=projected(b,tb)
  const slope=len/3
  for(let i=lo+1;i<hi;i++){
   const u=(s[i]-s[lo])/len,v=1-u,pt=path[i]
   for(let j=0;j<2;j++){
    const y=a[j]*v*v*(1+2*u)+b[j]*u*u*(1+2*v)+3*slope*u*v*(ta[j]*v-tb[j]*u)
    pt[j]=mix(pt[j],y,open)
   }
   const w=mix(aw,bw,sm(0,1,u))
   const width=mix(w,Math.max(4.42,w),Math.sin(PI*u)**2)
   const wet=open*sm(0,.14,u)*(1-sm(.86,1,u))
   pt[2]=mix(pt[2],width,wet)
   pt[3]=mix(pt[3],.98,wet)
  }
 }
 function outgoing(t,ball,b,tipOnly=false){
  const line=t<=3.27?a=>ring(1-a):released(t,ball.span)
  const [kx,ky]=b.contact
  // Leave room for the trailing arc on a phone. Only the forward-going
  // section of the stroke can enter the winding, never the open face.
  const slack=Math.min(164,86+ball.run*.31,Math.max(8,(kx-218)*.94))
  const follow=sm(.178,.395,b.p)*(1-sm(.795,1.28,b.p))
  const trail=214+.086*ball.run+.144*ball.run*(b.p-.47)
  let cord=line
  if(b.p>-.18&&t>3.27){
   const extra=line(1)[0]-(kx-slack)
   let spanEnd=1
   const head=line(0)[0]
   if(!tipOnly&&extra>0){
    const edge=mix(kx-slack*(.73+.27*Math.exp(-extra/(.27*slack))),trail,follow)
    let lo=0,hi=1
    for(let i=0;i<17;i++){
     const mid=(lo+hi)*.5
     if(line(mid)[0]<edge)lo=mid
     else hi=mid
    }
    spanEnd=mix(1,lo,sm(-.18,.136,b.p))
   }
   const easeIn=.57*sm(.11,.596,b.p)+.43*sm(.918,1.30,b.p)
   // As the free end catches up, guide it along the same outgoing arc.
   // A soft distance limit prevents a late fold back through the winding.
   const room=.64*slack
   const over=Math.max(0,head-(kx-room))
   const tailOffset=over-room*(1-Math.exp(-over/room))
   // Keep the bottom of the departing whisker back as the ball travels.
   const lag=(2+4*sm(100,310,ball.run))*sm(0,.18,b.p)*(1-sm(.23,.42,b.p))
   cord=a=>{
    const [raw,y]=line(a*spanEnd)
    const x=raw-tailOffset-lag*sm(172,245,raw)
    const arc=sm(kx-2.08*slack,kx-.18*slack,x)*mix(sm(173,249,x),1,sm(.94,1.21,b.p))
    const free=mix(y,ky,arc*easeIn)
    const anchored=sm(trail-69,trail,x)*follow
    return [x,mix(free,132+5*Math.sin(4.2*b.p),.76*anchored)]
   }
  }
  return cord
 }
 // The cheek moves only after the ball has pulled the short strand taut.
 // Release this extra pull once the free tip has caught up.
 function drawAlong(ball,b){
  const reach=Math.min(ball.run,510)
  const travel=.123*reach*sm(.375,.94,b.p)*(1-sm(1.05,1.58,b.p))
  const length=.65*reach+60
  return x=>x+travel*sm(0,length,b.contact[0]-x)
 }
 // The first tug lifts the short section behind the ball. The slack
 // returns from the cheek while the ball is still travelling forward.
 // Zero slope at both ends keeps the join with the spool undisturbed.
 function straightenCast(path,ball,b){
  const p=b.p
  const tug=sm(-.07,.134,p)*(1-sm(.134,.376,p))
  if(!tug)return
  const kx=b.contact[0]
  const width=Math.min(222,kx-197)
  const lift=tug*(6.2+14.3*sm(99,305,ball.run)+3*sm(305,665,ball.run))
  for(let i=path.length-1;i>0;i--){
   const a=path[i],f=(kx-a[0])/width
   if(f>=1)break
   a[1]-=16*lift*f*f*(1-f)**2
  }
 }
 // Look back through the flight at a different time for each piece of
 // thread. The turn over the apex travels from the spool to the loose
 // end. The cheek stays behind until the tension reaches it.
 function wake(ball,b,tip){
  // On panoramic screens tension reaches the winding in a smaller
  // fraction of the flight. Turn those first fibres up with the launch.
  const p=b.p,wide=sm(880,1800,ball.run)
  const weight=sm(.07-.04*wide,.39-.275*wide,p)
  if(!weight)return
  const [kx,ky]=b.contact
  const len=Math.max(1,kx-tip),lift=sm(.33,.8,p),carry=sm(.8,1.29,p)
  const width=ball.run
  const lag=1.06-.27*lift+.14*carry
  const slack=(ball.R*.73+.17*ball.rise)*(1-.55*lift)+ball.R*1.32*carry
  const gate=mix(188,tip-.32*len,carry)
  // As each bit of yarn loses tension, its own weight bows it below the
  // previous flight path. The tug reaches the end last.
  const scale=sm(140,520,width),strength=mix(28,71,scale)
  const sag=strength*sm(.515,.88,p)*(1-sm(1.02,1.39,p))
  const sagAt=.66+.21*sm(.62,1.05,p)-.19*sm(1.06,1.36,p)
  const weightDrop=ball.rise*.44*sm(.53,1.23,p)
  const front=Math.min(kx,ball.x0+width*(.21-.23*lift))
  return pt=>{
   const d=Math.max(0,kx-pt[0]),r=d/width
   const take=mix(sm(gate,Math.max(front,gate+12),pt[0]),1,carry)
   if(!take)return
   const age=p-lag*r
   const t=age<-.12?-.045:age<.03?-.045+(age+.12)**2/.30:age
   const loose=sm(.06,.58,r)
   const bulge=(r-sagAt)/.24
   const drop=(slack+weightDrop)*loose+sag*loose*Math.exp(-bulge*bulge)
   const past=ball.height(t*ball.flight)+ky-b.y+drop
   pt[1]=mix(pt[1],past,take*weight)
  }
 }
 // Every fleck is born on the tip of the actual moving line, including
 // the last part that follows the ball out. Playback and seeking use
 // identical samples, even when frames have been skipped.
 function looseTip(ball,p){
  const q=release+ball.flight*p,t=pace(q,takeUp),b=ball.state(q)
  const tip=outgoing(t,ball,b,true)(0)
  tip[0]=drawAlong(ball,b)(tip[0])
  const start=blend(tip,b.contact,sm(4.48,4.985,t))
  wake(ball,b,start[0])?.(start)
  return start
 }
 function tipFlecks(ball){
  const rand=noise(1923),flecks=[]
  for(let i=0,birth=.639;birth<1.594;i++){
   const [x,y]=looseTip(ball,birth),[u,v]=looseTip(ball,birth+.004)
   const speed=Math.hypot(u-x,v-y)/.004
   const theta=Math.atan2(v-y,u-x)
   const star=(i%7===2||i%13===5)
   const lifetime=.318+.14*rand()-.115*sm(460,1170,speed)
   const r=star?4.28+2.08*rand():.82+1.08*rand()
   const spread=(rand()-.5)*(35+14*sm(240,740,speed))
   const travel=Math.min(540,speed)*(.13+.19*rand())
   const turn=(rand()-.5)*1.8
   flecks.push({x,y,theta,star,birth,lifetime,r,spread,travel,turn})
   birth+=(.021+.014*rand())*(1-.51*sm(305,1000,speed))
  }
  return flecks
 }
 function looseLight(c,ball,p,tip){
  if(p<.63||p>1.9)return
  const fade=sm(.63,.796,p)*(1-sm(1.58,1.88,p))
  if(!fade)return
  const scale=mix(1.15,1,sm(300,580,ball.span))
  const flecks=ball.flecks??(ball.flecks=tipFlecks(ball))
  c.save()
  const lit=tip?fade*(1-sm(1.47,1.62,p)):0
  if(lit>0){
   const [x,y]=tip
   const haze=c.createRadialGradient(x,y,0,x,y,10.5*scale)
   haze.addColorStop(0,tipInk+'cb');haze.addColorStop(.19,glow+'74')
   haze.addColorStop(1,glow+'00')
   c.fillStyle=haze;c.globalAlpha=lit*.85;c.fillRect(x-13,y-13,26,26)
   twinkle(c,x,y,3.95*scale,.45+1.1*p,lit*.91)
  }
  for(const d of flecks){
   const f=(p-d.birth)/d.lifetime
   if(f<=0||f>=1)continue
   const lift=f*(2-f),sz=d.r*scale*(1-.47*f*f)
   const bright=sm(0,.128,f)*(1-sm(.29,1,f))*fade
   if(bright<.016)continue
   const along=d.travel*d.lifetime*lift,across=d.spread*lift
   const x=d.x+Math.cos(d.theta)*along-Math.sin(d.theta)*across
   const y=d.y+Math.sin(d.theta)*along+Math.cos(d.theta)*across+8*f*f
   c.save();c.translate(x,y)
   c.rotate(d.theta+d.turn*(.17+.69*f))
   c.globalAlpha=bright
   c.shadowColor=glow;c.shadowBlur=sz*1.48
   if(d.star){
    twinkle(c,0,0,sz,0,bright)
    c.globalAlpha=bright*.95;c.fillStyle=tipInk
    c.beginPath();c.arc(0,0,sz*.21,0,2*PI);c.fill()
   }else{
    c.fillStyle=d.turn>-.08?tipInk:glow
    c.beginPath();c.ellipse(0,0,sz*(1+.66*sm(28,97,d.travel)),sz*.73,0,0,2*PI);c.fill()
   }
   c.restore()
  }
  c.restore()
 }
 function unravel(c,t,span,q){
  const ball=mechanics(span),b=ball.state(q)
  const path=[],cord=outgoing(t,ball,b)
  const [kx,ky]=b.contact
  for(let k=0;k<=N;k++){
   const a=k/N,[x,y]=cord(a)
   const force=sm(3.27+.66*(1-a),3.73+.54*(1-a),t)
   const [w,f,h]=logoPen(a,force)
   const tip=mix(1,.022+.978*sm(0,.064+.106*sm(3.34,3.77,t),a)**.57,sm(3.27,3.372,t))
   const binding=sm(.847,.997,a)*sm(3.238,3.58,t)
   path.push([x,y,mix(w,5.32,binding)*tip,mix(f,.87,binding),mix(h,.76,binding)])
  }
  // Stretch the lower whisker from its existing intersection with the face.
  const peelFraction=sm(3.32,3.59,t)
  const root=path.at(-1),grow=sm(1.94,1.993,t)
  const stem=1-sm(3.32,3.58,t)
  const width=mix(5.88,root[2],peelFraction),count=Math.ceil(stem*20)
  for(let i=1;i<=count;i++){
   const q=i/count,z=q*stem
   const x=root[0]+z*(joint[0]-whiskerRoot[0]),y=root[1]+z*(joint[1]-whiskerRoot[1]-.55*(1-z))
   path.push([x,y,width*mix(1-z**2,1,grow),.68,.76])
  }
  throwThread(path,b,ball,peelFraction,cord)
  smoothSilk(path,sm(3.31,3.5,t)*(1-.34*sm(3.68,4.28,t)))
  easePeel(path,t)
  if(b.p>.375&&b.p<1.58){
   const advance=drawAlong(ball,b)
   for(const pt of path)pt[0]=advance(pt[0])
  }
  straightenCast(path,ball,b)
  // Pull the last fibres of the free end out through the right edge.
  const wound=sm(4.48,4.985,t)
  if(wound>0)for(const pt of path){
   pt[0]=mix(pt[0],kx,wound)
   pt[1]=mix(pt[1],ky,wound)
  }
  const bend=wake(ball,b,path[0][0])
  if(bend)for(const pt of path)bend(pt)
  // Pressure follows actual free length when most of the stroke has wound
  // onto the spool. A parameter-space taper would collapse to a hard cap.
  if(b.p>1.025){
   const on=sm(1.025,1.28,b.p)
   const length=Math.max(0,kx-path[0][0])
   const keep=sm(.45,ball.R*1.46,length)
   const taper=Math.max(1,Math.min(41,length*.62))
   let dist=0
   for(let i=0;i<path.length;i++){
    if(i)dist+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
    path[i][2]*=mix(1,keep*sm(0,taper,dist)**.52,on)
   }
  }
  // Once the paper peels back, keep the fine fibres legible on light art.
  const overArt=sm(.37,.715,b.p)
  if(overArt>0){
   c.save()
   c.lineCap='round';c.lineJoin='round'
   c.beginPath();c.moveTo(path[0][0],path[0][1])
   for(let i=2;i<path.length;i+=3)c.lineTo(path[i][0],path[i][1])
   c.lineWidth=5.8;c.strokeStyle=coal
   c.globalAlpha=.38*overArt*sm(3,60,b.contact[0]-path[0][0])
   c.shadowColor=coal;c.shadowBlur=5
   c.stroke()
   c.restore()
  }
  if(wound<.994)pen(path,false,c)
  spool(c,ball,b)
  fireflies(c,t-3.69,201,64,-1.55,.88)
  return path
 }
 // One travelling nib. Distance along the line is the animation coordinate.
 // A speed is specified at each shared endpoint. The following segment starts
 // at the same point, with the same velocity, even on a narrow phone.
 // Pose landmarks on the original continuous drawing.
 const touch=7*step-pickup,turn=touch+.081,orbit=1.68,spill=19*step-pickup
 const first=213,startK=first/N,exitV=161,landingV=356,collarV=307
 const restInk=Array.from({length:N+1},(_,i)=>[...ring(1-i/N),...logoPen(i/N)])
 smoothSilk(restInk)
 const reachAt=(a)=>{
  const u=((a%1)+1)%1*N,j=Math.floor(u)
  return blend(restInk[j],restInk[j+1],u-j)
 }
 const startPoint=reachAt(startK).slice(0,2)
 const around=a=>reachAt(startK+a)
 const arcSpeed=collarV/outlineAt.lengthPx
 const writing=[
  [turn,0,arcSpeed],[.784,.075,1.21],[7*step,.18,.54],
  [1.001,.274,.84],[1.136,.378,.98],[10*step,.466,.50],
  [1.398,.632,1.39],[1.542,.857,1.6],[orbit,1,arcSpeed]
 ]
 const turnTangent=around(.002)
 const joinHandle=t=>startPoint.map((v,i)=>v+t*(turnTangent[i]-v)/1.255).join(' ')
 const startLead=byDistance('M14 145 C21.42 142.69 '+joinHandle(-10.2)+' '+startPoint.join(' '))
 const connector=byDistance('M'+startPoint.join(' ')+
  ' C'+joinHandle(12)+' 30 109.4 47.5 114.94 C59 118 69 110.2 78.5 111.3'+
  ' C97 112 102.8 128 120 128 C137.8 128 144 111 161.5 111.3'+
  ' C178 111.5 174 128.7 189.5 133.5 C201.65 137.33 216.6 141.54 226 145')
 const inside=[[orbit,0,collarV/connector.lengthPx],[1.786,.244,2.25],
  [1.868,.446,2.27],[1.948,.648,2.45],[2.029,.842,1.92],
  [spill,1,exitV/connector.lengthPx]]
 const approach=[[touch,0,landingV/startLead.lengthPx],[turn,1,arcSpeed*outlineAt.lengthPx/startLead.lengthPx]]
 let leadPath
 function incoming(span){
  if(leadPath?.span===span)return leadPath
  const left=120-span-38,width=14-left,z=Math.min(1,width/315)
  // A curious upward curl: approach, glance back, then commit to the whisker.
  const X=x=>14+x*z,Y=y=>145+y*z
  const rise=byDistance('M'+left+' '+Y(-24)+' C'+
    [left+width*.215,Y(-92),X(-212),Y(52),X(-137),Y(16)].join(' '))
  const visit=byDistance('M'+[X(-137),Y(16)].join(' ')+' C'+
    [X(-72),Y(-15.2),X(-71),Y(-78),X(-110),Y(-61)].join(' ')+
    ' C'+[X(-147),Y(-45),X(-108),Y(32),X(-50),Y(15.3)].join(' ')+
    ' C'+[X(-33),Y(10.4),X(-18),Y(5.7),14,145].join(' '))
  const l=rise.lengthPx+visit.lengthPx,f=rise.lengthPx/l
  const path=u=>u<=f?rise(u/f):visit((u-f)/(1-f))
  const enter=[[-.154,0,.56],[.052,.54*f,3.12*f],[.21,f,1002*z/l],
   [.355,f+.436*(1-f),262*z/l],[.485,f+.735*(1-f),639*z/l],[touch,1,landingV/l]]
  const u=t=>pace(t,enter)
  const at=t=>path(u(t))
  leadPath={span,path,u,at,f,l}
  return leadPath
 }
 // Keep the opening two beats. Let the cat hold its expression while
 // the highlight goes straight through the whisker into the winding.
 const pulse=60/120,unit16=pulse/4
 const launchAt=2.21,edgeAt=2.645,passAt=2.74,finishAt=3.06
 const inFlight=flightTime/(edgeAt-launchAt)
 const score=[
  [0,.008,.48],[2*unit16,.092,.51],[5*unit16,.46,1.13],
  [6*unit16,.606,.71],[8*unit16,.875,.91],
  [1.19,1.125,1.01],[1.32,1.318,1.72],
  [1.46,1.50,1.26],[1.62,1.768,1.89],
  [1.719,1.93,1.40],[1.89,2.263,1.62],
  [1.963,2.375,1.75],[2.013,2.471,2.112],
  [2.079,2.625,2.38],[2.15,2.775,1.94],
  [launchAt,2.875,inFlight]
 ]
 function poseAt(time){
  return time<launchAt?pace(time,score):2.875+(time-launchAt)*inFlight
 }
 // The cheek starts to unspool on the forward flick, not a beat after it.
 // Match the short pull to the fast part of the cast, easing back into
 // the moving strand as it leaves the stage.
 const takeUp=[
  [0,1.94,1.183],[.215,2.379,2.62],[.358,2.958,4.76],[.43,3.27,3.57],
  [release,3.535,4.04],[.565,3.773,2.58],[.702,3.991,1.22],
  [.893,4.16,1.02],[release+flightTime,4.418,1.09],
  [1.385,4.749,1.41],[1.63,5.07,1.0]
 ]
 function yarnTime(now){
  return pace(now-spill,takeUp)
 }
 function nib(now,span){
  if(now<touch)return incoming(span).at(now)
  if(now<turn)return startLead(pace(now,approach))
  if(now<orbit)return around(pace(now,writing))
  if(now<=spill)return connector(pace(now,inside))
  return mechanics(span).state(now-spill).point
 }
 function tail(c,now,span){
  const feed=incoming(span),u=feed.u(now)
  if(!u||now>=spill+release+flightTime+.44)return
  // Extend the incoming stroke through the lower whisker. Signed distance
  // along one stroke drives pressure and nib angle on both sides of x=14.
  // A travelling tail. It runs into the whisker as the pen climbs
  // the first ear. Leave clear space for the completed logo.
  const tug=sm(.155,1.006,now),near=tug,far=u
  const strand=[],L=Math.hypot(36.5,11.5),remain=(1-tug)*feed.l
  const flex=1-.10*tug*sm(touch,.81,now)
  const grown=sm(touch-.012,touch+.102,now)
  const fade=sm(3.62,3.84,yarnTime(now))
  const endAt=far<1?(far-1)*feed.l:L*grown
  const loose=1-sm(0,48,remain)
  const point=(x,y,d,base,angle)=>{
   const transition=sm(-145,-48,d)
   const broad=4.94+2.35*sm(-68,19,d)
   const taper=Math.sqrt(1-sm(18,L,d))
   const join=mix(base,broad,transition)*taper
   const hair=6.58*Math.max(0,Math.sin(PI*clamp(d/L)))**.45
   const w=mix(join,hair,loose)*(1-fade)
   const load=.027+.973*sm(0,Math.min(85,.25*feed.l),d+remain)
   const nib=1-(1-sm(touch-.024,touch+.075,now))*(1-sm(0,24,endAt-d))
   strand.push([mix(x,36,fade),mix(y,128,fade),w*mix(load,1,loose)*nib,
    mix(.45,.74,transition),mix(angle,.68-.10*sm(-57,18,d)-.06*sm(18,L,d),transition)])
  }
  if(near<far){
   const n=Math.max(5,Math.ceil(360*(far-near)))
   for(let k=0;k<=n;k++){
    const p=mix(near,far,k/n)
    const [x,y]=feed.path(p)
    const d=(p-1)*feed.l
    const drift=sm(touch,1.17,now)*Math.sin(PI*p)**2
    const slack=drift*(9*Math.sin(8.1*p+5.3*now)+4*Math.sin(11*p+8.2*now))
    const bend=mix(flex,1,sm(-68,-2,d))
    point(x,145+(y-145+slack)*bend,d,7.4+2.03*Math.cos(p*PI*3.4-.13),1+.27*Math.cos(6.28*p))
   }
  }
  if(now>=touch){
   const n=Math.ceil(38*grown)
   for(let i=strand.length?1:0;i<=n;i++){
    const f=grown*i/n
    point(14+36.5*f,145-11.5*f,L*f,0,0)
   }
  }
  pen(strand,false,c)
 }
 function writeContour(c,now){
  if(now<touch)return
  if(now>=orbit){pen(restInk,true,c);return}
  const f=pace(now,writing),s=Math.floor(N*f),a=[]
  const lead=pace(now,approach)
  const [,,weight,narrow,tilt]=restInk[first]
  // Curl into the cheek with the same pressure as its first downstroke.
  // Merge the short lead with the cheek as the outline closes.
  for(let i=6;i<26&&i/26<=lead;i++){
   const u=i/26,k=sm(.36,.98,u),at=startLead(u)
   const xy=blend(at,around(-(1-u)*startLead.lengthPx/outlineAt.lengthPx),sm(orbit-.076,orbit,now))
   a.push([...xy,sm(.22,.67,u)*mix(4.88,weight,k),mix(.72,narrow,k),mix(.64,tilt,k)])
  }
  if(now<turn){
   if(a.length>1)pen(a,false,c)
   return
  }
  for(let i=0;i<=s;i++)a.push(restInk[(first+i)%N])
  if(N*f>s+.0001)a.push(around(f))
  for(let j=Math.max(0,a.length-16);j<a.length;j++){
   a[j]=a[j].slice()
   a[j][2]*=sm(0,15,a.length-1-j)
  }
  pen(a,false,c)
 }
 // A dry, tapered highlight runs along the last few centimetres of the
 // moving line. Its brightest section sits behind the nib, never on a disc.
 function leaf(c,points,length,breadth,offset,pigment,opacity,soft=0){
  if(length<.01||opacity<.002)return
  const edges=[[],[]]
  for(const p of points){
   const u=p.d/length
   const weight=Math.pow(Math.max(0,Math.sin(PI*Math.pow(u,.77))),.82)
   const w=.5*weight*breadth*(.94+.06*Math.cos(p.d*.4))
   const shift=offset*weight
   for(let side=0;side<2;side++){
    const k=shift+(side?1:-1)*w
    edges[side].push([p.x+p.nx*k,p.y+p.ny*k])
   }
  }
  const outline=edges[0].concat(edges[1].reverse())
  c.beginPath()
  c.moveTo(...outline[0])
  for(let j=1;j<outline.length;j++)c.lineTo(...outline[j])
  c.closePath()
  c.globalAlpha=opacity;c.fillStyle=pigment
  if(soft){
   c.shadowBlur=c.getTransform().a*soft;c.shadowColor=glow
   c.fill();c.shadowBlur=0
  }else c.fill()
 }
 function twinkle(c,x,y,r,angle,fade){
  if(fade<.01||r<.1)return
  c.save();c.translate(x,y);c.rotate(angle)
  c.scale(r,r*.65);c.globalAlpha=fade;c.fillStyle=tipInk
  c.beginPath();c.moveTo(-1.22,0)
  c.quadraticCurveTo(-.09,-.07,0,-.91);c.quadraticCurveTo(.08,-.055,1,0)
  c.quadraticCurveTo(.09,.06,0,1.1);c.quadraticCurveTo(-.07,.085,-1.22,0)
  c.fill();c.restore()
 }
 function glint(c,now,span,thread){
  if(now<-.154||now>spill+release+.275)return
  const settle=sm(spill-.103,spill-.016,now)*(1-sm(spill,spill+.107,now))
  const a=(1-.20*settle)*(1-sm(spill+release+.019,spill+release+.233,now))
  const cross=sm(orbit-.054,orbit+.044,now)*(1-sm(2.02,spill,now))
  const after=Math.max(0,now-spill)
  const duration=mix(mix(.161,.147,sm(1.1,1.6,now)),.083,cross)*(1-.23*settle)*(1-.57*sm(0,.128,after)+.18*sm(.35,.58,after))
  const points=[]
  const maxLength=mix(131,31,cross)
  let length=0
  for(let i=0;i<=44;i++){
   const when=now-i*duration/44
   if(when<-.154)break
   const [x,y]=nib(when,span),last=points.at(-1)
   if(last)length+=Math.hypot(x-last.x,y-last.y)
   points.push({x,y,d:length})
   if(length>=maxLength)break
  }
  if(length<1.2)return
  // Let the glow ride the changing curve on the way out. Sample by
  // distance from the winding so the highlight can fall behind the ball.
  const bind=thread ? sm(.389,.533,after) : 0
  if(bind>0){
   let i=thread.length-1,dist=0
   const lag=3+34*sm(release+.01,release+.22,after)
   const origin=length
   length=0
   let prev
   for(const pt of points){
    const target=lag+pt.d*Math.min(1,98/origin)
    while(i>1){
     const a=thread[i],b=thread[i-1]
     const step=Math.hypot(b[0]-a[0],b[1]-a[1])
     if(dist+step>=target){
      const f=(target-dist)/Math.max(step,.0001)
      pt.x=mix(pt.x,mix(a[0],b[0],f),bind)
      pt.y=mix(pt.y,mix(a[1],b[1],f)+3.1,bind)
      break
     }
     dist+=step;i--
    }
    if(prev)length+=Math.hypot(pt.x-prev.x,pt.y-prev.y)
    pt.d=length;prev=pt
   }
  }
  for(let i=0;i<points.length;i++){
   const p=points[i],before=points[Math.max(0,i-1)],behind=points[Math.min(points.length-1,i+1)]
   const dx=before.x-behind.x,dy=before.y-behind.y,q=unit(dx,dy)
   p.nx=-dy/q;p.ny=dx/q
  }
  const skew=.48*Math.sin(11*now)+.4
  const size=(.86+.14*Math.sin(9.5*now+.4))*(1-cross*.33)
  c.save();c.globalCompositeOperation=lightPaper?'source-over':'lighter'
  leaf(c,points,length,10.5*size,skew,glow,.21*a,13)
  leaf(c,points,length,5.75*size,skew,glow,.56*a,7.3)
  c.globalCompositeOperation='source-over'
  leaf(c,points,length,2.25*size,skew-.33,tipInk,.94*a)
  leaf(c,points,length,1.03,3.05*size,glow,.64*a)
  const hover=sm(.258,.332,after)*(1-sm(.333,.445,after))
  const blink=Math.sin(PI*(3.98*now+.08))**6
  const tip=points[1]
  twinkle(c,tip.x,tip.y,1.5+blink*3.8+hover*6,.28+Math.sin(12*now)*.45,a*(.31+.61*blink+.06*hover))
  // Short, asymmetric flecks separate from the trailing edge, not from the tip.
  if(cross<.8){
   for(let j=0;j<4;j++){
    const when=(now*4.65+j*.279+4)%1
    const det=now-.046-.212*when
    if(det<=-.148)continue
    const [x,y]=nib(det,span),[px,py]=nib(det-.008,span)
    const dx=x-px,dy=y-py,div=unit(dx,dy)
    const side=j===1?-1:1
    const lift=side*(2+(11+4*j)*when)
    const weight=Math.sin(PI*when)**1.25
    twinkle(c,x-lift*dy/div,y+lift*dx/div-when**2*6,
      (j===0?3.5:2.24)*weight,.55+when+j,a*weight*(1-cross)*.92)
   }
  }
  c.restore()
 }
 function avatar(){
  const a=design(.21)
  return '<svg xmlns="'+NS+'" viewBox="-9 -12 258 224" width="1032" height="896" fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate('+a.angle+' 120 100)">'+a.items.map(i=>'<path d="'+i.d+'" fill="'+i.f+'" stroke="'+i.s+'" stroke-width="'+i.w+'" opacity="'+i.a+'" transform="'+i.m+'"/>').join('')+'</g></svg>'
 }
 function paint(c,items,alpha){
   for(const a of items){
    c.save()
    if(a.clipFace)c.clip(new Path2D(a.clipFace))
    if(a.m)for(const m of a.m.matchAll(/(translate|scale)\(([^)]+)\)/g))c[m[1]](...m[2].split(' ').map(Number))
    if(a.lid)c.clip(new Path2D(a.lid))
    c.globalAlpha=a.a*alpha
    const path=a.path||(a.path=new Path2D(a.d))
    if(a.f!=='none'){c.fillStyle=a.f===sage&&woolInk?woolInk:a.f;c.fill(path)}
    if(a.paper&&shade){
     c.clip(path);c.drawImage(shade,-9,-10,790/3,640/3)
     const edge=c.createRadialGradient(217,49,3,209,60,78)
     edge.addColorStop(0,'#fff3c6ce');edge.addColorStop(1,'#ffeab200')
     c.fillStyle=edge;c.fillRect(90,0,150,190)
     // Only the clipped coat gets the stronger tooth of the drawing.
     c.save();c.resetTransform();grain(c,c.canvas.width,c.canvas.height,.73*c.globalAlpha);c.restore()
    }
    if(a.s!=='none'&&a.w>0){c.lineWidth=a.w;c.strokeStyle=a.s===sage&&woolInk?woolInk:a.s;c.stroke(path)}
    c.restore()
   }
 }
 // A single sheet under the workspace. Register it to the same physical
 // pixels as the moving layer. There is no running render loop after entry.
 const pagePaper=all.createElement('canvas')
 pagePaper.id='ty-paper'
 pagePaper.setAttribute('aria-hidden','true')
 pagePaper.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:block'
 function grain(c,w,h,strength=.73){
  if(strength<=0)return
  c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=strength
  c.fillStyle=c.createPattern(tooth,'repeat');c.fillRect(0,0,w,h);c.restore()
 }
 function fitPaper(){
  const dpi=Math.min(devicePixelRatio||1,2,2360/innerWidth,Math.sqrt(4350000/(innerWidth*innerHeight)))
  const w=Math.max(1,Math.round(innerWidth*dpi)),h=Math.max(1,Math.round(innerHeight*dpi))
  const recolour=readPalette()
  if(recolour){
   woolTile=woolInk=null
   readyToPull=design(2.2)
  }
  if(!recolour&&pagePaper.width===w&&pagePaper.height===h&&tooth)return
  paper(w,h)
 }
 function printWorkspace(w,h){
  // Both canvases use this one, already printed sheet at identical resolution.
  pagePaper.width=w;pagePaper.height=h
  const p=pagePaper.getContext('2d',{willReadFrequently:true})
  p.fillStyle=coal;p.fillRect(0,0,w,h)
  grain(p,w,h,.135)
 }
 function mountPaper(){
  const style=all.createElement('style')
  style.textContent=`
   html.tyStock:not(.tyPinned) body>header{background:color-mix(in srgb,var(--bg) 34%,transparent)}
   html.tyStock:not(.tyPinned) .axUnified .axDock,
   html.tyStock:not(.tyPinned) .axUnified .axDock::before{background:transparent}
   html.tyStock body>header,html.tyStock .axUnified .axDock::before{transition:background-color .14s ease-out}
   @media(prefers-reduced-motion:reduce){
    html.tyStock body>header,html.tyStock .axUnified .axDock::before{transition:none}
   }`
  all.head.appendChild(style)
  all.documentElement.classList.add('tyStock')
  all.body.prepend(pagePaper)
  const scroll=()=>all.documentElement.classList.toggle('tyPinned',scrollY>3)
  scroll();fitPaper()
  new MutationObserver(fitPaper).observe(all.documentElement,{attributes:true,attributeFilter:['data-style','data-theme','style']})
  addEventListener('scroll',scroll,{passive:true})
  let pending=0
  addEventListener('resize',()=>{
   if(!pending)pending=requestAnimationFrame(()=>{pending=0;fitPaper()})
  })
 }
 // The moving yarn pulls a curved opening in the top sheet. It reveals
 // only the interface underneath. The leading stroke remains fully inked.
 function drawThrough(c,w,h,span,q,t){
  if(q<=release)return -1
  const ball=mechanics(span),b=ball.state(q)
  // The paper clears with the throw. The ball and trailing yarn
  // complete their last movement over the gallery, on a separate layer.
  const front=pace(b.p,[[0,-.099,.78],[.21,.13,1.12],[.43,.35,.83],
    [.60,.49,1.09],[.83,.82,1.61],[1,1.086,1.28],[1.14,1.24,0]])
  const center=.50+(b.y-100)*.00069
  const feather=.098,reach=.75+front
  c.save();c.globalCompositeOperation='destination-out'
  c.translate(-w*.75,h*center);c.scale(w,h*1.16)
  const mask=c.createRadialGradient(0,0,reach-feather,0,0,reach+feather)
  mask.addColorStop(0,'#000');mask.addColorStop(.25,'#000d')
  mask.addColorStop(.75,'#0002');mask.addColorStop(1,'#0000')
  c.fillStyle=mask;c.fillRect(.74,-1,1.02,2);c.restore()
  return front
 }
 let readyToPull=design(2.2)
 function frame(canvas,time){
  const clock=poseAt(time),now=clock-pickup
  const t=yarnTime(now)
  const c=canvas.getContext('2d',{willReadFrequently:true}),w=canvas.width,h=canvas.height
  const size=Math.min(w*.392,h*.32,canvas.getBoundingClientRect().width>0?285*w/canvas.getBoundingClientRect().width:360)
  const s=size/240,span=w/2/s
  yarnMaterial(c,time)
  c.resetTransform()
  // Cut the opening in a copy of the workspace stock, never the picture.
  let front=1.24
  if(time>=passAt){
   c.clearRect(0,0,w,h)
  }else{
   c.drawImage(pagePaper,0,0)
   front=drawThrough(c,w,h,span,now-spill,t)
  }

  c.translate(w/2,h/2);c.scale(s,s);c.translate(-120,-100)
  c.lineJoin=c.lineCap='round'
  c.save()
  const q=now-spill
  if(q>0&&q<release){
   // The head follows the last half turn lightly, a beat behind the nib.
   const lift=sm(.061,.20,q)*(1-sm(.207,.349,q))
   const tuck=sm(.235,.369,q)*(1-sm(.37,release,q))
   const pivot=159
   c.translate(pivot+.68*tuck,143+.69*tuck-.65*lift)
   c.rotate((.44*tuck-.31*lift)*PI/180)
   c.scale(1+.005*tuck-.002*lift,1-.011*tuck+.005*lift)
   c.translate(-pivot,-143)
  }
  let thread
  if(now<=spill){
   const {items,angle}=design(1.94,now)
   c.save()
   const rise=sm(-.226,.058,now),node=Math.sin(PI*sm(.38,.612,now))
   const scale=.932+.068*rise+.032*Math.sin(PI*rise)
   c.translate(120,100+7*(1-rise)-3*Math.sin(PI*rise)+3.1*node)
   c.rotate(PI*angle/180);c.scale(scale+.012*node,scale-.023*node);c.translate(-120,-100)
   paint(c,items,.78+.22*sm(-.226,-.11,now))
   c.restore()
   writeContour(c,now)
  }else if(t<5.02){
   if(t<3.90)paint(c,(t>=2.1&&t<=3.02?readyToPull:design(t)).items,1)
   thread=unravel(c,t,span,now-spill)
  }else{
   const ball=mechanics(span)
   spool(c,ball,ball.state(q))
  }
  if(q>release+.63*flightTime){
   const ball=mechanics(span)
   looseLight(c,ball,(q-release)/ball.flight,thread?.[0])
  }
  tail(c,now,span)
  glint(c,now,span,thread)
  fireflies(c,now-.861,49,20,-2.07,.75)
  fireflies(c,now-1.246,191,19,-1.02,.52)
  if(q>release&&q<release+.68){
   const b=mechanics(span).state(release)
   fireflies(c,q-release,b.x-13,b.y+15,-1.31,.6)
  }
  c.restore()
  c.resetTransform()
  return front
 }
 function mark(){
  const a=design(1.94),ink=[]
  for(let i=0;i<=N;i++)ink.push([...ring(1-i/N),...logoPen(i/N)])
  smoothSilk(ink)
  return '<svg xmlns="'+NS+'" viewBox="-9 -12 258 224" width="1032" height="896" fill="none" stroke-linejoin="round" stroke-linecap="round">'+a.items.map(i=>'<path d="'+i.d+'" fill="'+i.f+'" stroke="'+i.s+'" stroke-width="'+i.w+'" opacity="'+i.a+'" transform="'+i.m+'"/>').join('')+'<path fill="'+sage+'" d="'+pen(ink,true)+'"/></svg>'
 }
 const cfg=document.currentScript
 const preview=cfg?.getAttribute('data-ty-intro')==='preview'
 // Only an explicit opt-out in the new UI suppresses subsequent openings.
 // The older first-visit switch had the opposite meaning.
 const pref=preview?'ty.yarn.preview.muted':'ty.yarn.muted'
 const session='ty.yarn.seen'
 function seen(){
  try{if(localStorage.getItem(session)==='1')return true}catch{}
  try{if(sessionStorage.getItem(session)==='1'){remember();return true}}catch{}
  return false
 }
 function remember(){
  try{localStorage.setItem(session,'1')}catch{
   try{sessionStorage.setItem(session,'1')}catch{}
  }
 }
 let transient=null
 function autoplay(){
  if(transient!==null)return transient
  try{
   const recent=sessionStorage.getItem(pref)
   if(recent!==null)return recent!=='1'
  }catch{}
  try{return localStorage.getItem(pref)!=='1'}catch{return true}
 }
 function setAutoplay(value){
  const saved=value?'0':'1'
  transient=null
  try{sessionStorage.removeItem(pref)}catch{}
  try{localStorage.setItem(pref,saved);return 'local'}catch{}
  try{sessionStorage.setItem(pref,saved);return 'session'}catch{}
  transient=Boolean(value)
  return 'memory'
 }
 // Draw the letters and controls in pen strokes at their final optical size.
 // The frame-by-frame boil affects only the drawing, never its hit target.
 const choiceInk=`
  <div class="ty-choice">
   <button type="button" aria-label="跳过开场动画" aria-keyshortcuts="Escape" title="跳过开场动画 · Esc">
    <svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
     <path stroke-width="2.35" d="M6.7 5.7Q5.8 11.3 6.3 17.2L6 25.1Q5.9 27.2 8.1 25.9C12.8 23.2 17.1 19.3 21 16.6Q22 15.8 20.5 14.9C16.3 12.4 11.2 7.9 6.7 5.7M25.8 5.5C25.1 11.8 26 18 25.3 26.1"/>
     <path stroke-width=".82" opacity=".58" d="M7.7 5Q6.4 16.1 7.5 23.8M6.7 27L20.9 16.9M5.4 5.6L18.7 13.8M26.9 7.1Q26 13.2 26.7 24.6"/>
    </svg>
   </button>
   <label for="ty-intro-mute">
    <input id="ty-intro-mute" aria-label="不再显示开场动画" type="checkbox" autocomplete="off">
    <svg class="ty-square" width="21" height="21" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
     <path stroke-width="1.85" d="M3.1 4Q10.7 2.6 17.7 3.2Q19 3.1 18.9 5L18.5 17.4Q18.5 19.3 16.5 19L4.2 19.2Q2.8 19 3 17Q2.4 10.7 3.1 3.5"/>
     <path opacity=".56" stroke-width=".85" d="M2.2 4.6Q10.8 3 17.9 4.3M4 6L3.6 18M6 18.3L18 18"/>
     <path class="ty-check" stroke-width="2.65" d="M6.1 10.7Q8.6 12.4 10 15.1Q13.4 9.2 20.1 2.3"/>
    </svg>
    <svg class="ty-chars" width="68" height="18" viewBox="0 0 72 18" fill="none" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.48">
     <path d="M1.9 3.7Q8.4 3.2 16 3.1 M10.3 3.7Q7.4 9.1 1.5 12.1 M8.7 7.1L8.6 16.5 M11.7 7.9Q14.3 9.6 16.3 12.1"/>
     <path transform="translate(18)" d="M1.5 2.8L16.6 2.2 M3.7 5.8L3.8 16.3 M3.7 6Q9.2 5.6 14.6 5.5L14.5 15Q14.6 17.1 11.8 15.7 M9.2 2.7L9 12.2 M4.6 9.1L13.8 8.8 M1.3 12.8Q9.1 12.6 16.7 12.2"/>
     <path transform="translate(36)" d="M4 2.5L4.1 8.6 M4.1 2.4Q9 2 14 2.1L14.1 8L4.2 8.4 M4.3 5.4L13.7 5 M6.9 9.6L7 15 M10.8 9.5L10.6 15 M2.9 10.9L4.6 13.2 M14.9 10.4L13 13 M1.3 15.9Q9.5 15.2 16.7 15.4"/>
     <path transform="translate(54)" d="M4.1 3.4Q8.4 2.9 14 2.9 M1.6 7.5Q8 6.8 16.5 6.9 M9.3 7.3Q9.6 11.6 9.3 15.2Q9.1 16.9 6.3 15.4 M5 10.1Q3.8 12.3 1.8 14.1 M13.2 10L16 13.6"/>
    </svg>
   </label>
   <span role="status"></span>
  </div>`
 const choiceStyle=`
 /* Stage the first gallery cards before the paper opens. Removed at handover. */
 html.tyDrawing #app .axCard:nth-child(-n+20){will-change:translate,opacity}
 .ty-choice{position:absolute;will-change:opacity;display:flex;flex-direction:row-reverse;align-items:center;gap:8px;right:max(17px,env(safe-area-inset-right));top:max(13px,env(safe-area-inset-top));user-select:none;color:color-mix(in srgb,var(--accent) 68%,var(--text));isolation:isolate;touch-action:manipulation}
 .ty-choice button,.ty-choice label{display:flex;align-items:center;justify-content:center;position:relative;gap:6px;height:46px;margin:0;padding:0 5px;color:inherit;cursor:pointer;border:none;background:transparent;box-shadow:none;border-radius:7px;line-height:1;touch-action:manipulation}
 .ty-choice button{width:46px;padding:0;color:color-mix(in srgb,var(--accent) 50%,var(--text))}
 .ty-choice label input{position:absolute;inset:0;width:100%;height:100%;margin:0;cursor:pointer;opacity:0;z-index:1}
 .ty-choice :is(button,label):hover{color:var(--text)}
 .ty-choice button:focus-visible,.ty-choice label:has(input:focus-visible){outline:1.5px dashed currentColor;outline-offset:1px}
 .ty-choice svg{display:block;overflow:visible;flex:none;pointer-events:none}
 .ty-choice .ty-check{opacity:0;stroke:var(--accent)}
 .ty-choice input:checked+.ty-square .ty-check{opacity:1}
 .ty-choice span{position:absolute;right:8px;top:100%;font-size:12px;white-space:nowrap;color:var(--accent)}
 @media(prefers-reduced-motion:no-preference){
  .ty-choice svg{animation:ty-pencil .87s steps(1,end) infinite;transform-origin:50% 50%}
  .ty-choice svg.ty-square{animation-delay:-.35s}
  .ty-choice svg.ty-chars{animation:ty-script 1.1s steps(1,end) infinite}
  .ty-choice input:checked+.ty-square .ty-check{stroke-dasharray:24;animation:ty-tick .18s ease-out}
 }
 @keyframes ty-tick{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}
 @keyframes ty-pencil{0%,100%{transform:rotate(-1.1deg)}18%{transform:translate(.36px,.18px) rotate(.7deg)}39%{transform:translate(-.14px,.27px) rotate(-.4deg)}55%{transform:translate(.25px,-.36px) rotate(1.2deg)}78%{transform:translate(-.32px,-.11px) rotate(-.8deg)}}
 @keyframes ty-script{0%,100%{transform:rotate(-.42deg)}23%{transform:translate(.14px,.24px) rotate(.03deg)}48%{transform:translate(-.16px,-.18px) rotate(-.2deg)}70%{transform:translate(.18px,.1px) rotate(.22deg)}}
 @media(max-width:600px){.ty-choice{gap:2px;right:max(7px,env(safe-area-inset-right));top:max(6px,env(safe-area-inset-top))}}
 `
 const motion=matchMedia('(prefers-reduced-motion:reduce)')
 const beats=[
  ['.fxGrid>.fxFilm',.015,.59],
  ['.fxGrid>.fxAside',.28,.88],
  ['.shortcuts',.45,1.01],
  ['.fxBoards',.60,1.13]
 ]
 let stop=null
 function play(force=true){
  if(!pagePaper.isConnected)mountPaper()
  if(stop)stop()
  if(all.querySelector('dialog[open]'))return
  if(!force&&seen()&&!autoplay())return
  const cv=all.createElement('canvas'),curtain=all.createElement('div')
  curtain.style.cssText='position:fixed;inset:0;z-index:2147483646;overflow:hidden;isolation:isolate;touch-action:none;overscroll-behavior:none;cursor:default'
  curtain.setAttribute('aria-label','TY 开场');curtain.setAttribute('role','dialog')
  cv.style.cssText='display:block;width:100%;height:100%'
  cv.setAttribute('aria-hidden','true');cv.id='ty-wool'
  curtain.append(cv)
  curtain.insertAdjacentHTML('beforeend',choiceInk)
  const controls=curtain.querySelector('.ty-choice'),button=controls.querySelector('button')
  const mute=controls.querySelector('input'),status=controls.querySelector('span')
  mute.checked=!autoplay()
  controls.querySelector('label').addEventListener('click',ev=>ev.stopPropagation())
  mute.addEventListener('change',()=>{
   const saved=setAutoplay(!mute.checked)
   status.textContent=saved==='local'?'':saved==='session'?'仅在当前标签页生效':'浏览器未允许保存偏好'
  })
  all.body.append(curtain)
  const rule=all.createElement('style')
  rule.textContent='html.tyDrawing #nav a[aria-current]::after{transform-origin:left center;transform:scaleX(var(--ty-thread-width,0));transition:none!important} html.tyDrawing .tg-cat .tg-blink{animation:none}'
  rule.textContent+=choiceStyle
  all.head.append(rule)
  all.documentElement.classList.add('tyDrawing')
  let startAt=performance.now(),tick=0,end=0,ended=false,passed=false,panels=[],top=null,headline=null
  const previous=document.activeElement
  let navInk=null,oldWidth='',staged=false
  let hadFocus=false,originalCat='',originalBar=''
  const restore=()=>{
   if(navInk)navInk.style.setProperty('--ty-thread-width',oldWidth)
   if(top)top.style.translate=originalCat
   if(headline)headline.style.opacity=originalBar
   for(const a of panels){
    if(!a.home)a.el.style.translate=a.prior
    a.el.style.opacity=a.vis
   }
   panels=[];staged=false
  }
  const resize=()=>{
   if(staged)restore()
   fitPaper()
   cv.width=pagePaper.width;cv.height=pagePaper.height
   if(stop&&!ended)frame(cv,elapsed)
  }
  resize()
  const block=ev=>ev.preventDefault()
  const keypress=ev=>{
   if(ev.key==='Tab'&&!controls.inert){
    ev.preventDefault();ev.stopImmediatePropagation()
    const first=ev.shiftKey?mute:button
    const next=all.activeElement===button?mute:all.activeElement===mute?button:first
    next.focus({preventScroll:true});return
   }
   if(ev.key===' '&&!controls.inert&&all.activeElement===mute){
    ev.preventDefault();ev.stopImmediatePropagation()
    if(!ev.repeat)mute.click()
    return
   }
   if([' ','Escape','Enter','Tab'].includes(ev.key)){ev.preventDefault();ev.stopImmediatePropagation();finish()}
   else if(ev.key.length===1||ev.key.startsWith('Arrow'))finish()
  }
  // A tab opened in the background starts on its first visible frame.
  let begun=false,pausedAt=0
  const onHide=()=>{
   if(ended)return
   if(all.hidden){
    if(!begun||pausedAt)return
    pausedAt=performance.now()
    cancelAnimationFrame(tick);clearTimeout(end)
   }else if(!begun)begin()
   else if(pausedAt){
    const now=performance.now()
    startAt+=now-pausedAt;lastTick=now;pausedAt=0
    if(motion.matches){showStill();return}
    end=setTimeout(finish,holding?15000:Math.max(480,(finishAt-elapsed)*1000+480))
    tick=requestAnimationFrame(run)
   }
  }
  const onMotion=()=>{if(begun&&!all.hidden&&motion.matches)showStill()}
  // The final flecks are decorative. Return focus and hit testing to
  // the studio immediately, without requiring a click to dismiss the canvas.
  const handOver=()=>{
   if(passed)return
   passed=true
   removeEventListener('keydown',keypress,true)
   curtain.removeEventListener('click',finish)
   curtain.removeEventListener('wheel',block)
   curtain.style.pointerEvents='none'
   curtain.style.touchAction='auto'
   curtain.style.overscrollBehavior='auto'
   curtain.removeAttribute('role')
   const focused=controls.contains(all.activeElement)
   controls.remove()
   if(focused&&previous?.matches('button:not([hidden])')&&!previous.closest('[hidden]'))previous.focus({preventScroll:true})
   curtain.setAttribute('aria-hidden','true')
   all.documentElement.classList.remove('tyDrawing')
   rule.remove()
   restore()
   curtain.dataset.tyPass='true'
  }
  const drawing=t=>{
   // The front of the paper drives the UI, even if the browser misses a frame.
   const front=frame(cv,t)
   if(t>=passAt){handOver();return}
   // Put the pencil away before the real toolbar shows beneath it.
   // The rest of the page still accepts a click to skip at this point.
   const choiceAlpha=1-sm(edgeAt-.28,edgeAt-.115,t)
   controls.style.opacity=choiceAlpha
   controls.inert=choiceAlpha<.04
   controls.style.visibility=controls.inert?'hidden':'visible'
   // Measure once, before the throw starts.
   if(t<1.84&&!staged)return
   if(staged&&(panels.some(a=>!a.el.isConnected)||(!hadFocus&&all.querySelector('#app>.tyFocus'))))restore()
   if(!staged){
    staged=true
    navInk=all.querySelector('#nav a[aria-current]')
    oldWidth=navInk?.style.getPropertyValue('--ty-thread-width')||''
    const focus=all.querySelector('#app>.tyFocus')
    hadFocus=!!focus
    if(focus){
     for(const [selector,start,end] of beats){
      const el=focus.querySelector(':scope>'+selector)
      if(!el)continue
      const r=el.getBoundingClientRect()
      if(r.top>=innerHeight||r.bottom<=0)continue
      panels.push({el,home:true,start,end,vis:el.style.opacity})
     }
    }else{
     for(const el of all.querySelectorAll('#app .axCard, #app .tySection, #app .featureRow, #app .tyBoards')){
      const r=el.getBoundingClientRect()
      if(r.top>=innerHeight||r.bottom<=0)continue
      const at=r.left/innerWidth+.046*Math.max(0,r.top/innerHeight)
      panels.push({el,start:at-.109,end:at+.21,prior:el.style.translate,vis:el.style.opacity})
      if(panels.length===20)break
     }
    }
    top=all.querySelector('.tg-cat')
    headline=all.querySelector('header .bar')
    originalCat=top?.style.translate||''
    originalBar=headline?.style.opacity||''
   }
   if(navInk)navInk.style.setProperty('--ty-thread-width',sm(.088,.437,front).toFixed(4))
   if(top)top.style.translate='0 '+(3*(1-sm(.012,.325,front)))+'px'
   if(headline)headline.style.opacity=.8+.2*sm(.001,.31,front)
   for(const a of panels){
    const v=sm(a.start,a.end,front)
    if(a.last===v)continue
    a.last=v
    // The moving matte gives the direction. Keep images and live canvases
    // on their native pixel grid, and never fade a child a second time.
    if(a.home){a.el.style.opacity=v.toFixed(4);continue}
    const dx=-Math.min(16,innerWidth*.022)*(1-v)**2
    a.el.style.translate=dx.toFixed(2)+'px '+(4*(1-v)).toFixed(2)+'px'
    a.el.style.opacity=.39+.61*v
   }
  }
  function finish(){
   if(ended)return
   ended=true;stop=null;cancelAnimationFrame(tick);clearTimeout(end)
   removeEventListener('resize',resize)
   removeEventListener('keydown',keypress,true)
   removeEventListener('pagehide',finish)
   motion.removeEventListener('change',onMotion)
   all.removeEventListener('visibilitychange',onHide)
   curtain.remove();rule.remove()
   all.documentElement.classList.remove('tyDrawing')
   if(!passed)restore()
   all.dispatchEvent(new Event('ty-intro-end'))
   if(!passed&&previous?.matches('button:not([hidden])')&&!previous.closest('[hidden]'))previous.focus({preventScroll:true})
  }
  stop=finish
  let elapsed=0,lastTick=startAt
  // Hold the fully drawn cat before the throw if the UI is still arriving.
  // Keep the original timeline on a warm load. A failed image never blocks entry.
  let holding=false,releasing=false,uiAt=0
  const holdAt=1.77
  function ready(now){
   if(preview)return true
   const main=all.getElementById('app')
   if(!main?.firstElementChild)return all.readyState!=='loading'
   if(!uiAt)uiAt=now
   return !main.querySelector('.fxLight[aria-busy="true"]')||now-uiAt>=1500
  }
  const run=now=>{
   if(ended)return
   // Absorb startup stalls gradually. Do not turn every dropped frame
   // into more time spent waiting for the gallery.
   const dt=Math.max(0,(now-lastTick)*.001)
   const debt=Math.max(0,(lastTick-startAt)*.001-elapsed)
   elapsed+=Math.min(.067,dt+Math.min(debt,.135*dt))
   lastTick=now
   if(!releasing&&elapsed>=holdAt){
    if(!ready(now)){
     if(!holding){
      holding=true;elapsed=holdAt
      try{drawing(holdAt)}catch{finish();return}
      clearTimeout(end);end=setTimeout(finish,15000)
     }
     elapsed=holdAt;startAt=now-holdAt*1000
     tick=requestAnimationFrame(run);return
    }
    releasing=true
    if(holding){
     elapsed=holdAt;startAt=now-holdAt*1000
     clearTimeout(end);end=setTimeout(finish,(finishAt-holdAt)*1000+480)
     restore()
    }
   }
   if(now-startAt>=(passAt+.12)*1000&&elapsed<passAt)elapsed=passAt
   if(elapsed>=finishAt){finish();return}
   try{drawing(elapsed);tick=requestAnimationFrame(run)}catch{finish()}
  }
  curtain.addEventListener('click',finish);curtain.addEventListener('wheel',block,{passive:false})
  addEventListener('resize',resize);addEventListener('keydown',keypress,true)
  addEventListener('pagehide',finish);all.addEventListener('visibilitychange',onHide)
  motion.addEventListener('change',onMotion)
  function showStill(){
   cancelAnimationFrame(tick);clearTimeout(end)
   if(passed){finish();return}
   elapsed=holdAt
   try{drawing(elapsed)}catch{finish();return}
   end=setTimeout(finish,1250)
  }
  function begin(){
   if(ended||begun||all.hidden)return
   begun=true;startAt=lastTick=performance.now()
   if(!preview)remember()
   if(motion.matches){showStill();return}
   end=setTimeout(finish,finishAt*1000+480)
   run(startAt)
  }
  begin()
 }
 window.TYYarn={play,skip:()=>stop?.(),art:avatar,mark,autoplay,setAutoplay}
 if(cfg?.hasAttribute('data-ty-intro')){
  mountPaper()
  // Consume the one-shot replay link without changing the current hash or the history stack.
  const url=new URL(location.href),demo=url.searchParams.get('intro')==='play'
  if(demo){
   url.searchParams.delete('intro')
   try{history.replaceState(history.state,'',url)}catch{}
  }
  // Internal navigation and returning through history are not fresh visits.
  const nav=performance.getEntriesByType('navigation')[0]?.type
  if(demo||preview||nav!=='back_forward'||!seen())play(demo||preview)
 }
})()

// Shared loading artwork for page entry and reference images.
;(function(){
function createTYFace(){
 'use strict'
 const all=document,NS='http://www.w3.org/2000/svg',PI=Math.PI
 const clamp=u=>Math.max(0,Math.min(1,u)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
 const mix=(a,b,u)=>a+(b-a)*u
 const blend=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))
 const tone=(a,b,t)=>'rgb('+blend(a,b,t).map(Math.round).join(',')+')'
 // Share the live workbench palette with its header and navigation.
 const ui=getComputedStyle(all.documentElement)
 function swatch(name,fallback){
  const value=ui.getPropertyValue(name).trim()||fallback
  const px=sheet(1);px.fillStyle=fallback;px.fillStyle=value;px.fillRect(0,0,1,1)
  return Array.from(px.getImageData(0,0,1,1).data.slice(0,3))
 }
 const dark=[83,53,46],silver=[204,201,194],warm=[251,241,216]
 const mint=[152,182,159],base=[20,21,22]
 const sage=tone(mint,mint,1),coal=tone(base,base,1),chalk=tone(mint,warm,.29)
 const yarnShade=tone(base,mint,.30)
 const keyHead=[217,82,218,63,219,34,214,21,211,8,201,6,188,14,159,35,136,30,104,30,81,35,52,14,39,6,29,8,26,21,21,34,22,63,23,82,-12,143,40,191,120,191,200,191,252,143,217,82]
 const keyMark=[205.5,82,202.66,64,199.84,46,197,28,195,18,191,16.33,185,23,154,59,131.33,53.67,108.67,53.67,86,59,55,23,49,16.33,45,18,43,28,40.16,46,37.34,64,34.5,82,10,146,55,176.5,120,176.5,185,176.5,230,146,205.5,82]
 function faceOutline(v){
  const C=(i,j)=>v.slice(i,j).join(' ')
  return 'M'+C(0,2)+'C'+C(2,14)+'L'+C(14,16)+'C'+C(16,22)+'L'+C(22,24)+'C'+C(24,48)
 }
 // Static paper tooth, soft dry pigments and a hand-coloured wash. All
 // marks have stable seeds so the paper stays still while the yarn moves.
 function noise(seed){
  const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  next.state=()=>seed
  return next
 }
 function sheet(w,h=w){
  const p=document.createElement('canvas');p.width=w;p.height=h
  return p.getContext('2d',{willReadFrequently:true})
 }
 let tooth,shade,ground,fibreSeed
 function paper(w,h){
  const rnd=noise(fibreSeed??4810)
  if(!tooth){
   const z=512,tex=sheet(z),p=tex.createImageData(z,z)
   const layers=[2,6,15,33,82].map(n=>({n,vals:Float32Array.from({length:n*n},()=>rnd()-.5)}))
   function field(i,x,y){
    const {n,vals}=layers[i],a=x*n/z,b=y*n/z,k=Math.floor(a),l=Math.floor(b)
    const x0=k%n,x1=(k+1)%n,y0=l%n*n,y1=(l+1)%n*n
    return mix(mix(vals[y0+x0],vals[y0+x1],a-k),mix(vals[y1+x0],vals[y1+x1],a-k),b-l)
   }
   for(let y=0;y<z;y++)for(let x=0;x<z;x++){
    const q=(y*z+x)*4
    const f=(rnd()+rnd()-1)*34+field(4,x,y)*21+field(3,x,y)*15+field(2,x,y)*11+field(1,x,y)*6+field(0,x,y)*6
    const bright=f>0
    p.data[q]=bright?230:54;p.data[q+1]=bright?232:46;p.data[q+2]=bright?211:42
    p.data[q+3]=Math.min(114,Math.abs(f)*(bright?.86:1.62))
   }
   tex.putImageData(p,0,0);tooth=tex.canvas
   const s=sheet(790,640)
   s.scale(3,3);s.translate(9,10)
   const pale=s.createRadialGradient(151,84,15,120,89,116)
   pale.addColorStop(0,'#fff4d349');pale.addColorStop(.7,'#f5eddd14');pale.addColorStop(1,'#6e576829')
   s.fillStyle=pale;s.fillRect(0,0,240,200)
   s.lineCap='round'
   for(let i=0;i<5800;i++){
    const x=10+rnd()*220,y=rnd()*205,side=x>120?1:-1
    const theta=1.60+side*(.15+rnd()*.76)+.18*Math.sin(y*.06),length=1+rnd()**2*13
    const light=rnd()>.38
    s.strokeStyle=light?'#fff3d3':'#705258'
    s.globalAlpha=rnd()*(light?.23:.087)
    s.lineWidth=.28+.84*rnd()
    s.beginPath();s.moveTo(x,y);s.lineTo(x+Math.cos(theta)*length,y+Math.sin(theta)*length);s.stroke()
   }
   shade=s.canvas
   fibreSeed=rnd.state()
  }
}
 function fibre(x,y){
  return .43*Math.sin(x*.27+y*.113)+.26*Math.sin(y*.68-x*.733)+.22*Math.sin(x*2.57+y*2.91)+.18*Math.cos(x*4.8-y*2.18)
 }
 function pastel(a){
  const [x,y]=a
  return [x+.51*fibre(x,y),y+.55*fibre(y,-x)]
 }
 function design(t,now=null){
  let items=[]
  const writingNow=now!==null
  const clear=writingNow?sm(.60,1.13,now):sm(1.10,1.89,t)
  const pose=writingNow?sm(.44,.812,now):sm(1.02,1.96,t)
  const ink=writingNow?sm(.865,1.09,now):sm(1.30,1.91,t),color=tone(dark,mint,ink)
  const sn=writingNow?1-sm(.419,.752,now):1-sm(1.11,1.74,t)
  const away=sm(3.43,3.74,t)
  const angle=writingNow?(4.1+2.8*Math.sin(PI*sm(.02,.543,now)))*(1-sm(.342,.582,now)):
   4.1*(1-pose)+1.8*Math.sin(PI*sm(0,.62,t))-.85*Math.sin(PI*sm(.84,1.44,t))
  const add=(d,fill,stroke,width,opacity=1,matrix='')=>{
   if(opacity>.001)items.push({d,f:fill||'none',s:stroke||'none',w:width||0,a:opacity,m:matrix})
  }
  const outline=faceOutline(blend(keyHead,keyMark,pose))
  if(writingNow||t<1.94){add(outline,tone(silver,mint,clear),null,0,1-clear);items[0]&&(items[0].paper=true)}
  const core=items.length
  const mirror=['','translate(240 0) scale(-1 1)']
  for(const flip of mirror){
   add('M36 28C41 21 56 32 69 44C56 48 45 57 36.3 67Q31.3 43 36 28Z','#d5a18d',null,0,sn,flip)
   add('M16.5 99C23.9 96.4 35.4 96.1 45.3 99.7Q48.7 101.1 45.6 101.5C35.8 102.8 27.4 110.1 14.1 112.7Z M14.2 121.2C25.4 120.2 32.6 116.5 39.1 114.5Q41.9 113.7 40.5 116C35.4 124.7 26.5 130 16.3 132.6Z','#766c64',null,0,.88*sn,flip)
  }
  // One continuous ivory wash, spanning the centres of the eyes. Keep
  // the nose bridge low and the underside broad, with no crease at centre.
  const pads='M120 128.2'+
   ' C99.4 128.2 80 136.7 80 153.6'+
   ' C80 171.1 95.9 180.8 120 180.8'+
   ' C144.1 180.8 160 171.1 160 153.6'+
   ' C160 136.7 140.6 128.2 120 128.2Z'
  add(pads,'#f8f0df',null,0,.855*sn)
  const brow=writingNow?sm(.51,.904,now):sm(1.10,1.77,t)
  const stroke=tone([101,87,79],mint,writingNow?1:sm(1.15,1.85,t))
  const disappearing=1-sm(3.48,3.69,t)
  for(let j=0;j<3;j++){
   const x=100+20*j
   const s=blend([[93,33.6,92,46,100,58,103,70],[120,31.8,119,45,122,62,119,77],[147,33.6,149,46,140,60,138,69]][j],
    [x,j===1?54:55,x,63,x+(1-j)*.5,72,x+(1-j)*1.8,j===1?82:76],brow)
   const v=blend(s,[x,61,x,61,x,61,x,61],1-disappearing)
   const tuft=[]
   for(let i=0;i<=34;i++){
    const f=i/34,p=1-f
    const pt=[0,1].map(k=>p**3*v[k]+3*p*p*f*v[2+k]+3*p*f*f*v[4+k]+f**3*v[6+k])
    const w=mix((j===1?16.2:12.8)*(1-.13*Math.sin(f*PI*2.6+j*.6))*Math.pow(1-f**1.15,.59),10*Math.sin(PI*f)**.44,brow)
    tuft.push([...pt,w,.89,1.35])
   }
   if(writingNow){
    const cross=sm(1.038+j*.035,1.16+j*.035,now)
    const pre=1-sm(.56,.92,now)
    if(pre>0)add(pen(tuft),tone([101,87,79],mint,.14),null,0,pre)
    if(cross>0)add(pen(tuft.slice(0,Math.max(2,Math.ceil(35*cross)))),stroke,null,0,cross**.5)
   }else add(pen(tuft),stroke,null,0,disappearing)
  }
  if(writingNow)for(let i=core;i<items.length;i++)if(items[i].f!==sage)items[i].clipFace=outline
  for(const flip of mirror){
   const mx=79.9,my=111
   const eyeEnd=flip?1.967:1.809
   const shut=0
   const opened=writingNow?sm(eyeEnd-.012,eyeEnd+.069,now):sm(1.50,1.78,t)
   const small=writingNow?sm(.621,.912,now):0
   const gap=writingNow?1-shut:1
   // Soft upper and lower lids meet in an arc. The iris keeps its shape
   // until it passes behind them. The warm pen reopens each eye in turn.
   const eye=(d,col,drift=0)=>{
    if(gap<.002||(!writingNow&&t>1.2))return
    const gaze=writingNow?sm(.22,.52,now)*(1-sm(.55,.7,now)):0
    const x=(flip?1:-1)*drift*gaze
    add(d,col,null,0,1,flip+(x?' translate('+x+' 0)':''))
    items.at(-1).eye=flip?2:1; items.at(-1).pupil=drift>0;
    if(shut>0){
     const inner=items.at(-1)
     const corner=115-1*shut,dx=18.6+11*gap**2
     const rise=corner-12*shut-40*gap,lower=corner-12*shut+36*gap**1.65
     inner.lid='M'+(mx-dx)+' '+corner+' C'+[mx-dx*.68,rise,mx+dx*.68,rise,mx+dx,corner,mx+dx*.68,lower,mx-dx*.68,lower,mx-dx,corner].join(' ')+'Z'
    }
   }
   // A lifted outer corner, a round lower lid and a dark inner corner.
   // Keep the green visible below the pupil as he looks toward the thread.
   eye('M57.5 99.1C65.1 89.4 81.8 88.1 91.8 95.9C99.5 101.7 100.7 111.3 101.6 121.8Q101.9 124.2 100.2 123.4Q97.6 121.5 95.9 123.4C89.6 130.7 78.4 131.3 69.7 126.6C61.7 122 58.6 112.4 58.6 105.4Q58.8 101.2 57.5 99.1Z','#392f2b')
   eye('M62.3 102.1C69.4 94.6 81.9 93.4 90.7 100.2C97.2 105.2 99.1 114.7 94 121.1C89.6 126.8 79.8 128.2 71.5 123.9C64.5 120 61.4 111.5 62.3 102.1Z','#a3b56e')
   eye('M64.1 112.7C70 123 86.5 125.9 95.6 115.8C93.7 125.9 81.2 129.1 71.8 123.4Q65.6 119.6 64.1 112.7Z','#d2d88e')
   eye('M66.1 105.8C66.6 98.7 71.4 94.4 79.2 94.4C87.6 94.7 93.7 101.6 93.8 109.4C93.6 116.9 88.4 122.1 81.1 122.1C72.5 122 66 114.5 66.1 105.8Z','#302825',2.3)
   const gx=flip?85.2:75.2
   eye('M'+gx+' 99.05a2.3 2.55 -19 1 0 .01 0Z','#fff9e6',2.3)
   if(writingNow){
    const width=mix(19,8.9,small)*(1-opened)
    const x=mix(mx,78.5,small),y=114-opened*2
    const seen=sm(.34,.77,shut)*(1-sm(.59,1,opened))
    add('M'+(x-width)+' '+y+' Q'+x+' '+(y-mix(16,10,small))+' '+(x+width)+' '+y,null,
      tone(dark,mint,sm(.832,1.027,now)),mix(4.1,7.3,small),seen,flip)
   }
   const h=5.25*opened
   add('M78.5 '+(111.75-h)+' V'+(111.75+h),null,sage,13.4*Math.sqrt(opened),opened*(1-away),flip)
  }
  const nose=writingNow?sm(.766,1.12,now):sm(1.25,1.84,t)
  const lost=writingNow?1:1-sm(3.4,3.6,t)
  if(nose<1){
   const faceInk=tone([66,49,43],mint,nose)
   const v=blend([105.7,134.1,111.2,132.6,126.9,132.4,134.1,133.9,130.1,139.4,126.9,137.5,123.9,143,122.8,145.4,120,147.4,117,145.4,115.9,143,113.6,138.7,109.6,139.6,105.7,134.1],
     [109,123.5,116,123.5,124,123.5,131,123.5,129.1,125.5,127.4,127.3,125.5,129.25,122.75,132.15,120,135,117.25,132.15,114.5,129.25,112.6,127.3,110.9,125.5,109,123.5],nose)
   const d='M'+v.slice(0,2).join(' ')+'C'+v.slice(2,14).join(' ')+'Q'+v.slice(14,22).join(' ')+'C'+v.slice(22).join(' ')+'Z'
   add(d,faceInk,faceInk,9*nose)
   const pink=blend([109.9,135.5,115.7,134.2,124.2,134.3,130.1,135.5,128.2,137.8,124,136.0,123.0,140.1,122.4,142.2,121.3,143.6,120.1,144.2,118.8,143.6,117.6,142.3,117,140.1,116.1,136,111.8,137.8,109.9,135.5],
    [111,124,115,124,125,124,129,124,128,125,126,127,125,128,123,130,121.5,132,120,133.5,118.5,132,117,130,115,128,114,127,112,125,111,124],nose)
   add('M'+pink.slice(0,2).join(' ')+'C'+pink.slice(2).join(' ')+'Z',tone([193,119,87],mint,nose),null,0,1-sm(.08,.73,nose))
   const stem=blend([120,145.1,120.3,147.25,119.72,150.3,120,152.4],[120,135,120,135,120,135,120,135],nose)
   add('M'+stem.slice(0,2).join(' ')+'C'+stem.slice(2).join(' '),null,faceInk,2.66,1-nose)
   for(const flip of mirror){
    const mouth=blend([120,152.13,116.8,155.5,111.7,157.4,106.1,158.2],[120,135,116.67,142,111.5,144.5,104.5,142.5],nose)
    add(flick(mouth,2.65,.37,.98,.11,.69,.92),faceInk,null,0,1-nose,flip)
    if(nose>0)add('M'+mouth.slice(0,2).join(' ')+'C'+mouth.slice(2).join(' '),null,faceInk,9*nose,1,flip)
   }
  }else{
   if(lost>.999)add('M109 123.5C116 123.5 124 123.5 131 123.5L120 135Z',sage,color,9*lost,lost)
   else if(lost>0)add('M109 119H131C135 119 137 123.6 134.3 126.6L123.3 138.1C121.4 140.1 118.6 140.1 116.7 138.1L105.7 126.6C103 123.6 105 119 109 119Z',sage,null,0,lost)
   for(const flip of mirror)add('M120 135C116.67 142 111.5 144.5 104.5 142.5',null,color,9*lost,lost,flip)
  }
  const marker=sm(1.11,1.91,t)
  if(writingNow){if(now<1.03)add(outlineInk(blend(keyHead,keyMark,pose),.3),tone([107,70,61],mint,sm(.61,.955,now)),null,0,1-sm(.60,1.03,now))}
  else if(t<1.94)add(outlineInk(blend(keyHead,keyMark,pose),t),tone([107,70,61],mint,marker))
  for(let i=0;i<2;i++){
   const flip=mirror[i]
   let k=sm(1.01+i*.18,1.77+i*.15,t),vanish=sm(3.62-i*.16,3.84-i*.21,t)
   const wcol=tone([255,245,221],mint,k)
   for(const [a,b] of [[[0,144,29,140,63,140,88,145],[10,110,22.5,111.67,35,113.33,47.5,115]],[[9,169,36,157,62,150,88,151],[14,145,26.17,141.17,38.33,137.33,50.5,133.5]]]){
    const z=blend(a,b,k),pts=blend(z,[36,128,36,128,36,128,36,128],vanish)
    if(writingNow){
     const lower=b[1]>125
     const join=i===0?(lower?touch:.734):(lower?1.415:1.36)
     const original=1-sm(.489,.778,now)
     if(original>0){
      const v=blend(a,b,sm(.38,.676,now))
      add(flick(v,2.4,.7,.015,.47,1,.68,1),'#fff5dd',null,0,original,flip)
     }
     if(i===0&&lower)continue // The passing thread draws this whole whisker.
     const grow=sm(join,join+(lower?.09:.14),now)
     if(grow<=0)continue
     const xy=lower?32.6:30.5
     const y=lower?139:112.8
     const v=blend([xy,y,xy,y,xy,y,xy,y],b,grow)
     add(flick(v,7.64,lower?.52:1.04,.015,.47,1,.68,1),sage,null,0,Math.min(1,3*grow),flip)
    }else if(i===0&&b[1]>125&&t>1.94){continue}
    else if(i===1&&b[1]>125&&t>1.94){
     const contract=sm(1.94,2.09,t)
     const rootOnly=blend(pts,[32.6,139,38,137.2,44,135.3,50.5,133.5],contract*(1-vanish))
     const merge=sm(3.024,3.263,t)
     const seated=blend(rootOnly,[32.6,139,32.6,139,32.6,139,32.6,139],merge)
     if(merge<.998)add(flick(seated,7.64*(1-.42*merge),.52,.015,.47,1,.68,1),wcol,null,0,1-merge,flip)
    }else add(flick(pts,mix(2.4,7.64,k),b[1]>125?.52:1.04,.015,.47,1,.68,1),wcol,null,0,1-vanish,flip)
   }
  }
  return {items,angle}
 }
 // Flatten once, then address curves by travelled length, independent of frame rate.
 // A broad nib. Angle and pressure travel along the stroke, so the hairlines
 // are part of the same curve as the heavier downstrokes.
 const unit=(x,y)=>Math.hypot(x,y)||1
 // Pigment on the yarn only. Each fibre has a fixed location in the
 // drawing. The colour flecks are independent of the background paper.
 let woolTile,woolInk,boil=0,softEdge=0
 function pen(pts,closed=false,ctx=null,pigment=sage){
  const last=pts.length-1
  if(last<1)return ''
  const wool=Boolean(ctx&&pigment===sage&&woolInk)
  const A=[],B=[]
  for(let i=0;i<=last;i++){
   let [x,y,pressure,flat=.26,angle=.98]=pts[i]
   if(wool){
    const v=driftNib(x,y)
    x=v[0];y=v[1]
    pressure*=1+softEdge*(.024*Math.sin(.21*x+.187*y+boil)+.019*Math.sin(x*.069-y*.43+boil))
   }
   const a=pts[i>0?i-1:closed?last-1:0],b=pts[i<last?i+1:closed?1:last]
   const dx=b[0]-a[0],dy=b[1]-a[1],inv=1/unit(dx,dy)
   const tx=dx*inv,ty=dy*inv,k=tx*Math.cos(angle)+ty*Math.sin(angle)
   const d=pressure*.5*Math.sqrt(flat*flat+(1-flat*flat)*k*k)
   A.push(pastel([x-ty*d,y+tx*d]))
   B.push(pastel([x+ty*d,y-tx*d]))
  }
  const hull=A.concat(B.slice().reverse())
  if(ctx){
   ctx.beginPath();ctx.moveTo(...hull[0])
   for(let i=1;i<hull.length;i++)ctx.lineTo(...hull[i])
   ctx.closePath();ctx.fillStyle=wool?woolInk:pigment;ctx.fill()
   if(pigment!==sage)return
   ctx.save();ctx.globalAlpha=.34;ctx.lineWidth=.84;ctx.strokeStyle=chalk;ctx.stroke();ctx.translate(.5,.48);ctx.globalAlpha=.18;ctx.stroke();ctx.restore()
   if(wool)threadNap(ctx,A,B)
   return
  }
  return 'M'+hull.map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join('L')+'Z'
 }
 // Hand-led cubic strokes. The pressure peaks behind the tip.
 function flick(v,width,lean=.94,root=.04,tip=.02,bias=1,flat=.49,soft=0){
  const path=[]
  for(let i=0;i<=32;i++){
   const f=i/32,u=1-f,z=[0,1].map(k=>u*u*u*v[k]+3*u*u*f*v[2+k]+3*u*f*f*v[4+k]+f*f*f*v[6+k])
   const p=soft?Math.pow(Math.sin(PI*Math.pow(f,bias)),.45)*(.8+.24*root+.17*tip):mix(root,tip,f)+(1-(root+tip)*.5)*Math.pow(Math.sin(PI*Math.pow(f,bias)),.76)
   path.push([...z,width*p,flat,lean+.13*Math.sin(f*PI)])
  }
  return pen(path)
 }
 const WIRE=11.3,N=640
 function logoPen(u,release=0){
  const theta=2*PI*u
  const w=WIRE*(.94+.105*Math.cos(theta*3+.9)-.08*Math.sin(theta*5-.4))
  return [w*(1-release*.28),.51-.24*release,.99+.17*Math.sin(theta*2+.3)]
 }
 function outlineInk(v,t){
  const key=sm(1.14,1.91,t),path=[]
  // Exact same cubic landmarks as the coloured head.
  function cubic(q,steps){
   for(let j=1;j<=steps;j++){
    const u=j/steps,a=1-u
    path.push([0,1].map(k=>q[k]*a**3+q[k+2]*3*a*a*u+q[k+4]*3*a*u*u+q[k+6]*u**3))
   }
  }
  path.push(v.slice(0,2))
  cubic(v.slice(0,8),46);cubic(v.slice(6,14),28)
  for(let k=1;k<=40;k++)path.push(blend(v.slice(12,14),v.slice(14,16),k/40))
  cubic(v.slice(14,22),55)
  for(let k=1;k<=40;k++)path.push(blend(v.slice(20,22),v.slice(22,24),k/40))
  cubic(v.slice(22,30),28);cubic(v.slice(28,36),46)
  cubic(v.slice(34,42),120);cubic(v.slice(40,48),120)
  let accumulated=[0]
  for(let i=1;i<path.length;i++)accumulated.push(accumulated[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
  const length=accumulated.at(-1)
  return pen(path.map(([x,y],i)=>{
   const u=(1+seam-accumulated[i]/length)%1
   const [w,flat,angle]=logoPen(u)
   return [x,y,mix(3.9+1.5*Math.sin(8*PI*u),w,key),mix(.21,flat,key),angle]
  }),true)
 }
 function byDistance(d,scale=1){
  const el=all.createElementNS(NS,'path');el.setAttribute('d',d)
  const len=el.getTotalLength(),pts=[]
  for(let i=0;i<=N;i++){
   const a=el.getPointAtLength(i*len/N)
   pts.push([a.x/scale,a.y/scale])
  }
  const at=u=>{
   const v=clamp(u)*N,i=Math.min(N-1,Math.floor(v))
   return [mix(pts[i][0],pts[i+1][0],v-i),mix(pts[i][1],pts[i+1][1],v-i)]
  }
  at.lengthPx=len/scale
  return at
 }
 const outlineAt=byDistance(faceOutline(keyMark))
 let seam=0,dist=Infinity
 for(let k=0;k<N;k++){
  const [x,y]=outlineAt(k/N),d=(x-207)**2+(y-139)**2
  if(d<dist){dist=d;seam=k/N}
 }
 function paint(c,items,alpha){
   for(const a of items){
    c.save()
    if(a.clipFace)c.clip(new Path2D(a.clipFace))
    if(a.m)for(const m of a.m.matchAll(/(translate|scale)\(([^)]+)\)/g))c[m[1]](...m[2].split(' ').map(Number))
    if(a.lid)c.clip(new Path2D(a.lid))
    c.globalAlpha=a.a*alpha
    const path=a.path||(a.path=new Path2D(a.d))
    if(a.f!=='none'){c.fillStyle=a.f===sage&&woolInk?woolInk:a.f;c.fill(path)}
    if(a.paper&&shade){
     c.clip(path);c.drawImage(shade,-9,-10,790/3,640/3)
     const edge=c.createRadialGradient(217,49,3,209,60,78)
     edge.addColorStop(0,'#fff3c6ce');edge.addColorStop(1,'#ffeab200')
     c.fillStyle=edge;c.fillRect(90,0,150,190)
    }
    if(a.s!=='none'&&a.w>0){c.lineWidth=a.w;c.strokeStyle=a.s===sage&&woolInk?woolInk:a.s;c.stroke(path)}
    c.restore()
   }
 }
 function grain(c,w,h,strength=.73){
  if(strength<=0)return
  c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=strength
  c.fillStyle=c.createPattern(tooth,'repeat');c.fillRect(0,0,w,h);c.restore()
 }

const touch=.625
paper(1,1)
const ref=design(1.94,0)
const coat=ref.items.filter(p=>!p.eye)
const eyes=[1,2].map(n=>ref.items.filter(p=>p.eye===n))
const cache=sheet(544,472)
cache.translate(32,36);cache.scale(2,2)
cache.lineCap=cache.lineJoin='round'
paint(cache,coat,1)
cache.resetTransform();grain(cache,544,472,.9)
function portrait(c,x,y,w,angle,gaze,blink,dy,nod=0){
 c.save()
 c.translate(x,y);c.rotate(angle*PI/180);c.scale(w/240,w/240);c.translate(-120,-100)
 c.drawImage(cache.canvas,-16,-18,272,236)
 c.lineJoin=c.lineCap='round'
 for(let i=0;i<2;i++){
   const center=i?160:80,lid=114
   const close=sm(.12,.98,blink)
   c.save()
   if(close>0){
    c.beginPath()
    c.moveTo(center-29,lid)
    c.bezierCurveTo(center-18,lid-42+close*30,center+18,lid-42+close*30,center+29,lid)
    c.bezierCurveTo(center+18,lid+31-close*43,center-18,lid+31-close*43,center-29,lid)
    c.clip()
   }
   for(const p of eyes[i]){
    c.save()
    if(p.pupil)c.translate(gaze*3,dy*2)
    paint(c,[p],1)
    c.restore()
   }
   c.restore()
   if(close>.46){
    c.beginPath();c.moveTo(center-18,lid)
    c.quadraticCurveTo(center,lid-15,center+18,lid+1)
    c.globalAlpha=sm(.46,.94,close)
    c.strokeStyle='#48342d';c.lineWidth=4;c.stroke();c.globalAlpha=1
   }
 }
 c.restore()
}
return {portrait,tooth,grain}

}
const CatMotion=(function(){
// The main interface may finish before any loader is needed. Build the artwork on demand.
let artwork;
const art=()=>artwork??=createTYFace();
const pi=Math.PI,turn=2*pi,cos=Math.cos,sin=Math.sin;
const clamp=u=>Math.min(1,Math.max(u,0)),ease=u=>(1-cos(clamp(u)*pi))/2;
const blink=(t,center,d=.105)=>ease(1-Math.abs(t-center)/d);
const quiet=window.matchMedia('(prefers-reduced-motion: reduce)');
const shotPics=(window.shotData||[]).map(x=>{let im=new Image;im.src=x;return im});
const caption='LOADING.....';
const palettePeriod=4.6;
const stillTime=3.62;
// Fixed for every reference, including images whose own palette is still being read.
const loadingColors=Object.freeze(['#31797b','#5d968b','#54614d','#2a6162','#c6cca5']);
const loadingTheme=Object.freeze({
 dark:Object.freeze({background:'#141516',ink:'#e7ddd0',empty:'#333637'}),
 paper:Object.freeze({background:'#e7ddd0',ink:'#54614d',empty:'#d8dbcd'})
});
// Each dot keeps the same advance. A pause freezes the letters, dots and artwork together.
function pulse(t,i,reduced=false){
 if(reduced)return 1;
 const phase=(t*3/palettePeriod-i*.105+10)%1;
 return phase<.36?sin(pi*phase/.36)**2:0
}
function setCaption(label,t,reduced=quiet.matches){
 if(label.textContent!==caption||label.childElementCount!==5){
  const dots=Array.from({length:5},()=>{
   const el=document.createElement('span');
   el.style.cssText='display:inline-block;vertical-align:baseline;width:.44em;text-align:center;letter-spacing:0';
   el.textContent='.';
   return el
  });
  label.replaceChildren('LOADING',...dots)
 }
 for(let i=0;i<5;i++){
  const value=pulse(t,i,reduced), dot=label.children[i];
  dot.style.opacity=(.45+.55*value).toFixed(3);
  dot.style.transform=reduced?'none':'translateY('+(-.12*value).toFixed(3)+'em)'
 }
}
function paintCaption(ctx,x,y,t,size=15){
 ctx.save();
 ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font='600 '+size+'px "Segoe UI",Arial,sans-serif';
 const word='LOADING',gap=size*.14,step=size*.44;
 const widths=[...word].map(c=>ctx.measureText(c).width);
 let pen=x-(widths.reduce((a,b)=>a+b,0)+gap*7+step*5)/2;
 for(let i=0;i<word.length;i++){
  ctx.fillText(word[i],pen+widths[i]/2,y);pen+=widths[i]+gap
 }
 for(let i=0;i<5;i++){
  const value=pulse(t,i);
  ctx.globalAlpha=.45+.55*value;
  ctx.fillText('.',pen+step*(i+.5),y-.12*size*value)
 }
 ctx.restore()
}
function line(ctx,d,tint,w){
 ctx.strokeStyle=tint;ctx.lineWidth=w;ctx.stroke(new Path2D(d))
}
function spool(ctx,x,y,angle,tint){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle)
 ctx.fillStyle='#2a6162';ctx.beginPath();ctx.arc(0,0,10,0,turn);ctx.fill()
 ctx.lineWidth=1.45;ctx.strokeStyle=tint;ctx.stroke()
 for(const d of ['M-9 -3 Q-5 -7 1 -9','M-10 0 Q-4 -6 5 -8','M-9 4 Q-3 -4 8 -6','M-7 7 Q1 -3 9 -3','M-3 3 Q0 6 -1 9','M0 1 Q3 4 3 9','M3 -1 Q6 4 6 7','M6 -2 Q8 0 9 4'])line(ctx,d,tint,1.33)
 ctx.restore()
}
function twinkle(c,x,y,r,col){
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=col;c.fill(new Path2D('M0 -1Q.15 -.06 .86 0 Q.15 .15 0 1 Q-.1 .18 -.85 0 Q-.16 -.15 0 -1'));c.restore()
}
function draw(canvas,mode,seconds,settings={}){
 const {portrait,tooth}=art();
 const ctx=canvas.getContext('2d'),t=seconds,accent=['#c6cca5','#5d968b','#c6cca5'][mode]
 const tea=2*pi*t/3.8;
 ctx.setTransform(canvas.width/360,0,0,canvas.height/220,0,0)
 ctx.clearRect(0,0,360,220);ctx.lineCap=ctx.lineJoin='round'
 if(mode===0){
  const q=t%3.8,swing=cos(tea-.12),x=180+swing*72,bob=sin(tea*2),y=163+2.3*cos(tea*2)
  const wink=Math.max(blink(q,1.96),blink(q,3.55,.085))
  portrait(ctx,180+1.3*swing,79+2.8*bob,124,4.5*cos(tea-.39)+.9,swing,wink,.75)
  const span=x-76
  ctx.save()
  ctx.translate(75,0)
  ctx.scale(span/180,1)
  ctx.beginPath();ctx.moveTo(-3,172)
  ctx.bezierCurveTo(12,161,28,181,46,171)
  ctx.bezierCurveTo(63,159,44,152,42,163)
  ctx.bezierCurveTo(40,177,76,176,92,171)
  ctx.bezierCurveTo(125,164+sin(tea)*8,145,183-3*bob,180,y+9)
  ctx.restore();ctx.lineWidth=1.45;ctx.strokeStyle=accent;ctx.stroke()
  spool(ctx,x,y,(x-180)/10,accent)
  twinkle(ctx,239,40,5*blink(q,.27,.27),accent);twinkle(ctx,248,30,3*blink(q,.33,.2),accent)
  twinkle(ctx,117,41,5*blink(q,2.2,.24),accent)
  return {label:'正在加载参考图',meta:'LOADING'}
 }
 if(mode===1){
  const q=t%6.6;
  const events=[.38,1.29,2.07,3.42,4.8];
  const count=settings.loaded??events.filter(v=>q>=v).length;
  const total=settings.total??5,done=count===total;
  let nod=0,gaze=-1;
  events.forEach((start,i)=>{nod+=blink(q,start+.15,.22);gaze+=.4*ease((q-start+.21)/.42)})
  portrait(ctx,180,78+nod*3+1.6*sin(t*turn/2.2),117,4*gaze+1,gaze,Math.max(blink(q,2.73),blink(q,5.32,.19)),.8)
  for(let i=0;i<5;i++){
   const u=settings.loaded!=null?+(i<count):clamp((q-events[i])/.4);
   const alpha=ease(u*2.2);
   ctx.save();ctx.translate(180+(i-2)*45,168);ctx.rotate([-.04,.045,-.02,.035,-.06][i])
   ctx.setLineDash([3,3])
   ctx.strokeStyle='#31797b';ctx.lineWidth=1;ctx.strokeRect(-18,-13,36,26);ctx.setLineDash([])
   if(u>0){
    ctx.globalAlpha=alpha;ctx.translate(0, -15*(1-u)**3+sin(pi*u)*2)
    ctx.rotate((1-u)*(i%2?.21:-.25))
    ctx.fillStyle='#e7ddd0';ctx.fillRect(-20,-14,40,29)
    const im=shotPics[i]
    if(im?.naturalWidth){
     const w=im.naturalWidth,h=im.naturalHeight,s=Math.max(36/w,23/h)
     ctx.drawImage(im,(w-36/s)/2,(h-23/s)/2,36/s,23/s,-18,-12,36,23)
    }
   }
   ctx.restore()
  }
  if(done)twinkle(ctx,239,42,7*blink(q,5.32,.46),accent)
  return {label:done?'参考板已就绪':'正在载入参考板',meta:count+' / '+total+' 张'}
 }
 const q=t%palettePeriod,theme=settings.paper?loadingTheme.paper:loadingTheme.dark
 const u=clamp((q-.2)/3.45),pos=2-2*cos(pi*u),target=cos(pi*u)
 const gaze=-target*ease((palettePeriod-q)/.43)*ease(q/.22);
 portrait(ctx,180+gaze*2,78+2.3*cos(q*turn/2.3),122,5*gaze+1,gaze,Math.max(blink(q,.13),blink(q,3.83,.145)),.78)
 for(let i=0;i<5;i++){
  const active=Math.max(0,1-Math.abs(pos-i)),w=ease((pos-i+(i===4?.56:.35))*1.8)*ease((4.58-q)/.39)*ease(q/.35)
  const lift=ease(active)*ease((4.1-q)/.6)*ease(q/.29);
  ctx.save();ctx.translate(180+40*(i-2),171-7*lift);ctx.rotate([-.056,.039,-.025,.051,-.036][i])
  ctx.fillStyle=theme.empty
  const brush=squares[i];
  ctx.fill(brush);ctx.save();ctx.clip(brush)
  ctx.fillStyle=loadingColors[i];ctx.fillRect(-17,17-34*w,34,34)
  // Keep the hand-drawn edge textured while preserving the exact colour in each centre.
  ctx.globalAlpha=.68;ctx.strokeStyle=ctx.createPattern(tooth,'repeat');ctx.lineWidth=26;ctx.stroke(brush);ctx.restore()
  ctx.strokeStyle=theme.ink;ctx.globalAlpha=settings.paper?.21:.32;ctx.lineWidth=.85;ctx.stroke(brush)
  if(lift>.05){ctx.globalAlpha=lift;ctx.lineWidth=1;ctx.scale(1.16,1.16);ctx.stroke(brush)}
  ctx.restore()
 }
 return {label:caption,meta:''}
}
// Each hand-drawn square fits a 32 × 32 unit box, with a slightly different contour.
const squares=[
 'M-14 -15.4Q-4 -16.5 13 -15.8Q16 -15.7 15.8 -12Q16.2 .5 15.5 13.6Q15.4 16 12 15.9L-13 15.7Q-16 15.6 -15.8 12Q-16.3 3 -15.7 -12.6Q-15.7 -15.3 -14 -15.4Z',
 'M-14 -15.8Q-.6 -15.4 13 -16Q15.7 -15.8 15.6 -13.4L16 12.4Q16 15.8 13.4 15.7Q.7 16.3 -13.6 15.7Q-16.1 15.8 -15.9 12.9L-15.7 -12.8Q-15.8 -15.6 -14 -15.8Z',
 'M-13.7 -15.8L13.8 -15.7Q16 -15.5 15.9 -11.4Q15.4 0 16 13.2Q15.9 16 12.5 15.9L-13.4 15.6Q-16 15.6 -15.7 12Q-15.4 1 -16 -12Q-16 -15.8 -13.7 -15.8Z',
 'M-13.8 -15.6Q-1 -16.1 13.5 -15.8Q16 -15.9 15.9 -12Q15.6 3 15.9 13.5Q15.8 15.8 12 15.7Q.8 15.4 -12.9 16Q-16 15.9 -15.8 12L-15.9 -13.4Q-16 -15.7 -13.8 -15.6Z',
 'M-13 -16Q.8 -15.5 13.4 -15.8Q15.8 -15.6 15.7 -13.2L16 13Q16 15.7 12.2 15.7L-12.5 16Q-16 16 -15.9 12.5Q-16.1 0 -15.5 -12.6Q-15.7 -16 -13 -16Z'
].map(d=>new Path2D(d));
return {draw,quiet,get tooth(){return art().tooth},setCaption,paintCaption,caption,palettePeriod,stillTime,loadingColors,loadingTheme}
})();

// Load after face-lib.js and motion.js, in the same scope. The opening sequence owns #ty-wool.
(function registerPaletteLoader(){
 'use strict';
 const active=new WeakMap();
 const quiet=CatMotion.quiet;
 function start(host,{delay=160}={}){
  if(!host?.isConnected)return ()=>{};
  active.get(host)?.();
  let layer,canvas,label,watch,resize,raf=0,ended=false,origin=0,prev=-100,paper=false;
  const root=document.documentElement;
  const covered=()=>root.classList.contains('tyDrawing')||!!document.getElementById('ty-wool');
  let timer=setTimeout(display,Math.max(0,delay));
  function stop(){
   if(ended)return;
   ended=true;
   clearTimeout(timer);
   cancelAnimationFrame(raf);
   watch?.disconnect();resize?.disconnect();
   quiet.removeEventListener('change',sync);
   document.removeEventListener('visibilitychange',sync);
   layer?.remove();
   if(active.get(host)===stop)active.delete(host)
  }
  active.set(host,stop);
  function size(){
   const h=host.clientHeight,w=host.clientWidth;
   const maxW=Math.max(0,Math.floor(Math.min(360,w*.96,(h-32)*360/220)));
   canvas.style.width=maxW+'px';
   canvas.style.height=Math.round(maxW*220/360)+'px';
   label.style.fontSize=(maxW<225?12:maxW<300?13:15)+'px'
  }
  function render(t){
   CatMotion.draw(canvas,2,t,{paper});
   CatMotion.setCaption(label,t)
  }
  function frame(now){
   if(ended)return;
   if(!host.isConnected){stop();return}
   if(now-prev>=1000/40){
    render(.38+(now-origin)/1000);
    prev=now
   }
   raf=requestAnimationFrame(frame)
  }
  function sync(){
   if(ended)return;
   if(!host.isConnected){stop();return}
   cancelAnimationFrame(raf);
   const hide=covered()||document.hidden;
   layer.style.display=hide?'none':'flex';
   if(hide)return;
   paper=root.dataset.theme==='paper';
   const theme=paper?CatMotion.loadingTheme.paper:CatMotion.loadingTheme.dark;
   layer.style.backgroundColor=getComputedStyle(root).getPropertyValue('--bg').trim()||theme.background;
   layer.style.color=theme.ink;
   if(quiet.matches){render(CatMotion.stillTime);return}
   if(!origin)origin=performance.now();
   prev=-100;
   frame(performance.now())
  }
  function display(){
   if(ended||!host.isConnected){stop();return}
   layer=document.createElement('span');
   layer.className='ty-palette-loading';
   layer.setAttribute('role','status');
   layer.setAttribute('aria-label',CatMotion.caption);
   layer.style.cssText='position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:inherit;gap:0;';
   canvas=document.createElement('canvas');canvas.width=720;canvas.height=440;
   canvas.setAttribute('aria-hidden','true');
   canvas.style.cssText='position:static;display:block;flex:none;max-width:100%;margin:0;padding:0;transform:none;';
   label=document.createElement('span');
   label.className='ty-palette-label';
   label.setAttribute('aria-hidden','true');
   label.style.cssText='display:block;flex:none;white-space:nowrap;text-align:center;letter-spacing:.14em;color:inherit;font:600 15px/24px "Segoe UI",Arial,sans-serif;margin:0;padding:0;';
   layer.append(canvas,label);
   host.append(layer);
   resize=new ResizeObserver(size);
   size();resize.observe(host);
   quiet.addEventListener('change',sync);
   document.addEventListener('visibilitychange',sync);
   watch=new MutationObserver(changes=>{
    if(!host.isConnected){stop();return}
    if(changes.some(m=>m.attributeName==='data-theme')||
       (layer.style.display==='none')!==(covered()||document.hidden))sync()
   });
   watch.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['data-theme']});
   sync()
  }
  return stop
 }
 window.TYPaletteLoader=Object.freeze({start,stop:host=>active.get(host)?.()})
})();


// Use the same painter as the reference image viewer, before the catalogue arrives.
// The initial picture in the HTML is the same frame, including its five swatches.
(function startPageLoader(){
 const stage=document.getElementById('ty-page-load');
 if(!stage)return;
 const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d');
 const quiet=CatMotion.quiet;
 const painter=document.createElement('canvas');
 painter.width=1080;painter.height=660;
 let request=0,origin,previous=-100,stopped=false;
 const rendered=()=>!!document.querySelector('#app > *,dialog[open]');
 const covered=()=>document.hidden||!!document.getElementById('ty-wool');
 function frame(now){
  if(stopped)return;
  if(now-previous>=1000/30){
   origin??=now;previous=now;
   const t=2.88+(now-origin)/1000;
   // Transparent loading artwork over the existing workbench paper, including its grain.
   const paper=document.documentElement.dataset.theme==='paper';
   const palette=paper?CatMotion.loadingTheme.paper:CatMotion.loadingTheme.dark;
   CatMotion.draw(painter,2,t,{paper});
   ctx.setTransform(2,0,0,2,0,0);
   ctx.clearRect(0,0,432,336);
   ctx.drawImage(painter,0,14,432,264);
   ctx.fillStyle=palette.ink;CatMotion.paintCaption(ctx,216,292,t,17);
   if(!canvas.hasAttribute('data-painted'))canvas.setAttribute('data-painted','')
  }
  request=requestAnimationFrame(frame)
 }
 function stop(){
  if(stopped)return;
  if(!rendered()){
   document.documentElement.setAttribute('data-ty-error','');
   window.TYYarn?.skip()
  }
  stopped=true;cancelAnimationFrame(request);observer.disconnect();
  quiet.removeEventListener('change',sync);
  document.removeEventListener('visibilitychange',sync);
  document.removeEventListener('DOMContentLoaded',stop);
  stage.remove()
 }
 function sync(){
  if(stopped)return;
  if(rendered())return stop();
  if(covered()||quiet.matches){
   cancelAnimationFrame(request);request=0;
   if(quiet.matches){ctx.clearRect(0,0,canvas.width,canvas.height);canvas.removeAttribute('data-painted')}
   return
  }
  if(!request)request=requestAnimationFrame(frame)
 }
 const observer=new MutationObserver(sync);
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 quiet.addEventListener('change',sync);
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('DOMContentLoaded',stop,{once:true});
 sync()
})();

})();
