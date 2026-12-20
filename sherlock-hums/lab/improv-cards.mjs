// Short original screen adaptations. The family points to an influence.
const families=['After Viola Spolin','After Augusto Boal','After Keith Johnstone','Classroom games','Team challenges']
// Append a line: family | title | focus | min players | group rule | solo rule | opening offer.
const rows=`
0|The Heavy Envelope|Space|2|Pass an invisible envelope through the frame. Keep its weight exact. Change one property each time it comes back.|Open a letter that gets heavier with every sentence.|I signed for that letter yesterday. Why is it still getting heavier?
0|No Leader|Attention|2|Mirror slow movements. Let the lead change hands without a signal. Try to stop at the same instant.|Move one hand. Let the other lag by a breath. Make the delay almost disappear.|Slow down until I cannot tell which of us moved first.
0|Where Was It?|Memory|2|Build an invisible kitchen. Use each object where the last person left it. Make dinner together.|Make tea twice. On the second pass, find each object by touch.|You left the milk somewhere impossible. Find it again.
0|The Third Sound|Listening|3|Two actors make the quiet sounds of a place. A third enters and uses what they hear. Rotate.|Make the sounds of a laundrette. Enter as someone who slept there.|I can hear something knocking from inside the machine.
0|Invisible Architect|Space|2|Find the walls by touch. A partner enters the same room and discovers a new exit.|Find the walls of a lift. One is inching inwards.|I have the plans here. There is no door on that wall.
0|A Different Alphabet|Gibberish|2|Warn a partner in invented words. They demonstrate what they heard. Adjust until the warning lands.|Explain how to silence an alarm clock in an invented language.|I understand the warning. I need to know how long I have.
0|Only the Work|Focus|2|Share a precise task through an awkward conversation. Stop when the work is done.|Sew on a button while rehearsing a resignation.|Keep sewing. I have been asked to offer you my job.
0|The Vanishing Detail|Observation|2|Freeze. One person looks away while the other changes a small detail. Restore the first image together.|Pose, change three things and try to return exactly to the first pose.|I saw you change one detail. Can you hide the other two?
0|One Continuous Object|Transformation|2|Change a mimed object into another without stopping. Your partner must use it before changing it again.|Turn a handkerchief into a bird, a kettle and a hotel key.|I still need that object. Give it back in a different form.
1|The Waiting Room|Image theatre|3|Pose as people waiting. Show who controls the wait. Change one position and read the new picture.|Make three portraits of the person holding the only key.|The person with the key has just joined the queue.
1|A Fairer Table|Power|2|Freeze a meeting where only one person gets a say. Find a movement into a second image of equal participation.|Play both sides of a meeting where only one microphone works.|Give the quietest person control of the microphone.
1|Reopen the Scene|Forum theatre|3|Act out a fictional unfair rule. A witness takes over the affected role and tries a new action. Keep the obstacle believable.|Play a customer refused entry. Try asking for a witness, then a written reason.|I can make one exception. Who else would it leave outside?
1|The Rule Nobody Said|Discovery|3|Two people enforce a custom by gesture. A visitor tries to join. Discuss whose needs the custom serves.|In this library only standing readers get books. Try changing the rule.|The rule was my idea. Show me who it leaves out.
1|Three Possible Tomorrows|Alternatives|3|Freeze at a difficult decision. Each actor shows one next image. Play out the least familiar one.|A park is closing. Pose as a child, a gardener and the person with the lock.|The lock has broken. Who gets to decide now?
1|Who Gets the Frame?|Visibility|2|One actor occupies the foreground. Another finds a way to be seen. Repeat with a change to the space itself.|Try three ways to share a tiny stage with an imaginary orchestra.|Make a space for me without leaving the frame.
1|The Machine Decides|Ensemble|3|Build a machine from sounds and gestures. Change one rhythm. Find a way to keep every part contributing.|Make a factory with both hands and your voice. Give one part a rest.|The belt is jammed. Keep the other parts working.
1|Read the Image|Perspective|3|Two people form a still image. A witness lists visible facts. Offer two conflicting readings. Test each.|Make a welcome gesture. Play it as a farewell by changing only distance.|I saw a goodbye. Show me how it could be a welcome.
1|A Public Notice|Newspaper theatre|2|Read a short public notice. A partner shows who is affected. Swap to try another perspective.|Announce a bus cancellation as a driver, then a passenger.|Repeat the notice from the point of view of the person reading it at midnight.
2|The Borrowed Chair|Status|2|Ask to borrow a chair twice. Change who owns the room using pauses, gaze and distance.|Ask an empty chair for permission to sit. Let it become afraid of you.|I am sorry, that chair has a reservation.
2|Status Seesaw|Status|2|Start as a confident clerk and a hesitant customer. Reverse that relationship without changing jobs.|Give a speech that starts as a command and ends as a request.|Reverse the status without moving your feet.
2|Say It Again|Choices|3|A director calls for a different line. Replace just the last sentence and keep playing. Rotate after three calls.|Try three replies to “Why is my name on your suitcase?”|Same circumstances. Give me a different answer.
2|The Small Promise|Story|2|Make a small promise early. Let it cause a problem. Keep the promise just before the end.|Promise to water a plant while its owner spends a year at sea.|The plant has begun receiving mail in your name.
2|The Obvious Answer|Spontaneity|2|Alternate ordinary answers to ordinary questions. Treat the first surprise as essential to the story.|Explain breakfast. Follow the first detail that surprises you.|Which part would a stranger find impossible to believe?
2|A Minor Disaster|Narrative|2|Establish a routine. Break it with one small change. Every response makes the change more important.|Your usual train arrives carrying your furniture. Begin with the smallest inconvenience.|The train has arrived with your front door. Someone is knocking.
2|Bring It Back|Reincorporation|2|Mention a stray object. Ignore it for four exchanges. Make it solve the final problem.|Mention a broken umbrella in your opening. Give it the last word.|Bring back the first object. Let it settle our argument.
2|Friendly Challenge|Team play|4|One pair proposes a constraint. Both pairs try it for thirty seconds. Each team names a gift from the other.|Play a reunion twice. First allow only whispers, then only questions.|Keep the scene. Change which team makes the offer.
2|The Generous Entrance|Offers|3|Two actors start a routine. Enter with a useful offer. Leave as soon as the pair has a new direction.|Enter a wedding carrying a spare wedding. Explain who ordered it.|One more entrance. Bring the person who ordered it.
3|Questions Only|Language|2|Each line is a question that advances the scene. Use the first statement as the next location.|Question an empty fridge about a missing cake.|What did you hear when the lights went out?
3|One Word Each|Listening|2|Build a story a word at a time. Either player can end a sentence. Finish when somebody makes a choice.|Alternate one word of yours with an offer from the understudy.|together
3|The Alphabet Door|Language|2|Start successive lines with successive letters. Play eight lines. Let difficult letters interrupt the scene.|Start at M. Explain why a guest must sleep in the lobby.|Begin at M.
3|Other Hands|Coordination|2|One actor speaks while a partner supplies hands in a second frame. Accept whatever those hands show.|Give instructions. Make your hands misunderstand one word each time.|Your hands have discovered a small animal. Keep presenting.
3|Expert Witness|Justification|2|Interview an expert on a ridiculous subject. Every question adds a fact they must explain.|Explain why the moon needs a second shift of cleaners.|Why has the moon submitted a travel claim?
3|Half the Time|Compression|2|Play a thirty-second scene. Replay it in fifteen, then seven seconds. Preserve the decision.|Pack for a trip you never wanted. Cut the scene in half twice.|Halve the time. Keep the final decision.
3|Freeze and Replace|Transformation|3|A witness calls freeze and copies one player’s pose. Start a new scene that changes the meaning of the pose.|Freeze while fishing. Keep the pose and begin conducting an orchestra.|Freeze. What else could this position mean?
3|The Dubbing Booth|Voice|2|Mouth a silent scene while a partner supplies dialogue. Swap at the first shared laugh or after thirty seconds.|Argue silently with a lamp. Replay it with both voices.|I will supply the voice. Let the lamp get the last word.
3|Change the Forecast|Genre|2|Deliver a fictional forecast. A partner changes the genre every two lines. Preserve the weather and place.|Deliver a snowfall as a wedding toast, a confession and a sports final.|A wedding toast.
4|The Wrong Exit|Frame relay|2|Leave through one edge of your video as a character. Your partner enters through the opposite edge as the same person, ten years later. Trade until a gesture outlives its owner.|Play a door attendant on their first and last day. Keep the same nervous habit.|The new attendant has your old hands.
4|Mute Court|Silent evidence|3|An umpire gives a charge. Two witnesses each have ten silent seconds to defend the accused. The umpire describes what they saw before choosing a witness. Rotate.|Defend a library book using only your face. Then name the crime.|You are charged with removing the last page.
4|Two Endings, One Breath|Compression|4|Two pairs get the same opening sentence. Each pair plays until both actors have taken a breath to speak twice. Vote by holding up one or two fingers for the ending you would keep.|Give the same apology twice. Once to get your job back and once to lose it.|We never agreed on which of us was leaving.
4|Terms of Service|Negotiation|2|Sell your partner an impossible object. After each promise they add a term. Accept three terms and close the sale, then trade places.|Sell a machine for storing silence. Accept each condition from the understudy.|It has to work underwater.
4|The Sound Jury|Sound|3|One person hides an object outside the frame and makes a sound with it. Two contestants take turns playing a scene in which that sound is essential. The sound maker casts the deciding vote.|Make a tiny sound offscreen. Perform the emergency it caused.|Nobody has heard that noise since the wedding.
4|Camera One Is Missing|Status|3|Two reporters cover a vanished landmark. A director calls the numbers of the cameras that still work. Only the actor on that camera can speak. Finish with a joint retraction.|Cover the disappearance of a lighthouse. Cut between the mayor and the last tourist.|The only camera left is in the lift.
4|Four Square Fugue|Counterpoint|4|In pairs, make a three-second loop of a job. Let the other pair add a loop that changes what the job is. Change just one sound to turn the whole thing into a protest.|Loop a factory job. Add a voice that turns it into a celebration.|Those bells mean the machines have elected a new boss.
4|Borrow My Alibi|Memory|2|A witness tells a four-line story. A rival retells it with one deliberate change. Win a point for naming the change in character. Swap for three rounds.|Tell the story of a missing spoon. Retell it with one change that makes you look guilty.|You said there were two spoons when we arrived.
4|Instant Translation|Gesture|3|One player silently makes an appeal. Two interpreters give rival versions in ten seconds each. The speaker picks one and delivers its last line aloud.|Ask for directions silently. Translate your gestures into a marriage proposal.|The interpreter has accepted on my behalf.
4|The B Side|Reversal|2|Deliver a toast together, one sentence each. At a raised hand, switch to a farewell using the same facts. First player to bring back the opening phrase calls the next occasion.|Welcome a stranger. Give the same speech at their retirement.|I have to give you back your key.
4|Under New Management|World building|4|One pair sets up a shop with a peculiar rule. A second pair takes over. Keep the rule and change what is sold. The first pair must guess the new business in three questions.|Open a bakery where customers pay in secrets. Turn it into a travel agency.|We only accept secrets with a return ticket.
4|One Frame Late|Timing|2|One person tells a story in short sentences. Their partner silently acts each sentence one line late. At the end the storyteller must guess the missing action. Switch.|Narrate a morning routine while your hands perform the previous step.|You forgot to put the lid back on.
`
const openings=new Map()
export const cards=rows.trim().split('\n').map(row=>{
 const [group,name,focus,n,play,solo,opening]=row.split('|')
 openings.set(name,opening)
 return {name,focus,min:+n,play,solo,tradition:families[group]}
})
const fillers=new Set('this that only have having been then when some these those they their where would with will yours your going about just between very want there from should more have what like could were here still'.split(' '))
export function reply(card,beat,input){
 const terms=input.match(/[\p{L}\p{N}][\p{L}\p{N}’'-]{2,}/gu)||[]
 const noun=terms.filter(w=>!fillers.has(w.toLowerCase())).pop()?.slice(0,50)||card.focus.toLowerCase()
 const prompts=[
 'I thought I was the only one who remembered '+noun+'.',
 'If I give you the key, will you leave '+noun+' here?',
 'The previous tenant wrote “'+noun+'” on every window.',
 'Say that again. This time let me be the one who needs '+noun+'.',
 'We have thirty seconds before they take it away.',
 'Bring back the first thing we saw. Leave it for me.'
 ]
 if(card.name==='One Word Each')return ['rain','suitcase','midnight','glass','orchard','silence'][beat%6]
 if(card.name==='Questions Only')return ['How long have you known about '+noun+'?','What will we tell your sister?','Which of us has to go first?'][beat%3]
 if(card.name==='The Alphabet Door')return 'Next letter · '+String.fromCharCode(65+(beat+12)%26)
 if(card.name==='Change the Forecast')return ['A confession.','The last will.','A wrestling final.','Your wedding toast.'][beat%4]
 if(card.name==='Status Seesaw')return beat%2?'Ask me for permission to continue.':'Make me ask you for permission.'
 if(!input&&beat%3===0&&openings.has(card.name))return openings.get(card.name)
 return prompts[beat%prompts.length]
}
