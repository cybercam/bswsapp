const $=s=>document.querySelector(s), app=$('#app'),path=location.pathname
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pair=x=>'<span class="te" lang="te">'+esc(x.te)+'</span><span class="en">'+esc(x.en)+'</span>'
const btn=(id,t,cl='')=>'<button class="'+cl+'" data-act="'+id+'">'+t+'</button>'
const pad=n=>String(n).padStart(2,'0')
let timeout
function toast(t){$('#toast').textContent=t;clearTimeout(timeout);timeout=setTimeout(()=>$('#toast').textContent='',3500)}
async function api(url,body,token){
 const r=await fetch(url,{headers:{...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
 const x=await r.json();if(!r.ok)throw Error(x.error);return x
}
const [bank,chapters,archive,links]=await Promise.all(['journey','chapters','practice','connections'].map(x=>api('/'+x+'.json')))
const all=bank.concat(archive,links)
let mem={}
function read(k,d){try{return JSON.parse(localStorage.getItem('bsws26-'+k))??mem[k]??d}catch{return mem[k]??d}}
function save(k,v){mem[k]=v;try{localStorage.setItem('bsws26-'+k,JSON.stringify(v))}catch{toast('Progress available for this tab only')}}
let progress=read('progress',{}),player=read('player',null)
if(!player){player=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');save('player',player)}
const complete=q=>progress[q.id]===true,seen=q=>typeof progress[q.id]==='boolean'
function record(q,a){if(!a)return;progress[q.id]=complete(q)||a===q.answer;save('progress',progress)}
const slice=c=>bank.slice(c*14,c*14+14)
const sky='<svg class="sky" viewBox="0 0 440 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><radialGradient id="halo"><stop stop-color="#ffe19b" stop-opacity=".55"/><stop offset="1" stop-color="#ffc477" stop-opacity="0"/></radialGradient></defs><circle cx="320" cy="75" r="80" fill="url(#halo)"/><path fill="#ffedbc" d="M320 14l4 55 22-12-17 16 38 2-38 2 15 16-20-11-4 67-4-67-19 10 14-15-39-2 39-2-14-16 19 12z"/>'+Array.from({length:48},(_,i)=>'<circle cx="'+(i*79%440)+'" cy="'+(i*i*23%166)+'" r="'+(.6+i%3*.35)+'" fill="#ffe0ab"/>').join('')+'<path d="M0 260Q130 162 250 205T455 161V260" fill="#562f49"/><path d="M0 260L197 218L213 218V189H239V177H268V197H285V158H310Q322 127 335 158H347V185H370V174H380V163H401V187H440V260" fill="#281b35"/><path d="M0 260Q130 240 240 229T440 203V260" fill="#191329"/><path d="M225 201h5v8h-5zm80-31h5v9h-5zm20 15h5v10h-5zm64-10h5v9h-5z" fill="#ffd47b"/></svg>'
let list=[],pos=0,choice='',label='',unit=-1
function home(){
 const count=bank.filter(complete).length,done=chapters.filter((c,i)=>slice(i).every(complete)).length,miss=all.filter(q=>seen(q)&&!complete(q))
 const next=bank.findIndex(q=>!complete(q))
 app.innerHTML='<section class="hero">'+sky+'<div class="label">23 & 24 DECEMBER 2026 · TELUGU + ENGLISH</div><h1>The Christmas Journey</h1><h2 class="te" lang="te">వాగ్దానం నుంచి క్రీస్తు వరకు</h2><p>Follow the promise from Eden to Bethlehem and beyond. Answer at your own pace. Come back to any question you missed.</p><div class="group block">'+btn(next<0?'finish':'chapter'+Math.floor(next/14),next<0?'View completion card':count?'Continue journey':'Begin in Eden','primary')+(miss.length?btn('review','Try again · '+miss.length):'')+'</div></section><div class="row block"><h2>'+done+' / 12 chapters mastered</h2><p>'+count+' of 168 correct · '+bank.filter(seen).length+' attempted on this device</p></div>'+
 [0,1].map(d=>'<div class="block label">'+(d?'24 DEC · THE CHILD & THE WITNESSES':'23 DEC · PROMISES, MATTHEW & LUKE')+'</div><div class="grid">'+chapters.slice(6*d,6*d+6).map((ch,k)=>{
 const i=k+6*d,b=slice(i),m=b.filter(complete).length
 return btn('chapter'+i,'<span class="row"><span class="label">'+pad(i+1)+'</span><small>'+(m===14?'✓ Mastered':m+' / 14')+'</small></span><span>'+pair(ch.title)+'</span><span class="meter">'+b.map(q=>'<i class="'+(complete(q)?'done':seen(q)?'tried':'')+'"></i>').join('')+'</span>','tile')
 }).join('')+'</div>').join('')+
 '<section class="card block"><div class="row"><h2>Connections</h2><span>'+links.filter(complete).length+' / 72 correct</span></div><p>Revisit the ideas across different books. Some questions return from the main journey.</p><div class="block">'+btn('links','Study connections')+'</div></section><section class="card block"><div class="row"><h2>Extra practice</h2><span>'+archive.filter(complete).length+' / 149 correct</span></div><p>From the December 18–22 BSWS shows. Separate from the twelve chapters.</p><div class="group block">'+['All','Matthew','Luke','Isaiah','Micah','John','Galatians','Philippians'].map(b=>btn('book'+b,b)).join('')+'</div></section><p class="minor block">Practice progress stays in this browser. A chapter is mastered when you have answered all fourteen correctly, including retries. No prizes or monthly points.</p>'
}
function card(q,selected='',show=false,tally=null,enabled=false){
 const good=selected===q.answer
 if(stage&&show){
  const answer=q.options.find(o=>o.l===q.answer)
  return '<div class="verse">'+esc(q.reference)+'</div><div class="question">'+pair(q.prompt)+'</div><div class="answer right"><span class="letter">'+q.answer+'</span><span>'+pair(answer.t)+'</span></div><div class="explain">'+pair(q.why)+'</div><div class="row block minor">'+tally.map((n,i)=>'<span>'+('ABC'[i])+' · '+n+'</span>').join('')+'</div>'
 }
 return (q.id.startsWith('bsws-v26-')?'<div class="verse">'+esc(q.reference)+'</div>':'')+'<div class="question">'+pair(q.prompt)+'</div><div class="answers '+(q.options.length>3?'multi':'')+'">'+q.options.map((o,i)=>'<button '+(enabled?'':'disabled')+' data-act="pick'+o.l+'" class="answer '+(show&&o.l===q.answer?'right':o.l===selected?'picked':'')+'"><span class="letter">'+o.l+'</span><span>'+pair(o.t)+(tally?'<small>'+tally[i]+' responses</small>':'')+'</span></button>').join('')+'</div>'+
 (show?'<div class="explain"><strong>'+(selected?(good?'Correct · ':'Try this again later · '):'')+q.answer+' &nbsp; '+esc(q.reference)+'</strong>'+(q.why?pair(q.why):'<p>Read the passage and explain the answer in your own words.</p>')+'</div>':'')
}
function start(a,t,c=-1){list=a;label=t;unit=c;pos=Math.max(0,a.findIndex(q=>!complete(q)));choice='';practice()}
function practice(){
 const q=list[pos]
 app.innerHTML='<div class="row top">'+btn('home','All chapters')+'<strong>'+esc(label)+'</strong><span class="label">'+(pos+1)+' / '+list.length+'</span></div><section class="card">'+(unit>=0&&pos===0&&label!=='Review'?'<div class="minor">'+pair(chapters[unit].intro)+'</div>':'')+card(q,choice,!!choice,null,!choice)+'</section><div class="row block">'+(pos?btn('prev','Previous'):'<span></span>')+(choice?btn('next',pos+1===list.length?'See results':'Next question · Swipe up','primary'):'<small>Select one answer</small>')+'</div>'
}
function end(){
 const left=list.filter(q=>!complete(q))
 app.innerHTML='<section class="card center"><div class="label">'+esc(label)+'</div><h1>'+list.filter(complete).length+' / '+list.length+' mastered</h1><p>'+(left.length?'You can retry just the questions you missed.':'You have answered every question here correctly.')+'</p><div class="group block">'+(left.length?btn('retry','Retry '+left.length,'primary'):unit>=0&&unit<11?btn('chapter'+(unit+1),'Next chapter','primary'):'')+(bank.every(complete)?btn('finish','Completion card','primary'):'')+btn('home','All chapters')+'</div></section>'
}
const isHost=path==='/host',stage=path==='/stage'
let auth='',state=null,lastStamp='',busy=false,roundAnswer='',epoch=0
function hostLogin(){
 app.innerHTML='<section class="card"><h2>Host console</h2><p class="block">Enter the operator token for this learning room.</p><form id="login" class="group block"><input aria-label="Operator token" autocomplete="off" type="password" required><button class="primary">Unlock</button></form></section>'
 $('#login').onsubmit=async e=>{e.preventDefault();try{const t=$('#login input').value,x=await api('/api/state',null,t);if(!x.queue)throw Error('Access denied');auth=t;hostPanel();run()}catch(e){toast(e.message)}}
}
function hostPanel(){
 app.innerHTML='<div class="row top"><h2>Host console</h2><div class="group"><a target="_blank" href="/stage">Broadcast screen</a><a target="_blank" href="/live">Viewer room</a></div></div><section class="card"><div class="group"><select id="jump" aria-label="Question">'+bank.map((q,i)=>'<option value="'+i+'">'+pad(q.chapter)+'.'+(i%14+1)+' · '+esc(q.prompt.en)+'</option>').join('')+'</select>'+btn('intro','Introduce')+btn('open','Open selected','primary')+'</div><div class="group block">'+btn('reveal','Reveal answer','primary')+btn('advance','Next question')+btn('recap','Chapter recap')+btn('waiting','Standby')+btn('finished','End show')+'</div><div class="group block">'+btn('schedule','Arm both afternoons')+'<small>23 & 24 Dec 2026 · 2–4:30 pm IST. Standby cancels automatic playback.</small></div></section><section class="card"><form class="group" id="greet"><input aria-label="Approved display name" placeholder="@approved_name" maxlength="27" required><button>Welcome for 12s</button>'+btn('clear','Clear')+'</form><p class="minor">Use only an opt-in, moderator-approved name. Pending chat requests appear below.</p><div id="queue"></div></section><div id="display"></div>'
 $('#greet').onsubmit=e=>{e.preventDefault();command({action:'greet',name:$('#greet input').value.trim()});$('#greet input').value=''}
}
async function command(body){
 try{await api('/api/host',body,auth);epoch++;await refresh()}catch(e){toast(e.message)}
}
let stale=0
async function refresh(){
 const ticket=++epoch
 try{
 const x=await api('/api/state',null,auth)
 if(ticket!==epoch)return
 if(stale){lastStamp='';stale=0}
 if(!state||x.round!==state.round)roundAnswer=read('last',{}).round===x.round?read('last',{}).answer:''
 if(x.phase==='reveal'&&roundAnswer&&path==='/live'&&(state?.phase!=='reveal'||state?.round!==x.round))record(bank[x.i],roundAnswer)
 const newRound=state?.round!==x.round;state=x
 if(isHost&&newRound)$('#jump').value=x.i
 const stamp=JSON.stringify([x.round,x.phase,x.greeting,x.total,x.queue,roundAnswer])
 if(stamp!==lastStamp){
   lastStamp=stamp
   const q=bank[x.i],c=q.chapter-1,ch=chapters[c],open=x.phase==='open',show=x.phase==='reveal'
   const heading='<div class="row"><div class="label">'+pad(c+1)+' / 12 · '+esc(ch.title.en)+'</div><div class="minor">'+(x.review?'RECALL':'Q '+(x.i%14+1)+' / 14')+' &nbsp;·&nbsp; '+x.total+' responses &nbsp; <strong class="gold" id="timer"></strong></div></div>'
   let view=''
   if(open||show)view=heading+card(q,roundAnswer,show,x.tally,open&&path==='/live'&&!roundAnswer)+'<div class="row block"><span class="label">'+(show?'చదివి చూద్దాం · READ THE PASSAGE':roundAnswer?'Answer saved · '+roundAnswer:'మీ జవాబు · A / B / C')+'</span><span class="minor">'+(x.mode==='schedule'?'Scheduled':'Host paced')+'</span></div>'
   else if(x.phase==='intro')view=heading+'<div class="center"><h1>'+esc(ch.title.en)+'</h1><h2 class="te">'+esc(ch.title.te)+'</h2><div class="question">'+pair(ch.intro)+'</div></div>'
   else if(x.phase==='recap')view=heading+'<div class="center"><h1>మీ మాటల్లో చెప్పండి</h1><p>Can you retell this chapter using these three passages?</p><div class="grid">'+[0,9,13].map(j=>{const p=slice(c)[j];return '<div class="card"><span class="gold">'+esc(p.reference)+'</span><h2>'+pair(p.options.find(o=>o.l===p.answer).t)+'</h2></div>'}).join('')+'</div></div>'
   else view='<div class="center"><div class="label">BSWS · CHRISTMAS 2026</div><h1>'+(x.phase==='finished'?'Merry Christmas!':x.phase==='overnight'?'The promise continues':'The Christmas Journey')+'</h1><h2 class="te">'+(x.phase==='finished'?'క్రిస్మస్ శుభాకాంక్షలు!':'వాగ్దానం నుంచి క్రీస్తు వరకు')+'</h2><p class="block">'+(x.phase==='finished'?'Share one connection you learned today.':x.phase==='overnight'?'Join us on 24 December at 2 pm IST.':'23 & 24 December · Telugu + English · Join at any chapter')+'</p></div>'
   if(x.greeting)view+='<div class="welcome">స్వాగతం · Welcome, '+esc(x.greeting.name)+'</div>'
   const out=isHost?$('#display'):app
   out.innerHTML='<section class="card '+(!open&&!show?'center':'')+'">'+view+'</section>'+(path==='/live'?'<p class="minor block">Your first answer counts for this round. Stay through the reveal to save progress on this device. <a href="/">Practice missed chapters</a></p>':'')
   if(stage)requestAnimationFrame(fitStage)
   if(isHost){
    $('#queue').innerHTML=x.queue.map((g,i)=>'<div class="group block">'+esc(g.name)+btn('allow'+i,'Approve')+btn('deny'+i,'Dismiss')+'</div>').join('')
    $('[data-act="reveal"]').disabled=!open||x.mode!=='manual'
   }
 }
 if($('#timer'))$('#timer').textContent=x.until?Math.max(0,Math.ceil((x.until-x.now)/1000))+'s':''
 }catch(e){if(++stale===3)(isHost?$('#display'):app).innerHTML='<div class="card">Reconnecting to the learning room…</div>'}
}
function fitStage(){
 if(!stage)return
 app.style.transform='';const box=app.getBoundingClientRect()
 const scale=Math.min(1,(innerHeight*.90-box.top)/Math.max(1,box.height))
 app.style.transform='scale('+scale+')'
}
window.addEventListener('resize',fitStage)
document.fonts.ready.then(fitStage)
async function run(){await refresh();setTimeout(run,1000)}
app.onclick=async e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 e.preventDefault()
 const a=b.dataset.act
 if(path==='/'){
 if(a==='home')home()
 else if(a.startsWith('chapter')){let c=Number(a.slice(7));start(slice(c),chapters[c].title.en,c)}
 else if(a==='links')start(links,'Connections')
 else if(a.startsWith('book')){let bk=a.slice(4);start(archive.filter(q=>bk==='All'||q.reference.startsWith(bk)),bk+' · Extra practice')}
 else if(a==='review')start(all.filter(q=>seen(q)&&!complete(q)),'Review')
 else if(a==='retry')start(list.filter(q=>!complete(q)),'Review',unit)
 else if(a==='finish'&&bank.every(complete))app.innerHTML='<section class="hero center"><div class="label">BIBLE STUDY WITH STEFFI · CHRISTMAS 2026</div><h1>The Christmas Journey</h1><h2>12 chapters · 168 answers mastered</h2><h2 class="te">వాగ్దానం నుంచి క్రీస్తు వరకు</h2><div class="block">Genesis 3:15 · Micah 5:2 · John 1:14 · Acts 3:25–26</div><div class="block">'+btn('home','All chapters')+'</div></section>'
 else if(a.startsWith('pick')&&!choice){choice=a.slice(-1);record(list[pos],choice);practice();return}
 else if(a==='next'){choice='';++pos>=list.length?end():practice()}
 else if(a==='prev'){choice='';pos--;practice()}
 window.scrollTo(0,0)
 }else if(isHost&&state){
 const i=Number($('#jump').value)
 if(a==='schedule'&&!confirm('Switch to automatic playback for 23 and 24 December 2026 from 14:00 to 16:30 IST? Outside those times the room waits or closes.'))return
 if(a==='advance')return command(state.i===167?{action:'finished',i:167}:{action:'open',i:state.i+1})
 if(a.startsWith('allow')||a.startsWith('deny')){const g=state.queue[Number(a.replace(/\D/g,''))];return command({...g,action:a.startsWith('allow')?'greet':'dismiss'})}
 command({action:a,i,round:state.round})
 }else if(path==='/live'&&a.startsWith('pick')&&!busy&&!roundAnswer){
 const round=state.round,answer=a.slice(-1);busy=true
 try{await api('/api/vote',{round,answer,player});save('last',{round,answer});if(state.round===round)roundAnswer=answer;await refresh()}catch(e){toast(e.message)}finally{busy=false}
 }
}
if(path==='/')home()
else if(isHost){document.body.className='host';hostLogin()}
else{if(stage)document.body.className='stage';run()}

let touch
app.addEventListener('touchstart',e=>{if(path==='/'&&list.length&&$('.answers'))touch=[e.touches[0].clientX,e.touches[0].clientY,scrollY]},{passive:true})
app.addEventListener('touchend',e=>{
 if(!touch)return
 const [x,y,sy]=touch;touch=null
 const dy=e.changedTouches[0].clientY-y
 if(Math.abs(e.changedTouches[0].clientX-x)>60||Math.abs(dy)<65||Math.abs(sy-scrollY)>8)return
 if(dy<0&&choice&&innerHeight+scrollY>=document.documentElement.scrollHeight-10)$('[data-act="next"]')?.click()
 else if(dy>0&&scrollY===0)$('[data-act="prev"]')?.click()
},{passive:true})
