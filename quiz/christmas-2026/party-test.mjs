import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {party,pools,lessons,partyFrames,typedAnswer,trueFalse} from './party.mjs'
import {dayStart,verses,recordBook} from './memory.mjs'
for(const [id,q] of Object.entries(party)){
 assert(q.reference&&q.teRef&&q.prompt.te&&q.why?.te,id)
 if(q.typed){for(const t of [...q.typed,q.typed[0]+' 🙏',q.typed[0]+' అండి'])assert.equal(typedAnswer(q,t),'right',id+' '+t);for(const t of ['Praise the Lord to all my friends here','🙏'])assert.equal(typedAnswer(q,t),'',id+' '+t);assert.notEqual(typedAnswer(q,'amen'),'right');assert.notEqual(typedAnswer(q,'A'),'right')}
 else if(q.order){assert.equal(typedAnswer(q,[...q.order].join(' ')),'right');assert.equal(typedAnswer(q,'123'),'wrong');assert.equal(typedAnswer(q,'hello'),'');assert.equal([...q.order].map(n=>q.events[n-1].en).join(),q.events.map((_,i)=>q.events[q.order[i]-1].en).join())}
 else{assert(q.options.some(o=>o.l===q.answer),id);assert.equal(new Set(q.options.map(o=>o.t.te)).size,q.options.length,id)}
}
for(const id of pools.who)for(const o of pools.who)if(o!==id&&party[o].typed[0]!==party[id].typed[0])assert.notEqual(typedAnswer(party[id],party[o].typed[0]),'right',id+' '+party[o].typed[0])
for(const id of pools.jumble)for(const o of pools.jumble)if(o!==id)assert.notEqual(typedAnswer(party[id],party[o].typed[1]),'right',id+o)
assert.equal(typedAnswer(party['jumble 0'],'betlehemu'),'right');assert.equal(typedAnswer(party['jumble 6'],'nakshatramu'),'right');assert.equal(typedAnswer(party['who 6'],'mariya'),'right')
for(const [t,r] of [['True','A'],['నిజం','A'],['tappu','B'],['తప్పు 🙏','B'],['no','B'],['not true or false','']])assert.equal(trueFalse(t),r,t)
for(let s=0;s<40000;s+=1777){const f=partyFrames(s);assert.equal(f[0].at,s);assert.equal(f.at(-1).end,43200);f.forEach((x,i)=>{assert(x.end>x.at);if(i)assert.equal(x.at,f[i-1].end);if(x.phase==='question')assert(x.seconds-x.open>=9&&x.open>=28,JSON.stringify(x))})
 assert.deepEqual(f.filter(x=>x.phase==='song').map(x=>x.at),[3420,7020,10620,14220,16000,17690,30420,34020,42510].filter(x=>x>s+60))}
const dir=mkdtempSync(join(tmpdir(),'bsws-party-')),clock=Date.now
Object.assign(process.env,{STATE_FILE:join(dir,'s.json'),BOOK_FILE:join(dir,'b.json'),BIND:'127.0.0.1',PORT:'0',HOST_TOKEN:randomUUID(),CHAT_TOKEN:randomUUID()})
const {server}=await import('./server.mjs');await new Promise(r=>server.listening?r():server.once('listening',r))
const call=async(route,body,token)=>(await fetch('http://127.0.0.1:'+server.address().port+'/api/'+route,{method:body?'POST':'GET',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:body&&JSON.stringify(body)})).json()
const say=(name,text,ts)=>call('chat',{action:'comment',name,text,ts},process.env.CHAT_TOKEN).then(x=>x.result)
try{
 const o=dayStart('2026-12-24'),S0=9000;let now=o+S0*1000;Date.now=()=>now
 await call('host',{action:'party'},process.env.HOST_TOKEN);assert.equal((await call('state')).phase,'welcome')
 const F=partyFrames(S0),go=(f,s)=>{now=o+(f.at+s)*1000}
 let learned=0;const kinds={};let expected={}
 for(const f of F.filter(f=>f.game<=2)){
  go(f,8);const x=await call('state')
  if(f.phase==='question'){const q=party[f.party];kinds[q.kind]=1;assert.equal(x.phase,'open');assert(!('answer' in x.card)&&!x.card.typed&&!x.card.order&&!x.card.truth&&!x.card.why,f.party)
   const a=q.typed?q.typed[0]:q.order||q.answer;assert.equal(await say('@win',a),'right',f.party+' '+a);assert.equal(await say('@win',a),'repeat',f.party)
   if(q.kind==='tf')assert.equal(await say('@word',q.answer==='A'?'నిజం':'false'),'right')
   go(f,f.open+2);assert.equal(await say('@slow',a),'right',f.party);const y=await call('state');assert.equal(y.phase,'reveal');assert.equal(y.winners[0].name,'@win');assert.equal(y.card.answer,q.answer)
   expected.win=(expected.win||0)+(q.points||10)}
  if(f.phase==='learn'){assert.equal(x.lesson.ref.en,lessons[f.learn].ref.en);assert.equal(F[F.indexOf(f)+1].party,'lesson '+f.learn);learned++}
  if(f.phase==='hello'){assert.equal(await say('@win','హైదరాబాద్'),'right');assert.equal(await say('@emo','🙏'),'ignored');expected.win+=5;assert.equal((await call('state')).winners.length,1)}
  if(f.phase==='copy'){assert.equal(await say('@win',verses[f.mv].te),'right');assert.equal(await say('@win2',verses[f.mv].en),'right');assert.equal(await say('@win3','amen'),'ignored');expected.win+=15}
  if(f.phase==='wall'&&f.game===1){const x=await call('state');assert.equal(x.champions[0].name,'@win');assert.equal(x.champions[0].points,expected.win);expected.first=expected.win}
  if(f.phase==='wall'&&f.game===2){const x=await call('state');assert.equal(x.champions[0].points,expected.win-expected.first);assert.equal(x.wall[0].points,expected.win)}
 }
 await call('host',{action:'hide',name:'@win'},process.env.HOST_TOKEN);assert(!(await call('state')).champions.some(p=>p.name==='@win'))
 assert.equal(Object.keys(kinds).length,11,Object.keys(kinds)+'')
 assert.equal(learned,2);for(let s=0;s<40000;s+=1777){const G=partyFrames(s);G.forEach((f,i)=>{if(f.phase==='learn')assert.equal(G[i+1].party,'lesson '+f.learn)})}
 now=o+43200000;assert.equal((await call('state')).phase,'finished')
}finally{Date.now=clock;server.close();rmSync(dir,{recursive:true,force:true})}
console.log('Passed the game day: '+Object.keys(party).length+' questions, '+partyFrames(9000).at(-2).game+' games from 11:30, typed words, puzzles, winners, scores.')
