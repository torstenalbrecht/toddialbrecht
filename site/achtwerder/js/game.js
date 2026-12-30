{
const $=i=>document.getElementById(i),cv=$('map'),cx=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let G=newGame(1,Date.now()|0),sp=0,tool='iso',playing=false,fx=[],vx=[],vy=[],W=0,H=0,L=[],bg=null,acc=0,last=0,wide=true,u=1,quay=20,pick=1;
const dark=()=>getComputedStyle(document.documentElement).colorScheme=='dark'||(getComputedStyle(document.documentElement).colorScheme!='light'&&matchMedia('(prefers-color-scheme:dark)').matches);

/* ---- drawing ---- */
const GROUND=['#f6cf8a','#f3b198','#fbdc7a','#d5e6ea','#c9c4dc','#f7c1a8','#e9dba0','#d8dd94'];
function R(c,x,y,w,h,f,r=0){c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function T(c,f,...p){c.fillStyle=f;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.fill()}
function C(c,x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function house(c,x,b,w,h,f,roof,lit){R(c,x+w,b-h*.7,w*.22,h*.7,'#0c323b22');R(c,x,b-h,w,h,f);R(c,x+w*.72,b-h,w*.28,h,'#0c323b1c');
 T(c,roof,[x-w*.08,b-h],[x+w/2,b-h-w*.5],[x+w*1.08,b-h]);T(c,'#0c323b26',[x+w/2,b-h-w*.5],[x+w*1.08,b-h],[x+w*.72,b-h]);
 const s=w*.17,g=lit?'#ffe27a':'#3b6f80';for(let r=0;r<Math.max(1,Math.floor(h/(s*2.4)));r++)for(const k of[.16,.5])R(c,x+w*k,b-h+s*.7+r*s*2.2,s,s*1.2,g,1)}
function tree(c,x,b,r){R(c,x-r*.14,b-r,r*.28,r,'#8a5a3c');C(c,x,b-r*1.5,r,'#3f9a55');C(c,x-r*.3,b-r*1.75,r*.55,'#64ba66')}
function mark(c,i,x,b,w,h,n){ // landmark inside box x..x+w, standing on b
 if(i==0){R(c,x+w*.1,b-h,w*.09,h,'#e2542f');R(c,x,b-h,w*.8,h*.09,'#e2542f');T(c,'#b93c1d',[x+w*.19,b-h*.9],[x+w*.45,b-h*.9],[x+w*.19,b-h*.6]);R(c,x+w*.68,b-h*.92,2,h*.4,'#0c323b');R(c,x+w*.54,b-h*.52,w*.3,h*.2,'#2a7fb8',2);[['#e8b52b',.36,0],['#2a7fb8',.62,0],['#d8455f',.48,.2]].forEach(q=>R(c,x+w*q[1],b-h*(.2+q[2]),w*.25,h*.19,q[0],2))}
 if(i==1){R(c,x+w*.4,b-h*.5,w*.55,h*.5,'#fff1d8');T(c,'#b8443a',[x+w*.36,b-h*.5],[x+w*.5,b-h*.8],[x+w*.88,b-h*.8],[x+w,b-h*.5]);R(c,x+w*.08,b-h*.75,w*.3,h*.75,'#ffe6bf');T(c,'#2c8a8a',[x+w*.03,b-h*.75],[x+w*.23,b-h*1.3],[x+w*.43,b-h*.75]);C(c,x+w*.23,b-h*.58,w*.08,'#fff');R(c,x+w*.225,b-h*.64,1.5,h*.07,'#0c323b');[.5,.66,.82].forEach(k=>R(c,x+w*k,b-h*.36,w*.08,h*.22,n?'#ffe27a':'#3b6f80',4))}
 if(i==2)[[0,'#e2542f'],[.5,'#2a7fb8']].forEach(([k,f])=>{const a=x+w*k,q=w*.46;R(c,a+q*.08,b-h*.45,2,h*.45,'#8a5a3c');R(c,a+q*.88,b-h*.45,2,h*.45,'#8a5a3c');R(c,a+q*.05,b-h*.22,q*.9,h*.22,'#c88a52',2);for(let j=0;j<5;j++){R(c,a+q*j/5,b-h*.62,q/5,h*.22,j%2?'#fff':f,[0,0,4,4]);C(c,a+q*(j+.5)/5,b-h*.24,q*.075,['#e8b52b','#d8455f','#7bb04a','#e8842b','#a04a8a'][j])}});
 if(i==3){R(c,x,b-h*.8,w,h*.8,'#fff',3);R(c,x+w*.78,b-h*.8,w*.22,h*.8,'#0c323b18');R(c,x+w*.34,b-h*1.02,w*.3,h*.3,'#e0145a',3);R(c,x+w*.46,b-h*.98,w*.06,h*.22,'#fff');R(c,x+w*.4,b-h*.9,w*.18,h*.06,'#fff');for(let r=0;r<2;r++)for(const k of[.08,.26,.6,.8])R(c,x+w*k,b-h*(.62-r*.28),w*.1,h*.16,n?'#ffe27a':'#5fb3c6',1);R(c,x+w*.42,b-h*.26,w*.13,h*.26,'#2a7f8a',2)}
 if(i==4){R(c,x+w*.8,b-h*1.1,w*.12,h*1.1,'#b8604a');R(c,x+w*.8,b-h*1.02,w*.12,h*.1,'#fff');R(c,x,b-h*.5,w*.96,h*.5,'#7d8fa8');for(let j=0;j<3;j++)T(c,'#56687f',[x+w*.25*j,b-h*.5],[x+w*.25*j,b-h*.78],[x+w*.25*(j+1),b-h*.5]);R(c,x+w*.1,b-h*.32,w*.24,h*.32,'#33445a',2);[.45,.6].forEach(k=>R(c,x+w*k,b-h*.36,w*.1,h*.14,n?'#ffe27a':'#cfe3ea'))}
 if(i==5){R(c,x,b-h*.62,w,h*.62,'#e2664b');R(c,x+w*.35,b-h*.9,w*.3,h*.9,'#f0846a');T(c,'#8a3528',[x+w*.3,b-h*.9],[x+w*.5,b-h*1.14],[x+w*.7,b-h*.9]);C(c,x+w*.5,b-h*.7,w*.08,'#fff');R(c,x+w*.44,b-h*.28,w*.12,h*.28,'#5a231a',[6,6,0,0]);[.07,.2,.73,.86].forEach(k=>R(c,x+w*k,b-h*.46,w*.08,h*.22,n?'#ffe27a':'#ffe9d8',1))}
 if(i==6){R(c,x+w*.45,b-h*.5,w*.55,h*.5,'#f8ecd2',2);R(c,x+w*.42,b-h*.6,w*.61,h*.12,'#8a5a9a',2);[.52,.68,.84].forEach(k=>R(c,x+w*k,b-h*.36,w*.09,h*.18,n?'#ffe27a':'#3b6f80',1));tree(c,x+w*.24,b,h*.4)}
 if(i==7){R(c,x,b-h*.45,w*.62,h*.45,'#bfe6e6');T(c,'#9fd6d8',[x-2,b-h*.45],[x+w*.31,b-h*.8],[x+w*.62+2,b-h*.45]);for(let j=0;j<=4;j++)R(c,x+w*.155*j-1,b-h*.45,2,h*.45,'#fff');tree(c,x+w*.82,b,h*.34)}}
function layout(){
 W=cv.clientWidth;wide=W>=600;H=Math.round(W*(wide?.62:1.72));cv.style.height=H+'px';
 const dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
 const nc=wide?4:2,nr=wide?2:4,gx=W*(wide?.028:.055),gy=wide?H*.05:H*.022;quay=20;
 const iw=(W-gx*(nc-1)-8)/nc,ih=(H-gy*(nr-1)-quay*nr-8)/nr;u=iw/240;
 L=ISL.map((_,i)=>{const a=i%4,b=i>>2,c=wide?a:b,r=wide?b:a;return{x:4+c*(iw+gx),y:4+r*(ih+gy+quay),w:iw,h:ih}});
 bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;const c=bg.getContext('2d');c.scale(dpr,dpr);
 const n=dark();R(c,0,0,W,H,n?'#0b3441':'#22a7ad');
 for(let i=0;i<70;i++){const x=(i*137.5)%W,y=(i*89.3)%H;R(c,x,y,10+i%4*7,2,n?'#1a5666':'#5cc8ca',1)}
 for(let i=0;i<8;i++)for(const j of NB[i])if(j>i){const[a,b]=bridge(i,j),v=Math.abs(a[0]-b[0])<1,t=Math.max(10,18*u);
  if(v){R(c,a[0]-t/2,a[1]-2,t,b[1]-a[1]+4,'#b57a4b');for(let y=a[1];y<b[1];y+=5)R(c,a[0]-t/2,y,t,1,'#8a5a3c')}
  else{R(c,a[0]-2,a[1]-t/2+4,b[0]-a[0]+4,t,'#0c323b44');R(c,a[0]-2,a[1]-t/2,b[0]-a[0]+4,t,'#b57a4b');for(let x=a[0];x<b[0];x+=5)R(c,x,a[1]-t/2,1,t,'#8a5a3c')}}
 L.forEach((l,i)=>{R(c,l.x-3,l.y+8,l.w+6,l.h+quay-3,n?'#1d6374':'#7ddadb',20*u+4);R(c,l.x,l.y+10,l.w,l.h+quay-10,'#7a4f3a',18*u);R(c,l.x,l.y,l.w,l.h,GROUND[i],18*u);
  c.save();c.beginPath();c.roundRect(l.x,l.y,l.w,l.h,18*u);c.clip();R(c,l.x,l.y,l.w,l.h*.37,'#8cc474');R(c,l.x+l.w*.45,l.y,l.w*.1,l.h*.4,GROUND[i]);
  for(let j=0;j<16;j++)R(c,l.x+l.w*(.06+(j*.37)%.88),l.y+l.h*(.45+(j*.23)%.5),9*u,3*u,'#ffffff40',2);c.restore();
  const b=l.y+l.h*.37,h=l.h*.27;mark(c,i,l.x+l.w*.07,b,l.w*.34,h,n);
  const hc=[['#fff1d8','#d8553f'],['#ffd9c2','#2c7f8f'],['#e8f1f0','#8a5a9a']];
  if(i==7){[.62,.76,.89].forEach((k,q)=>tree(c,l.x+l.w*k,b-(q%2)*4,h*.3))}else [.6,.735,.865].forEach((k,q)=>{const z=hc[(q+i)%3];house(c,l.x+l.w*k,b,l.w*.095,h*(.5+((q*3+i)%4)*.09),z[0],z[1],n)});
  if(n){c.save();c.beginPath();c.roundRect(l.x,l.y,l.w,l.h,18*u);c.clip();R(c,l.x,l.y,l.w,l.h,'#0a203a70');c.restore()}
  c.fillStyle='#fff';c.font='800 14px Nunito,sans-serif';c.textBaseline='middle';c.fillText(ISL[i],l.x+12,l.y+l.h+quay/2+1)});
 vx=[]}
function bridge(i,j){const a=L[i],b=L[j];if(Math.abs(a.x-b.x)<1){return a.y<b.y?[[a.x+a.w/2,a.y+a.h+quay],[b.x+b.w/2,b.y]]:[[a.x+a.w/2,a.y],[b.x+b.w/2,b.y+b.h+quay]]}
 const y=a.y+a.h*.68;return a.x<b.x?[[a.x+a.w,y],[b.x,y]]:[[a.x,y],[b.x+b.w,y]]}
const at=(d,x,y)=>[L[d].x+x*L[d].w,L[d].y+y*L[d].h];
function where(p){if(!p.tr)return at(p.d,p.x,p.y);const[a,b]=bridge(p.d,p.tr.to),q=[at(p.d,p.x,p.y),a,b,at(p.tr.to,p.tr.x,p.tr.y)],t=Math.min(.999,p.tr.t)*3,k=t|0,f=t-k;return[q[k][0]+(q[k+1][0]-q[k][0])*f,q[k][1]+(q[k+1][1]-q[k][1])*f]}
const COAT=['#2a7fb8','#8a5a9a','#e8842b','#3b8f7a','#6b6fc2','#a0683f'];
function person(p,x,y,t){const s=Math.max(.62,Math.min(1.15,u*1.05)),sick=p.k&&(p.s=='I'||p.s=='E'),c=cx,b=calm||!sp?0:Math.abs(Math.sin(t*7+p.id))*1.6*s;
 c.fillStyle='#0c323b40';c.beginPath();c.ellipse(x,y+1,6*s,2.4*s,0,0,7);c.fill();y-=b;
 if(sick&&!p.iso){c.fillStyle='#e0145a';c.beginPath();const n=9,r=calm?0:Math.sin(t*3+p.id)*.15;for(let i=0;i<n*2;i++){const a=i/n*Math.PI+r,q=(i%2?9.5:14)*s;c.lineTo(x+Math.cos(a)*q,y-9*s+Math.sin(a)*q)}c.fill()}
 R(c,x-4.4*s,y-11*s,8.8*s,11*s,sick?'#8d0a37':COAT[p.c],[4*s,4*s,2*s,2*s]);
 C(c,x,y-14*s,4.3*s,sick?'#ffd0dd':['#f2c9a5','#c98d62','#8f5c3d'][p.id%3]);
 c.fillStyle=p.old?'#f4f4f4':['#3a2a22','#7a4a26','#1f1f28','#c98a2f'][p.id%4];c.beginPath();c.arc(x,y-14.6*s,4.5*s,Math.PI,0);c.fill();
 if(G.mask)R(c,x-3.4*s,y-13.4*s,6.8*s,3*s,'#fff',1);
 if(p.vac>=0){const o=vacOn(p);R(c,x-3.8*s,y-9*s,7.6*s,7.4*s,'#fff',[1,1,4*s,4*s]);R(c,x-2.6*s,y-8*s,5.2*s,5.2*s,o?'#0f9d8a':'#a9d9d2',[1,1,3*s,3*s])}
 if(p.iso){c.strokeStyle='#fff';c.lineWidth=2.5;c.fillStyle='#ffffffb0';c.beginPath();c.moveTo(x-11*s,y+3*s);c.lineTo(x-11*s,y-13*s);c.lineTo(x,y-25*s);c.lineTo(x+11*s,y-13*s);c.lineTo(x+11*s,y+3*s);c.closePath();c.fill();c.stroke();if(sick)C(c,x,y-9*s,4.5*s,'#e0145a')}}
function draw(t){
 cx.drawImage(bg,0,0,W,H);
 for(let i=0;i<8;i++){const l=L[i],n=known(G,i).filter(p=>!p.hosp).length;
  if(G.q[i]){cx.lineWidth=5;cx.strokeStyle='#fff';cx.beginPath();cx.roundRect(l.x+2.5,l.y+2.5,l.w-5,l.h-5,16*u);cx.stroke();cx.setLineDash([12,12]);cx.strokeStyle='#e0145a';cx.stroke();cx.setLineDash([]);
   for(const j of NB[i]){const[a,b]=bridge(i,j),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;for(let k=0;k<4;k++)R(cx,x-12+k*6,y-4,6,7,k%2?'#fff':'#e0145a')}}
  if(n){const s=`${n} sick`;cx.font='800 13px Nunito,sans-serif';const w=cx.measureText(s).width+14;R(cx,l.x+l.w-w-8,l.y+l.h+1,w,18,'#e0145a',9);cx.fillStyle='#fff';cx.textBaseline='middle';cx.fillText(s,l.x+l.w-w-1,l.y+l.h+10.5)}
  if(G.bus[i]>0){const[x,y]=at(i,.2,.56),k=Math.max(.7,u);R(cx,x-22*k,y-24*k,44*k,20*k,'#fff',4);R(cx,x-22*k,y-11*k,44*k,5*k,'#0f9d8a');[-17,-5,7].forEach(q=>R(cx,x+q*k,y-21*k,9*k,7*k,'#3b6f80',1));C(cx,x-12*k,y-3*k,4*k,'#0c323b');C(cx,x+12*k,y-3*k,4*k,'#0c323b')}}
 const V=G.P.filter(p=>p.s!='D'&&!p.hosp).map(p=>{let[x,y]=where(p);if(vx[p.id]!=null){x=vx[p.id]+(x-vx[p.id])*.16;y=vy[p.id]+(y-vy[p.id])*.16}vx[p.id]=x;vy[p.id]=y;return p}).sort((a,b)=>vy[a.id]-vy[b.id]);
 for(const p of V)person(p,vx[p.id],vy[p.id],t);
 const[hx,hy]=at(3,.24,.37),hs=`${inBeds(G)}/${G.beds} beds`;cx.font='800 13px Nunito,sans-serif';const hw=cx.measureText(hs).width+12;R(cx,hx-hw/2,hy+1,hw,18,'#0b4a57',6);cx.fillStyle='#fff';cx.textBaseline='middle';cx.fillText(hs,hx-hw/2+6,hy+10.5);
 fx=fx.filter(f=>t-f.t<1.3);for(const f of fx){const k=(t-f.t)/1.3;cx.globalAlpha=1-k;if(f.r){cx.lineWidth=4;cx.strokeStyle='#fff';cx.fillStyle='#ffffff55';cx.beginPath();cx.arc(f.x,f.y,f.r*(calm?1:Math.min(1,k*3)),0,7);cx.fill();cx.stroke()}
  if(f.m){cx.font='800 15px Nunito,sans-serif';const w=cx.measureText(f.m).width+14,x=Math.max(w/2+2,Math.min(W-w/2-2,f.x)),y=Math.max(20,f.y-26-(calm?0:k*22));R(cx,x-w/2,y-13,w,24,'#0c323b',8);cx.fillStyle='#fff';cx.fillText(f.m,x-w/2+7,y)}cx.globalAlpha=1}}

/* ---- interface ---- */
const TOOL={iso:['Isolate',`Cost ${COST.iso}`,'Tap sick people with a red spiky ring. Once isolated, they infect nobody.'],test:['Test',`Cost ${COST.test}`,'Tap a group of people. Tests find infected people without symptoms.'],q:['Quarantine','1 per day','Tap an island to close or reopen its bridges. This costs trust and income.'],bus:['Vaccine bus',`Cost ${COST.bus}`,'Tap an island to vaccinate there for four days. Protection starts after four days.']};
$('tools').innerHTML=Object.entries(TOOL).map(([k,v])=>`<button id="t-${k}">${v[0]}<small>${v[1]}</small></button>`).join('');
for(const k in TOOL)$('t-'+k).onclick=()=>{tool=k;ui()};
$('hud').innerHTML=[['m','Budget'],['v','Trust'],['b','Hospital beds'],['d','Deaths'],['s','Protected']].map(([k,n])=>`<div id="h-${k}">${n}<b></b><i><s></s></i></div>`).join('');
$('res').innerHTML=['Low','Normal','High','Full'].map((n,i)=>`<button id="r${i}" aria-label="Research ${n}, costs ${i*4} per day">${n}<small>${i*4}/day</small></button>`).join('');
for(let i=0;i<4;i++)$('r'+i).onclick=()=>{G.res=i;ui()};
$('pol').innerHTML=[['mask','Mask mandate','Cuts infections by a third. 2 per day, lowers trust'],['trace','Contact tracing','Isolating someone reveals infection chains. 4 per day'],['edu','Information campaign',`Trust +8, more people accept the vaccine. Cost ${COST.edu}`],['beds','Five hospital beds',`Severely ill people are more likely to survive. Cost ${COST.beds}`]].map(([k,n,t])=>`<button id="p-${k}">${n}<small>${t}</small></button>`).join('');
$('p-mask').onclick=()=>{G.mask^=1;ui()};$('p-trace').onclick=()=>{G.trace^=1;ui()};$('p-edu').onclick=()=>{actEdu(G);ui()};$('p-beds').onclick=()=>{actBeds(G);ui()};
$('rows').innerHTML=ISL.map((n,i)=>`<div><span>${n}<em id="n${i}"></em></span><button id="i${i}" aria-label="${n}: isolate a known case">Isolate</button><button id="q${i}" aria-label="${n}: quarantine">Quarantine</button><button id="b${i}" aria-label="${n}: vaccine bus">Vaccine bus</button></div>`).join('');
const live=()=>playing&&!G.over&&!G.ev;
function done(m,x,y,ok){fx.push({x,y,m:m||ok,t:performance.now()/1e3});ui()}
ISL.forEach((_,i)=>{const mid=()=>at(i,.5,.6);
 $('i'+i).onclick=()=>{if(live())done(actIso(G,known(G,i).find(p=>!p.iso&&!p.hosp&&!p.tr)),...mid(),'Isolated')};
 $('q'+i).onclick=()=>{if(live())done(actQ(G,i),...mid(),G.q[i]?'Quarantined':'Reopened')};
 $('b'+i).onclick=()=>{if(live())done(actBus(G,i),...mid(),'Bus on its way')}});
for(const k of[0,1,2,4])$('s'+k).onclick=()=>{if(live())sp=k;ui()};
addEventListener('keydown',e=>{if(!live()||e.ctrlKey||e.metaKey||e.altKey)return;const k='1234'.indexOf(e.key);if(k>=0){tool=Object.keys(TOOL)[k];ui()}if(e.key==' '&&e.target.tagName!='BUTTON'){e.preventDefault();sp=sp?0:1;ui()}});
cv.onclick=e=>{if(!live())return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,d=L.findIndex(l=>x>=l.x&&x<=l.x+l.w&&y>=l.y&&y<=l.y+l.h+quay);
 if(tool=='iso'){let b=null,bd=30;for(const p of G.P){if(p.s=='D'||p.hosp||p.iso||p.tr)continue;let q=Math.hypot(vx[p.id]-x,vy[p.id]-9*u-y);if(q<30&&p.k)q-=30;if(q<bd&&(p.k||q<13)){bd=q;b=p}}
  if(b)done(actIso(G,b),vx[b.id],vy[b.id],'Isolated');else if(d>=0)done('Nobody sick nearby',x,y)}
 else if(d<0)return;
 else if(tool=='test'){const n=G.log[0],m=actTest(G,d,(x-L[d].x)/L[d].w,(y-L[d].y)/L[d].h);if(!m)fx.push({x,y,r:.32*L[d].w,t:performance.now()/1e3});done(m,x,y,G.log[0].split(': ')[1])}
 else if(tool=='q')done(actQ(G,d),x,y,G.q[d]?'Quarantined':'Reopened');
 else done(actBus(G,d),x,y,'Bus on its way')};
const pct=n=>Math.round(n*100)+'%',set=(i,t)=>{const e=$(i);if(e.textContent!==t)e.textContent=t};
function hud(k,t,f,bad){const e=$('h-'+k);e.children[0].textContent=t;e.querySelector('s').style.width=Math.max(0,Math.min(100,f*100))+'%';e.className=bad?'bad':''}
function ui(){
 set('day','Day '+((G.day|0)+1));for(const k of[0,1,2,4])$('s'+k).setAttribute('aria-pressed',sp==k);
 const b=inBeds(G),sh=shield(G);hud('m',G.money|0,G.money/200,G.money<15);hud('v',Math.round(G.trust),G.trust/100,G.trust<30);hud('b',`${b} of ${G.beds}`,b/G.beds,b>=G.beds);hud('d',`${G.dead} of ${MAXDEAD}`,G.dead/MAXDEAD,G.dead>MAXDEAD/2);hud('s',`${Math.round(sh*100)} of 70%`,sh/GOAL,false);
 for(const k in TOOL)$('t-'+k).setAttribute('aria-pressed',tool==k);set('hint',TOOL[tool][2]);
 const lg=G.log.join('\n');if($('log').dataset.k!==lg){$('log').dataset.k=lg;$('log').replaceChildren(...G.log.map(m=>{const l=document.createElement('li');l.textContent=m;return l}))}
 $('rbar').style.width=G.prog+'%';set('rtext',G.prog<100?`Research at ${G.prog|0}%. More money brings the vaccine sooner.`:`${G.doses|0} doses in stock. More money raises production.`);
 for(let i=0;i<4;i++)$('r'+i).setAttribute('aria-pressed',G.res==i);
 $('p-mask').setAttribute('aria-pressed',!!G.mask);$('p-trace').setAttribute('aria-pressed',!!G.trace);$('p-edu').disabled=G.edu>0||G.money<COST.edu;$('p-beds').disabled=G.money<COST.beds;
 const h=G.hist.slice(-60),mx=Math.max(8,...h);$('curve').innerHTML=h.map(n=>`<i style="height:${n/mx*100}%"></i>`).join('');
 set('ctext',h.length?`Today ${known(G).length}, peak ${Math.max(known(G).length,...G.hist)}. Undetected cases are not shown.`:'The curve starts on day two.');
 for(let i=0;i<8;i++){const n=known(G,i).filter(p=>!p.hosp),f=n.filter(p=>!p.iso&&!p.tr).length;set('n'+i,n.length?`${n.length} sick, ${n.filter(p=>p.iso).length} isolated`:'');$('i'+i).disabled=!f;$('q'+i).setAttribute('aria-pressed',!!G.q[i]);$('b'+i).disabled=G.prog<100;$('b'+i).setAttribute('aria-pressed',G.bus[i]>0)}}
function show(h){$('box').innerHTML=h;$('ov').hidden=false;if(playing)$('box').scrollIntoView({block:'nearest'})}
function menu(){playing=false;sp=0;show(`<h2>You lead the crisis team</h2><p>A virus has reached the eight islands of Achtwerder. Isolate the sick, close off islands and hold out until the vaccine arrives.</p><p><b>You win</b> when 70% are protected and nobody is infected. <b>You lose</b> at ${MAXDEAD} deaths or if trust drops to 0.</p><div class="row">${VIR.map((v,i)=>`<button id="v${i}" aria-pressed="${i==pick}">${v.n}<small>${v.t}</small></button>`).join('')}</div><button class="go" id="start">Start game</button>`);
 VIR.forEach((_,i)=>$('v'+i).onclick=()=>{pick=i;menu()});$('start').onclick=()=>{G=newGame(pick,Date.now()|0);vx=[];$('ov').hidden=true;playing=true;sp=1;ui()}}
function event(){const e=EV[G.ev-1];sp=0;ui();show(`<h2>${e.n}</h2><p>${e.t}</p><div class="row"><button id="ea" class="go">${e.a[0]}<small>${e.a[1]}</small></button><button id="eb">${e.b[0]}<small>${e.b[1]}</small></button></div>`);
 for(const k of['a','b'])$('e'+k).onclick=()=>{e[k][2](G);say(G,`${e.n}: ${e[k][0]}.`);G.ev=null;$('ov').hidden=true;sp=1;ui()}}
function finish(){sp=0;ui();const z=baseline(G.v,G.seed,Math.max(60,G.day)),win=G.over=='win',pts=Math.max(0,Math.round((win?1000:200)+G.trust*3-G.dead*35-G.inf*2-G.day*3));let best=0;
 try{best=+localStorage.getItem('achtwerder-best-'+G.v)||0;if(pts>best)localStorage.setItem('achtwerder-best-'+G.v,pts)}catch(e){}
 show(`<h2>${win?'Achtwerder is protected':G.over=='dead'?'Too many people have died':'The town no longer trusts you'}</h2><p>${win?`You beat ${VIR[G.v].n} in ${G.day|0} days.`:G.over=='dead'?'Isolate earlier, before the hospital beds fill up.':'Long quarantines and masks cost trust. Information campaigns make up for it.'}</p><dl><dt></dt><dd>You</dd><dd>No measures</dd><dt>Infected</dt><dd>${G.inf}</dd><dd>${z.inf}</dd><dt>Deaths</dt><dd>${G.dead}</dd><dd>${z.dead}</dd></dl><p><b>${pts} points</b>${best&&pts<=best?`, your best against this virus: ${best}`:', a new best against this virus'}</p><button class="go" id="again">New game</button>`);$('again').onclick=()=>{G=newGame(pick,Date.now()|0);vx=[];menu();ui()}}
let lastUi=0;
function loop(ms){const t=ms/1e3,d=Math.min(.1,t-last);last=t;
 if(live()&&sp){acc+=d*sp/5;while(acc>=DT&&!G.over&&!G.ev){acc-=DT;step(G)}if(G.over)finish();else if(G.ev)event()}
 if(W)draw(t);if(t-lastUi>.3&&sp){lastUi=t;ui()}requestAnimationFrame(loop)}
function start(s){if(s&&s.G&&s.playing){G=s.G;tool=s.tool;pick=s.pick;playing=true;$('ov').hidden=true;if(G.over)finish();else if(G.ev)event()}else menu();ui()}
let lw=0;const ro=new ResizeObserver(()=>{if(cv.clientWidth!=lw){lw=cv.clientWidth;layout()}});ro.observe(cv);
const mo=new MutationObserver(layout);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',layout);
layout();document.fonts?.ready.then(layout);
// keep a running game in this browser so a reload does not lose it
const SAVE='achtwerder-save-1';
function save(){try{if(playing&&!G.over)localStorage.setItem(SAVE,JSON.stringify({G,tool,pick,playing}));else localStorage.removeItem(SAVE)}catch(e){}}
addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE))}catch(e){}
try{start(saved)}catch(e){G=newGame(1,Date.now()|0);start(null)}
requestAnimationFrame(loop)}
