// The eight starting roles share settings across games. Saved Lab characters
// get their own IDs. Model and voice aliases belong to one pairing only.
import {connection, listModels} from './ai.js?v=lab2'
import {parseTalk, defaultTalk, validModelId} from '../graphogram/talk.mjs?v=profile1'
import {defaultCast, assignVoice, shuffleCast} from '../graphogram/voice-cast.mjs'

const key='gamebrain.characters.tuning.v1'
export const speeds=['deliberate','balanced','quick']
export const voiceDefaults={speed:1,stability:.5,similarity_boost:.75,style:0,use_speaker_boost:true}
const between=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
const number=(n,min,max,fallback)=>Number.isInteger(n)&&between(n,min,max)?n:fallback
function tuning(source={},fallback=parseTalk(defaultTalk)){
  const settings={}
  for(const [name,value] of Object.entries(source.settings||{})){
    if(!Object.hasOwn(voiceDefaults,name))continue
    if(name==='use_speaker_boost'?typeof value==='boolean':
       name==='speed'?between(value,.7,1.2):between(value,0,1))settings[name]=value
  }
  return {words:number(source.words,8,80,fallback.words),speed:number(source.speed,1,3,fallback.speed),
    range:number(source.range,1,3,fallback.range),tone:number(source.tone,1,5,3),settings}
}

export function dialogue(p){
  const model=p.model||speeds[p.speed-1]
  const length=p.words<=12?1:p.words<=21?2:3
  return {talk:[length,p.speed,p.range].join(':'),profile:{words:p.words,tone:p.tone,model}}
}

function read(storage){
  try{return JSON.parse(globalThis[storage].getItem(key))||{}}catch{return {}}
}
function write(storage,data){
  try{globalThis[storage].setItem(key,JSON.stringify(data));return true}catch{return false}
}
export class CharacterProfiles {
  constructor(){
    this.saved=read('localStorage')
    if(typeof this.saved!=='object'||Array.isArray(this.saved))this.saved={}
    try{this.legacy=parseTalk(localStorage.getItem('gamebrain.graphogram.talk.v1'))}catch{}
    this.refresh()
  }
  refresh(){
    const link=connection()
    if(this.initialized&&this.link?.code===link?.code&&this.link?.url===link?.url)return
    const changed=this.initialized&&this.link?.code!==link?.code
    this.initialized=true
    this.link=link
    this.models=[]
    this.presets={}
    this.voices=[]
    this.request=null
    const session=read('sessionStorage')
    this.session=link&&!changed&&session.until===link.until&&session.url===link.url&&session.roles&&
      typeof session.roles==='object'?session:{url:link?.url,until:link?.until,roles:{}}
  }
  async discover(){
    this.refresh()
    const {link}=this
    if(!link)return
    if(this.request&&Date.now()<this.expiry)return this.request
    this.expiry=Date.now()+60000
    this.request=listModels().then(({models,presets})=>{
      if(this.link!==link)return
      this.models=[...new Set(models.filter(validModelId))].sort()
      this.presets=presets
      this.session.supported=true
      write('sessionStorage',this.session)
    }).catch(()=>{
      if(this.link===link)this.request=null
    })
    return this.request
  }
  get supported(){return !!this.session.supported}
  setVoices(voices){
    this.refresh()
    this.voices=voices
    const cast=this.session.cast
    if(!Array.isArray(cast)||cast.length!==8||cast.some(id=>!voices.some(v=>v.id===id))||
       (voices.length>=8&&new Set(cast).size!==8))this.session.cast=defaultCast(voices,8)
  }
  get(id){
    this.refresh()
    const current=this.session.roles[id]
    const model=validModelId(current?.model)?current.model:''
    const voice=typeof id==='number'?this.session.cast?.[id]:current?.voice
    return {...tuning(this.saved[id]||{},this.legacy||undefined),model,
      voice:this.voices.some(v=>v.id===voice)?voice:''}
  }
  save(id,p){
    this.refresh()
    this.saved[id]=tuning(p)
    const model=validModelId(p.model)?p.model:''
    const voice=this.voices.find(v=>v.id===p.voice)?.id||''
    this.session.roles[id]=typeof id==='number'?{model}:{model,voice}
    if(voice&&typeof id==='number')this.session.cast=assignVoice(this.session.cast,id,voice,this.voices)
    const stored=write('localStorage',this.saved)
    return (!this.link||write('sessionStorage',this.session))&&stored
  }
  forget(id){
    delete this.saved[id]
    delete this.session.roles[id]
    write('localStorage',this.saved)
    if(this.link)write('sessionStorage',this.session)
  }
  resetDraft(){
    delete this.saved.draft
    delete this.session.roles.draft
  }
  draft(ids){
    const profiles=ids.map(id=>this.get(id)),link=this.link
    const cast=(next)=>next.forEach((voice,i)=>profiles[i].voice=voice)
    const all=()=>profiles.map(p=>p.voice)
    return {profiles,
      assign:(i,id)=>{
        if(ids.length===8)cast(assignVoice(all(),i,id,this.voices))
        else profiles[i].voice=id
      },
      shuffle:()=>cast(shuffleCast(all(),this.voices)),
      reset:i=>Object.assign(profiles[i],tuning(),{model:''}),
      save:()=>{
        this.refresh()
        return this.link===link&&ids.map((id,i)=>this.save(id,profiles[i])).every(Boolean)
      }}
  }
}
