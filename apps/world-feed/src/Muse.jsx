import {useState} from 'react'
import {stops} from './Travel'
import worlds from './routes.json'
import {timerText,places} from './activities'
import {imageUrl} from './data'
import {Trash2,ArrowUpRight,Search} from 'lucide-react'
export const location=r=>stops(worlds[r.city])[r.desk?1:r.order[Math.min(r.order.length-1,Math.floor(r.t/6))]].label
const activity=r=>r.desk?(r.desk.mode==='work'?'办公':'自习'):'漫游'
export function Muse({rows,visits,album,enter,remove,Memory,edit}){
 const [query,set]=useState(''),[pending,ask]=useState(null)
 const q=query.trim()
 const [group,select]=useState('时间')
 const matching=(city,text)=>{
  if(!q)return true
  const name=worlds[city].name
  const target=worlds.filter(w=>w.name.split(' · ').some(s=>q.includes(s)))
  if(target.length&&!target.includes(worlds[city]))return false
  const words=['办公','自习','漫游','示例','到访','线上','咖啡','书房','观景台','市集','花店','鲜果','旧照'].filter(w=>q.includes(w))
  if(/坐|座位|便笺/.test(q))words.push('座位')
  return (words.length||target.length)?words.every(w=>text.includes(w)):(name+text).includes(q)
 }
 const found=rows.filter(r=>matching(r.city,[activity(r),location(r),r.desk?'座位 '+r.desk.text:'',new Date(r.at).toLocaleDateString(),new Date(r.at).toISOString().slice(0,10),'线上'].join(' ')))
 const extra=[...visits,...album].filter(r=>matching(r.city,(r.id?'到访':'示例 旧照')+r.date+r.note+stops(worlds[r.city])[r.station].label))
 const groups=new Map()
 for(const r of found){
  const label=group==='时间'?new Date(r.at).toLocaleDateString():group==='地点'?worlds[r.city].name:activity(r)
  if(!groups.has(label))groups.set(label,[])
  groups.get(label).push(r)
 }
 return <div className="muse">
 <label className="query"><Search size={17}/><input type="search" value={q} placeholder="问 Muse，找地点、日期或活动" onChange={e=>set(e.target.value)}/>{q&&<button onClick={()=>set('')}>清空</button>}</label>
 <div className="suggest">{['上次在天目里坐哪儿','伦敦','旧照'].map(k=><button key={k} onClick={()=>set(k)}>{k}</button>)}</div>
 {found.length>0&&<><div className="lineup grouping"><strong>{q?'找到 '+found.length+' 条线上轨迹':'继续上次'}</strong>{['时间','地点','活动'].map(s=><button aria-pressed={group===s} key={s} onClick={()=>select(s)}>{s}</button>)}</div>
 {[...groups].map(([key,items])=><div key={key}><small className="day">{key}</small>{items.map(r=><div className="trace" key={r.at}>
 <button onClick={()=>enter(r)}><img src={imageUrl('space'+r.city)} alt=""/><div>
 <small>线上{activity(r)} · {new Date(r.at).toLocaleTimeString()}</small>
 <strong>{worlds[r.city].name.split(' · ')[1]} · {r.desk?places.garden.desk.name:location(r)}</strong>
 <small>{r.desk?(r.desk.text||'本地便笺')+' · '+timerText(r.desk.elapsed):'回到 '+r.t.toFixed(1)+' 秒处'}</small></div><ArrowUpRight size={15}/></button>
 <button aria-label="删除轨迹" onClick={()=>pending===r.at?remove(r):ask(r.at)}>{pending===r.at?'确认':<Trash2 size={15}/>}</button>
 </div>)}</div>)}</>}
 {extra.length>0&&<h3>{q?'相关到访与旧照':'再看一眼，曾经的旅行'}</h3>}
 {extra.map((r,i)=><Memory key={r.id||i} item={r} edit={edit} enter={enter}/>)}
 {!extra.length&&!found.length&&<p className="blank">没有相关轨迹。换一个地点或活动试试。</p>}
 </div>
}
