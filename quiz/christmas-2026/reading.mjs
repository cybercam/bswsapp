import {readFileSync,existsSync} from 'node:fs'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const data=name=>JSON.parse(read('./public/'+name+'.json'))
export const cards=['journey','extra','connections','practice'].flatMap(data)
const installed=new URL('./readings.json',import.meta.url)
function parsePage(language,chapter){
 const slug=chapter.toLowerCase().replace(/^psalm /,'psalms ').replace(/ (\d+)$/,'/$1').replaceAll(' ','-')
 const page=read('../../bible/'+language+'/'+slug+'/index.html')
 const verses=Object.fromEntries([...page.matchAll(/<span class="v-num">(\d+)<\/span>\s*<span class="v-txt">([^<]+)<\/span>/g)].map(m=>[m[1],m[2].trim()]))
 if(!verses[1])throw Error('Missing chapter '+chapter)
 return {verses,title:page.match(/<title>(.+?) —/u)?.[1]||chapter}
}
function build(){
 const groups={}
 for(const [idx,q] of cards.entries()){
  const ref=q.reference.match(/^(.+? \d+):(\d+)/)
  if(!ref)continue // A four-Gospel comparison without a single primary chapter.
  const [,chapter,n]=ref
  const group=groups[chapter]??={items:[],also:{}}
  const copy=group.items.find(row=>cards[row.idx].prompt.en.trim().toLowerCase()===q.prompt.en.trim().toLowerCase())
  if(copy){(group.also[copy.idx]??=[]).push(idx);continue}
  group.items.push({idx,n:Number(n)})
 }
 for(const [chapter,group] of Object.entries(groups)){
  const te=parsePage('telugu',chapter),en=parsePage('web',chapter)
  group.name=chapter;group.te=te.title
  group.verses=Object.keys(te.verses).map(n=>({te:te.verses[n],en:en.verses[n]||'Verse absent in this English edition.'}))
  group.items.sort((a,b)=>a.n-b.n||a.idx-b.idx)
 }
 return groups
}
export const readings=existsSync(installed)?JSON.parse(readFileSync(installed,'utf8')):build()
// The BSI Telugu Bible orders some sentences differently from the English. These verses are shown together
// so that the two languages say the same thing on screen. The Bible text itself is not changed.
const together={'Isaiah 9':[[9,10]],'Isaiah 11':[[3,4]],'Matthew 1':[[22,23]],'Matthew 2':[[5,7],[14,15],[17,18],[20,21],[22,23]],
 'Luke 1':[[1,4],[14,17],[24,25],[26,27],[47,49],[54,55],[68,72],[73,76],[77,79]],'Luke 2':[[4,5],[13,14],[22,24],[26,27],[30,32],[34,35]]}
for(const [chapter,spans] of Object.entries(together))readings[chapter].together=spans
export const order=Object.keys(readings)
export const plan=[
 ['Genesis 3','Isaiah 7','Isaiah 9','Isaiah 11','Isaiah 53','Micah 5','Malachi 4','Matthew 1','Matthew 2'],
 ['Luke 1','Luke 2']
]
export const startTime=Date.parse('2026-12-23T14:00:00+05:30')
export const cutoff=startTime+86400000+9000000
function timeline(names,span=0){
 const frames=[]
 for(const chapter of names){
  const group=readings[chapter],total=group.items.length
  const add=(phase,seconds,x={})=>frames.push({chapter,phase,seconds,...x})
  group.verses.forEach((v,k)=>add('reading',Math.min(25,Math.max(9,Math.ceil(v.te.length/10))),{verse:k+1}))
  group.items.forEach(({idx},index)=>{
   if(index&&index%10===0)add('reflect',16,{number:index})
   add('question',0,{i:idx,number:index+1})
  })
  for(let j=0;j<Math.min(2,total);j++)add('question',32,{review:true,slot:j})
  add('summary',35)
 }
 const free=frames.filter(x=>!x.seconds).length
 const budget=span?span-frames.reduce((s,x)=>s+x.seconds,0):free*48
 const seconds=Math.floor(budget/free)
 if(seconds<26)throw Error('Too many cards for this scheduled session')
 let extra=budget%free,elapsed=0
 for(const f of frames){
  if(!f.seconds)f.seconds=seconds+Number(extra-- > 0)
  f.at=elapsed;elapsed+=f.seconds;f.end=elapsed
 }
 return frames
}
export const afternoons=plan.map(names=>timeline(names,9000))
const single=Object.fromEntries(order.map(c=>[c,timeline([c])]))
const continuous=timeline(order)
export function chapterState(state,now){
 let frames,origin
 const closed=phase=>({phase,i:0,until:0,round:state.run+phase})
 if(now>=cutoff)return closed('finished')
 if(state.mode==='chapters'){
  const day=Number(now>=startTime+86400000)
  origin=startTime+day*86400000
  if(now<origin)return closed('waiting')
  if(now-origin>=9000000)return closed('overnight')
  frames=afternoons[day]
 }else if(state.mode==='marathon'){
  frames=continuous
  origin=state.start-frames.find(f=>f.chapter===state.chapter).at*1000
 }else{
  frames=single[state.chapter];origin=state.start
 }
 const elapsed=(now-origin)/1000
 const frame=frames.find(f=>elapsed>=f.at&&elapsed<f.end)
 if(!frame)return closed('finished')
 const {chapter,phase,number,verse,review,slot}=frame
 const group=readings[chapter]
 const openedAt=origin+frame.at*1000
 const round=state.run+'-'+chapter+'-'+frame.at
 let i=frame.i??group.items[0].idx
 if(review){
   // Low accuracy first. Unknown questions follow in verse order.
   const rate=idx=>state.results?.[idx]??2
   i=[...group.items].sort((a,b)=>rate(a.idx)-rate(b.idx))[slot].idx
 }
 const result={i,chapter,number,verse,round,phase,openedAt,review,until:Math.min(cutoff,origin+frame.end*1000)}
 if(phase==='question'){
  const close=openedAt+Math.round(frame.seconds*0.56)*1000
  result.phase=now<close?'open':'reveal'
  if(result.phase==='open')result.until=Math.min(cutoff,close)
 }
 return result
}
