{
const SB='https://aaipmnntowrguirifhxo.supabase.co',KEY='sb_publishable_rMa18OFRy55LzbeOsUT-kA_G1Jx3GeK';
const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,INK='#14234b',SEC=5,LAG=1.7,SHARE=[25,18,14,10,8,6,6,5,4,4];
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
const short=w=>w.slice(0,4)+'…'+w.slice(-4),num=n=>Math.round(n).toLocaleString('en'),sol=l=>(l/1e9).toLocaleString('en',{maximumFractionDigits:l<1e8?3:2})+' SOL';
const el=(t,o={},...kids)=>{const e=document.createElement(t);for(const k in o)k in e&&k!='list'?e[k]=o[k]:e.setAttribute(k,o[k]);e.append(...kids.filter(x=>x!=null));return e};
const shapes={One:[[0,0]],Strip:[[0,0],[1,0],[2,0]],Wall:[[0,1],[0,0],[0,-1]],Slant:[[0,0],[1,1],[2,2]]},icon={One:[12,0],Strip:[32,0],Wall:[26,90],Slant:[32,-38]};
let flip=1,shape='One',M=null,mk=[],off=null,offs=[],now=0,D=0,W,H,cw,rh,nx,my,taps=[],floats=[],bits=[],joy=0,spin=0,hover=null,last=performance.now(),slow={board:[],chat:[],here:0,pot:0,who:[],o:[],ca:'',x:''},tok=store.get('tape_tok'),me=null,prac={left:50,pts:0},lastHint=0;

/* server calls */
const rpc=async(f,b)=>{const r=await fetch(SB+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify(b)});if(!r.ok)throw Error(f+r.status);const t=await r.text();return t?JSON.parse(t):null};
const fn=(b)=>fetch(SB+'/functions/v1/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
async function sync(){if(!tok)return;let r;try{r=await rpc('me',{tok})}catch{return}
 if(r.err){logout();return}me=r;for(const t of r.open)if(!taps.some(q=>!q.prac&&q.k==t.k&&q.c==t.c&&Math.abs(q.lo/t.lo-1)<1e-9)){const m=mk.find(m=>m.id==t.k);if(m)taps.push({...t,mint:m.mint,t:0})}
 if(r.stale&&!sync.b){sync.b=1;fn({tok}).then(()=>{sync.b=0;return sync()}).catch(()=>sync.b=0)}top()}
function logout(){tok=null;me=null;store.set('tape_tok',null);taps=taps.filter(t=>t.prac);top()}
setInterval(()=>document.hidden||sync(),15000);
const vid=store.get('tape_v')||[...crypto.getRandomValues(new Uint8Array(16))].map(x=>(x%36).toString(36)).join('');store.set('tape_v',vid);
const ping=()=>document.hidden||rpc('ping',{v:vid}).catch(()=>{});ping();setInterval(ping,45000);

/* live stream */
let es;function listen(){es=new EventSource('/api/stream');es.addEventListener('t',e=>onTick(JSON.parse(e.data)));es.addEventListener('s',e=>{slow=JSON.parse(e.data);top();if(openS=='chat')drawLog();else if(openS=='best')show('best')})}
listen();document.addEventListener('visibilitychange',()=>{if(document.hidden)es.close();else{es.close();offs=[];listen();ping();sync()}});
function onTick(d){offs.push(d.t-Date.now()/1000);if(offs.length>20)offs.shift();const o=Math.max(...offs);off=off==null||Math.abs(off-o)>1?o:off+(o-off)*.2;
 let ch=false;for(const n of d.m||[]){let m=mk.find(q=>q.id==n.id);if(!m||m.mint!=n.mint){const f={id:n.id,mint:n.mint,h:[],x:new Map,c:new Map,cy:null};if(m)mk[mk.indexOf(m)]=f;else mk.push(f);if(M===m)M=f;m=f;ch=true}
  if(m.sym!=n.sym){m.sym=n.sym;m.name=n.name;ch=true}m.sig=n.sig;const re=m.step!=n.step;if(re){if(m.cy!=null&&m.step)m.cy*=m.step/n.step;m.step=n.step;m.x.clear();m.c.clear()}
  let add=[];for(const q of n.h){const i=m.h.findIndex(z=>z[0]>=q[0]);if(i<0){m.h.push(q);add.push(q[0])}else if(m.h[i][0]!=q[0]){m.h.splice(i,0,q);add.push(q[0])}}
  if(m.h.length>150)m.h.splice(0,m.h.length-150);
  for(let i=1;i<m.h.length;i++)if(re||add.includes(m.h[i][0]))seg(m,m.h[i-1],m.h[i])}
 mk.sort((a,b)=>a.id-b.id);if(!M)M=mk[0];if(ch)bars()}
/* one second of price: same rule as the database uses */
function seg(m,A,B){if(!m.step)return;const p=B[0]-A[0]<=3?A[1]:B[1],q=B[1],lo=Math.min(p,q),hi=Math.max(p,q),s=B[0]-1,c=Math.floor(s/SEC),when=(a,b)=>{if(p>=a&&p<b||p==q)return s;const e=q>p?a:b;return s+Math.max(0,Math.min(1,(e-p)/(q-p)))};
 for(let r=Math.floor(lo/m.step),e=0;r<=Math.floor(hi/m.step)&&e<200;r++,e++){const k=c+','+r;if(!m.x.has(k))m.x.set(k,when(r*m.step,(r+1)*m.step))}
 if(m.x.size>1500)m.x=new Map([...m.x].slice(-800));
 for(const t of taps)if(t.mint==m.mint&&t.c==c&&t.hitAt==null&&t.lo<=hi&&t.hi>lo)t.hitAt=when(t.lo,t.hi)}

/* odds: same formula as the database uses */
const erf=x=>{const t=1/(1+.3275911*Math.abs(x)),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x);return x<0?-y:y},cdf=z=>.5*(1+erf(z/1.4142135623731));
const Z=[...Array(17)].map((_,i)=>[(i-8)*.4,Math.exp(-(((i-8)*.4)**2)/2)]),ZS=Z.reduce((a,z)=>a+z[1],0);
const touch=(lo,hi,s,t1)=>{const a=s*Math.sqrt(Math.max(t1,.01)),b=s*Math.sqrt(5);let P=0;for(const[z,f]of Z){const p=z*a;P+=f*(p<lo?2*cdf(-(lo-p)/b):p>hi?2*cdf(-(p-hi)/b):1)}return P/ZS};
const mult=(p,lo,hi,s,t)=>Math.max(1.2,Math.min(150,.94/(.8*touch(lo-p,hi-p,s,t)+.2*touch(lo-p,hi-p,s*2.5,t)+1e-9)));
const fmt=m=>m>=10?Math.round(m)+'x':m.toFixed(1)+'x';
function getM(c,r){const k=c+','+r,e=M.c.get(k);if(e&&now-e[1]<.5)return e[0];const m=mult(M.h[M.h.length-1][1],r*M.step,(r+1)*M.step,M.sig,c*SEC-now);M.c.set(k,[m,now+Math.random()*.2]);return m}

/* drawing */
function size(){const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);const s=W<600;rh=s?40:50;nx=s?W*.25:W*.34;cw=s?60:Math.max(84,(W-nx)/12);my=W<900?(178+H-112)/2:H*.52}
const X=t=>nx+(t-D)*cw/SEC,Y=u=>my-(u-M.cy)*rh;
let tp,tk;const box=(x,y,w,h)=>{const k=w+','+h;if(tk!=k){tk=k;tp=[];const n=6,q=h/n;for(let i=0;i<=n;i++)tp.push([i%2?4:0,i*q]);for(let i=n;i>=0;i--)tp.push([w-(i%2?4:0),i*q])}g.beginPath();for(const a of tp)g.lineTo(x+a[0],y+a[1]);g.closePath()};
const tilt=(c,r)=>(((c*7+r*13)%5+5)%5-2)*.018,cols=['#5b8def','#f5b90b','#12b981','#e86bb0','#8a6cf0','#1fb5c9'];
function roll(x,y,r,o={}){g.save();g.translate(x,y);let f=o.c;if(!f){f=g.createLinearGradient(-r,-r,r,r);f.addColorStop(0,'#ff9a45');f.addColorStop(1,'#ff4a5c')}g.fillStyle=f;g.beginPath();g.arc(0,0,r,0,7);g.fill();
 g.strokeStyle='#ffffff66';g.lineWidth=Math.max(.7,r*.055);for(const[q,s]of[[.88,0],[.75,2.4]]){g.beginPath();g.arc(0,0,r*q,(o.a||0)+s,(o.a||0)+s+4.6);g.stroke()}
 g.fillStyle='#fff6ec';g.beginPath();g.arc(0,0,r*.61,0,7);g.fill();const lx=(o.lx||0)*r*.07,ly=(o.ly||0)*r*.09;g.fillStyle=g.strokeStyle=INK;g.lineCap='round';g.lineWidth=r*.09;
 for(const s of[-1,1]){g.beginPath();if(o.joy){g.arc(s*r*.22,-r*.03,r*.11,3.3,6.1);g.stroke()}else{g.ellipse(s*r*.21+lx,-r*.08+ly,r*.09,o.blink?r*.015:r*.13,0,0,7);g.fill()}}
 g.beginPath();if(o.joy){g.arc(0,r*.13,r*.2,0,3.14);g.fill()}else{g.arc(lx,r*.05+ly,r*.19,.7,2.44);g.stroke()}g.restore()}
const live=()=>M&&M.step&&M.h.length>1&&M.h[M.h.length-1][0]>now-7;
function priceAt(m,t){const h=m.h;let i=h.length-1;while(i>0&&h[i][0]>t)i--;const a=h[i],b=h[i+1];return b&&t>a[0]?a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]):a[1]}
const firstOpen=()=>Math.ceil((now+1.25)/SEC);
function draw(){g.clearRect(0,0,W,H);if(!M||!M.step||M.h.length<2)return;const st=M.step,c0=Math.floor(D/SEC),fo=firstOpen(),cN=Math.min(Math.ceil((W-nx)/cw)+c0+1,Math.floor((now+74)/SEC)),cA=c0-Math.ceil(nx/cw)-1,cur=M.cur/st;
 const rT=Math.ceil(M.cy+my/rh)+1,rB=Math.floor(M.cy-(H-my)/rh)-1,top=W<900?176:130,bot=H-112,s=W<600,fs=s?12.5:15,rr=s?.24:.31,hv=hover?cells(hover):[],ok=live(),fade=y=>Math.min(1,Math.max(0,(y-top+20)/90),Math.max(0,(bot-y)/60));
 g.textAlign='center';g.textBaseline='middle';const mine=taps.filter(t=>t.mint==M.mint);
 for(let c=cA;c<=cN;c++)for(let r=rB;r<=rT;r++){const y=Y(r+1)+2,e=fade(y);if(e<=0)continue;const x=X(c*SEC)+2,w=cw-4,h=rh-4,xt=M.x.get(c+','+r),hit=xt!=null&&xt<=D,past=c<c0;
  if(hit){g.globalAlpha=e;g.fillStyle=past?'#c4f3df':'#8fe8c4';box(x,y,w,h);g.fill();continue}if(past)continue;
  const open=c>=fo&&ok,on=open&&hv.some(q=>q[0]==c&&q[1]==r),m=c>c0?getM(c,r):0,warm=m?Math.max(0,1-Math.log(m/1.2)/3.4):0;g.globalAlpha=e*(open?1:.45);
  g.fillStyle=on?'#ffd2b5':`rgba(255,${Math.round(252-warm*34)},${Math.round(246-warm*92)},.9)`;box(x,y,w,h);g.fill();g.strokeStyle=on?'#ff7426':'#ecd9c6';g.lineWidth=on?2:1;g.stroke();
  if(m){g.fillStyle=m>=60&&m<150?'#d63a1c':INK;g.globalAlpha=e*(open?1:.5)*(m>=150?.4:m>=40?1:.65+warm*.35);g.font=(m>=40?'800 ':'600 ')+(s?14:16)+'px Gabarito';g.fillText(fmt(m),x+w/2,y+h/2+1)}}
 for(const o of slow.o){if(o[0]!=M.id||o[1]<=c0||me&&me.w.startsWith(o[3]))continue;const y=Y((o[2]+st)/st)+2;g.globalAlpha=fade(y);let n=0;for(const ch of o[3])n+=ch.charCodeAt();roll(X(o[1]*SEC)+cw-10,y+7,8,{c:cols[n%6]})}
 for(const t of mine){const x=X(t.c*SEC)+2,w=cw-4,y=Y(t.hi/st)+2,h=(t.hi-t.lo)/st*rh-4,mid=x+w/2,ym=y+h/2;if(x<-cw)continue;let e=Math.max(.15,fade(y));const won=t.won,gone=!won&&D>(t.c+1)*SEC;
  if(gone)e*=Math.max(0,1-(D-(t.c+1)*SEC)/.8);const s1=calm?1:won?1+.22*Math.max(0,1-(D-t.won)/.45):1+.3*Math.max(0,1-(now-t.t)/.16);
  g.globalAlpha=e*(t.wait?.75:1);g.save();g.translate(mid,ym);g.rotate(tilt(t.c,Math.round(t.lo/st)));g.scale(s1,s1);if(!won&&!gone){g.shadowColor='#ff4f5e66';g.shadowBlur=10;g.shadowOffsetY=3}
  g.fillStyle=won?'#0f9d6c':gone?'#cfc9c8':'#ff5b3a';box(-w/2,-h/2,w,h);g.fill();g.shadowColor='transparent';if(h>18){g.fillStyle='#fff';g.beginPath();g.arc(-w*.27,0,rh*(rr+.02),0,7);g.fill();roll(-w*.27,0,rh*rr*.92,{joy:won});g.fillStyle='#fff';g.font=`800 ${fs}px Gabarito`;g.fillText(fmt(t.m),w*.19,1)}g.restore()}
 g.globalAlpha=1;const P=[];for(const q of M.h)if(q[0]<=D){const x=X(q[0]);if(x>-cw)P.push([x,Y(q[1]/st)])}const py=Y(cur);P.push([nx,py]);
 const path=d=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]+d):g.moveTo(p[0],p[1]+d))},f=g.createLinearGradient(0,0,nx,0);f.addColorStop(0,'#ffb27a');f.addColorStop(1,'#ff5a4a');g.lineJoin=g.lineCap='round';
 g.strokeStyle='#ff742626';g.lineWidth=18;path(4);g.stroke();g.strokeStyle=f;g.lineWidth=10;path(0);g.stroke();g.strokeStyle='#ffffff80';g.lineWidth=2;path(-2);g.stroke();
 const R=s?23:29,gl=g.createRadialGradient(nx,py,R*.6,nx,py,R*2.6);gl.addColorStop(0,'#ff8a3a99');gl.addColorStop(1,'#ff8a3a00');g.fillStyle=gl;g.fillRect(nx-90,py-90,180,180);g.fillStyle='#fff';g.beginPath();g.arc(nx,py,R+3,0,7);g.fill();
 roll(nx,py,R,{a:spin,lx:1,ly:Math.max(-1,Math.min(1,(M.cy-cur)*1.5)),joy:joy>now,blink:now%3.7<.13});
 bits=bits.filter(b=>now-b.t<1);for(const b of bits){const t=now-b.t;g.save();g.globalAlpha=1-t;g.translate(b.x+b.vx*t,b.y+b.vy*t+190*t*t);g.rotate(b.a+t*6);g.fillStyle=b.c;g.fillRect(-6,-2.5,12,5);g.restore()}
 floats=floats.filter(q=>now-q.t<1.4);for(const q of floats){const t=now-q.t;g.globalAlpha=Math.min(1,(1.4-t)*2);g.font='900 27px Gabarito';g.lineWidth=6;g.strokeStyle='#fff';g.fillStyle='#08805a';g.strokeText(q.s,q.x,q.y-24-t*36);g.fillText(q.s,q.x,q.y-24-t*36)}g.globalAlpha=1}
function settle(){for(const t of taps)if(!t.won&&!t.wait&&t.hitAt!=null&&t.hitAt<=D){t.won=D;const s=Math.round(10*t.m);if(t.prac)prac.pts+=s;else if(me){me.pts+=s;clearTimeout(sync.t);sync.t=setTimeout(sync,2500)}top();if(!M||t.mint!=M.mint)continue;joy=now+1.4;const x=X((t.c+.5)*SEC),y=Y((t.lo+t.hi)/2/M.step);floats.push({x,y:y-floats.filter(f=>now-f.t<.7).length*30,s:'+'+s,t:now});
  if(!calm)for(let i=0;i<16;i++)bits.push({x,y,a:Math.random()*6.3,vx:(Math.random()-.5)*200,vy:-60-Math.random()*130,c:['#ff7426','#12b981','#ff4f5e','#ffc24b'][i%4],t:now})}
 if(taps.length>80||taps.some(t=>D>t.c*SEC+60))taps=taps.filter(t=>D<t.c*SEC+60)}

/* input */
function cells([c,r]){return shapes[shape].map(([a,b])=>[c+a,r+b*flip])}
const at=e=>[Math.floor((D+(e.clientX-nx)*SEC/cw)/SEC),Math.floor(M.cy+(my-e.clientY)/rh)];
cv.onpointermove=e=>{hover=M&&M.cy!=null&&e.pointerType=='mouse'?at(e):null;if(hover&&hover[0]<firstOpen())hover=null};cv.onpointerleave=()=>hover=null;
cv.onclick=async e=>{if(openS)return close();if(!M||M.cy==null)return;if(!live())return hint('Prices are catching up. Taps open again in a moment.');
 const fo=firstOpen(),A=at(e);if(A[0]<fo)return A[0]>D/SEC?hint('Too close to the roll. Tap one column further out.'):0;
 const m=M,step=m.step,q=cells(A).filter(([c,r])=>r>0&&!taps.some(t=>t.mint==m.mint&&t.c==c&&Math.abs(t.lo-r*step)<step*.01));if(!q.length)return;const left=tok?(me?me.left:0):prac.left;
 if(tok&&!me)return sync();if(q.length>left)return hint(left?`That shape needs ${q.length} taps. You have ${left} left.`:tok?'Out of taps for today. Hold $TAPE to get more, or come back after 00:00 UTC.':'Practice taps are used up. Connect a wallet to play for SOL.');
 const mine=q.map(([c,r])=>({k:m.id,mint:m.mint,c,lo:r*step,hi:(r+1)*step,m:getM(c,r),t:now,r,prac:!tok,wait:!!tok}));taps.push(...mine);navigator.vibrate&&navigator.vibrate(8);
 if(!tok){prac.left-=q.length;if(!prac.said){prac.said=1;hint('Practice round. Connect a wallet to score for SOL.')}else $('hint').style.opacity=0;return top()}
 $('hint').style.opacity=0;me.left-=q.length;top();let r;try{r=await rpc('tap',{tok,k:m.id,mint:m.mint,step,cells:q})}catch{r={err:'net'}}
 for(const t of mine){const o=(r.ok||[]).find(o=>o.c==t.c&&o.r==t.r);if(o){t.m=o.m;t.wait=false}else taps.splice(taps.indexOf(t),1)}
 if(r.left!=null)me.left=r.left;else if(r.err)me.left+=q.length;top();
 if(r.err)hint({login:'Log in again to keep playing.',slow:'Easy, one tap at a time.',grid:'The grid just moved. Tap again.',feed:'Prices are catching up. Try again in a moment.',out:'Out of taps for today. Hold $TAPE to get more.',net:'No connection. That tap did not count.'}[r.err]||'That tap did not count. Try again.');else if(!r.ok.length)hint('Too late for that column. Tap further out.');if(r.err=='login')logout()};
let ht;function hint(s){$('hint').textContent=s;$('hint').style.opacity=1;clearTimeout(ht);ht=setTimeout(()=>$('hint').style.opacity=0,3000)}

/* frame around the game */
const price=()=>{for(const m of mk){const e=$('p'+m.id);if(e&&m.h.length){const p=m.cur||m.h[m.h.length-1][1],d=Math.min(10,Math.max(2,2-Math.floor(Math.log10(Math.max(m.step||p/1e3,1e-12)))-1));e.textContent='$'+(p<1e-4?p.toPrecision(5).replace(/e-(\d+)/,'e-$1'):p.toFixed(d))}}};
function top(){const L=tok?(me?me.left:'–'):prac.left;$('tl').textContent=L;$('tw').textContent=tok?'taps':'practice';$('tw').style.fontSize=tok?'':'12px';$('pt').textContent=num(tok?me?.pts||0:prac.pts);$('yl').textContent=me&&me.pts?'You, #'+me.rank:'You';$('wb').textContent=me?short(me.w):'Connect';$('pot').textContent=sol(slow.pot||0);
 $('l2').replaceChildren(...(slow.board.length?slow.board.slice(0,2).map((b,i)=>el('li',{},el('b',{textContent:i+1}),el('span',{textContent:short(b.w)}),el('b',{textContent:num(b.p)}))):[el('li',{},el('span',{textContent:'Top 10 get paid'})),el('li',{},el('span',{textContent:'at 00:00 UTC'}))]));const h=$('hn');if(h)h.textContent=slow.here||1}
function bars(){$('sh').innerHTML=Object.keys(shapes).map(n=>{const[w,d]=icon[n],x=17-w/2,z=x+w,a=n=='Slant'?d*flip:d;return`<button role="radio" aria-label="${n}, ${shapes[n].length} taps" aria-checked="${n==shape}" data-n="${n}"><svg viewBox="0 0 34 28"><path transform="rotate(${a} 17 14)" d="M${x} 9H${z}l-2 2 2 2-2 2 2 2-2 2H${x}l2-2-2-2 2-2-2-2z"/></svg>${n}</button>`}).join('');
 $('mk').replaceChildren(...mk.map(m=>{const b=el('button',{role:'radio','aria-checked':m===M},m.sym,el('u',{id:'p'+m.id}));b.onclick=()=>{M=m;floats=[];bits=[];bars()};return b}),el('button',{className:'n','data-s':'here'},el('i',{textContent:'● '}),el('span',{id:'hn',textContent:slow.here||1}),el('u',{textContent:'here now'})));price()}
$('sh').onclick=e=>{const b=e.target.closest('button');if(b){if(b.dataset.n==shape&&shape=='Slant')flip=-flip;shape=b.dataset.n;bars()}};

/* sheets */
let openS=null;const h2=t=>el('h2',{textContent:t}),p=(t,o={})=>el('p',{textContent:t,...o}),ol=rows=>el('ol',{},...rows.map(r=>el('li',{},el('b',{textContent:r[0]}),el('span',{textContent:r[1]}),r[2]!=null?el('b',{textContent:r[2]}):null,r[3]?el('small',{textContent:r[3]}):null)));
const btn=(t,f,c='hot')=>{const b=el('button',{className:'btn '+c,textContent:t});b.onclick=f;return b},lnk=(t,h,c='hot',blank=true)=>el('a',{className:'btn '+c,textContent:t,href:h,...(blank?{target:'_blank',rel:'noopener'}:{})}),go=(t,s)=>btn(t,()=>show(s),'ink');
const toMid=()=>{const s=86400-Math.floor(now||Date.now()/1000)%86400;return Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m'};
const S={best:()=>{let i=0;return[h2("Today's best"),p(`The top 10 split ${sol(slow.pot||0)} when the board resets in ${toMid()}. Payouts go out on their own.`),slow.board.length?ol(slow.board.map((b,n)=>[n+1,short(b.w)+(me&&b.w==me.w?' (you)':''),num(b.p),b.e?sol((slow.pot||0)*SHARE[i++]/100):'new wallet'])):p('No scores yet today. The first hit takes the lead.'),lnk('See payout proof','/proof','ink',false)]},
chat:()=>{const f=el('form'),i=el('input',{id:'msg',maxLength:140,placeholder:'Say something','aria-label':'Message',autocomplete:'off'}),er=p('',{id:'err'});f.append(i,el('button',{className:'btn ink',textContent:'Send'}));f.onsubmit=async e=>{e.preventDefault();const b=i.value.trim();if(!b)return;er.textContent='';let r;try{r=await rpc('say',{tok,body:b})}catch{r={err:'No connection. Try again.'}}if(r.err){er.textContent=r.err=='login'?'Log in again to chat.':r.err;return}i.value='';slow.chat.push({i:1e15+Math.random(),w:me.w,b});drawLog()};return[h2('Chat'),el('ol',{id:'log'}),...(me?[f,er]:[go('Connect to chat','wallet')])]},
here:()=>[h2(`${slow.here||1} here now`),slow.who.length?ol(slow.who.map(w=>['●',short(w)])):p('Nobody has connected a wallet yet.')],
coin:()=>[h2('Hold $TAPE, get more taps'),p('Everyone plays free. Holding adds taps every day.'),ol([['50','Everyone'],['150','100K $TAPE'],['300','1M $TAPE'],['600','5M $TAPE']]),...(slow.ca?[p(slow.ca,{id:'ca'}),btn('Copy contract address',e=>navigator.clipboard.writeText(slow.ca).then(()=>e.target.textContent='Copied').catch(()=>{}),'ink'),lnk('Buy $TAPE on pump.fun','https://pump.fun/coin/'+slow.ca)]:[]),...(slow.x?[lnk('Follow on X',slow.x,'ink')]:[])],
wallet:()=>{if(me)return[h2(short(me.w)),ol([[num(me.pts),'points today','#'+me.rank],[me.left,`taps left of ${me.cap}`],[num(me.bal),'$TAPE held'],[me.hits,'hits today',me.best?'best '+fmt(me.best):null]]),p(me.eligible?'This wallet can be paid from the daily pot.':'This wallet is new. You can play, but payouts need a week of history and 10 transactions.'),btn('Refresh my $TAPE',async e=>{const b=e.target;b.textContent='Checking…';await fn({tok}).catch(()=>{});await sync();show('wallet')},'ink'),btn('Log out',()=>{logout();close()},'')];
 const w=wallets(),u=encodeURIComponent(location.href.split('#')[0]),mob=/iphone|ipad|android/i.test(navigator.userAgent);return[h2('Play for SOL'),p('Sign a message to log in. No deposit and no transaction.'),...(w.length?w.map((x,i)=>btn('Continue with '+x.name,e=>login(x,e.target),i?'ink':'hot')):mob?[lnk('Open in Phantom',`https://phantom.app/ul/browse/${u}?ref=${u}`,'hot',false),lnk('Open in Solflare',`https://solflare.com/ul/v1/browse/${u}?ref=${u}`,'ink',false)]:[p('No Solana wallet found in this browser.'),lnk('Get Phantom','https://phantom.app/download')]),p('',{id:'err'})]}};
function drawLog(){const l=$('log');if(!l)return;const end=l.scrollHeight-l.scrollTop-l.clientHeight<40||!l.childElementCount;l.replaceChildren(...(slow.chat.length?slow.chat.map(c=>el('li',{},el('b',{textContent:short(c.w)}),c.b)):[el('li',{textContent:'No messages yet. Say hi.'})]));if(end)l.scrollTop=l.scrollHeight}
function show(s){const same=openS==s;openS=s;const x=el('button',{id:'x',textContent:'×','aria-label':'Close'});x.onclick=close;$('sheet').replaceChildren(x,...S[s]());$('sheet').hidden=false;if(s=='chat')drawLog();if(!same)x.focus({preventScroll:true})}
function close(){openS=null;$('sheet').hidden=true}
document.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b)show(b.dataset.s)});addEventListener('keydown',e=>e.key=='Escape'&&close());

/* wallets: Wallet Standard first, injected providers as fallback */
const std=[],reg={register:(...w)=>{for(const x of w)if(!std.includes(x)&&x.features?.['solana:signMessage']&&x.features['standard:connect'])std.push(x);if(openS=='wallet'&&!me)show('wallet')}};
addEventListener('wallet-standard:register-wallet',e=>e.detail(reg));dispatchEvent(new CustomEvent('wallet-standard:app-ready',{detail:reg}));
function wallets(){const o=std.map(w=>({name:w.name,sign:async mk=>{const r=await w.features['standard:connect'].connect(),a=(r?.accounts||w.accounts).find(a=>a.chains?.some(c=>c.startsWith('solana:')))||w.accounts[0],m=mk(a.address),[q]=await w.features['solana:signMessage'].signMessage({account:a,message:new TextEncoder().encode(m)});return[a.address,m,q.signature]}}));
 for(const[n,x]of[['Phantom',window.phantom?.solana],['Solflare',window.solflare],['Backpack',window.backpack]])if(x&&x.connect&&!o.some(q=>q.name==n))o.push({name:n,sign:async mk=>{await x.connect();const a=x.publicKey.toString(),m=mk(a),r=await x.signMessage(new TextEncoder().encode(m),'utf8');return[a,m,r.signature||r]}});return o}
async function login(w,b){const t=b.textContent;b.textContent='Waiting for your wallet…';b.disabled=true;try{const[wallet,msg,s]=await w.sign(a=>`TAPE\nSign to play. This is free and is not a transaction.\n\nWallet: ${a}\nTime: ${new Date(off==null?Date.now():(Date.now()/1000+off)*1000).toISOString()}`);b.textContent='Checking…';const r=await fn({wallet,msg,sig:btoa(String.fromCharCode(...new Uint8Array(s)))});if(!r.tok)throw Error(r.err||'Could not log in. Try again.');tok=r.tok;store.set('tape_tok',tok);taps=taps.filter(t=>!t.prac);await sync();close();hint(`You're in. ${me?.left??50} taps for today.`)}
 catch(e){b.textContent=t;b.disabled=false;const x=$('err');if(x)x.textContent=/reject|denied|cancel/i.test(e.message)?'You closed the wallet before signing.':e.message||'Could not log in. Try again.'}}

/* loop */
let pT=0,wasLive=true;function frame(t){const dt=Math.min(.1,(t-last)/1000);last=t;if(off!=null){now=Date.now()/1000+off;D=now-LAG;for(const m of mk)if(m.h.length&&m.step){m.cur=priceAt(m,D);const u=m.cur/m.step;m.cy=m.cy==null||Math.abs(m.cy-u)>12?u:m.cy+(u-m.cy)*Math.min(1,dt*1.5)}settle();if(t-pT>200){pT=t;price()}
  if(M&&M.c.size>4000)M.c.clear();const l=live();if(!l&&t-lastHint>2500){lastHint=t;hint('Prices are catching up. Taps open again in a moment.')}}
 spin+=dt*1.6;draw();requestAnimationFrame(frame)}
size();addEventListener('resize',size);bars();top();sync();document.fonts.load('700 16px Gabarito');requestAnimationFrame(frame);
}
