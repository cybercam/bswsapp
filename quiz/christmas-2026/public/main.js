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
const [bank,chapters,archive,links,extra,memory,readings]=await Promise.all([...['journey','chapters','practice','connections','extra','memory'].map(x=>api('/'+x+'.json')),api('/api/readings')])
const all=bank.concat(extra,links,archive)
const names=Object.keys(readings)
const byChapter=name=>readings[name].items.map(x=>all[x.idx])
const selectChapter=(id,name)=>'<select aria-label="Bible chapter" id="'+id+'">'+names.map(n=>'<option '+(n===name?'selected ':'')+'value="'+esc(n)+'">'+esc(n)+' · '+readings[n].items.length+' Q</option>').join('')+'</select>'
const chapterProgress=name=>byChapter(name).filter(q=>complete(q)).length
// Verses whose sentences come in a different order in the Telugu Bible are shown as one passage.
const passage=(name,n)=>{
 const g=readings[name],[a,b]=(g.together||[]).find(([a,b])=>n>=a&&n<=b)||[n,n],vs=g.verses.slice(a-1,b)
 return {a,b,label:a===b?String(a):a+'–'+b,te:vs.map(v=>v.te).join(' '),en:vs.map(v=>v.en).join(' ')}
}
let readingName='Matthew 1'
function readChapter(name){
 readingName=name
 const c=readings[name]
 const buttons=btn('beginText','Start all '+c.items.length+' questions','primary')+(chapterProgress(name)>0&&chapterProgress(name)<c.items.length?btn('continueText','Resume'):'')
 app.innerHTML='<div class="row top">'+btn('home','All chapters')+selectChapter('chapterPicker',name)+'</div><div class="label">READ FIRST · '+c.verses.length+' VERSES</div><h1>'+esc(name)+'</h1><h2 class="te">'+esc(c.te)+'</h2><p>BSWS Telugu Bible · World English Bible</p><p class="minor">'+chapterProgress(name)+' / '+c.items.length+' mastered · Read first, then try the quiz.</p><div class="group block">'+buttons+'</div><section class="card block reading">'+c.verses.map((_,i)=>passage(name,i+1)).filter((p,i)=>p.a===i+1).map(p=>'<p><b class="gold">'+p.label+'</b> '+pair(p)+'</p>').join('')+'</section><div class="group block">'+buttons+'</div>'
 $('#chapterPicker').onchange=e=>{readChapter(e.target.value);window.scrollTo(0,0)}
}
function chapterPanel(){
 const name=read('reader','Matthew 1')
 const selected=Object.hasOwn(readings,name)?name:'Matthew 1'
 return '<section class="card block"><div class="label">CHAPTER BY CHAPTER</div><h2 class="te">మొదట అధ్యాయం చదవండి</h2><p>Read the full chapter, then answer its questions in verse order.</p><div class="group block">'+selectChapter('reader',selected)+btn('readText','Read chapter','primary')+btn('extra','84 new questions')+'</div></section>'
}
let mem={}
function read(k,d){try{return JSON.parse(localStorage.getItem('bsws26-'+k))??mem[k]??d}catch{return mem[k]??d}}
function save(k,v){mem[k]=v;try{localStorage.setItem('bsws26-'+k,JSON.stringify(v))}catch{toast('Progress available for this tab only')}}
let progress=read('progress',{}),player=read('player',null)
if(!player){player=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');save('player',player)}
const complete=q=>progress[q.id]===true,seen=q=>typeof progress[q.id]==='boolean'
function record(q,a){
 if(!a)return
 progress[q.id]=complete(q)||a===q.answer
 if(a===q.answer){
  const group=readings[q.reference.split(':')[0]]
  for(const idx of group?.also[all.indexOf(q)]||[])progress[all[idx].id]=true
 }
 save('progress',progress)
}
const slice=c=>bank.slice(c*14,c*14+14)
const sky='<svg class="sky" viewBox="0 0 440 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><radialGradient id="halo"><stop stop-color="#ffe19b" stop-opacity=".55"/><stop offset="1" stop-color="#ffc477" stop-opacity="0"/></radialGradient></defs><circle cx="320" cy="75" r="80" fill="url(#halo)"/><path fill="#ffedbc" d="M320 14l4 55 22-12-17 16 38 2-38 2 15 16-20-11-4 67-4-67-19 10 14-15-39-2 39-2-14-16 19 12z"/>'+Array.from({length:48},(_,i)=>'<circle cx="'+(i*79%440)+'" cy="'+(i*i*23%166)+'" r="'+(.6+i%3*.35)+'" fill="#ffe0ab"/>').join('')+'<path d="M0 260Q130 162 250 205T455 161V260" fill="#562f49"/><path d="M0 260L197 218L213 218V189H239V177H268V197H285V158H310Q322 127 335 158H347V185H370V174H380V163H401V187H440V260" fill="#281b35"/><path d="M0 260Q130 240 240 229T440 203V260" fill="#191329"/><path d="M225 201h5v8h-5zm80-31h5v9h-5zm20 15h5v10h-5zm64-10h5v9h-5z" fill="#ffd47b"/></svg>'
let list=[],pos=0,choice='',label='',unit=-1
function home(){
 const count=bank.filter(complete).length,done=chapters.filter((c,i)=>slice(i).every(complete)).length,miss=all.filter(q=>seen(q)&&!complete(q))
 const next=bank.findIndex(q=>!complete(q))
 app.innerHTML='<section class="hero">'+sky+'<div class="label">23 & 24 DECEMBER 2026 · TELUGU + ENGLISH</div><h1>The Christmas Journey</h1><h2 class="te" lang="te">వాగ్దానం నుంచి క్రీస్తు వరకు</h2><p>Follow the promise from Eden to Bethlehem and beyond. Answer at your own pace. Come back to any question you missed.</p><div class="group block">'+btn(next<0?'finish':'chapter'+Math.floor(next/14),next<0?'View completion card':count?'Continue journey':'Begin in Eden','primary')+(miss.length?btn('review','Try again · '+miss.length):'')+'</div></section>'+chapterPanel()+'<div class="row block"><h2>'+done+' / 12 chapters mastered</h2><p>'+count+' of 168 correct · '+bank.filter(seen).length+' attempted on this device</p></div>'+
 [0,1].map(d=>'<div class="block label">'+(d?'24 DEC · THE CHILD & THE WITNESSES':'23 DEC · PROMISES, MATTHEW & LUKE')+'</div><div class="grid">'+chapters.slice(6*d,6*d+6).map((ch,k)=>{
 const i=k+6*d,b=slice(i),m=b.filter(complete).length
 return btn('chapter'+i,'<span class="row"><span class="label">'+pad(i+1)+'</span><small>'+(m===14?'✓ Mastered':m+' / 14')+'</small></span><span>'+pair(ch.title)+'</span><span class="meter">'+b.map(q=>'<i class="'+(complete(q)?'done':seen(q)?'tried':'')+'"></i>').join('')+'</span>','tile')
 }).join('')+'</div>').join('')+
 '<section class="card block"><div class="row"><h2>Connections</h2><span>'+links.filter(complete).length+' / 72 correct</span></div><p>Revisit the ideas across different books. Some questions return from the main journey.</p><div class="block">'+btn('links','Study connections')+'</div></section><section class="card block"><div class="row"><h2>Extra practice</h2><span>'+archive.filter(complete).length+' / 149 correct</span></div><p>From the December 18–22 BSWS shows. Separate from the twelve chapters.</p><div class="group block">'+['All','Matthew','Luke','Isaiah','Micah','John','Galatians','Philippians'].map(b=>btn('book'+b,b)).join('')+'</div></section><p class="minor block">Practice progress stays in this browser. A chapter is mastered when you have answered all fourteen correctly, including retries. No prizes or monthly points.</p>'
}
function verseFor(q){
 const m=q.reference.match(/^(.+? [0-9]+):([0-9]+)/)
 return readings[m?.[1]]?.verses[Number(m?.[2])-1]?passage(m[1],Number(m[2])):{te:'వచనం చదవండి',en:'Read the passage together.'}
}
const refText=q=>{const m=q.reference.match(/^(.+? \d+)(:.+)$/),te=q.teRef||(q.id.startsWith('gap-')?memory.verses.find(v=>v.ref===q.reference)?.teRef:readings[m?.[1]]&&readings[m[1]].te+m[2]);return esc(te?te+' · '+q.reference:q.reference)}
function card(q,selected='',show=false,tally=null,enabled=false){
 const good=selected===q.answer
 if(stage&&show){
  const answer=q.options.find(o=>o.l===q.answer)
  return '<div class="verse">'+refText(q)+'</div><div class="question">'+pair(q.prompt)+'</div><div class="answer right"><span class="letter">'+q.answer+'</span><span>'+pair(answer.t)+'</span></div><div class="explain">'+(q.why?pair(q.why):pair(verseFor(q)))+'</div><div class="row block minor">'+(state?.day&&!state.total?[]:tally).map((n,i)=>'<span>'+('ABCDE'[i])+' · '+n+'</span>').join('')+'</div>'
 }
 return (q.id.startsWith('bsws-v26-')?'<div class="verse">'+refText(q)+'</div>':'')+'<div class="question">'+pair(q.prompt)+'</div><div class="answers '+(q.options.length>3?'multi':'')+'">'+q.options.map((o,i)=>'<button '+(enabled?'':'disabled')+' data-act="pick'+o.l+'" class="answer '+(show&&o.l===q.answer?'right':o.l===selected?'picked':'')+'"><span class="letter">'+o.l+'</span><span>'+pair(o.t)+(tally?'<small>'+tally[i]+' responses</small>':'')+'</span></button>').join('')+'</div>'+
 (show?'<div class="explain"><strong>'+(selected?(good?'Correct · ':'Try this again later · '):'')+q.answer+' &nbsp; '+esc(q.reference)+'</strong>'+(q.why?pair(q.why):pair(verseFor(q)))+'</div>':'')
}
function start(a,t,c=-1,restart=false){list=a;label=t;unit=c;pos=restart?0:Math.max(0,a.findIndex(q=>!complete(q)));choice='';practice()}
function practice(){
 const q=list[pos]
 app.innerHTML='<div class="row top">'+btn('home','All chapters')+'<strong>'+esc(label)+'</strong><span class="label">'+(pos+1)+' / '+list.length+'</span></div><section class="card">'+(unit>=0&&pos===0&&label!=='Review'?'<div class="minor">'+pair(chapters[unit].intro)+'</div>':'')+card(q,choice,!!choice,null,!choice)+'</section><div class="row block">'+(pos?btn('prev','Previous'):'<span></span>')+(choice?btn('next',pos+1===list.length?'See results':'Next question · Swipe up','primary'):'<small>Select one answer</small>')+'</div>'
}
function end(){
 const left=list.filter(q=>!complete(q))
 app.innerHTML='<section class="card center"><div class="label">'+esc(label)+'</div><h1>'+list.filter(complete).length+' / '+list.length+' mastered</h1><p>'+(left.length?'You can retry just the questions you missed.':'You have answered every question here correctly.')+'</p><div class="group block">'+(left.length?btn('retry','Retry '+left.length,'primary'):unit>=0&&unit<11?btn('chapter'+(unit+1),'Next chapter','primary'):'')+(names.includes(label)&&names.indexOf(label)<names.length-1?btn('nextText','Read '+names[names.indexOf(label)+1]):'')+(bank.every(complete)?btn('finish','Completion card','primary'):'')+btn('home','All chapters')+'</div></section>'
}
const isHost=path==='/host',stage=path==='/stage'
let auth='',state=null,lastStamp='',busy=false,roundAnswer='',epoch=0
function hostLogin(){
 app.innerHTML='<section class="card"><h2>Host console</h2><p class="block">Enter the operator token for this learning room.</p><form id="login" class="group block"><input aria-label="Operator token" autocomplete="off" type="password" required><button class="primary">Unlock</button></form></section>'
 $('#login').onsubmit=async e=>{e.preventDefault();try{const t=$('#login input').value,x=await api('/api/state',null,t);if(!x.queue)throw Error('Access denied');auth=t;hostPanel();run()}catch(e){toast(e.message)}}
}
function hostPanel(){
 app.innerHTML='<div class="row top"><h2>Host console</h2><div class="group"><a target="_blank" href="/stage">Broadcast screen</a><a target="_blank" href="/live">Viewer room</a></div></div><section class="card"><h3>Read a chapter, then play every question</h3><div class="group block">'+selectChapter('hostChapter','Matthew 1')+btn('single','Start this chapter')+btn('marathon','Continuous from here')+btn('chapters','Arm chapter schedule','primary')+btn('day','Arm full day · 9 am to 9 pm','primary')+'</div><p class="minor block">Continuous starts now and follows Bible order. The chapter schedule runs 2–4:30 pm IST each day. Standby cancels playback.</p></section><section class="card"><h3>Original 168-question journey</h3><div class="group block"><select id="jump" aria-label="Question">'+bank.map((q,i)=>'<option value="'+i+'">'+pad(q.chapter)+'.'+(i%14+1)+' · '+esc(q.prompt.en)+'</option>').join('')+'</select>'+btn('intro','Introduce')+btn('open','Open selected','primary')+'</div><div class="group block">'+btn('reveal','Reveal answer','primary')+btn('advance','Next question')+btn('recap','Chapter recap')+btn('waiting','Standby')+btn('finished','End show')+'</div><div class="group block">'+btn('schedule','Arm both afternoons')+'<small>23 & 24 Dec 2026 · 2–4:30 pm IST. Standby cancels automatic playback.</small></div></section><section class="card"><form class="group" id="greet"><input aria-label="Approved display name" placeholder="@approved_name" maxlength="27" required><button>Welcome for 12s</button>'+btn('clear','Clear')+btn('hide','Hide this name for good')+'</form><p class="minor">Use only an opt-in, moderator-approved name. Pending chat requests appear below.</p><div id="queue"></div></section><div id="display"></div>'
 $('#greet').onsubmit=e=>{e.preventDefault();command({action:'greet',name:$('#greet input').value.trim()});$('#greet input').value=''}
}
async function command(body){
 try{await api('/api/host',body,auth);epoch++;await refresh()}catch(e){toast(e.message)}
}
// ---- The full day: memory-verse flash cards ----
let built=''
const {verses:deck=[],topics=[]}=memory
const counted=n=>'<div class="count"><b>'+(n===1?'ఒకరికి':n===2?'ఇద్దరికి':n+' మందికి')+'</b> గుర్తుంది · '+n+' remembered it</div>'
const names9=list=>'<div class="names">'+list.map(p=>'<span>'+esc(p.name)+' <b class="stars">'+(p.points?'+'+p.points:'✓')+'</b>'+'</span>').join('')+'</div>'
const first=w=>w.match(/^[అ-హౠౡ](?:్[క-హ])*[ా-ౖంఃఁ]*/)?.[0]||w[0]
// The road to Bethlehem: how far a viewer has come
const road=[[50,'గొర్రెల కాపరి','Shepherd'],[200,'జ్ఞాని','Wise one'],[600,'నక్షత్రం','Star'],[1200,'బేత్లెహేము','Bethlehem']]
const level=n=>road.findLast(r=>n>=r[0])
const ladder='<div class="road">'+road.map(r=>'<span><b>'+r[0]+'</b>'+r[1]+'<small>'+r[2]+'</small></span>').join('')+'</div>'
const firstRight=list=>list?.length?'<div class="count">మొదటి సరైన జవాబు · First right: <b>'+esc(list[0].name)+'</b></div>'+names9(list.slice(0,6)):''
const scores=list=>'<div class="board">'+list.map((p,i)=>'<div><b>'+(i+1)+'</b><span>'+esc(p.name)+(level(p.points)?'<small class="level">'+level(p.points)[1]+' · '+level(p.points)[2]+'</small>':'')+'</span><strong>'+p.points+'</strong></div>').join('')+'</div>'
const verseWords=k=>'<div class="recall te" lang="te">'+deck[k].te.split(/\s+/).map(w=>{const f=first(w);return '<span class="w"><b>'+esc(f)+'</b><i>'+esc(w.slice(f.length))+'</i></span>'}).join(' ')+'</div>'
const refOf=k=>'<div class="ref">'+esc(deck[k].teRef)+'<span class="en">'+esc(deck[k].ref)+(deck[k].part?' · part':'')+'</span></div>'
const cue=(te,en)=>'<div class="cue">'+te+'<span class="en">'+en+'</span></div>'
const versePage=k=>verseWords(k)+'<p class="center en">'+esc(deck[k].en)+'</p>'
const bigRef=(k,hint='')=>'<div class="bigref">'+refOf(k)+hint+'</div>'
// The card of the BSWS app: reference on one side, verse on the other. The clock turns it.
const flip=(front,back)=>'<div class="flip"><div class="face front">'+front+'</div><div class="face back">'+back+'</div></div>'
const turnCue='<div class="cue">తిరిగేలోపు చెప్పండి <b id="turn"></b><span class="en">Say it before the card turns</span></div>'
function dayHeading(x){
 const v=deck[x.mv],topic=topics[v?.topic]
 const label=x.block==='party'&&(x.card?.party||['welcome','hello','learn','copy','wall','thanks','bye'].includes(x.phase))?(KIND[x.card?.kind]||{welcome:'లైవ్ ఆటలు · LIVE GAMES',hello:'అందరూ చెప్పండి · EVERYONE',learn:'క్రిస్మస్ అర్థం · WHY CHRISTMAS?',copy:'రాయండి · WRITE THE VERSE',thanks:'ధన్యవాదాలు · THANK YOU',bye:'శుభరాత్రి · GOOD NIGHT',wall:'ఆట '+x.game+' ఫలితం · GAME '+x.game}[x.phase])+(x.number?' '+x.number+'/'+x.of:'')
  :x.phase==='open'||x.phase==='reveal'?(x.gap?'తప్పిపోయిన పదం · MISSING WORD':x.card?.kind?({verse:'ఇది ఏ వచనం? · WHICH VERSE',chapter:'ఏ అధ్యాయం? · WHICH CHAPTER',prophecy:'ప్రవచనం · PROPHECY'})[x.card.kind]+' '+x.number+' / '+x.of:'ప్రశ్న · QUESTION '+x.number+' / '+x.of)
  :x.phase==='order'||x.phase==='ordered'?'పదాల వరుస · WORD ORDER':x.phase==='song'?'మన పాట · OUR SONG':x.recall?'గుర్తుందా? · REMEMBER THIS?':topic&&x.block==='teach'?esc(topic.te)+' · VERSE '+(x.mv%5+1)+' OF 5':x.block==='finale'?'చూడకుండా చెప్పండి · FROM MEMORY':topic?esc(topic.te)+' · '+esc(topic.en):'ఈ రోజు వచనాలు · TODAY’S VERSES'
 return '<div class="row"><div class="label">'+label+'</div><div class="minor"><strong class="gold" id="timer"></strong></div></div>'
}
const KIND={poll:'మీ ఓటు · YOUR VOTE',tf:'నిజమా? తప్పా? · TRUE OR FALSE',fill:'ఖాళీ పూరించండి · FILL THE BLANK',find:'బైబిల్ తెరవండి · OPEN YOUR BIBLE',jumble:'అక్షరాల పజిల్ · WORD PUZZLE',who:'నేను ఎవరు? · WHO AM I?',sequence:'వరుస పజిల్ · PUT IN ORDER',odd:'వేరేది ఏది? · ODD ONE OUT',mc:'క్విజ్ · QUIZ',verse:'ఇది ఏ వచనం? · WHICH VERSE',chapter:'ఏ అధ్యాయం? · WHICH CHAPTER',prophecy:'ప్రవచనం · PROPHECY',lesson:'ఇప్పుడే విన్నాం! · WHAT DID WE LEARN?'}
const HOW={tf:['A నిజం · B తప్పు అని టైప్ చేయండి','Type A for true, B for false'],find:['లేని పదం టైప్ చేయండి · 20 పాయింట్లు','Type the missing word · 20 points'],jumble:['పదం టైప్ చేయండి · 20 పాయింట్లు','Type the word · 20 points'],who:['పేరు టైప్ చేయండి · 20 పాయింట్లు','Type the name · 20 points'],sequence:['321 లాగా నంబర్లు టైప్ చేయండి · 20 పాయింట్లు','Type the numbers, like 321 · 20 points']}
const joined=list=>list?.length?'<div class="names">'+list.slice(-8).map(p=>'<span>'+esc(p.name)+' <b class="stars">'+(p.points?'+'+p.points:'✓')+'</b></span>').join('')+'</div>':''
const time=m=>[m>=60&&Math.floor(m/60)+' గం',m%60&&m%60+' ని'].filter(Boolean).join(' ')
const people=(list,step)=>'<div class="thanks">'+list.map((p,i)=>'<div class="'+(step===i+1?'now':'')+'"><span>'+esc(p.name)+'</span><b>'+(p.minutes?time(p.minutes)+'+':'')+'</b><small>'+p.right+' సరైన జవాబులు'+(p.verses>1?' · '+p.verses+' వచనాలు':'')+'</small></div>').join('')+'</div>'
// The game day: one question on the screen, one letter or one word to type
function partyView(x,heading){
 const q=x.card,big=t=>'<div class="ask">'+esc(t.te)+'<span class="en">'+esc(t.en)+'</span></div>'
 if(x.phase==='welcome')return heading+big({te:'క్రిస్మస్ ఆటలు!',en:'Christmas games, live now'})+'<div class="rules te"><p><b>A</b> లేదా <b>B</b> టైప్ చేస్తే చాలు</p><p>ప్రతి 10 నిమిషాలకు <b>కొత్త విజేత</b></p><p>ఇప్పుడే చేరినా గెలవొచ్చు</p></div><p class="center en">Type A or B. A new winner every ten minutes. Join any time and win.</p>'
 if(x.phase==='hello')return heading+big(x.ask)+cue('కామెంట్ చేయండి · అందరికీ +5','Comment now · +5 for everyone')+joined(x.winners)
 if(x.phase==='learn'){const l=x.lesson;return heading+big(l.title)+'<div class="teach">'+pair(l.teach)+'</div><div class="face solo"><div class="recall te" lang="te">“'+esc(l.verse.te)+'”</div><p class="center en">'+esc(l.verse.en)+'</p><div class="verse center">'+esc(l.ref.te+' · '+l.ref.en)+'</div></div><p class="center">తర్వాతి ప్రశ్న దీని గురించే<span class="en">The next question is about this</span></p>'}
 if(x.phase==='copy'){const v=deck[x.mv];return heading+big({te:'ఈ వచనం కామెంట్‌లో రాయండి',en:'Write this verse in the comments · +15'})+refOf(x.mv)+'<div class="face solo"><div class="recall te" lang="te">'+esc(v.te)+'</div><p class="center en">'+esc(v.en)+'</p></div>'+joined(x.winners)}
 if(x.phase==='wall'&&x.players?.length)return heading+big({te:'ఈ రోజు సరైన జవాబులు',en:'Right answers today'})+people(x.players)+'<p class="center">మీ పేరు కూడా ఇక్కడ రావాలా? తర్వాతి ఆట ఆడండి!<span class="en">Want your name here? Play the next game</span></p>'
 if(x.phase==='wall'&&x.champions){const c=x.champions;return heading+big({te:c.length?'ఈ ఆట విజేత':'తర్వాతి ఆట గెలవండి!',en:c.length?'Winner of this game':'Win the next game'})+(c.length?'<div class="champion">'+esc(c[0].name)+'<b>+'+c[0].points+'</b></div>'+joined(c.slice(1,4).reverse()):cue('A లేదా B టైప్ చేయండి','Type A or B to join'))+(x.wall.length?'<p class="center">ఈ రోజు మొత్తం · Today</p>'+scores(x.wall.slice(0,4)):'')+'<p class="center">కొత్త ఆట ఇప్పుడే మొదలు<span class="en">A new game starts now · everyone from zero</span></p>'}
 if(x.phase==='thanks'){const h=x.thanks
  return heading+big({te:'మీ ఓపికకు ధన్యవాదాలు!',en:'Thank you for staying with us today'})+people(h.people,x.step)+(h.others.length?'<div class="names'+(x.step>h.people.length?' now':'')+'">'+h.others.map(n=>'<span>'+esc(n)+'</span>').join('')+'</div>':'')+'<p class="center">అందరూ కలిసి <b class="gold">'+h.right+'</b> సరైన జవాబులు<span class="en">'+h.right+' right answers together</span></p>'}
 if(!q?.party)return ''
 if(q.kind==='poll'){const n=x.tally,all=n?.reduce((a,b)=>a+b,0)||0;return heading+big(q.prompt)+'<div class="answers yesno">'+q.options.map((o,i)=>'<div class="answer"><span class="letter">'+o.l+'</span><span>'+pair(o.t)+(n?'<b class="gold">'+n[i]+' ఓట్లు</b>':'')+'</span></div>').join('')+'</div>'+(n?'<p class="center">'+(all?'ఓటు వేసినందుకు ధన్యవాదాలు!<span class="en">Thank you for voting</span>':'ఇంకా ఓట్లు రాలేదు<span class="en">No votes yet</span>')+'</p>':cue('A లేదా B టైప్ చేయండి','Type A to continue, B to stop')+'<p class="center">ఎక్కువ ఓట్లు వచ్చినదే చేద్దాం<span class="en">Most votes decide</span></p>'+(x.total?'<p class="center minor">'+x.total+' ఓట్లు · votes</p>':''))}
 const show=x.phase==='reveal',ref='<div class="verse">'+esc(q.teRef+' · '+q.reference)+'</div>',ask='<div class="question">'+pair(q.prompt)+'</div>',claim=q.claim?'<div class="claim">'+pair(q.claim)+'</div>':''
 if(show){
  const right=q.options.find(o=>o.l===q.answer),steps=q.order?'<div class="events">'+[...q.order].map((n,i)=>'<div><b>'+(i+1)+'</b><span>'+pair(q.events[n-1])+'</span></div>').join('')+'</div>':''
  return heading+ref+(q.order?'':ask+claim)+'<div class="answer right"><span class="letter">'+(right?q.answer:'✓')+'</span><span>'+(right?pair(right.t):esc(q.answer))+(q.claim&&q.answer==='B'?'<span class="en">'+esc(q.truth.te+' · '+q.truth.en)+'</span>':'')+'</span></div>'+steps+(q.order?'':'<div class="explain">'+pair(q.why)+'</div>')+firstRight(x.winners)
 }
 const body=q.tiles?'<div class="letters te">'+q.tiles.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div><div class="letters small">'+q.letters.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>'
  :q.clues?q.clues.map((c,i)=>'<div class="clue" data-at="'+i*12+'"><b>'+(i+1)+'</b><span>'+pair(c)+'</span></div>').join('')
  :q.events?'<div class="events">'+q.events.map((e,i)=>'<div><b>'+(i+1)+'</b><span>'+pair(e)+'</span></div>').join('')+'</div>'
  :q.kind==='find'?'<div class="bigref">'+ref+'</div>':''
 const options=q.options.length?'<div class="answers '+(q.kind==='tf'?'yesno':q.options.length>3?'multi':'')+'">'+q.options.map(o=>'<div class="answer"><span class="letter">'+o.l+'</span><span>'+pair(o.t)+'</span></div>').join('')+'</div>':''
 const how=HOW[q.kind]||['మీ జవాబు '+q.options.map(o=>o.l).join(' / ')+' టైప్ చేయండి','Type '+q.options.map(o=>o.l).join(', ')]
 return heading+(q.kind==='find'?body+ask:ask+claim+body)+options+cue(...how)+(x.total?'<p class="center minor">'+x.total+' జవాబులు · answers</p>':'')
}
function dayView(x,heading){
 if(x.block==='party'){const view=partyView(x,heading);if(view)return view}
 const k=x.mv,v=deck[k]
 if(x.phase==='learn')return heading+refOf(k)+'<div class="face solo">'+versePage(k)+'</div>'+cue('బిగ్గరగా చదవండి','Read it aloud. Soon the words will vanish.')
 if(x.phase==='order'||x.phase==='ordered'){
  const o=x.order,done=x.phase==='ordered',verse='<div class="recall te" lang="te">'+v.te.split(/\s+/).map((w,i)=>{const f=first(w),j=o.blanks.indexOf(i);return j<0?'<span>'+esc(w)+'</span>':done?'<b class="gold">'+esc(w)+'</b>':'<span class="w initial"><b>'+esc(f)+'</b><i>'+esc(w.slice(f.length))+'</i></span>'}).join(' ')+'</div>'
  return heading+refOf(k)+'<div class="face solo">'+verse+'<p class="center en">'+esc(v.en)+'</p></div>'+
   (done?'<div class="ask">సరైన వరుస · Answer <b class="gold">'+o.answer+'</b></div>'+(x.passes?counted(x.passes).replace('remembered it','got it')+names9(x.passed.slice(-6)):cue('ఇప్పుడు పూర్తిగా చదవండి','Now read the whole verse')):
   '<div class="chips te" lang="te">'+o.chips.map((c,i)=>'<span><b>'+(i+1)+'</b>'+esc(c)+'</span>').join('')+'</div>'+cue('సరైన వరుసలో నంబర్లు టైప్ చేయండి','Type the numbers in the right order, like '+'1234'.slice(0,o.chips.length))+(x.passes?names9(x.passed.slice(-4)):x.near?'<div class="count near">దాదాపు వచ్చింది, మళ్లీ ప్రయత్నించండి · Almost, try again</div>':''))
 }
 if(x.phase==='flip')return heading+flip(bigRef(k,verseWords(k)),refOf(k)+'<div class="recall te" lang="te">'+esc(v.te)+'</div><p class="center en">'+esc(v.en)+'</p>')+turnCue
 if(x.phase==='card'){const ref=bigRef(k),verse=(x.way?'':refOf(k))+'<div class="recall te" lang="te">'+esc(v.te)+'</div><p class="center en">'+esc(v.en)+'</p>'
  return heading+(x.way?flip(verse,ref):flip(ref,verse))+(x.way?'<div class="cue">ఇది ఏ వచనం? <b id="turn"></b><span class="en">Where is this verse found?</span></div>':turnCue)}
 if(x.phase==='fade')return heading+refOf(k)+'<div class="face solo">'+verseWords(k)+'</div>'+cue('మాయమైన పదాలతో సహా చెప్పండి','Say the whole verse, with the missing words')
 if(x.phase==='recite')return heading+'<div class="face solo">'+bigRef(k,'<div class="recall te" lang="te"><b class="gold">'+esc(v.te.split(' ')[0])+'</b> …</div>')+'</div><div class="ask">కామెంట్‌లో వచనం టైప్ చేయండి<span class="en">Type the verse in the comments</span></div><p class="center">తెలుగులో గానీ, ఇంగ్లీష్ అక్షరాల్లో గానీ<span class="en">Telugu, or Telugu in English letters</span></p>'+(x.passes?counted(x.passes):'')+(x.near?'<div class="count near">దాదాపు వచ్చింది, మళ్లీ ప్రయత్నించండి · Almost, try again</div>':'')+names9(x.passed.slice(-6))
 if(x.phase==='names')return heading+flip(bigRef(k),refOf(k)+'<div class="recall te" lang="te">'+esc(v.te)+'</div><p class="center en">'+esc(v.en)+'</p>')+(x.passes?counted(x.passes)+names9(x.passed.slice(-8)):cue('ఇంకోసారి బిగ్గరగా చదవండి','Read it aloud once more. It will come back.'))
 if(x.phase==='wall')return heading+'<div class="ask">బేత్లెహేము ప్రయాణం<span class="en">Road to Bethlehem · the Christmas score</span></div>'+ladder+(x.wall.length?scores(x.wall.slice(0,7)):cue('మొదటి పేరు మీదే కావచ్చు!','Answer the next card. The first name could be yours.'))+'<p class="center">పదం, వరుస, ప్రశ్న 10 · వచనం 30 · తర్వాత మళ్లీ +30<span class="en">Word, order, question 10 · verse 30 · again later +30</span></p><p class="center">మీ స్కోరు కోసం <b>!score</b> అని టైప్ చేయండి</p>'
 if(x.phase==='song')return heading+'<video class="song" src="/song.webm" muted autoplay playsinline></video>'
 if(x.phase==='leave')return heading+'<div class="ask">ఇప్పుడు ఫోన్ పక్కన పెట్టండి<span class="en">Now put the phone down</span></div><div class="face solo">'+refOf(k)+'<div class="recall te" lang="te">'+esc(v.te)+'</div></div><p class="center">ఈ వచనం ఇంట్లో ఒకరికి చెప్పండి<span class="en">Say this verse to one person at home</span></p>'+cue('మళ్లీ '+x.next+' గంటలకు','More at '+x.next+' IST. No need to wait here.')
 if(x.phase==='welcome')return heading+'<div class="ask">ఈ రోజు నేర్చుకున్నవి ఎన్ని గుర్తున్నాయి?<span class="en">How many of today’s verses can you still say?</span></div>'+cue('ముందు కార్డులు, తర్వాత పన్నెండు వచనాలు','First the cards, then twelve verses from memory')
 if(x.phase==='bye')return heading+(x.early?'<div class="ask">మీ అందరికీ ధన్యవాదాలు!<span class="en">Thank you all for playing. We end here, as you chose.</span></div>':'')+'<div class="ask">క్రిస్మస్ శుభాకాంక్షలు!<span class="en">Merry Christmas!</span></div><p class="center">ఒక వచనం మీ ఇంట్లో ఒకరికి చెప్పండి<span class="en">Say one verse to someone at home. Goodnight.</span></p>'+scores(x.wall.slice(0,5))
 return ''
}
// Lit words, vanishing words and turning cards are worked out from the clock, so every screen shows the same.
let clockGap=0
function paint(){
 if(!state?.day)return
 const s=(Date.now()+clockGap-state.openedAt)/1000,ph=state.phase,ws=document.querySelectorAll('.w'),n=ws.length,card=document.querySelector('.flip')
 if(card){
  const every=ph==='flip'?10:0,turned=every?Math.floor(s/every)%2===1:ph==='names'?s>1.2:s>=state.turn
  card.classList.toggle('turned',turned)
  const left=every?every-s%every:state.turn-s
  if($('#turn'))$('#turn').textContent=!turned&&left>0?Math.ceil(left):''
 }
 document.querySelectorAll('.clue').forEach(c=>c.classList.toggle('hide',s<+c.dataset.at))
 if(ph==='flip')ws.forEach(w=>w.className='w initial')
 else if(ph==='fade'){
  const part=Math.min(2,Math.floor(s/(state.seconds/3))),jump=[3,5,7].find(j=>n%j)||1,hide=[.34,.67,1][part]*n // the last third keeps the first letters
  ws.forEach((w,i)=>{let at=0,p=0;while(p!==i){p=(p+jump)%n;at++}w.className='w '+(at<hide?(part===2?'initial':'gone'):'')})
 }else if(ph==='learn'){
  const at=Math.floor(s/1.4)%(n+4)
  ws.forEach((w,i)=>w.className='w '+(i===at?'now':i<at||at>=n?'lit':'dim'))
 }
 const film=document.querySelector('.song');if(film&&film.readyState>1&&Math.abs(film.currentTime-s)>1.5&&s<film.duration-1)film.currentTime=s
}
if(isHost||path!=='/')setInterval(paint,200)
let stale=0
async function refresh(){
 const ticket=++epoch
 try{
 const x=await api('/api/state',null,auth)
 if(ticket!==epoch)return
 if(stale){lastStamp='';stale=0}
 if(!state||x.round!==state.round)roundAnswer=read('last',{}).round===x.round?read('last',{}).answer:''
 if(x.phase==='reveal'&&roundAnswer&&path==='/live'&&(state?.phase!=='reveal'||state?.round!==x.round))x.card||record(all[x.i],roundAnswer)
 const newRound=state?.round!==x.round;state=x;clockGap=x.now-Date.now()
 if(isHost&&newRound&&!x.chapter&&!x.day)$('#jump').value=x.i
 if(stage){if(built&&built!==x.build)return location.reload();built=x.build} // the studio was updated: show the new page
 const stamp=JSON.stringify([x.round,x.phase,x.greeting,x.total,x.queue,roundAnswer,x.passes,x.near,x.passed,x.wall,x.winners,x.champions,x.step,x.players])
 if(stamp!==lastStamp){
   lastStamp=stamp;document.body.dataset.round=x.round+' '+x.phase
   if(stage&&x.mode==='day')$('.tag').innerHTML=x.block==='party'?'క్రిస్మస్ బైబిల్ ఆటలు<span class="en">Type A or B and play</span>':'స్క్రోల్ ఆపండి<br>ఒక వచనం నేర్చుకోండి<span class="en">Stop scrolling. Learn one verse.</span>'
   const q=x.card||all[x.i],c=(q.chapter||1)-1,ch=chapters[c],group=readings[x.chapter],open=x.phase==='open',show=x.phase==='reveal'
   const heading=x.day?dayHeading(x):group?'<div class="row"><div class="label">'+esc(group.name)+' · '+esc(group.te)+'</div><div class="minor">'+(x.phase==='reading'?'VERSE '+passage(x.chapter,x.verse).label+' / '+group.verses.length:x.review?'RECALL':x.number?'Q '+x.number+' / '+group.items.length:'RECAP')+' · <strong class="gold" id="timer"></strong></div></div>':'<div class="row"><div class="label">'+pad(c+1)+' / 12 · '+esc(ch.title.en)+'</div><div class="minor">'+(x.review?'RECALL':'Q '+(x.i%14+1)+' / 14')+' &nbsp;·&nbsp; '+x.total+' responses &nbsp; <strong class="gold" id="timer"></strong></div></div>'
   let view=x.day?dayView(x,heading):''
   if(view);else if(x.phase==='reading')view=heading+'<div class="question">'+pair(passage(x.chapter,x.verse))+'</div><p class="minor">Read together · '+group.items.length+' questions follow</p>'
   else if(x.phase==='reflect')view=heading+'<div class="question">'+pair([
    {te:'గత పది ప్రశ్నల్లో మీకు కొత్తగా తెలిసిన విషయం ఏది?',en:'What did you discover in the last ten questions?'},
    {te:'ఒక స్నేహితుడికి ఈ భాగాన్ని ఒక్క వాక్యంలో ఎలా చెబుతారు?',en:'How would you tell this part to a friend in one sentence?'},
    {te:'ఇప్పటివరకు మీకు గుర్తుండిపోయిన వచనం ఏది? ఎందుకు?',en:'Which verse stayed with you, and why?'},
    {te:'కొత్తగా చేరిన వారికి మనం చదివిన ఒక విషయం చెప్పండి.',en:'Welcome someone joining now with one detail from the reading.'}
   ][(x.number/10-1)%4])+'</div>'
   else if(x.phase==='summary')view=heading+'<div class="question">'+pair({te:'ఈ అధ్యాయాన్ని మీ మాటల్లో చెప్పండి.',en:'Tell this chapter in your own words.'})+'</div><p>'+group.items.length+' questions completed together.</p>'
   else if(open||show)view=heading+card(q,roundAnswer,show,x.tally,open&&path==='/live'&&!roundAnswer)+'<div class="row block"><span class="label">'+(show?'చదివి చూద్దాం · READ THE PASSAGE':roundAnswer?'Answer saved · '+roundAnswer:'మీ జవాబు · '+q.options.map(o=>o.l).join(' / '))+'</span><span class="minor">'+(x.day?(x.total?x.total+' జవాబులు · answers':show?'':'కామెంట్‌లో టైప్ చేయండి'):x.chapter?x.total+' responses':x.mode==='schedule'?'Scheduled':'Host paced')+'</span></div>'+(show?firstRight(x.winners):'')
   else if(x.phase==='intro')view=heading+'<div class="center"><h1>'+esc(ch.title.en)+'</h1><h2 class="te">'+esc(ch.title.te)+'</h2><div class="question">'+pair(ch.intro)+'</div></div>'
   else if(x.phase==='recap')view=heading+'<div class="center"><h1>మీ మాటల్లో చెప్పండి</h1><p>Can you retell this chapter using these three passages?</p><div class="grid">'+[0,9,13].map(j=>{const p=slice(c)[j];return '<div class="card"><span class="gold">'+esc(p.reference)+'</span><h2>'+pair(p.options.find(o=>o.l===p.answer).t)+'</h2></div>'}).join('')+'</div></div>'
   else view='<div class="center"><div class="label">BSWS · CHRISTMAS 2026</div><h1>'+(x.phase==='finished'?'Merry Christmas!':x.phase==='overnight'?'The promise continues':'The Christmas Journey')+'</h1><h2 class="te">'+(x.phase==='finished'?'క్రిస్మస్ శుభాకాంక్షలు!':'వాగ్దానం నుంచి క్రీస్తు వరకు')+'</h2><p class="block">'+(x.phase==='finished'?'Share one connection you learned today.':x.phase==='overnight'?'Join us on 24 December at 2 pm IST.':'23 & 24 December · Telugu + English · Join at any chapter')+'</p></div>'
   if(x.greeting)view+='<div class="welcome">స్వాగతం · Welcome, '+esc(x.greeting.name)+'</div>'
   const out=isHost?$('#display'):app
   out.innerHTML='<section class="card '+(!open&&!show?'center':'')+'">'+view+'</section>'+(path==='/live'?'<p class="minor block">Your first answer counts for this round. Stay through the reveal to save progress on this device. <a href="/">Practice missed chapters</a></p>':'')
   paint();if(stage)requestAnimationFrame(fitStage)
   if(isHost){
    $('#queue').innerHTML=x.queue.map((g,i)=>'<div class="group block">'+esc(g.name)+btn('allow'+i,'Approve')+btn('deny'+i,'Dismiss')+'</div>').join('')
    $('[data-act="reveal"]').disabled=!open||x.mode!=='manual'
   }
 }
 if(stage){const n=$('#note')||Object.assign(document.body.appendChild(document.createElement('div')),{id:'note'});n.textContent=x.note?x.note.name+' · '+(x.note.points?x.note.points+' పాయింట్లు · #'+x.note.rank+(level(x.note.points)?' · '+level(x.note.points)[1]:''):'ఇంకా స్కోరు లేదు. తర్వాతి ప్రశ్నకు జవాబు ఇవ్వండి!'):''}
 if($('#timer')){const left=Math.ceil((x.until-x.now)/1000)-(x.day&&['open','recite','order'].includes(x.phase)?12:0);$('#timer').textContent=!x.until||x.day&&!['open','recite','order'].includes(x.phase)?'':left>0?left+'s':x.day?'చివరి జవాబులు · last answers':'0s'}
 }catch(e){if(++stale===3)(isHost?$('#display'):app).innerHTML='<div class="card">Reconnecting to the learning room…</div>'}
}
function fitStage(){
 if(!stage)return
 // Too tall: lay the card out wider and scale it back, so long passages keep the full width of the screen.
 app.style.cssText=''
 const css=getComputedStyle(app),width=app.clientWidth,left=parseFloat(css.marginLeft),room=innerHeight*.90-app.getBoundingClientRect().top
 for(let k=1;k>=.4;k-=.03){
  if(k<1)app.style.cssText='transform-origin:top left;margin-right:0;margin-left:'+left+'px;width:'+width/k+'px;transform:scale('+k+')'
  if(app.offsetHeight*k<=room)return
 }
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
 else if(a==='readText'){readChapter($('#reader').value)}
 else if(a==='extra')start(extra,'Christmas · 84 new questions')
 else if(a==='beginText'||a==='continueText'){save('reader',readingName);start(byChapter(readingName),readingName,-1,a==='beginText')}
 else if(a==='nextText')readChapter(names[names.indexOf(label)+1])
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
 if(['single','marathon','chapters'].includes(a)){
   if(!confirm(a==='chapters'?'Switch to the two scheduled afternoons, starting with Genesis 3?':'Replace the current show with the selected chapter now?'))return
   return command({action:a,chapter:$('#hostChapter').value})
 }
 if(a==='day'&&!confirm('Run the full day from 9 am to 9 pm IST? It joins at the current time.'))return
 if(a==='hide')return command({action:'hide',name:$('#greet input').value})
 if(a==='schedule'&&!confirm('Switch to automatic playback for 23 and 24 December 2026 from 14:00 to 16:30 IST? Outside those times the room waits or closes.'))return
 if(a==='advance'&&(state.chapter||state.day))return toast('Select Standby to leave chapter mode.')
 if(a==='advance')return command(state.i===167?{action:'finished',i:167}:{action:'open',i:state.i+1})
 if(a.startsWith('allow')||a.startsWith('deny')){const g=state.queue[Number(a.replace(/\D/g,''))];return command({...g,action:a.startsWith('allow')?'greet':'dismiss'})}
 command({action:a,i,round:state.round})
 }else if(path==='/live'&&a.startsWith('pick')&&!busy&&!roundAnswer){
 const round=state.round,answer=a.slice(-1);busy=true
 try{await api('/api/vote',{round,answer,player});save('last',{round,answer});if(state.round===round){roundAnswer=answer;if(state.phase==='reveal'&&!state.card)record(all[state.i],answer)}await refresh()}catch(e){toast(e.message)}finally{busy=false}
 }
}
if(path==='/')readChapter(Object.hasOwn(readings,read('reader','Matthew 1'))?read('reader','Matthew 1'):'Matthew 1')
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
