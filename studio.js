/* Home and Observation share the same pixel analysis, manual overrides and HDR cache. */
const TYLighting=(()=>{
 const hdrTones=[[255,255,255],[255,244,234],[212,231,255],[224,220,255],[225,220,255],[255,234,227],[240,241,255],[255,243,230],[255,199,216],[244,246,255],[255,247,239],[245,255,254],[249,244,255],[225,235,255],[251,251,255],[166,208,255],[207,230,255],[200,223,255],[255,254,249],[189,227,255],[255,250,246],[253,253,255],[252,255,253],[232,241,255],[255,244,234],[252,254,255],[255,198,114],[203,222,255],[224,214,255],[224,214,255],[190,203,255],[255,225,185],[226,234,255],[255,255,255],[255,255,255],[255,251,250],[241,246,255],[226,240,255],[206,229,255],[245,219,255],[191,210,255],[198,234,255]];
 const controls=[
  ['az','方位',-180,180,1,'°'],['el','高度',3,88,1,'°'],
  ['soft','光源半角',1,55,1,'°'],['ratio','主光 / 环境',-1,6,.1,' EV'],
  ['rim','勾边光',0,150,1,'%'],['ev','曝光',-3,3,.1,' EV'],
  ['bounce','补光强度',0,100,1,'%'],['bounceAz','补光方位',-180,180,1,'°'],['rotation','HDR 旋转',0,360,1,'°']
 ];

 const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
 const lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
 const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
 const hex=c=>'#'+Array.from(c).slice(0,3).map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,'0')).join('').toUpperCase();
 function analyze(basePx,W,H,turn,region=null,srcHist=new Float64Array(256)){
  const bounds=region||{x:0,y:0,w:W,h:H},pixels=[],step=Math.max(1,Math.floor(Math.sqrt(bounds.w*bounds.h/32000)));
  srcHist.fill(0);
  for(let y=bounds.y;y<bounds.y+bounds.h;y+=step)for(let x=bounds.x;x<bounds.x+bounds.w;x+=step){
   const i=(y*W+x)*4;
   if(basePx[i+3]<40)continue;
   const c=[basePx[i],basePx[i+1],basePx[i+2]],v=Math.round(lum(c));
   pixels.push([v,c,(x-bounds.x)/bounds.w,(y-bounds.y)/bounds.h]);srcHist[v]++
  }
  if(!pixels.length)pixels.push([0,[0,0,0],.5,.5]);
  pixels.sort((a,b)=>a[0]-b[0]);
  const N=pixels.length,at=p=>pixels[Math.min(N-1,Math.floor(N*p))][0];
  function average(from,to){
   const c=[0,0,0],start=Math.floor(from*N),end=Math.min(N,Math.max(start+1,Math.ceil(to*N)));
   for(let i=start;i<end;i++)for(let k=0;k<3;k++)c[k]+=pixels[i][1][k];
   return c.map(x=>Math.round(x/Math.max(1,end-start)))
  }
  const x0=at(.7),bright=pixels.slice(Math.floor(.8*N));
  let x=0,y=0,sum=0;
  for(const [v,c,u,t] of bright){
   const k=(v-x0+1)**2;
   x+=u*k;y+=t*k;sum+=k
  }
  // Separate local highlights, so two differently coloured lamps do not average to gray.
  // Wider, diffuse light keeps the global luminance centroid.
  const gridW=20,gridH=14,energy=new Float64Array(gridW*gridH);
  const gain=(v,u,t)=>((v-x0+1)/255)**3*(t>.9||u<.018||u>.982 ? .22 : 1);
  for(const [v,c,u,t] of bright)energy[Math.floor(t*gridH)*gridW+Math.floor(u*gridW)]+=gain(v,u,t);
  let peak=0,total=0,hotU=.5,hotV=.5;
  for(let j=0;j<gridH;j++)for(let i=0;i<gridW;i++){
   total+=energy[j*gridW+i];let w=0;
   for(let b=Math.max(0,j-1);b<=Math.min(gridH-1,j+1);b++)
    for(let h=Math.max(0,i-1);h<=Math.min(gridW-1,i+1);h++)w+=energy[b*gridW+h]*(i===h&&j===b?1:.66);
   if(w>peak){peak=w;hotU=(i+.5)/gridW;hotV=(j+.5)/gridH}
  }
  const focus=clamp((peak/Math.max(1e-9,total)-.055)*5.8)*clamp((at(.998)-at(.7))/92);
  let cx=0,cy=0,mass=0;
  for(const [v,c,u,t] of bright){
   const d=(u-hotU)**2+(t-hotV)**2,k=gain(v,u,t)*Math.exp(-d/.019);
   cx+=u*k;cy+=t*k;mass+=k
  }
  const u=mass?cx/mass:hotU,t=mass?cy/mass:hotV;
  const contrast=(at(.98)-at(.08))/255,turnRad=turn*Math.PI/180;
  const X=(1-focus)*x/sum+focus*u-.5,Y=(1-focus)*y/sum+focus*t-.5,px=X*Math.cos(turnRad)-Y*Math.sin(turnRad),py=X*Math.sin(turnRad)+Y*Math.cos(turnRad);
  const localTone=(opposite=false)=>{
   let rgb=[0,0,0],weight=0;
   for(const [v,c,i,j] of bright){
    const d=(i-u)**2+(j-t)**2;
    if(opposite&&((i-.5)*(u-.5)>0||d<.035||j>.91))continue;
    const chroma=(Math.max(...c)-Math.min(...c))/255;
    const k=(opposite?1:Math.exp(-d/.016))*(v/255)**2*(.09+chroma*chroma*8);
    for(let h=0;h<3;h++)rgb[h]+=c[h]*k;
    weight+=k
   }
   return (weight?rgb.map(n=>n/weight):average(.9,.99)).map(Math.round)
  };
  const sourceHue=mix(average(.89,.986),localTone(),focus).map(Math.round);
  const otherHue=mix(average(.985,1),localTone(true),focus).map(Math.round);
  const auto=[Math.round(clamp(px*245,-122,122)),Math.round(clamp(38-py*96,8,82)),Math.round(clamp((48-contrast*41)*(1-.50*focus),3,50)),+(1+3.4*contrast).toFixed(1),Math.round(contrast*36+focus*31),+clamp((at(.55)-125)/115,-1.1,.55).toFixed(1)];
  const params=Object.fromEntries(controls.slice(0,6).map(([k,,,,step],i)=>[k,step===1?Math.round(auto[i]):Math.round(10*auto[i])/10]));
  return {pixels,at,params,lightTones:[sourceHue,null,otherHue]};
  
 }


  function estimate(ref,env,samples,lut){
   const colors=ref.lightTones.map((orig,i)=>{
    if(i===1)return hex(env.rgb||[255,255,255]);
    const c=orig.map(k=>lut[k]),peak=Math.max(1,...c);
    return hex(mix([255,255,255],c.map(k=>k*255/peak),.94))
   });
   const hidden=samples.find(p=>p.type==='hidden')?.rgb;
   colors[3]=hidden?hex(hidden):'#FFFFFF';
   return {...ref.params,rotation:0,bounce:hidden?12:6,bounceAz:ref.params.az>=0?-62:62,colors,enabled:15,skyDome:env.sample?.type==='sky'}
  }

 function compose(base,{manual={},manualColors={},enabled=15}={},activeMap=null){
  const colors=base.colors.map((c,i)=>i===1&&activeMap?hex(hdrTones[activeMap.id]):manualColors[i]||c);
  return {...base,...manual,colors,enabled,hdr:activeMap,skyDome:!!(base.skyDome&&!activeMap&&!manualColors[1])}
 }
 const draft=id=>read('rig.draft.'+id,null);
 function save(id,data,previous){
  const k='rig.draft.'+id;
  if(data.sky||data.enabled!==15||data.samplePair||Object.keys(data.manual).length||Object.keys(data.manualColors).length)store(k,data);
  else if(previous)localStorage.removeItem(key+k)
 }
 function home(img,a,pair){
  const canvas=document.createElement('canvas'),s=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight));
  const W=canvas.width=Math.max(1,Math.round(img.naturalWidth*s)),H=canvas.height=Math.max(1,Math.round(img.naturalHeight*s));
  const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,W,H);
  const px=g.getImageData(0,0,W,H).data,lut=Uint8Array.from({length:256},(_,i)=>i);
  const scene=studyScene(px,W,H,a),ref=analyze(px,W,H,Number(a.turn||0));
  const evidence=paintEvidence(px,W,H,{x:0,y:0,w:W,h:H},pair);
  const env=studyAmbient(scene,evidence,lut),base=estimate(ref,env,paintSamples(evidence,lut),lut);
  const {anchors}=paintPalette(ref.pixels,lut);
  const colors=anchors.length===5?anchors.map(p=>hex(p.rgb)):palette(img);
  return {base,colors}
 }
 return {controls,hdrTones,analyze,estimate,compose,home,draft,save}
})();
function searchPanel(){
 pop(`<div class="searchbar">${ic('Search',23)}<input type="search" id="query" placeholder="搜工具、素材，或粘贴 Maya 报错" autocomplete="off" maxlength="180" aria-label="搜索" value="${e(phrase)}"><button data-action="close"><kbd>Esc</kbd></button></div><div id="hits"></div>`,'searchBox');
 const box=$('#query');box.focus();box.select();
 box.oninput=ev=>{if(!ev.isComposing)hits()};
 box.oncompositionend=hits;hits();
 box.onkeydown=ev=>{
  if(ev.isComposing||ev.keyCode===229)return;
  const opts=$$('.quickrow',panel);
  if(['ArrowDown','ArrowUp'].includes(ev.key)&&opts.length){
   ev.preventDefault();selectedQuery=(selectedQuery+(ev.key==='ArrowDown'?1:-1)+opts.length)%opts.length;
   opts.forEach((v,i)=>v.classList.toggle('focused',i===selectedQuery));opts[selectedQuery].scrollIntoView({block:'nearest'})
  }
  if(ev.key==='Enter'){ev.preventDefault();if(opts[selectedQuery])opts[selectedQuery].click();else if(box.value.trim())runQuery()}
 };
}
function hits(){
 const q=$('#query').value.trim(),rs=q?search(q):ids([...new Set([...recent,...pins])]);selectedQuery=0;
 if(q&&rs.some(a=>a.type!=='tool')){
  // A preview represents the query, never a default choice of a single image.
  const assets=rs.filter(a=>a.type!=='tool'),studio=Atlas.studioMatch(q,rs);
  const preview=[],seen=new Set();
  for(const a of assets){
   const group=a.archive?.group||a.id;if(seen.has(group))continue;
   seen.add(group);preview.push(a);if(preview.length===5)break
  }
  for(const a of assets){if(preview.length>=5)break;if(!preview.includes(a))preview.push(a)}
  const tools=rs.filter(a=>a.type==='tool').slice(0,5);
  $('#hits').innerHTML=(studio?`<button class="quickrow queryStudio focused" data-action="studioHome" data-id="${e(studio)}">${ic('Layers',21)}<span><strong>${e(studio)}</strong><small>工作室主页</small></span><em>查看作品 ${ic('ChevronRight',16)}</em></button>`:'')+
   `<button class="quickrow queryOverview ${studio?'':'focused'}" data-action="results">
     <span>查看全部结果 · ${rs.length} ${ic('ChevronRight',16)}</span>
     <span class="queryFrames" aria-hidden="true">${preview.map(cover).join('')}</span>
    </button>`+
   tools.map(a=>`<button class="quickrow" data-action="hit" data-id="${e(a.id)}">${glyph(a)}<span><strong>${e(a.title)}</strong><small>${e(a.desc)}</small></span><em>${typeText(a)}</em></button>`).join('');
  return
 }
 $('#hits').innerHTML=(!q?`<div class="chips">${['灯光重名','AOV 报错','暖调人像','日落 HDRI'].map(t=>`<button data-action="ask" data-id="${t}">${t}</button>`).join('')}</div>`:'')+
 `<p>${q?'匹配 '+rs.length+' 项':recent.length?'最近查看与常用工具':'常用工具'}</p>`+
 rs.slice(0,7).map((a,i)=>`<button class="quickrow ${i?'':'focused'}" data-action="hit" data-id="${a.id}">${a.type==='tool'?glyph(a):`<span class="tiny">${cover(a)}</span>`}<span><strong>${e(a.title)}</strong><small>${e(a.desc||a.tags.join(' · '))}</small></span><em>${typeText(a)}</em></button>`).join('')+
 (rs.length&&q?`<button class="allresults" data-action="results">查看全部结果 · ${rs.length}</button>`:'')+
 (!rs.length?'<p>试试缩短关键词，或搜索「顶点」「落日」「室内」。</p>':'');
}
function runQuery(){const v=$('#query').value.trim();if(!v)return;panel.close();const h='#search?q='+encodeURIComponent(v);if(location.hash===h)route();else location.hash=h}
function startDownload(url,file){
 const anchor=document.createElement('a');anchor.href=url;anchor.download=file;
 if(/^https:/.test(url)&&new URL(url).origin!==location.origin){anchor.target='_blank';anchor.rel='noopener'}
 document.body.append(anchor);anchor.click();anchor.remove();
}
function download(a){
 if(!a)return;
 if(!tyCanSave(a))return tyViewOnly();
 if(a.pkg)startDownload(fileUrl('downloads/'+a.pkg+'.zip'),a.pkg+'.zip');
 else if(a.custom)startDownload(a.originalURL||objects[a.id]?.original,a.file);
 else if(a.webPreview)startDownload(a.url,a.file);
 else if(a.url)startDownload(base+a.url.split('/').map(encodeURIComponent).join('/'),a.file);
 else return;
 mark(a);
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);notify('已复制到剪贴板')}
 catch{const area=document.createElement('textarea');area.value=text;(panel.open?panel:view.open?view:document.body).append(area);area.select();if(document.execCommand('copy')){area.remove();notify('已复制')}else notify('请手动复制所选内容')}
}
// References fill the work area only. Keep the real header available and the underlying list inert.
const refExit=document.createElement('button');
refExit.id='refExit';refExit.className='btn primary';refExit.type='button';
refExit.innerHTML=ic('ChevronLeft',18)+'<span>返回图库</span>';
refExit.onclick=()=>view.close();
$('.top-actions').append(refExit);
function showDetailLayer(a){
 const ref=a.type==='ref';
 // A gallery opened from the assistant may contain both references and HDRIs.
 if(view.open&&view.matches(':modal')===ref)view.close();
 main.inert=ref;
 if(ref){
  const q=new URLSearchParams(location.hash.split('?')[1]);
  const dest=page==='atlas'?(q.has('title')?'图集':q.has('author')?'年表':'图库'):
   ({home:'首页',search:'搜索',saved:'我的空间',desk:'参考板',hdri:'素材库',tools:'工具箱'})[page]||'上一页';
  $('span',refExit).textContent='返回'+dest;
  refExit.title='退出看图，返回'+(dest==='搜索'?'搜索结果':dest)+'（Esc）';
  refExit.setAttribute('aria-label',refExit.title);
  if(!view.open)view.show();
 }else if(!view.open)view.showModal();
 view.scrollTop=0;FloatTY.sync()
}
function leaveImageFor(target){
 if(target===location.hash||target===history.state?.home){view.close();return}
 Trail.go(target)
}
document.querySelector('body>header').addEventListener('click',ev=>{
 const link=ev.target.closest('a[href^="#"]');
 if(!link||!view.open||detail?.type!=='ref'||ev.defaultPrevented||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey||ev.button!==0)return;
 ev.preventDefault();leaveImageFor(link.hash)
});
window.addEventListener('keydown',ev=>{
 if(ev.key!=='Escape'||ev.defaultPrevented||ev.isComposing||!view.open||view.matches(':modal')||panel.open||companionInFront())return;
 ev.preventDefault();
 // Keep the same cancel sequence as a modal dialog: leave the active tool before closing.
 if(view.requestClose)view.requestClose();
 else if(view.dispatchEvent(new Event('cancel',{cancelable:true})))view.close()
});
function openDetail(id,from,compareId,continuation=null){
 const a=item(id);if(!a||isDeleted(a))return;
 if(from){sequence=from.filter(x=>x.type!=='tool').map(x=>x.id);if(!sequence.includes(a.id))sequence=[a.id]}
 if(panel.open)panel.close();
 cleanupViewer();cleanupViewer=()=>{};detail=a;detail.rev=state.rev;detail.compareId=compareId;mark(a);
 view.className=a.type==='tool'?'toolview':'assetview';
 if(a.type==='tool')showTool(a);else if(a.type==='ref'&&continuation)cleanupViewer=referenceStudio(a,continuation.pane,continuation);else showAsset(a);
 showDetailLayer(a);
}
function step(n){
 if(sequence.length<2||!detail)return;
 const next=sequence[(sequence.indexOf(detail.id)+n+sequence.length)%sequence.length];
 const keep=view.classList.contains('refStudio')?view.studyView?.():null;
 openDetail(next,undefined,undefined,keep)
}
view.addEventListener('close',()=>{
 // A hash change can reopen this dialog before its queued close event runs.
 if(view.open)return;
 main.inert=false;
 if(page==='home'&&detail?.type==='ref'&&main.querySelector('.tyFocus .fxThumb[data-id="'+CSS.escape(String(detail.id))+'"]'))focusStudy.id=detail.id;
 cleanupViewer();cleanupViewer=()=>{};detail=null;
 if(location.hash.startsWith('#hdri?light='))history.replaceState(null,'','#hdri');
 Trail.exit();
 if(page==='saved'||page==='home')render()
});
function showTool(a){
 const pin=pins.includes(a.id);
 view.innerHTML=`<div class="phead"><div class="actions">${glyph(a)}<h2>${a.title}</h2></div><div class="actions">${FloatTY.switches(true)}${button('Pin','pin',pin?'移出常用':'添加至常用',a.id,'plain pin '+(pin?'on':''))}${fav(a)}${closeBtn()}</div></div>
 <div class="pbody"><p>${a.desc}</p>
 ${a.warn?`<div class="warn">${ic('CircleAlert',18)}${a.warn}</div>`:''}
 <ol>${a.steps.map(t=>`<li>${t}</li>`).join('')}</ol>
 ${a.scripts.length?`<h3>Python 脚本</h3><p class="hint">解压到设置中的工具目录后，在 Maya 的 Python 页签执行。</p>
 ${a.scripts.map((s,i)=>`<div class="cmd"><code>${s}</code><button class="textbtn" data-action="script" data-id="${i}">${ic('Copy',16)}复制命令</button></div>`).join('')}`:''}
 ${a.id==='bs'?diagnosticUI():''}
 <div class="actions bottom">${a.pkg?`<button class="btn primary" data-action="download" data-id="${a.id}">${ic('Download',17)}下载${a.id==='bs'?' Maya ':''}工具包</button>`:''}${a.id==='bs'?`<a class="btn" download="BS诊断工具.zip" href="${fileUrl('downloads/BS诊断工具.zip')}">网页报告工具</a>`:''}
 ${a.scripts.length?'<button class="btn" data-action="settings">工具目录</button>':''}</div>
 </div>`;
}
function diagnosticUI(){return `<div class="bs"><div class="pair"><label>模型组<input id="mod" placeholder="例  head_mod"></label><label>ABC 缓存组<input id="abc" placeholder="例  head_abc"></label></div>
 <button class="btn" data-action="copyBS">${ic('Copy',16)}复制诊断脚本</button>
 <label>诊断结果<textarea id="bsJSON" placeholder="粘贴 Maya 输出的 JSON 数据"></textarea></label>
 <div class="actions"><button class="btn" data-action="diagnose">生成清单</button><button class="btn" data-action="example">载入示例</button></div><div id="report"></div></div>`}
function diagnose(){
 try{
 const d=JSON.parse($('#bsJSON').value.split('=== COPY JSON BELOW ===').pop().trim());
 if(!d.summary||!Array.isArray(d.ordered_pairs)||!d.ordered_pairs.length)throw Error();
 const rows=d.ordered_pairs.map(p=>{
  const left=d.mesh_data?.[p.mod],right=d.mesh_data?.[p.abc];
  const issues=[!p.mod?'仅 ABC':!p.abc?'仅模型':p.name_mismatch?'命名不同':p.same===false?'顺序不同':'',
   left?.status==='mismatch'?'顶点数不同':'',left?.shape_match===false?'形状名不同':'',left?.face_match===false?'面数不同':'',left?.hierarchy_match===false?'层级不同':'',left?.unfrozen_nodes?.length?'未冻结 '+left.unfrozen_nodes.join('、'):''].filter(Boolean);
  return `<tr><td style="padding-left:${Math.max(1,Math.min(Number(p.depth)||1,12))*8}px">${e(p.mod||'—')}</td><td>${e(p.abc||'—')}</td><td>${e(left?.mod_vtx??'—')} / ${e(right?.abc_vtx??'—')}</td><td class="${issues.length?'danger':''}">${e(issues.join('、')||(p.is_group?'组':left?'一致':'待核对'))}</td></tr>`
 }).join('');
 $('#report').innerHTML=`<h3>${e(d.mod_group)} / ${e(d.abc_group)}</h3><p>顶点匹配 ${e(d.summary.ok??'—')}　不匹配 ${e(d.summary.mismatch??'—')}</p><p>${e((d.structure_issues||[]).join(' · '))}</p>
 <table><thead><tr><th>模型</th><th>ABC</th><th>顶点数</th><th>结果</th></tr></thead><tbody>${rows}</tbody></table><button class="btn" data-action="print">${ic('Printer',16)}打印或保存 PDF</button>`
 }catch{$('#report').textContent='数据不完整，请粘贴诊断脚本输出的完整 JSON，需包含 summary 和 ordered_pairs。'}
}

/* A 360° perspective is projected from a display-referred equirectangular preview. */
function panorama(canvas,image){
 const ctx=canvas.getContext('2d',{alpha:false}),buffer=document.createElement('canvas'),w=buffer.width=1536,h=buffer.height=768,bc=buffer.getContext('2d');
 bc.drawImage(image,0,0,w,h);const pix=bc.getImageData(0,0,w,h).data;
 let yaw=0,pitch=0,fov=83,ev=0,drag=null,frame=0;
 function paint(){
  const W=Math.max(1,Math.floor(Math.min(canvas.clientWidth*1.2,1180))),H=Math.max(1,Math.floor(W*canvas.clientHeight/Math.max(canvas.clientWidth,1)));
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const data=ctx.createImageData(W,H),out=data.data,angle=Math.tan(fov*Math.PI/360)*2/W,cs=Math.cos(pitch),sn=Math.sin(pitch),gain=2**(ev/2.2);
  for(let y=0;y<H;y++){
   const yy=(H*.5-y)*angle,vy=yy*cs+sn,vz=cs-yy*sn;
   for(let x=0;x<W;x++){
    const vx=(x-W*.5)*angle;
    const u=(.5+(yaw+Math.atan2(vx,vz))/(Math.PI*2));
    const v=.5-Math.atan2(vy,Math.sqrt(vx*vx+vz*vz))/Math.PI;
    const ptr=4*((Math.floor(u*w)%w+w)%w+Math.min(h-1,Math.max(0,Math.floor(v*h)))*w);
    const t=(y*W+x)*4;
    out[t]=pix[ptr]*gain;out[t+1]=pix[ptr+1]*gain;out[t+2]=pix[ptr+2]*gain;out[t+3]=255
   }
  }
  ctx.putImageData(data,0,0);
 }
 function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)}
 canvas.onpointerdown=evt=>{drag=[evt.clientX,evt.clientY,yaw,pitch];canvas.setPointerCapture(evt.pointerId)};
 canvas.onpointermove=evt=>{if(drag){const scale=fov*.018/canvas.clientWidth;yaw=drag[2]-(evt.clientX-drag[0])*scale;pitch=Math.max(-1.52,Math.min(1.52,drag[3]+(evt.clientY-drag[1])*scale));queue()}};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onwheel=evt=>{evt.preventDefault();fov=Math.min(115,Math.max(32,fov+evt.deltaY*.06));queue()};
 $('#expose').oninput=evt=>{ev=+evt.target.value;$('#ev').textContent=ev.toFixed(1);queue()};
 $('#resetPano').onclick=()=>{yaw=pitch=ev=0;fov=83;$('#expose').value=0;$('#ev').textContent='0.0';queue()};
 const observer=new ResizeObserver(queue);observer.observe(canvas);queue();
 return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
}
function palette(img){
 const c=document.createElement('canvas'),g=c.getContext('2d');c.width=80;c.height=55;g.drawImage(img,0,0,80,55);
 const px=g.getImageData(0,0,80,55).data,colors=[];
 for(let i=0;i<px.length;i+=4)if(px[i+3]>128)colors.push([px[i],px[i+1],px[i+2]]);
 if(!colors.length)return [];
 const luminance=x=>x[0]*.299+x[1]*.587+x[2]*.114;
 colors.sort((a,b)=>luminance(a)-luminance(b));
 let centers=[.02,.23,.5,.78,.98].map(r=>colors[Math.floor(colors.length*r)]);
 for(let pass=0;pass<7;pass++){
  let sums=centers.map(()=>[0,0,0,0]);
  for(let pixel of colors){
   let dist=1e9,idx=0;
   centers.forEach((v,i)=>{let d=(pixel[0]-v[0])**2+(pixel[1]-v[1])**2+(pixel[2]-v[2])**2;if(d<dist){dist=d;idx=i}});
   for(let j=0;j<3;j++)sums[idx][j]+=pixel[j];sums[idx][3]++
  }
  centers=sums.map((s,i)=>s[3]?s.slice(0,3).map(c=>Math.round(c/s[3])):centers[i]);
 }
 return [...new Set(centers.sort((a,b)=>luminance(a)-luminance(b)).map(x=>'#'+x.map(c=>c.toString(16).padStart(2,'0')).join('').toUpperCase()))]
}
// Y′ uses the same encoded RGB weights as the black-and-white view and picker.
function paintGray(r,g,b){return Math.round(.2126*r+.7152*g+.0722*b)}
// Scale chroma around the neutral axis until all channels fit. Integer rounding can
// cross the half-level boundary, so check the actual 8-bit result before storing.
function putPaint(dst,i,v,r,g,b,gain=1){
 const y=.2126*r+.7152*g+.0722*b;
 r-=y;g-=y;b-=y;
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b);
 if(hi*gain>255-v)gain=(255-v)/hi;
 if(lo*gain< -v)gain=-v/lo;
 r=Math.round(v+r*gain);g=Math.round(v+g*gain);b=Math.round(v+b*gain);
 const d=v-paintGray(r,g,b);
 if(d){
  if(g+d>=0&&g+d<=255)g+=d;
  else if(r+d>=0&&r+d<=255)r+=d;
  else b+=d
 }
 dst[i]=r;dst[i+1]=g;dst[i+2]=b
}
// Keep real samples, including small contrasting accents. Group by colour offsets
// from local gray, not by area alone. The bucket centroid is never a new swatch.
function nearbyPaint(bands,center,radius=8,limit=5,seed=null){
 const bins=new Map(),unpack=n=>[n>>>16,(n>>>8)&255,n&255];
 let total=0;
 for(let v=Math.max(0,center-radius);v<=Math.min(255,center+radius);v++){
  for(const n of bands[v]){
   const r=n>>>16,g=(n>>>8)&255,b=n&255;
   const k=Math.round((r-g)/15)*64+Math.round((b-g)/15);
   let bin=bins.get(k);
   if(!bin){bin={list:[],r:0,g:0,b:0};bins.set(k,bin)}
   bin.list.push(n);bin.r+=r;bin.g+=g;bin.b+=b;total++
  }
 }
 const result=seed?[seed]:[],pool=[];
 for(const bin of bins.values()){
  const count=bin.list.length;
  if(limit>1&&count<Math.min(4,Math.floor(total*.002)))continue;
  const r=bin.r/count,g=bin.g/count,b=bin.b/count;
  let dist=Infinity,best;
  for(const n of bin.list){
   const R=n>>>16,G=(n>>>8)&255,B=n&255;
   const score=(R-r)**2+(G-g)**2+(B-b)**2+5*(paintGray(R,G,B)-center)**2;
   if(score<dist){dist=score;best=n}
  }
  pool.push({rgb:unpack(best),count})
 }
 while(result.length<limit&&pool.length){
  let best=null,top=0;
  for(const {rgb:c,count} of pool){
   let distance=Infinity;
   for(const p of result){
    const dy=paintGray(...c)-paintGray(...p);
    distance=Math.min(distance,(c[0]-p[0]-dy)**2+(c[1]-p[1]-dy)**2+(c[2]-p[2]-dy)**2)
   }
   if(distance<15**2)continue;
   const score=result.length?Math.min(180,Math.sqrt(distance))*Math.pow(count,.24):count;
   if(score>top){top=score;best=c}
  }
  if(!best)break;
  result.push(best)
 }
 return result
}
// Split the graded histogram at the largest reductions in within-band variance.
// Less populous values still count, so tiny pools of light can earn a stop.
function paintPalette(pixels,lut){
 const bands=Array.from({length:256},()=>[]);
 for(const [,c] of pixels){
  const r=lut[c[0]],g=lut[c[1]],b=lut[c[2]];
  bands[paintGray(r,g,b)].push((r<<16)|(g<<8)|b)
 }
 const mass=[0],sum=[0];
 for(let v=0;v<256;v++){
  const w=Math.pow(bands[v].length,.65);
  mass.push(mass[v]+w);sum.push(sum[v]+v*w)
 }
 function group(lo,hi){
  const n=mass[hi]-mass[lo],mean=(sum[hi]-sum[lo])/n;
  let split=0,gain=0;
  for(let i=lo+1;i<hi;i++){
   const l=mass[i]-mass[lo],r=mass[hi]-mass[i];
   if(!l||!r)continue;
   const delta=(sum[hi]-sum[i])/r-(sum[i]-sum[lo])/l;
   if(delta<15)continue;
   const score=l*r*delta*delta/n;
   if(score>gain){gain=score;split=i}
  }
  return {lo,hi,mean,gain,split,n}
 }
 const clusters=[group(0,256)];
 while(clusters.length<5){
  const target=clusters.reduce((a,b)=>a.gain>b.gain?a:b);
  if(!target.split)break;
  const {lo,split,hi}=target;
  clusters.splice(clusters.indexOf(target),1,group(lo,split),group(split,hi))
 }
 const anchors=[];
 for(const {lo,hi,mean,n} of clusters){
  let center=-1,dist=Infinity;
  for(let v=lo;v<hi;v++)if(bands[v].length&&Math.abs(v-mean)<dist){center=v;dist=Math.abs(v-mean)}
  if(center===-1)continue;
  const radius=Math.min(6,center-lo,hi-1-center);
  const rgb=nearbyPaint(bands,center,radius,1)[0];
  const value=paintGray(...rgb),prev=anchors.at(-1);
  if(prev&&value-prev.value<15){
   if(prev.n>=n)continue;
   anchors.pop()
  }
  anchors.push({rgb,value,pct:Math.round(value/255*1000)/10,n})
 }
 return {anchors,bands}
}
function paintRamp(anchors){
 // Outside the sampled range, fade to neutral black/white without extra user stops.
 const nodes=[{value:0,rgb:[0,0,0]},...anchors,{value:255,rgb:[255,255,255]}];
 let j=1;
 return Array.from({length:256},(_,v)=>{
  while(nodes[j].value<v)j++;
  const a=nodes[j-1],b=nodes[j];
  if(v===b.value)return b.rgb.slice();
  const t=(v-a.value)/(b.value-a.value),c=a.rgb.map((n,k)=>n+(b.rgb[k]-n)*t),rgb=[];
  putPaint(rgb,0,v,...c);
  return rgb
 })
}
// Measure small patches on the source, before levels. A shadow colour is not an
// illuminant: compare both sides of a likely form or cast-shadow transition.
function paintEvidence(src,W,H,bounds,pair=null){
 const {x:X,y:Y,w,h}=bounds,step=Math.max(1,Math.ceil(Math.max(w,h)/220));
 const cols=Math.ceil(w/step),rows=Math.ceil(h/step),grid=[],groups={edge:[],shade:[],hidden:[]};
 const cap=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
 function patch(x,y,r=Math.min(3,Math.floor(step/2))){
  x=cap(Math.round(x),X,X+w-1);y=cap(Math.round(y),Y,Y+h-1);
  let R=0,G=0,B=0,n=0;
  for(let yy=Math.max(y-r,Y);yy<=Math.min(Y+h-1,y+r);yy++)
   for(let xx=Math.max(x-r,X);xx<=Math.min(X+w-1,x+r);xx++){
    const i=(yy*W+xx)*4;
    if(src[i+3]<128)continue;
    R+=src[i];G+=src[i+1];B+=src[i+2];n++
   }
  if(!n)return null;
  const rgb=[Math.round(R/n),Math.round(G/n),Math.round(B/n)],v=paintGray(...rgb);
  const top=Math.max(...rgb),ch=top-Math.min(...rgb);
  return {rgb,x,y,v,ch,sat:255*ch/(top+70),a:rgb[0]-v,b:rgb[2]-v}
 }
 const diff=(a,b)=>Math.hypot(a.a-b.a,a.b-b.b);
 // Vote for a recurring pair across a cast-shadow boundary. Require two
 // stable patches, a mid-value between them and separate spatial support.
 const shadows=new Map();
 function vote(dark,lit,span,scatter,drift,x,y){
  if(span<32||dark.v<43||dark.v>194||lit.v<118||lit.v>249||dark.ch>103||lit.ch>96||scatter>24||drift>24)return;
  const gap=diff(dark,lit);
  if(gap>115||dark.ch+lit.ch>164)return;
  const weight=cap((span-27)/42)*cap((28-scatter)/18)*cap(1-drift/28)*cap((118-lit.ch)/55)*cap((252-lit.v)/15);
  if(weight<.15)return;
  const bin=Math.round(dark.a/23)*128+Math.round(dark.b/23);
  let group=shadows.get(bin);
  if(!group){group=new Map();shadows.set(bin,group)}
  const tile=Math.floor(x*22/cols)+Math.floor(y*22/rows)*22;
  if(!group.has(tile)||group.get(tile).score<weight)group.set(tile,{type:'shade',dark,lit,p:dark,score:weight})
 }
 const emit=(type,p,score,dark=null,lit=null)=>{
  if(score>0)groups[type].push({type,p,score,dark,lit})
 };
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)grid.push(patch(X+x*step+(step>>1),Y+y*step+(step>>1)));
 for(let y=1;y<rows-1;y++)for(let x=1;x<cols-1;x++){
  const i=y*cols+x,c=grid[i];
  if(!c||c.v<16||c.v>245)continue;
  // Look for a coherent, modest hue change in a near-constant value plane.
  if(c.ch>=12&&c.ch<98&&x>=5&&y>=5&&x+5<cols&&y+5<rows){
   let n=0,sa=0,sb=0,support=0;
   for(const d of [1,-1,cols,-cols,cols+1,1-cols,cols-1,-1-cols]){
    const near=grid[i+d],far=grid[i+5*d];
    if(near&&diff(near,c)<16&&Math.abs(near.v-c.v)<13)support++;
    if(far&&Math.abs(far.v-c.v)<15&&far.ch<100){n++;sa+=far.a;sb+=far.b}
   }
   if(n>=4&&support>=5){
    const shift=Math.hypot(c.a-sa/n,c.b-sb/n);
    if(shift>10&&shift<48){
     const score=(shift-9)*support/8*n/8*cap((98-c.ch)/45);
     emit('hidden',c,score)
    }
   }
  }
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
   const d=dy*cols+dx,innerA=grid[i-d],innerB=grid[i+d];
   if(!innerA||!innerB)continue;
   for(const radius of [3,7,12]){
    if((dx&&(x<radius||x+radius>=cols))||(dy&&(y<radius||y+radius>=rows)))continue;
    const u=grid[i-d*radius],t=grid[i+d*radius];
    if(!u||!t)continue;
    const reverse=u.v>t.v,lo=reverse?t:u,hi=reverse?u:t,span=hi.v-lo.v;
    if(span<23||span>156||lo.v<30||hi.v>251||c.v<lo.v-7||c.v>hi.v+6)continue;
    const left=reverse?innerB:innerA,right=reverse?innerA:innerB;
    if(left.v>right.v+7||left.v>c.v+12||right.v<c.v-12)continue;
    const jump=Math.max(Math.abs(left.v-c.v),Math.abs(right.v-c.v));
    // Penalise outlines, abrupt material changes and two saturated swatches.
    const chromaGap=diff(lo,hi),continuity=cap(1-(chromaGap-22)/65)*cap(1-(jump/span-.36)*1.55);
    if(Math.max(lo.ch,hi.ch)>118)continue;
    const sides=cap((span-20)/54)*cap((lo.v-24)/55)*cap((252-hi.v)/19);
    const stableA=grid[i-d*(radius-1)],stableB=grid[i+d*(radius-1)];
    if(!stableA||!stableB)continue;
    const scatter=Math.max(Math.abs(u.v-stableA.v),Math.abs(t.v-stableB.v),diff(u,stableA),diff(t,stableB));
    if(!pair&&c.v>=lo.v+span*.14&&c.v<=hi.v-span*.14&&jump<span*.78){
     vote(lo,hi,span,scatter,diff(c,lo)+diff(c,hi)-chromaGap,x,y)
    }
    if(continuity<=0)continue;
    const same=continuity*sides*cap((126-Math.max(lo.ch,hi.ch))/72)*cap((34-scatter)/25);
    const peak=c.sat-Math.max(lo.sat,hi.sat);
    const ridge=Math.min(left.sat,right.sat)+10-Math.max(lo.sat,hi.sat);
    if(peak>9&&c.ch>39&&ridge>2&&c.v<hi.v-10){
     const score=Math.min(90,peak)*same*cap(ridge/23)*cap((c.ch-30)/85)*cap((175-c.ch)/48);
     if(score>4)emit('edge',c,score,lo,hi)
    }
    if(same<.13||peak>23||lo.sat>100||hi.sat>95)continue;
    const drift=diff(c,lo)+diff(c,hi)-chromaGap;
    const profile=cap(1-drift/42)*cap(Math.min(c.v-lo.v,hi.v-c.v)/(span*.24));
    const score=same*profile;
    if(score>.1)emit('shade',lo,score,lo,hi)
   }
  }
 }
 // User-picked points on one material override the spatial guess. Inspect the
 // path between them for a local saturation crest instead of forcing one.
 let paired=null;
 if(pair){
  const endpoints=pair.map(p=>patch(p.x,p.y)).filter(Boolean).sort((a,b)=>a.v-b.v);
  const [lo,hi]=endpoints;
  if(lo&&hi&&hi.v-lo.v>=10){
   paired={dark:lo,lit:hi};
   groups.shade=[];groups.edge=[];
   emit('shade',lo,2,lo,hi);
   for(let j=2;j<39;j++){
    const t=j/40,p=patch(lo.x+(hi.x-lo.x)*t,lo.y+(hi.y-lo.y)*t);
    if(!p||p.v<lo.v-9||p.v>hi.v+6)continue;
    const peak=p.sat-Math.max(lo.sat,hi.sat);
    if(peak>6&&p.ch>22)emit('edge',p,peak,lo,hi)
   }
  }
 }
 for(const type in groups){
  const taken=new Set();
  groups[type]=groups[type].sort((a,b)=>b.score-a.score).filter(o=>{
   const k=(o.p.x/step/3|0)+','+(o.p.y/step/3|0);if(taken.has(k))return false;
   taken.add(k);return true
  }).slice(0,100)
 }
 const edge=groups.edge[0];
 if(!paired&&edge&&edge.score>14){
  // Prefer shadow pairs near the observed ridge over distant silhouettes.
  for(const o of groups.shade){
   const dist=((o.p.x-edge.p.x)/w)**2+((o.p.y-edge.p.y)/h)**2;
   o.score*=.3+.7*Math.exp(-dist/.0625)
  }
  groups.shade.sort((a,b)=>b.score-a.score)
 }
 const bank=groups.shade,threshold=(bank[0]?.score||0)*.52;
 const pairedSamples=paired?[paired]:bank.filter(o=>o.score>=threshold&&o.score>=.16).slice(0,48);
 if(!paired&&edge&&edge.score>14){
  const near=groups.edge.filter(o=>o.score>=edge.score*.6&&Math.hypot((o.p.x-edge.p.x)/w,(o.p.y-edge.p.y)/h)<.3).slice(0,10);
  pairedSamples.push(...near)
 }
  let shadow=null,best=0;
  if(!paired)for(const cells of shadows.values()){
   if(cells.size<8)continue;
   const bank=[...cells.values()],total=bank.reduce((v,p)=>v+p.score,0);
   if(total<5)continue;
   const centers=['dark','lit'].map(side=>['a','b','v'].map(k=>{
    const values=bank.map(o=>o[side][k]).sort((x,y)=>x-y);
    return values[values.length>>1]
   }));
   const distance=o=>Math.hypot(...['dark','lit'].flatMap((s,i)=>[o[s].a-centers[i][0],o[s].b-centers[i][1],.55*(o[s].v-centers[i][2])]));
   const close=bank.filter(o=>distance(o)<32);
   if(close.length<6||close.length<bank.length*.36)continue;
   const score=close.reduce((s,o)=>s+o.score,0)*(1+Math.min(1.3,Math.hypot(centers[0][0],centers[0][1])/30));
   if(score<=best)continue;
   best=score;
   const cost=o=>distance(o)+6*Math.hypot((o.p.x-X)/w-.5,(o.p.y-Y)/h-.5)-3*o.score;
   shadow=close.reduce((p,o)=>cost(o)<cost(p)?o:p)
  }
  if(paired)shadow=groups.shade[0];
  if(shadow)groups.shade=[shadow,...groups.shade.filter(o=>o!==shadow)];
  return {groups,pairedSamples,paired,shadow}
}
// Use the measured shadow hue directly when it is supported by repeated
// light/shade pairs, or the user selected a pair on the same material.
function paintAmbient(evidence,lut){
 if(evidence.shadow)return evidence.shadow.p.rgb.map(n=>lut[n]);
 const values=[];
 for(const {dark,lit} of evidence.pairedSamples){
  const a=dark.rgb.map(x=>lut[x]),b=lit.rgb.map(x=>lut[x]);
  if(paintGray(...b)-paintGray(...a)<7||paintGray(...a)<7)continue;
  const ratio=a.map((n,k)=>Math.log((n+16)/(b[k]+16)));
  const center=(ratio[0]+ratio[1]+ratio[2])/3;
  values.push(ratio.map(n=>n-center))
 }
 if(!values.length)return null;
 const tint=[0,1,2].map(i=>{
  const col=values.map(c=>c[i]).sort((a,b)=>a-b);
  return Math.exp(Math.max(-.45,Math.min(.45,col[col.length>>1])))
 });
 return tint.map(n=>Math.round(n*255/Math.max(...tint)))
}
function paintSamples(evidence,lut){
 const {edge,hidden,shade}=evidence.groups,ambient=evidence.shadow||shade[0];
 const rgb=o=>o.p.rgb.map(n=>lut[n]);
 const a=ambient&&rgb(ambient);
 // A shadow already used for ambient should not appear as a second fill.
 const distinct=o=>{
  const c=rgb(o),y=paintGray(...c);
  if(y<17||y>238||Math.max(...c)-Math.min(...c)<11)return false;
  if(!a)return true;
  const u=a.map(n=>n-paintGray(...a)),v=c.map(n=>n-y);
  return Math.hypot(...u.map((n,k)=>n-v[k]))>19&&u.reduce((s,n,k)=>s+n*v[k],0)<.80*Math.hypot(...u)*Math.hypot(...v)+1
 };
 const bounce=hidden.find(o=>o.score>=6&&distinct(o));
 return [ambient,edge.find(o=>o.score>=9),bounce].filter(Boolean).map(sample=>({type:sample.type,sample,rgb:rgb(sample)}))
}
// A specimen from one brushstroke is useful for picking but a global stop
// affects the whole picture. Require chromatic support across nearby values
// as well as enough space on BOTH sides for a gradual change of colour.
function paintTransitions(anchors,evidence,lut,bands){
 const nodes=anchors.map(({value,pct,rgb},main)=>({value,pct,rgb,main,type:'main'}));
 if(!bands)return nodes;
 function support(c,v,from,to){
  let near=0,n=0;
  for(let k=Math.max(0,v+from);k<=Math.min(255,v+to);k++)for(const rgb of bands[k]){
   n++;
   const delta=k-v,dr=(rgb>>>16)-c[0]-delta,dg=((rgb>>>8)&255)-c[1]-delta,db=(rgb&255)-c[2]-delta;
   if(dr*dr+dg*dg+db*db<26*26)near++
  }
  return near>=3?near/n:0
 }
 for(const {sample,type,rgb} of paintSamples(evidence,lut)){
  const v=paintGray(...rgb);
  if(v<16||v>239)continue;
  const a=nodes.filter(p=>p.value<v).at(-1),b=nodes.find(p=>p.value>=v);
  if(!a||!b)continue;
  const gap=Math.min(v-a.value,b.value-v);
  if(gap<14)continue;
  const span=b.value-a.value,t=(v-a.value)/span;
  const delta=Math.hypot(...rgb.map((n,i)=>n-a.rgb[i]-(b.rgb[i]-a.rgb[i])*t));
  if(delta<6||delta>Math.min(32,gap*1.08))continue;
  if([a,b].some(p=>rgb.some((c,k)=>Math.abs(c-p.rgb[k])>2.6*Math.abs(v-p.value))))continue;
  if(support(rgb,v,-9,-3)<.15||support(rgb,v,3,9)<.15||support(rgb,v,-2,2)<.22)continue;
  nodes.push({main:-1,type,rgb,value:v,pct:Math.round(v/255*1000)/10,sample});
  nodes.sort((a,b)=>a.value-b.value)
 }
 return nodes
}

function renderPaint(src,rgb,lut,mode,stops,clipping,paint){
 const band=[19,73,128,182,238],keep=paint.keep/100,probe=paint.probe;
 const focus=mode===4&&paint.focus>=0?paint.peers[paint.focus]:null;
 const target=focus?focus.map(n=>n-paintGray(...focus)):null;
 let maxDelta=0;
 for(let p=0;p<src.length;p+=4){
  const r=lut[src[p]],g=lut[src[p+1]],b=lut[src[p+2]],v=paintGray(r,g,b);
  rgb[p+3]=src[p+3];
  if(clipping&&(v===0||v===255)){rgb[p]=v===0?40:255;rgb[p+1]=v===0?109:48;rgb[p+2]=v===0?255:64;continue}
  if(mode===0&&(paint.studyView===1||paint.studyView===2&&paint.accent)){
   const accent=paint.studyView===2&&studyAccent(r,g,b,paint.accent);
   const gray=paint.studyView===1?studyValue(v,paint.lo,paint.hi):v;
   rgb[p]=accent?r:gray;rgb[p+1]=accent?g:gray;rgb[p+2]=accent?b:gray;continue
  }
  if(mode===0){rgb[p]=r;rgb[p+1]=g;rgb[p+2]=b;continue}
  if(mode===3){
   const m=stops[v];
   if(keep===0){rgb[p]=m[0];rgb[p+1]=m[1];rgb[p+2]=m[2]}
   else if(keep===1){rgb[p]=r;rgb[p+1]=g;rgb[p+2]=b}
   else putPaint(rgb,p,v,m[0]+(r-m[0])*keep,m[1]+(g-m[1])*keep,m[2]+(b-m[2])*keep);
   if(paint.check){
    const actual=paintGray(rgb[p],rgb[p+1],rgb[p+2]);
    maxDelta=Math.max(maxDelta,Math.abs(actual-v));
    rgb[p]=rgb[p+1]=rgb[p+2]=actual
   }
  }else if(mode===4){
   if(paint.isolate&&(Math.abs(v-probe)>8||(target&&(r-v-target[0])**2+(g-v-target[1])**2+(b-v-target[2])**2>19**2)))rgb[p]=rgb[p+1]=rgb[p+2]=v;
   else if(paint.gain===1){rgb[p]=r;rgb[p+1]=g;rgb[p+2]=b}
   else putPaint(rgb,p,v,r,g,b,paint.gain)
  }else rgb[p]=rgb[p+1]=rgb[p+2]=mode===2?band[Math.min(4,Math.floor(v/51.2))]:v
 }
 return maxDelta
}

// Reference subjects. Curated media hints take priority over weak pixel cues.
// Imported, untagged pictures use the full frame, never an isolated crop.
function studyScene(src,W,H,asset){
 const text=[asset.title,...(asset.tags||[])].join(' '),tag=asset.studyKind;
 const film=tag==='film'||(!tag&&/电影画面|剧照|实拍/.test(text));
 const art=tag==='art'||(!tag&&!film&&/插画|角色设计|平涂|线稿|画稿|绘画|厚涂|水彩|油画|色稿|原画|漫画|海报/.test(text));
 const photo=tag==='photo'||(!art&&/摄影|照片|棚拍|人像摄影/.test(text));
 const indoor=/室内|棚拍|舞台|夜景|影院|电梯|蓝墙|蓝幕|幕布|水下|水族|霓虹|倒映|倒影|月灯/.test(text);
 const outdoors=asset.openSky||/天空|晴空|蓝天|户外|天光|海岸|旷野|云天|山谷|草原/.test(text);
 let w=Math.min(W,Math.max(1,Math.round(156*W/Math.max(W,H)))),h=Math.min(H,Math.max(1,Math.round(156*H/Math.max(W,H))));
 const grid=new Array(w*h),mask=new Uint8Array(w*h);
 let visible=0,flat=0,sharp=0,detail=0,neutral=0;
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
  const u=Math.floor((x+.5)*W/w),v=Math.floor((y+.5)*H/h),i=4*(v*W+u);
  if(src[i+3]<128)continue;
  const r=src[i],g=src[i+1],b=src[i+2],Y=paintGray(r,g,b);
  visible++;
  if(Math.max(r,g,b)-Math.min(r,g,b)<14)neutral++;
  const p=grid[k]={x:u,y:v,rgb:[r,g,b],v:Y};
  if(x&&y&&grid[k-1]&&grid[k-w]){
   const d=Math.max(Math.abs(Y-grid[k-1].v),Math.abs(Y-grid[k-w].v));
   if(d<=2)flat++;
   if(d>42)sharp++;
   if(d>=5&&d<=23)detail++
  }
  // Daylight-blue candidate. Require spatial support later, regardless of metadata.
  if(Y>70&&Y<236&&b>139&&b-r>25&&b-r<218&&g-r>8&&b-g>4&&(g-r)/(b-r)>.24&&(g-r)/(b-r)<.86)mask[k]=1
 }
 const graphic=flat>.53*visible&&sharp>.022*visible&&detail<.25*visible;
 const sparse=neutral>.68*visible&&flat>.35*visible;
 const guessArt=!photo&&!film&&!art&&!outdoors&&(graphic||sparse);
 const kind=art||guessArt?'art':film?'film':'photo';
 const label=tag==='study'?'光影练习':kind==='art'?'绘画 / 插画':film?'电影画面':'摄影 / 写实';
 const origin=tag?'图库分类':art||film||photo?'标签判断':guessArt?'色块推测':flat<.38*visible?'纹理推测':'类型待定';
 const result={kind,label,origin,sky:null};
 const fabric=/蓝[色调]?(?:围巾|巾|衣|裙|披风|窗帘|外套|布|制服|丝绸|纱)/.test(text);
 if(indoor||fabric&&!outdoors||w<12||h<12||visible<200)return result;
 // A blue sweater, eye or reflection may have identical RGB. Only consider
 // broad smooth connected areas reaching the top or a high side of the frame.
 let best=0;
 for(let k=0;k<mask.length;k++){
  if(!mask[k])continue;
  const list=[k],core=[];
  mask[k]=0;
  let top=0,edge=0,xmin=w,xmax=0,ymin=h,ymax=0,above=0;
  for(let j=0;j<list.length;j++){
   const cur=list[j],x=cur%w,y=cur/w|0,c=grid[cur];let support=0;
   xmin=Math.min(x,xmin);xmax=Math.max(x,xmax);ymin=Math.min(y,ymin);ymax=Math.max(y,ymax);
   if(y<h*.09)top++;
   if((x<.06*w||x>.94*w)&&y<h*.43)edge++;
   if(y<h*.5)above++;
   for(const n of [x?cur-1:-1,x<w-1?cur+1:-1,cur-w,cur+w]){
    const o=grid[n];if(!o)continue;
    if(Math.abs(o.v-c.v)<11&&Math.abs(o.rgb[2]-c.rgb[2])<15&&Math.abs(o.rgb[0]-c.rgb[0])<16)support++;
    if(mask[n]&&Math.abs(o.v-c.v)<25){mask[n]=0;list.push(n)}
   }
   if(support>=3)core.push(c)
  }
  const area=list.length/visible;
  if(area<.028||area>(outdoors?.88:.58)||(!top&&!edge)||ymin>h*.25||above<list.length*.25||xmax-xmin<w*.1||ymax-ymin<h*.09||core.length<list.length*.42)continue;
  const score=core.length*(.6+above/list.length);
  if(score<=best)continue;
  const mid=arr=>arr.sort((a,b)=>a-b)[arr.length>>1];
  const rgb=[0,1,2].map(i=>mid(core.map(o=>o.rgb[i])));
  const luma=core.map(o=>o.v).sort((a,b)=>a-b);
  const spread=luma[Math.floor(luma.length*.91)]-luma[Math.floor(luma.length*.09)];
  if(spread<4)continue;
  // Choose an actual representative point on the source for the locator.
  const cx=mid(core.map(o=>o.x)),cy=mid(core.map(o=>o.y));
  const cost=o=>Math.abs(o.rgb[0]-rgb[0])+Math.abs(o.rgb[1]-rgb[1])+Math.abs(o.rgb[2]-rgb[2])+6*Math.hypot((o.x-cx)/W,(o.y-cy)/H);
  const p=core.reduce((p,o)=>cost(o)<cost(p)?o:p);
  // Look for the same blue becoming lighter toward the horizon. Disconnected
  // pieces behind hair, tree branches and hats can contribute to this test.
  const lower=grid.filter(o=>o&&o.y>.55*H&&Math.abs(o.rgb[2]-rgb[2])<35&&Math.abs(o.rgb[0]-rgb[0])<50&&o.rgb[2]>o.rgb[1]+9&&o.rgb[1]>o.rgb[0]+12);
  const upper=core.filter(o=>o.y<.24*H);
  const gradient=lower.length>.035*visible&&upper.length>.02*visible&&mid(lower.map(o=>o.v))-mid(upper.map(o=>o.v))>7;
  const horizon=!!(top&&edge&&area>.052&&gradient&&spread<65);
  result.sky={type:'sky',p,area,context:!!outdoors,top:top>list.length*.04,spread,horizon};
  if(horizon&&guessArt&&!sparse){result.kind='photo';result.label='摄影 / 写实';result.origin='场景推测'}
  best=score
 }
 return result
}
function studyAmbient(scene,evidence,lut){
 const {sky}=scene,{paired,shadow,pairedSamples}=evidence;
 const base=paintAmbient(evidence,lut),tone=sample=>sample.p.rgb.map(v=>lut[v]);
 if(paired)return {rgb:base,name:'亮暗取样',sample:shadow,reason:'已采用手选的同材质暗面，可切回自动判断。'};
 // A cooler shadow relative to its lit partner corroborates a blue environment.
 // The condition is relative, so warm skin can stay warm on both sides.
 const pairs=pairedSamples.filter(o=>o.dark.v>=33&&o.lit.v-o.dark.v>16);
 const relative=o=>Math.log((o.dark.rgb[2]+20)/(o.dark.rgb[0]+20))-Math.log((o.lit.rgb[2]+20)/(o.lit.rgb[0]+20));
 const cool=pairs.filter(o=>relative(o)>.048).length;
 const support=pairs.length>=5&&cool>=pairs.length*.48;
 if(sky&&(sky.context||sky.horizon||support&&sky.top&&sky.area>.06)){
  return {name:sky.context?'天空蓝':'疑似天光',rgb:tone(sky),sample:sky,reason:sky.context?'上方蓝天提供环境光线索，暗面还混有物体本身的颜色。':sky.horizon?'蓝区从上缘向下渐亮，可能是天空，建议核对取样位置。':'上方蓝区与暗面的相对冷偏一致，建议核对取样位置。'}
 }
 if(shadow){
  const {dark,lit}=shadow;
  const hue=o=>o.rgb.map(n=>Math.log((n+20)/(o.v+20)));
  const a=hue(dark),b=hue(lit);
  const similar=Math.hypot(...a.map((n,i)=>n-b[i]))<.095;
  if(similar&&dark.ch>26&&lit.ch>26){
   const corrected=paintAmbient({...evidence,shadow:null},lut);
   return {rgb:corrected,name:'相对偏色',sample:null,reason:'亮暗两侧色相接近，按多组明暗的相对色差估算。'}
  }
  return {rgb:base,name:'投影参考',sample:shadow,reason:'多处出现相近的亮暗关系，暂用投影色估算环境光。'}
 }
 return {rgb:base,name:base?'相对偏色':'中性起点',sample:null,reason:base?'按亮暗两侧的相对色差估算，可在同一材质上取样校准。':'缺少稳定的环境线索，可点环境灯取色，或用亮暗取样。'}
}
// Three fixed ranges for area comparisons. Estimate an accent hue independently
// of value, so a small saturated mark never becomes a global gradient stop.
function studyHue(r,g,b,hi,ch){
 return ((hi===r?(g-b)/ch:hi===g?2+(b-r)/ch:4+(r-g)/ch)*60+360)%360
}
function studyAccent(r,g,b,accent){
 if(!accent)return false;
 const hi=Math.max(r,g,b),ch=hi-Math.min(r,g,b);
 if(ch<accent.minChroma)return false;
 const d=Math.abs(studyHue(r,g,b,hi,ch)-accent.hue);
 const range=accent.range??22;
 if(accent.sat!=null&&ch*100<hi*accent.sat)return false;
 return d<range||d>360-range
}
function studyDesign(pixels,lut){
 const bins=new Float64Array(36),count=new Uint32Array(36),peak=new Uint32Array(36);
 const amounts=[0,0,0],colors=[],N=pixels.length;
 for(const [,c] of pixels){
  const r=lut[c[0]],g=lut[c[1]],b=lut[c[2]],hi=Math.max(r,g,b),ch=hi-Math.min(r,g,b);
  amounts[Math.min(2,Math.floor(paintGray(r,g,b)/85))]++;
  if(ch<36)continue;
  const h=studyHue(r,g,b,hi,ch),k=Math.round(h/10)%36;
  bins[k]+=ch*ch;count[k]++;peak[k]=Math.max(peak[k],ch);
  colors.push([r,g,b,ch,h])
 }
 let best=0,hue=0,cut=0;
 for(let k=0;k<36;k++){
  const ring=[(k+35)%36,k,(k+1)%36];
  const n=ring.reduce((s,i)=>s+count[i],0);
  if(n<Math.max(4,N*.0015)||n>N*.48)continue;
  const strength=ring.reduce((s,i)=>s+bins[i]*(i===k?1:.64),0);
  const score=strength/n*Math.sqrt(n/N)*Math.max(.08,1-1.8*n/N);
  if(score<=best)continue;
  best=score;hue=k*10;cut=Math.round(Math.max(36,.32*Math.max(...ring.map(i=>peak[i]))))
 }
 let accent=null;
 if(best>0){
  const group=colors.filter(c=>studyAccent(c[0],c[1],c[2],{hue,minChroma:cut}));
  if(group.length>=Math.max(4,N*.0015)&&group.length<N*.48){
   group.sort((a,b)=>a[3]-b[3]);
   const middle=group[Math.floor(group.length*.66)];
   if(middle[3]>=49)accent={rgb:middle.slice(0,3),hue,minChroma:cut,area:group.length/N};
  }
 }
 return {areas:amounts.map(n=>n/N),accent}
}
function studyValue(v,lo=85,hi=170){return v<lo?40:v<hi?138:236}
function studyPct(x){return (x*100).toFixed(1)+'%'}
function studyColorName(hue){
 return ['红','橙','黄','黄绿','绿','青绿','青','天蓝','蓝','紫','品红','玫红'][Math.round(hue/30)%12]+'色'
}

function showAsset(a){
 if(a.type==='ref'){cleanupViewer=TY.viewer(a);return}
 const src=assetUrl(a),pano=a.type==='hdri';
 const lab=pano&&(!a.custom||a.hasLight);
 const related=all().filter(b=>b.type===a.type&&b.id!==a.id).map(b=>[b,b.tags.filter(t=>a.tags.includes(t)).length]).sort((a,b)=>b[1]-a[1]).slice(0,3);
 view.innerHTML=`<div class="phead"><div class="actions">${ic(pano?'Globe':'Images',18)}<span>${typeText(a)}</span>${sequence.length>1?`<em>${sequence.indexOf(a.id)+1} / ${sequence.length}</em>`:''}</div>
 <div class="actions">${FloatTY.switches(true)}${lab?button('PanelsTopLeft','pinLight','将白球试光加入对照台'):''}${lab&&sequence.length>1?button('ChevronLeft','prev','前一个环境光')+button('ChevronRight','next','后一个环境光'):''}${fav(a)}${button('Pencil','edit','编辑信息')}${button('Trash2','remove','移至回收站')}${closeBtn()}</div></div>
 <div class="viewergrid"><div class="visual"><div class="stage" ${lab?"hidden":""}><div class="viewport"><img id="big" alt="${e(a.title)}" style="transform:rotate(${a.turn||0}deg)">${pano?'<canvas hidden aria-label="拖动旋转全景"></canvas>':''}
 ${sequence.length>1?button('ChevronLeft','prev','上一项','','plain back')+button('ChevronRight','next','下一项','','plain forward'):''}</div>
 <div class="stageControls actions">${pano?`<button class="btn" id="mode">${ic('Globe',16)}360° 预览</button><label class="actions adjust">曝光 <input id="expose" type="range" min="-2" max="2" value="0" step=".1"><output id="ev">0.0</output></label><button id="resetPano" class="plain" aria-label="重置视角" title="重置视角">${ic('RotateCcw',16)}</button>`:`${button('ZoomOut','zoom','缩小','-1')}<span id="scale">100%</span>${button('ZoomIn','zoom','放大','1')}${button('RotateCw','rotate','旋转预览')}${button('Save','saveTurn','保存旋转')}&nbsp;${button('Maximize','fit','适应窗口')}`}</div></div>
 ${lab?'<div id="study"></div>':''}</div>
 <div class="info"><h2>${e(a.title)}</h2><p class="filename">${e(a.file)}</p>${a.official&&a.provider?`<p class="hint">${e(a.provider)} · <a href="${e(a.official)}" target="_blank" rel="noopener noreferrer">Poly Haven · CC0 ↗</a></p>`:''}${lab?'<div class="toggle modes"><button id="toLab" class="active" aria-pressed="true">白球试光</button><button id="toPano" aria-pressed="false">360° 全景</button></div>':''}<div class="chips">${a.tags.map(t=>`<button data-action="tag" data-id="${e(t)}">${e(t)}</button>`).join('')}</div>
 <div class="meta"><span>${e(a.ext)}</span><span>${dims(a)}</span><span>${bytes(a.size)}</span></div>
 ${tyCanSave(a)?`<button class="btn primary" data-action="download" data-id="${a.id}">${ic('Download',18)}${a.webPreview?"下载预览图 WebP":"下载原文件"}</button>`:'<p class="hint">仅展示 · 可在本机试光，不提供下载或带图导出。</p>'}
 <h3>画面配色 <small>点击复制色值</small></h3><div class="pal"></div>
 ${lab?'<p class="hint" id="labdesc">白球粗糙度 0.5。反射球金属度 1、粗糙度 0。横拖任一球同步旋转环境光，点击反射球放大。</p>':pano?'<p class="hint">拖动查看四周，滚轮调节视角。曝光仅影响预览。</p>':''}
 ${related.length?`<h3>相似${typeText(a)}</h3><div class="related">${related.map(([r])=>`<button data-action="related" data-id="${r.id}" title="${e(r.title)}">${cover(r)}</button>`).join('')}</div>`:''}</div></div>`;
 const img=$('#big'),canvas=$('canvas',view);let z=1,tx=0,ty=0,angle=Number(a.turn||0),drag=null,clean=()=>{};
 function update(){img.style.transform=`translate(${tx}px,${ty}px) rotate(${angle}deg) scale(${z})`;$('#scale').textContent=Math.round(100*z)+'%';img.style.cursor=z>1?'grab':'zoom-in'}
 img.onload=()=>{
  if(!img.isConnected)return;
  try{
   const pal=palette(img);$('.pal').innerHTML=pal.map(c=>`<button style="background:${c}" data-action="color" data-id="${c}" title="复制 ${c}" aria-label="复制 ${c}"></button>`).join('');
   if(pano){
    img.hidden=true;canvas.hidden=false;clean=panorama(canvas,img);$('#mode').innerHTML=ic('Image',16)+'展开图';
    $('#mode').onclick=()=>{img.hidden=!img.hidden;canvas.hidden=!img.hidden;$('.adjust').hidden=canvas.hidden;$('#resetPano').hidden=canvas.hidden;$('#mode').innerHTML=canvas.hidden?ic('Globe',16)+'360° 预览':ic('Image',16)+'展开图'};
   }
  }catch{$('.pal').textContent='预览加载失败，请刷新后重试。';if(pano){canvas.hidden=true;img.hidden=false;$('.stageControls').hidden=true}}
 };
 img.onerror=()=>{if(img.isConnected)$('.viewport',view).textContent='预览加载失败，请刷新后重试。'};
 canvasURL(a).then(url=>{if(img.isConnected)img.src=url},()=>{if(img.isConnected)img.src=src});
 if(!pano){
  const zoom=n=>{z=Math.min(5,Math.max(.5,z+n*.25));if(z<=1)tx=ty=0;update()};
  $$('[data-action=zoom]',view).forEach(b=>b.onclick=()=>zoom(+b.dataset.id));
  $('[data-action=rotate]').onclick=()=>{angle=(angle+90)%360;tx=ty=0;update()};
  $('[data-action=saveTurn]').onclick=async()=>{try{await editData({id:a.id,turn:angle});a.turn=angle;render();notify('已保存预览方向，原图保持不变')}catch(err){notify(err.message)}};
  $('[data-action=fit]').onclick=()=>{tx=ty=0;z=1;angle=a.turn||0;update()};
  img.ondblclick=()=>zoom(z>1?(1-z)*4:4);img.onwheel=ev=>{ev.preventDefault();zoom(ev.deltaY>0?-1:1)};
  img.onpointerdown=ev=>{if(z>1){drag=[ev.clientX,ev.clientY,tx,ty];img.setPointerCapture(ev.pointerId)}};
  img.onpointermove=ev=>{if(drag){tx=drag[2]+ev.clientX-drag[0];ty=drag[3]+ev.clientY-drag[1];update()}};
  img.onlostpointercapture=()=>drag=null;img.draggable=false;
 }
 let release=()=>{};
 if(lab){
  const study=$('#study'),stage=$('.stage',view),toLab=$('#toLab'),toPano=$('#toPano'),msg=$('#labdesc'),labHint=msg.textContent;
  study.dataset.second=a.compareId??'';release=ATYLab.attach(a,study);
  const changeMode=on=>{study.hidden=!on;stage.hidden=on;toLab.classList.toggle('active',on);toPano.classList.toggle('active',!on);toLab.setAttribute('aria-pressed',on);toPano.setAttribute('aria-pressed',!on);msg.textContent=on?labHint:'拖动查看四周，滚轮调节视角。曝光仅影响全景预览。'};
  toLab.onclick=()=>changeMode(true);toPano.onclick=()=>changeMode(false);
 }
 cleanupViewer=()=>{clean();release();img.onload=null};
}


/* Local bridge and standalone storage share the same indexed state model. */
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('aty-data-v2'):null;
function openDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open('aty-data-v2',1);req.onupgradeneeded=()=>{req.result.createObjectStore('records')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function transact(change){
 return new Promise((resolve,reject)=>{
  if(!db)return reject(Error('本机存储不可用，请检查浏览器存储设置。'));
  const tx=db.transaction('records',change?'readwrite':'readonly'),st=tx.objectStore('records'),r=st.get('index');let v,err;
  r.onsuccess=()=>{
   v=r.result||{rev:0,imports:[],changes:{}};
   if(change){try{change(v,st);v.rev++;st.put(v,'index')}catch(error){err=error;tx.abort();return}}
   for(const a of v.imports)if(!objects[a.id]){const f=st.get(a.id);f.onsuccess=()=>{if(f.result){const u=URL.createObjectURL(f.result);objects[a.id]={original:u,preview:u}}}}
  };
  tx.oncomplete=()=>resolve(v);tx.onabort=tx.onerror=()=>reject(err||Error('本机存储失败，请检查可用空间。'))
 })
}
async function refresh(initial=false){
 try{
  let data;
  if(!online){db=db||await openDb();data=await transact()}
  if(initial||state.rev<data.rev){state=data;FloatTY.library();const prior=Trail.desired();render();if(prior)Trail.restore(prior);if(!initial)notify('资料库已更新')}
 }catch(err){notify(err.message||'无法访问本地存储。')}
}
async function service(){throw Error('网页版使用浏览器存储。')}
const emit=()=>channel?.postMessage(state.rev);
async function editData(change,record=true){
 const was=item(change.id);
 const rev=detail?.id===change.id?detail.rev:state.rev;
 state=online?await service('edit',JSON.stringify({...change,rev})):await transact(s=>{
  if(s.rev!==rev)throw Error('已有新内容，请重新打开条目后编辑。');
  const {id,...data}=change;s.changes[id]={...s.changes[id],...data};
 });
 if(detail?.id===change.id)detail.rev=state.rev;if(was?.type==='hdri')FloatTY.library();emit();
 if(record&&was){
  const prev={id:change.id};for(const k of Object.keys(change))if(k!=='id')prev[k]=was[k]??(k==='turn'?0:k==='removed'?false:k==='tags'?[]:'');
  const restore=async v=>{await editData(v,false);if(view.open&&detail?.id===v.id){if(v.removed)view.close();else openDetail(v.id)}render();if(panel.open)panel.close()};
  HistoryTY.push('资料更改',()=>restore(prev),()=>restore(change),'shelf')
 }
}
function settings(){
 const bin=[...all(true).filter(isDeleted),...Boards.trash()];
 pop(panelHead('工作台设置','Settings')+`<div class="pbody">
 <div class="status"><div><strong>${online?'本机资料库':'浏览器资料库'}</strong><p>${state.imports.filter(a=>!isDeleted(a)).length} 个导入文件 · ${bin.length} 个已移除条目</p></div><button class="btn" data-action="refresh">${ic('RefreshCw',16)}刷新</button></div>
 <p class="hint">导入、收藏、参考板和笔记仅保存在当前浏览器。清除网站数据前请导出需要保留的内容。图片版权归原权利人所有。</p>
 <label>脚本解压目录<input id="folder" maxlength="220" value="${e(prefs.folder)}"></label>
 <p class="hint">用于生成 Maya 脚本运行命令，请填写脚本所在的实际文件夹。</p>
 <label class="check"><input type="checkbox" id="compact" ${prefs.compact?'checked':''}>紧凑布局</label>
 <div class="actions bottom"><button class="btn primary" data-action="prefsSave">保存设置</button><button class="btn" data-action="bin">回收站 (${bin.length})</button><button class="btn" data-action="backup">导出清单</button></div>
 <p class="hint">快捷键　Ctrl K 搜索　← → 切换图片　Esc 关闭</p>
 <div class="actions bottom"><a class="textbtn" target="_blank" rel="noopener" href="/">打开首页 ${ic('ExternalLink',14)}</a><button class="more" data-action="clearRecent">清空最近查看</button></div></div>`)
}
function bin(){
 const removed=all(true).filter(isDeleted),desks=Boards.trash();pop(panelHead('回收站','Trash2')+'<div class="pbody"><p>移除仅隐藏条目，恢复后会重新显示。</p>'+
 (desks.map(d=>`<div class="cmd"><span>参考板 · ${e(d.name)}（${d.nodes.length} 项）</span><button class="textbtn" data-action="restoreDesk" data-id="${d.id}">${ic('Undo2',16)}恢复</button></div>`).join('')+removed.map(a=>`<div class="cmd"><span>${e(a.title)}</span><button class="textbtn" data-action="restore" data-id="${a.id}">${ic('Undo2',16)}恢复</button></div>`).join('')||'<div class="empty">回收站为空</div>')+'<button class="btn bottom" data-action="settings">返回设置</button></div>')
}
function editPanel(){
 pop(panelHead('编辑资料','Pencil')+`<div class="pbody"><label>名称<input id="editTitle" maxlength="80" value="${e(detail.title)}"></label><label>标签<input id="editTags" value="${e(detail.tags.join('，'))}"></label><p class="hint">多个标签用逗号或空格分开。</p><div class="actions bottom"><button class="btn primary" data-action="editSave">保存更改</button></div></div>`)
}
const tagsOf=s=>[...new Set(s.split(/[\s，,、]+/).filter(Boolean).map(x=>x.slice(0,30)))].slice(0,14);
function autoTags(img){
 const c=document.createElement('canvas');c.width=c.height=48;
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0,48,48);
 const rgb=ctx.getImageData(0,0,48,48).data;
 let temp=0,lum=0,n=0;
 for(let i=0;i<rgb.length;i+=4)if(rgb[i+3]>100){temp+=rgb[i]-rgb[i+2];lum+=rgb[i]*.2126+rgb[i+1]*.7152+rgb[i+2]*.0722;n++}
 n=Math.max(1,n);
 return [temp/n>13?'暖调':temp/n<-13?'冷调':'中性',lum/n>163?'高调':lum/n<87?'低调':'中间调',img.width>img.height?'横幅':img.width===img.height?'方形':'竖幅']
}
// The preflight stays in the browser. It has no network or deletion operations.
function reviewSelection({submit,drop,sel,onChange}){
 const field=$('#uploads',drop),list=$('#tyContact',panel),note=$('#tyRisk',panel);
 let gen=0,records=[],busy=false,importing=false;
 const hardName=/(?:分镜排版|甲方|内部资料|未公开|需求图|保密|confidential|do[\s._-]*not[\s._-]*share|not[\s._-]*for[\s._-]*release|(?:^|[^a-z])nda(?:[^a-z]|$))/i;
 const softName=/(?:镜头清单|反馈意见|分镜|审片|审稿|送审|项目需求|批注|改稿|故事板|提案|修改意见|反馈图|交付清单|工单截图|内部版|客户反馈|概念提报|(?:^|[^a-z])(?:client|review|brief|storyboard|wip|draft|internal|feedback|approval)(?:[^a-z]|$))/i;
 const label=(r,msg,kind)=>{
  r.kind=kind;r.tr.dataset.kind=kind;r.label.textContent=msg;r.allow.hidden=kind!=='review'
 };
 // Thin, repeated gutters are a clue only. A poster and a contact sheet may look similar.
 function montage(context,w,h){
  if(Math.min(w,h)<48)return false;
  const p=context.getImageData(0,0,w,h).data;
  function dividers(cols,rows,stride,step){
   let result=0,last=-100;
   for(let i=Math.ceil(cols*.1);i<cols*.9;i++){
    let matches=0,changeA=0,changeB=0;
    const offset=4*stride*i,edge=4*stride*3,point=j=>.25*p[j]+.6*p[j+1]+.15*p[j+2],mid=point(offset+4*step*(rows>>1));
    if(mid>60&&mid<195)continue;
    for(let j=0;j<rows;j++){
     const k=offset+4*step*j,light=point(k);
     if(Math.abs(light-mid)<12)matches++;
     if(Math.abs(light-point(k-edge))>26)changeA++;
     if(Math.abs(light-point(k+edge))>26)changeB++
    }
    if(matches>rows*.92&&Math.min(changeA,changeB)>rows*.32&&i-last>cols*.085){result++;last=i}
   }
   return result
  }
  return dividers(w,h,1,w)+dividers(h,w,w,1)>=2
 }
 async function check(r){
  const f=r.file;
  if(hardName.test(f.name.normalize('NFKC'))){label(r,'文件名含项目保密提示，已暂停','hold');return}
  if(f.size>100*1024*1024||!/[.](jpg|png|webp|jpeg|hdr|exr)$/i.test(f.name)){label(r,'大小或格式不支持','skip');return}
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
  if(await tyBlockedFingerprint(digest)){label(r,'命中已撤下文件的完整指纹','hold');return}
  let multi=false;
  if(!/[.](exr|hdr)$/i.test(f.name)){
   const im=await createImageBitmap(f);
   try{
    const scale=Math.min(1,196/Math.max(im.width,im.height)),c=r.thumb;
    c.width=Math.max(1,Math.round(scale*im.width));c.height=Math.max(1,Math.round(scale*im.height));
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,c.width,c.height);multi=montage(ctx,c.width,c.height)
   }finally{im.close()}
  }
  if(softName.test(f.name.normalize('NFKC'))||multi){
   label(r,multi?'疑似多格排版，请核对是否为客户资料':'文件名疑似制作过程资料，请核对','review');return
  }
  label(r,'仅保存在本机','local')
 }
 function refreshList(){
  const flagged=records.filter(r=>r.kind==='hold'||r.kind==='review'),ready=records.filter(r=>r.kind==='local');
  const have=records.filter(r=>r.kind!=='pending').length;
  const files=ready.map(r=>r.file);onChange(files);submit.disabled=busy||importing||!files.length||flagged.length>0;
  note.hidden=!flagged.length;list.hidden=!records.length;
  note.textContent=flagged.length+' 项需留意，暂未导入。请移出可疑项，已确认的普通拼版可选“仅本机收录”。移出不删除原件。';
  sel.textContent=busy?'正在本机检查 '+have+' / '+records.length:records.length?'已选 '+records.length+' 项 · 可导入 '+ready.length+' 项 · '+bytes(files.reduce((n,f)=>n+f.size,0)):'';
  for(const r of records){r.allow.disabled=importing;r.remove.disabled=importing}
 }
 async function pick(arr){
  if(importing)return;
  const id=++gen;busy=true;const files=Array.from(arr);field.value='';list.replaceChildren();$('#progress',panel).textContent='';
  records=files.map(file=>{
   const tr=document.createElement('div');tr.className='tyFile';tr.dataset.kind='pending';
   tr.innerHTML=`<canvas width="18" height="18" aria-hidden="true"></canvas><span><b>${e(file.name)}</b><small>正在检查</small></span><button class="tyOk" type="button" hidden>仅本机收录</button><button class="tyOut" type="button">移出</button>`;
   const rec={file,tr,label:$('small',tr),thumb:$('canvas',tr),allow:$('.tyOk',tr),remove:$('.tyOut',tr),kind:'pending'};
   rec.remove.setAttribute('aria-label','从这批移出 '+file.name);
   rec.remove.onclick=()=>{if(importing)return;records=records.filter(r=>r!==rec);tr.remove();refreshList()};
   rec.allow.onclick=()=>{if(!importing&&rec.kind==='review'){label(rec,'已确认 · 仅本机','local');refreshList()}};
   if(hardName.test(file.name.normalize('NFKC')))label(rec,'文件名含项目保密提示，已暂停','hold');
   list.append(tr);return rec
  });
  refreshList();
  for(const r of records){
   if(gen!==id||!panel.open||!panel.contains(submit))return;
   if(!r.tr.isConnected||r.kind==='hold')continue;
   try{await check(r)}catch{label(r,'无法在本机核对文件，已跳过','skip')}
   if(gen!==id||!panel.contains(submit))return;
   refreshList()
  }
  if(gen===id){busy=false;refreshList()}
 }
 field.onchange=ev=>pick(ev.target.files);
 drop.ondragover=ev=>{ev.preventDefault();if(!importing)drop.classList.add('hot')};drop.ondragleave=()=>drop.classList.remove('hot');drop.ondrop=ev=>{ev.preventDefault();drop.classList.remove('hot');pick(ev.dataTransfer.files)};
 panel.addEventListener('close',()=>{gen++;records=[];field.value='';list.replaceChildren();onChange([])},{once:true});
 return value=>{importing=value;field.disabled=value;refreshList()}
}
function uploader(){
 pop(panelHead('导入素材','Upload')+`<div class="pbody">
 <div class="toggle">${['参考图','纹理','合成素材',...(online?['HDRI']:[])].map((t,i)=>`<button class="${i?'':'active'}" data-action="importKind" data-id="${t}">${t}</button>`).join('')}</div>
 <label class="drop" id="drop">${ic('ImagePlus',32)}<strong>点击选择或拖放文件</strong><span>JPG、PNG、WebP${online?'、EXR、HDR':''} · 每个文件最大 100 MB</span><input type="file" multiple id="uploads" accept="image/png,image/jpeg,image/webp${online?',.hdr,.exr':''}"></label>
 <div class="tyReviewNotice">${ic('Eye',16)}<span>选图时只在本机检查文件名、已撤下文件指纹和重复分隔线。请留意甲方批注、内部截图及未发布素材。</span></div>
 <div id="tyRisk" role="alert" hidden></div><div id="selection" aria-live="polite"></div><div id="tyContact" hidden></div><label>标签<input id="inTags" placeholder="留空可自动标记色调、明暗与画幅"></label>
 <p class="hint">${online?'保存在本机资料库。HDR、EXR 会自动归入环境光。':'保存在本浏览器。'}相同文件会自动跳过。</p>
 <div class="actions bottom"><button id="submitImport" class="btn primary" disabled>${ic('Plus',16)}确认导入</button><button class="btn" data-action="close">取消</button></div><div id="progress" role="status"></div></div>`,'tyImport');
 let picked=[];
 const drop=$('#drop'),submit=$('#submitImport'),progress=$('#progress'),sel=$('#selection');
 const lock=reviewSelection({submit,drop,sel,onChange:files=>picked=files});
 submit.onclick=async()=>{
  const dest=$('.toggle .active',panel).dataset.id,tagList=tagsOf($('#inTags').value);
  const tags=[...new Set([...(dest==='纹理'||dest==='合成素材'?[dest]:[]),...tagList])];
  let done=0,fail=[],last='';
  if(!picked.length||submit.disabled)return;
  lock(true);
  for(const [i,file] of picked.entries()){
   progress.textContent='正在导入 '+(i+1)+' / '+picked.length;
   try{
    const ext=file.name.split('.').pop().toUpperCase(),hdr=['EXR','HDR'].includes(ext);
    if(!['PNG','JPG','JPEG','WEBP','EXR','HDR'].includes(ext)||!online&&hdr)throw Error('不支持的格式');
    if(!hdr&&dest==='HDRI')throw Error('请选择 HDR 或 EXR 环境光文件');
    if(file.size>100*1024*1024)throw Error('文件超过 100 MB');
    const type=hdr?'hdri':dest==='参考图'?'ref':'file',title=file.name.replace(/\.[^.]+$/,'').slice(0,75);
    let dim=[0,0];
    let fileTags=tags.slice();
    if(/(?:分镜排版|甲方|内部资料|未公开|需求图|保密|confidential|do.not.share|not.for.release|\bnda\b)/i.test(file.name))throw Error('疑似项目资料，已暂停导入。请先确认来源。');
    
    if(!hdr){const img=await createImageBitmap(file);dim=[img.width,img.height];
     if(!fileTags.length||fileTags.length===1&&type==='file')fileTags.push(...autoTags(img));
     img.close();fileTags.push('本机待核')}
    {
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join(''),id='l'+hash.slice(0,24);
     if(await tyBlockedFingerprint(hash))throw Error('命中已撤下的项目文件，拒绝导入。');
     state=await transact((s,st)=>{
      if([...s.imports,...CATALOG].some(a=>a.hash===hash))throw Error('文件已存在，可检查回收站');
      s.imports.unshift({id,hash,custom:true,title,tags:fileTags,type,size:file.size,dim,day:new Date().toISOString(),name:title,file:file.name,ext});st.put(file,id)
     })
    }
    done++;last=type;emit();
   }catch(err){fail.push(file.name+' · '+err.message)}
  }
  if(done)FloatTY.library();render();
  if(done){const link=last==='ref'?'atlas?scope=本机导入':'hdri';if(page===link){pickedTags.clear();sort='最新导入';group='全部';render()}if(!fail.length){if(panel.open&&panel.contains(submit)){panel.close();location.hash='#'+link}notify('已导入 '+done+' 个文件，仅保存在本机。');return}}
  progress.textContent='成功 '+done+' 个，跳过 '+fail.length+' 个\n'+fail.join('\n');if(panel.contains(submit))lock(false);
 }
}


document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-action]');if(!b)return;
 const id=b.dataset.id,act=b.dataset.action;
 try{
 switch(act){
 case 'refHelp':openReferenceHelp();break;
 case 'moreTags':refMore=!refMore;library();break;
 case 'refMode':{
  refGray=id==='gray';
  glideTo(b);
  for(const el of $$('.refGalleryModes button',main)){
   el.classList.toggle('active',el===b);el.setAttribute('aria-pressed',String(el===b))
  }
  break
 }
 case 'open':openDetail(id,b.closest('.hero')?deck:current.filter(x=>x.type===item(id)?.type));break;
 case 'studioHome':Trail.go('#atlas?'+new URLSearchParams({author:id,view:'all'}),true);break;
 case 'hit':{
  const q=$('#query').value.trim();
  if(q&&item(id)?.type!=='tool')runQuery();
  else openDetail(id,q?search(q):ids(recent));
  break
 }
 case 'related':openDetail(id,all().filter(x=>x.type===detail.type));break;
 case 'pinLight':{const surface=$('#study:not([hidden]) .canvases>div>canvas',view);if(surface)ATYBoard.snapshot(detail.title+' · '+$('#rot',view).value+'°',surface);else ATYBoard.add(detail.id);break}
 case 'like':like(id);break;
 case 'nextSlide':case 'prevSlide':case 'slide':slide=act==='slide'?+id:slide+(act==='nextSlide'?1:-1);$('#feature').innerHTML=feature();break;
 case 'next':step(1);break;case 'prev':step(-1);break;
 case 'download':download(item(id));break;
 case 'close':b.closest('dialog')?.close();break;
 case 'search':searchPanel();break;
 case 'ask':$('#query').value=id;$('#query').focus();hits();break;
 case 'tag':view.close();location.hash='#search?q='+encodeURIComponent(id);break;
 case 'results':runQuery();break;
 case 'filter':if(location.hash==='#ref?new=1')history.replaceState(null,'','#ref');if(page==='hdri'||page==='ref'){if(id==='全部')pickedTags.clear();else if(pickedTags.has(id))pickedTags.delete(id);else pickedTags.add(id)}else group=id;library();break;
 case 'kind':kind=id;group='全部';sort='推荐';library();break;
 case 'reset':if(location.hash==='#ref?new=1')history.replaceState(null,'','#ref');if(page==='search')searchPanel();else if(page==='saved'&&!pageItems().length)location.hash='home';else{pickedTags.clear();group='全部';sort='推荐';library()}break;
 case 'pin':if(pins.includes(id)){pins=pins.filter(k=>k!==id);const next=TOOLS.find(t=>t.id!==id&&!pins.includes(t.id));if(next)pins.push(next.id)}else pins=[id,...pins].slice(0,4);store('pins',pins);showTool(detail);render();notify(pins.includes(id)?'已固定在常用工具':'已移出常用工具');break;
 case 'script':{const p=prefs.folder.replaceAll('\\','/').replace(/\/+$/,'')+'/'+detail.scripts[Number(id)];await copy('exec(open('+JSON.stringify(p)+', encoding="utf-8").read())');break}
 case 'copyBS':{
 const mod=$('#mod').value.trim(),abc=$('#abc').value.trim();
 if(!mod||!abc||mod===abc){notify('请填写两个不同的组名');break}
 await copy(BS_CODE.replace(/"__(MOD|ABC)__"/g,(_,key)=>JSON.stringify(key==='MOD'?mod:abc)));break}
 case 'diagnose':diagnose();break;
 case 'example':if($('#bsJSON').value.trim()){notify('请先清空结果框，避免覆盖当前数据');break}
 $('#bsJSON').value=JSON.stringify({mod_group:'示例模型',abc_group:'示例缓存',summary:{ok:1,mismatch:1},ordered_pairs:[{mod:'body',abc:'body'},{mod:'head',abc:'head'}],mesh_data:{body:{status:'ok',mod_vtx:2306,abc_vtx:2306},head:{status:'mismatch',mod_vtx:854,abc_vtx:859}}},null,2);diagnose();break;
 case 'print':window.print();break;
 case 'color':copy(id);break;
 case 'settings':settings();break;
 case 'prefsSave':{
 const folder=$('#folder').value.trim();if(!folder){notify('请选择工具解压目录');break}
 prefs={folder,compact:$('#compact').checked};store('options',prefs);panel.close();render();notify('设置已保存');break}
 case 'clearRecent':recent=[];store('history',[]);notify('已清空最近查看');render();break;
 case 'refresh':await refresh();render();settings();notify('资料库已刷新');break;
 case 'backup':{
 const u=URL.createObjectURL(new Blob([JSON.stringify({time:new Date().toISOString(),state,liked:[...liked],pins,recent},null,2)],{type:'application/json'}));startDownload(u,'TY-资料清单.json');setTimeout(()=>URL.revokeObjectURL(u),3000);break}
 case 'bin':bin();break;
 case 'import':uploader();break;
 case 'importKind':$$('[data-action=importKind]').forEach(x=>x.classList.toggle('active',x===b));break;
 case 'edit':editPanel();break;
 case 'editSave':{
 const title=$('#editTitle').value.trim();if(!title){notify('名称不能为空');break}
 const id=detail.id;await editData({id,title,tags:tagsOf($('#editTags').value)});panel.close();render();openDetail(id);notify('名称和标签已保存');break}
 case 'remove':pop(panelHead('移至回收站','Trash2')+`<div class="pbody"><p>移除「${e(detail.title)}」后可在设置中恢复。仅从当前浏览器移除，其他访客不受影响。</p><div class="bottom actions"><button class="btn" data-action="close">取消</button><button class="btn danger" data-action="confirmRemove">移至回收站</button></div></div>`);break;
 case 'confirmRemove':await editData({id:detail.id,removed:true});panel.close();view.close();render();notify('已移至回收站');break;
 case 'restoreDesk':Boards.recover(id);bin();break;
 case 'restore':await editData({id:item(id).id,removed:false});bin();render();notify('已恢复');break;
 }
 }catch(err){notify(err.message||'操作没有完成，请重试')}
});
document.addEventListener('change',ev=>{if(ev.target.id==='sort'){sort=ev.target.value;library()}});
document.addEventListener('keydown',ev=>{
 if(ev.defaultPrevented||ev.isComposing||companionInFront()||ev.target.closest('.compareBoard,.tyFloat')||ev.ctrlKey&&ev.key.toLowerCase()==='z')return;
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k'){ev.preventDefault();if(!panel.open&&(!view.open||detail?.type==='ref'))searchPanel();return}
 if(ev.target.matches('input,textarea,select')||panel.open)return;
 if(view.open&&detail?.type!=='tool'){if(['ArrowLeft','ArrowRight'].includes(ev.key)){ev.preventDefault();step(ev.key==='ArrowLeft'?-1:1)}}
 else if(ev.key==='/'&&!view.open){ev.preventDefault();searchPanel()}
});
for(const d of [panel,view]){
 d.addEventListener('click',ev=>{if(ev.target===d){const box=d.getBoundingClientRect();if(ev.clientX<box.left||ev.clientX>box.right||ev.clientY<box.top||ev.clientY>box.bottom)d.close()}});
 d.addEventListener('close',()=>{d.querySelector('.toast')?.remove()})
}
// Keep edit shortcuts and clipboard files out of the board behind the assistant.
// The last bounce is pointer-transparent. Resume editing at handover, not removal.
function companionInFront(){
 return document.documentElement.classList.contains('tyDrawing')||document.getElementById('tg-tray')?.hidden===false
}
window.addEventListener('keydown',ev=>{
 if(!companionInFront()||ev.isComposing)return;
 const edit=(ev.metaKey||ev.ctrlKey)&&['a','z','y','v','x'].includes(ev.key.toLowerCase());
 if(edit||ev.key==='Delete'||ev.key==='Backspace'){
  ev.preventDefault();ev.stopImmediatePropagation()
 }
},true);
window.addEventListener('paste',ev=>{
 if(companionInFront()&&ev.clipboardData?.files.length){ev.preventDefault();ev.stopImmediatePropagation()}
},true);
window.addEventListener('hashchange',route);
window.addEventListener('focus',()=>refresh());
window.addEventListener('storage',ev=>{if(ev.key?.startsWith(key)&&['options','pins','likes'].includes(ev.key.slice(key.length))){Trail.save();liked=new Set(read('likes',[]));syncFavorites(view);recent=read('history',[]);pins=read('pins',pins);prefs=read('options',prefs);render();Trail.restore(null===Trail.desired()?undefined:Trail.desired(),false)}});
if(channel)channel.onmessage=()=>refresh();
function deepLink(){
 const q=new URLSearchParams(location.hash.split('?')[1]);
 // A linked image or help dialog opens once the introduction ends or is skipped.
 if(document.getElementById('ty-wool')&&((page==='atlas'&&(q.get('help')==='1'||q.has('study')))||(page==='hdri'&&q.has('light')))){
  document.addEventListener('ty-intro-end',deepLink,{once:true})
  return
 }
 if(page==='atlas'&&q.get('help')==='1'){
  openReferenceHelp();
  panel.addEventListener('close',()=>{if(location.hash==='#ref?help=1')history.replaceState(null,'','#ref')},{once:true});
  return
 }
 if(page==='atlas'&&q.has('study')){
  const r=item(q.get('study'));
  if(r&&!isDeleted(r)&&r.type==='ref')openDetail(r.id,current.some(a=>a.id===r.id)?current:all().filter(a=>a.type==='ref'));
  return
 }
 if(page!=='hdri'||!q.has('light'))return;
 const a=item(q.get('light'));if(!a||isDeleted(a)||a.type!=='hdri')return;
 ATYLab.configure(Math.min(359,Math.max(0,parseInt(q.get('angle'),10)||0)),0,true);
 openDetail(a.id,all().filter(x=>x.type==='hdri').sort((a,b)=>rank(a)-rank(b)),q.get('compare'));
}
window.addEventListener('hashchange',deepLink);
TY.init();ATYBoard.init();FloatTY.init();route();refresh(true).then(deepLink);

// Reference workspace. All processing uses an untouched local pixel buffer.
function glideTo(button){
 if(!button||!button.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const bar=button.parentElement,old=$('button.active',bar);
 if(!old||old===button)return;
 const prior=$('.glider',bar);
 const x=button.offsetLeft,y=button.offsetTop,w=button.offsetWidth,h=button.offsetHeight;
 const from=prior?.getBoundingClientRect(),rect=bar.getBoundingClientRect();
 const dx=(from?from.left-rect.left:old.offsetLeft)-x,sw=(from?.width||old.offsetWidth)/w;
 prior?.remove();
 const pad=document.createElement('i');pad.className='glider';pad.setAttribute('aria-hidden','true');
 pad.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
 bar.append(pad);
 // Compress in place, stretch through the travel, then settle at the new width.
 const t=(d,s,v)=>'translateX('+d+'px) scale('+s+','+v+')';
 const anim=pad.animate([
  {transform:t(dx,sw,1),easing:'ease-in'},
  {transform:t(dx*.965,sw*.95,.94),offset:.16,easing:'cubic-bezier(.22,.64,.32,1)'},
  {transform:t(-Math.sign(dx)*2,1.045,1.018),offset:.72,easing:'ease-in-out'},
  {transform:t(0,1,1)}
 ],{duration:380});
 anim.onfinish=()=>pad.remove()
}
function openReferenceHelp(){
 pop(panelHead('参考图使用说明','CircleHelp')+`<div class="pbody twGuide">
  <h3>观察</h3>
  <p>按 B 切换黑白。按住空格暂看原图，松开恢复。点「黑白」可选连续灰度、三档、五档或四档概括。「更多」里可查看冷暖分布、饱和度、边缘强度和局部对比。框选后，配色与面积按选区统计。</p>
  <p>点「色阶与直方图」可收起或展开，浏览器会记住你的选择。调整色阶只改变预览。在「观察」中，可试用渐变映射或查找同明度的颜色。</p>
  <p>点「局部比较」，从 A 拖到 B，拖动端点可重新取样，拖动连线可同时移动两端。每端在原图预览上取 13 × 13 像素均值，靠近边缘时只取图内部分。Y′ 表示明度，范围为 0–255。S 表示 HSV 饱和度。可将两色送到色板，或把带读数的图片放进参考板。</p>
  <h3>取色与标记</h3>
  <p>点图复制原图颜色。点色块可定位并复制色值，悬停可查看明度。同明度用色的增强仅供观察。</p>
  <h3>试光</h3>
  <p>拖动白球调整光向。点灯名后，点画面或渐变为这盏灯取色。点「还原」恢复画面估算。框选会另算一份预览，点「采用选区灯光」才会替换当前设置。按 Ctrl + Z 撤销。每张图的手动调整单独保存。</p>
  <p>「悬浮试光」将灯光复制到悬浮白球。「对照白球」将白球快照放入对照台。要复制灯光参数，请在「试光」页打开「导出」。</p>
  <h3>保存到参考板</h3>
  <p>在灯光滑块下点「添加白球到参考板」，之后还可以调光。在参考图下点「添加快照到参考板」，保存当前画面的静态图片。</p>
  <h3>笔记与翻图</h3>
  <p>看图页与观察页共用笔记，关闭后可在这台设备的同一浏览器配置和网址下查看。笔记不会同步给其他访客。清除网站数据前请导出文本。有旧标记时可在「笔记」里查看并导出。按 ← / → 翻图，按 Esc 退出工具或关闭窗口。</p>
 </div>`)
}
function referenceStudio(a,pane='art',continuation=null){
 const canMove=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const priorMode=continuation?.mode??(view.open?$('.rfModes .active',view)?.dataset.mode:undefined);
 const last=priorMode!==undefined&&canMove()?$('#rfPhoto[data-rendered]',view):null;
 Trail.enter(a.id);
 const modes=['原图','连续灰度','五档明度','渐变映射','同明度用色'],names=['主光','环境','勾边','补光'];
 const colorNames={main:'画面配色',edge:'交界色',shade:'阴影色',hidden:'藏色'};
 const {controls,hdrTones}=TYLighting;
 const levels=[['black','黑场',0,254,1],['mid','中间调',.1,5,.01],['white','白场',1,255,1]];
 const visualTags=tyVisualTags(a.tags),tagSet=new Set(visualTags);
 const related=tagSet.size?all().filter(b=>b.type==='ref'&&b.id!==a.id&&!isDeleted(b)).map(b=>[b,b.tags.filter(t=>tagSet.has(t)).length]).filter(([,n])=>n>0).sort((x,y)=>y[1]-x[1]).slice(0,3):[];
 const tool=(id,ico,title,label='')=>`<button type="button" id="${id}" title="${title}" aria-label="${title}">${ic(ico,16)}${label}</button>`;
 view.className='refStudio';
 view.innerHTML=`<div class="phead refHead"><div class="refIdentity"><button class="tyBack" title="返回看图" aria-label="返回看图">${ic("ChevronLeft",18)}看图</button>${ic('Images',19)}<h2>${Atlas.viewerTitle(a)}</h2>
  ${sequence.length>1?button('ChevronLeft','prev','上一张参考图')+'<em>'+(sequence.indexOf(a.id)+1)+' / '+sequence.length+'</em>'+button('ChevronRight','next','下一张参考图'):''}</div>
  <div class="refOps">${FloatTY.switches(true)}${HistoryTY.buttons()}<button class="rfGuideBtn" data-action="refHelp" title="参考图使用说明" aria-label="参考图使用说明">${ic("CircleHelp",16)}</button>${tool('rfPin','PanelsTopLeft','将当前画面加入对照台','对照')}${fav(a)}${button('Pencil','edit','编辑信息')}${button('Trash2','remove','移至回收站')}${!tyCanSave(a)?'':button('Download','download',a.webPreview?'下载预览图 WebP':'下载原文件',a.id)}
  <button class="btn primary" id="rfExport" disabled>${ic('ArrowUpRight',17)}导出</button>${closeBtn()}</div></div>
  <div class="rfGrid">
   <div class="rfDesk">
    <div class="rfTools">
     <div class="twModes" role="group" aria-label="画面视图">
      <button data-mode="0" title="返回彩色画面 · 按住空格查看未调整的原图">原图</button>
      <button data-mode="1" title="黑白与明度分档 · B">黑白</button>
      <button data-preview="2" title="保留所选色相，其余区域显示灰度"><i class="twColor"></i>色相高亮</button>
      <details id="twMore"><summary><span>更多</span>${ic('ChevronDown',13)}</summary><div>
       <button data-look="temperature">冷暖分布<small>蓝冷，橙暖</small></button>
       <button data-look="saturation">饱和度<small>越亮越鲜艳</small></button>
       <button data-look="edge">边缘强度<small>看明暗交界</small></button>
       <button data-look="contrast">局部对比<small>看邻近反差</small></button>
      </div></details>
     </div>
     <div class="rfPair">${tool('rfSplit','PanelsTopLeft','与原图分屏对比','分屏')}${tool('rfRegion','Scan','框选区域','框选')}${tool('rfAim','Sun','定位主光','定位主光')}${tool('twProbe','Move','拖动比较两个位置的原图颜色','局部比较')}</div>
    </div>
    <div class="rfFrame"><canvas id="rfPhoto" tabindex="0" aria-label="参考图，点击取色，滚轮缩放，拖动平移"></canvas>
     <button id="rfPreviewExit" hidden><span></span>${ic("RotateCcw",13)}</button>
     <div class="rfPrompt" role="status">载入中…</div>
     <button id="rfDivider" role="slider" aria-label="原图分屏位置" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" hidden>${ic('Move',16)}</button>
     <div class="rfClip" hidden>黑场与白场裁切</div>
    </div>
    <div class="rfPhotoBar">
     <button type="button" id="twInk" hidden>显示标记</button>
     <div class="rfPair">${tool('rfOut','ZoomOut','缩小')}<button id="rfFit" title="适应窗口">适应</button>${tool('rfIn','ZoomIn','放大')}${tool('rfTurn','RotateCw','顺时针旋转 90°')}${tool('rfSaveTurn','Save','保存旋转方向')}</div>
     <button type="button" id="twCapture" title="将当前画面作为静态图片加入参考板" aria-label="添加快照到参考板，保存当前画面的静态图片">${ic('Camera',15)}添加快照到参考板</button>
    </div>
    <div id="twReadout" hidden></div>
    <details class="twLevels" open><summary>${ic('SlidersHorizontal',15)}<span>色阶<span class="twHistTitle">与直方图</span></span>${ic('ChevronDown',14)}<span id="twLevelsText"></span></summary>
    <div class="rfLevels">
     <div class="rfPair twLevelActions"><button id="rfShowClip" title="蓝色表示黑场裁切，红色表示白场裁切">显示裁切</button><button id="rfAuto" title="按亮度分布的 1% 和 99% 设置黑白场">自动</button>${tool('rfReset','RotateCcw','重置色阶','重置')}</div>
     <div class="rfHist"><canvas id="rfHistogram" aria-label="原始与调整后的亮度直方图"></canvas><div class="rfRail"></div>
      ${levels.map(([key,name,min,max])=>`<button class="rfHandle ${key}" role="slider" aria-label="${name}滑块" aria-valuemin="${min}" aria-valuemax="${max}" data-handle="${key}"></button>`).join('')}
     </div>
     <div class="rfNumbers">${levels.map(([key,name,min,max,step])=>`<label>${name}<input type="number" aria-label="${name}" data-level="${key}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
    </div></details>
   </div>
   <div class="rfAside">
    <div class="rfPinned">
     ${Atlas.source(a)}
     <div class="rfStudyTabs" role="group" hidden aria-label="参考图工具">
      <button data-study="art">${ic('Layers',16)}观察</button>
      <button data-study="light">${ic('Sun',16)}试光</button>
      <button data-study="note">${ic('FileText',16)}笔记</button>
     </div>
     <section class="rfColors" hidden><div class="rfLine"><h3 title="按明度取色">${ic('Palette',16)}画面配色</h3><div class="rfPair"><button id="rfCopyPal" title="复制整组 HEX 色值">${ic('Copy',14)}复制</button><button id="twPal">${ic('Plus',14)}存为色板</button></div></div>
     <div id="rfPal"></div>
     </section>
    </div>
    <section class="rfStudy" hidden>
     <div id="lkNotebook" hidden>
      <div class="lkNoteHeader"><b>我的笔记</b><button id="lkExport">${ic('Download',14)}导出文本</button></div>
      <textarea id="lkFree" rows="10" spellcheck="false" aria-label="个人笔记" aria-describedby="twNoteScope" placeholder="记下你想留住的细节…"></textarea>
      <div class="twHelp" id="twNoteScope">自动保存在本机浏览器，关闭后仍保留。<br>不会同步给其他访客。清除网站数据前请导出。</div>
      <div id="lkPast" hidden><small>旧版标记</small></div>
     </div>
     <div id="rfDesign" hidden>
      <div class="twHeading"><b id="twTitle">明度</b><span id="twScope"></span></div>
      <div class="twBands" id="twBands">
       <button id="twMono">连续</button><button data-preview="1">三档</button>
       <button data-mode="2">五档</button><button data-look="shape" title="平滑细节并概括为四档明度">概括</button>
      </div>
      <div id="lkInspector" hidden>
       <div id="lkHeader"><b id="lkTitle"></b><span id="lkStatus"></span></div>
       <div id="lkMini"></div><p id="lkText"></p>
      </div>
      <div id="twThree"><div class="rfAreaTitle"><b>明度面积</b><small id="rfAreaLabel"></small><button type="button" id="lkAdjust" aria-controls="lkLevels" aria-expanded="false">${ic('SlidersHorizontal',13)}阈值</button></div>
      <div id="lkLevels" hidden>
       <label>暗部上限<input id="lkLo" type="range" min="1" max="253" aria-label="暗部上限"><output></output></label>
       <label>亮部起点<input id="lkHi" type="range" min="2" max="254" aria-label="亮部起点"><output></output></label>
       <button id="lkDefault" title="恢复三档明度的默认分界">还原</button>
      </div>
      <div class="rfAreaBar" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="rfAreaNumbers">${['暗部','中间调','亮部'].map(t=>`<div class="lkBand"><span>${t} <b></b></span><div></div></div>`).join('')}</div>
      </div>
      <div id="twHue" hidden>
       <div class="twHueRow"><input id="twHueColor" type="color" aria-label="自定义高亮色"><button id="twAimColor">${ic('Pipette',15)}点图选色</button><button id="twAutoHue">自动</button></div>
       <label>色相范围<input type="range" id="twRange" min="2" max="90" value="22"><output></output></label>
       <label>最低饱和度<input type="range" id="twSat" min="0" max="100" value="0"><output></output></label>
       <p class="twHelp" id="twHueLegend"></p>
      </div>
      <div class="twHelp" id="twLegend"></div>

     </div>
    </section>

     <div class="rfRigSlot"><section class="rfRig">
     <div id="twTrial" hidden><canvas width="196" height="134"></canvas><div><b>选区试光预览</b><small></small><button>采用选区灯光</button></div></div>
     <div class="tyLightPin">
     <div class="rfLine"><h3>${ic('Sun',17)}灯光预览</h3><div class="rfPair">${tool('rfRelight','RotateCcw','重置灯光','还原')}${tool('rfFull','Expand','放大灯光预览')}</div></div>
     <div class="rfPhases" role="group" aria-label="独立灯光开关">${['环境','主光','补光','勾边'].map(n=>`<button type="button" aria-pressed="true" class="active" aria-label="${n}开关"><i aria-hidden="true"></i>${n}</button>`).join('')}</div>
     <div class="rfSphere"><canvas id="rfBall" tabindex="0" aria-label="试光白球，横拖转方向，竖拖调高度"></canvas><span></span><small>${ic('Move',13)} </small></div>
     <div class="rfSky"><select id="rfEnvironment" aria-label="HDR 环境选择"><option value="">环境光估算</option></select><button id="rfMatch" aria-label="匹配 HDR" disabled>${ic('Search',14)}HDR</button></div>
     <div class="rfLights">${names.map((n,i)=>`<div><input type="color" aria-label="${n}颜色" data-light="${i}"><button data-pick="${i}" title="从参考图或渐变上取${n}颜色" aria-label="从图中取${n}颜色">${n} ${ic('Scan',14)}</button></div>`).join('')}</div>
     </div>
     <div class="tyLightAdjust">
     <div class="rfRigParams">${controls.map(([k,n,min,max,step])=>`<label class="rfKey-${k}" ${k==="rotation"?"id=rfSpinSky hidden":""}>${n}<input type="range" data-lightkey="${k}" aria-label="${n}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}</div>
     <div class="rfRigBottom" role="group" aria-label="白球试光操作">
      <button type="button" id="twFloatLamp" title="将当前灯光复制到悬浮白球" aria-label="悬浮试光，复制当前灯光到悬浮白球">${ic('Sun',15)}悬浮试光</button>
      <button type="button" id="rfPinBall" title="将白球快照加入对照台" aria-label="对照白球，将快照加入对照台">${ic('PanelsTopLeft',15)}对照白球</button>
      <button type="button" id="twBoardLamp" title="加入参考板后可继续调光" aria-label="添加白球到参考板，可继续调光">${ic('Plus',15)}添加白球到参考板</button>
     </div>
     </div>
    </section></div>
    <section class="rfPaletteTools" aria-label="配色与渐变" hidden>
     <div id="twRamp">
     <div class="twBands twEffects" role="group" aria-label="配色预览">
      <button data-mode="4" title="在画面上点选，查看明度相近的颜色">同明度用色</button>
      <button data-mode="3" title="把画面明度映射到下方渐变">渐变映射</button>
     </div>
     <div id="rfPigmentBox" class="rfPaintBox" hidden>
      <div class="rfLine"><h3>同明度用色 <small id="rfPeerValue"></small></h3><button id="rfCopyPeers" title="复制整组色值、RGB 和明度">${ic('Copy',14)}复制色值</button></div>
      <div id="rfPeers"></div>
      <div class="rfPaintRow"><label title="放大细微色差，取色仍为色阶后的真实颜色">色差增强<input id="rfGain" aria-label="色差增强" type="range" min="1" max="5" step=".1" value="1"><output>1×</output></label><button id="rfIsolate" title="把其他明度区域转成黑白">只看同明度</button></div>
      <p id="rfProbeHint"></p>
     </div>
     <div class="rfLine"><h3>明度渐变<small id="rfExtras" title="圆点表示按需补充的过渡色" hidden></small></h3><div class="rfPair"><button id="rfStopList" title="查看位置、HEX 和 RGB，导出 Photoshop 渐变预设">${ic('SlidersHorizontal',14)}渐变参数</button><button id="rfSaveRamp" title="导出渐变贴图 PNG">${ic('Download',14)}保存渐变</button></div></div>
     <div class="rfRamp"><canvas tabindex="0" id="rfRamp" aria-label="明度渐变，点击取色，左右键调整，回车复制"></canvas><i hidden></i></div>
     <div class="rfStops" role="group" aria-label="渐变色标"></div>
     <div class="rfValues"><b id="rfLoc"></b><button id="rfHex" title="复制色标 HEX"></button><button id="rfChannels" title="复制色标 RGB"></button>
      <button id="rfCopyStops" aria-label="复制全部渐变参数" title="复制全部位置、HEX、RGB 和色阶">${ic('Copy',13)}全部</button></div>
     </div><div id="rfRoles" aria-label="局部取样，点击定位并取色" hidden></div>
     <div id="rfMapBar" class="rfPaintBox" hidden>
      <div class="rfPaintRow"><label title="将色阶调整后的原色混回映射。0% 为纯渐变，100% 为调整后的原图">保留原色<input id="rfKeep" type="range" aria-label="保留原色" min="0" max="100" step="1" value="0"><output>0%</output></label><button id="rfCheck" title="把映射结果转为黑白，逐像素核对当前色阶下的灰度">黑白校验</button></div>
      <p><b id="rfGrayLock">明度已锁定</b> · 对照当前色阶下的黑白图</p>
     </div>
     </section>
    <section class="rfDetails">
     <details class="tyFacts"><summary>图片信息</summary>
       <p>${e([a.ext,dims(a),a.size?bytes(a.size):null].filter(Boolean).join(" · "))}</p><p>${e(a.sourceFile||a.file)}</p>
       <div class="chips">${visualTags.map(t=>`<button data-action="tag" data-id="${e(t)}">${e(t)}</button>`).join("")}</div>
     </details>
     ${related.length?`<h3>同标签参考</h3><div class="related">${related.map(([r])=>`<button data-action="related" data-id="${r.id}" title="${e(r.title)}">${cover(r)}</button>`).join('')}</div>`:''}
    </section>
   </div>
  </div>`;
 const q=s=>$(s,view),qa=s=>$$(s,view);
 for(const note of qa('.rfAside .axStudyNote'))note.remove();
 const info=q('.rfAside .axSource');
 if(info){
  const credits=info.querySelector('details'),edit=info.querySelector('[data-ax=edit]'),link=info.querySelector('a[href]'),by=info.querySelector('.axCredit');
  if(credits){const summary=credits.querySelector('summary');if(summary)summary.textContent='来源详情'}
  if(edit){const holder=edit.parentElement;edit.title='编辑作品资料';edit.setAttribute('aria-label',edit.title);
   if(edit.querySelector('svg')){edit.replaceChildren(edit.querySelector('svg'));info.firstElementChild.append(edit);if(!holder.childElementCount)holder.remove()}}
  if(credits&&link&&by&&by.textContent.trim()==='FilmGrab'&&/film-grab|filmgrab/i.test(link.href)){link.title=link.textContent.trim();const arrow=link.querySelector('svg');link.textContent='FilmGrab';if(arrow)link.append(arrow);by.remove()}
 }
 const photo=q('#rfPhoto'),hist=q('#rfHistogram'),ramp=q('#rfRamp'),ball=q('#rfBall'),rigBlock=q('.rfRig'),slot=q('.rfRigSlot');
 const source=document.createElement('canvas'),processed=document.createElement('canvas'),image=new Image();
 let dissolve;
 function holdFrame(old){
  dissolve?.remove();
  dissolve=old;old.removeAttribute('id');old.removeAttribute('tabindex');old.setAttribute('aria-hidden','true');
  old.className='rfDissolve';q('.rfFrame').append(old)
 }
 if(last)holdFrame(last);
 function unveil(){
  const layer=dissolve;if(!layer||layer.dataset.leaving)return;
  layer.dataset.leaving='true';
  const fade=layer.animate([{opacity:1},{opacity:0}],{duration:270,easing:'cubic-bezier(.32,.08,.19,1)'});
  fade.onfinish=()=>{layer.remove();if(dissolve===layer)dissolve=null}
 }
 const renderer=ATYLab.reference(ball),clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n)),lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
 const hex=c=>'#'+Array.from(c).slice(0,3).map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,'0')).join('').toUpperCase();
 const fromHex=s=>s.slice(1).match(/../g).map(x=>parseInt(x,16)),mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
 const lut=new Uint8Array(256),srcHist=new Float64Array(256),dstHist=new Float64Array(256);
 let alive=true,raf=0,ready=false,moving=false,actual=false,clipping=false,mode=priorMode!==undefined?+priorMode:refGray?1:0,split=false,ratio=.5;
 let W,H,basePx,out,layout,analysis,knots=[],stops=[],paletteHex=[],swatches=[],region=null,selecting=false,aiming=false,painting=-1,gesture=null,ballGesture=null;
 let z=1,tx=0,ty=0,turn=Number(a.turn||0),levelsState={black:0,mid:1,white:255},manual={},manualColors={},rig=null;
 let whole=null,trial=null;
 const draft=TYLighting.draft(a.id);
 const trialBlock=q('#twTrial'),trialBall=ATYLab.reference(q('#twTrial canvas'));
 function saveDraft(){
  if(!ready||!alive)return;
  TYLighting.save(a.id,{manual,manualColors,enabled,sky:menu.value,samplePair},draft)
 }
 let needTone=true,needScene=true,needPhoto=true,needHist=true,needPaint=false,qualityTimer;
 const paint={keep:0,gain:1,check:false,probe:128,point:null,focus:-1,isolate:false,bands:null,peers:[]};
 const marker=q('.rfRamp i'),prompt=q('.rfPrompt'),controlsUI=$$('[data-lightkey]',rigBlock),lightBtns=$$('[data-pick]',rigBlock),lightSwatches=$$('[data-light]',rigBlock);
 const legend=$('.rfSphere span',rigBlock);
 function analyze(){
  analysis=TYLighting.analyze(basePx,W,H,turn,region,srcHist);
  refreshEvidence();if(!region)whole=analysis
 }
 function boxSize(c,cap=2){
  const s=Math.min(cap,window.devicePixelRatio||1),w=Math.max(1,Math.round(c.clientWidth*s)),h=Math.max(1,Math.round(c.clientHeight*s));
  if(w!==c.width||h!==c.height){c.width=w;c.height=h}
  return [w,h,s]
 }
 function tone(){
  const {black,white,mid}=levelsState;
  for(let i=0;i<256;i++)lut[i]=Math.round(255*clamp((i-black)/(white-black))**(1/mid));
  dstHist.fill(0);
  q('#twLevelsText').textContent=black===0&&white===255&&mid===1?'':black+' / '+mid.toFixed(2)+' / '+white;
  q('[data-mode="0"]').textContent=q('#twLevelsText').textContent?'彩色':'原图';
  const cacheKey=[black,mid,white,illustration].join('/');
  if(analysis.key!==cacheKey){
   const {bands,anchors}=paintPalette(analysis.pixels,lut);
   paint.bands=bands;paint.focus=-1;
   const prev=knots[selectedStop];
   if(illustration){
    analysis.design=studyDesign(analysis.pixels,lut);designPanel()
   }else{
    const lightRef=region?whole:analysis;
    analysis.env=studyAmbient(scene,lightRef.evidence,lut);analysis.ambient=analysis.env.rgb;matchMaps()
   }
   analysis.samples=paintSamples(analysis.evidence,lut);
   knots=paintTransitions(anchors,analysis.evidence,lut,bands).map(p=>({...p,hex:hex(p.rgb)}));
   const mainStops=knots.filter(p=>p.main>=0);
   const next=prev?.main===-1?knots.reduce((a,b)=>Math.abs(a.value-prev.value)<Math.abs(b.value-prev.value)?a:b):mainStops[Math.min(prev?.main??Math.floor(mainStops.length/2),mainStops.length-1)];
   selectedStop=knots.indexOf(next);
   stops=paintRamp(knots);
   swatches=mainStops.map(p=>p.rgb);paletteHex=mainStops.map(p=>p.hex);
   const chips=q('#rfPal');
   if(chips.children.length!==mainStops.length)chips.replaceChildren(...mainStops.map((_,i)=>{
    const b=document.createElement('button');
    b.onclick=()=>{focusStop(knots.findIndex(p=>p.main===i));useColor(swatches[i])};return b
   }));
   [...chips.children].forEach((b,i)=>{
    const c=mainStops[i];
    b.style.setProperty('--tone',c.hex);
    b.title=c.hex+' · Y′ '+c.value+' · 定位色标并复制';
    b.setAttribute('aria-label','明度 '+c.value+' '+c.hex)
   });
   refreshStops();
   ramp.width=256;ramp.height=1;
   const rc=ramp.getContext('2d');
   stops.forEach((col,i)=>{rc.fillStyle=hex(col);rc.fillRect(i,0,1,1)});
   paint.locate=null;analysis.key=cacheKey
  }
  for(let i=0;i<256;i++)dstHist[i]=paint.bands[i].length;
  if(mode===4)syncProbes();
  showPaint();
  if(illustration){needPhoto=needHist=true;needScene=false;return}
  const estimate=(ref,env,samples)=>TYLighting.estimate(ref,env,samples,lut);
  const ref=region?whole:analysis;
  const base=estimate(ref,analysis.env,region?paintSamples(ref.evidence,lut):analysis.samples);
  rig=TYLighting.compose(base,{manualColors,manual,enabled},activeMap);
  trialBlock.hidden=!region;
  if(region){
   trial=estimate(analysis,studyAmbient(scene,analysis.evidence,lut),analysis.samples);
   trialBall.draw(trial,false,[196,134]);
   $('small',trialBlock).textContent='方位 '+trial.az+'° · 高度 '+trial.el+'° · '+trial.ratio.toFixed(1)+' EV'
  }else trial=null;
  updateRig();needPhoto=needHist=needScene=true
 }
 $('button',trialBlock).onclick=()=>{
  if(!trial)return;
  clearSky();samplePair=null;enabled=15;
  manual=Object.fromEntries(controls.map(([k])=>[k,trial[k]]));
  manualColors={...trial.colors};refreshEvidence();toolsState();queue('t');
  notify('已采用选区试光 · 可撤销')
 };
const titles=['环境','主光','补光','勾边'];
 const hdrNames=all().filter(a=>a.type==='hdri'&&!a.custom&&hdrTones[a.id]);
 const menu=$('#rfEnvironment',rigBlock),switches=$$('.rfPhases button',rigBlock);
 let enabled=15,activeMap=null,loadingId=null,guessId=null,samplePair=null,request=0;
 const litNames=()=>titles.filter((n,i)=>enabled&(1<<i)).join('、')||'全关';
 const stateMap=()=>hdrNames.find(a=>String(a.id)===menu.value);
 function matchMaps(){
  const ref=manualColors[1]?fromHex(manualColors[1]):analysis.ambient||[255,255,255];
  const tone=ref.map(v=>255*v/Math.max(1,...ref));
  const open=!manualColors[1]&&analysis.env.sample?.type==='sky';
  const dusk=/落日|日落|夕阳|暮色|晚霞|黄昏/.test([a.title,...a.tags].join(' '));
  function dist(h){
   const d=hdrTones[h.id].reduce((s,n,k)=>s+(n-tone[k])**2,0);
   if(!open)return d;
   const text=h.tags.join(' ');
   const outside=/蓝天|天空|晴天/.test(text);
   const sunset=/黄昏|落日/.test(text);
   return d+(outside?0:11000)+(sunset!==dusk?7400:0)
  }
  const order=hdrNames.slice().sort((a,b)=>dist(a)-dist(b));
  guessId=order[0]?.id;
  const keep=menu.value;
  menu.replaceChildren(new Option('画面环境色',''),...hdrNames.map(a=>new Option(a.title,String(a.id))));
  menu.value=keep||'';
  $('#rfMatch',rigBlock).disabled=guessId==null;
  $('#rfMatch',rigBlock).title=guessId==null?'素材库中暂无可用的 HDR 环境光':'按画面色调在素材库中查找 HDR'
 }
 function skyStatus(){
  if(menu.options[0])menu.options[0].textContent=manualColors[1]?'手选环境色':samplePair?'取样环境色':'画面环境色';
  menu.setAttribute('aria-busy',String(loadingId!==null));
  $('#rfSpinSky',rigBlock).hidden=!activeMap;
  lightSwatches[1].title=activeMap?'HDR 综合色 · 手动选色可切回纯色照明':'环境色 '+rig.colors[1];
  switches.forEach((button,i)=>{
   const on=!!(enabled&(1<<i));
   press(button,on);
   button.title=(on?'关闭':'开启')+titles[i]+' · 其他灯光保持不变';
   lightSwatches[[1,0,3,2][i]].parentElement.classList.toggle('rfLightOff',!on)
  });

 }
 function clearSky(){
  request++;activeMap=null;loadingId=null;menu.value='';
  if(rig)rig.hdr=null
 }
 async function chooseSky(){
  if(!ready)return;
  const asset=stateMap(),seq=++request;
  activeMap=null;if(!asset){delete manualColors[1];if(analysis.env)matchMaps()}loadingId=asset?.id??null;queue('t');
  if(!asset)return;
  try{
   const map=await ATYLab.load(asset.id);
   if(seq!==request||!alive)return;
   activeMap=map;loadingId=null;queue('t')
  }catch(err){
   if(seq!==request||!alive)return;
   clearSky();notify('HDR 加载失败，已恢复画面环境色');queue('t')
  }
 }
 menu.onchange=chooseSky;
 $('#rfMatch',rigBlock).onclick=()=>{if(guessId==null)return;menu.value=String(guessId);chooseSky()};
 switches.forEach((button,k)=>button.onclick=()=>{
  if(!ready)return;
  enabled^=1<<k;
  rig.enabled=enabled;updateRig();queue('s')
 });
 function resetPair(){
  samplePair=null;delete manualColors[1];clearSky();
  refreshEvidence();toolsState();queue('t')
 }
 function measure(pair){
  return paintEvidence(basePx,W,H,region||{x:0,y:0,w:W,h:H},pair)
 }
 function refreshEvidence(result=measure(region?null:samplePair)){
  if(region&&whole){
   whole.evidence=paintEvidence(basePx,W,H,{x:0,y:0,w:W,h:H},samplePair);whole.key=null
  }
  analysis.evidence=result;analysis.key=null;paint.locate=null
 }
 function markEvidence(ctx,cx,cy,theta,scale,s){
  if(actual||paint.check||gesture?.kind==='region')return;
  const sample=paint.locate,paired=analysis.evidence.paired;
  const points=sample?[sample.dark,sample.lit,sample.p]:paired?[paired.dark,paired.lit]:[];
  if(!points.some(Boolean))return;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(theta);ctx.scale(scale,scale);ctx.translate(.5-W/2,.5-H/2);
  const unit=s/scale;
  if(points[0]&&points[1]){
   ctx.setLineDash([3*unit,4*unit]);ctx.lineWidth=1.4*unit;ctx.strokeStyle='#ffffffce';
   ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);ctx.lineTo(points[1].x,points[1].y);ctx.stroke();ctx.setLineDash([])
  }
  points.forEach((p,i)=>{
   if(!p||p===sample?.p&&i<2)return;
   ctx.beginPath();ctx.arc(p.x,p.y,(i===2?8:5)*unit,0,Math.PI*2);
   ctx.lineWidth=4*unit;ctx.strokeStyle='#111b';ctx.stroke();ctx.lineWidth=2*unit;ctx.strokeStyle=i===2?'#a7c1ab':'white';ctx.stroke()
  });
  ctx.restore()
 }

 function degrees(){
  const x=rig.az,s=Math.abs(x);
  return (s<18?'正面':s>162?'逆光':(x<0?'左':'右')+(s<65?'前方':s<111?'侧光':'后方'))+' · '+(rig.soft<10?'硬光':rig.soft<28?'半柔光':'柔光')
 }
 function updateRig(){
  controlsUI.forEach((input,i)=>{
   const [k,n,min,max,step,unit]=controls[i];
   input.value=rig[k];input.nextElementSibling.textContent=rig[k].toFixed(step<1?1:0)+unit
  });
  lightSwatches.forEach((input,i)=>{syncSwatch(input,rig.colors[i]);input.title=names[i]+' '+rig.colors[i]});
  legend.classList.toggle('rfLampAlert',!(enabled&2));
  legend.textContent=!enabled?'灯光全关':enabled&2?degrees():litNames()+' · 主光已关';
  rig.skyDome=!activeMap&&!manualColors[1]&&analysis.env.sample?.type==='sky';
  skyStatus();syncRoles()
 }
 function queue(flags=''){
  if(!alive||!ready)return;
  if(flags.includes('t'))needTone=true;
  if(flags.includes('c'))needPaint=true;
  if(flags.includes('s'))needScene=true;
  if(flags.includes('p'))needPhoto=true;
  if(flags.includes('h'))needHist=true;
  if(!raf)raf=requestAnimationFrame(flush)
 }
 function flush(){
  if(raf)cancelAnimationFrame(raf);raf=0;
  if(!alive||!ready)return;
  if(needTone){needTone=needPaint=false;tone()}
  else if(needPaint){needPaint=false;showPaint()}
  if(needPhoto){needPhoto=false;paintPhoto();photo.dataset.rendered='1';unveil()}
  if(needHist){needHist=false;histogram()}
  if(needScene){needScene=false;if(!illustration&&rig)renderer.draw(rig,moving)}
 }
 function fast(){
  moving=true;clearTimeout(qualityTimer);qualityTimer=setTimeout(()=>{moving=false;queue('s')},120)
 }
 // The histogram canvas can change colour without changing its size.
 const histTheme=new MutationObserver(()=>queue('h'));
 histTheme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 function histogram(){
  const [w,h,s]=boxSize(hist),ctx=hist.getContext('2d');
  ctx.clearRect(0,0,w,h);
  const peak=Math.max(1,...srcHist,...dstHist);
  const style=getComputedStyle(hist),ink=key=>style.getPropertyValue('--hist-'+key).trim();
  for(const [bars,col] of [[srcHist,ink('source')],[dstHist,ink('result')]]){
   ctx.beginPath();ctx.moveTo(0,h);
   for(let i=0;i<256;i++){
    const y=h-Math.sqrt(bars[i]/peak)*(h-2*s);
    ctx.lineTo(i*w/256,y);ctx.lineTo((i+1)*w/256,y)
   }
   ctx.lineTo(w,h);ctx.fillStyle=col;ctx.fill()
  }
  const {black,mid,white}=levelsState;
  ctx.fillStyle=ink('clip');ctx.fillRect(0,0,w*black/255,h);ctx.fillRect(w*white/255,0,w,h);
  const points=[black,black+(white-black)*.5**mid,white];
  qa('[data-handle]').forEach((b,i)=>{
   const pct=100*points[i]/255,x=w*points[i]/255;
   b.style.left=pct+'%';b.setAttribute('aria-valuenow',levelsState[levels[i][0]]);
   b.title=levels[i][1]+' '+levelsState[levels[i][0]];
   ctx.fillStyle=ink('guide');ctx.fillRect(x,0,Math.max(1,s),h)
  });
  qa('[data-level]').forEach((input,i)=>{if(document.activeElement!==input)input.value=levelsState[levels[i][0]].toFixed(i===1?2:0)})
 }
 function setLevel(k,v){
  if(!Number.isFinite(v))return;
  const l=levelsState;
  if(k==='black')l.black=Math.round(clamp(v,0,l.white-1));
  if(k==='white')l.white=Math.round(clamp(v,l.black+1,255));
  if(k==='mid')l.mid=+clamp(v,.1,5).toFixed(2);
  fast();queue('t')
 }
 qa('[data-level]').forEach((input,i)=>{
  input.oninput=()=>{if(input.value!=='')setLevel(input.dataset.level,+input.value)};
  input.onblur=()=>{input.value=levelsState[input.dataset.level].toFixed(i===1?2:0)};
  input.onkeydown=ev=>{if(ev.key==='Enter')input.blur()}
 });
 qa('[data-handle]').forEach((b,i)=>{
  const key=b.dataset.handle;
  b.onpointerdown=ev=>{b.setPointerCapture(ev.pointerId);ev.preventDefault()};
  b.onpointermove=ev=>{
   if(!b.hasPointerCapture(ev.pointerId))return;
   const rect=hist.getBoundingClientRect(),v=255*clamp((ev.clientX-rect.left)/rect.width);
   const {black,white}=levelsState;
   setLevel(key,i===1?Math.log2(1/clamp((v-black)/(white-black),.01,.999)):v)
  };
  b.onkeydown=ev=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return;
   ev.preventDefault();ev.stopPropagation();
   setLevel(key,ev.key==='Home'?levels[i][2]:ev.key==='End'?levels[i][3]:levelsState[key]+(ev.key==='ArrowRight'?1:-1)*(i===1?-.01:1)*(ev.shiftKey?10:1))
  }
 });
 q('#rfReset').onclick=()=>{levelsState={black:0,mid:1,white:255};queue('t')};
 q('#rfAuto').onclick=()=>{
  if(!ready)return;
  const black=analysis.at(.01),white=analysis.at(.99);
  if(white-black<4){notify('这个区域的亮度范围太小');return}
  levelsState={black,mid:1,white};queue('t')
 };
 function press(b,on){b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
function syncProbes(){
  if(mode!==4||!paint.bands)return;
  const point=paint.point,raw=point?unboosted(point):knots[selectedStop].rgb;
  paint.probe=paintGray(...raw);
  paint.peers=nearbyPaint(paint.bands,paint.probe,8,5,raw);
  const box=q('#rfPeers');
  box.replaceChildren(...paint.peers.map((rgb,i)=>{
   const b=document.createElement('button'),swatch=document.createElement('i'),code=hex(rgb);
   swatch.style.background=code;b.append(swatch,code);
   b.title=code+' · Y′ '+paintGray(...rgb)+' · 定位并复制，重按取消定位';
   b.setAttribute('aria-label',b.title);
   b.onclick=()=>{
    if(painting>=0){useColor(rgb);return}
    paint.focus=paint.focus===i?-1:i;paint.isolate=true;
    useColor(rgb);syncMask();queue('c')
   };
   return b
  }));
  q('#rfPeerValue').textContent='Y′ '+paint.probe+' ± 8';
  syncMask()
 }
 function syncMask(){
  press(q('#rfIsolate'),paint.isolate);
  q('#rfIsolate').textContent=paint.focus>=0?'取消定位':paint.isolate?'显示全部':'只看同明度';
  q('#rfProbeHint').textContent=(paint.focus>=0?hex(paint.peers[paint.focus]):'点画面取样')+' · Y′ '+paint.probe+' ± 8';
  [...q('#rfPeers').children].forEach((b,i)=>press(b,i===paint.focus))
 }
 function unboosted(p){
  const i=(p.y*W+p.x)*4;
  return [lut[basePx[i]],lut[basePx[i+1]],lut[basePx[i+2]]]
 }
 function samplePeer(p){
  if(region&&(p.x<region.x||p.y<region.y||p.x>=region.x+region.w||p.y>=region.y+region.h)){
   notify('请在框选范围内取色，或先清除选区');return
  }
  if(basePx[(p.y*W+p.x)*4+3]<40){notify('请点选不透明的区域');return}
  paint.locate=null;syncRoles();paint.point=p;paint.focus=-1;paint.isolate=true;
  syncProbes();queue('c');useColor(pixelAt(p))
 }
 function focusStop(i){
  const p=knots[i];
  paint.locate=p?.sample&&paint.locate!==p.sample?p.sample:null;
  showStop(i);queue('p');
  if(mode===4){
   paint.point=null;paint.focus=-1;paint.isolate=true;
   syncProbes();queue('c')
  }
 }
 q('#rfIsolate').onclick=()=>{
  if(!ready)return;
  if(paint.focus>=0)paint.focus=-1;
  else paint.isolate=!paint.isolate;
  syncMask();queue('c')
 };
 q('#rfCopyPeers').onclick=()=>{
  if(ready)copy(['Y′ '+paint.probe+' ± 8',...paint.peers.map(c=>hex(c)+'    RGB '+c.join(' ')+'    Y′ '+paintGray(...c))].join('\n'))
 };
 q('#rfCheck').onclick=()=>{
  paint.check=!paint.check;press(q('#rfCheck'),paint.check);queue('c')
 };
 for(const [key,id] of [['keep','rfKeep'],['gain','rfGain']]){
  const slider=q('#'+id);
  slider.oninput=()=>{
   paint[key]=Number(slider.value);slider.nextElementSibling.textContent=key==='keep'?paint.keep+'%':paint.gain.toFixed(1)+'×';
   queue('c')
  }
 }
 function showPaint(){
  const delta=renderPaint(basePx,out.data,lut,mode,stops,clipping,paint);
  processed.getContext('2d').putImageData(out,0,0);
  if(illustration&&paint.studyView>=3)reader.layer(processed);
  if(mode===3){
   q('#rfGrayLock').textContent=paint.check?'最大灰度差 '+delta:'明度已锁定';
   q('#rfCheck').textContent=paint.check?'返回映射':'黑白校验'
  }
  needPhoto=true
 }

 const narrow=matchMedia('(max-width:920px)');
 // Panel preference belongs to this picture only. It never retags the library.
 let choice=pane,scene,illustration=false;
 let hueChoice=null,hueArmed=false,probe=false,probePair=[],inkShown=!!continuation?.ink;
 const strokes=read('sketch.'+a.id,[]);
 const study=q('.rfStudy'),tabs=q('.rfStudyTabs'),previews=[q('[data-preview="1"]'),q('[data-preview="2"]')];
 for(const b of previews){
  const c=document.createElement('canvas');c.width=376;c.height=254;c.hidden=true;b.append(c)
 }
 const levelPanel=q('.twLevels');
 levelPanel.open=continuation?.levelsOpen??read('ref.levelsOpen',true);
 levelPanel.ontoggle=()=>{if(alive&&read('ref.levelsOpen',true)!==levelPanel.open)store('ref.levelsOpen',levelPanel.open)};
 q('#twInk').hidden=!strokes.length;
 const reader=Study.create({a,q,qa,repaint:queue,show:showStudy,press,threshold:(lo,hi)=>{
  paint.lo=lo;paint.hi=hi;
  if(!ready||!analysis?.design)return;
  const stats=reader.bands(analysis.pixels,lut);if(!stats)return;
  analysis.design.areas=stats.counts;
  drawStudyThumb(previews[0].querySelector('canvas'),1);
  if(paint.studyView===1||paint.studyView===8)queue('c')
 }});
 paint.lo=reader.lo;paint.hi=reader.hi;
 function panelType(){
  illustration=choice!=='light';study.hidden=!illustration;tabs.hidden=false;
  q('.rfPaletteTools').hidden=choice!=='art';
  qa('[data-study]').forEach(b=>press(b,b.dataset.study===choice));
  q('#rfDesign').hidden=choice!=='art';
  q('#lkNotebook').hidden=choice!=='note';q('.rfColors').hidden=choice==='note';
  slot.hidden=illustration;q('#rfAim').hidden=illustration;
  q('#twProbe').hidden=!illustration||choice==='note';
  if(!illustration)paint.studyView=0;
  dockStudy();previewState()
 }
 function switchPanel(next){
  if(!ready||choice===next)return;
  if(next!=='art'&&mode>=3)setMode(0);
  choice=next;hueArmed=false;painting=-1;aiming=selecting=false;paint.locate=null;
  if(next==='light'){paint.studyView=0;probe=false}
  if(next==='note')probe=false;
  panelType();analysis.key=null;toolsState();showMeasurements();queue('t');
  if(!narrow.matches)aside.scrollTop=0;
  else if(aside.getBoundingClientRect().top<bar.getBoundingClientRect().bottom){
   view.scrollTop+=aside.getBoundingClientRect().top-bar.getBoundingClientRect().bottom
  }
 }
 qa('[data-study]').forEach(b=>b.onclick=()=>switchPanel(b.dataset.study));
 const aside=q('.rfAside'),bar=q('.rfPinned'),head=q('.refHead');
 function dockStudy(){
  const parent=narrow.matches?q('.rfGrid'):aside;
  if(bar.parentElement!==parent)parent.prepend(bar)
 }
 function previewState(){
  const v=paint.studyView||0,gray=(v===1||v===8||!v&&(mode===1||mode===2)),raw=!v&&mode===0;
  previews.forEach((b,i)=>press(b,v===i+1));reader.display(v);
  qa('[data-mode]').forEach(b=>press(b,!v&&mode===+b.dataset.mode));
  const parent=q('[data-mode="1"]');
  if(gray)press(parent,true);
  press(q('#twMono'),!v&&mode===1);
  q('#twBands').hidden=!gray;
  q('.twHeading').hidden=raw;
  q('#twThree').hidden=!raw&&v!==1;
  q('#twHue').hidden=v!==2;
  q('#twTitle').textContent=gray||raw?'明度':v===2?'色相高亮':v?reader.name:modes[mode];
  q('#twScope').textContent=(region?(v===1||v===2||!v?'选区统计':'选区'):'全图')+(v===8?' · 四档':'')+([6,7].includes(v)?' · '+q('#lkStatus').textContent:'');
  q('#twLegend').textContent=raw?'':v===1?'在「阈值」中调整分界，点色块复制颜色。':v?'':[
   '','连续灰度 · 按 B 返回原图。','按明度等分为五档，分界固定。','用明度渐变重新配色，可保留部分原色。','点图查看相近明度中的颜色。增强仅用于观察。'][mode];
  q('#twLegend').hidden=!q('#twLegend').textContent;
  const extra=q('#twMore button.active');
  q('#twMore summary').classList.toggle('active',!!extra);
  q('#twMore summary span').textContent=extra?.firstChild.textContent||'更多';
  q('#rfPreviewExit').hidden=mode<3;
  q('#rfPreviewExit span').textContent=mode>=3?modes[mode]+' · 退出预览':'';
  q('#twMore').open=false;
  press(q('#twInk'),inkShown);q('#twInk').textContent=inkShown?'隐藏标记':'显示标记';
  if(v!==2&&hueArmed){hueArmed=false;toolsState()}
 }
 function showStudy(which){
  if(!ready)return;
  if(choice!=='art')switchPanel('art');
  const next=paint.studyView===which?0:which;
  if(ready&&canMove()&&mode===0&&photo.width&&photo.height){
   const c=document.createElement('canvas');c.width=photo.width;c.height=photo.height;
   c.getContext('2d').drawImage(photo,0,0);holdFrame(c)
  }
  setMode(0);paint.studyView=next;paint.locate=null;syncRoles();previewState();queue('t');
  if(next===2&&!hueChoice&&!analysis.design?.accent){hueArmed=true;probe=selecting=false;showMeasurements();toolsState()}
 }
 previews.forEach((b,i)=>b.onclick=()=>showStudy(i+1));
 q('#twMono').onclick=()=>setMode(1);
 const more=q('#twMore');
 q('#rfPreviewExit').onclick=()=>setMode(0);
 let tabNavigation=false;
 const outside=ev=>{tabNavigation=false;if(!more.contains(ev.target))more.open=false};
 view.addEventListener('pointerdown',outside);
 q('#twInk').onclick=()=>{inkShown=!inkShown;previewState();queue('p')};
 q('#twPal').onclick=()=>{
  if(!ready)return;
  pop(panelHead('保存画面配色','Palette')+`<div class="pbody twSave">
   <div>${paletteHex.map(c=>`<i style="background:${c}"></i>`).join('')}</div>
   <button data-savepal="new">${ic('Palette')}打开悬浮副本</button>
   <button data-savepal="add">${ic('Plus')}追加到当前色板</button>
   <button data-savepal="board">${ic('Layers')}新色板加入参考板</button></div>`);
  $('.twSave',panel).onclick=ev=>{
   const op=ev.target.closest('button')?.dataset.savepal;if(!op)return;
   panel.close();
   if(op==='board')Boards.addPalette({index:0,colors:paletteHex});else FloatTY.receiveColors(paletteHex,op==='add')
  }
 };
 q('#twCapture').onclick=()=>{if(!ready)return;flush();Boards.snapshot(oriented(processed),'画面快照',a)};
 function copyRig(){
  if(!rig||loadingId!=null){notify('请等待环境光载入');return}
  const {hdr,...data}=rig;return structuredClone({...data,hdrId:hdr?.id??null})
 }
 q('#twFloatLamp').onclick=()=>{const data=copyRig();if(!data)return;if(panel.open)panel.close();FloatTY.receiveLight(data)};
 q('#twBoardLamp').onclick=()=>{const data=copyRig();if(data)Boards.addLamp(data)};
 function drawStudyThumb(canvas,which){
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d',{willReadFrequently:true}),box=region||{x:0,y:0,w:W,h:H};
  const side=turn%180!==0,scale=Math.min(w/(side?box.h:box.w),h/(side?box.w:box.h));
  ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.rotate(turn*Math.PI/180);
  ctx.imageSmoothingQuality='high';ctx.drawImage(source,box.x,box.y,box.w,box.h,-box.w*scale/2,-box.h*scale/2,box.w*scale,box.h*scale);ctx.restore();
  const im=ctx.getImageData(0,0,w,h),p=im.data;
  renderPaint(p,p,lut,0,null,false,{studyView:which,lo:paint.lo,hi:paint.hi,accent:analysis.design.accent});
  ctx.putImageData(im,0,0)
 }
 function highlight(){
  const d=analysis.design;
  if(!('candidate' in d))d.candidate=d.accent;
  const ref=hueChoice||d.candidate;
  if(ref){
   const range=+q('#twRange').value,sat=+q('#twSat').value;
   const accent={...ref,range,sat},pixels=analysis.pixels;
   let count=0;
   for(const [,c]of pixels)if(studyAccent(lut[c[0]],lut[c[1]],lut[c[2]],accent))count++;
   accent.area=count/Math.max(1,pixels.length);
   d.accent=paint.accent=accent;
   syncSwatch(q('#twHueColor'),hex(ref.rgb));
   q('#twHueLegend').textContent=(hueChoice?'自选 ':'候选 ')+hex(ref.rgb)+' · 占'+(region?'选区 ':'画面 ')+studyPct(accent.area);
   q('.twColor').style.background=hex(ref.rgb)
  }else{
   paint.accent=d.accent=null;
   q('#twHueLegend').textContent='没有明显的候选色，点图选色或手动指定。';
   q('.twColor').style.background=''
  }
  q('#twRange').nextElementSibling.textContent='±'+q('#twRange').value+'°';
  q('#twSat').nextElementSibling.textContent=q('#twSat').value+'%';
  q('#twAutoHue').disabled=!hueChoice&&+q('#twRange').value===22&&+q('#twSat').value===0;
  drawStudyThumb(previews[1].querySelector('canvas'),2)
 }
 function hueFrom(rgb){
  const hi=Math.max(...rgb),ch=hi-Math.min(...rgb);
  if(ch<3){notify('该位置接近灰色，请选择有色相的位置');return}
  hueChoice={rgb,hue:studyHue(...rgb,hi,ch),minChroma:1};
  hueArmed=false;toolsState();highlight();queue('c')
 }
 q('#twAimColor').onclick=()=>{hueArmed=!hueArmed;selecting=probe=false;showMeasurements();toolsState();queue('p')};
 // Some WebKit ports expose colour fields as text. Show the swatch at
 // rest, allow a full HEX edit on focus, and never apply incomplete values.
 function syncSwatch(input,hexValue){
  input.value=hexValue;
  if(input.type==='color')return;
  input.style.setProperty('--swatch',hexValue);
  if(input.classList.contains('tyHexSwatch'))return;
  input.classList.add('tyHexSwatch');input.maxLength=7;input.spellcheck=false;
  input.addEventListener('focus',()=>input.select());
  input.addEventListener('blur',()=>{input.value=input.style.getPropertyValue('--swatch')});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}})
 }
 q('#twHueColor').oninput=ev=>{if(/^#[0-9a-f]{6}$/i.test(ev.target.value))hueFrom(fromHex(ev.target.value))};
 q('#twAutoHue').onclick=()=>{hueChoice=null;hueArmed=!analysis.design.candidate;q('#twRange').value=22;q('#twSat').value=0;highlight();toolsState();queue('c')};
 for(const id of ['#twRange','#twSat'])q(id).oninput=()=>{highlight();queue('c')};
 function designPanel(){
  analysis.design.areas=reader.update(basePx,W,H,region,lut,analysis.pixels).counts;
  drawStudyThumb(previews[0].querySelector('canvas'),1);
  highlight();previewState()
 }
 function designReport(){
  const {areas,accent}=analysis.design;
  return [a.title+' · 色彩与构图',region?'选区 '+[region.x,region.y,region.w,region.h].join(', '):'整图采样',
   reader.rangeText(), '暗部 '+studyPct(areas[0])+'    中间调 '+studyPct(areas[1])+'    亮部 '+studyPct(areas[2]),reader.report(),
   accent?'色相参考  '+studyColorName(accent.hue)+' '+hex(accent.rgb)+'    同色系约 '+studyPct(accent.area):'未选定色相',
   '画面配色  '+paletteHex.join('  '),stopText()].join('\n')
 }


 function dockColors(){
  dockStudy();
  const area=q('#rfPigmentBox'),mapper=q('#rfMapBar');
  if(narrow.matches)q('.rfPhotoBar').after(area,mapper);
  else{q('.twEffects').after(area);q('.rfValues').after(mapper)}
 }
 dockColors();narrow.addEventListener('change',dockColors);
 function setMode(i){
  if(ready&&(paint.studyView||mode!==i))clearSample();
  paint.studyView=0;previewState();
  if(ready&&mode!==i&&canMove()){
   const c=document.createElement('canvas');c.width=photo.width;c.height=photo.height;
   c.getContext('2d').drawImage(photo,0,0);holdFrame(c)
  }
  if(i!==mode){paint.check=false;marker.hidden=true;paint.locate=null;syncRoles();}
  press(q('#rfCheck'),paint.check);
  q('#rfMapBar').hidden=i!==3;q('#rfPigmentBox').hidden=i!==4;
  if(i!==4)paint.focus=-1;
  if(ready&&i>=3&&!narrow.matches){
   const tools=q('.rfPaletteTools').getBoundingClientRect(),top=bar.getBoundingClientRect().bottom;
   if(tools.top<top||tools.bottom>aside.getBoundingClientRect().bottom)aside.scrollTop+=tools.top-top
  }
  mode=i;previewState();queue('t')
 }
 qa('[data-mode]').forEach(b=>b.onclick=()=>{
  const i=+b.dataset.mode;if(i===1&&choice!=='art')switchPanel('art');
  if(choice==='note')switchPanel('art');
  setMode(i>=3&&mode===i?0:i)
 });
 setMode(choice!=='art'&&mode>=3?0:mode);
 const div=q('#rfDivider');
 q('#rfSplit').onclick=()=>{split=!split;press(q('#rfSplit'),split);div.hidden=!split;queue('p')};
 q('#rfShowClip').onclick=()=>{clipping=!clipping;press(q('#rfShowClip'),clipping);q('.rfClip').hidden=!clipping;queue('t')};
 function divide(x){ratio=clamp(x,.015,.985);queue('p')}
 div.onpointerdown=ev=>{div.setPointerCapture(ev.pointerId)};
 div.onpointermove=ev=>{if(div.hasPointerCapture(ev.pointerId)){const r=photo.getBoundingClientRect();divide((ev.clientX-r.left)/r.width)}};
 div.onkeydown=ev=>{if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();ev.stopPropagation();divide(ratio+(ev.key==='ArrowLeft'?-.02:.02))}};
 function paintPhoto(){
  const [w,h]=boxSize(photo),ctx=photo.getContext('2d',{willReadFrequently:true}),s=w/photo.clientWidth;
  const sideways=turn%180!==0,scale=Math.min(w/(sideways?H:W),h/(sideways?W:H))*z;
  tx=clamp(tx,-Math.max(0,((sideways?H:W)*scale-w)/2/s),Math.max(0,((sideways?H:W)*scale-w)/2/s));
  ty=clamp(ty,-Math.max(0,((sideways?W:H)*scale-h)/2/s),Math.max(0,((sideways?W:H)*scale-h)/2/s));
  const cx=w/2+tx*s,cy=h/2+ty*s,theta=turn*Math.PI/180;
  layout={cx,cy,scale,theta,s};
  ctx.clearRect(0,0,w,h);ctx.imageSmoothingQuality='high';
  function layer(src){
   ctx.save();ctx.translate(cx,cy);ctx.rotate(theta);ctx.scale(scale,scale);ctx.drawImage(src,-W/2,-H/2);ctx.restore()
  }
  layer(actual?source:processed);
  if(split&&!actual){
   ctx.save();ctx.beginPath();ctx.rect(0,0,w*ratio,h);ctx.clip();layer(source);ctx.restore();
   div.style.left=ratio*100+'%';div.setAttribute('aria-valuenow',Math.round(ratio*100));
   ctx.font='500 '+12*s+'px "Microsoft YaHei",sans-serif';
   for(const [x,str] of [[12,'原图'],[w/s-85,paint.studyView?reader.name:modes[mode]]]){
    ctx.fillStyle='#0a0a0ead';ctx.fillRect(x*s,12*s,70*s,24*s);ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText(str,(x+35)*s,29*s)
   }
  }
  if(gesture?.kind==='aim'){
   const p=gesture.p;ctx.save();ctx.translate(cx,cy);ctx.rotate(theta);ctx.scale(s,s);
   ctx.translate((p.x-W/2)*scale/s,(p.y-H/2)*scale/s);
   ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.lineWidth=5;ctx.strokeStyle='#121216c9';ctx.stroke();
   ctx.lineWidth=3;ctx.strokeStyle=rig.colors[0];ctx.stroke();ctx.restore()
  }
  markEvidence(ctx,cx,cy,theta,scale,s);
  if(mode===4&&paint.point&&paint.isolate&&!actual&&!paint.locate){
   const p=paint.point;
   ctx.save();ctx.translate(cx,cy);ctx.rotate(theta);
   ctx.beginPath();ctx.arc((p.x+.5-W/2)*scale,(p.y+.5-H/2)*scale,7*s,0,2*Math.PI);
   ctx.lineWidth=3*s;ctx.strokeStyle='#131416af';ctx.stroke();ctx.lineWidth=1.5*s;ctx.strokeStyle='white';ctx.stroke();ctx.restore()
  }
  const box=gesture?.kind==='region'?gesture.box:region;
  if(box){
   ctx.save();ctx.translate(cx,cy);ctx.rotate(theta);ctx.scale(scale,scale);ctx.translate(-W/2,-H/2);
   ctx.lineWidth=1.5*s/scale;ctx.strokeStyle='#97b69c';ctx.strokeRect(box.x,box.y,box.w,box.h);
   ctx.setLineDash([4*s/scale,5*s/scale]);ctx.strokeStyle='#fff';ctx.strokeRect(box.x,box.y,box.w,box.h);ctx.restore()
  }
  if(!actual&&illustration&&reader.active)reader.draw(ctx,layout,split?w*ratio:0);
  if(!actual&&inkShown){
   ctx.save();ctx.translate(cx,cy);ctx.rotate(theta);ctx.scale(scale*W/image.naturalWidth,scale*H/image.naturalHeight);
   ctx.translate(-image.naturalWidth/2,-image.naturalHeight/2);
   for(const line of strokes)TY.markLine(ctx,line);ctx.restore()
  }
  if(!actual&&probe)drawProbes(ctx,layout);
  q('#rfFit').textContent=tyRelativeZoom(z);
 }
 function point(ev,force=false){
  if(!layout)return null;
  const box=photo.getBoundingClientRect(),{theta,s,scale,cx,cy}=layout;
  const X=((ev.clientX-box.left)*s-cx)/scale,Y=((ev.clientY-box.top)*s-cy)/scale;
  const x=Math.floor(W/2+X*Math.cos(theta)+Y*Math.sin(theta)),y=Math.floor(H/2-X*Math.sin(theta)+Y*Math.cos(theta));
  if(!force&&(x<0||x>=W||y<0||y>=H))return null;
  return {x:clamp(x,0,W-1),y:clamp(y,0,H-1),original:actual||(split&&(ev.clientX-box.left)<box.width*ratio)}
 }
 const probeBox=q('#twReadout');
 let sampleLocked=false;
 function localValue(p){
  let n=0,y=0,s=0,rgb=[0,0,0];
  for(let v=Math.max(0,p.y-6);v<=Math.min(H-1,p.y+6);v++)for(let u=Math.max(0,p.x-6);u<=Math.min(W-1,p.x+6);u++){
   const i=4*(v*W+u);if(basePx[i+3]<40)continue;
   const r=basePx[i],g=basePx[i+1],b=basePx[i+2],m=Math.max(r,g,b);
   rgb[0]+=r;rgb[1]+=g;rgb[2]+=b;n++;y+=paintGray(r,g,b);s+=100*(m-Math.min(r,g,b))/Math.max(1,m)
  }
  if(!n)return null;
  rgb=rgb.map(v=>Math.round(v/n));
  return {hex:hex(rgb),rgb:rgb.join(' '),y:Math.round(y/n),sat:Math.round(s/n)}
 }
 function hits(){
  if(!probe||probePair.length!==2)return null;
  const vals=probePair.map(localValue);return vals.every(Boolean)?vals:null
 }
 function showMeasurements(){
  probeBox.hidden=!probe;
  press(q('#twProbe'),probe);
  if(!probe)return;
  const vals=hits();
  if(!vals){
   probeBox.innerHTML=`<small>${probePair.length?'取样区域透明，请重新拖动':'拖动取两点，可移动端点或整条线 · 原图 13 × 13 像素均值'}</small><button data-probe="off">退出比较</button>`;return
  }
  const [a,b]=vals;
  probeBox.innerHTML=vals.map((v,i)=>`<button class="twValue" data-probe="${i}" title="复制 ${v.hex} · RGB ${v.rgb}">
   <i style="background:${v.hex}"></i><span>${'AB'[i]}　${v.hex}<small>Y′ ${v.y}　S ${v.sat}%</small></span></button>`).join('')+
   `<span class="twDelta" title="原图 13 × 13 像素均值 · Y′ 0–255">明度差 ${Math.abs(a.y-b.y)}<small>饱和度差 ${Math.abs(a.sat-b.sat)} 个百分点</small></span>
    <div><button data-probe="colors">＋ 色板</button><button data-probe="board">＋ 参考板</button><button data-probe="off" aria-label="退出比较">${ic('X',15)}</button></div>`
 }
 // Hit testing uses screen distances, while a move keeps both samples on integer image pixels.
 function probeTarget(p){
  if(probePair.length!==2)return -1;
  const [a,b]=probePair,unit=layout.s/layout.scale;
  const da=Math.hypot(p.x-a.x,p.y-a.y),db=Math.hypot(p.x-b.x,p.y-b.y);
  if(Math.min(da,db)<=12*unit)return da<db?0:1;
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1));
  return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)<=7*unit?2:-1
 }
 function moveProbe(g,p){
  if(g.idx===2){
   const [a,b]=g.prev,dx=clamp(p.x-g.p.x,-Math.min(a.x,b.x),W-1-Math.max(a.x,b.x));
   const dy=clamp(p.y-g.p.y,-Math.min(a.y,b.y),H-1-Math.max(a.y,b.y));
   probePair=g.prev.map(t=>({...t,x:t.x+dx,y:t.y+dy}))
  }else probePair[g.idx]=p;
  showMeasurements();queue('p')
 }
 function toggleProbe(){
  probe=!probe;selecting=hueArmed=aiming=false;painting=-1;toolsState();showMeasurements();queue('p')
 }
 q('#twProbe').onclick=toggleProbe;
 probeBox.onclick=ev=>{
  const k=ev.target.closest('button')?.dataset.probe;if(!k)return;
  if(k==='off')return toggleProbe();
  const values=hits();if(!values)return;
  if(k==='colors')FloatTY.receiveColors(values.map(t=>t.hex),true);
  else if(k==='board')Boards.snapshot(probeCard(values),'局部比较',a);
  else copy(values[+k].hex)
 };
 function drawProbes(ctx,{cx,cy,scale,theta,s}){
  if(probePair.length!==2)return;
  const ps=probePair.map(p=>{
   const x=(p.x+.5-W/2)*scale,y=(p.y+.5-H/2)*scale;
   return [cx+x*Math.cos(theta)-y*Math.sin(theta),cy+y*Math.cos(theta)+x*Math.sin(theta)]
  });
  ctx.save();ctx.lineWidth=1.5*s;ctx.shadowColor='#000';ctx.shadowBlur=4*s;
  ctx.strokeStyle='#fff';ctx.beginPath();ctx.moveTo(...ps[0]);ctx.lineTo(...ps[1]);ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.round(12*s)+'px Segoe UI';
  ps.forEach(([x,y],i)=>{
   ctx.beginPath();ctx.arc(x,y,7*s,0,Math.PI*2);ctx.stroke();
   const left=clamp(x,11*s,ctx.canvas.width-11*s),top=clamp(y+(i?22:-22)*s,11*s,ctx.canvas.height-11*s);
   ctx.fillStyle='#172a20';ctx.beginPath();ctx.arc(left,top,10*s,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff';ctx.fillText('AB'[i],left,top)
  });
  ctx.restore()
 }
 function probeCard(vals){
  const img=oriented(source),c=document.createElement('canvas'),g=c.getContext('2d');
  const w=c.width=Math.max(780,img.width),h=Math.round(img.height*w/img.width),scale=w/img.width,s=w/780;
  c.height=h+Math.ceil(112*s);g.drawImage(img,0,0,w,h);
  drawProbes(g,{cx:w/2,cy:h/2,theta:turn*Math.PI/180,scale,s});
  g.translate(0,h);g.scale(s,s);g.fillStyle='#202822';g.fillRect(0,0,780,114);
  g.font='16px Microsoft YaHei';g.fillStyle='#eaf3ec';g.fillText(a.title+' · 原图局部比较',16,26,410);
  g.fillText('明度差 '+Math.abs(vals[0].y-vals[1].y)+'　饱和度差 '+Math.abs(vals[0].sat-vals[1].sat)+' 个百分点',450,26,315);
  vals.forEach((v,i)=>{const x=i*380+16;g.fillStyle=v.hex;g.fillRect(x,45,48,48);g.fillStyle='#eaf3ec';
   g.fillText('AB'[i]+'   '+v.hex+'    Y′ '+v.y+'    S '+v.sat+'%',x+62,64);
   g.fillStyle='#b4c8bb';g.fillText('RGB '+v.rgb+'   ('+probePair[i].x+', '+probePair[i].y+')',x+62,89)
  });return c
 }
 function clearSample(){sampleLocked=false;marker.hidden=true}
 function pixelAt(p){
  const i=(p.y*W+p.x)*4;
  return Array.from(basePx.subarray(i,i+3))
 }
 function sampleColor(c,pos=lum(c)){
  marker.hidden=false;marker.style.left=(clamp(pos/255)*100)+'%'
 }
 function useColor(c){
  sampleLocked=true;sampleColor(c);
  if(painting>=0){
   const i=painting;if(i===1)clearSky();manualColors[i]=hex(c);if(i===1)matchMaps();rig.colors[i]=hex(c);painting=-1;updateRig();queue('s');toolsState();
   notify(names[i]+'已取色 '+hex(c))
  }else copy(hex(c))
 }
 function toolsState(){
  lightBtns.forEach((b,i)=>press(b,i===painting));press(q('#rfRegion'),selecting||!!region);
  q('#rfRegion').lastChild.textContent=region?'清除选区':selecting?'取消框选':'框选';
  press(q('#rfAim'),aiming);
  press(q('#twAimColor'),hueArmed);
  const msg=hueArmed?'点图指定高亮颜色 · 再按选色取消':aiming?'在图中点选或拖到主光源，松开确定':selecting?'拖框选取人物或局部，重新分析光色':painting>=0?'点击图片或渐变，为'+names[painting]+'取色 · 再点灯名取消':'';
  prompt.textContent=msg;prompt.hidden=!msg;photo.style.cursor=aiming||selecting||painting>=0?'crosshair':z>1?'grab':'crosshair'
 }
 function reanalyze(){
  paint.point=null;paint.focus=-1;paint.isolate=false;
  painting=-1;selecting=false;aiming=false;analyze();toolsState();queue('t')
 }
 q('#rfRegion').onclick=()=>{
  if(!ready)return;
  hueArmed=probe=false;showMeasurements();queue('p');if(region){region=null;reanalyze();return}
  aiming=false;selecting=!selecting;painting=-1;toolsState()
 };
 q('#rfAim').onclick=()=>{
  if(!ready)return;
  aiming=!aiming;selecting=false;painting=-1;toolsState()
 };
 // A screen-space direction is an artistic suggestion, not a measurement of depth.
 function aimAt(p){
  const u=(p.x+.5)/W-.5,v=(p.y+.5)/H-.5,ang=turn*Math.PI/180;
  const az=Math.round(218*(u*Math.cos(ang)-v*Math.sin(ang)));
  const el=Math.round(clamp(38-96*(u*Math.sin(ang)+v*Math.cos(ang)),3,88));
  // Keep coloured bloom around a blown light core and disregard unlit neighbours.
  const r=Math.max(2,Math.round(Math.min(W,H)*.025)),s=Math.max(1,Math.floor(r/10));
  let weight=0,avg=[0,0,0];
  for(let y=Math.max(0,p.y-r);y<Math.min(H,p.y+r+1);y+=s)for(let x=Math.max(0,p.x-r);x<Math.min(W,p.x+r+1);x+=s){
   const i=(y*W+x)*4,d=((x-p.x)**2+(y-p.y)**2)/(r*r);
   if(d>1||basePx[i+3]<40)continue;
   const c=[lut[basePx[i]],lut[basePx[i+1]],lut[basePx[i+2]]];
   const k=(1-d)*(.02+(lum(c)/255)**2)*(.08+((Math.max(...c)-Math.min(...c))/90)**2);
   for(let j=0;j<3;j++)avg[j]+=c[j]*k;
   weight+=k
  }
  if(weight>0&&Math.max(...avg)>0){
   const peak=Math.max(...avg);avg=avg.map(n=>Math.round(255*n/peak));
   manualColors[0]=rig.colors[0]=hex(avg);sampleLocked=true;sampleColor(avg)
  }
  changeLight({az,el});queue('p')
 }
 photo.onpointerdown=ev=>{
  const p=point(ev);if(!p||ev.button!==0||gesture||!ready||(!illustration&&!rig))return;
  if(hueArmed){hueFrom(unboosted(p));return}
  if(probe&&!selecting&&!aiming&&painting<0){
   const prev=probePair.slice(),id=probeTarget(p);
   if(id<0)probePair=[p,p];
   gesture={kind:'measure',id:ev.pointerId,idx:id<0?1:id,prev,p};
   photo.setPointerCapture(ev.pointerId);queue('p');return
  }
  gesture={kind:aiming?'aim':selecting?'region':painting>=0?'pick':'pan',p,x:ev.clientX,y:ev.clientY,tx,ty,moved:false,id:ev.pointerId};
  photo.setPointerCapture(ev.pointerId);if(aiming)aimAt(p)
 };
 photo.onpointermove=ev=>{
  const p=point(ev,!!gesture);if(!p)return;
  if(!gesture){
   if(probe){const t=probeTarget(p);photo.style.cursor=t===2?'move':t>=0?'grab':'crosshair'}
   if(!sampleLocked&&!probe)sampleColor(pixelAt(p));return
  }
  const g=gesture,dx=ev.clientX-g.x,dy=ev.clientY-g.y;
  if(g.id!==ev.pointerId)return;
  if(Math.hypot(dx,dy)>3)g.moved=true;
  if(g.kind==='measure'){moveProbe(g,p);return}
  if(g.kind==='aim'){g.p=p;aimAt(p);return}
  if(g.kind==='region'){g.box={x:Math.min(g.p.x,p.x),y:Math.min(g.p.y,p.y),w:Math.abs(p.x-g.p.x)+1,h:Math.abs(p.y-g.p.y)+1};queue('p')}
  else if(g.kind==='pan'&&g.moved){tx=g.tx+dx;ty=g.ty+dy;queue('p')}
  else if(!sampleLocked||g.kind==='pick')sampleColor(pixelAt(p))
 };
 photo.onpointerup=ev=>{
  if(!gesture||gesture.id!==ev.pointerId)return;
  const g=gesture;gesture=null;
  if(g.kind==='measure'){moveProbe(g,point(ev,true));return}
  if(g.kind==='aim'){aimAt(point(ev,true));aiming=false;toolsState();return}
  if(g.kind==='region'){
   if(g.box?.w>=6&&g.box.h>=6){region=g.box;reanalyze()}else notify('请拖出一个更大的选区');
   queue('p')
  }else if(!g.moved||g.kind==='pick'){
   const p=point(ev,true);
   if(mode===4&&g.kind!=='pick'&&!p.original)samplePeer(p);
   else useColor(pixelAt(p))
  }
 };
 photo.onlostpointercapture=()=>{if(gesture?.kind==='measure'){probePair=gesture.prev;showMeasurements()}gesture=null;queue('p')};
 const zoom=n=>{z=clamp(z*n,.5,6);toolsState();queue('p')};
 q('#rfIn').onclick=()=>zoom(1.25);q('#rfOut').onclick=()=>zoom(.8);
 photo.onwheel=ev=>{ev.preventDefault();zoom(ev.deltaY>0?.9:1.11)};
 q('#rfFit').onclick=()=>{z=1;tx=ty=0;toolsState();queue('p')};
 q('#rfTurn').onclick=()=>{if(!ready)return;turn=(turn+90)%360;tx=ty=0;z=1;reanalyze()};
 q('#rfSaveTurn').onclick=async()=>{try{await editData({id:a.id,turn});a.turn=turn;render();notify('已保存预览方向')}catch(err){notify(err.message)}};
 q('#rfCopyPal').onclick=()=>{if(ready)copy(paletteHex.join('  '))};
 let selectedStop=2;
 const stopTray=q('.rfStops');
 function showStop(i,focus=false){
  if(!knots.length)return;
  selectedStop=clamp(i,0,knots.length-1);const p=knots[selectedStop];
  [...stopTray.children].forEach((b,k)=>{b.setAttribute('aria-pressed',String(k===selectedStop));b.tabIndex=k===selectedStop?0:-1});
  [...q('#rfPal').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===p.main)));
  syncRoles();
  if(focus)stopTray.children[selectedStop].focus({preventScroll:true});
  q('#rfLoc').textContent=(p.main<0?'● ':'')+p.pct+'%';q('#rfLoc').title=colorNames[p.type];
  q('#rfHex').textContent=p.hex;q('#rfHex').style.setProperty('--shade',p.hex);
  q('#rfChannels').textContent='RGB '+p.rgb.join(' ');
 }
 function syncRoles(){
  for(const b of q('#rfRoles').children)press(b,analysis.samples[+b.dataset.index]?.sample===paint.locate)
 }
 function refreshStops(){
  const roles=q('#rfRoles');
  roles.replaceChildren();paint.locate=null;
  analysis.samples.forEach(({sample,type,rgb},i)=>{
   const b=document.createElement('button'),value=hex(rgb);
   const label=colorNames[type];
   b.dataset.index=i;b.textContent=label;b.style.setProperty('--tone',value);
   b.title=label+' '+value+' · 局部取样，点按定位并复制，再点取消';
   b.onclick=()=>{
    if(paint.check){paint.check=false;press(q('#rfCheck'),false);queue('c')}
    const show=paint.locate!==sample;
    paint.locate=show?sample:null;syncRoles();queue('p');
    if(show||painting>=0)useColor(rgb)
   };
   roles.append(b)
  });
  roles.hidden=!roles.children.length;
  const extra=knots.length-swatches.length;
  q('#rfExtras').hidden=!extra;q('#rfExtras').textContent='+'+extra+' 过渡色';
  if(stopTray.children.length!==knots.length)stopTray.replaceChildren();
  if(!stopTray.children.length)knots.forEach((p,i)=>{
   const b=document.createElement('button');b.type='button';b.style.left=p.pct+'%';
   b.onclick=()=>{focusStop(i);if(painting>=0)useColor(knots[i].rgb)};
   b.onkeydown=ev=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return;
    ev.preventDefault();ev.stopPropagation();
    showStop(ev.key==='Home'?0:ev.key==='End'?knots.length-1:i+(ev.key==='ArrowLeft'?-1:1),true);
    if(mode===4)focusStop(selectedStop)
   };
   stopTray.append(b)
  });
  knots.forEach((p,i)=>{
   const b=stopTray.children[i];b.style.left=p.pct+'%';b.style.setProperty('--shade',p.hex);b.classList.toggle("rfExtra",p.main<0);b.title=colorNames[p.type]+" "+p.pct+'%   '+p.hex+'   RGB '+p.rgb.join(', ');
   b.setAttribute('aria-label','色标 '+b.title)
  });
  showStop(selectedStop)
 }
 const stopText=()=>[
  a.title+' · 明度渐变   sRGB  /  8 bit',
  '输入色阶  '+[levelsState.black,levelsState.mid.toFixed(2),levelsState.white].join(' / '),
   '中点 50%   不透明度 100%   平滑度 0%   RGB 通道分段直线插值',
  '按 Y′ 定位色标。网页延展至黑白并逐像素锁定灰度。GRD 仅含主色和过渡色标。',
  '位置\tHEX\tR\tG\tB\t类型',...knots.map(p=>[p.pct+'%',p.hex,...p.rgb,colorNames[p.type]].join('\t'))
 ].join('\n');
 function saveStops(type){
  if(type==='grd'&&knots.length<2){notify('当前仅有一个色标，请扩大选区或调整色阶');return}
  const csv=['位置百分比,HEX,R,G,B,中点百分比,不透明度百分比,平滑度百分比,黑场,中间调,白场,类型',
   ...knots.map(p=>[p.pct,p.hex,...p.rgb,50,100,0,levelsState.black,levelsState.mid.toFixed(2),levelsState.white,colorNames[p.type]].join(','))].join('\r\n');
  const blob=type==='grd'?new Blob([makeGradientPreset('TY · '+a.title,knots)],{type:'application/octet-stream'}):new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob);startDownload(url,a.title+'-明度渐变.'+type);setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 q('#rfCopyStops').onclick=()=>{if(ready){flush();copy(stopText())}};
 q('#rfHex').onclick=()=>{if(ready)copy(knots[selectedStop].hex)};
 q('#rfChannels').onclick=()=>{if(ready)copy(knots[selectedStop].rgb.join(', '))};
 q('#rfStopList').onclick=()=>{
  if(!ready)return;flush();
  pop(panelHead('渐变参数','SlidersHorizontal')+`<div class="rfStopBody">
   <div class="rfStopTop"><strong>${e(a.title)}</strong><span>sRGB · ${swatches.length} 主色${knots.length>swatches.length?" + "+(knots.length-swatches.length)+" 过渡色":""}</span></div>
   <div class="rfLongRamp" style="background:linear-gradient(90deg,#000,${knots.map(p=>p.hex+' '+p.pct+'%').join(',')},#fff)"></div>
   <div class="rfStopHead"><span>位置</span><span>HEX</span><span>RGB</span></div>
   <div class="rfStopRows">${knots.map((p,i)=>`<div class="rfStopRow ${i===selectedStop?'now':''}"><b>${p.pct}%</b><button data-sample="${i}" title="复制 HEX"><i style="background:${p.hex}" class="${p.main<0?'rfDot':''}"></i>${p.hex}${p.main<0?" · "+colorNames[p.type]:""}</button><button data-triple="${i}" title="复制 RGB">${p.rgb.join(', ')}</button></div>`).join('')}</div>
   <p>中点 50%　不透明度 100%　平滑度 0%<br>输入色阶　${levelsState.black} / ${levelsState.mid.toFixed(2)} / ${levelsState.white}</p>
   <p>方块对应画面配色，圆点是自动补充的过渡色，最多 3 个。色标按 Y′ / 255 定位。网页在两端延伸至黑白，并锁定每个像素的灰度。GRD 只存色标，不含明度锁定和原色混合。PS 里可尝试「颜色」混合模式。要保留网页效果，导出当前画面 PNG。</p>
   <div class="rfStopFoot"><button class="btn" id="rfStopCopy">${ic('Copy',15)}复制全部</button><button class="btn" id="rfStopCsv">导出 CSV</button><button class="btn primary" id="rfStopGrd">${ic('Download',15)}下载 GRD</button></div>
  </div>`,'stopPanel');
  $('#rfStopCopy',panel).onclick=()=>copy(stopText());
  $('#rfStopCsv',panel).onclick=()=>saveStops('csv');$('#rfStopGrd',panel).onclick=()=>saveStops('grd');
  $$('[data-sample]',panel).forEach(b=>b.onclick=()=>copy(knots[+b.dataset.sample].hex));
  $$('[data-triple]',panel).forEach(b=>b.onclick=()=>copy(knots[+b.dataset.triple].rgb.join(', ')))
 };
 let rampIndex=127;
 function atRamp(ev,apply=false){
  if(!ready)return;
  const r=ramp.getBoundingClientRect();rampIndex=Math.round(255*clamp((ev.clientX-r.left)/r.width));
  if(apply)useColor(stops[rampIndex]);sampleColor(stops[rampIndex],rampIndex)
 }
 ramp.onpointermove=ev=>atRamp(ev);ramp.onclick=ev=>atRamp(ev,true);
 ramp.onkeydown=ev=>{
  if(!ready)return;
  if(ev.key==='Enter')useColor(stops[rampIndex]);
  if(['ArrowRight','ArrowLeft'].includes(ev.key)){
   ev.preventDefault();ev.stopPropagation();rampIndex=clamp(rampIndex+(ev.key==='ArrowRight'?1:-1),0,255);sampleColor(stops[rampIndex],rampIndex)
  }
 };

 function changeLight(changes){
  if(!rig)return;
  Object.assign(manual,changes);Object.assign(rig,changes);updateRig();fast();queue('s')
 }
 controlsUI.forEach(input=>input.oninput=()=>changeLight({[input.dataset.lightkey]:+input.value}));
 lightSwatches.forEach((input,i)=>input.oninput=()=>{
  if(!rig||!/^#[0-9a-f]{6}$/i.test(input.value))return;if(i===1)clearSky();manualColors[i]=input.value.toUpperCase();if(i===1)matchMaps();rig.colors[i]=manualColors[i];updateRig();fast();queue('s')
 });
 lightBtns.forEach((b,i)=>b.onclick=()=>{
  if(!ready)return;
  selecting=false;aiming=false;painting=painting===i?-1:i;toolsState()
 });
 ball.onpointerdown=ev=>{
  if(!rig||ev.button!==0||ballGesture)return;
  ballGesture={az:rig.az,el:rig.el,x:ev.clientX,y:ev.clientY,id:ev.pointerId};ball.setPointerCapture(ev.pointerId)
 };
 ball.onpointermove=ev=>{
  const g=ballGesture;if(!g||g.id!==ev.pointerId)return;
  const az=Math.round(g.az+300*(ev.clientX-g.x)/ball.clientWidth);
  changeLight({az:((az+180)%360+360)%360-180,el:Math.round(clamp(g.el+95*(g.y-ev.clientY)/ball.clientHeight,3,88))})
 };
 ball.onlostpointercapture=()=>{ballGesture=null};
 ball.onkeydown=ev=>{
  if(!rig||!ev.key.startsWith('Arrow'))return;
  ev.preventDefault();ev.stopPropagation();
  const d=ev.shiftKey?10:1;
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight')changeLight({az:clamp(rig.az+(ev.key==='ArrowRight'?d:-d),-180,180)});
  else changeLight({el:clamp(rig.el+(ev.key==='ArrowUp'?d:-d),3,88)})
 };
 const restoreRig=$('#rfRelight',rigBlock),expand=$('#rfFull',rigBlock);
 restoreRig.onclick=()=>{manual={};manualColors={};painting=-1;aiming=false;enabled=15;resetPair()};
 expand.onclick=()=>{
  if(!ready)return;
  const offset=aside.scrollTop,top=view.scrollTop;
  painting=-1;toolsState();pop(panelHead(e(tyDisplayTitle(a))+' · 试光'),'rfBigLight');panel.append(rigBlock);queue('s');
  const measureLarge=()=>{
   if(!alive||rigBlock.parentNode!==panel)return;
   const title=panel.querySelector('.phead');
   if(!title)return;
   panel.style.setProperty('--large-light-room',(innerHeight*.9-title.offsetHeight)+'px');
   panel.style.setProperty('--large-light-pin',lightPin.offsetHeight+'px')
  };
  const fitLarge=new ResizeObserver(measureLarge);
  fitLarge.observe(lightPin);fitLarge.observe(panel.querySelector('.phead'));fitLarge.observe(panel);
  measureLarge();rigBlock.scrollTop=0;
  panel.addEventListener('close',()=>{
   fitLarge.disconnect();panel.style.removeProperty('--large-light-room');panel.style.removeProperty('--large-light-pin');
   if(alive){slot.append(rigBlock);sizeLightDock();aside.scrollTop=offset;view.scrollTop=top;queue('s')}
  },{once:true})
 };
 const report=()=>illustration?designReport():[
  a.title+' · '+a.file,'白球试光参考估算 / 正交相机俯角 34° / 方位 0° 在正前方，正值向画面右侧',
  '开启灯光  '+litNames()+'    环境  '+(stateMap()?.title||'纯色')+'    '+(activeMap?'HDR':manualColors[1]?'手动环境':analysis.env.name),
  ...controls.map(([k,n,min,max,step,unit])=>n+' '+rig[k]+unit),
  names.map((n,i)=>n+' '+rig.colors[i]).join('   ')+'  (sRGB 色调)',
  '色阶  '+[levelsState.black,levelsState.mid.toFixed(2),levelsState.white].join(' / '),
  '画面配色  '+paletteHex.join('  '),stopText(),
  ...(mode===3?['映射保留原色 '+paint.keep+'%'+(paint.check?' · 黑白校验':'')]:mode===4?['色差增强 '+paint.gain.toFixed(1)+'×','同明度用色 Y′ '+paint.probe+' ± 8   '+paint.peers.map(hex).join('  ')]:[]),
  region?'分析区域（预览像素） '+[region.x,region.y,region.w,region.h].join(', '):'分析整张参考图',
  '相对光比与色彩参考，实际灯具参数需在目标场景中校准。'
 ].join('\n');

 const saveCanvas=(canvas,name)=>{
  canvas.toBlob(blob=>{
   if(!blob){notify('生成图片失败');return}
   const url=URL.createObjectURL(blob);startDownload(url,name+'.png');setTimeout(()=>URL.revokeObjectURL(url),30000)
  },'image/png')
 };
 function gradientCanvas(w=1024,h=32){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(ramp,0,0,w,h);return c
 }
 q('#rfSaveRamp').onclick=()=>{if(ready){flush();saveCanvas(gradientCanvas(),a.title+'-明度渐变')}};
 function oriented(src){
  const c=document.createElement('canvas'),side=turn%180!==0;
  c.width=side?H:W;c.height=side?W:H;
  const g=c.getContext('2d');g.translate(c.width*.5,c.height*.5);g.rotate(turn*Math.PI/180);g.drawImage(src,-W*.5,-H*.5);
  if(src===processed&&inkShown){
   g.save();g.scale(W/image.naturalWidth,H/image.naturalHeight);
   g.translate(-image.naturalWidth/2,-image.naturalHeight/2);
   for(const line of strokes)TY.markLine(g,line);g.restore()
  }
  if(src===processed&&illustration&&reader.active){
   g.setTransform(1,0,0,1,0,0);
   reader.draw(g,{cx:c.width/2,cy:c.height/2,scale:1,s:Math.max(.8,Math.max(W,H)/820),theta:turn*Math.PI/180},0,true)
  }
  return c
 }
 const viewTitle=()=>paint.studyView?reader.name:mode===3?(paint.check?'映射黑白校验':'渐变映射 · 保留原色 '+paint.keep+'%'):mode===4?'同明度用色 · '+paint.gain.toFixed(1)+'×'+(paint.isolate?' · Y′ '+paint.probe+' ± 8':''):modes[mode];
 function artBoard(){
  const card=document.createElement('canvas');card.width=1920;card.height=1200;
  const g=card.getContext('2d'),{areas,accent}=analysis.design;
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function txt(text,x,y,size=24,color='#f4f4f6',max=770,bold=false){
   g.fillStyle=color;g.font=(bold?'600 ':'400 ')+size+'px "Microsoft YaHei",sans-serif';g.fillText(text,x,y,max)
  }
  rect(0,0,1920,1200,'#18191d');
  const orange='#99b59f',muted='#b9bcc5';
  txt('TY    /    色彩与构图',44,67,27,orange,330,true);txt(a.title,426,68,34,'#fff',602,true);
  const image=oriented(processed),s=Math.min(1000/image.width,958/image.height);
  rect(44,104,1000,958,'#0d0e10');g.drawImage(image,44+(1000-image.width*s)/2,104+(958-image.height*s)/2,image.width*s,image.height*s);
  txt('黑白灰归纳',1096,67,26,orange);txt(accent?'色相高亮':'灰度参考',1498,67,26,orange);
  previews.forEach((button,i)=>{
   const x=1096+i*402;rect(x,104,378,256,'#101114');
   g.drawImage(button.querySelector('canvas'),x,104,378,256)
  });
  txt('亮灰暗配色',1096,443,25,orange);txt(region?'选区取样':'全图取样',1675,443,22,muted,180);
  let pos=1096;
  areas.forEach((v,i)=>{
   rect(pos,473,v*780,55,['#282828','#8a8a8a','#ececec'][i]);pos+=v*780;
   txt(['暗部','中间调','亮部'][i]+'    '+studyPct(v),1096+i*270,579,25)
  });
  reader.colors.forEach((colors,i)=>{
   const x=1096+i*270;
   rect(x,610,240,70,'#222329');
   colors.forEach((col,j)=>rect(x+j*240/colors.length,610,240/colors.length-3,70,col));
   if(colors.length)txt(colors[0],x,720,20,muted,235)
  });
  if(accent){
   rect(1096,758,36,26,hex(accent.rgb));
   txt('高亮色    '+hex(accent.rgb)+'    ·    同色系约 '+studyPct(accent.area),1150,781,23,muted,724)
  }
  txt('画面配色',1096,842,25,orange);
  const cw=780/swatches.length;
  paletteHex.forEach((col,i)=>{rect(1096+cw*i,867,cw-5,60,col);txt(col,1096+cw*i,967,21,'#dedee2',cw-5)});
  g.drawImage(gradientCanvas(),1096,1003,780,59);
  txt('明度渐变     /     暗部 → 高光',1096,1114,23,muted);
  txt(viewTitle()+'    ·    输入色阶  '+levelsState.black+' / '+levelsState.mid.toFixed(2)+' / '+levelsState.white,44,1114,25,'#e2e2e5',980);
  txt((region?'选区  '+[region.x,region.y,region.w,region.h].join(', '):'整图分析')+(reader.kind===3?'     ① 起点   ② 过渡   ③ 落点':reader.kind===4?'     ① 前景   ② 主体   ③ 远景':''),44,1157,19,muted);
  txt(reader.rangeText(),1096,1157,19,muted);
  return card
 }

 function board(){
  if(illustration)return artBoard();
  const c=document.createElement('canvas');c.width=1920;c.height=1200;
  const g=c.getContext('2d'),light=document.createElement('canvas');
  ATYLab.reference(light).draw(rig,false,[780,438]);
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function txt(str,x,y,size=24,col='#fafafa',max=800,bold=false){
   g.font=(bold?'600 ':'400 ')+size+'px "Microsoft YaHei",sans-serif';g.fillStyle=col;g.fillText(str,x,y,max)
  }
  rect(0,0,1920,1200,'#16171a');
  txt('TY    /    灯光参考',44,65,27,'#9bb8a3',340,true);txt(a.title,408,66,34,'#fff',655,true);
  txt('白球试光    /    '+degrees()+'    ·    相对光位估算',1096,65,25,'#d0d0d4',760);
  const photo=oriented(processed),s=Math.min(1000/photo.width,958/photo.height);
  rect(44,104,1000,958,'#0c0d0f');
  g.drawImage(photo,44+(1000-photo.width*s)*.5,104+(958-photo.height*s)*.5,photo.width*s,photo.height*s);
  g.drawImage(light,1096,104);
  names.forEach((name,i)=>{
   const x=1096+i*195;rect(x,580,49,49,rig.colors[i]);txt(name,x+63,597,20,'#acafb6');txt(rig.colors[i],x+63,629,24)
  });
  controls.slice(0,6).forEach(([k,n,min,max,step,unit],i)=>{
   const x=1096+(i%2)*399,y=698+Math.floor(i/2)*53;txt(n,x,y,23,'#a7aab3');txt(rig[k].toFixed(step===1?0:1)+unit,x+193,y,25,'#fafafa',175)
  });
  txt('画面配色',1096,869,24,'#9bb8a3');txt('补光 '+rig.bounce+'%  '+rig.bounceAz+'°     '+(stateMap()?.title||(manualColors[1]?'手动环境':analysis.env.name))+'  '+(activeMap?rig.rotation+'°':'')+'    开启 '+litNames(),1238,868,19,'#cacbd1',625);const cw=780/swatches.length;
  paletteHex.forEach((col,i)=>{rect(1096+cw*i,890,cw-5,53,col);txt(col,1096+cw*i,972,19,'#dedee2',cw-6)});
  g.drawImage(gradientCanvas(),1096,1003,780,59);
  txt('明度渐变     /     暗部 → 高光',1096,1105,22,'#bcbdc6');
  txt(viewTitle()+'    ·    输入色阶  '+levelsState.black+' / '+levelsState.mid.toFixed(2)+' / '+levelsState.white+'    ·    '+(region?'局部分析':'整图分析'),44,1114,25,'#e2e2e5',980);
  txt(a.file,44,1157,19,'#a5a8b1',960);txt('方位 0° 在正前方，正值向右    ·    白球粗糙度 0.50    ·    俯角 34°',1096,1157,19,'#a5a8b1',765);
  return c
 }
 q('#rfPin').onclick=()=>{if(!ready)return;flush();ATYBoard.snapshot(a.title+' · '+viewTitle(),oriented(processed))};
 q('#rfPinBall').onclick=()=>{
  if(!ready)return;
  flush();const snap=document.createElement('canvas');snap.width=960;snap.height=540;
  ATYLab.reference(snap).draw(rig,false,[960,540]);
  ATYBoard.snapshot(a.title+' · '+litNames()+(enabled&2?' '+rig.az+'°':''),snap);if(panel.open)panel.close()
 };
 q('#rfExport').onclick=()=>{
  if(!ready)return;
  flush();
  pop(panelHead('导出创作参考','ArrowUpRight')+`<div class="pbody rfExports">
   <button data-out="card">${ic('LayoutGrid')}<span>灵感板 PNG<small>1920 × 1200 · ${illustration?'黑白灰、色相高亮与配色':'参考图、试光、配色与灯光参数'}</small></span></button>
   <button data-out="photo">${ic('Image')}<span>当前画面 PNG<small>${viewTitle()} · 完整预览尺寸，包含色阶和旋转</small></span></button>
   <button data-out="ramp">${ic('Palette')}<span>明度渐变 PNG<small>1024 × 32 · 从暗到亮的横向色带</small></span></button>
   <button data-out="grd">${ic('Download')}<span>Photoshop 渐变预设 GRD<small>${knots.length} 个色标 · 不含明度锁定与原色混合</small></span></button>
   <button data-out="csv">${ic('SlidersHorizontal')}<span>渐变参数 CSV<small>位置、HEX、RGB、中点、不透明度和色阶</small></span></button>
   <button data-out="copy">${ic('Copy')}<span>${illustration?'复制色彩与构图':'复制灯光参数'}<small>${illustration?'明度面积、高亮色、配色与渐变色标':'光向、光比、色值、色阶与渐变色标'}</small></span></button>
   <button data-action="download" data-id="${a.id}">${ic('Download')}<span>${a.webPreview?"下载预览图 WebP":"下载原文件"}<small>${e(a.file)}</small></span></button></div>`);
  if(!tyCanSave(a))for(const el of panel.querySelectorAll('[data-out="photo"],[data-out="card"],[data-action="download"]'))el.remove();
  $$('[data-out]',panel).forEach(b=>b.onclick=()=>{
   const id=b.dataset.out;
   if(!tyCanSave(a)&&!['ramp','grd','csv','copy'].includes(id))return tyViewOnly();
   if(id==='grd'||id==='csv'){saveStops(id);panel.close();return}
   if(id==='copy'){copy(report());return}
   const savedClip=clipping;
   if(savedClip){clipping=false;tone()}
   try{
    const result=id==='card'?board():id==='ramp'?gradientCanvas():oriented(processed);
    saveCanvas(result,a.title+'-'+(id==='card'?(illustration?'绘画灵感板':'灯光灵感板'):id==='ramp'?'明度渐变':viewTitle()));panel.close()
   }finally{if(savedClip){clipping=true;queue('t')}}
  })
 };
 view.studyView=()=>({pane:choice,mode,ink:inkShown,levelsOpen:q('.twLevels').open,look:ready?paint.studyView||0:continuation?.look||0,split,ratio,side:ready?q('.rfAside').scrollTop:continuation?.side||0,top:ready?view.scrollTop:continuation?.top||0});
 if(continuation?.split){split=true;ratio=continuation.ratio;press(q('#rfSplit'),true);div.hidden=false}
 const detachHistory=HistoryTY.watch(document,()=>ready?structuredClone({mode,region,turn,z,tx,ty,levelsState,manual,manualColors,split,ratio,enabled,clipping,choice,probe,probePair,hueChoice,hueRange:q('#twRange').value,hueSat:q('#twSat').value,sky:menu.value,samplePair,look:paint.studyView||0,reader:reader.snapshot()}):null,s=>{
   if(!alive||!ready)return;
   const changed=JSON.stringify(region)!==JSON.stringify(s.region);
   region=s.region;turn=s.turn;z=s.z;tx=s.tx;ty=s.ty;split=s.split;ratio=s.ratio;enabled=s.enabled;clipping=s.clipping;
   probe=s.probe;probePair=s.probePair;hueChoice=s.hueChoice;hueArmed=false;
   q('#twRange').value=s.hueRange;q('#twSat').value=s.hueSat;showMeasurements();
   choice=s.choice;levelsState=s.levelsState;manual=s.manual;manualColors=s.manualColors;samplePair=s.samplePair;
   if(changed||region)analyze();else refreshEvidence();
   analysis.key=null;panelType();setMode(s.mode);paint.studyView=s.look;
   press(q('#rfSplit'),split);div.hidden=!split;press(q('#rfShowClip'),clipping);q('.rfClip').hidden=!clipping;
   selecting=aiming=false;gesture=null;painting=-1;toolsState();previewState();flush();
   if(illustration){reader.restore(s.reader);queue('tcp')}
   if(menu.value!==s.sky){if(s.sky){menu.value=s.sky;chooseSky()}else{clearSky();queue('t')}}
  });
 q('.tyBack').onclick=()=>{const resume=view.studyView();cleanupViewer();cleanupViewer=TY.viewer(a,true,'',resume)};
 window.addEventListener('pagehide',saveDraft);
 function cancelSubtool(ev){
  if(more.open){more.open=false;ev.preventDefault();return}
  if(hueArmed||selecting||probe||aiming||painting>=0){
   ev.preventDefault();hueArmed=selecting=probe=aiming=false;painting=-1;showMeasurements();toolsState();queue('p')
  }
 }
 view.addEventListener('cancel',cancelSubtool);
 const lightPin=q('.tyLightPin'),grid=q('.rfGrid');
 // Both the desktop sidebar and the single-column viewer have a sticky toolbar.
 // Measure the real dialog height, not the screen height behind browser controls.
 function sizeLightDock(){
  const h=view.clientHeight,top=getComputedStyle(head).position==='sticky'||!narrow.matches?head.offsetHeight:0;
  const free=h-top-bar.offsetHeight;
  grid.style.setProperty('--pin-h',bar.offsetHeight+'px');
  grid.style.setProperty('--head-h',head.offsetHeight+'px');
  grid.style.setProperty('--light-view',h+'px');
  grid.style.setProperty('--light-pin',lightPin.offsetHeight+'px');
  if(free<450)grid.dataset.lightFit=free<344?'short':'compact';
  else delete grid.dataset.lightFit
 }
 const resize=new ResizeObserver(entries=>{
  if(!alive)return;
  if(entries.some(e=>[bar,head,lightPin,view].includes(e.target)))sizeLightDock();
  if(entries.some(e=>[photo,hist,ball].includes(e.target)))queue('psh')
 });[photo,hist,ball,bar,head,lightPin,view].forEach(c=>resize.observe(c));
 const keyboard=ev=>{
  if(ev.key==='Tab')tabNavigation=true;
  if(!alive||!view.open||panel.open||!ready||ev.target.closest('.compareBoard,.tyFloat')||ev.target.matches('input,select,textarea')||ev.ctrlKey||ev.altKey||ev.metaKey)return;
  if(ev.key==='?'){ev.preventDefault();openReferenceHelp();return}
  if(ev.key.toLowerCase()==='b'){ev.preventDefault();setMode(mode===1?0:1);return}
  if(/^[1-5]$/.test(ev.key)){if(choice==='note'||(+ev.key>=4&&choice!=='art'))switchPanel('art');setMode(+ev.key-1)}
  if(ev.code==='Space'&&(!tabNavigation||!ev.target.closest('button,summary'))){
   ev.preventDefault();if(!actual){actual=true;queue('p')}
  }
 };
 const release=ev=>{if(actual&&(ev.code==='Space'||ev.type==='blur')){actual=false;queue('p')}};
 document.addEventListener('keydown',keyboard);document.addEventListener('keyup',release);window.addEventListener('blur',release);
 function showPreviewFallback(err){
  if(!alive)return;
  ready=false;dissolve?.remove();cancelAnimationFrame(raf);
  const fallback=document.createElement('img');
  fallback.src=assetUrl(a);fallback.className='rfFallbackImg';fallback.alt=a.title;
  fallback.onerror=()=>{fallback.onerror=null;fallback.src=assetUrl(a,true)};
  fallback.style.transform='rotate('+turn+'deg)';
  q('.rfFrame').prepend(fallback);photo.hidden=true;
  for(const n of qa('.rfTools,.rfPhotoBar,.twLevels,.rfColors,.rfPaletteTools,.rfRigSlot,#rfPin,#rfPigmentBox,#rfMapBar'))n.hidden=true;
  q('#rfExport').disabled=true;prompt.hidden=false;prompt.classList.add('rfWarning');
  const text=location.protocol==='file:'&&!window.ATY_FILES&&!a.custom?'当前仅显示图片。请检查 offline 文件夹是否完整，或双击「启动工作台.cmd」。':'当前仅显示图片。请重试分析或下载图片。';
  prompt.textContent=text;
  const retry=document.createElement('button');retry.textContent='重试';retry.onclick=()=>openDetail(a.id,undefined,undefined,view.studyView());prompt.append(retry);
  console.warn('参考图 '+a.id+' 分析未完成',err)
 }
 image.onload=()=>{
  if(!alive)return;
  try{
   const s=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight));
   W=source.width=processed.width=Math.max(1,Math.round(image.naturalWidth*s));H=source.height=processed.height=Math.max(1,Math.round(image.naturalHeight*s));
   const g=source.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,W,H);
   basePx=g.getImageData(0,0,W,H).data;
   scene=studyScene(basePx,W,H,a);
   if(continuation?.look&&choice!=='light'&&![3,4].includes(continuation.look))paint.studyView=continuation.look;
   if(draft){manual={...draft.manual};manualColors={...draft.manualColors};enabled=draft.enabled??15;samplePair=draft.samplePair||null}
   panelType();out=processed.getContext('2d').createImageData(W,H);analyze();ready=true;toolsState();
   if(draft?.sky&&hdrNames.some(h=>String(h.id)===draft.sky)){
    menu.replaceChildren(new Option('画面环境色',''),...hdrNames.map(h=>new Option(h.title,String(h.id))));
    menu.value=draft.sky;chooseSky()
   }
   q('#rfExport').disabled=false;queue('t');
   if(continuation)requestAnimationFrame(()=>{if(alive){q('.rfAside').scrollTop=continuation.side;view.scrollTop=continuation.top}})
  }catch(err){showPreviewFallback(err)}
 };
 image.onerror=()=>showPreviewFallback(Error('预览解码失败'));
 canvasURL(a).then(url=>{if(alive)image.src=url},showPreviewFallback);
 return ()=>{
  view.removeEventListener("pointerdown",outside);window.removeEventListener("pagehide",saveDraft);view.removeEventListener("cancel",cancelSubtool);saveDraft();delete view.studyView;detachHistory();request++;narrow.removeEventListener('change',dockColors);alive=false;image.onload=image.onerror=null;resize.disconnect();histTheme.disconnect();cancelAnimationFrame(raf);clearTimeout(qualityTimer);
  document.removeEventListener('keydown',keyboard);document.removeEventListener('keyup',release);window.removeEventListener('blur',release);
  if(rigBlock.parentNode===panel)rigBlock.remove()
 }
}



// Photoshop 8BGR v5. The custom stops, the text table and the on-screen LUT
// all use the same sRGB anchors. The format stores positions on a 0..4096 grid.
function makeGradientPreset(name,points){
 const bytes=[],scratch=new DataView(new ArrayBuffer(8));
 const u16=n=>bytes.push(n>>>8&255,n&255);
 const u32=n=>{u16(n>>>16);u16(n)};
 const raw=str=>{for(let i=0;i<str.length;i++)bytes.push(str.charCodeAt(i))};
 const real=n=>{scratch.setFloat64(0,n,false);for(let i=0;i<8;i++)bytes.push(scratch.getUint8(i))};
 const text=str=>{u32(str.length+1);for(let i=0;i<str.length;i++)u16(str.charCodeAt(i));u16(0)};
 const key=s=>{u32(s.length===4?0:s.length);raw(s)};
 const desc=(type,fields)=>{
  text('');key(type);u32(fields.length);
  for(const [k,t,write] of fields){key(k);raw(t);write()}
 };
 const obj=(id,fields)=>{raw('Objc');desc(id,fields)};
 const list=(knots,write)=>()=>{u32(knots.length);knots.forEach(write)};
 const position=p=>[['Lctn','long',()=>u32(Math.round(p*4096/100))],['Mdpn','long',()=>u32(50)]];
 const color=p=>obj('Clrt',[
  ['Clr ','Objc',()=>desc('RGBC',['Rd  ','Grn ','Bl  '].map((s,i)=>[s,'doub',()=>real(p.rgb[i])]))],
  ['Type','enum',()=>{key('Clry');key('UsrS')}],...position(p.pct)
 ]);
 const alpha=p=>obj('TrnS',[['Opct','UntF',()=>{raw('#Prc');real(100)}],...position(p)]);
 const grad=()=>desc('Grdn',[
  ['Nm  ','TEXT',()=>text(name)],['GrdF','enum',()=>{key('GrdF');key('CstS')}],
  ['Intr','doub',()=>real(0)],['Clrs','VlLs',list(points,color)],['Trns','VlLs',list([0,100],alpha)]
 ]);
 raw('8BGR');u16(5);u32(16);
 desc('null',[['GrdL','VlLs',list([grad],write=>obj('Grdn',[['Grad','Objc',write]]))]]);
 return Uint8Array.from(bytes)
}


