// Run as one process at the root of a dedicated HTTPS origin. No external dependencies.
import {chapterState,cards,readings,cutoff} from './reading.mjs'
const compiledReadings=JSON.stringify(readings)
import http from 'node:http'
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
const root=fileURLToPath(new URL('./public/',import.meta.url))
const bank=JSON.parse(readFileSync(root+'journey.json'))
const {HOST_TOKEN,CHAT_TOKEN,PORT=8787,BIND='127.0.0.1',STATE_FILE='./journey-state.json'}=process.env
if(!HOST_TOKEN||HOST_TOKEN.length<24||CHAT_TOKEN&&(CHAT_TOKEN===HOST_TOKEN||CHAT_TOKEN.length<24))throw Error('Use separate, random 24+ character tokens. CHAT_TOKEN is optional.')
let state=existsSync(STATE_FILE)?JSON.parse(readFileSync(STATE_FILE)):{mode:'manual',phase:'waiting',i:0,run:randomUUID()}
let greeting=null,queue=new Map(),welcomed=new Set(),votes=new Map(),last='',tally=[0,0,0]
function save(next){
  writeFileSync(STATE_FILE+'.tmp',JSON.stringify(next),{mode:0o600})
  renameSync(STATE_FILE+'.tmp',STATE_FILE)
  state=next
}
function live(now){
  let {mode,phase,i,run}=state,openedAt=state.openedAt||0,until=0,review=false,slot=0
  let flow
  if(['chapters','marathon','single'].includes(mode)){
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
  if(last!==round){last=round;votes.clear();tally=cards[i].options.map(()=>0)}
  if(greeting&&greeting.until<=now)greeting=null
  for(const [id,x] of queue)if(x.expires<=now)queue.delete(id)
  return {...flow,mode,i,phase,until,openedAt,round,review,now,greeting,total:votes.size,...(phase==='reveal'?{tally}:{})}
}
function send(res,x,status=200){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(x))}
const routes=new Map(['/','/host','/stage','/live'].map(x=>[x,'index.html']))
for(const file of ['main.js','styles.css','journey.json','practice.json','extra.json','connections.json','chapters.json'])routes.set('/'+file,file)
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
    const file=routes.get(path)
    if(req.method==='GET'&&file){
      res.setHeader('Content-Type',({'js':'text/javascript','html':'text/html','json':'application/json','css':'text/css'})[file.split('.').pop()]+'; charset=utf-8')
      return res.end(readFileSync(root+file))
    }
    const host=req.headers.authorization==='Bearer '+HOST_TOKEN
    const chat=CHAT_TOKEN&&req.headers.authorization==='Bearer '+CHAT_TOKEN
    if(req.method==='GET'&&path==='/api/state'){
      const data=live(Date.now())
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
function validName(x){return typeof x==='string'&&/^@?[\p{L}\p{M}0-9_.-]{1,26}$/u.test(x)}
function validID(x){return typeof x==='string'&&/^[a-zA-Z0-9_-]{8,100}$/.test(x)}
export {server,live}
server.listen(Number(PORT),BIND,()=>console.log('BSWS learning room on '+BIND+':'+PORT))
