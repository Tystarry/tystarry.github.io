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
// Normalised readings of selected works. Each is a starting interpretation, not eye tracking.
const examples={
 466:[[.46,.25,.28,.25,.72,.65],[.79,.68,.40,.36,.76,.50],'两只眼睛的红色靠得很近，沿白色面具下缘走到手指，看看哪一抹红把视线送回脸上。','先看手指如何遮住衣领，再让面具、头发与背景分开。右侧白发穿插到深灰底里。','是谁把手伸向衣领？遮掉手，人物的情绪还会一样吗？'],
 55:[[.36,.28,.11,.40,.69,.56],[.27,.49,.40,.36,.80,.25],'从眼睛转到鼻梁高光，弧形发丝把视线带向蓝天。','用脸前的亮发丝、面部与蓝天对照。重叠关系比色彩冷暖更可靠。','只看被吹起的碎发与眯起的眼睛，能读出风从哪里吹来吗？'],
 13667:[[.89,.18,.55,.35,.23,.59],[.21,.69,.55,.83,.74,.58],'从月亮顺着云带的旋涡向左，到柏树的尖顶，再沿暗形落到村庄。','暗柏树截住山脊，村庄的尖塔接上山线。对照远山与屋顶的蓝，观察两者靠什么分开。','挡住安静的村庄再看天空，旋涡的速度感变了吗？'],
 13675:[[.62,.60,.49,.55,.29,.66],[.60,.78,.51,.49,.63,.27],'浅色制服和黑衣红带形成一对，左后的亮衣女孩是更小的一次回声。','找一找伸向观众的手和身后的长矛。留意远处的脸怎样融入门洞。','主角正向前走，后排的人是在看他、回应他，还是准备跟上？'],
 13684:[[.41,.41,.679,.38,.12,.29],[.37,.84,.42,.51,.51,.18],'从马的头部看向右边伸出的灯，再回到画面左边张开的嘴。重复的尖角加剧不安。','地上的肢体、中央的马和室内的灯相互挤压。看轮廓在哪里突然中断。','遮住上方的灯，再看其余人的动作。空间看起来更开阔还是更逼仄？'],
 13689:[[.51,.33,.71,.79,.24,.84],[.51,.83,.51,.53,.23,.30],'最高的细瓶先竖起一条轴线，两侧低矮的器物在底部把视线留住。','中间的小杯遮住瓶底，浅灰器物只比背景亮一点。比较接触阴影和轮廓虚实。','去掉最前面那只小杯，器物之间还像是聚在一起的吗？'],
 13701:[[.61,.31,.60,.61,.47,.73],[.47,.73,.29,.62,.72,.43],'橙色太阳与水面的竖向反光呼应。反光越往下越散，视线在深色小船处停住。','从船的深色剪影到第二艘船，再看雾里的港口。比一比三处最深的暗色。','没有小船，太阳离你还有多远？'],
 13729:[[.48,.39,.40,.53,.62,.54],[.63,.76,.46,.44,.20,.39],'眼神先锁住观众，微张的唇与耳坠的亮点组成小三角。','肩膀挡住颈部，脸颊轮廓向暗底消失。前后关系在很窄的范围内完成。','只露出眼神或嘴唇，回头这一瞬间各自带来什么猜测？'],
 10000:[[.50,.60,.50,.26,.88,.74],[.50,.92,.50,.55,.78,.13],'从中轴入口往上数窗，中央屋顶抬高视线，横向重复的窗格再把它分到两侧。','桥洞把视线送到门厅，雾粉山林退到后面。比较石桥和远处树林的边缘。','人缩成了小点，建筑却占满画幅。这样的登场让酒店像一个怎样的角色？'],
 10568:[[.25,.28,.58,.41,.80,.60],[.22,.38,.56,.64,.78,.47],'先追随跃起的人物，再沿向右的动势望向招牌与高楼。','黑鞋、手臂和屋脊交叠，后方楼群越密，人物身后的天就越重要。','遮掉人物前方的空隙，他还能往哪里跳？'],
 11341:[[.51,.45,.38,.20,.75,.55],[.65,.76,.51,.53,.58,.18],'从中央人物起，比较左上和右侧亮脸的位置，看重复的冷光如何串起群像。','前排斜伸的肢体挡住座椅，后排轮廓嵌进圆形背景。','比较几个人看向的方向，画面暗示他们在等待同一个人吗？'],
 218:[[.45,.35,.235,.30,.76,.52],[.66,.78,.5,.46,.87,.20],'先找眼睛，再沿额头和发卷两侧看明暗交替。','白色衣领、面部、暗底分成三层。头发最暗处与背景相近，边缘的细亮线避免两者粘在一起。','只凭光线的包围感和眼神，能推测画外有什么吗？'],
 13659:[[.45,.20,.34,.46,.68,.62],[.50,.74,.34,.46,.74,.25],'吊灯落向人脸，再落到桌边伸出来的手。顺着手势找到下一位人物。','背对观众的暗形挡在桌前，桌面和脸是第二层，房间的墙面压到最暗处。','顺着几个人的视线看，谁正在和谁分享这顿饭？'],
 13663:[[.58,.34,.20,.29,.52,.75],[.48,.59,.60,.26,.85,.59],'沿大花盘到左侧深色花心，再顺茎回到瓶口。','前后花瓣的交叠和投影把相近的黄色分开。','比较低垂和朝上的花盘，花束里有哪些不同的时刻？'],
 13670:[[.56,.53,.78,.31,.14,.72],[.42,.88,.64,.57,.56,.27],'先跟路的弯折穿过麦田，再抬向黑色飞鸟，落回左下的分岔。','近处路径更宽，麦浪在地平线上挤成窄线，天空压住远处的亮带。','哪条路可以走出画外？试着挡住飞鸟，再看天色。'],
 13676:[[.28,.37,.29,.56,.80,.23],[.25,.77,.30,.42,.52,.22],'两只手环住跪着的人，亮色接到父亲的脸，再与右侧旁观者呼应。','人物背部遮住长袍，后方只露出的脸折进室内阴影。','比较拥抱者与旁观者的手，谁的情绪最容易读到？']
};
const studyNames=['彩色','黑白灰归纳','强调色分布','视觉引导','空间关系','冷暖分布','饱和度','边缘虚实','构图概括'];
const lookKeys=['','','','eye','space','temperature','saturation','edge','shape'];
const marks=['#FFAA70','#67DECD','#99B7FF'];
const unit=v=>Math.max(0,Math.min(1,v));
function scan(base,W,H,rect,lut){
 const {x,y,w:rw,h:rh}=rect,ratio=Math.min(1,224/Math.max(rw,rh)),w=Math.max(1,Math.round(rw*ratio)),h=Math.max(1,Math.round(rh*ratio)),N=w*h;
 const rgb=new Uint8ClampedArray(4*N),Y=new Float32Array(N),sat=new Float32Array(N),temp=new Float32Array(N),edge=new Float32Array(N),value=new Float32Array(N),density=new Float32Array(N);
 // Sample a compact colour field. A small box filter avoids aliasing thin strokes.
 let mid=0,sw=0;
 for(let v=0,k=0;v<h;v++)for(let u=0;u<w;u++,k++){
  let r=0,g=0,b=0,a=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   let p=4*((y+Math.floor((v+.25+.5*j)*rh/h))*W+x+Math.floor((u+.25+.5*i)*rw/w)),alpha=base[p+3];a+=alpha;
   r+=lut[base[p]]*alpha;g+=lut[base[p+1]]*alpha;b+=lut[base[p+2]]*alpha
  }
  if(!a)continue;
  r/=a;g/=a;b/=a;
  let j=k*4;rgb[j]=r;rgb[j+1]=g;rgb[j+2]=b;rgb[j+3]=a/4;
  mid+=Y[k]=.2126*r+.7152*g+.0722*b;sw++;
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
  density[k]=Math.min(160,.56*edge[k]+diff*.65);
  rough[k]=.7*diff+.7*broad+c*.75+Math.min(92,edge[k])*.26+Math.min(1,c*.05)*sat[k]*17
 }
 const fine=average(rough,r),broad=average(rough,2*r),busy=average(density,r*2),smooth=average(Y,Math.max(2,r)),subject=new Float32Array(N);
 let peak=0;
 for(let k=0;k<N;k++){
  const u=(k%w+.5)/w,v=(Math.floor(k/w)+.5)/h,d=Math.hypot(u-.5,v-.45);
  const inward=unit(12*Math.min(u,v,1-u,1-v));
  const weight=(.32+.68*inward)*(.7+.30*Math.exp(-d*d*6));
  value[k]=(.68*fine[k]+.32*broad[k])*weight;
  if(rgb[4*k+3]<48)value[k]=0;
  peak=Math.max(peak,value[k])
 }
 for(let k=0;k<N;k++)subject[k]=value[k]/Math.max(1,peak);
 function pick(score,except=[],radius=.205){
  let best=-1,top=-Infinity;
  for(let k=0;k<N;k++){
   if(rgb[4*k+3]<65)continue;
   const u=(k%w+.5)/w,v=(Math.floor(k/w)+.5)/h;
   if(Math.min(u,1-u,v,1-v)<.055)continue;
   let d=1;
   for(const p of except)d=Math.min(d,Math.hypot(u-p[0],v-p[1]));
   if(d<radius)continue;
   const val=score(k,u,v)*(.65+.35*unit((d-radius)*6));
   if(val>top){best=k;top=val}
  }
  return best<0?null:[(best%w+.5)/w,(Math.floor(best/w)+.5)/h]
 }
 const pts=[];
 if(peak>=3){
  for(let j=0;j<3;j++){let p=pick(k=>subject[k],pts,j===1?.22:.19);if(!p||subject[iy(Math.floor(p[0]*w),Math.floor(p[1]*h))]<.15)break;pts.push(p)}
 }
 const main=pts[0]||[.5,.5],avg=mid/Math.max(1,sw);
 // Contrast, silhouette overlap candidates and loss of local detail suggest starting landmarks only.
 const near=pick((k,u,v)=>.46*unit(busy[k]/36)+.25*unit((avg-Y[k]+26)/115)+.19*v+.1*Math.abs(2*u-1),[main],.245);
 const far=pick((k,u,v)=>.40/(1+busy[k]/10)+.23/(1+Math.abs(Y[k]-wide[k])/29)+.15*(1-v)+.14*unit(Y[k]/120)+.08*(1-sat[k]),[main,near||main],.27);
 return {rgb,y:Y,sat,temp,edge,w,h,N,subject,busy,smooth,peak,pts,layers:peak>2&&near&&far?[near,main,far]:[],iy}
}


function at(p,xy){return p.iy(Math.floor(p.w*xy[0]),Math.floor(p.h*xy[1]))}
function partitions(p,anchors){
 // Approximate geodesic distance to three editable colour seeds. The mask follows strong edges.
 const {w,h,N,y,temp,busy,sat,rgb}=p,A=new Float32Array(N),B=new Float32Array(N);
 function cost(i,j){
  let lum=Math.abs(y[i]-y[j]),chrom=Math.abs(temp[i]-temp[j])*.46+Math.abs(sat[i]-sat[j])*22;
  return .57+Math.min(48,(lum+chrom)*.136)+Math.min(22,Math.abs(busy[i]-busy[j])*.43)+(rgb[j*4+3]<48?90:0)
 }
 for(let i=0;i<N;i++){if(i%w)A[i]=cost(i,i-1);if(i>=w)B[i]=cost(i,i-w)}
 const planes=anchors.map(point=>{
  let d=new Float32Array(N);d.fill(100000);
  const k=at(p,point);
  d[k]=0;
  for(let t=0;t<3;t++){
   for(let i=0;i<N;i++){
    if(i%w)d[i]=Math.min(d[i],d[i-1]+A[i]);
    if(i>=w)d[i]=Math.min(d[i],d[i-w]+B[i])
   }
   for(let i=N-1;i>=0;i--){
    if((i+1)%w)d[i]=Math.min(d[i],d[i+1]+A[i+1]);
    if(i<N-w)d[i]=Math.min(d[i],d[i+w]+B[i+w])
   }
  }
  for(let i=0;i<N;i++){
   d[i]=.55*d[i]+.80*Math.abs(y[k]-y[i])+.35*Math.abs(temp[k]-temp[i])+26*Math.abs(sat[k]-sat[i])+.84*Math.abs(busy[k]-busy[i])
  }
  return d
 });
 const owner=new Uint8Array(N),tints=new Uint8ClampedArray(4*N);
 const colors=[[255,159,96],[82,211,183],[127,161,255]],counts=[0,0,0];
 for(let i=0;i<N;i++){
  const c=planes[0][i],m=planes[1][i],f=planes[2][i],small=Math.min(c,m,f);
  const k=c===small?0:m===small?1:2;owner[i]=k;counts[k]++;
  const l=4*i;for(let j=0;j<3;j++)tints[l+j]=colors[k][j];
  let close=Math.max(0,1-((c+m+f)-small*2-Math.max(c,m,f))/18);
  tints[l+3]=(90-24*close)*p.rgb[l+3]/255
 }
 for(let i=0;i<N;i++){
  if(i%w&&owner[i]!==owner[i-1]||i>=w&&owner[i]!==owner[i-w])tints[4*i+3]=Math.min(p.rgb[4*i+3],180)
 }
 return {owner,tints,counts}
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
function placeLayer(ctx,p,view,box,anchors,focused,mask,lo,hi,heatOn,overlay){
 if(view<3||view===3&&!heatOn)return;
 const {w,h,N,rgb,y}=p;
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx2=c.getContext('2d'),im=ctx2.createImageData(w,h),u=im.data;
 if(view===4&&anchors.length!==3)return;
 const space=view===4?mask():null;
 for(let i=0;i<N;i++){
  let j=4*i,R,G,B,A=rgb[j+3],v=y[i];
  if(!A)continue;
  if(view===3){
   let f=Math.pow(p.subject[i],1.32);
   R=20+Math.min(235,320*f);G=19+216*f*f;B=47+76*Math.sin(f*Math.PI*1.25);A*=.44+.42*unit(f*1.6)
  }else if(view===4){
   R=space.tints[j];G=space.tints[j+1];B=space.tints[j+2];A=space.tints[j+3]*overlay;
   if(focused>=0&&space.owner[i]!==focused){R=G=B=v*.36;A=rgb[j+3]*.68*overlay}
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


function create({a,q,qa,repaint,show,threshold,press}){
 const d=Atlas.meta(a),key='study.notes.'+a.id,state=read(key,{})||{},guide=a.custom?null:examples[a.id],hints=[d.study,d.note].filter(Boolean);
 const panel=q('#lkInspector'),stops=q('#lkStops'),title=q('#lkTitle'),status=q('#lkStatus'),info=q('#lkText'),hint=q('#lkHint'),mini=q('#lkMini'),reset=q('#lkUndo'),heat=q('#lkHeat'),fade=q('#lkFade'),range=q('#lkLevels');
 const loEl=q('#lkLo'),hiEl=q('#lkHi'),learn=q('#lkLearn'),notebook=q('#lkNotebook'),note=q('#lkNote');
 let l=Number.isFinite(state.lo)?clamp(Math.round(state.lo),1,253):85,h=Number.isFinite(state.hi)?clamp(Math.round(state.hi),l+1,254):170;
 let kind=0,box,fullW,fullH,crop=false,p,z,field=null,heatOn=false,opacity=1,which=-1,manual={},points={},drag=null,focus=-1;
 const current=()=>kind===3?'pts':'layers',isMap=()=>kind===3||kind===4;
 const arr=()=>points[current()]||[],save=()=>store(key,state);
 const legal=pt=>Array.isArray(pt)&&pt.length>=2&&Number.isFinite(pt[0])&&Number.isFinite(pt[1])&&pt[0]>=0&&pt[1]>=0&&pt[0]<=1&&pt[1]<=1;
 function defaults(id){
  if(guide&&!crop){
   const e=guide[id==='pts'?0:1];return [[e[0],e[1]],[e[2],e[3]],[e[4],e[5]]]
  }
  return p[id].map(pt=>[...pt])
 }
 function populate(){
  for(const id of ['pts','layers']){
   const set=!crop&&Array.isArray(state[id])?state[id].filter(legal).slice(0,3):[];
   manual[id]=set.length>0;
   const initial=defaults(id);points[id]=set.length?[...set.map(t=>t.slice(0,2)),...initial.slice(set.length)]:initial
  }
  field=null;focus=which=-1
 }
 function update(base,W,H,rect,lut,pixels){
  const prev=p?JSON.stringify(box):'',before=crop;
  fullW=W;fullH=H;box=rect||{x:0,y:0,w:W,h:H};crop=!!rect;
  p=scan(base,W,H,box,lut);z=tuneRange(p,l,h,pixels,lut);
  if(prev!==JSON.stringify(box)||before!==crop)populate();
  else for(const id of ['pts','layers'])if(!manual[id])points[id]=defaults(id);
  field=null;drawBands();display(kind);
  return z
 }
 function bands(pixels,lut){if(!p)return;z=tuneRange(p,l,h,pixels,lut);drawBands();display(kind);return z}
 function drawBands(){
  qa('.lkBand>div').forEach((el,k)=>{el.innerHTML=z.colors[k].map(swatch).join('')||'<small>无取样</small>'});
  q('#rfAreaLabel').textContent=(crop?'选区':'全图')+' · 点色块复制';
  q('.rfAreaNumbers').title=rangeText();
  qa('.rfAreaBar i').forEach((b,i)=>b.style.width=z.counts[i]*100+'%');
  qa('.rfAreaNumbers b').forEach((b,i)=>b.textContent=pct(z.counts[i]));
  syncValues()
 }
 function rangeText(){return '暗部 0–'+(l-1)+' · 中间调 '+l+'–'+(h-1)+' · 亮部 '+h+'–255'}
 function drawValues(){
  const labels=kind===3?['起点','过渡','落点']:['前景','主体','远景'],seq=arr(),id=current();
  const hand=manual[id],preset=!!guide&&!crop&&!hand;
  status.textContent=hand?(crop?'选区调整':'手动调整'):preset?'作品示例':!seq.length?'待标记':'画面推测';
  reset.hidden=!hand;heat.hidden=kind!==3;fade.hidden=kind!==4||seq.length!==3;
  info.textContent=preset?guide[kind===3?2:3]:!seq.length?'这幅图的层次比较接近。点选序号，再到画面上指定位置。':kind===3?
    '根据明暗反差、边缘和局部色彩差异估计。沿箭头检查顺序是否符合你的第一眼。':
    '根据清晰度与反差给出起点，按轮廓和颜色近似分层。请结合遮挡修正，色块不代表真实深度。';
  if(hand)info.textContent=kind===3?'观察视线在哪一点转弯，是动作、对比还是重复的颜色在引导？':'前景、主体和远景由你指定。比较明度和边缘，点击色块对应的标签单看一层。';
  if(seq.length<3)info.textContent='画面线索较少。先选要放置的点，再点击画面。';
  const ruler=kind===3?['起点','过渡','落点']:['前景','主体','远景'];
  if(stops.childElementCount!==3||stops.dataset.kind!==String(kind)){
   stops.dataset.kind=kind;stops.replaceChildren();
   ruler.forEach((text,i)=>{
    const b=document.createElement('button');b.type='button';b.className='lkStop';
    b.innerHTML='<span>'+(i+1)+'</span><b>'+text+'</b><small></small>';
    b.style.setProperty('--dot',kind===3?marks[0]:marks[i]);b.title='点选后在图中定位，或用方向键微调';
    b.onclick=()=>{
     if(which===i){which=focus=-1}else{which=i;focus=kind===4?i:-1}
     drawValues();repaint(kind===4?'c':'p')
    };
    b.onkeydown=ev=>{
     if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key)||!arr()[i])return;
     ev.preventDefault();ev.stopPropagation();let t=ev.shiftKey?.03:.005;
     const [u,v]=arr()[i];
     set(i,[unit(u+(ev.key==='ArrowLeft'?-t:ev.key==='ArrowRight'?t:0)),unit(v+(ev.key==='ArrowUp'?-t:ev.key==='ArrowDown'?t:0))]);commit();drawValues();repaint('c')
    };
    stops.append(b)
   })
  }
  [...stops.children].forEach((b,i)=>{
   const xy=seq[i],k=xy?at(p,xy):0;
   b.disabled=!xy&&seq.length<i;
   press(b,which===i);
   b.querySelector('small').textContent=xy?(kind===3?(p.busy[k]>29?'强反差':p.sat[k]>.48?'鲜明色':p.y[k]>184?'高明度':p.busy[k]<11?'留白':'轮廓'):'明度 '+Math.round(p.y[k]/2.55)+'%'):'点选';
   b.setAttribute('aria-label',labels[i]+(xy?'，横向 '+Math.round(xy[0]*100)+'%，纵向 '+Math.round(xy[1]*100)+'%':'，待标记'))
  });
  hint.textContent=which>=0?'点图放置 · 再点标签取消':crop?'选区调整不保存':'拖动圆点可调整';
  heat.textContent=heatOn?'隐藏重心热图':'显示重心热图';press(heat,heatOn)
 }
 function display(next){
  if(kind!==next){which=focus=-1;drag=null}
  kind=next;
  qa('[data-look]').forEach(b=>press(b,lookKeys[kind]===b.dataset.look));
  panel.hidden=!kind||!p;
  if(!p||!kind)return;
  panel.dataset.mode=lookKeys[kind]||String(kind);
  stops.hidden=q('#lkMapControls').hidden=!isMap();mini.hidden=true;
  q('.rfAccentRow').hidden=kind!==2||q('[data-preview="2"]').disabled;
  title.textContent=studyNames[kind];status.textContent='';reset.hidden=true;
  if(isMap()){drawValues();return}
  let legend=[];
  if(kind===1){status.textContent='暗 · 灰 · 亮';info.textContent=rangeText()+'。可以在下方调节阈值。'}
  else if(kind===2){info.textContent='只保留强调色附近的色相。对照低饱和的背景，看它占多大面积。'}
  else if(kind===5){
   legend=[['#479BFA','偏冷',z.cold],['#8C8C91','中性',Math.max(0,1-z.cold-z.warm)],['#FA984C','偏暖',z.warm]];
   info.textContent='蓝和橙标出相对冷暖，灰表示接近中性。这里只比较画面用色。'
  }else if(kind===6){
   status.textContent='平均 '+pct(z.s);info.textContent='越亮越饱和。小面积的亮区容易跳出来，留意它们会不会抢走主体。';
   legend=[['#221D2E','低',0],['#926E54','中',.5],['#FEC67D','高',1]]
  }else if(kind===7){status.textContent='强边缘约 '+pct(z.edges);info.textContent='亮线表示局部反差强。对照轮廓与相邻空白，看看哪些地方适合留硬边。'}
  else if(kind===8){info.textContent='压低细节并合并为四档明度，观察大形、负形与留白是否相互呼应。'}
  if(legend.length){
   mini.hidden=false;mini.innerHTML=legend.map(([c,t,v])=>'<span><i style="background:'+c+'"></i>'+t+(kind===5?' '+pct(v):'')+'</span>').join('')
  }
 }
 const local=xy=>[unit((xy.x+.5-box.x)/box.w),unit((xy.y+.5-box.y)/box.h)];
 const physical=()=>arr().map(([u,v])=>[box.x+u*box.w,box.y+v*box.h]);
 const inside=xy=>xy&&xy.x>=box.x&&xy.y>=box.y&&xy.x<box.x+box.w&&xy.y<box.y+box.h;
 function set(i,uv){if(i<0||i>arr().length||i>2)return;arr()[i]=uv;manual[current()]=true;field=null}
 function commit(){if(!crop){state[current()]=arr().map(t=>t.slice());save()}}
 function hit(xy,layout){
  if(!isMap()||!p||xy.original||!inside(xy))return -1;
  let found=-1,best=25*layout.s/layout.scale;
  physical().forEach(([x,y],i)=>{let d=Math.hypot(x-xy.x-.5,y-xy.y-.5);if(d<best){found=i;best=d}});
  return found>=0?found:which
 }
 function start(i,pt){
  drag={i,prior:arr().map(pt=>pt.slice()),manual:manual[current()]};
  if(which===i||!arr()[i])set(i,local(pt));
  which=i;focus=-1;drawValues();repaint('p')
 }
 function move(pt){
  if(!drag||!pt)return;
  set(drag.i,local(pt));repaint('p')
 }
 function end(pt,cancel=false){
  if(!drag)return;
  if(cancel){points[current()]=drag.prior;manual[current()]=drag.manual;field=null}
  else{set(drag.i,local(pt));commit()}
  drag=null;which=focus=-1;display(kind);repaint('c')
 }
 function layer(c){
  if(!kind||!p)return;
  placeLayer(c.getContext('2d'),p,kind,box,arr(),focus,()=>field??=partitions(p,arr()),l,h,heatOn,opacity)
 }
 function draw(ctx,layout,clip=0,exporting=false){
  if(isMap()&&p)drawMarkers(ctx,layout,physical(),kind,exporting?-1:which,fullW,fullH,clip)
 }
 qa('[data-look]').forEach(b=>b.onclick=()=>show(lookKeys.indexOf(b.dataset.look)));
 reset.onclick=()=>{if(!p||!isMap())return;const id=current();manual[id]=false;points[id]=defaults(id);field=null;which=focus=-1;
  if(!crop){delete state[id];save()}display(kind);repaint('c')};
 heat.onclick=()=>{heatOn=!heatOn;drawValues();repaint('c')};
 fade.querySelector('input').oninput=ev=>{opacity=+ev.target.value/100;repaint('c')};
 function syncValues(){loEl.value=l-1;hiEl.value=h;loEl.nextElementSibling.textContent=l-1;hiEl.nextElementSibling.textContent=h}
 loEl.min=0;loEl.max=252;hiEl.min=2;
 function adjust(ev){
  if(ev?.target===loEl){l=Math.min(h-1,+loEl.value+1)}else if(ev?.target===hiEl)h=Math.max(l+1,+hiEl.value);else{l=85;h=170}
  state.lo=l;state.hi=h;syncValues();threshold(l,h);save()
 }
 const flip=(b,el)=>{el.hidden=!el.hidden;b.setAttribute('aria-expanded',String(!el.hidden));press(b,!el.hidden)};
 q('#lkAdjust').onclick=()=>flip(q('#lkAdjust'),range);
 loEl.oninput=hiEl.oninput=adjust;q('#lkDefault').onclick=()=>adjust();
 note.onclick=()=>{flip(note,notebook);if(!notebook.hidden)notebook.scrollIntoView({block:'nearest'})};
 const message=guide?.[4]||hints[0]||'先遮住一处边角，看看故事最重要的线索还在不在。';
 learn.textContent=message;
 const roles=qa('[data-lkrole]');
 function role(i){
  roles.forEach((b,n)=>press(b,n===i));
  q('#lkRoleTip').textContent=Atlas.prompts[i]||'';q('#lkRoleTip').hidden=i<0
 }
 roles.forEach((b,i)=>b.onclick=()=>{state.role=state.role===Atlas.roles[i]?'':Atlas.roles[i];save();role(Atlas.roles.indexOf(state.role))});
 role(Atlas.roles.indexOf(state.role));
 qa('[data-lknote]').forEach(t=>{const name=t.dataset.lknote;t.value=typeof state[name]==='string'?state[name]:'';
  t.oninput=()=>{state[name]=t.value;save()};if(name==='story'&&guide)t.placeholder=guide[4]});
 function report(){
  if(!p)return'';
  const line=(k,labels)=>{const pts=points[k]||[];if(!pts.length)return'';
   return (manual[k]?'手动标记':!crop&&guide?'示例':'推测')+'　'+pts.map(([x,y],i)=>labels[i]+' ('+Math.round((box.x+x*box.w)/fullW*100)+'%, '+Math.round((box.y+y*box.h)/fullH*100)+'%)').join(' → ')};
  return ['偏冷 '+pct(z.cold)+' · 偏暖 '+pct(z.warm)+' · 平均饱和度 '+pct(z.s),
   ...z.colors.map((cs,i)=>['暗部','中间调','亮部'][i]+'  '+(cs.join('  ')||'无取样')),
   line('pts',['起点','过渡','落点']),line('layers',['前景','主体','远景']),!crop&&guide?guide[2]+'\n'+guide[3]:''].filter(Boolean).join('\n')
 }
 q('#lkExport').onclick=()=>{
  const lines=[a.title, [d.creator,d.year,d.group].filter(Boolean).join(' · '), '观察提示　'+message,rangeText(),report(),state.role?state.role+'　'+Atlas.prompts[Atlas.roles.indexOf(state.role)]:'',...['story','eye','space'].map((k,i)=>state[k]?['故事感','视觉引导','空间关系'][i]+'\n'+state[k]:'')];
  const anchor=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff',lines.filter(Boolean).join('\r\n\r\n')],{type:'text/plain;charset=utf-8'}));
  anchor.href=url;anchor.download=(a.title+'-观察笔记.txt').replace(/[\\/:*?"<>|]/g,'_');anchor.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
 };
 return {update,display,layer,draw,hit,start,move,end,bands,report,rangeText,get lo(){return l},get hi(){return h},get colors(){return z?.colors||[]},get kind(){return kind},get active(){return isMap()},get name(){return studyNames[kind]||''}}
}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-hex]');if(b)copy(b.dataset.hex)});
return {sample,create};
})();

