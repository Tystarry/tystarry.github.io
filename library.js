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
  stopLoad?.();const finish=stopLoad=window.TYPaletteLoader?.start(hero) || (()=>{});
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
