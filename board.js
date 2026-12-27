/* Floating A/B reference desk. Library pins are IDs; graded captures live only in this tab. */
const ATYBoard=(()=>{
 let stack=read('compareIds',[]).filter(x=>typeof x==='number'||typeof x==='string').map(id=>({id}));
 let root,trigger,big=false,mono=false,wipe=false,position=.5,zoom=1,x=0,y=0,open=false,gesture=null;
 const find=id=>stack.findIndex(s=>s.id!==undefined&&String(s.id)===String(id));
 const pin=a=>`<button class="plain floating boardPin ${find(a.id)>=0?'isPinned':''}" data-board-id="${e(a.id)}" aria-label="${find(a.id)>=0?'移出对照台':'加入对照台'} · ${e(a.title)}" aria-pressed="${find(a.id)>=0}" title="加入或移出对照台">${ic('PanelsTopLeft',16)}</button>`;
 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 function bounce(el){
  if(!el||reduce()||el.matches('.assetOpen,.heroMain,.openTool'))return;
  for(const a of el.getAnimations())if(a.id==='aty-press')a.cancel();
  const small=el.offsetWidth<68;
  el.animate([
   {scale:getComputedStyle(el).scale==='none'?1:getComputedStyle(el).scale,easing:'ease-out'},
   {scale:small ? .917 : .964,offset:.19,easing:'cubic-bezier(.18,.56,.33,1)'},
   {scale:small?1.045:1.018,offset:.56,easing:'ease-in-out'},
   {scale:.997,offset:.86,easing:'ease-out'},{scale:1}
  ],{duration:425,id:'aty-press'})
 }
 function sync(){
  trigger.innerHTML=ic('PanelsTopLeft',17)+'<span>对照台</span>'+(stack.length?'<b>'+stack.length+'</b>':'');
  trigger.setAttribute('aria-expanded',String(open));
  $$('[data-board-id]').forEach(b=>{
   const yes=find(b.dataset.boardId)>=0;
   b.classList.toggle('isPinned',yes);b.setAttribute('aria-pressed',String(yes));b.setAttribute('aria-label',(yes?'移出对照台':'加入对照台')+' · '+(item(b.dataset.boardId)?.title||''))
  })
 }
 function attach(){
  const parent=view.open?view:document.body;
  if(root.parentNode!==parent)parent.append(root)
 }
 function updateStore(){store('compareIds',stack.filter(s=>s.id!=null).map(s=>s.id));sync()}
 function hide(){
  open=false;root.hidden=true;sync()
 }
 function reset(){zoom=1;x=y=0}
 const ctrl=(key,ico,title,extra='')=>`<button data-board="${key}" title="${title}" aria-label="${title}" ${extra}>${ic(ico,16)}</button>`;
 const data=s=>{
  if(s.src)return s;
  const a=item(s.id);
  if(!a||isDeleted(a))return null;
  return {id:s.id,src:assetUrl(a),thumb:assetUrl(a,true),title:a.title,turn:a.turn||0}
 };
 function apply(){
  root.classList.toggle('mono',mono);
  root.classList.toggle('expanded',big);
  root.classList.toggle('wipe',wipe&&stack.length>1);
  root.style.setProperty('--cut',100*position+'%');
  for(const img of $$('.compareArt img',root))img.style.transform=`translate(${x}px,${y}px) scale(${zoom}) rotate(${img.dataset.turn}deg)`;
  const handle=$('.compareCut',root);
  if(handle)handle.setAttribute('aria-valuenow',Math.round(position*100))
 }
 function show(){
  const entries=stack.map(data);stack=stack.filter((s,i)=>entries[i]);const list=entries.filter(Boolean);
  if(list.length<2)wipe=false;
  attach();open=true;root.hidden=false;
  root.innerHTML=`<div class="compareTop"><strong>${ic('Move',14)} 对照台</strong>
   ${list.length>1?ctrl('wipe',wipe?'Grid2x2':'PanelsTopLeft',wipe?'并排对照':'滑动分屏','aria-pressed="'+wipe+'"')+ctrl('swap','Shuffle','交换左右'):''}
   ${list.length?ctrl('mono','Blend','黑白对照','aria-pressed="'+mono+'"')+ctrl('fit','RotateCcw','适应画面'):''}
   ${ctrl('expand',big?'Minimize':'Expand',big?'缩小对照台':'放大对照台')}${ctrl('hide','X','隐藏对照台')}</div>
   ${list.length?`<div class="compareArt">${list.slice(0,2).map((s,i)=>`<div class="side"><img src="${s.src}" alt="${e(s.title)}" draggable="false" data-turn="${s.turn||0}"><b>${'AB'[i]}　${e(s.title)}</b></div>`).join('')}${list.length>1?'<button role="slider" class="compareCut" aria-label="左右对照分界" aria-valuemin="0" aria-valuemax="100">'+ic('Move',15)+'</button>':''}</div>
    <div class="compareStrip">${list.map((s,i)=>`<div><button data-board="pick" data-idx="${i}" title="${e(s.title)} · 对照此图"><img alt="${e(s.title)}" src="${s.thumb||s.src}">${i<2?'<b>'+'AB'[i]+'</b>':''}</button>${ctrl('delete','X','移出 '+e(s.title),'data-idx="'+i+'"')}</div>`).join('')}</div>
    <p>${list.length===1?'再选一张即可并排或滑动对照':'点击下方缩略图替换 B · 滚轮缩放 · 拖动平移'}${list.some(t=>!t.id&&t.id!==0)?' · 快照仅本页保留':''}</p>`:
    `<div class="compareEmpty">${ic('PanelsTopLeft',30)}<b>挑两张图，放在一起看</b><p>点素材卡片上的对照图标，或把调过色阶的画面、白球试光加入这里。拖动顶栏可以移动小窗。</p><div><a href="#ref">参考图库</a><a href="#hdri">HDRI 素材</a></div></div>`}`;
  apply();sync();bound()
 }
 function record(old){
  const after=stack.slice();
  function set(list){stack=list.slice();reset();updateStore();sync();if(stack.length)show();else hide()}
  HistoryTY.push('对照台',()=>set(old),()=>set(after),'shelf')
 }
 function add(id){
  const old=stack.slice();
  const a=item(id);if(!a)return;
  const i=find(id);if(i>=0)stack.splice(i,1);
  stack.splice(Math.min(1,stack.length),0,{id:a.id});
  reset();updateStore();show();record(old);bounce(trigger)
 }
 function snapshot(title,canvas){const old=stack.slice();
  const small=document.createElement('canvas'),s=Math.min(1,1500/Math.max(canvas.width,canvas.height));
  small.width=Math.max(1,Math.round(canvas.width*s));small.height=Math.max(1,Math.round(canvas.height*s));
  small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);
  stack.splice(Math.min(1,stack.length),0,{title,src:small.toDataURL('image/jpeg',.93)});
  reset();show();record(old)
 }
 function bound(){
  if(big||root.hidden||!root.style.left)return;
  const rect=root.getBoundingClientRect();
  root.style.left=Math.max(4,Math.min(rect.left,innerWidth-rect.width-4))+'px';
  root.style.top=Math.max(4,Math.min(rect.top,innerHeight-rect.height-4))+'px'
 }
 function init(){
  root=document.createElement('aside');root.className='compareBoard';root.setAttribute('aria-label','浮动对照台');root.hidden=true;
  document.body.append(root);trigger=$('#compareDesk');trigger.onclick=()=>open?hide():show();sync();
  new MutationObserver(()=>{if(open)attach()}).observe(view,{attributes:true,attributeFilter:['open'],childList:true});
  document.addEventListener('click',ev=>{
   const b=ev.target.closest('[data-board-id]');if(!b)return;
   const i=find(b.dataset.boardId);
   if(i>=0){const old=stack.slice();stack.splice(i,1);record(old);updateStore();if(open)stack.length?show():hide()}
   else add(b.dataset.boardId);
   bounce(b)
  });
  root.addEventListener('click',ev=>{
   const b=ev.target.closest('[data-board]');if(!b)return;
   const i=+b.dataset.idx,old=stack.slice();
   const from=b.dataset.board==='expand'&&!reduce()?root.getBoundingClientRect():null;
   switch(b.dataset.board){
    case 'hide':hide();return;
    case 'expand':big=!big;reset();break;
    case 'mono':mono=!mono;break;
    case 'fit':reset();position=.5;break;
    case 'wipe':wipe=!wipe;reset();break;
    case 'delete':stack.splice(i,1);reset();break;
    case 'pick':if(i<2)return;[stack[1],stack[i]]=[stack[i],stack[1]];reset();break;
    case 'swap':[stack[0],stack[1]]=[stack[1],stack[0]];break;
   }
   if(['delete','pick','swap'].includes(b.dataset.board))record(old);updateStore();if(!stack.length)return hide();show();
   if(from){
    const to=root.getBoundingClientRect(),x=from.left-to.left+(from.width-to.width)/2,y=from.top-to.top+(from.height-to.height)/2;
    const f=(ratio,scale)=>'translate('+x*ratio+'px,'+y*ratio+'px) scale('+scale+')';
    const r=Math.min(from.width/to.width,from.height/to.height);
    root.animate([{transform:f(1,r),easing:'ease-out'},{transform:f(.99,r*.981),offset:.12,easing:'cubic-bezier(.2,.7,.27,1)'},{transform:f(0,1.009),offset:.76,easing:'ease-in-out'},{transform:'none'}],{duration:430})
   }
  });
  root.onpointerdown=ev=>{
   if(ev.button!==0||gesture)return;
   const el=ev.target,kind=el.closest('.compareCut')?'cut':el.closest('button')?null:el.closest('.compareTop')&&!big?'panel':el.closest('.compareArt')?'image':null;
   if(!kind)return;
   const rect=root.getBoundingClientRect();gesture={kind,id:ev.pointerId,left:rect.left,top:rect.top,u:ev.clientX,v:ev.clientY,x,y};
   root.setPointerCapture(ev.pointerId)
  };
  root.onpointermove=ev=>{
   const g=gesture;if(!g||g.id!==ev.pointerId)return;
   const dx=ev.clientX-g.u,dy=ev.clientY-g.v;
   if(g.kind==='panel'){
    root.style.right=root.style.bottom='auto';root.style.left=g.left+dx+'px';root.style.top=g.top+dy+'px';bound()
   }else{
    const box=$('.compareArt',root).getBoundingClientRect();
    if(g.kind==='cut')position=Math.max(.02,Math.min(.98,(ev.clientX-box.left)/box.width));
    else{x=g.x+dx;y=g.y+dy}
    apply()
   }
  };
  root.onlostpointercapture=()=>{gesture=null};
  root.onwheel=ev=>{
   if(!ev.target.closest('.compareArt'))return;
   ev.preventDefault();zoom=Math.max(.5,Math.min(6,zoom*(ev.deltaY>0?.9:1.11)));if(zoom===1)x=y=0;apply()
  };
  root.ondblclick=ev=>{if(ev.target.closest('.compareArt')){reset();apply()}};
  root.onkeydown=ev=>{
   if(ev.key==='Escape'){ev.preventDefault();hide()}
   if(ev.target.closest('.compareCut')&&['ArrowLeft','ArrowRight'].includes(ev.key)){
    ev.preventDefault();position=Math.max(0,Math.min(1,position+(ev.key==='ArrowLeft'?-.025:.025)));apply()
   }
  };
  window.addEventListener('resize',bound);
  window.addEventListener('storage',ev=>{
   if(ev.key===key+'compareIds'){stack=[...read('compareIds',[]).map(id=>({id})),...stack.filter(s=>s.src)];if(open)show();else sync()}
  });
  document.addEventListener('click',ev=>{
   const b=ev.target.closest('button,a');if(!b||reduce()||b.matches('.rfHandle,.compareCut,#rfDivider,[data-board-id]'))return;
   if(b.isConnected&&!b.closest('.compareBoard'))bounce(b)
  });
 }
 return {init,pin,snapshot,add}
})();
