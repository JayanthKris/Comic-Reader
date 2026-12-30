'use strict';
/* ───────── GENRE PRESETS (look + music) ───────── */
const SCALES={min:[0,2,3,5,7,8,10],maj:[0,2,4,5,7,9,11],dor:[0,2,3,5,7,9,10],phr:[0,1,3,5,7,8,10],lyd:[0,2,4,6,7,9,11]};
const PRESETS={
 horror:{label:'Horror',accent:'#ff4d5a',root:40,scale:'phr',prog:[0,1,0,4],bpm:52,pad:.9,cut:420,arp:.18,div:1,pulse:'heart',wind:.6,cls:'g-horror'},
 mystery:{label:'Mystery / Noir',accent:'#8ecae6',root:43,scale:'dor',prog:[0,3,0,4],bpm:66,pad:.7,cut:800,arp:.25,div:2,pulse:null,wind:.2,cls:'g-noir'},
 thriller:{label:'Thriller',accent:'#ff9f1c',root:42,scale:'min',prog:[0,5,0,4],bpm:96,pad:.7,cut:900,arp:.35,div:4,pulse:'heart',wind:.15,cls:'g-noir'},
 action:{label:'Action',accent:'#ff6b35',root:45,scale:'min',prog:[0,5,3,4],bpm:130,pad:.5,cut:1800,arp:.5,div:4,pulse:'kick',wind:0,cls:'g-action'},
 superhero:{label:'Superhero',accent:'#ffd60a',root:48,scale:'maj',prog:[0,4,5,3],bpm:112,pad:.6,cut:2400,arp:.4,div:2,pulse:'kick',wind:0,cls:'g-action'},
 scifi:{label:'Sci‑Fi',accent:'#4cc9f0',root:41,scale:'dor',prog:[0,2,4,2],bpm:90,pad:.7,cut:1500,arp:.45,div:4,wave:'square',pulse:null,wind:.15,cls:'g-scifi'},
 fantasy:{label:'Fantasy',accent:'#c77dff',root:50,scale:'lyd',prog:[0,3,4,0],bpm:76,pad:.7,cut:2600,arp:.45,div:2,wave:'triangle',pulse:null,wind:.1,cls:'g-fantasy'},
 romance:{label:'Romance',accent:'#ff8fab',root:48,scale:'maj',prog:[0,5,3,4],bpm:64,pad:.8,cut:1800,arp:.3,div:2,wave:'triangle',pulse:null,wind:0,cls:'g-romance'},
 comedy:{label:'Comedy',accent:'#ffd166',root:52,scale:'maj',prog:[0,3,4,0],bpm:120,pad:.35,cut:3000,arp:.6,div:2,wave:'square',pulse:null,wind:0,cls:'g-comedy'},
 drama:{label:'Drama',accent:'#e9c46a',root:45,scale:'min',prog:[0,5,2,4],bpm:62,pad:.8,cut:1100,arp:.2,div:2,pulse:null,wind:.1,cls:'g-drama'},
 slice:{label:'Slice of Life',accent:'#95d5b2',root:50,scale:'maj',prog:[0,4,5,3],bpm:84,pad:.5,cut:2200,arp:.3,div:2,wave:'triangle',pulse:null,wind:0,cls:'g-drama'},
 western:{label:'Western',accent:'#dda15e',root:43,scale:'dor',prog:[0,0,3,4],bpm:78,pad:.5,cut:1200,arp:.4,div:2,pulse:null,wind:.35,cls:'g-noir'},
 adventure:{label:'Adventure',accent:'#52b788',root:47,scale:'maj',prog:[0,3,4,5],bpm:100,pad:.6,cut:2200,arp:.4,div:2,pulse:'kick',wind:.05,cls:'g-action'}};
function guessPreset(t){t=(t||'').toLowerCase();const m=[['horror',/horror|scary|ghost|haunt|creep/],['mystery',/myster|noir|detective|crime/],['thriller',/thrill|suspense|spy/],['superhero',/super|hero/],['action',/action|fight|martial|shonen|battle/],['scifi',/sci|space|robot|cyber|future/],['fantasy',/fantas|magic|myth|dragon|isekai/],['romance',/romanc|love/],['comedy',/comed|humou?r|funny|parody/],['western',/western|cowboy/],['slice',/slice|everyday|school/],['adventure',/advent|quest|explor/],['drama',/drama/]];
 for(const [k,r] of m)if(r.test(t))return k;return 'drama'}

/* ───────── AUDIO: score + sound effects (Web Audio, no files) ───────── */
const A={ctx:null};
const mtof=m=>440*2**((m-69)/12);
function ac(){
  if(!A.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;const c=A.ctx=new C();
    A.comp=c.createDynamicsCompressor();A.master=c.createGain();A.master.gain.value=.9;A.master.connect(A.comp);A.comp.connect(c.destination);
    A.mus=c.createGain();A.mus.gain.value=0;A.fx=c.createGain();A.fx.gain.value=.9;
    const len=c.sampleRate*2.4,ir=c.createBuffer(2,len,c.sampleRate);
    for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
    A.rev=c.createConvolver();A.rev.buffer=ir;A.wet=c.createGain();A.wet.gain.value=.35;A.rev.connect(A.wet);A.wet.connect(A.master);
    A.mus.connect(A.master);A.mus.connect(A.rev);A.fx.connect(A.master);A.fx.connect(A.rev);
    const nl=c.sampleRate*2,nb=c.createBuffer(1,nl,c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nl;i++)nd[i]=Math.random()*2-1;A.noise=nb}
  if(A.ctx.state==='suspended')A.ctx.resume();return A.ctx}
function tone(t,o){const c=A.ctx,x=c.createOscillator(),g=c.createGain();x.type=o.type||'sine';x.frequency.setValueAtTime(o.f0,t);
  if(o.f1)x.frequency.exponentialRampToValueAtTime(Math.max(1,o.f1),t+o.dur);
  const a=o.att||.005;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.g==null?.5:o.g,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+o.dur);
  x.connect(g);g.connect(o.bus||A.fx);x.start(t);x.stop(t+o.dur+.05)}
function nburst(t,o){const c=A.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=A.noise;s.loop=true;
  f.type=o.type||'lowpass';f.frequency.setValueAtTime(o.f||1000,t);if(o.f1)f.frequency.exponentialRampToValueAtTime(Math.max(20,o.f1),t+o.dur);f.Q.value=o.q||.8;
  const a=o.att||.004;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.g==null?.6:o.g,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+o.dur);
  s.connect(f);f.connect(g);g.connect(o.bus||A.fx);s.start(t,Math.random());s.stop(t+o.dur+.05)}
const thump=(t,g=.7)=>tone(t,{f0:130,f1:40,dur:.22,g});
const SFX={
 hit:t=>{nburst(t,{dur:.18,f:1400,g:.9});tone(t,{f0:170,f1:40,dur:.24,g:1})},
 boom:t=>{nburst(t,{dur:2,f:1400,f1:70,g:1});tone(t,{f0:90,f1:26,dur:1.6,g:1});flash()},
 gun:t=>{nburst(t,{dur:.3,type:'highpass',f:2500,f1:400,g:1});tone(t,{f0:220,f1:50,dur:.2,g:.8})},
 slam:t=>{tone(t,{f0:120,f1:45,dur:.35,g:1});nburst(t,{dur:.15,f:500,g:.6})},
 crash:t=>{nburst(t,{dur:1.1,type:'highpass',f:3500,f1:1500,g:.8});for(let i=1;i<7;i++)nburst(t+i*.07,{dur:.08,type:'highpass',f:5000,g:.4})},
 whoosh:t=>nburst(t,{dur:.7,type:'bandpass',f:300,f1:3200,q:1.4,g:.7,att:.25}),
 zap:t=>{tone(t,{type:'sawtooth',f0:2400,f1:110,dur:.4,g:.35});nburst(t,{dur:.3,type:'highpass',f:4000,g:.3})},
 magic:t=>{for(let i=0;i<7;i++)tone(t+i*.07,{f0:700*1.2599**i,dur:.6,g:.16})},
 thunder:t=>{nburst(t,{dur:3.4,f:500,f1:50,g:1,att:.06});tone(t+.1,{f0:60,f1:30,dur:2.6,g:.7});flash()},
 sting:t=>{tone(t,{type:'sawtooth',f0:466,dur:1.5,g:.2,att:.5});tone(t,{type:'sawtooth',f0:493,dur:1.5,g:.2,att:.5});tone(t+.05,{type:'sawtooth',f0:233,dur:1.6,g:.2,att:.4})},
 bell:t=>{tone(t,{f0:880,dur:2,g:.3});tone(t,{f0:1320,dur:1.6,g:.18});tone(t,{f0:2210,dur:1,g:.08})},
 ring:t=>{for(let i=0;i<3;i++)tone(t+i*.28,{type:'square',f0:1000,dur:.14,g:.14})},
 heart:t=>{thump(t,.9);thump(t+.3,.6)},
 knock:t=>{for(let i=0;i<3;i++)tone(t+i*.2,{f0:210,f1:110,dur:.09,g:.9})},
 steps:t=>{for(let i=0;i<4;i++)nburst(t+i*.38,{dur:.09,f:320,g:.6})},
 splash:t=>nburst(t,{dur:.6,type:'bandpass',f:1500,f1:700,g:.6}),
 pop:t=>tone(t,{f0:500,f1:900,dur:.12,g:.4})};
const SFXMAP=[['thunder',/thunder|rumble|lightning/],['boom',/boom|explo|blast|kaboom|detonat/],['gun',/gun|shot|bang|blam|pew|bullet/],['crash',/crash|shatter|smash|glass|clang|break/],
 ['hit',/pow|punch|hit|thud|wham|bam|slap|whack|kick|smack|bonk|thwack|impact/],['slam',/slam|door|thump/],['knock',/knock|tap/],['whoosh',/whoosh|swoosh|swish|zoom|fwip|wind|fly/],
 ['zap',/zap|laser|beam|zzz|electr|spark|buzz/],['magic',/magic|sparkle|glow|spell|shimmer|ding/],['bell',/bell|chime|clock|gong/],['ring',/ring|phone|alarm|beep/],
 ['heart',/heart/],['steps',/step|foot|walk|run/],['splash',/splash|water|drip/],['sting',/scream|gasp|creak|eerie|ghost|growl|roar|sting/]];
function playSfx(list){if(!list||!list.length||!ac())return;let d=0;
  for(const w of list){const s=String(w).toLowerCase();const k=SFX[s]?s:(SFXMAP.find(([,r])=>r.test(s))||['pop'])[0];SFX[k](A.ctx.currentTime+.05+d);d+=.45;
    if(/^(hit|boom|gun|slam|crash|thunder)$/.test(k)){const st=$('#stage');st.classList.remove('shake');void st.offsetWidth;st.classList.add('shake')}}}
function flash(){const f=$('#flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go')}
const M={timer:null,next:0,bar:0,wind:null};
function musicStart(){const c=ac();if(!c||M.timer)return;M.next=c.currentTime+.15;M.bar=0;
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=A.noise;s.loop=true;f.type='bandpass';f.frequency.value=420;f.Q.value=.7;g.gain.value=0;s.connect(f);f.connect(g);g.connect(A.mus);s.start();M.wind={s,g};
  M.timer=setInterval(musicTick,120);setMusicLevel();applyWind()}
function musicStop(){if(!M.timer)return;clearInterval(M.timer);M.timer=null;if(A.ctx){A.mus.gain.setTargetAtTime(0,A.ctx.currentTime,.4);const w=M.wind;setTimeout(()=>{try{w.s.stop()}catch(e){}},1600)}M.wind=null}
function setMusicLevel(){if(A.ctx)A.mus.gain.setTargetAtTime(S.musicVol*(S.duck?.4:1)*.9,A.ctx.currentTime,.25)}
function applyWind(){if(M.wind&&A.ctx)M.wind.g.gain.setTargetAtTime((PRESETS[S.preset].wind||0)*.1,A.ctx.currentTime,1.2)}
function musicTick(){const c=A.ctx,P=PRESETS[S.preset]||PRESETS.drama,bl=240/P.bpm;while(M.next<c.currentTime+.7){playBar(M.next,P,bl);M.next+=bl;M.bar++}}
function playBar(t,P,bl){const c=A.ctx,sc=SCALES[P.scale],d=P.prog[M.bar%P.prog.length],deg=[d,d+2,d+4].map(n=>sc[n%7]+12*Math.floor(n/7)),I=S.int;
  const out=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=P.cut*(.6+.9*I);out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(.09*P.pad,t+bl*.4);out.gain.linearRampToValueAtTime(.0001,t+bl+.9);
  out.connect(lp);lp.connect(A.mus);
  for(const n of deg)for(const dt of[-7,7]){const x=c.createOscillator();x.type=P.wave||'sawtooth';x.frequency.value=mtof(P.root+12+n);x.detune.value=dt;x.connect(out);x.start(t);x.stop(t+bl+1)}
  const b=c.createOscillator(),bg=c.createGain();b.type='sine';b.frequency.value=mtof(P.root+deg[0]);bg.gain.setValueAtTime(0,t);bg.gain.linearRampToValueAtTime(.32,t+.05);bg.gain.exponentialRampToValueAtTime(.001,t+bl);b.connect(bg);bg.connect(A.mus);b.start(t);b.stop(t+bl+.1);
  if(P.arp&&I>.3){const n=4*P.div;for(let s=0;s<n;s++){const f=mtof(P.root+24+deg[(s*(s%3===2?2:1))%3]+(s%4===3?12:0));tone(t+s*bl/n,{type:P.wave==='square'?'square':'triangle',f0:f,dur:.28,g:P.arp*.12*I,bus:A.mus})}}
  if(P.pulse==='heart'){const gg=.35+.5*I;thump2(t,gg);thump2(t+.3,gg*.7);thump2(t+bl/2,gg);thump2(t+bl/2+.3,gg*.7)}
  else if(P.pulse==='kick'){for(let i=0;i<4;i++)thump2(t+i*bl/4,.25+.35*I)}}
function thump2(t,g){tone(t,{f0:120,f1:42,dur:.2,g:g*.7,bus:A.mus})}
function setPreset(k){if(!PRESETS[k]||k===S.preset)return;S.preset=k;applyWind();applyLook()}
