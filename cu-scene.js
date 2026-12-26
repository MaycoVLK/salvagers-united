/* =====================================================================
   COURIERS UNITED · L'hologramme du dashboard (cu-pont.js)
   Un objet en fil de fer, dessiné au canvas 2D dans la couleur du style, qui se transforme quand le sujet change.
     var h = CUScene(canvas) ; h.show('rock') : ship, route, rock, crate, helm, crew, gate
   Chaque style a sa façon de le dessiner et de le transformer (html[data-look]) :
     Terminal : des points de lumière qui voyagent d'une forme à l'autre ;
     Néon : les mêmes points, dédoublés dans les deux couleurs du style, qui se recollent après un décrochage ;
     Matériel de bord : l'objet vu dans la lunette du radar, révélé par le balayage ;
     Rétro : des traits de tube cathodique, douze images par seconde, effacés et redessinés ligne par ligne.
   Il s'arrête tout seul hors de l'écran, onglet caché, et tourne au ralenti dans l'overlay (le jeu passe avant).
   ===================================================================== */
(function(){
'use strict';
const N=1700;
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,V=(x,y,z)=>[x,y,z];
 const pts=E=>{const L=E.map(e=>Math.hypot(e[0][0]-e[1][0],e[0][1]-e[1][1],e[0][2]-e[1][2])),T=L.reduce((a,b)=>a+b,0),o=[];let i=0,acc=0;for(let n=0;n<N;n++){const d=n/N*T;while(i<E.length-1&&acc+L[i]<d){acc+=L[i];i++}const t=(d-acc)/(L[i]||1),a=E[i][0],b=E[i][1];o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t])}return o};
 const loop=(P,c=1)=>P.map((p,i)=>[p,P[(i+1)%P.length]]).slice(0,c?P.length:P.length-1);
 const mir=E=>E.concat(E.map(e=>e.map(p=>[-p[0],p[1],p[2]])));
 const ship=()=>{const R=[[-1.25,.03,.03],[-.95,.12,.09],[-.45,.24,.17],[.1,.32,.24],[.62,.34,.25],[.98,.26,.2]].map(([z,w,h])=>[[-w,-h*.6,z],[-w*.5,-h,z],[w*.5,-h,z],[w,-h*.6,z],[w,h*.5,z],[w*.5,h,z],[-w*.5,h,z],[-w,h*.5,z]]);let E=[];R.forEach((r,i)=>{E=E.concat(loop(r));if(i)r.forEach((p,k)=>E.push([R[i-1][k],p]))});
  const W=mir([...loop([[.3,.02,-.1],[1.25,.16,.55],[1.25,.16,.86],[.33,.02,.72]]),[[.3,.02,.3],[1.25,.16,.7]],[[.8,.09,.22],[.8,.09,.79]],...loop([[.2,-.24,.55],[.36,-.62,.95],[.36,-.62,1.12],[.2,-.2,.96]])]);
  const en=mir([.62,1.12].flatMap(z=>loop(Array.from({length:10},(_,i)=>[.52+.13*Math.cos(i*.628),.08+.13*Math.sin(i*.628),z]))).concat([0,2,5,7].map(i=>[[.52+.13*Math.cos(i*.628),.08+.13*Math.sin(i*.628),.62],[.52+.13*Math.cos(i*.628),.08+.13*Math.sin(i*.628),1.12]])));
  return (E.concat(W,en,loop([[-.13,-.2,-.78],[.13,-.2,-.78],[.17,-.33,-.2],[-.17,-.33,-.2]])))};
 const ball=(x,y,z,r,n=6,m=9)=>{const E=[];for(let i=1;i<n;i++){const a=Math.PI*i/n;E.push(...loop(Array.from({length:22},(_,k)=>[x+r*Math.sin(a)*Math.cos(k*.2856),y+r*Math.cos(a),z+r*Math.sin(a)*Math.sin(k*.2856)])))}for(let k=0;k<m;k++){const b=Math.PI*2*k/m;E.push(...loop(Array.from({length:11},(_,i)=>{const a=Math.PI*i/10;return[x+r*Math.sin(a)*Math.cos(b),y+r*Math.cos(a),z+r*Math.sin(a)*Math.sin(b)]}),0))}return E};
 const route=()=>{const arc=Array.from({length:40},(_,i)=>{const t=i/39;return[-.82+1.72*t,.42-.72*t-.62*Math.sin(Math.PI*t),.12*Math.sin(Math.PI*2*t)]});return ([...ball(-.82,.42,0,.42),...ball(.95,-.32,0,.3,5,8),...loop(arc,0),...loop(arc,0),...loop(Array.from({length:30},(_,i)=>[.95+.5*Math.cos(i*.2094),-.32+.1*Math.sin(i*.2094),.5*Math.sin(i*.2094)]))])};
 const rock=()=>{const t=1.618;let Vx=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]],F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];const M={},mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(M[k]==null){M[k]=Vx.length;Vx.push([0,1,2].map(i=>(Vx[a][i]+Vx[b][i])/2))}return M[k]};F=F.flatMap(([a,b,c])=>{const x=mid(a,b),y=mid(b,c),z=mid(c,a);return[[a,x,z],[b,y,x],[c,z,y],[x,y,z]]});Vx=Vx.map(p=>{const l=Math.hypot(...p),r=.78+.36*rnd();return[p[0]/l*r*1.12,p[1]/l*r*.86,p[2]/l*r]});const S=new Set(),E=[];F.forEach(f=>[[0,1],[1,2],[2,0]].forEach(([i,j])=>{const a=Math.min(f[i],f[j]),b=Math.max(f[i],f[j]);if(!S.has(a+'_'+b)){S.add(a+'_'+b);E.push([Vx[a],Vx[b]])}}));return (E)};
 const crate=()=>{const B=(w,h,d,x=0,y=0,z=0)=>{const c=(a,b,e)=>[x+a*w,y+b*h,z+e*d],E=[];[[1,0,0],[0,1,0],[0,0,1]].forEach((u,k)=>{for(const p of[-1,1])for(const q of[-1,1]){const a=[0,0,0],b=[0,0,0];a[k]=-1;b[k]=1;const o=[0,1,2].filter(i=>i!==k);a[o[0]]=b[o[0]]=p;a[o[1]]=b[o[1]]=q;E.push([c(...a),c(...b)])}});return E};
  let E=[...B(.86,.6,.6),...B(.8,.54,.61),...B(.87,.54,.54)];for(const z of[-.6,.6])for(let x=-.6;x<=.61;x+=.3)E.push([[x,-.54,z],[x,.54,z]]);for(const y of[-.6,.6])E.push([[-.86,y,-.6],[.86,y,.6]],[[.86,y,-.6],[-.86,y,.6]]);E.push(...B(.2,.06,.03,0,-.2,.63),...B(.2,.06,.03,0,-.2,-.63));return (E)};
 const helmE=()=>{const E=[];for(let i=1;i<8;i++){const a=.3+i*.27,r=.92*Math.sin(a),y=-.92*Math.cos(a);E.push(...loop(Array.from({length:26},(_,k)=>[r*Math.cos(k*.2417),y,r*1.12*Math.sin(k*.2417)])))}for(let k=0;k<12;k++){const b=k*.5236;E.push(...loop(Array.from({length:9},(_,i)=>{const a=.3+i*.24;return[.92*Math.sin(a)*Math.cos(b),-.92*Math.cos(a),1.03*Math.sin(a)*Math.sin(b)]}),0))}
  const vis=(s,o)=>loop(Array.from({length:24},(_,k)=>{const t=k*.2618,x=.62*s*Math.sign(Math.cos(t))*Math.abs(Math.cos(t))**.7,y=.3*s*Math.sign(Math.sin(t))*Math.abs(Math.sin(t))**.7;return[x,y-.08,-Math.sqrt(Math.max(.05,1.16-x*x-y*y))-o]}));E.push(...vis(1,.02),...vis(1,.02),...vis(.9,.05),...vis(.9,.05));for(const y of[.62,.74])E.push(...loop(Array.from({length:26},(_,k)=>[.66*Math.cos(k*.2417),y,.74*Math.sin(k*.2417)])));return E},helm=()=>helmE();
 const crew=()=>{const H=helmE();return ([[0,-.05,-.45,.62],[-.82,.1,.35,.5],[.82,.1,.35,.5]].flatMap(([x,y,z,k])=>H.map(e=>e.map(p=>[x+p[0]*k,y+p[1]*k,z+p[2]*k]))))};
 const gate=()=>{const E=[],R=(r,z,n=48)=>Array.from({length:n},(_,k)=>[r*Math.cos(k*6.2832/n),r*Math.sin(k*6.2832/n),z]);for(const[r,z]of[[1.05,-.14],[1.05,.14],[.86,-.1],[.86,.1]])E.push(...loop(R(r,z)));for(let k=0;k<24;k++){const a=k*.2618,c=Math.cos(a),s=Math.sin(a);E.push([[1.05*c,1.05*s,-.14],[.86*c,.86*s,-.1]],[[1.05*c,1.05*s,.14],[.86*c,.86*s,.1]],[[1.05*c,1.05*s,-.14],[1.05*c,1.05*s,.14]])}for(let k=0;k<4;k++){const a=k*1.5708+.785,c=Math.cos(a),s=Math.sin(a);E.push(...loop([[1.05*c-.1*s,1.05*s+.1*c,0],[1.28*c-.05*s,1.28*s+.05*c,0],[1.28*c+.05*s,1.28*s-.05*c,0],[1.05*c+.1*s,1.05*s-.1*c,0]]))}for(let r=.15;r<.8;r+=.16)E.push(...loop(R(r,-.02+r*.1,36)));return (E)};

const SHAPES={ship,route,rock,crate,helm,crew,gate},FACE={route:1,crew:1,helm:1,gate:1},C={};
// formes calculées à la première utilisation
const get=n=>C[n]||(C[n]=(E=>({E,P:pts(E)}))(SHAPES[n]()));
const mix=Array.from({length:N},(_,i)=>i);for(let i=N-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[mix[i],mix[j]]=[mix[j],mix[i]]}
const DL=mix.map(i=>i/N*.45);
window.CUScene=function(cv){
 const g=cv.getContext('2d'),root=document.documentElement,rm=matchMedia('(prefers-reduced-motion:reduce)'),slow=/[?&]overlay=1/.test(location.search);
 let name='',old='',from=null,to=null,cur=null,t0=-1e9,W=0,H=0,D=1,raf=0,seen=true,lastT=0,look='',col='',col2='';
 const paint=()=>{const c=getComputedStyle(cv);look=root.getAttribute('data-look')||'terminal';col=c.color;col2=c.getPropertyValue('--l-a2').trim()||col};
 const size=()=>{const w=cv.offsetWidth,h=cv.offsetHeight;D=Math.min(2,window.devicePixelRatio||1);if(w!==W||h!==H){W=w;H=h;cv.width=Math.round(w*D);cv.height=Math.round(h*D)}};
 const draw=now=>{
  size();if(!W||!to)return;const still=rm.matches,T=still?0:now/1000,k=still?9:(now-t0)/1150,scope=look==='bord',retro=look==='retro',tq=retro?Math.floor(T*12)/12:T;
  const yaw=FACE[name]?Math.sin(tq*.45)*.42+.15:tq*.32+.6,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(-.34),sp=Math.sin(-.34),S=Math.min(W,H)*(scope?.27:.335),X=W/2,Y=H*(scope?.5:.47),bob=still?0:Math.sin(tq*.9)*.03;
  const pr=q=>{const x=q[0]*cy+q[2]*sy,z0=-q[0]*sy+q[2]*cy,y=(q[1]+bob)*cp-z0*sp,z=(q[1]+bob)*sp+z0*cp,p=3.6/(3.6+z);return[X+x*S*p,Y+y*S*p,z,p]};
  g.setTransform(D,0,0,D,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);g.fillStyle=g.strokeStyle=col;
  if(!scope){ /* socle de lumière */
   g.lineWidth=1;for(let i=0;i<3;i++){g.globalAlpha=[.42,.2,.1][i];g.beginPath();g.ellipse(X,H*.86,S*(1.02+i*.24),S*(.19+i*.045),0,0,7);g.stroke()}
   const gr=g.createLinearGradient(0,H*.86,0,H*.2);gr.addColorStop(0,col);gr.addColorStop(1,'transparent');g.globalAlpha=.07;g.fillStyle=gr;g.beginPath();g.moveTo(X-S*1.02,H*.86);g.lineTo(X-S*1.35,H*.16);g.lineTo(X+S*1.35,H*.16);g.lineTo(X+S*1.02,H*.86);g.fill();g.fillStyle=col}
  if(retro){ /* traits : l'ancienne forme s'efface du haut vers le bas, la nouvelle la suit */
   const cut=Math.min(1.2,k*1.3)*H,seg=(E,a,b)=>{if(b<=a)return;g.save();g.beginPath();g.rect(0,a,W,b-a);g.clip();for(let f=0;f<2;f++){g.beginPath();for(const e of E){const p=pr(e[0]),q=pr(e[1]);if((p[2]+q[2]<.1)!==!!f)continue;g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1])}g.globalAlpha=f?.95:.28;g.lineWidth=f?1.5:1;g.stroke()}g.restore()};
   seg(get(name).E,0,cut);if(old&&cut<H){seg(get(old).E,cut+3,H);g.globalAlpha=1;g.fillRect(X-S*1.5,cut,S*3,2)}g.globalAlpha=1;return}
  const neon=look==='neon',gl=neon&&k<1.1?Math.sin(k*Math.PI/1.1)*S*.09:0,sw=scope?(T*65.45+270)%360:0;
  if(scope&&g.createConicGradient){const c=g.createConicGradient((sw-90)/57.3,X,Y);c.addColorStop(0,col);c.addColorStop(.004,'transparent');c.addColorStop(.8,'transparent');c.addColorStop(1,col);g.globalAlpha=.3;g.fillStyle=c;g.beginPath();g.arc(X,Y,Math.min(W,H)*.47,0,7);g.fill();g.fillStyle=col}
  if(neon)g.globalCompositeOperation='lighter';
  for(let i=0;i<N;i++){let e=Math.max(0,Math.min(1,(k-DL[i])/.55));e=e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2;const a=from[i],b=to[i],w=Math.sin(Math.PI*e)*.28,q=cur[i];
   q[0]=a[0]+(b[0]-a[0])*e+w*Math.sin(i);q[1]=a[1]+(b[1]-a[1])*e+w*Math.cos(i*1.7);q[2]=a[2]+(b[2]-a[2])*e+w*Math.sin(i*2.3);
   const p=pr(q),z=p[2],s=(1.05+(.9-z)*.55)*p[3]*Math.max(.8,S/210);let al=Math.max(.13,Math.min(1,.62-z*.42));
   if(scope){const an=(Math.atan2(p[1]-Y,p[0]-X)*57.3+90+360)%360,d=(sw-an+720)%360;al*=.5+.5*Math.max(0,1-d/250)}
   g.globalAlpha=al;
   if(neon){const o=1.1+gl;g.fillStyle=col;g.fillRect(p[0]-s/2-o,p[1]-s/2,s,s);g.fillStyle=col2;g.fillRect(p[0]-s/2+o,p[1]-s/2,s,s)}
   else g.fillRect(p[0]-s/2,p[1]-s/2,s,s)}
  g.globalAlpha=1};
 const tick=now=>{raf=0;const gap=look==='retro'?82:slow?31:0;if(now-lastT>=gap){lastT=now;draw(now)}kick()};
 const kick=()=>{if(raf||document.hidden||!seen||!cv.isConnected||!to)return;if(rm.matches&&performance.now()-t0>1500&&lastT>t0){return}raf=requestAnimationFrame(tick)};
 if(window.IntersectionObserver)new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;kick()}).observe(cv);
 if(window.ResizeObserver)new ResizeObserver(()=>{if(rm.matches)lastT=0;kick()}).observe(cv);
 document.addEventListener('visibilitychange',kick);
 return{paint(){paint();lastT=0;kick()},show(n){
  if(!SHAPES[n])n='gate';paint();if(n===name){kick();return}
  const P=get(n).P;if(!cur){cur=P.map(p=>[...p]);from=P;t0=-1e9}else{from=cur.map(p=>[...p]);t0=performance.now()}
  old=name;name=n;to=P;kick()}}
};
})();
