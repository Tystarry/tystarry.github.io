'use strict';
(()=>{const param=new URLSearchParams(location.search).get('theme');let preferred='dark';try{preferred=localStorage.getItem('aty_studio_2.theme')}catch{}document.documentElement.dataset.theme=((param==='paper'||param==='dark')?param:preferred)==='paper'?'paper':'dark'})()
;(()=>{const sw=new URLSearchParams(location.search).get('paper');if(['bud','ivory'].includes(sw))document.documentElement.dataset.paper=sw})();

const tyVariant=new URLSearchParams(location.search).get('style');document.documentElement.dataset.style=['film','blue'].includes(tyVariant)?tyVariant:'sage';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Size the box on the same grid as the controls. Keep the original SVG paths and stroke widths.
const ic=(k,size=20)=>{
 const n=Math.max(12,Math.round(size/4)*4);
 return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${ICONS[k]||''}</svg>`
};
const button=(icon,act,label,id='',cls='plain',n=20)=>`<button class="${cls}" data-action="${act}" data-id="${e(id)}" title="${e(label)}" aria-label="${e(label)}">${ic(icon,n)}</button>`;
const base='https://tystarry.github.io/aty-tools/',embedded=window.ATY_FILES||{},web=location.protocol.startsWith('http');
const resources=[...CATALOG,...TOOLS],key='aty_studio_2.',view=$('#viewer'),panel=$('#panel'),main=$('#app');
function read(k,f){try{return JSON.parse(localStorage.getItem(key+k))??f}catch{return f}}
function store(k,v){try{localStorage.setItem(key+k,JSON.stringify(v))}catch{notify('浏览器存储空间不足。')}}
let prefs=read('options',{folder:'C:/TY',compact:false}),liked=new Set(read('likes',[])),recent=read('history',[]),pins=read('pins',['queue','lights','bs','aov']);
let slide=0,group='全部',sort='推荐',kind='全部',page='',phrase='',detail=null,sequence=[],current=[],db=null,state={rev:0,changes:{},imports:[]},online=false;
let pickedTags=new Set();
let refGray=false,refMore=false;
let shelfObserver;
const indexed=new Map(resources.map(a=>[String(a.id),a]));
let selectedQuery=0,toastTimer,cleanupViewer=()=>{},deck=[],objects={};
const navs={home:['工作台','LayoutDashboard'],tools:['工具箱','PackageOpen'],hdri:['素材库','Box'],atlas:['参考图库','Images'],desk:['参考板','PanelsTopLeft'],saved:['我的空间','Heart']};
const weighted=[40,8,32,33,39,12,18,7,4,17,26,20,28,37,2,3,43,47,55,56,45,57,60,42,53,44,59,61,49,54,48,52,50,51,46,58];
const fileUrl=p=>p.startsWith('downloads/')?base+encodeURIComponent(p.slice(10)):'/'+p;
const assetUrl=(a,small=false)=>a.custom?(a.previewURL||objects[a.id]?.preview||''):fileUrl('media/'+a.id+(small?'s':'')+'.webp');
// Local file URLs can be displayed but do not provide origin-clean pixels.
 // Only packaged numeric IDs use these classic scripts. Imported blobs, single-file
 // data URIs and normal HTTP assets already have a canvas-readable source.
async function canvasURL(a){
 const url=assetUrl(a);
 if(location.protocol!=='file:'||a.custom||url.startsWith('data:')||!Number.isSafeInteger(a.id)||a.id<0)return url;
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='offline/'+a.id+'.js';
  const complete=()=>{
   const data=script.atyPreview;
   script.onload=script.onerror=null;script.remove();
   if(data?.startsWith('data:image/webp;base64,'))resolve(data);
   else reject(Error('缺少离线预览数据，请保留工作台中的 offline 文件夹。'))
  };
  script.onload=script.onerror=complete;
  document.head.append(script)
 })
}
const bytes=v=>v>1048576?(v/1048576).toFixed(1)+' MB':Math.max(1,Math.round(v/1024))+' KB';
const dims=a=>a.dim?.[0]?a.dim.join(' × '):'原尺寸';
const res=a=>a.dim?.[0]>=3800?'4K':a.dim?.[0]>=3000?'3K':a.dim?.[0]>=1900?'2K':dims(a);
const isDeleted=a=>!!state.changes[a.id]?.removed;
function item(id){const a=indexed.get(String(id))||state.imports.find(x=>String(x.id)===String(id));return a?{...a,...state.changes[a.id]}:null}
function all(incl=false,withReserve=false){return [...state.imports,...resources].map(a=>item(a.id)).filter(x=>incl||(!isDeleted(x)&&!x.archive?.pairedOnly&&(withReserve||!x.archive?.reserve)))}
const ids=list=>list.map(item).filter(a=>a&&!isDeleted(a));
const typeText=a=>({hdri:'环境光',ref:'参考图',file:'素材'}[a.type]||a.platform);
function notify(text){
 const host=panel.open?panel:view.open?view:document.body;
 let el=host.querySelector(':scope > .toast');if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');host.append(el)}
 $$('.toast').forEach(t=>t.classList.remove('show'));el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1400)
}
function mark(a){recent=[a.id,...recent.filter(k=>k!==a.id)].slice(0,45);store('history',recent)}
function fav(a,cls=''){
 const yes=liked.has(a.id),label=yes?'取消收藏':'收藏';
 const heart=ICONS.Heart;
 return `<button class="plain fav ${cls}${yes?' on':''}" data-action="like" data-id="${e(a.id)}" aria-pressed="${yes}" title="${label}" aria-label="${label}">
  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
   <g class="tyHeart" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${heart}</g>
   <g class="tyPrint" fill="currentColor" stroke="none">
    <ellipse cx="4" cy="9.6" rx="2.42" ry="3.26" transform="rotate(-23 4 9.6)"/><ellipse cx="9" cy="5.3" rx="2.43" ry="3.36" transform="rotate(-8 9 5.3)"/>
    <ellipse cx="15.2" cy="5.3" rx="2.43" ry="3.36" transform="rotate(8 15.2 5.3)"/><ellipse cx="20" cy="9.6" rx="2.42" ry="3.26" transform="rotate(23 20 9.6)"/>
    <path d="M4.75 18c0-1.85 1.45-2.88 2.6-4.23C9 11.82 9.75 10.2 12 10.2s3 1.62 4.65 3.57c1.15 1.35 2.6 2.38 2.6 4.23a3.5 3.5 0 0 1-3.68 3.5c-1.33 0-2.42-.69-3.57-.69s-2.24.69-3.57.69A3.5 3.5 0 0 1 4.75 18Z"/>
   </g>
  </svg></button>`
}
function syncFavorites(root,id){
 for(const b of $$('[data-action=like]',root)){
  if(id!==undefined&&b.dataset.id!==String(id))continue;
  const yes=liked.has(item(b.dataset.id)?.id);
  b.classList.toggle('on',yes);b.setAttribute('aria-pressed',yes);
  b.title=yes?'取消收藏':'收藏';b.setAttribute('aria-label',b.title)
 }
}
function like(id,log=true){
 const a=item(id),yes=!liked.has(a.id);if(yes)liked.add(a.id);else liked.delete(a.id);store('likes',[...liked]);
 syncFavorites(document,id);
 if(log){HistoryTY.push('收藏',()=>like(id,false),()=>like(id,false),'shelf');if(yes)TY.purr()}
 if(page==='saved'&&!view.open)setTimeout(()=>{if(page==='saved'&&!view.open)render()},235);notify(yes?'已添加至收藏夹':'已取消收藏');
}
function pop(html,cls=''){panel.className=cls;panel.innerHTML=html;if(!panel.open)panel.showModal();panel.scrollTop=0}
const closeBtn=()=>button('X','close','关闭');
const panelHead=(h,k='')=>`<div class="phead"><h2>${k?ic(k,22):''}${h}</h2>${closeBtn()}</div>`;
const more=(k,txt='查看全部')=>`<a href="#${k}" class="more">${txt}${ic('ChevronRight',16)}</a>`;
function nav(){
 $('#nav').innerHTML=Object.entries(navs).map(([k,[label,icon]])=>`<a href="#${k}" ${k===page?'aria-current="page"':''}>${ic(icon)}${label}</a>`).join('');
 $('#find').innerHTML=ic('Search',18)+'<span>搜索作品、工具或素材</span><kbd>Ctrl K</kbd>';
 $('.import').innerHTML=ic('Plus',18)+'<span>导入</span>';
 $('#prefs').innerHTML=ic('Settings',20);document.title='TY · '+(navs[page]?.[0]||'搜索结果');
 document.documentElement.classList.toggle('compact',!!prefs.compact);
}
// A reference stays on top of its original list. Keep a card anchor as well
// as the pixel offset so a reflow, a long gallery or a resized window is safe.
const Trail=(()=>{
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 const state=()=>history.state||{},hash=()=>location.hash||'#home';
 let guarding=false,frame=0,returnFocus=null;
 const keyFor=el=>el?.dataset.anchor||el?.querySelector('[data-id]')?.dataset.id||'';
 const visible=()=>[...main.querySelectorAll('[data-anchor],.grid .asset')].find(el=>el.getBoundingClientRect().bottom>100);
 function capture(){
  const el=visible(),pos=el?.getBoundingClientRect(),strip=$('.axTabs',main);
  const search=page==='search'?{group,sort,count:main.querySelectorAll('.grid>article').length}:null;
  return {search,at:hash(),y:Math.max(scrollY,0),id:keyFor(el),top:pos?.top||0,n:main.querySelectorAll('.axCard').length,filters:!!$('#axFacets:not([hidden])'),rail:strip?.scrollLeft||0,extra:$('.axSpot',main)?.scrollLeft||0}
 }
 function save(){
  if(guarding||view.open||state().image||!main.firstElementChild)return;
  history.replaceState({...state(),place:capture()},'',location.href)
 }
 function desired(){
  const s=state(),p=s.place;
  return p&&(p.at===hash()||s.image&&p.at===s.home)?p:null
 }
 function restore(p=desired(),top=true){
  const h=hash();guarding=true;cancelAnimationFrame(frame);
  function move(){
   if(h!==hash())return;
   const el=p?.id&&[...main.querySelectorAll('[data-anchor],.grid .asset')].find(el=>keyFor(el)===p.id);
   const y=el?scrollY+el.getBoundingClientRect().top-p.top:p?.y||0;
   if(p||top)window.scrollTo({left:0,top:Math.max(0,Math.round(y)),behavior:'instant'});
   const tags=$('.axTabs',main),r=$('.axSpot',main);
   if(tags&&p)tags.scrollLeft=p.rail||0;
   if(r&&p)r.scrollLeft=p.extra||0;
  }
  move();frame=requestAnimationFrame(()=>{move();guarding=false;
   if(!view.open&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
   returnFocus=null
  })
 }
 function enter(id){
  if(page!=='atlas')return;
  let u=new URL(location.href),s=state(),h=u.hash,params=new URLSearchParams(h.split('?')[1]||'');
  const direct=params.has('study');
  if(!direct&&!view.open&&!s.image){
   save();s=state();returnFocus=document.activeElement
  }
  params.delete('study');params.delete('look');
  const path=h.split('?')[0]||'#atlas',home=path+(params.size?'?'+params:'');
  const old=s.image||direct;
  const arg=new URLSearchParams((h.split('?')[1]||''));arg.set('study',id);
  if(arg.get('study')!==new URLSearchParams(h.split('?')[1]||'').get('study'))arg.delete('look');
  const next={...s,home:s.home||home,image:true,stacked:s.image?s.stacked:!direct};
  history[old?'replaceState':'pushState'](next,'',path+'?'+arg)
 }
 function exit(){
  const s=state();if(!s.image)return;
  if(s.stacked){history.back();return}
  const {image,home,stacked,...rest}=s;
  history.replaceState(rest,'',home||'#atlas');restore(s.place,false)
 }
 function go(h,child=false,replace=false){
  const s=state();if(panel.open)panel.close();
  if(view.open)view.close();else save();
  if(h===hash()&&!s.image){render();restore();return}
  const back=child&&!s.image?hash():child?s.home:replace?s.from:'';
  if(s.image){
   const {image,home,stacked,...rest}=s;
   if(home===h&&stacked){history.back();return}
   if(!stacked)history.replaceState(rest,'',home||'#atlas')
  }
  history[(s.image&&s.stacked)||replace?'replaceState':'pushState']({from:back},'',h);
  route()
 }
 function back(to){
  if(state().from&&history.length>1)history.back();else go(to,false,true)
 }
 document.addEventListener('click',ev=>{if(ev.target.closest('a[href^="#"]')&&!view.open)save()},true);
 window.addEventListener('pagehide',save);
 let timer;
 window.addEventListener('scroll',()=>{
  if(view.open||guarding)return;
  const h=hash();clearTimeout(timer);
  timer=setTimeout(()=>{if(h===hash()&&!view.open&&(page==='atlas'||page==='search'))save()},180)
 },{passive:true});
 return {save,desired,restore,enter,exit,go,back}
})();

function route(){
 const [h,q]=location.hash.slice(1).split('?');
 page=h==='ref'?'atlas':Object.hasOwn(navs,h)||h==='search'?h:'home';phrase=new URLSearchParams(q).get('q')||'';
 pickedTags.clear();if(page==='ref'&&new URLSearchParams(q).get('new')==='1')pickedTags.add('新收录');group=kind='全部';sort='推荐';
 const previous=page==='search'&&Trail.desired()?.search;
 if(previous){group=previous.group;sort=previous.sort}
 if(panel.open)panel.close();if(view.open)view.close();render();Trail.restore();
}
function rank(a){const n=weighted.indexOf(a.id);return a.custom?-1:n<0?999:n}
const cover=a=>`<img loading="lazy" src="${assetUrl(a,true)}" alt="${e(a.title)}" style="transform:rotate(${Number(a.turn||0)}deg)">`;
const glyph=a=>`<span class="glyph ${a.color}">${ic(a.icon,23)}</span>`;
function tile(a){
 if(a.type==='tool')return `<article class="toolcard"><button class="openTool" data-action="open" data-id="${a.id}">${glyph(a)}<h3>${a.title}</h3><p>${a.desc}</p></button>
 <div class="toolfoot"><span>${a.platform}</span>${a.pkg?`<button data-action="download" data-id="${a.id}" class="textbtn">${ic('Download',16)}下载工具包</button>`:'<span>仅说明</span>'}</div>${fav(a)}</article>`;
 const hdr=a.type==='hdri',links=page==='search'&&a.type==='ref'?Atlas.searchCaption(a):'';
 const caption=links||`<div class="cap"><h3>${e(a.title)}</h3><div class="sub">${hdr?e(a.ext)+'<b>·</b>'+bytes(a.size):a.tags.slice(0,2).map(e).join('<b>·</b>')||e(a.ext)}</div></div>`;
 return `<article class="asset ${hdr?'hdr':'pic'}${links?' linkedAsset':''}"><button class="assetOpen" data-action="open" data-id="${a.id}" aria-label="查看${e(a.title)}">
 <div class="frame">${cover(a)}${hdr?`<span class="spec">${res(a)}</span>`:''}</div>
 ${links?'</button>'+caption:caption+'</button>'}${fav(a,'floating')}${['ref','hdri'].includes(a.type)?ATYBoard.pin(a):''}${button('Download','download',a.webPreview?'下载预览图 WebP':'下载原文件',a.id,'plain quickdl',18)}</article>`;
}
function shortcuts(){
 const list=ids([...new Set([...pins,...TOOLS.map(x=>x.id)])]).filter(a=>a.type==='tool').slice(0,4);
 return `<section class="shortcuts"><div class="section-title"><h2>常用工具</h2>${more('tools','全部工具')}</div>
 <div class="toolsList">${list.map(a=>`<div class="fast"><button class="fastMain" data-action="open" data-id="${a.id}">${glyph(a)}<span>${a.title}<small>${a.platform}</small></span></button>${a.pkg?button('Download','download','下载'+a.title,a.id,'plain',18):button('Info','open','阅读说明',a.id)}</div>`).join('')}</div></section>`;
}
function feature(){
 deck=ids([11385,31319,10029,545,30001]);if(!deck.length)deck=all().filter(a=>a.type==='ref').slice(0,5);
 if(!deck.length)return '<div class="empty">导入图片后可查看灵感精选。</div>';
 slide=(slide+deck.length)%deck.length;const a=deck[slide];
 return `<div class="hero" style="--focus:${[46,47].includes(a.id)?'43%':'47%'}">
 <button class="heroMain" data-action="open" data-id="${a.id}" aria-label="查看精选参考图${e(a.title)}"><img class="heroPhoto" src="${assetUrl(a)}" fetchpriority="high" alt="${e(a.title)}">
 <span class="feature-label">${ic('Aperture',16)}灵感精选</span>
 <span class="heroText"><strong>${e(a.title)}</strong><span class="heroTags">${a.tags.slice(0,4).map(e).join('<i></i>')}</span></span></button>${fav(a,'heroHeart')}
 <div class="dots">${deck.map((d,i)=>`<button data-action="slide" data-id="${i}" class="${i===slide?'sel':''}" aria-label="${e(d.title)}"></button>`).join('')}</div>
 <div class="heroControl">${button('ChevronLeft','prevSlide','上一张精选')}${button('ChevronRight','nextSlide','下一张精选')}</div></div>`;
}
function row(type,title,list){
 return !list.length?'':`<section class="line"><div class="section-title"><h2>${title}<em>${list.length}</em></h2>${more(type)}</div><div class="grid shelf">${list.slice(0,5).map(tile).join('')}</div></section>`;
}
// Local working view. Keep a draft per featured image while moving through TY.
const focusStudy={id:10029,drafts:new Map(),dispose:null};
function disposeFocus(){
 if(focusStudy.dispose)focusStudy.dispose();
 focusStudy.dispose=null
}
function home(){
 const custom=ids(recent).find(a=>a.type==='ref'&&!isDeleted(a)&&![10029,31319,1006,13749,30028].includes(+a.id));
 const shots=ids([10029,31319,1006,13749,custom?.id??30028]).filter(a=>!isDeleted(a));
 if(shots.length<5)for(const a of all())if(a.type==='ref'&&!shots.some(b=>b.id===a.id)){
  shots.push(a);if(shots.length===5)break
 }
 current=all().sort((a,b)=>rank(a)-rank(b));
 if(!shots.length){main.innerHTML='<section class="empty"><a href="#atlas">打开参考图库</a></section>'+shortcuts();return}
 const title=a=>a.archive?.group||a.title;
 const thumbs=shots.map(a=>'<button type="button" class="fxThumb" data-action="open" data-id="'+e(a.id)+'" data-art="'+e(a.id)+'" aria-pressed="false" aria-label="'+e(title(a))+'" draggable="true"><img draggable="false" src="'+e(assetUrl(a,true))+'" alt=""></button>').join('');
 main.innerHTML='<div class="tyFocus">'+
  '<div class="fxGrid">'+
   '<section aria-label="画面预览" class="fxFilm">'+
    '<div class="fxHead"><h2 class="fxTitle" aria-live="polite"></h2><button type="button" class="fxOpen" data-action="open">查看大图</button></div>'+
    '<button type="button" class="fxHero" data-action="open" draggable="true"><img draggable="false" alt=""></button>'+
    '<div class="fxStrip" role="group" aria-label="切换参考图">'+thumbs+'</div>'+
   '</section>'+
   '<aside class="fxAside" aria-label="画面色板和白球试光">'+
    '<section class="fxColor"><div class="fxHead"><h2>画面色板</h2><button type="button" class="fxHex" disabled></button></div>'+
     '<div class="fxSwatches" role="group" aria-label="画面取色"></div><button class="fxGradient" type="button" disabled aria-label="复制渐变颜色"></button><p class="fxHint" role="status"></p></section>'+
    '<section class="fxLight"><div class="fxHead"><h2>白球试光</h2><button type="button" class="fxStudy" title="进入观察 · 试光" aria-label="进入观察的试光面板">观察</button></div>'+
     '<button type="button" class="fxSphere" aria-label="打开当前参考图的详细试光" title="点击进入观察，调整灯光"><canvas aria-label="白球试光预览"></canvas></button>'+
     '</section>'+
    '<button type="button" class="fxAdd" aria-pressed="false"></button>'+
   '</aside>'+
  '</div>'+shortcuts()+'</div>';
 const root=$('.tyFocus',main),q=s=>$(s,root),qa=s=>$$(s,root);
 // A single row of four named tools. Package downloads remain in tool details.
 qa('.shortcuts .more,.shortcuts .fast>.plain,.shortcuts .fastMain small').forEach(n=>n.remove());
 const hero=q('.fxHero'),img=q('.fxHero img'),strip=q('.fxStrip'),add=q('.fxAdd'),swatches=q('.fxSwatches');
 const sphere=q('.fxSphere canvas'),renderer=ATYLab.reference(sphere),gradient=q('.fxGradient');
 let entry,serial=0,raf=0,settle=0,rig=null,colors=[],stopLoad;
 const rigLink=q('.fxStudy'),hint=q('.fxHint'),hex=q('.fxHex');
 function repaint(fast=false){
  cancelAnimationFrame(raf);clearTimeout(settle);
  if(!rig)return;
  raf=requestAnimationFrame(()=>{if(root.isConnected&&rig)renderer.draw(rig,fast)});
  if(fast)settle=setTimeout(()=>repaint(),135)
 }
 const resize=new ResizeObserver(()=>repaint());resize.observe(sphere);
 const refreshRow=attachFocusRow(root);
 function syncBoard(){refreshRow();
  if(!entry)return;
  const b=Boards.active(),done=b.nodes.some(n=>String(n.ref)===String(entry.id));
  add.disabled=done;add.setAttribute('aria-pressed',String(done));
  add.title=done?'已加入「'+b.name+'」':'加入「'+b.name+'」';
  add.innerHTML=ic(done?'Check':'Plus',20)+(done?'已加入参考板':'加入参考板')
 }
 main.addEventListener('ty:board-updated',syncBoard);
 focusStudy.dispose=()=>{
  ++serial;stopLoad?.();clearTimeout(settle);cancelAnimationFrame(raf);resize.disconnect();
  main.removeEventListener('ty:board-updated',syncBoard)
 };
 function openStudy(){
  if(!entry)return;
  openDetail(entry.id,shots,undefined,{pane:'light',mode:0,side:0,top:0})
 }
 rigLink.onclick=openStudy;q('.fxSphere').onclick=openStudy;
 // Keep colour sampling independent of the lighting estimate.
 let selected=0,position=0,currentTone='',rampPosition=0;
 function sampleTone(t){
  const n=colors.length-1,p=Math.max(0,Math.min(1,t))*n,i=Math.floor(p),a=colors[i],b=colors[Math.min(n,i+1)];
  if(!a)return '';
  return '#'+[1,3,5].map(k=>{
   const u=parseInt(a.slice(k,k+2),16),v=parseInt(b.slice(k,k+2),16);
   return Math.round(u+(v-u)*(p-i)).toString(16).padStart(2,'0')
  }).join('').toUpperCase()
 }
 function readTone(t,mark=false){
  if(!colors.length)return;
  const value=sampleTone(t);
  hex.textContent=value;hex.title='复制 '+value;
  if(mark){
   rampPosition=t;gradient.style.setProperty('--sample',100*t+'%');
   gradient.setAttribute('aria-label','复制渐变颜色 '+value+'，方向键选色')
  }
  return value
 }
 function selectTone(t,index=-1){
  position=t;selected=index;currentTone=readTone(t,true);
  qa('.fxSwatch').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 }
 function showColors(){
  swatches.replaceChildren();hint.textContent='';
  colors.forEach((tone,i)=>{
   const b=document.createElement('button'),t=i/Math.max(1,colors.length-1);
   b.type='button';b.className='fxSwatch';b.style.setProperty('--fx-tone',tone);
   b.setAttribute('aria-label','复制颜色 '+tone);b.title=tone;
   b.onpointerenter=b.onfocus=()=>readTone(t);
   b.onpointerleave=b.onblur=()=>readTone(position);
   b.onclick=()=>{selectTone(t,i);copy(tone)};
   swatches.append(b)
  });
  gradient.style.setProperty('--ramp','linear-gradient(90deg in srgb,'+(colors.length===1?[colors[0],colors[0]]:colors).join(',')+')');
  gradient.disabled=false;hex.disabled=false;
  const i=Math.min(3,colors.length-1);
  selectTone(i/Math.max(1,colors.length-1),i)
 }
 const underPointer=ev=>{
  const box=gradient.getBoundingClientRect();
  return Math.min(1,Math.max(0,(ev.clientX-box.left)/box.width))
 };
 gradient.onpointermove=ev=>readTone(underPointer(ev),true);
 gradient.onpointerleave=gradient.onblur=()=>readTone(position,true);
 gradient.onkeydown=ev=>{
  const t={ArrowLeft:rampPosition-.01,ArrowRight:rampPosition+.01,Home:0,End:1}[ev.key];
  if(t===undefined)return;
  ev.preventDefault();readTone(Math.min(1,Math.max(0,t)),true)
 };
 gradient.onclick=ev=>{
  if(!colors.length)return;
  selectTone(ev.detail?underPointer(ev):rampPosition);copy(currentTone)
 };
 hex.onclick=()=>{if(currentTone)copy(currentTone)};

 async function choose(a){
  const request=++serial,valid=()=>request===serial&&root.isConnected;
  entry=a;focusStudy.id=a.id;
  q('.fxTitle').textContent=title(a);hero.setAttribute('aria-label','查看大图 · '+title(a));
  hero.dataset.id=hero.dataset.art=q('.fxOpen').dataset.id=a.id;
  qa('.fxThumb').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.id===String(a.id))));
  img.alt=title(a);img.src=assetUrl(a,true);syncBoard();
  rig=null;colors=[];gradient.disabled=true;hex.disabled=true;gradient.style.removeProperty('--ramp');
  q('.fxLight').setAttribute('aria-busy','true');hex.textContent='';hint.textContent='';swatches.replaceChildren();
  stopLoad?.();const finish=stopLoad=window.TYPaletteLoader.start(hero);
  try{
   const url=await canvasURL(a);
   if(!valid())return;
   img.src=url;await img.decode();
   if(!valid())return;
   const draft=TYLighting.draft(a.id)||{},tag=JSON.stringify([a.id,a.turn,a.rev,a.file,a.studyKind,a.openSky,a.tags,draft.samplePair]);
   let study=focusStudy.drafts.get(tag);
   if(!study){
    study=TYLighting.home(img,a,draft.samplePair);
    if(!study.colors.length)throw Error('没有可取样的像素');
    if(focusStudy.drafts.size>=10)focusStudy.drafts.delete(focusStudy.drafts.keys().next().value);
    focusStudy.drafts.set(tag,study)
   }
   let sky=null,unavailable=false;
   if(draft.sky&&TYLighting.hdrTones[draft.sky]){
    try{sky=await ATYLab.environment(draft.sky)}catch{unavailable=true}
   }
   if(!valid())return;
   rig=TYLighting.compose(study.base,draft,sky);colors=study.colors;
   showColors();repaint();
   if(unavailable)notify('环境贴图暂不可用，已按画面估算');
   sphere.setAttribute('aria-label','白球试光，主光方位 '+rig.az+'°，高度 '+rig.el+'°');
  }catch(err){
   if(!valid())return;
   if(!img.naturalWidth)img.src=assetUrl(a,true);
   hint.textContent='当前图片无法分析，请切换参考图';
   sphere.getContext('2d').clearRect(0,0,sphere.width,sphere.height);
   console.warn('试光预览未完成',err)
  }finally{
   finish();if(valid())q('.fxLight').setAttribute('aria-busy','false')
  }
 }
 for(const button of [hero,q('.fxOpen')])button.onclick=ev=>{ev.stopPropagation();openDetail(entry.id,shots)};
 strip.onkeydown=ev=>{if(!['ArrowLeft','ArrowRight'].includes(ev.key))return;ev.stopPropagation();ev.preventDefault();const next=(shots.indexOf(entry)+(ev.key==='ArrowRight'?1:-1)+shots.length)%shots.length;choose(shots[next]);qa('.fxThumb')[next].focus()};
 strip.onclick=ev=>{
  const b=ev.target.closest('.fxThumb');if(!b)return;
  ev.stopPropagation();
  const next=shots.find(a=>String(a.id)===b.dataset.id);if(next&&next!==entry)choose(next)
 };
 root.addEventListener('dragstart',ev=>{
  const b=ev.target.closest('[data-art]');if(!b||!ev.dataTransfer)return;
  ev.dataTransfer.setData('application/x-ty-id',b.dataset.art);ev.dataTransfer.effectAllowed='copy';
  document.body.classList.add('tyDragging')
 });
 add.onclick=()=>{
  syncBoard();if(add.disabled)return;
  Boards.add(entry.id);syncBoard()
 };
 choose(shots.find(a=>a.id===focusStudy.id)||shots[0])
}

const normal=s=>String(s).toLowerCase().normalize('NFKC').replace(/[\s._\/\\:：,"'，\-·！!？?]/g,'');
const synonyms={
 lights:/灯光重名|灯光复制|灯具重名|灯光有重名|灯光名重复|复制灯|灯光组|灯重名|重命名灯|重复灯|灯光重复|灯光命名|lightcopy|lightname|改灯名/,
 startup:/打开场景|启动|打不开|色彩空间|颜色空间|贴图丢失|贴图锁定|locked|defaulttexturelist|filepatheditor|srgb|colorspace/,
 queue:/渲染队列|渲染多个|批量渲|排队|多场景|多文件渲染|renderqueue|渲染层|批渲|redshift/,
 aov:/aov|重名通道|重复别名|渲染通道|uniquename|通道重名|cryptoasset/,
 bs:/bs诊断|形变|顶点|模型对不上|缓存|abc|blendshape|层级|形态键/,
 rig:/卡顿|清理|瘦身|绑定文件|节点太多|文件太大|变卡|rigging|优化场景/,
 matte:/cryptomatte|抠像|遮罩|蒙版|mattelist|nuke/
};
const nightTags=['夜晚','夜景','夜色','晚上','夜间','night','nighttime','nightscape'];
const termGroups=['落日 黄昏 日落 傍晚 晚霞 夕阳 sunset','太阳升起 清晨 晨光 日出 早晨 sunrise','室内 内景 interior','摄影 参考图 人像 照片','暖调 暖光 暖色 金色 橙色','冷调 冷光 蓝色 蓝调 冷色','户外 室外 外景','天空 云层 云海 阴天 sky','影棚 棚拍 摄影棚 studio','草地 森林 绿色 树林','环境光 环境贴图 hdri 环境球 全景 天空球','工具 脚本 插件'].map(s=>s.split(' '));
termGroups.push(nightTags);
function search(q){
 const query=normal(q);if(!query)return [];
 const stop=new Set(['is','not','a','to','the','for','in','of','error','warning','maya','name','at','file','line']);
 const terms=q.trim().split(/\s+/).map(normal).filter(t=>t&&(t.length>1||query.length===1)&&(!stop.has(t)||t===query));
 const fullset=all(),alltags=[...new Set(fullset.flatMap(a=>a.tags))].map(normal).filter(t=>t.length>=2&&query.includes(t));
 const relevant=termGroups.filter(set=>set.some(t=>query.includes(t)));
 const grades=fullset.map(a=>{
  const corpus=normal([a.title,a.platform,a.archive?.group,a.archive?.cat,a.archive?.medium,a.archive?.format,a.archive?.caption,a.archive?.scene,a.archive?.school,a.archive?.series,a.archive?.creator,a.archive?.originalName,a.archive?.work,a.archive?.alias,a.archive?.studio,a.archive?.dp,a.archive?.genre,a.archive?.year,...a.tags,a.ext,a.file,a.sourceFile,a.name,a.keywords,a.desc,a.type==='tool'?'工具插件脚本':a.type==='ref'?'摄影参考图照片':a.type==='hdri'?'hdri环境光全景'+res(a):'素材'].filter(Boolean).join('/'));
  let score=normal(a.title)===query?140:corpus.includes(query)?75:0;
  if(synonyms[a.id]?.test(query))score+=75;
  for(const term of terms)if(corpus.includes(term))score+=term.length>1?18:8;
  for(const terms of termGroups)if(terms.some(x=>query.includes(x))&&terms.some(x=>corpus.includes(x)))score+=10;
  for(const t of a.tags)if(t.length>1&&query.includes(normal(t)))score+=12;
  const coherent=relevant.every(set=>set.some(x=>corpus.includes(x)))&&alltags.every(tag=>corpus.includes(tag));
  return {a,score,coherent,exact:terms.length>0&&terms.every(t=>corpus.includes(t))};
 }).filter(hit=>hit.score>0);
 const matchedTools=grades.filter(x=>synonyms[x.a.id]?.test(query));
 if(matchedTools.length&&/error|warning|uniquename|locked|defaulttexturelist|报错|出现错误/.test(query))return matchedTools.sort((x,y)=>y.score-x.score).map(x=>x.a);
 const exact=grades.filter(x=>x.exact);if(exact.length)return exact.sort((a,b)=>b.score-a.score).map(x=>x.a); const complete=grades.filter(x=>x.coherent);
 return (complete.length?complete:grades).sort((a,b)=>b.score-a.score||rank(a.a)-rank(b.a)).map(h=>h.a);
}
function pageItems(){
 if(page==='saved')return kind==='最近查看'?ids(recent):kind==='本机导入'?state.imports.map(x=>item(x.id)).filter(x=>!isDeleted(x)):kind==='笔记'?TY.withNotes():ids([...liked].reverse());
 if(page==='search')return search(phrase);
 if(page==='tools')return TOOLS.map(x=>item(x.id));
 return all().filter(a=>a.type===page||(page==='hdri'&&a.type==='file')).sort((a,b)=>rank(a)-rank(b));
}
function refFilters(choices,selected){
 const primary=['全部','新收录','人像','插画','电影画面','场景','角色设计','绘画','灯光研究','姿势'];
 const lighting=['逆光','侧光','窗光','柔光','硬光','夜景','暖调','冷调','高反差','低调','高调'];
 const other=choices.filter(t=>![...primary,...lighting].includes(t));
 const chips=list=>list.filter(t=>choices.includes(t)).map(t=>`<button data-action="filter" aria-pressed="${selected(t)}" data-id="${e(t)}" class="${selected(t)?'active':''}">${e(t)}</button>`).join('');
 const extended=refMore;if(!extended)lighting.push(...other.filter(t=>pickedTags.has(t)));
 return `<div class="refFilters">
  <div class="chips">${chips(primary)}</div>
  <div class="chips">${chips(lighting)}<button data-action="moreTags" aria-expanded="${extended}">${extended?'收起':'更多筛选'}${ic('ChevronDown',14)}</button></div>
  ${extended?`<div class="chips extraFilters">${chips(other)}</div>`:''}
 </div>`
}
function library(){
 shelfObserver?.disconnect();
 if(page==='saved'&&kind==='全部')kind=location.hash.includes('recent=1')?'最近查看':'我的收藏';
 const list=pageItems();
 const tags=page==='hdri'?['户外','室内','建筑','天空','影棚','日落','夜晚','其他素材']:page==='ref'?['人像','古风','夜景','逆光','暖调','蓝调','绿色','局部']:page==='tools'?['Maya','Arnold','Nuke','系统']:['工具','环境光','参考图','素材'];
 const chip=x=>page==='hdri'&&nightTags.includes(x.toLowerCase())?'夜晚':x;
 const fit=(a,t)=>t==='全部'||(t==='工具'&&a.type==='tool')||(t==='其他素材'&&a.type==='file')||typeText(a)===t||a.tags.some(x=>chip(x)===t)||(t==='日落'&&a.tags.some(x=>['落日','黄昏'].includes(x)));
 const added=['ref','hdri'].includes(page)?list.filter(x=>page==='ref'||x.custom||state.changes[x.id]?.tags).flatMap(x=>x.tags.map(chip)):[];
 const choices=['全部',...new Set([...tags,...added].filter(t=>t!=='全部'))].filter(t=>t==='全部'||list.some(a=>fit(a,t)));
 if(!choices.includes(group))group='全部';
 const multi=page==='ref'||page==='hdri';
 if(multi)for(const t of pickedTags)if(!choices.includes(t))pickedTags.delete(t);
 let result=list.filter(a=>multi?[...pickedTags].every(t=>fit(a,t)):fit(a,group));
 const selected=t=>multi?(t==='全部'?pickedTags.size===0:pickedTags.has(t)):t===group;
 if(sort==='文件从小到大')result.sort((a,b)=>(a.size||0)-(b.size||0));
 if(sort==='名称排序')result.sort((a,b)=>a.title.localeCompare(b.title,'zh-CN'));
 if(sort==='最新导入')result.sort((a,b)=>(b.day||'').localeCompare(a.day||''));
 if(sort==='仅看收藏')result=result.filter(a=>liked.has(a.id));
 current=result;
 const shown=page==='search'?Math.max(48,Trail.desired()?.search?.count||0):48;
 main.innerHTML=`<div class="libraryHead"><h1>${page==='search'?'搜索结果':navs[page][0]} <em>${result.length}</em></h1>${page==='ref'?'<a class="axPortal" href="#atlas">按作品 / 作者浏览 ↗</a>':''}
 ${page==='ref'?`<button class="rfGuideBtn" data-action="refHelp" aria-label="参考图使用说明" title="参考图使用说明">${ic("CircleHelp",16)}<span>使用说明</span></button><div class="toggle refGalleryModes"><button data-action="refMode" data-id="color" aria-pressed="${!refGray}" class="${refGray?'':'active'}">${ic('Palette',16)}彩色</button><button data-action="refMode" data-id="gray" aria-pressed="${refGray}" class="${refGray?'active':''}">${ic('Blend',16)}黑白</button></div>`:''}
 ${page==='search'?`<button class="searchchip" data-action="search">${ic('Search',16)}${e(phrase)}</button>${Atlas.searchShortcut(phrase,list)}`:''}
 ${page==='saved'?`<div class="toggle">${['我的收藏','最近查看','本机导入','笔记'].map(t=>`<button class="${t===kind?'active':''}" data-action="kind" data-id="${t}">${t}</button>`).join('')}</div>`:''}</div>
 <div class="filters">${page==='ref'?refFilters(choices,selected):`<div class="chips">${choices.map(t=>`<button data-action="filter" aria-pressed="${selected(t)}" data-id="${e(t)}" class="${selected(t)?'active':''}">${e(t)}</button>`).join('')}</div>`}
 <label class="sort">${ic('ListFilter',17)}<select id="sort" aria-label="排列方式">${['推荐','最新导入','名称排序','文件从小到大','仅看收藏'].filter(t=>page!=='tools'||!['最新导入','文件从小到大'].includes(t)).map(s=>`<option ${sort===s?'selected':''}>${s}</option>`).join('')}</select>${ic('ChevronDown',15)}</label></div>
 ${result.length?`<div class="grid ${page==='tools'?'toolgrid':''}">${result.slice(0,shown).map(tile).join('')}</div>${result.length>shown?'<button id="rfMoreCards" class="btn">继续加载</button>':''}`:
 `<div class="empty">${page==='saved'?TY.asleep():ic('Search',34)}<h3>${page==='saved'&&!list.length?(kind==='最近查看'?'还没有浏览记录':kind==='我的收藏'?'还没有收藏':kind==='笔记'?'还没有笔记':'还没有导入素材'):'没有符合条件的资源'}</h3>
 <button class="btn" data-action="reset">${page==='saved'&&!list.length?'回到工作台':page==='search'?'换个关键词':'清除筛选'}</button></div>`}`;
 const more=$('#rfMoreCards',main);
 if(more){
  const grid=$('.grid',main);let count=shown;
  const next=()=>{
   if(!grid.isConnected)return;
   grid.insertAdjacentHTML('beforeend',result.slice(count,count+48).map(tile).join(''));count+=48;
   if(count>=result.length){shelfObserver?.disconnect();more.remove()}
  };
  more.onclick=next;
  if(typeof IntersectionObserver==='function'){
   shelfObserver=new IntersectionObserver(([entry])=>{if(entry.isIntersecting)next()},{rootMargin:'750px'});shelfObserver.observe(more)
  }
 }
}
function render(){disposeFocus();nav();Boards.leave();if(page==='desk'){Boards.mount();return}if(page==='atlas'){Atlas.render();return}page==='home'?home():library()}

const tyPoseDrawings=["<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"410\" height=\"198\" viewBox=\"0 0 205 99\" fill=\"none\" stroke=\"#c6cca5\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <title>汤圆 · 伸懒腰</title>\n  <path d=\"M68 57 C90 54 98 20 126 20 C145 20 150 34 150 48 C150 61 154 71 159 78 C165 88 150 91 144 84 Q134 74 130 58\" stroke-width=\"3.30\"/>\n  <path d=\"M142 26 C163 29 165 14 185 9 C194 7 202 15 194 21 C179 30 173 44 149 40\" stroke-width=\"3.27\"/>\n  <path d=\"M121 46 C114 62 123 70 126 78 C130 88 118 94 111 84 Q108 79 105 69\" stroke-width=\"3.17\"/>\n  <path d=\"M112 62 C94 67 94 83 53 88 C42 89 32 94 27 88 C20 80 35 76 43 76\" stroke-width=\"3.30\"/>\n  <path d=\"M24 84 Q12 86 8 82 C2 73 18 72 25 70\" stroke-width=\"3.20\"/>\n  <path d=\"M59 74 Q68 72 77 66\" stroke-width=\"3.30\"/>\n  <path d=\"M17 56 C14 73 31 76 44 75 C61 74 71 64 66 50 L66 35 Q65 33 54 41 Q43 38 31 42 L20 35 Q18 35 20 51\" stroke-width=\"3.10\"/>\n  <path d=\"M29 57 Q31 56 34 59 M50 58 Q52 55 55 56\" stroke-width=\"3.17\"/>\n  <path d=\"M40 61 L42 63 44 61 M42 63 L40 65 M42 63 L44 65\" stroke-width=\"3.10\"/>\n  <path d=\"M32 90 q-1 -2 1 -4 M16 84 q-1 -2 1 -3\" stroke-width=\"2.97\"/>\n  <path d=\"M36 41 l1 6 M42 40 q1 5 1 9 M49 41 l-1 6\" stroke-width=\"3.56\"/>\n  <path d=\"M118 22 Q122 26 122 33 M127 21 Q132 25 132 30\" stroke-width=\"3.23\"/>\n  <path d=\"M158 25 q6 6 4 13 M170 19 q6 4 7 10 M182 11 q6 4 6 12\" stroke-width=\"3.23\"/>\n</svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"288\" height=\"384\" viewBox=\"0 0 144 192\" fill=\"none\" stroke=\"#c6cca5\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <title>汤圆 · 端坐</title>\n  <path d=\"M15 37 C13 29 12 15 14 9 Q15 6 31 20\" stroke-width=\"3.35\"/>\n  <path d=\"M35 19 Q49 15 61 21 C65 17 74 9 79 9 Q81 14 78 34\" stroke-width=\"3.32\"/>\n  <path d=\"M14 42 C11 60 26 70 45 70 C66 70 79 60 78 39\" stroke-width=\"3.22\"/>\n  <path d=\"M29 43 Q31 42 35 46 M55 45 Q58 41 61 42\" stroke-width=\"3.35\"/>\n  <path d=\"M42 47 L48 47 45 50 Z M45 50 L42 53 M45 50 Q46 52 49 53\" stroke-width=\"3.25\"/>\n  <path d=\"M21 65 C11 96 18 109 30 124 Q38 134 36 158 C24 169 40 176 47 169\" stroke-width=\"3.35\"/>\n  <path d=\"M51 124 C56 143 48 154 48 165 C47 176 65 178 68 168 C73 152 76 139 75 123\" stroke-width=\"3.15\"/>\n  <path d=\"M75 63 C77 83 94 89 107 104 C121 120 125 139 122 149\" stroke-width=\"3.22\"/>\n  <path d=\"M122 149 C135 157 135 172 119 178 C104 184 85 181 65 175\" stroke-width=\"3.15\"/>\n  <path d=\"M70 166 C77 163 84 160 95 160 Q107 160 112 154\" stroke-width=\"3.02\"/>\n  <path d=\"M40 171 q-1 -4 2 -6 M54 173 q-1 -4 2 -7 M60 174 q-1 -4 2 -6\" stroke-width=\"2.68\"/>\n  <path d=\"M39 19 Q39 23 41 26 M46 18 L46 30 M53 19 Q54 24 52 27\" stroke-width=\"3.62\"/>\n  <path d=\"M98 96 Q97 102 88 104 M106 105 Q103 111 94 113\" stroke-width=\"3.28\"/>\n  <path d=\"M82 163 Q77 170 82 179 M96 161 Q92 172 98 181 M111 156 Q108 168 116 178\" stroke-width=\"3.28\"/>\n</svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"272\" height=\"244\" viewBox=\"0 0 136 122\" fill=\"none\" stroke=\"#c6cca5\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <title>汤圆 · 抬爪</title>\n  <path d=\"M25 118 Q26 102 23 84 C17 67 6 44 11 22 C14 6 24 5 29 10 C37 17 28 37 38 58\" stroke-width=\"2.85\"/>\n  <path d=\"M103 118 Q104 102 112 86 C118 73 131 51 125 40 C121 32 110 33 106 42 C100 56 99 67 90 74\" stroke-width=\"2.82\"/>\n  <path d=\"M39 37 Q37 23 41 16 Q43 13 57 26 C67 23 79 25 87 30 Q98 22 103 23 Q106 26 101 42\" stroke-width=\"2.8\"/>\n  <path d=\"M40 61 C47 75 68 83 85 77\" stroke-width=\"2.85\"/>\n  <path d=\"M52 49 Q56 46 59 52 M82 54 Q86 51 89 56\" stroke-width=\"2.86\"/>\n  <path d=\"M65 56 l3.5 2 3.5 -1 M68.5 58 l-3.5 3.5 M68.5 58 l2.5 4\" stroke-width=\"2.85\"/>\n  <path d=\"M16 22 l0 1 M21 18 l0 1 M26 22 l0 1 M19 29 Q21 25 23 29 L20 29\" stroke-width=\"2.68\"/>\n  <path d=\"M112 48 l-1 1 M117 44 l0 1 M121 50 l0 1 M113 54 q2 -4 4 1 l-3 -1\" stroke-width=\"2.74\"/>\n  <path d=\"M11 118 Q33 117 66 118 T119 118\" stroke-width=\"1.90\"/>\n  <path d=\"M64 25 l0 7 M72 26 l-1 10 M80 27 l-2 7\" stroke-width=\"3.08\"/>\n  <path d=\"M110 91 q-5 2 -10 1 M107 100 q-4 2 -8 1\" stroke-width=\"2.79\"/>\n</svg>"];
const tyPoses=[];
function tintTyPoses(){const tone=getComputedStyle(document.documentElement).getPropertyValue('--logo').trim()||'#c6cca5';tyPoses.splice(0,tyPoses.length,...tyPoseDrawings.map(s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replaceAll('#c6cca5',tone))));document.querySelectorAll('.tyNap img[data-pose]').forEach(img=>img.src=tyPoses[+img.dataset.pose])}
tintTyPoses();
function boardPeek(){return '<span>'+TY.cat()+'</span><i></i><i></i>'}
function attachFocusRow(root){
 const row=document.createElement('section');
 row.className='fxBoards';row.setAttribute('aria-label','参考板');
 row.innerHTML='<div class="fxBoardHead"><h2>参考板</h2><a href="#desk">打开参考板</a></div><div class="fxEntries"></div>';
 root.append(row);
 const area=row.querySelector('.fxEntries');
 return function refreshRow(){
  const active=Boards.active(),others=Boards.listForHome().filter(b=>b.id!==active.id).reverse();
  area.innerHTML=[active,...others].slice(0,4).map((b,i)=>{
   const nodes=b.nodes.filter(n=>n.ref!=null&&item(n.ref)&&!isDeleted(item(n.ref))).slice(-3);
   const mini=nodes.map(n=>'<img draggable="false" alt="" src="'+e(assetUrl(item(n.ref),true))+'">').join('');
   return '<div class="fxCard"><button class="fxEntry" type="button" data-startboard="'+e(b.id)+'" title="打开'+e(b.name)+'" aria-label="打开'+e(b.name)+'，共'+b.nodes.length+'项">'+
    '<span class="fxBoardName"><strong>'+e(b.name)+'</strong><small>'+b.nodes.length+' 项</small></span>'+
    '<span class="fxCover">'+(mini||'<span class="nap" aria-hidden="true"><span class="tyPeek">'+boardPeek()+'</span></span>')+'</span></button>'+
    '<button type="button" class="fxTrash" aria-label="删除参考板 · '+e(b.name)+'" title="删除参考板" data-delete-board="'+e(b.id)+'">'+ic('Trash2',16)+'</button></div>'
  }).join('')+'<button data-startboard="new" type="button" class="fxCreate">'+ic('Plus',20)+'<span>新建参考板</span></button>';
 }
}
const TYFlip=(()=>{
 const quiet=matchMedia('(prefers-reduced-motion:reduce)');
 const running=new WeakMap();
 const settings=[{time:264,ink:'#c6cca5'},{time:224,ink:'#5d968b'},{time:308,ink:'#e7ddd0'}];
 function pop(el,variant=0,emphasis=1){
  if(!el?.isConnected||quiet.matches)return;
  const r=el.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const {time}=settings[variant];
  const ink=getComputedStyle(el).getPropertyValue('--focus-ink').trim()||settings[variant].ink;
  const o=running.get(el);o?.a.cancel();o?.layer.remove();
  const keyframes=[
    ['scale(.72) rotate(-12deg)','scale(1.15) rotate(5deg)','scale(.97) rotate(-1deg)','none'],
    ['translateX(-28%) skewX(-10deg) scale(.85)','translateX(8%) skewX(5deg)','translateX(-2%)','none'],
    ['scale(.84) rotate(8deg)','scale(1.1) rotate(-5deg)','scale(.99) rotate(1deg)','none']
  ][variant];
  const a=el.animate(keyframes.map((transform,j)=>({transform,filter:['brightness(.9)','brightness(1.38)','brightness(1.07)','brightness(1)'][j],opacity:[.55,1,1,1][j]})),{duration:time,easing:'cubic-bezier(.21,.64,.34,1)'});
  const layer=document.createElement('div');
  const glyph=Math.min(r.height,r.width),w=glyph*2.1;
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:fixed;pointer-events:none;z-index:2147483645;width:'+w+'px;height:'+w+'px;left:'+(r.left+(r.width-w)/2)+'px;top:'+(r.top+(r.height-w)/2)+'px;color:'+ink+';overflow:visible';
  const paths=[
   ['M62 25L65 14','M72 30L82 19','M77 40L91 37','M24 66L14 72'],
   ['M27 34Q18 34 7 36','M23 48L4 49','M25 64L12 65','M73 29L84 22'],
   ['M75 9Q76 22 86 23Q76 24 75 36Q74 24 64 23Q74 22 75 9Z','M20 55Q21 66 29 67Q21 68 20 78Q19 68 11 67Q19 66 20 55Z','M87 34L88 42L96 43L88 44L87 51L86 44L80 43L86 42Z']
  ][variant];
  layer.innerHTML='<svg width="100%" height="100%" viewBox="0 0 100 100" fill="'+(variant===2?'currentColor':'none')+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(variant===2?.7:3)+'">'+paths.map(d=>'<path d="'+d+'" pathLength="1"/>').join('')+'</svg>';
  (el.closest('dialog[open]')||document.body).append(layer);
  running.set(el,{a,layer});
  [...layer.querySelectorAll('path')].forEach((p,i)=>{
   p.style.transformOrigin='50px 50px';
   if(variant!==2)p.style.strokeDasharray='1';
   p.animate([{strokeDashoffset:'1',opacity:0,transform:'scale(.68)'},{strokeDashoffset:'0',opacity:emphasis,transform:'scale(1)',offset:.4},{strokeDashoffset:'-1',opacity:0,transform:'scale(1.12)'}],{duration:time-20,delay:i*14,fill:'both'})
  });
  setTimeout(()=>{layer.remove();if(running.get(el)?.a===a)running.delete(el)},time+48)
 }
 function exit(el){
  if(quiet.matches||!el?.isConnected)return;
  const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
  const old=el.cloneNode(true);
  old.setAttribute('aria-hidden','true');
  const s=getComputedStyle(el);
  old.style.cssText='display:block;pointer-events:none;position:fixed;z-index:2147483643;top:'+r.y+'px;left:'+r.x+'px;width:'+r.width+'px;height:'+r.height+'px;color:'+s.color+';margin:0';
  if(s.maskImage!=='none'){
   old.style.mask=s.maskImage+' center/contain no-repeat';old.style.background=s.color;
   old.replaceChildren()
  }
  document.body.append(old);
  old.animate([{opacity:.65,transform:'none'},{opacity:0,transform:'scale(.5) rotate(-9deg)'}],{duration:108,fill:'both'}).onfinish=()=>old.remove()
 }
 return {pop,exit}
})();
(()=>{
 const mode=['sage','film','blue'].indexOf(document.documentElement.dataset.style)
 const fire=el=>TYFlip.pop(el,mode)
 let currentRoute=location.hash;
 addEventListener('hashchange',()=>{
  if(location.hash===currentRoute)return;currentRoute=location.hash;
  requestAnimationFrame(()=>{
   const active=document.querySelector('#nav a[aria-current]');
   if(!active)return;
   const icon=active.querySelector('svg');
   if(icon?.getBoundingClientRect().width)fire(icon)
   else{
    const svg=icon?.cloneNode(true);if(!svg)return;
    svg.style.cssText='display:block;position:absolute;top:0px;left:calc(50% - 9px);width:18px;height:18px;color:var(--accent);pointer-events:none';
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    icon.after(svg);fire(svg);
    svg.animate([{opacity:1},{opacity:0}],{duration:140,delay:220,fill:'forwards'}).onfinish=()=>svg.remove()
   }
  })
 });
 document.addEventListener('click',event=>{
  const source=event.target.closest('button,#nav a');
  if(!source)return;
  if(source.matches('#nav a:not([aria-current])'))TYFlip.exit(document.querySelector('#nav a[aria-current] svg'));
  if(source.matches('.fxThumb,.fxSwatch')&&source.getAttribute('aria-pressed')!=='true'){
   const target=source.closest('.tyFocus').querySelector(source.matches('.fxThumb')?'.fxTitle':'.fxLight h2');
   const r=target.getBoundingClientRect(),s=getComputedStyle(target,':before');
   const proxy=document.createElement('i');const w=parseFloat(s.width);
   proxy.style.cssText='position:fixed;pointer-events:none;left:'+r.left+'px;top:'+(r.top+(r.height-w)/2)+'px;width:'+w+'px;height:'+w+'px;mask:'+s.maskImage+' center /contain no-repeat;background:'+s.backgroundColor+';z-index:1000';
   if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
   document.body.append(proxy);fire(proxy);setTimeout(()=>proxy.remove(),324)
  }else if(source.matches('.fxAdd')){
   TYFlip.exit(source.querySelector('svg'));requestAnimationFrame(()=>fire(source.querySelector('svg')))
  }else if(source.matches('.fastMain,.openTool,header .top-actions button,.tySwitch,.fxCreate,.tyBoardTools button')){
   fire(source.querySelector('.glyph,svg'))
  }
 },true)
})();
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

})();
;(()=>{
 const root=document.documentElement,b=document.createElement('button');
 b.type='button';b.id='tyTheme';b.className='plain';
 const render=()=>{
  const paper=root.dataset.theme==='paper';
  const label=paper?'切换到深色':'切换到手记浅色';
  b.title=label;b.setAttribute('aria-label',label);
  document.querySelector('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--bg').trim();
 };
 b.onclick=()=>{
  const t=root.dataset.theme==='paper'?'dark':'paper';root.dataset.theme=t;tintTyPoses();render();
  try{localStorage.setItem(key+'theme',t)}catch{}
  const url=new URL(location.href);
  if(url.searchParams.has('theme')){url.searchParams.set('theme',t);history.replaceState(history.state,'',url)}
 };
 render();$('#prefs').before(b)
})();

function tyDisplayTitle(a){
 const title=String(a.title||'');
 if(!a.archive)return title;
 return title.replace(/\s*·\s*(?:镜头\s*)?\d+\s*$/,'')||title
}
function tyRelativeZoom(zoom){
 return Math.abs(zoom-1)<.0001?'适应':Number(zoom.toFixed(2))+'×'
}
function tyVisualTags(tags=[]){
 const skip=new Set(['影视新增','本次新增','本次精选','新收录','第二轮新增','本机导入','待分类','电影','电影画面','动画电影','动画画面','剧照','游戏','插画','摄影','习作','油画','实拍','参考图','影视','动漫','画面','全部']);
 return [...new Set(tags.filter(t=>t&&!skip.has(t)))]
}
