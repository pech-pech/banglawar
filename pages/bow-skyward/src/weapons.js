// Skyward weapons (owner W): 9 throwing weapons with 3 looks each, a crossbow, small pictures. Look only: nothing here changes flight.
// Models: head +Y, flat face +Z, metres, grip point at the origin. One mesh, vertex colours, shared archer material.
import * as T from '../vendor/three.module.js';
import { craftMaterial } from './archer.js';
const mt=(c,m=0,r=.7,x={})=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,side:T.DoubleSide,...x});
const M={ash:()=>mt('#b98a55',0,.75),dark:()=>mt('#5a3820',0,.8),wood:()=>mt('#94602f',0,.72),pale:()=>mt('#d8b27a',0,.7),steel:()=>mt('#c9d2dc',1,.24),iron:()=>mt('#6b727c',1,.45),black:()=>mt('#3b404e',.72,.3),bronze:()=>mt('#c98a45',1,.3),brass:()=>mt('#e8b94e',1,.22),sea:()=>mt('#4f9d8c',.85,.38),silver:()=>mt('#eef3f8',1,.12),stone:()=>mt('#a9a59b',0,.92,{flatShading:true}),leather:()=>mt('#7a3b22',0,.85),red:()=>mt('#b3262a',0,.7),blue:()=>mt('#2c5f9e',.1,.6),teal:()=>mt('#1f8f8a',0,.6),bone:()=>mt('#eee3c8',0,.6),glass:()=>mt('#453a68',.6,.1),cord:()=>mt('#e2d4b4',0,.9),orange:()=>mt('#e2762a',0,.55)};
const G=()=>new T.Group(),add=(g,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;g.add(o);return o;};
const cyl=(a,b,h,n=14)=>new T.CylinderGeometry(a,b,h,n);
const sh=(p)=>{const s=new T.Shape();p.forEach((q,i)=>i?(q.length===4?s.quadraticCurveTo(...q):s.lineTo(q[0],q[1])):s.moveTo(q[0],q[1]));s.closePath();return s;};
const ex=(s,d,b=d*.45)=>{const g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b*1.6,bevelOffset:-b*1.6,bevelSegments:1,curveSegments:14});g.translate(0,0,-(d-2*b)/2);return g;};
const blade=(g,m,w,h,y,t=.03,belly=.35)=>{ // diamond section leaf blade
  const n=12,pos=[],idx=[];for(let i=0;i<=n;i++){const u=i/n,k=u<belly?.35+.65*Math.sin(u/belly*Math.PI/2):Math.cos((u-belly)/(1-belly)*Math.PI/2)**.8,W=w/2*k,Z=t/2*Math.min(1,k*1.2);pos.push(-W,u*h,0, 0,u*h,Z, W,u*h,0, 0,u*h,-Z);if(i<n)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,b,a+4,b,b+4,a+4);}}
  let q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setIndex(idx);q=q.toNonIndexed();q.computeVertexNormals();return add(g,q,m,0,y);};
const wrap=(g,m,r,y0,y1,n)=>{for(let i=0;i<n;i++)add(g,new T.TorusGeometry(r,(y1-y0)/n*.52,5,12),m,0,y0+(i+.5)*(y1-y0)/n,0,Math.PI/2);};
const tassel=(g,m,y,r=.03)=>{for(let i=0;i<9;i++){const a=i*.7;add(g,cyl(.004,.011,.17,5),m,Math.cos(a)*r,y-.08,Math.sin(a)*r,Math.sin(a)*.22,0,-Math.cos(a)*-.22);}};
const F={
 spear(g,k){const L=[1.75,1.95,2.15][k],w=[M.ash,M.wood,M.black][k](),m=[M.stone,M.bronze,M.black][k]();
  add(g,cyl(.017,.02,L,10),w,0,0);
  if(k===0){blade(g,m,.12,.3,L/2-.02,.05,.3);wrap(g,M.cord(),.024,L/2-.12,L/2+.02,7);tassel(g,M.leather(),L/2-.12);}
  if(k===1){add(g,cyl(.018,.032,.14),m,0,L/2);blade(g,m,.15,.42,L/2+.05,.045,.28);add(g,new T.TorusGeometry(.034,.009,8,18),M.brass(),0,L/2-.06,0,Math.PI/2);add(g,cyl(.02,.004,.13),m,0,-L/2-.05);wrap(g,M.leather(),.023,-.14,.14,9);}
  if(k===2){blade(g,M.iron(),.085,.62,L/2,.04,.12);add(g,ex(sh([[-.11,.0],[0,.05],[.11,0],[.05,-.05],[-.05,-.05]]),.03),m,0,L/2+.01);wrap(g,M.red(),.022,-.2,.12,12);add(g,cyl(.02,.003,.18),M.iron(),0,-L/2-.08);tassel(g,M.red(),L/2-.05);}},
 axe(g,k){const L=[.62,.78,.95][k];add(g,cyl(.019,.024,L,10),[M.ash,M.dark,M.wood][k](),0,0);const y=L/2-.1;
  if(k===0){const s=ex(sh([[-.07,-.05],[.05,-.08],[.2,-.11],[.235,0,.2,.11],[.05,.08],[-.07,.05]]),.075,.03);add(g,s,M.stone(),0,y);for(const a of [-.6,.6])for(let i=-1;i<2;i++)add(g,new T.TorusGeometry(.055,.008,6,14),M.cord(),0,y+i*.018,0,Math.PI/2,0,a);}
  const bl=(sx)=>{const s=ex(sh([[0,-.05],[.09,-.06],[.17,-.19],[.29,0,.2,.2],[.1,.07],[0,.05]]),.036,.014),o=add(g,s,M.steel(),0,y);o.scale.x=sx;const e=add(g,ex(sh([[.0,-.045],[.1,-.055],[.12,0,.1,.06],[0,.045]]),.046,.01),M.iron(),0,y);e.scale.x=sx;};
  if(k===1){bl(1);add(g,new T.BoxGeometry(.075,.085,.055),M.iron(),-.02,y);wrap(g,M.leather(),.026,-L/2+.03,-L/2+.26,9);}
  if(k===2){bl(1);bl(-1);add(g,new T.ConeGeometry(.025,.12,4),M.steel(),0,L/2+.05);add(g,new T.SphereGeometry(.036,12,8),M.brass(),0,-L/2);wrap(g,M.red(),.026,-L/2+.05,-L/2+.34,11);add(g,cyl(.034,.034,.13),M.brass(),0,y);}},
 star(g,k){const n=[4,6,8][k],R=[.15,.165,.18][k],r=[.045,.07,.095][k],p=[];for(let i=0;i<n;i++){const a=i/n*2*Math.PI,b=a+Math.PI/n;p.push([Math.sin(a)*R,Math.cos(a)*R],[Math.sin(b)*r,Math.cos(b)*r]);}
  const s=sh(p),h=new T.Path();h.absarc(0,0,.02,0,6.3,true);s.holes.push(h);add(g,ex(s,k?.02:.014,k?.009:.004),[M.steel,M.blue,M.black][k]());
  add(g,new T.TorusGeometry(.031,.008,8,24),[M.iron,M.silver,M.red][k](),0,0,.006);if(k===2)for(let i=0;i<8;i++){const a=i/8*2*Math.PI;add(g,new T.SphereGeometry(.009,8,6),M.red(),Math.sin(a)*.075,Math.cos(a)*.075,.01);}if(k===1)for(let i=0;i<6;i++){const a=i/6*2*Math.PI;add(g,new T.BoxGeometry(.006,.055,.004),M.silver(),Math.sin(a)*.085,Math.cos(a)*.085,.011,0,0,-a);}},
 boomerang(g,k){const q=[[0,.17],[.1,.17,.34,-.13],[.375,-.2,.29,-.2],[.08,.05,0,.05],[-.08,.05,-.29,-.2],[-.375,-.2,-.34,-.13],[-.1,.17,0,.17]];const sc=[.85,1,1.18][k];
  const o=add(g,ex(sh(q),.034,.014),[M.pale,M.teal,M.bone][k]());g.scale.setScalar(sc);const bar=(x,y,a,m,w=.026,l=.092)=>{add(g,new T.BoxGeometry(w,l,.037),m,x,y,0,0,0,a);};
  if(k===0)for(const s of [-1,1])bar(s*.24,-.045,s*.92,M.dark(),.012,.088);
  if(k===1){for(const s of [-1,1]){bar(s*.17,.035,s*.72,M.orange(),.04,.096);bar(s*.215,-.005,s*.8,M.bone(),.014,.092);bar(s*.27,-.075,s*.95,M.orange(),.022,.086);}for(let i=-2;i<3;i++)add(g,new T.SphereGeometry(.011,10,6),M.bone(),i*.034,.108-Math.abs(i)*.006,.014).scale.z=.5;}
  if(k===2){for(let i=-3;i<4;i++)add(g,new T.BoxGeometry(.006,.04,.036),M.dark(),i*.03,.11-Math.abs(i)*.008,0,0,0,-i*.09);for(const s of [-1,1])wrapAt(g,s);}},
 ring(g,k){const R=[.17,.2,.22][k],m=[M.steel,M.brass,M.iron][k]();if(k<2){const p=[];for(const [r,z] of [[R,0],[R-.03,.012],[R-.05,.012],[R-.055,0],[R-.05,-.012],[R-.03,-.012],[R,0]])p.push(new T.Vector2(r,z));add(g,new T.LatheGeometry(p,48),m,0,0,0,Math.PI/2);}
  else{const p=[];for(let i=0;i<18;i++){const a=i/18*2*Math.PI,b=a+.24;p.push([Math.sin(a)*R*1.07,Math.cos(a)*R*1.07],[Math.sin(b)*(R-.012),Math.cos(b)*(R-.012)]);}const s=sh(p),h=new T.Path();h.absarc(0,0,R-.055,0,6.3,true);s.holes.push(h);add(g,ex(s,.024,.009),m);}
  const n=[1,3,2][k];for(let i=0;i<n;i++){const a=i/n*2*Math.PI+Math.PI,o=G();for(let j=-3;j<4;j++){const b=a+j*.11;add(o,new T.TorusGeometry(.031,.011,5,10),[M.leather,M.red,M.dark][k](),Math.sin(b)*(R-.029),Math.cos(b)*(R-.029),0,0,Math.PI/2,0).rotation.set(0,Math.PI/2,0);}g.add(o);}
  if(k===1)for(let i=0;i<20;i++){const a=i/20*2*Math.PI;add(g,new T.SphereGeometry(.0065,6,4),M.bronze(),Math.sin(a)*(R-.04),Math.cos(a)*(R-.04),.012);}},
 trident(g,k){const L=[1.5,1.7,1.9][k],m=[M.iron,M.sea,M.silver][k](),w=[.13,.16,.17][k];add(g,cyl(.018,.021,L,10),[M.dark,M.wood,M.blue][k](),0,0);const y=L/2;
  const c=new T.CatmullRomCurve3([[-w,.2],[-w,.09],[-w*.55,.02],[0,0],[w*.55,.02],[w,.09],[w,.2]].map(q=>new T.Vector3(q[0],q[1],0)));add(g,new T.TubeGeometry(c,40,.015,8),m,0,y);add(g,cyl(.013,.018,.28,10),m,0,y+.12);
  for(const s of [-1,0,1]){const h=s?.17:.22,b=y+(s?.18:.25);if(k===0)add(g,new T.ConeGeometry(.026,h,4),m,s*w,b+h/2);else blade(g,m,.062,h,b,.03,.16);}
  add(g,new T.SphereGeometry(.034,14,10),k===2?M.brass():m,0,y);if(k===1){for(const s of [-1,1])add(g,new T.TorusGeometry(.045,.009,8,18,4.4),m,s*.06,y-.045);wrap(g,M.cord(),.024,-.14,.14,9);}
  if(k===2){wrap(g,M.silver(),.0205,-.18,.18,16);for(const s of [-1,1])add(g,new T.ConeGeometry(.013,.09,4),m,s*(w+.035),y+.12,0,0,0,-s*1.1);add(g,cyl(.024,.004,.16),m,0,-L/2-.07);}if(k===0)wrap(g,M.leather(),.023,-.12,.12,8);},
 hammer(g,k){const L=[.72,.8,1.05][k];add(g,cyl(.021,.025,L,10),[M.ash,M.dark,M.dark][k](),0,0);const y=L/2-.05;
  if(k===0){add(g,cyl(.105,.105,.3,20),M.pale(),0,y,0,0,0,Math.PI/2);for(const s of [-1,1])add(g,cyl(.109,.109,.035,20),M.iron(),s*.105,y,0,0,0,Math.PI/2);}
  if(k===1){add(g,ex(sh([[-.17,-.085],[.17,-.085],[.17,.085],[-.17,.085]]),.17,.02),M.iron(),0,y);for(const s of [-1,1])add(g,ex(sh([[-.03,-.1],[.03,-.1],[.03,.1],[-.03,.1]]),.2,.02),M.steel(),s*.15,y);wrap(g,M.leather(),.027,-L/2+.03,-L/2+.3,10);}
  if(k===2){add(g,ex(sh([[-.05,-.075],[.12,-.075],[.2,-.12],[.2,.12],[.12,.075],[-.05,.075]]),.17,.025),M.black(),0,y);add(g,new T.ConeGeometry(.065,.3,4),M.steel(),-.19,y,0,0,0,Math.PI/2);add(g,new T.ConeGeometry(.032,.18,4),M.steel(),0,y+.16);add(g,cyl(.036,.036,.17),M.brass(),0,y);wrap(g,M.red(),.027,-L/2+.03,-L/2+.36,12);add(g,new T.SphereGeometry(.036,12,8),M.brass(),0,-L/2);}},
 dagger(g,k){const s=[1,1.1,1.15][k];g.scale.setScalar(s);add(g,cyl(.015,.017,.12,12),[M.wood,M.dark,M.cord][k](),0,-.07);
  if(k===0){add(g,ex(sh([[-.02,0],[.018,0],[.02,.13],[.018,.2,-.02,.235]]),.009,.004),M.steel(),0,0);add(g,new T.BoxGeometry(.062,.014,.024),M.brass());add(g,new T.SphereGeometry(.019,10,8),M.brass(),0,-.135);}
  if(k===1){add(g,ex(sh([[-.022,0],[.022,0],[.045,.11,-.045,.27],[-.03,.12,-.022,0]]),.012,.005),M.steel(),0,0);add(g,new T.TorusGeometry(.036,.008,8,20,Math.PI),M.brass(),0,.034,0,0,0,Math.PI);wrap(g,M.red(),.017,-.12,-.02,7);add(g,new T.SphereGeometry(.02,10,8),M.red(),0,-.142);}
  if(k===2){const o=blade(g,M.glass(),.058,.27,-.005,.024,.25);o.material.flatShading=true;wrap(g,M.leather(),.017,-.13,-.01,9);add(g,new T.ConeGeometry(.016,.04,5),M.bone(),0,-.15,0,Math.PI);}},
 bolt(g,k){const L=[.42,.46,.5][k],w=[M.ash,M.black,M.dark][k]();add(g,cyl(.011,.011,L,10),w,0,0);
  if(k===0)add(g,new T.ConeGeometry(.02,.07,4),M.iron(),0,L/2+.03);if(k===1)blade(g,M.silver(),.045,.12,L/2-.01,.03,.2);if(k===2){blade(g,M.steel(),.07,.1,L/2-.01,.02,.1);add(g,cyl(.016,.016,.05),M.brass(),0,L/2-.03);}
  const f=[M.cord,M.iron,M.red][k]();for(let i=0;i<3;i++){const o=add(g,ex(sh([[.008,-.02],[.05,-.05],[.05,.03],[.008,.09]]),.004,.001),f,0,-L/2+.05);o.rotation.y=i*2.094+.5;}add(g,cyl(.013,.013,.02),k===2?M.brass():w,0,-L/2);},
};
function wrapAt(g,s){for(let i=0;i<4;i++)add(g,new T.TorusGeometry(.044,.006,6,12),M.leather(),s*(.225+i*.012),-.02-i*.017,0,0,Math.PI/2,0).scale.x=.6;}

// trail: color, width (m), lines, gap (m between lines), dots colour or 0, dash 0..1
const tr = (color, width, lines = 1, gap = 0, dots = 0, dash = 0) => ({ color, width, lines, gap, dots, dash });
const W = (id, name, note, pose, spin, rate, looks) => ({ id, name, note, pose, spin, rate, looks: looks.map(([n, t, trail]) => ({ name: n, trailName: t, trail })) });
export const WEAPONS = [
  W('bow', 'Bow', 'Your first weapon', 'bow', 'none', 0, [['Recurve bow', 'magic trail', null]]),
  W('spear', 'Spear', 'Long, 1.8 to 2.2 m', 'overarm', 'none', 0, [['Ash wood', 'thin dust', tr('#d9c39a', 0.05, 1, 0, '#cbb48a')], ['Bronze', 'warm glint', tr('#ffbe73', 0.08, 1, 0, '#ffe0b0')], ['Black iron', 'grey streak', tr('#9aa3b0', 0.12)]]),
  W('axe', 'Axe', 'Big, end over end', 'overarm', 'tumble', 2.2, [['Stone', 'grit', tr('#b5ab98', 0.07, 1, 0, '#a39a88')], ['Steel', 'silver arc', tr('#e8eef7', 0.18)], ['Double head', 'wide arc', tr('#f3f6ff', 0.32)]]),
  W('star', 'Throwing star', 'Small, fast spin', 'flick', 'flat', 6, [['4 points', 'white line', tr('#ffffff', 0.04)], ['6 points', 'blue line', tr('#7db4ff', 0.06)], ['8 points', 'red line', tr('#ff5a5a', 0.08)]]),
  W('boomerang', 'Boomerang', 'Medium, flat spin', 'side', 'flat', 3, [['Plain wood', 'soft air curl', tr('#fff6e0', 0.06, 2, 0.14)], ['Painted', 'orange ribbon', tr('#ff9a3d', 0.2)], ['Bone', 'pale ribbon', tr('#f2ead2', 0.26)]]),
  W('ring', 'Ring blade', 'Medium, open circle', 'side', 'flat', 4, [['Steel', 'thin halo', tr('#dfe8f5', 0.035, 2, 0.3)], ['Brass', 'gold halo', tr('#ffd36b', 0.07, 2, 0.36)], ['Saw edge', 'broken halo', tr('#cfd4de', 0.07, 2, 0.4, 0, 0.5)]]),
  W('trident', 'Trident', 'Long, 3 points', 'overarm', 'none', 0, [['Iron', '3 thin lines', tr('#c9ced8', 0.035, 3, 0.13)], ['Sea bronze', 'fine mist', tr('#9fe6d8', 0.09, 1, 0, '#c9fff4')], ['Silver', '3 bright lines', tr('#ffffff', 0.06, 3, 0.17)]]),
  W('hammer', 'Hammer', 'Biggest, tumbles', 'overarm', 'tumble', 1.6, [['Wood mallet', 'dust puffs', tr('#d8c7a4', 0.09, 1, 0, '#e6d8b8')], ['Iron', 'few sparks', tr('#aeb6c4', 0.13, 1, 0, '#ffb55a')], ['War hammer', 'heavy streak', tr('#8e95a8', 0.4)]]),
  W('dagger', 'Dagger', 'Smallest', 'flick', 'none', 0, [['Hunter knife', 'thin line', tr('#ffffff', 0.035)], ['Curved', 'bent line', tr('#ffd9a0', 0.06)], ['Glass black', 'dark smoke', tr('#3a3350', 0.16, 1, 0, '#2a2440')]]),
  W('bolt', 'Crossbow bolt', 'Short, from a crossbow', 'crossbow', 'none', 0, [['Wood', 'air streak', tr('#ffffff', 0.05)], ['Steel', 'sharp white streak', tr('#ffffff', 0.11)], ['Red feather', 'red ribbon', tr('#ff4d4d', 0.18)]]),
];
let mat = null;
export const weaponMaterial = (ctx) => (mat ||= craftMaterial(ctx, { key: 'std' }));
function merge(g) { // group of plain meshes -> one geometry with the craft attributes
  g.updateMatrixWorld(true); const P = [], N = [], C = [], A = [];
  g.traverse((o) => {
    if (!o.isMesh) return; const m = o.material, q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); if (m.flatShading) q.computeVertexNormals();
    const p = q.attributes.position, n = q.attributes.normal, flip = o.matrixWorld.determinant() < 0;
    for (let i = 0; i < p.count; i++) { const k = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i; P.push(p.getX(k), p.getY(k), p.getZ(k)); N.push(n.getX(k), n.getY(k), n.getZ(k)); C.push(m.color.r, m.color.g, m.color.b); A.push(m.roughness, Math.min(m.metalness, 0.82), 0, 0); }
  });
  const out = new T.BufferGeometry(), f = (k, a, n) => out.setAttribute(k, new T.Float32BufferAttribute(a, n)); f('position', P, 3); f('normal', N, 3); f('color', C, 3); f('aMat', A, 4); return out;
}
const geos = new Map();
export function weaponGeometry(id, k) { const key = id + k; if (!geos.has(key)) { const g = G(); F[id](g, k); geos.set(key, merge(g)); } return geos.get(key); }
export function makeWeapon(id, k, ctx) { const m = new T.Mesh(weaponGeometry(id, k), weaponMaterial(ctx)); m.castShadow = true; m.name = 'weapon'; return m; }
let xbowGeo = null;
const rod = (g, m, a, b, r, n = 6) => { const u = new T.Vector3(...a), d = new T.Vector3(...b).sub(u), o = add(g, cyl(r, r, d.length(), n), m); o.position.copy(u).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o; };
const tube = (g, m, pts, r, seg = 24, rad = 8) => add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))), seg, r, rad), m);
const side = (g, m, pts, w) => { const o = add(g, ex(sh(pts), w, w * 0.22), m); o.geometry.applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)); return o; }; // outline in (y, z), thickness across x
function crossbowModel(g) {
  // stock: flat top at z = .025 where the bolt lies, butt drops behind the grip
  side(g, M.dark(), [[0.35, 0.025], [-0.12, 0.025], [-0.27, 0.005], [-0.285, -0.1], [-0.235, -0.105], [-0.13, -0.04], [0.1, -0.028], [0.35, -0.022]], 0.052);
  side(g, M.wood(), [[0.045, -0.02], [-0.012, -0.02], [-0.062, -0.13], [-0.012, -0.14]], 0.036); // pistol grip
  side(g, M.leather(), [[-0.268, 0.008], [-0.292, 0.006], [-0.305, -0.102], [-0.28, -0.103]], 0.058); // butt pad
  tube(g, M.iron(), [[0, 0.035, -0.028], [0, 0.062, -0.075], [0, 0.03, -0.092], [0, -0.014, -0.075]], 0.0055, 14, 5); // trigger guard
  rod(g, M.brass(), [0, 0.022, -0.025], [0, 0.012, -0.072], 0.006); // trigger
  for (const x of [-0.015, 0.015]) add(g, new T.BoxGeometry(0.008, 0.38, 0.006), M.brass(), x, 0.14, 0.028); // bolt groove rails
  add(g, cyl(0.014, 0.014, 0.05, 10), M.brass(), 0, 0.066, 0.022, 0, 0, Math.PI / 2); // nut holding the string
  add(g, new T.BoxGeometry(0.075, 0.05, 0.062), M.iron(), 0, 0.338, 0.002); // prod socket
  for (const s of [-1, 1]) {
    tube(g, M.iron(), [[0, 0.355, 0.012], [s * 0.1, 0.342, 0.016], [s * 0.19, 0.305, 0.022], [s * 0.255, 0.243, 0.03]], 0.014, 14, 7);
    add(g, new T.SphereGeometry(0.019, 8, 6), M.brass(), s * 0.256, 0.242, 0.03);
    rod(g, M.cord(), [s * 0.256, 0.242, 0.034], [0, 0.066, 0.036], 0.0038, 5); // drawn string
  }
  tube(g, M.iron(), [[-0.038, 0.355, 0], [-0.044, 0.415, 0], [0, 0.44, 0], [0.044, 0.415, 0], [0.038, 0.355, 0]], 0.0075, 16, 6); // stirrup
  wrap(g, M.leather(), 0.03, 0.12, 0.22, 5);
}
export function makeCrossbow(ctx) { // stock along +Y (bolt flies +Y), string side up +Z, grip at the origin
  if (!xbowGeo) { const g = G(); crossbowModel(g); xbowGeo = merge(g); }
  const m = new T.Mesh(xbowGeo, weaponMaterial(ctx)); m.castShadow = true; m.name = 'crossbow'; return m;
}

/* ------------------------------------------------------------------ pictures for the picker */
function bowModel(g) { // only for the picture: the game keeps the archer's own bow
  for (const s of [-1, 1]) {
    tube(g, mt('#a4501f', 0, 0.4), [[0, s * 0.05, 0], [-0.07, s * 0.22, 0], [-0.15, s * 0.42, 0], [-0.15, s * 0.55, 0], [-0.09, s * 0.66, 0]], 0.022, 26, 8);
    tube(g, M.brass(), [[-0.15, s * 0.53, 0], [-0.13, s * 0.6, 0], [-0.08, s * 0.67, 0]], 0.026, 8, 8);
    add(g, new T.SphereGeometry(0.03, 10, 8), M.brass(), -0.085, s * 0.665, 0);
  }
  add(g, cyl(0.032, 0.032, 0.13, 10), M.leather());
  for (const y of [-0.07, 0.07]) add(g, cyl(0.036, 0.036, 0.02, 10), M.brass(), 0, y);
  rod(g, M.cord(), [-0.1, -0.645, 0], [-0.1, 0.645, 0], 0.007);
}
// Own small studio shader: the same vertex colours and aMat, lit for a 160 px picture on a dark card.
const studio = () => new T.ShaderMaterial({ side: T.DoubleSide,
  vertexShader: `attribute vec3 color; attribute vec4 aMat; varying vec3 vC, vN; varying vec2 vM;
void main(){ vC = color; vM = aMat.xy; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `varying vec3 vC, vN; varying vec2 vM;
void main(){ vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), v = vec3(0.0, 0.0, 1.0), L = normalize(vec3(-0.35, 0.6, 0.72)), R = reflect(-v, n);
  float rough = vM.x, met = vM.y, nl = max(dot(n, L), 0.0), nh = max(dot(n, normalize(L + v)), 0.0);
  vec3 amb = mix(vec3(0.20, 0.17, 0.17), vec3(0.55, 0.62, 0.78), n.y * 0.5 + 0.5);
  vec3 col = vC * (1.0 - 0.8 * met) * (amb + vec3(1.55, 1.42, 1.22) * nl);
  vec3 env = mix(vec3(0.16, 0.14, 0.18), vec3(0.85, 0.93, 1.1), smoothstep(-0.5, 0.75, R.y)) + vec3(1.1) * smoothstep(0.62, 0.95, dot(R, normalize(vec3(-0.6, 0.35, 0.7)))) + vec3(0.5, 0.42, 0.3) * smoothstep(0.55, 1.0, R.x);
  col += env * mix(vec3(0.035), vC, met) * (1.0 - 0.45 * rough);
  col += mix(vec3(0.3), vC + 0.15, met) * pow(nh, mix(120.0, 8.0, rough)) * (1.0 - rough) * 1.6;
  col += vec3(0.55, 0.68, 1.0) * pow(1.0 - abs(n.z), 3.0) * 0.28;
  col = col * (2.51 * col + 0.03) / (col * (2.43 * col + 0.59) + 0.14);
  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0); }` });
let pics = null;
export function thumbs(ctx) { // { 'bow0': url, 'spear0': url, ... } transparent 160 px pictures, drawn once
  if (!ctx?.renderer || typeof document === 'undefined') return Promise.resolve({});
  return (pics ||= drawThumbs(ctx.renderer).catch((e) => { pics = null; console.warn('weapon pictures', e); return {}; }));
}
async function drawThumbs(r) {
  const N = 320, out = {}, rt = new T.WebGLRenderTarget(N, N, { samples: 4 }), mat = studio(), scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  const big = document.createElement('canvas'), small = document.createElement('canvas'); big.width = big.height = N; small.width = small.height = 160;
  const bg = big.getContext('2d'), sg = small.getContext('2d'), px = new Uint8Array(N * N * 4), img = bg.createImageData(N, N), old = new T.Color();
  const list = WEAPONS.flatMap((w) => w.looks.map((_, k) => [w.id, k]));
  let n = 0;
  for (const [id, k] of list) {
    let geo; if (id === 'bow') { const g = G(); bowModel(g); geo = merge(g); } else geo = weaponGeometry(id, k);
    const mesh = new T.Mesh(geo, mat), turn = new T.Group(), flat = id === 'star' || id === 'ring' || id === 'boomerang';
    mesh.rotation.set(flat ? -0.35 : 0, flat ? 0.4 : 0.5, 0); turn.rotation.z = flat ? -0.12 : -Math.PI / 4; turn.add(mesh); scene.add(turn);
    const box = new T.Box3().setFromObject(turn, true); if (id === 'spear' || id === 'trident') box.min.lerp(box.max, 0.46);
    const c = box.getCenter(new T.Vector3()), z = box.getSize(new T.Vector3()), h = Math.max(z.x, z.y) / 2 * 1.06;
    cam.left = cam.bottom = -h; cam.right = cam.top = h; cam.position.set(c.x, c.y, 8); cam.updateProjectionMatrix();
    // draw, then put the renderer back before yielding
    const target = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), alpha = r.getClearAlpha(), auto = r.autoClear;
    r.getClearColor(old);
    try { r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.autoClear = true; r.clear(); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, px); }
    finally { r.setRenderTarget(target, face, mip); r.setClearColor(old, alpha); r.autoClear = auto; }
    scene.remove(turn); if (id === 'bow') geo.dispose();
    const d = img.data; // flip upright, undo the premultiplied edge
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, j = ((N - 1 - y) * N + x) * 4, a = px[j + 3], f = a ? 255 / a : 0; d[i] = px[j] * f; d[i + 1] = px[j + 1] * f; d[i + 2] = px[j + 2] * f; d[i + 3] = a; }
    bg.putImageData(img, 0, 0); sg.clearRect(0, 0, 160, 160); sg.drawImage(big, 0, 0, 160, 160); out[id + k] = small.toDataURL('image/webp', 0.9);
    if (++n % 2 === 0) await new Promise((res) => setTimeout(res, 16));
  }
  rt.dispose(); mat.dispose(); return out;
}
