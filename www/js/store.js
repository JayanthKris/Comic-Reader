'use strict';
/* ───────── STORAGE ─────────
   cloud  : the viewer's Claude account (db private subtree + assets). Pages sync across devices.
   local  : IndexedDB in this browser. Used for guests, or when account storage is not available.
   Both can hold comics at once; each comic remembers where it lives (meta.src).            */

const makeThumb=async blob=>{const b=await createImageBitmap(blob),w=260,h=Math.round(b.height*w/b.width),c=document.createElement('canvas');c.width=w;c.height=Math.min(h,420);
  c.getContext('2d').drawImage(b,0,0,w,h);return new Promise(r=>c.toBlob(r,'image/jpeg',.8))};
const plain=o=>JSON.parse(JSON.stringify(o));

/* ---- local (IndexedDB) ---- */
const L={db:null,
  open(){if(this.db)return Promise.resolve(this.db);
    return new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error('IndexedDB unavailable'));let r;try{r=indexedDB.open('comic-cinema',1)}catch(e){return rej(e)}
      r.onupgradeneeded=()=>{const d=r.result;for(const n of['comics','blobs','an','kv'])if(!d.objectStoreNames.contains(n))d.createObjectStore(n,n==='comics'?{keyPath:'id'}:undefined)};
      r.onsuccess=()=>{this.db=r.result;res(this.db)};r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('blocked'))})},
  async run(store,mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction(store,mode),s=t.objectStore(store);let out;
    try{out=fn(s)}catch(e){rej(e);return}t.oncomplete=()=>res(out&&'result' in out?out.result:out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('aborted'))})},
  range:id=>IDBKeyRange.bound(id+':',id+':\uffff'),
  list(){return this.run('comics','readonly',s=>s.getAll())},
  put(meta){return this.run('comics','readwrite',s=>s.put(plain(meta)))},
  putBlob(k,b){return this.run('blobs','readwrite',s=>s.put(b,k))},
  getBlob(k){return this.run('blobs','readonly',s=>s.get(k))},
  putAn(cid,i,a){return this.run('an','readwrite',s=>s.put(plain({i,...a}),cid+':'+i))},
  allAn(cid){return this.run('an','readonly',s=>s.getAll(this.range(cid)))},
  async del(cid){await this.run('comics','readwrite',s=>s.delete(cid));await this.run('blobs','readwrite',s=>s.delete(this.range(cid)));await this.run('an','readwrite',s=>s.delete(this.range(cid)))},
  async clearAn(cid){await this.run('an','readwrite',s=>s.delete(this.range(cid)))},
  kvGet(k){return this.run('kv','readonly',s=>s.get(k))},
  kvSet(k,v){return this.run('kv','readwrite',s=>s.put(plain(v),k))},
  async save(pages,meta,thumb,onProg){meta.src='local';await this.putBlob(meta.id+':cover',thumb);
    for(let i=0;i<pages.length;i++){await this.putBlob(meta.id+':'+i,pages[i].blob);onProg&&onProg(i+1,pages.length)}
    await this.put(meta);return meta}};

/* ---- cloud (Claude account: db + assets) ---- */
const C={ok:false,canUpload:false,uid:null,db:null,assets:null,me:null,q:Promise.resolve(),
  async init(){if(!window.claude||!window.claude.use)return false;
    const user=await window.claude.use('user');if(!user)return false;
    this.uid=await user.id();try{this.me=await user.me()}catch(e){}
    if(!this.uid)return false;this.db=await window.claude.use('db');if(!this.db)return false;
    try{this.assets=await window.claude.use('assets')}catch(e){this.assets=null}
    this.canUpload=!!this.assets;this.ok=true;return true},
  base(){return this.db.doc('data/users/'+this.uid+'/lib')},
  comics(){return this.base().collection('comics')},
  kv(){return this.base().collection('kv')},
  an(cid){return this.base().collection('an_'+cid)},
  enq(fn){const p=this.q.catch(()=>{}).then(fn);this.q=p;return p},
  async retry(fn){try{return await fn()}catch(e){if(e&&e.code==='store_unavailable'){await sleep(900);return fn()}throw e}},
  async list(){const s=await this.comics().get();return s.docs.filter(d=>d.exists).map(d=>({...d.data(),id:d.id,src:'cloud'}))},
  async save(pages,meta,thumb,onProg){const ids=[];
    try{const cv=await this.retry(()=>this.assets.upload(thumb,{type:'image/jpeg'}));ids.push(cv.id);meta.cover=cv.id;meta.pages=[];
      for(let i=0;i<pages.length;i++){const r=await this.retry(()=>this.assets.upload(pages[i].blob,{type:'image/jpeg'}));ids.push(r.id);meta.pages.push(r.id);onProg&&onProg(i+1,pages.length)}
      const m=plain({...meta,src:undefined});await this.enq(()=>this.comics().doc(meta.id).set(m))}
    catch(e){for(const id of ids){try{await this.assets.delete(id)}catch(x){}}throw e}
    meta.src='cloud';return meta},
  put(meta){const m=plain({...meta,src:undefined});return this.enq(()=>this.comics().doc(meta.id).set(m))},
  putAn(cid,i,a){const d=plain({i,...a});return this.enq(()=>this.an(cid).doc('p'+i).set(d))},
  async allAn(cid){const s=await this.an(cid).get();return s.docs.map(d=>d.data())},
  async del(meta){const s=await this.an(meta.id).get();for(const d of s.docs){try{await this.an(meta.id).doc(d.id).delete()}catch(e){}}
    await this.comics().doc(meta.id).delete();
    if(this.assets){for(const id of[meta.cover,...(meta.pages||[])]){if(id){try{await this.assets.delete(id)}catch(e){}}}}},
  async clearAn(cid){const s=await this.an(cid).get();for(const d of s.docs){try{await this.an(cid).doc(d.id).delete()}catch(e){}}},
  async kvGet(k){const s=await this.kv().doc(k).get();return s.exists?s.data():null},
  kvSet(k,v){const d=plain(v);return this.enq(()=>this.kv().doc(k).set(d))}};

/* ---- unified store ---- */
const covers=new Map();
const Store={
  async init(){try{await Promise.race([C.init(),sleep(12000).then(()=>{throw new Error('timeout')})])}catch(e){C.ok=false;console.warn('cloud unavailable',e&&e.message)}return C.ok},
  mode(){return C.ok?(C.canUpload?'cloud':'cloud-nofiles'):'local'},
  async list(){const [a,b]=await Promise.all([C.ok?C.list().catch(e=>{console.warn(e);return[]}):[],L.list().catch(()=>[])]);
    const loc=b.map(m=>({...m,src:'local'}));return[...a,...loc].sort((x,y)=>(y.lastOpened||y.createdAt||0)-(x.lastOpened||x.createdAt||0))},
  async coverUrl(meta){if(meta.src==='cloud')return meta.cover?'/_blob/'+meta.cover:'';
    if(covers.has(meta.id))return covers.get(meta.id);try{const b=await L.getBlob(meta.id+':cover');if(!b)return'';const u=URL.createObjectURL(b);covers.set(meta.id,u);return u}catch(e){return''}},
  async save(pages,meta,thumb,onProg){
    if(C.ok&&C.canUpload){try{return await C.save(pages,meta,thumb,onProg)}catch(e){console.warn('cloud save failed',e);toast('Couldn\u2019t sync to your account, so it was saved on this device instead.',6000)}}
    return L.save(pages,meta,thumb,onProg)},
  async load(meta){let an=[];const pages=[];
    if(meta.src==='cloud'){an=await C.allAn(meta.id).catch(()=>[]);meta.pages.forEach((id,i)=>{const d=(meta.dims||[])[i]||[900,1300];pages.push({url:'/_blob/'+id,blob:null,w:d[0],h:d[1],name:'p'+(i+1),a:null,state:'idle'})})}
    else{an=await L.allAn(meta.id).catch(()=>[]);for(let i=0;i<meta.count;i++){const b=await L.getBlob(meta.id+':'+i);if(!b)throw new Error('A saved page is missing on this device');const d=(meta.dims||[])[i]||[900,1300];pages.push({url:URL.createObjectURL(b),blob:b,w:d[0],h:d[1],name:'p'+(i+1),a:null,state:'idle'})}}
    for(const a of an){const pg=pages[a.i];if(pg&&a.panels){pg.a={panels:a.panels};pg.state='ok'}}
    return pages},
  saveAn(meta,i,a){if(!meta||!meta.id)return Promise.resolve();const p=meta.src==='cloud'?C.putAn(meta.id,i,a):L.putAn(meta.id,i,a);return p.catch(e=>console.warn('save analysis',e))},
  updateMeta(meta){if(!meta||!meta.id)return Promise.resolve();const p=meta.src==='cloud'?C.put(meta):L.put(meta);return p.catch(e=>console.warn('save meta',e))},
  async clearAn(meta){if(meta.src==='cloud')await C.clearAn(meta.id);else await L.clearAn(meta.id)},
  async remove(meta){if(meta.src==='cloud')await C.del(meta);else await L.del(meta.id);covers.delete(meta.id)},
  async getKv(k){try{if(C.ok){const v=await C.kvGet(k);if(v)return v}}catch(e){console.warn(e)}try{return await L.kvGet(k)}catch(e){return null}},
  async setKv(k,v){if(C.ok){try{await C.kvSet(k,v);return}catch(e){console.warn(e)}}try{await L.kvSet(k,v)}catch(e){console.warn(e)}}};

/* debounced meta/progress writer */
let metaT=null;
function queueMetaSave(){clearTimeout(metaT);metaT=setTimeout(flushMeta,2500)}
async function flushMeta(){clearTimeout(metaT);metaT=null;if(S.meta&&S.saved&&!S.demo)await Store.updateMeta(S.meta)}
