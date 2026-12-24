// 3D 영화관. 관(hall)들이 -z 방향으로 한 줄로 이어져 있고, 카메라가 스크린을 뚫고 다음 관으로 간다.
// 색은 전부 화면값(sRGB) 그대로 다루고 빛 계산만 선형으로 한다.
import * as THREE from './lib/three.module.min.js';
const GAP=.6, LEN=22.5, STEP=GAP+LEN;            // 스크린 사이 거리
const V3=(x,y,z)=>new THREE.Vector3(x,y,z), C=h=>new THREE.Color().setStyle(h,THREE.LinearSRGBColorSpace);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}, mix=(a,b,t)=>a+(b-a)*t;

// 관마다 다른 생김새
export const LOOK=[
 {kind:'main', w:13.6,h:6.9, wall:'#3a1210',seat:'#7d1414',floor:'#1a0c0b',house:'#ff9a4a',sign:''},
 {kind:'scope',w:15.4,h:7.0, wall:'#141a24',seat:'#26303f',floor:'#0d1118',house:'#8fb4ff',sign:'1'},
 {kind:'wrap', w:13.8,h:7.3, wall:'#1b1417',seat:'#4a1520',floor:'#120c0e',house:'#ff6a5a',sign:'2'},
 {kind:'trio', w:4.35,h:7.7, wall:'#2a2018',seat:'#5b3a22',floor:'#15100b',house:'#ffb26b',sign:'3'},
 {kind:'street',w:13.4,h:7.4,wall:'#15181c',seat:'#222',floor:'#0b0d10',house:'#cfe3ff',sign:'4'},
 {kind:'set',  w:13.2,h:7.1, wall:'#17140f',seat:'#222',floor:'#15120e',house:'#ffc98a',sign:'5'},
 {kind:'arcade',w:12.6,h:7.0,wall:'#141021',seat:'#222',floor:'#0a0812',house:'#9a7bff',sign:'6'}
];
const COMMON=`
uniform sampler2D uGlow; uniform vec4 uScr; uniform float uZs,uPow,uHouse,uTime; uniform vec3 uHouseC;
vec3 lin(vec3 c){return c*c*(c*.3+.7);} vec3 enc(vec3 c){c=c/(1.+c*.18);return pow(max(c,0.),vec3(.4545));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 glowAt(vec2 uv,float r){vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)c+=texture2D(uGlow,clamp(uv+vec2(float(i),float(j))*r,.03,.97)).rgb;return lin(c/9.);}
vec3 screenLight(vec3 p,vec3 n,float wrap){
  vec3 q=vec3(clamp(p.x,uScr.x-uScr.z*.5,uScr.x+uScr.z*.5),clamp(p.y,uScr.y-uScr.w*.5,uScr.y+uScr.w*.5),uZs);
  q=mix(vec3(uScr.xy,uZs),q,.55); vec3 L=q-p; float d=length(L); L/=d;
  float nl=clamp((dot(n,L)+wrap)/(1.+wrap),0.,1.), c=clamp(-L.z*1.15+.1,0.,1.);
  return glowAt((q.xy-uScr.xy)/uScr.zw+.5,.16)*nl*c*uPow*(uScr.z*uScr.w)/(uScr.z*uScr.w*.16+d*d*1.1);}
`;
const VS=`varying vec3 vP,vN;varying vec2 vUv;
#ifdef USE_INSTANCING_COLOR
varying vec3 vC;
#endif
void main(){vUv=uv;vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
vC=instanceColor;
#endif
p=modelMatrix*p;vP=p.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*p;}`;
const NOISE=`float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;
#define H(a) fract(sin(a)*43758.5453)
return mix(mix(mix(H(n),H(n+1.),f.x),mix(H(n+57.),H(n+58.),f.x),f.y),mix(mix(H(n+113.),H(n+114.),f.x),mix(H(n+170.),H(n+171.),f.x),f.y),f.z);}`;

export class Cinema{
 constructor(canvas,halls,opt={}){
  this.opt=opt;this.small=opt.small;this.halls=halls;this.p=0;this.tp=0;this.time=0;this.mx=this.my=this.tx=this.ty=0;this.onselect=()=>{};
  const r=this.r=new THREE.WebGLRenderer({canvas,antialias:!this.small,powerPreference:'high-performance'});
  r.outputColorSpace=THREE.LinearSRGBColorSpace;r.setClearColor(0x050506,1);this.dpr=Math.min(devicePixelRatio||1,this.small?1.6:1.5);r.setPixelRatio(this.dpr);
  this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(44,1,.05,90);this.tl=new THREE.TextureLoader();this.cache={};
  this.black=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);this.black.needsUpdate=true;
  this.rooms=LOOK.map((l,i)=>this.room(l,i));this.size();
 }
 tex(url){let t=this.cache[url];if(!t){t=this.cache[url]=this.tl.load(url);t.colorSpace=THREE.NoColorSpace;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;}return t}
 mat(U,frag,o={}){const {inst,...rest}=o;return new THREE.ShaderMaterial({uniforms:U,vertexShader:rest.vs||VS,fragmentShader:`varying vec3 vP,vN;varying vec2 vUv;
#ifdef USE_INSTANCING_COLOR
varying vec3 vC;
#endif
`+COMMON+(rest.pre||'')+`void main(){${frag}}`,transparent:!!rest.tr,depthWrite:!rest.tr,blending:rest.add?THREE.AdditiveBlending:THREE.NormalBlending,side:rest.side??THREE.FrontSide})}
 // ── 관 하나 만들기 ──
 room(l,i){
  const zs=-i*STEP, g=new THREE.Group(), cy=l.kind==='trio'?4.75:4.7, W=l.kind==='wrap'?8.1:l.kind==='trio'?9.6:l.kind==='street'?10.5:9.4, H=l.kind==='street'||l.kind==='set'?12:10;
  const gc=document.createElement('canvas');gc.width=24;gc.height=14;const gx=gc.getContext('2d',{willReadFrequently:false});gx.fillStyle='#000';gx.fillRect(0,0,24,14);
  const glow=new THREE.CanvasTexture(gc);glow.colorSpace=THREE.NoColorSpace;glow.minFilter=THREE.LinearFilter;glow.generateMipmaps=false;
  const full=l.kind==='trio'?16:l.w;
  const U={uGlow:{value:glow},uScr:{value:new THREE.Vector4(0,cy,full,l.h)},uZs:{value:zs},uPow:{value:1.5},uHouse:{value:1},uTime:{value:0},uHouseC:{value:C(l.house)}};
  const u=(o={})=>({...U,...Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{value:v}]))});
  const R={l,i,zs,g,cy,U,gx,glow,W,H,screens:[],sel:0};g.position.set(0,0,0);this.scene.add(g);
  const add=(m,x=0,y=0,z=0,ry=0,rx=0)=>{m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');g.add(m);return m};
  const seated=['main','scope','wrap','trio'].includes(l.kind), mid=zs+LEN/2+GAP/2;
  // 벽
  const wrapTex=l.kind==='wrap';
  const wallF=`vec3 n=vN;float dz=vP.z-uZs;vec3 alb=uTint;float rib=fract(vP.z/uRib)-.5;
   n=normalize(n+vec3(0.,0.,sign(rib)*smoothstep(.0,.08,abs(rib))*.75));float groove=smoothstep(.5,.44,abs(rib))*mix(.55,1.,smoothstep(0.,.03,abs(rib)));
   float hj=abs(fract(vP.y/2.45+.18)-.5);alb*=mix(.35,1.,smoothstep(.5,.485,hj))*mix(.4,1.,groove);
   vec3 c=alb*screenLight(vP,n,.25)*3.2;
   float s=abs(fract(dz/5.4)-.5)*5.4;float up=exp(-s*s*1.1)*(exp(-max(vP.y-3.1,0.)*.75)*step(3.1,vP.y)+exp(-max(3.1-vP.y,0.)*1.1)*step(vP.y,3.1));
   c+=alb*uHouseC*(up*2.6+.10)*uHouse; c+=uHouseC*exp(-s*s*60.)*smoothstep(.24,.2,abs(vP.y-3.1))*(.15+uHouse*1.6);
   ${wrapTex?`float t=clamp(dz/12.5,0.,1.);vec2 w=vec2(vP.x<0.?t*.42:1.-t*.42,(vP.y-uScr.y)/uScr.w+.5);if(w.y>0.&&w.y<1.&&t<1.){vec3 im=mix(texture2D(uA,cv(w,uAsp.x)).rgb,texture2D(uB,cv(w,uAsp.y)).rgb,uMix);float grid=.78+.22*groove;c+=lin(im)*grid*pow(1.-t,1.25)*.85*uOn*smoothstep(0.,.02,w.y)*smoothstep(1.,.98,w.y);}`:''}
   gl_FragColor=vec4(enc(c)+(hash(gl_FragCoord.xy+uTime)-.5)*.012,1.);`;
  const S={uA:{value:this.black},uB:{value:this.black},uMix:{value:0},uOn:{value:0},uAsp:{value:new THREE.Vector2(16/9,16/9)}};R.S=S;
  const cvr=`uniform sampler2D uA,uB;uniform float uMix,uOn;uniform vec2 uAsp;vec2 cv(vec2 u,float a){float s=${(l.kind==='trio'?l.w/l.h:l.w/l.h).toFixed(4)};return a>s?vec2((u.x-.5)*s/a+.5,u.y):vec2(u.x,(u.y-.5)*a/s+.5);}`;
  const wallM=this.mat({...u({uTint:C(l.wall),uRib:l.kind==='street'?2.4:l.kind==='arcade'?1.6:.74}),...S},wallF,{pre:'uniform vec3 uTint;uniform float uRib;'+cvr});
  const side=new THREE.PlaneGeometry(STEP,H);
  add(new THREE.Mesh(side,wallM),-W,H/2,mid,Math.PI/2);add(new THREE.Mesh(side,wallM),W,H/2,mid,-Math.PI/2);
  // 천장
  add(new THREE.Mesh(new THREE.PlaneGeometry(W*2,STEP),this.mat(u({uTint:C(l.wall)}),`vec2 q=vP.xz/vec2(2.35,2.35);vec2 f=abs(fract(q)-.5);float e=smoothstep(.5,.47,max(f.x,f.y));vec3 c=uTint*(.25+.75*e)*screenLight(vP,vN,.3)*1.5;
   float d=length((fract(q)-.5));c+=uHouseC*smoothstep(.055,.03,d)*(.05+uHouse*1.5)+uTint*uHouseC*exp(-d*7.)*uHouse*.9;gl_FragColor=vec4(enc(c),1.);`,{pre:'uniform vec3 uTint;'})),0,H,mid,0,Math.PI/2);
  // 바닥: 유리처럼 스크린을 되비춤
  const gloss=seated?.16:l.kind==='set'?.45:1;
  add(new THREE.Mesh(new THREE.PlaneGeometry(W*2,STEP),this.mat(u({uTint:C(l.floor),uGloss:gloss}),`vec3 V=normalize(vP-cameraPosition);vec3 c=uTint*screenLight(vP,vec3(0.,1.,0.),.12)*2.2+uTint*uHouseC*uHouse*.35;
   vec3 rd=reflect(V,vec3(0.,1.,0.));float nz=(vn(vP*vec3(1.4,1.,.5))-.5)*.05+(vn(vP*vec3(9.,1.,3.))-.5)*.02;rd.x+=nz;rd.y+=nz*1.5;
   if(rd.z<0.){float t=(uZs-vP.z)/rd.z;vec3 h=vP+rd*t;vec2 uv=(h.xy-uScr.xy)/uScr.zw+.5;float bl=clamp(t*.012,.02,.13);vec2 e=smoothstep(vec2(-.05),vec2(.08),uv)*smoothstep(vec2(1.05),vec2(.92),uv);
    float fr=.16+.84*pow(1.-abs(V.y),3.);c+=glowAt(uv,bl)*e.x*e.y*fr*uGloss*1.7;}
   gl_FragColor=vec4(enc(c)+(hash(gl_FragCoord.xy+uTime)-.5)*.012,1.);`,{pre:'uniform vec3 uTint;uniform float uGloss;'+NOISE})),0,0,mid,0,-Math.PI/2);
  // 앞벽 (가운데 스크린 자리는 뚫어 둔다)
  const fm=this.mat(u({}),`vec3 c=vec3(.0035)*(1.+uHouse*1.5);vec2 q=abs(vP.xy-uScr.xy)-uScr.zw*.5;float d=length(max(q,0.));c+=glowAt((clamp(vP.xy,uScr.xy-uScr.zw*.5,uScr.xy+uScr.zw*.5)-uScr.xy)/uScr.zw+.5,.12)*exp(-d*1.6)*.32;gl_FragColor=vec4(enc(c),1.);`);
  const hw=l.w/2,x0=-W,x1=W,y0=cy-l.h/2,y1=cy+l.h/2;[[x0,-hw,0,H],[hw,x1,0,H],[-hw,hw,0,y0],[-hw,hw,y1,H]].forEach(([a,b,c,d])=>add(new THREE.Mesh(new THREE.PlaneGeometry(b-a,d-c),fm),(a+b)/2,(c+d)/2,zs-.04));
  // 스크린
  const scrF=(led)=>`vec2 u=vUv;vec3 a=texture2D(uA,cv(u,uAsp.x)).rgb,b=texture2D(uB,cv(u,uAsp.y)).rgb;vec3 c=mix(a,b,uMix);
   vec2 e=smoothstep(vec2(0.),vec2(.004,.007),u)*smoothstep(vec2(0.),vec2(.004,.007),1.-u);c*=uOn*e.x*e.y*uDim;
   ${led?`float cd=distance(cameraPosition,vP);vec2 g=abs(fract(u*vec2(300.,168.))-.5);float dot_=smoothstep(.5,.28,length(g));c*=mix(1.,.55+.9*dot_,smoothstep(9.,2.5,cd));`:''}
   c+=vec3(.012)*(1.-uOn);gl_FragColor=vec4(c*mix(1.,.9+.1*hash(gl_FragCoord.xy+uTime),.5),uAl);`;
  const mkScreen=(w,h,x,z,ry,St,main)=>{const geo=new THREE.PlaneGeometry(w,h,main?1:1,1);const U2={...U,...St,uAl:{value:1},uDim:{value:1}};
   const m=add(new THREE.Mesh(geo,this.mat(U2,scrF(l.kind==='street'),{pre:'uniform float uAl,uDim;'+cvr,tr:main})),x,cy,z,ry);m.renderOrder=main?5:1;return{m,U:U2,S:St}};
  R.screens.push(mkScreen(l.w,l.h,0,zs,0,S,true));
  if(l.kind==='trio')for(const s of[-1,1]){const St={uA:{value:this.black},uB:{value:this.black},uMix:{value:0},uOn:{value:0},uAsp:{value:new THREE.Vector2(9/16,9/16)}};R.screens.push(mkScreen(l.w*.88,l.h*.88,s*5.35,zs+1.5,-s*.42,St,false))}
  // 스크린 둘레 번짐
  const halo=add(new THREE.Mesh(new THREE.PlaneGeometry(full*1.7,l.h*2.1),this.mat({...U,uAl:R.screens[0].U.uAl},`vec2 u=(vUv-.5)*vec2(1.7,2.1);vec2 q=max(abs(u)-.5,0.);float f=exp(-dot(q,q)*22.);vec3 c=glowAt(u+.5,.17);gl_FragColor=vec4(sqrt(c)*f*.15*uAl,1.);`,{pre:'uniform float uAl;',tr:true,add:true})),0,cy,zs+.35);halo.renderOrder=7;R.halo=halo;
  // 영사기 빛줄기 + 먼지
  if(l.kind!=='arcade'&&l.kind!=='street'){const n=this.small?10:20,pg=new THREE.PlaneGeometry(1,1),im=new THREE.InstancedMesh(pg,this.mat({...U,uAl:R.screens[0].U.uAl},`float k=clamp((vP.z-uZs)/${(LEN-.5).toFixed(1)},0.,1.);vec2 u=vUv;vec2 e=smoothstep(vec2(0.),vec2(.16),u)*smoothstep(vec2(0.),vec2(.16),1.-u);
    float s=vn(vec3(vP.xy*.9,vP.z*.35-uTime*.12))*.7+vn(vec3(vP.xy*2.7,vP.z+uTime*.2))*.3;float cd=distance(cameraPosition.z,vP.z);
    vec3 c=glowAt(u,.1);gl_FragColor=vec4(sqrt(c)*e.x*e.y*(.25+s)*(.018+.05*k*k)*smoothstep(1.,5.,cd)*uAl,1.);`,{pre:'uniform float uAl;'+NOISE,tr:true,add:true}),n),M=new THREE.Matrix4();
   for(let a=0;a<n;a++){const k=(a+.5)/n*.97,w=mix(full,.35,k),h=mix(l.h,.2,k);M.makeScale(w,h,1);M.setPosition(0,mix(cy,H-1.2,k),zs+k*LEN);im.setMatrixAt(a,M)}im.renderOrder=8;im.frustumCulled=false;g.add(im);R.beam=im}
  {const n=this.small?90:240,pos=new Float32Array(n*3),sd=new Float32Array(n);for(let a=0;a<n;a++){pos[a*3]=(Math.random()-.5)*W*1.7;pos[a*3+1]=1+Math.random()*7.5;pos[a*3+2]=zs+2+Math.random()*(LEN-3);sd[a]=Math.random()}
   const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(pos,3));bg.setAttribute('sd',new THREE.BufferAttribute(sd,1));
   const pm=new THREE.ShaderMaterial({uniforms:{...U,uPx:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute float sd;uniform float uTime,uPx;varying float a;varying vec3 q;void main(){vec3 p=position;p.x+=sin(uTime*.15+sd*40.)*.5;p.y+=mod(sd*9.+uTime*.05*(sd+.3),1.)*.8;p.z+=cos(uTime*.11+sd*70.)*.4;q=p;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPx*(.012+sd*.022)/-m.z;a=(.35+.65*sin(uTime*(.5+sd)+sd*50.))*smoothstep(.4,2.,-m.z);}`,
    fragmentShader:COMMON+`varying float a;varying vec3 q;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(sqrt(glowAt((q.xy-uScr.xy)/uScr.zw*.6+.5,.2)+uHouseC*uHouse*.05)*smoothstep(.5,.1,d)*a*.55,1.);}`});
   const pt=new THREE.Points(bg,pm);pt.renderOrder=9;pt.frustumCulled=false;g.add(pt);R.dust=pm}
  // 물건 재질: 스크린 빛 + 따로 놓은 조명 하나
  const prop=(col,k={})=>this.mat(u({uTint:C(col),uKeyP:k.key||V3(0,-99,0),uKeyC:k.keyC||C('#000000'),uRim:k.rim??1}),`vec3 V=normalize(cameraPosition-vP);vec3 n=normalize(vN);vec3 al=uTint;
#ifdef USE_INSTANCING_COLOR
al=vC;
#endif
   vec3 c=al*screenLight(vP,n,.18)*2.6;float rim=pow(1.-clamp(dot(n,V),0.,1.),3.);c+=screenLight(vP,normalize(n+vec3(0.,.35,-.8)),.1)*rim*1.1*uRim;
   c+=al*glowAt(vec2(.5),.3)*uPow*(.10+.16*clamp(n.y,0.,1.))*(1.-clamp((vP.z-uZs)/34.,0.,1.));vec3 K=uKeyP-vP;float kd=length(K);c+=al*uKeyC*max(dot(n,K/kd),0.)*7./(1.+kd*kd);c+=al*uHouseC*uHouse*(.18+.35*max(n.y,0.));gl_FragColor=vec4(enc(c),1.);`,{pre:'uniform vec3 uTint,uKeyP,uKeyC;uniform float uRim;',side:k.side});
  const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d), cyl=(a,b,h,s=14)=>new THREE.CylinderGeometry(a,b,h,s);
  const put=(geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o};
  if(seated){
   // 객석: 뒤로 갈수록 높아진다
   const rake=d=>Math.max(0,d-4.2)*.155, sh=new THREE.Shape(),w=.36,hh=.98,rr=.17;sh.moveTo(-w,0);sh.lineTo(-w*.94,hh-rr);sh.quadraticCurveTo(-w*.9,hh,-w*.9+rr,hh);sh.lineTo(w*.9-rr,hh);sh.quadraticCurveTo(w*.9,hh,w*.94,hh-rr);sh.lineTo(w,0);sh.closePath();
   const back=new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:true,bevelSize:.035,bevelThickness:.045,bevelSegments:3,curveSegments:6}),arm=box(.075,.52,.5),mtx=[],am=[],o=new THREE.Object3D(),cols=[],base=C(l.seat);
   const seats=[];const half=l.kind==='wrap'?7:8;
   for(let d=6,row=0;d<=21.7;d+=1.22,row++)for(let k=-half;k<=half;k++){if(l.kind!=='scope'&&(Math.abs(k)===4))continue;const x=k*.86,dd=d-x*x*.013;const y=rake(d);seats.push({x,y,z:zs+dd,row,k});o.position.set(x,y+.12,zs+dd);o.rotation.set(-.15,-x*.014,0,'YXZ');o.updateMatrix();mtx.push(o.matrix.clone());cols.push(base.clone().multiplyScalar(.82+Math.random()*.36));
     o.position.set(x-.43,y+.36,zs+dd-.24);o.rotation.set(0,-x*.014,0);o.updateMatrix();am.push(o.matrix.clone())}
   const sm=new THREE.InstancedMesh(back,prop(l.seat),mtx.length);mtx.forEach((m,k)=>{sm.setMatrixAt(k,m);sm.setColorAt(k,cols[k])});g.add(sm);const ar=new THREE.InstancedMesh(arm,prop('#0c0a0a',{rim:.6}),am.length);am.forEach((m,k)=>ar.setMatrixAt(k,m));g.add(ar);
   // 단
   for(let d=6;d<=21.7;d+=1.22)put(box(W*2,rake(d)+.02,1.24),prop(l.floor,{rim:.15}),0,rake(d)/2-.01,zs+d-.1);
   // 통로 발밑등
   const led=this.mat(u({}),`gl_FragColor=vec4(vec3(1.,.62,.25)*(.28+.5*uHouse),1.);`);for(const s of[-1,1])for(let d=6;d<=21.7;d+=1.22)put(box(.5,.02,.03),led,s*(W-.62),rake(d)+.03,zs+d+.5);
   // 관객
   const skin=prop('#6b4a3a'),hair=prop('#1c1512',{rim:1.8}),cloth=[prop('#39455a'),prop('#6a3434'),prop('#4a5140'),prop('#7a6a50')],sp=new THREE.SphereGeometry(1,18,14),pick=(r,k)=>seats.find(s=>s.row===r&&s.k===k);
   const man=(s,c=0)=>{if(!s)return;const {x,y,z}=s,yy=y+.12,lg=c%3===1,q=(c*37%10/10-.5)*.05;const h=put(sp,hair,x+q,yy+(lg?1.03:1.07),z-.15);h.scale.set(lg?.135:.108,lg?.21:.15,.13);h.rotation.z=q*2.5;if(!lg)for(const e of[-1,1]){const a=put(sp,skin,x+q+e*.108,yy+1.045,z-.16);a.scale.set(.016,.032,.022)}else{const b=put(sp,hair,x+q,yy+.93,z-.09);b.scale.set(.12,.16,.07)}const b=put(sp,cloth[c%4],x,yy+.8,z-.17);b.scale.set(.29,.24,.15)};
   const lay={main:[[7,2],[7,-6],[5,-7],[2,6],[3,7],[8,6],[1,-6],[6,-3]],scope:[[5,3],[3,-4],[3,-3],[7,-6],[1,6]],wrap:[[4,2],[5,-2],[5,-1],[1,5],[7,6]],trio:[[4,1],[2,-3],[2,-2],[6,5],[6,6],[6,-6]]}[l.kind];lay.forEach(([r,k],c)=>man(pick(r,k),c));
   if(l.kind==='main'||l.kind==='wrap'){ // 베이도 영화를 본다
    const s=pick(l.kind==='main'?7:4,l.kind==='main'?3:1),fur=prop('#fff3df',{rim:2.6}),{x,y,z}=s,yy=y+.12;const hd=put(sp,fur,x,yy+1.08,z-.18);hd.scale.set(.15,.14,.16);for(const q of[-1,1]){const e=put(new THREE.ConeGeometry(.066,.23,12),fur,x+q*.1,yy+1.25,z-.16,0,0,-q*.2);e.scale.z=.5}const b=put(sp,fur,x,yy+.84,z-.2);b.scale.set(.17,.24,.16);const c=put(new THREE.TorusGeometry(.115,.017,8,20),prop('#a33a1c'),x,yy+.99,z-.18,Math.PI/2);R.dog=hd}
  }
  if(l.kind==='main'){ // 커튼
   const cu={uTint:{value:C('#8e1212')},uO:{value:0}};R.curtain=cu.uO;for(const s of[-1,1]){const gm=new THREE.PlaneGeometry(l.w/2+1.5,l.h+1.9,150,1);const m=this.mat({...U,...cu},`vec3 n=normalize(vN2);vec3 c=uTint*uHouseC*(uHouse*(.10+.95*pow(clamp(dot(n,normalize(vec3(0.,-.55,.8))),0.,1.),2.)*exp(-(vP.y-1.)*.17))+.012);c+=uTint*screenLight(vP+vec3(0.,0.,.2),vec3(0.,0.,-1.),1.)*.02;c*=.35+.65*smoothstep(-.9,.9,vF);gl_FragColor=vec4(enc(c),1.);`,{side:THREE.DoubleSide,pre:'uniform vec3 uTint;varying vec3 vN2;varying float vF;',
     vs:`uniform float uO,uTime;varying vec3 vP,vN,vN2;varying vec2 vUv;varying float vF;void main(){vUv=uv;vec3 p=position;float e=${s.toFixed(1)};float u=e<0.?1.-uv.x:uv.x;float w=${(l.w/2+1.5).toFixed(2)};float k=mix(1.,.17,uO);float x=(u*w)*k+w*(1.-k);float amp=mix(.13,.3,uO);float ph=u*62.+sin(uTime*.5+u*5.)*.25+sin(uv.y*3.)*.3;vF=sin(ph);p.x=e*x;p.z=vF*amp*(.75+.25*(1.-uv.y));vec4 q=modelMatrix*vec4(p,1.);vP=q.xyz;vN=vec3(0.,0.,1.);vN2=vec3(-cos(ph)*amp*62./(w*k)*e*.35,0.,1.);gl_Position=projectionMatrix*viewMatrix*q;}`});
     const c=new THREE.Mesh(gm,m);c.position.set(0,cy-.1,zs+.62);c.frustumCulled=false;c.renderOrder=6;g.add(c)}
  }
  if(l.kind==='street'){ // 양옆 빛나는 광고판
   R.boards=[];const ps=this.halls[3].works.map(w=>w.media);for(const s of[-1,1])for(let k=0;k<5;k++){const z=zs+3.6+k*4,x=s*8.2,src=ps[(k*2+(s>0?1:0))%ps.length];put(box(.22,5.3,3.5),prop('#1a1d22'),x+s*.16,3.05,z,0,-s*.0);
     const bm=this.mat({...U,uT:{value:this.tex(`m/${src}_s.jpg`)}},`vec2 u=vUv;u.x=(u.x-.5)*.36+.5;vec3 c=texture2D(uT,u).rgb;vec2 e=smoothstep(vec2(0.),vec2(.02),vUv)*smoothstep(vec2(0.),vec2(.02),1.-vUv);gl_FragColor=vec4(c*.8*e.x*e.y,1.);`,{pre:'uniform sampler2D uT;'});
     const b=put(new THREE.PlaneGeometry(3.1,4.9),bm,x+s*.03,3.05,z,0,-s*Math.PI/2);R.boards.push(b);
     const rf=this.mat({...U,uT:bm.uniforms.uT},`vec2 u=vUv;u.x=(u.x-.5)*.36+.5;vec3 V=normalize(cameraPosition-vP);vec3 c=texture2D(uT,vec2(u.x,u.y+sin(vP.z*20.)*.004)).rgb;gl_FragColor=vec4(c*pow(1.-vUv.y,2.2)*.32,1.);`,{pre:'uniform sampler2D uT;',tr:true,add:true});const q=put(new THREE.PlaneGeometry(3.1,3.2),rf,x-s*1.62,.015,z);q.rotation.set(-Math.PI/2,0,-s*Math.PI/2,'XYZ');q.scale.y=-1;rf.side=THREE.DoubleSide}
  }
  if(l.kind==='set'){ // 촬영장
   const key=V3(-5.2,4.6,zs+8.5),kc=C('#ffb469'),dk=prop('#17181b',{key,keyC:kc}),mt=prop('#4a4b50',{key,keyC:kc}),wd=prop('#5d3d22',{key,keyC:kc}),rd=prop('#231c18',{key,keyC:kc});
   for(const s of[-1,1])put(box(.07,.07,19),mt,s*.62,.1,zs+12.2);for(let z=3.4;z<22;z+=.95)put(box(1.75,.05,.2),wd,0,.04,zs+z);
   const soft=(x,y,z,ry,rx,w,h,p)=>{const G=new THREE.Group();G.position.set(x,y,z);G.rotation.set(rx,ry,0,'YXZ');const e=new THREE.Mesh(new THREE.PlaneGeometry(w,h),this.mat(u({}),`vec2 q=abs(vUv-.5)*2.;float f=1.-.35*dot(q,q)*.5;vec2 g=smoothstep(.5,.46,abs(fract(vUv*vec2(4.,3.))-.5));gl_FragColor=vec4(vec3(1.,.86,.66)*f*(.8+.2*g.x*g.y)*${p.toFixed(2)},1.);`));e.position.z=.24;G.add(e);const b=new THREE.Mesh(cyl(Math.hypot(w,h)/2*1.02,.16,.5,4),dk);b.geometry.rotateY(Math.PI/4);b.rotation.x=Math.PI/2;b.scale.set(w/Math.hypot(w,h)*1.42,1,h/Math.hypot(w,h)*1.42);b.position.z=-.03;G.add(b);g.add(G);put(cyl(.03,.03,y,8),mt,x,y/2,z-.1);for(let a=0;a<3;a++)put(cyl(.022,.022,1.1,6),mt,x+Math.cos(a*2.1)*.35,.32,z-.1+Math.sin(a*2.1)*.35,Math.sin(a*2.1)*.75,0,-Math.cos(a*2.1)*.75)};
   soft(-5.4,4.4,zs+7.2,1.0,-.28,2.1,1.5,1.0);soft(6.1,3.7,zs+4.6,-.75,-.2,1.5,1.1,.62);
   // 카메라와 삼각대
   const cam=(x,z,ry)=>{const G=new THREE.Group();G.position.set(x,0,z);G.rotation.y=ry;const A=(geo,m,px,py,pz,rx=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);o.rotation.set(rx,0,rz);G.add(o)};A(box(.34,.36,.62),dk,0,1.86,0);A(box(.2,.22,.3),dk,0,1.86,.45);A(cyl(.12,.13,.42,20),dk,0,1.86,-.5,Math.PI/2);A(box(.52,.4,.1),dk,0,1.86,-.76);A(box(.56,.02,.3),dk,0,2.1,-.86,-.35);A(box(.07,.05,.72),mt,0,2.16,0);A(box(.03,.24,.34),dk,.32,2.0,.1);A(cyl(.02,.02,.7,8),mt,.14,1.58,.62,1.2);A(cyl(.1,.13,.16,14),mt,0,1.6,0);for(let a=0;a<3;a++){const t=a*2.094+.5;A(cyl(.034,.022,1.72,8),mt,Math.cos(t)*.36,.8,Math.sin(t)*.36,-Math.sin(t)*.43,Math.cos(t)*.43)}g.add(G)};
   cam(3.2,zs+9.6,.28);cam(-3.7,zs+12.6,-.35);
   // 감독 의자, 붐 마이크, 모니터
   const ch=(x,z,ry)=>{const G=new THREE.Group();G.position.set(x,0,z);G.rotation.y=ry;const A=(geo,m,px,py,pz,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);o.rotation.z=rz;G.add(o)};A(box(.62,.05,.46),rd,0,.82,0);A(box(.62,.26,.03),rd,0,1.34,.24);for(const s of[-1,1]){A(box(.045,.72,.045),wd,s*.33,1.12,.24);A(box(.05,.045,.52),wd,s*.33,1.07,0);A(box(.045,1.05,.045),wd,0,.42,s*.2,s*.65);A(box(.045,1.05,.045),wd,0,.42,s*.2,-s*.65)}g.add(G)};ch(4.9,zs+13.4,.2);ch(5.9,zs+13.1,.05);
   for(let z=4;z<22;z+=5.5){put(box(18.6,.09,.09),mt,0,9.2,zs+z);put(box(18.6,.09,.09),mt,0,9.75,zs+z);for(const x of[-6,-2.4,2.4,6]){put(cyl(.16,.2,.42,12),dk,x,8.85,zs+z,.5)}}
  }
  if(l.kind==='arcade'){ // 오락기
   const pr=new THREE.Shape();[[0,0],[1.05,0],[1.05,.95],[1.28,1.08],[1.22,1.2],[.72,1.32],[.5,2.02],[.92,2.12],[.92,2.42],[0,2.42]].forEach(([a,b],k)=>k?pr.lineTo(a,b):pr.moveTo(a,b));const bd=new THREE.ExtrudeGeometry(pr,{depth:.86,bevelEnabled:false});bd.translate(-.5,0,-.43);
   const body=prop('#1c1830',{rim:1.3}),games=this.halls[5].works.map(w=>[].concat(w.media)[0]),edge=['#ff5a3c','#ffd36b','#ff8fb0','#8b7bff'];
   for(const s of[-1,1])for(let k=0;k<7;k++){const gi=(k+(s>0?2:0))%4,z=zs+3.4+k*2.35,x=s*6.6,G=new THREE.Group();G.position.set(x,0,z);G.rotation.y=(s<0?0:Math.PI)-(s<0?.42:-.42);const b=new THREE.Mesh(bd,body);G.add(b);
     const sc=new THREE.Mesh(new THREE.PlaneGeometry(.72,.62),this.mat({...U,uT:{value:this.tex(`m/${games[gi]}_s.jpg`)}},`vec2 u=vUv;u.x=(u.x-.5)*.66+.5;vec3 c=texture2D(uT,u).rgb;c*=.92+.08*sin(vUv.y*260.);vec2 e=smoothstep(vec2(0.),vec2(.04),vUv)*smoothstep(vec2(0.),vec2(.04),1.-vUv);gl_FragColor=vec4(c*1.05*e.x*e.y+.02,1.);`,{pre:'uniform sampler2D uT;'}));sc.position.set(.125,1.68,0);sc.rotation.set(0,Math.PI/2,0);sc.rotateX(-.3);G.add(sc);
     const mq=new THREE.Mesh(new THREE.PlaneGeometry(.8,.26),this.mat(u({uTint:C(edge[gi])}),`float f=smoothstep(.0,.25,vUv.x)*smoothstep(1.,.75,vUv.x);gl_FragColor=vec4(uTint*(.55+.45*f),1.);`,{pre:'uniform vec3 uTint;'}));mq.position.set(.43,2.27,0);mq.rotation.y=Math.PI/2;G.add(mq);
     const fl=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),this.mat(u({uTint:C(edge[gi])}),`float d=length(vUv-.5)*2.;gl_FragColor=vec4(uTint*pow(max(1.-d,0.),2.)*.2,1.);`,{pre:'uniform vec3 uTint;',tr:true,add:true}));fl.position.set(1.15,.02,0);fl.rotation.x=-Math.PI/2;G.add(fl);
     const st=new THREE.Mesh(cyl(.02,.02,.16,8),prop('#999'));st.position.set(.98,1.32,-.18);G.add(st);const bl=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),prop('#ff3b30',{rim:2}));bl.position.set(.98,1.42,-.18);G.add(bl);g.add(G)}
   const ne=(c,x)=>put(box(.05,.05,20),this.mat(u({uTint:C(c)}),`gl_FragColor=vec4(uTint,1.);`,{pre:'uniform vec3 uTint;'}),x,6.6,zs+12);ne('#7c5cff',-9.2);ne('#ff5f8a',9.2);
  }
  // 벽의 큰 관 번호
  if(l.sign){const c=document.createElement('canvas');c.width=640;c.height=512;const x=c.getContext('2d');R.signDraw=()=>{x.clearRect(0,0,640,512);x.fillStyle='#fff';x.textBaseline='alphabetic';x.font=`900 440px "Pretendard Variable",Pretendard,sans-serif`;x.fillText(l.sign,30,430);const w=x.measureText(l.sign).width;x.font=`800 150px "Pretendard Variable",Pretendard,sans-serif`;x.fillText('관',50+w,430);t.needsUpdate=true};const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;R.signDraw();
   if(l.kind!=='wrap'&&l.kind!=='street')for(const s of[-1,1]){const m=this.mat({...U,uT:{value:t}},`float a=texture2D(uT,vUv).a;vec3 c=vec3(.95,.92,.86)*(screenLight(vP,normalize(vN+vec3(0.,0.,-.6)),.3)*2.4+uHouseC*uHouse*.55+.012);gl_FragColor=vec4(enc(c),a*.92);`,{pre:'uniform sampler2D uT;',tr:true});const o=put(new THREE.PlaneGeometry(6.2,4.96),m,s*(W-.03),l.kind==='arcade'?4.9:5.1,zs+(l.kind==='trio'?8.6:6.4),0,-s*Math.PI/2);o.renderOrder=2}}
  // 비상구
  {const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;const old=R.signDraw;R.signDraw=()=>{old&&old();x.fillStyle='#0c8f4e';x.fillRect(0,0,256,96);x.fillStyle='#eafff2';x.font='800 58px "Pretendard Variable",Pretendard,sans-serif';x.textAlign='center';x.fillText('비상구',128,68);t.needsUpdate=true};R.signDraw();
   if(seated&&l.kind!=='wrap'){const o=put(new THREE.PlaneGeometry(.95,.36),this.mat({...U,uT:{value:t}},`gl_FragColor=vec4(texture2D(uT,vUv).rgb*.75,1.);`,{pre:'uniform sampler2D uT;'}),W-.05,2.75,zs+2.6,0,-Math.PI/2)}}
  return R;
 }
 // ── 상영 ──
 play(R,k,instant){ // k번째 작품을 건다
  const works=R.i?this.halls[R.i-1].works:[{media:'reel'}];const n=works.length;R.sel=k=(k+n)%n;R.since=this.time;
  R.screens.forEach((s,j)=>{const w=works[(k+(j===0?0:j===1?n-1:1))%n];s.list=[].concat(w.media);s.isVid=!Array.isArray(w.media);s.im=0;s.imT=this.time;this.show(R,s,this.poster(s.list[0]),instant);
   this.stop(s);if(s.isVid&&R.live)this.video(R,s,w.media)});
 }
 poster(n){return this.tex(`m/${n}.jpg`)}
 show(R,s,t,instant){const U=s.S;const a=t.image?t.image.videoWidth?t.image.videoWidth/t.image.videoHeight:t.image.width/t.image.height:null;
  if(!a){const f=()=>{if(s.want===t)this.show(R,s,t,instant)};s.want=t;const w=setInterval(()=>{if(t.image&&t.image.width){clearInterval(w);f()}},40);setTimeout(()=>clearInterval(w),15000);return}
  s.want=t;if(instant||U.uOn.value<.05){U.uA.value=U.uB.value=t;U.uAsp.value.set(a,a);U.uMix.value=0;s.mt=1}else{if(s.mt<1){U.uA.value=U.uB.value;U.uAsp.value.x=U.uAsp.value.y}U.uB.value=t;U.uAsp.value.y=a;U.uMix.value=0;s.mt=0}}
 video(R,s,name){if(this.opt.still)return;const v=document.createElement('video');v.muted=true;v.playsInline=true;v.loop=true;v.preload='auto';v.crossOrigin='anonymous';v.setAttribute('muted','');v.setAttribute('playsinline','');v.src=`m/${name}.mp4`;s.v=v;
  const go=()=>{if(s.v!==v)return;if(v.readyState<2||!v.videoWidth)return;v.removeEventListener('timeupdate',go);const t=new THREE.VideoTexture(v);t.colorSpace=THREE.NoColorSpace;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;s.vt=t;const U=s.S,a=v.videoWidth/v.videoHeight;if(U.uB.value===s.want){U.uB.value=t;U.uAsp.value.y=a}if(U.uA.value===s.want){U.uA.value=t;U.uAsp.value.x=a}s.want=t};
  v.addEventListener('timeupdate',go);v.play().catch(()=>{})}
 stop(s){if(s.v){s.v.pause();s.v.removeAttribute('src');s.v.load();s.v=null}if(s.vt){const t=s.vt;s.vt=null;setTimeout(()=>t.dispose(),1500)}}
 wake(R,on){if(on===R.live)return;R.live=on;if(on)this.play(R,R.sel,!R.shown);else{R.screens.forEach(s=>{if(s.v)s.v.pause()});}R.shown=true;if(on)R.screens.forEach(s=>s.v&&s.v.play().catch(()=>{}))}
 // ── 화면 ──
 size(){const w=innerWidth,h=this.opt.h?this.opt.h():innerHeight;this.w=w;this.h=h;this.r.setSize(w,h,false);this.cam.aspect=w/h;const f=LOOK.map(l=>{const nar=w/h<1,fw=l.kind==='trio'?(nar?5.0:15.6):l.w;const H1=fw/(nar?.98:.74)/(w/h),H2=l.h/.61;return THREE.MathUtils.radToDeg(2*Math.atan(Math.max(H1,H2)/2/16))});this.fov=f;this.rooms.forEach(R=>R.dust&&(R.dust.uniforms.uPx.value=h*this.dpr*1.1))}
 dist(t){return t<.68?22.5-8*(1-Math.pow(1-t/.68,1.7)):14.5-15.1*Math.pow((t-.68)/.32,1.75)}
 frame(dt){
  this.time+=dt;const T=this.time;const gap=Math.abs(this.tp-this.p);this.p+=(this.tp-this.p)*(1-Math.exp(-dt*(gap>1.2?2.6:5.2)));this.mx+=(this.tx-this.mx)*(1-Math.exp(-dt*3));this.my+=(this.ty-this.my)*(1-Math.exp(-dt*3));
  const N=LOOK.length,p=clamp(this.p,0,N-.0001),i=Math.floor(p),t=p-i,R=this.rooms[i],d=this.dist(t),nx=this.rooms[Math.min(i+1,N-1)],e=ss(.72,1,t);
  const setY=k=>LOOK[k].kind==='set'?2.7:LOOK[k].kind==='street'||LOOK[k].kind==='arcade'?2.9:4.75, y0=setY(i),y1=setY(Math.min(i+1,N-1));
  const fv=mix(this.fov[i],this.fov[Math.min(i+1,N-1)],e);this.cam.fov=fv;const y=d>6?mix(y0,R.cy,ss(14,6,d)*.75):mix(mix(y0,R.cy,.75),y1,ss(6,-.6,d)*0+0)+0;
  const cy=d<0?mix(R.cy*.75+y0*.25,y1,ss(0,-.6,d)):y;const zz=R.zs+d;const near=ss(9,1,d);
  const tan=Math.tan(THREE.MathUtils.degToRad(fv)/2),off=(this.w<this.h?.32:.24)*tan; // 스크린을 화면 위쪽으로
  this.cam.position.set(this.mx*1.1*(1-near),cy-this.my*.35*(1-near),zz);
  const nextSlope=((nx.cy-y1)/22.5-off),slope=((R.cy-cy)/Math.max(d,3)-off*(1-near));const sl=mix(slope,nextSlope,ss(2.2,-.6,d));
  this.cam.rotation.set(Math.atan(sl)+this.my*.015,-this.mx*.05*(1-near),0,'YXZ');this.cam.updateProjectionMatrix();
  const open=this.open;
  this.rooms.forEach((q,k)=>{const vis=k===i||(k===i+1&&d<9);q.g.visible=vis;const calm=gap<.75;const live=k===i&&calm&&t<.97||(k===i+1&&d<4&&calm);if(vis&&!q.shown&&!live){q.shown=true;this.play(q,q.sel,true);q.screens.forEach(s=>s.S.uOn.value=k?1:0)}this.wake(q,!!live&&!this.paused);if(!vis)return; // 다음 관 그림은 들어서기 전에 미리 건다
   q.U.uTime.value=T%1000;const lt=k===i?t:0;let house=k===0?1-open.house:(1-ss(.03,.2,lt))*.55+.0;q.U.uHouse.value+=(house-q.U.uHouse.value)*(1-Math.exp(-dt*6));
   const dk=k===i?d:22.5;q.screens.forEach((s,j)=>{const on=k===0?open.reel:1;s.S.uOn.value+=(on-s.S.uOn.value)*(1-Math.exp(-dt*3.5));if(s.mt<1){s.mt=Math.min(1,s.mt+dt/.55);s.S.uMix.value=ss(0,1,s.mt);if(s.mt>=1){s.S.uA.value=s.S.uB.value;s.S.uAsp.value.x=s.S.uAsp.value.y;s.S.uMix.value=0}}
    s.U.uAl.value=j===0?ss(.5,3.6,dk):1;s.U.uDim.value=j===0?1:.62;s.m.visible=s.U.uAl.value>.002;
    if(!s.isVid&&s.list&&s.list.length>1&&k===i&&T-s.imT>2.8){s.imT=T;s.im=(s.im+1)%s.list.length;this.show(q,s,this.poster(s.list[s.im]))}});
   if(q.beam)q.beam.visible=dk>5;q.halo.visible=dk>1.5;if(q.curtain)q.curtain.value=open.curtain;if(q.dog)q.dog.rotation.set(Math.sin(T*.7)*.06,Math.sin(T*.43)*.22,Math.sin(T*.31)*.1);
   if(!q.gt||T-q.gt>.06){q.gt=T;this.sample(q)}});
  this.r.render(this.scene,this.cam);
  return{i,t,d}
 }
 sample(q){const x=q.gx,a=.45;const dr=(s,X,W,al)=>{const im=s.want&&(s.want.image);if(!im||!(im.videoWidth||im.width)||(im.videoWidth&&im.readyState<2))return;x.globalAlpha=al*Math.max(.02,s.S.uOn.value);const iw=im.videoWidth||im.width,ih=im.videoHeight||im.height,as=q.l.w/q.l.h,ia=iw/ih;let sx=0,sy=0,sw=iw,sh=ih;if(ia>as){sw=ih*as;sx=(iw-sw)/2}else{sh=iw/as;sy=(ih-sh)/2}try{x.drawImage(im,sx,sy,sw,sh,X,0,W,14)}catch(e){}};
  x.globalAlpha=.25;x.fillStyle='#000';if(q.screens.length>1){dr(q.screens[1],0,8,a);dr(q.screens[0],8,8,a);dr(q.screens[2],16,8,a)}else dr(q.screens[0],0,24,a);x.globalAlpha=1;q.glow.needsUpdate=true}
 warm(){this.rooms.forEach(R=>R.g.visible=true);this.r.compile(this.scene,this.cam)}
}
Cinema.prototype.open={house:0,curtain:0,reel:0};
