// The Christmas game day (24 December): short games of about ten minutes, for people who drop in from the feed.
// True or false, blanks, puzzles, open your Bible, copy the verse. One letter or one word is always enough.
import {readFileSync,existsSync} from 'node:fs'
import {cards,readings} from './reading.mjs'
import {quests,plan} from './quests.mjs'
import {verses,gapCard,bones,orderTyped} from './memory.mjs'
const json=n=>JSON.parse(readFileSync(new URL('./party-'+n+'.json',import.meta.url),'utf8'))
const tf=json('tf'),{fill,find,hello}=json('fill'),{jumble,who,sequence,odd}=json('puzzle'),learn=json('learn')
const two=s=>{const [te,en]=s.split('|');return {te,en}}
const passage=ref=>{const m=ref.match(/^(.+? \d+):(\d+)(?:[-–](\d+))?/),vs=readings[m[1]].verses.slice(m[2]-1,Math.min(m[3]||m[2],+m[2]+1));return {te:vs.map(v=>v.te).join(' '),en:vs.map(v=>v.en).join(' ')}}
const teRef=ref=>{const m=ref.match(/^(.+? \d+)(:.+)$/);return readings[m[1]].te+m[2]}
const turned=(options,n)=>{const k=options.length,at=options.map((_,i)=>(i+n)%k);return {options:at.map((o,i)=>({l:'ABCD'[i],t:options[o]})),answer:'ABCD'[at.indexOf(0)]}}
const TF=[{l:'A',t:{te:'నిజం',en:'True'}},{l:'B',t:{te:'తప్పు',en:'False'}}]
export const party={}
const card=(id,kind,ref,x)=>{party[id]={id:'party '+id,party:true,kind,reference:ref,teRef:teRef(ref),why:passage(ref),...x};return id}
const pool={}
pool.tf=tf.map(([ref,te,en,yes],i)=>card('tf '+i,'tf',ref,{prompt:{te,en},options:TF,answer:yes?'A':'B'}))
pool.fill=fill.flatMap(([ref,te,en,...o],i)=>[card('fill '+i,'fill',ref,{prompt:{te,en},...turned(o.map(two),i*2+1)}),...verses[i]?['gap '+i]:[]])
verses.forEach((v,k)=>{const g=gapCard(k);party['gap '+k]={...g,id:'party gap '+k,party:true,kind:'fill',teRef:v.teRef,prompt:{te:g.prompt.te,en:v.en}}})
pool.find=find.map(([ref,te,en,a],i)=>card('find '+i,'find',ref,{prompt:{te,en},options:[],typed:a.split('|'),answer:a.split('|').slice(0,2).join(' · '),points:20}))
// Syllables, not letters: త్లె stays together
const syllables=w=>w.match(/[అ-హౠౡ](?:్[క-హ])*[ా-ౖంఃఁ]*/g)
const mix=(list,n)=>{const k=list.length;for(let step=n%k+1;;step++){const out=[];const left=[...list];let at=step%k;while(left.length){at=(at+step)%left.length;out.push(left.splice(at,1)[0])}if(out.join('')!==list.join('')&&out[0]!==list[0])return out}}
pool.jumble=jumble.map(([ref,te,en,hte,hen],i)=>card('jumble '+i,'jumble',ref,{prompt:{te:hte,en:hen},tiles:mix(syllables(te),i),letters:mix([...en.toUpperCase().replace(/ /g,"")],i+2),options:[],typed:[te,en],answer:te+' · '+en,points:20}))
pool.who=who.map(([ref,a,...clues],i)=>card('who '+i,'who',ref,{prompt:{te:'నేను ఎవరు?',en:'Who am I?'},clues:clues.map(([te,en])=>({te,en})),options:[],typed:a.split('|'),answer:a.split('|').slice(0,2).join(' · '),points:20}))
pool.sequence=sequence.map(([ref,...steps],i)=>{const o=['231','312','213','321','132'][i%5],shown=[];steps.forEach((s,j)=>{shown[o[j]-1]={te:s[0],en:s[1]}});return card('sequence '+i,'sequence',ref,{prompt:{te:'ముందు ఏది? తర్వాత ఏది? వరుసలో నంబర్లు టైప్ చేయండి.',en:'What came first? Type the numbers in order.'},events:shown,options:[],order:o,answer:o,points:20})})
pool.odd=odd.map(([ref,te,en,...o],i)=>card('odd '+i,'odd',ref,{prompt:{te,en},...turned(o.map(two),i+1)}))
pool.quest=['v11','p0','c14','p1'].length&&[...new Set([...Object.values(plan).flat(2),...Object.keys(quests)])]
const short=q=>q.options.every(o=>o.t.en.length<=34&&o.t.te.length<=40)&&q.prompt.en.length<=95&&!/FIRST|Which passage|Which pair|Which two Gospels|which order|heading|___/.test(q.prompt.en)&&readings[q.reference.match(/^(.+? \d+):/)?.[1]]
const near=q=>{const m=q.reference.match(/^(.+? \d+):(\d+)/),v=+m[2];return {'Matthew 1':v>17,'Matthew 2':true,'Luke 1':v>25&&v<57,'Luke 2':true}[m[1]]?0:/^(Luke 1|John 1|Isaiah 9|Isaiah 7|Isaiah 11|Micah 5)/.test(m[1])?1:2}
const known=new Set(),bank=cards.map((q,i)=>({q,i})).filter(({q})=>short(q)&&!known.has(q.prompt.en.toLowerCase())&&known.add(q.prompt.en.toLowerCase())).map(({q,i})=>({i,rank:near(q),mix:(i*37)%101})).filter(x=>x.rank<2).sort((a,b)=>a.rank-b.rank||a.mix-b.mix)
pool.mc=[];pool.is=[]
bank.forEach(({i},n)=>{const q=cards[i],why=q.why||passage(q.reference)
 if(n%2){const right=n%4===1,o=right?q.options.find(o=>o.l===q.answer):q.options.filter(o=>o.l!==q.answer)[n%(q.options.length-1)]
  pool.is.push(card('is '+i,'tf',q.reference,{prompt:q.prompt,claim:o.t,options:TF,answer:right?'A':'B',truth:q.options.find(o=>o.l===q.answer).t,why}))}
 else pool.mc.push(card('mc '+i,'mc',q.reference,{prompt:q.prompt,options:q.options.map(({l,t})=>({l,t})),answer:q.answer,why}))})
for(const id of pool.quest)party[id]={...quests[id],id:'party '+id,party:true}
pool.lesson=learn.map((l,i)=>{const id='lesson '+i;party[id]={id:'party '+id,party:true,kind:'lesson',reference:l.ref.en,teRef:l.ref.te,why:l.verse,prompt:l.ask,...turned(l.options,i*2+1)};return id})
export const pools=pool
export const lessons=learn.map(({title,ref,teach,verse})=>({title,ref,teach,verse}))
export const helloes=hello.map(([te,en])=>({te,en}))

const SECONDS={tf:[40,28],is:[40,28],fill:[50,37],jumble:[60,46],who:[65,50],sequence:[60,46],odd:[50,37],mc:[50,37],quest:[50,37],find:[80,65],lesson:[45,32]}
const SONGS=[3420,7020,10620,14220,16000,17690,30420,34020,42510] // where the music track has the song
const END=12*3600
const made=new Map()
// The thank-you card (shoutout.mjs), after one game's winner. Without the file, or on another day's start, there is none.
const thanksFile=new URL('./shoutout.json',import.meta.url)
// A vote without points, after one game (poll.json: {"start":…,"game":…}). Nothing happens by itself: the owner decides.
const pollFile=new URL('./poll.json',import.meta.url),poll=existsSync(pollFile)?JSON.parse(readFileSync(pollFile,'utf8')):null
const POLL={id:'poll',party:true,kind:'poll',prompt:{te:'ఆటలు కొనసాగించాలా?',en:'Shall we continue the games?'},options:[{l:'A',t:{te:'కొనసాగించండి',en:'Continue'}},{l:'B',t:{te:'ఆపండి',en:'Stop'}}]}
export const thanks=existsSync(thanksFile)?JSON.parse(readFileSync(thanksFile,'utf8')):null
// Each game: easy cards first, one that needs a Bible or typing near the end, then this game's winner.
export function partyFrames(start){
 if(made.has(start))return made.get(start)
 const frames=[],used={};let t=start,game=1,from=start
 const songs=SONGS.filter(s=>s>start+60)
 const push=(phase,seconds,x={})=>{frames.push({at:t,end:t+seconds,phase,seconds,block:'party',game,...x});t+=seconds}
 const room=need=>{const wall=songs.length?songs[0]:END-120;if(t+need<=wall)return true
  if(wall-t>=20)push('wall',wall-t,{since:from});else if(wall>t){const f=frames.at(-1);f.end=wall;f.seconds=wall-f.at;t=wall}
  if(!songs.length)return false
  songs.shift();push('song',90);return room(need)}
 const next=k=>{const n=used[k]=(used[k]??-1)+1;return [pool[k][n%pool[k].length],Math.floor(n/pool[k].length)]}
 const ask=(k,n,of)=>{const [seconds,open]=SECONDS[k];if(!room(seconds))return false;push('question',seconds,{i:0,party:next(k)[0],open,number:n,of});return true}
 push('welcome',Math.min(40,END-start),{party:'hello'})
 for(;t<END-120;){
  const odd=game%2,list=['tf','mc','is',odd?'jumble':'who','fill','hello','learn','quest',odd?'odd':'sequence',odd?'find':'copy','mc'],of=list.filter(k=>k!=='hello'&&k!=='copy').length
  let n=0,ok=true
  for(const k of list){
   if(k==='hello'){ok=room(45);if(ok){const m=used.hello=(used.hello??-1)+1;push('hello',45,{hello:m%helloes.length,turn:m})}}
   // a lesson and its question stay together
   else if(k==='learn'){ok=room(42+SECONDS.lesson[0]);if(ok){push('learn',42,{learn:((used.lesson??-1)+1)%lessons.length});ok=ask('lesson',++n,of)}}
   else if(k==='copy'){ok=room(75);if(ok){const m=used.copy=(used.copy??-1)+1;push('copy',75,{mv:[11,2,16,12,9,5,17,18,14,0,4,8,10,13,15,1,3,6,7,20,21,22,23,24,25,26,27,28,29,19][m%30]})}}
   else ok=ask(k,++n,of)
   if(!ok)break}
  if(!ok||!room(40))break
  push('wall',40,{since:from});if(thanks?.start===start&&thanks.game===game&&room(thanks.seconds))push('thanks',thanks.seconds);if(poll?.start===start&&poll.game===game&&room(75))push('question',75,{i:0,party:'poll',open:60});from=t;game++
 }
 if(t<END)push('bye',END-t)
 made.set(start,frames);return frames
}
export function partyState(state,now,origin){
 const t=(now-origin)/1000,f=partyFrames(state.start).find(x=>t>=x.at&&t<x.end),base={day:true,i:0,until:0}
 if(state.bye&&now>=state.bye)return {...base,block:'party',phase:'bye',early:true,openedAt:state.bye,until:0,round:state.run+'-bye'}
 if(!f)return {...base,phase:t<state.start?'waiting':'finished',round:state.run+(t<state.start?'waiting':'finished')}
 const openedAt=origin+f.at*1000,x={...base,...f,openedAt,until:origin+f.end*1000,round:state.run+'-party-'+f.at}
 if(f.phase==='question'){x.card=f.party==='poll'?POLL:party[f.party];const close=openedAt+f.open*1000;x.phase=now<close?'open':'reveal';if(x.phase==='open')x.until=close}
 if(f.phase==='hello')x.ask=helloes[f.hello]
 if(f.phase==='thanks'){x.thanks=thanks;x.step=thanks.people.filter(p=>(now-openedAt)/1000>=p.at).length+((now-openedAt)/1000>=thanks.othersAt?1:0)}
 if(f.phase==='learn')x.lesson=lessons[f.learn]
 if(f.phase==='wall')x.from=origin+f.since*1000
 delete x.at;delete x.end;delete x.open;delete x.party
 return x
}
// ---- What people type ------------------------------------------------------------------------
const plain=s=>String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu,' ').trim()
// 'right', 'wrong' or '' (not an answer at all). Telugu in Telugu or English letters, small slips allowed.
export function typedAnswer(q,text){
 if(q.order){const s=orderTyped(text);return s===q.order?'right':[...s].sort().join('')==='123'?'wrong':''}
 const s=' '+plain(text)+' ',said=s.trim().split(' ')
 if(!s.trim()||said.length>14)return ''
 for(const a of q.typed){
  if(s.includes(' '+plain(a)+' '))return 'right'
  const b=bones(a);if(b.length>=3&&said.some((_,i)=>[1,2].some(n=>{const w=bones(said.slice(i,i+n).join(''));return w===b||b.length>=5&&Math.abs(w.length-b.length)<=1&&slip(w,b)<=1})))return 'right'
 }
 return said.length<=3?'wrong':''
}
function slip(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]}
const YES=['true','t','yes','right','correct','నిజం','నిజమే','నిజము','అవును','కరెక్ట్','nijam','nijame','avunu'],NO=['false','f','no','wrong','తప్పు','కాదు','అబద్ధం','అబద్దం','tappu','thappu','kadu','kaadu','abaddam']
export const trueFalse=text=>{const s=plain(text).split(' ');if(s.length>3)return '';const y=s.some(w=>YES.includes(w)),n=s.some(w=>NO.includes(w));return y===n?'':y?'A':'B'}
