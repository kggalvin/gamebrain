// Keep links flat, retain each runtime's own relative asset paths.
import { readFileSync,writeFileSync } from 'node:fs'
const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
function entry(name,html,base) {
 if(base) html=html.replace('<head>',`<head>\n<base href="../${base}/">`)
 html=html.replaceAll('← gamebrain','← Play Test').replaceAll('>gamebrain</a>','>Play Test</a>')
  .replaceAll('href="../graphogram/games/"','href="../playtest/"')
  .replaceAll('href="../../graphogram/games/"','href="../../playtest/"')
 if(html.includes('src="./show.js') || name==='mafia' || name==='shape-tag')
  html=html.replace('</body>',`<script type="module" src="${name==='mafia'?'./':name==='shape-tag'?'../../playtest/':'../playtest/'}cues.js"></script>\n</body>`)
 const file=new URL('../playtest/'+name+'.html',import.meta.url)
 if(process.argv.includes('--check')) {
   if(read('playtest/'+name+'.html')!==html) throw Error('Refresh '+name+' with npm run entries')
 } else writeFileSync(file,html)
}
entry('graphogram',read('graphogram/index.html').replaceAll('href="./games/"','href="../playtest/"').replaceAll('title="gamebrain"','title="Play Test"').replace('Back to gamebrain','Back to Play Test'),'graphogram')
entry('shape-tag',read('graphogram/shape-tag/index.html').replace('href="../games/"','href="../../playtest/"'),'graphogram/shape-tag')
entry('outta-body',read('sherlock-hums/lab/index.html'),'sherlock-hums/lab')
for(const id of ['mafia','improv']){
 const html=read('sherlock-hums/lab/'+id+'.html').replace(/(src|href)="([^"]+)"/g,(_,attr,url)=>{
   const from=new URL(url,'https://gamebrain.test/sherlock-hums/lab/').pathname
   return attr+'="'+(from==='/graphogram/games/'||from==='/playtest/'?'./':'..'+from)+'"'
 })
 entry(id,html)
}
const wire=read('sherlock-hums/wireframe.html').replace(/<script>\s*const legacy=[\s\S]*?<\/script>/,'').replace('<a href="./">Original edition ↗</a>','')
entry('sherlock-hmmms',wire,'sherlock-hums')
entry('ant-farm',wire.replace('data-wire>','data-wire data-ants>').replace('href="./hmmms.svg"','href="../graphogram/games/trail.svg"')
 .replace('Sherlock Hmmms','Ant Farm').replace('<body>','<body class="antHome">')
 .replace(/<h1 id="showname">.*<\/h1>/,'<h1 id="showname"><span>Ant Farm</span></h1>')
 .replace('Host a show','Host').replace('data-rate="hmm"','data-rate="trail"')
 .replace('<button id="playClip"','<button hidden id="playClip"'),'sherlock-hums')
for(const id of ['sticky-fingers','marionettes','over-your-shoulder','cold-read','chatbots','pirate-choir','borrowed-voices']){
 entry(id,read('graphogram/games/'+id+'.html').replace('<base href="../../sherlock-hums/">','<base href="../sherlock-hums/">')
   .replace(/<body data-tagline="[^"]*">/,`<body ${id==='cold-read'?'class="filmHome" ':''}data-tagline="1–8 players">`))
}
