// Run as one process at the root of a dedicated HTTPS origin. No external dependencies.
import {chapterState,cards,readings,cutoff} from './reading.mjs'
const compiledReadings=JSON.stringify(readings)
import {dayState,dayStart,orderTyped,dayFor,recordBook,verses,judge} from './memory.mjs'
import {partyState,typedAnswer,trueFalse,thanks} from './party.mjs'
import {questTyped} from './quests.mjs'
import http from 'node:http'
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
const root=fileURLToPath(new URL('./public/',import.meta.url))
const build=['main.js','styles.css','memory.json'].map(f=>readFileSync(root+f).length).join('-')
const bank=JSON.parse(readFileSync(root+'journey.json'))
const {HOST_TOKEN,CHAT_TOKEN,PORT=8787,BIND='127.0.0.1',STATE_FILE='./journey-state.json',BOOK_FILE='./christmas-scores.json',SONG}=process.env
if(!HOST_TOKEN||HOST_TOKEN.length<24||CHAT_TOKEN&&(CHAT_TOKEN===HOST_TOKEN||CHAT_TOKEN.length<24))throw Error('Use separate, random 24+ character tokens. CHAT_TOKEN is optional.')
let state=existsSync(STATE_FILE)?JSON.parse(readFileSync(STATE_FILE)):{mode:'manual',phase:'waiting',i:0,run:randomUUID()}
const book=recordBook(BOOK_FILE)
let greeting=null,queue=new Map(),welcomed=new Set(),votes=new Map(),last='',tally=[0,0,0],notes=[],asked=new Map(),winners=[]
function save(next){
  writeFileSync(STATE_FILE+'.tmp',JSON.stringify(next),{mode:0o600})
  renameSync(STATE_FILE+'.tmp',STATE_FILE)
  state=next
}
const dayAt=t=>state.party?partyState(state,t,dayStart(state.date)):dayState(state,t)
function live(now){
  let {mode,phase,i,run}=state,openedAt=state.openedAt||0,until=0,review=false,slot=0
  let flow
  if(mode==='day'){
    flow=dayAt(now)
    ;({phase,i,until,openedAt=0,review=false}=flow)
  }else if(['chapters','marathon','single'].includes(mode)){
    flow=chapterState(state,now)
    ;({phase,i,until,openedAt=0,review=false}=flow)
  }else if(mode==='schedule'){
    const t=Math.floor((now-Date.parse('2026-12-23T14:00:00+05:30'))/1000)
    const day=t>=86400?1:0
    const elapsed=t-day*86400
    const chapter=day*6+Math.max(0,Math.min(5,Math.floor(elapsed/1500)))
    i=chapter*14
    const second=elapsed%1500
    let remain=0
    if(elapsed<0||elapsed>=9000){phase=elapsed<0?'waiting':day?'finished':'overnight'}
    else if(second<60){phase='intro';remain=60-second}
    else if(second<1360){
      review=second>=1180
      const length=review?60:80,open=review?25:35,local=second-(review?1180:60)
      slot=Math.floor(local/length)
      i+=review?[0,9,13][slot]:slot
      const offset=local%length
      openedAt=Math.floor(now/1000)*1000-offset*1000
      phase=offset<open?'open':'reveal'
      remain=(offset<open?open:length)-offset
    }else{phase='recap';remain=1500-second}
    until=remain?Math.floor(now/1000)*1000+remain*1000:0
  }
  const round=flow?.round??(run+'-'+i+(review?'-r':'-q'))
  if(last!==round){last=round;votes.clear();winners=[];tally=(flow?.card||cards[i]).options.map(()=>0)}
  if(greeting&&greeting.until<=now)greeting=null
  for(const [id,x] of queue)if(x.expires<=now)queue.delete(id)
  if(flow?.recite)Object.assign(flow,book.round(flow.recite))
  if(flow?.day&&['wall','bye'].includes(phase))flow.wall=book.wall()
  if(flow?.from!==undefined){
    flow.champions=book.between(flow.from,flow.openedAt)
    // after 15 seconds of the winner: today's list. Not when the thank-you card with the same list comes next.
    if(now-flow.openedAt>=15000&&!(thanks&&thanks.start===state.start&&thanks.game===flow.game))flow.players=book.played().filter(p=>p.right).slice(0,9).map(p=>({...p,minutes:p.minutes<10?p.minutes:Math.floor(p.minutes/10)*10}))
  }
  if(mode==='day'){const x=notes.find(x=>x.until>now);if(x)flow.note={name:x.name,points:x.points,rank:x.rank}}
  return {...flow,build,mode,i,phase,until,openedAt,round,review,now,greeting,total:votes.size,...(['hello','copy'].includes(phase)?{winners:winners.filter(x=>!book.hidden(x.name))}:{}),...(phase==='reveal'?{tally,...(mode==='day'?{winners:winners.filter(x=>!book.hidden(x.name))}:{})}:{})}
}
function send(res,x,status=200){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(x))}
const routes=new Map(['/','/host','/stage','/live'].map(x=>[x,'index.html']))
for(const file of ['main.js','styles.css','journey.json','practice.json','extra.json','connections.json','chapters.json','memory.json'])routes.set('/'+file,file)
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
  const path=req.url.split('?')[0]
  try{
    if(path==='/api/readings'&&req.method==='GET'){
      res.setHeader('Content-Type','application/json; charset=utf-8')
      return res.end(compiledReadings)
    }
    if(path==='/song.webm'&&SONG&&existsSync(SONG)){
      const film=readFileSync(SONG),r=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'') // Chrome needs ranges to move inside a film
      res.setHeader('Content-Type','video/webm');res.setHeader('Accept-Ranges','bytes')
      if(!r)return res.end(film)
      const from=+r[1],to=Math.min(r[2]?+r[2]:Infinity,film.length-1);if(from>to)return res.writeHead(416,{'Content-Range':'bytes */'+film.length}).end()
      return res.writeHead(206,{'Content-Range':`bytes ${from}-${to}/${film.length}`}).end(film.subarray(from,to+1))
    }
    const file=routes.get(path)
    if(req.method==='GET'&&file){
      res.setHeader('Content-Type',({'js':'text/javascript','html':'text/html','json':'application/json','css':'text/css'})[file.split('.').pop()]+'; charset=utf-8')
      return res.end(readFileSync(root+file))
    }
    const host=req.headers.authorization==='Bearer '+HOST_TOKEN
    const chat=CHAT_TOKEN&&req.headers.authorization==='Bearer '+CHAT_TOKEN
    if(req.method==='GET'&&path==='/api/state'){
      const data=live(Date.now())
      if(data.card&&data.phase==='open')data.card={...data.card,answer:undefined,...(data.card.party?{order:undefined,typed:undefined,truth:undefined,why:undefined}:{})}
      if(host)data.queue=Array.from(queue.values())
      return send(res,data)
    }
    if(req.method!=='POST'||!['/api/host','/api/chat','/api/vote'].includes(path))return send(res,{error:'No route'},404)
    if(path==='/api/host'&&!host||path==='/api/chat'&&!chat)return send(res,{error:'Access denied'},403)
    if(!req.headers['content-type']?.startsWith('application/json'))return send(res,{error:'Expected JSON'},415)
    let s='';req.setEncoding('utf8')
    for await(const b of req){s+=b;if(s.length>2048)return send(res,{error:'Too large'},413)}
    const body=JSON.parse(s),now=Date.now(),current=live(now)
    const invalid=()=>send(res,{error:'Invalid request'},400)
    if(!body||typeof body!=='object')return invalid()
    if(path==='/api/chat'&&body.action==='welcome'){
      const {name,player}=body
      if(!validName(name)||!validID(player))return invalid()
      if(queue.size<30&&!welcomed.has(player))queue.set(player,{name,player,expires:now+300000})
      return send(res,{ok:true})
    }
    if(path==='/api/chat'&&body.action==='block'){if(typeof body.name!=='string'||!body.name.trim())return invalid();book.hide(body.name.slice(0,30));notes=notes.filter(x=>x.name.toLowerCase()!==body.name.trim().slice(0,30).toLowerCase());return send(res,{ok:true})}
    if(path==='/api/chat'&&body.action==='comment')return send(res,comment(body,now))
    if(path!=='/api/host'){
      if(current.phase!=='open'||body.round!==current.round)return send(res,{error:'Round closed'},409)
      const key=(path==='/api/chat'?'yt:':'web:')+body.player
      const letter=String(body.answer).trim().toUpperCase()
      if(!validID(body.player)||!(/^[ABCDE12345]$/.test(letter)))return invalid()
      const idx='ABCDE12345'.indexOf(letter)%5
      if(idx>=tally.length)return invalid()
      if(votes.has(key))return send(res,{error:'First answer saved'},409)
      if(votes.size>=5000)return send(res,{error:'Room full'},429)
      votes.set(key,idx);tally[idx]++
      if(current.chapter&&!current.review){
        const correct='ABCDE'.indexOf(cards[current.i].answer)
        state.results[current.i]=tally[correct]/votes.size
      }
      return send(res,{ok:true})
    }
    const {action,i,name,player}=body
    if(action==='greet'){
      if(!validName(name))return invalid()
      if(player){if(queue.get(player)?.name!==name)return invalid();queue.delete(player);welcomed.add(player)}
      greeting={name,until:now+12000}
    }else if(action==='dismiss')queue.delete(player)
    else if(action==='clear')greeting=null
    else if(['chapters','marathon','single'].includes(action)){
      if(!Object.hasOwn(readings,body.chapter))return invalid()
      if(now>=cutoff)return send(res,{error:'The Christmas learning window has closed.'},409)
      save({mode:action,chapter:body.chapter,start:now,run:randomUUID(),results:{}})
    }
    else if(action==='day')save({mode:'day',date:dayFor(now),run:randomUUID(),results:{}})
    else if(action==='party'){const date=dayFor(now),start=Math.max(0,Math.floor((now-dayStart(date))/1000));save({mode:'day',party:true,start,date,run:randomUUID(),results:{}})}
    else if(action==='bye'&&state.party)save({...state,bye:now}) // the viewers chose to stop: the goodbye card stays until the show is ended
    else if(action==='hide'){if(typeof name!=='string'||!name.trim())return invalid();book.hide(name.slice(0,30))}
    else if(action==='schedule')save({mode:'schedule',run:randomUUID()})
    else if(action==='reveal'){
      if(current.phase!=='open'||current.mode!=='manual'||body.round!==current.round)return send(res,{error:'Round changed'},409)
      save({...state,phase:'reveal'})
    }else if(['open','intro','recap','waiting','finished'].includes(action)){
      if(!Number.isInteger(i)||!bank[i])return invalid()
      save({mode:'manual',i,phase:action,openedAt:now,run:randomUUID()})
      if(action==='finished'||action==='waiting'){greeting=null;queue.clear()}
    }else return invalid()
    send(res,live(now))
  }catch(err){send(res,{error:err instanceof SyntaxError?'Invalid JSON':'Unable to process request'},err instanceof SyntaxError?400:500)}
})
// One YouTube comment (yt-comments.mjs). It is judged by the time it was typed, so slow chat does not lose answers.
const LETTER=/^(?:ans(?:wer)?\s*[:\-]?\s*|option\s*)?([a-e1-5])\s*[).!]*[\s\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\u20e3]*$/iu
function comment({name,text,ts},now){
  name=String(name||'').replace(/[\p{C}<>]/gu,'').trim().slice(0,30);text=String(text||'').slice(0,400)
  if(!name||!text)return {result:'empty'}
  const day=state.mode==='day',key=name.toLowerCase(),typed=Number.isFinite(ts)&&ts<=now?ts:now // however late it arrives, it belongs to the moment it was typed
  if(day&&book.hidden(name))return {result:'hidden'}
  if(day&&/^\s*[!#/]?\s*(?:my\s*)?(?:scores?|points|rank|స్కోర్|స్కోరు|మార్కులు)\s*[?!.]*\s*$/iu.test(text)){
    if(now-typed>30000||now-(asked.get(key)||0)<30000)return {result:'ignored'} // once per viewer in 30 seconds
    if(asked.size>5000)asked.clear()
    asked.set(key,now);notes=[...notes.filter(x=>x.until>now),{name,...book.rank(name)}].slice(-10)
    notes.forEach((x,n)=>{x.until??=Math.max(now,notes[n-1]?.until||0)+7000}) // one after the other
    return {result:'score'}
  }
  // Typed in time counts, also when the picture (or the chat) was late. Typed in the first 4 seconds: nobody has seen the card yet.
  const seen=(...phases)=>[typed,typed-12000].map(t=>day?dayAt(t):live(t)).find((x,n)=>phases.includes(x.phase)&&(n||!day||typed-x.openedAt>=4000))
  if(state.party){ // the game day: greetings, copying, and answers typed as a word or numbers
    const then=seen('hello','copy','open'),current=live(now),q=then?.card
    if(then&&then.round===current.round&&(then.phase!=='open'||q.typed||q.order)){
      const id='yt:'+key,what=then.phase==='hello'?'hello '+then.turn:then.phase==='copy'?'copy '+verses[then.mv].ref:q.id
      const result=then.phase==='hello'?(/\p{L}{2}/u.test(text)?'right':''):then.phase==='copy'?({pass:'right',near:'near'})[judge(text,then.mv)]:typedAnswer(q,text)
      if(!result)return {result:'ignored'}
      if(votes.has(id))return {result:'repeat'}
      if(result!=='right')return {result}
      if(votes.size>=5000)return {result:'full'}
      votes.set(id,0);winners.push({name,points:book.pay(name,what,then.phase==='hello'?5:then.phase==='copy'?15:q.points,typed)})
      return {result}
    }
  }
  const order=day&&orderTyped(text)
  if(order){
    const then=seen('order')
    if(then)return {result:book.order(name,then.mv,then.recite,order,typed),verse:verses[then.mv].ref}
  }
  let letter=text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').match(LETTER)
  const asks=!letter&&day&&seen('open')
  const quest=day&&seen('open')?.card,named=quest?.kind==='tf'?trueFalse(text):quest?.kind&&quest.kind!=='poll'?questTyped(quest,text):''
  if(named)letter=['',named]
  else if(asks){ // the letter's Telugu name (ఎ, బి, సి), or the missing word itself: "ఆ, యేసు" (typed on air, 23 December)
    const said=text.normalize('NFC').toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(Boolean),names=[['ఎ','ఏ'],['బి','బీ'],['సి','సీ'],['డి','డీ'],['ఇ','ఈ']]
    const n=said.length===1?names.findIndex(x=>x.includes(said[0])):-1
    const words=asks.card&&said.length<=3?asks.card.options.filter(o=>said.includes(o.t.te)||said.join(' ')===o.t.en.toLowerCase()):[]
    if(n>=0)letter=['','ABCDE'[n]];else if(words.length===1)letter=['',words[0].l]
  }
  if(letter){
    const current=live(now),then=day?seen('open'):current
    if(!then||then.phase!=='open'||then.round!==current.round)return {result:'closed'}
    const idx='abcde12345'.indexOf(letter[1].toLowerCase())%5,id='yt:'+key
    if(idx>=tally.length)return {result:'closed'}
    if(votes.has(id))return {result:'repeat'}
    if(votes.size>=5000)return {result:'full'}
    votes.set(id,idx);tally[idx]++
    const card=then.card||cards[then.i],right='ABCDE'[idx]===card.answer
    if(card.kind==='poll')return {result:'vote',verse:'ABCDE'[idx]}
    if(then.chapter&&!then.review)state.results[then.i]=tally['ABCDE'.indexOf(card.answer)]/votes.size
    if(day&&right)winners.push({name,points:book.right(name,then.gap?'gap '+verses[then.mv].ref:then.quest||then.card?.id||'quiz '+then.i,typed)})
    return {result:right?'right':'wrong'}
  }
  if(!day)return {result:'ignored'}
  const then=[typed,typed-12000].map(t=>dayAt(t)).find(x=>x.phase==='recite')
  return then?{result:book.comment(name,then.mv,then.recite,text,typed),verse:verses[then.mv].ref}:{result:'ignored'}
}
function validName(x){return typeof x==='string'&&/^@?[\p{L}\p{M}0-9_.-]{1,26}$/u.test(x)}
function validID(x){return typeof x==='string'&&/^[a-zA-Z0-9_-]{8,100}$/.test(x)}
export {server,live}
server.listen(Number(PORT),BIND,()=>console.log('BSWS learning room on '+BIND+':'+PORT))
