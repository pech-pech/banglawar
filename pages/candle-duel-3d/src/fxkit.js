// fxkit.js: the effects kit every spell draws with. Contract section 7.
// Units: sizes/offsets/speeds/gravity are world units at the back plane, all multiplied by kit.k when emitted.
import * as THREE from '../vendor/three.module.js';
import { SHAPE, createBatch } from './gfx.js';

const CAM_Y=2.2;
// spells, bursts and particles draw above cords (12), hand (50) and boards (60): the bolt never slips behind a board
export const LIFT=70;
export const lift=obj=>{ obj.traverse(o=>{ if(!o.isGroup&&!o.userData.lifted){ o.userData.lifted=true; o.renderOrder+=LIFT; } }); return obj; };
const MAX_ADD=900, MAX_NOR=300, RINGS=24;
// particle record
const X=0,Y=1,Z=2,VX=3,VY=4,VZ=5,AGE=6,LIFE=7,S0=8,S1=9,SX=10,R0=11,G0=12,B0=13,R1=14,G1=15,B1=16,A0=17,A1=18,SH=19,GR=20,DRAG=21,ROT=22,SPIN=23,ALN=24,STRIDE=25;

const colCache=new Map(), WHITE=new THREE.Color(1,1,1);
function col(c){
  if(c===undefined||c===null) return WHITE;
  if(c.isColor) return c;
  let v=colCache.get(c); if(!v) colCache.set(c,v=new THREE.Color(c));
  return v;
}

function createPool(max,batch){
  const d=new Float32Array(max*STRIDE);
  let n=0, over=0;
  return {
    batch, d,
    get n(){ return n; },
    alloc(){ if(n<max) return (n++)*STRIDE; over=(over+1)%max; return over*STRIDE; },
    clear(){ n=0; batch.clear(); batch.commit(); },
    update(dt){
      batch.clear();
      for(let i=0;i<n;i++){
        const o=i*STRIDE;
        const age=d[o+AGE]+=dt;
        if(age>=d[o+LIFE]){ n--; if(i<n){ d.copyWithin(o,n*STRIDE,(n+1)*STRIDE); i--; } continue; }
        if(age<0) continue;
        const drag=d[o+DRAG];
        if(drag){ const f=Math.exp(-drag*dt); d[o+VX]*=f; d[o+VY]*=f; d[o+VZ]*=f; }
        d[o+VY]-=d[o+GR]*dt;
        d[o+X]+=d[o+VX]*dt; d[o+Y]+=d[o+VY]*dt; d[o+Z]+=d[o+VZ]*dt;
        d[o+ROT]+=d[o+SPIN]*dt;
      }
      this.draw();
    },
    // writes the batch arrays itself: no boxed arguments, no allocation
    draw(){
      const P=batch.P, S=batch.S, C=batch.C, H=batch.H;
      let m=0;
      for(let i=0;i<n;i++){
        const o=i*STRIDE; if(d[o+AGE]<0) continue;
        const p=Math.min(1,d[o+AGE]/d[o+LIFE]);
        const s=d[o+S0]+(d[o+S1]-d[o+S0])*p;
        let w=s, rot=d[o+ROT];
        if(d[o+ALN]){
          const vx=d[o+VX], vy=d[o+VY];
          if(vx*vx+vy*vy>1e-8) rot+=Math.atan2(vy,vx);
          w=s*d[o+SX];
        } else if(d[o+SX]!==1) w=s*d[o+SX];
        const m3=m*3, m4=m*4;
        P[m3]=d[o+X]; P[m3+1]=d[o+Y]; P[m3+2]=d[o+Z];
        S[m3]=w; S[m3+1]=s; S[m3+2]=rot;
        C[m4]=d[o+R0]+(d[o+R1]-d[o+R0])*p; C[m4+1]=d[o+G0]+(d[o+G1]-d[o+G0])*p; C[m4+2]=d[o+B0]+(d[o+B1]-d[o+B0])*p;
        C[m4+3]=d[o+A0]+(d[o+A1]-d[o+A0])*p;
        H[m]=d[o+SH];
        m++;
      }
      batch.n=m;
      batch.commit();
    },
  };
}

// ---- ribbons: camera-facing trail strips, 6 pooled meshes, 1 draw call each while in use
const RMAX=48;
function createStrip(){
  const geo=new THREE.BufferGeometry();
  const pos=new THREE.BufferAttribute(new Float32Array(RMAX*2*3),3);
  const col4=new THREE.BufferAttribute(new Float32Array(RMAX*2*4),4);
  const side=new Float32Array(RMAX*2);
  const idx=[];
  for(let i=0;i<RMAX;i++){ side[i*2]=-1; side[i*2+1]=1; if(i<RMAX-1){ const a=i*2; idx.push(a,a+1,a+2,a+1,a+3,a+2); } }
  pos.setUsage(THREE.DynamicDrawUsage); col4.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',pos); geo.setAttribute('aCol',col4); geo.setAttribute('aSide',new THREE.BufferAttribute(side,1));
  geo.setIndex(idx);
  const mat=new THREE.ShaderMaterial({
    vertexShader:`attribute vec4 aCol; attribute float aSide; varying vec4 vC; varying float vS;
      void main(){ vC=aCol; vS=aSide; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`varying vec4 vC; varying float vS;
      void main(){ float e=1.0-abs(vS); float body=smoothstep(0.0,0.7,e), core=smoothstep(0.62,0.95,e);
        gl_FragColor=vec4(mix(vC.rgb,vec3(1.0),core*0.55), vC.a*(body*0.8+core*0.2));
        #include <colorspace_fragment>
      }`,
    transparent:true, depthWrite:false, depthTest:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, fog:false, toneMapped:false,
  });
  const mesh=new THREE.Mesh(geo,mat);
  mesh.frustumCulled=false; mesh.renderOrder=LIFT+31; mesh.visible=false;
  return { mesh, geo, pos, col4, pts:new Float32Array(RMAX*4), n:0, owner:null, stamp:0 };
}

export function createFx(ctx,scene){
  const rnd=ctx.fxRnd||ctx.rnd;
  const addB=createBatch(MAX_ADD,{additive:true,order:LIFT+32});
  const norB=createBatch(MAX_NOR,{additive:false,order:LIFT+30});
  scene.add(norB.mesh, addB.mesh);
  const add=createPool(MAX_ADD,addB), nor=createPool(MAX_NOR,norB);
  const temps=[];
  const strips=[]; for(let i=0;i<6;i++){ const s=createStrip(); strips.push(s); scene.add(s.mesh); }
  let stamp=0, skip=0, flashA=0, flashEl=null, shakeA=0, shakeT=0;

  function release(s){ if(s.owner) s.owner._s=null; s.owner=null; s.n=0; s.mesh.visible=false; }
  function acquire(h){
    let s=strips.find(q=>!q.owner);
    if(!s){ s=strips.reduce((a,b)=>a.stamp<b.stamp?a:b); release(s); }
    s.owner=h; s.n=0; s.stamp=++stamp; h._s=s; h._fade=0; h._left=0;
    return s;
  }
  function buildStrip(s){
    const h=s.owner, n=s.n;
    if(n<2){ s.mesh.visible=false; return; }
    const P=s.pos.array, C=s.col4.array, q=s.pts, c0=h._c0, c1=h._c1;
    const a=h.a*(h._fade?Math.max(0,h._left/h._fade):1);
    let sx=0, sy=1;
    for(let i=0;i<RMAX;i++){
      // point 0 is the newest (head); unused tail vertices collapse on the last point
      const j=Math.min(i,n-1), o=j*4;
      const x=q[o], y=q[o+1], z=q[o+2];
      const u=Math.max(0,j-1)*4, v=Math.min(n-1,j+1)*4;
      const dx=q[u]-q[v], dy=q[u+1]-q[v+1], dz=q[u+2]-q[v+2];
      const ex=-x, ey=CAM_Y-y, ez=-z;
      let cx=dy*ez-dz*ey, cy=dz*ex-dx*ez, cz=dx*ey-dy*ex;
      const len=Math.sqrt(cx*cx+cy*cy+cz*cz);
      if(len>1e-6){ cx/=len; cy/=len; cz/=len; sx=cx; sy=cy; } else { cx=sx; cy=sy; cz=0; }
      const t=j/(n-1), half=q[o+3]*0.5*(1-t*0.9);
      P[i*6]=x-cx*half; P[i*6+1]=y-cy*half; P[i*6+2]=z-cz*half;
      P[i*6+3]=x+cx*half; P[i*6+4]=y+cy*half; P[i*6+5]=z+cz*half;
      const r=c0.r+(c1.r-c0.r)*t, g=c0.g+(c1.g-c0.g)*t, b=c0.b+(c1.b-c0.b)*t, al=a*(1-t*t);
      for(let e=0;e<2;e++){ const k=i*8+e*4; C[k]=r; C[k+1]=g; C[k+2]=b; C[k+3]=al; }
    }
    s.pos.needsUpdate=true; s.col4.needsUpdate=true; s.mesh.visible=true;
  }

  let warming=false;
  function disposeTemp(t){
    scene.remove(t.obj);
    if(t.keep) return; // its shader programs stay alive for the next burst
    t.obj.traverse(o=>{
      if(o.geometry) o.geometry.dispose();
      if(o.material) (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());
    });
  }

  function emit(o){
    if(ctx.reduced && (skip^=1)) return;
    const k=kit.k, pool=o.add===false?nor:add, d=pool.d, i=pool.alloc();
    const c0=col(o.c0), c1=o.c1!==undefined?col(o.c1):c0;
    d[i+X]=o.x+(o.ox||0)*k; d[i+Y]=o.y+(o.oy||0)*k; d[i+Z]=o.z+(o.oz||0)*k;
    d[i+VX]=(o.vx||0)*k; d[i+VY]=(o.vy||0)*k; d[i+VZ]=(o.vz||0)*k;
    d[i+AGE]=0; d[i+LIFE]=o.life||0.5;
    const s0=o.s0!==undefined?o.s0:0.3;
    d[i+S0]=s0*k; d[i+S1]=(o.s1!==undefined?o.s1:s0)*k; d[i+SX]=o.sx||1;
    d[i+R0]=c0.r; d[i+G0]=c0.g; d[i+B0]=c0.b; d[i+R1]=c1.r; d[i+G1]=c1.g; d[i+B1]=c1.b;
    d[i+A0]=o.a0!==undefined?o.a0:1; d[i+A1]=o.a1!==undefined?o.a1:0;
    d[i+SH]=o.shape||0; d[i+GR]=(o.g||0)*k; d[i+DRAG]=o.drag||0;
    d[i+ROT]=o.rot||0; d[i+SPIN]=o.spin||0; d[i+ALN]=o.align?1:0;
  }

  const kit={
    THREE, rnd, k:1, shakeX:0, shakeY:0,
    emit,
    ring({x,y,z,c,s0=0.3,s1=3,life=0.5,w=0.16,a=1}){
      // a particle whose shape code carries the thickness (16 + thickness/radius at mid size)
      const th=Math.min(0.98,Math.max(0.02,w/Math.max(0.01,(s0+s1*2)/6)));
      const k=kit.k, d=add.d, i=add.alloc(), cc=col(c);
      d.fill(0,i,i+STRIDE);
      d[i+X]=x; d[i+Y]=y; d[i+Z]=z; d[i+LIFE]=life; d[i+S0]=s0*k; d[i+S1]=s1*k; d[i+SX]=1;
      d[i+R0]=d[i+R1]=cc.r; d[i+G0]=d[i+G1]=cc.g; d[i+B0]=d[i+B1]=cc.b;
      d[i+A0]=a; d[i+A1]=0; d[i+SH]=16+th;
    },
    mesh(obj,life,fn){ scene.add(lift(obj)); const t={obj,life,age:0,fn,keep:warming}; temps.push(t); if(fn) fn(obj,0,0); return obj; },
    // push(x,y,z) every frame while flying; fade(sec) lets go. w = head width (scaled by k), len = points kept (<=48).
    ribbon({c0,c1,w=0.3,len=20}={}){
      const h={
        a:1, _s:null, _fade:0, _left:0, _c0:col(c0), _c1:col(c1!==undefined?c1:c0),
        push(x,y,z){
          let s=h._s; if(!s||h._fade) { if(s) release(s); s=acquire(h); }
          const max=Math.max(2,Math.min(RMAX,len)), q=s.pts;
          q.copyWithin(4,0,(max-1)*4);
          q[0]=x; q[1]=y; q[2]=z; q[3]=w*kit.k;
          s.n=Math.min(max,s.n+1); s.stamp=++stamp;
        },
        clear(){ if(h._s) release(h._s); h._fade=0; },
        fade(sec=0.25){ if(h._s&&!h._fade){ h._fade=h._left=Math.max(0.01,sec); } },
      };
      return h;
    },
    flash(color,a=0.2){
      if(ctx.reduced||typeof document==='undefined') return;
      flashEl=flashEl||document.getElementById('flash'); if(!flashEl) return;
      const s=flashEl.style;
      flashA=Math.max(flashA,Math.min(0.35,a));
      s.background=color&&color.isColor?'#'+color.getHexString():(typeof color==='number'?'#'+color.toString(16).padStart(6,'0'):color||'#fff');
      s.opacity=flashA;
    },
    shake(a=0.03){ if(ctx.reduced) return; const m=ctx.cfg&&ctx.cfg.shake!==undefined?ctx.cfg.shake:1; shakeA=Math.max(shakeA,Math.min(0.04,a)*m); },
    // run a burst once out of sight: compiles its shaders before the first real hit
    warm(fn){ warming=true; try{ fn(); } finally { warming=false; } },
    get count(){ return add.n+nor.n; },
    resize(){},
    clear(){
      add.clear(); nor.clear();
      while(temps.length) disposeTemp(temps.pop());
      strips.forEach(release);
      flashA=0; if(flashEl) flashEl.style.opacity=0;
      shakeA=0; kit.shakeX=kit.shakeY=0;
    },
    update(dt){
      // temps first: anything they emit is drawn this frame
      for(let i=temps.length-1;i>=0;i--){
        const t=temps[i]; t.age+=dt;
        if(t.age>=t.life){ disposeTemp(t); temps.splice(i,1); }
        else if(t.fn) t.fn(t.obj,t.age/t.life,dt);
      }
      add.update(dt); nor.update(dt);
      for(const s of strips){
        const h=s.owner; if(!h) continue;
        if(h._fade){ h._left-=dt; if(h._left<=0){ release(s); h._fade=0; continue; } }
        buildStrip(s);
      }
      if(flashA>0){ flashA=Math.max(0,flashA-dt*1.6); if(flashEl) flashEl.style.opacity=flashA; }
      if(shakeA>0){
        shakeT+=dt;
        kit.shakeX=Math.sin(shakeT*67)*shakeA; kit.shakeY=Math.cos(shakeT*53)*shakeA;
        shakeA*=Math.exp(-dt*9);
        if(shakeA<0.002){ shakeA=0; kit.shakeX=kit.shakeY=0; }
      }
    },
  };
  return kit;
}
export { SHAPE };
