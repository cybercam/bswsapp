import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {verses,words,judge,score,frames,dates,dayStart,dayState,gapCard,orderCard,orderTyped,recordBook,PASS,NEAR} from './memory.mjs'
import {readings,cards,afternoons} from './reading.mjs'
import {quests,plan,questTyped} from './quests.mjs'
import {comments} from './yt-comments.mjs'
// make-verses.py has checked every card against the Bible pages. Here: the cards and the judge.
for(const [k,v] of verses.entries()){const c=gapCard(k);assert.equal(c.options.find(o=>o.l===c.answer).t.te,v.gap.te[0]);assert(words(v)[v.gap.w].startsWith(v.gap.te[0]),v.ref);assert(words(v).length<=10)}
for(const [k,v] of verses.entries()){
 const o=orderCard(k),w=words(v);assert(o.chips.length>=3&&new Set(o.chips).size===o.chips.length);assert(!'1234'.startsWith(o.answer),v.ref)
 o.blanks.forEach((i,j)=>assert(w[i].startsWith(o.chips[o.answer[j]-1]),v.ref));assert.deepEqual([...o.blanks].sort((a,b)=>a-b),o.blanks)
}
for(const t of ['321','3 2 1','3,2,1','ans: 3-2-1','Answer 321 🙏','౩౨౧','3️⃣2️⃣1️⃣','option 321'])assert.equal(orderTyped(t),'321',t)
for(const t of ['John 3 2 1','Amen','B'])assert.equal(orderTyped(t),'',t)
assert.equal(verses.length,30);assert.equal(new Set(verses.map(v=>v.ref)).size,30)
const at=ref=>verses.findIndex(v=>v.ref===ref)
// Telugu typed in English letters, the way people do it
for(const [ref,t] of Object.entries({
 'Luke 2:11':'daveedu pattanamandu nedu rakshakudu mee koraku putti yunnadu','John 1:1':'aadiyandu vakyamundenu vakyamu devuni yoddha undenu vakyamu devudai yundenu',
 'John 14:6':'nene margamunu satyamunu jeevamunu','Isaiah 9:6':'manaku sisuvu puttenu manaku kumarudu anugrahimpabadenu','1 John 4:19':'aayane modata manalanu preminchenu ganuka manamu preminchuchunnamu',
 'Luke 1:46':'naa pranamu prabhuvunu ghanaparachuchunnadi','John 1:14':'aa vakyamu sareeradhariyai krupasatya sampurnudugaa manamadhya nivasinchenu','Isaiah 60:1':'neeku velugu vachiyunnadi lemmu tejarillumu',
 'Luke 1:30':'mariya bhayapadakumu devuni valana neevu krupa pondithivi','John 1:29':'idigo lokapapamunu mosikonipovu devuni gorrepilla'}))assert.equal(judge(t,at(ref)),'pass',ref+' '+score(t,at(ref)))
// typed by real viewers on 23 December
for(const [ref,t,r] of [['Micah 5:2','But you, Bethlehem Ephrathah, though you are small among the clans of Judah, out of you will come for me one who is to be ruler in Israel; his origins date back to ancient times','pass'],['Micah 5:2','Micah 5:2.... Out of you will come for me the one who will be ruler over Israel; his origins date back to ancient times, from everlasting to everlasting.','pass'],['Isaiah 60:1','Isaiah 60:1 Arise, shine, for your light has come; the glory of the LORD has risen upon you.','pass'],['Isaiah 9:6','For unto us a child is born, unto us a son is given: and the government shall be upon his shoulder','pass']])assert.equal(judge(t,at(ref)),r,t+' '+score(t,at(ref)))
const near=[]
verses.forEach((v,k)=>{
 for(const t of [v.te,v.en,...v.accept,v.accept[0]+' (KJV) amen',v.teRef+' '+v.te+' ఆమేన్ 🙏',v.te.replaceAll('ె','ే').replaceAll(' ','  ')])assert.equal(judge(t,k),'pass',v.ref+': '+t+' '+score(t,k))
 const w=words(v)
 assert.notEqual(judge(w.slice(0,w.length>>1).join(' '),k),'pass',v.ref+' half')
 assert.notEqual(judge(w.filter((_,i)=>i!==v.gap.w).join(' '),k),'pass',v.ref+' without its key word')
 for(const t of ['Praise the Lord','merry christmas to all from hyderabad','B','🙏🙏','దేవునికి స్తోత్రం కలుగును గాక ఆమేన్','good morning sister, very nice quiz today, i like it so much',v.teRef,v.ref])assert.notEqual(judge(t,k),'pass',v.ref+': '+t+' '+score(t,k))
 verses.forEach((o,n)=>{if(n!==k)for(const t of [o.te,o.en,...o.accept]){const r=judge(t,k);assert.notEqual(r,'pass',v.ref+' / '+o.ref);if(r==='near')near.push(o.ref+'→'+v.ref)}})
})
let worst=0
for(const [c,g] of Object.entries(readings))g.verses.forEach((x,i)=>verses.forEach((v,k)=>{const [,vc,a,b]=v.ref.match(/(.+):(\d+)-?(\d*)/);if(vc===c&&i+1>=+a&&i+1<=+(b||a))return;for(const t of [x.te,x.en])if(judge(t,k)==='pass')worst=(console.log('  also passes',v.ref,'←',c+':'+(i+1)),worst+1)}))
// Which verse, which chapter, prophecies
for(const q of Object.values(quests)){
 const right=q.options.find(o=>o.l===q.answer);assert.equal(new Set(q.options.map(o=>o.t.en)).size,3);assert.equal(new Set(q.options.map(o=>o.t.te)).size,3)
 for(const o of q.options)for(const t of [o.t.en,o.t.te,o.t.te+' 🙏',...(o.say?[o.say]:[])])assert.equal(questTyped(q,t),o.l,q.id+' '+t)
 assert.equal(questTyped(q,'Praise the Lord'),'');assert.equal(questTyped(q,q.options[0].t.en+' or '+q.options[1].t.en),'')
 if(q.kind==='verse')assert.equal(right.t.en,q.reference);if(q.kind==='chapter')assert(q.reference.startsWith(right.t.en+':'))
}
// The timetable
{
 let t=0;const ids=[]
 for(const f of frames){assert.equal(f.at,t);assert(f.end>f.at);t=f.end;if(f.phase==='question'&&!f.gap&&!f.quest)ids.push(f.i)}
 assert.equal(t,43200);const mine=new Set(afternoons.flat().map(f=>f.i))
 assert.equal(ids.length,30);assert.equal(new Set(ids).size,30);assert(ids.every(i=>cards[i]&&!mine.has(i)))
 assert.deepEqual(frames.filter(f=>f.phase==='song').map(f=>f.at),[3420,7020,10620,14220,16000,17690,30420,34020,42510]) // where the music track has the song
 const q=frames.filter(f=>f.quest).map(f=>f.quest);assert.equal(q.length,68);assert.equal(new Set(q).size,68);assert.deepEqual([...q].sort(),Object.values(plan).flat(2).sort())
 for(let k=0;k<30;k++)assert(frames.filter(f=>f.phase==='recite'&&f.mv===k).length>=3,verses[k].ref)
 for(const f of frames.filter(f=>f.phase==='leave')){const h=Number(f.next.split(':')[0])+Number(f.next.split(':')[1])/60;assert.equal((f.end/3600+9)%12,h%12)}
}
for(const [d,date] of dates.entries()){
 const s={mode:'day',date,run:'t',results:{}},o=dayStart(date)
 assert.equal(dayState(s,o-1).phase,'waiting');assert.equal(dayState(s,o+43200000).phase,'finished')
 assert.equal(dayState(s,o+5*3600000).chapter,['Genesis 3','Luke 1'][d]);assert.equal(dayState(s,o+7.5*3600000-1).phase,'summary');assert.equal(dayState(s,o+7.5*3600000).phase,'learn')
 for(let t=0;t<43200;t+=7){const x=dayState(s,o+t*1000);assert(x.until>o+t*1000&&x.phase)}
}
// Through the real server, with typed times
const dir=mkdtempSync(join(tmpdir(),'bsws-day-')),clock=Date.now
Object.assign(process.env,{STATE_FILE:join(dir,'s.json'),BOOK_FILE:join(dir,'b.json'),BIND:'127.0.0.1',PORT:'0',HOST_TOKEN:randomUUID(),CHAT_TOKEN:randomUUID()})
const {server}=await import('./server.mjs');await new Promise(r=>server.listening?r():server.once('listening',r))
const call=async(route,body,token)=>(await fetch('http://127.0.0.1:'+server.address().port+'/api/'+route,{method:body?'POST':'GET',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:body&&JSON.stringify(body)})).json()
const say=(name,text,ts)=>call('chat',{action:'comment',name,text,ts},process.env.CHAT_TOKEN).then(x=>x.result)
try{
 const o=dayStart(dates[1]);let now=o;Date.now=()=>now
 assert.equal((await call('host',{action:'day'},process.env.HOST_TOKEN)).phase,'learn')
 const F=frames,goto=(f,s=0)=>{now=o+(f.at+s)*1000}
 const row=F.find(f=>f.phase==='order'),ans=orderCard(row.mv).answer;goto(row,20)
 assert(!JSON.stringify(await call('state')).includes('"answer"'))
 assert.equal(await say('@order','1234'.slice(0,ans.length)),'wrong');assert.equal(await say('@order',[...ans].join(' ')),'right');assert.equal(await say('@order','12'),'right');assert.equal(await say('@x','99'),'ignored')
 let y=await call('state');assert.equal(y.passes,1);assert.equal(y.near,0);assert.deepEqual(y.passed,[{name:'@order',points:5}])
 goto(row,2);assert.notEqual(await say('@soon',ans),'right') // nobody has seen the card yet
 goto(row,52);assert.equal(await say('@tail',ans),'right');assert.equal((await call('state')).order.answer,ans);goto(row,59);assert.notEqual(await say('@over',ans),'right')
 const word=F.find(f=>f.gap);goto(word,20)
 const right=gapCard(word.mv).answer
 assert.equal(await say('@asha',right+' 🙏'),'right');assert.equal(await say('@asha','A'),'repeat');assert.equal(await say('@ravi','🎄'),'ignored')
 goto(word,54);assert.equal(await say('@behind',right),'right');goto(word,58);assert.equal(await say('@late','A'),'closed');assert.equal(await say('@slow',right,now-16000),'right') // typed in time, arrived late
 {const f=F.filter(f=>f.gap)[6],c=gapCard(f.mv),te=c.options.find(o=>o.l===c.answer).t.te,wrong=c.options.find(o=>o.l!==c.answer).t.te;goto(f,20) // Luke 1:31
  assert.equal(te,'యేసు');assert.equal(await say('@w1','ఆ, '+te),'right');assert.equal(await say('@w2',te+' 🙏'),'right');assert.equal(await say('@w3','Jesus'),'right');assert.equal(await say('@w4',wrong),'wrong')
  assert.equal(await say('@w5',{A:'ఎ',B:'బి',C:'సి'}[c.answer]),'right');assert.equal(await say('@w6','praise the lord'),'ignored');assert.equal(await say('@w7',te+' '+wrong),'ignored')}
 {const f=F.find(f=>f.quest==='chapter 14'),q=quests[f.quest],w=q.options.find(o=>o.l!==q.answer);goto(f,20) // Luke 2:19
  assert.equal(await say('@q1','2'),'right');assert.equal(await say('@q2','Luke 2'),'right');assert.equal(await say('@q3','లూకా 2'),'right');assert.equal(await say('@q4',w.t.te),'wrong');assert.equal(await say('@q5',q.answer),'right');assert.equal(await say('@q1','b'),'repeat')
  assert.equal((await call('state')).winners,undefined);assert.equal((await call('state')).card.answer,undefined);goto(f,50);const x=await call('state');assert.deepEqual(x.winners.map(w=>w.name+w.points),['@q110','@q210','@q310','@q510'])
  for(const n of ['@q1','@q2','@q3','@q5'])await call('host',{action:'hide',name:n},process.env.HOST_TOKEN);assert.equal((await call('state')).winners.length,0)}
 goto(word,20);assert.equal(await say('@tone',right+' 🙏🏽'),'right');assert.equal((await call('state')).card.answer,undefined)
 for(const name of ['__proto__','constructor'])assert.equal(await say(name,'A'),right==='A'?'right':'wrong')
 {const f=F.filter(f=>f.gap)[2];goto(f,20);assert.equal(await say('@old',gapCard(f.mv).answer,now-300000),'closed');assert.equal(await say('@old',gapCard(f.mv).answer),'right')} // an old letter does not use up today's answer
 const type=F.find(f=>f.phase==='recite');goto(type,60)
 assert.equal(await say('@asha',verses[0].te),'pass')
 assert.equal(await say('@ravi',words(verses[0]).slice(0,3).join(' ')),'no');assert.equal(await say('@ravi',words(verses[0]).slice(3).join(' ')),'pass') // in two comments
 assert.equal(await say('@evil<img src=x>',verses[0].te),'pass')
 let x=await call('state');assert.equal(x.passes,3);assert(!JSON.stringify(x).includes('<'))
 {const t=now;goto(F[F.indexOf(type)+1],25);assert.equal(await say('@outage',verses[0].te,t),'pass');now=t}
 goto(F[F.indexOf(type)+1],2);assert.equal(await say('@mary',verses[0].te,now-6000),'pass')
 goto(F[F.indexOf(type)+1],20);assert.equal(await say('@copy',verses[0].te),'ignored') // the verse is on screen now
 assert.equal((await call('state')).passes,5)
 const again=F.find(f=>f.phase==='recite'&&f.mv===0&&f.at>type.at+3700);goto(again,30)
 assert.equal(await say('@asha',verses[0].te),'pass')
 await call('host',{action:'hide',name:'@ravi'},process.env.HOST_TOKEN)
 goto(F.find(f=>f.phase==='wall'));x=await call('state')
 assert.deepEqual(x.wall[0],{name:'@asha',points:70});assert(!x.wall.some(p=>p.name==='@ravi')) // missing word 10, verse 30, again later 30
 assert.equal(await say('@asha','!score'),'score');assert.equal(await say('@asha','!score'),'ignored');assert.deepEqual((await call('state')).note,{name:'@asha',points:70,rank:1})
 await call('chat',{action:'block',name:'@Mary'},process.env.CHAT_TOKEN);assert.equal(await say('@mary','A'),'hidden')
 assert(!(await call('state')).wall.some(p=>p.name==='@mary'))
 {const f=F.find(f=>f.block==='mix'&&f.phase==='question'&&!f.quest),a=cards[f.i].answer;goto(f,10);assert.equal(await say('@quiz',a),'right');goto(f,11);assert.equal(await say('@quiz',a),'repeat');goto(F.find(f=>f.phase==='wall'));x=await call('state');assert.equal(x.wall.find(p=>p.name==='@quiz').points,10)}
 assert.deepEqual(recordBook(process.env.BOOK_FILE).wall(),x.wall) // survives a restart
 // letters during the afternoon quiz still count
 now=o+5*3600000;for(;;now+=5000){x=await call('state');if(x.phase==='open')break}
 now+=5000;assert(['right','wrong'].includes(await say('@asha','b')));assert.equal((await call('state')).total,1)
}finally{Date.now=clock;server.close();rmSync(dir,{recursive:true,force:true})}
assert.deepEqual(comments({actions:[{addChatItemAction:{item:{liveChatTextMessageRenderer:{authorName:{simpleText:'@a'},message:{runs:[{text:'నేడు '},{emoji:{emojiId:'🙏'}}]},timestampUsec:'1766550000000000'}}}},{other:1}]}),[{name:'@a',text:'నేడు 🙏',id:undefined,ts:1766550000000}])
{ // the chat reader: comments waiting on the page
 const {waiting}=await import('./yt-comments.mjs'),item=(id,t)=>({addChatItemAction:{item:{liveChatTextMessageRenderer:{id,authorName:{simpleText:'@a'},timestampUsec:'1700000000000000',message:{runs:[{text:t}]}}}}})
 assert.deepEqual(waiting('<script>window["ytInitialData"] = '+JSON.stringify({contents:{liveChatRenderer:{actions:[item('x1','321'),item('x2','a};b')]}}})+';</script>').map(c=>[c.id,c.text]),[['x1','321'],['x2','a};b']]);assert.deepEqual(waiting('<html>'),[])
}
console.log('Passed the full day: '+frames.length+' cards, 30 verses, 30 other questions, 68 verse, chapter and prophecy questions, typed verses, late comments, its own score, blocked names. Other Bible verses that also pass: '+worst+'. Look-alikes counted as almost: '+(near.join(', ')||'none'))
