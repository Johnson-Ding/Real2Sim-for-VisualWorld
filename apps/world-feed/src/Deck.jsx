import {useState,useRef,useEffect} from 'react'
import {List,Cuboid,MapPin} from 'lucide-react'
import {imageUrl} from './data'
import {startTrip} from './Travel'
import worlds from './routes.json'

import {Pause,Play,ShoppingBag,MessageCircle,ChevronsLeftRight} from 'lucide-react'
import {offers} from './activities'
function Clip({world,theme,playing,register,onFail}){
 const ref=useRef()
 const file=world.id+'-'+theme+'.mp4'
 const [src,source]=useState(window.__videos?.[file])
 // A Blob remains seekable even on local static servers that ignore Range.
 useEffect(()=>{
  if(window.__videos)return
  let url,dead=false
  fetch('/video/'+file).then(response=>response.blob()).then(blob=>{
   if(!dead){url=URL.createObjectURL(blob);source(url)}
  }).catch(onFail)
  return ()=>{dead=true;if(url)URL.revokeObjectURL(url)}
 },[file])
 useEffect(()=>{
  const v=ref.current
  if(!src)return
  v.muted=true
  if(playing)v.play().catch(e=>{if(e.name!=='AbortError')onFail()})
  else v.pause()
 },[playing,src])
 return <video ref={el=>{ref.current=el;register(el)}} muted playsInline loop preload="auto"
 data-file={file} src={src}/>
}
export function Deck({index,setIndex,leave,enter,shop,comment,count,blocked,angle,setAngle}){
 const videos=useRef({}),[paused,pause]=useState(false)
 const video=(city=index,theme=angle)=>videos.current[city+'-'+theme]
 const sync=step=>{
  const target=Math.max(0,Math.min(2,angle+step))
  if(target!==angle){const time=video().currentTime;video(index,target).currentTime=time;el.current.dataset.sync=time}
  return target
 }
 const horizontal=step=>setAngle(sync(step))
 const current=useRef(index);current.current=index
 const el=useRef(),pointer=useRef(),suppress=useRef(false)
 const [drag,translate]=useState(null),[side,slide]=useState(null)
 const last=worlds.length-1
 const turn=direction=>setIndex(old=>Math.max(0,Math.min(last,old+direction)))
 useEffect(()=>{
  if(blocked)return
  let total=0,when=0,locked=false
  function wheel(e){
   if(e.ctrlKey)return
   e.preventDefault()
   const now=performance.now()
   if(now-when>175){total=0;locked=false}
   when=now
   if(locked||pointer.current)return
   const side=Math.abs(e.deltaX)>Math.abs(e.deltaY);total+=(side?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?500:1)
   if(Math.abs(total)>32){(side?horizontal:turn)(Math.sign(total));locked=true}
  }
  function key(e){
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')horizontal(e.key==='ArrowRight'?1:-1)
   if(e.key==='Escape')leave(current.current)
   if(['ArrowUp','ArrowDown','PageDown','PageUp'].includes(e.key)){
    e.preventDefault();turn(e.key.endsWith('Up')?-1:1)
   }
  }
  const node=el.current
  node.addEventListener('wheel',wheel,{passive:false})
  window.addEventListener('keydown',key)
  return ()=>{node.removeEventListener('wheel',wheel);window.removeEventListener('keydown',key)}
 },[blocked,index,angle])
 function down(e){
  if(!e.isPrimary||e.button!==0)return
  const target=e.target.closest('button')||e.currentTarget
  target.setPointerCapture(e.pointerId)
  pointer.current={x:e.clientX,y:e.clientY,id:e.pointerId}
  suppress.current=false
 }
 function move(e){
  const p=pointer.current
  if(!p||p.id!==e.pointerId)return
  const dy=e.clientY-p.y
  if(Math.hypot(e.clientX-p.x,dy)>7)suppress.current=true
  if(!p.axis&&Math.max(Math.abs(dy),Math.abs(e.clientX-p.x))>9)p.axis=Math.abs(dy)>Math.abs(e.clientX-p.x)?"y":"x"
  if(p.axis==="x"){
   const dx=e.clientX-p.x
   if(p.dir!==Math.sign(dx)){p.dir=Math.sign(dx);sync(-p.dir)}
   slide((!angle&&dx>0||angle===2&&dx<0)?dx*.14:dx)
  }
  if(p.axis==="y")translate((!index&&dy>0||index===last&&dy<0)?dy*.15:dy)
 }
 function end(e){
  const p=pointer.current
  if(!p||p.id!==e.pointerId)return
  const dy=e.clientY-p.y
  if(e.type==='pointerup'&&p.axis==='x'&&Math.abs(e.clientX-p.x)>34)horizontal(-Math.sign(e.clientX-p.x))
  if(e.type==='pointerup'&&p.axis==='y'&&Math.abs(dy)>38){
   suppress.current=true;turn(-Math.sign(dy))
  }
  pointer.current=null;translate(null);slide(null)
 }
 const next=index===last?index-1:index+1
 return <section ref={el} className="deck" data-index={index} data-angle={angle} aria-label="竖滑浏览" inert={blocked}
 onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
 onClickCapture={e=>{if(e.detail&&suppress.current){e.preventDefault();e.stopPropagation()}}}>
 <div className="slides" style={{transform:'translateY(calc('+(-index*100)+'% + '+(drag||0)+'px))',transition:drag===null?undefined:'none'}}>
 {worlds.map((w,city)=>{
  const theme=angle,track=w.tracks[theme],[region,name]=w.name.split(' · ')
  const open=()=>enter({...startTrip(city,theme),t:video().currentTime})
  return <article key={city} inert={index!==city}>
  <button className="full-photo" aria-label={paused?'播放视频':'暂停视频'} onClick={()=>pause(!paused)}>
  <div className="views" style={{transform:'translateX(calc('+(-angle*100)+'% + '+(side||0)+'px))',transition:side===null?undefined:'none'}}>
  {w.tracks.map((t,i)=><Clip key={i} world={w} theme={i} register={el=>videos.current[city+'-'+i]=el} playing={index===city&&angle===i&&!blocked&&!paused} onFail={()=>pause(true)}/>)}</div>
  {paused&&<Play size={48} fill="white"/>}</button>
  <div className="caption">
  <span><MapPin size={15}/>{region}　·　{track.steps[0].label}</span>
  <div className="lineup"><h2>{name}</h2></div>
  <p>{offers(w.id)}</p>
  </div></article>
 })}
 </div>
 <div className="rail">
 <button aria-label="进入 3D" onClick={()=>enter({...startTrip(index,angle),t:video().currentTime})}><Cuboid size={25}/><span>3D</span></button>
 <button aria-label="评论" onClick={()=>comment(index)}><MessageCircle size={25}/><span>{count}</span></button>
 <button aria-label="商品列表" onClick={()=>shop(index)}><ShoppingBag size={25}/></button>
 <button aria-label="列表" onClick={()=>leave(index)}><List size={25}/></button>
 </div>
 </section>
}
