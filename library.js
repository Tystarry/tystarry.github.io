'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(k,n=19)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${ICONS[k]||''}</svg>`;
const button=(icon,act,label,id='',cls='plain',n=19)=>`<button class="${cls}" data-action="${act}" data-id="${e(id)}" title="${e(label)}" aria-label="${e(label)}">${ic(icon,n)}</button>`;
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
const navs={home:['工作台','LayoutDashboard'],tools:['工具箱','PackageOpen'],hdri:['素材库','Box'],atlas:['参考图库','Images'],saved:['收藏夹','Heart']};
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
 $$('.toast').forEach(t=>t.classList.remove('show'));el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3000)
}
function mark(a){recent=[a.id,...recent.filter(k=>k!==a.id)].slice(0,45);store('history',recent)}
function fav(a,cls=''){return button('Heart','like',liked.has(a.id)?'取消收藏':'收藏',a.id,'plain fav '+cls+(liked.has(a.id)?' on':''))}
function like(id){
 const a=item(id),yes=!liked.has(a.id);if(yes)liked.add(a.id);else liked.delete(a.id);store('likes',[...liked]);
 $$('[data-action="like"]').filter(b=>b.dataset.id===String(id)).forEach(b=>{b.classList.toggle('on',yes);b.title=yes?'取消收藏':'收藏';b.setAttribute('aria-label',b.title)});
 if(page==='saved')render();notify(yes?'已添加至收藏夹':'已取消收藏');
}
function pop(html,cls=''){panel.className=cls;panel.innerHTML=html;if(!panel.open)panel.showModal();panel.scrollTop=0}
const closeBtn=()=>button('X','close','关闭');
const panelHead=(h,k='')=>`<div class="phead"><h2>${k?ic(k,22):''}${h}</h2>${closeBtn()}</div>`;
const more=(k,txt='查看全部')=>`<a href="#${k}" class="more">${txt}${ic('ChevronRight',16)}</a>`;
function nav(){
 $('#nav').innerHTML=Object.entries(navs).map(([k,[label,icon]])=>`<a href="#${k}" ${k===page?'aria-current="page"':''}>${ic(icon)}${label}</a>`).join('');
 $('#find').innerHTML=ic('Search',18)+'<span>搜索工具、素材或报错</span><kbd>Ctrl K</kbd>';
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
  return {at:hash(),y:Math.max(scrollY,0),id:keyFor(el),top:pos?.top||0,n:main.querySelectorAll('.axCard').length,filters:!!$('#axFacets:not([hidden])'),rail:strip?.scrollLeft||0,extra:$('.axSpot',main)?.scrollLeft||0}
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
  timer=setTimeout(()=>{if(h===hash()&&!view.open&&page==='atlas')save()},180)
 },{passive:true});
 return {save,desired,restore,enter,exit,go,back}
})();

function route(){
 const [h,q]=location.hash.slice(1).split('?');
 page=h==='ref'?'atlas':Object.hasOwn(navs,h)||h==='search'?h:'home';phrase=new URLSearchParams(q).get('q')||'';
 pickedTags.clear();if(page==='ref'&&new URLSearchParams(q).get('new')==='1')pickedTags.add('新收录');group=kind='全部';sort='推荐';if(panel.open)panel.close();if(view.open)view.close();render();Trail.restore();
}
function rank(a){const n=weighted.indexOf(a.id);return a.custom?-1:n<0?999:n}
const cover=a=>`<img loading="lazy" src="${assetUrl(a,true)}" alt="${e(a.title)}" style="transform:rotate(${Number(a.turn||0)}deg)">`;
const glyph=a=>`<span class="glyph ${a.color}">${ic(a.icon,23)}</span>`;
function tile(a){
 if(a.type==='tool')return `<article class="toolcard"><button class="openTool" data-action="open" data-id="${a.id}">${glyph(a)}<h3>${a.title}</h3><p>${a.desc}</p></button>
 <div class="toolfoot"><span>${a.platform}</span>${a.pkg?`<button data-action="download" data-id="${a.id}" class="textbtn">${ic('Download',16)}下载工具包</button>`:'<span>仅说明</span>'}</div>${fav(a)}</article>`;
 const hdr=a.type==='hdri';
 return `<article class="asset ${hdr?'hdr':'pic'}"><button class="assetOpen" data-action="open" data-id="${a.id}" aria-label="查看${e(a.title)}">
 <div class="frame">${cover(a)}${hdr?`<span class="spec">${res(a)}</span>`:''}</div>
 <div class="cap"><h3>${e(a.title)}</h3><div class="sub">${hdr?e(a.ext)+'<b>·</b>'+bytes(a.size):a.tags.slice(0,2).map(e).join('<b>·</b>')||e(a.ext)}</div></div>
 </button>${fav(a,'floating')}${['ref','hdri'].includes(a.type)?ATYBoard.pin(a):''}${button('Download','download',a.webPreview?'下载预览图 WebP':'下载原文件',a.id,'plain quickdl',18)}</article>`;
}
function shortcuts(){
 const list=ids([...new Set([...pins,...TOOLS.map(x=>x.id)])]).filter(a=>a.type==='tool').slice(0,4);
 return `<section class="shortcuts"><div class="section-title"><h2>常用工具</h2>${more('tools','全部工具')}</div>
 <div class="toolsList">${list.map(a=>`<div class="fast"><button class="fastMain" data-action="open" data-id="${a.id}">${glyph(a)}<span>${a.title}<small>${a.platform}</small></span></button>${a.pkg?button('Download','download','下载'+a.title,a.id,'plain',18):button('Info','open','阅读说明',a.id)}</div>`).join('')}</div></section>`;
}
function feature(){
 deck=ids([46,45,47,58,56]);if(!deck.length)deck=all().filter(a=>a.type==='ref').slice(0,5);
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
function home(){
 current=all().sort((a,b)=>rank(a)-rank(b));
 main.innerHTML=`<div class="above"><section id="feature">${feature()}</section>${shortcuts()}</div>`+row('hdri','HDRI 环境光',current.filter(a=>a.type==='hdri'))+row('atlas','创作参考',current.filter(a=>a.type==='ref'))+row('saved?recent=1','最近查看',ids(recent));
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
  const corpus=normal([a.title,a.platform,a.archive?.group,a.archive?.cat,a.archive?.school,a.archive?.series,a.archive?.creator,a.archive?.originalName,a.archive?.work,a.archive?.alias,a.archive?.studio,a.archive?.dp,a.archive?.genre,a.archive?.year,...a.tags,a.ext,a.file,a.sourceFile,a.name,a.keywords,a.desc,a.type==='tool'?'工具插件脚本':a.type==='ref'?'摄影参考图照片':a.type==='hdri'?'hdri环境光全景'+res(a):'素材'].filter(Boolean).join('/'));
  let score=normal(a.title)===query?140:corpus.includes(query)?75:0;
  if(synonyms[a.id]?.test(query))score+=75;
  for(const term of terms)if(corpus.includes(term))score+=term.length>1?18:8;
  for(const terms of termGroups)if(terms.some(x=>query.includes(x))&&terms.some(x=>corpus.includes(x)))score+=10;
  for(const t of a.tags)if(t.length>1&&query.includes(normal(t)))score+=12;
  const coherent=relevant.every(set=>set.some(x=>corpus.includes(x)))&&alltags.every(tag=>corpus.includes(tag));
  return {a,score,coherent};
 }).filter(hit=>hit.score>0);
 const matchedTools=grades.filter(x=>synonyms[x.a.id]?.test(query));
 if(matchedTools.length&&/error|warning|uniquename|locked|defaulttexturelist|报错|出现错误/.test(query))return matchedTools.sort((x,y)=>y.score-x.score).map(x=>x.a);
 const complete=grades.filter(x=>x.coherent);
 return (complete.length?complete:grades).sort((a,b)=>b.score-a.score||rank(a.a)-rank(b.a)).map(h=>h.a);
}
function pageItems(){
 if(page==='saved')return kind==='最近查看'?ids(recent):ids([...liked].reverse());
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
 main.innerHTML=`<div class="libraryHead"><h1>${page==='search'?'搜索结果':navs[page][0]} <em>${result.length}</em></h1>${page==='ref'?'<a class="axPortal" href="#atlas">按作品 / 作者浏览 ↗</a>':''}
 ${page==='ref'?`<button class="rfGuideBtn" data-action="refHelp" aria-label="参考图使用说明" title="参考图使用说明">${ic("CircleHelp",16)}<span>使用说明</span></button><div class="toggle refGalleryModes"><button data-action="refMode" data-id="color" aria-pressed="${!refGray}" class="${refGray?'':'active'}">${ic('Palette',16)}彩色</button><button data-action="refMode" data-id="gray" aria-pressed="${refGray}" class="${refGray?'active':''}">${ic('Blend',16)}黑白</button></div>`:''}
 ${page==='search'?`<button class="searchchip" data-action="search">${ic('Search',16)}${e(phrase)}</button>`:''}
 ${page==='saved'?`<div class="toggle">${['我的收藏','最近查看'].map(t=>`<button class="${t===kind?'active':''}" data-action="kind" data-id="${t}">${t}</button>`).join('')}</div>`:''}</div>
 <div class="filters">${page==='ref'?refFilters(choices,selected):`<div class="chips">${choices.map(t=>`<button data-action="filter" aria-pressed="${selected(t)}" data-id="${e(t)}" class="${selected(t)?'active':''}">${e(t)}</button>`).join('')}</div>`}
 <label class="sort">${ic('ListFilter',17)}<select id="sort" aria-label="排列方式">${['推荐','最新导入','名称排序','文件从小到大','仅看收藏'].filter(t=>page!=='tools'||!['最新导入','文件从小到大'].includes(t)).map(s=>`<option ${sort===s?'selected':''}>${s}</option>`).join('')}</select>${ic('ChevronDown',15)}</label></div>
 ${result.length?`<div class="grid ${page==='tools'?'toolgrid':''}">${result.slice(0,48).map(tile).join('')}</div>${result.length>48?'<button id="rfMoreCards" class="btn">继续加载</button>':''}`:
 `<div class="empty">${ic(page==='saved'?'Heart':'Search',34)}<h3>${page==='saved'&&!list.length?(kind==='最近查看'?'还没有浏览记录':'还没有收藏'):'没有符合条件的资源'}</h3>
 <button class="btn" data-action="reset">${page==='saved'&&!list.length?'回到工作台':page==='search'?'换个关键词':'清除筛选'}</button></div>`}`;
 const more=$('#rfMoreCards',main);
 if(more){
  const grid=$('.grid',main);let count=48;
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
function render(){nav();if(page==='atlas'){Atlas.render();return}page==='home'?home():library()}
