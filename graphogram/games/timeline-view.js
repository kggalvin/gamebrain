import {createLog,logs,deleteLog,playerTitle,eventRow,recordingDetail} from './timeline.js?v=2'
import {download} from './responses.js?v=3'
import {mountRecorder} from '../../playtest/recorder.js'

const $=id=>document.getElementById(id)
const session=$('session'),player=$('player'),list=$('eventsList')
let active,recorder,selected
const date=at=>new Date(at).toLocaleString()
function render(){
  const events=selected.events
  const ids=Array.from(new Set(events.map(e=>e.player)))
  if(!player.options.length||[...player.options].slice(1).map(o=>o.value).join(',')!==ids.join(',')){
    const previous=player.value
    player.replaceChildren(new Option('All players',''),...ids.map(id=>new Option(playerTitle(id),id,false,id===previous)))
  }
  const rows=events.filter(e=>!player.value||player.value===e.player)
  $('logCount').textContent=rows.length+' events'
  $('saveLog').disabled=!rows.length
  $('deleteLog').disabled=selected===active?.log
  const bottom=list.scrollTop+list.clientHeight>=list.scrollHeight-12
  list.replaceChildren(...rows.slice(-200).map(row=>{
    const li=document.createElement('li')
    for(const [tag,value] of [['time',new Date(row.at).toLocaleTimeString()],['strong',playerTitle(row.player)],['b',row.title],['span',row.type],['div',row.detail]]){
      const el=document.createElement(tag)
      el.textContent=value
      li.append(el)
    }
    return li
  }))
  $('logNotice').textContent=!rows.length?'Waiting for players to share events.':rows.length>200?'Showing the last 200 events. The download includes all matching events.':''
  if(bottom)list.scrollTop=list.scrollHeight
}
function refresh(id){
  let all
  try{all=logs()}catch{return}
  if(active)all=[active.log,...all.filter(s=>s.id!==active.log.id)]
  selected=all.find(s=>s.id===id)||all[0]
  $('timeline').hidden=!selected
  if(!selected)return
  session.replaceChildren(...all.map(log=>new Option((log===active?.log?'Live · ':'')+date(log.started),log.id,false,log===selected)))
  player.value=''
  render()
}
session.onchange=()=>refresh(session.value)
player.onchange=render
$('saveLog').onclick=()=>download('game-deck-events.json',{...selected,events:selected.events.filter(e=>!player.value||player.value===e.player)})
$('deleteLog').onclick=()=>{
  if(selected===active?.log||!confirm('Delete this entire timeline from this browser? Downloaded copies will remain.'))return
  deleteLog(selected.id)
  refresh()
}

function changed(){
  if(selected!==active?.log)return
  if(!changed.timer)changed.timer=setTimeout(()=>{changed.timer=0;if(selected)render()},120)
}
function save(run){
  try{return run()}
  catch(error){$('logNotice').textContent=error.message;return false}
}
export function beginTimeline(enabled){
  if(enabled&&!active)active=createLog()
  if(!recorder)recorder=mountRecorder($('recorder'),event=>{
    if(active&&save(()=>active.add(eventRow({game:'lobby',type:'recording',detail:recordingDetail(event)},'host',false))))changed()
  })
  refresh()
  if(!active)return
  const target=active
  return hello=>{
    const accept=save(()=>target.connect(hello,changed))
    if(accept)return msg=>save(()=>accept(msg))
  }
}
export function endTimeline(){
  recorder?.close()
  recorder=null
  active?.close()
  active=null
  refresh()
}
refresh()
