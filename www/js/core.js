'use strict';
/* ───────── helpers ───────── */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const natural=(a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true});

/* ───────── global state ───────── */
const S={pages:[],cast:{},preset:'drama',genre:'',title:'',lang:'en-US',srcLang:'',dir:'ltr',kind:'comic',
  pos:{p:0,k:0,l:-1},playing:false,tok:0,shown:-1,demo:false,anaP:[],sample:null,voiceVol:1,musicVol:.55,speed:1,int:.4,
  cam:null,pumping:false,duck:false,view:'home',prevView:'home',
  cid:null,meta:null,src:null,saved:false,queue:[],qi:0,
  langPref:'original',kindPref:'auto',saveOn:true,tall:false,fileTitle:''};

const LANGS=[['original','Original language (no translation)',''],['en','English','en-US'],['hi','हिन्दी · Hindi','hi-IN'],['ta','தமிழ் · Tamil','ta-IN'],['te','తెలుగు · Telugu','te-IN'],
 ['kn','ಕನ್ನಡ · Kannada','kn-IN'],['ml','മലയാളം · Malayalam','ml-IN'],['bn','বাংলা · Bengali','bn-IN'],['mr','मराठी · Marathi','mr-IN'],['gu','ગુજરાતી · Gujarati','gu-IN'],
 ['pa','ਪੰਜਾਬੀ · Punjabi','pa-IN'],['ur','اردو · Urdu','ur-PK'],['es','Español · Spanish','es-ES'],['fr','Français · French','fr-FR'],['de','Deutsch · German','de-DE'],
 ['it','Italiano · Italian','it-IT'],['pt','Português · Portuguese','pt-BR'],['ru','Русский · Russian','ru-RU'],['ja','日本語 · Japanese','ja-JP'],['ko','한국어 · Korean','ko-KR'],
 ['zh','中文 · Chinese','zh-CN'],['ar','العربية · Arabic','ar-SA'],['id','Bahasa Indonesia','id-ID'],['tr','Türkçe · Turkish','tr-TR'],['th','ไทย · Thai','th-TH'],['vi','Tiếng Việt · Vietnamese','vi-VN']];
const langName=code=>{const c=String(code||'').slice(0,2).toLowerCase(),f=LANGS.find(l=>l[0]===c);return f?f[1].split('·').pop().trim():(code||'Unknown')};

/* ───────── toast & modal ───────── */
let toastT;
function toast(m,ms=4200){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);if(ms>0)toastT=setTimeout(()=>t.classList.remove('on'),ms)}
function hideToast(){$('#toast').classList.remove('on')}
function modal(html,mount){$('#mbox').innerHTML=html;$('#modal').hidden=false;if(mount)mount($('#mbox'));const f=$('#mbox button,#mbox input');if(f)f.focus()}
function closeModal(){$('#modal').hidden=true;$('#mbox').innerHTML=''}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden)closeModal()});
document.addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});

/* ───────── router ───────── */
const VIEWS=['home','library','playlists','lobby','theater'];
const onView={};
function go(v){if(S.view!=='theater'&&S.view!=='lobby')S.prevView=S.view;S.view=v;
  VIEWS.forEach(x=>{const el=$('#v-'+x);el.hidden=x!==v;if(x===v){el.classList.remove('enter');void el.offsetWidth;el.classList.add('enter')}});
  document.body.classList.toggle('in-theater',v==='theater');
  if(window.__keepAwake){try{v==='theater'?window.__keepAwake.keepAwake():window.__keepAwake.allowSleep()}catch(e){}}
  $$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.go===v||(v==='lobby'&&b.dataset.go==='home')));
  window.scrollTo(0,0);if(onView[v])onView[v]()}

window.addEventListener('error',e=>{console.warn('App error:',e.message)});
window.addEventListener('unhandledrejection',e=>{console.warn('Unhandled:',e.reason)});
