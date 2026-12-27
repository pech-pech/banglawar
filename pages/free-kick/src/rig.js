// rig.js — code-made footballer: one SkinnedMesh, smooth weights, pose API + two-bone IK.  (owner: maker `rig`)
import * as THREE from 'three';
import { attribute, texture, uv, uniform, float, vec2, vec3, mix, smoothstep, step, length, normalView, positionViewDirection } from 'three/tsl';

// ---------------------------------------------------------------- POSE API (stable)
export const POSE_DOC = `
pose = { hipsPos:[x,y,z] | null, rootYaw: radians, joints: { <name>: { flex, abduct, twist } } }   // joint values in DEGREES
helpers: flex(pose,joint,deg)  abduct(pose,joint,deg)  twist(pose,joint,deg)  (SET the value, return pose); newPose(); clearPose(pose)
FRAME: model faces -z, its RIGHT side is +x, y up. Zero pose = standing upright, arms hanging by the sides, palms in, feet flat.
hipsPos: pelvis position in the player's group, in RIG METRES (a 1.83 m player; taller/shorter players are scaled for you).
  Standing = [0, 0.97, 0] (REST_HIPS_Y). null = rest. -z is forward at rootYaw 0.
rootYaw: radians, turns the whole body about the pelvis, three.js rotation.y sense (+ = turns to its LEFT).
  Facing direction = (-sin yaw, 0, -cos yaw).
JOINTS (L/R are the player's own left/right). flex + = anatomical flexion. abduct + = away from the midline. twist + = external/outward rotation.
  hipL/R      flex: thigh forward/up (kick swing), - = back swing. abduct: leg out to the side. twist: knee/toe turns out. range flex -35..120
  kneeL/R     flex: heel toward buttock, 0 straight .. 140.  (never negative)
  ankleL/R    flex: + toes UP (dorsiflex), - toes pointed (plantarflex, instep strike = -40). abduct: sole tilts out. twist: toe out.
  toeL/R      flex: + toes curl DOWN, - toes bend up (push-off = -35).
  shoulderL/R flex: arm forward/up (0..180), - = behind. abduct: arm out to side and up (0..170). twist: + turns arm outward.
              order: flex is applied first, then abduct, so {abduct:80,flex:20} = arm out, a bit forward. Forward raise: use flex alone.
  elbowL/R    flex: 0 straight .. 150. twist unused.
  wristL/R    flex: toward the palm. abduct: toward the thumb side. twist: + supinate (palm turns forward).
  clavL/R     (optional) abduct: shrug up. flex: shoulder forward. Automatic shrug is already added for raised arms.
  hips        (pelvis, on top of rootYaw) flex: + lean/tip forward. abduct: + tilt to its right. twist: + turn to face right.
  spine       whole trunk (split over two vertebrae). flex: + bend forward. abduct: + side-bend to its RIGHT. twist: + turn chest to its RIGHT.
  chest       (optional, additive on the upper trunk, same signs as spine)
  neck        neck+head together. flex: + chin down. abduct: + tilt right. twist: + look right.
  head        (optional, additive, same signs as neck)
IK (call AFTER setPose, world space): player.solveLegIK('L'|'R', ankleTarget, kneeHintDir?)  — ankle goes to target, knee points along
  kneeHintDir (default: pelvis forward); the foot keeps the world orientation the pose gave it. Ankle height when foot flat = player.ankleHeight.
  player.solveArmIK('L'|'R', wristTarget, elbowHintDir?) — default elbow points back, down and out.
  player.lookAt(worldPoint, weight 0..1) turns neck+head, eyes lead. targets: THREE.Vector3 or [x,y,z].
player.dims (world metres, scaled): { height, hipHeight, thigh, shin, ankle, upperArm, foreArm, hand, foot }.
`;
export const REST_HIPS_Y = 0.97;
export const JOINTS = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR',
  'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'toeL', 'toeR'];
function joint(pose, name) {
  const j = pose.joints || (pose.joints = {});
  return j[name] || (j[name] = { flex: 0, abduct: 0, twist: 0 });
}
export function flex(pose, name, deg) { joint(pose, name).flex = deg; return pose; }
export function abduct(pose, name, deg) { joint(pose, name).abduct = deg; return pose; }
export function twist(pose, name, deg) { joint(pose, name).twist = deg; return pose; }
export function newPose() {
  const p = { hipsPos: [0, REST_HIPS_Y, 0], rootYaw: 0, joints: {} };
  for (const n of JOINTS) joint(p, n);
  return p;
}
export function clearPose(p) {
  p.rootYaw = 0; if (p.hipsPos) { p.hipsPos[0] = 0; p.hipsPos[1] = REST_HIPS_Y; p.hipsPos[2] = 0; }
  for (const n in p.joints) { const j = p.joints[n]; j.flex = j.abduct = j.twist = 0; }
  return p;
}

// ---------------------------------------------------------------- SKELETON
const D2R = Math.PI / 180;
const ARM_BIND = 40 * D2R;              // bind pose is an A-pose (better shoulder skinning)
const REF_H = 1.83;
const LEN = { thigh: 0.435, shin: 0.415, ankle: 0.085, upperArm: 0.295, foreArm: 0.262, hand: 0.19, foot: 0.26 };
const AXIS_X = new THREE.Vector3(1, 0, 0), AXIS_Y = new THREE.Vector3(0, 1, 0), AXIS_Z = new THREE.Vector3(0, 0, 1);
const sideSign = (s) => (s === 'R' ? 1 : -1);
// neutral(arm hanging) -> bind(A-pose) rotation per side
const A_BIND = { L: new THREE.Quaternion().setFromAxisAngle(AXIS_Z, -ARM_BIND), R: new THREE.Quaternion().setFromAxisAngle(AXIS_Z, ARM_BIND) };
const A_UNBIND = { L: A_BIND.L.clone().invert(), R: A_BIND.R.clone().invert() };
const armPoint = (s, along, fwd = 0, out = 0) =>   // point in bind space, `along` metres down the arm from the shoulder joint
  new THREE.Vector3(out * sideSign(s), -along, -fwd).applyQuaternion(A_BIND[s]).add(new THREE.Vector3(0.172 * sideSign(s), 1.452, 0.012));

function bindJoints() {   // [name, parent, world bind position]
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const list = [['hips', null, V(0, REST_HIPS_Y, 0.005)], ['spine', 'hips', V(0, 1.08, 0.012)], ['chest', 'spine', V(0, 1.25, 0.018)],
    ['neck', 'chest', V(0, 1.515, 0.02)], ['head', 'neck', V(0, 1.625, 0.006)]];
  for (const s of ['L', 'R']) {
    const x = sideSign(s);
    list.push(['shoulder' + s, 'chest', V(0.035 * x, 1.45, 0.01)], ['upperArm' + s, 'shoulder' + s, armPoint(s, 0)],
      ['foreArm' + s, 'upperArm' + s, armPoint(s, LEN.upperArm)], ['hand' + s, 'foreArm' + s, armPoint(s, LEN.upperArm + LEN.foreArm)],
      ['thigh' + s, 'hips', V(0.095 * x, 0.935, 0.005)], ['shin' + s, 'thigh' + s, V(0.095 * x, 0.935 - LEN.thigh, 0.005)],
      ['foot' + s, 'shin' + s, V(0.095 * x, LEN.ankle, 0.005)], ['toe' + s, 'foot' + s, V(0.095 * x, 0.026, -0.125)],
      // half-rotation helper bones (volume-preserving joints)
      ['hipHalf' + s, 'hips', V(0.095 * x, 0.935, 0.005)], ['kneeHalf' + s, 'thigh' + s, V(0.095 * x, 0.935 - LEN.thigh, 0.005)],
      ['shHalf' + s, 'shoulder' + s, armPoint(s, 0)], ['elHalf' + s, 'upperArm' + s, armPoint(s, LEN.upperArm)]);
  }
  return list;
}
function makeSkeleton() {
  const defs = bindJoints(), bones = {}, pos = {}, order = [], index = {};
  for (const [name, parent, p] of defs) {
    const b = new THREE.Bone(); b.name = name; bones[name] = b; pos[name] = p; index[name] = order.length; order.push(b);
    if (parent) { b.position.subVectors(p, pos[parent]); bones[parent].add(b); } else b.position.copy(p);
  }
  return { bones, pos, order, index };
}

// ---------------------------------------------------------------- POSING
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qd = new THREE.Quaternion();
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3();
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const IDENT = new THREE.Quaternion();
const ZERO = { flex: 0, abduct: 0, twist: 0 };
// out = Rx(x) Ry/Rz... composed in the given order (radians)
function euler3(out, a1, v1, a2, v2, a3, v3) {
  out.setFromAxisAngle(a1, v1); out.multiply(_qd.setFromAxisAngle(a2, v2)); out.multiply(_qd.setFromAxisAngle(a3, v3)); return out;
}
// trunk joint: flex forward = -X, side bend right = -Z, turn right = -Y
const trunk = (out, f, a, t) => euler3(out, AXIS_Y, -t * D2R, AXIS_X, -f * D2R, AXIS_Z, -a * D2R);

function applyPose(rig, pose) {
  const b = rig.bones, J = (pose && pose.joints) || {};
  const g = (n) => J[n] || ZERO;
  const hp = pose && pose.hipsPos;
  b.hips.position.set(hp ? hp[0] : 0, hp ? hp[1] : REST_HIPS_Y, hp ? hp[2] : 0.005);
  let j = g('hips');
  trunk(b.hips.quaternion, j.flex || 0, j.abduct || 0, j.twist || 0).premultiply(_qa.setFromAxisAngle(AXIS_Y, (pose && pose.rootYaw) || 0));
  j = g('spine'); const c = g('chest');
  trunk(b.spine.quaternion, (j.flex || 0) * 0.52, (j.abduct || 0) * 0.52, (j.twist || 0) * 0.42);
  trunk(b.chest.quaternion, (j.flex || 0) * 0.48 + (c.flex || 0), (j.abduct || 0) * 0.48 + (c.abduct || 0), (j.twist || 0) * 0.58 + (c.twist || 0));
  j = g('neck'); const h = g('head');
  trunk(b.neck.quaternion, (j.flex || 0) * 0.5, (j.abduct || 0) * 0.5, (j.twist || 0) * 0.45);
  trunk(b.head.quaternion, (j.flex || 0) * 0.5 + (h.flex || 0), (j.abduct || 0) * 0.5 + (h.abduct || 0), (j.twist || 0) * 0.55 + (h.twist || 0));
  for (let i = 0; i < 2; i++) {
    const s = i ? 'R' : 'L', x = i ? 1 : -1;
    // arm
    const sh = g('shoulder' + s), cl = g('clav' + s);
    const f = sh.flex || 0, a = sh.abduct || 0, t = sh.twist || 0;
    const raise = Math.max(Math.abs(a), Math.max(0, f));
    const shrug = Math.min(34, Math.max(0, raise - 50) * 0.28) + (cl.abduct || 0);
    euler3(b['shoulder' + s].quaternion, AXIS_Z, x * shrug * D2R, AXIS_Y, x * (cl.flex || 0) * D2R, AXIS_X, 0);
    // upper = clav^-1 * [abduct(Z) flex(X) twist(Y)] * unbind
    const up = b['upperArm' + s].quaternion;
    euler3(up, AXIS_Z, x * a * D2R, AXIS_X, f * D2R, AXIS_Y, -x * t * D2R);
    up.premultiply(_qa.copy(b['shoulder' + s].quaternion).invert()).multiply(A_UNBIND[s]);
    const el = g('elbow' + s), wr = g('wrist' + s);
    const fa = b['foreArm' + s].quaternion;                       // bind^ * [flex(X) * half forearm roll] * unbind
    euler3(fa, AXIS_X, (el.flex || 0) * D2R, AXIS_Y, -x * (wr.twist || 0) * 0.55 * D2R, AXIS_X, 0);
    fa.premultiply(A_BIND[s]).multiply(A_UNBIND[s]);
    const ha = b['hand' + s].quaternion;                          // flex toward palm (medial), abduct toward thumb (front)
    euler3(ha, AXIS_Y, -x * (wr.twist || 0) * 0.45 * D2R, AXIS_Z, -x * (wr.flex || 0) * D2R, AXIS_X, (wr.abduct || 0) * D2R);
    ha.premultiply(A_BIND[s]).multiply(A_UNBIND[s]);
    // leg
    const hi = g('hip' + s);
    euler3(b['thigh' + s].quaternion, AXIS_X, (hi.flex || 0) * D2R, AXIS_Z, x * (hi.abduct || 0) * D2R, AXIS_Y, -x * (hi.twist || 0) * D2R);
    const kn = g('knee' + s);
    euler3(b['shin' + s].quaternion, AXIS_X, -(kn.flex || 0) * D2R, AXIS_Z, x * (kn.abduct || 0) * D2R, AXIS_Y, -x * (kn.twist || 0) * D2R);
    const an = g('ankle' + s);
    euler3(b['foot' + s].quaternion, AXIS_Y, -x * (an.twist || 0) * D2R, AXIS_X, (an.flex || 0) * D2R, AXIS_Z, x * (an.abduct || 0) * D2R);
    b['toe' + s].quaternion.setFromAxisAngle(AXIS_X, -(g('toe' + s).flex || 0) * D2R);
  }
}

// helper bones take half of the joint rotation
function syncHelpers(b) {
  for (let i = 0; i < 2; i++) {
    const s = i ? 'R' : 'L';
    b['hipHalf' + s].quaternion.copy(IDENT).slerp(b['thigh' + s].quaternion, 0.5);
    b['kneeHalf' + s].quaternion.copy(IDENT).slerp(b['shin' + s].quaternion, 0.5);
    b['elHalf' + s].quaternion.copy(IDENT).slerp(b['foreArm' + s].quaternion, 0.5);
    // upper arm: rest of this local chain is unbind, so halve the motion away from the bind pose
    b['shHalf' + s].quaternion.copy(IDENT).slerp(b['upperArm' + s].quaternion, 0.5);
  }
}

const toVec = (out, p) => (Array.isArray(p) ? out.set(p[0], p[1], p[2]) : out.copy(p));
function basisQuat(out, dir0, hinge0, dir1, hinge1) {   // rotation mapping (dir0,hinge0) -> (dir1,hinge1)
  _v5.crossVectors(dir0, hinge0); _m1.makeBasis(dir0, hinge0, _v5);
  _v6.crossVectors(dir1, hinge1); _m2.makeBasis(dir1, hinge1, _v6);
  return out.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
}
// two-bone IK. up/low bones, end = tip bone. bind dirs/hinge in bind space. hinge = dir x pole (leg) or pole x dir (arm)
function solveTwoBone(rig, up, low, end, target, pole, l1, l2, bindDir, bindHinge, arm) {
  up.parent.updateWorldMatrix(true, false); up.updateWorldMatrix(false, false);
  const root = _v1.setFromMatrixPosition(up.matrixWorld);
  const scale = rig.scale.getWorldScale(_v3).y; l1 *= scale; l2 *= scale;
  const dir = _v2.subVectors(target, root);
  let d = dir.length(); if (d < 1e-5) return;
  dir.divideScalar(d);
  d = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-3, d));
  const hinge = arm ? _v3.crossVectors(pole, dir) : _v3.crossVectors(dir, pole);
  if (hinge.lengthSq() < 1e-8) hinge.copy(AXIS_X);
  hinge.normalize();
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), ang = Math.acos(cosA);
  // upper segment: rotate dir toward the pole
  const side = _v4.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
  const u = new_u.copy(dir).multiplyScalar(cosA).addScaledVector(side, Math.sin(ang));
  const low_ = new_l.copy(dir).multiplyScalar(d).addScaledVector(u, -l1).normalize();
  up.parent.getWorldQuaternion(_qa).invert();
  basisQuat(_qb, bindDir, bindHinge, u, hinge);
  up.quaternion.copy(_qa).multiply(_qb);
  _qc.copy(_qb).invert();
  basisQuat(_qb, bindDir, bindHinge, low_, hinge);
  low.quaternion.copy(_qc).multiply(_qb);
  up.updateWorldMatrix(false, true);
}
const new_u = new THREE.Vector3(), new_l = new THREE.Vector3();
const LEG_DIR = new THREE.Vector3(0, -1, 0), _target = new THREE.Vector3(), _pole = new THREE.Vector3(), _footQ = new THREE.Quaternion();
const ARM_DIR = { L: new THREE.Vector3(0, -1, 0).applyQuaternion(A_BIND.L), R: new THREE.Vector3(0, -1, 0).applyQuaternion(A_BIND.R) };
const ARM_HINGE = { L: AXIS_X.clone().applyQuaternion(A_BIND.L), R: AXIS_X.clone().applyQuaternion(A_BIND.R) };

// ---------------------------------------------------------------- MESH
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const gauss = (d, s) => Math.exp(-(d / s) * (d / s));
const angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const SKIN = ['#eec3a0', '#dca47a', '#c08257', '#9d6440', '#77492c', '#57341f'];
const HAIR = ['#141011', '#2a1a11', '#4a2d18', '#85572a', '#bd9653', '#6d2a18', '#3a3a40'];
const col = (hex) => new THREE.Color(hex);
const WHITE = col('#ffffff');
const P = (x, y, z) => new THREE.Vector3(x, y, z);
// atlas regions in 1024 px space: [x, y, w, h]
const AT = { shirt: [0, 0, 1024, 384], face: [0, 384, 512, 512], cloth: [512, 384, 512, 512], hair: [512, 896, 512, 128], white: [0, 960, 64, 64] };
const atUV = (r, u, v) => [(AT[r][0] + u * AT[r][2]) / 1024, 1 - (AT[r][1] + v * AT[r][3]) / 1024];
const WUV = atUV('white', 0.5, 0.5);
// eyes in atlas px: centres at x 256 -+ EYE.dx, iris drawn by the shader so it can turn (uniform `gaze`, px)
const EYE = { dx: 31, y: 384 + (1.84 - 1.7115) / 0.26 * 512, rx: 13.5, ry: 7.6 };

function makeLook(o) {
  const r = mulberry((o.seed * 2654435761) >>> 0 || 7);
  const keeper = o.role === 'keeper';
  const k = o.kit;
  const def = keeper ? ['#f2b84b', '#232838'] : o.role === 'wall' ? ['#b3283c', '#ece6da'] : ['#149e91', '#f2ead8'];
  const shirt = (k && (k.shirt || k[0])) || def[0], trim = (k && (k.trim || k[1])) || def[1];
  const shorts = (k && (k.shorts || k[2])) || (keeper ? '#232838' : '#16233c');
  const socks = (k && (k.socks || k[3])) || shirt;
  const si = Math.floor(r() * SKIN.length), hi = si >= 4 ? Math.floor(r() * 2) : Math.floor(r() * HAIR.length);
  const style = Math.floor(r() * 7);    // 0 buzz 1 crop 2 quiff 3 curls 4 afro 5 bun 6 shaved
  const beard = [0, 0, 0.35, 0.8, 1][Math.floor(r() * 5)];
  const boot = ['#e8f04a', '#f2ead8', '#ff5a3c', '#20242c', '#38d6ff'][Math.floor(r() * 5)];
  return { keeper, shirt, trim, shorts, socks, skin: SKIN[si], hair: HAIR[hi], style, beard, boot, number: o.number, build: 0.96 + r() * 0.09 + (keeper ? 0.02 : 0), phase: r() * 6.28, seed: o.seed };
}

function paintAtlas(L, size) {
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(1, 1);
  cv.width = cv.height = size;
  const c = cv.getContext('2d'); c.scale(size / 1024, size / 1024);
  const r = mulberry((L.seed ^ 0x5bd1e995) >>> 0);
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, 1024, 1024);
  const soft = (x, y, rx, ry, rgba, rot = 0) => {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba); g.addColorStop(1, rgba.replace(/[\d.]+\)$/, '0)'));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  };
  const fold = (x, y, len, w, a, str) => { soft(x, y, len, w, `rgba(0,0,0,${str})`, a); soft(x + Math.sin(-a) * w, y + Math.cos(a) * w, len * 0.8, w * 0.7, `rgba(255,255,255,${str * 0.8})`, a); };

  // shirt: x = angle (0 front, 512 back), y = 1.56 m .. 1.00 m
  c.save(); c.beginPath(); c.rect(0, 0, 1024, 384); c.clip();
  c.fillStyle = L.shirt; c.fillRect(0, 0, 1024, 384);
  const Y = (m) => (1.56 - m) / 0.56 * 384;
  c.fillStyle = L.trim;
  for (const x of [256, 768]) { c.fillRect(x - 17, Y(1.36), 34, 384); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 3, Y(1.36), 6, 384); c.fillStyle = L.trim; }
  c.fillRect(0, Y(1.56), 1024, Y(1.512) - Y(1.56));           // collar
  c.fillRect(0, Y(1.045), 1024, 7);                           // hem line
  c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 3; for (let x = 0; x < 1024; x += 32) { c.beginPath(); c.moveTo(x, Y(1.44)); c.lineTo(x, 384); c.stroke(); }
  // text is mirrored on canvas because u runs right-to-left for a viewer
  const text = (s, x, y, px, fill, edge) => {
    c.save(); c.translate(x, y); c.scale(-1, 1); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 ${px}px "Barlow Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif`;
    if (edge) { c.lineWidth = px * 0.09; c.strokeStyle = edge; c.strokeText(s, 0, 0); }
    c.fillStyle = fill; c.fillText(s, 0, 0); c.restore();
  };
  const num = String(L.number);
  text(num, 512, Y(1.27), 150, L.trim, 'rgba(0,0,0,.55)');
  text(L.keeper ? 'KEEPER' : 'LANTERN', 512, Y(1.405), 36, L.trim);
  text(num, 1024 - 62, Y(1.33), 42, L.trim); text(num, -62 + 0, Y(1.33), 42, L.trim);
  c.fillStyle = L.trim; c.beginPath(); const bx = 66, by = Y(1.38); c.moveTo(bx - 17, by - 16); c.lineTo(bx + 17, by - 16); c.lineTo(bx + 14, by + 8); c.lineTo(bx, by + 19); c.lineTo(bx - 14, by + 8); c.fill();
  soft(bx, by, 7, 9, 'rgba(0,0,0,.6)');
  for (let i = 0; i < 44; i++) fold(r() * 1024, Y(1.03 + r() * 0.17), 26 + r() * 40, 4 + r() * 5, (r() - 0.5) * 0.9, 0.16);
  for (const x of [200, 312, 712, 824]) for (let i = 0; i < 6; i++) fold(x + (r() - .5) * 60, Y(1.34 + r() * 0.1), 30 + r() * 26, 4 + r() * 4, (x < 256 || (x > 512 && x < 768) ? 1 : -1) * (0.6 + r() * 0.4), 0.17);
  soft(512, Y(1.27), 12, 150, 'rgba(0,0,0,.14)'); soft(0, Y(1.33), 10, 70, 'rgba(0,0,0,.18)'); soft(1024, Y(1.33), 10, 70, 'rgba(0,0,0,.18)');
  for (const x of [0, 1024]) for (const d of [-60, 60]) soft(x + d, Y(1.295), 70, 14, 'rgba(0,0,0,.13)');
  c.restore();

  // cloth: white with folds and knit ribs (multiplied by vertex colour)
  c.save(); c.beginPath(); c.rect(512, 384, 512, 512); c.clip();
  for (let i = 0; i < 90; i++) fold(512 + r() * 512, 384 + r() * 512, 20 + r() * 45, 4 + r() * 7, (r() - 0.5) * 1.6, 0.15);
  c.fillStyle = 'rgba(0,0,0,.06)'; for (let x = 512; x < 1024; x += 8) c.fillRect(x, 384, 3, 512);
  c.restore();

  // hair strands
  c.save(); c.beginPath(); c.rect(512, 896, 512, 128); c.clip(); c.fillStyle = '#b8b8b8'; c.fillRect(512, 896, 512, 128);
  for (let i = 0; i < 1100; i++) { const x = 512 + r() * 512, y = 896 + r() * 128; c.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.55)'; c.lineWidth = 1 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 7, y + 6 + r() * 14); c.stroke(); }
  c.restore();

  // face: x = angle (256 front), y = 1.84 m .. 1.58 m
  c.save(); c.beginPath(); c.rect(0, 384, 512, 512); c.clip();
  c.fillStyle = L.skin; c.fillRect(0, 384, 512, 512);
  const FY = (m) => 384 + (1.84 - m) / 0.26 * 512, FX = (t) => 256 + t / (Math.PI * 2) * 512;
  for (let i = 0; i < 500; i++) soft(r() * 512, 384 + r() * 512, 3 + r() * 6, 5 + r() * 9, r() < 0.5 ? 'rgba(120,45,30,.045)' : 'rgba(255,225,195,.05)');
  const hairDark = L.hair;
  soft(FX(0), FY(1.752), 60, 46, 'rgba(255,226,200,.10)');                           // forehead light
  for (const s of [-1, 1]) {
    const ex = 256 + s * EYE.dx, ey = EYE.y;
    soft(ex, ey - 2, 27, 21, 'rgba(90,35,25,.17)');
    soft(FX(s * 0.66), FY(1.677), 34, 36, 'rgba(200,70,55,.15)');                    // cheek warmth
    c.fillStyle = '#ddd3ca'; c.beginPath(); c.ellipse(ex, ey, EYE.rx, EYE.ry, 0, 0, 7); c.fill();
    soft(ex, ey - 6, 15, 6, 'rgba(70,30,20,.35)');                                   // lid shadow on the white
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(45,22,14,.9)'; c.lineWidth = 3; c.beginPath(); c.ellipse(ex, ey, EYE.rx, EYE.ry, 0, Math.PI, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(90,40,28,.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse(ex, ey, EYE.rx - 1, EYE.ry, 0, 0.15, Math.PI - 0.15); c.stroke();
    c.strokeStyle = 'rgba(80,35,22,.3)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(ex, ey - 4, EYE.rx + 2, EYE.ry + 2, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    c.strokeStyle = hairDark; c.globalAlpha = 0.82; c.lineWidth = 6.5;
    c.beginPath(); c.moveTo(FX(s * 0.17), FY(1.7268)); c.quadraticCurveTo(FX(s * 0.38), FY(1.7345), FX(s * 0.6), FY(1.7272)); c.stroke(); c.globalAlpha = 1;
    soft(FX(s * 0.1), FY(1.695), 5, 30, 'rgba(110,45,28,.17)');                      // nose side
    soft(FX(s * 0.12), FY(1.6678), 3.5, 2.8, 'rgba(70,25,15,.4)');                   // nostril
    soft(FX(s * 1.62), FY(1.71), 14, 40, 'rgba(120,40,30,.28)');
  }
  soft(FX(0), FY(1.685), 6, 20, 'rgba(255,225,200,.14)');
  soft(FX(0), FY(1.664), 15, 5, 'rgba(90,35,22,.20)');
  const lx = 28, ly = FY(1.6515);
  c.fillStyle = 'rgba(160,68,62,.6)'; c.beginPath(); c.moveTo(256 - lx, ly - 2); c.quadraticCurveTo(245, ly - 9, 256, ly - 6); c.quadraticCurveTo(267, ly - 9, 256 + lx, ly - 2); c.quadraticCurveTo(256, ly + 19, 256 - lx, ly - 2); c.fill();
  c.strokeStyle = 'rgba(75,26,20,.7)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(256 - lx, ly - 2); c.quadraticCurveTo(256, ly + 5, 256 + lx, ly - 2); c.stroke();
  soft(256, FY(1.636), 24, 8, 'rgba(80,30,18,.18)');
  if (L.beard > 0) {
    for (const t of [-1, -0.6, -0.2, 0.2, 0.6, 1]) soft(FX(t * 1.05), FY(1.622 + 0.022 * t * t), 36, 34, `rgba(30,18,12,${0.16 * L.beard})`);
    c.fillStyle = hairDark;
    for (let i = 0; i < 3400; i++) {
      const t = (r() - 0.5) * 3.2, y = 1.592 + r() * 0.08;
      const edge = 1.648 + 0.03 * sm(0.4, 1.4, Math.abs(t));
      if (y > edge && !(Math.abs(t) < 0.4 && y > 1.656 && y < 1.668)) continue;
      if (Math.abs(t) < 0.3 && y > 1.642 && y < 1.662) continue;
      c.globalAlpha = (0.12 + 0.3 * L.beard) * (1 - sm(1.0, 1.6, Math.abs(t))); c.fillRect(FX(t), FY(y), 1.2, 2 + L.beard * 4);
    }
    c.globalAlpha = 1;
  }
  if (L.style === 0 || L.style === 6) { c.fillStyle = hairDark; c.globalAlpha = L.style === 6 ? 0.12 : 0.4; for (let i = 0; i < 5000; i++) { const t = (r() - 0.5) * 6.28, y = 1.655 + r() * 0.18; if (y > hairline(t) + r() * 0.006) c.fillRect(FX(t), FY(y), 1.4, 2.5); } c.globalAlpha = 1; }
  c.restore();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function hairline(t) {
  const a = Math.abs(angd(t, 0));
  if (a < 0.75) return 1.775 - 0.006 * gauss(a, 0.25);
  if (a < 1.25) return lerp(1.775, 1.70, sm(0.75, 1.25, a));      // temple / sideburn
  if (a < 1.95) return lerp(1.70, 1.742, sm(1.25, 1.45, a));      // over the ear
  return lerp(1.742, 1.648, sm(1.95, 2.5, a));
}

// head profile: y, half width, front depth, back depth
const HEAD = [[1.596, .016, .050, .012], [1.602, .030, .076, .026], [1.612, .047, .087, .042], [1.624, .056, .089, .053], [1.636, .061, .088, .064],
  [1.652, .065, .089, .076], [1.668, .068, .088, .086], [1.688, .071, .086, .094], [1.712, .074, .087, .101], [1.732, .077, .092, .104],
  [1.755, .077, .090, .105], [1.782, .071, .080, .098], [1.802, .058, .064, .081], [1.816, .042, .046, .060], [1.826, .025, .028, .036], [1.832, .002, .002, .002]];
const HEAD_Z = 0.008;
const HEAD_WIDE = (y) => 1.08 + 0.08 * gauss(y - 1.645, 0.04);   // fuller cheeks and jaw
function headPoint(t, y, out) {
  let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1][0] < y) i++;
  const a = HEAD[i], b = HEAD[i + 1], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
  const rx = lerp(a[1], b[1], k) * HEAD_WIDE(y), rf = lerp(a[2], b[2], k), rb = lerp(a[3], b[3], k);
  const s = Math.sin(t), c = Math.cos(t);
  let x = Math.sign(s) * Math.pow(Math.abs(s), 0.88) * rx, z = -Math.sign(c) * Math.pow(Math.abs(c), 0.88) * (c > 0 ? rf : rb);
  let d = 0; const at = Math.abs(angd(t, 0));
  d += 0.0036 * gauss(at - 0.36, 0.36) * gauss(y - 1.731, 0.012);                  // brow
  d -= 0.0058 * gauss(at - 0.38, 0.24) * gauss(y - 1.711, 0.012);                  // eye socket
  d += 0.0038 * gauss(at - 0.68, 0.38) * gauss(y - 1.684, 0.019);                   // cheekbone
  d -= 0.0008 * gauss(at - 0.75, 0.3) * gauss(y - 1.645, 0.014);
  d += 0.0050 * gauss(at, 0.4) * gauss(y - 1.617, 0.011);                          // chin
  d += 0.0035 * gauss(at - 1.35, 0.3) * gauss(y - 1.628, 0.014);                   // jaw angle
  d += 0.0032 * gauss(at, 0.26) * (gauss(y - 1.6565, 0.004) + gauss(y - 1.646, 0.0045)) - 0.003 * gauss(at, 0.3) * gauss(y - 1.6515, 0.0025);
  const np = y < 1.681 ? sm(1.657, 1.681, y) : 1 - 0.85 * sm(1.681, 1.724, y);
  d += 0.0155 * np * gauss(t, 0.14 + 0.07 * gauss(y - 1.678, 0.008));               // nose
  return out.set(x + s * d, y, HEAD_Z + z - c * d);
}

function buildBody(rig, o) {
  const L = makeLook(o), q = o.quality, hi = q === 'high', lo = q === 'low';
  const K = hi ? 0.9 : lo ? 0.42 : 0.6;
  const seg = (n) => Math.max(5, Math.round(n * K / 2) * 2);
  const index = rig.index, pos = [], uvs = [], cols = [], surf = [], si = [], sw = [], idx = [], seams = [];
  const C = { skin: col(L.skin), shirt: col(L.shirt), trim: col(L.trim), shorts: col(L.shorts), socks: col(L.socks), hair: col(L.hair), boot: col(L.boot),
    dark: col('#15171d'), sole: col('#d9dbe0'), lace: col('#f4f1e8'), glove: col('#eef2f0'), latex: col('#2b3038') };
  const texSkin = C.skin;
  const S = { skin: [0.56, 0.55], cloth: [0.86, 1], hair: [0.62, 0.8], boot: [0.34, 0.6], glove: [0.6, 0.5] };

  function vert(p, t, color, s, w) {
    pos.push(p.x, p.y, p.z); uvs.push(t[0], t[1]); cols.push(color.r, color.g, color.b); surf.push(s[0], s[1]);
    const e = []; for (const n in w) if (w[n] > 0.003) e.push([index[n], w[n]]);
    e.sort((a, b) => b[1] - a[1]); e.length = Math.min(4, e.length);
    let sum = 0; for (const x of e) sum += x[1];
    for (let i = 0; i < 4; i++) { si.push(e[i] ? e[i][0] : 0); sw.push(e[i] ? e[i][1] / sum : 0); }
    return pos.length / 3 - 1;
  }
  // grid[ring][j] = vertex id; winding is chosen so faces point away from ring centres
  function stitch(grid, centres, closed) {
    const tris = [];
    for (let i = 0; i + 1 < grid.length; i++) for (let j = 0; j + 1 < grid[i].length; j++) {
      const a = grid[i][j], b = grid[i + 1][j], c = grid[i][j + 1], d = grid[i + 1][j + 1];
      tris.push([a, c, b, i], [c, d, b, i]);
    }
    let score = 0;
    const v = (i, out) => out.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const A = P(), B = P(), D = P(), n = P(), m = P();
    for (const [a, b, c, i] of tris) {
      v(a, A); v(b, B); v(c, D); n.subVectors(B, A).cross(m.subVectors(D, A));
      m.copy(A).add(B).add(D).divideScalar(3).sub(centres[i]).addScaledVector(centres[i + 1], -0.5).addScaledVector(centres[i], 0.5);
      score += n.dot(m);
    }
    for (const [a, b, c] of tris) if (score >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    if (closed) for (const g of grid) seams.push(g[0], g[g.length - 1]);
  }
  // loft: rings [{...}], fn(ring, theta, out) -> point; attr(ring, theta, p) -> [uv, color, surf, weights]
  function loft(n, rings, point, attr, t0 = 0, thetaOf = null) {
    const grid = [], centres = [], p = P();
    for (let i = 0; i < rings.length; i++) {
      const g = [], ctr = P();
      for (let j = 0; j <= n; j++) {
        const th = thetaOf ? thetaOf(j / n) : t0 + j / n * Math.PI * 2;
        point(rings[i], th, p, i);
        if (j < n) ctr.add(p);
        const a = attr(rings[i], th, p, i, j / n);
        g.push(vert(p, a[0], a[1], a[2], a[3]));
      }
      grid.push(g); centres.push(ctr.divideScalar(n));
    }
    stitch(grid, centres, true);
  }
  // generic cross-section: ring = [y, rx, rFront, rBack, xc, zc]
  function section(rg, th, out, s, lobes, fold) {
    const sn = Math.sin(th), cs = Math.cos(th);
    let x = Math.sign(sn) * Math.pow(Math.abs(sn), 0.86) * rg[1], z = -Math.sign(cs) * Math.pow(Math.abs(cs), 0.86) * (cs > 0 ? rg[2] : rg[3]);
    let d = fold ? fold(rg[0], th) : 0;
    if (lobes) for (const l of lobes) d += l[1] * gauss(angd(th, l[0]), l[2]) * gauss(rg[0] - l[3], l[4]);
    return out.set(s * (rg[4] + x + sn * d), rg[0], rg[5] + z - cs * d);
  }
  const widen = (rings, k) => rings.map((r) => [r[0], r[1] * k, r[2] * k, r[3] * k, r[4] || 0, r[5] || 0, r[6]]);
  const build = L.build;

  // ---- torso: pelvis (shorts) and shirt
  const torsoW = (p, th) => {
    const y = p.y, ax = Math.abs(p.x), s = p.x < 0 ? 'L' : 'R';
    const wh = 1 - sm(1.00, 1.14, y), wc = sm(1.13, 1.30, y), w = { hips: wh, chest: wc, spine: Math.max(0, 1 - wh - wc) };
    const leg = sm(1.01, 0.89, y) * sm(0.015, 0.11, ax) * 0.8;
    if (leg > 0) { w.hips *= 1 - leg; w['hipHalf' + s] = leg; }
    const cl = sm(0.085, 0.19, ax) * sm(1.29, 1.43, y) * 0.85, sh = sm(0.13, 0.2, ax) * sm(1.27, 1.38, y) * (1 - sm(1.46, 1.5, y)) * 0.4;
    if (cl > 0) { w.chest *= 1 - cl - sh; w.spine *= 1 - cl - sh; w['shoulder' + s] = cl; w['shHalf' + s] = sh; }
    const nk = sm(1.495, 1.545, y) * 0.5; if (nk) { w.chest *= 1 - nk; w.neck = nk; }
    return w;
  };
  {
    const pel = widen([[0.868, .012, .012, .02], [0.882, .075, .062, .07], [0.912, .132, .086, .106], [0.95, .158, .093, .124], [0.995, .158, .093, .118], [1.035, .148, .09, .1], [1.062, .134, .085, .088]], build);
    const glute = [[2.65, .022, .55, .945, .045], [-2.65, .022, .55, .945, .045], [Math.PI, -.014, .2, .93, .06]];
    loft(seg(28), pel, (r, th, out) => section(r, th, out, 1, glute),
      (r, th, p) => [atUV('cloth', th / 6.2832, (1.07 - p.y) / 0.25), r[0] > 1.0 ? C.trim : C.shorts, S.cloth, torsoW(p, th)]);
    const chest = widen([[1.012, .166, .107, .126], [1.022, .170, .110, .129], [1.05, .158, .101, .112], [1.085, .146, .095, .097], [1.125, .139, .093, .09], [1.165, .141, .096, .092],
      [1.21, .150, .102, .099], [1.255, .161, .110, .107], [1.30, .175, .119, .113], [1.34, .186, .123, .116], [1.375, .189, .120, .117], [1.41, .193, .110, .113],
      [1.44, .198, .099, .109], [1.468, .183, .086, .100], [1.498, .146, .074, .094], [1.527, .104, .067, .084], [1.550, .076, .063, .073], [1.555, .057, .055, .060]], build);
    const lobes = [[0.55, .015, .42, 1.345, .045], [-0.55, .015, .42, 1.345, .045], [0, -.007, .14, 1.32, .09], [Math.PI, -.010, .17, 1.27, .15], [2.5, .011, .45, 1.375, .06], [-2.5, .011, .45, 1.375, .06], [1.9, .008, .5, 1.27, .08], [-1.9, .008, .5, 1.27, .08]];
    const fold = (y, th) => {
      const waist = gauss(y - 1.11, 0.07), arm = gauss(y - 1.35, 0.06) * gauss(Math.abs(angd(th, 0)) - 1.75, 0.45);
      return 0.0048 * waist * (Math.sin(th * 5 + y * 85 + L.phase) + 0.6 * Math.sin(th * 9 - y * 130)) + 0.004 * arm * Math.sin(y * 210 + th * 4) + (y < 1.03 ? 0.002 * Math.sin(th * 7 + L.phase) : 0);
    };
    const rings = !hi ? chest.filter((_, i) => i % 2 === 0 || i > 14) : chest;
    loft(seg(30), rings, (r, th, out) => { section(r, th, out, 1, lobes, fold); out.y -= 0.014 * Math.cos(th) * sm(1.45, 1.54, r[0]); return out; },
      (r, th, p) => [atUV('shirt', th / 6.2832, Math.max(0.003, Math.min(0.997, (1.56 - p.y) / 0.56))), WHITE, S.cloth, torsoW(p, th)]);
  }
  // ---- neck
  {
    const nk = widen([[1.49, .070, .058, .068, 0, .016], [1.525, .060, .053, .062, 0, .016], [1.56, .053, .050, .056, 0, .012], [1.60, .053, .052, .054, 0, .008], [1.64, .048, .048, .050, 0, .006]], build * 1.11);
    loft(seg(18), nk, (r, th, out) => section(r, th, out, 1, [[0.7, .005, .28, 1.545, .05], [-0.7, .005, .28, 1.545, .05], [0, .005, .15, 1.572, .012]]),
      (r, th, p) => { const a = sm(1.495, 1.545, p.y), b = sm(1.575, 1.625, p.y); return [WUV, texSkin, S.skin, { chest: 1 - a, neck: a * (1 - b), head: a * b }]; });
  }
  // ---- head
  const headW = { head: 1 };
  {
    const ys = [1.596, 1.599, 1.605, 1.612, 1.622, 1.632, 1.641, 1.646, 1.6515, 1.657, 1.664, 1.671, 1.678, 1.687, 1.698, 1.706, 1.712, 1.719, 1.726, 1.733, 1.744, 1.76, 1.776, 1.792, 1.806, 1.817, 1.826, 1.832];
    const rings = hi ? ys : ys.filter((_, i) => i === ys.length - 1 || (lo ? i % 3 === 0 || i === 13 : i % 2 === 0 || i === 11 || i === 13));
    const n = seg(42), thetaOf = (u) => { const t = u * 2 - 1; return Math.PI * (0.42 * t + 0.58 * t * t * t); };
    loft(n, rings, (y, th, out) => headPoint(th, y, out),
      (y, th) => [atUV('face', th / 6.2832 + 0.5, (1.84 - y) / 0.26), WHITE, S.skin, y < 1.612 && Math.abs(th) > 1.5 ? { head: 0.75, neck: 0.25 } : headW], 0, thetaOf);
    // ears
    for (const s of [-1, 1]) {
      const er = [[0, .026, .017], [.008, .033, .021], [.014, .030, .019], [.013, .018, .011], [.009, .002, .002]];
      loft(lo ? 6 : 10, er, (r, th, out) => out.set(s * (0.075 + r[0] + 0.006 * Math.cos(th) * (r[0] > 0.01 ? 1 : 0.4)), 1.706 + Math.cos(th) * r[1], 0.017 + Math.sin(th) * r[2] + Math.cos(th) * 0.006),
        (r) => [WUV, r[0] === .009 || r[0] === .013 ? col(L.skin).multiplyScalar(0.62) : texSkin, S.skin, headW]);
    }
    // hair
    if (L.style !== 6) {
      const st = L.style, T = [0.0035, 0.011, 0.012, 0.022, 0.042, 0.010][st];
      const tmp = P(), ctr = P(0, 1.71, 0.015);
      const ts = lo ? [0, .2, .55, 1] : st === 0 ? [0, .06, .3, .62, .86, 1] : [0, .05, .16, .32, .52, .72, .88, 1];
      loft(seg(36), ts, (t, th, out) => {
        const a = Math.abs(angd(th, 0));
        const low = hairline(th) - (st === 4 ? 0.0 : 0);
        const y = lerp(low, 1.832, t);
        headPoint(th, y, tmp); out.copy(tmp);
        const nrm = tmp.sub(ctr).normalize();
        let k = T * sm(0, st === 0 ? 0.06 : 0.22, t) + 0.0012;
        if (st === 2) k += 0.034 * gauss(a, 0.75) * gauss(t - 0.32, 0.3) + 0.012 * sm(0.4, 0.8, t);
        if (st === 3) k += (0.010 * Math.sin(th * 11 + t * 9) * Math.sin(t * 17 + th * 5 + L.phase) + 0.012 * sm(0.3, 0.8, t)) * sm(0.02, 0.2, t);
        if (st === 4) k += 0.004 * Math.sin(th * 13) * Math.sin(t * 19);
        if (st === 1) k += 0.010 * sm(0.5, 0.9, t) + 0.0025 * Math.sin(th * 9 + t * 11);
        if (st === 1 || st === 5) k *= 1 - 0.55 * sm(0.9, 1.4, a) * (1 - sm(0.3, 0.6, t));
        out.addScaledVector(nrm, k);
        return out;
      }, (t, th) => [atUV('hair', ((th / 6.2832) % 1 + 1) % 1 * 0.999, Math.min(0.99, t)), C.hair, S.hair, headW], -Math.PI);
      if (st === 5) {
        const b = [[-.045, .004], [-.035, .028], [-.012, .042], [.014, .040], [.034, .024], [.042, .003]];
        loft(seg(14), b, (r, th, out) => out.set(Math.sin(th) * r[1], 1.775 + Math.cos(th) * r[1] - r[0] * 0.3, 0.125 + r[0] * 0.8),
          (r, th) => [atUV('hair', th / 6.2832, (r[0] + .045) / .087), C.hair, S.hair, headW]);
      }
    }
  }

  // ---- legs: shorts, thigh, knee, sock in one loft
  for (const sd of ['L', 'R']) {
    const s = sideSign(sd);
    const legW = (p) => {
      const y = p.y, w = {};
      if (y > 0.80) { const a = sm(0.985, 0.925, y), b = sm(0.915, 0.80, y); w.hips = 1 - a; w['hipHalf' + sd] = a * (1 - b); w['thigh' + sd] = a * b; }
      else if (y > 0.30) {
        const d = (y - 0.50) / 0.09;
        if (d >= 0) { const k = sm(0, 1, d); w['thigh' + sd] = k; w['kneeHalf' + sd] = 1 - k; } else { const k = sm(0, 1, -d); w['shin' + sd] = k; w['kneeHalf' + sd] = 1 - k; }
      } else { const f = sm(0.135, 0.065, y); w['shin' + sd] = 1 - f; w['foot' + sd] = f; }
      return w;
    };
    const lobes = [[0.35, .007, .6, .74, .1], [-0.75, .009, .5, .575, .04], [0.85, .006, .5, .60, .05], [Math.PI, .006, .5, .72, .09],
      [0, .008, .42, .505, .022], [Math.PI - 0.55, .009, .45, .385, .05], [-Math.PI + 0.5, .013, .48, .37, .055], [0, -.003, .3, .30, .09]];
    const shortsR = widen([[0.99, .030, .030, .035, .078, .005], [0.965, .066, .072, .08, .084, .005], [0.925, .084, .097, .10, .090, .004], [0.87, .091, .095, .093, .096, .004], [0.80, .087, .083, .086, .097, .004],
      [0.73, .082, .080, .081, .097, .002], [0.665, .081, .079, .08, .097, .001], [0.632, .083, .081, .082, .097, .001], [0.628, .074, .072, .073, .097, .001], [0.66, .05, .05, .05, .096, 0]], build * 1.03);
    const sfold = (y, th) => 0.0042 * sm(0.63, 0.67, y) * sm(0.94, 0.86, y) * (Math.sin(th * 4 + y * 55 + L.phase * s) + 0.7 * Math.sin(th * 7 - y * 90 + s));
    const stripe = (th) => Math.abs(angd(th, Math.PI / 2)) < 0.17;
    loft(seg(20), lo ? shortsR.filter((_, i) => i !== 2 && i !== 4 && i !== 6) : shortsR, (r, th, out) => section(r, th, out, s, null, r[0] < 0.64 || r[1] < 0.06 ? null : sfold),
      (r, th, p) => [atUV('cloth', th / 6.2832, (1.0 - p.y) / 0.4 * 0.9), stripe(th) && r[0] < 0.93 && r[0] > 0.64 ? C.trim.clone().lerp(C.shorts, 0.72) : C.shorts, S.cloth, legW(p)], 0);
    const skinR = widen([[0.74, .062, .064, .064, .096, 0], [0.665, .060, .063, .060, .096, 0], [0.61, .056, .060, .055, .095, 0], [0.57, .052, .056, .051, .095, -.001], [0.535, .050, .054, .048, .095, -.002],
      [0.505, .051, .055, .047, .095, -.002], [0.48, .048, .050, .046, .095, -.001], [0.455, .047, .046, .049, .095, .001], [0.43, .046, .044, .05, .095, .002]], build * 1.07);
    loft(seg(18), skinR, (r, th, out) => section(r, th, out, s, lobes), (r, th, p) => [WUV, texSkin, S.skin, legW(p)]);
    const sockR = widen([[0.452, .049, .049, .052, .095, .001], [0.462, .055, .054, .059, .095, .001], [0.43, .054, .051, .062, .095, .003], [0.424, .053, .050, .061, .095, .003], [0.39, .054, .048, .065, .095, .006], [0.35, .052, .046, .064, .095, .007],
      [0.30, .047, .042, .056, .095, .007], [0.23, .039, .036, .044, .095, .007], [0.17, .033, .032, .036, .095, .009], [0.12, .035, .035, .037, .095, .011], [0.085, .038, .04, .04, .095, .012], [0.06, .034, .038, .038, .095, .012]], build * 1.06);
    const sockRings = !hi ? [sockR[0], sockR[1], sockR[4], sockR[6], sockR[8], sockR[9], sockR[11]] : sockR;
    loft(seg(18), sockRings, (r, th, out) => section(r, th, out, s, lobes),
      (r, th, p) => [atUV('cloth', th / 6.2832, 0.3 + (0.47 - p.y)), r[0] >= 0.424 ? C.trim : C.socks, S.cloth, legW(p)]);

    // ---- boot  (z, half width, top, bottom)
    const fx = s * 0.095;
    const footW = (z) => { const t = sm(-0.095, -0.155, z); return { ['foot' + sd]: 1 - t, ['toe' + sd]: t }; };
    const B = [[.078, .006, .056, .044], [.072, .030, .088, .022], [.050, .043, .104, .018], [.018, .046, .116, .018], [-.012, .045, .108, .018], [-.045, .046, .086, .018], [-.08, .049, .074, .018],
      [-.115, .052, .062, .019], [-.145, .051, .052, .020], [-.172, .043, .043, .022], [-.190, .027, .037, .025], [-.197, .004, .031, .029]];
    const ring = (rg, th, out, grow, y0, y1) => {
      const cy = (y0 + y1) / 2, hy = (y1 - y0) / 2, sn = Math.sin(th), cs = Math.cos(th);
      return out.set(fx + Math.sign(sn) * Math.pow(Math.abs(sn), 0.8) * (rg[1] + grow), cy + Math.sign(cs) * Math.pow(Math.abs(cs), cs < 0 ? 0.45 : 0.8) * hy, rg[0]);
    };
    loft(seg(18), !hi ? B.filter((_, i) => i % 2 === 0 || i === B.length - 1) : B, (rg, th, out) => ring(rg, th, out, 0, rg[3], rg[2]),
      (rg, th, p) => {
        const sn = Math.abs(Math.sin(th)), cs = Math.cos(th);
        const collar = p.y > 0.098 && rg[0] > -0.02;
        const stripeB = sn > 0.8 && cs > -0.2 && cs < 0.45 && rg[0] < 0.03 && rg[0] > -0.14;
        return [WUV, collar || stripeB ? C.dark : rg[0] > 0.06 ? col(L.boot).multiplyScalar(0.45) : C.boot, S.boot, footW(p.z)];
      });
    loft(seg(18), !hi ? [B[0], B[2], B[5], B[7], B[9], B[11]] : B, (rg, th, out) => ring(rg, th, out, rg[1] > 0.01 ? 0.0028 : 0, 0.009, Math.min(rg[2], Math.max(0.025, rg[3] + 0.008))),
      (rg, th, p) => [WUV, L.boot === '#f2ead8' ? C.dark : C.sole, S.boot, footW(p.z)]);
    if (hi) {
      for (const [sx, sz] of [[-.028, .045], [.028, .045], [-.033, -.085], [.033, -.085], [-.028, -.145], [.028, -.145]]) {
        loft(6, [[0.011, .0085], [0.0, .0055], [0.0, .0005]], (r, th, out) => out.set(fx + sx + Math.sin(th) * r[1], r[0], sz + Math.cos(th) * r[1]), () => [WUV, C.dark, S.boot, footW(sz)]);
      }
      for (let i = 0; i < 5; i++) {   // laces
        const z = -0.028 - i * 0.019, top = lerp(0.098, 0.0745, i / 4) + 0.0012, tilt = (i % 2 ? 1 : -1) * 0.006;
        loft(5, [-0.019, 0, 0.019], (x, th, out) => out.set(fx + x, top - x * x * 9 + Math.cos(th) * 0.0026, z + x * tilt * 25 + Math.sin(th) * 0.0034), () => [WUV, C.lace, S.cloth, footW(z)]);
      }
    }
  }

  // ---- arms and hands (authored hanging straight down, then rotated into the A-pose)
  for (const sd of ['L', 'R']) {
    const s = sideSign(sd), long = L.keeper;
    const origin = armPoint(sd, 0), q_ = A_BIND[sd];
    const place = (out) => out.applyQuaternion(q_).add(origin);
    const armW = (d) => {
      const w = {};
      if (d < 0.20) { const a = sm(-0.035, 0.01, d), b = sm(0.0, 0.085, d); w['shoulder' + sd] = (1 - a) * 0.7; w['shHalf' + sd] = (1 - a) * 0.3 + a * (1 - b); w['upperArm' + sd] = a * b; }
      else if (d < 0.45) {
        const e = (d - LEN.upperArm) / 0.07;
        if (e <= 0) { const k = sm(0, 1, -e); w['upperArm' + sd] = k; w['elHalf' + sd] = 1 - k; } else { const k = sm(0, 1, e); w['foreArm' + sd] = k; w['elHalf' + sd] = 1 - k; }
      } else { const h = sm(0.525, 0.575, d); w['foreArm' + sd] = 1 - h; w['hand' + sd] = h; }
      return w;
    };
    // ring = [d, rLateral, rFront, rBack, xOffset]
    const up = widen([[-.024, .004, .008, .008, -.044], [-.018, .020, .028, .028, -.038], [-.004, .035, .046, .046, -.026], [.018, .044, .054, .053, -.012], [.050, .053, .058, .056, .001], [.090, .050, .053, .051, .002],
      [.130, .043, .049, .046, 0], [.170, .042, .048, .045, 0], [.205, .040, .043, .042, 0], [.245, .037, .038, .039, 0], [.280, .034, .034, .038, 0], [.300, .034, .034, .039, 0], [.325, .037, .039, .038, 0],
      [.360, .037, .043, .040, 0], [.410, .032, .039, .036, 0], [.465, .025, .032, .031, 0], [.515, .020, .028, .028, 0], [.548, .019, .030, .030, 0], [.565, .019, .032, .032, 0]], build * 1.07);
    const lobes = [[0.15, .006, .7, -.15, .05], [1.6, .006, .7, -.03, .04], [Math.PI, .005, .5, -.19, .06], [Math.PI, .007, .4, -.295, .018]];
    const armPt = (r, th, out, grow, fold) => {
      const sn = Math.sin(th), cs = Math.cos(th);
      let d = grow;
      for (const l of lobes) d += l[1] * gauss(angd(th, l[0]), l[2]) * gauss(-r[0] - l[3], l[4]);
      if (fold) d += 0.0032 * sm(0.03, 0.09, r[0]) * Math.sin(r[0] * 240 + th * 3 * s + L.phase);
      out.set(s * (r[4] + sn * (r[1] + d)), -r[0], -cs * ((cs > 0 ? r[2] : r[3]) + d));
      return place(out);
    };
    const end = long ? 0.54 : 0.178;
    const sleeve = up.filter((r) => r[0] <= end);
    sleeve.push([end, sleeve[sleeve.length - 1][1] * 1.0, sleeve[sleeve.length - 1][2], sleeve[sleeve.length - 1][3], 0]);
    const last = sleeve[sleeve.length - 1];
    if (!long) sleeve.push([end + 0.001, last[1] * 0.8, last[2] * 0.8, last[3] * 0.8, 0]);
    loft(seg(18), sleeve, (r, th, out) => armPt(r, th, out, r[0] > end ? 0 : (long ? 0.004 : 0.0055) * sm(0.0, 0.09, r[0]), true),
      (r, th) => [atUV('cloth', th / 6.2832, 0.1 + Math.max(0, r[0])), (long ? r[0] > 0.5 : r[0] >= end - 0.012) ? C.trim : C.shirt, S.cloth, armW(r[0])]);
    if (!long) {
      const skin = up.filter((r) => r[0] >= 0.13);
      loft(seg(16), lo ? skin.filter((_, i) => i !== 1 && i !== 4 && i !== skin.length - 2) : skin, (r, th, out) => armPt(r, th, out, 0, false), (r) => [WUV, texSkin, S.skin, armW(r[0])]);
    }
    // hand
    const G = L.keeper, g = G ? 1.38 : 1;
    const skinC = G ? C.glove : texSkin, surfH = G ? S.glove : S.skin, hw = { ['hand' + sd]: 1 };
    const palm = [[.556, .019, .030], [.572, .0185, .040], [.60, .0175, .046], [.632, .015, .045], [.648, .009, .040], [.652, .001, .02]];
    loft(seg(12), palm, (r, th, out) => place(out.set(s * Math.sin(th) * r[1] * g, -r[0], -Math.cos(th) * r[2] * g * (G ? 0.92 : 1))),
      (r, th) => [WUV, G && Math.sin(th) < -0.35 ? C.latex : skinC, surfH, r[0] < 0.56 ? { ['hand' + sd]: 0.6, ['foreArm' + sd]: 0.4 } : hw]);
    if (G) loft(seg(16), [[.522, .026, .034], [.535, .030, .040], [.566, .030, .043], [.575, .022, .038]], (r, th, out) => place(out.set(s * Math.sin(th) * r[1], -r[0], -Math.cos(th) * r[2])),
      (r) => [WUV, r[0] > 0.53 && r[0] < 0.57 ? C.trim : C.latex, S.glove, armW(r[0])]);
    // a finger: three bones' worth of bend toward the palm (angles in radians from straight down), seen as one tube
    const digit = (base, dir, len, rad, bend, n, pts) => {
      const c = P(), up2 = P(), cut = [0, 0.45, 0.76, 1];
      loft(n, pts, (t, th, out) => {
        c.set(base[0], base[1], base[2]);
        let ang = 0, ahead = 0;
        for (let k = 0; k < 3; k++) {
          ang += bend[k];
          const l = Math.max(0, Math.min(t, k < 2 ? cut[k + 1] : t) - cut[k]) * len;
          c.x -= Math.sin(ang) * l; c.y += Math.cos(ang) * l * dir[1]; c.z += l * dir[2];
          if (t > cut[k] + 1e-3) ahead = ang;
        }
        const rr = rad * g * (t > 1 ? 0.01 : t > 0.95 ? 0.7 : 1 - t * 0.14);     // t > 1 closes the tip
        up2.set(0, -dir[2], dir[1]).normalize();
        out.set(s * (c.x + Math.cos(th) * Math.cos(ahead) * rr), -(c.y - Math.cos(th) * Math.sin(ahead) * rr * dir[1]), c.z);
        out.x += s * Math.cos(th) * up2.x; out.y -= Math.sin(th) * up2.y * rr; out.z += Math.sin(th) * up2.z * rr;
        return place(out);
      }, (t, th) => [WUV, G && Math.cos(th) < -0.3 ? C.latex : G && t > 1.01 ? C.trim : skinC, surfH, hw]);
    };
    // relaxed curl, more toward the little finger; keeper gloves stay more open
    const F = [[-.029, .079, .22, .44], [-.0095, .088, .27, .54], [.0098, .083, .33, .62], [.028, .066, .40, .70]];
    const open = G ? 0.55 : 1;
    for (const [z, len, mcp, pip] of F) digit([0, .640, z * (G ? 1.28 : 1)], [0, 1, z * (G ? 1.6 : 0.5)], len * (G ? 1.08 : 1), lo ? .0105 : .0099,
      [mcp * open, pip * open, pip * 0.6 * open], hi ? 6 : lo ? 3 : 4, hi ? [0, .45, .76, .93, 1, 1.05] : lo ? [0, .55, 1] : [0, .45, .76, 1, 1.06]);
    digit([.005, .578, -.030 * g], [0, 0.82, -0.56], .066 * (G ? 1.14 : 1), .0128, [0.12, 0.24, 0.2], lo ? 4 : 6, lo ? [0, .55, 1] : [0, .45, .76, 1, 1.06]);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geometry.setAttribute('surf', new THREE.Float32BufferAttribute(surf, 2));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  const n = geometry.attributes.normal, v = P();
  for (let i = 0; i < seams.length; i += 2) {
    const a = seams[i], b = seams[i + 1];
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  const tex = paintAtlas(L, hi ? 1024 : 512);
  const wet = uniform(0.6);
  const material = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  const sf = attribute('surf', 'vec2'), w = wet.mul(sf.y);
  const gaze = uniform(new THREE.Vector2());
  const px = uv().x.mul(1024), py = float(1).sub(uv().y).mul(1024);
  const eyeP = vec2(px.sub(step(256, px).mul(EYE.dx * 2).add(256 - EYE.dx)), py.sub(EYE.y));
  const irisP = eyeP.sub(gaze);
  const disc = (p, rx, ry) => float(1).sub(smoothstep(0.85, 1.15, length(p.div(vec2(rx, ry)))));
  const inEye = disc(eyeP, EYE.rx - 0.8, EYE.ry - 0.8);
  let base = texture(tex, uv()).rgb;
  base = mix(base, vec3(0.045, 0.018, 0.008), disc(irisP, 6.6, 10).mul(inEye));
  base = mix(base, vec3(0.004), disc(irisP, 3.1, 5).mul(inEye));
  base = mix(base, vec3(0.85), disc(irisP.add(vec2(2.2, 3.2)), 1.7, 2.6).mul(inEye));
  material.colorNode = base.mul(attribute('color', 'vec3')).mul(float(1).sub(w.mul(0.2)));
  material.roughnessNode = sf.x.mul(float(1).sub(w.mul(0.55)));
  const rim = float(1).sub(normalView.dot(positionViewDirection).clamp(0, 1)).pow(3);
  material.emissiveNode = vec3(0.45, 0.65, 1).mul(rim).mul(w.mul(0.07).add(0.012));
  return { geometry, material, texture: tex, wet, gaze, look: L };
}

// ---------------------------------------------------------------- PLAYER
export function createPlayer(eng, opts = {}) {
  const { role = 'kicker', kit = null, number = 10, height = REF_H, seed = 1, quality = (eng && eng.quality) || 'high' } = opts;
  const rig = makeSkeleton();
  const group = new THREE.Group(); group.name = 'player-' + role;
  const scaleNode = new THREE.Group(); scaleNode.scale.setScalar(height / REF_H); group.add(scaleNode); rig.scale = scaleNode;
  const body = buildBody(rig, { role, kit, number, seed: seed >>> 0, quality });
  const mesh = new THREE.SkinnedMesh(body.geometry, body.material);
  mesh.name = 'body'; mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  scaleNode.add(rig.bones.hips, mesh);
  scaleNode.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(rig.order);
  mesh.bind(skeleton, mesh.matrixWorld);
  const b = rig.bones, baseNeck = new THREE.Quaternion(), baseHead = new THREE.Quaternion();
  const umw = scaleNode.updateMatrixWorld;   // helpers follow even if a blender writes bone quaternions directly
  scaleNode.updateMatrixWorld = function (force) { syncHelpers(b); umw.call(this, force); };
  const s = height / REF_H;

  function setPose(pose) { applyPose(rig, pose); body.gaze.value.set(0, 0); baseNeck.copy(b.neck.quaternion); baseHead.copy(b.head.quaternion); syncHelpers(b); }
  function solveLegIK(side, target, kneeHint) {
    const up = b['thigh' + side], low = b['shin' + side], foot = b['foot' + side];
    foot.updateWorldMatrix(true, false); foot.getWorldQuaternion(_footQ);
    if (kneeHint) toVec(_pole, kneeHint).normalize(); else _pole.set(0, 0, -1).applyQuaternion(b.hips.getWorldQuaternion(_qa));
    solveTwoBone(rig, up, low, foot, toVec(_target, target), _pole, LEN.thigh, LEN.shin, LEG_DIR, AXIS_X, false);
    low.getWorldQuaternion(_qa); foot.quaternion.copy(_qa.invert()).multiply(_footQ);
    syncHelpers(b);
  }
  function solveArmIK(side, target, elbowHint) {
    if (elbowHint) toVec(_pole, elbowHint).normalize();
    else _pole.set(0.5 * sideSign(side), -0.45, 0.75).normalize().applyQuaternion(b.chest.getWorldQuaternion(_qa));
    solveTwoBone(rig, b['upperArm' + side], b['foreArm' + side], b['hand' + side], toVec(_target, target), _pole,
      LEN.upperArm, LEN.foreArm, ARM_DIR[side], ARM_HINGE[side], true);
    syncHelpers(b);
  }
  function lookAt(p, w = 1) {
    b.neck.quaternion.copy(baseNeck); b.head.quaternion.copy(baseHead);
    body.gaze.value.set(0, 0);
    if (!(w > 0)) return;
    b.chest.updateWorldMatrix(true, false);
    const local = toVec(_target, p); b.chest.worldToLocal(local); local.y -= 0.42; local.z -= 0.0;
    const yaw = Math.max(-1.1, Math.min(1.1, Math.atan2(-local.x, -local.z)));
    const pit = Math.max(-0.6, Math.min(0.55, Math.atan2(local.y, Math.hypot(local.x, local.z))));
    _qa.setFromAxisAngle(AXIS_Y, yaw * 0.45 * w).multiply(_qb.setFromAxisAngle(AXIS_X, pit * 0.45 * w));
    // eyes take what the head leaves (atlas px; +x = player's right, +y = down)
    body.gaze.value.set(Math.max(-5.5, Math.min(5.5, -yaw * w * 9)), Math.max(-2.5, Math.min(2.5, -pit * w * 8)));
    b.neck.quaternion.slerp(_qa, 0.45 * w); b.head.quaternion.slerp(_qa, 0.55 * w);
  }
  function setWet(v) { body.wet.value = Math.max(0, Math.min(1, v)); }
  function update() { syncHelpers(b); }
  function dispose() {
    if (group.parent) group.parent.remove(group);
    body.geometry.dispose(); body.material.dispose(); body.texture.dispose(); skeleton.dispose();
  }
  setPose(null);
  const dims = { height, hipHeight: REST_HIPS_Y * s, thigh: LEN.thigh * s, shin: LEN.shin * s, ankle: LEN.ankle * s,
    upperArm: LEN.upperArm * s, foreArm: LEN.foreArm * s, hand: LEN.hand * s, foot: LEN.foot * s };
  return { group, mesh, bones: rig.bones, skeleton, dims, ankleHeight: LEN.ankle * s, role, look: body.look,
    setPose, solveLegIK, solveArmIK, lookAt, update, setWet, dispose };
}
