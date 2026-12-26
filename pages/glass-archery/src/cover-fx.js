// Glass Archery: how the plants over a target go on the first hit (slice 4, owner C). GLSL ES 3 for the vertex shader, no THREE.
// Every path is a closed form of t: any time step, slow motion or a jump gives the same picture. End places lie outside the disc, so nothing rests on the glass.
// For the fragment shader: gone 0 -> .45 = the colour drains towards LOOK.dust, .45 -> 1 = the leaf erodes to nothing. burn .5 = glowing edge, 1 = ash.
export const FX_LEN = [0, 1.4, 1.5, 2.2, 2.1];             // none, leaf burst, petal swirl, burn to ash, wither to dust
export const COVER_FX = /* glsl */`
struct Leaf { vec3 p; vec3 axis; float turn; float scale; float burn; float gone; vec3 glow; float petal; };
vec3 cfx_unit(vec3 v){ return v/max(length(v), 1e-4); }
vec2 cfx_unit2(vec2 v){ return v/max(length(v), 1e-4); }
vec3 cfx_axis(vec4 r){ float y = r.y*1.6 - .8, a = r.x*6.2832, q = sqrt(1. - y*y); return vec3(cos(a)*q, y, sin(a)*q); }
float cfx_lump(vec3 p){ return .5 + .25*(sin(p.x*7.1 + p.z*3.3) + sin(p.z*8.3 - p.y*5.7 + 1.7)); }              // 0..1, neighbours go together
float cfx_ease(float a, float b, float x){ return smoothstep(a, b, x); }

void cfx_burst(float t, vec4 r, vec3 c, float R, vec3 hit, vec3 dir, inout Leaf L){
  vec3 rel = L.p - c, away = L.p - hit; float d = length(away)/R, u = max(t - .13*d - .035*r.w, 0.), near = exp(-d*1.1);
  float D = 3.4 + 1.2*r.z, q = 1. - exp(-D*u);
  vec2 f = cfx_unit2(dir.xz), w = vec2(-f.y, f.x); float sd = dot(rel.xz, w)/R + (r.w - .5)*.5, fw = dot(rel.xz, f)/R;
  vec2 e = c.xz + R*(w*(sd < 0. ? -1. : 1.)*(1.3 + .5*abs(sd) + 1.5*r.x*r.x + .3*near) + f*(.7*fw + .1 + 1.4*(r.y - .5)));      // to both sides: the next target down the line stays free
  float y0 = L.p.y, up = (.3 + 1.2*r.y*r.y + .6*near)*(.35 + .65*cfx_ease(.1, 1., y0)), vt = 1.05 + 1.0*r.z, air;
  L.p.xz += (e - L.p.xz)*q;
  float s = max(u - .16, 0.), y = y0 + up*q - vt*(s*s/(s + .35)); air = smoothstep(.03, .45, y);
  L.p.xz += .17*air*(1. - exp(-1.6*u))*vec2(sin(u*(3.6 + 2.*r.x) + r.w*30.), cos(u*(3.1 + 2.*r.y) + r.w*17.));   // the flutter
  L.p.y = max(y + .05*air*q*sin(u*7. + r.x*30.), .025 + .02*r.y);
  L.axis = cfx_axis(r); L.turn = (13. + 11.*r.w)*(1. - exp(-1.35*u))/1.35*(r.z > .5 ? 1. : -1.);
  L.scale = (1. + .22*exp(-abs(u - .1)*14.)*step(1e-4, u))*(1. - cfx_ease(.5 + .25*r.w, .85 + .25*r.w, t));
  L.glow = vec3(.34, .36, .2)*exp(-u*9.)*step(1e-4, u)*(.4 + near);
}

void cfx_swirl(float t, vec4 r, vec3 c, float R, vec3 hit, vec3 dir, inout Leaf L){
  vec3 rel = L.p - c; float d = length(L.p - hit)/R, u = max(t - .15*d - .05*r.w, 0.), k = 1. - exp(-4.6*u), r0 = length(rel.xz), a0 = atan(rel.z, rel.x + 1e-5);
  float climb = r.x*.8 + .2*r.y, h = .25 + climb*1.7*(1. - exp(-2.8*u)) + .6*cfx_ease(.25, 1.1, u);   // place on the ribbon, the whole ribbon climbs
  float arm = floor(r.z*2.999)*2.0944 + climb*3.4 + (r.y - .5)*.42, spin = 6.4*u - 1.1*u*u*.5;
  float da = arm - a0; da -= 6.2832*floor(da/6.2832 + .5);
  float a = a0 + da*cfx_ease(0., .55, u) + spin, open = cfx_ease(.8, 1.5, t);
  float rr = mix(r0, R*(1.42 + .14*r.w - .12*climb), k) + open*R*(.5 + 1.5*r.w);
  vec3 q = vec3(c.x + cos(a)*rr, mix(L.p.y, h, k), c.z + sin(a)*rr);
  q.y += .05*sin(u*5. + r.w*20.)*k - open*open*.35*r.y;
  L.p = mix(L.p, q, cfx_ease(0., .12, u)); L.p.y = max(L.p.y, .04);
  L.axis = cfx_axis(r.wzxy); L.turn = u*(4.5 + 5.*r.y);
  L.petal = cfx_ease(0., .28, u);
  L.scale = mix(1., .5 + .34*r.w, L.petal)*(1. - .85*cfx_ease(-.1, .7, sin(a))*cfx_ease(.5, .9, t))*(1. - cfx_ease(.75 + .2*r.w, 1.0 + .2*r.w, t));
  float run = fract(climb*1.3 - t*1.1 + .2); L.glow = vec3(1., .72, .82)*L.petal*(1. - open)*(.05 + .55*exp(-run*7.)) + vec3(1., .85, .6)*.28*exp(-abs(u - .1)*16.)*step(1e-4, u);
}

void cfx_burn(float t, vec4 r, vec3 c, float R, vec3 hit, vec3 dir, inout Leaf L){
  vec3 rel = L.p - c; float d = length((L.p - hit)*vec3(1., .8, 1.))/R, lump = cfx_lump(L.p*1.1/max(R, .1));
  float at = .02 + .23*d + .16*lump + .03*r.w, u = max(t - at, 0.);
  L.burn = .5*cfx_ease(0., .1, u) + .5*cfx_ease(.09, .27 + .12*r.x, u);
  float warm = cfx_ease(-.12, 0., t - at), fire = warm*exp(-u*7.), fl = .75 + .25*sin(t*31. + r.x*40.);
  L.glow = vec3(3., .72, .08)*fire*fl;
  bool stay = r.y > .68;                                                                     // one leaf in three lives on as a flying ember
  float s = max(u - .16, 0.), rise = stay ? 1.15 + .9*r.z : .7 + .3*r.z;
  vec2 o = cfx_unit2(rel.xz + dir.xz*.35*R + (r.xw - .5)*R*.5);
  L.p.xz += o*(stay ? R*(.55 + .7*r.x) : .16)*(1. - exp(-2.2*s)) + (stay ? .2 : .07)*min(s*2., 1.)*vec2(sin(s*4.6 + r.x*30. + L.p.y*2.), cos(s*4.1 + r.w*30.));
  L.p.y += rise*(s*s/(s + .25)) - .05*cfx_ease(0., .2, u);
  L.axis = cfx_unit(vec3(-rel.z, .25*(r.z - .5)*R, rel.x) + (r.xyz - .5)*.35*R);
  L.turn = -1.25*cfx_ease(.02, .3, u)*(.6 + .6*r.w) + s*(2. + 5.*r.z);                          // curls in, then tumbles
  float body = stay ? mix(1., .42, cfx_ease(.1, .5, u))*(1. - cfx_ease(.75 + .3*r.w, 1.25 + .3*r.w, u)) : 1. - cfx_ease(.16 + .08*r.w, .36 + .1*r.x, u);
  L.scale = body; if (stay) L.glow += vec3(1.9, .42, .05)*cfx_ease(.15, .3, u)*exp(-s*2.2)*(.55 + .45*sin(t*17. + r.w*50.));
}

void cfx_wither(float t, vec4 r, vec3 c, float R, vec3 hit, vec3 dir, inout Leaf L){
  vec3 rel = L.p - c; float d = (dot(L.p.xz - hit.xz, dir.xz)*.6 + length(L.p - hit)*.4)/R, lump = cfx_lump(L.p/max(R, .1));
  float at = max(.15*d, 0.) + .1*lump + .03*r.w, u = max(t - at, 0.), dry = cfx_ease(0., .26, u), s = max(u - .22 - .07*r.x, 0.);
  vec2 o = cfx_unit2(rel.xz + vec2(1e-3, 0.)), w = cfx_unit2(vec2(.8, .35) + dir.xz*.55 + o*.5);
  L.gone = .45*dry + .55*cfx_ease(.02, .45 + .7*r.y*r.y, s)*(r.x > .8 ? .8 : 1.);
  L.p.y -= .2*dry*(.5 + r.z)*cfx_ease(.05, .5, L.p.y);                                         // hangs its head
  L.p.xz += o*.05*dry + w*(1.9 + 1.7*r.y)*(s*s/(s + .22)) + .12*min(s*3., 1.)*vec2(sin(s*6. + r.x*30.), cos(s*5. + r.w*30.));
  L.p.y = max(L.p.y + (.1 + .55*r.w)*s*s/(s + .3) - .3*s*s*r.z, .03);
  L.axis = cfx_unit(vec3(o.y, 0., -o.x) + (r.xyz - .5)*.5); L.turn = (.75 + .6*r.y)*dry + s*(3. + 6.*r.w);
  L.scale = mix(1., .7, dry)*(1. - .75*cfx_ease(.05, .85, s))*(1. - cfx_ease(1.55, 2.05, t));
}

void coverFx(int fx, float t, vec4 rnd, vec3 centre, float R, vec3 hit, vec3 dir, inout Leaf L){
  if (t <= 0. || fx < 1) return;
  if (fx == 1) cfx_burst(t, rnd, centre, R, hit, dir, L);
  else if (fx == 2) cfx_swirl(t, rnd, centre, R, hit, dir, L);
  else if (fx == 3) cfx_burn(t, rnd, centre, R, hit, dir, L);
  else cfx_wither(t, rnd, centre, R, hit, dir, L);
}
`;
