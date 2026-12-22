const padId=n=>Number.isInteger(n)&&n>=0&&n<8
const roster=ids=>Array.isArray(ids)&&ids.length>0&&ids.length<=6&&
  new Set(ids).size===ids.length&&[...ids].every(id=>typeof id==='string'&&/^[\w-]{1,64}$/.test(id))

export function validParade(game){
  if(!game||typeof game!=='object'||Array.isArray(game))return false
  const {phase,sequence,progress,lives,turn,ids,revision}=game
  if(!roster(ids)||!ids.includes(turn)||!Number.isSafeInteger(revision)||revision<0||
    !Array.isArray(sequence)||!sequence.length||sequence.length>8||![...sequence].every(padId)||
    !Number.isInteger(progress)||progress<0||!Number.isInteger(lives)||lives<0||lives>3)return false
  if(lives===0)return phase==='lost'&&progress===0
  if(phase==='repeat')return progress<sequence.length
  if(phase==='add')return sequence.length<8&&progress===sequence.length
  return phase==='won'&&sequence.length===8&&progress===8
}

export function newParade(ids,firstPad){
  if(!roster(ids)||!padId(firstPad))return null
  return {phase:'repeat',sequence:[firstPad],progress:0,lives:3,turn:ids[0],ids:[...ids],revision:0}
}

export function advance(game,id,pad){
  if(!validParade(game)||game.turn!==id||!padId(pad))return game
  const {phase,sequence,progress,lives,ids,revision}=game
  if(phase==='won'||phase==='lost'||revision===Number.MAX_SAFE_INTEGER)return game
  const next={...game,revision:revision+1}
  if(phase==='add'){
    next.sequence=[...sequence,pad]
    next.progress=0
    next.phase='repeat'
    next.turn=ids[(ids.indexOf(id)+1)%ids.length]
  }else if(pad!==sequence[progress]){
    next.progress=0
    next.lives=lives-1
    if(!next.lives)next.phase='lost'
  }else{
    next.progress++
    if(next.progress===sequence.length)next.phase=sequence.length===8?'won':'add'
  }
  return next
}

export function reSeat(game,ids){
  if(!validParade(game)||!roster(ids)||game.revision===Number.MAX_SAFE_INTEGER)return game
  const old=game.ids
  if(ids.length===old.length&&ids.every((id,i)=>id===old[i]))return game
  const next={...game,ids:[...ids],revision:game.revision+1}
  if(!ids.includes(game.turn)){
    // Follow the old turn order, skipping anyone else who left in the same update.
    const i=old.indexOf(game.turn)
    next.turn=[...old.slice(i+1),...old.slice(0,i)].find(id=>ids.includes(id))??ids[0]
    if(game.phase==='repeat'||game.phase==='add'){
      next.phase='repeat'
      next.progress=0
    }
  }
  return next
}
