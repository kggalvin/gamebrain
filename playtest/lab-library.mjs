// One browser, append-only versions. A version contains only the authored role.
import {validRole,dimensions} from './lab-take.mjs'

export const libraryKey='gamebrain.lab.characters.v1'
export const optional=['direction','history']

export function blankRole(){
  return {seat:0,name:'',scene:'',kit:{motive:'',voice:'',humor:2,mystery:2,intelligence:2}}
}

function snapshot({name,seat,scene,kit}){
  const fields=['motive','voice',...dimensions,...optional.filter(k=>kit[k])]
  return {name,seat,scene,kit:Object.fromEntries(fields.map(k=>[k,kit[k]]))}
}

export function compareRoles(a,b){
  const fields=['name','scene','motive','voice',...optional,...dimensions]
  const value=(role,k)=>role.kit[k]??role[k]??''
  return fields.filter(k=>value(a,k)!==value(b,k)).map(k=>({field:k,from:value(a,k),to:value(b,k)}))
}

export function sameRole(a,b){
  return !!a&&!!b&&a.seat===b.seat&&!compareRoles(a,b).length
}

export function versionAt(library,id,version){
  return library.find(item=>item.id===id)?.versions[version-1]
}

function validEntry(entry,index){
  return entry&&Number.isSafeInteger(entry.at)&&entry.at>0&&
    Number.isInteger(entry.parent)&&entry.parent>=0&&entry.parent<=index&&validRole(entry.role)
}

export function readLibrary(){
  const raw=localStorage.getItem(libraryKey)
  if(raw===null)return []
  const all=JSON.parse(raw)
  if(!Array.isArray(all)||!all.every(c=>typeof c?.id==='string'&&/^[\w-]{1,80}$/.test(c.id)&&
    Array.isArray(c.versions)&&c.versions.length&&c.versions.every(validEntry))||
    new Set(all.map(c=>c.id)).size!==all.length)throw Error('Unreadable character library.')
  return all
}

// Never overwrite changes from another tab or mutate the in-memory copy on failure.
function write(previous,next){
  if(JSON.stringify(readLibrary())!==JSON.stringify(previous)){
    throw Error('Library changed. Reload this page before saving.')
  }
  if(next.length)localStorage.setItem(libraryKey,JSON.stringify(next))
  else localStorage.removeItem(libraryKey)
  return next
}

export function saveRole(library,role,id='',parent=0){
  if(!validRole(role))throw Error('Invalid character.')
  const old=library.find(item=>item.id===id)
  if(id&&!versionAt(library,id,parent))throw Error('Missing version.')
  const entry={at:Date.now(),parent:id?parent:0,role:snapshot(role)}
  const character={id:id||crypto.randomUUID(),versions:[...(old?.versions??[]),entry]}
  return write(library,[character,...library.filter(item=>item!==old)])
}

export function deleteRole(library,id){
  return write(library,library.filter(item=>item.id!==id))
}
