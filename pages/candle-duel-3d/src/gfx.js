// gfx.js: shared canvas textures + instanced camera-facing quad batch (one draw call each).
// Directional shapes (spark, drop, leaf, petal, shard, feather, bolt, ray) point along +x; the drop's head is at +x.
import * as THREE from '../vendor/three.module.js';

export const SHAPE={glow:0,bokeh:1,spark:2,drop:3,smoke:4,star:5,leaf:6,petal:7,snow:8,shard:9,ring:10,rock:11,feather:12,bolt:13,ray:14,dot:15};

const TAU=Math.PI*2;
function canvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
function lcg(s){ return ()=>(s=(s*48271)%2147483647)/2147483647; }
function radial(g,x,y,r,stops){
  const gr=g.createRadialGradient(x,y,0,x,y,r);
  for(const [o,a,v=255] of stops) gr.addColorStop(o,`rgba(${v},${v},${v},${a})`);
  g.fillStyle=gr; g.beginPath(); g.arc(x,y,r,0,TAU); g.fill();
}
const white=a=>`rgba(255,255,255,${a})`, grey=(v,a)=>`rgba(${v},${v},${v},${a})`;
function poly(g,pts){ g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.closePath(); }
// thin tapered ray from centre at angle a
function taper(g,a,len,wid,alpha){
  g.save(); g.rotate(a);
  const gr=g.createLinearGradient(0,0,len,0); gr.addColorStop(0,white(alpha)); gr.addColorStop(1,white(0));
  g.fillStyle=gr; poly(g,[[0,-wid],[len,0],[0,wid]]); g.fill(); g.restore();
}

// each painter draws in a 256x256 cell, origin at centre, keeping ~10 px margin
const PAINT=[
  g=>radial(g,0,0,116,[[0,1],[.12,.85],[.3,.45],[.55,.15],[.8,.035],[1,0]]),
  g=>radial(g,0,0,112,[[0,.42],[.7,.5],[.86,.85],[.92,.6],[1,0]]),
  g=>{ // spark: needle glint
    g.save(); g.scale(1,.11); radial(g,0,0,118,[[0,1],[.35,.75],[1,0]]); g.restore();
    g.save(); g.scale(.12,.5); radial(g,0,0,110,[[0,.9],[.5,.4],[1,0]]); g.restore();
    radial(g,0,0,30,[[0,1],[.45,.8],[1,0]]);
  },
  g=>{ // drop: round head at +x, fine tail to -x
    const path=()=>{ g.beginPath(); g.moveTo(-112,0); g.bezierCurveTo(-50,-8,0,-58,52,-58); g.bezierCurveTo(130,-58,130,58,52,58); g.bezierCurveTo(0,58,-50,8,-112,0); g.closePath(); };
    g.shadowColor=white(.9); g.shadowBlur=10;
    const gr=g.createLinearGradient(-112,0,110,0); gr.addColorStop(0,white(.05)); gr.addColorStop(.5,grey(215,.7)); gr.addColorStop(1,white(1));
    g.fillStyle=gr; path(); g.fill(); g.shadowBlur=0;
    g.lineWidth=5; g.strokeStyle=white(.75); path(); g.stroke();
    radial(g,64,-22,24,[[0,1],[.5,.9],[1,0]]);
  },
  g=>{ // smoke: lumpy puff
    const r=lcg(7);
    radial(g,0,0,80,[[0,.45],[.6,.22],[1,0]]);
    for(let i=0;i<34;i++){ const a=r()*TAU,d=Math.sqrt(r())*66,s=22+r()*30,v=170+r()*85|0; radial(g,Math.cos(a)*d,Math.sin(a)*d,s,[[0,.28,v],[.55,.16,v],[1,0,v]]); }
  },
  g=>{ // star: 4 long + 4 short rays
    radial(g,0,0,62,[[0,.75],[.35,.28],[1,0]]);
    for(let i=0;i<4;i++){ taper(g,i*TAU/4,118,11,1); taper(g,i*TAU/4+TAU/8,58,7,.8); }
    radial(g,0,0,22,[[0,1],[.6,.95],[1,0]]);
  },
  g=>{ // leaf
    g.beginPath(); g.moveTo(-100,0); g.bezierCurveTo(-55,-72,45,-70,112,0); g.bezierCurveTo(45,70,-55,72,-100,0); g.closePath();
    const gr=g.createLinearGradient(0,-55,0,55); gr.addColorStop(0,grey(255,1)); gr.addColorStop(.49,grey(215,1)); gr.addColorStop(.51,grey(150,1)); gr.addColorStop(1,grey(190,1));
    g.fillStyle=gr; g.fill();
    g.strokeStyle=white(.95); g.lineCap='round'; g.lineWidth=6; g.beginPath(); g.moveTo(-116,3); g.quadraticCurveTo(0,-4,96,0); g.stroke();
    g.lineWidth=3; g.strokeStyle=white(.6);
    for(let i=-2;i<3;i++){ const x=i*30; g.beginPath(); g.moveTo(x,-1); g.quadraticCurveTo(x+18,-14,x+32,-30+Math.abs(i)*5); g.moveTo(x,0); g.quadraticCurveTo(x+18,13,x+32,29-Math.abs(i)*5); g.stroke(); }
  },
  g=>{ // petal with notched tip
    g.beginPath(); g.moveTo(-108,0); g.bezierCurveTo(-60,-30,0,-82,66,-70); g.bezierCurveTo(108,-62,114,-22,82,0); g.bezierCurveTo(114,22,108,62,66,70); g.bezierCurveTo(0,82,-60,30,-108,0); g.closePath();
    const gr=g.createLinearGradient(-108,0,110,0); gr.addColorStop(0,grey(255,.5)); gr.addColorStop(.55,grey(225,.95)); gr.addColorStop(1,grey(255,1));
    g.fillStyle=gr; g.fill(); g.lineWidth=4; g.strokeStyle=white(.9); g.stroke();
    g.lineWidth=3; g.strokeStyle=white(.55); g.beginPath(); g.moveTo(-90,0); g.quadraticCurveTo(-10,-6,60,-30); g.moveTo(-90,0); g.quadraticCurveTo(-10,6,60,30); g.moveTo(-90,0); g.lineTo(62,0); g.stroke();
  },
  g=>{ // snow crystal
    radial(g,0,0,100,[[0,.35],[.5,.1],[1,0]]);
    g.shadowColor=white(1); g.shadowBlur=8; g.strokeStyle=white(1); g.lineCap='round';
    for(let i=0;i<6;i++){ g.save(); g.rotate(i*TAU/6);
      g.lineWidth=10; g.beginPath(); g.moveTo(0,0); g.lineTo(108,0); g.stroke();
      g.lineWidth=7; for(const [x,l] of [[44,30],[76,22]]){ g.beginPath(); g.moveTo(x+l*.7,-l*.7); g.lineTo(x,0); g.lineTo(x+l*.7,l*.7); g.stroke(); }
      g.restore(); }
    poly(g,[0,1,2,3,4,5].map(i=>[Math.cos(i*TAU/6+TAU/12)*24,Math.sin(i*TAU/6+TAU/12)*24])); g.fillStyle=white(1); g.fill();
  },
  g=>{ // shard: faceted crystal splinter
    const F=(pts,v,a)=>{ poly(g,pts); g.fillStyle=grey(v,a); g.fill(); };
    g.shadowColor=white(.8); g.shadowBlur=8;
    F([[116,0],[20,-36],[-70,-24],[-116,4],[-60,30],[30,34]],170,.8); g.shadowBlur=0;
    F([[116,0],[20,-36],[-20,-4]],255,1); F([[20,-36],[-70,-24],[-20,-4]],205,.95);
    F([[-70,-24],[-116,4],[-20,-4]],130,.9); F([[116,0],[-20,-4],[30,34]],185,.95); F([[-20,-4],[-60,30],[30,34]],120,.85);
    g.strokeStyle=white(1); g.lineWidth=4; g.lineJoin='round'; poly(g,[[116,0],[20,-36],[-70,-24],[-116,4],[-60,30],[30,34]]); g.stroke();
    g.lineWidth=2.5; g.beginPath(); g.moveTo(-116,4); g.lineTo(-20,-4); g.lineTo(116,0); g.stroke();
  },
  g=>{ // ring
    g.shadowColor=white(1); g.shadowBlur=18; g.strokeStyle=white(.75); g.lineWidth=12; g.beginPath(); g.arc(0,0,96,0,TAU); g.stroke();
    g.shadowBlur=0; g.strokeStyle=white(1); g.lineWidth=5; g.stroke();
  },
  g=>{ // rock: faceted chunk, lit from top-left (grey values tint darker)
    const o=[[-30,-104],[52,-92],[104,-30],[92,56],[28,104],[-62,90],[-108,22],[-90,-58]], c=[-8,-10];
    const v=[235,190,120,80,70,105,165,255];
    o.forEach((p,i)=>{ const q=o[(i+1)%o.length]; poly(g,[c,p,q]); g.fillStyle=grey(v[i],1); g.fill(); g.strokeStyle=grey(v[i],1); g.lineWidth=1.5; g.stroke(); });
    poly(g,[[-40,-52],[34,-42],[40,22],[-14,44],[-54,4]]); g.fillStyle=grey(185,1); g.fill();
    g.strokeStyle=grey(255,.55); g.lineWidth=3; g.beginPath(); g.moveTo(-90,-58); g.lineTo(-40,-52); g.lineTo(-30,-104); g.moveTo(-40,-52); g.lineTo(34,-42); g.lineTo(52,-92); g.stroke();
    g.strokeStyle=grey(30,.6); g.beginPath(); g.moveTo(40,22); g.lineTo(58,48); g.lineTo(52,70); g.stroke();
  },
  g=>{ // feather: quill at -x
    const r=lcg(11);
    g.lineCap='round';
    for(let s=-1;s<=1;s+=2) for(let i=0;i<30;i++){
      const t=i/30, x=-72+t*160, w=Math.sin(Math.PI*(.12+t*.86))*52*(.88+r()*.18);
      g.strokeStyle=white(.45+.45*r()); g.lineWidth=5.5;
      g.beginPath(); g.moveTo(x,0); g.quadraticCurveTo(x+14,s*w*.55,x+32,s*w); g.stroke();
    }
    g.strokeStyle=white(1); g.lineWidth=5; g.beginPath(); g.moveTo(-116,6); g.quadraticCurveTo(-20,-6,114,0); g.stroke();
  },
  g=>{ // bolt: jagged lightning along x with a fork
    g.scale(.9,.9);
    const main=[[-114,6],[-70,-22],[-42,2],[-8,-34],[18,12],[52,-8],[78,20],[114,-2]], fork=[[-8,-34],[14,-52],[42,-46],[70,-68]];
    const line=(p,w,a)=>{ g.strokeStyle=white(a); g.lineWidth=w; g.beginPath(); p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.stroke(); };
    g.lineJoin='miter'; g.lineCap='round'; g.shadowColor=white(1); g.shadowBlur=20;
    line(main,13,.7); line(fork,7,.6); g.shadowBlur=6; line(main,7,1); line(fork,3.5,.9);
  },
  g=>{ // ray: soft beam, brightest at centre, fading to both ends
    for(const [sy,r,al] of [[.24,118,.45],[.09,118,.8],[.035,112,1]]){ g.save(); g.scale(1,sy); radial(g,0,0,r,[[0,al],[.4,al*.6],[1,0]]); g.restore(); }
  },
  g=>radial(g,0,0,100,[[0,1],[.62,1],[.74,.55],[1,0]]),
];

const cache={};
export function atlasCanvas(){
  if(cache.ac) return cache.ac;
  const c=canvas(1024,1024), g=c.getContext('2d');
  PAINT.forEach((p,i)=>{ g.save(); g.beginPath(); g.rect((i%4)*256,(i>>2)*256,256,256); g.clip(); g.translate((i%4)*256+128,(i>>2)*256+128); p(g); g.restore(); });
  return cache.ac=c;
}
// For 2D canvas previews: a cached 96px copy of one atlas shape tinted with a css colour. drawImage it.
export function tintSprite(shape,color){
  const key=shape+'|'+color;
  if(cache[key]) return cache[key];
  const c=canvas(96,96), g=c.getContext('2d');
  g.drawImage(atlasCanvas(),(shape%4)*256,(shape>>2)*256,256,256,0,0,96,96);
  g.globalCompositeOperation='multiply'; g.fillStyle=color; g.fillRect(0,0,96,96);
  g.globalCompositeOperation='destination-in';
  g.drawImage(atlasCanvas(),(shape%4)*256,(shape>>2)*256,256,256,0,0,96,96);
  return cache[key]=c;
}
function tex(c){ const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=2; return t; }
function single(name,i){
  if(cache[name]) return cache[name];
  const c=canvas(256,256), g=c.getContext('2d'); g.translate(128,128); PAINT[i](g);
  return cache[name]=tex(c);
}
export function glowTexture(){ return single('glow',0); }
export function bokehTexture(){ return single('bokeh',1); }
export function atlasTexture(){ return cache.atlas||(cache.atlas=tex(atlasCanvas())); }

const VERT=`
attribute vec3 iPos; attribute vec3 iSize; attribute vec4 iColor; attribute float iShape;
varying vec2 vUv; varying vec4 vColor; varying vec2 vP; varying float vRing;
void main(){
  vec4 mv=modelViewMatrix*vec4(iPos,1.0);
  vec2 q=position.xy*iSize.xy;
  float c=cos(iSize.z), s=sin(iSize.z);
  mv.xy+=vec2(c*q.x-s*q.y, s*q.x+c*q.y);
  vP=position.xy*2.0;
  vRing=iShape>=16.0 ? max(iShape-16.0,0.02) : -1.0;
  float i=floor(min(iShape,15.0)+0.5);
  vec2 cell=vec2(mod(i,4.0), 3.0-floor(i/4.0));
  vUv=(cell+uv*0.992+0.004)*0.25;
  vColor=iColor;
  gl_Position=projectionMatrix*mv;
}`;
const FRAG=`
uniform sampler2D map;
varying vec2 vUv; varying vec4 vColor; varying vec2 vP; varying float vRing;
void main(){
  vec4 t=texture2D(map,vUv);
  if(vRing>=0.0){ // procedural ring: vRing = thickness / radius
    float r=length(vP), h=vRing*0.5, d=abs(r-(1.0-h));
    t=vec4(1.0,1.0,1.0,(1.0-smoothstep(h*0.2,h,d))*step(r,1.0));
  }
  float a=t.a*vColor.a;
  if(a<0.004) discard;
  gl_FragColor=vec4(t.rgb*vColor.rgb,a);
  #include <colorspace_fragment>
}`;

const tmp=new THREE.Color(), strCache=new Map();
function toColor(c){
  if(c.isColor) return c;
  if(typeof c==='number') return tmp.setHex(c);
  let v=strCache.get(c); if(!v) strCache.set(c,v=new THREE.Color(c));
  return v;
}

// camera-facing instanced quads, ONE draw call. w,h = full size in world units, rot = radians CCW on screen.
export function createBatch(max,{additive=true,order=0,depthTest=false}={}){
  const base=new THREE.PlaneGeometry(1,1);
  const geo=new THREE.InstancedBufferGeometry();
  geo.index=base.index; geo.setAttribute('position',base.attributes.position); geo.setAttribute('uv',base.attributes.uv);
  const mk=(name,n)=>{ const a=new THREE.InstancedBufferAttribute(new Float32Array(max*n),n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name,a); return a; };
  const pos=mk('iPos',3), size=mk('iSize',3), col=mk('iColor',4), shp=mk('iShape',1);
  const attrs=[pos,size,col,shp];
  const ranges=attrs.map(()=>({start:0,count:0})); // reused: commit() allocates nothing
  geo.instanceCount=0;
  const mat=new THREE.ShaderMaterial({
    uniforms:{map:{value:atlasTexture()}}, vertexShader:VERT, fragmentShader:FRAG,
    transparent:true, depthWrite:false, depthTest, fog:false, toneMapped:false,
    blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
  });
  const mesh=new THREE.Mesh(geo,mat);
  mesh.frustumCulled=false; mesh.renderOrder=order; mesh.visible=false;
  const P=pos.array,S=size.array,C=col.array,H=shp.array;
  const batch={
    mesh, n:0, max, P, S, C, H, // raw arrays: a hot caller may write them itself, then set n
    clear(){ batch.n=0; },
    push(x,y,z,w,h,rot,color,alpha,shape){
      const i=batch.n; if(i>=max) return;
      const c=toColor(color), i3=i*3, i4=i*4;
      P[i3]=x; P[i3+1]=y; P[i3+2]=z;
      S[i3]=w; S[i3+1]=h; S[i3+2]=rot;
      C[i4]=c.r; C[i4+1]=c.g; C[i4+2]=c.b; C[i4+3]=alpha;
      H[i]=shape;
      batch.n=i+1;
    },
    commit(){
      const n=batch.n;
      geo.instanceCount=n; mesh.visible=n>0;
      if(!n) return;
      for(let k=0;k<4;k++){ const a=attrs[k], r=ranges[k]; r.count=n*a.itemSize; a.updateRanges[0]=r; a.needsUpdate=true; }
    },
  };
  return batch;
}
