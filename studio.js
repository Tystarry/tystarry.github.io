function searchPanel(){
 pop(`<div class="searchbar">${ic('Search',23)}<input type="search" id="query" placeholder="搜工具、素材，或粘贴 Maya 报错" autocomplete="off" maxlength="180" aria-label="搜索" value="${e(phrase)}"><button data-action="close"><kbd>Esc</kbd></button></div><div id="hits"></div>`,'searchBox');
 const box=$('#query');box.focus();box.select();box.oninput=hits;hits();
 box.onkeydown=ev=>{
  if(ev.isComposing)return;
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
 if(a.pkg)startDownload(fileUrl('downloads/'+a.pkg+'.zip'),a.pkg+'.zip');
 else if(a.custom)startDownload(a.originalURL||objects[a.id]?.original,a.file);
 else if(a.webPreview)startDownload(a.url,a.file);
 else if(a.url)startDownload(online?'original/'+a.id:base+a.url.split('/').map(encodeURIComponent).join('/'),a.file);
 else return;
 mark(a);
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);notify('已复制到剪贴板')}
 catch{const area=document.createElement('textarea');area.value=text;(panel.open?panel:view.open?view:document.body).append(area);area.select();if(document.execCommand('copy')){area.remove();notify('已复制')}else notify('请手动复制所选内容')}
}
function openDetail(id,from,compareId){
 const a=item(id);if(!a||isDeleted(a))return;
 if(from){sequence=from.filter(x=>x.type!=='tool').map(x=>x.id);if(!sequence.includes(a.id))sequence=[a.id]}
 if(panel.open)panel.close();
 cleanupViewer();cleanupViewer=()=>{};detail=a;detail.rev=state.rev;detail.compareId=compareId;mark(a);
 view.className=a.type==='tool'?'toolview':'assetview';
 if(a.type==='tool')showTool(a);else showAsset(a);
 if(!view.open)view.showModal();view.scrollTop=0;
}
function step(n){if(sequence.length>1)openDetail(sequence[(sequence.indexOf(detail.id)+n+sequence.length)%sequence.length])}
view.addEventListener('close',()=>{
 // A hash change can reopen this dialog before its queued close event runs.
 if(view.open)return;
 cleanupViewer();cleanupViewer=()=>{};detail=null;
 if(location.hash.startsWith('#hdri?light='))history.replaceState(null,'','#hdri');
 if(location.hash.startsWith('#ref?study='))history.replaceState(null,'','#ref');
 if(page==='saved'||page==='home')render()
});
function showTool(a){
 const pin=pins.includes(a.id);
 view.innerHTML=`<div class="phead"><div class="actions">${glyph(a)}<h2>${a.title}</h2></div><div class="actions">${button('Pin','pin',pin?'移出常用':'添加至常用',a.id,'plain pin '+(pin?'on':''))}${fav(a)}${closeBtn()}</div></div>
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
function showAsset(a){
 if(a.type==='ref'){cleanupViewer=referenceStudio(a);return}
 const src=assetUrl(a),pano=a.type==='hdri';
 const lab=pano&&(!a.custom||a.hasLight);
 const related=all().filter(b=>b.type===a.type&&b.id!==a.id).map(b=>[b,b.tags.filter(t=>a.tags.includes(t)).length]).sort((a,b)=>b[1]-a[1]).slice(0,3);
 view.innerHTML=`<div class="phead"><div class="actions">${ic(pano?'Globe':'Images',18)}<span>${typeText(a)}</span>${sequence.length>1?`<em>${sequence.indexOf(a.id)+1} / ${sequence.length}</em>`:''}</div>
 <div class="actions">${lab?button('PanelsTopLeft','pinLight','将白球试光加入对照台'):''}${lab&&sequence.length>1?button('ChevronLeft','prev','前一个环境光')+button('ChevronRight','next','后一个环境光'):''}${fav(a)}${button('Pencil','edit','编辑信息')}${button('Trash2','remove','移至回收站')}${closeBtn()}</div></div>
 <div class="viewergrid"><div class="visual"><div class="stage" ${lab?"hidden":""}><div class="viewport"><img id="big" alt="${e(a.title)}" style="transform:rotate(${a.turn||0}deg)">${pano?'<canvas hidden aria-label="拖动旋转全景"></canvas>':''}
 ${sequence.length>1?button('ChevronLeft','prev','上一项','','plain back')+button('ChevronRight','next','下一项','','plain forward'):''}</div>
 <div class="stageControls actions">${pano?`<button class="btn" id="mode">${ic('Globe',16)}360° 预览</button><label class="actions adjust">曝光 <input id="expose" type="range" min="-2" max="2" value="0" step=".1"><output id="ev">0.0</output></label><button id="resetPano" class="plain" aria-label="重置视角" title="重置视角">${ic('RotateCcw',16)}</button>`:`${button('ZoomOut','zoom','缩小','-1')}<span id="scale">100%</span>${button('ZoomIn','zoom','放大','1')}${button('RotateCw','rotate','旋转预览')}${button('Save','saveTurn','保存旋转')}&nbsp;${button('Maximize','fit','适应窗口')}`}</div></div>
 ${lab?'<div id="study"></div>':''}</div>
 <div class="info"><h2>${e(a.title)}</h2><p class="filename">${e(a.file)}</p>${lab?'<div class="toggle modes"><button id="toLab" class="active">白球试光</button><button id="toPano">360° 全景</button></div>':''}<div class="chips">${a.tags.map(t=>`<button data-action="tag" data-id="${e(t)}">${e(t)}</button>`).join('')}</div>
 <div class="meta"><span>${e(a.ext)}</span><span>${dims(a)}</span><span>${bytes(a.size)}</span></div>
 <button class="btn primary" data-action="download" data-id="${a.id}">${ic('Download',18)}下载原文件</button>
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
  }catch{$('.pal').textContent='请用本机服务打开完整预览。';if(pano){canvas.hidden=true;img.hidden=false;$('.stageControls').hidden=true}}
 };
 img.onerror=()=>{if(img.isConnected)$('.viewport',view).textContent='预览加载失败，仍可下载原文件。'};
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
  const changeMode=on=>{study.hidden=!on;stage.hidden=on;toLab.classList.toggle('active',on);toPano.classList.toggle('active',!on);msg.textContent=on?labHint:'拖动查看四周，滚轮调节视角。曝光仅影响全景预览。'};
  toLab.onclick=()=>changeMode(true);toPano.onclick=()=>changeMode(false);
 }
 cleanupViewer=()=>{clean();release();img.onload=null};
}


/* Local bridge and standalone storage share the same indexed state model. */
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('aty-data-v2'):null;
function openDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open('aty-data-v2',1);req.onupgradeneeded=()=>{req.result.createObjectStore('records')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function transact(change){
 return new Promise((resolve,reject)=>{
  if(!db)return reject(Error('本机存储不可用，请通过启动脚本访问工作台。'));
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
  if(initial||state.rev<data.rev){state=data;render();if(!initial)notify('资料库已更新')}
 }catch(err){notify(err.message||'无法访问本地存储。')}
}
async function service(endpoint,body){
 const r=await fetch('api/'+endpoint,{method:'POST',body,headers:{'X-Studio':'2'}});
 const v=await r.json();if(!r.ok){if(r.status===409)await refresh();throw Error(v.error||'没有保存，请重试。')}return v;
}
const emit=()=>channel?.postMessage(state.rev);
async function editData(change){
 const rev=detail?.id===change.id?detail.rev:state.rev;
 state=online?await service('edit',JSON.stringify({...change,rev})):await transact(s=>{
  if(s.rev!==rev)throw Error('已有新内容，请重新打开条目后编辑。');
  const {id,...data}=change;s.changes[id]={...s.changes[id],...data};
 });
 if(detail?.id===change.id)detail.rev=state.rev;emit();
}
function settings(){
 const bin=all(true).filter(isDeleted);
 pop(panelHead('工作台设置','Settings')+`<div class="pbody">
 <div class="status"><div><strong>${online?'本机资料库':'浏览器资料库'}</strong><p>${state.imports.filter(a=>!isDeleted(a)).length} 个导入文件 · ${bin.length} 个已移除条目</p></div><button class="btn" data-action="refresh">${ic('RefreshCw',16)}刷新</button></div>
 <p class="hint">${online?'改动保存在工作台的 local-data 文件夹，其他本机标签页会同步。':'导入内容保存在当前浏览器。清除网站数据会移除这些内容。'}个人修改仅在本浏览器保存。</p>
 <label>脚本解压目录<input id="folder" maxlength="220" value="${e(prefs.folder)}"></label>
 <p class="hint">用于生成 Maya 脚本运行命令，请填写脚本所在的实际文件夹。</p>
 <label class="check"><input type="checkbox" id="compact" ${prefs.compact?'checked':''}>紧凑布局</label>
 <div class="actions bottom"><button class="btn primary" data-action="prefsSave">保存设置</button><button class="btn" data-action="bin">回收站 (${bin.length})</button><button class="btn" data-action="backup">导出清单</button></div>
 <p class="hint">快捷键　Ctrl K 搜索　← → 切换图片　Esc 关闭</p>
 <div class="actions bottom"><a class="textbtn" target="_blank" rel="noopener" href="/">打开首页 ${ic('ExternalLink',14)}</a><button class="more" data-action="clearRecent">清空最近查看</button></div></div>`)
}
function bin(){
 const removed=all(true).filter(isDeleted);pop(panelHead('回收站','Trash2')+'<div class="pbody"><p>移除仅隐藏条目，恢复后会重新显示。</p>'+
 (removed.map(a=>`<div class="cmd"><span>${e(a.title)}</span><button class="textbtn" data-action="restore" data-id="${a.id}">${ic('Undo2',16)}恢复</button></div>`).join('')||'<div class="empty">回收站为空</div>')+'<button class="btn bottom" data-action="settings">返回设置</button></div>')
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
function uploader(){
 pop(panelHead('导入素材','Upload')+`<div class="pbody">
 <div class="toggle">${['参考图','纹理','合成素材',...(online?['HDRI']:[])].map((t,i)=>`<button class="${i?'':'active'}" data-action="importKind" data-id="${t}">${t}</button>`).join('')}</div>
 <label class="drop" id="drop">${ic('ImagePlus',32)}<strong>点击选择或拖放文件</strong><span>JPG、PNG、WebP${online?'、EXR、HDR':''} · 每个文件最大 100 MB</span><input type="file" multiple id="uploads" accept="image/png,image/jpeg,image/webp${online?',.hdr,.exr':''}"></label>
 <div id="selection"></div><label>标签<input id="inTags" placeholder="留空可自动标记色调、明暗与画幅"></label>
 <p class="hint">${online?'保存在本机资料库。HDR、EXR 会自动归入环境光。':'保存在本浏览器。导入 HDR 或 EXR 请打开本机服务版。'}相同文件会自动跳过。</p>
 <div class="actions bottom"><button id="submitImport" class="btn primary" disabled>${ic('Plus',16)}确认导入</button><button class="btn" data-action="close">取消</button></div><div id="progress" role="status"></div></div>`);
 let picked=[];
 const drop=$('#drop'),submit=$('#submitImport'),progress=$('#progress'),sel=$('#selection');
 const pick=arr=>{picked=[...arr];submit.disabled=!picked.length;sel.textContent=picked.length?picked.length+' 个文件 · '+bytes(picked.reduce((n,f)=>n+f.size,0))+'　'+picked.slice(0,2).map(f=>f.name).join('、'):''};
 $('#uploads').onchange=ev=>pick(ev.target.files);
 drop.ondragover=ev=>{ev.preventDefault();drop.classList.add('hot')};drop.ondragleave=()=>drop.classList.remove('hot');drop.ondrop=ev=>{ev.preventDefault();drop.classList.remove('hot');pick(ev.dataTransfer.files)};
 submit.onclick=async()=>{
  const dest=$('.toggle .active',panel).dataset.id,tagList=tagsOf($('#inTags').value);
  const tags=[...new Set([...(dest==='纹理'||dest==='合成素材'?[dest]:[]),...tagList])];
  let done=0,fail=[],last='';
  submit.disabled=true;$('#uploads').disabled=true;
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
    if(!hdr){const img=await createImageBitmap(file);dim=[img.width,img.height];
     if(!fileTags.length||fileTags.length===1&&type==='file')fileTags.push(...autoTags(img));
     img.close()}
    if(online){
     const params=new URLSearchParams({title,file:file.name,dim:dim.join('x'),type});for(const t of fileTags)params.append('tag',t);
     state=await service('import?'+params.toString(),file);
    }else{
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join(''),id='l'+hash.slice(0,24);
     state=await transact((s,st)=>{
      if([...s.imports,...CATALOG].some(a=>a.hash===hash))throw Error('文件已存在，可检查回收站');
      s.imports.unshift({id,hash,custom:true,title,tags:fileTags,type,size:file.size,dim,day:new Date().toISOString(),name:title,file:file.name,ext});st.put(file,id)
     })
    }
    done++;last=type;emit();
   }catch(err){fail.push(file.name+' · '+err.message)}
  }
  render();
  if(done){const link=last==='ref'?'ref':'hdri';if(page===link){pickedTags.clear();sort='最新导入';group='全部';render()}if(!fail.length){if(panel.open&&panel.contains(submit)){panel.close();location.hash='#'+link}notify('已导入 '+done+' 个文件');return}}
  progress.textContent='成功 '+done+' 个，跳过 '+fail.length+' 个\n'+fail.join('\n');submit.disabled=false;if(panel.contains(submit))$('#uploads').disabled=false;
 }
}


document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-action]');if(!b)return;
 const id=b.dataset.id,act=b.dataset.action;
 try{
 switch(act){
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
 case 'hit':openDetail(id,$('#query').value?search($('#query').value):ids(recent));break;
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
 case 'filter':if(page==='hdri'||page==='ref'){if(id==='全部')pickedTags.clear();else if(pickedTags.has(id))pickedTags.delete(id);else pickedTags.add(id)}else group=id;library();break;
 case 'kind':kind=id;group='全部';sort='推荐';library();break;
 case 'reset':if(page==='search')searchPanel();else if(page==='saved'&&!pageItems().length)location.hash='home';else{pickedTags.clear();group='全部';sort='推荐';library()}break;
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
 case 'restore':await editData({id:item(id).id,removed:false});bin();render();notify('已恢复');break;
 }
 }catch(err){notify(err.message||'操作没有完成，请重试')}
});
document.addEventListener('change',ev=>{if(ev.target.id==='sort'){sort=ev.target.value;library()}});
document.addEventListener('keydown',ev=>{
 if(ev.defaultPrevented||ev.isComposing||ev.target.closest('.compareBoard'))return;
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k'){ev.preventDefault();if(!panel.open&&!view.open)searchPanel();return}
 if(ev.target.matches('input,textarea,select')||panel.open)return;
 if(view.open&&detail?.type!=='tool'){if(ev.key==='ArrowLeft')step(-1);if(ev.key==='ArrowRight')step(1)}
 else if(ev.key==='/'&&!view.open){ev.preventDefault();searchPanel()}
});
for(const d of [panel,view]){
 d.addEventListener('click',ev=>{if(ev.target===d){const box=d.getBoundingClientRect();if(ev.clientX<box.left||ev.clientX>box.right||ev.clientY<box.top||ev.clientY>box.bottom)d.close()}});
 d.addEventListener('close',()=>{d.querySelector('.toast')?.remove()})
}
window.addEventListener('hashchange',route);
window.addEventListener('focus',()=>refresh());
window.addEventListener('storage',ev=>{if(ev.key?.startsWith(key)){liked=new Set(read('likes',[]));recent=read('history',[]);pins=read('pins',pins);prefs=read('options',prefs);render()}});
if(channel)channel.onmessage=()=>refresh();
function deepLink(){
 const q=new URLSearchParams(location.hash.split('?')[1]);
 if(page==='ref'&&q.has('study')){
  const r=item(q.get('study'));
  if(r&&!isDeleted(r)&&r.type==='ref')openDetail(r.id,pageItems());
  return
 }
 if(page!=='hdri'||!q.has('light'))return;
 const a=item(q.get('light'));if(!a||isDeleted(a)||a.type!=='hdri')return;
 ATYLab.configure(Math.min(359,Math.max(0,parseInt(q.get('angle'),10)||0)),0,true);
 openDetail(a.id,all().filter(x=>x.type==='hdri').sort((a,b)=>rank(a)-rank(b)),q.get('compare'));
}
window.addEventListener('hashchange',deepLink);
ATYBoard.init();route();refresh(true).then(deepLink);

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
function referenceStudio(a){
 const canMove=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const priorMode=view.open?$('.rfModes .active',view)?.dataset.mode:undefined;
 const last=priorMode!==undefined&&canMove()?$('#rfPhoto[data-rendered]',view):null;
 if(page==='ref')history.replaceState(null,'','#ref?study='+encodeURIComponent(a.id));
 const modes=['彩色','黑白','明度分区','渐变映射'],names=['主光','环境','轮廓'];
 const controls=[
  ['az','方位',-180,180,1,'°'],['el','高度',3,88,1,'°'],
  ['soft','光源半角',1,55,1,'°'],['ratio','主光 / 环境',-1,6,.1,' EV'],
  ['rim','轮廓光',0,150,1,'%'],['ev','曝光',-3,3,.1,' EV']
 ];
 const levels=[['black','黑场',0,254,1],['mid','中间调',.1,5,.01],['white','白场',1,255,1]];
 const related=all().filter(b=>b.type==='ref'&&b.id!==a.id).map(b=>[b,b.tags.filter(t=>a.tags.includes(t)).length]).sort((x,y)=>y[1]-x[1]).slice(0,3);
 const tool=(id,ico,title,label='')=>`<button type="button" id="${id}" title="${title}" aria-label="${title}">${ic(ico,16)}${label}</button>`;
 view.className='refStudio';
 view.innerHTML=`<div class="phead refHead"><div class="refIdentity">${ic('Images',19)}<h2>${e(a.title)}</h2>
  ${sequence.length>1?button('ChevronLeft','prev','上一张参考图')+'<em>'+(sequence.indexOf(a.id)+1)+' / '+sequence.length+'</em>'+button('ChevronRight','next','下一张参考图'):''}</div>
  <div class="refOps">${tool('rfPin','PanelsTopLeft','将当前画面加入对照台','对照')}${fav(a)}${button('Pencil','edit','编辑信息')}${button('Trash2','remove','移至回收站')}${button('Download','download',a.webPreview?'下载参考图 WebP':'下载原文件',a.id)}
  <button class="btn primary" id="rfExport" disabled>${ic('ArrowUpRight',17)}导出</button>${closeBtn()}</div></div>
  <div class="rfGrid">
   <div class="rfDesk">
    <div class="rfTools"><div class="toggle rfModes">${modes.map((s,i)=>`<button data-mode="${i}" title="${s}（数字键 ${i+1}）">${s}</button>`).join('')}</div>
     <div class="rfPair">${tool('rfSplit','PanelsTopLeft','与原图分屏对比','分屏')}${tool('rfRegion','Scan','框选分析区域','框选分析')}${tool('rfAim','Sun','定位主光','定位主光')}</div></div>
    <div class="rfFrame"><canvas id="rfPhoto" tabindex="0" aria-label="参考图，点击取色，滚轮缩放，拖动平移"></canvas>
     <div class="rfPrompt" role="status">正在分析参考图…</div>
     <button id="rfDivider" role="slider" aria-label="原图分屏位置" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" hidden>${ic('Move',16)}</button>
     <div class="rfClip" hidden>黑场与白场裁切</div>
    </div>
    <div class="rfPhotoBar"><button id="rfSample" title="点击复制所选色值"><i></i><span>点击画面取色</span></button>
     <div class="rfPair">${tool('rfOut','ZoomOut','缩小')}<button id="rfFit" title="适应窗口">100%</button>${tool('rfIn','ZoomIn','放大')}${tool('rfTurn','RotateCw','顺时针旋转 90°')}${tool('rfSaveTurn','Save','保存旋转方向')}</div></div>
    <div class="rfLevels">
     <div class="rfLine"><h3>${ic('SlidersHorizontal',16)}色阶</h3><div class="rfPair"><button id="rfShowClip" title="蓝色表示黑场裁切，红色表示白场裁切">显示裁切</button><button id="rfAuto" title="按亮度分布的 1% 和 99% 设置黑白场">自动</button>${tool('rfReset','RotateCcw','重置色阶','重置')}</div></div>
     <div class="rfHist"><canvas id="rfHistogram" aria-label="原始与调整后的亮度直方图"></canvas><div class="rfRail"></div>
      ${levels.map(([key,name,min,max])=>`<button class="rfHandle ${key}" role="slider" aria-label="${name}滑块" aria-valuemin="${min}" aria-valuemax="${max}" data-handle="${key}"></button>`).join('')}
     </div>
     <div class="rfNumbers">${levels.map(([key,name,min,max,step])=>`<label>${name}<input type="number" aria-label="${name}" data-level="${key}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
    </div>
   </div>
   <div class="rfAside">
    <section class="rfColors"><div class="rfLine"><h3>${ic('Palette',16)}画面配色</h3><button id="rfCopyPal" title="复制整组 HEX 色值">${ic('Copy',14)}复制配色</button></div>
     <div id="rfPal"></div>
     <div class="rfLine"><h3>明度渐变</h3><div class="rfPair"><button id="rfStopList" title="查看位置、HEX 和 RGB，导出 Photoshop 渐变预设">${ic('SlidersHorizontal',14)}渐变参数</button><button id="rfSaveRamp" title="导出渐变贴图 PNG">${ic('Download',14)}保存渐变</button></div></div>
     <div class="rfRamp"><canvas tabindex="0" id="rfRamp" aria-label="明度渐变，点击取色，左右键调整，回车复制"></canvas><i hidden></i></div>
     <div class="rfStops" role="group" aria-label="渐变色标"></div>
     <div class="rfValues"><b id="rfLoc"></b><button id="rfHex" title="复制色标 HEX"></button><button id="rfChannels" title="复制色标 RGB"></button>
      <button id="rfCopyStops" aria-label="复制全部渐变参数" title="复制全部位置、HEX、RGB 和色阶">${ic('Copy',13)}全部</button></div>
    </section>
    <div class="rfRigSlot"><section class="rfRig">
     <div class="rfLine"><h3>${ic('Sun',17)}白球试光 <small id="rfSource">参考估算</small></h3><div class="rfPair">${tool('rfRelight','RotateCcw','恢复参考估算','还原')}${tool('rfFull','Expand','放大白球试光')}</div></div>
     <div class="rfSphere"><canvas id="rfBall" tabindex="0" aria-label="白球试光，横拖转方向，竖拖调高度"></canvas><span></span><small>${ic('Move',13)} 拖动调光</small></div>
     <div class="rfLights">${names.map((n,i)=>`<div><input type="color" aria-label="${n}颜色" data-light="${i}"><button data-pick="${i}" title="从参考图或渐变上取${n}颜色" aria-label="从图中取${n}颜色">${n} ${ic('Scan',14)}</button></div>`).join('')}</div>
     <div class="rfRigParams">${controls.map(([k,n,min,max,step])=>`<label>${n}<input type="range" data-lightkey="${k}" aria-label="${n}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}</div>
     <div class="rfRigBottom"><button id="rfPinBall" aria-label="将白球试光加入对照台">${ic('PanelsTopLeft',14)}对照白球</button><button id="rfCopyRig">${ic('Copy',14)}复制灯光参数</button><button id="rfHelp">${ic('CircleHelp',14)}试光说明</button></div>
    </section></div>
    <section class="rfDetails">
     <div class="rfLine">${button('Pencil','edit','编辑参考图')}${button('Trash2','remove','移除参考图')}<b>${e(a.ext)} · ${dims(a)} · ${bytes(a.size)}</b>${button('Download','download',a.webPreview?'下载参考图 WebP':'下载原文件',a.id)}</div>
     <p>${e(a.sourceFile||a.file)}</p>
     <div class="chips">${a.tags.map(t=>`<button data-action="tag" data-id="${e(t)}">${e(t)}</button>`).join('')}</div>
     ${related.length?`<h3>相似参考图</h3><div class="related">${related.map(([r])=>`<button data-action="related" data-id="${r.id}" title="${e(r.title)}">${cover(r)}</button>`).join('')}</div>`:''}
    </section>
   </div>
  </div>`;
 const q=s=>$(s,view),qa=s=>$$(s,view);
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
 let W,H,basePx,out,layout,analysis,knots=[],stops=[],paletteHex=[],swatches=[],picked=null,region=null,selecting=false,aiming=false,painting=-1,gesture=null,ballGesture=null;
 let z=1,tx=0,ty=0,turn=Number(a.turn||0),levelsState={black:0,mid:1,white:255},manual={},manualColors={},rig=null;
 let needTone=true,needScene=true,needPhoto=true,needHist=true,qualityTimer;
 const marker=q('.rfRamp i'),sample=q('#rfSample'),prompt=q('.rfPrompt'),controlsUI=$$('[data-lightkey]',rigBlock),lightBtns=$$('[data-pick]',rigBlock),lightSwatches=$$('[data-light]',rigBlock);
 const legend=$('.rfSphere span',rigBlock),rigSource=$('#rfSource',rigBlock);
 // Curated starting directions from the included frames: camera-relative
 // azimuth, elevation, source half angle, key/fill EV, rim %, exposure, tints.
 const guides={
 42:[-48,62,5,3.8,62,-.2,'ffe3af','658984','ffc27e'],
 43:[-125,24,5,2.8,86,-.15,'ffdb83','7d9778','ffdc7b'],
 44:[142,42,31,1.65,48,.3,'fff2c8','b0a29a','fff2d8'],
 45:[-45,60,41,1.1,12,.35,'fffaf0','a5b99f','e2ffe3'],
 46:[67,18,19,3.55,20,-.55,'ffd5a3','636d96','ffc492'],
 47:[-62,17,23,2.65,30,-.55,'ffda9b','7389cf','acb7ff'],
 48:[-53,15,26,2.3,35,-.1,'ffdea8','a08891','ffa967'],
 49:[-55,12,8,4.4,16,-.7,'ffb463','8a6254','ffb476'],
 50:[-55,53,9,2.75,25,.2,'ffdbc1','a78ba0','ffe4bb'],
 51:[-110,32,15,3.9,90,-.8,'ffc988','766597','ffbd64'],
 52:[-54,41,23,2.45,58,-.05,'ffdda1','767b9e','ffaf68'],
 53:[-34,34,35,1.8,10,-.5,'ffebd8','949fa5','e9e2dd'],
 54:[-69,25,13,3.8,54,-.55,'ff936b','51768d','d9efff'],
 55:[123,51,17,2.1,68,.35,'fff0da','88b1dd','fff1d5'],
 56:[104,20,7,3.55,68,-.2,'ffb467','897058','ffe498'],
 57:[-67,20,5,3.1,23,-.3,'ffdbb0','88766d','ffedce'],
 58:[-46,29,8,2.2,28,.2,'ffe2c7','94b5dc','ffe5ba'],
 59:[-47,62,5,2.9,24,.35,'fff4d9','97bcee','edfaff'],
 60:[161,13,6,4.4,85,-.8,'ffaf5a','825c49','ffb559'],
 61:[-58,30,38,1.45,24,.15,'fff0d4','72a599','b1d698']
 };
 function analyze(){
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
  const rampColors=[0,.035,.11,.23,.39,.55,.69,.81,.91,.97,.995].map(p=>average(Math.max(0,p-.028),Math.min(1,p+.028)));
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
  const guide=!region&&!a.custom&&turn===0?guides[a.id]:null;
  const start=guide||auto,params=Object.fromEntries(controls.map(([k,,,,step],i)=>[k,step===1?Math.round(start[i]):Math.round(10*start[i])/10]));
  const sm=document.createElement('canvas');sm.width=112;sm.height=90;
  sm.getContext('2d').drawImage(source,bounds.x,bounds.y,bounds.w,bounds.h,0,0,sm.width,sm.height);
  const tones=palette(sm).map(fromHex);
  analysis={pixels,rampColors,at,params,guide,tones:tones.length?tones:[[0,0,0]],lightTones:guide?[average(.89,.986),average(.12,.36),average(.985,1)]:[sourceHue,average(.12,.36),otherHue]};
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
  const grade=c=>c.map(k=>lut[k]),graded=analysis.rampColors.map(grade);
  knots=graded.map((rgb,i)=>({pct:Math.round(i*100/(graded.length-1)),rgb,hex:hex(rgb)}));
  refreshStops();
  stops=Array.from({length:256},(_,k)=>{
   const x=k/255*(graded.length-1),i=x|0;
   return mix(graded[i],graded[Math.min(i+1,graded.length-1)],x-i).map(Math.round)
  });
  for(const [,c] of analysis.pixels)dstHist[Math.round(.2126*lut[c[0]]+.7152*lut[c[1]]+.0722*lut[c[2]])]++;
  swatches=analysis.tones.map(grade);paletteHex=swatches.map(hex);
  const chips=q('#rfPal');
  if(chips.children.length!==swatches.length)chips.replaceChildren(...swatches.map((_,i)=>{
   const b=document.createElement('button');b.onclick=()=>useColor(swatches[i]);return b
  }));
  [...chips.children].forEach((b,i)=>{
   const col=paletteHex[i];b.style.background=col;b.title=col+' · 点击取色';b.setAttribute('aria-label','画面配色 '+col)
  });
  ramp.width=256;ramp.height=1;
  const rc=ramp.getContext('2d');
  stops.forEach((col,i)=>{rc.fillStyle=hex(col);rc.fillRect(i,0,1,1)});
  const rgb=out.data,src=basePx,band=[19,73,128,182,238];
  for(let p=0;p<src.length;p+=4){
   const r=lut[src[p]],g=lut[src[p+1]],b=lut[src[p+2]],v=Math.round(.2126*r+.7152*g+.0722*b);
   const m=mode===3?stops[v]:null,l=mode===2?band[Math.min(4,Math.floor(v/51.2))]:v;
   if(clipping&&(v===0||v===255)){rgb[p]=v===0?40:255;rgb[p+1]=v===0?109:48;rgb[p+2]=v===0?255:64}
   else if(mode===0){rgb[p]=r;rgb[p+1]=g;rgb[p+2]=b}
   else if(m){rgb[p]=m[0];rgb[p+1]=m[1];rgb[p+2]=m[2]}
   else rgb[p]=rgb[p+1]=rgb[p+2]=l;
   rgb[p+3]=src[p+3]
  }
  processed.getContext('2d').putImageData(out,0,0);
  const colors=analysis.lightTones.map((orig,i)=>{
   const c=grade(orig),peak=Math.max(1,...c),norm=c.map(k=>k*255/peak);
   const hint=analysis.guide?fromHex('#'+analysis.guide[6+i]):[255,255,255];
   const value=mix(hint,norm,analysis.guide ? .34 : i===1 ? .76 : .94);
   return manualColors[i]||hex(value)
  });
  rig={...analysis.params,...manual,colors};
  updateRig();needPhoto=needHist=needScene=true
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
  lightSwatches.forEach((input,i)=>{input.value=rig.colors[i];input.title=names[i]+' '+rig.colors[i]});
  rigSource.textContent=Object.keys(manual).length||Object.keys(manualColors).length?'手动调整':region?'选区估算':'参考估算';
  legend.textContent=degrees()
 }
 function queue(flags=''){
  if(!alive||!ready)return;
  if(flags.includes('t'))needTone=true;
  if(flags.includes('s'))needScene=true;
  if(flags.includes('p'))needPhoto=true;
  if(flags.includes('h'))needHist=true;
  if(!raf)raf=requestAnimationFrame(flush)
 }
 function flush(){
  if(raf)cancelAnimationFrame(raf);raf=0;
  if(!alive||!ready)return;
  if(needTone){needTone=false;tone()}
  if(needPhoto){needPhoto=false;paintPhoto();photo.dataset.rendered='1';unveil()}
  if(needHist){needHist=false;histogram()}
  if(needScene){needScene=false;renderer.draw(rig,moving)}
 }
 function fast(){
  moving=true;clearTimeout(qualityTimer);qualityTimer=setTimeout(()=>{moving=false;queue('s')},120)
 }
 function histogram(){
  const [w,h,s]=boxSize(hist),ctx=hist.getContext('2d');
  ctx.clearRect(0,0,w,h);
  const peak=Math.max(1,...srcHist,...dstHist);
  for(const [bars,col] of [[srcHist,'#9298a4a6'],[dstHist,'#ffaa767d']]){
   ctx.beginPath();ctx.moveTo(0,h);
   for(let i=0;i<256;i++){
    const y=h-Math.sqrt(bars[i]/peak)*(h-2*s);
    ctx.lineTo(i*w/256,y);ctx.lineTo((i+1)*w/256,y)
   }
   ctx.lineTo(w,h);ctx.fillStyle=col;ctx.fill()
  }
  const {black,mid,white}=levelsState;
  ctx.fillStyle='#090a0e91';ctx.fillRect(0,0,w*black/255,h);ctx.fillRect(w*white/255,0,w,h);
  const points=[black,black+(white-black)*.5**mid,white];
  qa('[data-handle]').forEach((b,i)=>{
   const pct=100*points[i]/255,x=w*points[i]/255;
   b.style.left=pct+'%';b.setAttribute('aria-valuenow',levelsState[levels[i][0]]);
   b.title=levels[i][1]+' '+levelsState[levels[i][0]];
   ctx.fillStyle='#ffffff6b';ctx.fillRect(x,0,Math.max(1,s),h)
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
 function setMode(i){
  if(ready&&mode!==i&&canMove()){
   const c=document.createElement('canvas');c.width=photo.width;c.height=photo.height;
   c.getContext('2d').drawImage(photo,0,0);holdFrame(c);glideTo(qa('[data-mode]')[i])
  }
  mode=i;qa('[data-mode]').forEach((b,j)=>press(b,i===j));queue('t')
 }
 qa('[data-mode]').forEach((b,i)=>b.onclick=()=>setMode(i));
 setMode(mode);
 const div=q('#rfDivider');
 q('#rfSplit').onclick=()=>{split=!split;press(q('#rfSplit'),split);div.hidden=!split;queue('p')};
 q('#rfShowClip').onclick=()=>{clipping=!clipping;press(q('#rfShowClip'),clipping);q('.rfClip').hidden=!clipping;queue('t')};
 function divide(x){ratio=clamp(x,.015,.985);queue('p')}
 div.onpointerdown=ev=>{div.setPointerCapture(ev.pointerId)};
 div.onpointermove=ev=>{if(div.hasPointerCapture(ev.pointerId)){const r=photo.getBoundingClientRect();divide((ev.clientX-r.left)/r.width)}};
 div.onkeydown=ev=>{if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();ev.stopPropagation();divide(ratio+(ev.key==='ArrowLeft'?-.02:.02))}};
 function paintPhoto(){
  const [w,h]=boxSize(photo),ctx=photo.getContext('2d'),s=w/photo.clientWidth;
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
   for(const [x,str] of [[12,'原图'],[w/s-85,modes[mode]]]){
    ctx.fillStyle='#0a0a0ead';ctx.fillRect(x*s,12*s,70*s,24*s);ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText(str,(x+35)*s,29*s)
   }
  }
  if(gesture?.kind==='aim'){
   const p=gesture.p;ctx.save();ctx.translate(cx,cy);ctx.rotate(theta);ctx.scale(s,s);
   ctx.translate((p.x-W/2)*scale/s,(p.y-H/2)*scale/s);
   ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.lineWidth=5;ctx.strokeStyle='#121216c9';ctx.stroke();
   ctx.lineWidth=3;ctx.strokeStyle=rig.colors[0];ctx.stroke();ctx.restore()
  }
  const box=gesture?.kind==='region'?gesture.box:region;
  if(box){
   ctx.save();ctx.translate(cx,cy);ctx.rotate(theta);ctx.scale(scale,scale);ctx.translate(-W/2,-H/2);
   ctx.lineWidth=1.5*s/scale;ctx.strokeStyle='#ff985c';ctx.strokeRect(box.x,box.y,box.w,box.h);
   ctx.setLineDash([4*s/scale,5*s/scale]);ctx.strokeStyle='#fff';ctx.strokeRect(box.x,box.y,box.w,box.h);ctx.restore()
  }
  q('#rfFit').textContent=Math.round(z*100)+'%';
 }
 function point(ev,force=false){
  if(!layout)return null;
  const box=photo.getBoundingClientRect(),{theta,s,scale,cx,cy}=layout;
  const X=((ev.clientX-box.left)*s-cx)/scale,Y=((ev.clientY-box.top)*s-cy)/scale;
  const x=Math.floor(W/2+X*Math.cos(theta)+Y*Math.sin(theta)),y=Math.floor(H/2-X*Math.sin(theta)+Y*Math.cos(theta));
  if(!force&&(x<0||x>=W||y<0||y>=H))return null;
  return {x:clamp(x,0,W-1),y:clamp(y,0,H-1),original:actual||(split&&(ev.clientX-box.left)<box.width*ratio)}
 }
 function pixelAt(p){
  const i=(p.y*W+p.x)*4;
  return Array.from((p.original?basePx:out.data).slice(i,i+3))
 }
 function sampleColor(c,pos=lum(c)){
  picked=c;const v=hex(c);sample.firstElementChild.style.background=v;
  sample.lastElementChild.textContent=v+'  ·  Y′ '+Math.round(lum(c));
  sample.title='RGB '+c.join(', ')+' · 点击复制 '+v;marker.hidden=false;marker.style.left=(clamp(pos/255)*100)+'%'
 }
 function useColor(c){
  sampleColor(c);
  if(painting>=0){
   const i=painting;manualColors[i]=hex(c);rig.colors[i]=hex(c);painting=-1;updateRig();queue('s');toolsState();
   notify(names[i]+'已取色 '+hex(c))
  }else copy(hex(c))
 }
 function toolsState(){
  lightBtns.forEach((b,i)=>press(b,i===painting));press(q('#rfRegion'),selecting||!!region);
  q('#rfRegion').lastChild.textContent=region?'清除选区':selecting?'取消框选':'框选分析';
  press(q('#rfAim'),aiming);
  const msg=aiming?'在图中点选或拖到主光源，松开确定':selecting?'拖框选取人物或局部，重新分析光色':painting>=0?'点击图片或渐变，为'+names[painting]+'取色 · 再点灯名取消':'';
  prompt.textContent=msg;prompt.hidden=!msg;photo.style.cursor=aiming||selecting||painting>=0?'crosshair':z>1?'grab':'crosshair'
 }
 function reanalyze(){
  manual={};manualColors={};painting=-1;selecting=false;aiming=false;analyze();toolsState();queue('t')
 }
 q('#rfRegion').onclick=()=>{
  if(!ready)return;
  if(region){region=null;reanalyze();return}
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
   manualColors[0]=rig.colors[0]=hex(avg);sampleColor(avg)
  }
  changeLight({az,el});queue('p')
 }
 photo.onpointerdown=ev=>{
  const p=point(ev);if(!p||ev.button!==0||gesture||!ready||!rig)return;
  gesture={kind:aiming?'aim':selecting?'region':painting>=0?'pick':'pan',p,x:ev.clientX,y:ev.clientY,tx,ty,moved:false,id:ev.pointerId};
  photo.setPointerCapture(ev.pointerId);if(aiming)aimAt(p)
 };
 photo.onpointermove=ev=>{
  const p=point(ev,!!gesture);if(!p)return;
  if(!gesture){sampleColor(pixelAt(p));return}
  const g=gesture,dx=ev.clientX-g.x,dy=ev.clientY-g.y;
  if(g.id!==ev.pointerId)return;
  if(Math.hypot(dx,dy)>3)g.moved=true;
  if(g.kind==='aim'){g.p=p;aimAt(p);return}
  if(g.kind==='region'){g.box={x:Math.min(g.p.x,p.x),y:Math.min(g.p.y,p.y),w:Math.abs(p.x-g.p.x)+1,h:Math.abs(p.y-g.p.y)+1};queue('p')}
  else if(g.kind==='pan'&&g.moved){tx=g.tx+dx;ty=g.ty+dy;queue('p')}
  else sampleColor(pixelAt(p))
 };
 photo.onpointerup=ev=>{
  if(!gesture||gesture.id!==ev.pointerId)return;
  const g=gesture;gesture=null;
  if(g.kind==='aim'){aimAt(point(ev,true));aiming=false;toolsState();return}
  if(g.kind==='region'){
   if(g.box?.w>=6&&g.box.h>=6){region=g.box;reanalyze()}else notify('请拖出一个更大的选区');
   queue('p')
  }else if(!g.moved||g.kind==='pick')useColor(pixelAt(point(ev,true)))
 };
 photo.onlostpointercapture=()=>{gesture=null;queue('p')};
 const zoom=n=>{z=clamp(z*n,.5,6);toolsState();queue('p')};
 q('#rfIn').onclick=()=>zoom(1.25);q('#rfOut').onclick=()=>zoom(.8);
 photo.onwheel=ev=>{ev.preventDefault();zoom(ev.deltaY>0?.9:1.11)};
 q('#rfFit').onclick=()=>{z=1;tx=ty=0;toolsState();queue('p')};
 q('#rfTurn').onclick=()=>{if(!ready)return;turn=(turn+90)%360;tx=ty=0;z=1;reanalyze()};
 q('#rfSaveTurn').onclick=async()=>{try{await editData({id:a.id,turn});a.turn=turn;render();notify('已保存预览方向')}catch(err){notify(err.message)}};
 sample.onclick=()=>{if(picked)copy(hex(picked))};
 q('#rfCopyPal').onclick=()=>{if(ready)copy(paletteHex.join('  '))};
 let selectedStop=5;
 const stopTray=q('.rfStops');
 function showStop(i,focus=false){
  if(!knots.length)return;
  selectedStop=clamp(i,0,knots.length-1);const p=knots[selectedStop];
  [...stopTray.children].forEach((b,k)=>{b.setAttribute('aria-pressed',String(k===selectedStop));b.tabIndex=k===selectedStop?0:-1});
  if(focus)stopTray.children[selectedStop].focus({preventScroll:true});
  q('#rfLoc').textContent=p.pct+'%';
  q('#rfHex').textContent=p.hex;q('#rfHex').style.setProperty('--shade',p.hex);
  q('#rfChannels').textContent='RGB '+p.rgb.join(' ');
 }
 function refreshStops(){
  if(!stopTray.children.length)knots.forEach((p,i)=>{
   const b=document.createElement('button');b.type='button';b.style.left=p.pct+'%';
   b.onclick=()=>{showStop(i);if(painting>=0)useColor(knots[i].rgb)};
   b.onkeydown=ev=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return;
    ev.preventDefault();ev.stopPropagation();
    showStop(ev.key==='Home'?0:ev.key==='End'?knots.length-1:i+(ev.key==='ArrowLeft'?-1:1),true)
   };
   stopTray.append(b)
  });
  knots.forEach((p,i)=>{
   const b=stopTray.children[i];b.style.setProperty('--shade',p.hex);b.title=p.pct+'%   '+p.hex+'   RGB '+p.rgb.join(', ');
   b.setAttribute('aria-label','色标 '+b.title)
  });
  showStop(selectedStop)
 }
 const stopText=()=>[
  a.title+' · 明度渐变   sRGB  /  8 bit',
  '输入色阶  '+[levelsState.black,levelsState.mid.toFixed(2),levelsState.white].join(' / '),
  '中点 50%   不透明度 100%   平滑度 0%   RGB 通道分段直线插值',
  '位置\tHEX\tR\tG\tB',...knots.map(p=>[p.pct+'%',p.hex,...p.rgb].join('\t'))
 ].join('\n');
 function saveStops(type){
  const csv=['位置百分比,HEX,R,G,B,中点百分比,不透明度百分比,平滑度百分比,黑场,中间调,白场',
   ...knots.map(p=>[p.pct,p.hex,...p.rgb,50,100,0,levelsState.black,levelsState.mid.toFixed(2),levelsState.white].join(','))].join('\r\n');
  const blob=type==='grd'?new Blob([makeGradientPreset('TY · '+a.title,knots)],{type:'application/octet-stream'}):new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob);startDownload(url,a.title+'-明度渐变.'+type);setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 q('#rfCopyStops').onclick=()=>{if(ready){flush();copy(stopText())}};
 q('#rfHex').onclick=()=>{if(ready)copy(knots[selectedStop].hex)};
 q('#rfChannels').onclick=()=>{if(ready)copy(knots[selectedStop].rgb.join(', '))};
 q('#rfStopList').onclick=()=>{
  if(!ready)return;flush();
  pop(panelHead('渐变参数','SlidersHorizontal')+`<div class="rfStopBody">
   <div class="rfStopTop"><strong>${e(a.title)}</strong><span>sRGB · ${knots.length} 个色标</span></div>
   <div class="rfLongRamp" style="background:linear-gradient(90deg,${knots.map(p=>p.hex+' '+p.pct+'%').join(',')})"></div>
   <div class="rfStopHead"><span>位置</span><span>HEX</span><span>RGB</span></div>
   <div class="rfStopRows">${knots.map((p,i)=>`<div class="rfStopRow ${i===selectedStop?'now':''}"><b>${p.pct}%</b><button data-sample="${i}" title="复制 HEX"><i style="background:${p.hex}"></i>${p.hex}</button><button data-triple="${i}" title="复制 RGB">${p.rgb.join(', ')}</button></div>`).join('')}</div>
   <p>中点 50%　不透明度 100%　平滑度 0%<br>输入色阶　${levelsState.black} / ${levelsState.mid.toFixed(2)} / ${levelsState.white}</p>
   <p>单击色值即可复制。PS 中可在「渐变」面板导入 GRD，在「渐变映射」调整图层选择它。色阶参数单独记录。</p>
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
  if(!rig)return;manualColors[i]=input.value.toUpperCase();rig.colors[i]=manualColors[i];updateRig();fast();queue('s')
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
 restoreRig.onclick=()=>{manual={};manualColors={};painting=-1;aiming=false;toolsState();queue('t')};
 expand.onclick=()=>{
  if(!ready)return;
  painting=-1;toolsState();pop(panelHead(e(a.title)+' · 试光'),'rfBigLight');panel.append(rigBlock);queue('s');
  panel.addEventListener('close',()=>{if(alive){slot.append(rigBlock);queue('s')}},{once:true})
 };
 const report=()=>[
  a.title+' · '+a.file,'白球试光参考估算 / 正交相机俯角 34° / 方位 0° 在正前方，正值向画面右侧',
  ...controls.map(([k,n,min,max,step,unit])=>n+' '+rig[k]+unit),
  names.map((n,i)=>n+' '+rig.colors[i]).join('   ')+'  (sRGB 色调)',
  '色阶  '+[levelsState.black,levelsState.mid.toFixed(2),levelsState.white].join(' / '),
  '画面配色  '+paletteHex.join('  '),stopText(),
  region?'分析区域（预览像素） '+[region.x,region.y,region.w,region.h].join(', '):'分析整张参考图',
  '相对光比与色彩参考，实际灯具参数需在目标场景中校准。'
 ].join('\n');
 $('#rfCopyRig',rigBlock).onclick=()=>{if(ready)copy(report())};
 $('#rfHelp',rigBlock).onclick=()=>{
  pop(panelHead('如何使用参考试光','Sun')+`<div class="pbody rfManual">
  <h3>观察明暗</h3><p>用黑白判断光比，明度分区将画面划成五档。分屏左边为原图，拖中线看调整前后。直方图灰色为输入，橙色为调整结果。蓝色与红色警示分别代表亮度到达 0 和 255。</p>
  <h3>提取颜色</h3><p>配色来自画面主要色群。明度渐变按从暗到亮的像素分组提色，随色阶联动。选择渐变映射，可把这组颜色重新映射到当前明度上。点渐变下方的色标可查看位置、HEX 和 RGB。「渐变参数」可复制整表或保存 GRD 预设与 CSV。点主光、环境或轮廓的名称，再点画面或色条取色。点击色块可手动调色。</p>
  <h3>观察光位</h3><p>最初的 20 张照片有逐张设置的建议光位。其余参考与框选区域根据亮区分布、局部高光和明暗反差估算。用「定位主光」点选或拖到画面内的光源，按它在画面上的位置和周围颜色给白球打光，松开确定。框选会重新估算光位和颜色。单张照片不能确定真实灯位，试光用于创作参考。</p>
  <p>横拖改方位，向上拖抬高灯位。方位 0° 是正前方，正值在右侧，±180° 为逆光。光源半角越大，半影越宽。主光 / 环境每增加 1 EV，环境光相对减半。颜色用于光源色调，亮度由光比和曝光控制。</p>
  <p>白球粗糙度 0.5，地面承影，相机俯角 34°。主光采用圆形远光近似，辅光和轮廓光用于塑造暗部与边缘。没有从照片生成真实全景 HDR。</p>
  <h3>快捷操作</h3><p>数字 1–4 切换视图，按住空格看原图，滚轮缩放，点击百分比适应窗口。左右键切换参考图。切图前可导出灵感板或复制参数。</p></div>`)
 };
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
  const g=c.getContext('2d');g.translate(c.width*.5,c.height*.5);g.rotate(turn*Math.PI/180);g.drawImage(src,-W*.5,-H*.5);return c
 }
 function board(){
  const c=document.createElement('canvas');c.width=1920;c.height=1200;
  const g=c.getContext('2d'),light=document.createElement('canvas');
  ATYLab.reference(light).draw(rig,false,[780,438]);
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function txt(str,x,y,size=24,col='#fafafa',max=800,bold=false){
   g.font=(bold?'600 ':'400 ')+size+'px "Microsoft YaHei",sans-serif';g.fillStyle=col;g.fillText(str,x,y,max)
  }
  rect(0,0,1920,1200,'#16171a');
  txt('TY    /    灯光参考',44,65,27,'#ff9c68',340,true);txt(a.title,408,66,34,'#fff',655,true);
  txt('白球试光    /    '+degrees()+'    ·    相对光位估算',1096,65,25,'#d0d0d4',760);
  const photo=oriented(processed),s=Math.min(1000/photo.width,958/photo.height);
  rect(44,104,1000,958,'#0c0d0f');
  g.drawImage(photo,44+(1000-photo.width*s)*.5,104+(958-photo.height*s)*.5,photo.width*s,photo.height*s);
  g.drawImage(light,1096,104);
  names.forEach((name,i)=>{
   const x=1096+i*260;rect(x,580,49,49,rig.colors[i]);txt(name,x+63,597,20,'#acafb6');txt(rig.colors[i],x+63,629,24)
  });
  controls.forEach(([k,n,min,max,step,unit],i)=>{
   const x=1096+(i%2)*399,y=698+Math.floor(i/2)*53;txt(n,x,y,23,'#a7aab3');txt(rig[k].toFixed(step===1?0:1)+unit,x+193,y,25,'#fafafa',175)
  });
  txt('画面配色',1096,869,24,'#ff9c68');const cw=780/swatches.length;
  paletteHex.forEach((col,i)=>{rect(1096+cw*i,890,cw-5,53,col);txt(col,1096+cw*i,972,19,'#dedee2',cw-6)});
  g.drawImage(gradientCanvas(),1096,1003,780,59);
  txt('明度渐变     /     暗部 → 高光',1096,1105,22,'#bcbdc6');
  txt(modes[mode]+'    ·    输入色阶  '+levelsState.black+' / '+levelsState.mid.toFixed(2)+' / '+levelsState.white+'    ·    '+(region?'局部分析':'整图分析'),44,1114,25,'#e2e2e5',980);
  txt(a.file,44,1157,19,'#a5a8b1',960);txt('方位 0° 在正前方，正值向右    ·    白球粗糙度 0.50    ·    俯角 34°',1096,1157,19,'#a5a8b1',765);
  return c
 }
 q('#rfPin').onclick=()=>{if(!ready)return;flush();ATYBoard.snapshot(a.title+' · '+modes[mode],oriented(processed))};
 q('#rfPinBall').onclick=()=>{
  if(!ready)return;
  flush();const snap=document.createElement('canvas');snap.width=960;snap.height=540;
  ATYLab.reference(snap).draw(rig,false,[960,540]);
  ATYBoard.snapshot(a.title+' · 试光 '+rig.az+'°',snap);if(panel.open)panel.close()
 };
 q('#rfExport').onclick=()=>{
  if(!ready)return;
  flush();
  pop(panelHead('导出创作参考','ArrowUpRight')+`<div class="pbody rfExports">
   <button data-out="card">${ic('LayoutGrid')}<span>灵感板 PNG<small>1920 × 1200 · 参考图、试光、配色与灯光参数</small></span></button>
   <button data-out="photo">${ic('Image')}<span>当前画面 PNG<small>${modes[mode]} · 完整预览尺寸，包含色阶和旋转</small></span></button>
   <button data-out="ramp">${ic('Palette')}<span>明度渐变 PNG<small>1024 × 32 · 从暗到亮的横向色带</small></span></button>
   <button data-out="grd">${ic('Download')}<span>Photoshop 渐变预设 GRD<small>${knots.length} 个色标 · 位置与颜色同步当前明度渐变</small></span></button>
   <button data-out="csv">${ic('SlidersHorizontal')}<span>渐变参数 CSV<small>位置、HEX、RGB、中点、不透明度和色阶</small></span></button>
   <button data-out="copy">${ic('Copy')}<span>复制灯光参数<small>光向、光比、色值、色阶与渐变色标</small></span></button>
   <button data-action="download" data-id="${a.id}">${ic('Download')}<span>${a.webPreview?"下载参考图 WebP":"下载原文件"}<small>${e(a.file)}</small></span></button></div>`);
  $$('[data-out]',panel).forEach(b=>b.onclick=()=>{
   const id=b.dataset.out;
   if(id==='grd'||id==='csv'){saveStops(id);panel.close();return}
   if(id==='copy'){copy(report());return}
   const savedClip=clipping;
   if(savedClip){clipping=false;tone()}
   try{
    const result=id==='card'?board():id==='ramp'?gradientCanvas():oriented(processed);
    saveCanvas(result,a.title+'-'+(id==='card'?'灯光灵感板':id==='ramp'?'明度渐变':modes[mode]));panel.close()
   }finally{if(savedClip){clipping=true;queue('t')}}
  })
 };
 const resize=new ResizeObserver(()=>queue('psh'));[photo,hist,ball].forEach(c=>resize.observe(c));
 const keyboard=ev=>{
  if(!alive||!view.open||panel.open||!ready||ev.target.closest('.compareBoard')||ev.target.matches('input,select,textarea')||ev.ctrlKey||ev.altKey||ev.metaKey)return;
  if(/^[1-4]$/.test(ev.key))setMode(+ev.key-1);
  if(ev.code==='Space'&&!ev.target.closest('button')){ev.preventDefault();actual=true;queue('p')}
 };
 const release=()=>{if(actual){actual=false;queue('p')}};
 document.addEventListener('keydown',keyboard);document.addEventListener('keyup',release);window.addEventListener('blur',release);
 function showPreviewFallback(err){
  if(!alive)return;
  ready=false;dissolve?.remove();cancelAnimationFrame(raf);
  const fallback=document.createElement('img');
  fallback.src=assetUrl(a);fallback.className='rfFallbackImg';fallback.alt=a.title;
  fallback.onerror=()=>{fallback.onerror=null;fallback.src=assetUrl(a,true)};
  fallback.style.transform='rotate('+turn+'deg)';
  q('.rfFrame').prepend(fallback);photo.hidden=true;
  for(const n of qa('.rfTools,.rfPhotoBar,.rfLevels,.rfColors,.rfRigSlot,#rfPin'))n.hidden=true;
  q('#rfExport').disabled=true;prompt.hidden=false;prompt.classList.add('rfWarning');
  const text=location.protocol==='file:'&&!window.ATY_FILES&&!a.custom?'当前仅显示图片。请检查 offline 文件夹是否完整，或双击「启动工作台.cmd」。':'当前仅显示图片。请重试分析或下载原图。';
  prompt.textContent=text;
  const retry=document.createElement('button');retry.textContent='重新分析';retry.onclick=()=>openDetail(a.id);prompt.append(retry);
  console.warn('参考图 '+a.id+' 分析未完成',err)
 }
 image.onload=()=>{
  if(!alive)return;
  try{
   const s=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight));
   W=source.width=processed.width=Math.max(1,Math.round(image.naturalWidth*s));H=source.height=processed.height=Math.max(1,Math.round(image.naturalHeight*s));
   const g=source.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,W,H);
   basePx=g.getImageData(0,0,W,H).data;
   out=processed.getContext('2d').createImageData(W,H);analyze();ready=true;toolsState();q('#rfExport').disabled=false;queue('t')
  }catch(err){showPreviewFallback(err)}
 };
 image.onerror=()=>showPreviewFallback(Error('预览解码失败'));
 canvasURL(a).then(url=>{if(alive)image.src=url},showPreviewFallback);
 return ()=>{
  alive=false;image.onload=image.onerror=null;resize.disconnect();cancelAnimationFrame(raf);clearTimeout(qualityTimer);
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

