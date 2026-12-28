'use strict';
// Panels are single DOM nodes. Move them into the active dialog so they remain
// usable in the browser's modal layer without losing the current board or rig.
const FloatTY=(()=>{
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 const bound=(x,l,h)=>Math.max(l,Math.min(x,h));
 const panels={},visible=new Set(),layout=read('float.layout',{}),margin=8;
 let order=40,returnTop,mini,lamp;
 const smallBoard=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4" width="19" height="16" rx="2.6"/><path d="M6 8h4" stroke-linecap="round"/><rect x="11.3" y="11" width="7.1" height="5.8" rx="1" fill="currentColor" stroke="none"/></svg>`;
 const toggle=(k,label,icon,compact)=>`<button data-float="${k}" class="tySwitch" aria-label="${label}" title="${label}" aria-pressed="${visible.has(k)}">${icon}${compact?'':`<span>${label}</span>`}</button>`;
 const switches=compact=>toggle('board','悬浮参考板',smallBoard,compact)+toggle('light','白球试光',ic('Sun',18),compact)+toggle('palette','色板',ic('Palette',17),compact);
 const act=(k,icon,name,extra='')=>`<button type="button" data-fcmd="${k}" title="${name}" aria-label="${name}" ${extra}>${ic(icon,16)}</button>`;
 function anchor(){
  const root=view.open?view:document.body;
  if(joined.length&&rack.parentNode!==root)root.append(rack);
  for(const k of Object.keys(panels)){
   if(!visible.has(k)&&panels[k].parentElement!==document.body)document.body.append(panels[k])
  }
  for(const k of visible){
   const el=panels[k];
   if(joined.includes(k)){if(el.parentNode!==rack)rack.append(el)}else if(el.parentElement!==root){root.append(el);place(k)}
  }
 }
 function sync(){
  anchor();
  for(const t of $$('button.tySwitch'))t.setAttribute('aria-pressed',visible.has(t.dataset.float));
  if(mini)mini.status();
  palette?.recolor();lamp?.check();lamp?.recolor()
 }
 // Zoom the contents, keeping pointer coordinates and the dock in viewport pixels.
 const paletteWidth=312;
 function paletteLimit(el){
  const docked=el.parentElement===rack,room=innerWidth-(docked?36:16);
  const height=Boards.paletteHeight($('.tfSwatches',el).childElementCount);
  return bound(Math.floor(100*Math.min(room/paletteWidth,(innerHeight-(docked?44:16))/height)),75,200)
 }
 function fitPalette(el){
  const handle=$('.tfSize',el),max=paletteLimit(el),z=bound(layout.palette?.zoom||100,75,max);
  el.style.setProperty('--tfZoom',z/100);
  handle.setAttribute('aria-valuemax',max);
  handle.setAttribute('aria-valuenow',z);
  handle.setAttribute('aria-valuetext',z+'%')
 }
 function toolY(y,h){
  const ref=view.open&&view.matches('.refStudio,.tyViewer');
  const r=ref?view.getBoundingClientRect():null;
  const lower=(r?.top||0)+margin;
  return bound(y,lower,Math.max(lower,(r?.bottom??innerHeight)-h-margin))
 }
 function place(k,save=false){
  if(k==='palette')fitPalette(panels[k]);
  if(joined.includes(k)){positionGroup();if(save){store('float.group',position);store('float.layout',layout)}return}
  const el=panels[k],r=layout[k]||{},w=el.offsetWidth,h=el.offsetHeight;
  const peer=k==='palette'?'light':'palette';
  const startX=k==='board'?innerWidth-w-24:visible.has(peer)?24+panels[peer].offsetWidth+16:24;
  const x=bound(r.x??startX,margin,innerWidth-w-margin);
  const y=toolY(r.y??(k==='board'?innerHeight-h-92:Math.max(160,4*Math.round((innerHeight-h)*.46/4))),h);
  el.style.left=x+'px';el.style.top=y+'px';
  if(save){layout[k]={...r,x,y};store('float.layout',layout)}
 }
 function show(k,on=true){
  const el=panels[k];
  if(!on){if(joined.includes(k))combine(joined.filter(t=>t!==k));visible.delete(k);el.hidden=true;if(!el.isConnected)document.body.append(el);sync();return}
  const first=!visible.has(k);
  visible.add(k);el.hidden=false;el.style.zIndex=++order;
  sync();place(k);
  if(k==='board')mini.open();else if(k==='light')lamp.paint();
  if(first&&!reduced())el.animate([{opacity:0,translate:'0 4px'},{opacity:1,translate:'none'}],{duration:145,easing:'ease-out'})
 }
 function makePanel(k,title,tools,content){
  const el=panels[k]=document.createElement('aside');
  el.hidden=true;el.className='tyFloat tf-'+k;el.setAttribute('aria-label',title);
  el.innerHTML=`<div class="tfGrip"><strong>${symbols[k]}<span>${title}</span></strong>${tools}${act('join','Layers','组合面板')}${act('fold','ChevronDown','收起面板','aria-expanded="true"')}${act('close','X','关闭'+title)}</div>${content}`;
  document.body.append(el);
  if(k==='board'&&layout.board?.w){el.style.width=layout.board.w+'px';el.style.height=layout.board.h+'px'}
  const grip=$('.tfGrip',el);
  if(k==='palette'){
   el.insertAdjacentHTML('beforeend','<div class="tfSize" tabindex="0" role="slider" aria-label="色板缩放" aria-valuemin="75" title="拖动缩放 · 双击恢复 100%"></div>');
   grip.title='拖动移动 · 滚轮缩放 · 双击收起或展开'
  }
  const size=$('.tfSize',el);
  let zoomTimer;
  function zoomPalette(value,save=true){
   const zoom=bound(Math.round(value),75,paletteLimit(el));
   const pos=joined.includes(k)?{}:{x:el.offsetLeft,y:el.offsetTop};
   layout[k]={...layout[k],...pos,zoom};
   place(k,save);
   const label=grip.querySelector('strong');
   label.dataset.zoom=zoom+'%';
   clearTimeout(zoomTimer);zoomTimer=setTimeout(()=>delete label.dataset.zoom,900)
  }
  el.addEventListener('pointerdown',()=>{(joined.includes(k)?rack:el).style.zIndex=++order},true);
  function drag(handle,resize){
   let motion;
   handle.onpointerdown=ev=>{
    if(ev.button!==0||ev.target.closest('button'))return;
    const r=(joined.includes(k)&&!resize?rack:el).getBoundingClientRect();
    motion={id:ev.pointerId,x:ev.clientX,y:ev.clientY,w:r.width,h:r.height,left:r.left,top:r.top};
    ev.preventDefault();handle.setPointerCapture(ev.pointerId);el.classList.add('tfMoving')
   };
   handle.onpointermove=ev=>{
    const m=motion;if(m?.id!==ev.pointerId)return;
    const dx=ev.clientX-m.x,dy=ev.clientY-m.y;
    if(resize&&k==='palette'){
     const delta=Math.abs(dx)>=Math.abs(dy)?dx:dy;
     zoomPalette((m.w+delta)*100/paletteWidth,false);return
    }
    if(resize){
     const w=bound(m.w+dx,260,innerWidth-m.left-margin),h=bound(m.h+dy,144,innerHeight-m.top-margin);
     el.style.width=w+'px';el.style.height=h+'px';layout[k]={...layout[k],w,h}
    }else if(joined.includes(k))position={x:m.left+dx,y:m.top+dy};
    else layout[k]={...layout[k],x:m.left+dx,y:m.top+dy};
    place(k)
   };
   handle.onlostpointercapture=()=>{if(!motion)return;motion=null;el.classList.remove('tfMoving');place(k,true)}
  }
  drag(grip,false);if(size)drag(size,true);
  if(k==='palette'){
   const zoom=()=>Number(size.getAttribute('aria-valuenow'));
   size.ondblclick=ev=>{ev.preventDefault();zoomPalette(100)};
   size.onkeydown=ev=>{
    const values={ArrowUp:zoom()+5,ArrowRight:zoom()+5,ArrowDown:zoom()-5,ArrowLeft:zoom()-5,Home:75,End:200,Enter:100};
    if(!Object.hasOwn(values,ev.key))return;
    ev.stopPropagation();ev.preventDefault();zoomPalette(values[ev.key])
   };
   grip.addEventListener('wheel',ev=>{
    if(!ev.deltaY||ev.ctrlKey||ev.metaKey||el.classList.contains('tfMoving'))return;
    ev.preventDefault();ev.stopPropagation();
    const delta=ev.deltaY*(ev.deltaMode?16:1);
    zoomPalette(zoom()-Math.sign(delta)*bound(Math.abs(delta)*.1,1,10))
   },{passive:false})
  }
  grip.addEventListener('dblclick',ev=>{if(!ev.target.closest('button'))$('[data-fcmd=fold]',el).click()});
  el.addEventListener('click',ev=>{
   const b=ev.target.closest('[data-fcmd]');if(!b)return;
   if(b.dataset.fcmd==='join')arrange(k);
   if(b.dataset.fcmd==='close')show(k,false);
   if(b.dataset.fcmd==='fold'){
    const folded=el.classList.toggle('tfFold');
    b.title=folded?'展开面板':'收起面板';b.setAttribute('aria-label',b.title);b.setAttribute('aria-expanded',!folded);place(k);
    if(k==='palette')lamp?.recolor()
   }
  });
  el.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();show(k,false)}});
  new ResizeObserver(()=>{if(visible.has(k))place(k)}).observe(el);
  return el
 }
 function boardPanel(){
  const el=makePanel('board','悬浮参考板',
   act('edit','ArrowUpRight','打开完整参考板')+`<button type="button" data-float="desktop" aria-label="桌面置顶" title="桌面置顶" aria-pressed="false">${ic('Monitor',16)}</button>`,
   `<div class="tfSheet"><canvas aria-label="参考板缩略图"></canvas><div class="tfEmpty">${TY.cat()}<span>拖入图库图片</span></div></div>
   <div class="tfFoot"><span class="tfCount"></span>${act('out','ZoomOut','缩小')}<button data-fcmd="fit" title="显示全部">100%</button>${act('in','ZoomIn','放大')}<div class="tfSize" title="拖动调整大小"></div></div>`);
  const sheet=$('.tfSheet',el),canvas=$('canvas',el),ctx=canvas.getContext('2d'),title=$('.tfGrip strong span',el),fit=$('[data-fcmd=fit]',el);
  let snapshot,zoom=1,dx=0,dy=0,grab,dirty=true,revision=0,busy=false,timer;
  function draw(){
   if(!visible.has('board')||!sheet.clientWidth||!sheet.clientHeight)return;
   const w=sheet.clientWidth,h=sheet.clientHeight,dpr=Math.min(devicePixelRatio,2);
   canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);fit.textContent=Math.round(zoom*100)+'%';
   if(!snapshot?.count)return;
   const img=snapshot.image,k=Math.min(w/img.width,h/img.height)*zoom;
   const a=k*img.width,b=k*img.height;
   dx=bound(dx,-Math.max(0,(a-w)/2),Math.max(0,(a-w)/2));dy=bound(dy,-Math.max(0,(b-h)/2),Math.max(0,(b-h)/2));
   ctx.drawImage(img,(w-a)/2+dx,(h-b)/2+dy,a,b)
  }
  function reset(){zoom=1;dx=dy=0;draw()}
  function magnify(f,x=0,y=0){
   const z=bound(zoom*f,1,15);dx=x-(x-dx)*z/zoom;dy=y-(y-dy)*z/zoom;zoom=z;draw()
  }
  new ResizeObserver(draw).observe(sheet);
  sheet.onwheel=ev=>{ev.preventDefault();const r=sheet.getBoundingClientRect();magnify(Math.exp(-ev.deltaY*.0016),ev.clientX-r.left-r.width/2,ev.clientY-r.top-r.height/2)};
  sheet.onpointerdown=ev=>{if(ev.button!==0)return;grab=[ev.pointerId,ev.clientX-dx,ev.clientY-dy];sheet.setPointerCapture(ev.pointerId)};
  sheet.onpointermove=ev=>{if(ev.pointerId===grab?.[0]){dx=ev.clientX-grab[1];dy=ev.clientY-grab[2];draw()}};
  sheet.onlostpointercapture=()=>grab=null;sheet.ondblclick=reset;
  sheet.ondragover=ev=>{if(ev.dataTransfer.types.includes('application/x-ty-id')){ev.preventDefault();sheet.classList.add('tfDrop')}};
  sheet.ondragleave=()=>sheet.classList.remove('tfDrop');
  sheet.ondrop=ev=>{sheet.classList.remove('tfDrop');const id=ev.dataTransfer.getData('application/x-ty-id');if(id){ev.preventDefault();Boards.add(id)}};
  el.addEventListener('click',ev=>{
   const k=ev.target.closest('[data-fcmd]')?.dataset.fcmd;
   if(k==='fit')reset();if(k==='in')magnify(1.3);if(k==='out')magnify(1/1.3);
   if(k==='edit'){show('board',false);Trail.go('#desk')}
  });
  // Keep pixels in this visitor's browser. No native helper or remote board service.
  let screenBoard=null,opening=false;
  const hasDocumentPip=()=>window.top===window && typeof window.documentPictureInPicture?.requestWindow==='function';
  const hasVideoPip=()=>!!(HTMLCanvasElement.prototype.captureStream &&
    ((document.pictureInPictureEnabled&&HTMLVideoElement.prototype.requestPictureInPicture)||HTMLVideoElement.prototype.webkitSetPresentationMode));
  function status(){
   const current=screenBoard,live=!!current;
   const label=live?(current.kind==='popup'?'关闭独立窗口':'取消置顶'):'桌面置顶';
   for(const b of $$('button[data-float=desktop]')){
    b.disabled=opening;
    b.classList.toggle('tfLive',live);
    b.setAttribute('aria-pressed',String(live));
    b.setAttribute('aria-label',label);
    b.title=opening?'正在打开参考板…':live?label:'桌面置顶';
    const caption=b.querySelector('span');
    if(caption&&caption.textContent!==label)caption.textContent=label
   }
  }
  function detach(ref,close=false){
   if(!ref)return;
   if(screenBoard===ref)screenBoard=null;
   ref.cleanup?.();
   if(close&&ref.win&&!ref.win.closed)ref.win.close();
   status()
  }
  function paintPinned(frame){
   if(!screenBoard)return;
   if(screenBoard.win?.closed){detach(screenBoard);return}
   screenBoard.paint(frame)
  }
  function installViewer(win,kind){
   const doc=win.document,style=doc.createElement('style');
   doc.documentElement.lang='zh-CN';doc.title='TY · 桌面参考板';
   style.textContent=`
    *{box-sizing:border-box}
    html,body{height:100%;margin:0;overflow:hidden}
    body{--paper:#1e201f;--ink:#ebece6;--accent:#c6cca5;--hover:#343a34;--rule:#ffffff15;
      color:var(--ink);background:var(--paper);font:14px/1.35 system-ui,"Microsoft YaHei UI",sans-serif;
      display:flex;flex-direction:column;user-select:none}
    body.paper{--ink:#35382f;--paper:#e7ddd0;--accent:#54614d;--hover:#d4ccbd;--rule:#342a1c20}
    section{position:relative;flex:1;min-height:0;overflow:hidden;background:#191a1b;touch-action:none}
    canvas{display:block;width:100%;height:100%}
    canvas[data-pan]{cursor:grab}canvas[data-pan]:active{cursor:grabbing}
    header{display:flex;flex:none;align-items:center;gap:4px;padding:4px 8px;height:40px;border-top:1px solid var(--rule)}
    header>svg{height:18px;width:18px;flex:none;margin-inline:4px;color:var(--accent)}
    strong{font-weight:500;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:1;min-width:0}
    button{display:grid;place-items:center;color:var(--ink);height:32px;min-width:32px;flex:none;padding:0;background:transparent;border:none;border-radius:6px;cursor:pointer}
    button:hover{color:var(--accent);background:var(--hover)}
    :focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
    [data-cmd=fit]{min-width:52px;font-variant-numeric:tabular-nums;font-size:14px;color:var(--accent)}
    aside{display:grid;position:absolute;inset:0;place-content:center;justify-items:center;gap:12px;text-align:center;color:var(--accent);background:var(--paper);pointer-events:none}
    aside svg{width:60px;height:44px} [hidden]{display:none!important}
    p{margin:0;padding:8px 12px;color:var(--ink);border-top:1px solid var(--rule);font-size:14px}
    @media(max-width:290px){header{gap:0;padding-inline:4px}header>svg{display:none}}
    @media(max-height:170px){header{height:32px;padding-block:0}aside{gap:4px}aside svg{display:none}}
   `;
   doc.head.append(style);
   const button=(cmd,label,content)=>'<button type="button" data-cmd="'+cmd+'" title="'+label+'" aria-label="'+label+'">'+content+'</button>';
   doc.body.innerHTML='<section><canvas aria-label="参考板画面" tabindex="0"></canvas><aside>'+TY.cat()+'<span>正在打开参考板…</span></aside></section>'+
    '<header>'+ic(kind==='popup'?'PanelTop':'Pin',16)+'<strong></strong>'+
    button('out','缩小',ic('ZoomOut',16))+button('fit','显示全部','100%')+button('in','放大',ic('ZoomIn',16))+'</header>';
   if(kind==='popup'){
    const tip=doc.createElement('p');
    tip.textContent='此浏览器仅打开独立窗口。使用新版 Chrome 或 Edge 可直接置顶。';
    if(/Windows/i.test(navigator.userAgent))tip.textContent+=' 已安装 PowerToys 时，可按 Win + Ctrl + T 置顶此窗口。';
    doc.body.append(tip)
   }
   const cv=doc.querySelector('canvas'),g=cv.getContext('2d'),empty=doc.querySelector('aside');
   const name=doc.querySelector('strong'),fit=doc.querySelector('[data-cmd=fit]');
   let frame=null,z=1,x=0,y=0,drag=null;
   function render(){
    const w=cv.clientWidth,h=cv.clientHeight;
    if(!w||!h||win.closed)return;
    const scale=Math.min(win.devicePixelRatio||1,2,4096/Math.max(w,h));
    const pw=Math.max(1,Math.round(w*scale)),ph=Math.max(1,Math.round(h*scale));
    if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
    g.setTransform(pw/w,0,0,ph/h,0,0);g.fillStyle=TY.colors[frame?.bg]||'#151617';g.fillRect(0,0,w,h);
    fit.textContent=Math.round(z*100)+'%';cv.toggleAttribute('data-pan',z>1);
    if(!frame?.count)return;
    const image=frame.image,k=Math.min(w/image.width,h/image.height)*z,mw=image.width*k,mh=image.height*k;
    const edgeX=Math.max(0,(mw-w)/2),edgeY=Math.max(0,(mh-h)/2);
    x=bound(x,-edgeX,edgeX);y=bound(y,-edgeY,edgeY);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(image,(w-mw)/2+x,(h-mh)/2+y,mw,mh)
   }
   function fitAll(){z=1;x=0;y=0;render()}
   function scaleBy(amount,u=0,v=0){
    if(!frame?.count)return;
    const next=bound(z*amount,1,16);
    x=u+(x-u)*next/z;y=v+(y-v)*next/z;z=next;render()
   }
   function paint(next){
    const reset=frame?.id!==next.id||frame?.count!==next.count;
    frame=next;name.textContent=next.name;name.title=next.name;doc.title='TY · '+next.name;
    empty.hidden=!!next.count;
    empty.querySelector('span:last-child').textContent='在工作台添加参考图';
    for(const b of doc.querySelectorAll('button'))b.disabled=!next.count;
    reset?fitAll():render()
   }
   function theme(){doc.body.classList.toggle('paper',document.documentElement.dataset.theme==='paper')}
   theme();const themeChange=new MutationObserver(theme);
   themeChange.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
   const size=new win.ResizeObserver(render);size.observe(cv);
   cv.addEventListener('wheel',ev=>{
    ev.preventDefault();const r=cv.getBoundingClientRect();
    scaleBy(Math.exp(-ev.deltaY*(ev.deltaMode?16:1)*.0018),ev.clientX-r.left-r.width/2,ev.clientY-r.top-r.height/2)
   },{passive:false});
   cv.onpointerdown=ev=>{
    if(ev.button!==0||z<=1)return;
    drag={id:ev.pointerId,x:ev.clientX-x,y:ev.clientY-y};cv.setPointerCapture(ev.pointerId)
   };
   cv.onpointermove=ev=>{if(ev.pointerId!==drag?.id)return;x=ev.clientX-drag.x;y=ev.clientY-drag.y;render()};
   cv.onlostpointercapture=()=>{drag=null};cv.ondblclick=fitAll;
   doc.querySelector('[data-cmd=in]').onclick=()=>scaleBy(1.3);
   doc.querySelector('[data-cmd=out]').onclick=()=>scaleBy(1/1.3);fit.onclick=fitAll;
   win.addEventListener('keydown',ev=>{
    if(ev.altKey||ev.metaKey||ev.ctrlKey)return;
    if(['+','=','-','0','Escape'].includes(ev.key)){
     ev.preventDefault();
     if(ev.key==='Escape')win.close();else if(ev.key==='0')fitAll();else scaleBy(ev.key==='-'?1/1.3:1.3)
    }
   });
   const ref={kind,win,paint,cleanup(){size.disconnect();themeChange.disconnect()}};
   win.addEventListener('pagehide',()=>detach(ref),{once:true});
   return ref
  }
  // When only video PiP is available, draw a local, silent stream from the same board.
  async function openVideo(){
   const source=document.createElement('canvas'),ctx=source.getContext('2d');
   source.width=1600;source.height=1000;
   const video=document.createElement('video');
   video.muted=true;video.autoplay=true;video.playsInline=true;video.disableRemotePlayback=true;
   video.setAttribute('aria-hidden','true');video.style.cssText='position:fixed;left:-10px;top:0;width:1px;height:1px;pointer-events:none';
   const stream=source.captureStream(8);video.srcObject=stream;document.body.append(video);
   let cleaned=false;
   function paint(frame){
    const w=source.width,h=source.height;ctx.fillStyle=TY.colors[frame?.bg]||'#191a1b';ctx.fillRect(0,0,w,h);
    if(frame?.image){const img=frame.image,k=Math.min(w/img.width,h/img.height);ctx.drawImage(img,(w-img.width*k)/2,(h-img.height*k)/2,img.width*k,img.height*k)}
    else{ctx.font='40px system-ui';ctx.fillStyle='#d8dfca';ctx.textAlign='center';ctx.fillText('TY · 参考板',w/2,h/2)}
   }
   const ref={kind:'video',paint,cleanup(){
    if(cleaned)return;cleaned=true;
    if(document.pictureInPictureElement===video)document.exitPictureInPicture().catch(()=>{});
    if(video.webkitPresentationMode==='picture-in-picture')try{video.webkitSetPresentationMode('inline')}catch{}
    video.pause();video.srcObject=null;stream.getTracks().forEach(t=>t.stop());video.remove()
   }};
   let timeout,warm;
   try{
    paint(!dirty&&snapshot);const playing=video.play();paint(!dirty&&snapshot);warm=setInterval(()=>paint(!dirty&&snapshot),135);
    await Promise.race([playing,new Promise((_,fail)=>{timeout=setTimeout(()=>fail(new Error('timeout')),2300)})]);
    if(document.pictureInPictureEnabled&&video.requestPictureInPicture)await video.requestPictureInPicture();
    else video.webkitSetPresentationMode('picture-in-picture');
    video.addEventListener('leavepictureinpicture',()=>detach(ref),{once:true});
    video.addEventListener('webkitpresentationmodechanged',()=>{if(video.webkitPresentationMode!=='picture-in-picture')detach(ref)});
    return ref
   }catch(e){ref.cleanup();throw e}finally{clearTimeout(timeout);clearInterval(warm)}
  }
  function openPopup(){
   const win=window.open('','_blank','popup,width=520,height=420,resizable=yes');
   if(!win)throw Error('popup blocked');
   try{return installViewer(win,'popup')}catch(e){win.close();throw e}
  }
  function fallback(){
   pop(panelHead('打开桌面参考板','Monitor')+'<div class="pbody"><p>浏览器没有打开置顶窗口。请在新版 Chrome 或 Edge 中直接打开本站，允许画中画后重试。</p><div class="actions bottom"><button class="btn primary" id="tyPinPop">独立窗口</button><button class="btn" id="tyPinMini">页内悬浮</button></div></div>');
   $('#tyPinMini',panel).onclick=()=>{panel.close();show('board',true)};
   $('#tyPinPop',panel).onclick=()=>{panel.close();launch(true)}
  }
  async function launch(popupOnly=false){
   if(opening)return;
   if(screenBoard){detach(screenBoard,true);return}
   opening=true;status();
   try{
    if(!popupOnly&&hasDocumentPip()){
     const win=await window.documentPictureInPicture.requestWindow({width:500,height:370});
     try{screenBoard=installViewer(win,'pip')}catch(e){win.close();throw e}
    }else if(!popupOnly&&hasVideoPip())screenBoard=await openVideo();
    else screenBoard=openPopup();
    if(screenBoard.win?.closed){detach(screenBoard);return}
    if(snapshot&&!dirty)paintPinned(snapshot);else update()
   }catch(err){
    if(screenBoard)detach(screenBoard,true);
    if(popupOnly){show('board',true);notify('请允许弹出窗口，已开启页内悬浮')}
    else fallback()
   }finally{opening=false;status()}
  }
  window.addEventListener('pagehide',()=>detach(screenBoard,true));


  async function update(){
   if(busy||(!screenBoard&&!visible.has('board')))return;
   busy=true;const token=revision;
   try{
    const frame=dirty||!snapshot?await Boards.thumbnail(2600):snapshot;
    if(token!==revision)return;
    const diff=snapshot?.id!==frame.id||snapshot?.count!==frame.count;
    snapshot=frame;dirty=false;
    title.textContent=frame.name;title.title=frame.name;
    $('.tfEmpty',el).hidden=!!frame.count;$('.tfCount',el).textContent=frame.count+' 项';
    sheet.style.background=frame.count?TY.colors[frame.bg]:'';
    diff?reset():draw();
    paintPinned(frame);
    
   }catch(err){notify(err.message||'无法更新桌面参考板')}
   finally{
    busy=false;
    if(token===revision){status()}else{clearTimeout(timer);timer=setTimeout(update,70)}
   }
  }
  function changed(){dirty=true;revision++;clearTimeout(timer);if(visible.has('board')||screenBoard)timer=setTimeout(update,95)}
  return {changed,status,launch,open(){if(dirty)update();else draw()}}
 }


 const names={board:'悬浮参考板',light:'白球试光',palette:'色板'};
 const symbols={board:smallBoard,light:ic('Sun',16),palette:ic('Palette',17)};
 const rack=document.createElement('div');rack.className='tfRack';rack.hidden=true;
 let joined=[],position=read('float.group',{}),palette;
 function positionGroup(){
  if(!joined.length)return;
  const r=rack.getBoundingClientRect();
  rack.classList.toggle('tfOverflow',rack.scrollWidth>rack.clientWidth+1);
  rack.style.left=bound(position.x??24,margin,innerWidth-r.width-margin)+'px';
  rack.style.top=toolY(position.y??124,r.height)+'px'
 }
 function combine(keys){
  const prior=joined.slice(),boxes=new Map(prior.map(k=>[k,panels[k].getBoundingClientRect()]));
  const r=prior.length?rack.getBoundingClientRect():panels[keys[0]]?.getBoundingClientRect();
  if(r)position={x:r.left,y:r.top};
  joined=keys.length>=2?keys:[];
  for(const k of prior){
   const p=panels[k];
   if(!joined.includes(k)){
    const box=boxes.get(k);
    const i=prior.indexOf(k);
    const compact=rack.scrollWidth>rack.clientWidth+2;
    layout[k]={...layout[k],x:compact?margin+i*16:box.x,y:compact?margin+i*52:box.y};
    (view.open?view:document.body).append(p);place(k,true)
   }
  }
  rack.hidden=!joined.length;
  if(joined.length){
   (view.open?view:document.body).append(rack);
   rack.style.zIndex=++order;
   for(const k of joined){rack.append(panels[k]);show(k)}
   rack.scrollLeft=0;positionGroup()
  }
  for(const k of Object.keys(panels))$('[data-fcmd=join]',panels[k]).setAttribute('aria-pressed',joined.includes(k));
  sync()
 }
 function arrange(k){
  const selected=new Set(joined.includes(k)?joined:[k,...visible]);
  pop(panelHead('组合面板','Layers')+`<div class="pbody tfGrouping">
   ${[k,...Object.keys(names).filter(t=>t!==k)].map(t=>`<label>${symbols[t]}${names[t]}<input type="checkbox" value="${t}" ${selected.has(t)?'checked':''} ${k===t?'disabled':''}></label>`).join('')}
   <div class="actions bottom"><button class="btn" data-separate ${joined.length?'':'hidden'}>全部拆分</button><button class="btn primary" data-combine>组合并打开</button></div></div>`);
  const group=$('.tfGrouping',panel),ok=$('[data-combine]',group);
  group.onchange=()=>ok.disabled=$$('input:checked',group).length<2;group.onchange();
  $('[data-separate]',group).onclick=()=>{panel.close();combine([])};
  ok.onclick=()=>{panel.close();combine($$('input:checked',group).map(b=>b.value))}
 }
 function modulePanel(k,title,tools,content,embedded){
  if(!embedded)return makePanel(k,title,tools,content);
  const el=embedded.el;
  el.className='tyFloat tf-'+k+' tfModule';
  el.innerHTML=`<div class="tfGrip"><strong>${symbols[k]}<span>${title}</span></strong>${tools}${act('remove','X','从板上移除模块')}</div>${content}<i class="tfCorner"></i>`;
  $('[data-fcmd=remove]',el).onclick=embedded.remove;
  return el
 }
 function usePalette(data,source){
  const items=Boards.active().nodes.filter(n=>n.type==='lamp');
  const apply=id=>{
   if(id==='floating'){
    show('light');lamp.colors(data,source);
    const el=panels.light;
    if(el.classList.contains('tfFold'))$('[data-fcmd=fold]',el).click();
    if(source==='floating'&&!joined.length&&visible.has('palette')&&innerWidth>=panels.palette.offsetWidth+el.offsetWidth+36)combine(['palette','light'])
   }else Boards.attachPalette(id,data,source==='floating'?palette.source():source);
   notify('色板已接入白球试光')
  };
  if(!items.length)return apply('floating');
  pop(panelHead('将色板接入试光','Palette')+`<div class="pbody tfTargets"><button data-attach="floating">${ic('Sun',18)}悬浮白球</button>${items.map((n,i)=>`<button data-attach="${n.id}">${ic('Layers',18)}板上白球 ${i+1}<small>${e(item(n.rig.hdrId)?.title||'纯色')}</small></button>`).join('')}</div>`);
  $('.tfTargets',panel).onclick=ev=>{const b=ev.target.closest('[data-attach]');if(b){panel.close();apply(b.dataset.attach)}}
 }
 // The floating editor follows one board palette on the desk. Its independent
 // draft is left intact when moving between boards or opening a viewer copy.
 const previewPalettes=new Map(),boardLights=new Map();
 const paletteNode=id=>Boards.active().nodes.find(n=>n.id===id&&n.type==='palette');
 const activePalettes=new Map();
 function deskPalette(){
  if(page!=='desk'||view.open)return;
  const board=Boards.active(),sources=board.nodes.filter(n=>n.type==='palette');
  if(sources.length<2)return sources[0];
  if(!activePalettes.has(board.id))activePalettes.set(board.id,read('palette.active.'+board.id,null));
  return sources.find(n=>n.id===activePalettes.get(board.id))||
   sources.find(n=>board.nodes.some(t=>t.type==='lamp'&&t.rig.paletteSource===n.id))||sources[0]
 }
 function followPalette(id){
  if(!paletteNode(id))return;
  const boardId=Boards.active().id;
  if(activePalettes.get(boardId)!==id){
   activePalettes.set(boardId,id);store('palette.active.'+boardId,id)
  }
 }
 function refreshColors(){
  palette?.recolor();lamp?.recolor();Boards.recolor()
 }
 function selectSwatch(source,index){
  const id=source==='floating'?palette.source():source;
  const node=paletteNode(id);
  if(node?.palette.colors[index]){
   followPalette(id);node.palette.index=index
  }else if(id==='floating')palette.select(index);
  refreshColors()
 }
 const paired=()=>joined.includes('palette')&&joined.includes('light');
 // Only collapse a board strip when the target is unambiguous.
 function boardPair(id){
  const nodes=Boards.active().nodes,group=nodes.find(n=>n.id===id)?.group;
  if(!group)return;
  const lamps=nodes.filter(n=>n.group===group&&n.type==='lamp');
  if(lamps.length!==1)return;
  const light=lamps[0],pal=paletteNode(light.rig.paletteSource);
  if(pal?.group===group&&(id===pal.id||id===light.id))return light.id
 }
 function paletteState(rig){
  const source=rig.paletteSource;
  if(source==='floating')return palette?.data();
  return previewPalettes.get(source)||paletteNode(source)?.palette
 }
 function paletteFor(rig){
  return paletteState(rig)?.colors||rig.palette
 }
 function palettePanel(embedded){
  const initial={colors:['#1e302f','#44665d','#88afa1','#ced9bf','#e9d6ae','#b28272','#755368','#473f55'],index:2};
  const nodeId=embedded?.node.id;
  let state=structuredClone(embedded?.node.palette||read('palette.v1',initial)),before=null,source=nodeId||'floating';
  const el=modulePanel('palette','色板',embedded?'':act('previous','Shuffle','切换原色板与副本'),`<div class="tfBody tfPal">
   <div class="tfRead">
    <div class="tfHex"><input type="color" aria-label="自定义颜色">
     <input type="text" spellcheck="false" maxlength="7" aria-label="HEX 色值">
     ${act('copyColor','Copy','复制 HEX 色值')}</div>
    ${act('sample','Pipette','吸管 · 从屏幕取色')}
    ${act('delColor','Trash2','移除当前颜色')}${act('newColor','Plus','添加颜色')}
   </div>
   <div class="tfSwatches" aria-label="我的色板"></div>
   </div><div class="tfActions"><button data-fcmd="toLamp">${ic('Sun',15)}接入试光</button>
   <button data-fcmd="palBoard">${ic(embedded?'Copy':'Plus',15)}${embedded?'复制色板':'加入参考板'}</button></div>`,embedded);
  const chips=$('.tfSwatches',el),hex=$('[type=text]',el),swatch=$('[type=color]',el),pick=$('[data-fcmd=sample]',el);
  const previous=$('[data-fcmd=previous]',el),apply=$('[data-fcmd=toLamp]',el),duplicate=$('[data-fcmd=palBoard]',el);
  const partner=()=>embedded?boardLights.get(boardPair(nodeId)):paired()?lamp:null;
  function targetLabel(){
   const target=partner()?.paintTarget();
   const label=target?'应用到'+target.name:'接入试光';
   if(apply.textContent!==label)apply.innerHTML=ic('Sun',15)+label;
   apply.disabled=!!target?.blocked;
   apply.title=target?.blocked||(target?'点色块直接上色，或应用当前选色':'选择白球试光模块')
  }
  function recolor(){
   targetLabel();
   if(before)return;
   const node=embedded?paletteNode(nodeId):deskPalette();
   const next=node?.id||'floating';
   if(embedded&&!node)return;
   const data=node?(previewPalettes.get(next)||node.palette):source!==next?read('palette.v1',initial):state;
   if(next!==source&&previous){
    previous.hidden=!!node||!read('palette.backup',null);
    duplicate.innerHTML=node?ic('Copy',15)+'复制色板':ic('Plus',15)+'加入参考板';
    duplicate.title=node?'正在编辑板上色板，点击创建独立副本':'放到当前参考板'
   }
   if(next===source&&(state===data||JSON.stringify(state)===JSON.stringify(data)))return;
   source=next;state=structuredClone(data);render()
  }
  const current=()=>state.colors[state.index],rgb=c=>c.match(/[a-f\d]{2}/ig).map(t=>parseInt(t,16)).join(', ');
  function render(){
   const c=current();swatch.value=c;hex.value=c.toUpperCase();
   swatch.title='点击调色 · RGB('+rgb(c)+')';
   if(chips.children.length!==state.colors.length){
    chips.innerHTML=state.colors.map((_,i)=>`<button data-chip="${i}"></button>`).join('');
    if(!embedded&&visible.has('palette'))place('palette')
   }
   [...chips.children].forEach((b,i)=>{
    const color=state.colors[i];b.style.background=color;b.setAttribute('aria-pressed',i===state.index);b.setAttribute('aria-label',color);b.title=color.toUpperCase()+' · RGB('+rgb(color)+')'
   });
   $('[data-fcmd=delColor]',el).disabled=state.colors.length<=1;
   $('[data-fcmd=newColor]',el).disabled=state.colors.length>=16
  }
  const begin=()=>{before??=structuredClone(state);followPalette(source)};
  function storeColors(){
   store('palette.v1',state);
   if(Boards.active().nodes.some(n=>n.rig?.paletteSource==='floating'))mini?.changed();
   refreshColors()
  }
  function commit(exchange){
   if(!before)return;
   previewPalettes.delete(source);
   const old=before,now=structuredClone(state);before=null;
   if(JSON.stringify(old)===JSON.stringify(now)){refreshColors();return}
   if(source!=='floating'){
    Boards.updatePalette(source,now);refreshColors();return
   }
   storeColors();
   const apply=(x,alt)=>{
    if(exchange===true){store('palette.backup',alt);previous.hidden=source!=='floating'||!alt}
    if(source!=='floating'){store('palette.v1',x);return}
    state=structuredClone(x);render();storeColors()
   };
   HistoryTY.push('编辑色板',()=>apply(old,now),()=>apply(now,old),'shelf')
  }
  function set(c){
   begin();state.colors[state.index]=c.toUpperCase();render();
   if(source!=='floating')previewPalettes.set(source,state);
   refreshColors()
  }
  swatch.oninput=()=>set(swatch.value);swatch.onchange=swatch.onblur=commit;
  hex.onfocus=()=>hex.select();
  hex.onchange=()=>{let str=hex.value.trim().replace(/^#/,'');if(str.length===3)str=str.split('').map(t=>t+t).join('');
   if(/^[\da-f]{6}$/i.test(str)){set('#'+str);commit()}else{render();notify('请输入 3 位或 6 位 HEX 色值')}};
  hex.onkeydown=ev=>{if(ev.key==='Enter')hex.blur();if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();hex.value=current();hex.blur()}};
  pick.onclick=async()=>{
   if(window.EyeDropper){
    try{const color=await new EyeDropper().open();set(color.sRGBHex);commit();return}catch(err){if(err.name==='AbortError')return}
   }
   swatch.click()
  };
  el.addEventListener('click',ev=>{
   const b=ev.target.closest('button');if(!b)return;
   const {chip,fcmd}=b.dataset;
   if(chip!=null){
    selectSwatch(source,+chip);
    partner()?.applyColor(state.colors[+chip]);return
   }
   if(fcmd==='newColor'||fcmd==='delColor'){
    begin();
    if(fcmd==='newColor'){state.colors.splice(state.index+1,0,current());state.index++}
    else{state.colors.splice(state.index,1);state.index=Math.max(0,state.index-1)}
    render();commit()
   }
   if(fcmd==='palBoard')Boards.addPalette(state);
   if(fcmd==='toLamp'){
    const light=partner();
    if(light)return light.applyColor(current());
    followPalette(source);refreshColors();usePalette(state,nodeId||'floating')
   }
   if(fcmd==='copyColor')copy(current().toUpperCase())
  });
  if(previous){
   previous.hidden=!read('palette.backup',null);
   previous.onclick=()=>{const alt=read('palette.backup',null);if(!alt)return;
    store('palette.backup',state);begin();state=alt;render();commit(true);notify('已切换色板')}
  }
  if(!embedded)window.addEventListener('storage',ev=>{
   if(ev.key!==key+'palette.v1'||!ev.newValue||before||source!=='floating')return;
   const data=read('palette.v1',null);
   if(!data?.colors?.length||!data.colors[data.index])return;
   state=data;render();lamp?.recolor();Boards.recolor();mini?.changed()
  });
  render();recolor();return {data:()=>state,source:()=>source,recolor,targetLabel,
   select(i){if(state.colors[i]){state.index=i;render()}},
   destroy(){if(before)previewPalettes.delete(source)},receive(colors,append){
   const next=append?state.colors.slice():[];
   const seen=new Set(next.map(c=>c.toUpperCase()));
   for(const c of colors){
    if(!append||!seen.has(c.toUpperCase()))next.push(c);
    seen.add(c.toUpperCase())
   }
   if(next.length>16){notify('色板最多容纳 16 色，可先将新配色单独存入参考板');return}
   if(!append&&(!state.refCopy||previous.hidden)){store('palette.backup',state);previous.hidden=false}
   begin();state={...state,colors:next,index:next.findIndex(c=>c.toUpperCase()===colors[0].toUpperCase())};
   if(!append)state.refCopy=true;
   render();commit();
   notify(append?'已加入悬浮色板':'已打开配色副本 · 可在标题栏切回原色板')
  }}
 }

 // A board undo may rebuild a widget. Keep selection separate from the rendered rig.
 const lightTargets=new Map();
 function lightPanel(embedded){
  const lights=[
   {name:'主光',index:0,bit:2,axis:'az',vertical:'el',hint:'左右拖球调方位，上下调高度'},
   {name:'环境',index:1,bit:1,axis:'rotation',hint:'左右拖球旋转 HDR 环境'},
   {name:'补光',index:3,bit:4,axis:'bounceAz',vertical:'bounceEl',hint:'左右拖球调方位，上下调仰角'},
   {name:'勾边',index:2,bit:8,axis:'rimAz',hint:'左右拖球，沿轮廓转动勾边光'}
  ];
  const nodeId=embedded?.node.id;
  function settings(data={}){
   const r={hdrId:null,rotation:0,az:-40,el:36,soft:24,ratio:2,ev:0,bounce:0,bounceAz:55,bounceEl:15,bounceRange:70,rim:0,colors:Array(4).fill('#ffffff'),enabled:15,...structuredClone(data)};
   // Capture the previous automatic side once. Later key-light edits leave the rim alone.
   r.rimAz??=Math.sin(r.az*Math.PI/180)<0?34:-34;
   return r
  }
  const row=(k,name,min,max,unit='°',step=1)=>`<label><span>${name.replace(/^(主光|环境|补光|勾边)/,'')}</span><input data-knob="${k}" data-unit="${unit}" type="range" aria-label="白球${name}" min="${min}" max="${max}" step="${step}"><output></output></label>`;
  const el=modulePanel('light','白球试光',(embedded?'':act('previous','Shuffle','切换原试光与副本'))+act('overview','Rows3','显示全部参数')+act('palette','Palette','载入色板')+act('reset','RotateCcw','还原为中性白光'),
   `<div class="tfOrb"><canvas tabindex="0" aria-label="白球试光"></canvas><span></span></div>
    <div class="tfLightBar">
    <div class="tfColors" role="group" aria-label="灯光颜色和开关">${lights.map(({name,index,bit})=>`
     <div data-lamp="${index}">
      <input type="color" data-tint="${index}" aria-label="白球${name}颜色">
      ${index===1?'<button type="button" data-fcmd="mapTint" aria-label="更换 HDR 环境" aria-haspopup="dialog" hidden></button>':''}
      <button type="button" data-light="${index}" title="选中${name}，用于拖球和上色">${name}</button>
      <button type="button" role="switch" data-bit="${bit}" aria-label="${name}开关"><i></i></button>
     </div>`).join('')}</div>
    <div class="tfLink" hidden><div class="tfChips" role="group"></div>${act('unlink','X','断开色板关联')}</div>
    </div>
    <div class="tfBody tfSettings" role="region" aria-label="试光参数">
    <div data-controls="0">${row('az','主光方位',-180,180)}${row('el','主光高度',3,88)}${row('soft','主光柔和度',1,55)}</div>
    <div data-controls="1">
     <div class="tfEnvironment">
      <div class="tfSource" role="group" aria-label="环境光来源">
       <button data-fcmd="solid" aria-pressed="true">纯色</button>
       <button data-fcmd="hdr" aria-pressed="false" aria-haspopup="dialog" title="打开 HDR 素材库">HDR</button>
      </div>
      <div class="tfStep" hidden>${act('hdrPrev','ChevronLeft','上一个环境光')}
       <button data-fcmd="hdrSelect" aria-haspopup="dialog"><img alt=""><span></span></button>
       ${act('hdrNext','ChevronRight','下一个环境光')}</div>
     </div>
     ${row('rotation','环境旋转',0,360)}${row('ratio','环境亮度',-6,1,' EV',.1)}
    </div>
    <div data-controls="3">${row('bounce','补光强度',0,100,'%')}${row('bounceAz','补光方位',-180,180)}${row('bounceEl','补光仰角',-90,90)}${row('bounceRange','补光范围',1,100,'%')}</div>
    <div data-controls="2">${row('rim','勾边强度',0,150,'%')}${row('rimAz','勾边方位',-180,180)}</div>
    <div class="tfExposure" title="同时调整所有灯光的曝光">${row('ev','全局曝光',-3,3,' EV',.1)}</div>
    </div>
    <div class="tfActions">
     <button data-fcmd="snap" title="将白球作为静态图片加入参考板">${ic('Camera',15)}保存白球快照</button>
     <button data-fcmd="add">${ic('Plus',15)}${embedded?'复制白球':'保存可调白球'}</button>
    </div>`,embedded);
  const canvas=$('canvas',el),renderer=ATYLab.reference(canvas),add=$('[data-fcmd=add]',el),snapshot=$('[data-fcmd=snap]',el);
  let rig=settings(embedded?.node.rig||read('float.rig',{})),target=null,raf,quality,drag,before;
  const firstLight=()=>lights.find(light=>rig.enabled&light.bit)||lights[0];
  let active=lights.find(light=>light.index===lightTargets.get(nodeId))||firstLight();
  const mapUI=$('.tfStep',el),mapButton=$('[data-fcmd=hdrSelect]',el),solid=$('[data-fcmd=solid]',el),hdr=$('[data-fcmd=hdr]',el),env=$('[data-fcmd=mapTint]',el);
  let loaded=null,requested=null,error=false;
  const strip=$('.tfLink',el),chips=$('.tfChips',el),body=$('.tfSettings',el);
  const knobs=$$('[data-knob]',body);
  const overview=$('[data-fcmd=overview]',el);
  let showAll=read('light.overview',false);
  $('[data-knob=bounceEl]',body).parentElement.title='负值从下方补光，0° 为水平，正值从上方补光';
  $('[data-knob=bounceRange]',body).parentElement.title='向左收窄到局部，向右扩大受光面';
  $('[data-knob=rimAz]',body).parentElement.title='0° 在正上方，负值向左，正值向右，±180° 在正下方';
  for(const light of lights){
   light.cell=$('[data-lamp="'+light.index+'"]',el);
   light.tint=$('[data-tint]',light.cell);
   light.power=$('[data-bit]',light.cell);
   light.nameButton=$('[data-light]',light.cell);
   light.group=$('[data-controls="'+light.index+'"]',body);
   light.group.insertAdjacentHTML('afterbegin','<strong class="tfGroupName">'+light.name+'</strong>')
  }
  const on=()=>!!(rig.enabled&active.bit);
  const mapped=()=>active.index===1&&rig.hdrId!=null;
  function axis(){
   if(!on())return null;
   if(active.index===1&&(!mapped()||loaded?.id!==rig.hdrId))return null;
   return active.axis
  }
  const canPaint=()=>on()&&!mapped();
  $('[data-knob=ratio]',body).parentElement.title='相对主光基准，向右调亮环境。主光开关不影响此值。';
  const showing=()=>!dead&&(embedded?el.isConnected:visible.has('light'));
  let dead=false;
  function paintTarget(){
   return {name:active.name,blocked:!on()?'请先开启'+active.name:mapped()?'请先切换为纯色':''}
  }
  function applyColor(color){
   if(!canPaint()||!color||dead)return;
   commit();begin();rig.colors[active.index]=color;refresh();commit()
  }
  const paletteButton=$('[data-fcmd=palette]',el);
  function recolor(){
   const data=paletteState(rig),colors=data?.colors||rig.palette;
   const docked=!embedded&&paired(),shared=embedded&&boardPair(nodeId);
   strip.hidden=!colors?.length||!!rig.paletteHidden||docked||!!shared;
   const expanded=docked?!panels.palette.classList.contains('tfFold'):!strip.hidden;
   paletteButton.hidden=!!shared;
   paletteButton.setAttribute('aria-pressed',expanded);
   paletteButton.title=expanded?'隐藏色板':colors?.length||docked?'显示色板':'接入色板';
   paletteButton.setAttribute('aria-label',paletteButton.title);
   if(!embedded)palette?.targetLabel();
   if(strip.hidden)return;
   const {blocked}=paintTarget();
   const signature=colors.join('')+active.index+blocked+'/'+data?.index;
   if(chips.dataset.key===signature)return;
   chips.dataset.key=signature;
   chips.setAttribute('aria-label',blocked||'色板应用到'+active.name);
   chips.innerHTML=colors.map((color,i)=>`<button type="button" data-paint="${i}" style="background-color:${e(color)}" aria-pressed="${data?.index===i}" aria-label="应用 ${e(color)} 到${active.name}" title="${blocked||e(color)}" ${blocked?'disabled':''}></button>`).join('')
  }
  function colors(data,source){
   commit();begin();rig.palette=structuredClone(data.colors);rig.paletteSource=source;
   delete rig.paletteHidden;followPalette(source);palette?.recolor();
   if(embedded&&source==='floating')rig.paletteMode='explicit';else delete rig.paletteMode;
   refresh();commit()
  }
  function togglePalette(){
   if(!embedded&&paired())return $('[data-fcmd=fold]',panels.palette).click();
   if(paletteFor(rig)?.length){
    commit();begin();
    if(rig.paletteHidden)delete rig.paletteHidden;else rig.paletteHidden=true;
    recolor();commit();return
   }
   const list=embedded?Boards.active().nodes.filter(n=>n.type==='palette'):[];
   if(!list.length)return colors(palette.data(),'floating');
   if(list.length===1)return colors(list[0].palette,list[0].id);
   const options=list.map((n,i)=>({name:'板上色板 '+(i+1),id:n.id,data:n.palette}));
   pop(panelHead('选择要同步的色板','Palette')+'<div class="pbody tfTargets">'+options.map(({name,data,id},i)=>
    `<button data-source="${i}">${name}<span class="tfSamples">${data.colors.slice(0,8).map(c=>`<i style="background:${e(c)}"></i>`).join('')}</span><small>${data.colors.length} 色</small>${id===rig.paletteSource?ic('Check',15):''}</button>`
   ).join('')+'</div>');
   $('.tfTargets',panel).onclick=ev=>{
    const b=ev.target.closest('[data-source]');if(!b)return;
    const selected=options[+b.dataset.source];panel.close();colors(selected.data,selected.id)
   }
  }
  function selectMap(id){
   if(!(rig.enabled&1))return;
   chooseLight(1);commit();begin();
   rig.hdrId=id;
   requested=null;error=false;refresh();commit()
  }
  function picker(){
   const maps=ATYLab.environments();
   let favorites=false;
   pop(panelHead('HDR 素材库','Globe')+`<div class="tyPick tfPicker">
    <div><input type="search" placeholder="搜索环境光、场景或标签" aria-label="搜索 HDR 素材">
     <button type="button" class="btn" aria-pressed="false">${ic('Heart',15)}收藏</button>
     <small aria-live="polite"></small></div>
    <section aria-label="环境光缩略图"></section></div>`,'tySelector');
   const host=$('.tfPicker section',panel),search=$('.tfPicker input',panel),filter=$('.tfPicker button',panel);
   function results(){
    const terms=search.value.split(/\s+/).map(normal).filter(Boolean);
    const options=maps.filter(a=>(!favorites||liked.has(a.id))&&terms.every(t=>normal([a.title,a.name,a.file,...a.tags].join(' ')).includes(t)));
    $('.tfPicker small',panel).textContent=options.length+' 项';
    host.innerHTML=options.map(a=>`<button type="button" data-env="${e(a.id)}" aria-pressed="${rig.hdrId===a.id}" title="${e(a.title)}">
     <img loading="lazy" src="${e(assetUrl(a,true))}" alt=""><span>${e(a.title)}</span>
     ${rig.hdrId===a.id?ic('Check',16):''}</button>`).join('')||
     `<p>${!maps.length?'暂无可试光的 HDR 素材':favorites&&!search.value?'还没有收藏环境光':'没有匹配的环境光'}</p>`;
    host.scrollTop=0
   }
   filter.onclick=()=>{favorites=!favorites;filter.setAttribute('aria-pressed',favorites);results()};
   search.oninput=results;
   search.onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();$('button',host)?.click()}};
   host.onclick=ev=>{
    const option=ev.target.closest('[data-env]');if(!option)return;
    const a=item(option.dataset.env);if(!ATYLab.available(a))return notify('该环境光已移除');
    panel.close();selectMap(a.id)
   };
   results();search.focus({preventScroll:true});
   $('button[aria-pressed=true]',host)?.scrollIntoView({block:'nearest'})
  }
  function mapControls(){
   const id=rig.hdrId,use=id!=null,a=use?item(id):null;
   mapUI.hidden=!use;solid.setAttribute('aria-pressed',!use);hdr.setAttribute('aria-pressed',use);
   env.hidden=!use;
   $('[data-knob=rotation]',body).parentElement.hidden=!use;
   hdr.textContent=use?'HDR':'HDR 素材库';
   if(!use){requested=null;loaded=null;error=false;env.style.removeProperty('--hdrImg');return}
   const src=a&&ATYLab.available(a)?assetUrl(a,true):'';
   if(src){
    if($('img',mapButton).getAttribute('src')!==src)$('img',mapButton).src=src;
    env.style.setProperty('--hdrImg','url("'+src+'")')
   }else env.style.removeProperty('--hdrImg');
   $('img',mapButton).hidden=!src;
   mapButton.title=env.title=(a?.title||'环境光')+' · 更换 HDR';
   const loading=!!(rig.enabled&1)&&!error&&loaded?.id!==id;
   $('span',mapButton).textContent=error?'载入失败，重新选择':loading?'正在载入…':a?.title||'环境光';
   mapUI.classList.toggle('tfError',error);
   mapUI.setAttribute('aria-busy',loading)
  }
  function fetchMap(){
   const id=rig.hdrId;
   if(id==null||!(rig.enabled&1)||loaded?.id===id||requested?.id===id||error||!showing())return;
   const ticket=requested={id};loaded=null;
   ATYLab.environment(id).then(data=>{
    if(requested!==ticket||rig.hdrId!==id)return;
    loaded=data;error=false;mapControls();controls();check();paint()
   }).catch(()=>{
    if(requested!==ticket)return;
    error=true;mapControls();controls();check();paint();
    if(rig.enabled&1)notify('环境光不可用，暂用纯色预览')
   })
  }
  function paint(fast=false){
   if(!showing())return;
   fetchMap();
   cancelAnimationFrame(raf);clearTimeout(quality);
   raf=requestAnimationFrame(()=>{
    if(!showing()||!canvas.clientWidth)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    // At larger board scales, resolve the sphere at screen resolution once interaction stops.
    const scale=Math.min((+el.style.zoom||1)*devicePixelRatio,1260/w,850/h);
    const pixels=!fast&&scale>1.65?[Math.round(w*scale),Math.round(h*scale)]:undefined;
    renderer.draw({...rig,hdr:loaded?.id===rig.hdrId?loaded:null},fast,pixels)
   });
   if(fast)quality=setTimeout(()=>paint(),135)
  }
  function check(){
   if(target&&!Boards.active().nodes.some(n=>n.id===target))target=null;
   const cmd=embedded?'复制白球':target?'更新白球':'保存可调白球';
   if(add.textContent!==cmd)add.innerHTML=ic(target?'Check':'Plus',15)+cmd;
   add.disabled=snapshot.disabled=!!(rig.enabled&1)&&rig.hdrId!=null&&loaded?.id!==rig.hdrId;
   add.title=(embedded?cmd:target?cmd:'加入参考板后可继续调光')+' · '+Boards.active().name
  }
  function slider(input){
   const k=input.dataset.knob,min=+input.min,max=+input.max;
   // Stored ratio is log2(key / environment). Show gain so right always brightens the environment.
   const value=k==='ratio'?-rig.ratio:rig[k];
   input.value=value;
   const label=Number(value).toFixed(+input.step===1?0:1)+input.dataset.unit;
   input.nextElementSibling.textContent=label;input.setAttribute('aria-valuetext',label);
   input.style.setProperty('--amount',100*(value-min)/(max-min)+'%')
  }
  function controls(){
   const {name,index}=active,enabled=on(),useMap=mapped(),motion=axis();
   body.classList.toggle('tfOverview',showAll);
   overview.setAttribute('aria-pressed',showAll);
   overview.title=showAll?'只显示当前灯的参数':'显示全部参数';
   overview.setAttribute('aria-label',overview.title);
   for(const light of lights){
    const {cell,tint,power,nameButton,group}=light,lit=!!(rig.enabled&light.bit);
    cell.classList.toggle('off',!lit);
    nameButton.setAttribute('aria-pressed',light===active);
    power.setAttribute('aria-checked',lit);power.title=(lit?'关闭':'开启')+light.name;
    tint.hidden=light.index===1&&rig.hdrId!=null;tint.disabled=!lit||tint.hidden;
    tint.value=rig.colors[light.index];tint.title=light.name+'颜色 · '+tint.value.toUpperCase();
    group.hidden=!showAll&&light!==active;
    group.classList.toggle('tfCurrent',light===active&&lit);
    group.classList.toggle('tfMuted',!lit);
    for(const input of $$('input,button',group)){
     input.disabled=group.hidden||!lit||(input.dataset.knob==='rotation'&&(rig.hdrId==null||loaded?.id!==rig.hdrId))
    }
   }
   env.disabled=!(rig.enabled&1);
   $('[data-knob=ev]',body).disabled=!rig.enabled;
   for(const input of knobs)slider(input);
   const zero=index===3&&!rig.bounce||index===2&&!rig.rim;
   let tip=active.hint;
   if(!enabled)tip=name+'已关闭';
   else if(zero)tip='调高强度后可见'+name+'效果';
   else if(index===1&&!useMap)tip='纯色环境没有方向';
   else if(useMap&&!motion)tip=error?'请更换 HDR 或切回纯色':'正在载入 HDR…';
   for(const key of ['bounce','rim'])$('[data-knob='+key+']',body).classList.toggle('tfZero',!rig[key]);
   $('.tfOrb span',el).textContent=tip;
   canvas.dataset.axis=motion||'';canvas.tabIndex=motion?0:-1;
   canvas.setAttribute('aria-disabled',!motion);
   canvas.setAttribute('aria-label',name+' · '+tip+(motion?'，也可使用方向键':''));
   recolor()
  }
  function chooseLight(index){
   const choice=lights.find(light=>light.index===index);
   if(!choice||drag||choice===active)return;
   commit();active=choice;
   if(embedded){
    lightTargets.set(nodeId,index);
    if(boardPair(nodeId))Boards.recolor()
   }
   controls();if(!showAll)body.scrollTop=0
  }
  function refresh(fast=false){
   mapControls();controls();check();paint(fast)
  }
  function moveLight(k){
   slider($('[data-knob='+k+']',body));
   if(active.vertical)slider($('[data-knob='+active.vertical+']',body));
   paint(true)
  }
  const clone=()=>structuredClone(rig);
  function begin(){before??=clone()}
  function commit(exchange){
   if(!before)return;
   const old=before,now=clone(),id=target;before=null;
   if(JSON.stringify(old)===JSON.stringify(now))return;
   if(embedded){embedded.save('rig',now);paint();return}
   const restore=(s,alt)=>{
    if(exchange===true){store('light.backup',alt);previous.hidden=!alt}
    target=id;requested=null;error=false;rig=structuredClone(s);store('float.rig',rig);refresh()
   };
   HistoryTY.push('白球试光',()=>restore(old,now),()=>restore(now,old),'shelf');
   store('float.rig',rig);paint()
  }
  // Switches only mute their own light. A direct edit also targets the ball and linked palette.
  body.addEventListener('focusin',ev=>{
   const group=ev.target.closest('[data-controls]');
   if(group&&ev.target.matches('input[type=range]:enabled'))chooseLight(+group.dataset.controls)
  });
  el.addEventListener('input',ev=>{
   const input=ev.target,{knob,tint}=input.dataset;
   if(input.disabled||(!knob&&tint===undefined))return;
   const value=input.value;
   if(tint!==undefined)chooseLight(+tint);
   else if(knob!=='ev')chooseLight(+input.closest('[data-controls]').dataset.controls);
   begin();
   if(knob)rig[knob]=knob==='ratio'?-value:+value;
   else if(canPaint())rig.colors[+tint]=value;
   refresh(true)
  });
  el.addEventListener('change',commit);el.addEventListener('focusout',ev=>{if(ev.target.matches('input'))commit()});
  el.addEventListener('click',ev=>{
   const b=ev.target.closest('button');if(!b)return;
   const {fcmd,light,bit}=b.dataset;
   if(b.disabled||drag)return;
   if(light!==undefined||fcmd==='overview'){
    if(fcmd==='overview'){
     showAll=!showAll;store('light.overview',showAll);controls();body.scrollTop=0
    }else chooseLight(+light);
    const group=active.group,top=group.offsetTop,base=body.scrollTop;
    if(top<base||top+group.offsetHeight>base+body.clientHeight)body.scrollTop=top;
    return
   }
   if(fcmd==='palette')return togglePalette();
   if(fcmd==='unlink'){begin();delete rig.palette;delete rig.paletteSource;delete rig.paletteMode;delete rig.paletteHidden;refresh();commit();return}
   if(b.dataset.paint!==undefined){
    if(!canPaint())return;
    const index=+b.dataset.paint,color=paletteFor(rig)[index];
    selectSwatch(rig.paletteSource,index);applyColor(color);return
   }
   if(fcmd==='hdr'||fcmd==='hdrSelect'||fcmd==='mapTint')return picker();
   if(fcmd==='solid')return selectMap(null);
   if(fcmd==='hdrPrev'||fcmd==='hdrNext'){
    const maps=ATYLab.environments(),i=maps.findIndex(a=>a.id===rig.hdrId);
    if(maps.length)selectMap(maps[(i+(fcmd==='hdrNext'?1:-1)+maps.length)%maps.length].id);
    return
   }
   if(bit||fcmd==='reset'){
    begin();
    if(bit)rig.enabled^=+bit;
    else rig=settings({refCopy:rig.refCopy});
    refresh();commit();return
   }
   if(fcmd==='snap'){
    commit();
    const c=document.createElement('canvas');
    ATYLab.reference(c).draw({...rig,hdr:rig.hdrId==null?null:loaded},false,[1152,720]);
    Boards.snapshot(c);return
   }
   if(fcmd==='add'){
    commit();check();
    if(target&&!embedded)Boards.ball(rig,target);
    else Boards.addLamp({...rig,palette:paletteFor(rig)})
   }
  });
  // Keep ordinary wheel events inside the lamp, including at both scroll limits.
  // The board still supports zoom over its background, the grip or with Ctrl.
  el.addEventListener('wheel',ev=>{
   if(ev.ctrlKey||ev.metaKey||ev.target.closest('.tfGrip,.tfCorner'))return;
   ev.stopPropagation();
   if(body.contains(ev.target)&&body.scrollHeight>body.clientHeight)return;
   ev.preventDefault();
   body.scrollTop+=ev.deltaY*(ev.deltaMode===1?16:ev.deltaMode===2?body.clientHeight:1)
  },{passive:false});
  function horizontal(k,v){
   if(k==='rotation')return v>=0&&v<=360?v:((v%360)+360)%360;
   if((k==='bounceAz'||k==='rimAz')&&(v>180||v< -180))return ((v+180)%360+360)%360-180;
   return bound(v,-180,180)
  }
  function vertical(v){
   const input=$('[data-knob='+active.vertical+']',body);
   rig[active.vertical]=bound(Math.round(v),+input.min,+input.max)
  }
  canvas.onpointerdown=ev=>{
   const k=axis();
   if(ev.button!==0||!ev.isPrimary||drag||!k)return;
   // Finish a focused slider's edit before beginning a separate ball drag.
   canvas.focus({preventScroll:true});
   const {width,height}=canvas.parentElement.getBoundingClientRect();
   begin();drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,k,start:rig[k],el:rig[active.vertical],width,height};
   canvas.setPointerCapture(ev.pointerId)
  };
  canvas.onpointermove=ev=>{
   if(drag?.id!==ev.pointerId||axis()!==drag.k)return;
   const {k,start,x,y,width,height}=drag;
   rig[k]=horizontal(k,Math.round(start+(ev.clientX-x)*180/width));
   if(active.vertical)vertical(drag.el+(y-ev.clientY)*(k==='az'?100:180)/height);
   moveLight(k)
  };
  canvas.onlostpointercapture=()=>{drag=null;commit()};
  canvas.onkeydown=ev=>{
   if(!ev.key.startsWith('Arrow'))return;
   ev.preventDefault();ev.stopPropagation();
   const k=axis(),dx=ev.key==='ArrowRight'?1:ev.key==='ArrowLeft'?-1:0;
   if(!k||drag||(!dx&&!active.vertical))return;
   begin();const n=ev.shiftKey?10:1;
   if(dx)rig[k]=horizontal(k,rig[k]+dx*n);
   else vertical(rig[active.vertical]+(ev.key==='ArrowDown'?-n:n));
   moveLight(k)
  };
  canvas.onkeyup=commit;canvas.onblur=commit;
  const resize=new ResizeObserver(()=>paint());
  // Some WebKit versions reject the device-pixel box during registration.
  try{resize.observe(canvas,{box:'device-pixel-content-box'})}
  catch(error){
   if(!(error instanceof TypeError))throw error;
   resize.observe(canvas)
  }
  refresh();
  const previous=$('[data-fcmd=previous]',el);
  function receive(data,swap=false){
   commit();
   if(swap||!rig.refCopy||previous.hidden){store('light.backup',rig);previous.hidden=false}
   target=null;begin();requested=null;error=false;rig=settings(data);
   if(!swap)rig.refCopy=true;
   active=firstLight();body.scrollTop=0;
   refresh();commit(swap);
   notify(swap?'已切换试光':'已载入试光副本 · 可在标题栏切回原试光')
  }
  if(previous){previous.hidden=!read('light.backup',null);previous.onclick=()=>receive(read('light.backup',{}),true)}
  if(embedded){
   boardLights.set(nodeId,{paintTarget,applyColor});
   if(boardPair(nodeId))Boards.recolor()
  }
  return {paint,check,colors,recolor,receive,paintTarget,applyColor,destroy(){dead=true;boardLights.delete(nodeId);requested=null;resize.disconnect();clearTimeout(quality);cancelAnimationFrame(raf)},library(){
   if(rig.hdrId==null)return;
   if(!ATYLab.available(item(rig.hdrId)))loaded=null;
   requested=null;error=false;refresh()
  },edit(n){
   commit();target=n.id;requested=null;error=false;rig=settings(n.rig);
   active=firstLight();body.scrollTop=0;
   if(el.classList.contains('tfFold'))$('[data-fcmd=fold]',el).click();
   refresh();show('light')
  }}
 }
 function bindCat(el,signal){
  if(reduced())return;
  const wrap=$('span',el);
  function follow(ev){
   if(el.parentElement.hidden)return;
   const r=el.getBoundingClientRect();
   const u=bound((ev.clientX-r.x-r.width/2)/200,-1,1),v=bound((ev.clientY-r.y-r.height/2)/170,-1,1);
   wrap.style.transform=`translate(${u*3}px,${Math.min(0,v*3)}px) rotate(${u*6}deg)`
  }
  document.addEventListener('pointermove',follow,{signal,passive:true});
  el.addEventListener('click',()=>{
   el.classList.remove('tfPurr');void el.offsetWidth;el.classList.add('tfPurr');
   setTimeout(()=>el.classList.remove('tfPurr'),880)
  },{signal})
 }
 function makeTop(){
  const b=document.createElement('button');b.id='tyUp';b.type='button';b.title='回到顶部';b.setAttribute('aria-label',b.title);
  b.innerHTML=ic('ChevronUp',16)+TY.cat();document.body.append(b);
  const state=()=>{
   const on=scrollY>Math.min(460,innerHeight*.55)&&!document.body.classList.contains('onDesk');
   b.classList.toggle('tfUp',on);b.tabIndex=on?0:-1
  };
  b.onclick=()=>{
   b.classList.add('tfGo');scrollTo({top:0,behavior:reduced()?'instant':'smooth'});
   setTimeout(()=>b.classList.remove('tfGo'),650)
  };
  window.addEventListener('scroll',state,{passive:true});window.addEventListener('resize',state);state();return state
 }
 function init(){
  $('#compareDesk').insertAdjacentHTML('afterend',`<div class="tfLaunch">${switches(true)}</div>`);
  document.body.append(rack);new ResizeObserver(positionGroup).observe(rack);
  mini=boardPanel();palette=palettePanel();lamp=lightPanel();returnTop=makeTop();
  document.addEventListener('click',ev=>{
   const k=ev.target.closest('button[data-float]')?.dataset.float;
   
   if(k==='desktop')mini.launch();
   if(k==='board'||k==='light'||k==='palette')show(k,!visible.has(k))
  });
  new MutationObserver(sync).observe(view,{childList:true,attributes:true,attributeFilter:['open']});
  window.addEventListener('resize',()=>{for(const k of visible)place(k)});
  window.addEventListener('hashchange',()=>{sync();returnTop()});
  sync()
 }
 function reveal(k){
  show(k);const el=panels[k];
  if(el.classList.contains('tfFold'))$('[data-fcmd=fold]',el).click();
  if(joined.includes(k))el.scrollIntoView({inline:'nearest',block:'nearest'})
 }
 return {init,switches,bindCat,sync,paletteFor,
  receiveColors(colors,append=false){reveal('palette');palette.receive(colors,append)},
  receiveLight(data){reveal('light');lamp.receive(data)},
  module(opts){return opts.node.type==='lamp'?lightPanel(opts):palettePanel(opts)},library(){lamp?.library();mini?.changed()},changed(){palette?.recolor();lamp?.check();lamp?.recolor();mini?.changed()},editBall(n){lamp.edit(n)}}
})();

