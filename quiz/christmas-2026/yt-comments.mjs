// Reads the live's public YouTube chat (no login or key) and passes each new comment to the studio.
//   CHAT_TOKEN=… MODERATION=/path/moderation.js node yt-comments.mjs [VIDEO_ID]
// Without an id it finds the channel's live by itself (public or in the feed; an unlisted live needs its id).
// Names go on screen, so it refuses to start without the word filter.
import {createRequire} from 'node:module'
import {existsSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const {CHAT_TOKEN,MODERATION,BLOCKED_FROM,BASE='http://127.0.0.1:8787',LIVE_ID_FILE,CHANNEL_ID='UCIm4kW4KW89t-GVxogQjvTg'}=process.env
const headers={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0 Safari/537.36','Accept-Language':'en',Cookie:'CONSENT=YES+1'}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const log=(...a)=>console.log(new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata'}),'chat:',...a)
const get=async url=>(await fetch(url,{headers,signal:AbortSignal.timeout(20000)})).text()
const chatPage=id=>get('https://www.youtube.com/live_chat?is_popout=1&v='+id)
const isLive=page=>/"(invalidation|timed|reload)ContinuationData"/.test(page)&&!/"isReplay":true|liveChatReplayContinuationData/.test(page)
export const plain=message=>(message?.runs||[]).map(r=>r.text??(r.emoji?.emojiId?.length<=4?r.emoji.emojiId:'')).join('')
export function comments(chat){
 return (chat?.actions||[]).flatMap(a=>{
  const it=a.addChatItemAction?.item?.liveChatTextMessageRenderer||a.addChatItemAction?.item?.liveChatPaidMessageRenderer
  const text=it&&plain(it.message)
  return text?[{name:it.authorName?.simpleText||'Viewer',text,id:it.id,ts:Math.round(Number(it.timestampUsec)/1000)||undefined}]:[]
 })
}
async function findLive(){
 if(process.argv[2])return process.argv[2]
 if(LIVE_ID_FILE&&existsSync(LIVE_ID_FILE)){const id=readFileSync(LIVE_ID_FILE,'utf8').trim();if(/^[\w-]{11}$/.test(id))return isLive(await chatPage(id))?id:undefined} // a chosen live: never read another one
 const feed=await get('https://www.youtube.com/feeds/videos.xml?channel_id='+CHANNEL_ID)
 for(const id of [...feed.matchAll(/<yt:videoId>([\w-]{11})</g)].map(m=>m[1]).slice(0,8))if(isLive(await chatPage(id)))return id
}
// The comments already on the chat page: those typed while we were (re)connecting are among them.
export const waiting=page=>{try{return comments(JSON.parse(page.match(/ytInitialData"?\]?\s*=\s*(\{.*?\});?\s*<\/script>/s)[1]).contents.liveChatRenderer)}catch{return []}}
const since=Date.now()-60000,known=new Set()
async function read(id,send){
 const forward=async c=>{ // each comment once, nothing from before we started
  if(c.ts<since||known.has(c.id))return
  if(c.id){known.add(c.id);if(known.size>5000)known.delete(known.values().next().value)}
  const {id:_,...comment}=c;await send(comment)
 }
 const page=await chatPage(id),key=page.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1],version=page.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1]
 let token=page.match(/"continuation":"([^"]+)"/)?.[1],fails=0
 if(!key||!token)throw Error('The live chat is not open')
 log('reading https://youtu.be/'+id)
 for(const c of waiting(page))await forward(c)
 while(true){
  let chat
  try{
   const r=await fetch('https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key='+key+'&prettyPrint=false',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({context:{client:{clientName:'WEB',clientVersion:version,hl:'en'}},continuation:token}),signal:AbortSignal.timeout(20000)})
   if(!r.ok)throw Error('HTTP '+r.status)
   chat=(await r.json())?.continuationContents?.liveChatContinuation;fails=0
  }catch(e){if(++fails>20)throw e;log('read failed:',e.message);await sleep(5000);continue}
  if(!chat)return log('the chat has ended')
  for(const c of comments(chat))await forward(c)
  const n=chat.continuations?.[0]||{},next=n.invalidationContinuationData||n.timedContinuationData||n.reloadContinuationData
  if(!next?.continuation)return log('the chat has ended')
  token=next.continuation;await sleep(2000)
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(!CHAT_TOKEN||!MODERATION)throw Error('Set CHAT_TOKEN and MODERATION (the path of moderation.js)')
 const {check}=createRequire(import.meta.url)(MODERATION),stopped=new Set()
 try{for(const n of String(JSON.parse(readFileSync(BLOCKED_FROM,'utf8')).chat?.blocked||'').split(','))if(n.trim())stopped.add(n.trim().toLowerCase())}catch{}
 const post=async body=>{for(let n=0;n<4;n++)try{return await (await fetch(BASE+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+CHAT_TOKEN},body:JSON.stringify(body),signal:AbortSignal.timeout(3000)})).json()}catch(e){log('the studio did not answer:',e.message);await sleep(1500)}} // it may just be restarting
 const forward=async c=>{
  const key=c.name.trim().toLowerCase()
  if(stopped.has(key)||/biblestudywithsteffi/i.test(c.name))return
  if(check(c.text)||check(c.name)){stopped.add(key);log('a comment was blocked');return post({action:'block',name:c.name})} // also takes the name off the screens
  const x=await post({action:'comment',...c,text:c.text.slice(0,400)});if(x&&!['ignored','empty'].includes(x.result))log(c.name,'→',x.result||x.error,x.verse||'')
 }
 while(true){
  try{const id=await findLive();if(id)await read(id,forward);else log('no live yet')}catch(e){log(e.message)}
  await sleep(15000)
 }
}
