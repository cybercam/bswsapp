// The full day, 9 AM to 9 PM IST: memory-verse flash cards, a comment checker and the afternoon chapter quiz.
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {cards,afternoons,readings,chapterState,startTime} from './reading.mjs'
import {quests,plan} from './quests.mjs'
export const {verses,topics}=JSON.parse(readFileSync(new URL('./public/memory.json',import.meta.url),'utf8'))
export const words=v=>v.te.split(/\s+/)

// ---- Is this comment the verse? ------------------------------------------------------------
// Telugu script and Telugu typed in English letters are both reduced to their consonants, so vowel
// spellings, spaces, punctuation, doubled letters and h (ద/ధ, th/t) do not matter. Then letters are compared.
const TE=Object.fromEntries('కk ఖk గg ఘg ఙn చc ఛc జj ఝj ఞn టt ఠt డd ఢd ణn తt థt దd ధd నn పp ఫp బb భb మm యy రr ఱr లl ళl వv శs షs సs ంn'.split(' ').map(x=>[x[0],x[1]]))
export function bones(text){
 let s=String(text).normalize('NFKC').toLowerCase()
 if(/[\u0c00-\u0c7f]/.test(s))s=[...s].map(c=>TE[c]||'').join('')
 else s=s.replace(/ksh/g,'ks').replace(/ch/g,'c').replace(/ph|f/g,'p').replace(/w/g,'v').replace(/x/g,'ks').replace(/q/g,'k').replace(/z/g,'j').replace(/[^a-z]|[aeiouh]/g,'')
 return s.replace(/m(?=[ptkcdgbjs])/g,'n').replace(/(.)\1+/g,'$1')
}
// Best place inside the comment where the verse fits: a reference before it or "Amen" after it costs nothing.
// Also says how much of the letters from..to (the key word) was really typed in its place.
function fit(comment,verse,from=0,to=0){
 const m=verse.length,rows=[Array.from({length:m+1},(_,i)=>i)];let end=0
 for(const c of comment){
  const p=rows.at(-1),q=[0]
  for(let j=1;j<=m;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(c!==verse[j-1]))
  rows.push(q);if(q[m]<rows[end][m])end=rows.length-1
 }
 let typed=0
 for(let i=end,j=m;j>0;){
  const here=rows[i][j],same=i>0&&comment[i-1]===verse[j-1]
  if(i>0&&here===rows[i-1][j-1]+(same?0:1)){if(same&&j>from&&j<=to)typed++;i--;j--}
  else if(here===rows[i][j-1]+1)j--
  else i--
 }
 return {score:1-rows[end][m]/m,key:to>from?typed/(to-from):1}
}
const targets=verses.map(v=>{const w=words(v),n=k=>bones(w.slice(0,k).join(' ')).length;return [[bones(v.te),n(v.gap.w),n(v.gap.w+1)],...[v.en,...v.accept].map(x=>[bones(x)])]})
export const PASS=.8,NEAR=.6
export const score=(text,k)=>{const b=bones(String(text).slice(0,1000));return Math.max(...targets[k].map(t=>fit(b,...t).score))}
// The verse's key word must be there too: Luke 2:11 without "Savior" is almost, not a pass. (English is judged as a whole.)
export const judge=(text,k)=>{
 const b=bones(String(text).slice(0,1000)),[te,...others]=targets[k].map(t=>fit(b,...t)),en=Math.max(...others.map(x=>x.score))
 return en>=PASS||te.score>=PASS&&te.key>=.6?'pass':Math.max(te.score,en)>=NEAR?'near':'no'
}

// ---- Missing-word cards --------------------------------------------------------------------
export const gapCard=k=>{
 const v=verses[k],gap=v.gap,turn=k%3,at=[0,1,2].map(i=>(i+turn)%3)
 return {id:'gap-'+k,gap:gap.w,reference:v.ref,
  prompt:{te:words(v).map((w,i)=>i===gap.w?'_____':w).join(' '),en:'Which word is missing?'},
  options:at.map((o,i)=>({l:'ABC'[i],t:{te:gap.te[o].replace(/,$/,''),en:gap.en[o]}})),
  answer:'ABC'[at.indexOf(0)],why:{te:v.te,en:v.en}}
}
// Word order: some words are blank (first letter only) and stand below, scattered and numbered. The answer is the numbers in verse order, "321".
const orders={3:['321','231','312','213','132'],4:['3142','2413','4213','2341','4132','3421','1432']}
export const orderCard=k=>{
 const v=verses[k],w=words(v),n=w.length>=7?4:3,clean=x=>x.replace(/[,;.!?'"]+$/,'')
 const by=w.map((x,i)=>({i,x:clean(x),size:i===v.gap.w?99:bones(x).length})).sort((a,b)=>b.size-a.size||a.i-b.i),pick=[]
 for(const o of by)if(pick.length<n&&!pick.some(p=>p.x===o.x))pick.push(o)
 pick.sort((a,b)=>a.i-b.i)
 const answer=orders[n][k%orders[n].length],chips=[];pick.forEach((p,j)=>{chips[answer[j]-1]=p.x})
 return {blanks:pick.map(p=>p.i),chips,answer}
}
// "321", "3 2 1", "3,2,1", "ans: 3-2-1", "౩౨౧"
export const orderTyped=text=>{
 const s=String(text).normalize('NFKC').replace(/[౦-౯]/g,d=>d.charCodeAt()-0xc66).replace(/^\s*(?:my\s+)?(?:ans(?:wer)?|option)\b/i,'')
 return /[\p{L}]/u.test(s)?'':(s.match(/\d/g)||[]).join('')
}
// ---- Questions the two afternoons do not use, each once ------------------------------------
const used=new Set(afternoons.flat().filter(f=>f.i!==undefined).map(f=>f.i))
const text=i=>cards[i].prompt.en.trim().toLowerCase()
const asked=new Set([...used].map(text))
export const spare=[]
for(const i of [...Object.values(readings).flatMap(r=>r.items.map(x=>x.idx)),...cards.keys()])if(!used.has(i)&&!asked.has(text(i))){asked.add(text(i));spare.push(i)}

// ---- The day -------------------------------------------------------------------------------
// Six teaching hours of five short verses. Each verse: read, word order, flip, words vanish, missing word, type, names (6 minutes).
// From 11:30 on 23 December everything goes faster (the owner's wish): 4 minutes 15 a verse, quicker cards, quiz questions in
// the time saved. Time to answer is the same, and the songs stay where the music track has them.
// Then the hour's deck both ways, last hour's five, this hour's five typed again, names, a song and a card that says goodbye.
const H=3600,Q=60,OPEN=45
export const frames=[]
{
 let t=0,q=0,block=''
 const add=(phase,seconds,x={})=>{frames.push({at:t,end:t+seconds,phase,seconds,block,...x});t+=seconds}
 const ask=n=>{for(let j=0;j<n;j++)add('question',Q,{i:spare[q++],number:j+1,of:n})}
 const quiz=ids=>ids.forEach((quest,j)=>add('question',Q,{i:0,quest,number:j+1,of:ids.length}))
 const recite=(k,open,names,x={})=>{const round='recite-'+t;add('recite',open,{mv:k,recite:round,...x});add('names',names,{mv:k,recite:round,...x})}
 const five=h=>[0,1,2,3,4].map(j=>h*5+j)
 const teach=(h,next)=>{
  const quick=h>2,fast=h>1 // the third hour changes at its half: its first half was already on air
  block='teach'
  if(quick){for(const k of five(h)){add('learn',25,{mv:k});const o='order-'+t;add('order',45,{mv:k,recite:o});add('ordered',10,{mv:k,recite:o});add('fade',20,{mv:k});add('question',Q,{i:0,mv:k,gap:true});recite(k,80,15)};quiz(plan[h][0]);add('wall',45)}
  else for(const k of five(h)){add('learn',45,{mv:k});const o='order-'+t;add('order',45,{mv:k,recite:o});add('ordered',15,{mv:k,recite:o});add('flip',40,{mv:k});add('fade',45,{mv:k});add('question',Q,{i:0,mv:k,gap:true});recite(k,80,30)}
  block='deck'
  for(const way of [0,1])for(const j of [2,0,4,1,3])add('card',fast?40:60,{mv:h*5+j,way,turn:fast?18:30})
  for(const k of five(h?h-1:0))recite(k,45,15,{recall:true})
  if(fast)quiz(plan[h][1])
  for(const j of [3,1,4,0,2])recite(h*5+j,90,fast?22:30,{recall:true})
  add('wall',120);add('song',90);add('leave',90,{mv:h*5+1,next})
 }
 for(const [h,next] of ['10:00','11:00','12:00','1:00'].entries())teach(h,next)
 block='rest'
 for(const way of [0,1]){for(let j=0;j<20;j++){add('card',45,{mv:way?(j*7+3)%20:j,way:0,turn:20});if(j%5===2)recite(j-2+way,85,15,{recall:true});if(j%4===3)quiz([plan.rest[way][j>>2]])};add('song',90)}
 add('wall',120);add('leave',100,{mv:11,next:'2:00'})
 block='quiz';add('chapters',9000)
 teach(4,'5:30');teach(5,'6:30')
 block='mix'
 for(let r=0;r<6;r++){for(const k of five(r))recite(k,60,15,{recall:true});quiz(plan.mix[r]);ask(5);add('wall',45)}
 block='finale';add('welcome',120)
 for(let j=0;j<30;j++)add('card',45,{mv:(j*7+2)%30,way:0,turn:20})
 for(let j=0;j<12;j++)recite([2,1,11,17,20,25,0,8,12,15,23,28][j],90,30,{recall:true})
 add('song',90);add('wall',240,{finale:true});add('bye',360)
 if(t!==12*H||q>spare.length)throw Error('The day does not add up: '+t+' s, '+q+' of '+spare.length+' questions')
}
export const dates=['2026-12-23','2026-12-24']
export const dayStart=date=>Date.parse(date+'T09:00:00+05:30')
export const dayFor=now=>{const d=new Date(now+5.5*H*1000).toISOString().slice(0,10);return dates.includes(d)&&now<dayStart(d)+12*H*1000?d:dates[1]}
export function dayState(state,now){
 const origin=dayStart(state.date),t=(now-origin)/1000
 const base={day:true,i:0,until:0}
 if(t<0)return {...base,phase:'waiting',round:state.run+'waiting'}
 const f=frames.find(x=>t>=x.at&&t<x.end)
 if(!f)return {...base,phase:'finished',round:state.run+'finished'}
 if(f.phase==='chapters')return {...chapterState({...state,mode:'chapters'},now)}
 const openedAt=origin+f.at*1000,x={...base,...f,openedAt,until:origin+f.end*1000,round:state.run+'-day-'+f.at}
 if(f.gap)x.card=gapCard(f.mv)
 if(f.quest)x.card=quests[f.quest]
 if(f.phase==='order'||f.phase==='ordered'){x.order=orderCard(f.mv);if(f.phase==='order')delete x.order.answer}
 if(f.phase==='question'){
  const close=openedAt+OPEN*1000
  x.phase=now<close?'open':'reveal';if(x.phase==='open')x.until=close
 }
 delete x.at;delete x.end
 return x
}
// ---- The Christmas score ---------------------------------------------------------------------
// Its own file and its own points: the quiz's monthly scores never see these. Nobody loses points.
//   word order 10 (5 after a wrong try) · missing word 10 · quiz question 10 · verse typed 30 · typed again 45 minutes later 30 more
// Each verse and each question pays once, however often it comes back.
export const POINTS={order:10,retry:5,gap:10,quiz:10,verse:30,later:30}
const LATER=45*60*1000
// Who played today, most right answers first. Minutes: between a person's right answers, breaks over 15 minutes left out.
export const played=people=>people.filter(p=>!p.hidden&&p.pts>0).map(p=>{const l=(p.log||[]).map(x=>x[0]).sort((a,b)=>a-b),got=Object.keys(p.got)
 return {name:p.name,minutes:Math.floor(l.slice(1).reduce((n,t,i)=>n+(t-l[i]<9e5?t-l[i]:0),0)/6e4),right:got.filter(k=>k.startsWith('party ')).length,verses:got.filter(k=>k.startsWith('copy ')).length}}).sort((a,b)=>b.right-a.right||b.minutes-a.minutes)
export function recordBook(file){
 const book=Object.assign(Object.create(null),existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{})
 const rounds=new Map()
 const write=()=>{writeFileSync(file+'.tmp',JSON.stringify(book),{mode:0o600});renameSync(file+'.tmp',file)}
 const keyOf=name=>String(name).trim().toLowerCase()
 const pay=(name,what,points,at)=>{ // p.log: when each payment came, for the winner of a short game
 // → the points earned now: 0 when this was paid before
  const p=book[keyOf(name)]??={name,got:{},pts:0,at};p.name=name
  if(Object.hasOwn(p.got,what))return 0
  p.got[what]=at;p.pts+=points;(p.log??=[]).push([at,points]);p.at=at;write();return points
 }
 const roundOf=id=>{
  if(!rounds.has(id)){rounds.set(id,{pass:new Map(),near:new Set(),parts:new Map()});if(rounds.size>40)rounds.delete(rounds.keys().next().value)}
  return rounds.get(id)
 }
 const hidden=name=>!!book[keyOf(name)]?.hidden
 const ranked=()=>Object.values(book).filter(p=>!p.hidden&&p.pts>0).sort((a,b)=>b.pts-a.pts||a.at-b.at||a.name.localeCompare(b.name)) // same points: who got there first
 return {
  hidden,
  right(name,what,at){return hidden(name)?0:pay(name,what,what.startsWith('gap ')?POINTS.gap:POINTS.quiz,at)},
  pay(name,what,points,at){return hidden(name)?0:pay(name,what,points,at)},
  between(from,to){return Object.values(book).filter(p=>!p.hidden).map(p=>{const l=(p.log||[]).filter(([at])=>at>=from&&at<to);return {name:p.name,points:l.reduce((n,x)=>n+x[1],0),last:l.at(-1)?.[0]}}).filter(p=>p.points>0).sort((a,b)=>b.points-a.points||a.last-b.last).slice(0,5).map(({name,points})=>({name,points}))},
  comment(name,k,round,text,at){
   if(hidden(name))return 'hidden'
   const key=keyOf(name),r=roundOf(round)
   if(r.pass.has(key))return 'pass'
   const parts=[...(r.parts.get(key)||[]),text].slice(-4);r.parts.set(key,parts) // a verse sent in two or three comments
   const all=parts.map((_,i)=>judge(parts.slice(i).join(' '),k)),result=all.includes('pass')?'pass':all.includes('near')?'near':'no'
   if(result==='near')r.near.add(key)
   if(result==='pass'){
    r.near.delete(key)
    const ref=verses[k].ref,first=book[key]?.got['verse '+ref]
    r.pass.set(key,{name,points:first===undefined?pay(name,'verse '+ref,POINTS.verse,at):at-first>=LATER?pay(name,'later '+ref,POINTS.later,at):0})
   }
   return result
  },
  order(name,k,round,typed,at){
   if(hidden(name))return 'hidden'
   const key=keyOf(name),r=roundOf(round),{answer}=orderCard(k)
   if(r.pass.has(key))return 'right'
   if(typed!==answer){if([...typed].sort().join('')!==[...answer].sort().join(''))return 'ignored';r.near.add(key);r.parts.set(key,true);return 'wrong'}
   r.near.delete(key);r.pass.set(key,{name,points:pay(name,'order '+verses[k].ref,r.parts.has(key)?POINTS.retry:POINTS.order,at)});return 'right'
  },
  round(id){const r=rounds.get(id);return {passed:r?[...r.pass.values()].slice(-24):[],passes:r?.pass.size||0,near:r?.near.size||0}},
  played(){return played(Object.values(book))},
  wall(n=24){return ranked().slice(0,n).map(p=>({name:p.name,points:p.pts}))},
  rank(name){const all=ranked(),i=all.findIndex(p=>keyOf(p.name)===keyOf(name));return {points:all[i]?.pts||0,rank:i+1}},
  hide(name){const key=keyOf(name);(book[key]??={name,got:{},pts:0,at:0}).hidden=true;for(const r of rounds.values()){r.pass.delete(key);r.near.delete(key)};write()},
 }
}
