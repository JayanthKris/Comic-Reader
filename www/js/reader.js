'use strict';
/* ───────── LOADING FILES (images, PDF, any archive) ───────── */
const IMG_RE=/\.(png|jpe?g|webp|gif|bmp|avif)$/i;
async function sniff(f){const b=new Uint8Array(await f.slice(0,12).arrayBuffer()),s=String.fromCharCode(...b.slice(0,8));
  if(s.startsWith('%PDF'))return'pdf';if(b[0]===0xFF&&b[1]===0xD8)return'img';if(b[0]===0x89&&s.slice(1,4)==='PNG')return'img';if(s.startsWith('GIF8'))return'img';
  if(s.startsWith('RIFF')&&String.fromCharCode(...b.slice(8,12))==='WEBP')return'img';if(s.startsWith('BM'))return'img';
  if(f.type.startsWith('image/')||IMG_RE.test(f.name))return'img';return'archive'}
let ARC=null;
async function archiveLib(){if(!ARC){const m=await import('../lib/libarchive.js');m.Archive.init({workerUrl:'lib/worker-bundle.js'});ARC=m.Archive}return ARC}
async function fromArchive(f){const Archive=await archiveLib();let ar;
  try{ar=await Archive.open(f)}catch(e){throw new Error('not a readable archive')}
  if(await ar.hasEncryptedData()===true)throw new Error('it is password-protected');
  const list=(await ar.getFilesArray()).filter(e=>IMG_RE.test(e.file.name)&&!/__MACOSX|(^|\/)\./.test(e.path+e.file.name)).sort((a,b)=>natural(a.path+a.file.name,b.path+b.file.name));
  if(!list.length)throw new Error('no page images inside');const out=[];
  for(let i=0;i<list.length;i++){const file=await list[i].file.extract();out.push({blob:file,name:list[i].path+list[i].file.name});if(i%5===0)toast(`Unpacking ${f.name}… ${i+1}/${list.length}`,2000)}
  return out}
async function fromPdf(f){if(!window.pdfjsLib){await new Promise((res,rej)=>{const s=document.createElement('script');s.src='lib/pdf.min.js';s.onload=res;s.onerror=()=>rej(new Error('PDF helper failed to load'));document.head.appendChild(s)})}
  pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
  const doc=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise,out=[],n=Math.min(doc.numPages,150);
  for(let i=1;i<=n;i++){const pg=await doc.getPage(i),v0=pg.getViewport({scale:1}),sc=1500/Math.max(v0.width,v0.height),v=pg.getViewport({scale:sc}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;
    await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;out.push({blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.88)),name:`${f.name} p${i}`});if(i%3===0)toast(`Reading PDF… page ${i}/${n}`,1500)}
  if(doc.numPages>n)toast(`Only the first ${n} pages were loaded.`);return out}

const jpeg=(c,q=.86)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
/* One source image -> one page, or several slices for a long vertical (webtoon/manhwa) strip. */
async function toPages(src){const bmp=await createImageBitmap(src.blob),W=bmp.width,H=bmp.height,out=[];
  if(H/W>2.4){S.tall=true;const tw=Math.min(W,1000),sc=tw/W,th=Math.round(H*sc),sh=Math.round(tw*1.5),step=Math.round(sh*.92),ys=[];
    for(let y=0;;y+=step){if(y+sh>=th){ys.push(Math.max(0,th-sh));break}ys.push(y);if(ys.length>=200)break}
    const uniq=[...new Set(ys)];
    for(let i=0;i<uniq.length;i++){const y=uniq[i],hh=Math.min(sh,th-y),c=document.createElement('canvas');c.width=tw;c.height=hh;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,tw,hh);
      x.drawImage(bmp,0,y/sc,W,hh/sc,0,0,tw,hh);const b=await jpeg(c);out.push({blob:b,url:URL.createObjectURL(b),w:tw,h:hh,name:`${src.name} #${i+1}`,a:null,state:'idle',slice:{i:i+1,n:uniq.length}})}
    return out}
  const sc=Math.min(1,1500/Math.max(W,H)),w=Math.round(W*sc),h=Math.round(H*sc),c=document.createElement('canvas');c.width=w;c.height=h;
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(bmp,0,0,w,h);const b=await jpeg(c);
  return[{blob:b,url:URL.createObjectURL(b),w,h,name:src.name,a:null,state:'idle',slice:null}]}

async function ingest(files){files=[...files].filter(f=>f.size>0).sort((a,b)=>natural(a.name,b.name));const imgs=[];toast('Opening your comic…',0);
  for(const f of files){try{const k=await sniff(f);if(k==='pdf')imgs.push(...await fromPdf(f));else if(k==='img')imgs.push({blob:f,name:f.name});else imgs.push(...await fromArchive(f))}
    catch(e){console.warn(e);toast(`Couldn\u2019t open ${f.name}: ${e.message||e}`,7000)}}
  if(!imgs.length){return}
  resetStory();S.demo=false;S.tall=false;let bad=0;
  S.fileTitle=(files[0].name||'Untitled').replace(/\.[a-z0-9]+$/i,'').replace(/[_]+/g,' ').trim().slice(0,80);
  for(const s of imgs){try{S.pages.push(...await toPages(s))}catch(e){bad++;console.warn(e)}}
  if(!S.pages.length){toast('None of the pages could be decoded as images.');return}
  hideToast();if(bad)toast(`${bad} file(s) skipped (not readable images).`);
  if(S.tall&&S.kindPref==='auto')S.kind='manhwa';
  enterLobby()}

function resetStory(){pausePlay();musicStop();flushMeta();S.pages.forEach(p=>{if(p.url&&p.url.startsWith('blob:'))URL.revokeObjectURL(p.url)});
  S.pages=[];S.cast={};S.anaP=[];S.shown=-1;S.pos={p:0,k:0,l:-1};S.genre='';S.title='';S.srcLang='';S.preset='drama';S.int=.4;S.lang='en-US';S.dir='ltr';S.kind='comic';
  S.cid=null;S.meta=null;S.src=null;S.saved=false;S.queue=[];S.qi=0;S.demo=false}

/* ───────── READING THE COMIC (vision + translation via Claude) ───────── */
const EMOS=Object.keys(EM).join(', ');
const targetLang=()=>{const f=LANGS.find(l=>l[0]===S.langPref);return f&&f[0]!=='original'?f:null};
function buildPrompt(i){const first=i===0,n=S.pages.length,pg=S.pages[i],tl=targetLang();
  const cast=Object.values(S.cast).filter(c=>c.name!=='Narrator').map(c=>`${c.name} (${c.gender}, ${c.age}, ${c.role})`).join('; ');
  const hint=(($('#hint')&&$('#hint').value)||(S.meta&&S.meta.hint)||'').trim();
  const kindHint=S.kindPref!=='auto'?`The reader says this is a ${S.kindPref}.`:(S.tall?'The source is a long vertical strip, so it is probably a webtoon/manhwa.':'');
  const lang=tl?`Step 1: transcribe every line exactly as printed into "orig". Step 2: translate it into ${tl[1].split('·').pop().trim()} as natural spoken dialogue for a voice actor (keep names and the speaker's tone; adapt slang and idioms rather than going word for word) into "text". Set "lang" to "${tl[2]}".`
    :'Transcribe every line exactly as printed into "text" (leave "orig" empty) and set "lang" to the BCP-47 code of the language printed in the comic.';
  const slice=pg&&pg.slice?`\nThis image is slice ${pg.slice.i} of ${pg.slice.n} of one long vertical webtoon strip, read top to bottom. Slices overlap by about 8%: any bubble or caption that is cut off at the top or bottom edge, or that sits entirely inside the top 9% of the image, belongs to the neighbouring slice, so skip it here. Panels may have no borders: treat each beat or scene separated by white space as a panel.`:'';
  return `You are the script supervisor turning a comic, manga or manhwa into an emotional audio drama with a movie-like performance. Study the attached page (page ${i+1} of ${n}) and return ONLY one JSON object, no markdown, no commentary.
${hint?`The reader says this story is: "${hint}". Use what you know of it to name characters correctly.\n`:''}${kindHint}${slice}
${first?'This is the first page: also judge the whole work\'s genre, tone, type and reading direction.':`Context so far: genre "${S.genre}", type ${S.kind}, reading direction ${S.dir}. Known characters: ${cast||'none yet'}. Reuse these exact names, genders and roles; add new characters as needed.`}
Schema:
{"title":"best guess at the title, or a short evocative one","genre":"short genre label","preset":"one of horror|mystery|thriller|action|superhero|scifi|fantasy|romance|comedy|drama|slice|western|adventure","type":"comic|manga|manhwa","direction":"ltr or rtl (manga reads right to left)","src_lang":"BCP-47 code of the language printed in the artwork","lang":"BCP-47 code of the language of the line texts",
"series":"franchise if recognisable, else empty",
"cast":[{"name":"canonical character name","gender":"male|female|child|neutral|robot|creature","age":"child|young|adult|old","role":"hero|antihero|villain|mentor|authority|ally|civilian|machine|creature","voice_style":"2-4 words, e.g. deep booming regal / quick snarky / gravelly cold / bright young"}],
"panels":[{"box":[x,y,w,h],"tension":0.0-1.0,"sfx":["boom"],"lines":[{"who":"character name or Narrator","kind":"speech|thought|narration","orig":"exact printed words","text":"words to be spoken","emotion":"one of: ${EMOS}","intensity":1-3,"delivery":"optional 2-5 word acting note, e.g. voice cracking"}]}]}
Rules:
- "panels" lists EVERY panel in correct reading order. "box" is the panel's bounding box as fractions 0-1 of the whole image: x,y of the top-left corner, then width and height.
- "lines" lists every speech bubble, thought bubble and caption box of that panel in reading order. Work out who speaks from tails, position and context; never write speaker names inside the text. Narration or caption boxes use who "Narrator" and kind "narration".
- Choose the emotion and intensity from facial expressions, art style, lettering (bold or jagged means louder), punctuation and story context. Be dramatic but truthful.
- Sound-effect lettering (BOOM, CRASH, ドン, 쾅…) goes into the panel's "sfx" array as a lowercase English word, NOT into lines. Also add implied sounds when obvious (thunder, door slam, footsteps, phone ring).
- "tension" is how intense the moment is (calm 0.2, dramatic 0.6, climax 0.9).
- A page with no text still returns its panels with empty "lines".
- Identify characters by their canonical names when you recognise them (costume, logo, captions), such as Thor or Doctor Doom, not generic labels. Use each character's real gender and judge their ROLE: hero, anti-hero (morally grey), villain, mentor, authority, ally or civilian. Give each a distinct voice_style so the whole cast sounds different, like a film's voice cast. Heroes sound firm and warm, villains controlled and menacing, anti-heroes rough and guarded.
- ${lang}`}
function parseJSON(t){t=String(t||'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('No JSON in answer');return JSON.parse(t.slice(a,b+1))}
function normalize(j,pg){const a={panels:[]};
  for(const p of(j.panels||[])){let b=Array.isArray(p.box)&&p.box.length===4?p.box.map(Number):null;
    if(b&&b.every(isFinite)){if(b.some(v=>v>1.5))b=[b[0]/pg.w,b[1]/pg.h,b[2]/pg.w,b[3]/pg.h];b[0]=clamp(b[0],0,1);b[1]=clamp(b[1],0,1);b[2]=clamp(b[2],.05,1-b[0]);b[3]=clamp(b[3],.05,1-b[1])}else b=[0,0,1,1];
    const lines=[];
    for(const l of(p.lines||[])){if(!l||!String(l.text||'').trim())continue;let who=String(l.who||'Narrator').trim();
      const kind=/narr|caption/i.test(l.kind||'')||/^(narrator|caption|voice.?over)$/i.test(who)?'narration':/thought/i.test(l.kind||'')?'thought':'speech';
      if(kind==='narration')who='Narrator';let emo=String(l.emotion||'neutral').toLowerCase().trim();if(!EM[emo])emo='neutral';
      lines.push({who,kind,text:String(l.text).trim(),orig:l.orig?String(l.orig).trim().slice(0,400):'',emotion:emo,intensity:clamp(Math.round(+l.intensity||2),1,3),delivery:l.delivery?String(l.delivery).slice(0,60):''})}
    a.panels.push({box:b,tension:clamp(+p.tension||.4,0,1),sfx:Array.isArray(p.sfx)?p.sfx.map(String).slice(0,3):[],lines,preset:null})}
  return a}
function mergeCast(j,a){addChar('Narrator','male','adult');for(const c of(j.cast||[]))if(c&&c.name)addChar(String(c.name).trim(),c.gender,c.age,c.role,c.voice_style);
  for(const p of a.panels)for(const l of p.lines)charFor(l.who)}
async function getSample(){if(STANDALONE){if(!AIKEY.get().key){openSettings(true);return null}return standaloneSample}if(S.sample)return S.sample;try{S.sample=await (window.claude&&window.claude.use?window.claude.use('sample'):null)}catch(e){}return S.sample}
async function pageBlob(pg){if(pg.blob)return pg.blob;const r=await fetch(pg.url);if(!r.ok)throw new Error('Could not load the saved page');pg.blob=await r.blob();return pg.blob}
function ensureAnalysis(i){if(!S.anaP[i])S.anaP[i]=doAnalyze(i);return S.anaP[i]}
async function doAnalyze(i){const pg=S.pages[i];if(pg.a){pg.state='ok';return pg}pg.state='run';renderStrip();
  try{const smp=await getSample();if(!smp)throw new Error('AI reading isn\u2019t available in this view');const blob=await pageBlob(pg);
    const ask=()=>smp(buildPrompt(i),{images:[blob],cache:false,modelTier:'default'});
    let r;try{r=await ask()}catch(e){if(e&&e.code==='rate_limited'){toast('Busy, waiting a few seconds…');await sleep(9000);r=await ask()}else throw e}
    const j=parseJSON(r.text);pg.a=normalize(j,pg);
    if(i===0||!S.genre){S.genre=String(j.genre||'Story');if(!($('#hint')&&$('#hint').value.trim())&&j.title)S.title=String(j.title).slice(0,80);else S.title=S.title||(($('#hint')&&$('#hint').value.trim())||S.fileTitle);
      S.dir=j.direction==='rtl'?'rtl':'ltr';S.preset=PRESETS[j.preset]?j.preset:guessPreset(j.genre);S.int=.4;
      if(S.kindPref==='auto'){const t=String(j.type||'').toLowerCase();S.kind=/manga/.test(t)?'manga':/manhwa|webtoon/.test(t)?'manhwa':(S.tall?'manhwa':'comic')}else S.kind=S.kindPref}
    S.lang=String(j.lang||(targetLang()?targetLang()[2]:'en-US'));S.srcLang=String(j.src_lang||S.srcLang||'');
    mergeCast(j,pg.a);pg.state='ok';
    if(i===0&&!hasVoice(S.lang))toast(`Your device has no ${langName(S.lang)} voice. Install one in your system settings for the best dub; a default voice will be used.`,9000);
    if(S.meta){syncMeta();if(S.saved)Store.saveAn(S.meta,i,pg.a)}}
  catch(e){pg.state='err';pg.a={panels:[]};console.warn(e);toast(`Couldn\u2019t read page ${i+1}: ${e&&e.message||e}`,6000)}
  renderStrip();renderGenre();renderCast();return pg}
async function pump(){if(S.pumping)return;S.pumping=true;
  try{for(;;){const lim=Math.min(S.pages.length-1,Math.max(0,S.shown)+3);const i=S.pages.findIndex((p,ix)=>ix<=lim&&!S.anaP[ix]&&!p.a);if(i<0)break;await ensureAnalysis(i)}}finally{S.pumping=false}}

/* ───────── saving to the library ───────── */
function syncMeta(){const m=S.meta;if(!m)return;m.title=S.title||m.title;m.kind=S.kind;m.genre=S.genre;m.preset=S.preset;m.lang=S.lang;m.srcLang=S.srcLang;m.dir=S.dir;m.cast=castSnapshot();m.langPref=S.langPref;
  const h=(($('#hint')&&$('#hint').value)||'').trim();if(h)m.hint=h;queueMetaSave()}
function setSaveStat(t){const e=$('#saveStat');if(e)e.textContent=t||''}
async function persistCurrent(){if(S.demo||!S.saveOn||S.cid||!S.pages.length)return;
  const id=uid();S.cid=id;
  S.meta={id,title:(($('#hint')&&$('#hint').value.trim())||S.fileTitle||'Untitled'),kind:S.kind,count:S.pages.length,dims:S.pages.map(p=>[p.w,p.h]),createdAt:Date.now(),lastOpened:Date.now(),progress:{p:0,k:0,pct:0},genre:'',preset:S.preset,lang:S.lang,dir:S.dir,cast:{},pages:[]};
  setSaveStat(`Saving to your library… 0/${S.pages.length}`);
  try{const thumb=await makeThumb(S.pages[0].blob);const meta=await Store.save(S.pages,S.meta,thumb,(i,n)=>setSaveStat(`Saving to your library… ${i}/${n}`));
    S.meta=meta;S.src=meta.src;S.saved=true;syncMeta();await flushMeta();
    for(let i=0;i<S.pages.length;i++)if(S.pages[i].a&&S.pages[i].a.panels.length)Store.saveAn(S.meta,i,S.pages[i].a);
    setSaveStat(meta.src==='cloud'?'✓ Saved to your library (synced to your Claude account).':'✓ Saved to your library (on this device).');refreshLibrary()}
  catch(e){console.warn(e);S.cid=null;S.meta=null;S.saved=false;setSaveStat('Couldn\u2019t save to the library: '+((e&&e.message)||'storage is full')+'. You can still watch it now.')}}
