// Render the requests themselves, never a player's data or a gateway trace.
import {readFileSync,writeFileSync} from 'node:fs'
import {prepare,cueRoles} from '../server/prompts.mjs'
import {agentNames} from '../graphogram/agents.js'
import {defaultKit,kitSkill} from '../playtest/character-kit.mjs'
import {characters} from '../graphogram/characters.mjs'
import {actorSkill,cast,continuity} from '../server/performance.mjs'
import {stageDirection,localDirection} from '../graphogram/conversation.js'
import {defaultTalk,parseTalk,chatStyles,chatContext} from '../graphogram/talk.mjs'
import {brief,summarize} from '../graphogram/games/signals.js'
import {turnInput,browserPrompt} from '../sherlock-hums/lab/improv.js'
import {cards} from '../sherlock-hums/lab/improv-cards.mjs'

const lines=[]
const add=(...items)=>lines.push(...items)
const code=str=>'```\n'+str+'\n```'
const request=(task,input)=>prepare({task,input})
function entry(name,task,input,note){
 const {messages,temperature,max_tokens}=request(task,input)
 add('## '+name, note, 'Task `'+task+'` · Temperature '+temperature+' · '+max_tokens+' output tokens',
     '> '+messages[0].content,code(messages[1].content))
}
add('# Game Deck · Model prompts',
 '[Original prompts](prompts-original.md) · [Historical scripts with spoilers](game-scripts.md) · [Character rehearsal plan](character-rehearsal.md) · [Blind trials](agent-lab.md)',
 'Each blockquote gives system text. Code blocks show the matching user message with illustrative values. Inputs shown here are fictional. The adapter appends its data handling instructions to every system message. Local browser models have separate directions. Token limits and temperatures are defaults. Some routes omit temperature and reserve extra tokens for reasoning.',
 '## Where the models enter',
 '- **Graphogram** uses a paired model for conversation or a small browser model for replies. Puzzle clues are written and shown silently.',
 '- **Improv Studio** and **The Understudy** in outta body share the same partner. The exercise library has 48 built-in cards and accepts player additions.',
 '- **Semantic Systems** asks for a reading of a single finished line. Its immediate response uses local text rules. Browser speech recognition has no Game Brain text prompt.',
 '- **Dunno** asks for an aside after a reveal. The deck determines the question, options, correct answer and points.',
 '- **Sherlock Hmmms, Ant Farm, Cold Read, Shape Tag, Mafia, Over Your Shoulder, Just Between Us Chatbots, Pirate Choir and Borrowed Voices** use an optional AI cue. Sherlock, Over Your Shoulder, Just Between Us Chatbots and Pirate Choir can also generate speech for the public phase. Cold Read retains its authored dialogue.',
 '- **Green Screen, Charades, Sticky Fingers, Marionettes** and the other eleven **outta body** studies have no chat model request in this edition. Camera tracking and voice playback can run without a dialogue model.',
 '- **Witches Brew** opens [an external instrument](https://morphazoid.com/witch.html). Game Deck passes no prompt.',
 '- **Character Lab** performs one edited part and optionally rates the recent take. Player ratings and requested dial levels stay out of the critic input.',
 '- **Results** sends an aggregate design brief on request.')
{
 const opening={seat:'0',moment:'opening',text:'',previous:'',talk:defaultTalk,context:chatContext({count:4,angle:90},true,0,1)}
 entry('Graphogram · paired chat','character',opening,
   'Each portrait has a conversational style. This opening uses '+agentNames[0]+' and the default settings. The browser supplies a topic and public details about the seats. The model writes the question.')
 const words=[1,2,3].map(length=>parseTalk(length+':3:1').words)
 add('### Conversation settings',
   'The browser sends `talk` as `length:speed:range`. The default is `'+defaultTalk+'`. The adapter checks the levels, chooses the prompt and token budget, then removes `talk` from the user message. Speed sets a preference among available paired models. The browser shortens replies that exceed the word limit.',
   ['| Setting | 1 | 2 | 3 |','|---|---|---|---|',
    '| Maximum words per reply | '+words.join(' | ')+' |',
    '| Response speed | Deliberate | Balanced | Quick |',
    '| Topic range | Stay on topic | Related | Explore |'].join('\n'),
   '### Portrait styles',
   ['| Seat | Portrait | Direction |','|---|---|---|',...chatStyles.map((style,i)=>'| '+i+' | '+agentNames[i]+' | '+style+' |')].join('\n'),
   '### Silent turns',
   'A movement or hum sends a gesture with empty text. The context describes the event.',
   code(request('character',{...opening,moment:'gesture',previous:'What sound makes you turn the volume up?',context:chatContext({count:4,angle:90,hum:true},false,0,1)}).messages[1].content))
 const previous='What do you miss about your old camera?'
 const text='The click of the shutter. My phone is too quiet.'
 const context=chatContext({count:4,angle:40,change:'nearer'},false,0,2)
 const memory=JSON.stringify({count:1,turns:[{player:'I take all my photos on my phone now.',actor:previous,event:'Exchange'}]})
 entry('Graphogram · reply with memory','character',{seat:'2',moment:'reply',text,previous,context,talk:'2:3:1',memory},
   'Here '+agentNames[2]+' uses `2:3:1`. The `previous` field holds the preceding reply if it came from a paired model on this connection. Players can opt in to send earlier exchanges. The adapter adds a reminder about incomplete memory when it receives that history.')
 add('## Graphogram · on this device',
   'The browser uses a shorter prompt with the same portrait style and public context. This example uses the default settings and the last reply. With memory enabled, the browser can include the most recent exchange in the user message.',
   '> '+localDirection(2,{line:previous},context),code(text))
}
{
 const example='The empty chair belongs to tomorrow.'
 const input={seat:'0',moment:'opening',text:'',previous:'',context:stageDirection({count:4,angle:90},true,0,1)}
 const [head,tail]=request('character',input).messages[0].content.split(characters[0])
 add('## Earlier Graphogram clients · paired portraits',
 'Earlier clients and rehearsal scripts that omit both `talk` and `kit` use these fictional roles.',
 'Task `character` · Temperature 0.65 · 130 output tokens. Read the opening instruction, one numbered portrait and the closing instruction as a single system message. The adapter looks up the portrait by index.',
 '> '+head.trim(),
 ...characters.map((card,i)=>'### '+i+' · '+agentNames[i]+'\n\n> '+card),
 '### Closing instruction','> '+tail.trim(),'### Opening and reply',
 'Each turn sends one JSON object. Silent steps and hums use the gesture moment with empty text. The legacy `pace` value `deliberate` can change the model while preserving the prompt. The previous line is the last paired answer for this connection. The optional memory field is described below.',
 code(request('character',input).messages[1].content+'\n'+request('character',{seat:'0',moment:'reply',text:example,previous:'{previous AI line}',context:stageDirection({count:4,angle:40,change:'nearer'},false,0,2)}).messages[1].content))
 entry('Earlier Graphogram clients · role and text','agent',{role:'a witty theatre critic',text:example},'Compatibility route for clients that send a role directly.')
}
{
 const kit=defaultKit(1)
 entry('Character Lab · a rehearsal','character',{seat:'1',moment:'opening',previous:'',text:'',kit:JSON.stringify(kit),
   context:JSON.stringify({name:'Hector',situation:'The light went out at the trial.'})},'The lab sends authored voice and motive as data. The numbers choose three server-owned directions.')
 add('### Acting directions','The three selections combine independently. The [eight defaults and all fifteen directions](../playtest/character-kit.mjs) travel separately from model preferences.',
   ...[0,1,2,3,4].map(n=>'**Level '+n+' on all three dials** '+kitSkill({...kit,humor:n,mystery:n,intelligence:n})))
 entry('Character Lab · optional review','review',{motive:kit.motive,voice:kit.voice,exchange:JSON.stringify({turns:[{player:'I want no part in this.',actor:'Keep the key, then.'}]})},'The AI reviewer sees recent exchanges and the role. A player can separately rate a take without calling this task.')
}
const first=turnInput(cards[0],1,1,'')
entry('Improv Studio and The Understudy · paired','improv',first,'The first turn uses the actual solo or group rule. Here is the opening of The Heavy Envelope.')
add('### Following turn',code(JSON.stringify(turnInput(cards[0],1,2,'The postmark is still hot.','{previous AI offer}'))))
add('### On-device partner','> '+browserPrompt,'The browser creates a fresh session and sends the same JSON as the paired partner.',
 code(JSON.stringify(first)))
entry('Semantic Systems','semantic',{text:'If you are only staying for tea, why did you bring a suitcase?'},'One submitted line or an opted-in finished speech segment. The model receives neither a room transcript nor camera data.')
entry('Dunno','trivia',{question:'Which planet is closest to the Sun?',answer:'Mercury',context:'Round 4 of 5. 3 seats. Give the room a breath before the next question.'},'After a reveal, the public question, answer, round, seat count and optionally the previous generated aside. No guesses or scores.')
{
 const firstGame=[...cueRoles.keys()][0]
 const [head,tail]=request('cue',{game:firstGame,phase:'playing'}).messages[0].content.split(cueRoles.get(firstGame))
 add('## AI cue · nine games','Task `cue` · Temperature 0.65 · 90 output tokens. Read the common direction, one game direction and the closing instruction together. A public player count and the desired action may accompany the phase.','> '+head.trim(),
 ...Array.from(cueRoles,([game,body])=>'### '+game+'\n\n> '+body+'\n\n'+code(request('cue',{game,phase:'playing'}).messages[1].content)),
 '### Unrecognized titles','> Use a gesture that everyone can perform from their seat.','### Closing instruction','> '+tail.trim())
}
add('## Performing a role','The cue task switches to an acting prompt for these games when its context starts with `Act as `. The role, objective and public phase are specified by the game. See [phase directions](../sherlock-hums/show-cues.mjs) for all beats. The model receives the common instruction, one role and the same data handling suffix as above.',
  '> '+actorSkill.trim(),...Array.from(cast,([game,skill])=>'### '+game+'\n\n> '+skill),
  code(request('cue',{game:'Over Your Shoulder',phase:'huddle',context:'Act as a conspirator trying to distract the humans while parcels change hands.'}).messages[1].content),
  '## Continuity across turns',
  'Graphogram chat uses the memory instruction in [the reply example](#graphogram--reply-with-memory). Earlier Graphogram portraits and Improv Studio use the instruction below when players opt in. The lab includes recent lines within a take. Host cues can carry two public AI lines. Dunno can use one generated aside.',
  '> '+continuity.trim(),
  code(JSON.stringify({memory:JSON.stringify({count:1,turns:[{player:'I can lend you a coat.',actor:'What if it rains?',event:'moved closer'}]})})))
const demo=brief(summarize([{v:1,id:'a'.repeat(32),game:'strings',build:'1',updated:'2026-01-01T00:00:00.000Z',stars:4,replay:'yes',group:'pair',keep:['Link fingertips'],snag:['Too slow'],wish:[]}]))
entry('Game Deck · Results','design',{brief:demo},'The following example uses one invented survey response. The user message is a computed brief. Only aggregate counts, catalog labels and suggested tests are included.')
add('### Brief in plain text',code(demo),
 '## Source files',
 'The task registry lives in `server/prompts.mjs`. Graphogram uses `chatPrompt` and `chatContext` in [talk.mjs](../graphogram/talk.mjs) for paired chat. On this device, `localDirection` in [conversation.js](../graphogram/conversation.js) uses the same context. Other prompt builders live in `sherlock-hums/lab/improv.js`, `playtest/cues.js` and `graphogram/games/signals.js`. The inventory covers Game Deck requests up to the configured adapter. Providers may apply additional formatting.')
const output=lines.join('\n\n')+'\n'
const file=new URL('../docs/prompts.md',import.meta.url)
if(process.argv.includes('--check')){
 if(readFileSync(file,'utf8')!==output)throw Error('Refresh the prompt book with node scripts/prompts.mjs')
}else writeFileSync(file,output)
