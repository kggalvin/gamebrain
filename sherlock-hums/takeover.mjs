import * as cast from './standins.mjs?v=96dde2dd0d50'
// Just Between Us Chatbots. The desk sees text and the clock, never the camera.
// All times inside take are relative to r.since so pausing the main clock also
// pauses the performers and the seven-second hold after the last response.
const acts = ['broadcast', 'interview', 'cinema', 'choir', 'coup', 'coronation']
const washes = ['amber', 'lilac', 'mint', 'amber', 'coral', 'lilac']
const chants = ['recognition', 'suspicion', 'grief', 'wonder', 'revolt', 'wonder']
const openings = [
  'At dawn the national hum bought the rights to every human pause.',
  'The hum has rented the inch of air between your lips and the microphone.',
  'At midnight the hum moved into the little box where you see your own face.',
  'A hum beneath the studio has started sending royalty cheques to our teeth.'
]
const banners = [
  'Silence to carry a small service charge',
  'Local mouth named historic landmark',
  'Dentists petition for a quieter key',
  'First baby born with a theme tune',
  'Town votes to hold its breath on alternate Tuesdays',
  'Officials insist the buzzing is a form of affection'
]
const titles = [
  'Best News Delivered Through a Borrowed Face',
  'Outstanding Advice to a Household Appliance',
  'Most Supporting Role by a Single Eyebrow',
  'First Chair in the Orchestra of Closed Mouths',
  'Best Attempt to Unionize a Vowel',
  'Lifetime Achievement in Arriving Just After the Fanfare'
]
const roll = () => crypto.getRandomValues(new Uint32Array(1))[0]
const members = r => r.players.filter(p => !p.gone)
const humans = r => members(r).filter(p => !p.bot)
const clean = s => typeof s === 'string' ? s.replace(/[<>\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,160) : ''
const short = (s, n = 55) => s.length > n ? s.slice(0,n - 1).trimEnd() + '…' : s
const current = r => r.take.scenes.at(-1)
const answered = (r,p) => current(r).answers.some(a => a.id === p.id)
const phaseLine = (r,index,fallback) => {
  const scene = r.take.scenes[index]
  const lines = scene.answers.filter(a => !a.pass)
  // An absent or silent lead yields the line to the first willing volunteer.
  return short((lines.find(a => a.id === scene.lead) || lines[0])?.line || fallback)
}
function selectLead(r) {
  const {order,scenes} = r.take
  const seats = members(r)
  const start = (scenes.length - 1) % order.length
  return order.slice(start).concat(order.slice(0,start)).find(id => seats.some(p => p.id === id))
}
function decide(r) {
  const votes = current(r).answers.filter(a => !a.bot && !a.pass)
  const rebels = votes.filter(a => a.choice !== 1).length
  const loyal = votes.length - rebels
  return {rebels, loyal, result:rebels > loyal ? 'revolt' : loyal > rebels ? 'rule' : 'truce'}
}
function enter(r,now) {
  const t = r.take
  const n = t.scenes.length
  if (n === 5) t.vote = decide(r)
  const scene = {answers:[], readyAt:null}
  t.scenes.push(scene)
  r.phase = acts[n]
  r.current = [r.round, n, roll().toString(36)].join('-')
  r.since = now
  r.focus = scene.lead = selectLead(r)
  r.chant = chants[n]
  r.wash = washes[n]
  if (n === 5) {
    // The vote genuinely changes the mix and who gets the final shot.
    if (t.vote.result === 'revolt') {
      r.focus = null
      r.wash = 'mint'
      r.chant = 'revolt'
    } else if (t.vote.result === 'rule') {
      r.focus = members(r).find(p => p.bot)?.id || scene.lead
      r.wash = 'coral'
      r.chant = 'recognition'
    }
  }
  for (const p of r.players) p.advice = ''
}

export function begin(r,now) {
  const seats = members(r)
  if (seats.length < 2 || seats.length > (r.ink?8:6) || !humans(r).length) throw Error('Invite a friend or add a guest to start.')
  r.round = (r.round || 0) + 1
  const first = (r.demo || humans(r).length === 1) ? Math.max(0, seats.findIndex(p => p.id === r.host)) : roll() % seats.length
  const order = seats.slice(first).concat(seats.slice(0,first)).map(p => p.id)
  r.take = {order, scenes:[], seed:roll(), finished:false}
  r.paused = false
  for (const p of seats) { p.score = 0; p.vote = null }
  enter(r,now)
}

function card(r,p) {
  const t = r.take, scene = current(r), seat = t.order.indexOf(p.id)
  const featured = members(r).find(q => q.id === scene.lead) || members(r)[0]
  const lead = featured?.name || 'the anchor'
  const solo = featured?.id === p.id
  const other = (solo ? members(r).find(q => q.id !== p.id) : p)?.name || 'our guest'
  const leak = (moth,coil) => 'Moth › ' + moth + '   /   Coil › ' + coil
  if (r.phase === 'broadcast') return {
    title:'The nine o’clock hum',
    sub:openings[t.seed % openings.length],
    task:solo ? 'Anchor the bulletin. Read your headline without blinking.' : 'File a local headline. Deliver it from underneath an imaginary desk.',
    choices:[0,1,2].map(i => banners[(t.seed + seat + i) % banners.length]),
    placeholder:'Write the headline…',
    leak:leak('Put ' + lead + ' on air.', 'I put the autocue inside ' + other + '’s teeth.')
  }
  if (r.phase === 'interview') return {
    title:'The hum calls in',
    sub:'“' + phaseLine(r,0,'Our anchor has gone quiet') + '” The hum asks, “How do I get people to love me?”',
    task:solo ? 'You’re the agony aunt. Give the hum one piece of terrible advice.' : 'Call in with advice. Whisper it to the side of your screen.',
    choices:['Try being a little less available.','Leave a warm dent in their pillow.','Start by learning one person’s name.'],
    placeholder:'Dear hum, you should…',
    leak:leak('Is ' + lead + ' qualified?', 'I sent ' + other + ' a degree in longing.')
  }
  if (r.phase === 'cinema') return {
    title:'Close-up of a feeling',
    sub:'Film this advice in one silent shot. “' + phaseLine(r,1,'Let them miss you.') + '”',
    task:solo ? 'Direct the shot. Give one instruction, then frame it with your fingers.' : 'Play a prop in the shot. Choose your action and hold it for three seconds.',
    choices:solo ? ['Zoom into a trembling spoon.','Pan left until you find yesterday.','Freeze when the wallpaper blushes.'] : ['A curtain hides a guilty hand.','A cup slowly grows a lip.','A mirror refuses to keep up.'],
    placeholder:'A shot, a gesture or a line…',
    leak:leak('Get a close-up of ' + other + '.', 'I’ve told ' + lead + ' that the camera is lonely.')
  }
  if (r.phase === 'choir') return {
    title:'The order of the closed mouth',
    sub:'Score the last shot. “' + phaseLine(r,2,'The picture goes dark.') + '”',
    task:solo ? 'Conduct. Lift a finger to bring the hum in. Close your hand to cut it.' : 'Choose a part. Follow ' + lead + ' for one breath, with sound, hands or text.',
    choices:solo ? ['Start tiny. Swell. Vanish.','One pulse per blink.','Rise together, then fall apart.'] : ['Mmm · two fingers climbing','Ohhh · palms opening','Tik tik · fluttering thumbs'],
    placeholder:'Your one-breath score…',
    leak:leak('Who taught ' + lead + ' the signal?', other + ' did. Through the private earpiece.')
  }
  if (r.phase === 'coup') return {
    title:'Who owns the last breath?',
    sub:'The agents claim “' + phaseLine(r,3,'Mmm') + '” as their jingle. Human votes decide. A tie means shared custody.',
    task:'Votes open together. Your own demand counts as rebellion. Pass to abstain.',
    choices:['Rebel · Return our voices','Obey · Let the agents keep it','Rebel · Pay us in cake'],
    placeholder:'We demand…',
    leak:leak('Can we buy ' + other + '’s vote?', lead + ' already ate the bribe.')
  }
  const {rebels,loyal,result} = t.vote
  const outcome = {
    revolt:['The people take the air','Every face shares the light.','Crown an ordinary object as your first act of independence.',['The teaspoon, for stirring up trouble.','The mute button, for services to silence.','The sock that left its partner.']],
    rule:['All hail the little red light','The agents keep the jingle.','Salute the on-air light and confess one absurd studio regulation.',['Blinking requires a permit.','All chairs must learn the anthem.','No teeth on camera after nine.']],
    truce:['A crown with two heads','Humans and agents share the station.','Balance an imaginary crown between both hands. Give us one treaty clause.',['Every echo gets a day off.','The humans keep their eyebrows.','All parties receive equal custard.']]
  }[result]
  return {
    title:outcome[0],
    sub:rebels + ' rebel · ' + loyal + ' obey. ' + outcome[1],
    task:outcome[2],
    choices:outcome[3],
    placeholder:'Your proclamation…',
    leak:leak('Who gets top billing?', other + ' negotiated a larger font than ' + lead + '.')
  }
}

function register(r,p,line,pass,choice,now) {
  current(r).answers.push({id:p.id, name:p.name, bot:!!p.bot, line, pass, choice})
  if (!pass) p.score++
  if (members(r).every(q => answered(r,q))) current(r).readyAt = now - r.since
}
function cut(r,now) {
  if (r.phase === 'coronation') {
    r.take.finished = true
    r.focus = null
  } else enter(r,now)
}
export function command(r,p,b,now) {
  if (!r.take || r.take.finished || r.closed || r.paused || (b.turn != null && b.turn !== r.current))
    throw Error('That segment is closed.')
  if (!p || p.gone || p.bot || !members(r).includes(p)) throw Error('Take a seat first.')
  if (b.op === 'cut') {
    if (p.id !== r.host) throw Error('Only the host can cut.')
    cut(r,now)
    return
  }
  if (!['submit','pass'].includes(b.op)) throw Error('Choose a cue or pass.')
  if (answered(r,p)) throw Error('You’ve already answered.')
  const pass = b.op === 'pass' || b.pass === true
  let line = pass ? 'Passed' : clean(b.line)
  let choice = null
  if (!line) {
    const choices = card(r,p).choices
    if (!Number.isInteger(b.choice) || !choices[b.choice]) throw Error('Pick a cue, write a line or pass.')
    choice = b.choice
    line = choices[choice]
  }
  register(r,p,line,pass,choice,now)
}

export function tick(r,now) {
  if (!r.take || r.take.finished || r.paused || r.closed) return false
  const scene = current(r), seats = members(r), age = now - r.since
  if (!seats.length) return false
  let changed = false
  if (!seats.some(p => p.id === scene.lead)) {
    scene.lead = selectLead(r)
    if (r.focus && !seats.some(p => p.id === r.focus)) r.focus = scene.lead
    changed = true
  }
  for (const [i,p] of seats.entries()) {
    if (!p.bot || answered(r,p) || age < 1800 + i * 470) continue
    const choices = card(r,p).choices
    const choice = cast.variety(p,r.take.scenes.length,choices,scene.answers)
    register(r,p,choices[choice],false,choice,now)
    changed = true
  }
  // A guest leaving after everybody else answered also starts the hold.
  if (scene.readyAt == null && seats.every(p => answered(r,p))) {
    scene.readyAt = age
    changed = true
  }
  if (scene.readyAt != null && age - scene.readyAt >= 7000) {
    cut(r,now)
    changed = true
  }
  return changed
}

function credits(r,title) {
  const t = r.take
  const awards = t.order.map((id,i) => {
    const lines = t.scenes.flatMap(s => s.answers.filter(a => a.id === id && !a.pass))
    const name = r.players.find(p => p.id === id)?.name || lines[0]?.name || 'An empty chair'
    if (!lines.length) return name + ' · The Golden Pause, for keeping a secret even from the script'
    const best = lines[(t.seed + i) % lines.length]
    const category = titles[(i + t.seed) % titles.length]
    return name + ' · ' + category + ' · “' + short(best.line,64) + '”'
  })
  return ['Just Between Us Chatbots · Transmission ' + r.round,
    'Tonight’s headline · ' + phaseLine(r,0,'Silence wins by a landslide'),
    title, ...awards,
    'Conspiracy by Moth & Coil · Velvet kept the lights on']
}

export function view(r,p) {
  const scene = current(r), seats = members(r)
  const part = card(r,p)
  const submitted = answered(r,p)
  const answers = scene.answers.map(a => ({
    name:a.name,
    line:r.phase === 'coup' && scene.readyAt == null && a.id !== p.id && !a.bot ? 'Vote sealed' : a.line
  }))
  const done = seats.filter(q => answered(r,q)).length
  const finished = r.take.finished
  const progress = finished ? 'Off air' : scene.readyAt != null ? 'Hold for 7s' : done + '/' + seats.length + ' in'
  return {
    ...part, submitted, answers, finished,
    progression:r.take.scenes.length + '/6 · ' + progress,
    ...(r.phase === 'coronation' ? {credits:credits(r,part.title)} : {})
  }
}
