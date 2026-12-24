import {HALLS,MORE} from './data.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const works=HALLS.flatMap(h=>h.works.map(w=>({...w,h}))),byId=Object.fromEntries(works.map(w=>[w.id,w]));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=matchMedia('(max-width:820px),(hover:none)').matches;
let cine=null,openDlg=0,hover=false; // 마우스나 초점이 글 위에 있으면 자동 넘김을 멈춘다
$$('.hall .ui').forEach(u=>{u.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true});u.addEventListener('pointerleave',()=>hover=false);u.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))hover=true});u.addEventListener('focusout',()=>hover=false)});
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const first=w=>[].concat(w.media)[0];
const len=t=>t.length>12?'long':t.length>7?'mid':'';
const btn=(w,x,i)=>x.url?`<a class="btn ${i?'':'pri'}" href="${x.url}" target="_blank" rel="noopener">${i?'':'<i class="p" aria-hidden="true"></i>'}${x.l}<span class="x" aria-label="새 창">↗</span></a>`:`<button class="btn ${i?'':'pri'}" type="button" data-watch="${w.id}:${i}">${i?'':'<i class="p" aria-hidden="true"></i>'}${x.l}</button>`;

// ── 관 안에서 작품 바꾸기 ──
const state=HALLS.map(()=>({k:0,held:false}));
function pick(hi,k,by){const h=HALLS[hi],n=h.works.length;k=(k+n)%n;const s=state[hi];if(by)s.held=true;if(s.k===k&&by!=='force')return;s.k=k;const w=h.works[k],el=$$('.hall:not(.lobby)')[hi],now=$('.now',el);
 now.innerHTML=`<p class="kind">${w.k}</p><h2 class="${len(w.t)}">${w.t}</h2><p class="line">${w.line}</p><div class="act">${w.watch.map((x,i)=>btn(w,x,i)).join('')}<button class="btn" type="button" data-info="${w.id}">작품 정보</button></div>`;
 [...now.children].forEach((c,i)=>{c.classList.add('swap');c.style.animationDelay=i*.05+'s';c.style.animationFillMode='backwards'});
 $$('.reel button',el).forEach((b,i)=>{b.classList.toggle('on',i===k);b.setAttribute('aria-pressed',i===k);b.style.setProperty('--k',i===k&&s.held?1:0)});
 if(cine)cine.play(cine.rooms[hi+1],k)}

// ── 창 ──
const dW=$('#watch'),dI=$('#info'),dA=$('#about');
const show=d=>{if(!d.open)d.showModal();openDlg=$$('dialog[open]').length;document.body.classList.add('lock');if(cine)cine.paused=true};
$$('dialog').forEach(d=>{d.addEventListener('close',()=>{if(d===dW)$('.box',d).innerHTML='';openDlg=$$('dialog[open]').length;if(!openDlg){document.body.classList.remove('lock');if(cine)cine.paused=false}});$('.close',d).addEventListener('click',()=>d.close())});
let hlsJs;const loadHls=()=>hlsJs??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js';s.onload=()=>ok(window.Hls);s.onerror=no;document.head.append(s)});
async function watch(id,i){const w=byId[id],x=w.watch[i],b=$('.box',dW);$('p',dW).textContent=`${w.t} · ${x.l}`;dW.style.setProperty('--r',w.media.startsWith?.('v_')&&x.yt?9/16:16/9);
 if(x.yt)b.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${x.yt}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen title="${esc(w.t)}"></iframe>`;
 else{b.innerHTML=`<video controls autoplay playsinline poster="hls2/${x.hls}.jpg"></video>`;const v=$('video',b),src=`hls2/${x.hls}/list.txt`;show(dW);
  if(v.canPlayType('application/vnd.apple.mpegurl')&&!window.MediaSource){v.src=src}else{try{const H=await loadHls();const h=new H({maxBufferLength:24});h.loadSource(src);h.attachMedia(v);dW.addEventListener('close',()=>h.destroy(),{once:true});v.play().catch(()=>{})}catch(e){b.innerHTML='<p style="position:static;width:auto;aspect-ratio:auto">영상을 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.</p>'}}}
 show(dW)}
function info(id){const w=byId[id],m=[].concat(w.media),v=m[0].startsWith('v_'),pics=[...m.slice(1).map(x=>`m/${x}.jpg`),...(w.img||[])];
 $('.sheet',dI).innerHTML=`<img class="hero ${v?'tall':''}" src="m/${m[0]}.jpg" alt="${esc(w.t)} 장면"><h2>${w.t}</h2><div class="cols"><div><p>${w.d}</p><div class="act">${w.watch.map((x,i)=>btn(w,x,i)).join('')}</div></div><dl><dt>형식</dt><dd>${w.k}</dd><dt>맡은 일</dt><dd>${w.r}</dd>${w.c?`<dt>제작 지원</dt><dd>${w.c}</dd>`:''}</dl></div>${pics.length?`<div class="pics">${pics.map(p=>`<img src="${p}" alt="" loading="lazy">`).join('')}</div>`:''}`;show(dI);dI.scrollTop=0}
document.addEventListener('click',e=>{const t=e.target.closest('[data-watch],[data-info],[data-about],[data-go],[data-pick]');if(!t)return;
 if(t.dataset.watch){const[a,b]=t.dataset.watch.split(':');watch(a,+b)}else if(t.dataset.info)info(t.dataset.info);else if('about'in t.dataset){e.preventDefault();show(dA);dA.scrollTop=0}
 else if(t.dataset.pick){const[a,b]=t.dataset.pick.split(':');pick(+a,+b,'user')}else if(t.dataset.go){e.preventDefault();go(+t.dataset.go)}});
$('#copy').addEventListener('click',async e=>{const b=$('b',e.currentTarget),o=b.textContent,s=$('span',e.currentTarget),so=s.textContent;try{await navigator.clipboard.writeText('mddudqo@naver.com');s.textContent='주소를 복사했습니다'}catch{location.href='mailto:mddudqo@naver.com'}setTimeout(()=>s.textContent=so,2200)});

// ── 스크롤 = 영화관 안에서의 자리 ──
const secs=$$('.hall');let tops=[];const measure=()=>{tops=secs.map(s=>[s.offsetTop,s.offsetHeight])};
const place=()=>{const y=scrollY;let i=0;while(i<tops.length-1&&y>=tops[i+1][0])i++;return i+Math.min(1,Math.max(0,(y-tops[i][0])/tops[i][1]))};
function go(i){const[t,h]=tops[i];scrollTo({top:t+h*(i?.34:0),behavior:calm||!cine?'auto':'smooth'})}
const nav=$$('.halls a'),head=$('.top'),after=$('.after');
function ui(p){const i=Math.min(secs.length-1,Math.floor(p)),t=p-i;secs.forEach((s,k)=>s.classList.toggle('on',k===i&&(k===0?t<.5:t>.045&&t<.76)));nav.forEach((a,k)=>a.classList.toggle('on',k+1===i&&scrollY<after.offsetTop-innerHeight*.5));root.style.setProperty('--sh',i===0?1-Math.max(0,(t-.4)/.3):t<.7?Math.min(1,t/.05):Math.max(0,1-(t-.7)/.12));return[i,t]}

async function start(){
 measure();
 const ok=(()=>{try{const c=document.createElement('canvas');return!!c.getContext('webgl2')}catch{return false}})();
 if(!ok||new URLSearchParams(location.search).has('flat')){root.classList.remove('gl','boot');measure();addEventListener('scroll',()=>head.classList.toggle('solid',scrollY>80),{passive:true});return}
 root.classList.add('gl');measure();
 const {Cinema}=await import('./cinema.js');
 const vh=document.createElement('div');vh.style.cssText='position:fixed;height:100lvh;width:0;top:0;visibility:hidden';document.body.append(vh);
 try{cine=new Cinema($('#stage'),HALLS,{small,still:calm,h:()=>vh.offsetHeight||innerHeight})}catch(e){console.error(e);root.classList.remove('gl','boot');measure();return}
 window.__cine=cine;window.__ui=ui;window.__pick=pick;window.__tops=()=>tops;window.__step=(p,sec=3,k)=>{Object.assign(cine.open,{house:1*.94,curtain:1,reel:1});root.classList.add('lit','boot');const i=Math.floor(p),[t,h]=tops[Math.min(i,tops.length-1)];scrollTo(0,t+h*(p-i));cine.p=cine.tp=p;cine.paused=false;if(k!=null&&i)pick(i-1,k,'user');for(let a=0;a<sec*30;a++){cine.tp=p;cine.frame(1/30)}ui(p)};document.fonts?.ready.then(()=>cine.rooms.forEach(R=>R.signDraw&&R.signDraw()));document.fonts?.load?.('900 40px "Pretendard Variable"','관비상구123456').then(()=>cine.rooms.forEach(R=>R.signDraw&&R.signDraw())).catch(()=>{});
 let rw=innerWidth;const rs=()=>{if(small&&innerWidth===rw&&cine.h)return;rw=innerWidth;measure();cine.size()};addEventListener('resize',rs);addEventListener('load',measure);new ResizeObserver(measure).observe(document.body);
 addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){cine.tx=e.clientX/innerWidth-.5;cine.ty=e.clientY/innerHeight-.5}},{passive:true});
 cine.p=cine.tp=place();cine.warm();
 // 불이 꺼지고 커튼이 열린다
 const O=cine.open;let t0=null;const seen=cine.p>.2||calm;if(seen){O.house=O.curtain=O.reel=1}
 const eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,cl=x=>Math.min(1,Math.max(0,x));
 let last=performance.now(),slow=0,n=0;const el=HALLS.map((h,i)=>$$('.reel button',secs[i+1]));
 function loop(now){requestAnimationFrame(loop);if(window.__hold){last=now;return}const dt=Math.min(.05,(now-last)/1000),raw=now-last;last=now;if(document.hidden)return;
  const past=scrollY>after.offsetTop+40;if(past){cine.paused=true;cine.rooms.forEach(R=>cine.wake(R,false));head.classList.add('solid');nav.forEach(a=>a.classList.remove('on'));return}
  head.classList.toggle('solid',scrollY>after.offsetTop-90);if(!openDlg)cine.paused=false;
  if(!seen){t0??=now;const s=(now-t0)/1000;O.house=eio(cl((s-.5)/1.7))*.94;O.curtain=eio(cl((s-1)/2.6));O.reel=cl((s-1.7)/1);if(s>1.5)root.classList.add('lit')}else root.classList.add('lit');
  cine.tp=place();const f=cine.frame(dt);ui(cine.p);
  // 가만히 두면 다음 작품으로 넘어간다
  const hi=f.i-1;if(hi>=0&&!openDlg){const s=state[hi],R=cine.rooms[f.i];if(hover)R.since+=dt;if(!s.held&&!calm){const k=(cine.time-(R.since??cine.time))/11;if(f.t>.04&&f.t<.72){el[hi][s.k]?.style.setProperty('--k',Math.min(1,k));if(k>=1)pick(hi,s.k+1)}else R.since=cine.time}}
  // 느린 컴퓨터에서는 화면을 조금 가볍게
  n++;if(n>40&&raw<200){slow=slow*.96+raw*.04;if(slow>30&&cine.dpr>.8&&n%50===0){cine.dpr=Math.max(.8,cine.dpr*.85);cine.r.setPixelRatio(cine.dpr);cine.size();slow=20}}
 }
 requestAnimationFrame(loop);setTimeout(()=>root.classList.remove('boot'),120);
 // 다음 관 그림 미리 받기
 const pre=()=>works.forEach(w=>{const i=new Image;i.src=`m/${first(w)}.jpg`});(window.requestIdleCallback||(f=>setTimeout(f,2500)))(pre,{timeout:5000});
}
start();
