// A saved preference can replace person segmentation with green keying.
// It can never disable the mask or store frames.
const key='gamebrain.mask.v1'
export const maskDefaults=Object.freeze({mode:'person',threshold:45,softness:20,despill:true})
const valid=x=>x&&['person','green'].includes(x.mode)&&
  Number.isInteger(x.threshold)&&x.threshold>=5&&x.threshold<=180&&
  Number.isInteger(x.softness)&&x.softness>=1&&x.softness<=80&&
  typeof x.despill==='boolean'

export function readMask(){
  try{
    const data=JSON.parse(localStorage.getItem(key))
    return valid(data)?data:null
  }catch{return null}
}

export function saveMask(settings){
  try{
    if(settings===null)localStorage.removeItem(key)
    else {
      if(!valid(settings))return false
      const {mode,threshold,softness,despill}=settings
      localStorage.setItem(key,JSON.stringify({mode,threshold,softness,despill}))
    }
    return true
  }catch{return false}
}

// The edge fades where green exceeds the stronger of red and blue.
// Despill keeps that green cast off semi-transparent edges.
export function keyGreen(data,{threshold,softness,despill}){
  const lower=threshold-softness/2
  for(let i=0;i<data.length;i+=4){
    const base=Math.max(data[i],data[i+2]),excess=data[i+1]-base
    if(excess<=0||excess<=lower)continue
    const fraction=Math.min(1,(excess-lower)/softness)
    data[i+3]=Math.round(data[i+3]*(1-fraction))
    if(despill)data[i+1]=base
  }
  return data
}
