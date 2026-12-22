import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
const dir=mkdtempSync(join(tmpdir(),'bsws-test-'))
Object.assign(process.env,{STATE_FILE:join(dir,'test.json'),BIND:'127.0.0.1',PORT:'0',HOST_TOKEN:randomUUID(),CHAT_TOKEN:randomUUID()})
const {server,live}=await import('./server.mjs')
await new Promise(r=>server.once('listening',r))
const base='http://127.0.0.1:'+server.address().port
async function call(route,body,expected=200,token=process.env.HOST_TOKEN){
 const r=await fetch(base+'/api/'+route,{method:body?'POST':'GET',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:body?JSON.stringify(body):null})
 assert.equal(r.status,expected,route);return r.json()
}
try{
 const bank=JSON.parse(readFileSync('public/journey.json')),archive=JSON.parse(readFileSync('public/practice.json'))
 assert.equal(bank.length,168);assert.equal(archive.length,149)
 assert.equal(new Set([...bank,...archive].map(q=>q.id)).size,317)
 for(const q of [...bank,...archive]){
   assert(q.reference && q.prompt.te && q.prompt.en && q.options.filter(o=>o.l===q.answer).length===1)
   for(const key of ['en','te'])assert.equal(new Set(q.options.map(o=>o.t[key])).size,q.options.length)
 }
 for(const p of ['/','/host','/stage','/live','/main.js','/styles.css'])assert.equal((await fetch(base+p)).status,200)
 await call('host',{action:'open',i:0},403,'bad')
 const first=await call('host',{action:'open',i:0})
 const vote={round:first.round,player:'anonymous123',answer:'C'}
 await call('vote',vote);await call('vote',vote,409)
 await call('chat',{...vote,answer:'1'},200,process.env.CHAT_TOKEN)
 assert.equal((await call('state')).tally,undefined)
 const show=await call('host',{action:'reveal',round:first.round})
 assert.deepEqual(show.tally,[1,0,1]);await call('vote',vote,409)
 await call('host',{action:'open',i:1});await call('vote',vote,409)
 await call('host',{action:'greet',name:'<script>'},400)
 await call('chat',{action:'welcome',player:vote.player,name:'@Asha'},200,process.env.CHAT_TOKEN)
 const pending=await call('state');assert.equal(pending.queue.length,1)
 assert.equal((await call('state',null,200,'')).queue,undefined)
 await call('host',{action:'greet',player:vote.player,name:'@Asha'})
 assert.equal((await call('state')).greeting.name,'@Asha')
 assert.equal(live(Date.now()+12500).greeting,null)
 await call('host',{action:'schedule'})
 const {learningBridge}=await import('./chat-adapter.mjs')
 const handler=learningBridge({base,videoId:'demo'})
 await call('host',{action:'open',i:2})
 const ev={channelId:'test',id:'one',videoId:'demo',publishedAt:new Date().toISOString(),text:'B'}
 assert.equal(await handler({...ev,videoId:'other'}),undefined)
 assert.equal(await handler(ev),true)
 assert.equal(await handler(ev),undefined)
 await call('host',{action:'schedule'})
 const begin=Date.parse('2026-12-23T14:00:00+05:30')
 assert.equal(live(begin-1).phase,'waiting')
 let ids=new Set(),repeats=0
 for(let d=0;d<2;d++){
   const t=begin+86400000*d
   for(let i=0;i<6;i++){
     const start=t+i*1500000
     assert.equal(live(start).phase,'intro')
     for(let n=0;n<17;n++){
       let a=start+(n<14?60+n*80:1180+(n-14)*60)*1000
       const open=live(a),reveal=live(a+(n<14?35000:25000))
       assert.equal(open.phase,'open');assert.equal(reveal.phase,'reveal');assert.equal(open.round,reveal.round)
       if(open.review)repeats++;else ids.add(open.i)
     }
     assert.equal(live(start+1360000).phase,'recap')
   }
   assert.equal(live(t+9000000).phase,d?'finished':'overnight')
 }
 assert.equal(ids.size,168);assert.equal(repeats,36)
 console.log('Passed: 317 main and archive items, HTTP routes, access, duplicate/late votes, welcome moderation, 168 scheduled opens, 36 recalls, both IST cutoffs.')
}finally{server.close();rmSync(dir,{recursive:true,force:true})}
