'use strict';
// Boards only store references, layout and hand-drawn geometry. Local drop files stay in IndexedDB.
const Boards=(()=>{
 const fresh=(name='参考板 01')=>({id:crypto.randomUUID(),name,nodes:[],bg:1}),list=read('desks',null)||[fresh()];
 // Shared by hit testing, live widgets and their static PNG previews.
 const widgetWidth=312,lampHeight=656,boardGap=16;
 const paletteHeight=count=>count>8?220:184;
 function fitPalette(n){n.h=n.w*paletteHeight(n.palette.colors.length)/widgetWidth}
 // Older board copies kept a link to the floating palette even when its
 // editable board copy had become the only palette on that board.
 function syncBoardPalettes(b,prev){
  const sources=b.nodes.filter(n=>n.type==='palette');
  for(const n of b.nodes){
   if(n.type!=='lamp')continue;
   const r=n.rig;
   if(!r.paletteSource&&!r.palette?.length)continue;
   let source=sources.find(p=>p.id===r.paletteSource);
   if(!source&&r.paletteSource&&r.paletteSource!=='floating'){
    const removed=prev?.nodes.find(p=>p.type==='palette'&&p.id===r.paletteSource);
    if(removed){
     r.palette=removed.palette.colors.slice();
     delete r.paletteSource;r.paletteMode='snapshot'
    }
    continue
   }
   if(!source&&!r.paletteMode){
    const candidates=sources.length===1?sources:n.group?sources.filter(p=>p.group===n.group):[];
    if(candidates.length===1)source=candidates[0]
   }
   if(source){
    r.paletteSource=source.id;
    r.palette=source.palette.colors.slice();
    delete r.paletteMode
   }
  }
 }
 function fitPalettes(boards){
  for(const b of boards){
   for(const n of b.nodes){
    if(n.type==='palette')fitPalette(n);
    if(n.type==='lamp')n.h=n.w*lampHeight/widgetWidth
   }
   syncBoardPalettes(b)
  }
 }
 fitPalettes(list);
 const live=()=>list.filter(b=>!b.removedAt),trash=()=>list.filter(b=>b.removedAt).sort((a,b)=>b.removedAt-a.removedAt);
 const active=id=>live().find(b=>b.id===id)||live().at(-1)||fresh('新参考板');
 let board=active(read('activeDesk','')),ui=null,db;
 const uid=()=>crypto.randomUUID();
 const save=()=>{try{localStorage.setItem(key+'desks',JSON.stringify(list));store('activeDesk',board.id);FloatTY.changed();return true}catch{notify('浏览器空间不足，请导出参考板');return false}};
 function choose(id){if(id==='new'){create();return}board=active(id);save();if(ui)mount()}
 function create(){
  const previous=board;
  let i=live().length+1;const title=()=>'参考板 '+String(i).padStart(2,'0');
  while(live().some(n=>n.name===title()))i++;
  const n=fresh(title());
  const swap=on=>{
   if(on){if(!list.includes(n))list.push(n);board=n}
   else{const i=list.indexOf(n);if(i>=0)list.splice(i,1);board=previous}
   save();if(ui)mount();else if(page==='home')render()
  };
  swap(true);HistoryTY.push('新建参考板',()=>swap(false),()=>swap(true),'board')
 }
 // Keep the board and its IndexedDB references intact in the recycle bin.
 function setRemoved(b,remove){
  if(!list.includes(b)||!!b.removedAt===remove)return;
  const previous=board;
  function apply(drop,undo){
   const selected=board,stamp=b.removedAt;
   if(drop){b.removedAt=Date.now();if(board===b)board=active(null)}
   else{delete b.removedAt;if(!list.includes(board)||ui)board=b}
   if(undo)board=previous;
   if(!save()){
    if(stamp)b.removedAt=stamp;else delete b.removedAt;board=selected;
    throw Error('存储空间不足，参考板未改动')
   }
   if(ui)mount();else if(page==='home')render()
  }
  apply(remove,false);
  HistoryTY.push(remove?'删除参考板':'恢复参考板',()=>apply(!remove,true),()=>apply(remove,false),'board');
  notify(remove?'参考板已移至回收站 · Ctrl + Z 撤销':'参考板已恢复')
 }
 function removeBoard(id){
  const b=live().find(b=>b.id===id);if(!b)return;
  pop(panelHead('删除参考板','Trash2')+`<div class="pbody tyRemove">
   <p>将「<strong>${e(b.name)}</strong>」移至回收站？</p>
   <p>板内有 ${b.nodes.length} 项，原图会保留。可在设置的回收站恢复。</p>
   <div class="actions bottom"><button class="btn" data-action="close">取消</button><button class="btn danger" data-remove-desk>移至回收站</button></div></div>`);
  $('[data-remove-desk]',panel).onclick=()=>{panel.close();if(list.includes(b))setRemoved(b,true);else notify('参考板已在其他窗口更新，请重试')};
  $('.tyRemove [data-action=close]',panel).focus()
 }
 function recover(id){const b=trash().find(b=>b.id===id);if(b)setRemoved(b,false)}
 function cards(){return live().slice(-5).reverse().map(b=>{
  const n=b.nodes.find(n=>n.ref!==undefined&&item(n.ref));return `<div class="tyBoardCard"><button data-startboard="${b.id}">${n?`<img src="${e(assetUrl(item(n.ref),true))}" alt="">`:TY.cat()}<span>${e(b.name)}<small>${b.nodes.length} 项</small></span></button><button class="tyRemoveBoard" data-delete-board="${b.id}" title="删除参考板" aria-label="删除参考板 · ${e(b.name)}">${ic('Trash2',16)}</button></div>`
 }).join('')+'<button data-startboard="new">'+ic('Plus',20)+'新建参考板</button>'}
 const clone=x=>structuredClone(x);
 function change(b,prev,name){
  syncBoardPalettes(b,prev);
  const next=clone(b);if(JSON.stringify(next)===JSON.stringify(prev)||b.removedAt)return;
  if(!list.includes(b))list.push(b);
  if(ui)$('[data-btool=removeBoard]',main).disabled=false;
  const restore=data=>{Object.assign(b,clone(data));save();if(ui){if(board!==b){board=b;save();mount()}else ui.reset()}if(page==='home')render()};
  HistoryTY.push(name,()=>restore(prev),()=>restore(next),ui?'board':'shelf');save();ui?.draw();
  // The assistant can add from the dashboard without navigating to the board.
  const shelf=page==='home'&&$('.tyBoards',main);
  if(shelf)shelf.innerHTML=cards();if(page==='home')main.dispatchEvent(new Event('ty:board-updated'))
 }
 function size(w,h){const r=Math.min(360/(w||1),296/(h||1));return {w:w*r,h:h*r}}
 function nodeFor(a){const [w,h]=a.dim||[800,600];return {id:uid(),ref:a.id,...size(w,h),angle:0}}
 function insert(b,ns,where){
  if(!ns.length)return;
  const prev=clone(b),last=b.nodes.at(-1);
  let x=where?.x??(last?Math.max(...b.nodes.map(v=>v.x+(v.angle%180?v.h:v.w)/2))+ns[0].w/2+boardGap:0),y=where?.y??(last?last.y:0);
  for(const [i,n] of ns.entries()){n.x=x;n.y=y;x+=(n.w+(ns[i+1]?.w||0))/2+boardGap;b.nodes.push(n)}
  change(b,prev,'添加素材');if(b===board)ui?.select(ns.map(n=>n.id),!where)
 }
 function add(id){const a=item(id);if(!a||isDeleted(a))return;
  insert(board,[nodeFor(a)]);notify('已加入「'+board.name+'」');TY.purr()}
 async function storage(k,blob){
  if(!db)db=new Promise((resolve,reject)=>{const r=indexedDB.open('ty-board-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const base=await db;
  return new Promise((resolve,reject)=>{const tx=base.transaction('images',blob?'readwrite':'readonly'),s=tx.objectStore('images'),r=blob?s.put(blob,k):s.get(k);tx.oncomplete=()=>resolve(r.result);tx.onabort=()=>reject(tx.error)})
 }
  const bounds=n=>{const [w,h]=n.angle%180?[n.h,n.w]:[n.w,n.h];return {x:n.x-w/2,y:n.y-h/2,w,h}};
  const range=ns=>{if(!ns.length)return {x:0,y:0,w:1,h:1};const boxes=ns.map(bounds),x=Math.min(...boxes.map(n=>n.x)),y=Math.min(...boxes.map(n=>n.y));
   return {x,y,w:Math.max(...boxes.map(n=>n.x+n.w))-x,h:Math.max(...boxes.map(n=>n.y+n.h))-y}};

 function frozenBoard(b){
  const copy=clone(b);
  for(const n of copy.nodes)if(n.type==='lamp'&&n.rig.paletteSource)n.rig.palette=clone(FloatTY.paletteFor(n.rig));
  return copy
 }
 const isWidget=n=>n.type==='lamp'||n.type==='palette';
 function addLamp(rig){
  insert(board,[{type:'lamp',id:uid(),w:widgetWidth,h:lampHeight,angle:0,rig:clone(rig)}]);
  notify('白球已加入「'+board.name+'」，可继续调光')
 }
 function addPalette(data){
  insert(board,[{type:'palette',id:uid(),w:widgetWidth,h:paletteHeight(data.colors.length),angle:0,palette:clone(data)}]);
  notify('色板已加入「'+board.name+'」')
 }
 // Both editors write through the same board transaction. The selected
 // swatch alone is UI state and does not create an undo step.
 function updatePalette(id,data){
  const n=board.nodes.find(n=>n.type==='palette'&&n.id===id);
  if(!n)return;
  const prev=clone(board);
  n.palette=clone(data);fitPalette(n);change(board,prev,'调整色板')
 }
 async function snapshot(c,label='白球快照',source=null){
  const dest=board;
  try{
   const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));if(!blob)throw Error();
   const file=uid();await storage(file,blob);
   if(dest.removedAt||!list.includes(dest)&&dest!==board)return;
   const provenance=source&&!source.custom?{sourceRef:source.id,viewOnly:!tyCanSave(source)}:{};
   insert(dest,[{id:uid(),file,angle:0,...provenance,...size(c.width,c.height)}]);
   notify(label+'已加入「'+dest.name+'」')
  }catch{notify('快照保存失败，请检查浏览器存储空间')}
 }
 function attachPalette(id,palette,source){
  const n=board.nodes.find(n=>n.id===id&&n.type==='lamp');if(!n)return;
  const prev=clone(board);n.rig.palette=clone(palette.colors);n.rig.paletteSource=source;
  if(source==='floating')n.rig.paletteMode='explicit';else delete n.rig.paletteMode;
  delete n.rig.paletteHidden;
  change(board,prev,'接入色板')
 }
 function staticModule(c,n,im){
  const pal=n.type==='palette',rig=n.rig;
  const height=pal?paletteHeight(n.palette.colors.length):lampHeight;
  c.scale(n.w/widgetWidth,n.h/height);
  const text=(str,x,y,size=12)=>{c.font='500 '+size+'px Microsoft YaHei UI, sans-serif';c.fillStyle='#d7e1da';c.fillText(str,x,y,280)};
  const rect=(x,y,w,h,color,r=6)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
  rect(0,0,widgetWidth,height,'#202322',12);
  text(pal?'色板':'白球试光',16,28,16);
  if(pal){
   const colors=n.palette.colors;
   const cols=Math.min(4,colors.length),rows=Math.ceil(colors.length/cols),w=288/cols,h=Math.floor((height-48)/rows/4)*4;
   colors.forEach((color,i)=>{
    const x=16+i%cols*w,y=40+Math.floor(i/cols)*h;
    rect(x,y,w-8,h-24,color,4);text(color.toUpperCase(),x,y+h-8)
   });
  }else{
   if(im)c.drawImage(im,0,40,widgetWidth,216);else text('HDR 不可用',100,148);
   [0,1,3,2].forEach((k,i)=>{rect(16+i*72,272,64,32,rig.colors[k]);text(['主光','环境','补光','勾边'][i],36+i*72,324)});
   text('环境光   '+(item(rig.hdrId)?.title||'纯色')+(rig.hdrId!=null?'    '+rig.rotation+'°':''),16,364,16);
   [['方位',rig.az,-180,180,'°'],['高度',rig.el,3,88,'°'],['柔和度',rig.soft,1,55,'°'],['主光 / 环境',rig.ratio,-1,6,' EV'],['曝光',rig.ev,-3,3,' EV']].forEach(([name,v,min,max,u],i)=>{
    const y=404+i*40;text(name,16,y);rect(96,y-8,136,4,'#46524c');rect(96,y-8,136*(v-min)/(max-min),4,'#9fc0a7');text(v+u,248,y)
   });
   const colors=rig.paletteHidden?[]:rig.palette||[];
   colors.forEach((color,i)=>rect(16+i%8*36,584+Math.floor(i/8)*32,28,24,color,4))
  }
 }
 function makeRenderer(draw){
  const images=new Map(),balls=new Map();
  // A board ball is cached as a rendered canvas. Hydrate HDR data before
  // drawing the thumbnail, desktop preview or an exported PNG.
  function loadBall(n){
   const hash=JSON.stringify(n.rig),prev=balls.get(n.id);
   if(prev?.hash===hash)return prev;
   const entry={hash,im:null,failed:false},rig=clone(n.rig);
   balls.set(n.id,entry);
   function render(hdr){
    const im=document.createElement('canvas');
    ATYLab.reference(im).draw({...rig,hdr},false,n.type==='lamp'?[widgetWidth*2,432]:[648,448]);entry.im=im;return im
   }
   if(rig.hdrId==null||!(rig.enabled&1))entry.promise=Promise.resolve(render(null));
   else entry.promise=ATYLab.environment(rig.hdrId).then(render).catch(()=>{entry.failed=true;return null}).finally(draw);
   return entry
  }
  async function load(n){
   if(n.type==='ball'||n.type==='lamp')return loadBall(n).promise;
   const k=n.file??n.ref;
   if(images.has(k))return images.get(k);
   const task=(async()=>{const a=item(n.ref),im=new Image();let url;
    if(n.file){const file=await storage(n.file);if(!file)return null;url=URL.createObjectURL(file);im.src=url}
    else if(a&&!isDeleted(a))im.src=assetUrl(a);else return null;
    try{await im.decode();return im}finally{if(url)URL.revokeObjectURL(url)}})().catch(()=>null);
   images.set(k,task);const im=await task;images.set(k,im);draw();return im
  }
  function drawNode(c,n,clean=false){
   c.save();c.translate(n.x,n.y);c.rotate(n.angle*Math.PI/180);c.translate(-n.w/2,-n.h/2);
   if(isWidget(n))staticModule(c,n,n.type==='lamp'?loadBall(n).im:null);
   else if(n.type==='ball'){
    const t=loadBall(n);
    if(t.im)c.drawImage(t.im,0,0,n.w,n.h);
    else {
     c.fillStyle='#272a2b';c.fillRect(0,0,n.w,n.h);c.fillStyle='#bac5bd';c.font='16px Microsoft YaHei UI';
     c.fillText(t.failed?'HDR 不可用 · 双击更换':'正在载入环境光…',16,28)
    }
   }else if(n.type==='text'){c.fillStyle=n.color;c.font='500 '+n.h*20/32+'px "Microsoft YaHei UI",sans-serif';c.fillText(n.text,0,n.h*24/32,n.w)}
   else if(n.type==='pen'){c.scale(n.w/n.base.w,n.h/n.base.h);TY.markLine(c,n.stroke)}
   else{const k=n.file??n.ref,im=images.get(k);if(!images.has(k))load(n);
    if(im?.naturalWidth){const [x,y,w,h]=n.clip||[0,0,1,1];c.drawImage(im,x*im.width,y*im.height,w*im.width,h*im.height,0,0,n.w,n.h)}
    else if(!clean){c.fillStyle='#272a2b';c.fillRect(0,0,n.w,n.h);c.fillStyle='#acb5b2';c.font='16px sans-serif';c.fillText(im===null?'未找到本机图片':'…',16,28)}}
   c.restore()
  }

  return {load,drawNode,images,balls}
 }
 async function thumbnail(limit=2400){
  const {nodes,bg,name,id}=frozenBoard(board),box=range(nodes);
  const {load,drawNode,images,balls}=makeRenderer(()=>{});
  const c=document.createElement('canvas'),outer=Math.max(box.w,box.h),pad=Math.max(1,outer*.022);
  const scale=nodes.length?Math.min(8,limit/(outer+2*pad)):1;
  c.width=nodes.length?Math.max(2,Math.ceil((box.w+2*pad)*scale)):720;
  c.height=nodes.length?Math.max(2,Math.ceil((box.h+2*pad)*scale)):420;
  const ctx=c.getContext('2d');ctx.fillStyle=TY.colors[bg];ctx.fillRect(0,0,c.width,c.height);
  ctx.scale(scale,scale);ctx.translate(pad-box.x,pad-box.y);
  if(!nodes.length){
   ctx.fillStyle=bg>2?'#4d6257':'#99b5a0';ctx.textAlign='center';ctx.font='24px Microsoft YaHei UI,sans-serif';ctx.fillText('参考板为空',360,216)
  }
  // Paint in stacking order. Discard decoded images after each batch.
  for(let i=0;i<nodes.length;i+=6){
   const batch=nodes.slice(i,i+6);
   await Promise.all(batch.filter(n=>!n.type||n.type==='ball'||n.type==='lamp').map(load));
   for(const n of batch)drawNode(ctx,n);
   images.clear();balls.clear()
  }
  return {image:c,name,count:nodes.length,bg,id}
 }
 function ball(rig,target){
  const node=board.nodes.find(n=>n.id===target&&n.type==='ball');
  if(target&&!node){notify('白球已移除，请重新加入参考板');return null}
  if(node){const prev=clone(board);node.rig=clone(rig);change(board,prev,'调整白球');notify('白球已更新');return node.id}
  const n={id:uid(),type:'ball',rig:clone(rig),angle:0,w:324,h:224};
  insert(board,[n]);notify('已加入「'+board.name+'」');return n.id
 }
 function leave(){if(ui){ui.close();ui=null}document.body.classList.remove('onDesk')}
 const tools=[['grab','Move','移动'],['pen','Pencil','画笔'],['text','FileText','文字'],['crop','Scan','裁取副本'],['rotate','RotateCw','旋转 90°'],['group','Layers','组合 / 解组'],['align','Rows3','等高排列'],['alignW','PanelsTopLeft','等宽排列'],['fit','Expand','显示全部'],['delete','Trash2','从板上移除']];
 function mount(){
  leave();document.body.classList.add('onDesk');const b=board,abort=new AbortController(),on=(t,n,fn,options={})=>t.addEventListener(n,fn,{...options,signal:abort.signal});
  const inkControl='<input aria-label="画笔颜色" type="color" id="boardInk" value="#b6cfbb">';
  const icons=tools.map(([k,t,name])=>`<button data-btool="${k}" aria-label="${name}" title="${name}">${ic(t,17)}</button>`+(k==='text'?inkControl:'')).join('');
  main.innerHTML=`<div class="tyDesk"><div class="tyDeskBar">
   <select aria-label="选择参考板" id="tySelect">${(live().length?live():[board]).map(d=>`<option value="${d.id}" ${d===b?'selected':''}>${e(d.name)}</option>`).join('')}</select>
   <button data-btool="name" title="重命名" aria-label="重命名">${ic('Pencil',15)}</button>
   <button data-btool="new" title="新建参考板" aria-label="新建参考板">${ic('Plus')}</button>
   <button data-btool="removeBoard" title="删除参考板" aria-label="删除参考板" ${list.includes(b)?'':'disabled'}>${ic('Trash2',15)}</button><span class="tySep"></span>
   <button data-btool="library" title="从图库选择" aria-label="从图库选择">${ic('Images',16)}图库</button><button data-btool="upload" title="本机图片" aria-label="本机图片">${ic('FolderOpen',16)}本机图片</button>
   <input hidden id="boardInput" type="file" multiple accept="image/png,image/jpeg,image/webp,image/avif">
   <div class="tyEnd">${FloatTY.switches(false)}<button type="button" data-float="desktop" aria-label="桌面置顶" title="桌面置顶" aria-pressed="false">${ic('Monitor',16)}<span>桌面置顶</span></button><span class="tySep"></span>${HistoryTY.buttons()}<button data-btool="export">${ic('Download',16)}导出</button></div></div>
   <div class="tyPlane"><canvas aria-label="自由参考板"></canvas>
    <div class="tyBlank"><button type="button" class="tyPeek" aria-label="逗逗小猫" title="逗逗小猫">${boardPeek()}</button><h2>拖入图片</h2>
      <button data-btool="library" title="从图库选择" aria-label="从图库选择">从图库选择 ${ic('ChevronRight',15)}</button></div>
    <div class="tyBoardLine"><span id="tyScale"></span><button data-btool="bg" title="切换背景" aria-label="切换背景">${ic('Moon',15)}</button><button data-btool="help" title="快捷键">${ic('CircleHelp',15)}</button></div>
    <div class="tyBoardTools">${icons}</div>
   </div></div>`;
  const canvas=$('.tyPlane canvas'),ctx=canvas.getContext('2d'),blank=$('.tyBlank');
  let focus=[],mode='grab',g=null,space=false,pan={x:0,y:0,z:1},raf,dead=false;
  const selected=()=>b.nodes.filter(n=>focus.includes(n.id)),w=()=>canvas.clientWidth,h=()=>canvas.clientHeight;
  const world=(x,y)=>({x:(x-w()/2-pan.x)/pan.z,y:(y-h()/2-pan.y)/pan.z});
  const point=ev=>{const r=canvas.getBoundingClientRect();return world(ev.clientX-r.left,ev.clientY-r.top)};
  function fit(){const box=range(b.nodes),z=pan.z=b.nodes.length?Math.max(.02,Math.min(1.55,(w()-64)/box.w,(h()-136)/box.h)):1;pan.x=-(box.x+box.w/2)*z;pan.y=-(box.y+box.h/2)*z-16;draw()}
  function draw(){if(!dead&&!raf)raf=requestAnimationFrame(refresh)}
  function select(ids,all=false){focus=ids;if(all)fit();draw()}
  function reset(){focus=[];$('#tySelect').selectedOptions[0].textContent=b.name;draw()}
  const {images,load,drawNode}=makeRenderer(draw);
  const widgets=new Map(),plane=canvas.parentElement;
  // Repaint linked swatches in-place, keeping scroll, focus and the live HDR preview.
  const widgetHash=n=>n.type==='palette'?'palette':
   JSON.stringify(n.rig.paletteSource?{...n.rig,palette:undefined}:n.rig);
  function disposeWidget(id){
   const w=widgets.get(id);if(!w)return;w.controller.destroy?.();w.el.remove();widgets.delete(id)
  }
  function updateWidgets(){
   const items=b.nodes.filter(isWidget),alive=new Set(items.map(n=>n.id));
   for(const id of widgets.keys())if(!alive.has(id))disposeWidget(id);
   for(const n of items){
    const hash=widgetHash(n);
    let wdg=widgets.get(n.id);
    if(!wdg||wdg.hash!==hash){
     disposeWidget(n.id);
     const el=document.createElement('aside');el.dataset.node=n.id;plane.append(el);
     wdg={el,hash};widgets.set(n.id,wdg);
     const current=()=>b.nodes.find(t=>t.id===n.id);
     wdg.controller=FloatTY.module({el,node:n,
      save(k,val){
       const node=current();if(dead||!node)return;
       const prev=clone(b);node[k]=clone(val);wdg.hash=widgetHash(node);
       change(b,prev,'调整试光模块')
      },
      remove(){
       if(dead||!current())return;
       const prev=clone(b);b.nodes=b.nodes.filter(t=>t.id!==n.id);focus=focus.filter(id=>id!==n.id);
       change(b,prev,'移除模块')
      }
     })
    }
    wdg.controller.recolor?.();
    const t=wdg.el,z=pan.z*n.w/widgetWidth;
    // Lay out text and native controls at the displayed size. Only scale a
    // composited layer at extreme zooms, where native controls stop fitting.
    const zoom=CSS.supports('zoom','1')?Math.max(.5,Math.min(4,z)):1;
    const x=w()/2+pan.x+pan.z*n.x,y=h()/2+pan.y+pan.z*n.y;
    t.style.zoom=zoom;
    t.style.transform='translate('+x/zoom+'px,'+y/zoom+'px) translate(-50%,-50%) rotate('+n.angle+'deg)'+(zoom===z?'':' scale('+z/zoom+')');
    t.classList.toggle('tfSelected',focus.includes(n.id));
    t.style.pointerEvents=mode==='grab'?'':'none'
   }
  }
  function refresh(){
   raf=0;if(dead)return;
   const dpi=Math.min(devicePixelRatio,2);canvas.width=w()*dpi;canvas.height=h()*dpi;
   canvas.style.backgroundColor=TY.colors[b.bg];blank.hidden=!!b.nodes.length||mode!=='grab';$('#tyScale').textContent=(focus.length?focus.length+' 项  ·  ':'')+Math.round(pan.z*100)+'%';
   ctx.scale(dpi,dpi);ctx.translate(w()/2+pan.x,h()/2+pan.y);ctx.scale(pan.z,pan.z);
   for(const n of b.nodes)if(!isWidget(n))drawNode(ctx,n);
   updateWidgets();
   if(g?.ink)TY.markLine(ctx,g.ink);
   ctx.lineWidth=1.6/pan.z;ctx.strokeStyle=(b.bg>2||(b.bg===1&&document.documentElement.dataset.theme==='paper'))?'#2a6162':'#c6cca5';ctx.fillStyle=ctx.strokeStyle;
   if(focus.length){for(const n of selected()){const r=bounds(n);ctx.strokeRect(r.x,r.y,r.w,r.h)}
    const t=range(selected());ctx.fillRect(t.x+t.w-4/pan.z,t.y+t.h-4/pan.z,8/pan.z,8/pan.z)}
   if(g?.box){const r=g.box;ctx.setLineDash([5/pan.z,3/pan.z]);ctx.strokeRect(r.x,r.y,r.w,r.h)}
  }
  function setMode(m){mode=m;$$('[data-btool]',main).forEach(el=>el.setAttribute('aria-pressed',el.dataset.btool===m));canvas.style.cursor=m==='grab'?'default':'crosshair';draw()}
  function dialog(label,value,ok){pop(panelHead(label)+`<form class="pbody tyForm"><input aria-label="${label}" maxlength="75" required value="${e(value)}"><button class="btn primary">确定</button></form>`);
   const f=$('.tyForm',panel),i=$('input',f);i.select();f.onsubmit=ev=>{ev.preventDefault();if(i.value.trim()){panel.close();ok(i.value.trim())}}}
  async function files(fs,where){
   const ns=[];for(const f of fs){if(!/^image\/(png|jpeg|webp|avif)$/i.test(f.type))continue;
    try{const im=await createImageBitmap(f),file=uid();await storage(file,f);ns.push({id:uid(),file,...size(im.width,im.height),angle:0});im.close()}catch{notify('无法读取该图片')}}
   if(ns.length)insert(b,ns,where);else notify('请选择 PNG、JPG、WebP 或 AVIF 图片')
  }
  function picker(){
   const picked=new Set(),rows=all().filter(a=>a.type==='ref'),last=ids([...new Set([...liked,...recent,11385,31181,10029,545,30001,13749,1006,1566])]).filter(a=>a.type==='ref');
   const ordered=Array.from(new Map([...last,...rows].map(a=>[a.id,a])).values());
   pop(panelHead('从图库选择','Images')+'<div class="tyPick"><div><input type="search" placeholder="搜索作品、作者或标签" aria-label="搜索参考板素材"><button class="btn primary" disabled>加入参考板</button></div><section></section></div>','tySelector');
   const host=$('.tyPick section'),input=$('.tyPick input'),btn=$('.tyPick button');let shown=48,pool=ordered;
   const show=()=>{host.innerHTML=pool.slice(0,shown).map(a=>`<button data-pickref="${a.id}" aria-pressed="${picked.has(String(a.id))}"><img loading="lazy" src="${e(assetUrl(a,true))}" alt="${e(a.title)}"><span>${e(a.archive?.group||a.title)}</span></button>`).join('')+(pool.length>shown?'<button id="tySeeMore">更多</button>':pool.length?'':'没有匹配的作品')};
   input.oninput=()=>{const terms=input.value.split(/\s+/).map(normal);pool=ordered.filter(a=>terms.every(t=>normal([a.title,...a.tags,a.archive?.group,a.archive?.creator,a.archive?.medium].join(' ')).includes(t)));shown=48;show();host.scrollTop=0};
   host.onclick=ev=>{if(ev.target.id==='tySeeMore'){shown+=48;show();return}
    const k=ev.target.closest('[data-pickref]');if(!k)return;const id=k.dataset.pickref;if(picked.has(id))picked.delete(id);else picked.add(id);k.setAttribute('aria-pressed',picked.has(id));btn.disabled=!picked.size;btn.textContent='加入参考板'+(picked.size?' · '+picked.size:'')};
   btn.onclick=()=>{insert(b,[...picked].map(id=>nodeFor(item(id))));panel.close()};show();input.focus()
  }
  async function exportBoard(){
   if(b.nodes.some(n=>n.viewOnly||(n.ref!=null&&!tyCanSave(item(n.ref)))||(n.sourceRef!=null&&!tyCanSave(item(n.sourceRef)))))return notify('参考板含仅展示或已移除的作品或快照，请先移出后再导出。');
   if(!b.nodes.length)return notify('参考板为空');
   const {nodes}=frozenBoard(b),imgs=await Promise.all(nodes.filter(n=>!n.type||n.type==='ball'||n.type==='lamp').map(load));
   if(imgs.some(im=>!im))return notify('有图片或环境光未就绪，未导出');
   const r=range(nodes),c=document.createElement('canvas'),z=Math.min(5,6000/(Math.max(r.w,r.h)+48));c.width=Math.ceil((r.w+48)*z);c.height=Math.ceil((r.h+48)*z);
   const out=c.getContext('2d');out.fillStyle=TY.colors[b.bg];out.fillRect(0,0,c.width,c.height);out.scale(z,z);out.translate(24-r.x,24-r.y);
   for(const n of nodes)drawNode(out,n,true);
   c.toBlob(blob=>{if(!blob)return notify('导出失败');const u=URL.createObjectURL(blob);startDownload(u,b.name+'.png');setTimeout(()=>URL.revokeObjectURL(u),8000)})
  }
  function action(k){
   const ns=selected(),prev=clone(b);
   if(k==='new')return create();
   if(k==='removeBoard')return removeBoard(b.id);
   if(k==='name')return dialog('参考板名称',b.name,v=>{b.name=v;reset();change(b,prev,'重命名')});
   if(k==='help')return TY.help();
   if(k==='upload')return $('#boardInput').click();
   if(k==='library')return picker();
   if(k==='fit')return fit();
   if(k==='export')return exportBoard();
   if(k==='bg'){b.bg=(b.bg+1)%TY.colors.length;change(b,prev,'背景');return}
   if(['grab','pen','text','crop'].includes(k)){if(k==='crop')notify('在图片上拖出保留区域');return setMode(mode===k?'grab':k)}
   if(!ns.length)return notify('请先选择素材');
   if(k==='delete'){b.nodes=b.nodes.filter(n=>!focus.includes(n.id));focus=[]}
   if(k==='rotate')ns.forEach(n=>n.angle=(n.angle+90)%360);
   if(k==='group'){
    if(ns.length<2)return notify('按住 Shift 多选，或拖框选择');
    const id=ns[0].group&&ns.every(n=>n.group===ns[0].group)?null:uid();ns.forEach(n=>n.group=id)
   }
   if(k==='align'||k==='alignW'){
    const r=range(ns),byH=k==='align',dim=byH?'h':'w',v=bounds(ns[0])[dim];let at=0;
    ns.forEach(n=>{const z=v/bounds(n)[dim];n.w*=z;n.h*=z;const a=bounds(n);n.x=r.x+a.w/2+(byH?at:0);n.y=r.y+a.h/2+(byH?0:at);at+=(byH?a.w:a.h)+boardGap})
   }
   change(b,prev,tools.find(t=>t[0]===k)?.[2]||'排版');setMode('grab')
  }
  function hit(p){return b.nodes.findLast(n=>{const r=bounds(n);return r.x<=p.x&&p.x<=r.x+r.w&&r.y<=p.y&&p.y<=r.y+r.h})}
  function groupOf(n){return n.group?b.nodes.filter(t=>t.group===n.group).map(t=>t.id):[n.id]}
  on(plane,'pointerdown',ev=>{
   if(g||ev.button>1)return;
   const widget=ev.target.closest('.tfModule');
   if(ev.target!==canvas&&!widget)return;
   if(widget&&ev.button===0&&!space&&(!ev.target.closest('.tfGrip,.tfCorner')||ev.target.closest('button')))return;
   const p=point(ev),n=widget?b.nodes.find(x=>x.id===widget.dataset.node):hit(p),ink=$('#boardInk').value;
   if(mode==='text'){dialog('文字','',text=>{insert(b,[{type:'text',id:uid(),angle:0,w:text.length*20+16,h:32,text,color:ink}],p);setMode('grab')});return}
   canvas.setPointerCapture(ev.pointerId);
   g={id:ev.pointerId,p,prev:clone(b),oldPan:{...pan},x:ev.clientX,y:ev.clientY};
   if(space||ev.button===1)g.pan=true;
   else if(mode==='pen'){g.ink={type:'笔',ink,w:2.5/pan.z,pts:[[p.x,p.y]]}}
   else if(mode==='crop'){if(n&&!n.type)g.crop=n;else {g=null;notify('从图片内开始框选');return}}
   else{
    const r=range(selected());
    if(widget&&ev.target.closest('.tfCorner')){
     if(!focus.includes(n.id))focus=groupOf(n);
     g.resize=range(selected())
    }else if(focus.length&&Math.hypot(p.x-r.x-r.w,p.y-r.y-r.h)<14/pan.z)g.resize=r;
    else if(n){
     const id=groupOf(n);if(ev.shiftKey)focus=focus.includes(n.id)?focus.filter(i=>!id.includes(i)):[...new Set([...focus,...id])];else if(!focus.includes(n.id))focus=id;
     g.move=true
    }else{g.select=true;focus=[]}
   }
   draw()
  });
  on(canvas,'pointermove',ev=>{
   if(!g||ev.pointerId!==g.id)return;
   const p=point(ev),dx=p.x-g.p.x,dy=p.y-g.p.y;
   if(g.pan){pan.x=g.oldPan.x+ev.clientX-g.x;pan.y=g.oldPan.y+ev.clientY-g.y}
   else if(g.ink)g.ink.pts.push([p.x,p.y]);
   else if(g.select||g.crop)g.box={x:Math.min(p.x,g.p.x),y:Math.min(p.y,g.p.y),w:Math.abs(dx),h:Math.abs(dy)};
   else b.nodes.forEach((n,i)=>{
    if(!focus.includes(n.id))return;
    const old=g.prev.nodes[i],r=g.resize;
    if(r){const z=Math.max(.05,Math.min(20,1+(dx*r.w+dy*r.h)/(r.w*r.w+r.h*r.h)));
     n.w=old.w*z;n.h=old.h*z;n.x=r.x+(old.x-r.x)*z;n.y=r.y+(old.y-r.y)*z}
    else{n.x=old.x+dx;n.y=old.y+dy}
   });
   draw()
  });
  function finish(ev){
   if(!g||g.id!==ev.pointerId)return;const s=g;g=null;
   if(ev.type==='pointercancel'){Object.assign(b,s.prev);draw();return}
   if(s.ink&&s.ink.pts.length>1){const pts=s.ink.pts,xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y);
    s.ink.pts=pts.map(p=>[p[0]-x,p[1]-y]);b.nodes.push({type:'pen',id:uid(),x:x+w/2,y:y+h/2,w,h,base:{w,h},stroke:s.ink,angle:0})}
   if(s.box){
    const t=s.box;
    if(s.select)focus=[...new Set(b.nodes.filter(n=>{const r=bounds(n);return t.x<r.x+r.w&&t.y<r.y+r.h&&t.x+t.w>r.x&&t.y+t.h>r.y}).flatMap(groupOf))];
    if(s.crop){
     const n=s.crop,inv=new DOMMatrix().translate(n.x,n.y).rotate(n.angle).translate(-n.w/2,-n.h/2).inverse();
     const p=new DOMPoint(t.x,t.y).matrixTransform(inv),q=new DOMPoint(t.x+t.w,t.y+t.h).matrixTransform(inv);
     const x=Math.max(0,Math.min(p.x,q.x)),y=Math.max(0,Math.min(p.y,q.y)),u=Math.min(n.w,Math.max(p.x,q.x)),v=Math.min(n.h,Math.max(p.y,q.y));
     if(u-x>3&&v-y>3){const [a,c,d,f]=n.clip||[0,0,1,1],k={...n,id:uid(),group:null,w:u-x,h:v-y,clip:[a+x/n.w*d,c+y/n.h*f,(u-x)/n.w*d,(v-y)/n.h*f]};
      k.x=n.x+bounds(n).w/2+bounds(k).w/2+boardGap;b.nodes.push(k);focus=[k.id]}setMode('grab')
    }
   }
   change(b,s.prev,s.ink?'画笔':s.crop?'裁取副本':s.resize?'调整大小':'移动');draw()
  }
  on(canvas,'pointerup',finish);on(canvas,'pointercancel',finish);
  on(plane,'wheel',ev=>{
   if(ev.target!==canvas){
    const widget=ev.target.closest('.tfModule');if(!widget)return;
    const scroller=ev.target.closest('.tfBody');
    if(scroller&&scroller.scrollHeight>scroller.clientHeight&&!ev.ctrlKey)return
   }
   ev.preventDefault();const p=point(ev),z=Math.max(.025,Math.min(20,pan.z*Math.exp(-ev.deltaY*.0015)));pan.x+=(pan.z-z)*p.x;pan.y+=(pan.z-z)*p.y;pan.z=z;draw()},{passive:false});
  on(canvas,'dblclick',async ev=>{
   const n=hit(point(ev));if(!n)return fit();
   if(n.type==='ball')return FloatTY.editBall(n);
   if(n.ref!==undefined)return openDetail(n.ref,ids(b.nodes.map(v=>v.ref)));
   if(n.file){const file=await storage(n.file);if(!file)return;const url=URL.createObjectURL(file);pop(panelHead('本机图片')+`<img class="tyLocal" alt="本机图片" src="${url}">`,'tySelector');panel.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})}
   if(n.type==='text'){const old=clone(b);dialog('编辑文字',n.text,v=>{n.text=v;n.w=v.length*n.h*20/32+16;change(b,old,'编辑文字')})}
  });
  on(main,'click',ev=>{const k=ev.target.closest('[data-btool]')?.dataset.btool;if(k)action(k)});
  on($('#tySelect'),'change',ev=>choose(ev.target.value));
  on($('#boardInput'),'change',ev=>{files([...ev.target.files]);ev.target.value=''});
  on($('.tyPlane'),'dragover',ev=>ev.preventDefault());
  on($('.tyPlane'),'drop',ev=>{ev.preventDefault();files(ev.dataTransfer.files,point(ev))});
  on(document,'paste',ev=>{if(!panel.open&&!view.open&&ev.clipboardData.files.length)files(ev.clipboardData.files)});
  on(document,'keydown',ev=>{
   if(view.open||panel.open||ev.target.closest('textarea,input,select,[contenteditable=true],.tyFloat')||ev.code==='Space'&&ev.target.closest('button:focus-visible'))return;
   if(ev.code==='Space'){space=true;ev.preventDefault()}
   if(ev.key==='Delete'||ev.key==='Backspace'){ev.preventDefault();action('delete')}
   if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='a'){ev.preventDefault();select(b.nodes.map(n=>n.id))}
   if(ev.key==='Escape'){if(g){Object.assign(b,g.prev);g=null}focus=[];setMode('grab')}
  });
  on(document,'keyup',ev=>{if(ev.code==='Space')space=false});on(window,'blur',()=>space=false);
  const ro=new ResizeObserver(draw);ro.observe(canvas);
  ui={close:()=>{dead=true;abort.abort();ro.disconnect();cancelAnimationFrame(raf);for(const id of widgets.keys())disposeWidget(id);images.clear()},draw,select,reset};
  FloatTY.bindCat($('.tyPeek',main),abort.signal);FloatTY.sync();setMode('grab');fit();HistoryTY.sync()
 }
 window.addEventListener('storage',ev=>{
  if(ev.key!==key+'desks'||!ev.newValue)return;
  let data;try{data=JSON.parse(ev.newValue)}catch{return}
  if(!Array.isArray(data)||!data.length)return;
  fitPalettes(data);
  const id=board.id;list.splice(0,list.length,...data);board=active(id);
  HistoryTY.invalidateBoards();FloatTY.changed();if(ui)mount();else if(page==='home')render()
 });
 return {listForHome:live,leave,mount,add,choose,cards,addLamp,addPalette,updatePalette,paletteHeight,snapshot,attachPalette,recolor(){ui?.draw()},removeBoard,trash,recover,thumbnail,ball,active:()=>board}
})();
