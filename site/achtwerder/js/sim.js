/* ---------- Simulation: pure functions on a plain JSON state, no DOM ---------- */
const ISL=['Harbour','Old Town','Market','Hospital','Shipyard','School Isle','Linden Court','Garden Isle'];
const NB=[[1,4],[0,2,5],[1,3,6],[2,7],[0,5],[1,4,6],[2,5,7],[3,6]];
const POP=224,MAXDEAD=14,GOAL=.7,DT=.04;
const VIR=[
 {n:'Flicker Fever',t:'Easy: spreads slowly, fewer severe cases.',b:.085,sev:.95,hid:.25},
 {n:'Coral Flu',t:'Medium: one in three has no symptoms.',b:.105,sev:1.1,hid:.35},
 {n:'Nightfrost',t:'Hard: very contagious, often unnoticed.',b:.135,sev:1.4,hid:.42}];
function rnd(G){G.r=(G.r+0x6D2B79F5)|0;let t=Math.imul(G.r^G.r>>>15,1|G.r);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function newGame(v,seed){
 const G={v,seed,r:seed,day:0,money:100,trust:70,beds:8,res:1,prog:0,doses:0,mask:0,trace:0,edu:0,q:Array(8).fill(0),bus:Array(8).fill(0),dead:0,inf:0,boost:1,imp:1,nextImp:9,nextEv:8,evs:[],ev:null,fest:0,shift:0,over:null,hist:[],log:[],P:[],free:0};
 for(let i=0;i<POP;i++){const h=i%8;G.P.push({id:i,h,d:h,x:.1+rnd(G)*.8,y:.45+rnd(G)*.45,tx:.5,ty:.6,old:rnd(G)<(h==6?.6:.13)?1:0,w:rnd(G),s:'S',t:0,inc:0,dur:0,k:0,iso:0,hosp:0,sev:0,wait:0,hid:0,vac:-1,tr:null,by:-1,c:(rnd(G)*6)|0})}
 for(let i=0;i<4;i++)infect(G,G.P[i*8+(i>2?1:0)],-1);
 say(G,'The first people have fallen ill at the harbour.');return G}
function say(G,m){if(G.free)return;G.log.unshift(m);G.log.length=Math.min(G.log.length,4)}
function infect(G,p,by){if(p.s!='S')return;p.s='E';p.t=0;p.inc=2+rnd(G)*2;p.dur=6+rnd(G)*3;p.by=by;p.hid=rnd(G)<VIR[G.v].hid?1:0;G.inf++}
const vacOn=p=>p.vac>=0&&p.vac>4;
const alive=G=>G.P.filter(p=>p.s!='D');
const shield=G=>{const a=alive(G);return a.filter(p=>p.s=='R'||vacOn(p)).length/a.length};
const known=(G,d)=>G.P.filter(p=>p.k&&(p.s=='I'||p.s=='E')&&(d==null||p.d==d));
const active=G=>G.P.filter(p=>p.s=='E'||p.s=='I').length;
const inBeds=G=>G.P.filter(p=>p.hosp).length;
const willing=(G,p)=>p.w<.3+G.trust*.007;
const canVax=(G,p,d)=>p.d==d&&!p.tr&&!p.hosp&&!p.iso&&!p.k&&p.vac<0&&(p.s=='S'||p.s=='E')&&willing(G,p);
const trust=(G,n)=>{G.trust=Math.max(0,Math.min(100,G.trust+n))};
function step(G){
 const D=DT,V=VIR[G.v],P=G.P,cell=Array.from({length:8},()=>[]);
 const was=G.day|0;G.day+=D;
 for(const p of P)if(!p.tr&&!p.iso&&!p.hosp&&p.s!='D')cell[p.d].push(p);
 let work=0,noBed=0,beds=G.beds-inBeds(G);
 for(const p of P){
  if(p.s=='D')continue;
  if(p.vac>=0)p.vac+=D;
  // disease course
  if(p.s=='E'){p.t+=D;if(p.t>p.inc){p.s='I';p.t=0;if(!p.hid)p.k=1;const risk=(p.old?.8:.22)*V.sev*(vacOn(p)?.12:1);p.sev=!p.hid&&rnd(G)<risk?1:0}}
  else if(p.s=='I'){p.t+=D;
   if(p.sev&&p.t>2&&!p.hosp&&beds>0){p.hosp=1;p.iso=0;beds--;if(p.tr){p.d=p.tr.to;p.tr=null}}
   if(p.sev&&p.t>2&&!p.hosp){noBed++;p.wait+=D}
   if(p.t>p.dur){
    if(p.sev&&rnd(G)<(p.hosp?.15+p.wait*.22:.85)){p.s='D';G.dead++;trust(G,-.8);say(G,`${ISL[p.h]}: a resident has died.`)}
    else p.s='R';
    if(p.hosp)beds++;p.k=p.iso=p.hosp=0;p.d=p.s=='R'?p.h:p.d;continue}
   if(!G.free&&p.k&&!p.iso&&!p.hosp&&!p.tr&&rnd(G)<D*.12*G.trust/100)p.iso=.01}
  if(p.iso){p.iso+=D;if(p.iso>9&&p.s!='I'&&p.s!='E'){p.iso=0}continue}
  if(p.hosp)continue;
  if(!p.k)work+=G.q[p.h]?.25:1;
  // movement
  if(p.tr){p.tr.t+=D/.3;if(p.tr.t>=1){p.d=p.tr.to;p.x=p.tr.x;p.y=p.tr.y;p.tr=null}continue}
  const dx=p.tx-p.x,dy=p.ty-p.y,l=Math.hypot(dx,dy),v=1.1*D*(G.q[p.d]?.4:1);
  if(l<v){p.tx=.07+rnd(G)*.86;p.ty=.44+rnd(G)*.48}else{p.x+=dx/l*v;p.y+=dy/l*v}
  if(!G.q[p.d]){const away=p.d!=p.h;if(rnd(G)<D*(away?1.1:.2)*(p.k?.3:1)){
   let o=NB[p.d];if(away&&o.includes(p.h))o=[p.h];if(G.fest>0&&o.includes(1))o=[1];
   const to=o[(rnd(G)*o.length)|0];if(!G.q[to])p.tr={to,t:0,x:.1+rnd(G)*.8,y:.46+rnd(G)*.44}}}
  // transmission
  const load=p.s=='I'?1:p.s=='E'&&p.t>p.inc-1.5?.8:0;
  if(load){let b=V.b*G.boost*load*D*(p.hid?.7:1)*(G.mask?.65:1)*(G.q[p.d]?.4:1);
   if(G.fest>0&&p.d==1)b*=1.8;if(G.shift>0&&p.d==4)b*=1.6;
   for(const q of cell[p.d])if(q.s=='S'){const ax=q.x-p.x,ay=(q.y-p.y)*.8;if(ax*ax+ay*ay<.03&&rnd(G)<b*(vacOn(q)?.12:1))infect(G,q,p.id)}}
 }
 if(G.free){imports(G);return}
 // economy and trust
 const qn=G.q.reduce((a,b)=>a+b,0);
 G.money+=D*(work*.066-G.res*4-(G.mask?2:0)-(G.trace?4:0)-qn);
 trust(G,D*(.3-(G.mask?.35:0)-qn*.45-noBed*.4));
 if(G.edu>0)G.edu-=D;if(G.fest>0)G.fest-=D;if(G.shift>0)G.shift-=D;
 if(G.money<0){G.money=0;if(G.res>0){G.res=0;say(G,'Out of money: research is down to the bare minimum.')}else if(G.trace)G.trace=0;else if(G.mask)G.mask=0;else trust(G,-D*2)}
 // vaccine
 if(G.prog<100){G.prog+=D*(1+G.res*1.25);if(G.prog>=100){G.prog=100;G.doses=20;say(G,'The vaccine is approved! Send vaccination buses to the islands.')}}
 else G.doses=Math.min(150,G.doses+D*(9+G.res*3));
 for(let d=0;d<8;d++)if(G.bus[d]>0){G.bus[d]-=D;
  if(G.doses>=1&&rnd(G)<D*9){const c=P.filter(p=>canVax(G,p,d));if(c.length){c[(rnd(G)*c.length)|0].vac=0;G.doses--}
   else{G.bus[d]=0;say(G,`${ISL[d]}: nobody else here wants the vaccine right now.`)}}}
 imports(G);
 if((G.day|0)>was){G.hist.push(known(G).length);
  if(G.day>=G.nextEv&&!G.ev){const o=EV.map((e,i)=>i).filter(i=>!G.evs.includes(i));if(o.length){const e=o[(rnd(G)*o.length)|0];G.evs.push(e);G.ev=e+1;G.nextEv=G.day+8}}}
 if(G.dead>=MAXDEAD)G.over='dead';else if(G.trust<=0)G.over='trust';
 else if(!active(G)&&shield(G)>=GOAL)G.over='win'}
function imports(G){if(G.day<G.nextImp)return;G.nextImp=G.day+(7+rnd(G)*5)*G.imp;
 const c=G.P.filter(p=>p.d==0&&p.s=='S'&&!p.tr&&!p.iso&&!vacOn(p));if(c.length&&!G.q[0]){infect(G,c[(rnd(G)*c.length)|0],-1)}}
/* player actions: return '' on success or a reason */
const COST={iso:2,test:8,bus:12,edu:15,beds:35};
function pay(G,n){if(G.money<n)return false;G.money-=n;return true}
function actIso(G,p){
 if(!p||p.s=='D'||p.hosp||p.tr)return'There is nobody here to isolate.';
 if(p.iso)return'This person is already isolated.';
 if(!pay(G,COST.iso))return'Not enough money.';
 p.iso=.01;if(!p.k&&p.s!='E'&&p.s!='I')trust(G,-1.5);
 if(G.trace&&p.k)for(const q of G.P)if((q.by==p.id||q.id==p.by)&&(q.s=='E'||q.s=='I')&&rnd(G)<.75)q.k=1;
 return''}
function actTest(G,d,x,y){if(!pay(G,COST.test))return'Not enough money.';let n=0;
 for(const p of G.P)if(p.d==d&&!p.tr&&!p.k&&Math.hypot(p.x-x,(p.y-y)*.8)<.32&&(p.s=='I'||p.s=='E'&&p.t>.8)){p.k=1;n++}
 say(G,n?`${ISL[d]}: ${n} undetected ${n>1?'infections':'infection'} found.`:`${ISL[d]}: all tests negative.`);return''}
function actQ(G,d){G.q[d]=G.q[d]?0:1;say(G,G.q[d]?`${ISL[d]} is under quarantine. Its bridges are closed.`:`${ISL[d]} is open again.`);return''}
function actBus(G,d){if(G.prog<100)return'The vaccine is not ready yet.';if(G.bus[d]>0)return'There is already a bus here.';
 if(G.doses<1)return'No doses in stock.';if(!G.P.some(p=>canVax(G,p,d)))return'Nobody here wants the vaccine right now. More trust helps.';if(!pay(G,COST.bus))return'Not enough money.';G.bus[d]=4;say(G,`${ISL[d]}: vaccination campaign started.`);return''}
function actEdu(G){if(G.edu>0||!pay(G,COST.edu))return;G.edu=5;trust(G,8);say(G,'Information campaign: doctors are answering questions in the squares.')}
function actBeds(G){if(pay(G,COST.beds)){G.beds+=5;say(G,'The hospital has five more beds.')}}
const EV=[
 {n:'The Bridge Festival is coming up',t:'Old Town wants to celebrate as it does every year. People from every island would gather there.',a:['Cancel it','Trust −6',G=>trust(G,-6)],b:['Let them celebrate','Trust +6, high infection risk for three days',G=>{trust(G,6);G.fest=3}]},
 {n:'A rumour is spreading',t:'Chat groups claim the authorities are faking the numbers. Many people are unsettled.',a:['Publish the raw data','Costs 12, trust +4',G=>{G.money=Math.max(0,G.money-12);trust(G,4)}],b:['Do not respond','Trust −10',G=>trust(G,-10)]},
 {n:'New variant detected',t:'A more contagious variant is circulating on arriving ships.',a:['Harbour checks','Costs 20, fewer imported cases',G=>{G.money=Math.max(0,G.money-20);G.imp=1.8}],b:['Wait and see','Virus 12% more contagious',G=>{G.boost*=1.12}]},
 {n:'The hospital is exhausted',t:'Nurses have been working double shifts for weeks.',a:['Pay for extra staff','Costs 18',G=>{G.money=Math.max(0,G.money-18)}],b:['Ask them to hold on','Lose three beds',G=>{G.beds-=3}]},
 {n:'The shipyard asks for extra shifts',t:'A big order would bring in money, but people would work closer together.',a:['Approve','Budget +35, four days of higher risk at the shipyard',G=>{G.money+=35;G.shift=4}],b:['Refuse','Trust −3',G=>trust(G,-3)]},
 {n:'The lab needs volunteers',t:'A larger trial would speed up the vaccine, but it costs money.',a:['Fund the trial','Costs 15, research +12 points (or 30 doses)',G=>{G.money=Math.max(0,G.money-15);if(G.prog<100)G.prog=Math.min(99.9,G.prog+12);else G.doses+=30}],b:['Keep to the schedule','No effect',()=>{}]}];
function baseline(v,seed,days){const G=newGame(v,seed);G.free=1;while(G.day<days)step(G);return G}
/* ---------- end of simulation ---------- */
