// moonwisp.js: silver spirit wisp with a crescent halo, soft ghost ribbon; on hit a rising moon, silver ring waves and S-shaped spirits.
import { SHAPE, glowTexture, tintSprite } from '../gfx.js';

const TAU=Math.PI*2, SILVER='#e8f4ff', PALE='#a9d8ff', DEEP='#6f8fd8';

// crescent moon (unit radius, horns to the right): outer semicircle+ and a flatter inner arc
function crescentGeo(THREE){
  const s=new THREE.Shape(),a=1.05,hx=Math.cos(a),hy=Math.sin(a);
  s.absarc(0,0,1,a,TAU-a,false);
  s.quadraticCurveTo(-.95,0,hx,hy);
  return new THREE.ShapeGeometry(s,20);
}

function create(kit){
  const THREE=kit.THREE,root=new THREE.Group();
  const add={transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false};
  const spr=(map,color,scale,opacity=1)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map,color,opacity,...add})); s.scale.setScalar(scale); return s; };
  const dotTex=new THREE.CanvasTexture(tintSprite(SHAPE.dot,'#ffffff')); dotTex.colorSpace=THREE.SRGBColorSpace;
  const glow=spr(glowTexture(),PALE,1.4,.7), core=spr(dotTex,'#ffffff',.42);
  const moon=new THREE.Mesh(crescentGeo(THREE),new THREE.MeshBasicMaterial({color:SILVER,side:THREE.DoubleSide,...add}));
  moon.scale.setScalar(.4);
  const m1=spr(glowTexture(),SILVER,.34), m2=spr(glowTexture(),PALE,.26);
  root.add(glow,moon,core,m1,m2);

  let ribs=null,acc=0;
  const ribbons=()=>ribs||(ribs=[kit.ribbon({c0:PALE,c1:DEEP,w:.85,len:30}),kit.ribbon({c0:'#ffffff',c1:PALE,w:.2,len:26})]);

  function update(dt,t){
    moon.rotation.z=-.5+Math.sin(t*5)*.35;
    core.scale.setScalar(.42+.06*Math.sin(t*11));
    glow.scale.setScalar(1.35+.2*Math.sin(t*6));
    m1.position.set(Math.cos(t*9)*.6,Math.sin(t*9)*.28,Math.sin(t*9)*.3);
    m2.position.set(Math.cos(t*9+Math.PI)*.5,Math.sin(t*9+Math.PI)*.45,0);
  }
  function trail(x,y,z,dt,t){
    const k=kit.k,r=ribbons(),sway=Math.sin(t*14)*.55*k;
    r[0].push(x+sway,y+Math.cos(t*14)*.2*k,z);
    r[1].push(x-sway*1.3,y-Math.cos(t*14)*.35*k,z);
    acc+=dt;
    while(acc>.06){
      acc-=.06;
      kit.emit({x,y,z,ox:(kit.rnd()-.5)*.35,oy:(kit.rnd()-.5)*.35,vy:.7,vx:(kit.rnd()-.5)*.5,life:.65,s0:.35,s1:1,c0:PALE,c1:DEEP,a0:.4,a1:0,shape:SHAPE.smoke,rot:kit.rnd()*TAU,spin:1});
      kit.emit({x,y,z,ox:(kit.rnd()-.5)*.9,oy:(kit.rnd()-.5)*.9,life:.4,s0:.14,s1:.03,c0:'#ffffff',c1:PALE,a0:1,a1:0,shape:SHAPE.dot});
    }
  }
  function burst(x,y,z,big){
    if(ribs) for(const r of ribs) r.fade(.4);
    const m=big?1:.6,k=kit.k,g=new THREE.Group(); g.position.set(x,y,z);
    const luna=new THREE.Mesh(crescentGeo(THREE),new THREE.MeshBasicMaterial({color:SILVER,side:THREE.DoubleSide,...add}));
    const halo=spr(glowTexture(),PALE,1,0);
    luna.renderOrder=8; halo.renderOrder=7; g.add(halo,luna);
    const nW=big?5:3,phase=kit.rnd()*TAU,waves=big?3:2;
    let ring=0,step=0,clock=0;
    kit.mesh(g,big?1.1:.8,(o,p,dt)=>{
      const f=k/kit.k;   // keep the burst size if a new cast changes kit.k meanwhile
      // staggered silver ring waves
      while(ring<waves&&p>=ring*.16){
        kit.ring({x,y,z,c:ring===1?PALE:SILVER,s0:.4*m*f,s1:(5.8-ring*.9)*m*f,life:.65,w:(.55-ring*.12)*f,a:1});
        ring++;
      }
      const pop=1-Math.pow(1-Math.min(1,p*4),3),fade=p<.5?1:1-(p-.5)/.5;
      o.position.y=y+p*1.1*k*m;
      luna.scale.setScalar((.2+.7*pop)*k*m); luna.rotation.z=-1.6+1.15*pop+p*.25; luna.material.opacity=.88*fade;
      halo.scale.setScalar(3.6*pop*k*m); halo.material.opacity=.55*fade;
      // spirits swim upward along S curves
      clock+=dt;
      while(clock>.028&&p<.7){
        clock-=.028; step++;
        const q=p/.7;
        for(let i=0;i<nW;i++){
          const a=phase+i/nW*TAU,r=(.35+1.5*q)*m,sw=Math.sin(q*9+i*2)*.35*m;
          kit.emit({x,y,z,ox:(Math.cos(a)*r-Math.sin(a)*sw)*f,oy:(Math.sin(a)*r*.6+Math.cos(a)*sw+q*q*1.6*m)*f,life:.3,
            s0:.72*m*(1-q*.4)*f,s1:.04,c0:'#ffffff',c1:DEEP,a0:.85,a1:0,shape:SHAPE.glow});
        }
      }
    });
    kit.emit({x,y,z,life:.25,s0:2.8*m,s1:.8*m,c0:'#ffffff',c1:PALE,a0:big?.95:.6,a1:0,shape:SHAPE.glow});
    const N=big?(kit.reduced?8:16):6;
    for(let i=0;i<N;i++){
      const a=i/N*TAU+kit.rnd(),sp=(1.2+kit.rnd()*2.6)*m;
      kit.emit({x,y,z,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:.7+kit.rnd()*.35,s0:.4*m,s1:.08,c0:'#ffffff',c1:PALE,a0:1,a1:0,shape:SHAPE.star,g:-1,drag:2,spin:3});
    }
    if(big) kit.flash('#bcd8ff',.16);
  }
  function reset(){ acc=0; if(ribs) for(const r of ribs) r.clear(); }
  return { root, update, trail, burst, reset };
}

function preview(g,w,h,t){
  const T=t%2.4,u=Math.min(w,h),y=h/2,hx=w*.66;
  g.save(); g.globalCompositeOperation='lighter'; g.lineCap='round';
  const spr=(s,c,x,yy,sz,a,rot=0)=>{ g.save(); g.globalAlpha=Math.max(0,Math.min(1,a)); g.translate(x,yy); g.rotate(rot); g.drawImage(tintSprite(s,c),-sz/2,-sz/2,sz,sz); g.restore(); };
  const moon=(x,yy,r,rot,a)=>{ // same shape as the 3D crescent
    g.save(); g.translate(x,yy); g.rotate(rot); g.globalAlpha=Math.max(0,a); g.fillStyle=SILVER; g.beginPath();
    g.arc(0,0,r,1.05,TAU-1.05,false); g.quadraticCurveTo(-.95*r,0,Math.cos(1.05)*r,Math.sin(1.05)*r); g.fill(); g.restore();
  };
  if(T<1.5){
    const p=T/1.5,x=w*.1+(hx-w*.1)*p,len=Math.min(x,w*.44),wave=xx=>y+Math.sin(xx/u*7-t*7)*u*.07*Math.min(1,(x-xx)/(u*.2));
    const fill=g.createLinearGradient(x-len,0,x,0); fill.addColorStop(0,'rgba(111,143,216,0)'); fill.addColorStop(1,'rgba(169,216,255,.75)');
    g.fillStyle=fill;
    for(const half of [.1,.045]){   // ghost ribbon: soft outer veil + brighter heart
      g.beginPath();
      for(let j=0;j<=20;j++){ const q=j/20,a=x-len*(1-q); g.lineTo(a,wave(a)-u*half*q); }
      for(let j=20;j>=0;j--){ const q=j/20,a=x-len*(1-q); g.lineTo(a,wave(a)+u*half*q); }
      g.fill();
    }
    const yy=y;
    spr(SHAPE.glow,PALE,x,yy,u*.6,.85);
    moon(x,yy,u*.17,-.4+Math.sin(t*5)*.35,1);
    spr(SHAPE.dot,'#ffffff',x,yy,u*.14,1);
    spr(SHAPE.glow,SILVER,x+Math.cos(t*9)*u*.2,yy+Math.sin(t*9)*u*.1,u*.14,1);
  } else {
    const p=(T-1.5)/.9,pop=Math.min(1,p*4),fade=p<.5?1:1-(p-.5)/.5;
    spr(SHAPE.glow,PALE,hx,y,u*.8*pop,.6*fade);
    for(let i=0;i<3;i++){
      const q=(p-i*.16)/.65; if(q<=0||q>=1) continue;
      g.globalAlpha=1-q; g.strokeStyle=SILVER; g.lineWidth=u*.035*(1-q*.6); g.beginPath(); g.arc(hx,y,u*(.06+.42*(1-Math.pow(1-q,2))),0,TAU); g.stroke();
    }
    moon(hx,y-p*u*.08,u*.24*pop,-1.6+1.15*pop,fade);
    for(let i=0;i<5;i++) for(let j=0;j<5;j++){
      const q=p-j*.04; if(q<0) continue;
      const a=i/5*TAU+1,r=u*(.08+.34*q),sw=Math.sin(q*9+i*2)*u*.07;
      spr(SHAPE.glow,SILVER,hx+Math.cos(a)*r-Math.sin(a)*sw,y+Math.sin(a)*r*.6+Math.cos(a)*sw-q*q*u*.3,u*.13*(1-j*.16),(1-p)*(1-j*.18));
    }
  }
  g.restore();
}

export default { id:'moonwisp', name:'Moonwisp', color:SILVER, color2:DEEP, sfx:'spirit', create, preview };
