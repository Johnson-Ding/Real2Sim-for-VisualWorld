export function courtyard(el,...args) {
  let release, cancelled=false
  const note=document.createElement('div')
  note.textContent='正在载入三维场景…'
  note.style.cssText='position:absolute;inset:42% 0 auto;text-align:center;color:white;text-shadow:0 1px 5px black;pointer-events:none'
  el.append(note)
  import('./space').then(module=>{
    if(cancelled)return
    release=module.courtyard(el,...args)
    note.remove()
  }).catch(error=>{
    note.textContent='场景载入失败，请返回重试'
    console.error(error)
  })
  return ()=>{cancelled=true;note.remove();release?.()}
}
