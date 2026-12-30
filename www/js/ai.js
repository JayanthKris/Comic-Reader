'use strict';
/* ───────── Standalone (phone app) mode ─────────
   Inside Claude the page asks Claude directly. As an installed app there is no Claude runtime,
   so pages are read with the user's own API key: Google Gemini (free tier) or Anthropic.      */
const NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const STANDALONE=!(window.claude&&window.claude.use);
const AIKEY={
  get(){try{return Object.assign({provider:'gemini',model:'',key:''},JSON.parse(localStorage.getItem('cc_ai')||'{}'))}catch(e){return{provider:'gemini',model:'',key:''}}},
  set(v){try{localStorage.setItem('cc_ai',JSON.stringify(v))}catch(e){}}};
const DEFAULT_MODEL={gemini:'gemini-flash-latest',anthropic:'claude-sonnet-5-5'};
async function b64(blob){const buf=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=0x8000)s+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));return btoa(s)}
async function postJSON(url,headers,body){
  const H=NATIVE&&window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.CapacitorHttp;
  if(H){const r=await H.post({url,headers,data:body,connectTimeout:30000,readTimeout:180000});let d=r.data;if(typeof d==='string'){try{d=JSON.parse(d)}catch(e){}}return{status:r.status,json:d}}
  const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body)});let d=null;try{d=await r.json()}catch(e){}return{status:r.status,json:d}}
function aiError(status,j){const msg=(j&&(j.error&&(j.error.message||j.error)||j.message))||('HTTP '+status);const e=new Error(String(msg).slice(0,240));
  if(status===429)e.code='rate_limited';else if(status===401||status===403||(status===400&&/api key|API_KEY/i.test(String(msg))))e.code='bad_key';e.status=status;return e}
async function standaloneSample(prompt,opts){const c=AIKEY.get();if(!c.key)throw Object.assign(new Error('Add your AI key in Settings first.'),{code:'no_key'});
  const model=(c.model||DEFAULT_MODEL[c.provider]).trim(),imgs=[];for(const im of(opts&&opts.images||[]))imgs.push(await b64(im));
  if(c.provider==='anthropic'){
    const content=[...imgs.map(d=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data:d}})),{type:'text',text:prompt}];
    const r=await postJSON('https://api.anthropic.com/v1/messages',{'x-api-key':c.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true','content-type':'application/json'},{model,max_tokens:12000,messages:[{role:'user',content}]});
    if(r.status>=300)throw aiError(r.status,r.json);const t=((r.json&&r.json.content)||[]).map(x=>x.text||'').join('');if(!t)throw new Error('The AI returned an empty answer');return{text:t,truncated:r.json.stop_reason==='max_tokens'}}
  const parts=[{text:prompt},...imgs.map(d=>({inline_data:{mime_type:'image/jpeg',data:d}}))];
  const r=await postJSON(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{'x-goog-api-key':c.key,'Content-Type':'application/json'},
    {contents:[{role:'user',parts}],generationConfig:{temperature:.4,maxOutputTokens:16000,responseMimeType:'application/json'}});
  if(r.status>=300)throw aiError(r.status,r.json);const cand=r.json&&r.json.candidates&&r.json.candidates[0];
  const t=cand&&cand.content&&cand.content.parts?cand.content.parts.map(x=>x.text||'').join(''):'';
  if(!t)throw new Error(cand&&cand.finishReason?('The AI stopped: '+cand.finishReason):'The AI returned an empty answer');return{text:t,truncated:cand.finishReason==='MAX_TOKENS'}}
standaloneSample.limits=async()=>({images:true});

function openSettings(needKey){const c=AIKEY.get();
  modal(`<h3>${needKey?'One quick setup':'Settings'}</h3>
  <p class="status">To read your comics, the app needs an AI key. <b>Google Gemini has a free tier</b>, so you can use this app for free. Your key stays on this phone and is only sent to the AI provider you pick.</p>
  <div class="opts" style="grid-template-columns:1fr">
    <label>AI provider<select id="stProv"><option value="gemini">Google Gemini (free tier available)</option><option value="anthropic">Anthropic Claude (paid API key)</option></select></label>
    <label>API key<input type="password" id="stKey" autocomplete="off" placeholder="Paste your key here" value="${esc(c.key)}"></label>
    <label>Model <span style="opacity:.7">(leave empty for the default)</span><input type="text" id="stModel" placeholder="${esc(DEFAULT_MODEL[c.provider])}" value="${esc(c.model)}"></label>
  </div>
  <p class="status"><a id="stLink" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Get a free Gemini key →</a></p>
  <p class="status" id="stMsg" role="status"></p>
  <div class="row"><button class="btn ghost" id="stTest" type="button">Test key</button><button class="btn" id="stSave" type="button">Save</button></div>`,box=>{
    const prov=$('#stProv',box),link=$('#stLink',box),model=$('#stModel',box);prov.value=c.provider;
    const sync=()=>{link.textContent=prov.value==='gemini'?'Get a free Gemini key →':'Get an Anthropic API key →';link.href=prov.value==='gemini'?'https://aistudio.google.com/apikey':'https://console.anthropic.com/settings/keys';model.placeholder=DEFAULT_MODEL[prov.value]};
    prov.onchange=sync;sync();
    const read=()=>({provider:prov.value,key:$('#stKey',box).value.trim(),model:model.value.trim()});
    $('#stTest',box).onclick=async()=>{const v=read(),m=$('#stMsg',box);if(!v.key){m.textContent='Paste a key first.';return}m.textContent='Testing…';const old=AIKEY.get();AIKEY.set(v);
      try{const r=await standaloneSample('Reply with exactly this JSON and nothing else: {"ok":true}',{images:[]});m.textContent=/ok/.test(r.text)?'✓ Works! The AI answered.':'The AI answered, but unexpectedly: '+r.text.slice(0,80)}catch(e){m.textContent='✗ '+(e.code==='bad_key'?'That key was rejected: ':'')+(e.message||e)}AIKEY.set(old)};
    $('#stSave',box).onclick=()=>{const v=read();AIKEY.set(v);closeModal();toast(v.key?'Saved. You can read comics now.':'Saved without a key.');S.sample=null}})}
