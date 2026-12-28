/* TY  ·  导航栏收图助手   |   在 TY Studio 初始化完成后载入 */
;(()=>{
 'use strict'
 const brand=document.querySelector('header .bar .brand'),logo=brand?.querySelector('svg')
 if(!logo||document.querySelector('.tg-home')||typeof Boards==='undefined'||typeof openDetail!=='function')return
 const css=document.createElement('style')
 css.textContent=".tg-home {\n  display:flex; align-items:center; position:relative; flex:none; isolation:isolate;\n  --tg-line:var(--accent,#98b69f); --tg-ink:var(--bg,#141516); --tg-plate:var(--panel,#1d1f20);\n}\n.tg-home>.brand>svg {visibility:hidden}\n.bar .tg-home>.brand{gap:7px}\n.bar .tg-home .tg-word{display:flex;align-items:center;flex:none;width:46px;min-height:44px;color:var(--tg-line)}\n.bar .tg-home .tg-word svg{display:block;width:100%;height:auto;color:inherit;pointer-events:none;animation:none}\n.bar .tg-home>.brand:hover .tg-word{color:color-mix(in srgb,var(--tg-line) 80%,var(--text))}\n@media(max-width:1030px){.bar .tg-home .tg-word{width:31px}.bar .tg-home>.brand{gap:4px;margin-right:4px}}\n@media(max-width:760px){.bar .tg-home .tg-word{width:32px}.bar .tg-home>.brand{gap:5px;margin-right:0}}\n@media(max-width:430px){.bar .tg-home .tg-word{width:28px}.bar .tg-home>.brand{gap:4px}}\n@media(max-width:340px){.bar .tg-home .tg-word{width:25px}}\n.tg-home .tg-cat {\n  position:absolute; left:0; top:50%; transform:translateY(-50%); padding:0; border:0;\n  display:grid;place-items:center; cursor:pointer; border-radius:7px; color:var(--tg-line);\n  background:transparent; min-height:42px; min-width:0; height:var(--th,48px); width:var(--tw,60px);\n  overflow:visible; touch-action:manipulation; outline-offset:3px;\n}\n.tg-home .tg-cat>svg{display:block;width:100%;height:auto;max-height:100%;overflow:visible;pointer-events:none}\n.tg-cat .tg-turn{transform-origin:24px 19px;transform:translate(var(--tx,0px),var(--ty,0px)) rotate(var(--angle,0deg));transition:transform .34s cubic-bezier(.3,.7,.25,1)}\n.tg-cat .tg-pupils{transform:translate(var(--gx,0px),var(--gy,0px));transition:transform .2s ease-out}\n.tg-cat .tg-blink{transform-origin:24px 21.35px}\n.tg-cat .tg-closed{opacity:0}\n.tg-cat.tg-sleep .tg-turn{transform:translate(0,1px) rotate(-4deg)}\n.tg-cat:is(.tg-sleep,.tg-nice) .tg-blink{opacity:0}\n.tg-cat:is(.tg-sleep,.tg-nice) .tg-closed{opacity:1}\n.tg-cat.tg-sleep .tg-closed{transform:translate(0,42.7px) scale(1,-1)}\n.tg-cat.tg-wait .tg-turn,.tg-cat.tg-over .tg-turn{transform:translate(0,-1.4px) rotate(-5deg)}\n.tg-cat.tg-over{background:#93b39c1a;box-shadow:0 0 0 1px var(--accent)}\n.tg-cat.tg-nice .tg-turn{transform:translate(1px,0) rotate(4deg)}\n@media(prefers-reduced-motion:no-preference){\n .tg-cat:not(.tg-still,.tg-playing) .tg-blink{animation:tg-blink 8.6s 1.25s infinite}\n .tg-panel{animation:tg-open .14s ease-out}\n}\n@keyframes tg-blink{0%,1%,3.5%,53%,55.5%,57%,59.5%,100%{transform:scaleY(1)}2.3%,54.3%,58.25%{transform:scaleY(.07)}}\n@keyframes tg-open{from{opacity:.1;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}\n@media(prefers-reduced-motion:reduce){.tg-cat *{transition:none!important;animation:none!important}}\n.tg-cat.tg-still *,.tg-cat.tg-playing :is(.tg-turn,.tg-pupils){transition:none!important;animation:none!important}\n.tg-panel .tg-bottom .tg-animate:disabled{opacity:.4;cursor:default}\n.tg-panel{\n position:fixed;box-sizing:border-box;width:min(354px,calc(100vw - 24px));max-height:calc(100dvh - var(--tg-top,76px) - 10px);top:var(--tg-top,76px);left:var(--tg-left,3vw);\n background:var(--panel,#1d1f20);color:var(--text,#e7eae8);border:1px solid var(--line,#323436);box-shadow:0 14px 40px #0006,0 2px 5px #0004;\n border-radius:10px;z-index:143;padding:13px 14px 9px;line-height:1.4;overflow:auto;overscroll-behavior:contain;letter-spacing:0;\n font:13px/1.5 \"Segoe UI\",\"Microsoft YaHei UI\",\"Microsoft YaHei\",sans-serif;\n}\n.tg-panel[hidden]{display:none!important}\n.tg-panel button{font:inherit;color:inherit;cursor:pointer;padding:0;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;background:transparent;border:none;min-height:0;border-radius:5px;box-shadow:none}\n.tg-panel button:focus-visible,.tg-home .tg-cat:focus-visible{outline:2px solid var(--accent);outline-offset:2px}\n.tg-panel button:hover{background:var(--raise,#282a2b);color:var(--text)}\n.tg-panel button svg{flex:none}\n.tg-panel .tg-board{display:flex;align-items:center;gap:5px}\n.tg-panel .tg-active{flex:1;justify-content:flex-start;padding:5px 3px;gap:9px;font-size:14px;font-weight:550}\n.tg-active svg{color:var(--accent)}\n.tg-panel .tg-active span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}\n.tg-panel small{color:var(--muted);font-weight:400;font-size:12px;white-space:nowrap}\n.tg-panel .tg-square{width:32px;height:32px;color:#adb3af;flex:none}\n.tg-panel .tg-hot{background:#33433a;color:#bfdcc9}\n.tg-panel .tg-tabs{display:flex;gap:16px;margin:11px 0 12px;border-block-end:1px solid var(--line)}\n.tg-panel .tg-tabs button{border-radius:0;padding:0 1px 9px;position:relative;color:var(--muted)}\n.tg-panel .tg-tabs button[aria-pressed=true]{color:#bbd6c0}\n.tg-panel .tg-tabs button[aria-pressed=true]:after{content:\"\";height:2px;background:var(--accent);position:absolute;bottom:-1px;left:1px;right:1px}\n.tg-panel .tg-tabs button:hover{background:none;color:#fff}\n.tg-panel .tg-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;align-items:start}\n.tg-grid>div{position:relative;isolation:isolate}\n.tg-panel .tg-thumb{aspect-ratio:1.34;width:100%;position:relative;overflow:hidden;border-radius:5px;background:#141516}\n.tg-panel .tg-thumb img{display:block;width:100%;height:100%;object-fit:cover;transition:opacity .14s}\n.tg-panel .tg-thumb:hover img{opacity:.78}\n.tg-panel .tg-plus{position:absolute;right:3px;bottom:3px;color:#f1f2ef;width:25px;height:25px;background:#151718d4;border:1px solid #ffffff24;border-radius:5px}\n.tg-panel .tg-plus:hover{background:#acc7b1;color:#19251e}\n.tg-panel .tg-plus:disabled{opacity:1;background:#26382ef5;color:#b5d2bf;cursor:default}\n.tg-panel .tg-empty{min-height:75px;display:flex;align-items:center;justify-content:center;grid-column:1/-1;font-size:13px;color:var(--muted)}\n.tg-panel .tg-bottom{display:flex;gap:5px;align-items:center;justify-content:space-between;margin-top:12px;padding-top:7px;border-top:1px solid var(--line)}\n.tg-panel .tg-bottom button{padding:5px 7px;font-size:12px;color:var(--muted)}\n.tg-panel .tg-bottom .tg-animate{width:44px;padding:4px 0;color:var(--accent,#98b69f)}\n.tg-panel .tg-bottom .tg-animate:hover:not(:disabled){color:#fff}\n.tg-panel .tg-bottom button:first-child{color:#b5d0bc}\n.tg-panel .tg-bottom button:hover{color:#fff}\n.tg-panel .tg-bottom button[aria-pressed=false] svg{opacity:.48}\n.tg-panel .tg-start{display:flex;gap:8px;align-items:center;min-height:34px;padding:0 7px;margin:3px 0 0;color:var(--muted);font-size:12px;cursor:pointer}\n.tg-panel .tg-start:hover{color:var(--text)}\n.tg-panel .tg-start input{appearance:none;flex:none;padding:0;margin:0 0 0 auto;cursor:pointer;height:17px;width:30px;border-radius:12px;border:1px solid #8b999565;background:transparent;display:grid;align-items:center}\n.tg-panel .tg-start input:checked{background:var(--accent);border-color:var(--accent)}\n.tg-panel .tg-start input:before{content:\"\";width:11px;height:11px;display:block;border-radius:50%;margin-left:2px;background:var(--muted)}\n.tg-panel .tg-start input:checked:before{transform:translateX(13px);background:var(--bg)}\n.tg-panel .tg-start input:focus-visible{outline:2px solid var(--accent);outline-offset:3px}\n@media(pointer:coarse){.tg-panel .tg-start{min-height:42px}}\n@media(pointer:coarse){.tg-panel .tg-plus{width:32px;height:32px}.tg-panel .tg-tabs button{padding:6px 0 11px}.tg-panel .tg-bottom button{min-height:36px}}\n"
 document.head.appendChild(css)
 const home=document.createElement('div'),cat=document.createElement('button'),box=document.createElement('section')
 home.className='tg-home'
 brand.before(home);home.append(brand)
 const name=Array.from(brand.childNodes).find(n=>n.nodeType===3&&n.textContent.trim()==='TY')
 if(name){
  const word=document.createElement('span')
  word.className='tg-word';word.innerHTML="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 52 36\" fill=\"currentColor\" aria-hidden=\"true\">\n<path d=\"M1.6 7.4C1.1 5.5 2.3 4.4 4.4 4.2Q11.7 3.1 19.5 3.1C22.1 3 23.1 3.9 23 5.3C22.9 6.8 21.8 7.2 20.2 7.2L15 7.4Q14.7 13.6 14 20.1L13.6 28.8C13.4 32.6 8.9 32.4 9.1 28.3C9.4 19.5 10.6 13 10.5 7.9C6.4 8 2.3 10.3 1.6 7.4Z\"/>\n<path d=\"M25.8 7.1C24.4 4.3 28.5 2.6 29.9 5.8Q32.1 11 35.6 15.3C38 12.7 41.8 7 44.7 3.4C46.9 .5 50.1 3.4 48.1 6.2L37.9 19C37.6 22.3 37.2 25.8 37.1 28.7C37 31.9 32.3 31.9 32.5 28.5Q32.8 23.4 33.2 19.1Q28.3 12.9 25.8 7.1Z\"/>\n</svg>"
  if(!brand.hasAttribute('aria-label'))brand.setAttribute('aria-label','TY 工作台')
  name.replaceWith(word)
 }
 cat.className='tg-cat';cat.type='button'
 cat.setAttribute('aria-label','汤圆 · 收图助手');cat.setAttribute('aria-controls','tg-tray')
 cat.setAttribute('aria-expanded','false');cat.setAttribute('aria-haspopup','dialog')
 cat.title='收图助手 · 拖图到这里加入参考板'
 cat.innerHTML="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 38\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n <g class=\"tg-turn\">\n  <path stroke-width=\"3.05\" d=\"M17.2 10.8 11 3.6Q9.2 1.6 8.6 4.6L6.9 15.4C2 28.2 11 34.3 24 34.3S46 28.2 41.1 15.4L39.4 4.6Q38.8 1.6 37 3.6L30.8 10.8Q24 9.2 17.2 10.8Z\"/>\n  <path stroke-width=\"2.4\" d=\"M20 10.8v3m4-3.5v4.9m4-4.4v3M2 21l7.5 1M2.8 28l7.3-2.3M46 21l-7.5 1m6.7 6-7.3-2.3\"/>\n  <g class=\"tg-pupils\">\n   <path class=\"tg-blink\" stroke-width=\"3.1\" d=\"M15.7 20.3v2.1m16.6-2.1v2.1\"/>\n   <path class=\"tg-closed\" stroke-width=\"2.45\" d=\"M13.3 21.7q2.4-3.1 4.8 0M29.9 21.7q2.4-3.1 4.8 0\"/>\n  </g>\n  <path stroke-width=\"1.8\" d=\"M21.8 23.7h4.4L24 26zM24 26q-1 2.1-3.1 1.5M24 26q1 2.1 3.1 1.5\"/>\n </g>\n <g class=\"tg-toy\" opacity=\"0\">\n  <path class=\"tg-string\" stroke-width=\"1.4\"/>\n  <g class=\"tg-yarn\">\n   <circle r=\"4.4\" stroke=\"none\" fill=\"currentColor\"/>\n   <path stroke=\"var(--tg-ink)\" stroke-width=\".55\" d=\"M-3.7-2.2Q.1-2.7 4 1 M-2.8-3.5Q1.5-3.4 4.3-.5M-3.9 1.9Q-3.5-.4-2-1.9M-2.9 3.3Q-2.2.6-.3-1.4M-1.4 4Q-.3 1.3 1.3-.9M-.1 1.4Q1.7 2.4 3.9 1.9M-.6 2.5Q1 3.4 2.8 3.3\"/>\n  </g>\n </g>\n</svg>"
 home.prepend(cat)
 box.id='tg-tray';box.className='tg-panel';box.hidden=true
 box.setAttribute('role','dialog');box.setAttribute('aria-label','收图助手')
 document.body.appendChild(box)
 function fit(){
  const r=logo.getBoundingClientRect()
  if(r.width){home.style.setProperty('--tw',r.width+'px');home.style.setProperty('--th',r.height+'px')}
  if(box.hidden)return
  box.style.setProperty('--tg-left',Math.max(12,Math.min(r.left,innerWidth-box.offsetWidth-12))+'px')
  box.style.setProperty('--tg-top',Math.max(r.bottom+8,brand.closest('header').getBoundingClientRect().bottom+3)+'px')
 }
 fit();new ResizeObserver(fit).observe(logo);window.addEventListener('resize',fit)
 const mq=matchMedia('(prefers-reduced-motion: reduce)')
 let animate=read('assistantMotion',true),sleep=0,cheer=0,tab='list',last=0,idle=false,frame=0,mx=0,my=0
 const active=()=>animate&&!mq.matches&&!document.hidden
 function resetPose(){
  for(const k of ['--tx','--ty','--angle','--gx','--gy'])cat.style.removeProperty(k)
  cat.classList.remove('tg-sleep','tg-nice');idle=false
 }
 const el=s=>cat.querySelector(s)
 const toy=el('.tg-toy'),ball=el('.tg-yarn'),string=el('.tg-string'),face=el('.tg-turn'),eyes=el('.tg-pupils')
 let ballRAF=0,restTimer=0,playing=false,cycle=0
 function stopBall(){
  if(!playing)return
  cancelAnimationFrame(ballRAF);playing=false;cat.classList.remove('tg-playing')
  toy.setAttribute('opacity','0')
  for(const n of [face,eyes])n.style.removeProperty('transform')
 }
 function playBall(manual=false){
  const blocked=()=>document.querySelector(manual?'dialog:modal,#ty-wool':'dialog[open],#ty-wool')
  if(!active()||!box.hidden||cat.matches('.tg-wait,.tg-over')||blocked()||(!manual&&cat.matches(':hover')))return
  // The toy is an idle action. Only user activity should restart the rest timer.
  clearTimeout(restTimer);stopBall();resetPose()
  const time=performance.now()
  playing=true;cat.classList.add('tg-playing')
  const s=(a,b,t)=>{const k=Math.min(1,Math.max(0,(t-a)/(b-a)));return k*k*(3-2*k)}
  const pos=t=>{
   const u=s(.42,1.64,t),v=s(1.78,2.96,t),w=s(3.12,4.08,t)
   return [6+36*u-35*v+32*w,35.2-1.8*Math.sin(Math.PI*u)-1.35*Math.sin(Math.PI*v)-1.1*Math.sin(Math.PI*w)]
  }
  const animateToy=now=>{
   if(!playing)return
   const t=(now-time)/1000
   if(t>=4.6||!active()||!box.hidden||blocked()){stopBall();return}
   const f=s(0,.48,t)*(1-s(4,4.58,t)),show=s(.31,.7,t)*(1-s(3.78,4.16,t))
   const [x,y]=pos(t),gaze=(pos(t+.06)[0]-24)/18,follow=(pos(t-.11)[0]-24)/18
   const nod=Math.sin(Math.PI*s(1.49,1.93,t))+Math.sin(Math.PI*s(2.81,3.26,t))
   face.style.transform='translate('+follow*1.7*f+'px,'+((-4.65+.94*nod)*f)+'px) rotate('+follow*7*f+'deg) scale('+(1-.19*f)+')'
   eyes.style.transform='translate('+gaze*1.07*f+'px,'+.95*f+'px)'
   toy.setAttribute('opacity',Math.min(1,3*show))
   ball.setAttribute('transform','translate('+x+' '+y+') rotate('+((x-6)*180/(4.4*Math.PI))+') scale('+show+')')
   const [a,b]=pos(t-.39),[c,d]=pos(t-.2)
   string.setAttribute('d','M'+a+' '+(b+.7)+' Q'+c+' '+(d+4.8*show)+' '+x+' '+(y+1))
   string.setAttribute('opacity',show)
   ballRAF=requestAnimationFrame(animateToy)
  }
  ballRAF=requestAnimationFrame(animateToy)
 }
 function breathe(delay=0){
  clearTimeout(sleep);clearTimeout(restTimer)
  stopBall()
  if(idle){cat.classList.remove('tg-sleep');idle=false}
  if(active()&&box.hidden){
   const delayMs=cycle===0?10000:18000
   restTimer=setTimeout(()=>{if(!document.querySelector('#ty-wool')){cycle++;playBall()}},delay||delayMs)
   sleep=setTimeout(()=>{
   if(!active()||!box.hidden||cat.matches(':hover,.tg-wait')||document.querySelector('dialog[open],#ty-wool'))return
   resetPose();idle=true;cat.classList.add('tg-sleep')
   },35000)
  }
 }
 function motion(){
  cat.classList.toggle('tg-still',!active());resetPose();breathe()
 }
 motion();mq.addEventListener('change',motion);document.addEventListener('visibilitychange',motion)
 function glance(){
  frame=0
  if(!active()||cat.matches('.tg-wait,.tg-nice')||!box.hidden)return
  const r=cat.getBoundingClientRect(),x=mx-r.x-r.width*.5,y=my-r.y-r.height*.5
  const w=Math.max(0,1-Math.hypot(x,y)/410)
  const vx=Math.tanh(x/64)*w,vy=Math.tanh(y/56)*w
  for(const [k,v] of [['--tx',vx*1.2],['--ty',vy*.9],['--angle',vx*4],['--gx',vx*1.1],['--gy',vy*1.15]])cat.style.setProperty(k,v.toFixed(2)+(k==='--angle'?'deg':'px'))
 }
 window.addEventListener('pointermove',ev=>{
  if(!active()||ev.pointerType==='touch'||document.querySelector('dialog[open]'))return
  if(playing||idle||performance.now()-last>900){last=performance.now();breathe()}
  if(ev.clientX>560||ev.clientY>490){if(mx>560||my>490)return}
  mx=ev.clientX;my=ev.clientY
  if(!frame)frame=requestAnimationFrame(glance)
 },{passive:true})
 document.addEventListener('pointerdown',ev=>{
  if(!cat.contains(ev.target)&&!box.contains(ev.target))close()
  breathe()
 },true)
 function nice(){
  if(!active())return
  breathe();clearTimeout(cheer);cat.classList.remove('tg-nice')
  void cat.offsetWidth;cat.classList.add('tg-nice')
  cheer=setTimeout(()=>cat.classList.remove('tg-nice'),885)
 }
 new MutationObserver(changes=>{
  if(changes.some(m=>!m.oldValue?.includes('purr'))&&brand.classList.contains('purr'))nice()
 }).observe(brand,{attributes:true,attributeOldValue:true,attributeFilter:['class']})
 const tabs=[['list','当前页'],['recent','最近看过'],['liked','收藏']]
 const icon=(key,n=17)=>ic(key,n)
 function sheet(){
  if(tab==='liked')return ids([...liked].reverse()).filter(a=>a.type==='ref'||a.type==='hdri')
  if(tab==='recent')return ids(recent).filter(a=>a.type==='ref'||a.type==='hdri')
  if(view.open&&detail?.type==='ref')return ids([...new Set([detail.id,...sequence])])
  const rows=[...document.querySelectorAll('#app .axCard[data-art], #app [data-action=like], #app [data-addart], #app [data-action=open]')].filter(el=>el.getClientRects().length>0)
  const order=rows.map(el=>({id:el.dataset.art||el.dataset.id||el.dataset.addart,r:el.getBoundingClientRect()}))
  const visible=order.filter(el=>el.r.bottom>80&&el.r.top<innerHeight)
  return ids([...new Set([...visible,...order].map(a=>a.id).filter(Boolean))]).filter(a=>a.type==='ref'||a.type==='hdri')
 }
 let source=[]
 function paint(focus=''){
  const b=Boards.active(),added=new Set(b.nodes.map(n=>String(n.ref)))
  source=sheet()
  const openFloat=document.querySelector('.top-actions [data-float="board"]')?.getAttribute('aria-pressed')==='true'
  const rows=source.slice(0,6).map((a,i)=>{
   const done=added.has(String(a.id)),name=e(a.title||a.name)
   return '<div><button class="tg-thumb" data-view="'+i+'" aria-label="查看 '+name+'" title="'+name+'"><img src="'+e(assetUrl(a,true))+'" alt="" draggable="false"></button>'+
    '<button class="tg-plus" data-take="'+i+'" aria-label="'+(done?'已在参考板中':'加入参考板')+' · '+name+'" title="'+(done?'已在参考板中':'加入 '+e(b.name))+'" '+(done?'disabled':'')+'>'+icon(done?'Check':'Plus',16)+'</button></div>'
  }).join('')
  const empty=tab==='recent'?'打开过的参考图会留在这里':tab==='liked'?'收藏的参考图会留在这里':'打开图库，选一张图放进参考板'
  box.innerHTML='<div class="tg-board"><button class="tg-active" data-do="desk" title="打开当前参考板">'+icon('PanelsTopLeft',18)+'<span>'+e(b.name)+'</span><small>'+b.nodes.length+' 项</small></button>'+
    '<button class="tg-square '+(openFloat?'tg-hot':'')+'" data-do="float" aria-label="悬浮参考板" aria-pressed="'+openFloat+'" title="悬浮参考板">'+icon('PictureInPicture2',17)+'</button>'+
    '<button class="tg-square" data-do="close" aria-label="关闭">'+icon('X')+'</button></div>'+
    '<div class="tg-tabs" role="group" aria-label="选图范围">'+tabs.map(([k,name])=>'<button data-tg-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+name+'</button>').join('')+'</div>'+
    '<div class="tg-grid">'+(rows||'<div class="tg-empty">'+empty+'</div>')+'</div>'+
    '<div class="tg-bottom">'+(window.TYYarn?'<button data-do="replay"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5v6h6M3 11a9 9 0 1 1 1.5 6"/></svg>重播开场</button>':'<button data-do="library">'+icon('Images',15)+'参考图库'+icon('ChevronRight',13)+'</button>')+
    '<button class="tg-animate" data-do="ball" aria-label="播放毛线球动画" '+(active()?'':'disabled')+'><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="9" cy="9" r="7"/><path d="M3 6Q10 6 13 14M4 4Q12 4 15 12M5 14Q6 10 9 9M9 16Q11 14 15.5 16T19 14"/></svg></button>'+
    '<button data-do="motion" aria-pressed="'+active()+'" title="'+(mq.matches?'跟随系统减少动态效果设置':'切换小猫动作')+'">'+icon(active()?'Sun':'Moon',14)+(active()?'动态开启':'动态关闭')+'</button></div>'
  if(window.TYYarn?.autoplay){
   box.insertAdjacentHTML('beforeend','<label class="tg-start" for="tg-intro-auto">不再自动播放开场'+
     (mq.matches?'<small>系统已减少动态效果</small>':'')+
     '<input type="checkbox" id="tg-intro-auto" autocomplete="off"'+(!window.TYYarn.autoplay()?' checked':'')+'></label>')
  }
  const match=box.querySelector('[data-do="float"]')
  if(!match.querySelector('svg>*'))match.innerHTML='<svg width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.65" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><rect x="11" y="11" width="8" height="6" rx="1"/></svg>'
  if(focus)box.querySelector(focus)?.focus({preventScroll:true})
  fit()
 }
 function close(refocus=false){
  if(box.hidden)return
  box.hidden=true;cat.setAttribute('aria-expanded','false')
  if(refocus)cat.focus({preventScroll:true})
  breathe()
 }
 cat.addEventListener('click',ev=>{
  if(!box.hidden){close();return}
  resetPose();box.hidden=false;cat.setAttribute('aria-expanded','true')
  tab='list';if(sheet().length===0)tab='recent'
  paint(ev.detail===0?'[data-do=desk]':'')
 })
 box.addEventListener('change',ev=>{
  if(ev.target.id!=='tg-intro-auto')return
  const result=window.TYYarn.setAutoplay(!ev.target.checked)
  if(result==='local')notify(ev.target.checked?'已停止自动播放，可点「重播开场」':'每次打开或刷新网站都会播放开场')
  else notify(result==='session'?'开场偏好仅在当前标签页生效':'浏览器未允许保存开场偏好')
 })
 box.addEventListener('click',ev=>{
  const btn=ev.target.closest('button')
  if(!btn||btn.disabled)return
  const data=btn.dataset,focus=ev.detail===0
  if(data.tgTab){tab=data.tgTab;paint(focus?'[data-tg-tab='+tab+']':'');return}
  if(data.take!==undefined){
   const a=source[+data.take];if(!a)return
   Boards.add(a.id)
   const n=+data.take
   paint(focus?'[data-view="'+n+'"]':'');return
  }
  if(data.view!==undefined){const a=source[+data.view];close();if(a)openDetail(a.id,source);return}
  switch(data.do){
   case 'close':close(true);break
   case 'replay':close(focus);window.TYYarn?.play();break
   case 'ball':close();playBall(true);break
   case 'desk':close();if(view.open)leaveImageFor('#desk');else location.hash='desk';break
   case 'library':close();location.hash='atlas';break
   case 'float':close();document.querySelector('.top-actions [data-float="board"]')?.click();break
   case 'motion':
    if(!mq.matches){animate=!animate;store('assistantMotion',animate);motion()}
    else notify('系统已启用减少动态效果')
    paint(focus?'[data-do=motion]':'');break
  }
 })
 window.addEventListener('hashchange',()=>close())
 window.addEventListener('scroll',()=>{if(!box.hidden)fit();breathe()},{passive:true})
 document.addEventListener('focusin',ev=>{if(!box.hidden&&!box.contains(ev.target)&&!cat.contains(ev.target))close()})
 window.addEventListener('keydown',ev=>{
  if(box.hidden){breathe();return}
  if(ev.key==='Escape'){ev.preventDefault();ev.stopImmediatePropagation();close(true);return}
  if(ev.key==='Tab'){
   const choices=[cat,...box.querySelectorAll('button:not(:disabled),input:not(:disabled)')],index=choices.indexOf(document.activeElement)
   ev.preventDefault();choices[(index+(ev.shiftKey?-1:1)+choices.length)%choices.length].focus()
  }
 },true)
 let dragging=''
 const stopDrag=()=>{dragging='';cat.classList.remove('tg-wait','tg-over')}
 document.addEventListener('dragstart',ev=>{
  const c=ev.target.closest('#app .axCard[data-art], #app .tyFocus [data-art]')
  if(!c)return
  close();breathe();dragging=c.dataset.art
  cat.classList.add('tg-wait')
 })
 cat.addEventListener('dragover',ev=>{
  if(!dragging)return
  ev.preventDefault();ev.dataTransfer.dropEffect='copy';cat.classList.add('tg-over')
 })
 cat.addEventListener('dragleave',()=>cat.classList.remove('tg-over'))
 cat.addEventListener('drop',ev=>{
  if(!dragging)return
  const id=dragging;stopDrag();ev.preventDefault();ev.stopPropagation()
  if(!item(id)||isDeleted(item(id)))return
  if(Boards.active().nodes.some(n=>String(n.ref)===String(id))){notify('这张图已在当前参考板里');return}
  Boards.add(id)
 })
 document.addEventListener('dragend',stopDrag)
 window.addEventListener('blur',()=>{stopDrag();close()})
})()
