/* BNTV Touch — screen (display only). Content comes from the editor site via «نشر إلى الشاشة». */
(async function(){
'use strict';
const {KV,Cloud}=BNCore;const $=s=>document.querySelector(s);
let state={version:0,name:'',ep:null,at:0},conn='لم يُضبط الاتصال بموقع التحرير';
function toast(t,ms=3000){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),ms)}
const wall=BNWall.mount($('#host'),{side:'right',onLogoHold:showStatus});
function fsOn(){const d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen().catch(()=>{})}
function showStatus(){
  const when=state.at?new Date(state.at).toLocaleString('ar-LY',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'long',numberingSystem:'latn'}):'—';
  $('#stx').innerHTML=`الاتصال: <b>${conn}</b><br>المعروض الآن: <b>${state.name?state.name.replace(/</g,'&lt;'):'لا شيء بعد'}</b><br>آخر نشر: ${when}`;
  $('#status').classList.add('on')}
$('#status').addEventListener('click',async e=>{const a=e.target.closest('[data-a]');if(!a){if(e.target.id==='status')$('#status').classList.remove('on');return}
  if(a.dataset.a==='x')$('#status').classList.remove('on');
  if(a.dataset.a==='fs')fsOn();
  if(a.dataset.a==='pull'){await pull(true);showStatus()}});
await KV.open();
const cached=await KV.get('published');
if(cached&&cached.ep){state=cached;wall.set(state.ep)}else wall.set({cards:[]});
async function apply(d,manual){
  if(!d||!d.version)return manual&&toast('لم تُنشر أي حلقة بعد');
  if(d.version<=state.version){if(manual)toast('الشاشة محدّثة — لا جديد');return}
  try{conn='⏳ جارٍ تنزيل الحلقة المنشورة…';
    const ep=await Cloud.fromCloud(JSON.parse(d.json));
    state={version:d.version,name:d.name||'',ep,at:d.version};await KV.set('published',state);
    wall.set(ep);conn='✓ متصل بموقع التحرير'}
  catch(err){conn='⚠ تعذّر تنزيل الحلقة';if(manual)toast('تعذّر التنزيل — تحقق من الإنترنت')}}
async function pull(manual){if(!Cloud.on)return manual&&toast('لم يُضبط الاتصال بموقع التحرير بعد');
  try{const sn=await Cloud.db.collection('screen').doc('current').get();await apply(sn.exists?sn.data():null,manual)}catch(e){manual&&toast('لا يوجد اتصال بالإنترنت')}}
if(Cloud.init(false)){conn='⏳ جارٍ الاتصال…';
  Cloud.db.collection('screen').doc('current').onSnapshot(sn=>{conn='✓ متصل بموقع التحرير';if(sn.exists)apply(sn.data())},()=>{conn='⚠ غير متصل — يعرض آخر نسخة محفوظة'})}
/* Android back button: close an open card; on the wall, press twice to exit */
let bt=0;
function onBack(){if($('#status').classList.contains('on'))return $('#status').classList.remove('on');if(wall.close())return;
  const n=Date.now();if(n-bt<2000){const A=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App;A&&A.exitApp&&A.exitApp();return}bt=n}
try{const A=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App;if(A&&A.addListener)A.addListener('backButton',onBack)}catch(e){}
/* keyboard & presentation clickers: Space / PageDown / → in RTL = next ; Shift+Space / PageUp = previous ; Esc = back to wall */
document.addEventListener('keydown',e=>{if($('#status').classList.contains('on'))return;const k=e.key;
  if(k===' '||k==='Spacebar'||k==='Enter'){e.preventDefault();if(e.shiftKey)wall.prev();else wall.next();return}
  if(k==='PageDown'||k==='ArrowLeft'||k==='ArrowDown'){e.preventDefault();wall.advance();return}
  if(k==='PageUp'||k==='ArrowRight'||k==='ArrowUp'||k==='Backspace'){e.preventDefault();wall.prev();return}
  if(k==='Escape'){e.preventDefault();wall.close()}});
})();
