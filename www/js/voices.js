'use strict';
/* ───────── VOICES: one personality per character, cast by role ───────── */
const EM={neutral:[1,1,1],happy:[1.15,1.08,1],excited:[1.25,1.2,1],laughing:[1.2,1.15,1],angry:[.88,1.12,1],furious:[.78,1.2,1],shout:[1.05,1.1,1],sad:[.85,.82,.8],crying:[.95,.78,.75],
 fearful:[1.22,1.2,.85],terrified:[1.35,1.3,.9],nervous:[1.12,1.18,.8],surprised:[1.3,1.1,1],sarcastic:[.92,.9,.95],tender:[1.05,.85,.7],cold:[.8,.92,.85],whisper:[.95,.85,.32],
 determined:[.92,1,1],smug:[.9,.9,.95],tired:[.82,.75,.7],pained:[.9,.8,.8],confused:[1.1,.92,.9],menacing:[.7,.8,.9]};
let VOICES=[];
let NTTS=null;if(NATIVE){try{NTTS=Capacitor.registerPlugin('TextToSpeech')}catch(e){NTTS=null}}
async function loadNativeVoices(){if(!NTTS)return;try{const r=await NTTS.getSupportedVoices();VOICES=(r.voices||[]).map((x,i)=>({name:x.name||('Voice '+(i+1)),lang:String(x.lang||'en-US').replace('_','-'),voiceURI:x.voiceURI||('n'+i),_i:i,localService:x.localService}));if(typeof renderCast==='function')renderCast()}catch(e){console.warn('native voices',e)}}
if(NATIVE)loadNativeVoices();
function stopSpeech(){if(NTTS){try{NTTS.stop()}catch(e){}}else if('speechSynthesis' in window){try{speechSynthesis.cancel()}catch(e){}}}
function loadVoices(){if(NTTS)return;if('speechSynthesis' in window)VOICES=speechSynthesis.getVoices()||[]}
if('speechSynthesis' in window){loadVoices();try{speechSynthesis.addEventListener('voiceschanged',()=>{loadVoices();if(typeof renderCast==='function')renderCast()})}catch(e){}}
const hasVoice=lang=>{if(!VOICES.length)loadVoices();const lp=String(lang||'').slice(0,2).toLowerCase();return !VOICES.length||VOICES.some(v=>v.lang.toLowerCase().startsWith(lp))};
const FEM=/female|zira|samantha|aria|jenny|susan|hazel|karen|moira|tessa|fiona|victoria|allison|ava|serena|kalpana|lekha|neerja|swara|priya|heera|sonia|libby|natasha|emma|joanna|salli|kimberly|ivy|amy|zuzana|veena|nanami|kyoko|sun-?hi|yuna|xiaoxiao|ting-?ting|mei-?jia|paulina|monica|amelie|alice|elsa|katja|anna|milena|samira|zeina|damayanti|ayu|sinji|premwadee|hoaimy/i;
const MAL=/(?<!fe)male|david|mark|daniel|alex|guy|george|fred|ryan|james|rishi|hemant|madhur|ravi|prabhat|thomas|arthur|oliver|matthew|joey|justin|brian|eric|liam|christopher|keita|ichiro|injoon|yunjae|yunyang|kangkang|jorge|diego|henri|claude|conrad|killian|maxim|ivan|tarik|hamed|andika|ahmet|niwat|namminh/i;
const vClass=v=>{const t=v.name+' '+(v.voiceURI||'');return FEM.test(t)?'F':MAL.test(t)?'M':'?'};

const KNOWN=[
 [/thor|odinson/i,{g:'male',role:'hero',style:'deep booming regal'}],[/iron ?man|tony stark|^stark$/i,{g:'male',role:'hero',style:'quick snarky'}],
 [/captain america|steve rogers|^cap$/i,{g:'male',role:'hero',style:'calm firm'}],[/hulk/i,{g:'creature',role:'antihero',style:'very deep slow'}],[/banner/i,{g:'male',role:'hero',style:'soft quick'}],
 [/black widow|natasha|romanoff/i,{g:'female',role:'hero',style:'cool low'}],[/hawkeye|clint barton/i,{g:'male',role:'hero',style:'dry'}],[/black panther|t.?challa/i,{g:'male',role:'hero',style:'deep regal calm'}],
 [/spider.?man|peter parker|miles morales/i,{g:'male',age:'young',role:'hero',style:'bright quick'}],[/doctor strange|dr\.? strange|stephen strange|sheriff strange/i,{g:'male',role:'antihero',style:'low measured'}],
 [/wolverine|logan/i,{g:'male',role:'antihero',style:'gravelly low'}],[/punisher|frank castle/i,{g:'male',role:'antihero',style:'gravelly cold'}],[/deadpool|wade wilson/i,{g:'male',role:'antihero',style:'quick snarky'}],
 [/loki/i,{g:'male',role:'antihero',style:'smooth sly'}],[/doctor doom|dr\.? doom|victor von doom|^doom$|von doom/i,{g:'male',role:'villain',style:'deep regal menacing slow'}],
 [/thanos/i,{g:'male',role:'villain',style:'very deep slow'}],[/ultron/i,{g:'robot',role:'villain',style:'cold'}],[/magneto|erik lehnsherr/i,{g:'male',role:'villain',style:'deep regal'}],
 [/nick fury|^fury$/i,{g:'male',role:'authority',style:'gravelly low'}],[/captain marvel|carol danvers/i,{g:'female',role:'hero',style:'confident'}],[/scarlet witch|wanda/i,{g:'female',role:'hero',style:'soft intense'}],
 [/storm|ororo/i,{g:'female',role:'hero',style:'regal calm'}],[/she.?hulk|jennifer walters/i,{g:'female',role:'hero',style:'bright'}],[/ms\.? marvel|kamala/i,{g:'female',age:'young',role:'hero',style:'bright quick'}],
 [/gamora/i,{g:'female',role:'hero',style:'cool'}],[/reed richards|mister fantastic|mr\.? fantastic/i,{g:'male',role:'hero',style:'calm measured'}],[/sue (storm|richards)|invisible woman/i,{g:'female',role:'hero',style:'warm calm'}],
 [/johnny storm|human torch/i,{g:'male',age:'young',role:'hero',style:'bright quick'}],[/the thing|ben grimm/i,{g:'male',role:'hero',style:'gravelly deep'}],[/namor/i,{g:'male',role:'antihero',style:'deep regal'}],
 [/^cable$/i,{g:'male',role:'antihero',style:'gravelly low'}],[/molecule man/i,{g:'male',role:'ally',style:'soft'}],[/maestro/i,{g:'male',role:'villain',style:'deep menacing'}],[/beyonder/i,{g:'neutral',role:'villain',style:'very deep slow'}],
 [/rocket/i,{g:'creature',role:'antihero',style:'high quick snarky'}],[/groot/i,{g:'creature',role:'ally',style:'very deep slow'}],[/star.?lord|peter quill/i,{g:'male',role:'hero',style:'quick'}],
 [/valeria|franklin/i,{g:'child',age:'child',role:'ally',style:'bright'}],[/cyclops|scott summers/i,{g:'male',role:'hero',style:'firm'}],[/jean grey|^rogue$|emma frost|mystique/i,{g:'female',role:'hero',style:''}],[/^beast$|hank mccoy/i,{g:'male',role:'hero',style:'warm deep'}]];
const ROLES={hero:[0,1],antihero:[-.07,.95],villain:[-.15,.88],mentor:[-.08,.9],authority:[-.06,.96],ally:[0,1],civilian:[0,1],child:[.2,1.05],machine:[-.3,.95],creature:[-.2,.85],narrator:[-.12,.92]};
function styleMod(s){s=String(s||'').toLowerCase();let p=0,r=0;if(/deep|low|gravel|booming|bass|growl/.test(s))p-=.12;if(/very deep/.test(s))p-=.1;if(/high|bright|squeak|youth|light/.test(s))p+=.12;if(/quick|fast|snark|rapid/.test(s))r+=.1;if(/slow|calm|regal|measured|menac/.test(s))r-=.08;if(/soft|whisper/.test(s))p+=.03;return[p,r]}
const PALETTE=['#ffd60a','#4cc9f0','#f72585','#80ed99','#c77dff','#ff9f1c','#90e0ef','#e76f51','#c7f9cc','#cdb4db'];
const VO={k:n=>String(n||'').trim().toLowerCase(),all(){try{return JSON.parse(localStorage.getItem('cc_vo')||'{}')}catch(e){return{}}},
 get(n){return this.all()[this.k(n)]},
 set(n,patch){try{const a=this.all(),k=this.k(n);a[k]=Object.assign(a[k]||{},patch);localStorage.setItem('cc_vo',JSON.stringify(a))}catch(e){}},
 del(n){try{const a=this.all();delete a[this.k(n)];localStorage.setItem('cc_vo',JSON.stringify(a))}catch(e){}}};
function charFor(name){return S.cast[name]||addChar(name,'neutral','adult')}
function addChar(name,gender,age,role,style){if(S.cast[name])return S.cast[name];const n=Object.keys(S.cast).length;
  let g=String(gender||'neutral').toLowerCase(),a=String(age||'adult').toLowerCase();if(!/^(male|female|child|neutral|robot|creature)$/.test(g))g='neutral';
  let rl=String(role||'').toLowerCase().replace(/[^a-z]/g,'');if(/anti/.test(String(role||'').toLowerCase()))rl='antihero';if(!ROLES[rl])rl='';
  const kn=name==='Narrator'?null:KNOWN.find(k=>k[0].test(name));
  if(kn){const t=kn[1];if(g==='neutral'&&t.g)g=t.g;if(!rl&&t.role)rl=t.role;if(!style&&t.style)style=t.style;if(a==='adult'&&t.age)a=t.age}
  const isN=name==='Narrator';if(isN)rl='narrator';if(!rl)rl=g==='child'?'child':g==='robot'?'machine':g==='creature'?'creature':'civilian';
  let h=0;for(const ch of name)h=(h*31+ch.charCodeAt(0))%997;const jit=((h%17)-8)/100;
  const c={name,gender:isN&&g==='neutral'?'male':g,age:a,role:rl,style:style||'',jit,voice:null,
    color:isN?'#cfcfd8':rl==='villain'?['#ff4d6d','#ff2d55','#e5383b','#ff758f'][n%4]:PALETTE[n%PALETTE.length]};
  let p=1,r=1;if(g==='child'||a==='child'){p=1.45;r=1.08}else if(a==='old'){p=.86;r=.88}else if(g==='robot'){p=.55;r=.95}else if(g==='creature'){p=.6;r=.85}
  const rm=ROLES[rl]||[0,1],sm=styleMod(c.style);p+=rm[0]+sm[0];r=r*rm[1]+sm[1];
  c.pitch=clamp(p+jit,.3,1.9);c.rate=clamp(r+jit/2,.6,1.4);c.auto=[c.pitch,c.rate];const o=VO.get(name);if(o){if(o.voice)c.voice=o.voice;if(o.pitch)c.pitch=o.pitch;if(o.rate)c.rate=o.rate;c.custom=true}S.cast[name]=c;return c}
function castSnapshot(){const o={};for(const c of Object.values(S.cast))o[c.name]={gender:c.gender,age:c.age,role:c.role,style:c.style};return o}
function voiceFor(c){if(!VOICES.length)loadVoices();if(c.voice){const v=VOICES.find(x=>x.voiceURI===c.voice);if(v)return v}
  const lp=String(S.lang||'en').slice(0,2).toLowerCase();let pool=VOICES.filter(v=>v.lang.toLowerCase().startsWith(lp));if(!pool.length)pool=VOICES;if(!pool.length)return null;
  const want=(c.gender==='female'||c.gender==='child')?'F':'M';let by=pool.filter(v=>vClass(v)===want);if(!by.length)by=pool.filter(v=>vClass(v)==='?');if(!by.length)by=pool;
  const used=new Set(Object.values(S.cast).map(x=>x.voice));const v=by.find(x=>!used.has(x.voiceURI))||by[Math.max(0,Object.keys(S.cast).indexOf(c.name))%by.length];c.voice=v.voiceURI;return v}
function prosody(ln,c){const e=EM[ln.emotion]||EM.neutral,k=[0,.6,1,1.4][ln.intensity||2];
  let pitch=c.pitch*(1+(e[0]-1)*k),rate=c.rate*(1+(e[1]-1)*k),vol=1-(1-e[2])*k;
  if(ln.kind==='thought'){pitch*=.95;rate*=.92;vol*=.65}if(ln.kind==='narration'){rate*=.97}
  if(ln.emotion==='shout'||(ln.intensity===3&&/angry|furious|terrified|excited|surprised/.test(ln.emotion)))vol=1;
  return{pitch:clamp(pitch,.3,2),rate:clamp(rate*S.speed,.5,2),vol:clamp(vol*S.voiceVol,.04,1)}}

/* subtitle word highlighting */
let words=[];
function buildWords(text){const el=$('#txt');el.textContent='';words=[];const re=/\S+/g;let m;
  while((m=re.exec(text))){const s=document.createElement('span');s.textContent=m[0]+' ';el.appendChild(s);words.push({s,a:m.index,b:m.index+m[0].length})}}
function hi(ci){const idx=words.findIndex(w=>ci>=w.a&&ci<w.b);if(idx<0)return;words.forEach((w,i)=>w.s.classList.toggle('on',i<=idx))}
function speak(ln){return new Promise(res=>{
  const c=charFor(ln.who),v=voiceFor(c),p=prosody(ln,c);
  if(NTTS){let done=false,T,H;const fin=()=>{if(done)return;done=true;clearTimeout(T);clearInterval(H);words.forEach(w=>w.s.classList.add('on'));res()};
    const est=Math.max(900,ln.text.length*68/p.rate),t0=Date.now();
    H=setInterval(()=>{if(!words.length)return;const f=clamp((Date.now()-t0)/est,0,1),ci=Math.floor(f*ln.text.length);hi(ci)},120);
    T=setTimeout(fin,ln.text.length*110/p.rate+4500);
    const params={text:ln.text,lang:(v&&v.lang)||S.lang||'en-US',rate:p.rate,pitch:p.pitch,volume:p.vol,category:'ambient',queueStrategy:0};if(v&&v._i!=null)params.voice=v._i;
    NTTS.speak(params).then(fin,fin);return}
  if(!('speechSynthesis' in window)){words.forEach(w=>w.s.classList.add('on'));setTimeout(res,1000+ln.text.length*60/S.speed);return}
  const u=new SpeechSynthesisUtterance(ln.text);
  if(v){u.voice=v;u.lang=v.lang}else u.lang=S.lang||'en-US';u.pitch=p.pitch;u.rate=p.rate;u.volume=p.vol;
  let done=false,T;const fin=()=>{if(done)return;done=true;clearTimeout(T);words.forEach(w=>w.s.classList.add('on'));res()};
  u.onend=fin;u.onerror=fin;u.onboundary=e=>{if(!e.name||e.name==='word')hi(e.charIndex)};
  T=setTimeout(fin,ln.text.length*95/p.rate+3500);try{speechSynthesis.speak(u)}catch(e){fin()}})}
function unlockAudio(){ac();if(!NTTS&&'speechSynthesis' in window){try{speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(''))}catch(e){}}}
