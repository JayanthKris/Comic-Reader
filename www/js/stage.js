'use strict';
/* ───────── CAMERA & STAGE ───────── */
function applyLook(){const P=PRESETS[S.preset]||PRESETS.drama,st=$('#stage');st.className=st.className.replace(/\bg-\w+/g,'').trim()+' '+P.cls;document.documentElement.style.setProperty('--accent',P.accent)}
function camTo(box,instant){const st=$('#stage'),pg=S.pages[S.shown];if(!pg)return;S.cam=box;
  const W=st.clientWidth,H=st.clientHeight,full=box[2]>.97&&box[3]>.97,bx=box[0]*pg.w,by=box[1]*pg.h,bw=box[2]*pg.w,bh=box[3]*pg.h;
  const fit=Math.min(W/pg.w,H/pg.h);let s=Math.min(W*.94/bw,H*(full?.88:.6)/bh);s=clamp(s,fit*.8,fit*3.4);
  const tx=W/2-(bx+bw/2)*s,ty=(full?H*.5:H*.38)-(by+bh/2)*s,cam=$('#cam'),f=$('#focus');
  if(instant)cam.classList.add('inst');cam.style.transform=`translate(${tx}px,${ty}px) scale(${s})`;
  f.style.setProperty('--s',s);
  if(full){f.style.opacity=0}else{if(instant)f.style.transition='none';f.style.left=bx+'px';f.style.top=by+'px';f.style.width=bw+'px';f.style.height=bh+'px';f.style.opacity=1;if(instant){void f.offsetWidth;f.style.transition=''}}
  if(instant){void cam.offsetWidth;cam.classList.remove('inst')}
  const im=$('#pg');im.style.animation='none';void im.offsetWidth;im.style.animation='drift 16s ease-in-out infinite alternate'}
addEventListener('resize',()=>{if(S.cam&&S.view==='theater')camTo(S.cam,true)});
async function showPage(p){const pg=S.pages[p],st=$('#stage');S.shown=p;st.classList.add('swap');await sleep(250);
  const im=$('#pg');im.src=pg.url;im.width=pg.w;im.height=pg.h;im.style.width=pg.w+'px';im.style.height=pg.h+'px';$('#bgb').style.backgroundImage=`url("${pg.url}")`;
  camTo([0,0,1,1],true);st.classList.remove('swap');pump();progress()}
function pctNow(){const pg=S.pages[S.pos.p],n=pg&&pg.a?Math.max(1,pg.a.panels.length):1;return clamp((S.pos.p+clamp(S.pos.k+1,0,n)/n)/Math.max(1,S.pages.length),0,1)}
function progress(){const pg=S.pages[S.pos.p],n=pg&&pg.a?pg.a.panels.length:1;
  $('#pfill').style.width=(clamp((S.pos.p+Math.max(0,S.pos.k)/Math.max(1,n))/Math.max(1,S.pages.length),0,1)*100).toFixed(1)+'%';
  $('#ptxt').textContent=`Page ${S.pos.p+1} of ${S.pages.length}`+(pg&&pg.a&&pg.a.panels.length?` · Panel ${Math.min(S.pos.k+1,n)} of ${n}`:'');
  const tl=S.srcLang&&S.lang&&S.srcLang.slice(0,2)!==S.lang.slice(0,2)?` · ${langName(S.srcLang)} → ${langName(S.lang)}`:'';
  $('#gtxt').textContent=(PRESETS[S.preset]||PRESETS.drama).label+(S.title?` · ${S.title}`:'')+tl}
function markProgress(){if(!S.meta||!S.saved||S.demo)return;const pct=pctNow();S.meta.progress={p:S.pos.p,k:Math.max(0,S.pos.k),pct};S.meta.lastOpened=Date.now();queueMetaSave()}
function showSub(ln){const c=charFor(ln.who),sub=$('#sub'),b=$('#bub');sub.classList.remove('off');
  b.className='bub'+(ln.kind==='narration'?' narr':ln.kind==='thought'?' thought':(ln.emotion==='shout'||ln.intensity===3&&/angry|furious|terrified|excited|surprised/.test(ln.emotion))?' shout':ln.emotion==='whisper'?' whisper':'');
  void b.offsetWidth;$('#who').style.color=ln.kind==='narration'?'#6a5200':c.color==='#ffd60a'?'#b38f00':c.color;
  $('#whoN').textContent=ln.kind==='narration'?'Narrator':ln.who+(ln.kind==='thought'?' (thinking)':'');
  $('#whoE').textContent=ln.emotion!=='neutral'?`${ln.emotion}${'!'.repeat(Math.max(0,ln.intensity-1))}`:'';
  buildWords(ln.text);$('#orig').textContent=ln.orig&&ln.orig!==ln.text?ln.orig:'';$('#dir').textContent=ln.delivery||''}
function hideSub(){$('#sub').classList.add('off')}
function showCard(k,t,s,btns){$('#tcK').textContent=k;$('#tcT').textContent=t;$('#tcS').textContent=s||'';const b=$('#tcBtns');b.textContent='';
  for(const x of(btns||[])){const e=document.createElement('button');e.className='btn '+(x.cls||'');e.type='button';e.textContent=x.label;e.onclick=x.fn;b.appendChild(e)}
  const c=$('#titleCard');c.classList.remove('off');const h=c.querySelector('h2');h.style.animation='none';void h.offsetWidth;h.style.animation=''}
const hideCard=()=>$('#titleCard').classList.add('off');

/* ───────── PLAYBACK ENGINE ───────── */
async function getPage(i){if(i>=S.pages.length)return null;const pg=S.pages[i];if(!pg.a){$('#wait').hidden=false;await ensureAnalysis(i);$('#wait').hidden=true}return pg}
async function performLine(ln,tok){
  showSub(ln);S.duck=true;setMusicLevel();
  if(ln.intensity>=3&&/terrified|fearful|surprised/.test(ln.emotion)&&(PRESETS[S.preset]||{}).pulse==='heart')playSfx(['sting']);
  await sleep(120);if(tok!==S.tok)return;await speak(ln);S.duck=false;setMusicLevel();
  if(tok===S.tok){const e=ln.emotion;await sleep(e==='sad'||e==='tender'||e==='crying'?900:e==='excited'||e==='angry'?260:480)}}
async function play(){const tok=++S.tok;S.playing=true;playUI();stopSpeech();await sleep(80);
  musicStart();const alive=()=>tok===S.tok;
  while(alive()){
    const pg=await getPage(S.pos.p);if(!alive())return;if(!pg||!pg.a){finish();return}
    if(S.shown!==S.pos.p){await showPage(S.pos.p);if(!alive())return;await sleep(1100);if(!alive())return}
    const ps=pg.a.panels;
    if(S.pos.k>=ps.length){if(S.pos.p+1>=S.pages.length){finish();return}S.pos={p:S.pos.p+1,k:0,l:-1};hideSub();markProgress();continue}
    const pn=ps[S.pos.k];
    if(S.pos.l<0){progress();hideSub();camTo(pn.box);S.int=pn.tension;if(pn.preset)setPreset(pn.preset);$('#stage').classList.toggle('tense',pn.tension>.7);markProgress();
      await sleep(900);if(!alive())return;playSfx(pn.sfx);await sleep(pn.sfx&&pn.sfx.length?900:300);if(!alive())return;S.pos.l=0}
    if(S.pos.l>=pn.lines.length){await sleep(pn.lines.length?300:1700);if(!alive())return;S.pos.k++;S.pos.l=-1;continue}
    await performLine(pn.lines[S.pos.l],tok);if(!alive())return;S.pos.l++}}
function pausePlay(){S.tok++;S.playing=false;stopSpeech();S.duck=false;setMusicLevel();playUI();markProgress();if(S.meta&&S.saved)flushMeta()}
function playUI(){$('#bPlay').textContent=S.playing?'❚❚ Pause':'▶ Play'}
function finish(){S.playing=false;playUI();hideSub();musicStop();camTo([0,0,1,1]);
  if(S.meta&&S.saved&&!S.demo){S.meta.progress={p:S.pos.p,k:0,pct:1};S.meta.lastOpened=Date.now();flushMeta()}
  const next=S.queue&&S.qi+1<S.queue.length?S.queue[S.qi+1]:null;
  if(next){showCard('Up next','Next in your playlist',`${S.qi+2} of ${S.queue.length}`);setTimeout(()=>{if(S.view==='theater'&&!S.playing)openFromLibrary(next,{queue:S.queue,qi:S.qi+1})},3200);return}
  showCard('Fin','The End',S.title||'',[{label:'Replay',fn:()=>{S.pos={p:0,k:0,l:-1};S.shown=-1;hideCard();play()}},{label:'Library',cls:'ghost',fn:()=>closeTheater('library')}])}
async function seek(fn){const was=S.playing;S.tok++;stopSpeech();fn(S.pos);hideCard();
  if(was)play();else{playUI();await showPageIfNeeded();progress()}}
async function showPageIfNeeded(){const pg=await getPage(S.pos.p);if(!pg)return;if(S.shown!==S.pos.p)await showPage(S.pos.p);const pn=pg.a&&pg.a.panels[Math.max(0,S.pos.k)];if(pn)camTo(pn.box)}
const nextLine=p=>{const pg=S.pages[p.p],pn=pg.a&&pg.a.panels[p.k];if(pn&&p.l<pn.lines.length-1)p.l++;else{p.k++;p.l=-1;if(!pg.a||p.k>=pg.a.panels.length){if(p.p+1<S.pages.length){p.p++;p.k=0}else p.k=Math.max(0,pg.a?pg.a.panels.length-1:0)}}};
const prevLine=p=>{if(p.l>0)p.l--;else if(p.k>0){p.k--;p.l=-1}else if(p.p>0){p.p--;p.k=0;p.l=-1}else p.l=-1};
const nextPage=p=>{if(p.p+1<S.pages.length){p.p++;p.k=0;p.l=-1}};
const prevPage=p=>{if(S.pos.k>0||p.l>=0){p.k=0;p.l=-1}else if(p.p>0){p.p--;p.k=0;p.l=-1}};

/* ───────── entering / leaving the theater ───────── */
async function startMovie(opts={}){unlockAudio();go('theater');applyLook();S.shown=-1;S.playing=false;const P=PRESETS[S.preset]||PRESETS.drama;
  if(!opts.resume)S.pos={p:0,k:0,l:-1};
  const nv=Object.keys(S.cast).filter(n=>n!=='Narrator').length;
  if(opts.resume)showCard('Previously on',S.title||'Untitled',`Resuming from page ${S.pos.p+1} of ${S.pages.length}`);
  else showCard(`A ${P.label} story`,S.title||'Untitled',`${S.pages.length} page${S.pages.length>1?'s':''}${nv?` · ${nv} voice${nv>1?'s':''}`:''}`);
  musicStart();S.int=.5;setMusicLevel();renderCast();await sleep(opts.resume?1800:3000);hideCard();await sleep(800);play()}
function closeTheater(to){pausePlay();musicStop();flushMeta();if(document.fullscreenElement)try{document.exitFullscreen()}catch(e){}
  if(to)go(to);else go(S.cid&&!S.demo?'library':S.demo?'home':'lobby');refreshLibrary()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){markProgress();flushMeta()}});
addEventListener('pagehide',()=>{markProgress();flushMeta()});
