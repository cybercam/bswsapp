// Run from the repository checkout before copying the quiz folder to your server.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {readings,cards,afternoons} from './reading.mjs'
import {join} from 'node:path'
const dir=process.argv[2]||'dist'
mkdirSync(dir,{recursive:true})
const read=p=>readFileSync(p,'utf8')
const save=(name,content)=>writeFileSync(join(dir,name),content)
const panels=['journey','chapters','practice','connections','extra','memory'].map(n=>JSON.parse(read('public/'+n+'.json')))
const payload=JSON.stringify([...panels,readings]).replaceAll('</','<\\/')
const script=read('public/main.js').replace('path=location.pathname',"path='/'")
 .replace(/^const \[bank,chapters,archive,links,extra,memory,readings\]=.*$/m,()=> 'const [bank,chapters,archive,links,extra,memory,readings]='+payload)

if(script.includes("map(x=>api('/'"))throw Error('Unable to embed chapter data')
save('BSWS-Chapter-Quiz.html',read('public/index.html')
 .replace('<link rel="stylesheet" href="/styles.css">',()=>'<style>'+read('public/styles.css')+'</style>')
 .replace(/<nav>.*?<\/nav>/,'<nav>Chapter practice</nav>')
 .replace('<script src="/main.js" type="module"></script>',()=>'<script type="module">'+script+'</script>'))
save('readings.json',JSON.stringify(readings))
for(const name of ['journey.json','chapters.json','practice.json','connections.json','extra.json','memory.json','styles.css','main.js','index.html']){
 mkdirSync(join(dir,'public'),{recursive:true});copyFileSync('public/'+name,join(dir,'public',name))
}
for(const name of ['README.md','DeepSeek-BSWS.md','Run-of-show.md','Host-Script-TE.md','server.mjs','test.mjs','reading.mjs','memory.mjs','memory-test.mjs','yt-comments.mjs','stream.mjs','make-music.py','check.mjs','watch.sh','quests.mjs','party.mjs','shoutout.mjs','party-tf.json','party-test.mjs','party-fill.json','party-puzzle.json','party-learn.json','make-lessons.py','accept.json','make-verses.py','chat-adapter.mjs','package.json','export.mjs','Additional-84.csv','Verse-Coverage.csv','chapter-test.mjs'])copyFileSync(name,join(dir,name))
const quote=x=>'"'+String(x).replaceAll('"','""')+'"'
let lines=[['Chapter','Order','ID','Verse','Telugu','English','Key','Answer TE','Answer EN','Explanation TE','Explanation EN']]
for(const c of Object.values(readings))c.items.forEach(({idx,n},i)=>{
 const q=cards[idx],a=q.options.find(o=>o.l===q.answer).t,ex=q.why||c.verses[n-1]
 lines.push([c.name,i+1,q.id,q.reference,q.prompt.te,q.prompt.en,q.answer,a.te,a.en,ex.te,ex.en])
})
save('BSWS-Chapter-Index.csv','\ufeff'+lines.map(r=>r.map(quote).join(',')).join('\r\n'))
const fmt=seconds=>new Date((14*3600+seconds)*1000).toISOString().slice(11,19)
let run=['# Chapter-first presenter guide','', 'All times are IST. Read the full chapter first. Give the answer only when the reveal appears. With a slow stream, use the web room for responses.']
for(const [day,frames] of afternoons.entries()){
 run.push('','## December '+(23+day),'')
 for(const f of frames){
  const c=readings[f.chapter]
  if(f.verse===1)run.push('','### '+fmt(f.at)+' · '+c.name+' · '+c.te,'','“ఇప్పుడే చేరినవారికి స్వాగతం! ముందు ఈ అధ్యాయం చదువుదాం. ఆ తర్వాత ఒక్కో ప్రశ్నకు కలిసి జవాబు వెదుకుదాం.”','')
  if(f.phase==='question'&&!f.review){
   const q=cards[f.i],a=q.options.find(o=>o.l===q.answer).t
   run.push('**'+fmt(f.at)+' · '+f.number+' · '+q.reference+'**','',q.prompt.te,'',q.options.map(o=>o.l+' '+o.t.te).join(' · '),'','జవాబు '+q.answer+' · '+a.te+' — '+(q.why?.te||'సంబంధిత వచనం మళ్లీ చదవండి.'),'')
  }else if(f.phase==='reflect')run.push('**'+fmt(f.at)+'** · “ఇప్పటివరకు కొత్తగా తెలుసుకున్న ఒక్క విషయం మీ మాటల్లో చెబుతారా?”','')
  else if(f.review)run.push('**'+fmt(f.at)+'** · Watch the live recall selection. “ఇంకోసారి ప్రయత్నిద్దాం. ఈసారి ఏ పదం మీకు జవాబు గుర్తు చేసింది?”','')
  else if(f.phase==='summary')run.push('**'+fmt(f.at)+'** · “ఈ అధ్యాయాన్ని మీ ఇంట్లో ఎవరికైనా ఒక్క వాక్యంలో ఎలా చెబుతారు?”','')
 }
}
save('Chapter-Host-TE.md',run.join('\n'))
console.log('Created portable package in',dir)
