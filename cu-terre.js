/* =====================================================================
   COURIERS UNITED · Le relief de la Map (prototype « Map CU · Nyx I », validé le 30/12/2026)
   Un seul canvas WebGL 2 : la planète en nuage de points → plongeon → l'île en relief → détourage → survol jusqu'à un point.
   Aucun texte ni bouton ici : l'habillage est dans cu-map.js, qui donne les couleurs du style (paint) et reçoit les gestes.
     CUTerre.ok()                       : ce navigateur sait-il l'afficher ?
     CUTerre.zone(w, la, lo, large)     : le relief autour d'un point (api/relief.js), gardé en mémoire ; large = avec le paysage autour, en plus léger, jusqu'à l'horizon
     T = CUTerre.create(canvas, { ov, frame(T), tap({ z, x, y, mer }), pin(id) , busy() })
       T.globe(astre, points|null)      : astre affiché ; points = [[x, y, z, h]…] dessinés pour un astre sans relief
       T.pins([{ id, la, lo }]) · T.sel · T.hov · T.aim(la, lo, d) · T.free()
       T.dive(zone, { me, cut }) · T.rise() · T.mode('3d' | 'plan') · T.view() → globe | plonge | ile | vol
       T.trace(x, y) → { km2, km, top, px, py, r:[contours], has(x, y) } · T.poly(80) : la côte simplifiée · T.clear()
       T.me, T.to = { x, y, z } | null  · T.plots([{ id, poly, c }]) en mètres · T.fly(A, B, fini) · T.stop()
       T.biomes(image, couleurs | rien) · T.seul(k | -1) · T.sous() → { x, y, b } : les biomes de l'astre (cu-biomes.js), une teinte par zone ; zone sous la souris, null sur l'eau
       T.loc(la, lo) / T.geo(x, y) / T.alt(x, y) · T.at([x, y, z]) → pixels · T.nail(la, lo) → pixels sur le globe · T.photo(la0, lo0) → vue du dessus calée
   Unités : l'île est en mètres (x est, y nord, z haut) autour du centre de sa zone ; le globe a un rayon de 1.
   Le relief vient des fichiers du jeu, calculé par nos soins (api/_relief.js) : ni texture, ni fichier du jeu. JAMAIS de télémétrie ici.
   ===================================================================== */
(function(){
'use strict';
const D=Math.PI/180,mix=(a,b,t)=>a+(b-a)*t,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),ez=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,eo=t=>1-Math.pow(1-t,3),sm=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,petit=Math.min(innerWidth,innerHeight)<600,ZX=1.5,FOV=38*D;
let sait=null;function ok(){if(sait==null){try{const g=document.createElement('canvas').getContext('webgl2');sait=!!g;const x=g&&g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}catch(e){sait=false}}return sait}

/* ---------- le relief d'un coin de sol ---------- */
const memo=new Map;
function zone(w,la,lo,large){la=Math.round(la*50)/50;lo=Math.round(((lo+540)%360-180)*50)/50;const k=w+la+','+lo+(large?'+':'');if(memo.has(k))return memo.get(k);if(memo.size>10)memo.delete(memo.keys().next().value);
 const p=fetch('/api/relief?w='+w+'&la='+la+'&lo='+lo+(large?'&l=1':'')).then(r=>{if(!r.ok)throw Error('relief '+r.status);return r.arrayBuffer()}).then(b=>{const v=new DataView(b);if(v.getUint32(0)!==0x43555a31)throw Error('relief');const l=v.getUint32(4,true),o=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,l))),lis=(p,q)=>{const n=q.n,d=new Int16Array(b,p,n*n),H=new Float32Array(n*n);for(let j=0,k=0;j<n;j++){let a=0;for(let i=0;i<n;i++,k++){a=(a+d[k])<<16>>16;H[k]=q.b+(a<0?a+65536:a)/q.u}}return H};
  o.w=w;o.H0=lis(8+l,o);if(o.loin)o.loin.H0=lis(8+l+o.n*o.n*2,o.loin);return o});
 memo.set(k,p);p.catch(()=>memo.delete(k));return p}

function create(cv,opt){
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:opt.ov?'low-power':'high-performance'});if(!gl)return null;
const G=768;let FO=[.027,.031,.039],AC=[1,.64,.23],FT=[.027,.031,.039],TE=[1,1,1,0],RP=1e6;
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp sampler2D;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}}
function vao(attrs,idx){const o=gl.createVertexArray();gl.bindVertexArray(o);attrs.forEach(([d,n],i)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)});if(idx){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW)}gl.bindVertexArray(null);return o}
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nz=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
const persp=(f,a,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const look=(e,c,u)=>{const z=nz(sub(e,c)),x=nz(cr(u,z)),y=cr(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])};

const TN='uniform vec4 te;vec3 tn(vec3 c){return mix(c,dot(c,vec3(.35,.5,.15))*te.rgb*1.15,te.a);}\n';
const HASH='float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n';
const pGlobe=prog(`layout(location=0)in vec4 a;layout(location=1)in float h;layout(location=2)in float bi;uniform mat4 m;uniform vec3 e,fr,pal[12];uniform float dpr,al,na,t,gros,cu,seul[12];out float o;out vec3 c;
void main(){vec3 n=a.xyz;float r=1.+max(h-.15,0.)*.035;vec3 q=mix(n*(1.6+a.w*3.),n*r,na);gl_Position=m*vec4(q,1.);float d=distance(e,q),f=dot(n,normalize(e-q));
bool ter=h>.15;vec3 vu=normalize(e),co=normalize(cross(vec3(0.,0.,1.),vu));float jour=smoothstep(-.5,.9,dot(n,normalize(vu*.5-co*.8+vec3(0.,0.,.4))));
gl_PointSize=clamp((ter?2.5+h*1.6:1.3)*dpr*gros*2.1/pow(d,.75),1.,9.*dpr*gros);
c=ter?mix(vec3(.62,.6,.57),vec3(1.,.97,.92),smoothstep(.3,1.,h))*(.3+.95*jour):vec3(.36,.42,.5)*(.4+.6*jour);
o=(ter?.95:.42)*al*smoothstep(-.02,.25,f)*mix(.6+.4*sin(t*2.+a.w*40.),1.,ter?1.:.4);
if(ter&&cu>0.){int i=int(bi+.5);float w=cu*1.25-acos(clamp(dot(n,fr),-1.,1.))/3.1416-a.w*.06,k=smoothstep(0.,.1,w),z=seul[i],l=(.5+.55*jour)*(.72+.4*h);vec3 p=mix(vec3(dot(pal[i],vec3(.3,.5,.2)))*.5,pal[i],z)*l;c=mix(c,p+vec3(.55)*(1.-smoothstep(.1,.26,w)),k);gl_PointSize*=1.+k*(.22+.16*z)+.9*k*(1.-smoothstep(.06,.24,w));o*=mix(1.,.2+.8*z,k);}
if(na<1.)o=al*na*(ter?.9:.4);}`,
`in float o;in vec3 c;out vec4 f;${TN}void main(){vec2 p=gl_PointCoord-.5;float d=length(p);f=vec4(tn(c),o*smoothstep(.5,.32,d));}`);
const pBoule=prog(`layout(location=0)in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,.999,1.);}`,
`in vec2 v;out vec4 f;uniform vec3 e,X,Y,Z,cib;uniform vec2 k;uniform vec3 fo,ac;uniform float al,t,pl;${HASH}${TN}
void main(){vec3 d=normalize(v.x*k.x*X+v.y*k.y*Y-Z);float b=dot(e,d),c=dot(e,e)-1.,q=b*b-c;vec3 col=fo;
vec2 s=vec2(atan(d.y,d.x),asin(d.z))*vec2(90.,90.);vec2 i=floor(s);float r=ha(i);if(r>.965){float w=length(fract(s)-.5);col+=vec3(.75,.78,.85)*smoothstep(.12,.0,w)*(r-.965)*28.*(.6+.4*sin(t*1.5+r*900.));}
float h=length(e+d*max(-b,0.));if(q>0.&&b<0.){vec3 n=e+d*(-b-sqrt(q));col=fo*1.2+vec3(.05,.06,.075)*pow(1.-abs(dot(n,d)),2.5);
float g=acos(clamp(dot(n,cib),-1.,1.));for(int j=0;j<2;j++){float w=fract(t*.35+float(j)*.5);col+=ac*pl*smoothstep(.012,.0,abs(g-w*.2))*(1.-w)*.9;}}
else col+=vec3(.5,.56,.66)*exp(-(h-1.)*15.)*.34;
f=vec4(tn(col),al);}`);
const SOL=`uniform sampler2D H,N,Q;uniform float g,hf,zx,mer,trou,bord;bool dedans(vec2 w){return max(abs(w.x),abs(w.y))<trou;}ivec2 ix(vec2 a){return ivec2(a);}float al_(vec2 a){return texelFetch(H,ix(a),0).r;}\n`;
const BRUIT=HASH+'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1.,0.)),f.x),mix(ha(i+vec2(0.,1.)),ha(i+1.),f.x),f.y);}float fb(vec2 p){return vn(p)*.5+vn(p*2.13+7.)*.27+vn(p*4.6+3.)*.15+vn(p*9.7)*.08;}\n';
const pSol=prog(SOL+`layout(location=0)in vec2 a;uniform mat4 m;uniform float mo;uniform vec4 pj;uniform vec2 pc;out float h;out vec2 w,uv;out float bf;void main(){h=al_(a);uv=(a+.5)/g;w=(a/(g-1.)*2.-1.)*hf*vec2(1.,-1.);bf=texelFetch(Q,ix(a),0).r;vec3 q=vec3(w,max(h,mer)*zx*mo);if(pj.x>.5){float k=w.y*pj.y;q=vec3(w.x*pj.z*(1.+k)+pc.x,w.y-w.x*w.x*pj.y*.5+pc.y,0.);}gl_Position=m*vec4(q,1.);}`,
SOL+BRUIT+TN+`in float h;in vec2 w,uv;in float bf;out vec4 f;uniform vec3 s,eye,fo,ac;uniform float al,on,t,se,bru,plan;uniform vec2 moi;
void main(){if(dedans(w))discard;float r=length(w)/hf,bo=mix(1.,smoothstep(1.,trou>0.?.5:.74,r),bord),hm=h-mer;vec3 fond=mix(fo,vec3(.075,.092,.115),bru),c;float dist=distance(eye,vec3(w,max(h,mer)*zx));
if(hm<=0.){float p=clamp(-hm/70.,0.,1.);c=mix(vec3(.15,.215,.265),vec3(.045,.062,.082),pow(p,.5));
 float v=sin(hm*.55+t*1.2+sin(w.x*.004+t*.3)*1.2);c+=vec3(.5,.6,.68)*smoothstep(.93,1.,v)*.13*exp(hm*.09);
 c+=vec3(.75,.8,.82)*exp(hm*.7)*.26;c=mix(fond,c,bo);}
else{vec4 n=texture(N,uv);vec2 pn=(n.rg*2.-1.)*3.;float pr=smoothstep(3200.,250.,dist),gr=.5;if(pr>.01){vec2 z=w/34.;float f0=fb(z);pn-=vec2(fb(z+vec2(.06,0.))-f0,fb(z+vec2(0.,.06))-f0)*7.5*pr;gr=fb(w/9.+f0*2.);}vec3 q=normalize(vec3(pn,1.));float l=max(dot(q,s),0.);
 float e=clamp(h/240.,0.,1.);vec3 b=mix(vec3(.33,.335,.33),vec3(.93,.91,.87),pow(e,.6));float ro=smoothstep(.93,.72,q.z);b=mix(b,b*vec3(.62,.6,.6),ro);
 c=b*(vec3(.12,.135,.16)+vec3(1.34,1.27,1.17)*l)*mix(.42,1.05,n.b)*mix(1.,.62+.62*gr,pr);c=c/(1.+c*.32);
 float a=h/10.,d=fwidth(a)+1e-4,k=abs(fract(a-.5)-.5)/d;float big=abs(fract(h/50.-.5)-.5)/(fwidth(h/50.)+1e-4);c=mix(c,vec3(1.,.96,.9),(1.-smoothstep(.4,1.2,k))*.16*(1.-smoothstep(.25,.6,d))*(.35+plan*.65)+(1.-smoothstep(.5,1.4,big))*.25*(.3+plan*.7));
 if(bf<.999&&trou<=0.){float x=bf-on;float fr=smoothstep(.05,0.,abs(x))*step(on,1.05);c+=ac*(fr*.9+(x<0.?.055:0.));}
 c=mix(fond,c,bo);}
c=mix(c,vec3(.075,.092,.115),bru*(1.-exp(-dist/6500.)));f=vec4(tn(c),al);}`);
const pPts=prog(SOL+HASH+`layout(location=0)in vec2 a;uniform mat4 m;uniform float na,dpr,al,mo,H0;out float o;out vec3 c;void main(){float h=al_(a),r=ha(a*.37),r2=ha(a.yx*.71+3.);vec2 w=(a/(g-1.)*2.-1.)*hf*vec2(1.,-1.);
float d=clamp(na*1.7-r*.35-length(w)/hf*.35,0.,1.);d=1.-pow(1.-d,3.);vec3 q=vec3(w,max(h,mer)*zx),z=vec3(w*(1.+r2*1.5)+vec2(sin(r*40.),cos(r*40.))*hf*.35,H0*(.05+r*.6));
gl_Position=m*vec4(mix(z,q,d),1.);gl_PointSize=clamp((h>mer?1.9:1.1)*dpr*(1.+(1.-d)*1.2),1.,7.);c=h>mer?mix(vec3(.75,.73,.7),vec3(1.),clamp(h/200.,0.,1.)):vec3(.35,.42,.5);
o=dedans(w)?0.:al*(h>mer?.9:.32*step(.6,r2))*mix(1.,smoothstep(1.,trou>0.?.5:.75,length(w)/hf),bord)*smoothstep(0.,.15,na);}`,
`in float o;in vec3 c;out vec4 f;${TN}void main(){f=vec4(tn(c),o*smoothstep(.5,.3,length(gl_PointCoord-.5)));}`);
const pMur=prog(`layout(location=0)in vec4 a;uniform mat4 m;uniform float on,ht;out float k,q,l;void main(){k=a.z;l=a.w;q=(on-a.w)*5.;float e=clamp(q,0.,1.);gl_Position=m*vec4(a.xy,1.5+a.z*ht*(.25+.75*e*(1.+.9*exp(-max(q-1.,0.)*1.3))),1.);}`,
`in float k,q,l;out vec4 f;uniform float al;uniform vec3 ac;void main(){if(q<0.)discard;float e=exp(-max(q,0.)*.55);float b=k<.045?1.:pow(1.-k,2.4)*(.34+.6*e);f=vec4(mix(ac,mix(ac,vec3(1.),.78),k<.045?.35+e*.5:e*.6),b*al);}`);
const pFx=prog(`layout(location=0)in vec3 a;uniform mat4 m;uniform vec3 p,rx;uniform vec2 sz;out vec2 v;void main(){v=a.xy;gl_Position=m*vec4(p+(a.z<.5?rx*a.x*sz.x+vec3(0,0,(a.y*.5+.5)*sz.y):vec3(a.xy*sz.x,sz.y)),1.);}`,
`in vec2 v;out vec4 f;uniform vec3 c;uniform float t,al,mode;void main(){float o;if(mode<.5){float x=abs(v.x);o=(exp(-x*x*60.)+exp(-x*6.)*.25)*pow(1.-(v.y*.5+.5),1.3);}else{float r=length(v);if(r>1.)discard;float w=fract(t*.5);o=smoothstep(.09,0.,abs(r-w))*(1.-w)+smoothstep(.07,0.,abs(r-.28))+smoothstep(.12,.05,r);}f=vec4(c,o*al);}`);
const pTrait=prog(`layout(location=0)in vec4 a;uniform mat4 m;out float s;void main(){s=a.w;gl_Position=m*vec4(a.xyz,1.);}`,`in float s;out vec4 f;uniform vec3 ac;uniform float t,al;void main(){float d=fract(s*.011-t*1.1);f=vec4(ac,al*(.22+.78*smoothstep(.35,.95,d)));}`);
const pCiel=prog(`layout(location=0)in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,.9999,1.);}`,`in vec2 v;out vec4 f;uniform vec3 X,Y,Z;uniform vec2 k;uniform vec3 fo;uniform float al;${HASH}${TN}
void main(){vec3 d=normalize(v.x*k.x*X+v.y*k.y*Y-Z);float h=max(d.z,0.);vec3 c=mix(fo,vec3(.075,.092,.115),exp(-h*5.));c+=vec3(.075,.082,.09)*h*7.*exp(1.-h*7.);vec2 s=vec2(atan(d.y,d.x),asin(d.z))*80.,i=floor(s);float r=ha(i);if(r>.96)c+=vec3(.8,.83,.9)*smoothstep(.13,0.,length(fract(s)-.5))*(r-.96)*24.*smoothstep(.02,.3,h);f=vec4(tn(d.z<0.?vec3(.075,.092,.115):c),al);}`);
const quad=vao([[new Float32Array([-1,-1,1,-1,-1,1,1,1]),2]]),fx=vao([[new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),3]]),fxS=vao([[new Float32Array([-1,-1,1,1,-1,1,-1,1,1,1,1,1]),3]]);

const pPar=prog(`layout(location=0)in vec4 a;layout(location=1)in vec4 c;uniform mat4 m;uniform float ht;out float k;out vec4 q;void main(){k=a.w;q=c;gl_Position=m*vec4(a.xy,a.z*${ZX.toFixed(1)}+2.+a.w*ht,1.);}`,`in float k;in vec4 q;out vec4 f;uniform float al,on;void main(){float z=q.a>.5&&abs(q.a-on)<.1?1.6:1.;f=vec4(q.rgb,min(1.,(k<.06?1.:pow(1.-k,1.8)*.5*z)*al));}`);

/* ---------- données ---------- */
let globeV=null,nbG=0,gros=1,astre=null;const globes=new Map,sols=new Map;
function globe(o,pts){if(astre===o.id&&globeV)return;astre=o.id;coupe(bc,['cu']);bc.cu=0;carte=null;RP=o.r;const fini=(A,B,g)=>{if(astre!==o.id)return;const v=vao([[new Float32Array(A),4],[new Float32Array(B),1]]);globes.set(o.id,[v,B.length,g,A]);pose(o.id)};
 function pose(id){const g=globes.get(id);globeV=g[0];nbG=g[1];gros=g[2];gc.na=calme?1:0;va(gc,{na:1},vue1?1300:2400,eo);vue1=1;reveil()}
 if(globes.has(o.id)){pose(o.id);return}globeV=null;
 if(pts){const A=[],B=[];for(const p of pts){A.push(p[2],p[0],-p[1],Math.random());B.push(.17+p[3]*.8)}fini(A,B,petit?1.5:2);return}
 const i=new Image;i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const p=x.getImageData(0,0,i.width,i.height).data,IW=i.width,IH=i.height,n=petit||opt.ov?70000:150000,A=[],B=[],ga=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<n;i++){const z=1-2*(i+.5)/n,r=Math.sqrt(1-z*z),a=i*ga,u=(a/(2*Math.PI))%1,v=.5-Math.asin(z)/Math.PI,h=p[(Math.floor(v*(IH-.1))*IW+Math.floor(u*IW))*4]/255;if(h<=.155&&i%4)continue;A.push(Math.cos(a)*r,Math.sin(a)*r,z,Math.random());B.push(h)}sols.set(o.id,{w:IW,h:IH,d:Uint8Array.from({length:IW*IH},(_,k)=>p[k*4])});fini(A,B,petit||opt.ov?1.35:1)};i.src='/relief/'+o.id+'.webp'}
/* les biomes : une petite carte de zones (gris = numéro x 16 + 8), une couleur par zone ; la teinte part du point qu'on regarde et gagne tout l'astre */
const bc={cu:0},bs=Array.from({length:12},()=>({v:1})),pal=new Float32Array(36);let carte=null,front=[1,0,0];
function biomes(src,cols){const id=astre;if(!src){va(bc,{cu:0},500);carte=null;return}const i=new Image;i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const p=x.getImageData(0,0,i.width,i.height).data,m={w:i.width,h:i.height,d:new Uint8Array(i.width*i.height)};for(let k=0;k<m.d.length;k++)m.d[k]=p[k*4]>>4;
 const met=()=>{const g=globes.get(id);if(astre!==id)return;if(!g){setTimeout(met,60);return}if(!g[4]){const A=g[3],n=g[1],B=new Float32Array(n);for(let k=0;k<n;k++){const u=(Math.atan2(A[k*4+1],A[k*4])/(2*Math.PI)+1)%1,v=.5-Math.asin(cl(A[k*4+2],-1,1))/Math.PI;B[k]=m.d[Math.min(m.h-1,v*m.h|0)*m.w+Math.min(m.w-1,u*m.w|0)]}gl.bindVertexArray(g[0]);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,B,gl.STATIC_DRAW);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,0,0);gl.bindVertexArray(null);g[4]=1}
 carte=m;cols.forEach((q,k)=>{for(let e=0;e<3;e++)pal[k*3+e]=parseInt(q.slice(1+e*2,3+e*2),16)/255});seul(-1);front=dirG(gc.la,gc.lo);bc.cu=0;va(bc,{cu:1},2200,t=>t)};met()};i.src=src}
function seul(k){bs.forEach((b,i)=>va(b,{v:k<0||k===i?1:0},380))}
function sous(){const g=mire&&!glisse&&sc==='globe'?pique(mire):null;if(!g||!carte)return null;const u=((g.lo%360)+360)%360/360,s=sols.get(astre),e=s&&s.d[Math.min(s.h-1,(.5-g.la/180)*s.h|0)*s.w+Math.min(s.w-1,u*s.w|0)]<=39;return e?null:{x:mire[0],y:mire[1],b:carte.d[Math.min(carte.h-1,(.5-g.la/180)*carte.h|0)*carte.w+Math.min(carte.w-1,u*carte.w|0)]}}
let vue1=0;
function tex(int,fmt,typ,w,d,fil){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,int,w,w,0,fmt,typ,d);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,fil);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
let maille=null,nbM=0,nuage=null,nbP=0,maL=null,nbL=0,nuL=null,nbN=0;
function grille(G,s){const n=Math.floor((G-1)/s)+1,a=new Float32Array(n*n*2),ix=new Uint32Array((n-1)*(n-1)*6);let k=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){a[k++]=i*s;a[k++]=j*s}k=0;for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const q=j*n+i;ix[k++]=q;ix[k++]=q+n;ix[k++]=q+1;ix[k++]=q+1;ix[k++]=q+n;ix[k++]=q+n+1}return[vao([[a,2]],ix),ix.length]}
function semis(G,e){const b=[];for(let j=0;j<G;j+=e)for(let i=0;i<G;i+=e)b.push(i,j);return[vao([[new Float32Array(b),2]]),b.length/2]}
function mailles(f){if(!maille){[maille,nbM]=grille(G,petit||opt.ov?2:1);[nuage,nbP]=semis(G,petit?4:3)}if(f&&!maL){[maL,nbL]=grille(f.n,1);[nuL,nbN]=semis(f.n,petit?3:2)}}
// une zone prête à dessiner : altitudes lissées d'un cran, pentes et creux
function adoucit(H,G){const S=new Float32Array(H);for(let j=1;j<G-1;j++)for(let i=1;i<G-1;i++){const k=j*G+i;S[k]=(H[k]*4+H[k-1]*2+H[k+1]*2+H[k-G]*2+H[k+G]*2+H[k-G-1]+H[k-G+1]+H[k+G-1]+H[k+G+1])/16}return S}
// pentes (r, v) et creux (b), pour l'ombrage ; base = en dessous, c'est de l'eau plate
function pentes(S,G,pas,L,base){const N=new Uint8Array(G*G*4),T=new Float64Array((G+1)*(G+1));for(let j=0;j<G;j++){let r=0;for(let i=0;i<G;i++){r+=Math.max(S[j*G+i],base);T[(j+1)*(G+1)+i+1]=T[j*(G+1)+i+1]+r}}
 for(let j=0;j<G;j++)for(let i=0;i<G;i++){const k=j*G+i,a=Math.max(i-1,0),b=Math.min(i+1,G-1),c=Math.max(j-1,0),d=Math.min(j+1,G-1),dx=(S[j*G+b]-S[j*G+a])/((b-a)*pas),dy=(S[c*G+i]-S[d*G+i])/((d-c)*pas);N[k*4]=cl((-dx*ZX/3*.5+.5)*255,0,255);N[k*4+1]=cl((-dy*ZX/3*.5+.5)*255,0,255);
  const x0=Math.max(i-L,0),x1=Math.min(i+L+1,G),y0=Math.max(j-L,0),y1=Math.min(j+L+1,G),m=(T[y1*(G+1)+x1]-T[y0*(G+1)+x1]-T[y1*(G+1)+x0]+T[y0*(G+1)+x0])/((x1-x0)*(y1-y0));N[k*4+2]=cl((.72+(S[k]-m)/(pas*L)*1.9)*255,40,255);N[k*4+3]=255}return N}
const jette=v=>{[v.tH,v.tN,v.tQ].forEach(t=>t&&gl.deleteTexture(t));v.tH=v.H=null;if(v.loin&&v.loin.tH){gl.deleteTexture(v.loin.tH);gl.deleteTexture(v.loin.tN);v.loin.tH=v.loin.H=null}};
function lit(o){if(o.tH)return o;const S=adoucit(o.H0,G),f=o.loin,pas=2*o.h/(G-1);
 // le sol peut être à 3 000 m (continent), ou sous zéro sur un astre sans eau : la caméra compte depuis un socle, l'altitude affichée reste la vraie
 let bas=1e9;if(o.land===2)for(let k=0;k<S.length;k++)if(S[k]<bas&&k%G&&k%G<G-1&&k>G&&k<G*G-G)bas=S[k];o.so=o.land===2&&(bas>0||o.sec)?Math.floor(bas/10)*10-20:0;if(o.so)for(let k=0;k<S.length;k++)S[k]=Math.max(S[k]-o.so,o.sec?1:-1e9);
 const N=pentes(S,G,pas,6,0);let V=S;
 if(f){const n=f.n,F=adoucit(f.H0,n);if(o.so)for(let k=0;k<F.length;k++)F[k]-=o.so;f.H=F;f.mer=o.sec?-1e6:-o.so;f.pas=2*f.h/(n-1);const M=pentes(F,n,f.pas,4,f.mer);
  // le raccord : sur son dernier septième, le centre net rejoint le paysage (hauteur, pente et creux), qui prend la suite sans marche
  V=new Float32Array(S);for(let j=0;j<G;j++)for(let i=0;i<G;i++){const x=i/(G-1)*2-1,y=j/(G-1)*2-1,t=sm(.86,.985,Math.max(Math.abs(x),Math.abs(y)));if(!t)continue;const u=(x*o.h/f.h+1)/2*(n-1),v=(y*o.h/f.h+1)/2*(n-1),a=Math.min(u|0,n-2),b=Math.min(v|0,n-2),p=u-a,q=v-b,k=j*G+i,z=b*n+a,bi=(A,e,c)=>mix(mix(A[z*e+c],A[(z+1)*e+c],p),mix(A[(z+n)*e+c],A[(z+n+1)*e+c],p),q);V[k]=mix(S[k],bi(F,1,0),t);for(let c=0;c<3;c++)N[k*4+c]=mix(N[k*4+c],bi(M,4,c),t)}
  f.tH=tex(gl.R32F,gl.RED,gl.FLOAT,n,F,gl.NEAREST);f.tN=tex(gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,n,M,gl.LINEAR)}
 o.H=S;o.pas=pas;o.tH=tex(gl.R32F,gl.RED,gl.FLOAT,G,V,gl.NEAREST);o.tN=tex(gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,G,N,gl.LINEAR);o.tQ=tex(gl.R8,gl.RED,gl.UNSIGNED_BYTE,G,new Uint8Array(G*G).fill(255),gl.NEAREST);if(f)f.tQ=o.tQ;vus.push(o);if(vus.length>4){const v=vus.find(x=>x!==ile&&x!==o);if(v){vus.splice(vus.indexOf(v),1);jette(v)}}return o}
const vus=[];
const lire=(H,G,h,x,y)=>{const u=cl((x/h+1)/2*(G-1),0,G-1.001),v=cl((1-y/h)/2*(G-1),0,G-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*G+i;return mix(mix(H[k],H[k+1],f),mix(H[k+G],H[k+G+1],f),g)};
const loin=(o,x,y)=>!!o.loin&&Math.max(Math.abs(x),Math.abs(y))>o.h,alt=(o,x,y)=>loin(o,x,y)?lire(o.loin.H,o.loin.n,o.loin.h,x,y):lire(o.H,G,o.h,x,y);
// jusqu'où on peut aller ; et la hauteur du sol telle qu'elle est dessinée (l'eau est plate)
const portee=o=>o.loin?o.loin.h*.62:o.h,haut=(o,x,y)=>Math.max(alt(o,x,y),loin(o,x,y)?o.loin.mer:0)*ZX;

/* ---------- détourer : la terre d'un seul tenant autour du clic, puis sa côte ---------- */
function detoure(o,x,y){const t0=performance.now(),H=o.H,ci=Math.round((x/o.h+1)/2*(G-1)),cj=Math.round((1-y/o.h)/2*(G-1)),R=new Int32Array(G*G).fill(-1),F=new Int32Array(G*G);let a=0,b=0,top=0,ha=0;const s=cj*G+ci;if(H[s]<=0)return null;R[s]=0;F[b++]=s;
 while(a<b){const k=F[a++],i=k%G;if(H[k]>H[ha]||!top){top=1;ha=k}for(const q of[i>0?k-1:-1,i<G-1?k+1:-1,k-G,k+G])if(q>=0&&q<G*G&&R[q]<0&&H[q]>0){R[q]=R[k]+1;F[b++]=q}}
 const mx=R[F[b-1]]||1,Q=new Uint8Array(G*G).fill(255);for(let i=0;i<b;i++)Q[F[i]]=Math.min(250,R[F[i]]/mx*250);
 // la côte : segments entre terre et mer, recollés bout à bout
 const V=new Map,seg=[],m=k=>R[k]>=0,pt=(k,q)=>{const key=k<q?k*4+(q-k===1?0:1):q*4+(k-q===1?0:1);if(!V.has(key)){const t=cl(H[k]/(H[k]-H[q]||1),.02,.98),i=mix(k%G,q%G,t),j=mix((k/G)|0,(q/G)|0,t);V.set(key,{x:(i/(G-1)*2-1)*o.h,y:(1-j/(G-1)*2)*o.h,r:R[k]/mx,l:[]})}return V.get(key)};
 for(let j=0;j<G-1;j++)for(let i=0;i<G-1;i++){const k=j*G+i,c=[k,k+1,k+G+1,k+G],w=c.map(m);if(w.every(q=>q===w[0]))continue;const e=[];for(let q=0;q<4;q++){const A=c[q],B=c[(q+1)%4];if(m(A)!==m(B))e.push(m(A)?pt(A,B):pt(B,A))}for(let q=0;q+1<e.length;q+=2){e[q].l.push(e[q+1]);e[q+1].l.push(e[q])}}
 const anneaux=[];let perim=0;for(const v of V.values()){if(v.vu)continue;const r=[];let p=v;while(p&&!p.vu){p.vu=1;r.push(p);p=p.l.find(q=>!q.vu)}if(r.length>7)anneaux.push(r)}
 const P=[],I=[];let n=0;for(const r of anneaux){const c=r.map((p,i)=>{let X=0,Y=0,s=0;for(let d=-2;d<=2;d++){const q=r[(i+d+r.length)%r.length],w=3-Math.abs(d);X+=q.x*w;Y+=q.y*w;s+=w}return[X/s,Y/s,p.r]});r.c=c;let l=0;for(let i=0;i<=c.length;i++){const p=c[i%c.length];if(i)l+=Math.hypot(p[0]-c[i-1][0],p[1]-c[i-1][1]);for(const z of[0,.05,1])P.push(p[0],p[1],z,p[2]);if(i<c.length)for(const d of[0,1])I.push(n+d,n+d+1,n+d+3,n+d+3,n+d+1,n+d+4);n+=3}r.l=l;perim=Math.max(perim,l)}
 gl.bindTexture(gl.TEXTURE_2D,o.tQ);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,G,G,gl.RED,gl.UNSIGNED_BYTE,Q);
 anneaux.sort((p,q)=>q.l-p.l);return{R,r:anneaux.map(r=>r.c),mur:vao([[new Float32Array(P),4]],new Uint32Array(I)),nb:I.length,km2:b*o.pas*o.pas/1e6,km:perim/1e3,top:H[ha]+o.so,px:((ha%G)/(G-1)*2-1)*o.h,py:(1-((ha/G)|0)/(G-1)*2)*o.h,ms:performance.now()-t0}}


/* ---------- état, caméras, transitions ---------- */
let sc='globe',ile=null,zon=null,moi=null,but=null,vol=null,W=1,Wc=1,ox=0,oxT=0,HH=1,dpr=1,P3=null,PG=null,EG=null,mode='3d',pins=[],par=null,nbK=0,auto=true,suit=0;
const gc={lo:20,la:-24,d:3.3,al:1,na:calme?1:0,pl:0},ic={x:0,y:0,z:0,yaw:.5,pit:.95,d:9e3,al:0,na:0,so:0,on:0,plan:0,bru:0,mur:0},cib=[0,0,-1];
let tw=[];const va=(o,to,ms,e=ez,del=0)=>new Promise(r=>{const ks=Object.keys(to);tw=tw.filter(w=>w.o!==o||!w.ks.some(k=>ks.includes(k))||(w.r(),0));tw.push({o,ks,to,fr:null,t0:performance.now()+del,ms:calme?1:ms,e,r});reveil()});
function anime(n){tw=tw.filter(w=>{if(n<w.t0)return 1;w.fr=w.fr||Object.fromEntries(w.ks.map(k=>[k,w.o[k]]));const t=Math.min(1,(n-w.t0)/w.ms),e=w.e(t);for(const k of w.ks)w.o[k]=mix(w.fr[k],w.to[k],e);if(t>=1){w.r();return 0}return 1})}
const coupe=(o,ks)=>{tw=tw.filter(w=>w.o!==o||!w.ks.some(k=>ks.includes(k))||(w.r(),0))};
const dirG=(la,lo)=>[Math.cos(la*D)*Math.cos(lo*D),Math.cos(la*D)*Math.sin(lo*D),Math.sin(la*D)],dors=ms=>new Promise(r=>setTimeout(r,calme?0:ms));
let jeton=0;const vue=()=>Math.min(1.9,Math.max(1,1.3*HH/(Wc-ox)));
const pres=lo=>{gc.lo=((gc.lo-lo+540)%360+360)%360-180+lo};
function aim(la,lo,d){auto=false;pres(lo);va(gc,{lo,la:cl(la,-88,88),d:d||2.6},900)}
function free(){auto=true;if(sc==='globe')va(gc,{d:3.3},900)}
/* le plongeon : le globe tourne vers le lieu, la caméra tombe, les points s'assemblent, le sol prend forme */
async function dive(att,la,lo,q){q=q||{};const j=++jeton;reveil();const c=dirG(la,lo);cib[0]=c[0];cib[1]=c[1];cib[2]=c[2];auto=false;let o;
 if(sc==='ile'||sc==='vol'){stop(1);va(ic,{so:0,na:0,mur:0},600);va(ic,{al:0},500,ez,350);gc.d=1.6;va(gc,{al:1},600,ez,300);pres(lo);gc.lo=lo;gc.la=la;va(gc,{pl:1},300,ez,300);sc='plonge';await dors(800)}
 else{sc='plonge';pres(lo);va(gc,{pl:1},500);await va(gc,{lo,la:cl(la,-88,88),d:2.3},1400)}
 try{o=await att}catch(e){if(j===jeton){sc='globe';va(gc,{pl:0,d:3.3},900)}throw e}if(j!==jeton)return null;
 mailles(o.loin);ile=lit(o);clear();moi=but=null;par=null;moiDe(typeof q.me==='function'?q.me():q.me);gl.bindTexture(gl.TEXTURE_2D,o.tQ);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,G,G,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(G*G).fill(255));
 Object.assign(ic,{x:0,y:0,z:0,yaw:0,pit:Math.PI/2-.002,d:o.h*9,al:0,na:0,so:0,plan:0,bru:0,on:0,mur:0});va(gc,{pl:0},700,ez,500);va(gc,{lo:o.lo+((lo-o.lo+540)%360-180>180?360:0),la:o.la},700);gc.lo=lo;va(gc,{d:1.004},1700,t=>t*t*t);va(gc,{al:0},600,ez,1150);
 va(ic,{al:1},500,ez,1200);va(ic,{na:1},2700,t=>t,1250);await va(ic,{d:o.h*3*vue()},2000,eo,1200);if(j!==jeton)return null;sc='ile';mode='3d';va(ic,{so:1},900,ez,250);
 va(ic,{pit:.72,yaw:-.55,d:(moi?1.75:o.loin&&o.land===2?2.75:2.1)*o.h*vue(),x:moi?moi.x*.5:0,y:moi?moi.y*.5:0},2400);await dors(1250);return j===jeton?o:null}
function moiDe(p){moi=p&&ile?{x:p.x,y:p.y,z:Math.max(0,alt(ile,p.x,p.y))}:null}
async function rise(){const j=++jeton;stop(1);reveil();if(sc!=='ile'){sc='globe';va(gc,{d:3.3,al:1,pl:0},900);return}const o=ile;va(ic,{so:0,na:0,mur:0},900);va(ic,{pit:Math.PI/2-.002,yaw:0,d:o.h*8,x:0,y:0,z:0},1200);va(ic,{al:0},500,ez,750);sc='plonge';gc.d=1.05;gc.la=cl(o.la,-88,88);gc.lo=o.lo;va(gc,{al:1},700,ez,700);await va(gc,{d:3.3,la:cl(o.la,-45,45)},2000,ez,750);if(j===jeton){sc='globe';auto=true}}
function trace(x,y,vite){const z=detoure(ile,x,y);if(!z)return null;zon=z;z.has=(a,b)=>{const i=Math.round((a/ile.h+1)/2*(G-1)),j=Math.round((1-b/ile.h)/2*(G-1));return i>=0&&j>=0&&i<G&&j<G&&z.R[j*G+i]>=0};ic.on=0;ic.mur=1;va(ic,{on:2.4},vite?1800:4200,t=>t);return z}
function clear(){if(zon){gl.deleteVertexArray(zon.mur);zon=null}ic.on=0;ic.mur=0}
// la terre la plus proche d'un point (un lieu noté peut être au milieu d'un lac)
function sec(x,y){const p=ile.pas;if(alt(ile,x,y)>0)return{x,y};for(let r=1;r<220;r++)for(let a=0;a<8+r;a++){const t=a/(8+r)*6.283,X=x+Math.cos(t)*r*p*2,Y=y+Math.sin(t)*r*p*2;if(Math.abs(X)<ile.h&&Math.abs(Y)<ile.h&&alt(ile,X,Y)>0)return{x:X,y:Y}}return null}
// la côte la plus longue, ramenée à n points au plus : on retire toujours celui qui compte le moins (aire du triangle)
function poly(n,ring){const r=ring||zon.r[0];if(!r)return[];const p=r.map(q=>[q[0],q[1]]),P=p.map((_,i)=>(i+p.length-1)%p.length),S=p.map((_,i)=>(i+1)%p.length),ar=i=>{const a=p[P[i]],b=p[i],c=p[S[i]];return Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))},A=p.map((_,i)=>ar(i)),v=p.map(()=>1);let m=p.length;while(m>n){let k=-1,b=1e18;for(let i=0;i<p.length;i++)if(v[i]&&A[i]<b){b=A[i];k=i}v[k]=0;m--;const a=P[k],c=S[k];S[a]=c;P[c]=a;A[a]=Math.max(b,ar(a));A[c]=Math.max(b,ar(c))}return p.filter((_,i)=>v[i])}
function setMode(m){if(sc!=='ile')return;mode=m;m==='plan'?va(ic,{pit:Math.PI/2-.002,yaw:0,plan:1,x:Wc-ox>800?-ile.h*.3:0,y:0,z:0,d:ile.h*2.75*vue()},1300):va(ic,{pit:.72,yaw:-.55,plan:0,x:0,y:0,z:0,d:ile.h*(ile.loin&&ile.land===2?2.75:2.1)*vue()},1300)}
function plots(l){if(par){gl.deleteVertexArray(par);par=null}if(!l||!l.length||!ile)return;const P=[],C=[],I=[];let n=0;l.forEach((q,z)=>{const c=[1,3,5].map(i=>parseInt(q.c.slice(i,i+2),16)/255),p=q.poly,L=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12));for(let t=0;t<k;t++)L.push([mix(a[0],b[0],t/k),mix(a[1],b[1],t/k)])});L.push(L[0]);L.forEach((a,i)=>{const h=Math.max(0,alt(ile,a[0],a[1]));for(const k of[0,.06,1]){P.push(a[0],a[1],h,k);C.push(c[0],c[1],c[2],z+1)}if(i<L.length-1)for(const e of[0,1])I.push(n+e,n+e+1,n+e+3,n+e+3,n+e+1,n+e+4);n+=3})});nbK=I.length;par=vao([[new Float32Array(P),4],[new Float32Array(C),4]],new Uint32Array(I));reveil()}

/* ---------- le survol : au-dessus de tout ce qui vient, puis lissé ---------- */
function fly(A,B,fini){const L=Math.hypot(B.x-A.x,B.y-A.y);if(L<60||!ile)return false;const n=240,z=[];for(let i=0;i<=n;i++){const t=i/n;z.push(haut(ile,mix(A.x,B.x,t),mix(A.y,B.y,t))/ZX)}let h=z.map((_,i)=>{let m=-1e9;for(let k=-10;k<=22;k++)m=Math.max(m,z[cl(i+k,0,n)]);return m*ZX+95});for(let r=0;r<14;r++)h=h.map((v,i)=>(h[Math.max(0,i-1)]+v*2+h[Math.min(n,i+1)])/4);
 const s=[];for(let i=0;i<=n;i++)for(const q of[-1,1]){const t=i/n,ux=(B.x-A.x)/L,uy=(B.y-A.y)/L;s.push(mix(A.x,B.x,t)-uy*q*2.2,mix(A.y,B.y,t)+ux*q*2.2,z[i]*ZX+7,t*L)}
 const c0=cam();but=B;vol={A,L,h,n,t0:performance.now(),ms:calme?3000:cl(5200+L*1.5,7000,17000),brg:Math.atan2(B.x-A.x,B.y-A.y),e0:c0.e,c0:c0.c,ro:vao([[new Float32Array(s),4]]),nr:s.length/4,k:0,fini};sc='vol';va(ic,{bru:1,plan:0},1200);return true}
function stop(sec_){const v=vol;if(!v)return;vol=null;gl.deleteVertexArray(v.ro);sc='ile';if(sec_){va(ic,{bru:0},500);return}va(ic,{bru:0},1600,ez,v.k>=1?3200:0);const e=v.eye||v.e0,dx=e[0]-but.x,dy=e[1]-but.y;Object.assign(ic,{x:but.x,y:but.y,z:but.z*ZX,d:Math.hypot(dx,dy,e[2]-but.z*ZX),pit:Math.atan2(e[2]-but.z*ZX,Math.hypot(dx,dy)),yaw:Math.atan2(dx,-dy)});mode='3d';const la=v.k>=1;if(la)va(ic,{yaw:ic.yaw+1.1,d:900,pit:.42},4200,eo);if(v.fini)v.fini(la)}
function recule(){if(sc==='ile'&&!vol)va(ic,{d:ile.h*1.5*vue(),pit:.72},2200)}
function cam(){if(vol){const v=vol,t=v.k,i=t*v.n,a=i|0,h=mix(v.h[Math.min(a,v.n)],v.h[Math.min(a+1,v.n)],i-a),s=Math.sin(v.brg),c=Math.cos(v.brg),bk=230,x=mix(v.A.x,but.x,t)-s*bk,y=mix(v.A.y,but.y,t)-c*bk,R=portee(ile),g=haut(ile,cl(x,-R,R),cl(y,-R,R));let e=[x,y,Math.max(h+45,g+60)],p=[e[0]+s*700,e[1]+c*700,e[2]-150-60*sm(.75,1,t)];const w=ez(cl((performance.now()-v.t0)/(calme?1:1900),0,1));e=e.map((q,k)=>mix(v.e0[k],q,w));p=p.map((q,k)=>mix(v.c0[k],q,w));v.eye=e;return{e,c:p,u:[0,0,1]}}
 const cp=Math.cos(ic.pit),e=[ic.x+Math.sin(ic.yaw)*cp*ic.d,ic.y-Math.cos(ic.yaw)*cp*ic.d,ic.z+Math.sin(ic.pit)*ic.d];const R=ile.loin?ile.loin.h:ile.h;if(sc==='ile'&&Math.abs(e[0])<R&&Math.abs(e[1])<R){const g=haut(ile,e[0],e[1])+25;if(e[2]<g)e[2]=g}
 return{e,c:[ic.x,ic.y,ic.z],u:ic.pit>1.5?[-Math.sin(ic.yaw),Math.cos(ic.yaw),.001]:[0,0,1]}}

/* ---------- dessin ---------- */
function taille(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return false;const q=Math.min(devicePixelRatio||1,opt.ov?1:petit?2:1.75,Math.max(opt.ov?.7:1,Math.sqrt((opt.ov?1.6e6:3.6e6)/(w*h))));if(w!==Wc||h!==HH||q!==dpr||cv.width!==Math.round(w*q)){Wc=w;HH=h;dpr=q;cv.width=Math.round(w*q);cv.height=Math.round(h*q)}return true}
const pose=(m,p)=>{const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*W-ox,(.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5)*HH,w]};
const at=p=>P3?pose(P3,[p[0],p[1],p[2]*ZX+(p[3]||0)]):null;
// un repère posé sur le globe : pixels, et s'il est de notre côté
function nail(la,lo){if(!PG)return null;const n=dirG(la,lo),q=n.map(x=>x*1.02),s=pose(PG,q),v=dot(n,nz(sub(EG,n)));return{x:s[0],y:s[1],v}}
// le point du globe sous un pixel : latitude, longitude, ou null dans le vide
function pique(p){if(!PG||!EG)return null;const z=nz(EG.map(x=>-x)),r=nz(cr(z,[0,0,1])),u=cr(r,z),t=Math.tan(FOV/2),X=((p[0]+ox)/W*2-1)*t*W/HH,Y=(1-p[1]/HH*2)*t,d=nz([0,1,2].map(i=>z[i]+r[i]*X+u[i]*Y)),b=dot(EG,d),c=dot(EG,EG)-1,k=b*b-c;if(k<0)return null;const s=-b-Math.sqrt(k),q=EG.map((e,i)=>e+d[i]*s);return{la:Math.asin(cl(q[2],-1,1))/D,lo:Math.atan2(q[1],q[0])/D}}
const SO=nz([Math.cos(2.35),Math.sin(2.35),.62]);
function sol(p,m,o){gl.useProgram(p.p);const u=p.u;gl.uniformMatrix4fv(u.m,false,m);[o.tH,o.tN,o.tQ].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.H,0);gl.uniform1i(u.N,1);gl.uniform1i(u.Q,2);gl.uniform1f(u.g,o.n);gl.uniform1f(u.hf,o.h);gl.uniform1f(u.mer,o.mer||0);gl.uniform1f(u.trou,o.trou||0);gl.uniform1f(u.bord,o.loin?0:1);gl.uniform1f(u.zx,ZX);gl.uniform4fv(u.te,TE);return u}
let raf=0,der=0,actif=0,mort=false;
function reveil(){actif=performance.now();if(!raf&&!mort)raf=requestAnimationFrame(image)}
function image(n){raf=0;if(mort)return;if(!cv.isConnected||document.hidden){return}raf=requestAnimationFrame(image);
 // au repos : 24 images par seconde (12 par-dessus le jeu) ; en mouvement : tout, ou 30 par-dessus le jeu
 const vif=tw.length||vol||glisse||n-actif<900,pas=vif?(opt.ov?31:0):sc==='globe'&&auto&&!opt.ov&&!calme?0:opt.ov?82:40;if(n-der<pas)return;const dt=Math.min(.1,(n-der)/1000);der=n;if(!taille())return;
 anime(n);if(T_.nuit)return;const T=calme?0:n/1000;{const e=oxT-ox;ox=Math.abs(e)<.6||calme?oxT:ox+e*Math.min(1,dt*6);W=Wc+ox}gl.viewport(Math.round(-ox*dpr),0,Math.round(W*dpr),cv.height);gl.clearColor(FT[0],FT[1],FT[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const a=W/HH;if(sc==='globe'){suit+=((auto&&!glisse&&!calme&&!opt.ov&&!T_.calm&&!mire?1:0)-suit)*Math.min(1,dt*4);gc.lo-=2.1*dt*suit}
 PG=null;if(gc.al>.002){const d=gc.d*mix(1,Math.max(1,.86*HH/(Wc-ox)+.2),sm(1.2,3,gc.d)),k=dirG(gc.la,gc.lo),e=k.map(x=>x*d),v=look(e,[0,0,0],[0,0,1]),m=mul(persp(FOV,a,.0008,14),v),t=Math.tan(FOV/2);PG=m;EG=e;
  gl.disable(gl.DEPTH_TEST);gl.useProgram(pBoule.p);let u=pBoule.u;gl.uniform4fv(u.te,TE);gl.uniform3fv(u.fo,FO);gl.uniform3fv(u.ac,AC);gl.uniform3fv(u.e,e);gl.uniform3f(u.X,v[0],v[4],v[8]);gl.uniform3f(u.Y,v[1],v[5],v[9]);gl.uniform3f(u.Z,v[2],v[6],v[10]);gl.uniform2f(u.k,t*a,t);gl.uniform1f(u.al,gc.al);gl.uniform1f(u.t,T);gl.uniform3fv(u.cib,cib);gl.uniform1f(u.pl,gc.pl);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(globeV){gl.useProgram(pGlobe.p);u=pGlobe.u;gl.uniform4fv(u.te,TE);gl.uniformMatrix4fv(u.m,false,m);gl.uniform3fv(u.e,e);gl.uniform1f(u.gros,gros);gl.uniform1f(u.dpr,dpr*Math.min(1.3,HH/760));gl.uniform1f(u.al,gc.al);gl.uniform1f(u.na,gc.na);gl.uniform1f(u.t,T);gl.uniform1f(u.cu,bc.cu);if(bc.cu>0){gl.uniform3fv(u['pal[0]'],pal);gl.uniform1fv(u['seul[0]'],bs.map(b=>b.v));gl.uniform3fv(u.fr,front)}gl.bindVertexArray(globeV);gl.drawArrays(gl.POINTS,0,nbG)}}
 P3=null;if(ile&&ic.al>.002){const o=ile;
  if(vol){const x=cl((n-vol.t0-(calme?0:900))/vol.ms,0,1);vol.k=x<.5?2*x*x*(1.5-x):1-2*(1-x)*(1-x)*(1.5-(1-x));if(x>=1)stop()}
  const c=cam(),v=look(c.e,c.c,c.u),ch=vol?1.35:1,m=mul(persp(FOV*ch,a,vol?8:Math.max(5,ic.d*.02),Math.max(6e4,ic.d*4)),v);P3=m;let u;
  if(ic.bru>.01){const t=Math.tan(FOV*ch/2);gl.disable(gl.DEPTH_TEST);gl.useProgram(pCiel.p);u=pCiel.u;gl.uniform4fv(u.te,TE);gl.uniform3fv(u.fo,FO);gl.uniform3f(u.X,v[0],v[4],v[8]);gl.uniform3f(u.Y,v[1],v[5],v[9]);gl.uniform3f(u.Z,v[2],v[6],v[10]);gl.uniform2f(u.k,t*a,t);gl.uniform1f(u.al,ic.bru);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  gl.enable(gl.DEPTH_TEST);
  if(ic.so>.01){u=sol(pSol,m,o);terre(u,ic.so*ic.al,ic.on,T,ic.bru,ic.plan,c.e);gl.uniform4f(u.pj,0,0,0,0);gl.bindVertexArray(maille);gl.drawElements(gl.TRIANGLES,nbM,gl.UNSIGNED_INT,0);
   if(o.loin){o.loin.trou=o.h*.992;u=sol(pSol,m,o.loin);terre(u,ic.so*ic.al,ic.on,T,ic.bru,ic.plan,c.e);gl.uniform4f(u.pj,0,0,0,0);gl.bindVertexArray(maL);gl.drawElements(gl.TRIANGLES,nbL,gl.UNSIGNED_INT,0)}}
  gl.depthMask(false);
  if(ic.so<.99){gl.disable(gl.DEPTH_TEST);u=sol(pPts,m,o);gl.uniform1f(u.na,ic.na);gl.uniform1f(u.dpr,dpr);gl.uniform1f(u.al,(1-ic.so)*ic.al);gl.uniform1f(u.H0,o.h*3);gl.bindVertexArray(nuage);gl.drawArrays(gl.POINTS,0,nbP);if(o.loin){o.loin.trou=o.h;u=sol(pPts,m,o.loin);gl.uniform1f(u.na,ic.na);gl.uniform1f(u.dpr,dpr);gl.uniform1f(u.al,(1-ic.so)*ic.al*.8);gl.uniform1f(u.H0,o.h*3);gl.bindVertexArray(nuL);gl.drawArrays(gl.POINTS,0,nbN)}gl.enable(gl.DEPTH_TEST)}
  if(par&&ic.so>.5){gl.useProgram(pPar.p);u=pPar.u;gl.uniformMatrix4fv(u.m,false,m);gl.uniform1f(u.ht,vol?60:cl(ic.d*.013,18,120));gl.uniform1f(u.al,ic.so*ic.al);gl.uniform1f(u.on,T_.hot||0);gl.bindVertexArray(par);gl.drawElements(gl.TRIANGLES,nbK,gl.UNSIGNED_INT,0)}
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
  if(zon&&ic.mur>.01){gl.useProgram(pMur.p);u=pMur.u;gl.uniform3fv(u.ac,AC);gl.uniformMatrix4fv(u.m,false,m);gl.uniform1f(u.on,ic.on);gl.uniform1f(u.al,ic.mur*ic.al);gl.uniform1f(u.ht,vol?110:cl(ic.d*.024,30,o.h*.05));gl.bindVertexArray(zon.mur);gl.drawElements(gl.TRIANGLES,zon.nb,gl.UNSIGNED_INT,0)}
  if(vol){gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(pTrait.p);u=pTrait.u;gl.uniform3fv(u.ac,AC);gl.uniformMatrix4fv(u.m,false,m);gl.uniform1f(u.t,T);gl.uniform1f(u.al,.95);gl.bindVertexArray(vol.ro);gl.drawArrays(gl.TRIANGLE_STRIP,0,vol.nr);gl.blendFunc(gl.SRC_ALPHA,gl.ONE)}
  const rx=nz([v[0],v[4],0]),ph=(p,col)=>{const E=Math.hypot(c.e[0]-p.x,c.e[1]-p.y,c.e[2]-p.z*ZX);gl.useProgram(pFx.p);u=pFx.u;gl.uniformMatrix4fv(u.m,false,m);gl.uniform3f(u.p,p.x,p.y,p.z*ZX+3);gl.uniform3fv(u.rx,rx);gl.uniform3fv(u.c,col);gl.uniform1f(u.t,T);gl.uniform1f(u.al,ic.so);p.up=E*.075;
   gl.uniform1f(u.mode,0);gl.uniform2f(u.sz,E*.012,vol?E*.16:E*.1);gl.bindVertexArray(fx);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.DEPTH_TEST);gl.uniform1f(u.mode,1);gl.uniform2f(u.sz,vol?70:E*.022,2);gl.bindVertexArray(fxS);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.DEPTH_TEST)};
  if(moi&&!vol)ph(moi,[1,1,1]);if(but)ph(but,AC);gl.depthMask(true)}
 if(opt.frame)opt.frame(T_)}
function terre(u,al,on,t,bru,plan,eye){gl.uniform3fv(u.fo,FO);gl.uniform3fv(u.ac,AC);gl.uniform1f(u.mo,1);gl.uniform1f(u.al,al);gl.uniform1f(u.on,on);gl.uniform1f(u.t,t);gl.uniform1f(u.bru,bru);gl.uniform1f(u.plan,plan);gl.uniform3fv(u.s,SO);gl.uniform3fv(u.eye,eye)}

/* une vue du dessus de l'île, dans les mètres du dessin d'un lieu (centre la0, lo0) : le fond du plan des parcelles (cu-zone.js) */
function photo(la0,lo0){const o=ile;if(!o||!o.tH)return null;const n=petit?1024:1536,f=gl.createFramebuffer(),t=gl.createTexture(),b=gl.createRenderbuffer(),c0=Math.cos(o.la*D),kx=Math.cos(la0*D)/c0,px=((o.lo-lo0+540)%360-180)*D*RP*Math.cos(la0*D),py=(o.la-la0)*D*RP,h=o.h*Math.max(1,kx)*1.02;
 gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,b);
 gl.viewport(0,0,n,n);gl.clearColor(FT[0],FT[1],FT[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);const m=new Float32Array([1/h,0,0,0,0,1/h,0,0,0,0,1,0,-px/h,-py/h,0,1]),u=sol(pSol,m,o);gl.uniform1f(u.bord,1);terre(u,1,0,0,0,1,[0,0,9e4]);gl.uniform4f(u.pj,1,Math.tan(o.la*D)/RP,kx,0);gl.uniform2f(u.pc,px,py);gl.bindVertexArray(maille);gl.drawElements(gl.TRIANGLES,nbM,gl.UNSIGNED_INT,0);
 const d=new Uint8Array(n*n*4);gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.deleteTexture(t);gl.deleteRenderbuffer(b);const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),I=x.createImageData(n,n);for(let j=0;j<n;j++)I.data.set(d.subarray((n-1-j)*n*4,(n-j)*n*4),j*n*4);x.putImageData(I,0,0);reveil();
 return{url:c.toDataURL('image/jpeg',.88),h:1,cal:{x:px,y:py,w:2*h,r:0,u:.5,v:.5}}}

/* ---------- souris, doigts, clavier ---------- */
let glisse=null,doigts=new Map,pince=0,bouge=0;
const ici=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*Wc/(r.width||1),(e.clientY-r.top)*HH/(r.height||1)]};
function vise(x,y){const c=cam(),z=nz(sub(c.c,c.e)),r=nz(cr(z,c.u)),u=cr(r,z),t=Math.tan(FOV/2),X=((x+ox)/W*2-1)*t*W/HH,Y=(1-y/HH*2)*t,d=nz([0,1,2].map(i=>z[i]+r[i]*X+u[i]*Y)),R=portee(ile);let s=0;for(let i=0;i<1400;i++){const q=[c.e[0]+d[0]*s,c.e[1]+d[1]*s,c.e[2]+d[2]*s],dans=Math.abs(q[0])<R&&Math.abs(q[1])<R,h=dans?haut(ile,q[0],q[1]):-1e9;if(q[2]<=h){const a=alt(ile,q[0],q[1]),l=loin(ile,q[0],q[1]);return{x:q[0],y:q[1],z:a,loin:l,eau:a<=(l?ile.loin.mer:0)}}if(!dans&&(q[2]<-9e3||s>2e5))return null;s+=dans?Math.max(3,(q[2]-h)*.45):Math.max(60,(Math.max(Math.abs(q[0]),Math.abs(q[1]))-R)*.5);if(d[2]>0&&q[2]>3e3)break}return null}
let mire=null;const surPin=(p,R)=>{let b=null,k=R;for(const q of pins){const n=nail(q.la,q.lo);if(!n||n.v<.05)continue;const d=Math.hypot(n.x-p[0],n.y-p[1]);if(d<k){k=d;b=q.id}}return b};
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(x){}const p=ici(e);doigts.set(e.pointerId,p);glisse={b:e.button||e.shiftKey?1:0};if(doigts.size===1)bouge=0;pince=0;mire=null;cv.classList.add('is-drag');reveil()});
cv.addEventListener('pointermove',e=>{const p=ici(e);if(!doigts.has(e.pointerId)){if(sc==='globe'&&e.pointerType!=='touch'){const id=surPin(p,24)||0;if(id!==T_.hov){T_.hov=id;reveil()}cv.classList.toggle('is-on',!!id);mire=!id&&pique(p)?p:null}else cv.classList.toggle('is-on',sc==='ile');return}const av=doigts.get(e.pointerId),dx=p[0]-av[0],dy=p[1]-av[1];doigts.set(e.pointerId,p);bouge+=Math.abs(dx)+Math.abs(dy);if(vol||sc==='plonge'||bouge<5)return;reveil();
 if(doigts.size===2){const[a,b]=[...doigts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pince)zoome(pince/d);pince=d;if(sc==='ile')pan(dx/2,dy/2);return}
 if(sc==='globe'){auto=false;coupe(gc,['lo','la']);const k=.22*gc.d/3.3*760/Math.max(420,HH);gc.lo-=dx*k;gc.la=cl(gc.la+dy*k,-88,88);return}
 coupe(ic,['x','y','d','pit','yaw']);if(mode==='plan'||glisse.b)pan(dx,dy);else{ic.yaw-=dx*.006;ic.pit=cl(ic.pit+dy*.005,.1,1.5)}});
function pan(dx,dy){const s=2*Math.tan(FOV/2)*ic.d/HH,c=Math.cos(ic.yaw),n=Math.sin(ic.yaw),k=s/Math.max(.35,Math.sin(ic.pit)),X=-dx*s,Y=dy*k;const R=portee(ile);ic.x=cl(ic.x+X*c-Y*n,-R,R);ic.y=cl(ic.y+X*n+Y*c,-R,R)}
let rec=0,recT=0;function zoome(f){reveil();if(sc==='globe'){const d=cl(gc.d*f,1.3,Math.max(3.3,Math.min(gc.d,3.6)));if(Math.abs(d-gc.d)<1e-3){if(f>1&&opt.recul){rec+=Math.log(f);clearTimeout(recT);recT=setTimeout(()=>rec=0,700);if(rec>.24){rec=0;opt.recul()}return true}return false}coupe(gc,['d']);gc.d=d;return true}if(sc==='ile'&&!vol){const d=cl(ic.d*f,350,ile.loin?Math.max(ile.h*4.5,ile.loin.h*2.1):ile.h*4.5);if(Math.abs(d/ic.d-1)<1e-3)return false;coupe(ic,['d']);ic.d=d;return true}return false}
const leve=e=>{const p=ici(e);if(!doigts.delete(e.pointerId))return;pince=0;if(doigts.size)return;cv.classList.remove('is-drag');glisse=null;if(bouge>=6||e.type!=='pointerup')return;if(sc==='globe'){const id=surPin(p,e.pointerType==='touch'?32:24);if(id){if(opt.pin)opt.pin(id)}else if(opt.sol){const g=pique(p);if(g)opt.sol(g)}}else if(sc==='ile'&&ic.so>.8&&opt.tap){const q=vise(p[0],p[1]);if(q)opt.tap(q)}};
cv.addEventListener('pointerup',leve);cv.addEventListener('pointercancel',leve);cv.addEventListener('pointerleave',()=>{mire=null});cv.addEventListener('contextmenu',e=>{if(sc==='ile')e.preventDefault()});
cv.addEventListener('wheel',e=>{if(zoome(Math.exp(cl(e.deltaY*(e.deltaMode===1?30:1),-120,120)*.0014)))e.preventDefault()},{passive:false});
cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]}[e.key];if(k){e.preventDefault();reveil();if(sc==='globe'){auto=false;gc.lo+=k[0]*.4;gc.la=cl(gc.la-k[1]*.4,-88,88)}else if(sc==='ile'){if(mode==='plan')pan(-k[0]*3,-k[1]*3);else{ic.yaw+=k[0]*.008;ic.pit=cl(ic.pit-k[1]*.006,.1,1.5)}}}else if(e.key==='+'||e.key==='=')zoome(.85);else if(e.key==='-')zoome(1.18)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reveil()});new ResizeObserver(reveil).observe(cv);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();mort=true;if(opt.lost)opt.lost()});

/* ---------- mètres de la zone ↔ latitude, longitude ---------- */
function loc(la,lo){const p=ile.la*D,q=la*D,l=(lo-ile.lo)*D,h=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(l/2)**2,m=2*RP*Math.asin(Math.min(1,Math.sqrt(h))),b=Math.atan2(Math.sin(l)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(l));return{x:Math.sin(b)*m,y:Math.cos(b)*m}}
function geo(x,y){const d=Math.hypot(x,y)/RP,b=Math.atan2(x,y),p=ile.la*D,q=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(b)),l=Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(q));return{la:q/D,lo:((ile.lo+l/D+540)%360)-180}}
// les couleurs du style en cours : accent (couleur du canvas), fond (--kd), et une seule encre pour Rétro
function paint(){const s=getComputedStyle(cv),rgb=x=>(String(x).match(/[\d.]+/g)||[]).slice(0,3).map(Number),c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.canvas.width=c.canvas.height=1;c.fillStyle=s.color;c.fillRect(0,0,1,1);AC=[...c.getImageData(0,0,1,1).data].slice(0,3).map(x=>x/255);
 const k=rgb(s.getPropertyValue('--kd')),w=rgb(s.getPropertyValue('--kw')),H0=document.documentElement,r=H0.getAttribute('data-look')==='retro'&&H0.getAttribute('data-pal')!=='couleur';FO=(k.length===3?k:[8,9,11]).map(x=>x/255*.88);TE=r&&w.length===3?[...w.map(x=>x/255*1.05),1]:[1,1,1,0];const lu=(FO[0]*.35+FO[1]*.5+FO[2]*.15)*1.15;FT=TE[3]?TE.slice(0,3).map(x=>x*lu):FO;reveil()}
const T_={biomes,seul,sous,hov:0,hot:0,calm:false,globe,pins:l=>{pins=l;reveil()},aim,free,dive,rise,trace,clear,sec,poly,mode:setMode,plots,fly,stop,recule,at,nail,loc,geo,alt:(x,y)=>alt(ile,x,y)+ile.so,photo,paint,kick:reveil,vise,loin:q=>!!ile&&loin(ile,q.x,q.y),
 view:()=>sc,get mire(){return sc==='globe'&&!glisse?mire:null},get sel(){return mode},get zone(){return ile},get iso(){return zon},get trip(){return vol&&{m:Math.max(0,vol.L*(1-vol.k)),brg:vol.brg/D,cap:(()=>{const k=cam();return Math.atan2(k.c[0]-k.e[0],k.c[1]-k.e[1])/D})()}},get ready(){return ic.so},set me(p){moiDe(p);reveil()},get me(){return moi},set to(p){but=p;reveil()},get to(){return but},cote:x=>{if(x!==oxT){oxT=x;reveil()}},size:()=>[Wc-ox,HH],
 // pour cu-ciel.js : rayon du globe à l'écran, distance de la caméra, centre ; couleurs du style ; angle ; nuit = le ciel est devant, on ne dessine plus
 rayon:x=>{const g=x||gc.d,d=g*mix(1,Math.max(1,.86*HH/(Wc-ox)+.2),sm(1.2,3,g));return[HH/2/Math.tan(FOV/2)/Math.sqrt(d*d-1),d,(Wc-ox)/2,HH/2]},tons:()=>({AC,TE,FT}),pose:(lo,la)=>{coupe(gc,['lo','la','d']);gc.lo=lo;gc.la=la;gc.d=3.3;auto=true},get pret(){return!!globeV&&gc.na>.98},nuit:false,_:{gc,ic}};
paint();return T_}
window.CUTerre={ok,zone,create};
})();
