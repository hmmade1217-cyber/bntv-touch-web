/* BNTV Touch — wall renderer shared by the screen app and the editor preview.
   BNWall.mount(host,{side}) -> api {set(episode), close(), destroy()}
   episode = {cards:[...], side:'right'|'left'} ; images are URLs (data: or http) */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C={red:'#FE2132',org:'#FF6038',cy:'#00B6D3',cr:'#EBECDC',bg:'#2B111B'};
const COLORS={red:C.red,orange:C.org,cyan:C.cy,cream:C.cr,dark:C.bg};
const col=k=>COLORS[k]||k||C.red;
const fmt=(v,d)=>Number(v||0).toLocaleString('en-US',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
/* grid templates (12 cols x 6 rows, counted from the right). 'P' = brand pattern filler */
const T={
 1:[[1,12,1,6,'big']],
 2:[[1,7,1,6,'big'],[8,5,1,6]],
 3:[[1,6,1,6,'big'],[7,6,1,3],[7,6,4,3]],
 4:[[1,6,1,6,'big'],[7,6,1,3],[7,3,4,3],[10,3,4,3]],
 5:[[1,5,1,6,'big'],[6,4,1,3],[10,3,1,3],[6,3,4,3],[9,4,4,3]],
 6:[[1,5,1,4,'big'],[6,3,1,2],[9,4,1,4],[6,3,3,2],[1,5,5,2],[6,4,5,2],[10,3,5,2,'P']],
 7:[[1,5,1,4,'big'],[6,3,1,2],[9,4,1,4],[6,3,3,2],[1,4,5,2],[5,3,5,2],[8,2,5,2,'P'],[10,3,5,2]],
 8:[[1,5,1,4,'big'],[6,3,1,2],[9,4,1,4],[6,3,3,2],[1,4,5,2],[5,3,5,2],[8,2,5,2],[10,3,5,2]]
};
const MAXC=8;
/* Cloudinary video URLs (derived from the upload's secure_url) */
const VT={full:'f_mp4,vc_h264,q_auto,w_1920,c_limit',prev:'f_mp4,vc_h264,q_auto:low,w_640,c_limit,du_8,ac_none',poster:'so_1,w_1280,c_limit,f_jpg'};
const vurl=(src,t,ext)=>/\/upload\//.test(src||'')?src.replace('/upload/','/upload/'+VT[t]+'/').replace(/\.[a-z0-9]+(\?.*)?$/i,'.'+ext):src;
const vsrc=v=>v&&(v.src||v.url)||'';
const PAT=(()=>{const cols=[C.red,C.cy,C.cr,C.org,C.bg];const q=['M0 0h100v100A100 100 0 0 1 0 0z','M100 0H0v100A100 100 0 0 0 100 0z','M0 100V0h100A100 100 0 0 0 0 100z','M100 100V0H0a100 100 0 0 0 100 100z'];
 let g='',k=0;for(let y=0;y<3;y++)for(let x=0;x<2;x++){g+=`<g transform="translate(${x*100} ${y*100})"><rect width="100" height="100" fill="${cols[(k+3)%5]}"/><path d="${q[(k*3)%4]}" fill="${cols[k%5]}"/></g>`;k++}
 return `<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice">${g}</svg>`})();

function mapSVG(card,mini){const M=window.LIBYA_MAP;
  const pins=card.pins||[];
  return `<svg viewBox="0 0 ${M.w} ${M.h}" preserveAspectRatio="${mini?'xMidYMid meet':'none'}">${M.neigh.map(n=>`<path class="nb" d="${n.d}"/>`).join('')}<path class="ly" d="${M.libya}"/>`+
   (mini?pins.map(p=>`<circle class="pr" cx="${p.x*M.w}" cy="${p.y*M.h}" r="9"/><circle class="pd" cx="${p.x*M.w}" cy="${p.y*M.h}" r="9"/>`).join('')
        :M.sea.map(s=>`<text class="sea" x="${s.x}" y="${s.y}" text-anchor="middle">${s.n}</text>`).join(''))+`</svg>`}

function tileHTML(c,i,s,num){
  const style=`grid-column:${s[0]}/span ${s[1]};grid-row:${s[2]}/span ${s[3]};--d:${num}`;
  const big=s[4]==='big'?'big arch':'';
  if(c.type==='news'){const k=col(c.color),dark=k===C.cr;
    if(c.video&&vsrc(c.video)){const s0=vsrc(c.video);return `<div class="tile ${big}" data-i="${i}" style="${style}"><video class="bgvid" muted loop playsinline autoplay preload="auto" poster="${esc(c.img||vurl(s0,'poster','jpg'))}" src="${esc(vurl(s0,'prev','mp4'))}" data-fb="${esc(s0)}"></video><div class="shade"></div><span class="vbadge">▶</span><div class="tx">${c.tag?`<span class="tag" style="--c:${k};${dark?'color:#2B111B':''}">${esc(c.tag)}</span>`:''}<h3>${esc(c.title)}</h3></div></div>`}
    if(c.img)return `<div class="tile ${big}" data-i="${i}" style="${style}"><div class="bgimg" style="background-image:url('${c.img}')"></div><div class="shade"></div><div class="tx">${c.tag?`<span class="tag" style="--c:${k};${dark?'color:#2B111B':''}">${esc(c.tag)}</span>`:''}<h3>${esc(c.title)}</h3></div></div>`;
    return `<div class="tile solid ${big}" data-i="${i}" style="${style};--c:${k}"><div class="tx">${c.tag?`<span class="tag" style="--c:${dark?C.red:C.bg}">${esc(c.tag)}</span>`:''}<h3 ${dark?'style="color:#2B111B"':''}>${esc(c.title)}</h3></div></div>`}
  if(c.type==='number')return `<div class="tile solid t-number ${big}" data-i="${i}" style="${style};--c:${C.red}"><div class="val">؟</div><div class="tx"><span class="tag" style="--c:${C.bg}">${esc(c.tag||'الرقم')}</span><h3>${esc(c.title)}</h3></div></div>`;
  if(c.type==='map')return `<div class="tile t-map ${big}" data-i="${i}" style="${style}">${mapSVG(c,true)}<div class="tx"><span class="tag" style="--c:${C.cy}">${esc(c.tag||'الخريطة')}</span><h3>${esc(c.title)}</h3></div></div>`;
  if(c.type==='comments'){const cm=c.comments||[];
    return `<div class="tile t-com ${big}" data-i="${i}" style="${style}">${cm[0]?`<div class="bub" style="top:28px"><b>${esc(cm[0].n||'متابع')}</b>${esc(cm[0].t)}</div>`:''}${cm[1]&&s[3]>=2?`<div class="bub b2" style="top:118px"><b>${esc(cm[1].n||'متابع')}</b>${esc(cm[1].t)}</div>`:''}<div class="tx"><span class="tag">${esc(c.tag||'تفاعل الجمهور')}</span><h3>${esc(c.title)}</h3></div></div>`}
  return '';
}

function mount(host,opts){
  opts=opts||{};
  const st=document.createElement('div');st.className='bnw side-'+(opts.side||'right');
  st.innerHTML=`<div class="glow"></div><div class="grid"></div><i class="sq" style="right:192px;top:96px"></i><i class="sq" style="left:384px;top:960px;animation-delay:2s"></i><i class="sq" style="left:96px;top:288px;animation-delay:4s"></i><div class="wall" id="wall"></div><div class="logo wl"></div>`;
  host.appendChild(st);
  const $=s=>st.querySelector(s);
  let ep={cards:[]},open=null,pending=null,dead=false;
  function fit(){const W=host.clientWidth,H=host.clientHeight;const k=Math.min(W/1920,H/1080)||1;st.style.transform=`translate(-50%,-50%) scale(${k})`}
  const ro=new ResizeObserver(fit);ro.observe(host);fit();
  const cards=()=>ep.cards.slice(0,MAXC);
  function renderWall(){
    const cs=cards(),w=$('#wall');w.classList.remove('in');
    if(!cs.length){w.innerHTML='';$('.wl').style.display='none';
      const e=st.querySelector('.empty')||Object.assign(document.createElement('div'),{className:'empty'});e.innerHTML=`<div class="logo"></div>${opts.emptyText?`<p>${esc(opts.emptyText)}</p>`:''}`;st.appendChild(e);return}
    const e=st.querySelector('.empty');e&&e.remove();$('.wl').style.display='';
    const tpl=T[cs.length];let i=0,html='',n=0;
    for(const s of tpl){if(s[4]==='P'){html+=`<div class="tile pat" style="grid-column:${s[0]}/span ${s[1]};grid-row:${s[2]}/span ${s[3]};--d:${n}">${PAT}</div>`}else{html+=tileHTML(cs[i],i,s,n);i++}n++}
    w.innerHTML=html;w.querySelectorAll('.bgvid').forEach(fb);requestAnimationFrame(()=>requestAnimationFrame(()=>w.classList.add('in')));
  }
  function setSide(sd){st.classList.toggle('side-left',sd==='left');st.classList.toggle('side-right',sd!=='left')}
  function set(e){if(open){pending=e;return}ep=e||{cards:[]};setSide(ep.side||opts.side);renderWall()}
  /* open / close */
  function rect(el){const r=el.getBoundingClientRect(),s=st.getBoundingClientRect(),k=s.width/1920;return {l:(r.left-s.left)/k,t:(r.top-s.top)/k,w:r.width/k,h:r.height/k}}
  const bgOf=c=>c.type==='number'?C.red:c.type==='comments'?C.cr:c.type==='map'?'#1a0910':C.bg;
  const tf=r=>`translate(${r.l}px,${r.t}px) scale(${r.w/1920},${r.h/1080})`;
  function openCard(i){
    const c=cards()[i],tile=st.querySelector(`.tile[data-i="${i}"]`);if(!c||!tile)return;
    const r=rect(tile);const fx=document.createElement('div');fx.className='fx';
    fx.style.background=bgOf(c);fx.style.transition='none';fx.style.transform=tf(r);
    st.appendChild(fx);fx.offsetWidth;fx.style.transition='';requestAnimationFrame(()=>{fx.style.transform='none'});
    open={i,fx};setTimeout(()=>{if(open&&open.fx===fx)showScene(i)},520);
  }
  function fb(v){v.addEventListener('error',()=>{const f=v.dataset.fb;if(f&&v.src!==f){v.src=f;v.load();v.play&&v.play().catch(()=>{})}},{once:true})}
  function pauseTiles(p){st.querySelectorAll('.bgvid').forEach(v=>{if(p)v.pause();else v.play().catch(()=>{})})}
  function stopScene(sc){if(!sc)return;sc.querySelectorAll('video').forEach(v=>{try{v.pause();v.removeAttribute('src');v.load()}catch(e){}})}
  function close(){
    if(!open)return false;const {i,fx}=open;open=null;const sc=st.querySelector('.scene');sc&&sc.classList.remove('on');stopScene(sc);setTimeout(()=>pauseTiles(false),900);
    const tile=st.querySelector(`.tile[data-i="${i}"]`);
    setTimeout(()=>{sc&&sc.remove();if(tile){fx.style.transform=tf(rect(tile));setTimeout(()=>fx.style.opacity=0,450)}else fx.style.opacity=0;
      setTimeout(()=>{fx.remove();if(pending){const p=pending;pending=null;set(p)}},720)},250);
    return true;
  }
  /* transitions between open cards — rotate: arch wipe, grid squares, cinematic push */
  let trN=0,busy=false;
  const EASE='cubic-bezier(.7,0,.3,1)';
  function step(d){
    if(!open||busy)return;const n=open.i+d,cs=cards();if(n<0||n>=cs.length)return;
    busy=true;const o=open,old=st.querySelector('.scene');stopScene(old);const kind=['arch','grid','push'][trN++%3];const dir=d>0?1:-1;
    const swap=()=>{if(open!==o){busy=false;return null}old&&old.remove();o.i=n;o.fx.style.background=bgOf(cs[n]);return showScene(n,true)};
    const done=()=>{busy=false};
    if(kind==='push'){
      if(old)old.animate([{transform:'none',opacity:1},{transform:`translate3d(${dir*620}px,0,0) scale(.9)`,opacity:0}],{duration:480,easing:EASE,fill:'forwards'});
      setTimeout(()=>{const sc=swap();if(sc){sc.animate([{transform:`translate3d(${-dir*520}px,0,0) scale(1.05)`,opacity:0},{transform:'none',opacity:1}],{duration:680,easing:'cubic-bezier(.2,.8,.2,1)'})}setTimeout(done,500)},420);return}
    if(kind==='arch'){
      const tr=document.createElement('div');tr.className='tr-arch';tr.innerHTML='<i class="a2"></i><i class="a3"></i>';
      if(dir<0){tr.style.transform='rotate(180deg)';tr.classList.add('rev')}st.appendChild(tr);
      const D=1200,travel=1080+2600;
      [['.a2',0],['.a3',90]].forEach(([q,dl])=>tr.querySelector(q).animate([{transform:'translate3d(0,0,0)'},{transform:`translate3d(0,${-travel}px,0)`}],{duration:D,delay:dl,easing:'cubic-bezier(.65,0,.35,1)',fill:'both'}));
      setTimeout(swap,750);setTimeout(()=>{tr.remove();done()},D+150);return}
    /* grid squares (identity grid, arch-topped) */
    const tr=document.createElement('div');tr.className='tr-grid';const S=320,cols=6,rows=3;const pal=['#FE2132','#FE2132','#FE2132','#2B111B','#FE2132','#00B6D3','#FE2132','#2B111B','#FF6038','#FE2132','#EBECDC','#FE2132'];
    let h='';for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)h+=`<i style="left:${c*S}px;top:${r*360}px;background:${pal[(r*5+c*7)%pal.length]}" data-o="${(dir>0?c:cols-1-c)+r*.6}"></i>`;
    tr.innerHTML=h;st.appendChild(tr);const sq=[...tr.children],step1=70,dur=360,maxO=cols-1+(rows-1)*.6;
    sq.forEach(e=>{e.style.transformOrigin='50% 100%'});sq.forEach(e=>e.animate([{transform:'scaleY(0)'},{transform:'scaleY(1)'}],{duration:dur,delay:+e.dataset.o*step1,easing:'cubic-bezier(.3,.7,.2,1)',fill:'both'}));
    const t1=maxO*step1+dur;
    setTimeout(()=>{swap();sq.forEach(e=>{e.style.transformOrigin='50% 0%'});sq.forEach(e=>e.animate([{transform:'scaleY(1)'},{transform:'scaleY(0)'}],{duration:dur,delay:+e.dataset.o*step1,easing:'cubic-bezier(.7,0,.8,.3)',fill:'both'}));
      setTimeout(()=>{tr.remove();done()},t1+40)},t1+60);
  }
  function ctl(i){const n=cards().length;
    return `<div class="ctl"><button class="cb x" data-a="close">✕</button><button class="cb" data-a="prev" ${i===0?'style="opacity:.3"':''}>›</button><div class="cnt">${i+1} / ${n}</div><button class="cb" data-a="next" ${i===n-1?'style="opacity:.3"':''}>‹</button></div><div class="slogo"></div>`}
  function showScene(i,instant){
    const c=cards()[i];const sc=document.createElement('div');sc.className='scene s-'+(c.type==='comments'?'com':c.type);
    if(c.type==='news'&&c.video&&vsrc(c.video)){const k=col(c.color),dark=k===C.cr;const s0=vsrc(c.video);sc.classList.add('s-video');
      sc.innerHTML=`<video class="fvid" playsinline preload="auto" poster="${esc(c.img||vurl(s0,'poster','jpg'))}" src="${esc(vurl(s0,'full','mp4'))}" data-fb="${esc(s0)}"></video>
        <div class="vstrap">${c.tag?`<span class="tag" style="--c:${k};${dark?'color:#2B111B':''}">${esc(c.tag)}</span>`:''}<h2>${esc(c.title)}</h2></div><div class="vbar"><i></i></div>`;
      sc._video=true}
    else if(c.type==='news'){const k=col(c.color),dark=k===C.cr;
      sc.innerHTML=`<div class="arcline"></div>${c.img?`<div class="im"><div style="background-image:url('${c.img}')"></div></div>`:`<div class="im" style="background:${k}">${PAT.replace('<svg','<svg style="position:absolute;inset:0;width:100%;height:100%"')}</div>`}
        <div class="txt"><div class="rule"></div>${c.tag?`<span class="tag" style="--c:${k};${dark?'color:#2B111B':''}">${esc(c.tag)}</span>`:''}<h1 style="${(c.title||'').length>70?'font-size:66px':''}">${esc(c.title)}</h1>${c.body?`<p>${esc(c.body)}</p>`:''}</div>`}
    if(c.type==='number'){
      const circ=[[-180,-160,620,C.org],[1480,620,700,'#d9121f'],[1500,-260,420,C.bg],[-120,760,380,C.cr]].map(([x,y,s,cc],j)=>`<span style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${cc};opacity:${cc===C.cr?.25:.55};animation-delay:-${j*3}s"></span>`).join('');
      const v=+c.value||0,d=+c.decimals||0,pv=c.prev===''||c.prev==null?null:+c.prev;const ch=pv?((v-pv)/Math.abs(pv)*100):null;
      const big=fmt(v,d).length>7?'font-size:250px':'';
      sc.innerHTML=`<div class="circ">${circ}</div><div class="box"><h2>${esc(c.title)}</h2><div class="big" style="${big}">${c.prefix?`<small>${esc(c.prefix)}</small>`:''}<span class="cnt-n">${fmt(0,d)}</span>${c.suffix?`<small>${esc(c.suffix)}</small>`:''}</div>${c.unit?`<div class="unit">${esc(c.unit)}</div>`:''}
        ${ch!=null&&isFinite(ch)?`<div class="cmp">${esc(c.prevLabel||'سابقاً')}: ${fmt(pv,d)} <b>${ch>=0?'▲':'▼'} ${Math.abs(ch).toFixed(1)}%</b></div>`:''}</div>`;
      sc._count=()=>{const el=sc.querySelector('.cnt-n'),t0=performance.now();const f=t=>{if(!el.isConnected)return;const k=Math.min(1,(t-t0-400)/1800);const e=k<0?0:1-Math.pow(1-k,3);el.textContent=fmt(v*e,d);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}}
    if(c.type==='map'){const pins=c.pins||[];
      sc.innerHTML=`<div class="head"><span class="tag" style="--c:${C.cy}">${esc(c.tag||'الخريطة')}</span><h2>${esc(c.title)}</h2></div><div class="mw"><div class="mi">${mapSVG(c,false)}${pins.map((p,j)=>`<div class="mpin" data-p="${j}" style="left:${p.x*100}%;top:${p.y*100}%;--c:${col(p.color)}"><span class="r"></span><span class="m"></span>${p.n?`<span class="n">${esc(p.n)}</span>`:''}<span class="hit"></span></div>`).join('')}</div></div><div class="mcard"></div>`}
    if(c.type==='comments'){
      sc.innerHTML=`<div class="post">${c.img?`<div class="pi" style="background-image:url('${c.img}')"></div>`:`<div class="pi" style="position:relative;background:${C.red}">${PAT.replace('<svg','<svg style="position:absolute;inset:0;width:100%;height:100%"')}</div>`}<div class="pt"><div class="pg"><i></i>${esc(c.page||'تلفزيون بنغازي')}</div><h2>${esc(c.post||'')}</h2></div></div><div class="lh">${esc(c.title)}</div><div class="list"></div>`}
    sc.innerHTML+=ctl(i);if(instant){sc.style.transition='none';sc.classList.add('on')}st.appendChild(sc);if(!instant)requestAnimationFrame(()=>sc.classList.add('on'));
    if(sc._count)sc._count();
    if(sc._video){const v=sc.querySelector('.fvid'),bar=sc.querySelector('.vbar i');fb(v);
      const go=()=>{const p=v.play();p&&p.catch(()=>{v.muted=true;v.play().catch(()=>{})})};setTimeout(go,instant?150:250);
      v.addEventListener('timeupdate',()=>{if(v.duration)bar.style.transform=`scaleX(${v.currentTime/v.duration})`});
      v.addEventListener('ended',()=>sc.classList.add('vend'));
      sc._toggle=()=>{if(v.ended){return false}if(v.paused){v.play().catch(()=>{});sc.classList.remove('vpause')}else{v.pause();sc.classList.add('vpause')}return true}}
    pauseTiles(true);
    if(c.type==='map'){const M=window.LIBYA_MAP,mw=sc.querySelector('.mw'),mi=sc.querySelector('.mi');const W=mw.clientWidth,H=mw.clientHeight,ar=M.w/M.h;let w=W,h=w/ar;if(h>H){h=H;w=h*ar}
      Object.assign(mi.style,{width:w+'px',height:h+'px',left:(W-w)/2+'px',top:(H-h)/2+'px'});
      sc._zoom=j=>{if(j==null){mi.style.transform='';mi.style.setProperty('--is',1);sc.querySelector('.mcard').innerHTML='';return}
        const p=c.pins[j],s=2.2;const tx=W/2-(W-w)/2-s*p.x*w,ty=H*.36-(H-h)/2-s*p.y*h;mi.style.transform=`translate(${tx}px,${ty}px) scale(${s})`;mi.style.setProperty('--is',1/s);
        sc.querySelector('.mcard').innerHTML=(p.t||p.b)?`<div class="card" style="--c:${col(p.color)}">${p.n?`<div class="k">${esc(p.n)}</div>`:''}<h4>${esc(p.t||p.n)}</h4>${p.b?`<p>${esc(p.b)}</p>`:''}</div>`:''}}
    if(c.type==='comments'){const cm=c.comments||[];sc._k=0;sc._next=()=>{if(sc._k>=cm.length)return false;const m=cm[sc._k];const cs=[C.red,C.cy,C.org,C.bg];
      sc.querySelector('.list').insertAdjacentHTML('beforeend',`<div class="cm"><span class="av" style="background:${cs[sc._k%4]}">${esc((m.n||'م').trim()[0])}</span><div><div class="bb"><b>${esc(m.n||'متابع')}</b><p>${esc(m.t)}</p></div><span class="lk">${+m.l?`👍 ${fmt(m.l)} · `:''}أعجبني · رد</span></div></div>`);
      sc._k++;const l=sc.querySelector('.list');const tot=()=>[...l.children].reduce((a,x)=>a+x.offsetHeight+26,0);while(tot()>l.clientHeight&&l.children.length>1)l.firstElementChild.remove();
      return true}}
    return sc;
  }
  /* input */
  let x0=0,y0=0;
  st.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY});
  st.addEventListener('pointerup',e=>{
    const k=st.getBoundingClientRect().width/1920||1;const dx=(e.clientX-x0)/k,dy=(e.clientY-y0)/k;
    if(open&&Math.abs(dx)>90&&Math.abs(dx)>Math.abs(dy)*1.3)return step(dx>0?1:-1);
    if(Math.hypot(dx,dy)>25)return;
    const b=e.target.closest('[data-a]');
    if(b){const a=b.dataset.a;if(a==='close')close();if(a==='next')step(1);if(a==='prev')step(-1);return}
    if(!open){const t=e.target.closest('.tile[data-i]');if(t)openCard(+t.dataset.i);return}
    const sc=st.querySelector('.scene');if(!sc)return;const c=cards()[open.i];
    if(c.type==='map'&&sc._zoom){const p=e.target.closest('.mpin');const j=p?+p.dataset.p:null;sc._sel=(sc._sel===j)?null:j;sc._zoom(sc._sel);return}
    if(c.type==='comments'&&sc._next){sc._next();return}
    if(sc._toggle){sc._toggle();return}
  });
  /* long-press on the logo (wall) -> opts.onLogoHold */
  const wl=$('.wl');let lt=null;
  wl.addEventListener('pointerdown',e=>{e.stopPropagation();wl.classList.add('hold');lt=setTimeout(()=>{wl.classList.remove('hold');opts.onLogoHold&&opts.onLogoHold()},2000)});
  const lu=()=>{wl.classList.remove('hold');clearTimeout(lt)};wl.addEventListener('pointerup',lu);wl.addEventListener('pointerleave',lu);wl.addEventListener('pointercancel',lu);
  /* keyboard / clicker: next = open first card, reveal next comment, next card, then back to the wall */
  function next(){const cs=cards();if(!cs.length)return;if(!open)return openCard(0);const sc=st.querySelector('.scene');if(!sc||busy)return;
    const c=cs[open.i];if(c.type==='comments'&&sc._next&&sc._next())return;if(sc._toggle&&sc._toggle())return;if(open.i<cs.length-1)step(1);else close()}
  function prev(){if(!open)return;const sc=st.querySelector('.scene');if(!sc||busy)return;if(open.i>0)step(-1);else close()}
  function advance(){if(!open)return next();const sc=st.querySelector('.scene');if(!sc||busy)return;if(open.i<cards().length-1)step(1);else close()}
  return {set,close,next,prev,advance,isOpen:()=>!!open,step,root:st,destroy(){dead=true;ro.disconnect();st.remove()}};
}
window.BNWall={mount,MAXC,COLORS,PATTERN:PAT};
})();
