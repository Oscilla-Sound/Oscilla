(() => {
const root=document.querySelector('#gallery')
const grid=root.querySelector('.g-grid')
const tones={Strings:'#c5ff43',Plucked:'#ffd474',Keys:'#80bfff',Winds:'#74ffd3',Brass:'#ff996c',Percussion:'#ff729f',Synths:'#bb99ff',Voices:'#83e8ff'}
const instruments=[
  {id:'violin', name:'Violin', family:'Strings', range:'G3 – A6'},
  {id:'harp', name:'Harp', family:'Plucked', range:'C2 – C7'},
  {id:'piano', name:'Piano', family:'Keys', range:'A0 – C8'},
  {id:'flute', name:'Flute', family:'Winds', range:'C4 – C7'},
  {id:'cello', name:'Cello', family:'Strings', range:'C2 – E5'},
  {id:'contrabass', name:'Contrabass', family:'Strings', range:'E1 – G3'},
  {id:'string_section', name:'String Section', family:'Strings', range:'C3 – A6'},
  {id:'pizzicato', name:'Pizzicato', family:'Strings', range:'G2 – A5'},
  {id:'acoustic_guitar', name:'Acoustic Guitar', family:'Plucked', range:'E2 – B5'},
  {id:'electric_guitar', name:'Electric Guitar', family:'Plucked', range:'E2 – D6'},
  {id:'bass_guitar', name:'Bass Guitar', family:'Plucked', range:'E1 – C4'},
  {id:'gayageum', name:'Gayageum', family:'Plucked', range:'A2 – F5'},
  {id:'geomungo', name:'Geomungo', family:'Plucked', range:'Eb2 – Ab4'},
  {id:'koto', name:'Koto', family:'Plucked', range:'D3 – C6'},
  {id:'shamisen', name:'Shamisen', family:'Plucked', range:'C3 – C6'},
  {id:'fm_ep', name:'FM Piano', family:'Keys', range:'C3 – C6'},
  {id:'organ', name:'Organ', family:'Keys', range:'C2 – C6'},
  {id:'oboe', name:'Oboe', family:'Winds', range:'Bb3 – G6'},
  {id:'clarinet', name:'Clarinet', family:'Winds', range:'D3 – A#6'},
  {id:'taepyeongso', name:'Taepyeongso', family:'Winds', range:'C4 – D6'},
  {id:'shakuhachi', name:'Shakuhachi', family:'Winds', range:'D4 – F6'},
  {id:'french_horn', name:'French Horn', family:'Brass', range:'F2 – F5'},
  {id:'trumpet', name:'Trumpet', family:'Brass', range:'F#3 – D6'},
  {id:'trombone', name:'Trombone', family:'Brass', range:'E2 – F5'},
  {id:'drum_kit', name:'Drum Kit', family:'Percussion', range:'B1 – D#3'},
  {id:'xylophone', name:'Xylophone', family:'Percussion', range:'F4 – C7'},
  {id:'bell', name:'Bell', family:'Percussion', range:'C5 – C8'},
  {id:'timpani', name:'Timpani', family:'Percussion', range:'D2 – C4'},
  {id:'janggu', name:'Janggu', family:'Percussion', range:'B1 – E2'},
  {id:'taiko', name:'Taiko', family:'Percussion', range:'C1 – F3'},
  {id:'tsuzumi', name:'Tsuzumi', family:'Percussion', range:'C3 – F#3'},
  {id:'japanese_perc', name:'Japanese Percussion', family:'Percussion', range:'C2 – D3'},
  {id:'lead_8bit', name:'8-bit Lead', family:'Synths', range:'C4 – C7'},
  {id:'synth_brass', name:'Synth Brass', family:'Synths', range:'F3 – C6'},
  {id:'bass_synth', name:'Bass Synth', family:'Synths', range:'E1 – G3'},
  {id:'pad_strings', name:'String Pad', family:'Synths', range:'C3 – C6'},
  {id:'choir', name:'Choir Pad', family:'Synths', range:'C3 – C6'},
  {id:'voice', name:'Voice (beta)', family:'Voices', range:'F2 – A5'},
].map(item=>({...item,tone:tones[item.family]}))
// Rasterize instrument silhouettes onto a fixed-size character grid.
function paint(canvas,i){
 const ctx=canvas.getContext('2d'), m=document.createElement('canvas')
 m.width=496;m.height=400
 const g=m.getContext('2d')
 function path(s,color,width=0){
  const p=new Path2D(s)
  g.fillStyle=g.strokeStyle=color;g.lineWidth=width||1
  if(width)g.stroke(p);else g.fill(p)
 }
 const light='#fff',dark='#111',mid='#999'
 g.lineJoin='round'
 const id=instruments[i].id
 if(['violin','cello','contrabass','pizzicato','string_section'].includes(id)){
  const ensemble=id==='string_section'
  for(const offset of ensemble?[-116,116,0]:[0]){
  g.save()
  g.translate(248+offset,200)
  if(ensemble)g.scale(.65,.65)
  if(id==='cello'||id==='contrabass'){
   g.rotate(id==='cello'?-.14:.08)
   g.scale(id==='cello'?1.07:1.28,.91)
   path('M0 125 V212',light,5)
  }else g.rotate(id==='pizzicato'?1.04:.39)
  g.translate(-245,-183)
  g.translate(245,183);
  for(const sign of [-1,1]){
   g.save();g.scale(sign,1)
   path('M-2 -30 Q46 -42 57 1 L66 18 Q30 12 42 54 L68 63 Q103 149 0 164 Z',mid)
   path('M0 -30 Q46 -42 57 1 L66 18 Q30 12 42 54 L68 63 Q103 149 0 164',light,5)
   path('M22 44 C52 29 15 94 42 87',dark,7)
   path('M8 -152 L22 -152 M8 -130 L22 -130',light,9)
   g.restore()
  }
  path('M-10 -161 L10 -161 L16 55 H-16 Z',dark)
  path('M-12 -161 L12 -161 L16 55 H-16 Z',light,4)
  path('M-22 99 H22 L6 161 H-6 Z',dark)
  for(let a=-10;a<=10;a+=10)path('M'+a+' -161 v284',light,2)
  path('M-24 75 H24',light,6)
  if(id!=='pizzicato'&&!ensemble)path('M87 -166 L109 135 L95 136 Z',mid)
  if(id!=='pizzicato'&&!ensemble)path('M87 -166 L109 135 M89 99 L95 142',light,5)
  if(id==='pizzicato')path('M48 1 L76 -21 M60 20 L104 13 M48 40 L82 61',light,6)
  g.restore()
  }
 }else if(id==='harp'){
  for(let j=0;j<24;j++){
   const x=120+10*j,y=80+31*Math.sin((x-160)/48)
   path('M'+x+' '+y+' V'+(335-(x-118)*.86),j%4?mid:light,3)
  }
  path('M97 61 Q137 21 235 102 Q260 127 331 65 Q376 26 392 99 L146 350 H90 Z',light,9)
  path('M120 323 L379 76 L407 109 L149 356 Z',mid)
  path('M94 57 H122 V348 H90 Z M70 346 H190 L206 366 H61 Z',light)
  path('M104 89 V319 M84 79 H136 M84 315 H136',dark,5)
  path('M108 65 Q145 45 219 109 Q272 155 351 66',mid,10)
 }else if(id==='piano'){
  path('M68 211 L175 74 Q204 33 253 71 C314 149 432 65 441 194 L399 231 Z',mid)
  path('M68 211 L175 74 Q204 33 253 71 C314 149 432 65 441 194 L399 231 Z',light,6)
  path('M70 217 L182 140 L428 166 L322 249 Z',dark)
  for(let j=0;j<18;j++)path('M'+(155+j*11)+' 213 l75 -51',mid,3)
  path('M72 215 L321 237 L428 165 V206 L318 286 L70 257 Z',mid)
  path('M75 244 L307 266 L286 294 L46 270 Z',light)
  for(let j=0;j<28;j++)path('M'+(75+j*8.4)+' '+(245+j*.8)+' l-24 26',dark,j%7===2||j%7===6?2:4)
  path('M55 270 L288 294 L319 266 M90 269 L85 350 M291 293 L288 369 M407 213 L410 286',light,10)
  path('M92 215 L125 152 L329 175 L312 235 Z',dark)
  path('M92 215 L125 152 L329 175 L312 235 Z',light,5)
 }else drawFamily(id,g,path,light,mid,dark)
 const pixels=g.getImageData(0,0,496,400).data
 ctx.font='bold 17px monospace';ctx.fillStyle=instruments[i].tone
 for(let y=0;y<398;y+=9)for(let x=0;x<496;x+=5){
  const n=(y*496+x)*4,v=Math.max(pixels[n],pixels[n+8],pixels[n+3968])
  if(v<25)continue
  ctx.globalAlpha=.43+v/450
  ctx.fillText((v>190?'#%8@':'=+*:')[(x+y)%4],x*2,y*2)
 }
}

function drawFamily(id,g,path,L,M,D){
 const oval=(x,y,a,b,color,width=0)=>{
  g.beginPath();g.ellipse(x,y,a,b,0,0,2*Math.PI)
  g.fillStyle=g.strokeStyle=color
  if(width){g.lineWidth=width;g.stroke()}else g.fill()
 }
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const center=angle=>{g.translate(248,200);g.rotate(angle);g.translate(-248,-200)}
 if(id.endsWith('_guitar')){
  center(.8)
  if(id==='acoustic_guitar'){
   path('M247 158 C175 143 203 220 184 236 C91 379 400 402 315 244 C280 211 332 161 247 158',M)
   oval(248,234,30,30,L);oval(248,234,24,24,D)
  }else{
   path(id==='bass_guitar'?'M215 164 Q145 240 171 323 Q228 415 307 336 Q334 306 295 239 Q281 200 306 134 Q288 137 255 206 Q191 236 215 164':'M192 165 Q110 240 168 346 Q242 395 325 327 Q341 286 299 242 L315 180 Q236 279 192 165',M)
   rect(212,225,70,22,D);rect(212,265,70,24,D)
   oval(289,309,9,9,L)
  }
  rect(232,59,32,149,L);rect(227,7,42,61,M);rect(210,305,75,13,D)
  for(let y=85;y<204;y+=13)rect(232,y,32,6,D)
  for(let j=0;j<3;j++)rect(218,16+j*18,60,7,L)
  for(let x=235;x<=260;x+=10)rect(x,38,4,285,L)
 }else if(id==='gayageum'||id==='geomungo'||id==='koto'){
  center(-.55)
  rect(32,130,432,145,M);rect(42,140,405,122,D)
  for(let j=0;j<(id==='koto'?13:12);j++){
   const y=145+j*(id==='koto'?9:10)
   if(id==='geomungo'){if(j%2===0)rect(37,y,418,5,L);rect(98+j*16,138,6,129,M)}
   else if(id==='koto'){rect(37,y,418,2,M);rect(100+j*22-(j%2)*8,y-4,7,9,L)}
   else {rect(37,y,418,3,M);rect(122+j*16,y-5,10,11,L)}
  }
  rect(59,123,11,158,L);rect(413,123,12,158,L)
 }else if(id==='shamisen'){
  center(.8)
  path('M178 262 Q248 246 318 262 Q330 318 318 374 Q248 390 178 374 Q166 318 178 262Z',M)
  path('M192 276 Q248 263 304 276 Q314 318 304 360 Q248 373 192 360 Q182 318 192 276Z',L)
  rect(236,28,24,240,M);rect(232,6,32,40,L)
  for(const [x,y] of [[206,12],[264,20],[206,30]])rect(x,y,28,7,L)
  for(const x of [240,247,254])rect(x,40,3,310,D)
  rect(222,338,52,9,D)
 }else if(id==='shakuhachi'){
  center(.6)
  path('M232 18 L264 18 L262 330 Q264 372 276 386 L220 386 Q232 372 234 330Z',L)
  for(const y of [92,168,246,318])rect(229,y,38,7,M)
  for(const y of [128,186,216,270,300])oval(248,y,8,9,D)
  path('M236 18 L260 18 L254 34 L242 34Z',D)
 }else if(id==='taiko'){
  path('M118 96 Q66 200 118 304 H378 Q430 200 378 96Z',M)
  oval(248,200,112,112,L);oval(248,200,96,96,D);oval(248,200,92,92,L,5)
  for(let j=0;j<20;j++)oval(248+104*Math.cos(j*Math.PI/10),200+104*Math.sin(j*Math.PI/10),4,4,D)
  rect(150,318,16,62,L);rect(330,318,16,62,L);rect(120,372,256,12,L)
  path('M60 40 L196 150 M436 40 L300 150',L,12)
 }else if(id==='tsuzumi'){
  path('M150 92 Q248 176 150 308 H346 Q248 176 346 92Z',M)
  oval(248,84,132,34,L);oval(248,84,96,22,D);oval(248,316,132,34,L);oval(248,316,96,22,D)
  path('M122 92 L200 308 M172 108 L248 302 M248 108 L172 302 M324 108 L248 302 M374 92 L296 308 M248 108 L324 302',L,5)
  rect(196,192,104,14,L)
 }else if(id==='japanese_perc'){
  oval(140,128,82,82,L);oval(140,128,66,66,M);oval(140,128,30,30,D,5)
  path('M296 58 L446 98 L440 122 L290 82Z M300 118 L450 158 L444 182 L294 142Z',L)
  path('M58 318 Q60 236 140 236 Q222 236 222 318 Q222 366 140 366 Q58 366 58 318Z',M);path('M70 322 H210',D,12);oval(110,280,9,9,D);oval(170,280,9,9,D)
  path('M286 262 H442 Q440 362 364 364 Q288 362 286 262Z',M);oval(364,262,78,18,L);oval(364,262,64,11,D)
 }else if(['flute','oboe','clarinet','taepyeongso'].includes(id)){
  const wide=id==='taepyeongso',flute=id==='flute'
  center(flute?1.05:id==='clarinet'?-.48:.54)
  const r=wide?31:17
  rect(248-r,59,2*r,270,M)
  if(flute)rect(231,1,34,383,M)
  else{
   const a=wide?89:id==='oboe'?34:57
   path('M231 64 L243 9 H255 L265 64Z',L)
   path('M230 289 Q220 342 '+(248-a)+' 369 H'+(248+a)+' Q274 341 266 289Z',M)
   oval(248,367,a,11,L);oval(248,368,a*.8,6,D)
  }
  for(let y=76;y<=288;y+=29){
   oval(248,y,11,11,L);oval(248,y,7,7,D)
   if(!wide)oval(270,y,7,7,L)
  }
  for(const y of [57,181,294])rect(245-r,y,2*r+8,6,L)
 }else if(id==='french_horn'){
  for(const r of [120,96,73,48])oval(212,227,r,r,L,12)
  path('M108 169 Q89 91 285 119 L346 25 L432 176 Q93 137 133 220',M)
  path('M155 151 V294 M192 151 V295 M232 151 V295 M275 141 H64 V121',L,10)
 }else if(id==='trumpet'||id==='trombone'){
  center(-.36)
  const slide=id==='trombone'
  path('M38 170 H310 Q355 170 355 213 Q355 251 310 251 H105 Q58 251 58 211 Q58 191 112 191 H340',L,14)
  path('M292 187 Q398 175 441 96 V284 Q408 219 292 205Z',M)
  oval(441,190,13,94,L);rect(29,146,12,49,L)
  if(slide)path('M128 245 V296 H374 Q411 296 411 257 H186 V242',M,10)
  else for(const x of [160,202,244]){rect(x,110,21,176,M);rect(x-6,99,33,10,L)}
 }else if(id==='bell'){
  oval(248,76,28,28,L,10)
  path('M91 290 Q154 254 156 166 C157 58 335 58 340 166 Q342 251 405 290Z',M)
  oval(248,291,161,31,L);oval(248,291,143,21,D);oval(248,309,29,33,L)
  path('M190 208 Q189 153 214 131',L,12)
 }else if(id==='xylophone'){
  center(-.23)
  for(let i=0;i<10;i++){
   const x=57+39*i
   rect(x,75+8*i,30,256-16*i,i%2?M:L)
   oval(x+15,92+i*8,5,6,D)
  }
  path('M187 373 L300 129 M296 360 L164 120',D,15)
  path('M187 373 L300 129 M296 360 L164 120',L,7)
  oval(300,129,21,21,M);oval(164,120,21,21,M)
 }else if(id==='janggu'){
  center(.24)
  path('M83 86 Q243 227 413 86 V314 Q246 175 83 314Z',M)
  for(const x of [81,415])oval(x,200,28,124,L,11)
  path('M81 91 L415 282 M415 91 L81 282 M81 200 H415',L,6)
  rect(226,163,38,70,L)
 }else if(id==='timpani'){
  oval(248,167,149,143,M);rect(82,6,330,137,D)
  oval(248,141,154,40,L);oval(248,141,138,28,D)
  path('M149 218 L128 348 M347 218 L368 348 M235 308 V369 M145 40 L244 137 M343 40 L266 137',L,10)
  oval(244,137,21,21,M);oval(266,137,21,21,M)
 }else if(id==='drum_kit'){
  for(const x of [82,414]){rect(x,110,7,216,L);oval(x,105,71,15,L)}
  for(const x of [113,208,303]){rect(x,139,82,79,M);oval(x+41,139,41,12,L)}
  oval(248,272,98,98,L);oval(248,272,86,86,D);oval(248,272,54,54,M,6)
 }else if(id==='voice'||id==='choir'){
  for(const x of id==='choir'?[109,387,248]:[248]){
   const y=x===248?164:128
   oval(x,y,74,88,M);oval(x,y+14,58,66,L)
   for(const a of [-26,26])oval(x+a,y,11,5,D)
   oval(x,y+40,15,23,D)
   path('M'+(x-92)+' '+(y+183)+' q10 -135 92 -77 q86 -58 92 77Z',M)
   if(id==='choir')path('M'+(x-68)+' '+(y+111)+' l68 21 l68 -21 v66 l-68 16 l-68 -16Z',L)
  }
 }else{
  if(id==='organ'){
   for(let i=-6;i<=6;i++){const y=28+Math.abs(i)*23;rect(235+i*28,y,21,230-y,M);rect(235+i*28,y,21,10,L)}
  }else if(id==='fm_ep'){
   rect(80,149,336,88,M);rect(103,170,125,38,D)
   for(let j=0;j<5;j++)oval(275+26*j,192,8,11,L)
   path('M99 299 L77 367 M390 299 L412 367',L,9)
  }else{
   const type=['lead_8bit','synth_brass','bass_synth','pad_strings'].indexOf(id)
   for(let j=0;j<(type===3?4:1);j++){
    g.beginPath()
    for(let x=0;x<366;x++){
     const y=[Math.sign(Math.sin(x/18)),(x%82)/41-1,Math.sin(x/45),Math.sin(x/27+j*.56)][type]
     g.lineTo(65+x,149+y*59)
    }
    g.strokeStyle=j?M:L;g.lineWidth=j?4:9;g.stroke()
   }
  }
  rect(63,231,370,81,M)
  for(let i=0;i<18;i++){
   rect(70+20*i,243,16,58,L)
   if(![2,6].includes(i%7))rect(82+20*i,240,13,39,D)
  }
 }
}

// Voice: singers and words of the popup. Low voices sing an octave down (their range).
const SINGERS=[
 {id:'clear_female',label:'Woman, clear'},{id:'warm_female',label:'Woman, warm'},
 {id:'clear_male',label:'Man, clear',low:true},{id:'warm_male',label:'Man, deep',low:true},
 {id:'kpop_girl_clear',label:'Girl group'},{id:'kpop_boy_tenor',label:'Boy group',low:true},
 {id:'choir_soprano',label:'Choir, high'},{id:'choir_bass',label:'Choir, low',low:true},
 {id:'choir_kids',label:"Children's choir"},{id:'elder_male',label:'Old man',low:true},
]
const WORDS=[
 {label:'반짝반짝 작은 별',syllables:[...'반짝반짝작은별'],key:'별'},
 {label:'La la la',syllables:Array(7).fill('la'),key:'la'},
 {label:'Ah',syllables:Array(7).fill('a'),key:'a'},
]
function voicePhrase(singer=SINGERS[0],words=WORDS[0]){
 return {style:'model',bpm:104,seed:7,humanize:0,reverb:.12,tracks:[{instrument:'voice',voice:singer.id,
  notes:[60,60,67,67,69,69,67].map((n,j)=>({pitch:n-(singer.low?12:0),start_beat:j,duration_beats:j===6?1.8:.95,velocity:.75,syllable:words.syllables[j]}))}]}
}
function phrase(id){
 if(id==='voice')return voicePhrase()
 const custom={
  drum_kit:[36,42,38,42,36,36,38,46],
  janggu:[35,38,36,38,35,36,38,35],
  timpani:[38,45,38,38,43,45,38,38],
  koto:[62,67,69,70,74,70,69,67], // open strings (hirajoshi)
  shamisen:[60,63,65,67,65,63,60,58],
  shakuhachi:[62,65,67,69,72,69,67,62],
  taiko:[36,40,36,37,48,49,38,24],
  tsuzumi:[53,48,51,50,53,51,51,48],
  japanese_perc:[36,37,38,36,43,43,41,48]
 }
 const octave=['contrabass','bass_synth','bass_guitar','geomungo'].includes(id)?-24:
  ['cello','trombone','french_horn'].includes(id)?-12:['bell','xylophone'].includes(id)?12:0
 const pitches=custom[id]||[60,64,67,72,71,67,62,60].map(n=>n+octave)
 return {style:'model',bpm:124,seed:7,humanize:0,reverb:.08,tracks:[{instrument:id,
  notes:pitches.map((pitch,j)=>({pitch,start_beat:j*.5,duration_beats:j===7?1:.46,velocity:j%2?.68:.8}))}]}
}
let audio,worker,source,current
const cache=new Map()
function setState(card,mode){
 const item=instruments[card.dataset.index]
 if(dialog.open)message(mode==='loading'?'Synthesizing…':mode?'Playing':'Ready')
 const trigger=card.querySelector('button.g-icon')||card
 trigger.setAttribute('aria-pressed',String(!!mode))
 card.classList.toggle('playing',!!mode)
 trigger.setAttribute('aria-label',(mode?'Stop ':'Preview ')+item.name)
 card.querySelector('.g-icon').textContent=mode==='loading'?'…':mode?'■':'▶'
 card.querySelector('.g-meta').textContent=mode==='loading'?'Synthesizing…':mode?'Playing · '+item.family:item.family+' · '+item.range
}
function stop(){
 if(current)setState(current.card,'')
 current=null
 worker?.terminate();worker=null
 if(source){source.onended=null;source.stop();source.disconnect();source=null}
}
window.addEventListener('demo-start',stop)
window.addEventListener('pagehide',stop)
async function preview(card,item,score=phrase(item.id),tune){
 const key=JSON.stringify([score,tune])
 const toggle=!dialog.open && current?.card===card
 stop()
 if(toggle)return
 window.dispatchEvent(new Event('gallery-start'))
 const request={card};current=request
 setState(card,'loading')
 function fail(){
  if(current!==request)return
  stop()
  card.querySelector('.g-meta').textContent='Preview failed · Retry'
  if(dialog.open)message('Preview failed · Retry')
 }
 function play(data){
  if(request!==current)return
  try{
   worker?.terminate();worker=null
   if(data.error)return fail()
   let buffer=cache.get(key)
   if(!buffer){
    buffer=audio.createBuffer(2,data.chs[0].length,data.sampleRate)
    data.chs.forEach((ch,j)=>buffer.copyToChannel(ch,j))
    if(cache.size>=6)cache.delete(cache.keys().next().value)
    cache.set(key,buffer)
   }
   source=audio.createBufferSource()
   source.buffer=buffer;source.connect(audio.destination)
   source.onended=()=>{if(current===request)stop()}
   source.start();setState(card,'playing')
  }catch{fail()}
 }
 try{
  audio??=new AudioContext()
  await audio.resume()
  if(request!==current)return
  if(cache.has(key))return play({})
  const url=URL.createObjectURL(new Blob([document.querySelector('#worker-src').textContent],{type:'text/javascript'}))
  try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  worker.onerror=fail
  worker.onmessage=e=>play(e.data)
  worker.postMessage({id:item.id,score,tune,style:'model'})
 }catch{fail()}
}
const filters=root.querySelector('.g-filters')
for(const family of ['All',...Object.keys(tones)]){
 const button=document.createElement('button')
 button.textContent=family==='All'?'All '+instruments.length:family
 button.setAttribute('aria-pressed',String(family==='All'))
 button.onclick=()=>{
  for(const b of filters.children)b.setAttribute('aria-pressed',String(b===button))
  for(const card of grid.children){
   card.hidden=family!=='All'&&instruments[card.dataset.index].family!==family
   if(card.hidden&&current?.card===card)stop()
  }
 }
 filters.append(button)
}
const ALL_ADDONS = window.GALLERY_ADDONS || {}
const FAMILY_ARTS = {
 Strings: ['staccato','legato','accent','tremolo','pizzicato','sul_ponticello','harmonics','col_legno'],
 Plucked: ['staccato','legato','accent','tremolo','harmonics'],
 Keys: ['staccato','legato','accent','marcato','trill'],
 Winds: ['staccato','legato','accent','marcato','trill','flutter'],
 Brass: ['staccato','legato','accent','marcato','trill','flutter'],
 Percussion: ['staccato','accent','marcato','tremolo'],
 Synths: ['staccato','legato','accent','marcato','tremolo'],
 Voices: ['staccato','legato','accent'],
}
const CUSTOM_ARTS = {
 violin: ['pizzicato','tremolo','trill','sul_ponticello','harmonics','col_legno'],
 cello: ['pizzicato','tremolo','trill','sul_ponticello','harmonics','col_legno'],
 contrabass: ['pizzicato','tremolo','sul_ponticello','harmonics','col_legno'],
 string_section: ['pizzicato','tremolo','sul_ponticello','harmonics'],
 pizzicato: ['staccato','accent','marcato'],
 harp: ['staccato','accent','tremolo','harmonics'],
 piano: ['staccato','legato','accent','marcato','trill'],
 drum_kit: ['accent','marcato','tremolo'],
 janggu: ['accent','marcato','tremolo'],
 taiko: ['accent','marcato','staccato','tremolo'],
 tsuzumi: ['accent','staccato','tremolo'],
 japanese_perc: ['accent','choke','tremolo'],
 timpani: ['accent','marcato','tremolo'],
 xylophone: ['staccato','accent','tremolo'],
 bell: ['staccato','accent'],
 choir: ['staccato','legato','accent','marcato'],
}
// Plain names for the add-ons; the id an agent writes is the button's tooltip. geomungo.sweep needs a chord, so the
// popup's single notes cannot show it; flutter is already a technique.
const ADDON_LABELS = {
 'mute.string': 'Muted string', 'mute.straight': 'Straight mute', 'mute.harmon': 'Harmon mute', 'mute.cup': 'Cup mute',
 'mute.horn': 'Hand-stopped', 'brass.bite': 'Sharp attack', 'bowed.jitter': 'Rough bow',
 'guitar.palm_mute': 'Palm mute', 'guitar.pick': 'Hard pick', 'guitar.drive': 'Overdrive', 'guitar.pickup': 'Bridge pickup',
 'guitar.buzz': 'Fret buzz', 'bass.slap': 'Slap', 'bass.pop': 'Finger pop', 'synth.filter': 'Filter sweep',
 'synth.unison': 'Thick unison', 'synth.fm': 'FM tone', 'hat.open': 'Open hi-hat', 'snare.off': 'Snare wires off',
 'snare.buzz': 'Buzz stroke', 'drum.flam': 'Flam', 'drum.drag': 'Drag', 'kick.mute': 'Muted kick',
 'korean.nonghyeon': 'Deep nonghyeon', 'gayageum.press': 'Pressed nonghyeon',
 'koto.sukui': 'Up-scoop (sukui)', 'koto.hikiiro': 'Pitch dip (hiki-iro)', 'koto.tsukiiro': 'Pitch jump (tsuki-iro)',
 'shamisen.sawari': 'Buzz (sawari)', 'shamisen.root': 'Tune to the key', 'shamisen.sukui': 'Up-stroke (sukui)', 'shamisen.tataki': 'Tsugaru stroke',
 'shamisen.hajiki': 'Left-hand pluck (hajiki)', 'shamisen.uchi': 'Left-hand hammer (uchi)', 'shamisen.suri': 'Slide in (suri)', 'shamisen.keshi': 'Stopped (keshi)', 'shamisen.yuri': 'Vibrato (yuri)',
 'shaku.yuri': 'Head vibrato (yuri)', 'shaku.meri': 'Chin down (meri)', 'shaku.kari': 'Chin up (kari)', 'shaku.nayashi': 'Rise in (nayashi)', 'shaku.muraiki': 'Explosive breath (muraiki)',
 'shaku.komibuki': 'Breath pulses (komibuki)', 'shaku.korokoro': 'Rolling fingers (korokoro)', 'shaku.atari': 'Finger start (atari)',
 'taiko.oroshi': 'Accelerating roll (oroshi)', 'tsuzumi.squeeze': 'Deep pitch fall', 'tsuzumi.rise': 'Playful rise',
 'geomungo.stroke': 'Up-pluck (tteul)', 'geomungo.jachul': 'Left-hand pluck (jachul)',
 'airjet.chiff': 'Pipe chiff',
}
const HIDDEN_ADDONS = ['geomungo.sweep', 'flutter']
// the engine takes only one of each group
const EXCLUSIVE_ADDONS = [
 ['mute.straight', 'mute.harmon', 'mute.cup', 'mute.horn'], ['bass.slap', 'bass.pop'], ['drum.flam', 'drum.drag'],
 ['geomungo.stroke', 'geomungo.jachul'], ['koto.hikiiro', 'koto.tsukiiro'], ['tsuzumi.squeeze', 'tsuzumi.rise'],
 ['shamisen.sukui', 'shamisen.tataki'], ['shamisen.hajiki', 'shamisen.uchi'], ['shaku.meri', 'shaku.kari'], ['shaku.muraiki', 'shaku.komibuki'],
]
const DRUM_KEYS = [
 { label: 'Kick', pitch: 36 }, { label: 'Snare', pitch: 38 }, { label: 'Clap', pitch: 39 },
 { label: 'Rim', pitch: 37 }, { label: 'Hat C', pitch: 42 }, { label: 'Hat O', pitch: 46 },
 { label: 'Tom', pitch: 45 }, { label: 'Crash', pitch: 49 },
]
const JANGGU_KEYS = [
 { label: 'Deong', pitch: 35 }, { label: 'Kung', pitch: 36 }, { label: 'Hand', pitch: 37 },
 { label: 'Deok', pitch: 38 }, { label: 'Gideok', pitch: 39 }, { label: 'Rim deok', pitch: 40 },
]
// instruments whose notes are strokes: one pad per stroke
const STROKE_KEYS = {
 drum_kit: DRUM_KEYS, janggu: JANGGU_KEYS,
 taiko: [
  { label: 'Odaiko don', pitch: 24 }, { label: 'Odaiko ka', pitch: 28 }, { label: 'Nagado don', pitch: 36 }, { label: 'Nagado rim', pitch: 39 },
  { label: 'Nagado ka', pitch: 40 }, { label: 'Shime ten', pitch: 48 }, { label: 'Shime rim', pitch: 51 }, { label: 'Shime ka', pitch: 52 },
 ],
 tsuzumi: [
  { label: 'Pon', pitch: 48 }, { label: 'Pu', pitch: 49 }, { label: 'Ta', pitch: 50 }, { label: 'Chi', pitch: 51 }, { label: 'Chon', pitch: 53 }, { label: 'Tsu', pitch: 54 },
 ],
 japanese_perc: [
  { label: 'Atarigane', pitch: 36 }, { label: 'Chi', pitch: 37 }, { label: 'Hyoshigi L', pitch: 40 }, { label: 'Hyoshigi S', pitch: 42 },
  { label: 'Mokugyo L', pitch: 43 }, { label: 'Mokugyo S', pitch: 47 }, { label: 'Rin L', pitch: 48 }, { label: 'Rin S', pitch: 50 },
 ],
}
function keysFor(item, lowVoice) {
 if (STROKE_KEYS[item.id]) return STROKE_KEYS[item.id]
 const low = ['contrabass','bass_synth','bass_guitar','geomungo','cello','trombone','french_horn','timpani'].includes(item.id)
 const high = ['bell','xylophone'].includes(item.id)
 const oct = lowVoice ? 3 : low ? 2 : high ? 5 : 4
 return ['C','D','E','F','G','A','B'].map(n => ({ label: n + oct, pitch: n + oct })).concat([{ label: 'C' + (oct + 1), pitch: 'C' + (oct + 1) }])
}
const fmtLabel = s => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
const dialog = document.createElement('dialog')
dialog.setAttribute('aria-labelledby', 'g-title')
root.append(dialog)
const find = s => dialog.querySelector(s)
function message(text) { find('[role=status]').textContent = text }
const ids = instruments.map(it => it.id)
dialog.onclose = stop
dialog.onclick = e => {
 const r = dialog.getBoundingClientRect()
 if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close()
}
function inspect(id) {
 stop()
 const i = instruments.findIndex(item => item.id === id)
 const item = instruments[i], card = grid.children[i]
 const arts = CUSTOM_ARTS[id] || FAMILY_ARTS[item.family] || ['staccato','accent']
 const isVoice = id === 'voice'
 const instAddons = isVoice ? [] : (ALL_ADDONS[id] || []).filter(a => !HIDDEN_ADDONS.includes(a))
 let singer = SINGERS[0], words = WORDS[0]
 let art = 'normal'
 const activeAddons = {}
 dialog.style.setProperty('--tone', item.tone)
 dialog.innerHTML = `
 <header><button type="button" aria-label="Previous instrument">←</button>
 <small>${String(i + 1).padStart(2, '0')} / ${String(ids.length).padStart(2, '0')}</small>
 <button type="button" aria-label="Next instrument">→</button>
 <button type="button" aria-label="Close">×</button></header>
 <div class="g-main"><div class="g-art"><canvas width="992" height="800" aria-hidden="true"></canvas></div>
 <div class="g-controls"><h2 id="g-title">${item.name}</h2><small class="g-sub">${item.family} · ${item.range}</small>
 <div class="g-panel">
  ${isVoice ? `<span class="g-panel-label">Singer</span><div class="g-row g-singers"></div>
  <span class="g-panel-label">Words</span><div class="g-row g-words"></div>` : ''}
  <span class="g-panel-label">Techniques</span>
  <div class="g-row g-arts"></div>
  ${instAddons.length ? '<span class="g-panel-label">Special effects</span><div class="g-row g-addons"></div>' : ''}
  ${isVoice ? '<p class="g-more"><a href="./instruments.html">All 24 singers and your own words ↗</a></p>' : ''}
 </div>
 <div class="g-actions"><button type="button" class="g-play">▶ Play phrase</button><button type="button" class="g-stop">■ Stop</button></div>
 <div role="status">Ready</div></div></div>
 <div class="g-keys${STROKE_KEYS[id] ? ' is-pads' : ''}"></div>`
 paint(find('canvas'), i)
 for (const [j, b] of dialog.querySelectorAll('header button').entries()) {
  b.onclick = () => j === 2 ? dialog.close() : inspect(ids[(i + (j ? 1 : ids.length - 1)) % ids.length])
 }
 function score(note) {
  const s = isVoice ? voicePhrase(singer, words) : phrase(id), track = s.tracks[0]
  if (note != null) track.notes = [{ pitch: note, start_beat: 0, duration_beats: isVoice ? 1.6 : .8, velocity: .8, ...(isVoice && { syllable: words.key }) }]
  if (art !== 'normal') track.notes.forEach(n => n.articulation = art)
  const chosen = {}
  for (const [k, v] of Object.entries(activeAddons)) if (v > 0) chosen[k] = v
  if (Object.keys(chosen).length) track.addons = chosen
  return s
 }
 const listen = note => preview(card, item, score(note))
 find('.g-play').onclick = () => listen()
 find('.g-stop').onclick = stop

 // one-of-many buttons
 function choices(box, list, pick) {
  for (const [j, it] of list.entries()) {
   const b = document.createElement('button')
   b.type = 'button'
   b.textContent = it.label
   b.setAttribute('aria-pressed', String(j === 0))
   b.onclick = () => {
    pick(it)
    for (const other of box.children) other.setAttribute('aria-pressed', String(other === b))
    listen()
   }
   box.append(b)
  }
 }
 if (isVoice) {
  choices(find('.g-singers'), SINGERS, it => { singer = it; drawKeys() })
  choices(find('.g-words'), WORDS, it => { words = it })
 }

 const artsBox = find('.g-arts')
 for (const a of ['normal', ...arts]) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = fmtLabel(a)
  b.setAttribute('aria-pressed', String(a === art))
  b.onclick = () => {
   art = a
   for (const choice of artsBox.querySelectorAll('button')) choice.setAttribute('aria-pressed', String(choice === b))
   listen()
  }
  artsBox.append(b)
 }

 if (instAddons.length) {
  const addonBox = find('.g-addons')
  for (const aid of instAddons) {
   const b = document.createElement('button')
   b.type = 'button'
   b.textContent = ADDON_LABELS[aid] || fmtLabel(aid.split('.').pop())
   b.title = aid
   b.dataset.addon = aid
   b.setAttribute('aria-pressed', 'false')
   b.onclick = () => {
    const next = !activeAddons[aid]
    if (next) {
     for (const group of EXCLUSIVE_ADDONS) if (group.includes(aid)) for (const other of group) activeAddons[other] = 0
    }
    activeAddons[aid] = next ? 1 : 0
    for (const btn of addonBox.querySelectorAll('button')) {
     btn.setAttribute('aria-pressed', String(!!activeAddons[btn.dataset.addon]))
    }
    listen()
   }
   addonBox.append(b)
  }
 }

 const keysBox = find('.g-keys')
 function drawKeys() {
  keysBox.replaceChildren()
  for (const k of keysFor(item, isVoice && singer.low)) {
   const b = document.createElement('button')
   b.type = 'button'
   b.textContent = k.label
   b.onclick = () => listen(k.pitch)
   keysBox.append(b)
  }
 }
 drawKeys()

 if (!dialog.open) dialog.showModal()
 find('[aria-label=Close]').focus()
 dialog.scrollTop = 0
}
instruments.forEach((item, i) => {
 const card = document.createElement('article')
 card.className = 'g-card'; card.dataset.index = i
 card.style.setProperty('--tone', item.tone)
 card.innerHTML = `<span class="g-art"><small>${String(i + 1).padStart(2, '0')}</small><canvas width="992" height="800" aria-hidden="true"></canvas></span>
 <span class="g-info"><strong>${item.name} ↗</strong><span class="g-meta"></span>
 <button type="button" class="g-icon"></button></span>`
 grid.append(card); paint(card.querySelector('canvas'), i)
 const open = document.createElement('button')
 open.type = 'button'
 open.className = 'g-inspect'
 open.setAttribute('aria-haspopup', 'dialog')
 open.setAttribute('aria-label', item.name + ' details')
 open.onclick = () => inspect(item.id)
 card.prepend(open)
 card.querySelector('.g-icon').onclick = () => preview(card, item)
 setState(card, '')
})
})()
