// Is everything ready to go live? Reads only; changes and sends nothing.   node check.mjs
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,statfsSync,statSync} from 'node:fs'
import {homedir,loadavg,cpus} from 'node:os'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {frames,verses} from './memory.mjs'
const here=fileURLToPath(new URL('.',import.meta.url)),home=homedir(),S=process.env.STREAM_HOME||join(home,'stream'),conf=join(home,'.config','bsws')
const sh=(c,...a)=>{try{return execFileSync(c,a,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch(e){return String(e.stdout||'').trim()}}
let bad=0
const check=async(name,f)=>{let r;try{r=await f()}catch(e){r=e.message}const ok=r===true||r?.ok;if(!ok&&!r?.warn)bad++;console.log(ok?'✅':r?.warn?'⚠️ ':'❌',name+(r===true?'':': '+(r?.ok||r?.warn||r||'failed')))}
await Promise.all(['test.mjs','chapter-test.mjs','memory-test.mjs','party-test.mjs'].filter(f=>existsSync(join(here,f))).map(f=>check('Test '+f,()=>{execFileSync('node',[join(here,f)],{cwd:here,stdio:'ignore',timeout:60000});return true})))
await check('Verses and timetable',()=>verses.length===30&&frames.at(-1).end===43200)
const music=join(S,'christmas-day.m4a')
await check('Music lasts 12 hours',()=>{const d=+sh('ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',music);return Math.abs(d-43200)<5||'length is '+d+' s'})
await check('Music is never silent',()=>{ // one second in every ten minutes, and each time the song plays
 const quiet=[];for(const t of [...Array(24).keys()].map(i=>i*1800+300).concat(frames.filter(f=>f.phase==='song').map(f=>f.at+30))){
  const out=execFileSync('bash',['-c','ffmpeg -hide_banner -ss "$1" -t 2 -i "$2" -af volumedetect -f null - 2>&1','x',String(t),music],{encoding:'utf8'}),v=+(out.match(/mean_volume: (-?[\d.]+)/)?.[1]??-99)
  if(v<-45)quiet.push(t+' s ('+v+' dB)')}
 return !quiet.length||'quiet at '+quiet.join(', ')})
await check('Song film',()=>statSync(join(S,'kit','film','song-1222.webm')).size>1e5)
await check('Stream key',()=>readFileSync(join(conf,'youtube-key'),'utf8').trim().length>10)
await check('Word filter',()=>{const {check:c}=createRequire(import.meta.url)(join(S,'kit','moderation.js'));return !['321','4 1 3 2','B',verses[1].te,...verses.map(v=>v.en)].some(t=>c(t))||'it blocks a normal answer'})
await check('Server clock',()=>/yes/.test(sh('timedatectl','show','-p','NTPSynchronized','--value'))||'not synchronised')
await check('Disk space',()=>{const f=statfsSync(home),g=f.bavail*f.bsize/1e9;return g>5?{ok:g.toFixed(0)+' GB free'}:g.toFixed(1)+' GB free'})
await check('Processor load',()=>{const l=loadavg()[0]/cpus().length;return l<.5?{ok:Math.round(l*100)+' %'}:{warn:Math.round(l*100)+' % busy now'}})
await check('Nothing else is streaming',()=>!sh('pgrep','-f','^ffmpeg.*rtmp')&&!/^(show|ending):/m.test(sh('tmux','ls'))||'another stream is sending')
await check('No studio or rehearsal is running',async()=>!(await fetch('http://127.0.0.1:8787/api/state',{signal:AbortSignal.timeout(3000)}).then(()=>true).catch(()=>false))||'one answers on port 8787')
await check('No other show starts on its own',()=>{const on=sh('systemctl','--user','list-timers','--no-legend','--no-pager').split('\n').filter(l=>!/^-/.test(l.trim())&&/bsws-(show|radio|reading@|night)/.test(l));return !on.length||on.join('; ')})
await check('Christmas score is empty',()=>{const f=join(here,'christmas-scores.json');return !existsSync(f)||Object.keys(JSON.parse(readFileSync(f,'utf8'))).length===0||{warn:'it already holds names'}})
await check('Start timer',()=>sh('systemctl','--user','is-enabled','bsws-studio.timer')==='enabled'&&sh('systemctl','--user','is-active','bsws-studio.timer')==='active'||'switched off')
await check('YouTube live is waiting',async()=>{
 const f=join(conf,'studio-live-id');if(!existsSync(f))return 'no video ID in '+f
 const id=readFileSync(f,'utf8').trim(),o=await fetch('https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v='+id,{signal:AbortSignal.timeout(15000)})
 const chat=await (await fetch('https://www.youtube.com/live_chat?is_popout=1&v='+id,{headers:{'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0 Safari/537.36','Accept-Language':'en',Cookie:'CONSENT=YES+1'},signal:AbortSignal.timeout(15000)})).text()
 if(!/"(invalidation|timed|reload)ContinuationData"/.test(chat)||/"isReplay":true|liveChatReplayContinuationData/.test(chat))return id+' has no open live chat'
 return {ok:o.ok?(await o.json()).title||id+' (no title yet)':id+' (title not readable)'}})
console.log(bad?'NOT READY: '+bad+' to fix':'READY');process.exit(bad?1:0)
