// The whole show on the server: studio + comment reader + screen + music → YouTube.
//   node stream.mjs --until 2026-12-24T20:57 [--out test.mkv]
// Stops at 20:57 when started at 9:00, because YouTube may not save a recording longer than 12 hours.
// Own screen (:96) and Chrome. It uses the quiz's stream key, so it never starts while something else is sending.
import {spawn,execFileSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,mkdirSync,copyFileSync,rmSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const here=fileURLToPath(new URL('.',import.meta.url)),conf=join(homedir(),'.config','bsws')
const {STREAM_HOME=join(homedir(),'stream'),MUSIC=join(STREAM_HOME,'christmas-day.m4a'),SONG=join(STREAM_HOME,'kit','film','song-1222.webm'),KEY_FILE=join(conf,'youtube-key'),PORT='8787'}=process.env
const KIT=join(STREAM_HOME,'kit'),DISPLAY=':96'
const arg=k=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:undefined}
const OUT=arg('--out'),until=Date.parse(arg('--until')+':00+05:30')
const log=(...a)=>console.log(new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata'}),...a),sleep=ms=>new Promise(r=>setTimeout(r,ms))
const quit=why=>{log(why);process.exit(0)}
if(!(until>Date.now()))quit('Nothing to do: --until is missing or already past')
if(!existsSync(MUSIC))throw Error('No music file: '+MUSIC)
const busy=()=>{for(const s of ['show','ending'])try{execFileSync('tmux',['has-session','-t',s],{stdio:'ignore'});return true}catch{}
 try{return !!execFileSync('pgrep',['-f','^ffmpeg.*rtmp'],{encoding:'utf8'}).trim()}catch{return false}}
if(!OUT&&busy())quit('Another stream is running: not started')
const dest=OUT||'rtmp://a.rtmp.youtube.com/live2/'+readFileSync(KEY_FILE,'utf8').trim()
let stopping=false
const kids=new Set()
const run=(cmd,args,opt={})=>{const p=spawn(cmd,args,opt);kids.add(p);p.on('exit',()=>kids.delete(p));p.on('error',e=>log('!',cmd,e.message));return p}
const keep=(cmd,args,opt)=>{const go=()=>{if(!stopping)run(cmd,args,opt).on('exit',c=>{if(!stopping){log('!',args[0],'ended ('+c+'), starting it again');setTimeout(go,2000)}})};go()}
const stop=async(why,code=0)=>{if(stopping)return;stopping=true;log('Stopping:',why);setTimeout(()=>process.exit(code),12000);try{encoder?.stdin.write('q')}catch{};await sleep(3000);await Promise.race([chrome?.close().catch(()=>{}),sleep(4000)]);for(const p of kids)p.kill('SIGTERM');setTimeout(()=>process.exit(code),800)}
process.on('exit',()=>{for(const p of kids)try{p.kill('SIGKILL')}catch{}})
process.on('SIGTERM',()=>stop('asked to stop'));process.on('SIGINT',()=>stop('asked to stop'))
process.on('unhandledRejection',e=>{log('! fault:',e?.message||e);stop('fault',1)})

const BOOK=join(here,OUT?'rehearsal-scores.json':'christmas-scores.json')
// 1. studio and comments. The tokens are kept in a private file so that the host page can be unlocked.
const tokenFile=join(conf,'studio-tokens.json')
if(!existsSync(tokenFile)){mkdirSync(conf,{recursive:true});writeFileSync(tokenFile,JSON.stringify({HOST_TOKEN:randomUUID(),CHAT_TOKEN:randomUUID()}),{mode:0o600})}
const tokens=JSON.parse(readFileSync(tokenFile,'utf8')),base='http://127.0.0.1:'+PORT,env={...process.env,...tokens,PORT,SONG,BASE:base,MODERATION:join(KIT,'moderation.js'),BLOCKED_FROM:join(KIT,'stream-settings.json'),LIVE_ID_FILE:join(conf,'studio-live-id'),STATE_FILE:join(here,(OUT?'rehearsal':'journey')+'-state.json'),BOOK_FILE:BOOK}
if(OUT)for(const f of [env.STATE_FILE,BOOK])rmSync(f,{force:true}) // a rehearsal never touches the real score
const stdio=['ignore','inherit','inherit']
if(await fetch(base+'/api/state',{signal:AbortSignal.timeout(3000)}).then(()=>true).catch(()=>false))throw Error('Another studio (a rehearsal?) is running on port '+PORT)
keep('node',[join(here,'server.mjs')],{cwd:here,env,stdio})
let state
for(let i=0;i<20&&!state;i++){await sleep(500);state=await fetch(base+'/api/state').then(r=>r.json()).catch(()=>null)}
if(!state)throw Error('The studio did not start')
if(state.mode!=='day'||!state.day&&!state.chapter||state.phase==='finished'){await fetch(base+'/api/host',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tokens.HOST_TOKEN},body:JSON.stringify({action:process.argv.includes('--party')?'party':'day'})});log('Full day armed')}
if(!OUT)keep('node',[join(here,'yt-comments.mjs')],{env,stdio})
// 2. screen
let chrome,page,encoder
run('Xvfb',[DISPLAY,'-screen','0','720x1280x24','-nolisten','tcp'],{stdio:'ignore'});await sleep(1500)
const {chromium}=await import(pathToFileURL(join(STREAM_HOME,'node_modules','playwright','index.mjs')))
async function open(){
 await Promise.race([chrome?.close().catch(()=>{}),sleep(5000)])
 chrome=await chromium.launchPersistentContext(join(homedir(),'.cache','bsws-studio-chrome'),{headless:false,viewport:null,ignoreDefaultArgs:['--enable-automation'],env:{...process.env,DISPLAY},
  args:['--kiosk','--window-size=1080,1920','--window-position=0,0','--hide-scrollbars','--no-first-run','--mute-audio','--disable-gpu','--disable-features=Translate,TranslateUI','--force-device-scale-factor='+720/1080]})
 page=chrome.pages()[0]||await chrome.newPage();await page.goto(base+'/stage');await sleep(2500)
}
await open()
// 3. picture + music → YouTube, started again if the connection drops
let frames=0,moved=Date.now()
function encode(){
 const at=(Date.now()+5.5*3600000)%86400000/1000-9*3600 // seconds since 9:00
 let left=Math.ceil((until-Date.now())/1000);if(left<5||stopping)return
 if(at<0)left=Math.min(left,Math.ceil(-at)) // started early: ends at 9:00 and starts again, so that the music follows the clock
 frames=0;moved=Date.now()
 encoder=run('ffmpeg',['-hide_banner','-loglevel','error','-nostats','-progress','pipe:1','-y','-thread_queue_size','512','-f','x11grab','-draw_mouse','0','-framerate','30','-video_size','720x1280','-i',DISPLAY,
  '-thread_queue_size','512','-re','-ss',String(at<0?0:at%43200),'-i',MUSIC,'-map','0:v','-map','1:a','-c:v','libx264','-preset','veryfast','-b:v','3000k','-maxrate','3000k','-bufsize','6000k','-g','60','-keyint_min','60','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-ar','44100','-t',String(left),'-f',OUT?'matroska':'flv',dest])
 encoder.stdout.on('data',d=>{const n=+([...String(d).matchAll(/frame=\s*(\d+)/g)].pop()?.[1]||0);if(n>frames){frames=n;moved=Date.now()}})
 encoder.stderr.on('data',d=>log('ffmpeg:',String(d).replace(/rtmps?:\/\/\S+/g,'rtmp://…').trim().slice(-300)))
 encoder.on('exit',c=>{if(stopping)return;if(Date.now()>until-8000)return stop('the day is over');log('! ffmpeg ended ('+c+'), starting it again');setTimeout(encode,4000)})
}
encode();log('Sending to',OUT||'YouTube','until',arg('--until'))
let ticks=0,bad=0,lastShown=''
setInterval(async()=>{
 if(stopping)return
 if(Date.now()>until+15000)return stop('the day is over')
 if(Date.now()-moved>30000){log('! the picture stopped, starting ffmpeg again');moved=Date.now();encoder?.kill('SIGKILL')}
 // the picture must show the same card as the studio's clock
 const want=await fetch(base+'/api/state',{signal:AbortSignal.timeout(5000)}).then(r=>r.json()).then(x=>x.round+' '+x.phase).catch(()=>null)
 const shown=await Promise.race([page.evaluate(()=>document.querySelector('.card')&&document.body.dataset.round).catch(()=>null),sleep(8000)])
 const ok=shown&&(shown===want||shown!==lastShown);lastShown=shown // a card that just changed is fine; the same old card is not
 bad=ok?0:bad+1
 if(bad>=3){bad=0;log('! the page is not answering, opening it again');await open()}
 if(++ticks%20===0)log('frames',frames)
 if(!OUT&&ticks%40===0&&existsSync(BOOK))copyFileSync(BOOK,BOOK.replace('.json','.'+new Date(Date.now()+5.5*3600000).toISOString().slice(11,13)+'h.json')) // a copy of the score for every hour
},15000)
