/* BNTV Touch — shared helpers: Firebase, image storage in Firestore, local cache */
(function(){
'use strict';
const CFG=window.BNTV_FIREBASE||null;
const KV={db:null,
  open(){return new Promise(r=>{try{const q=indexedDB.open('bntv-touch-v2',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{this.db=q.result;r()};q.onerror=()=>r()}catch(e){r()}})},
  get(k){return new Promise(r=>{if(!this.db)return r(null);const q=this.db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)})},
  set(k,v){return new Promise(r=>{if(!this.db)return r();const t=this.db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=r;t.onerror=r})}};
const Cloud={on:false,db:null,auth:null,imgs:new Map(),up:new Set(),
  init(withAuth){if(!(CFG&&CFG.apiKey&&window.firebase))return false;
    try{if(!firebase.apps.length)firebase.initializeApp(CFG);this.db=firebase.firestore();try{this.db.settings({experimentalAutoDetectLongPolling:true,merge:true})}catch(e){}
      if(withAuth)this.auth=firebase.auth();this.on=true}catch(e){console.warn(e)}return this.on},
  async mapStr(o,fn){if(typeof o==='string')return fn(o);if(Array.isArray(o)){const r=[];for(const v of o)r.push(await this.mapStr(v,fn));return r}
    if(o&&typeof o==='object'){const r={};for(const k of Object.keys(o))r[k]=await this.mapStr(o[k],fn);return r}return o},
  async sha(t){const b=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(t));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,28)},
  /* upload data: images to /images/{hash}, replace with 'fsimg:hash' */
  async toCloud(o){return this.mapStr(o,async v=>{if(!v.startsWith('data:image'))return v;const id=await this.sha(v);
    if(!this.up.has(id)){const ref=this.db.collection('images').doc(id);const sn=await ref.get();if(!sn.exists)await ref.set({d:v});this.up.add(id)}
    this.imgs.set(id,v);return 'fsimg:'+id})},
  async img(id){if(this.imgs.has(id))return this.imgs.get(id);let v=await KV.get('img:'+id);
    if(!v){const sn=await this.db.collection('images').doc(id).get();v=sn.exists?sn.data().d:null;if(v)KV.set('img:'+id,v)}
    if(v)this.imgs.set(id,v);return v},
  async fromCloud(o){return this.mapStr(o,async v=>v.startsWith('fsimg:')?((await this.img(v.slice(6)))||''):v)}
};
/* shrink an image file to a JPEG data URL below ~850 KB (Firestore doc limit is 1 MB) */
function fileToImage(file,max=1600){return new Promise(res=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{
  let k=Math.min(1,max/Math.max(im.width,im.height)),q=.85,out='';const c=document.createElement('canvas');
  for(let i=0;i<8;i++){c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);if(out.length<850000)break;k*=.82;q=Math.max(.55,q-.06)}
  res(out)};im.onerror=()=>res(null);im.src=fr.result};fr.onerror=()=>res(null);fr.readAsDataURL(file)})}
window.BNCore={CFG,KV,Cloud,fileToImage};
})();
