export const specials=[
 {title:'Live from My House',set:'news',roles:['Anchor 1','Anchor 2'],
  note:'Turn on Cam to sit at the desk. Read the fictional edition or load a bulletin.',
  chorus:['Our signal is coming through the pipes.','The neighbours have turned their chairs around.','We are receiving a second moon.','The phone lines are open.','The rain has reached the stairs.','Someone has unplugged the sea.'],
  lines:[
   [0,'Look just beyond the lens.','Live from my house. We begin with a rehearsal.','dial'],
   [0,'Read this as a matter of public record.','The stairs have voted to become a waterfall.'],
   [1,'Indicate a spot at the back of the room.','Visibility is poor near the curtains.'],
   [0,'Lower your voice.','And now, a report from inside the house.'],
   [1,'Describe one small thing you can actually see.','I can confirm the following with my own eyes…'],
   [0,'Wait for a signal from the ceiling.','That is all from us. Back to your house.','dial']
  ]},
 {title:'The Good Suit',set:'mirror',roles:['Self','Reflection'],
  note:'Daily affirmations · Your reflection answers. Each new line changes the fitting.',
  chorus:['My trousers have decided to forgive me.','I decline to become a monument.','I forgive the ceiling.','I grant myself the use of both hands.','My name fits again.','The key may stay under the mat.'],
  lines:[
   [0,'Look yourself in the eye.','My face has carried me through every meeting so far.','bell'],
   [1,'Adjust an imaginary tie.','It has never once asked for a lift home.'],
   [0,'Place your palm against the mirror.','Today I shall give the small, frightened animal inside my suit a window seat.'],
   [1,'Hold a door open.','I am allowed to leave a room while the piano is still playing.'],
   [0,'Begin to take off the suit.','I can be deeply loved and still need the afternoon off.'],
   [1,'Take the first part of the afternoon off.','Somewhere in this house is a chair that expects nothing of me.','bell']
  ]}
]
const clean=(s,n)=>typeof s==='string'?s.replace(/[\p{Cc}\p{Cf}<>]/gu,' ').replace(/\s+/g,' ').trim().slice(0,n):''
const recent=(v,now,hours)=>Number.isFinite(v)&&v>=now-hours*3600000&&v<=now+900000
export function checkEdition(input,now){
 const out={}
 if(input?.custom)out.custom=clean(input.custom,200)
 const h=input?.headline,w=input?.weather
 if(h&&recent(h.at,now,72)&&clean(h.title,180)&&clean(h.by,50)){
   out.headline={title:clean(h.title,180),by:clean(h.by,50),at:h.at}
 }
 if(w&&recent(w.at,now,3)&&clean(w.line,175))out.weather={line:clean(w.line,175),at:w.at}
 if(!out.custom&&!out.headline&&!out.weather)throw Error('No recent reports. Add a local story or try again.')
 return out
}
const stamp=at=>new Date(at).toISOString().slice(0,16).replace('T',' ')+' UTC'
export function edition(script,input){
 const {custom,headline,weather}=input
 const lines=script.lines.map(row=>row.slice())
 lines[0][2]='Live from my house. Here is our bulletin.'
 lines[1][2]=custom||(headline?'From '+headline.by+'. '+headline.title:'We go straight to the weather desk.')
 lines[2][2]=weather?.line||'No weather report on the wire. Here is what I can see from the window…'
 const note=[custom?'Local story · supplied by the director':headline?'Spaceflight News API · '+headline.by+' · '+stamp(headline.at):'',weather?'Open-Meteo · '+stamp(weather.at):''].filter(Boolean).join(' / ')
 lines[1][1]=note
 if(weather)lines[2][1]='Open-Meteo · '+stamp(weather.at)+' · Look straight into the camera.'
 return {...script,note,lines}
}
const condition=c=>c===0?'clear skies':c===1?'mostly clear skies':c===2?'a few clouds':c===3?'overcast skies':c<50?'fog':c<=57?'drizzle':c<=67?'rain':c<80?'snow':c<=82?'rain showers':c<=86?'snow showers':'thunderstorms'
async function read(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(8500),credentials:'omit',referrerPolicy:'no-referrer'})
 if(!r.ok)throw Error('Feed unavailable.')
 return r.json()
}
async function forecast(city){
 const data=await read('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(city)+'&count=1&language=en&format=json')
 const place=data.results?.[0]
 if(!place)throw Error('City unavailable.')
 const {current:w}=await read('https://api.open-meteo.com/v1/forecast?latitude='+Number(place.latitude)+'&longitude='+Number(place.longitude)+'&current=temperature_2m,weather_code,wind_speed_10m&timeformat=unixtime')
 if(![w.weather_code,w.temperature_2m,w.wind_speed_10m].every(Number.isFinite))throw Error('Missing weather')
 const location=[place.name,place.admin1!==place.name?place.admin1:null,place.country].filter(Boolean).join(', ')
 return {at:w.time*1000,line:`In ${location}, ${condition(w.weather_code)}. ${Math.round(w.temperature_2m)} degrees Celsius, or ${Math.round(32+1.8*w.temperature_2m)} Fahrenheit. Winds at ${Math.round(w.wind_speed_10m)} kilometres an hour.`}
}
async function desk(){
 const data=await read('https://api.spaceflightnewsapi.net/v4/articles/?limit=3')
 const item=data.results.find(x=>recent(Date.parse(x.published_at),Date.now(),72))
 if(!item)throw Error('No recent headlines.')
 return {at:Date.parse(item.published_at),title:item.title,by:item.news_site}
}
export async function fetchEdition(city,custom){
 const [weather,headline]=await Promise.all([city?forecast(city).catch(()=>null):null,custom?null:desk().catch(()=>null)])
 const result=checkEdition({custom,weather,headline},Date.now())
 return {result,notice:[city&&!result.weather?'No recent weather for this city.':'',!custom&&!result.headline?'No recent headline.':''].join(' ').trim()}
}
