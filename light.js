/* Sphere on a matte receiver, direct environment visibility and approximate indirect light.
   Angular arrays are scene linear after log unpacking, independent of the display panorama. */
const ATYLab=(()=>{
 const maps=new Map(),pending=new Map(),tau=2*Math.PI;
 // box.fbx / pSphere1 has radius 1. Use its smooth analytic surface for both materials.
 const model={radius:1,plane:6.991884793656563,roughness:.5,base:.72};
 const mirrorMaterial=Object.freeze({metalness:1,roughness:0,base:1});
 const tilt=34*tau/360,si=Math.sin(tilt),co=Math.cos(tilt);
 // Both balls use R=2(N.V)N-V in exactly the same camera basis.
 const reflectU=(x,nz,f)=>2.5+Math.atan2(2*f*x,co-2*f*nz)/tau;
 const reflectV=(ny,f)=>.5-Math.asin(Math.min(1,Math.max(-1,2*f*ny-si)))/Math.PI;
 const exposure=(m,ev,lock)=>2**ev*(lock?1:m.intensity);
 const turns=angle=>(((angle/360)%1)+1)%1;
 const decode=Float32Array.from({length:256},(_,v)=>(Math.pow(253,v/255)-1)*.25);
 const install=data=>{
  const id=String(data.id),bin=atob(data.light);

  if(bin.length!==3*(512*256+2*192*96))throw Error('光照数据长度错误');
  data.light=Float32Array.from(bin,c=>decode[c.charCodeAt(0)]);
  maps.set(id,data);if(maps.size>6)maps.delete(maps.keys().next().value);
  pending.get(id)?.resolve(data);pending.delete(id)
 };
 function load(id){
  id=String(id);
  if(maps.has(id))return Promise.resolve(maps.get(id));
  if(pending.has(id))return pending.get(id).promise;
  let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});pending.set(id,{resolve,reject,promise});
  if(window.ATY_LIGHTS?.[id]){install({...window.ATY_LIGHTS[id]});return promise}
  const tag=document.createElement('script');tag.src='/baked/'+id+'.js';
  tag.onerror=()=>{pending.delete(id);reject(Error('该素材没有可用的试光数据'));tag.remove()};tag.onload=()=>{
   tag.remove();
   if(pending.get(id)?.promise===promise){pending.delete(id);reject(Error('试光数据无法读取'))}
  };document.head.append(tag);
  return promise
 }
 // Boards and history store a library ID and rotation only. The decoded light
 // arrays belong to this cache and never go into localStorage.
 function available(a){
  return a?.type==='hdri'&&!isDeleted(a)&&(!a.custom||a.hasLight)
 }
 function environments(){
  return [...state.imports,...CATALOG].filter(a=>a.type==='hdri').map(a=>item(a.id)).filter(available).sort((a,b)=>rank(a)-rank(b))
 }
 function environment(id){
  const a=item(id);
  if(!available(a))return Promise.reject(Error('该环境光不可用，请重新选择'));
  return load(a.id)
 }
 const transfer=Uint8ClampedArray.from({length:8192},(_,i)=>255*(i/8191<=.0031308?12.92*i/8191:1.055*(i/8191)**(1/2.4)-.055));
 function display(dst,out,buf){
  const Y=.2126*buf[0]+.7152*buf[1]+.0722*buf[2],scale=8191/(.77+Y*.83);
  dst[out]=transfer[Math.min(8191,Math.round(buf[0]*scale))];
  dst[out+1]=transfer[Math.min(8191,Math.round(buf[1]*scale))];
  dst[out+2]=transfer[Math.min(8191,Math.round(buf[2]*scale))];
 }
 function raster(canvas){
  const ctx=canvas.getContext('2d',{alpha:false}),lut=Array.from({length:7},()=>null);
  let W=0,H=0,data;
  function init(w,h,reference=false){
   W=canvas.width=w;H=canvas.height=h;data=ctx.createImageData(w,h);
   const n=W*H,rad=(reference?Math.min(H*.232,W*.205):Math.min(W*.275,H*(W/H<1.25?.198:.232)))*model.radius,cy=.435*H-.5;
   for(let i=0;i<lut.length;i++)lut[i]=new Float32Array(n);
   const [u,v,us,vs,k,g,a]=lut;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=j*w+i,x=(i+.5-w/2)/rad,y=(cy-j)/rad,d=x*x+y*y;
    if(d<=1){
     const f=Math.sqrt(1-d),ny=co*y+si*f,nz=-si*y+co*f;
     u[p]=192*(2.5+Math.atan2(x,-nz)/tau)-.5;
     v[p]=Math.min(94.999,Math.max(0,96*(.5-Math.asin(ny)/Math.PI)-.5));
     us[p]=192*reflectU(x,nz,f)-.5;
     vs[p]=Math.min(94.999,Math.max(0,96*reflectV(ny,f)-.5));
     k[p]=.04+(.75-.04)*Math.pow(1-f,5);
     g[p]=model.base*(1-k[p])*(1-.74*Math.pow(Math.max(0,-ny),2.7));
     a[p]=1;
    }else{
     const z=-(y+co)/si,r=Math.hypot(x,z);
     u[p]=512*(2.5+Math.atan2(-x,z)/tau);
     v[p]=Math.min(254.999,255*(r/5)**(2/3));
     g[p]=model.base;
     a[p]=Math.min(1,Math.max(0,(r-5)/5));
     k[p]=-1
    }
   }
  }
  function draw(m,angle,ev,lock,fast,linear=null){
   const h=linear?.h||Math.max(2,Math.round(Math.min(fast?252:660,canvas.clientHeight*(fast?.65:1.4))));
   const w=linear?.w||Math.min(1400,Math.max(2,Math.round(h*canvas.clientWidth/Math.max(canvas.clientHeight,1))));
   if(h!==H||w!==W)init(w,h,!!linear);
   const src=m.light,srcRGB=m.rgb.map(c=>c/m.intensity),gain=exposure(m,ev,lock);
   const dst=data.data,rot=turns(angle),[u,v,us,vs,k,g,a]=lut;
   const plane=512*256*3,spec=plane+192*96*3,buf=[0,0,0];
   for(let p=0;p<W*H;p++){
    const ball=k[p]>=0,L=ball?192:512,f=u[p]-rot*L,ix=f|0,dx=f-ix,iy=v[p]|0,dy=v[p]-iy;
    const b=(ball?plane:0)+3*(iy*L+ix%L),c=(ix%L===L-1?b-(L-1)*3:b+3),step=L*3;
    const sf=us[p]-rot*192,jx=sf|0,sx=sf-jx,jy=vs[p]|0,sy=vs[p]-jy;
    const b2=spec+3*(jy*192+jx%192),c2=(jx%192===191?b2-573:b2+3);
    for(let t=0;t<3;t++){
     const m1=b+t,m2=c+t;
     let val=((1-dx)*src[m1]+dx*src[m2])*(1-dy)+dy*((1-dx)*src[m1+step]+dx*src[m2+step]);
     if(ball){
      const s1=b2+t,s2=c2+t;
      const gloss=((1-sx)*src[s1]+sx*src[s2])*(1-sy)+sy*((1-sx)*src[s1+576]+sx*src[s2+576]);
      val=g[p]*val+k[p]*gloss;
     }else val=g[p]*(val*(1-a[p])+a[p]*srcRGB[t]);
     buf[t]=Math.max(0,val*gain)
    }
    if(linear){linear.pixels[p*3]=buf[0];linear.pixels[p*3+1]=buf[1];linear.pixels[p*3+2]=buf[2]}
    else{display(dst,p*4,buf);dst[p*4+3]=255}
   }
   if(!linear)ctx.putImageData(data,0,0);
  }
  return {draw}
 }
 let angle=0,ev=0,lock=true;
 const configure=(r,b,l)=>{angle=r;ev=b;lock=l};
 // Decode the full 360° radiance texture once per environment. An older
 // imported file may only have its original tone-mapped panorama available.
 async function mirrorTexture(m,asset){
  if(m.texture)return m.texture;
  const image=new Image(),hdr=m.mirror;
  image.src=hdr?'data:image/webp;base64,'+hdr.map:await canvasURL(asset);
  await image.decode();
  const c=document.createElement('canvas'),w=c.width=image.naturalWidth,h=c.height=image.naturalHeight;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,w,h).data;
  c.width=c.height=1;
  const linear=Float32Array.from({length:256},(_,i)=>{
   if(hdr)return (2**(hdr.stops*i/255)-1)/(64*m.intensity);
   const a=i/255,b=a<.04045?a/12.92:((a+.055)/1.055)**2.4;
   return b/Math.max(.002,1-b)/m.intensity
  });
  return m.texture={pixels,w,h,linear,rough:0}
 }
 // Legacy imports do not have a GGX atlas. Build a linear-light pyramid
 // from the available panorama, leaving the mirror lookup unchanged.
 function legacyLevels(texture){
  const levels=[texture];
  let prev=texture;
  for(const rough of [.09,.15,.22,.32,.46,.65,.83,1]){
   const w=Math.max(2,prev.w>>1),h=Math.max(1,prev.h>>1);
   const pixels=new Float32Array(w*h*4);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=4*(i+j*w),q=4*(2*i+2*j*prev.w),r=q+4*prev.w;
    for(let k=0;k<3;k++){
     const s=prev.pixels,t=prev.linear;
     pixels[p+k]=t?(t[s[q+k]]+t[s[q+4+k]]+t[s[r+k]]+t[s[r+4+k]])*.25:
       (s[q+k]+s[q+4+k]+s[r+k]+s[r+4+k])*.25
    }
   }
   levels.push(prev={pixels,w,h,rough});
   if(h<=1)break
  }
  return levels
 }
 async function glossLevels(m){
  if(m.levels)return m.levels;
  const atlas=m.mirror?.gloss;
  if(!atlas)return m.levels=legacyLevels(m.texture);
  const image=new Image();
  image.src='data:image/webp;base64,'+atlas.map;
  await image.decode();
  const c=document.createElement('canvas');
  c.width=image.naturalWidth;c.height=image.naturalHeight;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  const levels=[m.texture];
  for(const [rough,x,y,w,stops] of atlas.layout){
   const pixels=ctx.getImageData(x,y,w,w/2).data;
   const linear=Float32Array.from({length:256},(_,i)=>(2**(stops*i/255)-1)/(64*m.intensity));
   levels.push({pixels,w,h:w/2,linear,rough})
  }
  c.width=c.height=1;
  return m.levels=levels
 }
 function sampleLevel(tex,u,v,weight,buf){
  const {pixels:src,w,h,linear}=tex,x=u*w-.5,y=Math.max(0,Math.min(h-1,v*h-.5));
  const ix=x|0,iy=y|0,dx=x-ix,dy=y-iy;
  const left=ix%w,a=4*(iy*w+left),b=left===w-1?a-4*(w-1):a+4,row=iy===h-1?0:4*w;
  for(let t=0;t<3;t++){
   const i=a+t,j=b+t;
   const p=src[i],q=src[j],r=src[i+row],s=src[j+row];
   buf[t]+=weight*(linear?((1-dy)*((1-dx)*linear[p]+dx*linear[q])+dy*((1-dx)*linear[r]+dx*linear[s])):
     ((1-dy)*((1-dx)*p+dx*q)+dy*((1-dx)*r+dx*s)))
  }
 }
 // The small probe always uses the sharp, unfiltered environment. Only
 // the enlarged sphere interpolates its GGX levels before the display curve.
 function mirrorRaster(canvas,adjustable=false){
  const ctx=canvas.getContext('2d'),mat=mirrorMaterial;
  let size=0,frame,u,v,normalU,normalV,fresnel;
  function geometry(n){
   size=canvas.width=canvas.height=n;
   frame=ctx.createImageData(n,n);u=new Float32Array(n*n);v=new Float32Array(n*n);
   if(adjustable){
    normalU=new Float32Array(n*n);normalV=new Float32Array(n*n);fresnel=new Float32Array(n*n)
   }
   const r=(n-1)*.5*model.radius;
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const p=j*n+i,x=(i+.5-n/2)/r,y=(n/2-j-.5)/r,d=x*x+y*y;
    if(d>1+1/r)continue;
    const f=Math.sqrt(Math.max(0,1-d)),ny=co*y+si*f,nz=-si*y+co*f;
    u[p]=reflectU(x,nz,f);v[p]=reflectV(ny,f);
    if(adjustable){
     normalU[p]=2.5+Math.atan2(x,-nz)/tau;
     normalV[p]=.5-Math.asin(Math.min(1,Math.max(-1,ny)))/Math.PI;
     fresnel[p]=(1-f)**5
    }
    frame.data[4*p+3]=255*Math.min(1,Math.max(0,(1-Math.sqrt(d))*r+.5))
   }
  }
  return (m,angle,ev,lock,fast,rough=mat.roughness,metal=mat.metalness)=>{
   if(!m?.texture||!canvas.clientWidth)return;
   const n=Math.max(32,Math.min(fast?340:840,Math.round(canvas.clientWidth*(fast?1.25:2))));
   if(n!==size)geometry(n);
   const rot=turns(angle),dst=frame.data;
   const gain=exposure(m,ev,lock),buf=[0,0,0];
   // For the atlas's roughness-1 kernel, D is constant. Sampling that
   // cosine-weighted level along N gives diffuse irradiance divided by pi.
   const diffuse=adjustable&&metal<1&&m.levels?.at(-1);
   const grazing=Math.max(0,.96-rough);
   let lo=m.texture,hi=null,factor=0;
   if(rough>0&&m.levels){
    for(const level of m.levels){
     if(rough>=level.rough){lo=level;continue}
     hi=level;
     factor=(rough**2-lo.rough**2)/(hi.rough**2-lo.rough**2);
     break
    }
   }
   for(let p=0;p<n*n;p++){
    if(!dst[4*p+3])continue;
    buf[0]=buf[1]=buf[2]=0;
    let specular=mat.base;
    if(diffuse){
     const dielectric=.04+grazing*fresnel[p];
     specular=mat.base*metal+(1-metal)*dielectric;
     sampleLevel(diffuse,normalU[p]-rot,normalV[p],gain*(1-metal)*(1-dielectric)*model.base,buf)
    }
    sampleLevel(lo,u[p]-rot,v[p],gain*specular*(1-factor),buf);
    if(hi&&factor)sampleLevel(hi,u[p]-rot,v[p],gain*specular*factor,buf);
    display(dst,4*p,buf)
   }
   ctx.putImageData(frame,0,0)
  }
 }
 function attach(a,host){
  let raf=0,drag=null,disposed=false,lights=[null,null],painters=[],version=0;
  const candidates=all().filter(b=>b.type==='hdri'&&(!b.custom||b.hasLight)&&b.id!==a.id);
  const preferred=[2,27,33,31,7,32,40,8,10,12];
  const sorted=candidates.slice().sort((x,y)=>(preferred.includes(x.id)?preferred.indexOf(x.id):999)-(preferred.includes(y.id)?preferred.indexOf(y.id):999));
  host.innerHTML=`<div class="labtop"><strong>${ic('Sun',17)}白球试光</strong><button class="plain" id="saveLight" title="保存试光图" aria-label="保存试光图">${ic('Download',17)}</button><button id="lock" class="pill"></button>
   <select id="compare" aria-label="选择对比环境光"><option value="">对比另一张</option>${sorted.map(b=>`<option value="${b.id}">${e(b.title)}</option>`).join('')}</select></div>
   <div class="canvases"><div><canvas aria-label="拖动旋转光源"></canvas><span></span><div class="lightRefs"></div></div><div hidden><canvas aria-label="对照光源"></canvas><span></span><div class="lightRefs"></div></div></div>
   <div class="labtip">${ic('Move',15)}拖动任一球旋转光照 · 单击取色<span id="pixel">粗糙度 0.50</span></div>
   <div class="labsliders"><label>旋转<input id="rot" aria-label="旋转角度" type="range" min="0" max="359" step="1" value="${angle}"><output></output></label><label>曝光<input id="gain" aria-label="曝光补偿" type="range" min="-4" max="4" step=".1" value="${ev}"><output></output></label>${button('RotateCcw','zero','重置光照')}</div>`;
  const canv=$$('.canvases>div>canvas',host),blend=$('#compare',host),rot=$('#rot',host),gain=$('#gain',host),toggle=$('#lock',host),pixel=$('#pixel',host);
  painters=canv.map(raster);
  const mirrors=[null,null];
  let zoom=null;
  const paintZoom=()=>{
   if(!zoom||disposed||!panel.open||zoom.pane.hidden)return;
   zoom.draw(lights[zoom.index],angle,ev,lock,!!drag||zoom.adjusting,+zoom.rough.value,+zoom.metal.value);
   zoom.value.textContent=angle+'°';
   zoom.slider.value=angle
  };
  const paint=()=>{
   if(disposed||!host.isConnected)return;
   for(let i=0;i<2;i++)if(lights[i]&&canv[i].clientHeight){
    painters[i].draw(lights[i],angle,ev,lock,!!drag);
    mirrors[i]?.(lights[i],angle,ev,lock,!!drag);
   }
   paintZoom()
  };
  const update=()=>{
   rot.value=angle;gain.value=ev;rot.nextElementSibling.textContent=angle+'°';gain.nextElementSibling.textContent=(ev>0?'+':'')+ev.toFixed(1)+' EV';
   toggle.textContent=lock?'亮度匹配':'原始强度';toggle.title=lock?'按地面受光亮度归一，点击切换到原始强度':'保留各文件的相对能量，点击匹配受光亮度';toggle.classList.toggle('active',lock);
   cancelAnimationFrame(raf);raf=requestAnimationFrame(paint);
  };
  const rotate=deg=>{angle=(Math.round(deg)%360+360)%360;update()};
  function interactive(target,isMirror,click){
   let moved=false;
   target.onpointerdown=event=>{
    if(drag||event.button!==0||!event.isPrimary)return;
    moved=false;
    drag={target,id:event.pointerId,x:event.clientX,y:event.clientY,start:angle,
      width:Math.max(isMirror?240:1,target.clientWidth)};
    target.setPointerCapture(event.pointerId)
   };
   const active=event=>drag?.target===target&&event.pointerId===drag.id;
   target.onpointermove=event=>{
    if(!active(event))return;
    const dx=event.clientX-drag.x;
    if(!moved&&Math.hypot(dx,event.clientY-drag.y)<4)return;
    moved=true;rotate(drag.start+dx*300/drag.width)
   };
   target.onpointerup=event=>{
    if(!active(event))return;
    target.onpointermove(event);
    drag=null;
    if(moved)update();
    else if(!isMirror)click(event)
   };
   target.onpointercancel=target.onlostpointercapture=event=>{
    if(active(event)){drag=null;update()}
   };
   if(isMirror){
    if(click)target.onclick=event=>{if(event.detail===0||!moved)click()};
    target.onkeydown=event=>{
     if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
     event.preventDefault();event.stopPropagation();
     rotate(angle+(event.key==='ArrowRight'?1:-1)*(event.shiftKey?10:1))
    }
   }
  }
  function showPreview(index,asset,selected){
   pop(panelHead(e(asset.title))+`<div class="lightLarge"><img alt="${e(asset.title)} · 原图"></div>
    <div class="mirrorStage" hidden>
     <canvas tabindex="0" aria-label="拖动镜面球旋转环境光，也可使用左右方向键"></canvas>
     <div class="mirrorTools">
      <div class="mirrorReadout"><b>曝光 ${ev.toFixed(1)} EV</b><button type="button" title="粗糙度恢复为 0，金属度恢复为 1">${ic('RotateCcw',14)}恢复镜面</button></div>
      <label>旋转<input type="range" aria-label="反射球旋转角度" min="0" max="359" step="1" value="${angle}"><output>${angle}°</output></label>
      <label>粗糙度<input class="rough" type="range" aria-label="反射球粗糙度" min="0" max="1" value="0" step=".01" disabled><output>0.00</output></label>
      <label>金属度<input class="metal" type="range" aria-label="反射球金属度" min="0" max="1" value="1" step=".01" disabled><output>1.00</output></label>
     </div>
    </div><div class="toggle modes"><button>原图</button><button>反射球</button></div>`,'lightPeek');
   const pano=$('.lightLarge',panel),pane=$('.mirrorStage',panel),c=$('canvas',pane),tabs=$$('.modes button',panel);
   const slider=$('input',pane),value=$('output',pane);
   tabs[1].disabled=!lights[index]?.texture;
   $('img',pano).src=assetUrl(asset);
   interactive(c,true);
   slider.oninput=()=>rotate(+slider.value);
   const rough=$('.rough',pane),metal=$('.metal',pane),reset=$('.mirrorReadout button',pane);
   const current=zoom={index,pane,slider,value,rough,metal,adjusting:false,draw:mirrorRaster(c,true)};
   let levelsReady=false,zoomFrame=0;
   const adjust=(fast=false)=>{
    current.adjusting=fast;
    rough.nextElementSibling.textContent=(+rough.value).toFixed(2);
    metal.nextElementSibling.textContent=(+metal.value).toFixed(2);
    cancelAnimationFrame(zoomFrame);zoomFrame=requestAnimationFrame(paintZoom)
   };
   rough.oninput=metal.oninput=()=>adjust(true);
   rough.onchange=metal.onchange=()=>adjust();
   reset.onclick=()=>{rough.value=mirrorMaterial.roughness;metal.value=mirrorMaterial.metalness;adjust()};
   async function enableGloss(){
    const data=lights[index];
    if(!data?.texture||levelsReady)return;
    levelsReady=true;
    try{await glossLevels(data)}
    catch{data.levels=legacyLevels(data.texture)}
    if(zoom===current)rough.disabled=metal.disabled=false
   }
   const resize=new ResizeObserver(update);
   resize.observe(c);
   function choose(i){
    pane.hidden=i===0;pano.hidden=i===1;
    if(i===1)enableGloss();
    tabs.forEach((tab,j)=>{tab.classList.toggle('active',j===i);tab.setAttribute('aria-pressed',String(j===i))});
    update()
   }
   tabs.forEach((tab,j)=>{tab.onclick=()=>choose(j)});
   panel.addEventListener('close',()=>{
    resize.disconnect();cancelAnimationFrame(zoomFrame);
    if(drag?.target===c)drag=null;
    if(zoom===current){zoom=null;update()}
    c.onpointerdown=c.onpointermove=c.onpointerup=c.onpointercancel=c.onlostpointercapture=c.onkeydown=null;
    tabs.forEach(t=>t.onclick=null);
    for(const input of [slider,metal,rough])input.oninput=input.onchange=null;
    reset.onclick=null;c.width=c.height=1
   },{once:true});
   choose(selected)
  }
  function setPreviews(index,asset){
   const cell=canv[index].parentNode,tray=$('.lightRefs',cell);
   $('span',cell).textContent=asset.title;
   tray.innerHTML=`<button type="button" class="panoThumb" title="放大查看原图" aria-label="放大查看${e(asset.title)}的原图"><img draggable="false" alt=""></button>
    <button type="button" class="mirrorThumb" title="横拖旋转环境光 · 点击放大 · 金属度 1 · 粗糙度 0" aria-label="${e(asset.title)}的反射球，拖动旋转，点击放大" disabled><canvas aria-hidden="true"></canvas></button>`;
   const pano=$('.panoThumb',tray),mirror=$('.mirrorThumb',tray);
   $('img',pano).src=assetUrl(asset);
   pano.onclick=()=>showPreview(index,asset,0);
   pano.disabled=true;
   interactive(mirror,true,()=>showPreview(index,asset,1));
   mirrors[index]=mirrorRaster($('canvas',mirror));
   return {mirror,pano}
  }
  const ready=async(i,asset)=>{
   const run=i===1?++version:0,stale=()=>disposed||(i===1&&run!==version);
   const {mirror,pano}=setPreviews(i,asset);
   try{
    const data=await load(asset.id);
    if(stale())return;
    lights[i]=data;update();
    await mirrorTexture(data,asset);
    if(stale())return;
    pano.disabled=mirror.disabled=false;update()
   }catch(err){
    if(stale())return;
    mirror.hidden=true;pano.disabled=false;
    notify(lights[i]?'反射数据未能载入，白球仍可试光。':err.message)
   }
  };
  ready(0,a);update();
  blend.onchange=()=>{
   version++;const other=canv[1].parentNode;
   lights[1]=null;mirrors[1]=null;other.hidden=!blend.value;host.classList.toggle('duo',!other.hidden);
   canv[1].getContext('2d').clearRect(0,0,canv[1].width,canv[1].height);
   if(blend.value)ready(1,item(blend.value));
   else $('.lightRefs',other).replaceChildren();
   update()
  };
  if(host.dataset.second&&sorted.some(t=>String(t.id)===host.dataset.second)){blend.value=host.dataset.second;blend.onchange()}
  if(!tyCanSave(a))$('#saveLight',host).style.setProperty('display','none','important');
  $('#saveLight',host).onclick=()=>{
   const selected=blend.value?[a,item(blend.value)]:[a];
   if(selected.some(x=>!tyCanSave(x)))return tyViewOnly();
   if(!lights[0]||selected.length===2&&!lights[1]){notify('光照数据正在载入');return}
   const out=document.createElement('canvas'),ctx=out.getContext('2d'),tw=selected.length===2?850:1280;
   out.width=tw*selected.length;out.height=790;ctx.fillStyle='#15161a';ctx.fillRect(0,0,out.width,out.height);
   ctx.fillStyle='#99b59f';ctx.font='bold 23px sans-serif';ctx.fillText('TY    /    HDRI',28,46);
   ctx.fillStyle='#f9f9fa';ctx.font='21px sans-serif';ctx.fillText('白球试光     ·     粗糙度 0.50     /     '+angle+'°     /     '+ev.toFixed(1)+' EV     /     '+toggle.textContent,258,46);
   selected.forEach((a,i)=>{
    const layer=document.createElement('canvas');Object.defineProperties(layer,{clientWidth:{value:tw},clientHeight:{value:620}});
    raster(layer).draw(lights[i],angle,ev,lock,false);ctx.drawImage(layer,i*tw,76,tw-1,620);
    ctx.fillStyle='#fff';ctx.font='bold 24px sans-serif';ctx.fillText(a.title,28+tw*i,735,tw-56);ctx.font='18px sans-serif';ctx.fillStyle='#b9bbc5';ctx.fillText(a.file,28+tw*i,767,tw-56)
   });
   out.toBlob(blob=>{const url=URL.createObjectURL(blob);startDownload(url,'TY-Lighting-'+a.id+'-'+angle+'.png');setTimeout(()=>URL.revokeObjectURL(url),5000)})
  };
  const ro=new ResizeObserver(update);canv.forEach(c=>{
   ro.observe(c);
   interactive(c,false,event=>{
    const box=c.getBoundingClientRect(),x=(event.clientX-box.left)/box.width,y=(event.clientY-box.top)/box.height;
    const data=c.getContext('2d').getImageData(Math.floor(x*c.width),Math.floor(y*c.height),1,1).data;
    const hex='#'+[...data.slice(0,3)].map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
    pixel.innerHTML=`<i style="background:${hex}"></i>${hex}`;copy(hex)
   })
  });
  toggle.onclick=()=>{lock=!lock;update()};
  rot.oninput=()=>{angle=+rot.value;update()};gain.oninput=()=>{ev=+gain.value;update()};
  $('[data-action=zero]',host).onclick=()=>{ev=angle=0;lock=true;update()};
  return ()=>{disposed=true;ro.disconnect();cancelAnimationFrame(raf)}
 }
 // Analytic relight of the same FBX sphere and receiver. A distant circular
 // emitter casts a penumbra based on the angular radius of the occluder.
 function reference(canvas){
  const ctx=canvas.getContext('2d',{alpha:false}),rad=Math.PI/180;
  let w=0,h=0,frame,geo,sky,layer,skyKey;
  const clip=x=>Math.min(1,Math.max(0,x));
  function init(W,H){
   w=canvas.width=W;h=canvas.height=H;frame=ctx.createImageData(w,h);
   geo=new Float32Array(w*h*6);
   const R=Math.min(h*.232,w*.205)*model.radius;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(i+.5-w*.5)/R,y=(h*.435-j-.5)/R,p=(j*w+i)*6,d=x*x+y*y;
    if(d<=1){
     const z=Math.sqrt(1-d),ny=co*y+si*z;
     geo[p]=x;geo[p+1]=ny;geo[p+2]=co*z-si*y;
     geo[p+3]=z;geo[p+4]=1-.59*Math.max(0,-ny)**2.15;geo[p+5]=1
    }else{
     const z=-(y+co)/si,r2=x*x+z*z,inv=1/Math.sqrt(1+r2);
     geo[p]=-x*inv;geo[p+1]=inv;geo[p+2]=-z*inv;
     geo[p+3]=Math.asin(inv);geo[p+4]=1-.88/(1+2.3*r2);geo[p+5]=0
    }
   }
  }
  const tint=hex=>{
   const rgb=hex.slice(1).match(/../g).map(n=>{const v=parseInt(n,16)/255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4});
   const peak=Math.max(.001,...rgb);
   return rgb.map(c=>c/peak)
  };
  function draw(rig,fast=false,forcedSize){
   const dpr=fast?.85:1.65;
   const W=forcedSize?.[0]||Math.min(1260,Math.round(canvas.clientWidth*dpr)),H=forcedSize?.[1]||Math.min(850,Math.round(canvas.clientHeight*dpr));
   if(!W||!H)return;
   if(w!==W||h!==H)init(W,H);
   const yaw=rig.az*rad,el=rig.el*rad,cone=rig.soft*rad;
   const lx=Math.sin(yaw)*Math.cos(el),ly=Math.sin(el),lz=Math.cos(yaw)*Math.cos(el);
   // Rotate around the camera axis, keeping the rim width and backlight angle
   // fixed. The previous world directions project to roughly ±34° from up.
   const rimAz=rig.rimAz??(lx<0?34:-34),legacyRim=Math.abs(rimAz)===34;
   const rimDepth=.36*si-.7877*co,rimRadius=Math.hypot(.5,.36*co+.7877*si);
   const rimUp=rimRadius*Math.cos(rimAz*rad);
   const rx=legacyRim?Math.sign(rimAz)*.5:rimRadius*Math.sin(rimAz*rad);
   const ry=legacyRim ? .36 : rimUp*co+rimDepth*si,rz=legacyRim ? -.7877 : rimDepth*co-rimUp*si;
   const key=tint(rig.colors[0]),fill=tint(rig.colors[1]),rim=tint(rig.colors[2]);
   // Enabled bits follow the four switches. Colours keep their existing [key, sky, rim, bounce] order.
   const enabled=rig.enabled??15,base=1.34*2**rig.ev,ks=enabled&2?base:0,fs=enabled&1?base*2**(-rig.ratio):0,rs=enabled&8?base*rig.rim/100:0;
   const bounce=tint(rig.colors[3]||'#ffffff'),bs=enabled&4?base*(rig.bounce||0)/100:0;
   // 15° was baked into the old fill. Keep the original rounded vector there
   // so an untouched saved study retains its exact lighting.
   const phi=(rig.bounceAz??-65)*rad,elevation=rig.bounceEl??15;
   const planar=elevation===15 ? .965 : Math.cos(elevation*rad);
   const bx=Math.sin(phi)*planar,by=elevation===15 ? .26 : Math.sin(elevation*rad),bz=Math.cos(phi)*planar;
   // At 70% this is the original cosine lobe. Focus below 70% around the
   // brightest visible normal, even for light from below or behind the ball.
   // Above 70% wrap the full lobe around the sphere, so even a light
   // directly behind the ball can spill onto the visible hemisphere.
   const range=Math.max(1,Math.min(100,rig.bounceRange??70));
   const back=range<70?Math.min(0,by*si+bz*co):0;
   const peak=Math.sqrt(Math.max(0,bx*bx+by*by+bz*bz-back*back));
   const focus=4*Math.max(0,70-range)/(range+7),falloff=focus/(1-2*back);
   const wrap=Math.max(0,range-70)/40,wrapScale=1/(1+wrap),spill=.16/Math.sqrt(1+focus);
   const hdr=enabled&1?rig.hdr:null;
   if(hdr){
    const id=[hdr.id,w,h,rig.rotation].join('/');
    if(skyKey!==id){
     sky??=raster(document.createElement('canvas'));
     if(layer?.length!==w*h*3)layer=new Float32Array(w*h*3);
     sky.draw(hdr,rig.rotation||0,0,true,false,{w,h,pixels:layer});skyKey=id
    }
   }
   const width=Math.sin(cone),power=2/(model.roughness**4+width**2*.7),buf=[0,0,0],dst=frame.data;
   for(let i=0,p=0;i<w*h;i++,p+=6){
    const x=geo[p],y=geo[p+1],z=geo[p+2],dot=x*lx+y*ly+z*lz;
    let k,b,r,add;
    if(geo[p+5]){
     const v=geo[p+3],reflection=2*v*dot-ly*si-lz*co;
     const spec=Math.max(0,reflection)**(power*.56)*.011*power;
     const diffuse=dot>width?dot:dot<-width?0:(dot+width)**2/(4*width);
     k=ks*(model.base*diffuse+spec);
     // An open upper hemisphere lights upward-facing surfaces most.
     // A small neutral ground return keeps downward normals readable.
     b=fs*model.base*(rig.skyDome?(.59+.41*y)*geo[p+4]:((.84+.16*y)*geo[p+4]+.06));
     r=rs*model.base*Math.max(0,rx*x+ry*y+rz*z)*(.7+.65*(1-v));
     let incidence=Math.max(0,(bx*x+by*y+bz*z+wrap*peak)*wrapScale);
     if(falloff&&incidence)incidence/=(1+falloff*(peak-incidence))**2;
     add=bs*model.base*(incidence*(.48+.52*clip(.5-dot)))
    }else{
     const gap=Math.acos(Math.min(1,Math.max(-1,dot)))-geo[p+3];
     const t=clip(.5+gap/(2*cone)),shadow=t*t*(3-2*t);
     k=ks*model.base*ly*shadow;
     b=fs*model.base*geo[p+4]*(rig.skyDome?.67:1);
     r=rs*.10*geo[p+4];
     add=bs*model.base*(geo[p+4]*spill)
    }
    for(let c=0;c<3;c++){
     const ambient=hdr?fs*layer[i*3+c]:fill[c]*b;
     buf[c]=key[c]*k+ambient+bounce[c]*add+rim[c]*r
    }
    display(dst,i*4,buf);dst[i*4+3]=255
   }
   ctx.putImageData(frame,0,0)
  }
  return {draw}
 }
 return {install,attach,configure,reference,load,environments,environment,available};
})();
