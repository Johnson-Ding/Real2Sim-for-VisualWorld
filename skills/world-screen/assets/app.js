'use strict';
const $=id=>document.getElementById(id);
const embedded=window.tide, intro=$('intro'), film=$('film'), detail=$('detail'),cinema=$('cinema');
let data, selected, muted=false, submitting=false, follow=false, poll, view='cover', pendingKey;
const namespace='tideline-03:', seen=namespace+'opening';
const stages={queued:'订单已排队',checking:'正在检查本机资源',preparing:'正在准备导片',submitted:'已提交本机生成任务',running:'正在本机生成',encoding:'正在合成音画',verifying:'正在校验影片'};
const source=mode=>mode==='wan'?'本机生成':'预渲染回放';
const role=id=>data.roles.find(r=>r.id===id);
const setView=name=>{view=document.body.dataset.view=name};
const keyFor=id=>namespace+'unlock:'+id;
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
function localState(){
 const roles=embedded.roles.map(r=>({...r,order:read(keyFor(r.id))==='USD:900'?{status:'ready',source:'local'}:{}}));
 return {roles,mode:'local',version:embedded.version,balance:2700-900*roles.filter(r=>r.order.status).length};
}
async function api(url,body){
 const res=await fetch('/api/'+url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
 const out=await res.json();
 if(!res.ok)throw new Error(out.error||'连接中断，请重试。');
 return out;
}
function draw(){
 $('source').textContent=source(data.mode);
 $('spots').replaceChildren();$('list').replaceChildren();
 data.roles.forEach((r,i)=>{
  const s=r.order.status, label=s==='ready'?'免费回看':stages[s]?'处理中':'US$9 / 视角';
  const n=document.createElement('span');n.className='marker';n.textContent='0'+(i+1);
  const tag=document.createElement('span');tag.className='tag';
  for(const [type,value] of [['b',r.name],['span',r.job],['em',label],['i',r.hook]]){
   const el=document.createElement(type);el.textContent=value;tag.append(el);
  }
  for(const isSpot of [true,false]){
   const b=document.createElement('button');b.className=isSpot?'spot':'row';b.dataset.id=r.id;
   b.setAttribute('aria-label',[r.name,r.job,r.hook,label].join('，'));
   if(isSpot){b.style.left=r.anchor[0]*100+'%';b.style.top=r.anchor[1]*100+'%'}
   b.append(n.cloneNode(true),tag.cloneNode(true));b.onclick=()=>choose(r.id);
   $(isSpot?'spots':'list').append(b);
  }
 });
}
async function refresh(){
 clearTimeout(poll);
 const next=embedded?localState():await api('state');
 const change=JSON.stringify(next)!==JSON.stringify(data);
 data=next;
 if(view!=='choice')return;
 if(change)draw();
 if(detail.open&&!submitting){
  const s=role(selected).order.status;
  if(s==='ready'&&follow)return watch();
  if(change){if(s==='failed')pendingKey=null;describe();}
 }
 if(data.roles.some(r=>stages[r.order.status]))poll=setTimeout(sync,550);
}
async function sync(){
 try{await refresh();$('notice').textContent=''}
 catch{$('notice').textContent='连接中断，正在核对解锁记录…';poll=setTimeout(sync,1800)}
}
function arrive(){
 intro.pause();setView('choice');$('cover').hidden=$('transport').hidden=intro.hidden=true;
 $('room').hidden=$('choice').hidden=$('again').hidden=$('list').hidden=false;
 data=null;sync();
}
intro.onerror=()=>{if(view==='opening')$('notice').textContent='无法播放开场，请检查 MP4 文件或重新加载。'};
intro.onended=()=>{
 if(view==='opening'&&intro.duration>=14.99&&intro.played.length===1&&intro.played.start(0)<.15&&intro.played.end(0)>14.9){
  try{localStorage.setItem(seen,'yes')}catch{}
  arrive();
 }else begin();
};
async function begin(){
 clearTimeout(poll);setView('opening');intro.hidden=$('transport').hidden=false;
 $('cover').hidden=$('room').hidden=$('choice').hidden=$('again').hidden=$('list').hidden=true;
 $('spots').replaceChildren();$('list').replaceChildren();$('notice').textContent='';
 scrollTo(0,0);intro.currentTime=0;
 try{await intro.play()}catch{$('notice').textContent='开场未能播放，请检查浏览器的 MP4 权限后重试。'}
}
$('start').onclick=$('again').onclick=begin;
$('audio').onclick=()=>{
 muted=!muted;intro.muted=film.muted=muted;
 $('audio').classList.toggle('muted',muted);
 $('audio').querySelector('span').textContent=muted?'声音关':'声音开';
 $('audio').setAttribute('aria-label',muted?'开启声音':'静音');
};
$('pause').onclick=()=>intro.paused?intro.play().catch(begin):intro.pause();
intro.onplay=intro.onpause=()=>{$('pause').textContent=intro.paused?'▶':'Ⅱ';$('pause').setAttribute('aria-label',intro.paused?'继续开场':'暂停开场')};
intro.ontimeupdate=()=>{
 $('track').firstElementChild.style.width=Math.min(100,intro.currentTime/15*100)+'%';
 $('transport').querySelector('time').textContent='00:'+String(Math.floor(intro.currentTime)).padStart(2,'0')+' / 00:15';
};
function choose(id){
 if(submitting||view!=='choice')return;
 selected=id;pendingKey=null;follow=false;
 if(embedded)data=localState();
 describe();detail.showModal();sync();
}
function describe(){
 const r=role(selected),s=r.order.status,ready=s==='ready',running=!!stages[s],mode=ready||running?r.order.source:data.mode;
 $('kind').textContent=source(mode)+'　 /　 00:30';
 $('person').textContent=r.name+' · '+r.job;
 $('hook').textContent=r.hook;
 $('bill').firstElementChild.textContent=ready?'已解锁':running?'已确认 · 单视角':'仅解锁'+r.name+'的视角';
 $('bill').lastElementChild.textContent=ready?'免费回看':'US$9';
 $('terms').textContent='测试模式，不会真实收费。'+(ready?'可反复观看。':running?'失败自动退回 US$9。':('确认后模拟扣款，回看免费，其他视角另购。'+(mode==='wan'?'生成失败自动退款。':'')));
 $('status').textContent=stages[s]||(s==='failed'?'处理失败，US$9 已退回。可重新确认。':'');
 $('pay').disabled=running||submitting;
 $('pay').textContent=ready?'▶　免费回看':running?'完成后自动播放':(mode==='wan'?'确认生成':'确认解锁')+'　US$9';
 $('cancel').textContent=running||ready?'返回选人':'取消';
 if(running)follow=true;
}
detail.onclose=()=>{follow=false};
detail.oncancel=e=>{if(submitting)e.preventDefault()};
async function offlineUnlock(r){
 // The file edition stores one receipt per role. No funds move before media validation.
 const raw=atob(embedded.clips[r.id]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
 if(crypto.subtle){
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==r.sha256)throw new Error('影片校验失败，未扣款。');
 }
 const probe=document.createElement('video');
 probe.preload='auto';probe.muted=true;probe.playsInline=true;
 const url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
 try{
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error('影片加载超时，未扣款。')),12000);
   probe.oncanplay=()=>{clearTimeout(timer);resolve()};
   probe.onerror=()=>{clearTimeout(timer);reject(new Error('影片无法读取，未扣款。'))};
   probe.src=url;probe.load();
  });
  try{localStorage.setItem(keyFor(r.id),'USD:900')}catch{throw new Error('无法保存解锁记录，未扣款。请允许本地存储。')}
 }finally{probe.removeAttribute('src');probe.load();URL.revokeObjectURL(url)}
}
$('pay').onclick=async()=>{
 if(submitting)return;
 const r=role(selected);
 if(r.order.status==='ready')return watch();
 if(stages[r.order.status])return;
 submitting=true;follow=true;$('pay').disabled=$('cancel').disabled=detail.querySelector('.x').disabled=true;
 clearTimeout(poll);
 try{
  if(embedded)await offlineUnlock(r);
  else{
   pendingKey=pendingKey||crypto.randomUUID();
   await api('order',{role:r.id,key:pendingKey,version:data.version,price:900,currency:'USD',confirm:true});
  }
  await refresh();pendingKey=null;
  if(role(selected).order.status==='ready')watch();
  else describe();
 }catch(e){
  follow=false;$('status').textContent=e instanceof TypeError?'连接中断，请重新核对订单。重试不会重复扣款。':e.message;
  if(!embedded)poll=setTimeout(sync,1500);
 }finally{
  submitting=false;$('cancel').disabled=detail.querySelector('.x').disabled=false;
  $('pay').disabled=!!stages[role(selected).order.status];
 }
};
function watch(){
 const r=role(selected);if(r.order.status!=='ready'||!detail.open)return;
 detail.close();$('watching').textContent=r.name+' · '+r.job;
 $('filmnote').textContent=source(r.order.source)+'　/　已解锁，回看免费';
 film.muted=muted;film.src=embedded?'data:video/mp4;base64,'+embedded.clips[r.id]:'/play/'+r.order.id+'.mp4';
 cinema.showModal();film.play().catch(()=>{if(cinema.open)$('filmnote').textContent='请点击影片中的播放按钮。'});
}
film.onerror=async()=>{
 if(!cinema.open)return;
 $('filmnote').textContent='无法播放，请检查连接后免费重试。';
 if(!embedded)try{
  await refresh();
  if(role(selected).order.status==='failed')$('filmnote').textContent='影片损坏，US$9 已退回。';
 }catch{}
};
$('back').onclick=()=>cinema.close();
cinema.onclose=()=>{film.pause();film.removeAttribute('src');film.load();sync()};
window.addEventListener('storage',()=>{if(view==='choice')sync()});
if(read(seen)==='yes')arrive();
