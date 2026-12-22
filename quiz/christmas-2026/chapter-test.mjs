import {cards,readings,afternoons,chapterState,startTime,cutoff,order} from './reading.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const ext=cards.slice(168,252)
assert.equal(cards.length,473)
assert.equal(new Set(cards.map(x=>x.id)).size,473)
assert.equal(order.length,42)
for(const lang of ['en','te'])for(const q of ext){
 assert(q.prompt[lang]&&q.why[lang]&&q.options.every(o=>o.t[lang]))
 assert.equal(cards.filter(v=>v.prompt[lang]===q.prompt[lang]).length,1)
 assert.match(q.reference,/^.+ \d+:\d+(-\d+)?$/)
 const [a,b]=q.reference.split(':')[1].split('-').map(Number)
 assert(!b||b===a+1)
}
for(const l of 'ABC')assert.equal(ext.filter(q=>q.answer===l).length,28)
let count=0
const represented=new Set()
for(const c of Object.values(readings)){
 let v=0
 for(const {idx,n} of c.items){
  assert(n>=v&&c.verses[n-1]);v=n
  assert(cards[idx].reference.startsWith(c.name+':'))
  count++;represented.add(idx)
  for(const j of c.also[idx]||[]){assert.equal(cards[idx].prompt.en,cards[j].prompt.en);represented.add(j)}
 }
 for(const v of c.verses)assert(v.te&&v.en)
}
assert.equal(count,434);assert.equal(represented.size,472)
for(const name of ['Matthew 1','Matthew 2','Luke 1','Luke 2','John 1','Isaiah 7','Isaiah 9','Isaiah 11','Isaiah 53','Micah 5','Malachi 4']){
 const c=readings[name],ns=new Set()
 for(const {idx} of c.items){
  const [a,b]=cards[idx].reference.split(':')[1].split(/[-–]/).map(x=>parseInt(x))
  for(let n=a;n<=(b||a);n++)ns.add(n)
 }
 for(let n=1;n<=c.verses.length;n++)assert(ns.has(n),name+':'+n)
}
const state={mode:'chapters',run:'test',results:{}}
let normal=0,review=0
for(const [day,frames] of afternoons.entries()){
 const origin=startTime+day*86400000
 const seen=new Set()
 assert.equal(frames.at(-1).end,9000)
 let prev=0
 for(const f of frames){
  assert.equal(prev,f.at);prev=f.end
  const x=chapterState(state,origin+1000*f.at)
  assert.equal(x.chapter,f.chapter)
  if(f.phase==='reading')seen.add(f.chapter+':'+f.verse)
  if(f.phase==='question'){
   assert(seen.has(f.chapter+':'+readings[f.chapter].verses.length))
   assert.equal(x.phase,'open')
   const y=chapterState(state,x.until)
   assert.equal(y.phase,'reveal');assert.equal(x.round,y.round)
   if(x.review)review++;else normal++
  }
 }
}
assert.equal(normal,347);assert.equal(review,22)
assert.equal(chapterState(state,startTime-1).phase,'waiting')
assert.equal(chapterState(state,startTime+9000000).phase,'overnight')
assert.equal(chapterState(state,cutoff).phase,'finished')
const c=readings['Matthew 1'],low=c.items.at(-1).idx
state.results[low]=0.1
assert.equal(chapterState(state,startTime+afternoons[0].find(x=>x.chapter===c.name&&x.review).at*1000).i,low)
for(const mode of ['single','marathon']){
 const m={...state,mode,chapter:'Matthew 1',start:startTime}
 assert.equal(chapterState(m,startTime).verse,1)
 assert.equal(chapterState(m,cutoff).phase,'finished')
}
console.log('Passed 42 chapters, 84 new bilingual items, 434 chapter prompts, 347 scheduled questions, 22 recalls and hard stop.')
