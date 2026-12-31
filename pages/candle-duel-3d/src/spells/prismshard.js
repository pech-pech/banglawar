// prismshard.js: rainbow gem, three twisting colour ribbons; on hit a white beam splits through a prism into a spectrum and colour shards.
import { SHAPE, glowTexture, tintSprite } from '../gfx.js';

const HUES=['#ff4a6a','#ff9a2e','#ffe63a','#4dff88','#36d8ff','#5a7bff','#c05cff'];
const RIB=[['#ff4a6a','#ffd23a'],['#4dffa0','#36c8ff'],['#7a6aff','#ff5ae0']];
const TAU=Math.PI*2;

// six-sided bipyramid along z, one hue per facet, lit facets alternate with deep ones
function gemGeo(THREE){
  const p=[],c=[],col=new THREE.Color(),N=6,R=.24,nose=[0,0,-.55],tail=[0,0,.38];
  for(let i=0;i<N;i++){
    const a=i/N*TAU,b=(i+1)/N*TAU,A=[Math.cos(a)*R,Math.sin(a)*R,.02],B=[Math.cos(b)*R,Math.sin(b)*R,.02];
    for(const [tip,hue,m] of [[nose,i,1],[tail,i+3,.6]]){
      col.set(HUES[hue%7]).multiplyScalar(m*(i&1?1:.7));
      const tri=tip===nose?[A,B,tip]:[B,A,tip];
      tri.forEach((v,j)=>{ p.push(...v); const w=j===2?.2:0; c.push(col.r+(1-col.r)*w,col.g+(1-col.g)*w,col.b+(1-col.b)*w); });
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  return g;
}

// flat fan of spectrum wedges to the right of a prism + white beam coming in from the left
function beamGeo(THREE){
  const p=[],c=[],col=new THREE.Color();
  const tri=(a,b,d,ca,cb,cd)=>{ p.push(...a,0,...b,0,...d,0); c.push(...ca,...cb,...cd); };
  for(let i=0;i<7;i++){
    const a0=.62-i*.19,a1=a0-.17,L=2.3;
    col.set(HUES[i]); const q=[col.r,col.g,col.b],f=[col.r*.35,col.g*.35,col.b*.35];
    tri([.15,0],[Math.cos(a1)*L,Math.sin(a1)*L],[Math.cos(a0)*L,Math.sin(a0)*L],q,f,f);
  }
  const W=[1,1,1],G=[.25,.25,.3];
  tri([-2.1,-.62],[-.2,-.04],[-2.1,-.44],G,W,G);
  tri([-.2,-.04],[-.2,.06],[-2.1,-.44],W,W,G);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  return g;
}

function create(kit){
  const THREE=kit.THREE,root=new THREE.Group();
  const basic=o=>new THREE.MeshBasicMaterial({fog:false,toneMapped:false,...o});
  const add={transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending};
  const gg=gemGeo(THREE);
  const gem=new THREE.Mesh(gg,basic({vertexColors:true,side:THREE.DoubleSide}));
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(gg),new THREE.LineBasicMaterial({color:'#ffffff',opacity:.4,fog:false,toneMapped:false,...add}));
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#8a6aff',opacity:.55,fog:false,toneMapped:false,...add}));
  glow.scale.setScalar(1.5); glow.renderOrder=-1;
  const starTex=new THREE.CanvasTexture(tintSprite(SHAPE.star,'#ffffff')); starTex.colorSpace=THREE.SRGBColorSpace;
  const glint=new THREE.Sprite(new THREE.SpriteMaterial({map:starTex,fog:false,toneMapped:false,...add}));
  glint.position.set(-.18,.24,0); glint.renderOrder=2;
  gem.scale.setScalar(1.35); edges.scale.setScalar(1.35);
  root.add(glow,gem,edges,glint);

  let ribs=null,acc=0,n=0,spin=0;
  const ribbons=()=>ribs||(ribs=RIB.map(([c0,c1])=>kit.ribbon({c0,c1,w:.34,len:24})));

  function update(dt,t){
    spin+=dt*7;
    gem.rotation.z=edges.rotation.z=spin;
    gem.rotation.x=edges.rotation.x=.38*Math.sin(t*3.1);   // tumble a little so facets show head-on
    gem.rotation.y=edges.rotation.y=.55+.2*Math.sin(t*2.3);
    const s=Math.max(0,Math.sin(t*9));
    glint.scale.setScalar(.2+.6*s*s*s); glint.material.rotation=t*2;
  }
  function trail(x,y,z,dt,t){
    const k=kit.k,r=ribbons();
    for(let i=0;i<3;i++){
      const a=t*16+i*TAU/3;
      r[i].push(x+Math.cos(a)*.55*k,y+Math.sin(a)*.55*k,z);
    }
    acc+=dt;
    while(acc>.035){
      acc-=.035; const c=HUES[n++%7];
      kit.emit({x,y,z,ox:(kit.rnd()-.5)*.6,oy:(kit.rnd()-.5)*.6,vx:(kit.rnd()-.5)*1.4,vy:(kit.rnd()-.5)*1.4,life:.5,s0:.55,s1:.1,
        c0:c,c1:c,a0:1,a1:0,shape:SHAPE.shard,rot:kit.rnd()*TAU,spin:(kit.rnd()-.5)*12});
    }
  }
  function burst(x,y,z,big){
    if(ribs) for(const r of ribs) r.fade(.3);
    const m=big?1:.6,g=new THREE.Group(); g.position.set(x,y,z);
    const beams=new THREE.Mesh(beamGeo(THREE),basic({vertexColors:true,side:THREE.DoubleSide,...add}));
    // RingGeometry with 3 segments = a triangle outline: the prism
    const tri=new THREE.Mesh(new THREE.RingGeometry(.78,1,3,1,Math.PI/2),basic({color:'#eaf6ff',side:THREE.DoubleSide,...add}));
    const face=new THREE.Mesh(new THREE.CircleGeometry(.8,3,Math.PI/2),basic({color:'#6f7dff',side:THREE.DoubleSide,...add}));
    beams.renderOrder=6; face.renderOrder=7; tri.renderOrder=8;
    g.add(beams,face,tri);
    const unit=kit.k*m;
    kit.mesh(g,big?1:.75,(o,p)=>{
      const pop=1-Math.pow(1-Math.min(1,p*5),3),fade=p<.55?1:1-(p-.55)/.45;
      o.scale.setScalar(unit);
      tri.scale.setScalar(.35+.75*pop+.15*p); tri.rotation.z=(1-pop)*1.6; tri.material.opacity=fade;
      face.scale.copy(tri.scale); face.rotation.z=tri.rotation.z; face.material.opacity=.45*fade;
      beams.scale.setScalar(.3+.7*pop+.12*p); beams.material.opacity=.9*fade*Math.min(1,p*8);
    });
    kit.emit({x,y,z,life:.22,s0:2.6*m,s1:.6*m,c0:'#ffffff',c1:'#b9a0ff',a0:big?.9:.6,a1:0,shape:SHAPE.glow});
    kit.emit({x,y,z,life:.4,s0:3.2*m,s1:1.2*m,c0:'#ffffff',c1:'#ffffff',a0:1,a1:0,shape:SHAPE.star,spin:2});
    const N=big?(kit.reduced?14:28):10;
    for(let i=0;i<N;i++){
      const a=i/N*TAU+kit.rnd()*.3,sp=(3.5+kit.rnd()*4)*m,c=HUES[i%7],s=(.45+kit.rnd()*.4)*m;
      kit.emit({x,y,z,ox:Math.cos(a)*.3,oy:Math.sin(a)*.3,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp+1,life:.65+kit.rnd()*.4,
        s0:s,s1:s*.4,c0:c,c1:c,a0:1,a1:0,shape:SHAPE.shard,g:4,drag:1.8,rot:kit.rnd()*TAU,spin:(kit.rnd()-.5)*14});
    }
    if(big){ kit.flash('#cfc4ff',.18); kit.shake(.02); }
  }
  function reset(){ acc=0; n=0; if(ribs) for(const r of ribs) r.clear(); }
  return { root, update, trail, burst, reset };
}

function preview(g,w,h,t){
  const T=t%2.4,u=Math.min(w,h),y=h/2,hx=w*.66;
  g.save(); g.globalCompositeOperation='lighter'; g.lineCap='round';
  const spr=(s,c,x,yy,sz,a,rot=0)=>{ g.save(); g.globalAlpha=Math.max(0,Math.min(1,a)); g.translate(x,yy); g.rotate(rot); g.drawImage(tintSprite(s,c),-sz/2,-sz/2,sz,sz); g.restore(); };
  if(T<1.5){
    const p=T/1.5,x=w*.1+(hx-w*.1)*p,len=Math.min(x,w*.42);
    for(let i=0;i<3;i++){
      g.strokeStyle=RIB[i][0]; g.lineWidth=u*.035; g.globalAlpha=.85; g.beginPath();
      for(let j=0;j<=12;j++){
        const q=j/12,xx=x-len*(1-q),yy=y+Math.sin(xx/u*11-t*6+i*TAU/3)*u*.09*(.3+.7*q);
        j?g.lineTo(xx,yy):g.moveTo(xx,yy);
      }
      g.stroke();
    }
    g.globalAlpha=1; spr(SHAPE.glow,'#b9a0ff',x,y,u*.55,.8);
    g.globalCompositeOperation='source-over';
    const R=u*.12,L=u*.2;
    for(let i=0;i<6;i++){   // gem facets
      const a=i/6*TAU+t*3,b=(i+1)/6*TAU+t*3;
      g.fillStyle=HUES[i]; g.strokeStyle='#fff'; g.lineWidth=.8; g.beginPath();
      g.moveTo(x+Math.cos(a)*L,y+Math.sin(a)*R); g.lineTo(x+Math.cos(b)*L,y+Math.sin(b)*R); g.lineTo(x+u*.03,y-u*.02); g.closePath(); g.fill(); g.stroke();
    }
    g.globalCompositeOperation='lighter';
    spr(SHAPE.star,'#ffffff',x-u*.04,y-u*.06,u*.26,.6+.4*Math.sin(t*9));
  } else {
    const p=(T-1.5)/.9,pop=Math.min(1,p*4),fade=p<.55?1:1-(p-.55)/.45,R=u*.2*(.4+.6*pop);
    g.translate(hx-w*.08,y);
    for(let i=0;i<7;i++){
      const a=-.62+i*.19,L=u*.62*pop;
      g.globalAlpha=.85*fade; g.fillStyle=HUES[i]; g.beginPath(); g.moveTo(0,0);
      g.lineTo(Math.cos(a)*L,Math.sin(a)*L); g.lineTo(Math.cos(a+.17)*L,Math.sin(a+.17)*L); g.closePath(); g.fill();
    }
    g.globalAlpha=fade; g.strokeStyle='#fff'; g.lineWidth=u*.02; g.beginPath(); g.moveTo(-u*.55,u*.15); g.lineTo(0,0); g.stroke();
    g.lineJoin='round'; g.lineWidth=u*.035; g.beginPath(); g.moveTo(0,-R); g.lineTo(R*.87,R*.5); g.lineTo(-R*.87,R*.5); g.closePath(); g.stroke();
    for(let i=0;i<10;i++){
      const a=i/10*TAU+.3,d=u*(.12+.34*(1-Math.pow(1-p,2)));
      spr(SHAPE.shard,HUES[i%7],Math.cos(a)*d,Math.sin(a)*d+u*.12*p*p,u*.16,1-p,a+p*3);
    }
  }
  g.restore();
}

export default { id:'prismshard', name:'Prismshard', color:'#c9a8ff', color2:'#5ae8ff', sfx:'crystal', create, preview };
