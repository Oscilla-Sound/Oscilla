import assert from 'node:assert/strict'
import {parseScore,scoreToMidi} from '../dist/engine/index.js'
import {renderScore} from '../dist/engine/renderer.js'
import {pianoTimeline} from '../dist/engine/pedals.js'
const lane=(value=1,beat=0,off=1.5)=>[{beat,value},{beat:off,value:0}]
const score=(pedals,pitch=60,start_beat=0,duration_beats=.4)=>parseScore({
  style:'model',bpm:60,humanize:0,normalize:false,reverb:0,seed:1,length_beats:2.5,pedals,
  tracks:[{instrument:'piano',notes:[{pitch,start_beat,duration_beats}]}]})
const wav=(...args)=>renderScore(score(...args)).channels[0]
const rms=(a,t)=>Math.sqrt(a.slice(Math.floor(t*44100),Math.floor(t*44100)+4410).reduce((s,x)=>s+x*x,0)/4410)
const dry=wav(),wet=wav({sustain:lane()}),half=wav({sustain:lane(.5)})
const energy=[dry,half,wet].map(a=>rms(a,.58))
console.log('release RMS (dry, half, full)',energy)
assert(energy[0]<energy[1]&&energy[1]<energy[2])
assert(rms(wet,1.4)>100*rms(wet,1.9))
assert.deepEqual(wav({sustain:lane(0)}),dry)
for(const p of [28,42,46,70,86,88])assert.deepEqual(wav({sustain:lane(0)},p),wav({},p),`an unused pedal changes key ${p}`)
assert.deepEqual(wav({sustain:lane()},91),wav({},91))
assert.deepEqual(wav({sustain:lane()},60,0,2),wav({},60,0,2))
assert(rms(wav({soft:lane()}),.1)<rms(dry,.1))
const latch={sostenuto:lane(1,.2)}
assert.deepEqual(wav(latch),wet)
assert.deepEqual(wav(latch,60,.3),wav({},60,.3))
const both={...latch,sustain:lane(1,1,2)}
assert(rms(wav(both),1.7)>100*rms(wet,1.7))
const s=score({...both,soft:lane(.8)})
s.tracks.push({...s.tracks[0],notes:[{...s.tracks[0].notes[0],pitch:48}]})
const midi=Buffer.from(scoreToMidi(s).bytes)
// The two hands share one MIDI channel.
const ch=0
for(const cc of [64,66,67]){
 assert(midi.includes(Buffer.from([176+ch,cc,cc===67?102:127])))
 const off=Buffer.from([176+ch,cc,0])
 assert(midi.includes(off) && midi.indexOf(off)===midi.lastIndexOf(off))
}
assert.throws(()=>score({sustain:lane(1.1)}))
const at=pianoTimeline(s,b=>b*100,250,100)
assert.deepEqual(at(0,40).lifts,[{at:40,depth:1},{at:150,depth:1},{at:200,depth:0}])
console.log('Piano pedals OK')
