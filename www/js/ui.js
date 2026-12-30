'use strict';
/* ───────── LIBRARY STATE & RENDERING ───────── */
const LIB={items:[],filter:'all',q:'',sort:'recent',loaded:false};
const PL={items:[],sel:null,loaded:false};
const kindLabel=k=>k==='manga'?'MANGA':k==='manhwa'?'MANHWA':'COMIC';
const pctOf=m=>Math.round(((m.progress&&m.progress.pct)||0)*100);
function cardHtml(m,i,wrapClass){const pct=pctOf(m);
  return`<article class="card ${wrapClass||''}" style="--i:${Math.min(i,14)}" data-id="${esc(m.id)}" tabindex="0" role="button" aria-label="Play ${esc(m.title)}"><div class="cover"><img alt="" data-cover="${esc(m.id)}"><span class="kind ${esc(m.kind||'comic')}">${kindLabel(m.kind)}</span>${pct>0?`<div class="prog"><i style="width:${Math.min(100,pct)}%"></i></div>`:''}<div class="play">▶</div></div><div class="cmeta"><b>${esc(m.title)}</b><small>${esc(m.count)} pages${m.genre?' · '+esc(m.genre):''}${pct>=98?' · ✓ finished':pct>0?' · '+pct+'%':''}</small></div><button class="dots" data-act="menu" aria-label="Options for ${esc(m.title)}" type="button">⋯</button></article>`}
function hydrateCovers(root){$$('img[data-cover]',root).forEach(async img=>{const m=LIB.items.find(x=>x.id===img.dataset.cover);if(!m)return;const u=await Store.coverUrl(m);if(u){img.onerror=()=>img.remove();img.src=u}})}
const skeletons=n=>Array.from({length:n},()=>'<div class="skel"></div>').join('');
async function refreshLibrary(){try{LIB.items=await Store.list()}catch(e){console.warn(e);LIB.items=[]}LIB.loaded=true;renderHome();if(S.view==='library')renderLibrary();if(S.view==='playlists')renderPlaylists()}

function renderHome(){const cont=LIB.items.filter(m=>{const p=(m.progress&&m.progress.pct)||0;return p>.01&&p<.98}).sort((a,b)=>(b.lastOpened||0)-(a.lastOpened||0)).slice(0,12);
  $('#contRow').hidden=!cont.length;$('#contRail').innerHTML=cont.map((m,i)=>cardHtml(m,i)).join('');hydrateCovers($('#contRail'));
  const rest=LIB.items.slice(0,14);$('#homeLib').hidden=!rest.length;$('#homeRail').innerHTML=rest.map((m,i)=>cardHtml(m,i)).join('');hydrateCovers($('#homeRail'))}
function renderLibrary(){const g=$('#libGrid');
  if(!LIB.loaded){g.innerHTML=skeletons(6);$('#libEmpty').hidden=true;return}
  let items=LIB.items.filter(m=>(LIB.filter==='all'||m.kind===LIB.filter)&&(!LIB.q||String(m.title).toLowerCase().includes(LIB.q.toLowerCase())));
  items=items.slice().sort((a,b)=>LIB.sort==='title'?natural(a.title,b.title):LIB.sort==='added'?(b.createdAt||0)-(a.createdAt||0):(b.lastOpened||b.createdAt||0)-(a.lastOpened||a.createdAt||0));
  g.innerHTML=items.map((m,i)=>cardHtml(m,i)).join('');hydrateCovers(g);
  const none=!LIB.items.length;$('#libEmpty').hidden=!none;if(!none&&!items.length)g.innerHTML='<p class="status">Nothing matches that filter.</p>'}
onView.home=renderHome;onView.library=renderLibrary;onView.playlists=renderPlaylists;

/* open / play */
async function openFromLibrary(meta,opts={}){unlockAudio();toast(`Opening “${meta.title}”…`,0);
  try{const pages=await Store.load(meta);resetStory();S.pages=pages;S.cid=meta.id;S.meta=meta;S.src=meta.src;S.saved=true;S.title=meta.title;S.genre=meta.genre||'';S.kind=meta.kind||'comic';
    S.preset=PRESETS[meta.preset]?meta.preset:'drama';S.lang=meta.lang||'en-US';S.srcLang=meta.srcLang||'';S.dir=meta.dir||'ltr';S.langPref=meta.langPref||'original';
    addChar('Narrator','male','adult');for(const [n,c] of Object.entries(meta.cast||{}))addChar(n,c.gender,c.age,c.role,c.style);
    S.queue=opts.queue||[];S.qi=opts.qi||0;const pr=meta.progress||{},resume=pr.pct>.01&&pr.pct<.98;
    S.pos=resume?{p:clamp(pr.p||0,0,pages.length-1),k:Math.max(0,pr.k||0),l:-1}:{p:0,k:0,l:-1};meta.lastOpened=Date.now();queueMetaSave();hideToast();await startMovie({resume})}
  catch(e){console.warn(e);toast('Couldn\u2019t open that comic: '+(e&&e.message||e),6000)}}
const findMeta=id=>LIB.items.find(m=>m.id===id);

/* card menu, delete, playlists dialogs */
function cardMenu(m){modal(`<h3>${esc(m.title)}</h3><p class="status">${esc(m.count)} pages · ${esc(kindLabel(m.kind))}${m.src==='cloud'?' · synced to your account':' · on this device'}</p>
  <div class="mact"><button class="btn" data-m="play" type="button">▶ ${pctOf(m)>1&&pctOf(m)<98?'Continue':'Play'}</button><button class="btn alt" data-m="pl" type="button">＋ Add to playlist</button>
  <button class="btn ghost" data-m="restart" type="button">↺ Start from the beginning</button><button class="btn ghost" data-m="redub" type="button">🌐 Re-dub in another language</button><button class="btn hot" data-m="del" type="button">🗑 Delete</button></div>`,box=>{
  box.onclick=async e=>{const a=e.target.closest('[data-m]');if(!a)return;const k=a.dataset.m;
    if(k==='play'){closeModal();openFromLibrary(m)}
    else if(k==='restart'){closeModal();m.progress={p:0,k:0,pct:0};Store.updateMeta(m);openFromLibrary(m)}
    else if(k==='pl')playlistDialog(m);else if(k==='redub')redubDialog(m);else if(k==='del')deleteDialog(m)}})}
function deleteDialog(m){modal(`<h3>Delete this comic?</h3><p>“${esc(m.title)}” and its saved pages will be removed from your library. This can\u2019t be undone.</p><div class="row"><button class="btn ghost" id="dCancel" type="button">Cancel</button><button class="btn hot" id="dOk" type="button">Delete</button></div>`,box=>{
  $('#dCancel',box).onclick=closeModal;$('#dOk',box).onclick=async()=>{$('#dOk',box).disabled=true;
    try{await Store.remove(m);PL.items.forEach(p=>p.ids=p.ids.filter(x=>x!==m.id));savePlaylists();closeModal();toast('Deleted.');await refreshLibrary()}catch(e){toast('Couldn\u2019t delete: '+(e&&e.message||e),6000);closeModal()}}})}
function redubDialog(m){modal(`<h3>Re-dub in another language</h3><p class="status">Claude will re-read your pages and translate them. This uses AI reading again.</p><label class="inl">Language <select id="rdLang">${LANGS.map(l=>`<option value="${l[0]}"${l[0]===(m.langPref||'original')?' selected':''}>${esc(l[1])}</option>`).join('')}</select></label><div class="row"><button class="btn ghost" id="rdCancel" type="button">Cancel</button><button class="btn" id="rdOk" type="button">Re-dub &amp; play</button></div>`,box=>{
  $('#rdCancel',box).onclick=closeModal;$('#rdOk',box).onclick=async()=>{const v=$('#rdLang',box).value;closeModal();unlockAudio();toast('Clearing old dub…',0);
    try{await Store.clearAn(m);m.langPref=v;m.genre=m.genre||'';await Store.updateMeta(m);hideToast();openFromLibrary(m)}catch(e){toast('Couldn\u2019t re-dub: '+(e&&e.message||e),6000)}}})}
function playlistDialog(m){const render=box=>{box.innerHTML=`<h3>Add to playlist</h3>${PL.items.length?`<div class="mlist">${PL.items.map(p=>`<label><input type="checkbox" data-pl="${esc(p.id)}"${p.ids.includes(m.id)?' checked':''}><span>${esc(p.name)}</span></label>`).join('')}</div>`:'<p class="status">You have no playlists yet. Create one below.</p>'}
    <form id="pdNew" class="plform"><input type="text" id="pdName" maxlength="40" placeholder="New playlist…" aria-label="New playlist name"><button class="btn alt" type="submit">Create &amp; add</button></form><div class="row"><button class="btn" id="pdDone" type="button">Done</button></div>`;
    box.onchange=e=>{const id=e.target.dataset&&e.target.dataset.pl;if(!id)return;const p=PL.items.find(x=>x.id===id);if(!p)return;p.ids=e.target.checked?[...new Set([...p.ids,m.id])]:p.ids.filter(x=>x!==m.id);savePlaylists()};
    $('#pdDone',box).onclick=closeModal;
    $('#pdNew',box).onsubmit=e=>{e.preventDefault();const n=$('#pdName',box).value.trim();if(!n)return;PL.items.push({id:uid(),name:n.slice(0,40),ids:[m.id]});savePlaylists();render(box)}};
  modal('',render);render($('#mbox'))}

/* ───────── PLAYLISTS ───────── */
async function loadPlaylists(){const d=await Store.getKv('playlists');PL.items=d&&Array.isArray(d.items)?d.items.filter(p=>p&&p.id&&Array.isArray(p.ids)):[];PL.loaded=true;if(!PL.sel||!PL.items.find(p=>p.id===PL.sel))PL.sel=PL.items[0]?PL.items[0].id:null;if(S.view==='playlists')renderPlaylists()}
let plT;function savePlaylists(){clearTimeout(plT);plT=setTimeout(()=>Store.setKv('playlists',{items:PL.items}),400);if(S.view==='playlists')renderPlaylists()}
function renderPlaylists(){const list=$('#plList'),view=$('#plView');
  if(!PL.items.find(x=>x.id===PL.sel))PL.sel=PL.items[0]?PL.items[0].id:null;
  list.innerHTML=PL.items.length?PL.items.map(p=>`<button class="pli${p.id===PL.sel?' on':''}" data-pl="${esc(p.id)}" type="button"><span>${esc(p.name)}</span><small>${p.ids.filter(findMeta).length}</small></button>`).join(''):'<p class="status">No playlists yet.</p>';
  const p=PL.items.find(x=>x.id===PL.sel);
  if(!p){view.innerHTML='<h3>Make your first playlist</h3><p class="status">Type a name above, then add comics from your Library with the ⋯ button on any cover. Playlists play comic after comic, like a binge-watch.</p>';return}
  const metas=p.ids.map(findMeta).filter(Boolean);
  view.innerHTML=`<h3>${esc(p.name)}</h3><p class="status">${metas.length} comic${metas.length===1?'':'s'}</p>
    <div class="pl-actions"><button class="btn hot" data-pa="play" type="button"${metas.length?'':' disabled'}>▶ Play all</button><button class="btn ghost" data-pa="rename" type="button">Rename</button><button class="btn ghost" data-pa="del" type="button">Delete playlist</button></div>
    ${metas.length?`<div class="grid">${metas.map((m,i)=>`<div class="plitem"><span class="num">${i+1}</span><button class="rm" data-rm="${esc(m.id)}" type="button" aria-label="Remove ${esc(m.title)} from playlist">✕</button>${cardHtml(m,i)}</div>`).join('')}</div>`:'<p class="status">Empty. Add comics from your Library using the ⋯ button.</p>'}`;
  hydrateCovers(view)}
function renameDialog(p){modal(`<h3>Rename playlist</h3><form id="rnF" class="plform"><input type="text" id="rnN" maxlength="40" value="${esc(p.name)}" aria-label="Playlist name"><button class="btn" type="submit">Save</button></form>`,box=>{
  $('#rnF',box).onsubmit=e=>{e.preventDefault();const n=$('#rnN',box).value.trim();if(n){p.name=n.slice(0,40);savePlaylists()}closeModal()}})}
function playPlaylist(p){const q=p.ids.map(findMeta).filter(Boolean);if(!q.length)return;openFromLibrary(q[0],{queue:q,qi:0})}

/* ───────── PROFILE CHIP ───────── */
function renderWho(){const w=$('#who');w.textContent='';
  if(STANDALONE){const mk0=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e};const a=mk0('span','av');a.textContent='📱';const t=mk0('span','wt'),b=mk0('b'),s=mk0('small');b.textContent='My phone';s.textContent='Library saved on this phone';t.append(b,s);w.append(a,t);return}const mk=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e};
  if(C.ok&&C.me){const img=mk('img');img.alt='';img.src=C.me.avatarUrl;w.appendChild(img)}else{const a=mk('span','av');a.textContent=C.ok?'✓':'?';w.appendChild(a)}
  const t=mk('span','wt'),b=mk('b'),s=mk('small');b.textContent=C.ok?((C.me&&C.me.name)||'You'):'Guest';
  s.textContent=C.ok?(C.canUpload?'Library synced to your Claude account':'Account connected · library on this device'):'Library saved on this device';t.append(b,s);w.appendChild(t)}

/* ───────── LOBBY ───────── */
const unsavedUpload=()=>!S.cid&&!S.demo&&S.pages.length>0;
function askLeave(next){modal('<h3>Leave without starting?</h3><p>This upload isn\u2019t in your library yet. If you leave now it will be discarded.</p><div class="row"><button class="btn ghost" id="lvS" type="button">Stay</button><button class="btn hot" id="lvG" type="button">Leave</button></div>',box=>{$('#lvS',box).onclick=closeModal;$('#lvG',box).onclick=()=>{closeModal();next()}})}
function enterLobby(){S.kindPref=$('#kindSel').value;S.langPref=$('#langSel').value;S.saveOn=$('#saveChk').checked;if(S.kindPref!=='auto')S.kind=S.kindPref;
  $('#langSel2').value=S.langPref;go('lobby');$('#lobbyTitle').textContent=S.demo?'Demo comic':(S.fileTitle||'Preparing your movie');renderStrip();renderGenre();renderCast();setSaveStat('');
  const lo=$('#status');lo.textContent=S.demo?'Demo comic loaded. It\u2019s already scripted, so no AI reading is needed.':`${S.pages.length} page${S.pages.length>1?'s':''} ready${S.tall?' (long vertical strip, split into slices)':''}. Claude will read page 1 first, then keep reading ahead while the movie plays.`;
  $('#analyzeBtn').hidden=S.demo;$('#analyzeBtn').disabled=false;$('#startBtn').hidden=!S.demo;$('#redubBtn').hidden=true;$('#langSel2').disabled=S.demo}
function renderStrip(){$('#strip').innerHTML=S.pages.slice(0,80).map((p,i)=>`<div class="th"><img src="${esc(p.url)}" alt="Page ${i+1}"><s class="${esc(p.state||'')}"></s><small>${i+1}</small></div>`).join('')+(S.pages.length>80?`<div class="th"><small>+${S.pages.length-80}</small></div>`:'')}
function renderGenre(){const b=$('#genreBox');if(!S.genre){b.innerHTML='<p class="status">Nothing yet. Press “Read the comic”.</p>';return}
  const P=PRESETS[S.preset]||PRESETS.drama;document.documentElement.style.setProperty('--accent',P.accent);
  const tr=S.srcLang&&S.lang&&S.srcLang.slice(0,2)!==S.lang.slice(0,2);
  b.innerHTML=`<div class="genre">${esc(S.genre)}</div><p class="status" style="margin:4px 0 0">${esc(S.title||'')}</p><div class="pchips"><span class="pchip">${esc(kindLabel(S.kind))}</span><span class="pchip">Score: ${esc(P.label)}</span><span class="pchip">${S.srcLang?`Detected: ${esc(langName(S.srcLang))}`:`Language: ${esc(langName(S.lang))}`}</span>${tr?`<span class="pchip">Dubbed in ${esc(langName(S.lang))}</span>`:''}<span class="pchip">Reads ${S.dir==='rtl'?'right → left':'left → right'}</span></div>`;
  if(S.pages[0]&&S.pages[0].a&&S.pages[0].a.panels){$('#startBtn').hidden=false;$('#analyzeBtn').hidden=true;if(!S.demo){$('#redubBtn').hidden=$('#langSel2').value===S.langPref}}}
function renderCast(){const list=Object.values(S.cast);for(const sel of['#castLobby','#castTheater']){const box=$(sel);if(!box)continue;
  if(!list.length){box.innerHTML='<p class="status">Characters appear here once the comic is read.</p>';continue}
  const lp=String(S.lang||'en').slice(0,2).toLowerCase();
  box.innerHTML=list.map(c=>{const cur=voiceFor(c),opts=VOICES.filter(v=>v.lang.toLowerCase().startsWith(lp)).concat(VOICES.filter(v=>!v.lang.toLowerCase().startsWith(lp)));
    return`<div class="cm"><i style="background:${esc(c.color)}"></i><div><b>${esc(c.name)}</b><small>${esc(c.role==='antihero'?'anti-hero':c.role)} · ${esc(c.gender)}${c.style?' · '+esc(c.style):''}</small></div><div class="cmr"><select data-c="${esc(c.name)}" aria-label="Voice for ${esc(c.name)}">${opts.map(v=>`<option value="${esc(v.voiceURI)}"${cur&&v.voiceURI===cur.voiceURI?' selected':''}>${esc(v.name)}</option>`).join('')||'<option>Default voice</option>'}</select><button type="button" data-t="${esc(c.name)}">Test</button></div>
      <div class="cmt"><label>Pitch<input type="range" min="0.3" max="1.9" step="0.05" value="${c.pitch.toFixed(2)}" data-p="${esc(c.name)}"></label><label>Speed<input type="range" min="0.6" max="1.4" step="0.05" value="${c.rate.toFixed(2)}" data-r="${esc(c.name)}"></label>${c.custom?`<button type="button" class="rst" data-x="${esc(c.name)}">Reset</button>`:''}</div></div>`}).join('')}}

/* ───────── PREFS ───────── */
let prefT;function savePrefs(){clearTimeout(prefT);prefT=setTimeout(()=>Store.setKv('prefs',{langPref:$('#langSel').value,saveOn:$('#saveChk').checked,voiceVol:S.voiceVol,musicVol:S.musicVol,speed:S.speed}),800)}
async function loadPrefs(){const p=await Store.getKv('prefs');if(!p)return;
  if(p.langPref&&LANGS.find(l=>l[0]===p.langPref)){$('#langSel').value=p.langPref}$('#saveChk').checked=p.saveOn!==false;
  if(typeof p.voiceVol==='number'){S.voiceVol=clamp(p.voiceVol,0,1);$('#vVol').value=S.voiceVol}if(typeof p.musicVol==='number'){S.musicVol=clamp(p.musicVol,0,1);$('#mVol').value=S.musicVol}
  if(p.speed&&[.85,1,1.15].includes(+p.speed)){S.speed=+p.speed;$('#spd').value=String(S.speed)}}

/* ───────── EVENTS ───────── */
function wire(){
  const opts=LANGS.map(l=>`<option value="${l[0]}">${esc(l[1])}</option>`).join('');$('#langSel').innerHTML=opts;$('#langSel2').innerHTML=opts;
  document.addEventListener('click',e=>{
    const g=e.target.closest('[data-go]');if(g&&S.view!=='theater'){const dest=g.dataset.go;if(S.view==='lobby'&&dest!=='home'&&unsavedUpload()){askLeave(()=>go(dest));return}go(dest);return}
    const rb=e.target.closest('[data-rail]');if(rb){$('#'+rb.dataset.rail).scrollBy({left:rb.dataset.d*340,behavior:'smooth'});return}
    const dots=e.target.closest('[data-act="menu"]');if(dots){e.stopPropagation();const m=findMeta(dots.closest('.card').dataset.id);if(m)cardMenu(m);return}
    const rm=e.target.closest('[data-rm]');if(rm){const p=PL.items.find(x=>x.id===PL.sel);if(p){p.ids=p.ids.filter(x=>x!==rm.dataset.rm);savePlaylists()}return}
    const card=e.target.closest('.card');if(card&&!e.target.closest('#modal')){const m=findMeta(card.dataset.id);if(m){const q=card.closest('.pl-view')?(PL.items.find(x=>x.id===PL.sel)||{ids:[]}).ids.map(findMeta).filter(Boolean):[];
      openFromLibrary(m,q.length?{queue:q,qi:Math.max(0,q.findIndex(x=>x.id===m.id))}:{})}return}
    const pli=e.target.closest('.pli');if(pli){PL.sel=pli.dataset.pl;renderPlaylists();return}
    const pa=e.target.closest('[data-pa]');if(pa){const p=PL.items.find(x=>x.id===PL.sel);if(!p)return;
      if(pa.dataset.pa==='play')playPlaylist(p);else if(pa.dataset.pa==='rename')renameDialog(p);
      else modal(`<h3>Delete playlist?</h3><p>“${esc(p.name)}” will be deleted. Your comics stay in the library.</p><div class="row"><button class="btn ghost" id="xc" type="button">Cancel</button><button class="btn hot" id="xo" type="button">Delete</button></div>`,box=>{$('#xc',box).onclick=closeModal;$('#xo',box).onclick=()=>{PL.items=PL.items.filter(x=>x.id!==p.id);PL.sel=PL.items[0]?PL.items[0].id:null;savePlaylists();closeModal()}});return}
    const t=e.target.dataset&&e.target.dataset.t;if(t&&S.cast[t]){ac();stopSpeech();speak({who:t,kind:'speech',text:'This is how I sound. Let the story begin.',emotion:'determined',intensity:2})}});
  document.addEventListener('change',e=>{const n=e.target.dataset&&e.target.dataset.c;if(n&&S.cast[n]){S.cast[n].voice=e.target.value;S.cast[n].custom=true;VO.set(n,{voice:e.target.value});toast('Saved. '+n+' will use this voice in every comic.')}});
  document.addEventListener('input',e=>{const d=e.target.dataset||{},n=d.p||d.r;if(!n||!S.cast[n])return;const c=S.cast[n];if(d.p){c.pitch=+e.target.value;VO.set(n,{pitch:c.pitch})}else{c.rate=+e.target.value;VO.set(n,{rate:c.rate})}c.custom=true});
  document.addEventListener('change',e=>{const n=e.target.dataset&&(e.target.dataset.p||e.target.dataset.r);if(n&&S.cast[n]){ac();stopSpeech();speak({who:n,kind:'speech',text:'How does this sound?',emotion:'neutral',intensity:2})}});
  document.addEventListener('click',e=>{const n=e.target.dataset&&e.target.dataset.x;if(n&&S.cast[n]){const c=S.cast[n];VO.del(n);c.custom=false;c.voice=null;if(c.auto){c.pitch=c.auto[0];c.rate=c.auto[1]}renderCast();toast(n+' reset to automatic voice')}});
  document.addEventListener('keydown',e=>{const card=e.target.closest&&e.target.closest('.card');if(card&&(e.key==='Enter'||e.key===' ')&&e.target===card){e.preventDefault();card.click()}
    if(e.target.classList&&e.target.classList.contains('rail')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();e.target.scrollBy({left:(e.key==='ArrowRight'?1:-1)*340,behavior:'smooth'})}});
  /* upload */
  const drop=$('#drop'),fileIn=$('#file');
  fileIn.addEventListener('change',()=>{if(fileIn.files.length)ingest(fileIn.files);fileIn.value=''});
  drop.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fileIn.click()}});
  ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')}));
  ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('over')}));
  drop.addEventListener('drop',e=>{if(e.dataTransfer.files.length)ingest(e.dataTransfer.files)});
  $('#demoBtn').onclick=()=>{unlockAudio();S.langPref='original';buildDemo()};
  $('#langSel').onchange=savePrefs;$('#saveChk').onchange=savePrefs;
  /* library tools */
  $('#libFilter').onclick=e=>{const b=e.target.closest('button');if(!b)return;LIB.filter=b.dataset.k;$$('#libFilter button').forEach(x=>x.classList.toggle('on',x===b));renderLibrary()};
  $('#libSearch').oninput=e=>{LIB.q=e.target.value.trim();renderLibrary()};$('#libSort').onchange=e=>{LIB.sort=e.target.value;renderLibrary()};
  $('#plForm').onsubmit=e=>{e.preventDefault();const n=$('#plName').value.trim();if(!n)return;const p={id:uid(),name:n.slice(0,40),ids:[]};PL.items.push(p);PL.sel=p.id;$('#plName').value='';savePlaylists()};
  /* lobby */
  $('#lobbyBack').onclick=()=>{const leave=()=>{resetStory();go('home')};if(unsavedUpload())askLeave(leave);else leave()};
  $('#langSel2').onchange=e=>{const v=e.target.value;if(S.pages[0]&&S.pages[0].a&&!S.demo)$('#redubBtn').hidden=v===S.langPref};
  $('#redubBtn').onclick=async()=>{S.langPref=$('#langSel2').value;$('#redubBtn').hidden=true;
    S.pages.forEach(p=>{p.a=null;p.state='idle'});S.anaP=[];S.genre='';Object.values(S.cast).forEach(c=>c.voice=null);if(S.meta&&S.saved){S.meta.langPref=S.langPref;await Store.clearAn(S.meta)}
    renderStrip();renderGenre();$('#startBtn').hidden=true;$('#analyzeBtn').hidden=false;$('#analyzeBtn').click()};
  $('#analyzeBtn').onclick=async()=>{const b=$('#analyzeBtn');b.disabled=true;b.textContent='Reading page 1…';S.saveOn=$('#saveChk').checked;
    $('#status').textContent='Claude is reading page 1: panels, speakers, emotions, genre and language…';
    if(!await getSample()){toast('AI reading isn\u2019t available in this view. Try the demo comic, or open this page inside Claude.',7000);b.disabled=false;b.textContent='Read the comic';return}
    persistCurrent();await ensureAnalysis(0);const ok=S.pages[0].state==='ok';b.textContent='Read the comic';
    if(ok){$('#status').textContent='Page 1 understood. Start whenever you like; the rest is read in the background.';renderGenre();pump()}
    else{b.disabled=false;$('#status').textContent='Page 1 could not be read. Press the button to retry.';S.anaP[0]=null;S.pages[0].state='idle';S.pages[0].a=null;renderStrip()}};
  $('#startBtn').onclick=()=>{unlockAudio();persistCurrent();startMovie({resume:false})};
  /* theater */
  $('#bPlay').onclick=()=>{ac();S.playing?pausePlay():play()};
  $('#bNL').onclick=()=>seek(nextLine);$('#bPL').onclick=()=>seek(prevLine);$('#bNP').onclick=()=>seek(nextPage);$('#bPP').onclick=()=>seek(prevPage);
  $('#vVol').oninput=e=>{S.voiceVol=+e.target.value;savePrefs()};$('#mVol').oninput=e=>{S.musicVol=+e.target.value;setMusicLevel();savePrefs()};$('#spd').onchange=e=>{S.speed=+e.target.value;savePrefs()};
  $('#bFs').onclick=()=>{const st=$('#stage');try{document.fullscreenElement?document.exitFullscreen():st.requestFullscreen()}catch(e){toast('Fullscreen isn\u2019t allowed here.')}};
  $('#bExit').onclick=()=>closeTheater();
  addEventListener('keydown',e=>{if(S.view!=='theater'||!$('#modal').hidden||/SELECT|INPUT|TEXTAREA/.test(e.target.tagName))return;
    if(e.code==='Space'){e.preventDefault();$('#bPlay').click()}else if(e.code==='ArrowRight')seek(nextLine);else if(e.code==='ArrowLeft')seek(prevLine);else if(e.code==='ArrowDown'){e.preventDefault();seek(nextPage)}else if(e.code==='ArrowUp'){e.preventDefault();seek(prevPage)}});
}

/* ───────── BOOT ───────── */
function nativeHooks(){if(STANDALONE)$('#gear').hidden=false;$('#gear').onclick=()=>openSettings(false);
  if(NATIVE){try{const AppP=Capacitor.registerPlugin('App');AppP.addListener('backButton',()=>{if(!$('#modal').hidden){closeModal();return}if(S.view==='theater'){closeTheater();return}if(S.view==='lobby'){$('#lobbyBack').click();return}if(S.view!=='home'){go('home');return}AppP.exitApp()})}catch(e){console.warn(e)}
    try{window.__keepAwake=Capacitor.registerPlugin('KeepAwake')}catch(e){}}}
(function boot(){wire();nativeHooks();renderCast();go('home');renderHome();
  loadPrefs().catch(()=>{});refreshLibrary();loadPlaylists().catch(()=>{});
  Store.init().then(async ok=>{renderWho();if(ok){await loadPrefs().catch(()=>{});await loadPlaylists().catch(()=>{});await refreshLibrary()}}).catch(()=>renderWho())})();
