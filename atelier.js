'use strict';
// Editing is separate from the browser's navigation history. Text fields retain native undo.
const HistoryTY=(()=>{
 let past=[],future=[],busy=false,seq=0,flush=null;
 const scope=()=>view.open?(view.dataset.session||'other'):page==='desk'?'board':'shelf';
 const eligible=x=>x.scope===scope()||x.scope==='shelf'||(!view.open&&page==='home'&&x.scope==='board');
 const buttons=()=>`<div class="tyHistory"><button data-undo="undo" title="撤销  Ctrl + Z" aria-label="撤销">${ic('Undo2',18)}</button><button data-undo="redo" title="重做  Ctrl + Shift + Z" aria-label="重做">${ic('Undo2',18)}</button></div>`;
 const sync=()=>$$('[data-undo]').forEach(b=>{const isUndo=b.dataset.undo==='undo',it=(isUndo?past:future).findLast(eligible);b.disabled=!it||busy;b.title=(isUndo?'撤销':'重做')+(it?' · '+it.name:'')+(isUndo?'  Ctrl + Z':'  Ctrl + Shift + Z')});
 function session(){view.dataset.session='v'+(++seq);queueMicrotask(sync);return view.dataset.session}
 function end(id){past=past.filter(x=>x.scope!==id);future=future.filter(x=>x.scope!==id);delete view.dataset.session;queueMicrotask(sync)}
 function push(name,undo,redo,where=scope()){
  if(busy)return;
  const boardEvent=where==='board'||name==='添加素材'||name==='调整白球';
  if(boardEvent)future=future.filter(h=>!h.boardEvent);
  past.push({name,undo,redo,scope:where,boardEvent});if(past.length>90)past.shift();
  future=future.filter(t=>t.scope!==where);sync()
 }
 async function run(redo=false){
  if(busy)return;flush?.();
  const from=redo?future:past,to=redo?past:future,j=from.findLastIndex(eligible);
  if(j<0){notify(redo?'没有可重做的操作':'没有可撤销的操作');return}
  const h=from[j];busy=true;
  try{await h[redo?'redo':'undo']();from.splice(j,1);to.push(h);notify((redo?'已重做':'已撤销')+' · '+h.name)}
  catch(err){notify(err.message||'操作未完成')}finally{busy=false;sync()}
 }
 document.addEventListener('keydown',ev=>{
  if(ev.isComposing||!(ev.metaKey||ev.ctrlKey)||ev.altKey||!['y','z'].includes(ev.key.toLowerCase()))return;
  if(ev.target.closest('textarea,[contenteditable=true],input:not([type=range]):not([type=checkbox]):not([type=color])'))return;
  if(panel.open&&!ev.target.closest('.rfRig'))return;
  ev.preventDefault();ev.stopImmediatePropagation();run(ev.shiftKey||ev.key.toLowerCase()==='y')
 },true);
 document.addEventListener('click',ev=>{const b=ev.target.closest('[data-undo]');if(b)run(b.dataset.undo==='redo')});
 // Capture a complete gesture as a single change, including range drags and key repeats.
 function watch(el,get,restore){
  const sid=session(),events=new AbortController(),on=(n,fn)=>el.addEventListener(n,fn,{signal:events.signal,capture:true});
  let before=null,active=false,timer;
  const save=()=>{if(!before)return;const after=get(),v=before;before=null;
   if(after&&JSON.stringify(v)!==JSON.stringify(after))push('工具调整',()=>restore(structuredClone(v)),()=>restore(structuredClone(after)),sid)};
  const start=ev=>{if(busy||ev.ctrlKey||ev.metaKey||ev.target.closest('.tyFloat,[data-float]')||!ev.target.closest('.refStudio,.rfRig')||ev.target.closest('[data-undo],.refOps,textarea,.tyBack,.compareBoard'))return;
   if(!before)before=get()};
  flush=save;const postpone=()=>{clearTimeout(timer);timer=setTimeout(save,0)};const finish=()=>{active=false;postpone()};
  on('pointerdown',ev=>{start(ev);active=true});on('pointerup',finish);on('pointercancel',finish);
  on('click',ev=>{start(ev);postpone()});on('keydown',ev=>{if(!ev.repeat)start(ev)});on('keyup',finish);
  on('focusin',ev=>{if(ev.target.matches('input[type=number]'))start(ev)});
  on('change',()=>{if(!active)finish()});
  on('wheel',ev=>{if(ev.target.id!=='rfPhoto')return;start(ev);clearTimeout(timer);timer=setTimeout(save,175)});
  return ()=>{flush=null;end(sid);clearTimeout(timer);events.abort()}
 }
 function invalidateBoards(){
  const ok=h=>!h.boardEvent;
  past=past.filter(ok);future=future.filter(ok);sync()
 }
 return {push,sync,buttons,session,end,watch,run,invalidateBoards}
})();
const TY=(()=>{
 const colors=['#000000','#181818','#787878','#c3c3c3','#ffffff'];
 const extra={10029:'剪影 主体分离 远景 雾',30028:'轮廓光 主体分离',1495:'框景 框中框 剪影',1496:'空间纵深 视觉引导 巷道',1006:'空间纵深 视觉引导 走廊',10018:'双人 对称 餐厅 人物关系',14411:'框景 框中框 人物关系',10619:'追光 舞台 主体分离',14084:'大场景 小人物 沙漠 远景',14090:'剪影 落日 双人',30024:'霓虹 夜景',1490:'霓虹 夜景 低机位',10033:'空间纵深 视觉引导 走廊',14415:'主体分离 室内'};
 const flat=words=>words.some(s=>/^(ui|界面|界面ui|立绘|角色立绘|插画|平面设计|主视觉|玩家截图|框景|空间纵深|主体分离|剪影|视觉引导|逆光|轮廓光|夜景|霓虹)$/i.test(s));
 function match(a,w){
  w=normal(w);if(/^(ui|界面|界面ui)$/.test(w))return /界面|\bUI\b/i.test([a.d.medium,a.d.format,...a.tags].join(' '));
  return a.corpus.includes(w)||normal(extra[a.id]||'').includes(w)
 }
 const cat=()=>$('.brand svg').outerHTML;
 // The saved-page cat keeps one drawing. Its wrists move independently of the planted body.
 function pawCat(){
  return `<button type="button" class="tyNap" aria-label="让小猫挥爪" title="让小猫挥爪">
   <svg class="tyPawCat" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 136 122" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
    <path class="armL" d="M25 118 Q26 102 23 84 C17 67 6 44 11 22 C14 6 24 5 29 10 C37 17 28 37 38 58" stroke-width="2.85"/>
    <path class="armR" d="M103 118 Q104 102 112 86 C118 73 131 51 125 40 C121 32 110 33 106 42 C100 56 99 67 90 74" stroke-width="2.82"/>
    <g class="pawHead">
     <path class="ears" d="M39 37 Q37 23 41 16 Q43 13 57 26 C67 23 79 25 87 30 Q98 22 103 23 Q106 26 101 42" stroke-width="2.8"/>
     <path class="chin" d="M40 61 C47 75 68 83 85 77" stroke-width="2.85"/>
     <path class="eyes" d="M52 49 Q56 46 59 52 M82 54 Q86 51 89 56" stroke-width="2.86"/>
     <path class="nose" d="M65 56 l3.5 2 3.5 -1 M68.5 58 l-3.5 3.5 M68.5 58 l2.5 4" stroke-width="2.85"/>
     <path class="brow" d="M64 25 l0 7 M72 26 l-1 10 M80 27 l-2 7" stroke-width="3.08"/>
    </g>
    <path class="padL" d="M16 22 l0 1 M21 18 l0 1 M26 22 l0 1 M19 29 Q21 25 23 29 L20 29" stroke-width="2.68"/>
    <path class="padR" d="M112 48 l-1 1 M117 44 l0 1 M121 50 l0 1 M113 54 q2 -4 4 1 l-3 -1" stroke-width="2.74"/>
    <path class="floor" d="M11 118 Q33 117 66 118 T119 118" stroke-width="1.90"/>
    <path class="stripes" d="M110 91 q-5 2 -10 1 M107 100 q-4 2 -8 1" stroke-width="2.79"/>
   </svg></button>`
 }
 function animatePaws(button){
  if(!button)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const part=name=>button.querySelector('.'+name);
  const armL=part('armL'),armR=part('armR'),padL=part('padL'),padR=part('padR');
  const head=part('pawHead'),ears=part('ears'),stripes=part('stripes');
  const pi=Math.PI,round=n=>Math.round(n*100)/100;
  const pulse=(t,c,w)=>Math.abs(t-c)>=w?0:.5+.5*Math.cos(pi*(t-c)/w);
  const move=(path,d)=>path.setAttribute('d',d);
  // Rotate the end of each foreleg about its wrist. The same rigid transform holds its toes.
  function wrist(pad,x,y,dx,dy,degrees){
   const a=degrees*pi/180,c=Math.cos(a),s=Math.sin(a);
   const u=x+dx-c*x+s*y,v=y+dy-s*x-c*y;
   pad.setAttribute('transform','matrix('+[c,s,-s,c,u,v].join(' ')+')');
   return (i,j)=>round(i*c-j*s+u)+' '+round(i*s+j*c+v)
  }
  function draw(t,tap){
   const q=t%5.6,breath=Math.sin(t*pi/1.4);
   const greet=pulse(tap,.31,.31)+pulse(tap,.88,.31);
   const follow=pulse(tap,.49,.31)+pulse(tap,1.06,.31);
   const blend=Math.max(0,Math.min(1,tap/.17,(1.53-tap)/.28));
   const sway=Math.sin(t*pi/2.8)*(1-blend);
   const a=(pulse(q,.67,.42)+.75*pulse(q,1.34,.4))*(1-blend)+1.27*greet;
   const b=(pulse(q,3.08,.46)+.74*pulse(q,3.8,.42))*(1-blend)+1.4*follow;
   const spring=pulse(tap,.11,.11)*2.6-3.2*pulse(tap,.42,.29)-2.2*pulse(tap,1,.3)+.8*pulse(tap,1.29,.16);
   const lift=breath*1.2+spring;
   const L=wrist(padL,21,39,-4*a+.75*sway,lift-2*a,-13*a+1.4*sway);
   const R=wrist(padR,112,59,4*b+.75*sway,lift-6*b,14*b+1.4*sway);
   const shoulder=round(lift*.52),hip=round(.45*sway-.48*breath);
   move(armL,'M25 118 Q26 102 '+(23+hip)+' '+(84+shoulder)+
     ' C'+round(17-2*a)+' '+(67+shoulder)+' '+L(6,44)+' '+L(11,22)+
     ' C'+L(14,6)+' '+L(24,5)+' '+L(29,10)+
     ' C'+L(37,17)+' '+L(28,37)+' '+round(38+.7*sway)+' '+round(58+lift));
   move(armR,'M103 118 Q104 102 '+(112+hip)+' '+(86+shoulder)+
     ' C'+round(118+2*b)+' '+(73+shoulder)+' '+R(131,51)+' '+R(125,40)+
     ' C'+R(121,32)+' '+R(110,33)+' '+R(106,42)+
     ' C'+R(100,56)+' '+R(99,67)+' '+round(90+.7*sway)+' '+round(74+lift));
   stripes.setAttribute('transform','translate('+hip+' '+shoulder+')');
   const tilt=-3.6*pulse(q,1.1,1.04)+3.1*pulse(q,3.59,1.1)-2.4*greet+2.4*follow;
   head.setAttribute('transform','translate('+round(sway)+' '+round(lift-.72*(a+b))+') rotate('+round(tilt)+' 68 56)');
   const flick=pulse(q,4.64,.13)+.6*pulse(q,4.94,.12)+pulse(tap,1.34,.11);
   move(ears,'M39 37 Q37 23 41 16 Q43 13 57 26 C67 23 79 25 87 30 Q'+round(98+flick)+' '+round(22+4*flick)+' '+round(103+3*flick)+' '+round(23+4*flick)+' Q'+round(106+2*flick)+' '+round(26+3*flick)+' 101 42')
  }
  const start=performance.now();
  let tapped=-Infinity,id=0,last=-Infinity;
  function frame(now){
   if(!button.isConnected)return;
   if(reduced.matches){draw(0,Infinity);return}
   if(now-last>=1000/48){
    draw((now-start)*.001,(now-tapped)*.001);
    last=now
   }
   id=requestAnimationFrame(frame)
  }
  function play(){
   cancelAnimationFrame(id);
   if(reduced.matches){draw(0,Infinity);return}
   id=requestAnimationFrame(frame)
  }
  const unmount=new MutationObserver(()=>{
   if(button.isConnected)return;
   cancelAnimationFrame(id);
   reduced.removeEventListener('change',play);
   unmount.disconnect()
  });
  unmount.observe(button.closest('#app'),{childList:true});
  reduced.addEventListener('change',play);
  button.addEventListener('click',()=>{
   if(performance.now()-tapped<1450)return;
   tapped=performance.now();play()
  });
  play()
 }

 function purr(){
  const c=$('.brand');if(!c||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  c.classList.remove('purr');void c.offsetWidth;c.classList.add('purr');setTimeout(()=>c.classList.remove('purr'),930)
 }
 function init(){
  const logo=$('.brand svg');logo.insertAdjacentHTML('beforeend','<path class="tySmile" stroke-width="2.5" d="M12.6 22Q15.7 17.5 18.8 22M29.2 22Q32.3 17.5 35.4 22"/>');
  const blink=()=>{if(!document.hidden&&!view.open&&!panel.open&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
   $('.brand .tyEyes').animate([{transform:'scaleY(1)'},{transform:'scaleY(.06)',offset:.46},{transform:'scaleY(1)'}],{duration:195,iterations:Math.random()<.16?2:1})}
   setTimeout(blink,5400+Math.random()*6900)};
  setTimeout(blink,3900);
  $('#prefs').insertAdjacentHTML('beforebegin',HistoryTY.buttons());
  $('.top-actions .tyHistory').classList.add('tyMainHist');HistoryTY.sync();
  document.addEventListener('click',ev=>{
   const del=ev.target.closest('[data-delete-board]');if(del){Boards.removeBoard(del.dataset.deleteBoard);return}
   const b=ev.target.closest('[data-addart]');if(b)Boards.add(b.dataset.addart);
   const n=ev.target.closest('[data-startboard]');if(n){Boards.choose(n.dataset.startboard);location.hash='#desk'}
  });
  document.addEventListener('dragstart',ev=>{const b=ev.target.closest('.axCard[data-art]');if(!b)return;
   ev.dataTransfer.setData('application/x-ty-id',b.dataset.art);ev.dataTransfer.effectAllowed='copy';
   document.body.classList.add('tyDragging')});
  document.addEventListener('dragend',()=>document.body.classList.remove('tyDragging'));
  document.addEventListener('dragover',ev=>{if(ev.target.closest('a[href="#desk"]'))ev.preventDefault()});
  document.addEventListener('drop',ev=>{if(!ev.target.closest('a[href="#desk"]'))return;ev.preventDefault();const id=ev.dataTransfer.getData('application/x-ty-id');if(id)Boards.add(id)});
  view.addEventListener('close',()=>{if(!view.open)HistoryTY.sync()});
  window.addEventListener('hashchange',()=>HistoryTY.sync())
 }
 function start(last,featured){
  const seen=last.filter(a=>a.type==='ref'||a.type==='hdri'),list=(seen.length?seen:featured).slice(0,5);
  return `<div class="tyWelcome"><section><div class="section-title"><h2>${seen.length?'最近查看':'参考图库'}</h2>${more(seen.length?'saved?recent=1':'atlas')}</div>
   <div class="tyRecents">${list.map(a=>`<button data-action="open" data-id="${a.id}"><img src="${e(assetUrl(a,true))}" alt=""><span>${e(a.archive?.group||a.title)}</span></button>`).join('')}</div>
   </section><section><div class="section-title"><h2>参考板</h2>${more('desk','打开参考板')}</div>
   <div class="tyBoards">${Boards.cards()}</div></section></div>`
 }
 // Unified text. Preserve distinct older entries until the author merges them.
 function noteText(id){
  const n=read('study.notes.'+id,{});
  if(n.unified===1)return n.free??'';
  const old=[['story','故事感'],['eye','视觉引导'],['space','空间关系']].filter(([k])=>n[k]?.trim());
  const free=n.free??'',plain=old.map(([k])=>n[k]).join('\n');
  if(!plain||free.trim()===plain.trim())return free||plain;
  const rest=old.filter(([k])=>n[k].trim()!==free.trim());
  return [free.trim()?'【看图笔记】\n'+free:'',...rest.map(([k,t])=>'【'+t+'】\n'+n[k])].filter(Boolean).join('\n\n')
 }
 function writeNote(id,txt){
  const k='study.notes.'+id;
  store(k,{...read(k,{}),free:txt,unified:1})
 }
 function withNotes(){
  const result=[];
  for(let k of Object.keys(localStorage))if(k.startsWith(key+'study.notes.')){
   const n=read(k.slice(key.length),{}),a=item(k.split('.').at(-1));if(a&&!isDeleted(a)&&noteText(a.id).trim())result.push(a)}
  return result
 }
 const quick=a=>`<button class="tyQuick" data-addart="${a.id}" aria-label="加入参考板 · ${e(a.title)}" title="加入当前参考板">${ic('Plus',17)}</button>`;
 const layoutButtons=()=>`<div class="tyLayouts"><button id="tyLayout" title="排列与缩略图大小" aria-label="排列与缩略图大小" aria-expanded="false">${ic('LayoutGrid',17)}${ic('ChevronDown',13)}</button>
   <div class="tyModes" hidden>${['统一网格','原比例','紧凑图墙'].map((n,i)=>`<button data-format="${i}">${ic(['LayoutGrid','GalleryHorizontalEnd','Grid2x2'][i],17)}${n}${ic('Check',15)}</button>`).join('')}
   <label>缩略图大小<input type="range" id="tySize" aria-label="缩略图大小" min="152" max="476" step="4"></label></div></div>`;
 function layout(){
  const grid=$('#axGrid'),open=$('#tyLayout'),menu=$('.tyModes'),size=$('#tySize');
  let form=read('gridMode',0);size.value=Math.round(read('gridSize',284)/4)*4;
  const paint=()=>{grid.dataset.style=form;grid.style.setProperty('--sheet',Math.round(size.value*(form===2?.64:1)/4)*4+'px');
   $$('[data-format]',menu).forEach((b,i)=>b.setAttribute('aria-pressed',i===form));
   $('svg',open).outerHTML=ic(['LayoutGrid','GalleryHorizontalEnd','Grid2x2'][form],17)};
  open.onclick=()=>{menu.hidden=!menu.hidden;open.setAttribute('aria-expanded',!menu.hidden)};
  $$('.tyModes button').forEach((b,i)=>b.onclick=()=>{form=i;store('gridMode',i);paint()});
  size.oninput=()=>{store('gridSize',+size.value);paint()};paint();
  menu.parentElement.onfocusout=ev=>{if(!ev.currentTarget.contains(ev.relatedTarget)&&!menu.hidden)open.click()};
  menu.parentElement.onkeydown=ev=>{if(ev.key==='Escape'&&!menu.hidden){open.click();open.focus()}}
 }
 function help(){pop(panelHead('快捷键','Keyboard')+`<div class="pbody tyHelp">${[['撤销','Ctrl + Z'],['重做','Ctrl + Shift + Z / Ctrl + Y'],['上一张 / 下一张','←  /  →'],['显示或隐藏看图工具','H'],['全屏','F'],['黑白','B'],['适应窗口','双击画面'],['缩放 / 平移','滚轮 / 拖动'],['关闭','Esc'],['参考板多选','Shift + 单击'],['参考板平移','空格 + 拖动']].map(([a,b])=>`<div>${a}<kbd>${b}</kbd></div>`).join('')}</div>`)}
 const tools=[['pick','Pipette','取色'],['mono','Blend','黑白'],['grid','Grid2x2','构图'],['flip','Shuffle','翻转'],['frame','Scan','画幅'],['vanish','Aperture','透视'],['ruler','ScanLine','测量'],['art','SlidersHorizontal','观察'],['light','Sun','试光'],['bg','Moon','背景']];
 const op=(id,icon,label,show=true)=>`<button data-op="${id}" title="${label}" aria-label="${label}">${ic(icon,18)}${show?`<span>${label}</span>`:''}</button>`;
 function viewer(a,back=false,openTool="",resume=null){
  if(!back)Trail.enter(a.id);
  const session=HistoryTY.session(),d=Atlas.meta(a),marksKey='sketch.'+a.id;
  // Only the image viewer uses the paper mat. The board has its own palette.
  const mats=colors.slice();
  mats[3]='var(--viewer-light-grey,'+colors[3]+')';
  const selectedMat=()=>data.bg??(document.documentElement.dataset.theme==='paper'?3:1);
  let data={mono:false,flip:false,bg:read('neutral',null),grid:0,strokes:read(marksKey,[]),z:1,x:0,y:0,turn:Number(a.turn||0)},mode='',gesture=null,stroke=null,drawMode='笔',ink=read('ink','#c0d7b1'),frame,ready=false,closed=false;
  let pins=read('quickTools',['pick','mono','grid','art','light','bg']);
  const ratios=[['原幅',0],['1∶1',1],['4∶3',4/3],['16∶9',16/9],['2.39∶1',2.39],['9∶16',9/16]];
  
  data.frame=0;data.vanish=[];data.ruler=null;data.safe=false;data.hideInk=false;
  const q=s=>$(s,view),qa=s=>$$(s,view),count=sequence.length;
  view.className='tyViewer';view.innerHTML=`<div class="tyField"><canvas aria-label="${e(a.title)}"></canvas></div>
    <div class="tyTop"><div class="tyName">${op('info','Info','作品资料',false)}<span>${tyCanSave(a)?'':'仅展示 · '}${Atlas.viewerTitle(a,d)}</span><small>${count>1?(sequence.indexOf(a.id)+1)+' / '+count:''}</small></div>
    <div class="tyOps">${HistoryTY.buttons()}${fav(a)}${FloatTY.switches(true)}${op('compare','PanelsTopLeft','对照')}${op('add','Plus','参考板')}${op('full','Maximize','全屏',false)}${closeBtn()}</div></div>
    ${count>1?`<div class="tySides">${button('ChevronLeft','prev','上一张')}${button('ChevronRight','next','下一张')}</div>`:''}
    <div class="tyFoot"><div class="tySub" hidden></div><div class="tyDock"></div></div>`;
  const field=q('.tyField'),canvas=q('.tyField canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),image=new Image(),sub=q('.tySub'),dock=q('.tyDock');
  const abort=new AbortController(),on=(el,name,fn,opts={})=>el.addEventListener(name,fn,{...opts,signal:abort.signal});
  const copyState=()=>({...data,strokes:data.strokes});
  const scale=()=>{const rot=data.turn%180!==0;return Math.min(field.clientWidth/(rot?image.height:image.width),field.clientHeight/(rot?image.width:image.height))*data.z};
  const matrix=()=>{const t=new DOMMatrix();return t.translate(field.clientWidth/2+data.x,field.clientHeight/2+data.y).rotate(data.turn).scale(scale()*(data.flip?-1:1),scale()).translate(-image.width/2,-image.height/2)};
  function renderPhoto(){
   frame=null;if(closed)return;
   if(!ready)return;
   const dpi=Math.min(2,devicePixelRatio),w=field.clientWidth,h=field.clientHeight;
   if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi)}
   ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.scale(dpi,dpi);const m=matrix();ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
   ctx.filter=data.mono?'grayscale(1)':'none';ctx.drawImage(image,0,0);ctx.filter='none';
   ctx.save();ctx.beginPath();ctx.rect(0,0,image.width,image.height);ctx.clip();
   if(data.grid){ctx.lineWidth=1/scale();ctx.strokeStyle='#ffffffbb';ctx.shadowColor='black';ctx.shadowBlur=3;
    ctx.beginPath();const lines=data.grid===1?[1/3,2/3]:data.grid===2?[.382,.618]:[.5];
    for(const r of lines){ctx.moveTo(image.width*r,0);ctx.lineTo(image.width*r,image.height);ctx.moveTo(0,image.height*r);ctx.lineTo(image.width,image.height*r)}
    if(data.grid===3){ctx.moveTo(0,0);ctx.lineTo(image.width,image.height);ctx.moveTo(image.width,0);ctx.lineTo(0,image.height)}ctx.stroke();ctx.shadowBlur=0}
   const iw=image.width,ih=image.height,unit=1/scale();
   if(data.frame||data.safe){
    const ratio=ratios[data.frame][1]||iw/ih,rw=Math.min(iw,ih*ratio),rh=rw/ratio,left=(iw-rw)/2,top=(ih-rh)/2;
    ctx.fillStyle='#000a';ctx.fillRect(0,0,iw,top);ctx.fillRect(0,ih-top,iw,top);ctx.fillRect(0,0,left,ih);ctx.fillRect(iw-left,0,left,ih);
    if(data.safe){ctx.save();ctx.lineWidth=unit;ctx.setLineDash([4*unit,4*unit]);ctx.strokeStyle='#ffffffbb';ctx.strokeRect(left+.05*rw,top+.05*rh,.90*rw,.90*rh);ctx.restore()}
   }
   for(const [i,[x,y]] of data.vanish.entries()){
    ctx.save();ctx.strokeStyle=['#c6decbc9','#e9dabaad','#bac9eeae'][i];ctx.lineWidth=unit;ctx.beginPath();
    for(let j=0;j<24;j++){let rad=Math.PI*j/12;ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(rad)*2*(iw+ih),y+Math.sin(rad)*2*(iw+ih))}ctx.stroke();
    ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(x,y,4*unit,0,Math.PI*2);ctx.fill();ctx.restore()
   }
   if(!data.hideInk)for(const s of stroke?[...data.strokes,stroke]:data.strokes)markLine(ctx,s);
   if(data.ruler){const [p,r]=data.ruler;markLine(ctx,{pts:data.ruler,ink:'#e4e9e2',type:'直线',w:unit*1.5});ctx.save();
    for(const [x,y] of data.ruler){ctx.fillStyle='#263a30';ctx.strokeStyle='white';ctx.lineWidth=unit;ctx.beginPath();ctx.arc(x,y,3.8*unit,0,Math.PI*2);ctx.fill();ctx.stroke()}ctx.restore();
    if(q('#tyMeasure'))q('#tyMeasure').textContent=Math.hypot(p[0]-r[0],p[1]-r[1]).toFixed(1)+' px   ·   '+(Math.abs(p[0]-r[0])/iw*100).toFixed(1)+'% W   ·   '+(Math.abs(p[1]-r[1])/ih*100).toFixed(1)+'% H'
   }else if(q('#tyMeasure'))q('#tyMeasure').textContent='拖动测量 · 预览像素';
   ctx.restore();
   if(q('[data-op=fit] span'))q('[data-op=fit] span').textContent=tyRelativeZoom(data.z)
  }
  function redraw(){if(!frame)frame=requestAnimationFrame(renderPhoto)}
  function updateMat(){
   const index=selectedMat();
   field.style.background=mats[index];
   qa('[data-bg]').forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  }
  const matTheme=new MutationObserver(updateMat);
  matTheme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  abort.signal.addEventListener('abort',()=>matTheme.disconnect(),{once:true});
  function update(){
   qa('[data-op]').forEach(b=>{const id=b.dataset.op;b.classList.toggle('selected',mode===id||id==='mono'&&data.mono||id==='flip'&&data.flip||id==='grid'&&!!data.grid||id==='frame'&&(!!data.frame||data.safe)||id==='ruler'&&!!data.ruler||id==='vanish'&&!!data.vanish.length||id==='inkView'&&data.hideInk||id==='safe'&&data.safe)});
   updateMat();
   qa('[data-grid]').forEach((b,i)=>b.setAttribute('aria-pressed',i===data.grid));
   qa('[data-frame]').forEach((b,i)=>b.setAttribute('aria-pressed',i===data.frame));
   field.dataset.tool=mode;redraw()
  }
  function restore(s){
   if(s.strokes!==data.strokes)store(marksKey,s.strokes);
   if(s.bg!==data.bg)store('neutral',s.bg);
   data={...s};update()
  }
  function commit(prev,name){
   const now=copyState();if(Object.keys(prev).every(k=>now[k]===prev[k]))return;
   if(now.strokes!==prev.strokes)store(marksKey,now.strokes);if(prev.bg!==now.bg)store('neutral',now.bg);
   HistoryTY.push(name,()=>restore(prev),()=>restore(now),session);update()
  }
  function mutate(patch,name){const prev=copyState();Object.assign(data,patch);commit(prev,name)}
  function toolbar(){
   dock.innerHTML=op('fit','Scan','适应窗口')+tools.filter(t=>pins.includes(t[0])).map(t=>op(...t)).join('')+op('more','Ellipsis','更多工具',false);
   update()
  }
  function panelFor(next){
   mode=next;sub.hidden=!next;sub.innerHTML='';
   if(next==='bg')sub.innerHTML=mats.map((c,i)=>`<button data-bg="${i}" title="${['纯黑','深灰','中灰','浅灰','白色'][i]}" aria-label="${['纯黑','深灰','中灰','浅灰','白色'][i]}"><i style="background:${c}"></i></button>`).join('');
   if(next==='pick')sub.innerHTML='<button id="tySample"><i></i><span>点击画面取色</span></button>';
   if(next==='draw')sub.innerHTML=`<input type="color" value="${ink}" aria-label="笔触颜色" id="tyInk">${['笔','直线','箭头','矩形','椭圆'].map(n=>`<button data-nib="${n}" aria-pressed="${drawMode===n}">${n}</button>`).join('')}${op('inkView','Eye','隐藏或显示标记',false)}${op('clear','Trash2','清除标记',false)}`;
   if(next==='frame')sub.innerHTML=ratios.map(([n,r],i)=>`<button data-frame="${i}">${n}</button>`).join('')+op('safe','Scan','安全框');
   if(next==='vanish')sub.innerHTML='<span>点击放置消失点 · 最多 3 个</span>'+op('noPoints','Trash2','清除透视线',false);
   if(next==='ruler')sub.innerHTML='<span id="tyMeasure">拖动测量 · 预览像素</span>'+op('noMeasure','Trash2','清除测量',false);
   if(next==='grid')sub.innerHTML=['无','三分','黄金分割','对角线'].map((n,i)=>`<button data-grid="${i}">${n}</button>`).join('');
   if(next==='note'){
    sub.innerHTML='<div class="twQuickNote"><textarea rows="4" aria-label="个人笔记" aria-describedby="tyNoteScope" placeholder="写笔记…" spellcheck="false"></textarea><small id="tyNoteScope">自动保存在本机浏览器，不会同步给其他访客。</small></div>';
    const t=q('textarea');t.value=noteText(a.id);t.oninput=()=>writeNote(a.id,t.value);t.focus()
   }
   if(next==='more')sub.innerHTML=tools.filter(t=>!pins.includes(t[0])).map(t=>op(...t)).join('')+op('rotate','RotateCw','旋转')+(tyCanSave(a)?op('save','Download','保存画面'):'')+op('prefs','Settings','自定工具栏')+op('help','CircleHelp','快捷键');
   if(next==='info')sub.innerHTML=`<div class="tyAbout"><strong>${e(tyDisplayTitle(a))}</strong><small>${e([d.group,d.creator||d.author||d.studio,d.year,d.medium,dims(a)].filter(Boolean).join(' · '))}</small>${Atlas.source(a)}<div>${button('Pencil','edit','编辑名称')}${!tyCanSave(a)?'':button('Download','download',a.webPreview?'下载预览图 WebP':'下载原文件',a.id)}${button('Trash2','remove','移至回收站')}</div></div>`;
   if(next==='info')for(const note of sub.querySelectorAll('.axStudyNote'))note.remove();
   if(q('#tyInk'))q('#tyInk').oninput=ev=>{ink=ev.target.value;store('ink',ink)};
   if(q('#tySample'))q('#tySample').onclick=()=>{if(q('#tySample').dataset.hex)copy(q('#tySample').dataset.hex)};
   update()
  }
  function action(id){
   if(['frame','vanish','ruler','grid','pick','draw','bg','note','info','more'].includes(id))return panelFor(mode===id?'':id);
   if(id==='safe')mutate({safe:!data.safe},'安全框');
   if(id==='noPoints')mutate({vanish:[]},'清除透视线');
   if(id==='noMeasure')mutate({ruler:null},'清除测量');
   if(id==='inkView')mutate({hideInk:!data.hideInk},'显示标记');
   if(id==='mono'||id==='flip')mutate({[id]:!data[id]},id==='mono'?'黑白':'水平翻转');
   if(id==='fit')mutate({x:0,y:0,z:1},'适应窗口');
   if(id==='rotate')mutate({turn:(data.turn+90)%360,x:0,y:0,z:1},'旋转');
   if(id==='clear'&&data.strokes.length)mutate({strokes:[]},'清除标记');
   if(id==='save'){if(!tyCanSave(a))return tyViewOnly();renderPhoto();canvas.toBlob(b=>{if(!b)return;const url=URL.createObjectURL(b);startDownload(url,a.title+'-标记.png');setTimeout(()=>URL.revokeObjectURL(url),5000)})}
   if(id==='add')Boards.add(a.id);
   if(id==='compare')ATYBoard.add(a.id);
   if(id==='full'){if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>notify('请用 F11 进入全屏'));else notify('设备不支持全屏')}
   if(id==='help')help();
   if(id==='prefs'){
    pop(panelHead('自定工具栏','Settings')+`<div class="pbody tyChoice">${tools.map(([k,ico,label])=>`<label><input type="checkbox" value="${k}" ${pins.includes(k)?'checked':''}>${ic(ico,16)}${label}</label>`).join('')}</div>`);
    $$('.tyChoice input',panel).forEach(b=>b.onchange=()=>{pins=$$('.tyChoice :checked',panel).map(k=>k.value);store('quickTools',pins);panelFor('');toolbar()})
   }
   if(id==='light'||id==='art'){cleanupViewer();cleanupViewer=referenceStudio(a,id,id==="art"?resume:null)}
  }
  on(view,'click',ev=>{
   const b=ev.target.closest('button');if(!b)return;const {op,bg,grid,nib}=b.dataset;
   if(op)action(op);if(bg!==undefined)mutate({bg:+bg},'背景');if(grid!==undefined)mutate({grid:+grid},'构图线');
   if(b.dataset.frame!==undefined)mutate({frame:+b.dataset.frame},'画幅');
   if(nib){drawMode=nib;panelFor('draw')}
  });
  const pos=ev=>{const r=canvas.getBoundingClientRect();return new DOMPoint(ev.clientX-r.left,ev.clientY-r.top)};
  const local=ev=>{const {x,y}=pos(ev).matrixTransform(matrix().inverse());return [Math.round(x*10)/10,Math.round(y*10)/10]};
  function sample(ev){
   const p=pos(ev),[r,g,b,v]=ctx.getImageData(p.x*canvas.width/field.clientWidth,p.y*canvas.height/field.clientHeight,1,1).data;
   if(!v)return;const c='#'+[r,g,b].map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
   q('#tySample i').style.background=c;q('#tySample span').textContent=c+'   ·   '+[r,g,b].join('   ');q('#tySample').dataset.hex=c
  }
  let wheel;
  on(canvas,'wheel',ev=>{
   if(!ready)return;ev.preventDefault();const p=pos(ev),before=copyState(),z=Math.max(.15,Math.min(28,data.z*Math.exp(-ev.deltaY*.0015)));
   const x=p.x-field.clientWidth/2,y=p.y-field.clientHeight/2;data.x=x-(x-data.x)*z/data.z;data.y=y-(y-data.y)*z/data.z;data.z=z;
   if(!wheel){const after=copyState();wheel={after};const jump=st=>{clearTimeout(wheel?.timer);wheel=null;restore(st)};HistoryTY.push('缩放',()=>jump(before),()=>jump(after),session)}else Object.assign(wheel.after,data);
   clearTimeout(wheel.timer);wheel.timer=setTimeout(()=>wheel=null,180);redraw()
  },{passive:false});
  on(canvas,'pointerdown',ev=>{
   if(view.classList.contains('idle')){view.classList.remove('idle');return}
   if(!ready||gesture||ev.button>1)return;
   if(mode==='pick'){sample(ev);return}
   if(mode==='vanish'){const pt=local(ev);mutate({vanish:[...data.vanish.slice(-2),pt]},'透视点');return}
   if(['frame','bg','grid','info','more','note'].includes(mode)){panelFor('');return}
   canvas.setPointerCapture(ev.pointerId);gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY,prev:copyState()};
   if(mode==='ruler'){gesture.p=local(ev);data.ruler=[gesture.p,gesture.p];redraw()}
   if(mode==='draw'&&ev.button===0){data.hideInk=false;const p=local(ev);stroke={type:drawMode,ink,w:2.3/scale(),pts:[p,p]}}
  });
  on(view,'pointermove',ev=>{
   if(!gesture||gesture.id!==ev.pointerId)return;
   if(gesture.p)data.ruler=[gesture.p,local(ev)];else if(stroke){if(drawMode==='笔')stroke.pts.push(local(ev));else stroke.pts[1]=local(ev)}
   else{data.x=gesture.prev.x+ev.clientX-gesture.x;data.y=gesture.prev.y+ev.clientY-gesture.y}redraw()
  });
  function finish(ev){if(!gesture||gesture.id!==ev.pointerId)return;
   const prev=gesture.prev;gesture=null;
   if(ev.type==='pointercancel'){stroke=null;restore(prev);return}
   const name=stroke?'标记':mode==='ruler'?'测量':'平移';if(stroke){data.strokes=[...data.strokes,stroke];stroke=null}
   commit(prev,name)
  }
  on(canvas,'pointerup',finish);on(canvas,'pointercancel',finish);
  on(canvas,'dblclick',()=>{if(!mode)action('fit')});
  on(document,'keydown',ev=>{
   if(!view.open||panel.open||companionInFront()||ev.ctrlKey||ev.altKey||ev.metaKey||ev.isComposing||ev.target.closest('input,textarea,select,.compareBoard,.tyFloat'))return;
   if(ev.key==='Escape'&&mode){ev.preventDefault();panelFor('');return}
   if(ev.key.toLowerCase()==='h'){ev.preventDefault();view.classList.toggle('idle');return}
   if(ev.key.toLowerCase()==='f')action('full');if(ev.key.toLowerCase()==='b')action('mono');if(ev.key==='?')help()
  },{capture:true});
  on(view,'cancel',ev=>{if(mode){ev.preventDefault();panelFor('')}});
  const ro=new ResizeObserver(redraw);ro.observe(field);
  image.onload=()=>{if(!closed){ready=true;redraw()}};image.onerror=()=>notify('图片载入失败');image.src=assetUrl(a);
  toolbar();if(view.open)view.focus();if(openTool)panelFor(openTool);
  return ()=>{closed=true;HistoryTY.end(session);ro.disconnect();abort.abort();clearTimeout(wheel?.timer);cancelAnimationFrame(frame);image.onload=image.onerror=null}
 }
 function markLine(ctx,s){
  const [[x,y],...rest]=s.pts,[u,v]=s.pts.at(-1);ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=s.w;ctx.strokeStyle=s.ink;ctx.beginPath();
  if(s.type==='矩形')ctx.rect(x,y,u-x,v-y);
  else if(s.type==='椭圆')ctx.ellipse((x+u)/2,(y+v)/2,Math.abs(x-u)/2,Math.abs(y-v)/2,0,0,2*Math.PI);
  else{ctx.moveTo(x,y);for(const p of rest)ctx.lineTo(...p);
   if(s.type==='箭头'){const t=Math.atan2(v-y,u-x);for(const d of [-.55,.55]){ctx.moveTo(u,v);ctx.lineTo(u-s.w*6*Math.cos(t+d),v-s.w*6*Math.sin(t+d))}}}
  ctx.stroke();ctx.restore()
 }
 return {init,noteText,writeNote,purr,pawCat,animatePaws,start,match,flat,withNotes,layout,layoutButtons,viewer,help,quick,cat,markLine,colors}
})();

