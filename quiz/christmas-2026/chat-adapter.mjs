// Optional. Call only from the existing server-side listener for the learning broadcast.
export function learningBridge({base='http://127.0.0.1:8787',token=process.env.CHAT_TOKEN,videoId}={}){
 if(!token||!videoId)throw Error('Missing chat bridge configuration')
 const url=new URL(base)
 if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname)))throw Error('Use HTTPS or loopback')
 const ids=new Map(),processed=new Set()
 return async function onMessage(event){
   const {channelId,displayName,text,id,publishedAt}=event
   if(!id||!channelId||event.videoId!==videoId||processed.has(id)||typeof text!=='string')return
   const msg=text.trim(),welcome=/^!hi$/i.test(msg)
   if(!welcome&&!/^[abcde12345]$/i.test(msg))return
   const stamp=Date.parse(publishedAt)
   if(!Number.isFinite(stamp)||Date.now()-stamp>20000||stamp>Date.now()+2000)return
   processed.add(id);if(processed.size>5000)processed.delete(processed.values().next().value)
   if(!ids.has(channelId))ids.set(channelId,crypto.randomUUID())
   const player=ids.get(channelId)
   let payload
   if(welcome)payload={action:'welcome',player,name:displayName}
   else{
     const state=await(await fetch(new URL('/api/state',url),{signal:AbortSignal.timeout(3000)})).json()
     if(state.phase!=='open'||stamp<state.openedAt)return
     payload={player,answer:msg,round:state.round}
   }
   const res=await fetch(new URL('/api/chat',url),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(payload),signal:AbortSignal.timeout(3000),redirect:'error'})
   if(!res.ok&&res.status!==409)throw Error('Learning room rejected input '+res.status)
   return res.ok
 }
}
