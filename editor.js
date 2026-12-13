/* BNTV Touch — editor site: prepare episodes on phone/computer, then «نشر إلى الشاشة» */
(function(){
'use strict';
const {CFG,KV,Cloud,fileToImage}=BNCore;
const CL=window.BNTV_CLOUDINARY||null;
const $=(s,r=document)=>r.querySelector(s);
const app=$('#app');
const uid=()=>Math.random().toString(36).slice(2,10);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const M=window.LIBYA_MAP;
const SW=[['red','#FE2132','أحمر'],['cyan','#00B6D3','سماوي'],['orange','#FF6038','برتقالي'],['cream','#EBECDC','كريمي'],['dark','#2B111B','عنابي']];
const TYPES={news:['📰','خبر'],number:['🔢','رقم'],map:['📍','خريطة'],comments:['💬','تعليقات']};
const TCOL={news:'#FE2132',number:'#FF6038',map:'#00B6D3',comments:'#3a1824'};
let S={eps:[],cur:null,open:null,user:null,status:''};
let full=null,prev=null,saveT=null,dirty=new Set();
const EP=()=>S.eps.find(e=>e.id===S.cur);
function toast(t,ms=2600){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),ms)}
function setSt(t){S.status=t;const e=$('#st');if(e)e.textContent=t}
function ask(msg,yes='نعم'){return new Promise(r=>{const d=document.createElement('div');d.className='modal';d.innerHTML=`<div class="box"><p style="font-size:18px;font-weight:600">${esc(msg)}</p><div class="row"><button class="btn pri" data-y>${yes}</button><button class="btn" data-n>إلغاء</button></div></div>`;document.body.appendChild(d);
  d.onclick=e=>{if(e.target.closest('[data-y]')){d.remove();r(true)}else if(e.target.closest('[data-n]')||e.target===d){d.remove();r(false)}}})}
function askText(title,hint){return new Promise(r=>{const d=document.createElement('div');d.className='modal';d.innerHTML=`<div class="box"><p style="font-size:18px;font-weight:600">${esc(title)}</p><p class="hint">${esc(hint)}</p><textarea rows="8"></textarea><div class="row"><button class="btn pri" data-y>إضافة</button><button class="btn" data-n>إلغاء</button></div></div>`;document.body.appendChild(d);setTimeout(()=>$('textarea',d).focus(),50);
  d.onclick=e=>{if(e.target.closest('[data-y]')){const v=$('textarea',d).value;d.remove();r(v)}else if(e.target.closest('[data-n]')){d.remove();r(null)}}})}
const lines=t=>String(t||'').split(/\r?\n/).map(x=>x.trim().replace(/^(?:[-–•*]+|\d{1,2}[.)\-–])\s*/,'')).filter(Boolean);
function pickImage(){return new Promise(r=>{const i=$('#pick');i.value='';i.onchange=async()=>{const f=i.files[0];if(!f)return r(null);toast('⏳ جارٍ تجهيز الصورة…');r(await fileToImage(f))};i.click()})}
const today=()=>new Date().toLocaleDateString('ar-LY',{day:'numeric',month:'long',numberingSystem:'latn'});
function newEp(name){return {id:uid(),name:name||('حلقة '+today()),side:'right',cards:[]}}
function newCard(t){
  if(t==='news')return {id:uid(),type:'news',tag:'',title:'',body:'',img:null,color:'red'};
  if(t==='number')return {id:uid(),type:'number',tag:'الرقم',title:'',prefix:'',value:0,decimals:0,suffix:'',unit:'',prev:'',prevLabel:''};
  if(t==='map')return {id:uid(),type:'map',tag:'الخريطة',title:'',pins:[]};
  if(t==='comments')return {id:uid(),type:'comments',tag:'تفاعل الجمهور',title:'ماذا قال المتابعون؟',post:'',page:'تلفزيون بنغازي',img:null,comments:[]};
}
/* ---------- cloud ---------- */
function touch(){const e=EP();if(!e)return;dirty.add(e.id);setSt('✎ تعديلات غير محفوظة');clearTimeout(saveT);saveT=setTimeout(push,1500);schedulePreview()}
async function push(){if(!S.user)return;const ids=[...dirty];dirty.clear();
  try{setSt('⏳ جارٍ الحفظ…');for(const id of ids){const e=S.eps.find(x=>x.id===id);if(!e)continue;const c=await Cloud.toCloud(e);
      await Cloud.db.collection('episodes').doc(id).set({name:e.name,json:JSON.stringify(c),updated:Date.now()})}setSt('✓ محفوظ')}
  catch(err){ids.forEach(i=>dirty.add(i));setSt('⚠ تعذّر الحفظ — إعادة المحاولة…');clearTimeout(saveT);saveT=setTimeout(push,5000)}}
async function load(){setSt('⏳ جارٍ التحميل…');
  try{const q=await Cloud.db.collection('episodes').orderBy('updated','desc').get();const eps=[];
    for(const d of q.docs){try{const e=await Cloud.fromCloud(JSON.parse(d.data().json));e.id=d.id;eps.push(e)}catch(x){}}
    if(!eps.length){const e=newEp();eps.push(e);dirty.add(e.id)}
    S.eps=eps;S.cur=(eps.find(e=>e.id===localStorage.getItem('bn-cur'))||eps[0]).id;setSt('✓ متصل');render();if(dirty.size)push()}
  catch(e){setSt('⚠ تعذّر الاتصال');toast('تعذّر تحميل الحلقات: '+(e.message||e),5000);render()}}
async function publish(){const e=EP();if(!e)return;if(!e.cards.length)return toast('أضف بطاقة واحدة على الأقل');
  if(!await ask(`نشر «${e.name}» إلى الشاشة الآن؟ سيستبدل ما يُعرض عليها.`,'📡 نشر'))return;
  try{toast('⏳ جارٍ النشر…',8000);dirty.add(e.id);await push();const c=await Cloud.toCloud({side:e.side,cards:e.cards});
    await Cloud.db.collection('screen').doc('current').set({epId:e.id,name:e.name,json:JSON.stringify(c),version:Date.now(),by:(S.user&&S.user.email)||''});
    toast('📡 تم النشر — ستظهر على الشاشة خلال ثوانٍ',4000)}catch(err){toast('تعذّر النشر: '+(err.message||err),5000)}}
/* ---------- preview ---------- */
let pvT=null;
function schedulePreview(){clearTimeout(pvT);pvT=setTimeout(()=>{const e=EP();if(prev)prev.set({side:e.side,cards:e.cards});if(full)full.w.set({side:e.side,cards:e.cards})},500)}
function mountPreview(){const h=$('#pv');if(!h)return;if(prev){prev.destroy();prev=null}const e=EP();prev=BNWall.mount(h,{side:e.side,emptyText:'أضف بطاقات لتظهر هنا'});prev.set({side:e.side,cards:e.cards})}
function openFull(){const e=EP();const d=document.createElement('div');d.className='full';d.innerHTML='<div class="hostp"></div><button class="btn pri xx">✕ إغلاق المعاينة</button>';document.body.appendChild(d);
  const w=BNWall.mount($('.hostp',d),{side:e.side});w.set({side:e.side,cards:e.cards});full={d,w};$('.xx',d).onclick=()=>{w.destroy();d.remove();full=null};
  try{d.requestFullscreen&&d.requestFullscreen().catch(()=>{})}catch(x){}}
/* ---------- views ---------- */
function F(label,k,o={}){const v=getK(k);const val=v==null?'':v;
  return `<label class="f">${label}${o.ta?`<textarea data-k="${k}" rows="${o.rows||3}" ${o.ph?`placeholder="${esc(o.ph)}"`:''}>${esc(val)}</textarea>`:`<input data-k="${k}" ${o.num?'data-num="1" inputmode="decimal"':''} value="${esc(val)}" ${o.ph?`placeholder="${esc(o.ph)}"`:''}>`}</label>`}
function getK(k){return k.split('.').reduce((o,x)=>o==null?o:o[x],EP())}
function setK(k,v){const ks=k.split('.');let o=EP();for(let i=0;i<ks.length-1;i++)o=o[ks[i]];o[ks[ks.length-1]]=v}
function imgF(k){const v=getK(k);return `<div class="img"><div class="th" style="${v?`background-image:url('${v}');border-style:solid`:''}">${v?'':'بلا صورة'}</div><div class="row"><button class="btn sm" data-a="img" data-k="${k}">🖼 ${v?'تغيير':'اختيار'} صورة</button>${v?`<button class="btn sm dn" data-a="imgdel" data-k="${k}">حذف</button>`:''}</div></div>`}
function vidF(i){const c=EP().cards[i];const v=c.video;
  if(!CL||!CL.cloud||!CL.preset)return `<p class="hint">🎬 رفع الفيديو غير مُفعّل بعد.</p>`;
  if(up[c.id])return `<div class="vid"><div class="pg"><i style="width:${Math.round(up[c.id]*100)}%"></i></div><span class="hint">⏳ جارٍ رفع الفيديو… ${Math.round(up[c.id]*100)}%</span></div>`;
  if(v&&v.src)return `<div class="vid"><video src="${esc(v.src)}" muted playsinline controls preload="metadata"></video><div class="row"><span class="hint">🎬 فيديو ${v.dur?Math.round(v.dur)+' ثانية':''} — يعمل بملء الشاشة بالصوت عند فتح البطاقة</span><button class="btn sm dn" data-a="viddel" data-i="${i}">حذف الفيديو</button></div></div>`;
  return `<div class="row"><button class="btn sm" data-a="vid" data-i="${i}">🎬 إضافة فيديو</button><span class="hint">MP4 أو MOV، حتى 100 ميغابايت</span></div>`}
const up={};
function uploadVideo(file,onProg){return new Promise((res,rej)=>{const fd=new FormData();fd.append('file',file);fd.append('upload_preset',CL.preset);
  const x=new XMLHttpRequest();x.open('POST',`https://api.cloudinary.com/v1_1/${CL.cloud}/video/upload`);x.upload.onprogress=e=>e.lengthComputable&&onProg(e.loaded/e.total);
  x.onload=()=>{let r={};try{r=JSON.parse(x.responseText)}catch(e){}if(x.status>=300||!r.secure_url)rej((r.error&&r.error.message)||('HTTP '+x.status));else res(r)};x.onerror=()=>rej('لا يوجد اتصال');x.send(fd)})}
function pickVideo(){return new Promise(r=>{const i=document.createElement('input');i.type='file';i.accept='video/*';i.onchange=()=>r(i.files[0]||null);i.click()})}
function swF(k){const v=getK(k)||'red';return `<div class="sw">${SW.map(([id,c,n])=>`<button title="${n}" class="${v===id?'on':''}" style="background:${c}" data-a="sw" data-k="${k}" data-v="${id}"></button>`).join('')}</div>`}
function summary(c){if(c.type==='news')return (c.video?'🎬 ':'')+(c.title||'خبر بلا عنوان');if(c.type==='number')return (c.title||'رقم')+' — '+(c.value||0);if(c.type==='map')return (c.title||'خريطة')+` (${(c.pins||[]).length} نقاط)`;return (c.post||c.title||'تعليقات')+` (${(c.comments||[]).length})`}
function cardBody(c,i){const p=`cards.${i}`;
  if(c.type==='news')return `<div class="g2">${F('التصنيف',p+'.tag',{ph:'محلي، رياضة…'})}<label class="f">لون البطاقة${swF(p+'.color')}</label></div>${F('العنوان',p+'.title',{ta:1,rows:2})}${F('التفاصيل (تظهر عند فتح البطاقة — لا تظهر مع الفيديو)',p+'.body',{ta:1,rows:3})}${imgF(p+'.img')}${vidF(i)}`;
  if(c.type==='number')return `${F('العنوان',p+'.title',{ta:1,rows:2})}<div class="g4">${F('قبل الرقم',p+'.prefix',{ph:'$'})}${F('الرقم',p+'.value',{num:1})}${F('بعد الرقم',p+'.suffix',{ph:'%'})}${F('خانات عشرية',p+'.decimals',{num:1})}</div>${F('الوحدة / الوصف',p+'.unit',{ph:'طالب وطالبة'})}<div class="g2">${F('رقم للمقارنة (اختياري)',p+'.prev',{num:1})}${F('اسم المقارنة',p+'.prevLabel',{ph:'العام الماضي'})}</div>${F('التصنيف الصغير',p+'.tag')}`;
  if(c.type==='map')return `${F('عنوان الخريطة',p+'.title')}<p class="hint">المس الخريطة لإضافة نقطة، واسحب النقطة لتغيير مكانها — أو اختر مدينة:</p>
    <select data-a2="city" data-i="${i}"><option value="">＋ إضافة مدينة…</option>${M.cities.map(x=>`<option>${x.n}</option>`).join('')}</select>
    <div class="mapb" data-map="${i}"><svg viewBox="0 0 ${M.w} ${M.h}">${M.neigh.map(n=>`<path class="nb" d="${n.d}"/>`).join('')}<path class="ly" d="${M.libya}"/></svg>${(c.pins||[]).map((q,j)=>`<div class="pn" data-pin="${j}" style="left:${q.x*100}%;top:${q.y*100}%;--c:${(SW.find(s=>s[0]===q.color)||SW[0])[1]}"><i></i>${q.n?`<span>${esc(q.n)}</span>`:''}</div>`).join('')}</div>
    ${(c.pins||[]).map((q,j)=>`<div class="pin" id="pin-${i}-${j}"><div class="row" style="justify-content:space-between"><b>نقطة ${j+1}</b><button class="btn sm dn" data-a="pindel" data-i="${i}" data-j="${j}">حذف</button></div>
      <div class="g2">${F('اسم المكان',`${p}.pins.${j}.n`)}${F('عنوان البطاقة',`${p}.pins.${j}.t`)}</div>${F('التفاصيل',`${p}.pins.${j}.b`,{ta:1,rows:2})}${swF(`${p}.pins.${j}.color`)}</div>`).join('')}`;
  if(c.type==='comments')return `${F('عنوان الفقرة',p+'.title')}${F('نص المنشور',p+'.post',{ta:1,rows:2})}<div class="g2">${F('اسم الصفحة',p+'.page')}${F('التصنيف الصغير',p+'.tag')}</div>${imgF(p+'.img')}
    <p class="hint">التعليقات تظهر على الشاشة واحداً بعد الآخر بكل لمسة. انقلها كما كتبها أصحابها.</p>
    ${(c.comments||[]).map((m,j)=>`<div class="cm"><input data-k="${p}.comments.${j}.n" value="${esc(m.n)}" placeholder="الاسم"><input data-k="${p}.comments.${j}.l" data-num="1" inputmode="numeric" value="${esc(m.l)}" placeholder="إعجابات"><button class="btn sm dn" data-a="cmdel" data-i="${i}" data-j="${j}">✕</button><textarea data-k="${p}.comments.${j}.t" placeholder="نص التعليق">${esc(m.t)}</textarea></div>`).join('')}
    <div class="row"><button class="btn sm" data-a="cmadd" data-i="${i}">＋ تعليق</button><button class="btn sm" data-a="cmbulk" data-i="${i}">📋 لصق عدة تعليقات</button></div>`;
}
function render(){
  if(!S.user)return renderLogin();
  const e=EP();if(!e){app.innerHTML='<div class="login"><p>…</p></div>';return}
  const n=e.cards.length;
  app.innerHTML=`<div class="top"><div class="in"><div class="mk"></div><div><h1>موقع تحرير الشاشة</h1><small>تلفزيون بنغازي — BNTV Touch</small></div><span class="sp"></span><span class="st" id="st">${esc(S.status)}</span><button class="btn sm" data-a="logout">خروج</button></div></div>
  <div class="wrap">
   <div class="sec"><h2>الحلقة</h2><div class="box"><div class="row"><select data-a2="ep" style="flex:1;min-width:160px">${S.eps.map(x=>`<option value="${x.id}" ${x.id===e.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
      <button class="btn sm" data-a="epnew">＋ جديدة</button><button class="btn sm" data-a="epdup">⧉ نسخ</button><button class="btn sm dn" data-a="epdel" ${S.eps.length<2?'disabled':''}>🗑</button></div>
      <div class="g2" style="margin-top:10px"><label class="f">اسم الحلقة<input data-epname value="${esc(e.name)}"></label><label class="f">المذيع يقف على
      <select data-a2="side"><option value="right" ${e.side!=='left'?'selected':''}>يمين الشاشة</option><option value="left" ${e.side==='left'?'selected':''}>يسار الشاشة</option></select></label></div></div></div>
   <div class="lay">
    <div class="sec stick"><h2>المعاينة — كما ستظهر على الشاشة (المسها لتجربتها)</h2><div class="prev"><div class="hostp" id="pv"></div></div>
      <div class="row" style="margin-top:10px"><button class="btn" data-a="full">⛶ معاينة بملء الشاشة</button><span class="hint">${n}/${BNWall.MAXC} بطاقات — الأولى هي البطاقة الكبيرة</span></div></div>
    <div class="sec"><h2>البطاقات</h2><div class="cards">${e.cards.map((c,i)=>`<div class="cd ${S.open===c.id?'op':''}" id="cd-${c.id}"><div class="cdh"><span class="n" style="background:${TCOL[c.type]}">${i+1}</span><div class="t" data-a="tog" data-id="${c.id}"><b>${TYPES[c.type][0]} ${TYPES[c.type][1]}${i===0?' · البطاقة الكبيرة':''}</b><span>${esc(summary(c))}</span></div>
        <button class="btn sm" data-a="up" data-i="${i}" ${i===0?'disabled':''}>▲</button><button class="btn sm" data-a="down" data-i="${i}" ${i===n-1?'disabled':''}>▼</button><button class="btn sm dn" data-a="del" data-i="${i}">🗑</button></div>
        ${S.open===c.id?`<div class="cdb">${cardBody(c,i)}</div>`:''}</div>`).join('')}</div>
      ${n<BNWall.MAXC?`<div class="sec"><h2>إضافة بطاقة</h2><div class="add">${Object.keys(TYPES).map(t=>`<button data-a="add" data-t="${t}"><i>${TYPES[t][0]}</i>${TYPES[t][1]}</button>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-a="bulk">📋 لصق عدة عناوين أخبار دفعة واحدة</button></div>`:`<p class="hint" style="margin-top:10px">وصلت إلى الحد الأقصى (${BNWall.MAXC} بطاقات) — احذف بطاقة لإضافة أخرى.</p>`}
    </div>
   </div>
  </div>
  <div class="pub"><div class="in"><button class="btn pri" data-a="publish">📡 نشر «${esc(e.name)}» إلى الشاشة</button></div></div>`;
  mountPreview();bindMaps();
}
function renderLogin(){if(prev){prev.destroy();prev=null}
  app.innerHTML=`<div class="login"><div class="box"><div class="mk"></div><h2 style="font-size:22px">موقع تحرير الشاشة</h2><p class="hint">تلفزيون بنغازي — BNTV Touch</p>
    ${Cloud.on?`<label class="f">كلمة مرور الفريق<input type="password" id="pw" autocomplete="current-password"></label><button class="btn pri" data-a="login">دخول</button><p class="hint" id="lerr"></p>`:`<p class="hint">لم يُضبط الاتصال بـ Firebase بعد.</p>`}</div></div>`;
  const pw=$('#pw');pw&&pw.addEventListener('keydown',e=>{if(e.key==='Enter')login()})}
async function login(){const pw=$('#pw').value;if(!pw)return;$('#lerr').textContent='⏳ جارٍ الدخول…';try{await Cloud.auth.signInWithEmailAndPassword(CFG.teamEmail,pw)}catch(e){const c=String(e&&e.code||'');$('#lerr').textContent=/wrong-password|invalid-credential|invalid-login|user-not-found/.test(c)?'كلمة المرور غير صحيحة.':/network/.test(c)?'لا يوجد اتصال بالإنترنت.':/too-many/.test(c)?'محاولات كثيرة — انتظر دقائق ثم حاول.':/user-disabled/.test(c)?'هذا الحساب موقوف — حدّث الصفحة (Ctrl+F5).':'تعذّر الدخول: '+c}}
/* map pin editing */
function bindMaps(){document.querySelectorAll('.mapb').forEach(mb=>{const i=+mb.dataset.map;const c=EP().cards[i];let drag=null,moved=false,x0,y0;
  mb.addEventListener('pointerdown',e=>{const p=e.target.closest('.pn');x0=e.clientX;y0=e.clientY;moved=false;drag=p?+p.dataset.pin:-1;if(p){mb.setPointerCapture(e.pointerId);e.preventDefault()}});
  mb.addEventListener('pointermove',e=>{if(drag==null||drag<0)return;if(Math.hypot(e.clientX-x0,e.clientY-y0)>5)moved=true;if(!moved)return;const r=mb.getBoundingClientRect();const q=c.pins[drag];
    q.x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));q.y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));const el=mb.querySelector(`[data-pin="${drag}"]`);el.style.left=q.x*100+'%';el.style.top=q.y*100+'%'});
  mb.addEventListener('pointerup',e=>{if(drag>=0){if(moved)touch();else{const el=$(`#pin-${i}-${drag}`);el&&el.scrollIntoView({behavior:'smooth',block:'center'})}}
    else if(drag===-1&&Math.hypot(e.clientX-x0,e.clientY-y0)<8){const r=mb.getBoundingClientRect();c.pins.push({n:'',t:'',b:'',x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,color:'red'});touch();render();
      setTimeout(()=>{const el=$(`#pin-${i}-${c.pins.length-1}`);el&&(el.scrollIntoView({behavior:'smooth',block:'center'}),$('input',el).focus())},60)}drag=null})})}
/* ---------- events ---------- */
app.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.epname!==undefined){EP().name=t.value;touch();const o=document.querySelector(`option[value="${EP().id}"]`);o&&(o.textContent=t.value);return}
  const k=t.dataset.k;if(!k)return;let v=t.value;if(t.dataset.num){v=v.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,،\s]/g,'');v=v===''?'':(isNaN(+v)?v:+v)}
  setK(k,v);touch();const c=t.closest('.cd');if(c){const i=[...document.querySelectorAll('.cd')].indexOf(c);const s=$('.cdh .t span',c);if(s&&EP().cards[i])s.textContent=summary(EP().cards[i])}});
app.addEventListener('change',e=>{const t=e.target;const a=t.dataset.a2;if(!a)return;
  if(a==='ep'){S.cur=t.value;S.open=null;localStorage.setItem('bn-cur',S.cur);render()}
  if(a==='side'){EP().side=t.value;touch();mountPreview()}
  if(a==='city'){const x=M.cities.find(c=>c.n===t.value);if(!x)return;const c=EP().cards[+t.dataset.i];c.pins.push({n:x.n,t:'',b:'',x:x.x/M.w,y:x.y/M.h,color:'red'});touch();render()}});
app.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,ep=EP();
  if(a==='login')return login();
  if(a==='logout'){if(await ask('تسجيل الخروج من موقع التحرير؟'))Cloud.auth.signOut();return}
  if(a==='publish')return publish();
  if(a==='full')return openFull();
  if(a==='tog'){S.open=S.open===b.dataset.id?null:b.dataset.id;render();const el=$('#cd-'+b.dataset.id);el&&el.scrollIntoView({block:'start',behavior:'smooth'});return}
  if(a==='add'){if(ep.cards.length>=BNWall.MAXC)return;const c=newCard(b.dataset.t);ep.cards.push(c);S.open=c.id;touch();render();setTimeout(()=>{const el=$('#cd-'+c.id);el&&el.scrollIntoView({behavior:'smooth',block:'start'})},60);return}
  if(a==='bulk'){const t=await askText('الصق عناوين الأخبار — كل عنوان في سطر','يمكن كتابة التصنيف قبل العنوان ثم نقطتين، مثل:  رياضة: فوز الأهلي…');if(!t)return;
    let k=0;for(const l of lines(t)){if(ep.cards.length>=BNWall.MAXC)break;const m=l.match(/^([^:：]{1,15})[:：]\s*(.+)$/);const c=newCard('news');c.tag=m?m[1].trim():'';c.title=m?m[2]:l;c.color=['red','cyan','orange','cream'][ep.cards.length%4];ep.cards.push(c);k++}
    touch();render();toast(`أُضيفت ${k} بطاقة`);return}
  if(a==='up'||a==='down'){const i=+b.dataset.i,j=i+(a==='up'?-1:1);[ep.cards[i],ep.cards[j]]=[ep.cards[j],ep.cards[i]];touch();return render()}
  if(a==='del'){if(!await ask('حذف هذه البطاقة؟'))return;ep.cards.splice(+b.dataset.i,1);touch();return render()}
  if(a==='img'){const v=await pickImage();if(v){setK(b.dataset.k,v);touch();render()}return}
  if(a==='vid'){const c=EP().cards[+b.dataset.i];const f=await pickVideo();if(!f)return;if(f.size>100*1024*1024)return toast('الفيديو أكبر من 100 ميغابايت — اضغطه أو قصّه أولاً',5000);
    up[c.id]=0.01;render();
    try{const r=await uploadVideo(f,p=>{up[c.id]=Math.max(.01,p);const e=document.querySelector(`#cd-${c.id} .vid .pg i`);if(e){e.style.width=Math.round(p*100)+'%';e.parentElement.nextElementSibling.textContent='⏳ جارٍ رفع الفيديو… '+Math.round(p*100)+'%'}});
      c.video={src:r.secure_url,pid:r.public_id,w:r.width,h:r.height,dur:r.duration};delete up[c.id];touch();render();toast('✓ تم رفع الفيديو')}
    catch(err){delete up[c.id];render();toast('تعذّر رفع الفيديو: '+err,6000)}return}
  if(a==='viddel'){if(!await ask('حذف الفيديو من هذه البطاقة؟'))return;delete EP().cards[+b.dataset.i].video;touch();return render()}
  if(a==='imgdel'){setK(b.dataset.k,null);touch();return render()}
  if(a==='sw'){setK(b.dataset.k,b.dataset.v);touch();return render()}
  if(a==='pindel'){EP().cards[+b.dataset.i].pins.splice(+b.dataset.j,1);touch();return render()}
  if(a==='cmadd'){EP().cards[+b.dataset.i].comments.push({n:'',t:'',l:''});touch();render();return}
  if(a==='cmdel'){EP().cards[+b.dataset.i].comments.splice(+b.dataset.j,1);touch();return render()}
  if(a==='cmbulk'){const t=await askText('الصق التعليقات — كل تعليق في سطر','الصيغة:  الاسم: نص التعليق');if(!t)return;const c=EP().cards[+b.dataset.i];
    for(const l of lines(t)){const m=l.match(/^([^:：]{1,25})[:：]\s*(.+)$/);c.comments.push({n:m?m[1].trim():'',t:m?m[2]:l,l:''})}touch();return render()}
  if(a==='epnew'){const x=newEp();S.eps.unshift(x);S.cur=x.id;S.open=null;dirty.add(x.id);touch();return render()}
  if(a==='epdup'){const x=JSON.parse(JSON.stringify(ep));x.id=uid();x.name=ep.name+' (نسخة)';x.cards.forEach(c=>c.id=uid());S.eps.unshift(x);S.cur=x.id;dirty.add(x.id);touch();toast('نُسخت الحلقة');return render()}
  if(a==='epdel'){if(S.eps.length<2)return;if(!await ask(`حذف الحلقة «${ep.name}» نهائياً؟`))return;try{await Cloud.db.collection('episodes').doc(ep.id).delete()}catch(x){}
    S.eps=S.eps.filter(x=>x!==ep);S.cur=S.eps[0].id;return render()}
});
addEventListener('beforeunload',e=>{if(dirty.size){e.preventDefault();e.returnValue=''}});
/* ---------- boot ---------- */
(async()=>{await KV.open();
  if(!Cloud.init(true))return renderLogin();
  renderLogin();
  Cloud.auth.onAuthStateChanged(u=>{S.user=u;if(!u){S.eps=[];return renderLogin()}load()});
})();
})();
