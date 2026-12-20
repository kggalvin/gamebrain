// The same CC0 wireframe rig as Graphogram, served with this edition so
// opening a show does not depend on another site's availability.
import {portrait as head} from './portraits/people.js?v=e585a27fa6e7'
const seats=[1,2,4,3,5,1,7,8]
export function portrait(index=0){
  return head(index,undefined,seats[index],'wireframe')
}

// Keep the stage card legible when it is one of six tiles.
export function bureau(){
  return '<img class="bureau" src="./hmmms.svg" alt="">'
}
