'use strict';
const Study=(()=>{
const hex=v=>'#'+v.slice(0,3).map(n=>Math.round(n).toString(16).padStart(2,'0')).join('').toUpperCase();
const clamp=(v,l=0,h=255)=>Math.min(h,Math.max(l,v));
async function pixels(a,size,rect=null){
 const src=await canvasURL(a),im=new Image;im.src=src;await im.decode();
 const [rx,ry,rw,rh]=rect||[0,0,1,1],iw=im.naturalWidth,ih=im.naturalHeight;
 const x=Math.floor(rx*iw),top=Math.floor(ry*ih),sw=Math.min(iw-x,Math.max(1,Math.round(rw*iw))),sh=Math.min(ih-top,Math.max(1,Math.round(rh*ih)));
 const scale=Math.min(1,size/Math.max(sw,sh)),w=Math.max(1,Math.round(sw*scale)),h=Math.max(1,Math.round(sh*scale));
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,x,top,sw,sh,0,0,w,h);
 const image=ctx.getImageData(0,0,w,h),rgb=image.data,N=w*h,y=new Float32Array(N),sat=y.slice(),temp=y.slice(),edge=y.slice();
 for(let i=0;i<N;i++){const j=i*4,R=rgb[j],G=rgb[j+1],B=rgb[j+2],mx=Math.max(R,G,B),mn=Math.min(R,G,B);y[i]=.2126*R+.7152*G+.0722*B;sat[i]=(mx-mn)/Math.max(1,mx);temp[i]=(R-B)*.9+(R-G)*.25}
 for(let i=w+1;i<N-w-1;i++)if(i%w&&i%w!==w-1){let x=(y[i+1]-y[i-1])*2+y[i-w+1]+y[i+w+1]-y[i-w-1]-y[i+w-1],z=(y[i+w]-y[i-w])*2+y[i+w-1]+y[i+w+1]-y[i-w-1]-y[i-w+1];edge[i]=Math.hypot(x,z)/3}
 return {w,h,c,rgb,y,sat,temp,edge,N}
}
function zones(p,lo,hi){
 const k=[{},{},{}],counts=[0,0,0];let warm=0,cold=0,ss=0,es=0;
 for(let i=0;i<p.N;i++){
  const v=p.y[i],band=v<lo?0:v<hi?1:2,j=i*4,r=p.rgb[j],g=p.rgb[j+1],b=p.rgb[j+2];if(p.rgb[j+3]<48)continue;
  counts[band]++;if(p.temp[i]>13)warm++;if(p.temp[i]<-13)cold++;ss+=p.sat[i];if(p.edge[i]>33)es++;
  let code=((r>>5)<<6)|((g>>5)<<3)|(b>>5),z=k[band][code]??=[0,0,0,0];z[0]+=r;z[1]+=g;z[2]+=b;z[3]++
 }
 const total=counts.reduce((a,b)=>a+b)||1,colors=k.map(set=>{
  let use=[];for(let a of Object.values(set).sort((a,b)=>b[3]-a[3])){
   const mean=a.slice(0,3).map(n=>n/a[3]);if(use.some(b=>Math.hypot(...b.map((n,i)=>n-mean[i]))<38))continue;use.push(mean);if(use.length===4)break
  }return use.map(hex)
 });
 return {colors,counts:counts.map(n=>n/total),warm:warm/total,cold:cold/total,s:ss/total,edges:es/total}
}
const pct=v=>v>0&&v<.0005?'＜0.05%':(v*100).toFixed(1)+'%';
const swatch=c=>`<button class="rsColor" type="button" title="复制 ${c}" aria-label="复制 ${c}" style="background:${c}" data-hex="${c}"></button>`;
function palette(s){
 return [2,1,0].map(n=>`<div class="rsBand"><b>${['暗面','灰面','亮面'][n]}</b><small>${pct(s.counts[n])}</small><div>${s.colors[n].map(swatch).join('')||'—'}</div></div>`).join('')
}
function renderLayer(ctx,p,m,lo,hi,cache){
 const {w,h,y,sat,temp,edge,rgb}=p;
   const output=ctx.createImageData(w,h),u=output.data,blur=(m===5||m===6)?cache[m]??=heat(p,m):null;
   for(let i=0;i<p.N;i++){
    let j=4*i,R,G,B,v=y[i];
    if(m===1){let f=clamp(Math.abs(temp[i])/102,0,1),g=58+v*.38;R=g*(1-f)+f*(temp[i]>0?254:42);G=g*(1-f)+f*(temp[i]>0?137:160);B=g*(1-f)+f*(temp[i]>0?55:253)}
    if(m===2){let s=sat[i];R=23+225*s;G=26+169*s;B=40+90*s}
    if(m===3)R=G=B=v<lo?22:v<hi?134:241;
    if(m===4)R=G=B=Math.min(255,13+edge[i]*2.4);
    if(m===5){let f=clamp(blur[j]/145,0,1);R=20+235*f;G=23+222*f*f;B=40+90*(1-Math.abs(f-.43)*1.6)}
    if(m===6)R=G=B=blur[j]<lo?29:blur[j]<(lo+hi)/2?98:blur[j]<hi?166:231;
    u[j]=R;u[j+1]=G;u[j+2]=B;u[j+3]=rgb[j+3]
   }ctx.putImageData(output,0,0)
}
async function sample(a,el,m,c,rect=null){
 try{
  const p=await pixels(a,760,rect),s=zones(p,85,170);if(!el.isConnected)return;
  if((m||rect)&&c){
   c.width=p.w;c.height=p.h;
   const ctx=c.getContext('2d');
   if(m)renderLayer(ctx,p,m,85,170,{});else ctx.drawImage(p.c,0,0);
   c.hidden=false
  }
  el.innerHTML=`<div class="rsMeter">${s.counts.map((n,i)=>`<span style="width:${n*100}%;background:${s.colors[i][0]||'#555'}"></span>`).join('')}</div><div>${rect?'选区':'整图'}　暗 ${pct(s.counts[0])} · 灰 ${pct(s.counts[1])} · 亮 ${pct(s.counts[2])}</div>
   <small>暖区 ${pct(s.warm)}　冷区 ${pct(s.cold)}　平均饱和度 ${pct(s.s)}</small><div class="axSwatches">${palette(s)}</div>`;
  return s
 }catch{el.textContent='此图暂时无法计算'}
}
function heat(p,mode){
 let c=document.createElement('canvas');c.width=p.w;c.height=p.h;const g=c.getContext('2d',{willReadFrequently:true});g.filter='blur('+Math.max(2,Math.round(Math.max(p.w,p.h)/42))+'px)';g.drawImage(p.c,0,0);g.filter='none';
 const bm=g.getImageData(0,0,p.w,p.h),b=bm.data;
 for(let i=0;i<p.N;i++){
  let j=4*i,u=.2126*b[j]+.7152*b[j+1]+.0722*b[j+2];
  let v=mode===5?Math.min(255,Math.abs(p.y[i]-u)*1.9+p.sat[i]*67+p.edge[i]*.76):u;
  b[j]=b[j+1]=b[j+2]=v;b[j+3]=255
 }
 g.putImageData(bm,0,0);if(mode!==5)return b;
 g.filter='blur('+Math.max(3,Math.round(Math.max(p.w,p.h)/55))+'px)';g.drawImage(c,0,0);return g.getImageData(0,0,p.w,p.h).data
}
const studyNames=['原图','三档明度','色相高亮','旧标记 · 路径','旧标记 · 分区','冷暖','饱和度','边缘强度','四档概括','局部对比热图'];
const lookKeys=['','','','','','temperature','saturation','edge','shape','contrast'];
const marks=['#FFAA70','#67DECD','#99B7FF'];
const unit=v=>Math.max(0,Math.min(1,v));
function scan(base,W,H,rect,lut){
 const {x,y,w:rw,h:rh}=rect,ratio=Math.min(1,224/Math.max(rw,rh)),w=Math.max(1,Math.round(rw*ratio)),h=Math.max(1,Math.round(rh*ratio)),N=w*h;
 const rgb=new Uint8ClampedArray(4*N),Y=new Float32Array(N),sat=new Float32Array(N),temp=new Float32Array(N),edge=new Float32Array(N),value=new Float32Array(N);
 // Sample a compact colour field. A small box filter avoids aliasing thin strokes.
 
 for(let v=0,k=0;v<h;v++)for(let u=0;u<w;u++,k++){
  let r=0,g=0,b=0,a=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   let p=4*((y+Math.floor((v+.25+.5*j)*rh/h))*W+x+Math.floor((u+.25+.5*i)*rw/w)),alpha=base[p+3];a+=alpha;
   r+=lut[base[p]]*alpha;g+=lut[base[p+1]]*alpha;b+=lut[base[p+2]]*alpha
  }
  if(!a)continue;
  r/=a;g/=a;b/=a;
  let j=k*4;rgb[j]=r;rgb[j+1]=g;rgb[j+2]=b;rgb[j+3]=a/4;
  Y[k]=.2126*r+.7152*g+.0722*b;
  let mx=Math.max(r,g,b);sat[k]=(mx-Math.min(r,g,b))/Math.max(1,mx);
  temp[k]=.9*(r-b)+.25*(r-g)
 }
 const iy=(u,v)=>clamp(v,0,h-1)*w+clamp(u,0,w-1);
 const average=(field,r)=>{
  const t=new Float32Array(N),o=new Float32Array(N);
  for(let y=0;y<h;y++){
   let s=0;
   for(let x=-r;x<w;x++){
    if(x+r<w)s+=field[y*w+x+r];
    if(x-r>0)s-=field[y*w+x-r-1];
    if(x>=0)t[y*w+x]=s/(Math.min(w-1,x+r)-Math.max(0,x-r)+1)
   }
  }
  for(let x=0;x<w;x++){
   let s=0;
   for(let y=-r;y<h;y++){
    if(y+r<h)s+=t[(y+r)*w+x];
    if(y-r>0)s-=t[(y-r-1)*w+x];
    if(y>=0)o[y*w+x]=s/(Math.min(h-1,y+r)-Math.max(0,y-r)+1)
   }
  }return o
 };
 const r=Math.max(2,Math.round(Math.min(w,h)/32)),sm=average(Y,r),wide=average(Y,r*4),reds=average(temp,r*3),chroma=average(sat,r*4),rough=new Float32Array(N);
 for(let k=0;k<N;k++){
  if(rgb[4*k+3]<48)continue;
  const u=k%w,v=Math.floor(k/w),diff=Math.abs(Y[k]-sm[k]),broad=Math.abs(wide[k]-sm[k]);
  const gx=Y[iy(u+1,v)]-Y[iy(u-1,v)],gy=Y[iy(u,v+1)]-Y[iy(u,v-1)];
  edge[k]=Math.hypot(gx,gy)*.63;
  const c=.54*Math.abs(temp[k]-reds[k])+.45*Math.abs(sat[k]-chroma[k])*88;

  rough[k]=.7*diff+.7*broad+c*.75+Math.min(92,edge[k])*.26+Math.min(1,c*.05)*sat[k]*17
 }
 const fine=average(rough,r),broad=average(rough,2*r),smooth=average(Y,Math.max(2,r)),subject=new Float32Array(N);
 let peak=0;
 for(let k=0;k<N;k++){
  // Compare the same neighborhood at every position, including near the frame edges.
  value[k]=.68*fine[k]+.32*broad[k];
  if(rgb[4*k+3]<48)value[k]=0;
  peak=Math.max(peak,value[k])
 }
 for(let k=0;k<N;k++)subject[k]=value[k]/Math.max(1,peak);
 return {rgb,y:Y,sat,temp,edge,w,h,N,subject,smooth}
}
function drawMarkers(ctx,layout,points,kind,chosen,W,H,clip=0){
 if(!points?.length)return;
 const {cx,cy,theta,scale,s}=layout,cos=Math.cos(theta),sin=Math.sin(theta);
 const xy=points.map(([x,y])=>{
  x=(x-W/2)*scale;y=(y-H/2)*scale;
  return [cx+x*cos-y*sin,cy+y*cos+x*sin]
 });
 ctx.save();ctx.beginPath();ctx.rect(clip,0,ctx.canvas.width-clip,ctx.canvas.height);ctx.clip();
 const radius=Math.max(7,Math.min(13,Math.min(W,H)*scale/(24*s)))*s;
 function stroke(inner,outer=inner+2){
  ctx.lineWidth=outer*s;ctx.strokeStyle='rgba(18,18,21,.58)';ctx.stroke();
  ctx.lineWidth=inner*s;ctx.strokeStyle='#FFE8C8';ctx.stroke()
 }
 ctx.lineCap=ctx.lineJoin='round';
 if(kind===3)for(let n=0;n<xy.length-1;n++){
  const [x,y]=xy[n],[ex,ey]=xy[n+1],dx=ex-x,dy=ey-y,dist=Math.hypot(dx,dy);
  if(dist<2*radius+10*s)continue;
  const bend=dist*.105*(n===0?1:-1),mx=(x+ex)*.5-bend*dy/dist,my=(y+ey)*.5+bend*dx/dist;
  const t=Math.atan2(ey-my,ex-mx),tipX=ex-(radius+4*s)*Math.cos(t),tipY=ey-(radius+4*s)*Math.sin(t);
  ctx.beginPath();const entry=Math.atan2(my-y,mx-x);ctx.moveTo(x+(radius+2*s)*Math.cos(entry),y+(radius+2*s)*Math.sin(entry));ctx.quadraticCurveTo(mx,my,tipX,tipY);
  ctx.moveTo(tipX-9*s*Math.cos(t-.51),tipY-9*s*Math.sin(t-.51));ctx.lineTo(tipX,tipY);
  ctx.lineTo(tipX-9*s*Math.cos(t+.51),tipY-9*s*Math.sin(t+.51));stroke(1.8,4.4)
 }
 xy.forEach(([x,y],i)=>{
  const c=kind===3?'#FFAC70':marks[i],focus=i===chosen;
  if(focus){ctx.beginPath();ctx.arc(x,y,radius+5.3*s,0,Math.PI*2);ctx.strokeStyle='#0b0b0e8a';ctx.lineWidth=4*s;ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=1.5*s;ctx.stroke()}
  ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);
  ctx.strokeStyle='#0e0e10b5';ctx.lineWidth=4*s;ctx.stroke();ctx.strokeStyle=c;ctx.lineWidth=2*s;ctx.stroke();
  // Keep the selected detail visible inside the ring.
  const portrait=Math.abs(cos)<.5,xLimit=(portrait?H:W)*scale*.5,yLimit=(portrait?W:H)*scale*.5;
  let sx=x+radius*(x>cx+xLimit-2.45*radius?-1.04:1.04),sy=y+radius*(y<cy-yLimit+2.45*radius?1:-1);
  if(xy.some(([xx,yy],k)=>k!==i&&Math.hypot(sx-xx,sy-yy)<2*radius))sy=y+(y-sy);
  ctx.beginPath();ctx.arc(sx,sy,radius*.787,0,Math.PI*2);ctx.fillStyle=focus?c:'#101114f5';ctx.fill();
  ctx.strokeStyle=c;ctx.lineWidth=1.3*s;ctx.stroke();
  ctx.fillStyle=focus?'#121215':'#fff';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+Math.round(radius*1.03)+'px "Microsoft YaHei",sans-serif';ctx.fillText(String(i+1),sx,sy+radius*.045)
 });
 ctx.restore()
}
function tuneRange(p,lo,hi,rough,specific){
 const z=zones(p,lo,hi),chips=Array.from({length:3},()=>new Map());
 const groups=[0,0,0];let count=0;
 for(const [,rgb]of rough){
  const r=specific[rgb[0]],g=specific[rgb[1]],b=specific[rgb[2]],v=paintGray(r,g,b),k=v<lo?0:v<hi?1:2;
  groups[k]++;count++;
  const id=((r>>5)<<6)|((g>>5)<<3)|(b>>5),row=chips[k].get(id)||[0,0,0,0];
  row[0]+=r;row[1]+=g;row[2]+=b;row[3]++;chips[k].set(id,row)
 }
 z.counts=groups.map(x=>x/Math.max(1,count));
 z.colors=chips.map(map=>{
  const options=[...map.values()].sort((a,b)=>b[3]-a[3]),chosen=[];
  for(let a of options){
   const c=a.slice(0,3).map(t=>t/a[3]);
   if(chosen.some(d=>Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2])<29))continue;
   chosen.push(c);if(chosen.length>=4)break
  }
  return chosen.map(hex)
 });
 return z
}
function placeLayer(ctx,p,view,box,lo,hi){
 if(view<5)return;
 const {w,h,N,rgb,y}=p;
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx2=c.getContext('2d'),im=ctx2.createImageData(w,h),u=im.data;
 for(let i=0;i<N;i++){
  let j=4*i,R,G,B,A=rgb[j+3],v=y[i];
  if(!A)continue;
  if(view===9){
   let f=Math.pow(p.subject[i],1.32);
   R=20+Math.min(235,320*f);G=19+216*f*f;B=47+76*Math.sin(f*Math.PI*1.25);A*=.44+.42*unit(f*1.6)
  }else if(view===5){
   let t=p.temp[i],f=unit(Math.abs(t)/80),g=42+v*.48;
   R=g*(1-f)+f*(t>0?253:55);G=g*(1-f)+f*(t>0?133:156);B=g*(1-f)+f*(t>0?49:252)
  }else if(view===6){
   const f=p.sat[i];R=23+230*f;G=23+175*f;B=37+87*f
  }else if(view===7){
   R=G=B=Math.min(255,12+p.edge[i]*2.8)
  }else if(view===8){
   const t=p.smooth[i];R=G=B=t<lo?32:t<(lo+hi)/2?94:t<hi?155:234
  }
  u[j]=R;u[j+1]=G;u[j+2]=B;u[j+3]=A
 }
 ctx2.putImageData(im,0,0);ctx.save();ctx.imageSmoothingEnabled=view!==8;ctx.imageSmoothingQuality='high';
 ctx.drawImage(c,box.x,box.y,box.w,box.h);ctx.restore()
}


function create({a,q,qa,show,threshold,press}){
 const key='study.notes.'+a.id,notes=()=>read(key,{})||{},state=notes();
 const loEl=q('#lkLo'),hiEl=q('#lkHi'),range=q('#lkLevels');
 let l=Number.isFinite(state.lo)?clamp(Math.round(state.lo),1,253):85,h=Number.isFinite(state.hi)?clamp(Math.round(state.hi),l+1,254):170;
 let kind=0,box,fullW,fullH,crop=false,p,z;
 const saved=k=>(Array.isArray(state[k])?state[k]:[]).filter(t=>Array.isArray(t)&&t.length>=2&&t.slice(0,2).every(v=>Number.isFinite(v)&&v>=0&&v<=1)).slice(0,3);
 const legacy={3:saved('pts'),4:saved('layers')};
 function update(base,W,H,rect,lut,pixels){
  fullW=W;fullH=H;box=rect||{x:0,y:0,w:W,h:H};crop=!!rect;
  p=scan(base,W,H,box,lut);return bands(pixels,lut)
 }
 function bands(pixels,lut){
  if(!p)return;
  z=tuneRange(p,l,h,pixels,lut);drawBands();display(kind);return z
 }
 function drawBands(){
  qa('.lkBand>div').forEach((el,k)=>{el.innerHTML=z.colors[k].map(swatch).join('')||'<small>无取样</small>'});
  q('#rfAreaLabel').textContent=(crop?'选区':'全图')+'占比';
  q('.rfAreaNumbers').title=rangeText();
  qa('.rfAreaBar i').forEach((b,i)=>b.style.width=z.counts[i]*100+'%');
  qa('.rfAreaNumbers b').forEach((b,i)=>b.textContent=pct(z.counts[i]));
  syncValues()
 }
 function rangeText(){return '暗部 0–'+(l-1)+' · 中间调 '+l+'–'+(h-1)+' · 亮部 '+h+'–255'}
 function display(next){
  kind=next;
  qa('[data-look]').forEach(b=>press(b,lookKeys[kind]===b.dataset.look));
  const panel=q('#lkInspector'),mini=q('#lkMini');
  panel.hidden=!p||!kind||kind===1||kind===2;
  if(panel.hidden)return;
  q('#lkTitle').textContent=studyNames[kind];
  const hints={
   3:'原有路径标记，按原位置显示。可从顶部导出当前画面。',
   4:'原有前景、主体和远景点位。可从顶部导出当前画面。',
   5:'蓝色偏冷，橙色偏暖。按画面颜色估算。',
   6:'颜色越亮，饱和度越高。',
   7:'亮线表示局部反差较强，无法据此确定焦距。',
   8:'压低纹理，将画面概括为四档明度。',
   9:'亮区的明暗或色彩反差较强。热图不代表观看顺序。'
  };
  q('#lkText').textContent=hints[kind]||'';
  q('#lkStatus').textContent=kind===6?'平均 '+pct(z.s):kind===7?'强边缘约 '+pct(z.edges):'';
  mini.hidden=kind!==5;
  if(kind===5)mini.innerHTML=[['#669eeb','冷',z.cold],['#94999c','中性',Math.max(0,1-z.cold-z.warm)],['#eea359','暖',z.warm]].map(([c,t,v])=>'<span><i style="background:'+c+'"></i>'+t+' '+pct(v)+'</span>').join('')
 }
 function draw(ctx,layout,clip=0){
  if(!legacy[kind]?.length)return;
  drawMarkers(ctx,layout,legacy[kind].map(([x,y])=>[x*fullW,y*fullH]),kind,-1,fullW,fullH,clip)
 }
 qa('[data-look]').forEach(b=>b.onclick=()=>show(lookKeys.indexOf(b.dataset.look)));
 function syncValues(){loEl.value=l-1;hiEl.value=h;loEl.nextElementSibling.textContent=l-1;hiEl.nextElementSibling.textContent=h}
 function apply(){syncValues();store(key,{...notes(),lo:l,hi:h});threshold(l,h)}
 function adjust(ev){
  if(ev?.target===loEl)l=Math.min(h-1,+loEl.value+1);
  else if(ev?.target===hiEl)h=Math.max(l+1,+hiEl.value);
  else{l=85;h=170}
  apply()
 }
 loEl.min=0;loEl.max=252;hiEl.min=2;
 q('#lkAdjust').onclick=ev=>{range.hidden=!range.hidden;ev.currentTarget.setAttribute('aria-expanded',!range.hidden)};
 loEl.oninput=hiEl.oninput=adjust;q('#lkDefault').onclick=()=>adjust();
 const note=q('#lkFree');
 note.value=TY.noteText(a.id);note.oninput=()=>TY.writeNote(a.id,note.value);
 const old=Object.entries(legacy).filter(([,pts])=>pts.length);
 q('#lkPast').hidden=!old.length;
 old.forEach(([id,pts])=>{
  const b=document.createElement('button');b.textContent=studyNames[id]+' ('+pts.length+')';b.onclick=()=>show(+id);q('#lkPast').append(b)
 });
 const lines=()=>old.map(([id,pts])=>studyNames[id]+'　'+pts.map(([x,y],i)=>(+id===3?['起点','过渡','落点']:['前景','主体','远景'])[i]+' ('+(100*x).toFixed(2)+'%, '+(100*y).toFixed(2)+'%)').join(' → '));
 function report(){return p?['偏冷 '+pct(z.cold)+' · 偏暖 '+pct(z.warm)+' · 平均饱和度 '+pct(z.s),...z.colors.map((cs,i)=>['暗部','中间调','亮部'][i]+'  '+cs.join('  ')),...lines()].join('\n'):''}
 q('#lkExport').onclick=()=>{
  const d=Atlas.meta(a),parts=[a.title,[d.creator,d.year,d.group].filter(Boolean).join(' · '),note.value,...lines()];
  const u=URL.createObjectURL(new Blob(['\ufeff',parts.filter(Boolean).join('\r\n\r\n')],{type:'text/plain;charset=utf-8'}));
  startDownload(u,a.title+'-笔记.txt');setTimeout(()=>URL.revokeObjectURL(u),5000)
 };
 return {snapshot:()=>({l,h}),restore:s=>{l=s.l;h=s.h;apply();display(kind)},
  update,display,layer(c){if(p)placeLayer(c.getContext('2d'),p,kind,box,l,h)},draw,bands,report,rangeText,
  get lo(){return l},get hi(){return h},get colors(){return z?.colors||[]},get kind(){return kind},get active(){return !!legacy[kind]?.length},get name(){return studyNames[kind]||''}}
}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-hex]');if(b)copy(b.dataset.hex)});
return {sample,create};
})();

