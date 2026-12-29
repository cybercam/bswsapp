// "Which verse?", "Which chapter?" and prophecies of Jesus' birth (the owner's wish, 23 December). Telugu quotes follow the BSI text.
import {readFileSync} from 'node:fs'
const {verses}=JSON.parse(readFileSync(new URL('./public/memory.json',import.meta.url),'utf8'))
const cut=ref=>ref.match(/^(.+) (\d+):(.+)$/).slice(1)
const turned=(options,n)=>{const at=[0,1,2].map(i=>(i+n)%3);return {options:at.map((o,i)=>({l:'ABC'[i],...options[o]})),answer:'ABC'[at.indexOf(0)]}}
const other={Isaiah:[9,40,60],Micah:[5,2,6],Luke:[2,1,19],Matthew:[1,2,5],John:[1,3,14],'1 John':[4,1,5],'2 Corinthians':[9,5,13]}
const big=s=>s[0].toUpperCase()+s.slice(1)
export const quests={}
verses.forEach((v,k)=>{
 const [book,chapter]=cut(v.ref),teBook=cut(v.teRef)[0],why={te:v.te,en:big(v.en)},near=verses.filter(o=>o!==v&&cut(o.ref)[0]===book),far=verses.filter(o=>o!==v&&cut(o.ref)[0]!==book)
 const pick=[near[(k*2+1)%Math.max(1,near.length)],far[(k*5+2)%far.length],near[(k*2+2)%Math.max(1,near.length)],far[(k*5+9)%far.length]].filter((o,i,a)=>o&&a.indexOf(o)===i).slice(0,2)
 quests['verse '+k]={kind:'verse',reference:v.ref,teRef:v.teRef,prompt:{te:'“'+v.te+'” ఇది ఏ వచనం?',en:'“'+big(v.en)+'” Which verse is this?'},why,
  ...turned([v,...pick].map(o=>({t:{te:o.teRef,en:o.ref},say:cut(o.ref).slice(1).join(':')})),k*2+1)}
 const chapters=[+chapter,...other[book].filter(c=>c!==+chapter)].slice(0,3)
 quests['chapter '+k]={kind:'chapter',reference:v.ref,teRef:v.teRef,prompt:{te:'“'+v.te+'” ఇది '+teBook+'లో ఏ అధ్యాయం?',en:'“'+big(v.en)+'” Which chapter of '+book+'?'},why,
  ...turned(chapters.map(c=>({t:{te:teBook+' '+c,en:book+' '+c},say:String(c)})),k+1)}
})
// first option is the right one; the cards turn the order
const P=[
 ['Micah 5:2','మీకా 5:2','మెస్సీయ బేత్లెహేము నుండి వస్తాడని ముందే చెప్పిన ప్రవక్త ఎవరు?','Which prophet said the ruler would come out of Bethlehem?',[['మీకా','Micah'],['యిర్మీయా','Jeremiah'],['యోనా','Jonah']],'నాకొరకు ఇశ్రాయేలీయులను ఏలబోవువాడు నీలోనుండి వచ్చును','Out of you one will come forth to me that is to be ruler in Israel'],
 ['Isaiah 7:14','యెషయా 7:14','“కన్యక గర్భవతియై కుమారుని కనును” ఈ ప్రవచనం ఎక్కడ ఉంది?','“The virgin will conceive and bear a son.” Where is this prophecy?',[['యెషయా 7','Isaiah 7'],['యెషయా 40','Isaiah 40'],['మీకా 5','Micah 5']],'కన్యక గర్భవతియై కుమారుని కని అతనికి ఇమ్మానుయేలను పేరు పెట్టును','The virgin will conceive, and bear a son, and shall call his name Immanuel'],
 ['Matthew 1:23','మత్తయి 1:23','ఇమ్మానుయేలు అనే పేరుకు అర్థం ఏమిటి?','What does the name Immanuel mean?',[['దేవుడు మనకు తోడు','God with us'],['దేవుడు గొప్పవాడు','God is great'],['దేవుడు స్వస్థపరచును','God heals']],'ఇమ్మానుయేలను పేరునకు భాషాంతరమున దేవుడు మనకు తోడని అర్థము','Immanuel, which is, being interpreted, “God with us”'],
 ['Hosea 11:1','హోషేయ 11:1','“నా కుమారుని ఐగుప్తుదేశములోనుండి పిలిచితిని” అని రాసిన ప్రవక్త ఎవరు?','“I called my son out of Egypt.” Which prophet wrote this?',[['హోషేయ','Hosea'],['ఆమోసు','Amos'],['యోవేలు','Joel']],'నేను అతనియెడల ప్రేమగలిగి నా కుమారుని ఐగుప్తుదేశములోనుండి పిలిచితిని','I loved him, and called my son out of Egypt'],
 ['Matthew 2:15','మత్తయి 2:15','శిశువైన యేసును తీసుకొని యోసేపు ఏ దేశానికి వెళ్లడం వల్ల ప్రవచనం నెరవేరింది?','Joseph took the child Jesus to which land, so that a prophecy was fulfilled?',[['ఐగుప్తు','Egypt'],['బబులోను','Babylon'],['సిరియ','Syria']],'ఐగుప్తులోనుండి నా కుమారుని పిలిచితిని అని ప్రవక్తద్వారా ప్రభువు సెలవిచ్చిన మాట','That which was spoken by the Lord through the prophet: “Out of Egypt I called my son”'],
 ['Jeremiah 31:15','యిర్మీయా 31:15','“రాహేలు తన పిల్లలను గూర్చి యేడ్చుచున్నది” అని రాసిన ప్రవక్త ఎవరు?','“Rachel weeping for her children.” Which prophet wrote this?',[['యిర్మీయా','Jeremiah'],['హగ్గయి','Haggai'],['యోనా','Jonah']],'రాహేలు తన పిల్లలను గూర్చి యేడ్చుచున్నది','Rachel weeping for her children'],
 ['Numbers 24:17','సంఖ్యాకాండము 24:17','“నక్షత్రము యాకోబులో ఉదయించును” ఇది ఏ పుస్తకంలో ఉంది?','“A star will come out of Jacob.” Which book is this in?',[['సంఖ్యాకాండము','Numbers'],['రూతు','Ruth'],['యెహోషువ','Joshua']],'నక్షత్రము యాకోబులో ఉదయించును','A star will come out of Jacob'],
 ['2 Samuel 7:13','2 సమూయేలు 7:13','“అతని రాజ్య సింహాసనమును నేను నిత్యముగా స్థిరపరచెదను” ఎవరి సంతతి గురించి దేవుడు ఇలా చెప్పాడు?','“I will establish the throne of his kingdom forever.” Whose offspring was this about?',[['దావీదు','David'],['సౌలు','Saul'],['గిద్యోను','Gideon']],'అతని రాజ్య సింహాసనమును నేను నిత్యముగా స్థిరపరచెదను','I will establish the throne of his kingdom forever'],
 ['Genesis 12:3','ఆదికాండము 12:3','“భూమియొక్క సమస్తవంశములు నీయందు ఆశీర్వదించబడును” దేవుడు ఎవరితో చెప్పాడు?','“All the families of the earth will be blessed through you.” To whom did God say this?',[['అబ్రాము','Abram'],['నోవహు','Noah'],['మోషే','Moses']],'భూమియొక్క సమస్తవంశములు నీయందు ఆశీర్వదించబడును','All the families of the earth will be blessed through you'],
 ['Genesis 49:10','ఆదికాండము 49:10','షిలోహు వచ్చువరకు ఏ గోత్రం నుండి దండము తొలగదు?','From which tribe will the scepter not depart until Shiloh comes?',[['యూదా','Judah'],['లేవి','Levi'],['బెన్యామీను','Benjamin']],'షిలోహు వచ్చువరకు యూదా యొద్దనుండి దండము తొలగదు','The scepter will not depart from Judah … until Shiloh comes'],
 ['Matthew 3:3','మత్తయి 3:3','“అరణ్యములో కేకవేయు నొకని శబ్దము” యెషయా ఎవరి గురించి చెప్పాడు?','“The voice of one crying in the wilderness.” About whom did Isaiah say this?',[['బాప్తిస్మమిచ్చు యోహాను','John the Baptist'],['పేతురు','Peter'],['ఫిలిప్పు','Philip']],'ప్రభువు మార్గము సిద్ధపరచుడి ఆయన త్రోవలు సరాళము చేయుడని అరణ్యములో కేకవేయు నొకని శబ్దము','The voice of one crying in the wilderness, make ready the way of the Lord'],
 ['Isaiah 9:6','యెషయా 9:6','యెషయా 9:6 ప్రకారం, పుట్టిన శిశువు భుజముమీద ఏమి ఉండును?','In Isaiah 9:6, what will be on the child’s shoulder?',[['రాజ్యభారము','The government'],['బంగారు కిరీటము','A gold crown'],['గొఱ్ఱెపిల్ల','A lamb']],'ఆయన భుజముమీద రాజ్యభారముండును','The government will be on his shoulders'],
 ['Jeremiah 23:5','యిర్మీయా 23:5','“దావీదునకు ___ పుట్టించెదను” యిర్మీయా 23:5లో ఏమి పుట్టిస్తానని దేవుడు చెప్పాడు?','In Jeremiah 23:5, what does God promise to raise up for David?',[['నీతి చిగురు','A righteous Branch'],['గొప్ప సైన్యము','A great army'],['బంగారు మందిరము','A golden temple']],'నేను దావీదునకు నీతి చిగురును పుట్టించెదను','I will raise to David a righteous Branch'],
 ['Isaiah 60:6','యెషయా 60:6','“బంగారమును ధూపద్రవ్యమును తీసికొనివచ్చెదరు” ఇది యెషయాలో ఏ అధ్యాయం?','“They will bring gold and frankincense.” Which chapter of Isaiah?',[['యెషయా 60','Isaiah 60'],['యెషయా 7','Isaiah 7'],['యెషయా 40','Isaiah 40']],'బంగారమును ధూపద్రవ్యమును తీసికొనివచ్చెదరు','They will bring gold and frankincense'],
 ['Malachi 3:1','మలాకీ 3:1','“మార్గము సిద్ధపరచుటకై నేను నా దూతను పంపుచున్నాను” ఇది ఏ పుస్తకంలో ఉంది?','“I send my messenger, and he will prepare the way before me.” Which book is this in?',[['మలాకీ','Malachi'],['జెకర్యా','Zechariah'],['దానియేలు','Daniel']],'మార్గము సిద్ధపరచుటకై నేను నా దూతను పంపుచున్నాను','I send my messenger, and he will prepare the way before me'],
 ['Genesis 3:15','ఆదికాండము 3:15','స్త్రీ సంతానము సర్పము తలమీద కొట్టుననే మొదటి వాగ్దానం ఎక్కడ ఉంది?','Where is the first promise, that the woman’s offspring will bruise the serpent’s head?',[['ఆదికాండము 3','Genesis 3'],['నిర్గమకాండము 3','Exodus 3'],['కీర్తనలు 3','Psalm 3']],'అది నిన్ను తలమీద కొట్టును; నీవు దానిని మడిమె మీద కొట్టుదువు','He will bruise your head, and you will bruise his heel'],
 ['Isaiah 11:1','యెషయా 11:1','“యెష్షయి మొద్దునుండి చిగురు పుట్టును” యెష్షయి ఎవరి తండ్రి?','“A shoot out of the stock of Jesse.” Whose father was Jesse?',[['దావీదు','David'],['సౌలు','Saul'],['సొలొమోను','Solomon']],'యెష్షయి మొద్దునుండి చిగురు పుట్టును','There shall come forth a shoot out of the stock of Jesse'],
]
P.forEach(([reference,teRef,te,en,options,wte,wen],n)=>{quests['prophecy '+n]={kind:'prophecy',reference,teRef,prompt:{te,en},why:{te:wte,en:wen},...turned(options.map(([te,en])=>({t:{te,en}})),n+2)}})
for(const [id,q] of Object.entries(quests))q.id='quest '+id
// What people type instead of A, B or C: the name, "Luke 2", "లూకా 2:11", or only the number. → the letter, or ''
const plain=s=>String(s).normalize('NFKC').toLowerCase().replace(/[౦-౯]/g,d=>d.charCodeAt()-0xc66).replace(/[^\p{L}\p{M}\d:]+/gu,' ').replace(/\s*:\s*/g,':').trim()
export function questTyped(q,text){
 const s=' '+plain(text)+' ';if(s.length>62)return ''
 const hits=q.options.filter(o=>[o.t.te,o.t.en].some(x=>s.includes(' '+plain(x)+' '))||o.say&&s.trim()===plain(o.say))
 return hits.length===1?hits[0].l:''
}
const list=s=>s.split(' ').map(x=>({v:'verse ',c:'chapter ',p:'prophecy '})[x[0]]+x.slice(1))
// Which hour asks what: after the verses it has just taught, and a prophecy in between
export const plan={2:[[],list('v11 p0 c14 p1')],3:[list('c15 p2 v16 p3 c17 p5 v18 p6'),list('v13 p7 c19 p4')],rest:[list('v2 c1 v4 c3 v8'),list('c9 v12 c10 v17 c18')],
 4:[list('v20 p8 v21 p9 c22 p10 v23 p11'),list('v24 p12 c12 p13')],5:[list('v25 p14 c26 p15 v27 p16 v28 v29'),list('v1 c2 v3 c4')],
 mix:['v0 c0 c5','v5 v6 c7','v10 v14 c11','v15 v19 c16','v22 c21 c23','v26 c27 c29'].map(list)}
