// Packed by tools/bundle_game.mjs from src/ and vendor/ (three.js: MIT, see vendor/THREE-LICENSE). Do not edit.
var ju=Object.defineProperty;var he=(s,t,e)=>()=>{if(e)throw e[0];try{return s&&(t=s(s=0)),t}catch(n){throw e=[n],n}};var Ti=(s,t)=>{for(var e in t)ju(s,e,{get:t[e],enumerable:!0})};function Qu(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function ef(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function ca(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function Dl(s){let t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function Jt(...s){s=Dl(s);let t="THREE."+s.shift();if(gr)gr("warn",t,...s);else{let e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function Ht(...s){s=Dl(s);let t="THREE."+s.shift();if(gr)gr("error",t,...s);else{let e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function On(...s){let t=s.join(" ");t in $c||($c[t]=!0,Jt(...s))}function ys(){let s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(fe[s&255]+fe[s>>8&255]+fe[s>>16&255]+fe[s>>24&255]+"-"+fe[t&255]+fe[t>>8&255]+"-"+fe[t>>16&15|64]+fe[t>>24&255]+"-"+fe[e&63|128]+fe[e>>8&255]+"-"+fe[e>>16&255]+fe[e>>24&255]+fe[n&255]+fe[n>>8&255]+fe[n>>16&255]+fe[n>>24&255]).toLowerCase()}function St(s,t,e){return Math.max(t,Math.min(e,s))}function rf(s,t){return(s%t+t)%t}function Mo(s,t,e){return(1-e)*s+e*t}function ba(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function of(s,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return s;let e=ba(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function af(s,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return s;let e=ba(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}function cf(){let s={enabled:!0,workingColorSpace:ra,spaces:{},convert:function(i,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===fr&&(i.r=Sn(i.r),i.g=Sn(i.g),i.b=Sn(i.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===fr&&(i.r=ki(i.r),i.g=ki(i.g),i.b=ki(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Ma?oa:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,o){return i.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[ra]:{primaries:t,whitePoint:n,transfer:oa,toXYZ:Qc,fromXYZ:tl,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Be},outputColorSpaceConfig:{drawingBufferColorSpace:Be}},[Be]:{primaries:t,whitePoint:n,transfer:fr,toXYZ:Qc,fromXYZ:tl,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Be}}}),s}function Sn(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function ki(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}function wo(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?xr.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(Jt("Texture: Unable to serialize Texture."),{})}function Co(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}function Bo(s,t,e,n,i){for(let r=0,o=s.length-3;r<=o;r+=3){hi.fromArray(s,r);let l=i.x*Math.abs(hi.x)+i.y*Math.abs(hi.y)+i.z*Math.abs(hi.z),c=t.dot(hi),a=e.dot(hi),h=n.dot(hi);if(Math.max(-Math.max(c,a,h),Math.min(c,a,h))>l)return!1}return!0}function wf(s,t,e,n,i,r,o,l){let c;if(t.side===bl?c=n.intersectTriangle(o,r,i,!0,l):c=n.intersectTriangle(i,r,o,t.side===Fr,l),c===null)return null;ar.copy(l),ar.applyMatrix4(s.matrixWorld);let a=e.ray.origin.distanceTo(ar);return a<e.near||a>e.far?null:{distance:a,point:ar.clone(),object:s}}function cr(s,t,e,n,i,r,o,l,c,a){s.getVertexAttribute("position",l,tr),s.getVertexAttribute("position",c,er),s.getVertexAttribute("position",a,nr);let h=wf(s,t,e,n,tr,er,nr,pl);if(h){let u=new H;hs.getBarycoord(pl,tr,er,nr,u),i&&(s.getVertexAttribute("uv",l,ir),s.getVertexAttribute("uv",c,sr),s.getVertexAttribute("uv",a,rr),h.uv=new Ct().addScaledVector(ir,u.x).addScaledVector(sr,u.y).addScaledVector(rr,u.z)),r&&(s.getVertexAttribute("uv1",l,ir),s.getVertexAttribute("uv1",c,sr),s.getVertexAttribute("uv1",a,rr),h.uv1=new Ct().addScaledVector(ir,u.x).addScaledVector(sr,u.y).addScaledVector(rr,u.z)),o&&(s.getVertexAttribute("normal",l,ul),s.getVertexAttribute("normal",c,fl),s.getVertexAttribute("normal",a,dl),h.normal=new H().addScaledVector(ul,u.x).addScaledVector(fl,u.y).addScaledVector(dl,u.z),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let f={a:l,b:c,c:a,normal:new H,materialIndex:0};hs.getNormal(tr,er,nr,f.normal),h.face=f,h.barycoord=u}return h}function Sa(){let s=0,t=0,e=0,n=0;function i(r,o,l,c){s=r,t=l,e=-3*r+3*o-2*l-c,n=2*r-2*o+l+c}return{initCatmullRom:function(r,o,l,c,a){i(o,l,a*(l-r),a*(c-o))},initNonuniformCatmullRom:function(r,o,l,c,a,h,u){let f=(o-r)/a-(l-r)/(a+h)+(l-o)/h,p=(l-o)/h-(c-o)/(h+u)+(c-l)/u;f*=h,p*=h,i(o,l,f,p)},calc:function(r){let o=r*r,l=o*r;return s+t*r+e*o+n*l}}}function Fl(s){let t={};for(let e in s){t[e]={};for(let n in s[e]){let i=s[e][n];if(xl(i))i.isRenderTargetTexture?(Jt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(xl(i[0])){let r=[];for(let o=0,l=i.length;o<l;o++)r[o]=i[o].clone();t[e][n]=r}else t[e][n]=i.slice();else t[e][n]=i}}return t}function me(s){let t={};for(let e=0;e<s.length;e++){let n=Fl(s[e]);for(let i in n)t[i]=n[i]}return t}function xl(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function Bi(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function lr(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}function Ul(s,t,e,n,i){let r=1-s;return r*r*r*t+3*r*r*s*e+3*r*s*s*n+s*s*s*i}function Ef(s,t,e,n,i){let r=1-s;return 3*r*r*(e-t)+6*r*s*(n-e)+3*s*s*(i-n)}function Tf(s,t,e,n,i){let r=(s-t)/(i-t);for(let o=0;o<8;o++){let l=Ul(r,t,e,n,i)-s;if(Math.abs(l)<1e-10)break;let c=Ef(r,t,e,n,i);if(Math.abs(c)<1e-10)break;r=Math.max(0,Math.min(1,r-l/c))}return r}function yl(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]+=t}function _l(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]*=t}function Ff(){let s=new ArrayBuffer(4),t=new Float32Array(s),e=new Uint32Array(s),n=new Uint32Array(512),i=new Uint32Array(512);for(let c=0;c<256;++c){let a=c-127;a<-27?(n[c]=0,n[c|256]=32768,i[c]=24,i[c|256]=24):a<-14?(n[c]=1024>>-a-14,n[c|256]=1024>>-a-14|32768,i[c]=-a-1,i[c|256]=-a-1):a<=15?(n[c]=a+15<<10,n[c|256]=a+15<<10|32768,i[c]=13,i[c|256]=13):a<128?(n[c]=31744,n[c|256]=64512,i[c]=24,i[c|256]=24):(n[c]=31744,n[c|256]=64512,i[c]=13,i[c|256]=13)}let r=new Uint32Array(2048),o=new Uint32Array(64),l=new Uint32Array(64);for(let c=1;c<1024;++c){let a=c<<13,h=0;for(;(a&8388608)===0;)a<<=1,h-=8388608;a&=-8388609,h+=947912704,r[c]=a|h}for(let c=1024;c<2048;++c)r[c]=939524096+(c-1024<<13);for(let c=1;c<31;++c)o[c]=c<<23;o[31]=1199570944,o[32]=2147483648;for(let c=33;c<63;++c)o[c]=2147483648+(c-32<<23);o[63]=3347054592;for(let c=1;c<64;++c)c!==32&&(l[c]=1024);return{floatView:t,uint32View:e,baseTable:n,shiftTable:i,mantissaTable:r,exponentTable:o,offsetTable:l}}function Uf(s){Math.abs(s)>65504&&Jt("DataUtils.toHalfFloat(): Value out of range."),s=St(s,-65504,65504),bn.floatView[0]=s;let t=bn.uint32View[0],e=t>>23&511;return bn.baseTable[e]+((t&8388607)>>bn.shiftTable[e])}function Bf(s){let t=s>>10;return bn.uint32View[0]=bn.mantissaTable[bn.offsetTable[t]+(s&1023)]+bn.exponentTable[t],bn.floatView[0]}var vl,Ml,Fr,bl,qn,Sl,Ur,ua,wl,fa,Xo,Yo,Ko,pr,Zo,Jo,$o,jo,Br,El,Tl,da,pa,ma,ga,xa,ya,_a,va,Al,Oi,as,Qo,ta,Tn,Xn,kr,Rl,Or,Yn,ls,mr,ur,ea,na,ia,sa,Cl,Pl,Ma,Be,ra,oa,fr,dr,Il,Ll,xs,cs,aa,tf,$c,gr,nf,zn,fe,G1,sf,Ct,ke,H,bo,jc,Mt,So,Qc,tl,Ue,Ai,xr,lf,yr,hf,Eo,fi,te,ne,Ri,qe,uf,ff,Un,Vs,Te,el,nl,en,_r,df,il,Ci,xn,Ws,is,pf,mf,sl,rl,ol,al,gf,Pi,To,Ao,Ro,di,nn,Nl,Xe,ci,Nt,de,Ye,yn,Po,_n,Ii,Li,cl,Io,Lo,Do,No,Fo,Uo,hs,sn,vn,Ke,qs,Di,Ni,Fi,Bn,kn,li,ss,Xs,Ys,hi,xf,ee,Ks,yf,Pt,wn,vr,vt,_f,rs,ko,pi,vf,Fe,Oo,Ui,Ae,os,tn,Zs,Js,Gt,zo,Mf,bf,Mr,Sf,En,Mn,Ho,$s,js,br,Sr,ll,ui,Qs,hl,tr,er,nr,ul,fl,dl,ir,sr,rr,Go,or,pl,ar,rn,on,mi,us,fs,wr,ml,gl,Vo,Wo,qo,ds,Oe,ps,ms,zi,Hn,Er,Tr,Ar,Rr,Re,Gn,Cr,Pr,Ir,gs,Vn,Lr,Dr,Bl,Nr,Ce,wa,Af,Ea,Rf,Cf,Pf,If,Lf,Df,Nf,hr,la,zt,V1,ha,bn,Wn,Ta=he(()=>{vl=1,Ml=3,Fr=0,bl=1,qn=2,Sl=1,Ur=2,ua=100,wl=204,fa=205,Xo=0,Yo=1,Ko=2,pr=3,Zo=4,Jo=5,$o=6,jo=7,Br=0,El=1,Tl=2,da=1,pa=2,ma=3,ga=4,xa=5,ya=6,_a=7,va=300,Al=302,Oi=1e3,as=1001,Qo=1002,ta=1003,Tn=1006,Xn=1008,kr=1009,Rl=1015,Or=1016,Yn=1023,ls=2300,mr=2301,ur=2302,ea=2303,na=2400,ia=2401,sa=2402,Cl=3200,Pl=0,Ma="",Be="srgb",ra="srgb-linear",oa="linear",fr="srgb",dr=7680,Il=519,Ll=35044,xs=35048,cs=2e3,aa=2001;tf={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};typeof Float16Array<"u"&&(tf.Float16Array=Float16Array);$c={},gr=null;nf={[Xo]:Xo,[Ko]:$o,[Zo]:Zo,[pr]:Jo,[Yo]:Yo,[$o]:Ko,[jo]:jo,[Jo]:pr},zn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let r=0,o=i.length;r<o;r++)i[r].call(this,t);t.target=null}}},fe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],G1=Math.PI/180,sf=180/Math.PI;Ct=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=St(this.x,t.x,e.x),this.y=St(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=St(this.x,t,e),this.y=St(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(St(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(St(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*i+t.x,this.y=r*i+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},ke=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,o,l){let c=n[i+0],a=n[i+1],h=n[i+2],u=n[i+3],f=r[o+0],p=r[o+1],d=r[o+2],m=r[o+3];if(u!==m||c!==f||a!==p||h!==d){let g=c*f+a*p+h*d+u*m;g<0&&(f=-f,p=-p,d=-d,m=-m,g=-g);let x=1-l;if(g<.9995){let v=Math.acos(g),y=Math.sin(v);x=Math.sin(x*v)/y,l=Math.sin(l*v)/y,c=c*x+f*l,a=a*x+p*l,h=h*x+d*l,u=u*x+m*l}else{c=c*x+f*l,a=a*x+p*l,h=h*x+d*l,u=u*x+m*l;let v=1/Math.sqrt(c*c+a*a+h*h+u*u);c*=v,a*=v,h*=v,u*=v}}t[e]=c,t[e+1]=a,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,i,r,o){let l=n[i],c=n[i+1],a=n[i+2],h=n[i+3],u=r[o],f=r[o+1],p=r[o+2],d=r[o+3];return t[e]=l*d+h*u+c*p-a*f,t[e+1]=c*d+h*f+a*u-l*p,t[e+2]=a*d+h*p+l*f-c*u,t[e+3]=h*d-l*u-c*f-a*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,r=t._z,o=t._order,l=Math.cos,c=Math.sin,a=l(n/2),h=l(i/2),u=l(r/2),f=c(n/2),p=c(i/2),d=c(r/2);switch(o){case"XYZ":this._x=f*h*u+a*p*d,this._y=a*p*u-f*h*d,this._z=a*h*d+f*p*u,this._w=a*h*u-f*p*d;break;case"YXZ":this._x=f*h*u+a*p*d,this._y=a*p*u-f*h*d,this._z=a*h*d-f*p*u,this._w=a*h*u+f*p*d;break;case"ZXY":this._x=f*h*u-a*p*d,this._y=a*p*u+f*h*d,this._z=a*h*d+f*p*u,this._w=a*h*u-f*p*d;break;case"ZYX":this._x=f*h*u-a*p*d,this._y=a*p*u+f*h*d,this._z=a*h*d-f*p*u,this._w=a*h*u+f*p*d;break;case"YZX":this._x=f*h*u+a*p*d,this._y=a*p*u+f*h*d,this._z=a*h*d-f*p*u,this._w=a*h*u-f*p*d;break;case"XZY":this._x=f*h*u-a*p*d,this._y=a*p*u-f*h*d,this._z=a*h*d+f*p*u,this._w=a*h*u+f*p*d;break;default:Jt("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],r=e[8],o=e[1],l=e[5],c=e[9],a=e[2],h=e[6],u=e[10],f=n+l+u;if(f>0){let p=.5/Math.sqrt(f+1);this._w=.25/p,this._x=(h-c)*p,this._y=(r-a)*p,this._z=(o-i)*p}else if(n>l&&n>u){let p=2*Math.sqrt(1+n-l-u);this._w=(h-c)/p,this._x=.25*p,this._y=(i+o)/p,this._z=(r+a)/p}else if(l>u){let p=2*Math.sqrt(1+l-n-u);this._w=(r-a)/p,this._x=(i+o)/p,this._y=.25*p,this._z=(c+h)/p}else{let p=2*Math.sqrt(1+u-n-l);this._w=(o-i)/p,this._x=(r+a)/p,this._y=(c+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(St(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,r=t._z,o=t._w,l=e._x,c=e._y,a=e._z,h=e._w;return this._x=n*h+o*l+i*a-r*c,this._y=i*h+o*c+r*l-n*a,this._z=r*h+o*a+n*c-i*l,this._w=o*h-n*l-i*c-r*a,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,r=t._z,o=t._w,l=this.dot(t);l<0&&(n=-n,i=-i,r=-r,o=-o,l=-l);let c=1-e;if(l<.9995){let a=Math.acos(l),h=Math.sin(a);c=Math.sin(c*a)/h,e=Math.sin(e*a)/h,this._x=this._x*c+n*e,this._y=this._y*c+i*e,this._z=this._z*c+r*e,this._w=this._w*c+o*e,this._onChangeCallback()}else this._x=this._x*c+n*e,this._y=this._y*c+i*e,this._z=this._z*c+r*e,this._w=this._w*c+o*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},H=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(jc.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(jc.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*o,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,r=t.x,o=t.y,l=t.z,c=t.w,a=2*(o*i-l*n),h=2*(l*e-r*i),u=2*(r*n-o*e);return this.x=e+c*a+o*u-l*h,this.y=n+c*h+l*a-r*u,this.z=i+c*u+r*h-o*a,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=St(this.x,t.x,e.x),this.y=St(this.y,t.y,e.y),this.z=St(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=St(this.x,t,e),this.y=St(this.y,t,e),this.z=St(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(St(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,r=t.z,o=e.x,l=e.y,c=e.z;return this.x=i*c-r*l,this.y=r*o-n*c,this.z=n*l-i*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return bo.copy(this).projectOnVector(t),this.sub(bo)}reflect(t){return this.sub(bo.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(St(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},bo=new H,jc=new ke,Mt=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,r,o,l,c,a){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,l,c,a)}set(t,e,n,i,r,o,l,c,a){let h=this.elements;return h[0]=t,h[1]=i,h[2]=l,h[3]=e,h[4]=r,h[5]=c,h[6]=n,h[7]=o,h[8]=a,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,o=n[0],l=n[3],c=n[6],a=n[1],h=n[4],u=n[7],f=n[2],p=n[5],d=n[8],m=i[0],g=i[3],x=i[6],v=i[1],y=i[4],_=i[7],M=i[2],b=i[5],S=i[8];return r[0]=o*m+l*v+c*M,r[3]=o*g+l*y+c*b,r[6]=o*x+l*_+c*S,r[1]=a*m+h*v+u*M,r[4]=a*g+h*y+u*b,r[7]=a*x+h*_+u*S,r[2]=f*m+p*v+d*M,r[5]=f*g+p*y+d*b,r[8]=f*x+p*_+d*S,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],l=t[5],c=t[6],a=t[7],h=t[8];return e*o*h-e*l*a-n*r*h+n*l*c+i*r*a-i*o*c}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],l=t[5],c=t[6],a=t[7],h=t[8],u=h*o-l*a,f=l*c-h*r,p=a*r-o*c,d=e*u+n*f+i*p;if(d===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/d;return t[0]=u*m,t[1]=(i*a-h*n)*m,t[2]=(l*n-i*o)*m,t[3]=f*m,t[4]=(h*e-i*c)*m,t[5]=(i*r-l*e)*m,t[6]=p*m,t[7]=(n*c-a*e)*m,t[8]=(o*e-n*r)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,o,l){let c=Math.cos(r),a=Math.sin(r);return this.set(n*c,n*a,-n*(c*o+a*l)+o+t,-i*a,i*c,-i*(-a*o+c*l)+l+e,0,0,1),this}scale(t,e){return On("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(So.makeScale(t,e)),this}rotate(t){return On("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(So.makeRotation(-t)),this}translate(t,e){return On("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(So.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},So=new Mt,Qc=new Mt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),tl=new Mt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Ue=cf();xr=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Ai===void 0&&(Ai=ca("canvas")),Ai.width=t.width,Ai.height=t.height;let i=Ai.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Ai}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=ca("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let o=0;o<r.length;o++)r[o]=Sn(r[o]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Sn(e[n]/255)*255):e[n]=Sn(e[n]);return{data:e,width:t.width,height:t.height}}else return Jt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},lf=0,yr=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:lf++}),this.uuid=ys(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let o=0,l=i.length;o<l;o++)i[o].isDataTexture?r.push(wo(i[o].image)):r.push(wo(i[o]))}else r=wo(i);n.url=r}return e||(t.images[this.uuid]=n),n}};hf=0,Eo=new H,fi=class s extends zn{constructor(t=s.DEFAULT_IMAGE,e=s.DEFAULT_MAPPING,n=as,i=as,r=Tn,o=Xn,l=Yn,c=kr,a=s.DEFAULT_ANISOTROPY,h=Ma){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:hf++}),this.uuid=ys(),this.name="",this.source=new yr(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=o,this.anisotropy=a,this.format=l,this.internalFormat=null,this.type=c,this.offset=new Ct(0,0),this.repeat=new Ct(1,1),this.center=new Ct(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Mt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Eo).x}get height(){return this.source.getSize(Eo).y}get depth(){return this.source.getSize(Eo).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Jt(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Jt(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==va)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Oi:t.x=t.x-Math.floor(t.x);break;case as:t.x=t.x<0?0:1;break;case Qo:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Oi:t.y=t.y-Math.floor(t.y);break;case as:t.y=t.y<0?0:1;break;case Qo:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};fi.DEFAULT_IMAGE=null;fi.DEFAULT_MAPPING=va;fi.DEFAULT_ANISOTROPY=1;te=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*i+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*i+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*i+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*i+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){let e=St(t.w,-1,1);this.w=2*Math.acos(e);let n=Math.sqrt(1-e*e);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r,c=t.elements,a=c[0],h=c[4],u=c[8],f=c[1],p=c[5],d=c[9],m=c[2],g=c[6],x=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-m)<.01&&Math.abs(d-g)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+m)<.1&&Math.abs(d+g)<.1&&Math.abs(a+p+x-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let y=(a+1)/2,_=(p+1)/2,M=(x+1)/2,b=(h+f)/4,S=(u+m)/4,E=(d+g)/4;return y>_&&y>M?y<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(y),i=b/n,r=S/n):_>M?_<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(_),n=b/i,r=E/i):M<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(M),n=S/r,i=E/r),this.set(n,i,r,e),this}let v=Math.sqrt((g-d)*(g-d)+(u-m)*(u-m)+(f-h)*(f-h));return Math.abs(v)<.001&&(v=1),this.x=(g-d)/v,this.y=(u-m)/v,this.z=(f-h)/v,this.w=Math.acos((a+p+x-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=St(this.x,t.x,e.x),this.y=St(this.y,t.y,e.y),this.z=St(this.z,t.z,e.z),this.w=St(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=St(this.x,t,e),this.y=St(this.y,t,e),this.z=St(this.z,t,e),this.w=St(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(St(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},ne=class s{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,r,o,l,c,a,h,u,f,p,d,m,g){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,o,l,c,a,h,u,f,p,d,m,g)}set(t,e,n,i,r,o,l,c,a,h,u,f,p,d,m,g){let x=this.elements;return x[0]=t,x[4]=e,x[8]=n,x[12]=i,x[1]=r,x[5]=o,x[9]=l,x[13]=c,x[2]=a,x[6]=h,x[10]=u,x[14]=f,x[3]=p,x[7]=d,x[11]=m,x[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new s().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/Ri.setFromMatrixColumn(t,0).length(),r=1/Ri.setFromMatrixColumn(t,1).length(),o=1/Ri.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,r=t.z,o=Math.cos(n),l=Math.sin(n),c=Math.cos(i),a=Math.sin(i),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let f=o*h,p=o*u,d=l*h,m=l*u;e[0]=c*h,e[4]=-c*u,e[8]=a,e[1]=p+d*a,e[5]=f-m*a,e[9]=-l*c,e[2]=m-f*a,e[6]=d+p*a,e[10]=o*c}else if(t.order==="YXZ"){let f=c*h,p=c*u,d=a*h,m=a*u;e[0]=f+m*l,e[4]=d*l-p,e[8]=o*a,e[1]=o*u,e[5]=o*h,e[9]=-l,e[2]=p*l-d,e[6]=m+f*l,e[10]=o*c}else if(t.order==="ZXY"){let f=c*h,p=c*u,d=a*h,m=a*u;e[0]=f-m*l,e[4]=-o*u,e[8]=d+p*l,e[1]=p+d*l,e[5]=o*h,e[9]=m-f*l,e[2]=-o*a,e[6]=l,e[10]=o*c}else if(t.order==="ZYX"){let f=o*h,p=o*u,d=l*h,m=l*u;e[0]=c*h,e[4]=d*a-p,e[8]=f*a+m,e[1]=c*u,e[5]=m*a+f,e[9]=p*a-d,e[2]=-a,e[6]=l*c,e[10]=o*c}else if(t.order==="YZX"){let f=o*c,p=o*a,d=l*c,m=l*a;e[0]=c*h,e[4]=m-f*u,e[8]=d*u+p,e[1]=u,e[5]=o*h,e[9]=-l*h,e[2]=-a*h,e[6]=p*u+d,e[10]=f-m*u}else if(t.order==="XZY"){let f=o*c,p=o*a,d=l*c,m=l*a;e[0]=c*h,e[4]=-u,e[8]=a*h,e[1]=f*u+m,e[5]=o*h,e[9]=p*u-d,e[2]=d*u-p,e[6]=l*h,e[10]=m*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(uf,t,ff)}lookAt(t,e,n){let i=this.elements;return Te.subVectors(t,e),Te.lengthSq()===0&&(Te.z=1),Te.normalize(),Un.crossVectors(n,Te),Un.lengthSq()===0&&(Math.abs(n.z)===1?Te.x+=1e-4:Te.z+=1e-4,Te.normalize(),Un.crossVectors(n,Te)),Un.normalize(),Vs.crossVectors(Te,Un),i[0]=Un.x,i[4]=Vs.x,i[8]=Te.x,i[1]=Un.y,i[5]=Vs.y,i[9]=Te.y,i[2]=Un.z,i[6]=Vs.z,i[10]=Te.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,o=n[0],l=n[4],c=n[8],a=n[12],h=n[1],u=n[5],f=n[9],p=n[13],d=n[2],m=n[6],g=n[10],x=n[14],v=n[3],y=n[7],_=n[11],M=n[15],b=i[0],S=i[4],E=i[8],T=i[12],L=i[1],A=i[5],P=i[9],I=i[13],D=i[2],R=i[6],B=i[10],C=i[14],k=i[3],z=i[7],V=i[11],F=i[15];return r[0]=o*b+l*L+c*D+a*k,r[4]=o*S+l*A+c*R+a*z,r[8]=o*E+l*P+c*B+a*V,r[12]=o*T+l*I+c*C+a*F,r[1]=h*b+u*L+f*D+p*k,r[5]=h*S+u*A+f*R+p*z,r[9]=h*E+u*P+f*B+p*V,r[13]=h*T+u*I+f*C+p*F,r[2]=d*b+m*L+g*D+x*k,r[6]=d*S+m*A+g*R+x*z,r[10]=d*E+m*P+g*B+x*V,r[14]=d*T+m*I+g*C+x*F,r[3]=v*b+y*L+_*D+M*k,r[7]=v*S+y*A+_*R+M*z,r[11]=v*E+y*P+_*B+M*V,r[15]=v*T+y*I+_*C+M*F,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],o=t[1],l=t[5],c=t[9],a=t[13],h=t[2],u=t[6],f=t[10],p=t[14],d=t[3],m=t[7],g=t[11],x=t[15],v=c*p-a*f,y=l*p-a*u,_=l*f-c*u,M=o*p-a*h,b=o*f-c*h,S=o*u-l*h;return e*(m*v-g*y+x*_)-n*(d*v-g*M+x*b)+i*(d*y-m*M+x*S)-r*(d*_-m*b+g*S)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[1],o=t[5],l=t[9],c=t[2],a=t[6],h=t[10];return e*(o*h-l*a)-n*(r*h-l*c)+i*(r*a-o*c)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],o=t[4],l=t[5],c=t[6],a=t[7],h=t[8],u=t[9],f=t[10],p=t[11],d=t[12],m=t[13],g=t[14],x=t[15],v=e*l-n*o,y=e*c-i*o,_=e*a-r*o,M=n*c-i*l,b=n*a-r*l,S=i*a-r*c,E=h*m-u*d,T=h*g-f*d,L=h*x-p*d,A=u*g-f*m,P=u*x-p*m,I=f*x-p*g,D=v*I-y*P+_*A+M*L-b*T+S*E;if(D===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let R=1/D;return t[0]=(l*I-c*P+a*A)*R,t[1]=(i*P-n*I-r*A)*R,t[2]=(m*S-g*b+x*M)*R,t[3]=(f*b-u*S-p*M)*R,t[4]=(c*L-o*I-a*T)*R,t[5]=(e*I-i*L+r*T)*R,t[6]=(g*_-d*S-x*y)*R,t[7]=(h*S-f*_+p*y)*R,t[8]=(o*P-l*L+a*E)*R,t[9]=(n*L-e*P-r*E)*R,t[10]=(d*b-m*_+x*v)*R,t[11]=(u*_-h*b-p*v)*R,t[12]=(l*T-o*A-c*E)*R,t[13]=(e*A-n*T+i*E)*R,t[14]=(m*y-d*M-g*v)*R,t[15]=(h*M-u*y+f*v)*R,this}scale(t){let e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),r=1-n,o=t.x,l=t.y,c=t.z,a=r*o,h=r*l;return this.set(a*o+n,a*l-i*c,a*c+i*l,0,a*l+i*c,h*l+n,h*c-i*o,0,a*c-i*l,h*c+i*o,r*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,o){return this.set(1,n,r,0,t,1,o,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,r=e._x,o=e._y,l=e._z,c=e._w,a=r+r,h=o+o,u=l+l,f=r*a,p=r*h,d=r*u,m=o*h,g=o*u,x=l*u,v=c*a,y=c*h,_=c*u,M=n.x,b=n.y,S=n.z;return i[0]=(1-(m+x))*M,i[1]=(p+_)*M,i[2]=(d-y)*M,i[3]=0,i[4]=(p-_)*b,i[5]=(1-(f+x))*b,i[6]=(g+v)*b,i[7]=0,i[8]=(d+y)*S,i[9]=(g-v)*S,i[10]=(1-(f+m))*S,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let o=Ri.set(i[0],i[1],i[2]).length(),l=Ri.set(i[4],i[5],i[6]).length(),c=Ri.set(i[8],i[9],i[10]).length();r<0&&(o=-o),qe.copy(this);let a=1/o,h=1/l,u=1/c;return qe.elements[0]*=a,qe.elements[1]*=a,qe.elements[2]*=a,qe.elements[4]*=h,qe.elements[5]*=h,qe.elements[6]*=h,qe.elements[8]*=u,qe.elements[9]*=u,qe.elements[10]*=u,e.setFromRotationMatrix(qe),n.x=o,n.y=l,n.z=c,this}makePerspective(t,e,n,i,r,o,l=cs,c=!1){let a=this.elements,h=2*r/(e-t),u=2*r/(n-i),f=(e+t)/(e-t),p=(n+i)/(n-i),d,m;if(c)d=r/(o-r),m=o*r/(o-r);else if(l===cs)d=-(o+r)/(o-r),m=-2*o*r/(o-r);else if(l===aa)d=-o/(o-r),m=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+l);return a[0]=h,a[4]=0,a[8]=f,a[12]=0,a[1]=0,a[5]=u,a[9]=p,a[13]=0,a[2]=0,a[6]=0,a[10]=d,a[14]=m,a[3]=0,a[7]=0,a[11]=-1,a[15]=0,this}makeOrthographic(t,e,n,i,r,o,l=cs,c=!1){let a=this.elements,h=2/(e-t),u=2/(n-i),f=-(e+t)/(e-t),p=-(n+i)/(n-i),d,m;if(c)d=1/(o-r),m=o/(o-r);else if(l===cs)d=-2/(o-r),m=-(o+r)/(o-r);else if(l===aa)d=-1/(o-r),m=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+l);return a[0]=h,a[4]=0,a[8]=0,a[12]=f,a[1]=0,a[5]=u,a[9]=0,a[13]=p,a[2]=0,a[6]=0,a[10]=d,a[14]=m,a[3]=0,a[7]=0,a[11]=0,a[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Ri=new H,qe=new ne,uf=new H(0,0,0),ff=new H(1,1,1),Un=new H,Vs=new H,Te=new H,el=new ne,nl=new ke,en=class s{constructor(t=0,e=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,r=i[0],o=i[4],l=i[8],c=i[1],a=i[5],h=i[9],u=i[2],f=i[6],p=i[10];switch(e){case"XYZ":this._y=Math.asin(St(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(f,a),this._z=0);break;case"YXZ":this._x=Math.asin(-St(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(l,p),this._z=Math.atan2(c,a)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(St(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-o,a)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-St(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,p),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-o,a));break;case"YZX":this._z=Math.asin(St(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,a),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(l,p));break;case"XZY":this._z=Math.asin(-St(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,a),this._y=Math.atan2(l,r)):(this._x=Math.atan2(-h,p),this._y=0);break;default:Jt("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return el.makeRotationFromQuaternion(t),this.setFromRotationMatrix(el,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return nl.setFromEuler(this),this.setFromQuaternion(nl,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};en.DEFAULT_ORDER="XYZ";_r=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},df=0,il=new H,Ci=new ke,xn=new ne,Ws=new H,is=new H,pf=new H,mf=new ke,sl=new H(1,0,0),rl=new H(0,1,0),ol=new H(0,0,1),al={type:"added"},gf={type:"removed"},Pi={type:"childadded",child:null},To={type:"childremoved",child:null},Ao=!0,Ro=!0,di=class s extends zn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:df++}),this.uuid=ys(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let t=new H,e=new en,n=new ke,i=new H(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new ne},normalMatrix:{value:new Mt}}),this.matrix=new ne,this.matrixWorld=new ne,this.matrixAutoUpdate=Ao,this.matrixWorldAutoUpdate=Ro,this.matrixWorldNeedsUpdate=!1,this.layers=new _r,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Ci.setFromAxisAngle(t,e),this.quaternion.multiply(Ci),this}rotateOnWorldAxis(t,e){return Ci.setFromAxisAngle(t,e),this.quaternion.premultiply(Ci),this}rotateX(t){return this.rotateOnAxis(sl,t)}rotateY(t){return this.rotateOnAxis(rl,t)}rotateZ(t){return this.rotateOnAxis(ol,t)}translateOnAxis(t,e){return il.copy(t).applyQuaternion(this.quaternion),this.position.add(il.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(sl,t)}translateY(t){return this.translateOnAxis(rl,t)}translateZ(t){return this.translateOnAxis(ol,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(xn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Ws.copy(t):Ws.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),is.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?xn.lookAt(is,Ws,this.up):xn.lookAt(Ws,is,this.up),this.quaternion.setFromRotationMatrix(xn),i&&(xn.extractRotation(i.matrixWorld),Ci.setFromRotationMatrix(xn),this.quaternion.premultiply(Ci.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Ht("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(al),Pi.child=t,this.dispatchEvent(Pi),Pi.child=null):Ht("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(gf),To.child=t,this.dispatchEvent(To),To.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),xn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),xn.multiply(t.parent.matrixWorld)),t.applyMatrix4(xn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(al),Pi.child=t,this.dispatchEvent(Pi),Pi.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(is,t,pf),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(is,mf,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*i,r[13]+=n-r[1]*e-r[5]*n-r[9]*i,r[14]+=i-r[2]*e-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let o=0,l=r.length;o<l;o++)r[o].updateWorldMatrix(!1,!0,n)}return n}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,i.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(i.count=this.count),this.isInstancedMesh&&(i.type="InstancedMesh",i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(i.morphTexture=this.morphTexture.toJSON(t))),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(l=>({...l,boundingBox:l.boundingBox?l.boundingBox.toJSON():void 0,boundingSphere:l.boundingSphere?l.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(l=>({...l})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(l,c){return l[c.uuid]===void 0&&(l[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);let l=this.geometry.parameters;if(l!==void 0&&l.shapes!==void 0){let c=l.shapes;if(Array.isArray(c))for(let a=0,h=c.length;a<h;a++){let u=c[a];r(t.shapes,u)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let l=[];for(let c=0,a=this.material.length;c<a;c++)l.push(r(t.materials,this.material[c]));i.material=l}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let l=0;l<this.children.length;l++)i.children.push(this.children[l].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let l=0;l<this.animations.length;l++){let c=this.animations[l];i.animations.push(r(t.animations,c))}}if(e){let l=o(t.geometries),c=o(t.materials),a=o(t.textures),h=o(t.images),u=o(t.shapes),f=o(t.skeletons),p=o(t.animations),d=o(t.nodes);l.length>0&&(n.geometries=l),c.length>0&&(n.materials=c),a.length>0&&(n.textures=a),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),p.length>0&&(n.animations=p),d.length>0&&(n.nodes=d)}return n.object=i,n;function o(l){let c=[];for(let a in l){let h=l[a];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return On('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Ao}static set DEFAULT_MATRIX_AUTO_UPDATE(t){On('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Ao=t}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return On('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Ro}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(t){On('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Ro=t}};di.DEFAULT_UP=new H(0,1,0);nn=class extends di{constructor(){super(),this.isGroup=!0,this.type="Group"}},Nl={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Xe={h:0,s:0,l:0},ci={h:0,s:0,l:0};Nt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Be){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Ue.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=Ue.workingColorSpace){return this.r=t,this.g=e,this.b=n,Ue.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=Ue.workingColorSpace){if(t=rf(t,1),e=St(e,0,1),n=St(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=Co(o,r,t+1/3),this.g=Co(o,r,t),this.b=Co(o,r,t-1/3)}return Ue.colorSpaceToWorking(this,i),this}setStyle(t,e=Be){function n(r){r!==void 0&&parseFloat(r)<1&&Jt("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=i[1],l=i[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Jt("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=i[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);Jt("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Be){let n=Nl[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Jt("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Sn(t.r),this.g=Sn(t.g),this.b=Sn(t.b),this}copyLinearToSRGB(t){return this.r=ki(t.r),this.g=ki(t.g),this.b=ki(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Be){return Ue.workingToColorSpace(de.copy(this),t),Math.round(St(de.r*255,0,255))*65536+Math.round(St(de.g*255,0,255))*256+Math.round(St(de.b*255,0,255))}getHexString(t=Be){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Ue.workingColorSpace){Ue.workingToColorSpace(de.copy(this),e);let n=de.r,i=de.g,r=de.b,o=Math.max(n,i,r),l=Math.min(n,i,r),c,a,h=(l+o)/2;if(l===o)c=0,a=0;else{let u=o-l;switch(a=h<=.5?u/(o+l):u/(2-o-l),o){case n:c=(i-r)/u+(i<r?6:0);break;case i:c=(r-n)/u+2;break;case r:c=(n-i)/u+4;break}c/=6}return t.h=c,t.s=a,t.l=h,t}getRGB(t,e=Ue.workingColorSpace){return Ue.workingToColorSpace(de.copy(this),e),t.r=de.r,t.g=de.g,t.b=de.b,t}getStyle(t=Be){Ue.workingToColorSpace(de.copy(this),t);let e=de.r,n=de.g,i=de.b;return t!==Be?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(Xe),this.setHSL(Xe.h+t,Xe.s+e,Xe.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Xe),t.getHSL(ci),Xe.s===0&&(Xe.h=ci.h),ci.s===0&&(ci.h=Xe.h);let n=Mo(Xe.h,ci.h,e),i=Mo(Xe.s,ci.s,e),r=Mo(Xe.l,ci.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},de=new Nt;Nt.NAMES=Nl;Ye=new H,yn=new H,Po=new H,_n=new H,Ii=new H,Li=new H,cl=new H,Io=new H,Lo=new H,Do=new H,No=new te,Fo=new te,Uo=new te,hs=class s{constructor(t=new H,e=new H,n=new H){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,i){i.subVectors(n,e),Ye.subVectors(t,e),i.cross(Ye);let r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(t,e,n,i,r){Ye.subVectors(i,e),yn.subVectors(n,e),Po.subVectors(t,e);let o=Ye.dot(Ye),l=Ye.dot(yn),c=Ye.dot(Po),a=yn.dot(yn),h=yn.dot(Po),u=o*a-l*l;if(u===0)return r.set(0,0,0),null;let f=1/u,p=(a*c-l*h)*f,d=(o*h-l*c)*f;return r.set(1-p-d,d,p)}static containsPoint(t,e,n,i){return this.getBarycoord(t,e,n,i,_n)===null?!1:_n.x>=0&&_n.y>=0&&_n.x+_n.y<=1}static getInterpolation(t,e,n,i,r,o,l,c){return this.getBarycoord(t,e,n,i,_n)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,_n.x),c.addScaledVector(o,_n.y),c.addScaledVector(l,_n.z),c)}static getInterpolatedAttribute(t,e,n,i,r,o){return No.setScalar(0),Fo.setScalar(0),Uo.setScalar(0),No.fromBufferAttribute(t,e),Fo.fromBufferAttribute(t,n),Uo.fromBufferAttribute(t,i),o.setScalar(0),o.addScaledVector(No,r.x),o.addScaledVector(Fo,r.y),o.addScaledVector(Uo,r.z),o}static isFrontFacing(t,e,n,i){return Ye.subVectors(n,e),yn.subVectors(t,e),Ye.cross(yn).dot(i)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,i){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[i]),this}setFromAttributeAndIndices(t,e,n,i){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,i),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Ye.subVectors(this.c,this.b),yn.subVectors(this.a,this.b),Ye.cross(yn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return s.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return s.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,i,r){return s.getInterpolation(t,this.a,this.b,this.c,e,n,i,r)}containsPoint(t){return s.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return s.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,i=this.b,r=this.c,o,l;Ii.subVectors(i,n),Li.subVectors(r,n),Io.subVectors(t,n);let c=Ii.dot(Io),a=Li.dot(Io);if(c<=0&&a<=0)return e.copy(n);Lo.subVectors(t,i);let h=Ii.dot(Lo),u=Li.dot(Lo);if(h>=0&&u<=h)return e.copy(i);let f=c*u-h*a;if(f<=0&&c>=0&&h<=0&&c-h>0)return o=c/(c-h),e.copy(n).addScaledVector(Ii,o);Do.subVectors(t,r);let p=Ii.dot(Do),d=Li.dot(Do);if(d>=0&&p<=d)return e.copy(r);let m=p*a-c*d;if(m<=0&&a>=0&&d<=0)return l=a/(a-d),e.copy(n).addScaledVector(Li,l);let g=h*d-p*u;if(g<=0&&u-h>=0&&p-d>=0)return cl.subVectors(r,i),l=(u-h)/(u-h+(p-d)),e.copy(i).addScaledVector(cl,l);let x=1/(g+m+f);return o=m*x,l=f*x,e.copy(n).addScaledVector(Ii,o).addScaledVector(Li,l)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},sn=class{constructor(t=new H(1/0,1/0,1/0),e=new H(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Ke.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Ke.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Ke.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let o=0,l=r.count;o<l;o++)t.isMesh===!0?t.getVertexPosition(o,Ke):Ke.fromBufferAttribute(r,o),Ke.applyMatrix4(t.matrixWorld),this.expandByPoint(Ke);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),qs.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),qs.copy(n.boundingBox)),qs.applyMatrix4(t.matrixWorld),this.union(qs)}let i=t.children;for(let r=0,o=i.length;r<o;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return t.isEmpty()?!1:(this.clampPoint(t.center,Ke),Ke.distanceToSquared(t.center)<=t.radius*t.radius)}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty()||(this.getCenter(ss),Xs.subVectors(this.max,ss),Di.subVectors(t.a,ss),Ni.subVectors(t.b,ss),Fi.subVectors(t.c,ss),!Bo(xf,Di,Ni,Fi,Xs)))return!1;Bn.subVectors(Ni,Di),kn.subVectors(Fi,Ni),li.subVectors(Di,Fi);let e=[0,-Bn.z,Bn.y,0,-kn.z,kn.y,0,-li.z,li.y,Bn.z,0,-Bn.x,kn.z,0,-kn.x,li.z,0,-li.x,-Bn.y,Bn.x,0,-kn.y,kn.x,0,-li.y,li.x,0];return Bo(e,Di,Ni,Fi,Xs)?(Ys.crossVectors(Bn,kn),e=[Ys.x,Ys.y,Ys.z],Bo(e,Di,Ni,Fi,Xs)):!1}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Ke).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Ke).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(vn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),vn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),vn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),vn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),vn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),vn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),vn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),vn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(vn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},vn=[new H,new H,new H,new H,new H,new H,new H,new H],Ke=new H,qs=new sn,Di=new H,Ni=new H,Fi=new H,Bn=new H,kn=new H,li=new H,ss=new H,Xs=new H,Ys=new H,hi=new H,xf=[1,0,0,0,1,0,0,0,1];ee=new H,Ks=new Ct,yf=0,Pt=class extends zn{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:yf++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Ll,this.updateRanges=[],this.gpuType=Rl,this.version=0,this._normalizationScale=t!==void 0?ba(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Ks.fromBufferAttribute(this,e),Ks.applyMatrix3(t),this.setXY(e,Ks.x,Ks.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)ee.fromBufferAttribute(this,e),ee.applyMatrix3(t),this.setXYZ(e,ee.x,ee.y,ee.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)ee.fromBufferAttribute(this,e),ee.applyMatrix4(t),this.setXYZ(e,ee.x,ee.y,ee.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)ee.fromBufferAttribute(this,e),ee.applyNormalMatrix(t),this.setXYZ(e,ee.x,ee.y,ee.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)ee.fromBufferAttribute(this,e),ee.transformDirection(t),this.setXYZ(e,ee.x,ee.y,ee.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):of(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):af(t,this.array)}},wn=class extends Pt{constructor(t,e,n){super(new Uint16Array(t),e,n)}},vr=class extends Pt{constructor(t,e,n){super(new Uint32Array(t),e,n)}},vt=class extends Pt{constructor(t,e,n){super(new Float32Array(t),e,n)}},_f=new sn,rs=new H,ko=new H,pi=class{constructor(t=new H,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):_f.setFromPoints(t).getCenter(n);let i=0;for(let r=0,o=t.length;r<o;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return this.radius>=0&&t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){if(this.isEmpty()||t.isEmpty())return!1;let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;rs.subVectors(t,this.center);let e=rs.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(rs,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(ko.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(rs.copy(t.center).add(ko)),this.expandByPoint(rs.copy(t.center).sub(ko))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},vf=0,Fe=new ne,Oo=new di,Ui=new H,Ae=new sn,os=new sn,tn=new H,Zs=new H,Js=new H,Gt=class s extends zn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:vf++}),this.uuid=ys(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Qu(t)?vr:wn)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Mt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Fe.makeRotationFromQuaternion(t),this.applyMatrix4(Fe),this}rotateX(t){return Fe.makeRotationX(t),this.applyMatrix4(Fe),this}rotateY(t){return Fe.makeRotationY(t),this.applyMatrix4(Fe),this}rotateZ(t){return Fe.makeRotationZ(t),this.applyMatrix4(Fe),this}translate(t,e,n){return Fe.makeTranslation(t,e,n),this.applyMatrix4(Fe),this}scale(t,e,n){return Fe.makeScale(t,e,n),this.applyMatrix4(Fe),this}lookAt(t){return Oo.lookAt(t),Oo.updateMatrix(),this.applyMatrix4(Oo.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ui).negate(),this.translate(Ui.x,Ui.y,Ui.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,r=t.length;i<r;i++){let o=t[i];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new vt(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&Jt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new sn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ht("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new H(-1/0,-1/0,-1/0),new H(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let r=e[n];Ae.setFromBufferAttribute(r),this.morphTargetsRelative?(Zs.addVectors(this.boundingBox.min,Ae.min),Js.addVectors(this.boundingBox.max,Ae.max),this.boundingBox.expandByPoint(Zs),this.boundingBox.expandByPoint(Js)):(this.boundingBox.expandByPoint(Ae.min),this.boundingBox.expandByPoint(Ae.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ht('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new pi);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ht("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new H,1/0);return}if(t){let n=this.boundingSphere.center;if(Ae.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let l=e[r];os.setFromBufferAttribute(l),this.morphTargetsRelative?(Zs.addVectors(Ae.min,os.min),Js.addVectors(Ae.max,os.max),Ae.expandByPoint(Zs),Ae.expandByPoint(Js)):(Ae.expandByPoint(os.min),Ae.expandByPoint(os.max))}Ae.getCenter(n);let i=0;for(let r=0,o=t.count;r<o;r++)tn.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(tn));if(e)for(let r=0,o=e.length;r<o;r++){let l=e[r],c=this.morphTargetsRelative;for(let a=0,h=l.count;a<h;a++)tn.fromBufferAttribute(l,a),c&&(Ui.fromBufferAttribute(t,a),tn.add(Ui)),i=Math.max(i,n.distanceToSquared(tn))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&Ht('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Ht("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,r=e.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==n.count)&&(o=new Pt(new Float32Array(4*n.count),4),this.setAttribute("tangent",o));let l=[],c=[],a=new Uint8Array(n.count);for(let T=0;T<n.count;T++)l[T]=new H,c[T]=new H;let h=new H,u=new H,f=new H,p=new Ct,d=new Ct,m=new Ct,g=new H,x=new H;function v(T,L,A){a[T]=a[L]=a[A]=1,h.fromBufferAttribute(n,T),u.fromBufferAttribute(n,L),f.fromBufferAttribute(n,A),p.fromBufferAttribute(r,T),d.fromBufferAttribute(r,L),m.fromBufferAttribute(r,A),u.sub(h),f.sub(h),d.sub(p),m.sub(p);let P=1/(d.x*m.y-m.x*d.y);isFinite(P)&&(g.copy(u).multiplyScalar(m.y).addScaledVector(f,-d.y).multiplyScalar(P),x.copy(f).multiplyScalar(d.x).addScaledVector(u,-m.x).multiplyScalar(P),l[T].add(g),l[L].add(g),l[A].add(g),c[T].add(x),c[L].add(x),c[A].add(x))}let y=this.groups;y.length===0&&(y=[{start:0,count:t.count}]);for(let T=0,L=y.length;T<L;++T){let A=y[T],P=A.start,I=A.count;for(let D=P,R=Math.min(t.count,P+I);D<R;D+=3)v(t.getX(D+0),t.getX(D+1),t.getX(D+2))}let _=new H,M=new H,b=new H,S=new H;function E(T){b.fromBufferAttribute(i,T),S.copy(b);let L=l[T];_.copy(L),_.sub(b.multiplyScalar(b.dot(L))).normalize(),_.lengthSq()===0&&(Math.abs(S.x)<.9?_.set(1,0,0):_.set(0,1,0),_.crossVectors(S,_).normalize()),M.crossVectors(S,L);let P=M.dot(c[T])<0?-1:1;o.setXYZW(T,_.x,_.y,_.z,P)}for(let T=0,L=n.count;T<L;++T)a[T]&&E(T);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new Pt(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,p=n.count;f<p;f++)n.setXYZ(f,0,0,0);let i=new H,r=new H,o=new H,l=new H,c=new H,a=new H,h=new H,u=new H;if(t)for(let f=0,p=t.count;f<p;f+=3){let d=t.getX(f+0),m=t.getX(f+1),g=t.getX(f+2);i.fromBufferAttribute(e,d),r.fromBufferAttribute(e,m),o.fromBufferAttribute(e,g),h.subVectors(o,r),u.subVectors(i,r),h.cross(u),l.fromBufferAttribute(n,d),c.fromBufferAttribute(n,m),a.fromBufferAttribute(n,g),l.add(h),c.add(h),a.add(h),n.setXYZ(d,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z),n.setXYZ(g,a.x,a.y,a.z)}else for(let f=0,p=e.count;f<p;f+=3)i.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),o.fromBufferAttribute(e,f+2),h.subVectors(o,r),u.subVectors(i,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)tn.fromBufferAttribute(t,e),tn.normalize(),t.setXYZ(e,tn.x,tn.y,tn.z)}toNonIndexed(){function t(l,c){let a=l.array,h=l.itemSize,u=l.normalized,f=new a.constructor(c.length*h),p=0,d=0;for(let m=0,g=c.length;m<g;m++){l.isInterleavedBufferAttribute?p=c[m]*l.data.stride+l.offset:p=c[m]*h;for(let x=0;x<h;x++)f[d++]=a[p++]}return new Pt(f,h,u)}if(this.index===null)return Jt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new s,n=this.index.array,i=this.attributes;for(let l in i){let c=i[l],a=t(c,n);e.setAttribute(l,a)}let r=this.morphAttributes;for(let l in r){let c=[],a=r[l];for(let h=0,u=a.length;h<u;h++){let f=a[h],p=t(f,n);c.push(p)}e.morphAttributes[l]=c}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let l=0,c=o.length;l<c;l++){let a=o[l];e.addGroup(a.start,a.count,a.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let a in c)c[a]!==void 0&&(t[a]=c[a]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let a=n[c];t.data.attributes[c]=a.toJSON(t.data)}let i={},r=!1;for(let c in this.morphAttributes){let a=this.morphAttributes[c],h=[];for(let u=0,f=a.length;u<f;u++){let p=a[u];h.push(p.toJSON(t.data))}h.length>0&&(i[c]=h,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let l=this.boundingSphere;return l!==null&&(t.data.boundingSphere=l.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let a in i){let h=i[a];this.setAttribute(a,h.clone(e))}let r=t.morphAttributes;for(let a in r){let h=[],u=r[a];for(let f=0,p=u.length;f<p;f++)h.push(u[f].clone(e));this.morphAttributes[a]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let a=0,h=o.length;a<h;a++){let u=o[a];this.addGroup(u.start,u.count,u.materialIndex)}let l=t.boundingBox;l!==null&&(this.boundingBox=l.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},zo=new H,Mf=new H,bf=new Mt,Mr=class{constructor(t=new H(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let i=zo.subVectors(n,e).cross(Mf.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let i=t.delta(zo),r=this.normal.dot(i);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let o=-(t.start.dot(this.normal)+this.constant)/r;return n===!0&&(o<0||o>1)?null:e.copy(t.start).addScaledVector(i,o)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||bf.getNormalMatrix(t),i=this.coplanarPoint(zo).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},Sf=0,En=class extends zn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Sf++}),this.uuid=ys(),this.name="",this.type="Material",this.blending=Sl,this.side=Fr,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=wl,this.blendDst=fa,this.blendEquation=ua,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Nt(0,0,0),this.blendAlpha=0,this.depthFunc=pr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Il,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=dr,this.stencilZFail=dr,this.stencilZPass=dr,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){Jt(`Material: parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Jt(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector2&&n&&n.isVector2||i&&i.isEuler&&n&&n.isEuler||i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){let o=[];for(let l in r){let c=r[l];delete c.metadata,o.push(c)}return o}if(e){let r=i(t.textures),o=i(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new Nt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance===null?1/0:t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new Mr().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Ct().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Ct().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let i=e.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},Mn=new H,Ho=new H,$s=new H,js=new H,br=class{constructor(t=new H,e=new H(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Mn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Mn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Mn.copy(this.origin).addScaledVector(this.direction,e),Mn.distanceToSquared(t))}distanceSqToSegment(t,e,n,i){Ho.copy(t).add(e).multiplyScalar(.5),$s.copy(e).sub(t).normalize(),js.copy(this.origin).sub(Ho);let r=t.distanceTo(e)*.5,o=-this.direction.dot($s),l=js.dot(this.direction),c=-js.dot($s),a=js.lengthSq(),h=Math.abs(1-o*o),u,f,p,d;if(h>0)if(u=o*c-l,f=o*l-c,d=r*h,u>=0)if(f>=-d)if(f<=d){let m=1/h;u*=m,f*=m,p=u*(u+o*f+2*l)+f*(o*u+f+2*c)+a}else f=r,u=Math.max(0,-(o*f+l)),p=-u*u+f*(f+2*c)+a;else f=-r,u=Math.max(0,-(o*f+l)),p=-u*u+f*(f+2*c)+a;else f<=-d?(u=Math.max(0,-(-o*r+l)),f=u>0?-r:Math.min(Math.max(-r,-c),r),p=-u*u+f*(f+2*c)+a):f<=d?(u=0,f=Math.min(Math.max(-r,-c),r),p=f*(f+2*c)+a):(u=Math.max(0,-(o*r+l)),f=u>0?r:Math.min(Math.max(-r,-c),r),p=-u*u+f*(f+2*c)+a);else f=o>0?-r:r,u=Math.max(0,-(o*f+l)),p=-u*u+f*(f+2*c)+a;return n&&n.copy(this.origin).addScaledVector(this.direction,u),i&&i.copy(Ho).addScaledVector($s,f),p}intersectSphere(t,e){if(t.radius<0)return null;Mn.subVectors(t.center,this.origin);let n=Mn.dot(this.direction),i=Mn.dot(Mn)-n*n,r=t.radius*t.radius;if(i>r)return null;let o=Math.sqrt(r-i),l=n-o,c=n+o;return c<0?null:l<0?this.at(c,e):this.at(l,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,i,r,o,l,c,a=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return a>=0?(n=(t.min.x-f.x)*a,i=(t.max.x-f.x)*a):(n=(t.max.x-f.x)*a,i=(t.min.x-f.x)*a),h>=0?(r=(t.min.y-f.y)*h,o=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,o=(t.min.y-f.y)*h),n>o||r>i||((r>n||isNaN(n))&&(n=r),(o<i||isNaN(i))&&(i=o),u>=0?(l=(t.min.z-f.z)*u,c=(t.max.z-f.z)*u):(l=(t.max.z-f.z)*u,c=(t.min.z-f.z)*u),n>c||l>i)||((l>n||n!==n)&&(n=l),(c<i||i!==i)&&(i=c),i<0)?null:this.at(n>=0?n:i,e)}intersectsBox(t){return this.intersectBox(t,Mn)!==null}intersectTriangle(t,e,n,i,r){let o=this.origin,l=this.direction,c=l.x,a=l.y,h=l.z,u=t.x-o.x,f=t.y-o.y,p=t.z-o.z,d=e.x-o.x,m=e.y-o.y,g=e.z-o.z,x=n.x-o.x,v=n.y-o.y,y=n.z-o.z,_=Math.abs(c),M=Math.abs(a),b=Math.abs(h),S,E,T,L,A,P,I,D,R,B,C,k;if(_>=M&&_>=b?(T=c,P=u,R=d,k=x,c>=0?(S=a,E=h,L=f,A=p,I=m,D=g,B=v,C=y):(S=h,E=a,L=p,A=f,I=g,D=m,B=y,C=v)):M>=b?(T=a,P=f,R=m,k=v,a>=0?(S=h,E=c,L=p,A=u,I=g,D=d,B=y,C=x):(S=c,E=h,L=u,A=p,I=d,D=g,B=x,C=y)):(T=h,P=p,R=g,k=y,h>=0?(S=c,E=a,L=u,A=f,I=d,D=m,B=x,C=v):(S=a,E=c,L=f,A=u,I=m,D=d,B=v,C=x)),T===0)return null;let z=S/T,V=E/T,F=1/T,N=L-z*P,O=A-V*P,W=I-z*R,K=D-V*R,et=B-z*k,J=C-V*k,rt=et*K-J*W,ct=N*J-O*et,yt=W*O-K*N;if(i){if(rt<0||ct<0||yt<0)return null}else if((rt<0||ct<0||yt<0)&&(rt>0||ct>0||yt>0))return null;let ut=rt+ct+yt;if(ut===0)return null;let pt=F*(rt*P+ct*R+yt*k);return(ut>0?pt<0:pt>0)?null:this.at(pt/ut,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Sr=class extends En{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Nt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new en,this.combine=Br,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},ll=new ne,ui=new br,Qs=new pi,hl=new H,tr=new H,er=new H,nr=new H,ul=new H,fl=new H,dl=new H,ir=new Ct,sr=new Ct,rr=new Ct,Go=new te,or=new te,pl=new H,ar=new H,rn=class extends di{constructor(t=new Gt,e=new Sr){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this.count=t.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let i=e[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){let l=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[l]=r}}}}getVertexPosition(t,e){return this.getVertexAttribute("position",t,e)}getVertexAttribute(t,e,n){let i=this.geometry,r=i.attributes[t],o=i.morphAttributes[t],l=i.morphTargetsRelative;n.fromBufferAttribute(r,e);let c=this.morphTargetInfluences;if(o&&c){or.setScalar(0);for(let a=0,h=o.length;a<h;a++){let u=c[a];u!==0&&(Go.fromBufferAttribute(o[a],e),l?or.addScaledVector(Go,u):or.addScaledVector(Go.sub(n),u))}n.add(or)}return n}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Qs.copy(n.boundingSphere),Qs.applyMatrix4(r),ui.copy(t.ray).recast(t.near),!(Qs.containsPoint(ui.origin)===!1&&(ui.intersectSphere(Qs,hl)===null||ui.origin.distanceToSquared(hl)>(t.far-t.near)**2))&&(ll.copy(r).invert(),ui.copy(t.ray).applyMatrix4(ll),!(n.boundingBox!==null&&ui.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,ui)))}_computeIntersections(t,e,n){let i,r=this.geometry,o=this.material,l=r.index,c=r.attributes.position,a=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,p=r.drawRange;if(l!==null)if(Array.isArray(o))for(let d=0,m=f.length;d<m;d++){let g=f[d],x=o[g.materialIndex],v=Math.max(g.start,p.start),y=Math.min(l.count,Math.min(g.start+g.count,p.start+p.count));for(let _=v,M=y;_<M;_+=3){let b=l.getX(_),S=l.getX(_+1),E=l.getX(_+2);i=cr(this,x,t,n,a,h,u,b,S,E),i&&(i.faceIndex=Math.floor(_/3),i.face.materialIndex=g.materialIndex,e.push(i))}}else{let d=Math.max(0,p.start),m=Math.min(l.count,p.start+p.count);for(let g=d,x=m;g<x;g+=3){let v=l.getX(g),y=l.getX(g+1),_=l.getX(g+2);i=cr(this,o,t,n,a,h,u,v,y,_),i&&(i.faceIndex=Math.floor(g/3),e.push(i))}}else if(c!==void 0)if(Array.isArray(o))for(let d=0,m=f.length;d<m;d++){let g=f[d],x=o[g.materialIndex],v=Math.max(g.start,p.start),y=Math.min(c.count,Math.min(g.start+g.count,p.start+p.count));for(let _=v,M=y;_<M;_+=3){let b=_,S=_+1,E=_+2;i=cr(this,x,t,n,a,h,u,b,S,E),i&&(i.faceIndex=Math.floor(_/3),i.face.materialIndex=g.materialIndex,e.push(i))}}else{let d=Math.max(0,p.start),m=Math.min(c.count,p.start+p.count);for(let g=d,x=m;g<x;g+=3){let v=g,y=g+1,_=g+2;i=cr(this,o,t,n,a,h,u,v,y,_),i&&(i.faceIndex=Math.floor(g/3),e.push(i))}}}};on=class extends fi{constructor(t=null,e=1,n=1,i,r,o,l,c,a=ta,h=ta,u,f){super(null,o,l,c,a,h,i,r,u,f),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},mi=class extends Pt{constructor(t,e,n,i=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},us=class s extends Gt{constructor(t=1,e=1,n=1,i=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:o};let l=this;i=Math.floor(i),r=Math.floor(r),o=Math.floor(o);let c=[],a=[],h=[],u=[],f=0,p=0;d("z","y","x",-1,-1,n,e,t,o,r,0),d("z","y","x",1,-1,n,e,-t,o,r,1),d("x","z","y",1,1,t,n,e,i,o,2),d("x","z","y",1,-1,t,n,-e,i,o,3),d("x","y","z",1,-1,t,e,n,i,r,4),d("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(c),this.setAttribute("position",new vt(a,3)),this.setAttribute("normal",new vt(h,3)),this.setAttribute("uv",new vt(u,2));function d(m,g,x,v,y,_,M,b,S,E,T){let L=_/S,A=M/E,P=_/2,I=M/2,D=b/2,R=S+1,B=E+1,C=0,k=0,z=new H;for(let V=0;V<B;V++){let F=V*A-I;for(let N=0;N<R;N++){let O=N*L-P;z[m]=O*v,z[g]=F*y,z[x]=D,a.push(z.x,z.y,z.z),z[m]=0,z[g]=0,z[x]=b>0?1:-1,h.push(z.x,z.y,z.z),u.push(N/S),u.push(1-V/E),C+=1}}for(let V=0;V<E;V++)for(let F=0;F<S;F++){let N=f+F+R*V,O=f+F+R*(V+1),W=f+(F+1)+R*(V+1),K=f+(F+1)+R*V;c.push(N,O,K),c.push(O,W,K),k+=6}l.addGroup(p,k,T),p+=k,f+=C}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},fs=class s extends Gt{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};let r=[],o=[];l(i),a(n),h(),this.setAttribute("position",new vt(r,3)),this.setAttribute("normal",new vt(r.slice(),3)),this.setAttribute("uv",new vt(o,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function l(v){let y=new H,_=new H,M=new H;for(let b=0;b<e.length;b+=3)p(e[b+0],y),p(e[b+1],_),p(e[b+2],M),c(y,_,M,v)}function c(v,y,_,M){let b=M+1,S=[];for(let E=0;E<=b;E++){S[E]=[];let T=v.clone().lerp(_,E/b),L=y.clone().lerp(_,E/b),A=b-E;for(let P=0;P<=A;P++)P===0&&E===b?S[E][P]=T:S[E][P]=T.clone().lerp(L,P/A)}for(let E=0;E<b;E++)for(let T=0;T<2*(b-E)-1;T++){let L=Math.floor(T/2);T%2===0?(f(S[E][L+1]),f(S[E+1][L]),f(S[E][L])):(f(S[E][L+1]),f(S[E+1][L+1]),f(S[E+1][L]))}}function a(v){let y=new H;for(let _=0;_<r.length;_+=3)y.x=r[_+0],y.y=r[_+1],y.z=r[_+2],y.normalize().multiplyScalar(v),r[_+0]=y.x,r[_+1]=y.y,r[_+2]=y.z}function h(){let v=new H;for(let y=0;y<r.length;y+=3){v.x=r[y+0],v.y=r[y+1],v.z=r[y+2];let _=g(v)/2/Math.PI+.5,M=x(v)/Math.PI+.5;o.push(_,1-M)}d(),u()}function u(){for(let v=0;v<o.length;v+=6){let y=o[v+0],_=o[v+2],M=o[v+4],b=Math.max(y,_,M),S=Math.min(y,_,M);b>.9&&S<.1&&(y<.2&&(o[v+0]+=1),_<.2&&(o[v+2]+=1),M<.2&&(o[v+4]+=1))}}function f(v){r.push(v.x,v.y,v.z)}function p(v,y){let _=v*3;y.x=t[_+0],y.y=t[_+1],y.z=t[_+2]}function d(){let v=new H,y=new H,_=new H,M=new H,b=new Ct,S=new Ct,E=new Ct;for(let T=0,L=0;T<r.length;T+=9,L+=6){v.set(r[T+0],r[T+1],r[T+2]),y.set(r[T+3],r[T+4],r[T+5]),_.set(r[T+6],r[T+7],r[T+8]),b.set(o[L+0],o[L+1]),S.set(o[L+2],o[L+3]),E.set(o[L+4],o[L+5]),M.copy(v).add(y).add(_).divideScalar(3);let A=g(M);m(b,L+0,v,A),m(S,L+2,y,A),m(E,L+4,_,A)}}function m(v,y,_,M){M<0&&v.x===1&&(o[y]=v.x-1),_.x===0&&_.z===0&&(o[y]=M/2/Math.PI+.5)}function g(v){return Math.atan2(v.z,-v.x)}function x(v){return Math.atan2(-v.y,Math.sqrt(v.x*v.x+v.z*v.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.vertices,t.indices,t.radius,t.detail)}},wr=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Jt("Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,i=this.getPoint(0),r=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),r+=n.distanceTo(i),e.push(r),i=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),i=0,r=n.length,o;e?o=e:o=t*n[r-1];let l=0,c=r-1,a;for(;l<=c;)if(i=Math.floor(l+(c-l)/2),a=n[i]-o,a<0)l=i+1;else if(a>0)c=i-1;else{c=i;break}if(i=c,n[i]===o)return i/(r-1);let h=n[i],f=n[i+1]-h,p=(o-h)/f;return(i+p)/(r-1)}getTangent(t,e){let i=t-1e-4,r=t+1e-4;i<0&&(i=0),r>1&&(r=1);let o=this.getPoint(i),l=this.getPoint(r),c=e||(o.isVector2?new Ct:new H);return c.copy(l).sub(o).normalize(),c}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new H,i=[],r=[],o=[],l=new H,c=new ne;for(let p=0;p<=t;p++){let d=p/t;i[p]=this.getTangentAt(d,new H)}r[0]=new H,o[0]=new H;let a=Number.MAX_VALUE,h=Math.abs(i[0].x),u=Math.abs(i[0].y),f=Math.abs(i[0].z);h<=a&&(a=h,n.set(1,0,0)),u<=a&&(a=u,n.set(0,1,0)),f<=a&&n.set(0,0,1),l.crossVectors(i[0],n).normalize(),r[0].crossVectors(i[0],l),o[0].crossVectors(i[0],r[0]);for(let p=1;p<=t;p++){if(r[p]=r[p-1].clone(),o[p]=o[p-1].clone(),l.crossVectors(i[p-1],i[p]),l.length()>Number.EPSILON){l.normalize();let d=Math.acos(St(i[p-1].dot(i[p]),-1,1));r[p].applyMatrix4(c.makeRotationAxis(l,d))}o[p].crossVectors(i[p],r[p])}if(e===!0){let p=Math.acos(St(r[0].dot(r[t]),-1,1));p/=t,i[0].dot(l.crossVectors(r[0],r[t]))>0&&(p=-p);for(let d=1;d<=t;d++)r[d].applyMatrix4(c.makeRotationAxis(i[d],p*d)),o[d].crossVectors(i[d],r[d])}return{tangents:i,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};ml=new H,gl=new H,Vo=new Sa,Wo=new Sa,qo=new Sa,ds=class extends wr{constructor(t=[],e=!1,n="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=i}getPoint(t,e=new H){let n=e,i=this.points,r=i.length,o=(r-(this.closed?0:1))*t,l=Math.floor(o),c=o-l;this.closed?l+=l>0?0:(Math.floor(Math.abs(l)/r)+1)*r:c===0&&l===r-1&&(l=r-2,c=1);let a,h;this.closed||l>0?a=i[(l-1)%r]:(gl.subVectors(i[0],i[1]).add(i[0]),a=gl);let u=i[l%r],f=i[(l+1)%r];if(this.closed||l+2<r?h=i[(l+2)%r]:(ml.subVectors(i[r-1],i[r-2]).add(i[r-1]),h=ml),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,d=Math.pow(a.distanceToSquared(u),p),m=Math.pow(u.distanceToSquared(f),p),g=Math.pow(f.distanceToSquared(h),p);m<1e-4&&(m=1),d<1e-4&&(d=m),g<1e-4&&(g=m),Vo.initNonuniformCatmullRom(a.x,u.x,f.x,h.x,d,m,g),Wo.initNonuniformCatmullRom(a.y,u.y,f.y,h.y,d,m,g),qo.initNonuniformCatmullRom(a.z,u.z,f.z,h.z,d,m,g)}else this.curveType==="catmullrom"&&(Vo.initCatmullRom(a.x,u.x,f.x,h.x,this.tension),Wo.initCatmullRom(a.y,u.y,f.y,h.y,this.tension),qo.initCatmullRom(a.z,u.z,f.z,h.z,this.tension));return n.set(Vo.calc(c),Wo.calc(c),qo.calc(c)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(i.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let i=this.points[e];t.points.push(i.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(new H().fromArray(i))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}},Oe=class s extends fs{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,r,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new s(t.radius,t.detail)}},ps=class s extends fs{constructor(t=1,e=0){let n=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],i=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(n,i,t,e),this.type="OctahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new s(t.radius,t.detail)}};ms=class extends En{constructor(t){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new Nt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Nt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Pl,this.normalScale=new Ct(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new en,this.combine=Br,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.envMapIntensity=t.envMapIntensity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},zi=class extends En{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Cl,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}};Hn=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],r=e[n-1];n:{t:{let o;e:{i:if(!(t<i)){for(let l=n+2;;){if(i===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===l)break;if(r=i,i=e[++n],t<i)break t}o=e.length;break e}if(!(t>=r)){let l=e[1];t<l&&(n=2,r=l);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(i=r,r=e[--n-1],t>=r)break t}o=n,n=0;break e}break n}for(;n<o;){let l=n+o>>>1;t<e[l]?o=l:n=l+1}if(i=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=t*i;for(let o=0;o!==i;++o)e[o]=n[r+o];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Er=class extends Hn{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:na,endingEnd:na}}intervalChanged_(t,e,n){let i=this.parameterPositions,r=t-2,o=t+1,l=i[r],c=i[o];if(l===void 0)switch(this.getSettings_().endingStart){case ia:r=t,l=2*e-n;break;case sa:r=i.length-2,l=e+i[r]-i[r+1];break;default:r=t,l=n}if(c===void 0)switch(this.getSettings_().endingEnd){case ia:o=t,c=2*n-e;break;case sa:o=1,c=n+i[1]-i[0];break;default:o=t-1,c=e}let a=(n-e)*.5,h=this.valueSize;this._weightPrev=a/(e-l),this._weightNext=a/(c-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,l=this.valueSize,c=t*l,a=c-l,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,p=this._weightNext,d=(n-e)/(i-e),m=d*d,g=m*d,x=-f*g+2*f*m-f*d,v=(1+f)*g+(-1.5-2*f)*m+(-.5+f)*d+1,y=(-1-p)*g+(1.5+p)*m+.5*d,_=p*g-p*m;for(let M=0;M!==l;++M)r[M]=x*o[h+M]+v*o[a+M]+y*o[c+M]+_*o[u+M];return r}},Tr=class extends Hn{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,l=this.valueSize,c=t*l,a=c-l,h=(n-e)/(i-e),u=1-h;for(let f=0;f!==l;++f)r[f]=o[a+f]*u+o[c+f]*h;return r}},Ar=class extends Hn{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},Rr=class extends Hn{interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,l=this.valueSize,c=t*l,a=c-l,h=this.inTangents,u=this.outTangents;if(!h||!u){let d=(n-e)/(i-e),m=1-d;for(let g=0;g!==l;++g)r[g]=o[a+g]*m+o[c+g]*d;return r}let f=l*2,p=t-1;for(let d=0;d!==l;++d){let m=o[a+d],g=o[c+d],x=p*f+d*2,v=u[x],y=u[x+1],_=t*f+d*2,M=h[_],b=h[_+1],S=Tf(n,e,v,M,i);r[d]=Ul(S,m,y,b,g)}return r}};Re=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Bi(e,this.TimeBufferType),this.values=Bi(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Bi(t.times,Array),values:Bi(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),lr(t.settings)&&(n.settings={inTangents:Bi(t.settings.inTangents,Array),outTangents:Bi(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Ar(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Tr(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Er(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Rr(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case ls:e=this.InterpolantFactoryMethodDiscrete;break;case mr:e=this.InterpolantFactoryMethodLinear;break;case ur:e=this.InterpolantFactoryMethodSmooth;break;case ea:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Jt("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ls;case this.InterpolantFactoryMethodLinear:return mr;case this.InterpolantFactoryMethodSmooth:return ur;case this.InterpolantFactoryMethodBezier:return ea}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;lr(this.settings)&&(yl(this.settings.inTangents,t),yl(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;lr(this.settings)&&(_l(this.settings.inTangents,t),_l(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,r=0,o=i-1;for(;r!==i&&n[r]<t;)++r;for(;o!==-1&&n[o]>e;)--o;if(++o,r!==0||o!==i){r>=o&&(o=Math.max(o,1),r=o-1);let l=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*l,o*l)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Ht("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,r=n.length;r===0&&(Ht("KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let l=0;l!==r;l++){let c=n[l];if(typeof c=="number"&&isNaN(c)){Ht("KeyframeTrack: Time is not a valid number.",this,l,c),t=!1;break}if(o!==null&&o>c){Ht("KeyframeTrack: Out of order keys.",this,l,c,o),t=!1;break}o=c}if(i!==void 0&&ef(i))for(let l=0,c=i.length;l!==c;++l){let a=i[l];if(isNaN(a)){Ht("KeyframeTrack: Value is not a valid number.",this,l,a),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===ur,r=t.length-1,o=1;for(let l=1;l<r;++l){let c=!1,a=t[l],h=t[l+1];if(a!==h&&(l!==1||a!==t[0]))if(i)c=!0;else{let u=l*n,f=u-n,p=u+n;for(let d=0;d!==n;++d){let m=e[u+d];if(m!==e[f+d]||m!==e[p+d]){c=!0;break}}}if(c){if(l!==o){t[o]=t[l];let u=l*n,f=o*n;for(let p=0;p!==n;++p)e[f+p]=e[u+p]}++o}}if(r>0){t[o]=t[r];for(let l=r*n,c=o*n,a=0;a!==n;++a)e[c+a]=e[l+a];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,lr(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};Re.prototype.ValueTypeName="";Re.prototype.TimeBufferType=Float32Array;Re.prototype.ValueBufferType=Float32Array;Re.prototype.DefaultInterpolation=mr;Gn=class extends Re{constructor(t,e,n){super(t,e,n)}};Gn.prototype.ValueTypeName="bool";Gn.prototype.ValueBufferType=Array;Gn.prototype.DefaultInterpolation=ls;Gn.prototype.InterpolantFactoryMethodLinear=void 0;Gn.prototype.InterpolantFactoryMethodSmooth=void 0;Cr=class extends Re{constructor(t,e,n,i){super(t,e,n,i)}};Cr.prototype.ValueTypeName="color";Pr=class extends Re{constructor(t,e,n,i){super(t,e,n,i)}};Pr.prototype.ValueTypeName="number";Ir=class extends Hn{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,o=this.sampleValues,l=this.valueSize,c=(n-e)/(i-e),a=t*l;for(let h=a+l;a!==h;a+=4)ke.slerpFlat(r,0,o,a-l,o,a,c);return r}},gs=class extends Re{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new Ir(this.times,this.values,this.getValueSize(),t)}};gs.prototype.ValueTypeName="quaternion";gs.prototype.InterpolantFactoryMethodSmooth=void 0;Vn=class extends Re{constructor(t,e,n){super(t,e,n)}};Vn.prototype.ValueTypeName="string";Vn.prototype.ValueBufferType=Array;Vn.prototype.DefaultInterpolation=ls;Vn.prototype.InterpolantFactoryMethodLinear=void 0;Vn.prototype.InterpolantFactoryMethodSmooth=void 0;Lr=class extends Re{constructor(t,e,n,i){super(t,e,n,i)}};Lr.prototype.ValueTypeName="vector";Dr=class{constructor(t,e,n){let i=this,r=!1,o=0,l=0,c,a=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){l++,r===!1&&i.onStart!==void 0&&i.onStart(h,o,l),r=!0},this.itemEnd=function(h){o++,i.onProgress!==void 0&&i.onProgress(h,o,l),o===l&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return a.push(h,u),this},this.removeHandler=function(h){let u=a.indexOf(h);return u!==-1&&a.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=a.length;u<f;u+=2){let p=a[u],d=a[u+1];if(p.global&&(p.lastIndex=0),p.test(h))return d}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Bl=new Dr,Nr=class{constructor(t){this.manager=t!==void 0?t:Bl,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};Nr.DEFAULT_MATERIAL_NAME="__DEFAULT";Ce=class extends Gt{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}},wa="\\[\\]\\.:\\/",Af=new RegExp("["+wa+"]","g"),Ea="[^"+wa+"]",Rf="[^"+wa.replace("\\.","")+"]",Cf=/((?:WC+[\/:])*)/.source.replace("WC",Ea),Pf=/(WCOD+)?/.source.replace("WCOD",Rf),If=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ea),Lf=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ea),Df=new RegExp("^"+Cf+Pf+If+Lf+"$"),Nf=["material","materials","bones","map"],hr=["__proto__","constructor","prototype"],la=class{constructor(t,e,n){let i=n||zt.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},zt=class s{constructor(t,e,n){this.path=e,this.parsedPath=n||s.parseTrackName(e),this.node=s.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new s.Composite(t,e,n):new s(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Af,"")}static parseTrackName(t){let e=Df.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);Nf.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let o=0;o<r.length;o++){let l=r[o];if(l.name===e||l.uuid===e)return l;let c=n(l.children);if(c)return c}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,r=e.propertyIndex;if(t||(t=s.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Jt("PropertyBinding: No target node found for track: "+this.path+".");return}if(hr.includes(n)||hr.includes(e.objectIndex)||hr.includes(i)||hr.includes(r)){Ht("PropertyBinding: Can not bind to unsafe property for track: "+this.path+".");return}if(n){let a=e.objectIndex;switch(n){case"materials":if(!t.material){Ht("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Ht("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Ht("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===a){a=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Ht("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Ht("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){Ht("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(a!==void 0){if(t[a]===void 0){Ht("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[a]}}let o=t[i];if(o===void 0){let a=e.nodeName;Ht("PropertyBinding: Trying to update property for track: "+a+"."+i+" but it wasn't found.",t);return}let l=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?l=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(l=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){Ht("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Ht("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}if(o[r]===void 0){Ht("PropertyBinding: Trying to update property index for track: "+this.path+" but it wasn't found.",t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][l]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};zt.Composite=la;zt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};zt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};zt.prototype.GetterByBindingType=[zt.prototype._getValue_direct,zt.prototype._getValue_array,zt.prototype._getValue_arrayElement,zt.prototype._getValue_toArray];zt.prototype.SetterByBindingTypeAndVersioning=[[zt.prototype._setValue_direct,zt.prototype._setValue_direct_setNeedsUpdate,zt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[zt.prototype._setValue_array,zt.prototype._setValue_array_setNeedsUpdate,zt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[zt.prototype._setValue_arrayElement,zt.prototype._setValue_arrayElement_setNeedsUpdate,zt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[zt.prototype._setValue_fromArray,zt.prototype._setValue_fromArray_setNeedsUpdate,zt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];V1=new Float32Array(1),ha=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=i,this}},bn=Ff();Wn=class{static toHalfFloat(t){return Uf(t)}static fromHalfFloat(t){return Bf(t)}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}}));typeof window<"u"&&(window.__THREE__?Jt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="188")});var qf,Xf,Yf,Kf,Zf,Jf,$f,jf,Qf,td,ed,nd,id,sd,rd,od,ad,cd,ld,hd,ud,fd,dd,pd,md,gd,xd,yd,_d,vd,Md,bd,Sd,wd,Ed,Td,Ad,Rd,Cd,Pd,Id,Ld,Dd,Nd,Fd,Ud,Bd,kd,Od,zd,Hd,Gd,Vd,Wd,qd,Xd,Yd,Kd,Zd,Jd,$d,jd,Qd,t0,e0,n0,i0,s0,r0,o0,a0,c0,l0,h0,u0,f0,d0,p0,m0,g0,x0,y0,_0,v0,M0,b0,S0,w0,E0,T0,A0,R0,C0,P0,I0,L0,D0,N0,F0,U0,B0,k0,O0,z0,H0,G0,V0,W0,q0,X0,Y0,K0,Z0,J0,$0,j0,Q0,tp,ep,np,ip,sp,rp,op,ap,cp,lp,hp,up,fp,dp,pp,mp,gp,xp,yp,_p,vp,Mp,bp,Sp,At,ot,kl,wp,Lv,Dv,Nv,Fv,Uv,Bv,kv,Ov,Ep,zv,Ze=he(()=>{Ta();Ta();qf=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Xf=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Yf=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Kf=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Zf=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Jf=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,$f=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,jf=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Qf=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,td=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,ed=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,nd=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,id=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,sd=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,rd=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,od=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,ad=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,cd=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,ld=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,hd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,ud=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,fd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,dd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,pd=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,md=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,gd=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,xd=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,yd=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,_d=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,vd="gl_FragColor = linearToOutputTexel( gl_FragColor );",Md=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,bd=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,Sd=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,wd=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Ed=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Td=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Ad=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Rd=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Cd=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Pd=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Id=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Ld=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Dd=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Nd=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Fd=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,Ud=`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,Bd=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,kd=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Od=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,zd=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Hd=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Gd=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,Vd=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Wd=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,qd=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Xd=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,Yd=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Kd=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Zd=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Jd=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,$d=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,jd=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Qd=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,t0=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,e0=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,n0=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,i0=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,s0=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,r0=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,o0=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,a0=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,c0=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,l0=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,h0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,u0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,f0=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,d0=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,p0=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,m0=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,g0=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,x0=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,y0=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,_0=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,v0=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,M0=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,b0=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,S0=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,w0=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,E0=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,T0=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,A0=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,R0=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,C0=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,P0=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,I0=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,L0=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,D0=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,N0=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,F0=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,U0=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,B0=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,k0=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,O0=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,z0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,H0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,G0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,V0=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,W0=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,q0=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,X0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Y0=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,K0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Z0=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,J0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,$0=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,j0=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Q0=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,tp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,ep=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,np=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,ip=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sp=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,rp=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,op=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,ap=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,cp=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,lp=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,hp=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,up=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,fp=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,dp=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,pp=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,mp=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,gp=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,xp=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,yp=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,_p=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,vp=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Mp=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,bp=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Sp=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,At={alphahash_fragment:qf,alphahash_pars_fragment:Xf,alphamap_fragment:Yf,alphamap_pars_fragment:Kf,alphatest_fragment:Zf,alphatest_pars_fragment:Jf,aomap_fragment:$f,aomap_pars_fragment:jf,batching_pars_vertex:Qf,batching_vertex:td,begin_vertex:ed,beginnormal_vertex:nd,bsdfs:id,iridescence_fragment:sd,bumpmap_pars_fragment:rd,clipping_planes_fragment:od,clipping_planes_pars_fragment:ad,clipping_planes_pars_vertex:cd,clipping_planes_vertex:ld,color_fragment:hd,color_pars_fragment:ud,color_pars_vertex:fd,color_vertex:dd,common:pd,defaultnormal_vertex:md,displacementmap_pars_vertex:gd,displacementmap_vertex:xd,emissivemap_fragment:yd,emissivemap_pars_fragment:_d,colorspace_fragment:vd,colorspace_pars_fragment:Md,envmap_fragment:bd,envmap_common_pars_fragment:Sd,envmap_pars_fragment:wd,envmap_pars_vertex:Ed,envmap_physical_pars_fragment:Ud,envmap_vertex:Td,fog_vertex:Ad,fog_pars_vertex:Rd,fog_fragment:Cd,fog_pars_fragment:Pd,gradientmap_pars_fragment:Id,lightmap_pars_fragment:Ld,lights_lambert_fragment:Dd,lights_lambert_pars_fragment:Nd,lights_pars_begin:Fd,lights_toon_fragment:Bd,lights_toon_pars_fragment:kd,lights_phong_fragment:Od,lights_phong_pars_fragment:zd,lights_physical_fragment:Hd,lights_physical_pars_fragment:Gd,lights_fragment_begin:Vd,lights_fragment_maps:Wd,lights_fragment_end:qd,lightprobes_pars_fragment:Xd,logdepthbuf_fragment:Yd,logdepthbuf_pars_fragment:Kd,logdepthbuf_pars_vertex:Zd,logdepthbuf_vertex:Jd,map_fragment:$d,map_pars_fragment:jd,map_particle_fragment:Qd,map_particle_pars_fragment:t0,metalnessmap_fragment:e0,metalnessmap_pars_fragment:n0,morphinstance_vertex:i0,morphcolor_vertex:s0,morphnormal_vertex:r0,morphtarget_pars_vertex:o0,morphtarget_vertex:a0,normal_fragment_begin:c0,normal_fragment_maps:l0,normal_pars_fragment:h0,normal_pars_vertex:u0,normal_vertex:f0,normalmap_pars_fragment:d0,clearcoat_normal_fragment_begin:p0,clearcoat_normal_fragment_maps:m0,clearcoat_pars_fragment:g0,iridescence_pars_fragment:x0,opaque_fragment:y0,packing:_0,premultiplied_alpha_fragment:v0,project_vertex:M0,dithering_fragment:b0,dithering_pars_fragment:S0,roughnessmap_fragment:w0,roughnessmap_pars_fragment:E0,shadowmap_pars_fragment:T0,shadowmap_pars_vertex:A0,shadowmap_vertex:R0,shadowmask_pars_fragment:C0,skinbase_vertex:P0,skinning_pars_vertex:I0,skinning_vertex:L0,skinnormal_vertex:D0,specularmap_fragment:N0,specularmap_pars_fragment:F0,tonemapping_fragment:U0,tonemapping_pars_fragment:B0,transmission_fragment:k0,transmission_pars_fragment:O0,uv_pars_fragment:z0,uv_pars_vertex:H0,uv_vertex:G0,worldpos_vertex:V0,background_vert:W0,background_frag:q0,backgroundCube_vert:X0,backgroundCube_frag:Y0,cube_vert:K0,cube_frag:Z0,depth_vert:J0,depth_frag:$0,distance_vert:j0,distance_frag:Q0,equirect_vert:tp,equirect_frag:ep,linedashed_vert:np,linedashed_frag:ip,meshbasic_vert:sp,meshbasic_frag:rp,meshlambert_vert:op,meshlambert_frag:ap,meshmatcap_vert:cp,meshmatcap_frag:lp,meshnormal_vert:hp,meshnormal_frag:up,meshphong_vert:fp,meshphong_frag:dp,meshphysical_vert:pp,meshphysical_frag:mp,meshtoon_vert:gp,meshtoon_frag:xp,points_vert:yp,points_frag:_p,shadow_vert:vp,shadow_frag:Mp,sprite_vert:bp,sprite_frag:Sp},ot={common:{diffuse:{value:new Nt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Mt},alphaMap:{value:null},alphaMapTransform:{value:new Mt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Mt}},envmap:{envMap:{value:null},envMapRotation:{value:new Mt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Mt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Mt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Mt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Mt},normalScale:{value:new Ct(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Mt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Mt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Mt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Mt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Nt(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new Nt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Mt},alphaTest:{value:0},uvTransform:{value:new Mt}},sprite:{diffuse:{value:new Nt(16777215)},opacity:{value:1},center:{value:new Ct(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Mt},alphaMap:{value:null},alphaMapTransform:{value:new Mt},alphaTest:{value:0}}},kl={basic:{uniforms:me([ot.common,ot.specularmap,ot.envmap,ot.aomap,ot.lightmap,ot.fog]),vertexShader:At.meshbasic_vert,fragmentShader:At.meshbasic_frag},lambert:{uniforms:me([ot.common,ot.specularmap,ot.envmap,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.fog,ot.lights,{emissive:{value:new Nt(0)},envMapIntensity:{value:1}}]),vertexShader:At.meshlambert_vert,fragmentShader:At.meshlambert_frag},phong:{uniforms:me([ot.common,ot.specularmap,ot.envmap,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.fog,ot.lights,{emissive:{value:new Nt(0)},specular:{value:new Nt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:At.meshphong_vert,fragmentShader:At.meshphong_frag},standard:{uniforms:me([ot.common,ot.envmap,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.roughnessmap,ot.metalnessmap,ot.fog,ot.lights,{emissive:{value:new Nt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:At.meshphysical_vert,fragmentShader:At.meshphysical_frag},toon:{uniforms:me([ot.common,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.gradientmap,ot.fog,ot.lights,{emissive:{value:new Nt(0)}}]),vertexShader:At.meshtoon_vert,fragmentShader:At.meshtoon_frag},matcap:{uniforms:me([ot.common,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.fog,{matcap:{value:null}}]),vertexShader:At.meshmatcap_vert,fragmentShader:At.meshmatcap_frag},points:{uniforms:me([ot.points,ot.fog]),vertexShader:At.points_vert,fragmentShader:At.points_frag},dashed:{uniforms:me([ot.common,ot.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:At.linedashed_vert,fragmentShader:At.linedashed_frag},depth:{uniforms:me([ot.common,ot.displacementmap]),vertexShader:At.depth_vert,fragmentShader:At.depth_frag},normal:{uniforms:me([ot.common,ot.bumpmap,ot.normalmap,ot.displacementmap,{opacity:{value:1}}]),vertexShader:At.meshnormal_vert,fragmentShader:At.meshnormal_frag},sprite:{uniforms:me([ot.sprite,ot.fog]),vertexShader:At.sprite_vert,fragmentShader:At.sprite_frag},background:{uniforms:{uvTransform:{value:new Mt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:At.background_vert,fragmentShader:At.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Mt}},vertexShader:At.backgroundCube_vert,fragmentShader:At.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:At.cube_vert,fragmentShader:At.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:At.equirect_vert,fragmentShader:At.equirect_frag},distance:{uniforms:me([ot.common,ot.displacementmap,{referencePosition:{value:new H},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:At.distance_vert,fragmentShader:At.distance_frag},shadow:{uniforms:me([ot.lights,ot.fog,{color:{value:new Nt(0)},opacity:{value:1}}]),vertexShader:At.shadow_vert,fragmentShader:At.shadow_frag}};kl.physical={uniforms:me([kl.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Mt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Mt},clearcoatNormalScale:{value:new Ct(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Mt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Mt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Mt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Mt},sheen:{value:0},sheenColor:{value:new Nt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Mt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Mt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Mt},transmissionSamplerSize:{value:new Ct},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Mt},attenuationDistance:{value:0},attenuationColor:{value:new Nt(0)},specularColor:{value:new Nt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Mt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Mt},anisotropyVector:{value:new Ct},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Mt}}]),vertexShader:At.meshphysical_vert,fragmentShader:At.meshphysical_frag};wp=new Mt;wp.set(-1,0,0,0,1,0,0,0,1);Lv={[da]:"LINEAR_TONE_MAPPING",[pa]:"REINHARD_TONE_MAPPING",[ma]:"CINEON_TONE_MAPPING",[ga]:"ACES_FILMIC_TONE_MAPPING",[ya]:"AGX_TONE_MAPPING",[_a]:"NEUTRAL_TONE_MAPPING",[xa]:"CUSTOM_TONE_MAPPING"},Dv=new Float32Array(16),Nv=new Float32Array(9),Fv=new Float32Array(4),Uv={[da]:"Linear",[pa]:"Reinhard",[ma]:"Cineon",[ga]:"ACESFilmic",[ya]:"AgX",[_a]:"Neutral",[xa]:"Custom"},Bv={[vl]:"SHADOWMAP_TYPE_PCF",[Ml]:"SHADOWMAP_TYPE_VSM"},kv={[Al]:"ENVMAP_MODE_REFRACTION"},Ov={[Br]:"ENVMAP_BLENDING_MULTIPLY",[El]:"ENVMAP_BLENDING_MIX",[Tl]:"ENVMAP_BLENDING_ADD"},Ep=new Mt;Ep.set(-1,0,0,0,1,0,0,0,1);zv=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183])});function bt(s){let t=s>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function lt(s,t){let e=Math.floor(s),n=Math.floor(t),i=s-e,r=t-n,o=i*i*(3-2*i),l=r*r*(3-2*r);return U(U(zr(e,n),zr(e+1,n),o),U(zr(e,n+1),zr(e+1,n+1),o),l)*2-1}var it,$,U,w,zr,Bt,gi=he(()=>{it=Math.PI*2,$=(s,t,e)=>s<t?t:s>e?e:s,U=(s,t,e)=>s+(t-s)*e,w=(s,t,e)=>{let n=$((e-s)/(t-s),0,1);return n*n*(3-2*n)};zr=(s,t)=>{let e=Math.imul(s|0,374761393)+Math.imul(t|0,668265263);return e=Math.imul(e^e>>>13,1274126177),((e^e>>>16)>>>0)/4294967296};Bt=(s,t,e=4)=>{let n=.5,i=0,r=1;for(let o=0;o<e;o++)i+=n*lt(s*r,t*r),r*=2.03,n*=.5;return i}});function Rp(){if(globalThis.__SKY_WORLD){let[e,n]=String(globalThis.__SKY_WORLD).split("@");return{id:e,land:zl(n)}}let s=null,t=null;try{let e=new URLSearchParams(globalThis.location?.search||"");s=e.get("world"),t=e.get("land")}catch{}try{let e=JSON.parse(globalThis.localStorage?.getItem(Ap)||"null");e&&(s??=e.id,t??=e.land)}catch{}return{id:s,land:zl(t)}}var Tp,Ap,zl,Aa,Hl,Hi,Ra=he(()=>{Tp=["sky","redrock","ember","frost"],Ap="bow-skyward-world",zl=s=>{let t=parseFloat(s);return Number.isFinite(t)?Math.min(1.25,Math.max(.8,t)):1};Aa=Rp(),Hl=Tp.includes(Aa.id)?Aa.id:"sky",Hi=Aa.land});var Cp,Gi,Vi,Gl,Pp,Ip,Lp,Dp,Np,Fp,Up,ce,Bp,Hr,Vl=he(()=>{gi();Cp=[{id:0,name:"Meadow Isle",c:[0,0,0],R:48,depth:44,station:{x:0,z:27,yaw:0},beacon:{x:-34,z:-12},hills:[{x:-32,z:6,r:17,h:9},{x:31,z:16,r:15,h:6},{x:24,z:-26,r:12,h:4}]},{id:1,name:"Falls Isle",c:[10,10,-215],R:66,depth:62,station:{x:6,z:-254,yaw:Math.PI},beacon:{x:-18,z:-170},hills:[{x:-30,z:-222,r:22,h:17},{x:52,z:-232,r:18,h:12},{x:42,z:-182,r:13,h:5}]}],Gi={x:14,z:-205,r:25,y:9,depth:4},Vi={x:14,z0:-182,z1:-146,half:3.6},Gl={x:14,width:7.2,topY:8.8,bottomY:-58},Pp={x:6,z:-6,r:16},Ip={x:3.2,z:10.2,r:6},Lp={x:16,z:-207,yaw:-1.25},Dp={cx:8,cy:34,cz:-105,rx:62,rz:88},Np=[{x:-30,y:6,z:-72,r:7},{x:34,y:14,z:-88,r:8},{x:-8,y:-7,z:-98,r:6},{x:-46,y:19,z:-118,r:9},{x:58,y:3,z:-124,r:7},{x:-62,y:28,z:-172,r:8},{x:88,y:24,z:-196,r:10}],Fp=[{px:0,pz:2,reach:30,rim:.86,marks:[[4.5,12.5,2.6],[-7,5,3.4],[2,11,2.4],[9,1,3.6],[-5,-7,4],[-2.5,13,2],[8,-11,4]],ruins:[[-19,14,3.5],[24,-20,5]],lap:{cx:4,cy:18,cz:-44,rx:36,rz:34},dream:{cx:1,cy:13,cz:-13,rx:15,rz:10},skim:24,lake:!1,ln:!1},{px:9,pz:-237,reach:29,rim:.86,marks:[[9.5,-239.5,2.6],[20,-235,2.8],[7,-238,2.4],[-8.5,-231,3.4],[30,-229,3],[1,-238,2.4],[-9.5,-223,2.8]],ruins:[[-21,-207,6]],lap:{cx:6,cy:29,cz:-186,rx:36,rz:34},dream:{cx:5,cy:27,cz:-213,rx:16,rz:10},skim:33,lake:!0,ln:!0}],Up=[{via:[[-26,15,-3],[-9,20,9],[17,24,5],[36,26,-20],[35,25,-54],[13,22,-78],[-13,20,-66],[-19,17,-34],[-10,11,-4],[-2.5,5.5,15]],view:[[0,170,-4],[.07,200,-14],[.16,290,-15],[.25,352,-11],[.34,366,-7],[.46,364,-5],[.6,354,-4],[.76,340,-5],[.9,356,-5],[1,360,-4]]},{via:[[-27,27,-192],[-43,32,-186],[-51,33,-156],[-61,31,-122],[-46,25,-92],[-18,15,-84],[5,8,-92],[13,9,-114],[14,15,-140],[11,17.5,-168],[2,16.5,-200],[2,15.5,-230]],view:[[0,5,-4],[.1,0,-12],[.24,-22,-14],[.4,-30,-8],[.52,-10,3],[.66,-2,1],[.75,-30,-6],[.87,-115,-5],[.96,-172,-4],[1,-180,-4]]}],ce=(s,t,e,n=2.2,i=-1)=>({x:s,z:t,r:e,up:n,islet:i}),Bp=[[ce(-9,-4,1.1),ce(12,-14,1.1),ce(-24,-18,1.2,2.6),ce(3,-36,1.3),ce(-30,-72,1.8,2.6,0),ce(34,-88,1.9,2.6,1),ce(-8,-98,1.9,2.6,2),ce(-46,-118,2.3,3,3),ce(58,-124,2.3,3,4)],[ce(-14,-232,1.1),ce(32,-230,1.1),ce(-10,-196,1.3,2.8),ce(40,-196,1.4,2.8),ce(4,-166,1.5,3),ce(-62,-172,2.1,3,5),ce(88,-196,2.1,3,6),ce(58,-124,2.4,3,4),ce(-46,-118,2.4,3,3)]],Hr={id:"sky",name:"Sky Meadows",line:"Green isles, one great waterfall",stations:Cp,lake:Gi,river:Vi,falls:Gl,herdHome:Pp,herdStage:Ip,longneck:Lp,flyer:Dp,islets:Np,homes:Fp,rides:Up,spots:Bp,height(s,t,e,n){let i=e.c[1]+.9*Bt(s*.045+9,t*.045-4,4)+.16*lt(s*.35,t*.35);for(let r of e.hills){let o=Math.hypot(s-r.x,t-r.z)/r.r;o<1.6&&(i+=r.h*Math.exp(-o*o*2.2)*(1+.25*Bt(s*.12,t*.12,3)))}if(e.id===1){let r=Math.hypot(s-Gi.x,t-Gi.z)/Gi.r;if(r<1.25&&(i=U(Gi.y-Gi.depth*(1-Math.min(1,r)**2),i,w(.93,1.25,r))),t>Vi.z0-4){let o=Math.abs(s-Vi.x-1.2*Math.sin(t*.16)*w(Vi.z0,Vi.z0+8,t)*(1-w(-160,-150,t)))/Vi.half;o<1.8&&(i=U(Gl.topY-.9,i,w(.7,1.8,o)))}}return i},pad:s=>s.c[1]+(s.id?1.4:1)}});function An(s,t){let e=1e9;for(let n=1;n<Da.length;n++){let i=Da[n-1],r=Da[n],o=r[0]-i[0],l=r[1]-i[1],c=((s-i[0])*o+(t-i[1])*l)/(o*o+l*l);c=c<0?0:c>1?1:c;let a=s-i[0]-o*c,h=t-i[1]-l*c,u=a*a+h*h;u<e&&(e=u)}return Math.sqrt(e)}function Xl(s,t){let e=1.15*Bt(s*.03+9,t*.03-4,3)+.14*lt(s*.31,t*.31);for(let c=0;c<Gr.length;c++){let a=Gr[c],h=s-a[0],u=t-a[1],f=h*h+u*u,p=a[2]*1.5;if(f>=p*p)continue;let d=Math.sqrt(f)/a[2]+.11*lt(s*.14+c*7,t*.14);e+=a[3]*(.16*w(1.42,1.12,d)+.3*w(1.12,.98,d)+.54*w(.82,.68,d))+.5*lt(s*.2,t*.2)*w(.7,.3,d)}for(let c=0;c<Vr.length;c++){let a=Vr[c],h=s-a[0],u=t-a[1],f=h*h+u*u,p=a[2]+3;f>=p*p||(e=U(e,a[3],w(a[2]+2.4,a[2]-.8,Math.sqrt(f)+.5*lt(s*.3,t*.3))))}let n=Math.abs(s-Wi.x),i=t-Wi.z;if(n<14&&i>-17&&i<16){let c=.7*lt(s*.22,t*.22),a=w(Wi.half+2.6,Wi.half,n+c)*w(-15,-12,i+c)*w(Wr+2.6,Wr,i*Hi+.6*c);e=U(e,Wi.h+Wi.knob*w(4.5,.5,Math.hypot(n,i)*Hi),a)}let r=Math.hypot(s+28,t-80);r<12&&(e+=3*w(12,7,r));let o=An(s,t);if(o<15&&(o+=1.3*lt(s*.11+3,t*.11)*w(4,8,o),o<13)){let c=1;for(;c<_s.length-1&&o>_s[c][0];)c++;let a=_s[c-1],h=_s[c],u=w(a[0],h[0],o),f=U(a[1],h[1],u);e=c===_s.length-1?U(a[1],e,u):f+(c>2?.35*lt(s*.4,t*.4):0)}let l=Ba(s,t);if(l<10){l+=.6*lt(s*.3,t*.3+5);let c=l<5.6?-7:l<6.9?U(-7,-3.6,w(5.6,6.9,l)):l<7.6?-3.4:U(-3.4,e,w(7.6,9.2,l));c<e&&(e=c)}return e}function Na(s,t,e,n,i,r,o,l,c){let a=bt(c),h=[],u=d=>{let m=U(d,.5-.5*Math.cos(Math.PI*d),.62);return[U(s,e,m),i+(r-i)*Math.pow(Math.max(0,Math.sin(Math.PI*d)),.62),U(t,n,m)]},f=d=>U(l,o,Math.pow(Math.abs(2*d-1),1.7)),p=null;for(let d=0;d<=600;d++){let m=d/600,g=u(m),x=f(m);p&&d<600&&Math.hypot(g[0]-p[0],g[1]-p[1],g[2]-p[2])<.66*x||(p=g,h.push([+g[0].toFixed(2),+g[1].toFixed(2),+g[2].toFixed(2),+(x*(.9+.2*a())).toFixed(2)]))}return h}function Ua(s,t,e,n){let i=qr[s],r=i.station,o=i.beacon,l=Math.cos(r.yaw)>0?-1:1,c=qr[(s+2)%3].station,a=t.map(d=>[d[0]*qi,d[1],d[2]*qi]);a.push([r.x*qi,Xl(r.x,r.z)+5.6,r.z*qi+l*13]);let h=d=>d-360*Math.round(d/360),u=Math.atan2(-(o.x-c.x),-(o.z-c.z))*La,f=u+h(r.yaw*La-u),p=[[0,u,-4]];for(let d=1;d<a.length-2;d+=2){let m=a[d],g=a[d+1],x=g[0]-m[0],v=g[2]-m[2],y=Math.hypot(x,v)||1,_=e[0]*qi-m[0],M=e[1]*qi-m[2],b=Math.hypot(_,M)||1,S=b<14?0:.7,E=(d+.7)/a.length,T=u+(f-u)*E,L=Math.atan2(-(x/y+S*_/b),-(v/y+S*M/b))*La;p.push([E,T+n*h(L-T),-10])}return p.push([1,f,-4]),{via:a,view:p}}var Ca,Pa,Ia,La,Da,Wl,kp,_s,Gr,Vr,Wi,Wr,vs,Ba,Op,qr,Fa,ql,zp,$t,Hp,Gp,qi,Vp,Yl,ka=he(()=>{gi();Ra();Ca=[0,0,0],Pa=120,Ia=86,La=180/Math.PI,Da=[[-6,140],[-8,108],[-10,80],[-11,56],[-14,36],[-13,18],[-4,0],[8,-18],[10,-42],[-2,-64],[-14,-92],[-20,-140]],Wl=-18,kp=-17.2;_s=[[0,Wl],[4.6,Wl],[6.2,-12],[7.6,-11.2],[8.8,-5.6],[10.2,-4.9],[11.4,-1.2],[13,0]],Gr=[[-92,10,17,22],[-46,-98,18,30],[60,88,18,28],[-76,92,13,24],[94,-24,15,18],[30,-100,13,15],[78,40,12,13]],Vr=[[-68,12,6,5],[68,2,6,10],[74,-40,5,10],[25,-34,4,9],[-84,-18,6,6],[30,62,5,4]],Wi={x:48,z:-70,h:9,knob:2,half:9},Wr=6.2,vs={x0:-20.5,x1:-10,z:59},Ba=(s,t)=>Math.hypot(s-(s<vs.x0?vs.x0:s>vs.x1?vs.x1:s),t-vs.z);Op=[Na(-38,20,12,18,-3,29,5.2,2.9,11),Na(-49,-37,-75,-23,-3,15,3.1,1.7,12),Na(58,26,76,10,-3,12,2.6,1.3,13)],qr=[{id:0,name:"Gorge Lip",c:Ca,R:Pa,depth:Ia,station:{x:-28,z:76,yaw:0},beacon:{x:-52,z:40}},{id:1,name:"Table Rock",c:Ca,R:Pa,depth:Ia,station:{x:48,z:-70,yaw:Math.PI},beacon:{x:-8,z:-25}},{id:2,name:"Arch Foot",c:Ca,R:Pa,depth:Ia,station:{x:-60,z:-58,yaw:Math.PI},beacon:{x:34,z:32}}],Fa=(s,t,e,n)=>({px:s,pz:t,reach:40,rim:.86,marks:e,skim:24,lake:!1,ln:!1,...n}),ql=[Fa(-38,50,[[-31,61,2.6],[-45,55,3.4],[-36,48,2.4],[-29,41,3.6],[-47,60,4],[-40,37,2.2],[-50,30,4]],{ruins:[[-38,20,6],[-68,12,9]],lap:{cx:-40,cy:38,cz:24,rx:32,rz:30},dream:{cx:-37,cy:14,cz:56,rx:13,rz:9}}),Fa(49,-34,[[50,-42,2.6],[42,-38,3.4],[53,-36,2.4],[60,-33,3.6],[40,-28,4],[47,-23,2.2],[57,-25,4]],{ln:!0,ruins:[[68,2,9]],lap:{cx:46,cy:28,cz:-20,rx:34,rz:30},dream:{cx:48,cy:18,cz:-40,rx:15,rz:10}}),Fa(-60,-28,[[-58,-43,2.6],[-65,-36,3.4],[-57,-33,2.4],[-51,-23,3.6],[-67,-16,4],[-60,-12,2.2],[-46,-13,4]],{ruins:[[-49,-37,4],[-75,-23,4],[-84,-18,9]],lap:{cx:-52,cy:34,cz:-6,rx:30,rz:30},dream:{cx:-60,cy:22,cz:-30,rx:13,rz:9}})],zp={horn:[[-34,52,6],[43,-41,6],[-55,-38,6]],plate:[[-46,50,6],[56,-40,6],[-69,-33,6]],rex:[[-39,42,10],[50,-30,10],[-58,-25,9]],spino:[[-49,58,8],[38,-31,8],[-70,-16,7]],raptor:[[-33,58,5],[52,-43,5],[-50,-27,5]]},$t=(s,t,e,n=2.4,i=-1)=>({x:s,z:t,r:e,up:n,islet:i}),Hp=[{x:-145,y:14,z:24,r:9},{x:142,y:24,z:40,r:8},{x:30,y:18,z:-152,r:9},{x:-74,y:8,z:-146,r:7},{x:58,y:12,z:148,r:9},{x:-129.5,y:14,z:-6,r:4}],Gp=[[$t(-41,58,1.1),$t(-30,44,1.2),$t(-48,34,1.3),$t(-30,8,1.5),$t(-68,12,1.4,2.4),$t(4,44,1.6,2.6),$t(-20,-6,1.8,2.8)],[$t(43,-42,1.2),$t(57,-37,1.3),$t(40,-22,1.4),$t(68,2,1.5,2.4),$t(34,-2,1.6),$t(30,12,1.7),$t(16,4,1.9,2.8)],[$t(-64,-40,1.1),$t(-53,-28,1.2),$t(-66,-12,1.3),$t(-84,-18,1.4,2.4),$t(-60,4,1.5),$t(-44,6,1.7),$t(-50,27,1.9,2.8),$t(-129.5,-6,2.3,3,5)]],qi=Hi;Vp=[Ua(0,[[-30,14,46],[-15,14,34],[-13,14,18],[-13,15,2],[-28,18,-10],[-52,18,-2],[-58,15,24],[-46,13,43],[-34,10,53]],[-13,18],.5),Ua(1,[[4,13,-24],[3,13,-10],[-8,14,4],[-13,14,19],[-12,15,38],[2,17,54],[30,18,48],[54,18,20],[58,17,-12],[52,14,-40]],[-13,18],.45),Ua(2,[[24,18,52],[2,17,50],[-13,15,34],[-13,14,18],[-18,15,2],[-36,18,-4],[-55,18,4],[-59,11,-14],[-59,8,-30]],[-20,14],.6)],Yl={id:"redrock",name:"Redrock Reach",line:"Red canyon, stone arches, dawn gold",stations:qr,herdHome:{x:-38,z:48,r:16},herdStage:{x:-36,z:56,r:6},longneck:{x:57,z:-20,yaw:1.3},flyer:{cx:0,cy:44,cz:0,rx:92,rz:92},islets:Hp,homes:ql,kinds:zp,spots:Gp,rides:Vp,arches:Op,pools:[{kind:"river",y:kp,pts:[[-9,100,2.6],[-10,80,2.2],[-11,56,2.8],[-14,36,2.4],[-13,18,3],[-4,0,2.4],[8,-18,2.6],[10,-42,2.2],[-2,-64,2.8],[-14,-92,2.4],[-16,-110,2.6]]},{kind:"river",x:-22,z:59,r:4.2,y:-6.3}],vents:[{kind:"dust",x:-44,z:44,r:10},{kind:"dust",x:52,z:-34,r:10},{kind:"dust",x:-62,z:-20,r:9},{kind:"dust",x:20,z:40,r:14},{kind:"dust",x:-13,z:18,r:8}],height:Xl,noGo:(s,t)=>An(s,t)<13.2||Ba(s,t)<9.6,look:{ground:{low:[.45,.17,.065],high:[.56,.27,.11],steep:[.34,.095,.045],dark:[.13,.042,.04],pathCol:[.62,.36,.17],band:.95,bandB:[.66,.39,.21],snow:0,gloss:0,glow:null,grassA:[.3,.22,.055],grassB:[.72,.5,.16],dust:[.72,.43,.22]},mix(s,t,e,n,i){let r=Math.max(w(.35,.8,n),w(12,18,e),w(17,12,An(s,t)),w(11,8.5,Ba(s,t)),w(.88,.97,i)),o=Math.max(w(-14,-17,e),w(.15,.6,lt(s*.045-7,t*.045+3))*(1-r)),l=0;for(let a=0;a<3;a++){let h=ql[a],u=qr[a].station,f=h.px-u.x,p=h.pz-u.z,d=((s-u.x)*f+(t-u.z)*p)/(f*f+p*p);d=d<0?0:d>1?1:d,l=Math.max(l,w(3.4,1,Math.hypot(s-u.x-f*d,t-u.z-p*d)+1.6*lt(s*.18,t*.18)))}return[(1-r)*(1-.8*l)*w(-.5,.35,lt(s*.07+11,t*.07)+.4*lt(s*.21,t*.21)),o,l*(1-r),r]}}}});function Xa(s,t){let e=Bt(s*.03+9,t*.03-4,3),n=lt(s*.16+3,t*.16-7),i=.6+.9*e+.12*n,r=s-re.x,o=t-re.z,l=Math.hypot(r,o);if(l<58){let m=Math.atan2(o,r),g=7-2.4*Ms(m,-73)-2.4*Ms(m,207)-2.2*Ms(m,148)+2.5*Ms(m,25)+1.2*Ms(m,100)+.5*n;l>=re.crest?i=U(i,g+.45*e,1-w(re.crest,57,l)):i=U(2,g,$((l-26.5)/(re.crest-26.5),0,1))}let c=s-cn.x,a=t-cn.z,h=c*Kl+a*Zl,u=a*Kl-c*Zl;if(h<56&&h>-52&&u>-70&&u<56&&l>30){let m=(u<0?1-w(40,68,-u):1-w(24,52,u))*(1-w(48,56,h))*w(30,re.crest,l)*w(-52,-30,h);if(m>0){let g=h>0?cn.y-.33*Math.min(h,39):cn.y+.1*h;i=U(i,g+.35*e+.1*n,m)}}let f=w(25.5,33,l),p=0,d=0;for(let m=0;m<Wa.length;m++){let g=Wa[m],x=s-g[0],v=t-g[1];if(x>g[3]||x<-g[3]||v>g[3]||v<-g[3])continue;let y=Math.hypot(x,v)/g[3];if(y<1){d||(d=1+.34*lt(s*.19-11,t*.19+5)+.16*lt(s*.47,t*.47));let _=1-y,M=g[2]*_*_*(.55+.45*_)*(y<.16?.93+y*.45:1);M>p&&(p=M)}}if(p>0&&(i+=p*d*f),l>40){let m=0;for(let g=0;g<3;g++){let x=$l[g],v=1-((s-x[0])**2+(t-x[1])**2)/1600;v>m&&(m=v)}m>0&&(i+=.045*m*Math.sin(s*.9+t*2.2+2.2*e+1.4*n))}return l<27.6&&(i=l<24?.8:U(.8,i,w(24,27.6,l))),i}function qp(s,t){let e=s-re.x,n=t-re.z;if(e*e+n*n<1089)return!0;for(let i=0;i<Xr.length;i++){let r=Xr[i],o=s-r[0],l=t-r[1];if(o*o+l*l<r[2]*r[2])return!0}for(let i=0;i<qa.length;i++){let r=qa[i],o=r[5]*1.4;if((s-r[0])**2+(t-r[1])**2<o*o||(s-r[2])**2+(t-r[3])**2<o*o)return!0}return!1}var Oa,za,Ha,re,Wa,Xr,qa,Wt,Ga,Va,Wp,Ms,cn,Jl,Kl,Zl,$l,Xp,Yp,jl,Ql=he(()=>{gi();Oa=[0,0,0],za=120,Ha=84,re={x:24,z:8,lake:27,y:3.2,crest:38},Wa=[[-34,-1,29,25],[22,64,27,25],[-8,52,17,19],[68,34,17,19]],Xr=[[-60,36,3.2,0,9],[-15,30,2.6,0,7],[-66,62,2.4,1,0],[-17,55,1.6,1,1],[-57,66,1.4,2,.7],[-19,66,1.6,2,2.6],[70,-52,3,0,7],[14,-56,2.6,0,5],[66,-12,2.6,1,2],[6,-36,1.3,2,5.6],[68,-64,1.6,1,3],[-90,-20,3.4,0,11],[-34,-34,2.6,0,7],[-92,-44,2.4,1,4],[-41,14,2.8,0,8],[-72,-52,1.3,2,4],[-38,-52,1.6,2,2.2],[-70,28,3,0,12],[-90,24,3,1,5],[-20,-76,3.2,0,8],[10,-68,2.2,2,1.1],[86,6,3.4,0,10],[78,58,3,1,6],[-48,84,3,0,8],[-4,92,2.4,2,3.3],[30,-94,2.6,1,7],[98,-28,2.4,2,5],[-100,48,3,0,9]],qa=[[-88,4,-66,14,8.2,1.8],[-92,-8,-77,-1,7,1.4],[-77,44,-66,30,8.5,1.5]],Wt=(s,t,e,n=2.4,i=-1)=>({x:s,z:t,r:e,up:n,islet:i}),Ga=(s,t,e,n={})=>({px:s,pz:t,reach:44,rim:.86,skim:24,lake:!1,ln:!1,ruins:Xr.filter(i=>Math.hypot(i[0]-s,i[1]-t)<55).map(i=>[i[0],i[1],i[2]]),marks:[[s+4,t-e*14,2.6],[s-7,t-e*8,3.4],[s+2,t-e*12,2.4],[s+10,t-e*4,3.6],[s-6,t+e*6,4],[s-3,t-e*13,2.2],[s+9,t+e*10,4]],lap:{cx:s,cy:36,cz:t+e*28,rx:30,rz:24},dream:{cx:s,cy:17,cz:t+e*6,rx:13,rz:9},...n}),Va=(s,t,e,n)=>(s.marks[t]=[e,n,s.marks[t][2]],s),Wp=Math.PI/180,Ms=(s,t)=>{let e=Math.max(0,Math.cos(s-t*Wp));return e*e*e*e*e*e},cn={x:40,z:-62,y:18},Jl=Math.hypot(re.x-cn.x,re.z-cn.z),Kl=(re.x-cn.x)/Jl,Zl=(re.z-cn.z)/Jl,$l=[[-38,72],[40,-62],[-60,-58]];Xp=qa.map(([s,t,e,n,i,r])=>{let o=Math.hypot(e-s,n-t),l=Math.ceil((o+i*1.7)/(r*.64)),c=[],a=Xa(s,t),h=Xa(e,n);for(let u=0;u<=l;u++){let f=u/l,p=Math.sin(Math.PI*f),d=U(s,e,f),m=U(t,n,f);c.push([d,U(a,h,f)-.8+(i+.8)*Math.pow(p,.72),m,r*(1.25-.5*p)*(1+.09*Math.sin(u*2.4))])}return c}),Yp={ground:{low:[.038,.032,.046],high:[.064,.052,.064],steep:[.072,.048,.047],dark:[.012,.01,.017],pathCol:[.115,.09,.092],band:.4,bandB:[.15,.045,.024],snow:0,gloss:.3,glow:[3,.72,.07],grassA:[.2,.018,.014],grassB:[.4,.085,.018],dust:[.115,.078,.078]},mix(s,t,e,n,i){let r=Math.hypot(s-re.x,t-re.z),o=lt(s*.075+4,t*.075-9),l=lt(s*.021-3,t*.021+8),c=$(Math.max(w(.45,.85,n),1-w(34,45,r),w(16,24,e)),0,1),a=w(-.25,.45,o+.6*l)*(1-c)*w(40,52,r)*(1-w(.88,.97,i)),h=$(Math.max(w(.5,.72,i),w(.15,.5,-l))*(1-c),0,1),u=Math.abs(r-66-7*lt(s*.04,t*.04)),f=0;for(let p=0;p<3;p++){let d=$l[p],m=Math.hypot(s-d[0],t-d[1]);m<42&&(f=Math.max(f,(1-w(20,42,m))*w(.12,.6,lt(s*.1+t*.05+7,t*.34-s*.09))))}return[a*(1-f*.8),h,Math.max((1-w(1.1,2.8,u))*.85,f*.9)*(1-c),c]}},jl={id:"ember",name:"Ember Crown",line:"Volcano ring round a glowing lake",stations:[{id:0,name:"Outer Beach",c:Oa,R:za,depth:Ha,station:{x:-38,z:72,yaw:0},beacon:{x:-50,z:40}},{id:1,name:"Crater Rim",c:Oa,R:za,depth:Ha,station:{x:cn.x,z:cn.z,yaw:Math.PI},beacon:{x:-4,z:-25}},{id:2,name:"Vent Field",c:Oa,R:za,depth:Ha,station:{x:-60,z:-58,yaw:Math.PI},beacon:{x:41,z:40}}],herdHome:{x:-37,z:43,r:16},herdStage:{x:-36,z:55,r:6},longneck:{x:29,z:-35,yaw:-1.4},flyer:{cx:0,cy:48,cz:0,rx:92,rz:92},islets:[{x:-128,y:13,z:16,r:6},{x:136,y:26,z:-6,r:8},{x:-137,y:20,z:-17,r:7},{x:34,y:18,z:-154,r:9},{x:-62,y:7,z:150,r:7}],homes:[Va(Ga(-38,44,-1),6,-31,35),Va(Va(Ga(33,-34,1,{ln:!0}),4,29,-31),6,45,-29),Ga(-60,-28,1)],spots:[[Wt(-45,56,1.1),Wt(-29,46,1.2),Wt(-49,34,1.3),Wt(-24,33,1.4,3.2),Wt(-44,18,1.6,2.6),Wt(-33,11,1.7),Wt(-60,14,1.8),Wt(-128,16,2.3,3,0)],[Wt(33,-47,1.1),Wt(49,-42,1.2),Wt(27,-36,1.3),Wt(41,-24,1.4),Wt(18,-26,1.5),Wt(62,-12,1.7,3),Wt(54,14,2.2,3),Wt(58,4,2.2,3)],[Wt(-68,-43,1.1),Wt(-52,-36,1.2),Wt(-72,-22,1.3),Wt(-48,-17,1.4),Wt(-66,-4,1.6),Wt(-52,3,1.7,3),Wt(-45,-10,1.8,2.6),Wt(-137,-17,2.3,3,2)]],kinds:{horn:[[-46,45,6],[31,-45,6],[-71,-33,6]],plate:[[-27,42,6],[47,-41,6],[-49,-31,6]],rex:[[-49,32,8],[21,-31,8],[-71,-15,8]],spino:[[-25,31,8],[42,-28,8],[-52,-15,8]],raptor:[[-41,56,5],[39,-48,5],[-59,-41,5]]},pools:[{kind:"lava",x:re.x,z:re.z,r:re.lake,y:re.y}],arches:Xp,vents:[{kind:"steam",x:-82,z:-34,r:1.6},{kind:"steam",x:-39,z:-26,r:1.3},{kind:"geyser",x:-84,z:-12,r:2.2},{kind:"steam",x:-59,z:8,r:2},{kind:"steam",x:-46,z:20,r:1.5},{kind:"steam",x:-70,z:4,r:1.2},{kind:"steam",x:-70,z:46,r:1.4},{kind:"geyser",x:80,z:-46,r:2.4},{kind:"steam",x:17,z:-44,r:1.5},{kind:"ember",x:-16,z:18,r:4},{kind:"ember",x:14,z:-25,r:3.5},{kind:"ember",x:61,z:-1,r:4}],noGo:qp,look:Yp,height:Xa,deco:{crater:re,peaks:Wa,rocks:Xr}}});function Kp(s,t){let e=0;for(let n=0;n<Qa.length;n++){let i=Qa[n],r=$(((s-i.a[0])*i.ux+(t-i.a[1])*i.uz)/i.ll,0,1),o=s-i.a[0]-i.ux*r,l=t-i.a[1]-i.uz*r,c=U(i.a[3],i.b[3],r),a=o*o+l*l;if(a>=c*c)continue;let h=1-Math.sqrt(a)/c,u=i.s+i.len*r,f=1-Math.abs(Math.sin(u*.19)),p=U(i.a[2],i.b[2],r)*h*Math.sqrt(h)*(.9+.3*f*f*h);p>e&&(e=p)}return e}function tc(s,t){let e=1.1*Bt(s*.03+9,t*.03-4,3)+.14*lt(s*.22,t*.22),n=s-Ja.x,i=t-Ja.z,r=Math.sqrt(n*n+i*i);if(r<56){e=U(Ja.y+.25*e,e,w(20,34,r));let h=w(.45,.85,Math.abs(n)/(r||1)),u=(r-36)/8;e+=5.5*h*Math.exp(-u*u)}for(let h=0;h<th.length;h++){let u=th[h],f=s-u[0],p=t-u[1],d=(f*f+p*p)/(u[2]*u[2]);d<3&&(e+=u[3]*Math.exp(-d*2.2)*(1-w(2,3,d)))}let o=Kp(s,t);o>0&&(e+=o*(1+.3*Bt(s*.09-7,t*.09+3,3))+Math.min(o,6)*.22*Math.abs(lt(s*.24,t*.24)));let l=s-ze.x,c=t-ze.z,a=Math.sqrt(l*l+c*c)/ze.r;return a<1.4&&(e=U(ze.y,e,w(1.015,1.4,a))),e}function $a(s,t,e,n,i,r,o,l=0){let c=tc(s-e,t-n)-.8,a=tc(s+e,t+n)-.8,h=[],u=400,f=d=>{let m=d/u*Math.PI,g=(1-Math.cos(m))/2,x=Math.sin(m),v=lt(d*.044+s,t*.3);return[s-e*Math.cos(m)-n*.02*v,U(c,a,g)+i*Math.pow(x,.72),t-n*Math.cos(m)+l*x+v*.5,U(r,o,Math.pow(x,.6))*(1+.16*lt(d*.076-t,s*.7))]},p=f(0);h.push(p);for(let d=1;d<=u;d++){let m=f(d);(d===u||Math.hypot(m[0]-p[0],m[1]-p[1],m[2]-p[2])>=p[3]*.52)&&(h.push(m),p=m)}return h.map(d=>d.map(m=>Math.round(m*100)/100))}var Ya,Ka,Za,ze,Ja,Yr,Qa,th,eh,nh,Yt,Zp,ja,ih,sh=he(()=>{gi();Ya=[0,0,0],Ka=120,Za=88,ze={x:-28,z:27,r:32,y:-1.2},Ja={x:46,z:-27,y:.6},Yr=[[-114,-48,8,20],[-84,-78,23,27],[-31,-95,34,33],[-8,-82,22,27],[20,-84,31,29],[48,-73,11.5,27],[77,-66,30,28],[98,-44,19,24],[112,-12,9,18]],Qa=[];{let s=0;for(let t=1;t<Yr.length;t++){let e=Yr[t-1],n=Yr[t],i=n[0]-e[0],r=n[1]-e[1],o=Math.hypot(i,r);Qa.push({a:e,b:n,ux:i,uz:r,ll:o*o,len:o,s}),s+=o}}th=[[-64,27,10,5.5],[-49,-18,11,4.5],[-78,6,10,5],[73,-37,11,6],[-74,88,24,19],[2,104,30,14],[88,52,28,17],[-96,-14,20,13],[-39,81,21,2.9]];eh=[$a(-59.5,-36,11.5,0,14,2.7,1.35,1.2),$a(33,66,19,-4,25,3.8,1.9),$a(12,12,4,7.5,8.5,2.1,1,-1)],nh=[[-53,60,2.2,0],[-15,57,2.8,1],[-62,50,3.2,1],[-12,68,2,0],[70,-54,2.6,0],[27,-52,3,1],[69,-20,3.2,1],[25,-20,4,2],[-78,-30,2.8,1],[-42,-27,2.4,0],[-81,-10,3,0],[-34,2,4,2],[4,44,3,1],[22,-40,2.4,0]],Yt=(s,t,e,n=2.4,i=-1)=>({x:s,z:t,r:e,up:n,islet:i}),Zp=s=>s.map(([t,e,n])=>[t,e,n]),ja=(s,t,e,n,i,r={})=>({px:s,pz:t,reach:42,rim:.86,marks:Zp(n),ruins:i,skim:24,lake:!1,ln:!1,lap:{cx:s,cy:30,cz:t+e*28,rx:34,rz:30},dream:{cx:s,cy:19,cz:t+e*8,rx:15,rz:10},...r}),ih={id:"frost",name:"Frostspine",line:"Ice arches, blue pines, northern lights",stations:[{id:0,name:"Lake Shore",c:Ya,R:Ka,depth:Za,station:{x:-38,z:72,yaw:0},beacon:{x:-50,z:40}},{id:1,name:"Spine Saddle",c:Ya,R:Ka,depth:Za,station:{x:48,z:-70,yaw:Math.PI},beacon:{x:0,z:-24}},{id:2,name:"Ice Arch",c:Ya,R:Ka,depth:Za,station:{x:-60,z:-58,yaw:Math.PI},beacon:{x:34,z:32}}],herdHome:{x:-36,z:50,r:16},herdStage:{x:-36,z:53,r:6},longneck:{x:62,z:-8,yaw:1.3},flyer:{cx:0,cy:50,cz:0,rx:92,rz:92},islets:[{x:-158,y:16,z:22,r:9},{x:150,y:27,z:44,r:8},{x:34,y:34,z:-162,r:9},{x:-76,y:12,z:-152,r:7},{x:-22,y:22,z:160,r:10},{x:118,y:9,z:-112,r:6}],homes:[ja(-36,50,-1,[[-33,55],[-45,51],[-37,57],[-24,49],[-45,40],[-30,52],[-49,47]],[[-53,60,2.6],[-15,57,3.2],[-62,50,3.6]]),ja(48,-40,1,[[48,-44],[38,-36],[55,-42],[58,-30],[40,-24],[43,-47],[53,-20]],[[70,-54,3],[25,-20,4.4],[27,-52,3.4]],{ln:!0}),ja(-60,-26,1,[[-58,-29],[-66,-22],[-55,-24],[-57,-6],[-66,-9],[-59,-20],[-62,0]],[[-71,-36,3.6],[-48,-36,3.6],[-42,-27,3],[-81,-10,3.4]],{skim:34})],spots:[[Yt(-44.5,56,1.1),Yt(-29,46,1.2),Yt(-49,34,1.3),Yt(-31,24,1.4),Yt(-64,27,1.6),Yt(-19,6,1.6),Yt(-46,-13,1.9),Yt(-24,-12,2)],[Yt(41,-43,1.1),Yt(59,-44,1.2),Yt(33,-34,1.3),Yt(73,-37,1.5),Yt(54,-16,1.5),Yt(29,-2,1.7),Yt(64,8,1.8),Yt(42,14,1.9)],[Yt(-64.5,-43,1.1),Yt(-55,-28,1.2),Yt(-67,-15,1.3),Yt(-49,-18,1.4,2.6),Yt(-78,6,1.7),Yt(-53,14,1.7),Yt(-55,28,2)]],kinds:{horn:[[-49,46,6],[58,-38,6],[-70,-25,6]],plate:[[-26,45,6],[37,-40,6],[-54,-28,6]],rex:[[-40,42,7],[47,-28,8],[-66,-15,7]],spino:[[-27,33,7],[55,-27,7],[-60,-18,7]],raptor:[[-45,55,5],[44,-51,5],[-63,-28,5]]},pools:[{kind:"ice",x:ze.x,z:ze.z,r:ze.r,y:ze.y}],arches:eh,vents:[{kind:"snowdrift",x:-32,z:-95,r:16},{kind:"snowdrift",x:20,z:-84,r:13},{kind:"snowdrift",x:77,z:-66,r:13},{kind:"snowdrift",x:-84,z:-78,r:11},{kind:"snowdrift",x:-28,z:8,r:18},{kind:"snowdrift",x:-10,z:24,r:10},{kind:"snowdrift",x:-74,z:88,r:10}],rocks:nh,spine:Yr,mere:ze,height:tc,noGo(s,t){for(let e of eh){let n=e[0],i=e[e.length-1];if((s-n[0])**2+(t-n[2])**2<12||(s-i[0])**2+(t-i[2])**2<12)return!0}for(let e of nh)if((s-e[0])**2+(t-e[1])**2<e[2]*e[2])return!0;return!1},look:{ground:{low:[.56,.66,.84],high:[.8,.85,.94],steep:[.095,.14,.24],dark:[.04,.06,.12],pathCol:[.4,.5,.68],band:.45,bandB:[.17,.34,.55],snow:1,gloss:.4,glow:null,grassA:[.07,.13,.22],grassB:[.2,.31,.46],dust:[.82,.88,1]},mix(s,t,e,n,i){let r=Bt(s*.055+3,t*.055+8,3),o=s-ze.x,l=t-ze.z,c=w(1,1.25,Math.sqrt(o*o+l*l)/ze.r),a=$(w(.55,1.05,n+.25*r)+.55*w(18,32,e+9*r),0,1),h=Math.min(Math.abs(t-56-.12*s-5*Math.sin(s*.07))+40*w(14,34,s),Math.abs(s-24-14*Math.sin(t*.055))+40*w(52,74,t)+40*w(-22,-44,t));return[.7*(t>46&&t<82?w(0,6,Math.abs(s+38)-7-.5*Math.max(0,72-t)):1)*$(.34+1.3*r,0,1)*(1-a)*c*(1-w(.9,1,i)),$(1-a*.9,0,1),w(2.6,.6,h)*(1-a)*c,a]}}}});function Ge(s,t){let e=(s.seed??s.id)*37.7;return s.R*(1+.15*Bt(Math.cos(t)*1.7+e,Math.sin(t)*1.7+e,3))}function _e(s,t,e){if(s===rh&&t===oh&&e===ah)return ec;let n=t-s.c[0],i=e-s.c[2];return ec=Math.hypot(n,i)/Ge(s,Math.atan2(i,n)),rh=s,oh=t,ah=e,ec}function jp(s,t){for(let e of pe){let n=s-e.c[0],i=t-e.c[2];if(n*n+i*i<1.44*e.R*e.R&&_e(e,s,t)<=1)return e}return null}function wt(s,t){let e=jp(s,t);if(!e)return null;let n=_e(e,s,t),i=ch(s,t,e,n);for(let r of Jp[e.land]){let o=Math.hypot(s-r.x,t-r.z);o<6.5&&(r.flat===void 0&&(r.flat=ft.pad?ft.pad(e):ch(r.x,r.z,e,_e(e,r.x,r.z))),i=U(r.flat,i,w(2.2,6.5,o)))}return i-2.6*w(.93,1,n)**2}function oc(s,t,e){let n=99;for(let i=1;i<s.pts.length;i++){let r=s.pts[i-1],o=s.pts[i],l=o[0]-r[0],c=o[1]-r[1],a=$(((t-r[0])*l+(e-r[1])*c)/(l*l+c*c||1),0,1);n=Math.min(n,Math.hypot(t-r[0]-l*a,e-r[1]-c*a)/U(r[2],o[2],a))}return n}function fh(s,t){for(let e of Jr)if(e.pts?oc(e,s,t)<1:Math.hypot(s-e.x,t-e.z)<e.r)return e;return null}function Qp(s){let t=dt[s],e=t.beacon,n=t.station,i=t.c[0],r=t.c[2],o=Math.cos(n.yaw)>0?-1:1,l=[n.x,n.z+o*13],c=Math.atan2(e.z-r,e.x-i),a=Math.atan2(l[1]-r,l[0]-i),h=Math.hypot(e.x-i,e.z-r),u=Math.hypot(l[0]-i,l[1]-r),f=a-c;for(;f<0;)f+=it;f<2.2&&(f-=it);let p=11,d=[],m=(_,M)=>{let b=t.c[1];for(let S=0;S<9;S++){let E=wt(_+(S%3-1)*9,M+(Math.floor(S/3)-1)*9);E!==null&&E>b&&(b=E)}for(let S of $e)for(let E of S)Math.hypot(E[0]-_,E[2]-M)<E[3]+9&&E[1]+E[3]>b&&(b=E[1]+E[3]);return b};for(let _=0;_<p;_++){let M=(_+.6)/p,b=c+f*M,S=U(h,u,w(0,1,M))+(t.R*.78-Math.max(h,u)*.6)*Math.sin(Math.PI*M)**1.2,E=i+Math.cos(b)*S,T=r+Math.sin(b)*S;d.push([E,m(E,T)+U(9,12,Math.sin(Math.PI*M)),T])}for(let _=0;_<3;_++)for(let M=1;M<p-1;M++)d[M][1]=Math.max(d[M][1],(d[M-1][1]+d[M+1][1])/2);d.push([l[0],n.y+5.5,l[1]]);let g=dt[$p(s)].station,x=[[0,Math.atan2(-(e.x-g.x),-(e.z-g.z))*nc,-4]],v=x[0][1],y=_=>{for(;_-v>180;)_-=360;for(;_-v<-180;)_+=360;return v=_};for(let _ of[1,3,5,7,9]){let M=d[_],b=d[_+1],S=b[0]-M[0],E=b[2]-M[2],T=Math.hypot(S,E)||1,L=i-M[0],A=r-M[2],P=Math.hypot(L,A)||1;x.push([(_+1)/(p+1.6),y(Math.atan2(-(S/T+.8*L/P),-(E/T+.8*A/P))*nc),-11])}x.push([1,y(n.yaw*nc),-4]);for(let _=0;_<120;_++){let M=0;for(let b=1;b<x.length;b++)M=Math.max(M,Math.abs(x[b][1]-x[b-1][1])/(x[b][0]-x[b-1][0]));if(M<320)break;for(let b=1;b<x.length-1;b++){let S=x[b-1],E=x[b],T=x[b+1];E[1]=U(E[1],U(S[1],T[1],(E[0]-S[0])/(T[0]-S[0])),.35)}}return{via:d,view:x}}var hh,ft,Pe,X,Je,sc,ic,Kr,dt,pe,Jp,Zr,$p,He,Xi,rc,xi,bs,rM,oM,Kn,Jr,$e,uh,rh,oh,ah,ec,ch,lh,Yi,Ie,nc,aM,oe=he(()=>{gi();Ra();Vl();ka();Ql();sh();gi();hh=[Hr,Yl,jl,ih],ft=hh.find(s=>s.id===Hl)||Hr,Pe=ft!==Hr,X=Pe?Hi:1,Je=s=>{if(X===1)return{...s};let t={...s};for(let e of["x","z","r","cx","cz","rx","rz","half","z0","z1"])typeof t[e]=="number"&&(t[e]*=X);return t},sc=-46,ic=-1e3,Kr=new Map,dt=ft.stations.map(s=>{Kr.has(s.c)||Kr.set(s.c,{land:Kr.size,c:[s.c[0]*X,s.c[1],s.c[2]*X]});let{land:t,c:e}=Kr.get(s.c);return{...s,land:t,c:e,R:s.R*X,station:Pe?Je(s.station):s.station,beacon:Pe?Je(s.beacon):s.beacon,seed:Pe?5+hh.indexOf(ft)*11:s.id}}),pe=dt.filter((s,t)=>dt.findIndex(e=>e.land===s.land)===t),Jp=pe.map(s=>dt.filter(t=>t.land===s.land).flatMap(t=>[t.station,t.beacon])),Zr=s=>(s+1)%dt.length,$p=s=>(s+dt.length-1)%dt.length,He=ft.lake||{x:0,z:0,r:1,y:ic,depth:0},Xi=ft.river||{x:0,z0:1e6,z1:1e6,half:1},rc=ft.falls||{x:0,width:1,topY:ic,bottomY:ic},xi=Je(ft.herdHome),bs=Je(ft.herdStage),rM=Je(ft.longneck),oM=Je(ft.flyer),Kn=ft.islets.map(Je),Jr=(ft.pools||[]).map(s=>{let t=Je(s);return s.pts&&(t.pts=s.pts.map(e=>e.map(n=>n*X))),t}),$e=(ft.arches||[]).map(s=>s.map(([t,e,n,i])=>[t*X,e,n*X,i])),uh=(ft.vents||[]).map(s=>{let t=Je(s);return typeof s.r=="number"&&(t.r=s.r),t});rh=null,oh=0,ah=0,ec=0;ch=(s,t,e,n)=>ft.height(s/X,t/X,e,n);lh=s=>s.map(([t,e,n])=>[t*X,e*X,n]),Yi=ft.homes.map(s=>Pe?{...s,px:s.px*X,pz:s.pz*X,reach:s.reach*X,postR:s.reach*X+8,marks:lh(s.marks),ruins:lh(s.ruins),lap:Je(s.lap),dream:Je(s.dream)}:s),Ie=ft.spots.map(s=>s.map(t=>({...t,x:t.x*X,z:t.z*X})));for(let s of Ie)for(let t of s)t.y=t.islet>=0?Kn[t.islet].y:wt(t.x,t.z),t.cy=t.y+t.up;for(let s of dt)s.station.y=wt(s.station.x,s.station.z),s.beacon.y=wt(s.beacon.x,s.beacon.z),s.beacon.cy=s.beacon.y+6;nc=180/Math.PI;aM=dt.map((s,t)=>ft.rides?.[t]||Qp(t))});function Rn(s,t=new Map){if(s===null||typeof s!="object"||ArrayBuffer.isView(s))return s;if(t.has(s))return t.get(s);let e;if(s.isBufferGeometry){t.set(s,e={$:s.isInstancedBufferGeometry?"ig":"g"}),e.at={};for(let n in s.attributes)e.at[n]=Rn(s.attributes[n],t);e.ix=Rn(s.index,t),e.ud=Rn(s.userData,t),e.bs=Rn(s.boundingSphere,t),e.bb=Rn(s.boundingBox,t)}else if(s.isBufferAttribute)t.set(s,e={$:"a",d:s.array,n:s.itemSize,z:s.normalized});else if(s.isSphere)t.set(s,e={$:"s",c:s.center.toArray(),r:s.radius});else if(s.isBox3)t.set(s,e={$:"b",a:s.min.toArray(),b:s.max.toArray()});else if(Array.isArray(s)){t.set(s,e=[]);for(let n of s)e.push(Rn(n,t))}else{t.set(s,e={});for(let n in s)e[n]=Rn(s[n],t)}return e}function Zn(s,t=new Map){if(s===null||typeof s!="object"||ArrayBuffer.isView(s))return s;if(t.has(s))return t.get(s);let e;if(s.$==="g"||s.$==="ig"){t.set(s,e=s.$==="g"?new Gt:new Ce);for(let n in s.at)e.setAttribute(n,Zn(s.at[n],t));s.ix&&e.setIndex(Zn(s.ix,t)),e.userData=Zn(s.ud,t),e.boundingSphere=Zn(s.bs,t),e.boundingBox=Zn(s.bb,t)}else if(s.$==="a")t.set(s,e=new Pt(s.d,s.n,s.z));else if(s.$==="s")t.set(s,e=new pi(new H(...s.c),s.r));else if(s.$==="b")t.set(s,e=new sn(new H(...s.a),new H(...s.b)));else if(Array.isArray(s)){t.set(s,e=[]);for(let n of s)e.push(Zn(n,t))}else{t.set(s,e={});for(let n in s)e[n]=Zn(s[n],t)}return e}function am(){let s=indexedDB.open(sm,1);return s.onupgradeneeded=()=>s.result.createObjectStore(ac),om(s)}async function ph(s,t,e){let n=await am();try{let i=n.transaction(ac,"readwrite");i.objectStore(ac).put(e,im(s,t)),await new Promise((r,o)=>{i.oncomplete=r,i.onerror=i.onabort=()=>o(i.error)})}finally{n.close()}}async function ln(s,t){let e=dh.get(s),n=e&&await e.p;if(dh.delete(s),n!==void 0)try{return Zn(n)}catch(i){console.warn("[skyward] saved part broken",s,i)}return rm.here++,t()}var tm,em,uM,nm,im,sm,ac,rm,om,dh,yi=he(()=>{Ze();oe();tm=["longneck","spino","rex","isleTex","pebble","flyer","runner","raptor","horn","plate"],em=Pe?["land:ground","land:under","land:small","land:far","land:props","land:arch","flora:plants","flora:spread","flora:gmap"]:["isle0hi","isle0uHi","isle0lo","isle0uLo","isle1hi","isle1uHi","isle1lo","isle1uLo","small","far","ruins","map0","map1","leaf","trees"],uM=["longneck","spino","rex","isleTex",...em,"pebble","flyer","runner","raptor","horn","plate"],nm=X===1?ft.id:`${ft.id}@${X}`,im=(s,t)=>`${s}/${tm.includes(t)?"_":nm}/${t}`,sm="skyward-world",ac="parts",rm={stored:0,workers:0,here:0};om=s=>new Promise((t,e)=>{s.onsuccess=()=>t(s.result),s.onerror=s.onblocked=()=>e(s.error||new Error("store busy"))});dh=new Map});var Mh={};Ti(Mh,{ATMOS_GLSL:()=>vh,atmos:()=>$r,atmosInternal:()=>lc,atmosUniforms:()=>lm,initAtmos:()=>cm});function cm(s){let t=s.U||(s.U={});for(let e in Jn)t[e]?t[e].value==null&&(t[e].value=Jn[e].value):t[e]=Jn[e];return Jn=t,t}function lm(s){let t=s&&s.U&&s.U.uFogCol?s.U:Jn;return Object.assign({},t,_h(t))}function $r(s,t={}){if(Array.isArray(s)){for(let o of s)$r(o,t);return s}if(!s||xh.has(s))return s;if(xh.add(s),"fog"in s&&(s.fog=!1),s.isShaderMaterial)return console.warn("[atmos] ShaderMaterial: use ATMOS_GLSL and atmosUniforms(ctx)"),s;let e=s.onBeforeCompile,n=s.customProgramCacheKey,i=!!t.additive||s.blending===Ur,r=n!==hm?n.call(s):e===En.prototype.onBeforeCompile?"":e.toString();return s.onBeforeCompile=function(o,l){e.call(s,o,l),Object.assign(o.uniforms,_h(Jn));let c=o.vertexShader.includes("<project_vertex>")||o.vertexShader.includes("mvPosition");o.vertexShader=`varying vec3 vAtmosRel;
`+yh(o.vertexShader,c?`
  vAtmosRel = mvPosition.xyz * mat3( viewMatrix );
`:`
  vAtmosRel = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz - cameraPosition;
`);let a=i?`
  gl_FragColor.rgb *= atmosFade( cameraPosition + vAtmosRel, cameraPosition );
`:`
  gl_FragColor.rgb = applyAtmos( gl_FragColor.rgb, cameraPosition + vAtmosRel, cameraPosition );
`,h=o.fragmentShader;h.includes("#include <opaque_fragment>")?h=h.replace("#include <opaque_fragment>","#include <opaque_fragment>"+a):h.includes("#include <tonemapping_fragment>")?h=h.replace("#include <tonemapping_fragment>",a+"#include <tonemapping_fragment>"):h=yh(h,a),o.fragmentShader=`varying vec3 vAtmosRel;
`+vh+h},s.customProgramCacheKey=()=>"atmos"+(i?"+":"")+"|"+r,s.needsUpdate=!0,s}var mh,Ki,cc,gh,Jn,lc,_h,vh,xh,hm,yh,hc=he(()=>{Ze();oe();mh=H,Ki=Nt,cc=s=>({value:s}),gh={uTime:()=>0,uWind:()=>new mh(2,0,-1),uGust:()=>.3,uSunDir:()=>new mh(.18,.28,-.94).normalize(),uSunCol:()=>new Ki(4.6,3.3,2),uSkyTop:()=>new Ki(.1,.24,.55),uSkyHor:()=>new Ki(.75,.6,.45),uSkyGlow:()=>new Ki(1.3,.8,.4),uFogCol:()=>new Ki(.5,.5,.55),uFogDen:()=>.0014,uNight:()=>0,uDusk:()=>.2,uHit:()=>new te(0,0,0,99)},Jn={};for(let s in gh)Jn[s]=cc(gh[s]());lc={atGlowDir:cc(Jn.uSunDir.value.clone()),atCloudCol:cc(new Ki(.6,.55,.6))};_h=s=>({atFogCol:s.uFogCol,atFogDen:s.uFogDen,atGlow:s.uSkyGlow,atGlowDir:lc.atGlowDir,atCloudCol:lc.atCloudCol}),vh=`
#ifndef ATMOS_INCLUDED
#define ATMOS_INCLUDED
uniform vec3 atFogCol;
uniform float atFogDen;
uniform vec3 atGlow;
uniform vec3 atGlowDir;
uniform vec3 atCloudCol;
vec3 atmosHaze(vec3 dir){
  float m = max(dot(dir, atGlowDir), 0.0);
  float m2 = m * m, m4 = m2 * m2;
  return mix(atFogCol, atGlow, clamp(0.16 * m2 + 0.44 * m4 * m4 + 0.40 * pow(m, 48.0), 0.0, 1.0));
}
// exponential height fog, integrated along the ray. returns what is LEFT of the object (1 = clear)
float atmosFade(vec3 wp, vec3 cam){
  vec3 d = wp - cam;
  float L = length(d);
  float k = d.y * 0.0145;
  float h = abs(k) < 0.001 ? 1.0 - 0.5 * k : (1.0 - exp(-clamp(k, -12.0, 12.0))) / k;
  float a = atFogDen * exp(-clamp(cam.y, -70.0, 200.0) * 0.0145) * h * L;
  return exp(-min(a, 30.0));
}
vec3 applyAtmos(vec3 col, vec3 wp, vec3 cam){
  vec3 d = wp - cam;
  float sink = 1.0 - smoothstep(${(sc-7).toFixed(1)}, ${(sc+9).toFixed(1)}, wp.y);
  col = mix(col, atCloudCol, sink * smoothstep(1.0, 14.0, length(d)));
  // near things take the plain haze, far things the sun-tinted one: no red film over the meadow
  vec3 hz = mix(atFogCol, atmosHaze(normalize(d + vec3(0.0, 1e-5, 0.0))), smoothstep(10.0, 170.0, length(d)));
  return mix(hz, col, atmosFade(wp, cam));
}
#endif
`,xh=new WeakSet,hm=En.prototype.customProgramCacheKey,yh=(s,t)=>{let e=s.lastIndexOf("}");return s.slice(0,e)+t+s.slice(e)}});function _i(s,t,e){let n=Math.floor(s),i=Math.floor(t),r=Math.floor(e),o=s-n,l=t-i,c=e-r;o=o*o*(3-2*o),l=l*l*(3-2*l),c=c*c*(3-2*c);let a=U(U(ve(n,i,r),ve(n+1,i,r),o),U(ve(n,i+1,r),ve(n+1,i+1,r),o),l),h=U(U(ve(n,i,r+1),ve(n+1,i,r+1),o),U(ve(n,i+1,r+1),ve(n+1,i+1,r+1),o),l);return U(a,h,c)*2-1}function Eh(s,t,e,n){let i=s*e,r=t*e,o=Math.floor(i),l=Math.floor(r),c=i-o,a=r-l;c=c*c*(3-2*c),a=a*a*(3-2*a);let h=o%e,u=l%e,f=(o+1)%e,p=(l+1)%e;return U(U(ve(h,u,n),ve(f,u,n),c),U(ve(h,p,n),ve(f,p,n),c),a)}function bh(s,t,e,n){let i=s*e,r=t*e,o=Math.floor(i),l=Math.floor(r),c=9,a=9;for(let h=-1;h<=1;h++)for(let u=-1;u<=1;u++){let f=(o+u+e)%e,p=(l+h+e)%e,d=o+u+ve(f,p,n)-i,m=l+h+ve(f,p,n+77)-r,g=Math.sqrt(d*d+m*m);g<c?(a=c,c=g):g<a&&(a=g)}return[c,a]}function Ss(){let s=wh,t=new Uint8Array(s*s*4),e=new Float32Array(s*s),n=new Float32Array(s*s),i=(l,c,a)=>Math.round(255*$((l-c)/(a-c),0,1));for(let l=0,c=0;l<s;l++)for(let a=0;a<s;a++,c++){let h=a/s,u=l/s,f=jr(h,u,8,3,4),p=jr(h,u,24,11,3),d=bh(h,u,22,5);t[c*4]=i(f,.2,.8),t[c*4+1]=i(p,.2,.8),t[c*4+2]=i(d[1]-d[0],0,.6),t[c*4+3]=i(d[0],0,.9);let m=jr(h,u,5,41,3),g=(h+.22*(f-.5)+1)%1,x=(u+.22*(m-.5)+1)%1,v=bh(g,x,6,21),y=1-Math.abs(jr(g,x,7,51,4)*2-1)*2.4,_=$((v[1]-v[0])/.09,0,1),M=w(.46,.62,Eh(h,u,9,61)),b=1-(1-_)*M,S=$(y,-.4,1);e[c]=.62*S+.42*v[0]+.55*p+.4*Math.sqrt(b),n[c]=$(.45+.55*w(-.35,.35,S),0,1)*(.35+.65*b)}let r=new Uint8Array(s*s*4),o=(l,c)=>e[(c+s)%s*s+(l+s)%s];for(let l=0,c=0;l<s;l++)for(let a=0;a<s;a++,c++){let h=(o(a-1,l)-o(a+1,l))*2.2,u=(o(a,l-1)-o(a,l+1))*2.2,f=1/Math.hypot(h,u,1);r[c*4]=128+127*h*f,r[c*4+1]=128+127*u*f,r[c*4+2]=i(e[c],.35,1.75),r[c*4+3]=255*n[c]}return{a:t,b:r}}function mc(s){if(uc)return uc;let t=wh,{a:e,b:n}=s||Ss(),i=r=>{let o=new on(r,t,t,Yn,kr);return o.wrapS=o.wrapT=Oi,o.magFilter=Tn,o.minFilter=Xn,o.generateMipmaps=!0,o.anisotropy=4,o.needsUpdate=!0,o};return uc={noise:i(e),rock:i(n)}}function gc(s){let t=mc(),e=s.U;return{iNoise:{value:t.noise},iRock:{value:t.rock},iTime:e.uTime,iWind:e.uWind,iGust:e.uGust,iScroll:Th,iWDir:Ah,iSway:pc,iSunDir:e.uSunDir,iSunCol:e.uSunCol,iGlow:e.uSkyGlow,iNight:e.uNight,iDusk:e.uDusk,iHit:e.uHit}}function io(s,t){let e=s.U.uWind.value,n=Math.hypot(e.x,e.z);n>.05&&Ah.value.set(e.x/n,e.z/n),Th.value+=t*(2.5+n*1.5),pc.value+=(.25+Math.min(1,n/7)*.75-pc.value)*Math.min(1,t*1.5)}function $n(s,t,e,n,i,r={}){let o=new ms(e),l={...gc(s),...r};return o.onBeforeCompile=c=>{Object.assign(c.uniforms,l),c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
`+fc+n.pars).replace("#include <beginnormal_vertex>",n.normal).replace("#include <begin_vertex>",n.begin),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
`+fc+i.pars).replace("#include <lights_lambert_pars_fragment>",`#include <lights_lambert_pars_fragment>
`+um).replace("#include <map_fragment>",i.map).replace("#include <normal_fragment_maps>",i.normal||"").replace("#include <opaque_fragment>",(i.out||"")+`
#include <opaque_fragment>`)},o.fog=!1,$r(o),o.customProgramCacheKey=()=>"isle-"+t,o.userData.iUni=l,o.userData.glsl=fc,o}function no(s,t,e,n,i){for(let r of eo){let[o,l]=fm(s,t,r[0],r[2],r[3],r[5]);if(l>=.999&&o>r[6]+e)continue;let c=U(r[1],r[4],l)+3*l*(1-l);if(o<r[6]+.7||o<e+r[6]&&c>n-1.5&&c<i+1.5)return!0}return!1}function so(s,t){return t>Xi.z0-6?Math.abs(s-Xi.x-1.2*Math.sin(t*.16)*w(Xi.z0,Xi.z0+8,t)*(1-w(-160,-150,t)))/Xi.half:9}function hn(s,t,e){let n=Kn[s],i=Math.hypot(t-n.x,e-n.z)/n.r;return n.y+.35*lt(t*.3+5,e*.3)*w(.12,.5,i)-1.6*w(.6,1.1,i)**2}function yc(){if(Qr)return Qr;let s=[],t=bt(90417),e=[4.6,3.6,1.7],n=[5.2,3,1.6],i=[9.2,8.2,11.5],r=(a,h,u,f,p,d=-1)=>{let m=d>=0?hn(d,h,u):wt(h,u);s.push({x:h,y:m-.15,z:u,kind:f,s:p,rot:t()*it,tint:t(),isl:a,islet:d,r:e[f]*p})},o=(a,h,u,f,p)=>{if(_e(a,h,u)>.9)return!1;let d=wt(h,u);if(Math.hypot(wt(h+1,u)-d,wt(h,u+1)-d)>.75)return!1;for(let m of[a.station,a.beacon])if(Math.hypot(h-m.x,u-m.z)<7.5)return!1;for(let m of Ie)for(let g of m)if(g.islet<0&&Math.hypot(h-g.x,u-g.z)<2.5+e[f]*p)return!1;if(a.id===0&&Math.hypot(h-xi.x,u-xi.z)<xi.r-1||a.id===1&&(ro(h,u)<1.17||so(h,u)<2.6))return!1;for(let m of xc)if(Math.hypot(h-m.x,u-m.z)<6.5)return!1;for(let m of s)if(Math.hypot(h-m.x,u-m.z)<(e[f]*p+m.r)*.72)return!1;return!no(h,u,e[f]*p,d+n[f]*p,d+i[f]*p)},l=[[0,-13.5,3.5,0,1.12],[0,-31,7,0,1.45],[0,31,14,1,1.25],[1,18.5,-233.5,1,1.05],[1,-29,-221,0,1.7],[1,52,-231,0,1.5],[1,-8,-224,0,1]];for(let[a,h,u,f,p]of l)o(dt[a],h,u,f,p)&&r(a,h,u,f,p);for(let a of dt){let h=a.id?40:24,u=0;for(let f=0;f<900&&u<h;f++){let p=t()*it,d=Math.sqrt(t())*.9,m=Ge(a,p)*d,g=a.c[0]+Math.cos(p)*m,x=a.c[2]+Math.sin(p)*m,v=Bt(g*.05+40,x*.05,2);if(v<-.12)continue;let y=v>.2?1:t()<.45?0:t()<.6?2:1,_=.7+t()*.55;o(a,g,x,y,_)&&(r(a.id,g,x,y,_),u++)}}Kn.forEach((a,h)=>{let u=0;for(let f=0;f<40&&u<(a.r>7.5?3:2);f++){let p=t()*it,d=a.r*(.45+t()*.25),m=a.x+Math.cos(p)*d,g=a.z+Math.sin(p)*d,x=u===0?0:t()<.5?2:1,v=.42+t()*.24,y=hn(h,m,g);Math.hypot(m-a.x,g-a.z)<1.2+e[x]*v*.8||no(m,g,e[x]*v,y+n[x]*v,y+i[x]*v)||(r(a.z<-108?1:0,m,g,x,v,h),u++)}});let c=dt[1].station;return Qr=s.filter(a=>{if(a.isl!==1||a.islet>=0)return!0;let h=a.z-c.z,u=(a.x-c.x)/Math.max(1,h),f=a.r/Math.max(4,h);return h>0&&h<170&&u+f>-.03&&u-f<.5?!1:!(a.z>-196&&a.x>2-a.r&&a.x<30+a.r)}),Qr}function dm(s,t,e,n,i){let r=1,o=0,l=0,c=1;if(s.id===1){let a=ro(t,e),h=so(t,e);o=Math.max(1-w(1.04,1.13,a),1-w(1.15,1.6,h))*(1-w(He.y+.3,He.y+1.1,n)),a<1.1&&(c*=U(.65,1,w(He.y-3,He.y,n)))}l=1-w(1.7,2.6,Math.hypot(t-s.station.x,e-s.station.z)+lt(t,e)*.35),l=Math.max(l,(1-w(.5,1.5,_c(s,t,e)+.3*lt(t*.9,e*.9)))*.9,1-w(2.4,4.4,Math.hypot(t-s.beacon.x,e-s.beacon.z))),r=$(1-o-l,0,1);for(let a of yc())if(a.islet<0){let h=t-a.x,u=e-a.z;h*h+u*u<36&&(c*=U(a.kind===2?.6:.72,1,w(.2,a.r*1.05,Math.hypot(h,u))))}for(let a of s.hills){let h=Math.hypot(t-a.x,e-a.z)/a.r;c*=U(1,.86,w(.5,.85,h)*(1-w(.85,1.3,h)))}return[r*(1-.35*w(.96,1,i)),o,l,c]}function Rh(s,t){let e=s.station,n=s.beacon,i=1-t,r=s.id?-26:-17,o=s.id?-212:6;return[i*i*e.x+2*i*t*r+t*t*n.x,i*i*e.z+2*i*t*o+t*t*n.z]}function _c(s,t,e){let n=99,i=pm[s.id];for(let r=0;r<32;r++){let o=i[r][0],l=i[r][1],c=i[r+1][0]-o,a=i[r+1][1]-l,h=$(((t-o)*c+(e-l)*a)/(c*c+a*a),0,1),u=t-o-c*h,f=e-l-a*h;if(u*u+f*f>n*n*1.000001)continue;let p=Math.hypot(u,f);p<n&&(n=p)}return n}function vc(s,t,e,n,i,r,o,l=1){let c=o*13.7,a=m=>m<.09?U(1,.95,m/.09):.95*Math.pow(1-(m-.09)/.91,1.28),h=[lt(o+.5,3.5)*t.R*.16,lt(o+.5,9.5)*t.R*.16],u=$(t.R/48,.16,1.4),f=.05/Math.max(.35,Math.min(1,u*1.4)),p=-1,d=6.4*u;for(let m=0;m<=n;m++){let g=Math.pow(m/n,1.18),x=s.n;for(let v=0;v<e;v++){let y=v/e*it,_=Math.cos(y),M=Math.sin(y),b=r(y),E=i(y)-t.depth*g,T=b*a(g),L=t.c[0]+_*T,A=t.c[2]+M*T,P=1-Math.abs(to(_*2.6+c,g*1.1,M*2.6-c))*2.6,I=to(L*f*2.4,E*f*1.3,A*f*2.4),D=(E/(5.2*u)+.7*_i(_*2+c,0,M*2)+50)%1,R=w(0,.07,g),B=$(T/(9*u),.06,1),C=to(L*f*7,E*f*4,A*f*7),k=R*B*d*(.8*P-.3+.85*I+.34*C+.42*(w(0,.65,D)-w(.86,1,D)-.4));T=Math.max(.02,T+k)+(m?Math.sin(Math.min(1,g/.035)*Math.PI)*.35*u:0),E+=R*I*3.2*u*(1-g);let z=$(.62+k/d*.6+.25*C,.28,1)*U(1,.72,w(.05,.5,g))*U(.72,1,w(0,.05,g)),V=l*(1-w(.02,.2+.1*lt(y*6,o),g));s.v(t.c[0]+_*T+h[0]*g*g,E,t.c[2]+M*T+h[1]*g*g,V,0,0,0,m?z:.8)}p>=0&&s.strip(p,e,x,e),p=x}return{at(m,g){let x=.09+.91*(1-Math.pow($(m/.95,0,1),.78125));return{q:x,y:i(g)-t.depth*x,x:t.c[0]+Math.cos(g)*r(g)*m+h[0]*x*x,z:t.c[2]+Math.sin(g)*r(g)*m+h[1]*x*x}}}}function Mc(s,t,e,n,i,r,o,l,c){let a=-1,h=lt(c,1.5)*i*.8,u=lt(c,7.5)*i*.8;for(let f=0;f<=l;f++){let p=f/l,d=s.n,m=e-r*p;for(let g=0;g<o;g++){let x=g/o*it,v=Math.cos(x),y=Math.sin(x),_=to(v*1.6+c,p*3.2,y*1.6),M=1-Math.abs(_i(v*2.2-c,p,y*2.2))*1.4,b=Math.max(.02,i*Math.pow(1-p,1.15)*(.7+.85*_+.45*M)+i*.2*((m/3.1+40)%1-.5)*(1-p));s.v(t+v*b+h*p*p,m+_*.8,n+y*b+u*p*p,0,0,0,0,$(.45+.4*M+.25*p,.3,1))}a>=0&&s.strip(a,o,d,o),a=d}}function bc(s,t,e,n,i,r,o){let l=Math.max(4,Math.round(t.R/e)),c=s.v(t.c[0],i(t.c[0],t.c[2]),t.c[2],1,0,0,0),a=1;for(let h=1;h<=l;h++){let u=h===l?.9995:h/l,f=h===l?n:Math.max(6,Math.round(it*t.R*u/e)),p=s.n;for(let d=0;d<f;d++){let m=d/f*it,g=o(m)*u,x=t.c[0]+Math.cos(m)*g,v=t.c[2]+Math.sin(m)*g,y=i(x,v,u),_=r(x,v,y,u);s.v(x,y,v,_[0],_[1],_[2],0,_[3])}if(a===1)for(let d=0;d<f;d++)s.t(c,p+(d+1)%f,p+d);else s.strip(c,a,p,f);c=p,a=f}}function mm(s,t,e){let n=new Zi,i=.92*t,r=Math.round(it*s.R/(1.5*t)),o=Math.round(s.depth/(1.05*t)),l=d=>Ge(s,d)*.9995,c=(d,m)=>{let g=wt(d,m);return g===null?s.c[1]-2.6:g};if(e==="top")return bc(n,s,i,r,c,(d,m,g,x)=>dm(s,d,m,g,x),d=>Ge(s,d)),n.build();let a=new Map,u=vc(n,s,r,o,d=>{let m=a.get(d);if(m===void 0){let g=l(d);m=c(s.c[0]+Math.cos(d)*g,s.c[2]+Math.sin(d)*g),a.set(d,m)}return m},l,s.id+1),f=bt(511+s.id),p=s.id?17:13;for(let d=0;d<p;d++){let m=(d+f()*.8)/p*it*2,g=.28+f()*.46,x=u.at(g,m),v=(.085+f()*f()*.13)*s.R;Mc(n,x.x,x.y+v*1.3,x.z,v,v*1.3+s.depth*(.1+f()*.3),Math.max(7,Math.round(20/t)),Math.max(6,Math.round(20/t)),d*3.7+s.id*50+.5)}return n.build()}function Ph(){let s=new Zi,t=bt(733);Kn.forEach((n,i)=>{let r={id:i+3,c:[n.x,n.y,n.z],R:n.r*1.08,depth:n.r*(1.7+t()*.7)},o=h=>Ge(r,h),l=40;bc(s,r,.8,l,(h,u)=>hn(i,h,u),(h,u,f,p)=>{let d=Math.hypot(h-n.x,u-n.z),m=1-w(.7,1.6,d+.3*lt(h,u));return[1-m,0,m,1]},o);let c=h=>o(h)*.9995,a=vc(s,r,l,18,h=>hn(i,n.x+Math.cos(h)*c(h),n.z+Math.sin(h)*c(h)),c,i+7);for(let h=0;h<3;h++){let u=t()*it,f=a.at(.3+t()*.3,u),p=n.r*(.13+t()*.1);Mc(s,f.x,f.y+p*1.5,f.z,p,n.r*(.7+t()*.7),9,8,90+i*5+h)}});let e=(n,i,r,o,l,c)=>{let u=-1;for(let f=0;f<=7;f++){let p=f/7,d=s.n;for(let m=0;m<9;m++){let g=m/9*it,x=Math.cos(g),v=Math.sin(g),y=1+.55*_i(x*1.4+l,p*2.2,v*1.4),_=o*Math.pow(Math.sin(Math.PI*$(p*.9+.06,0,1)),.7)*(1.1-.75*p)*y;s.v(n+x*_,i+o*(.55-1.9*p)*(.8+.2*y),r+v*_,f<3?.9:0,0,0,0,1-.4*p,c)}if(u>=0)s.strip(u,9,d,9);else{let m=s.v(n,i+o*.6,r,1,0,0,0,1,c);for(let g=0;g<9;g++)s.t(m,d+(g+1)%9,d+g)}u=d}};for(let n of dt)for(let i=0,r=0;i<160&&r<(n.id?24:18);i++){let o=t()*it,l=n.R*(1.18+t()*.42),c=n.c[0]+Math.cos(o)*l,a=n.c[2]+Math.sin(o)*l,h=n.c[1]-3-t()*t()*n.depth*.8,u=.5+t()*t()*2.6;no(c,a,u+2,h-3,h+3)||(e(c,h,a,u,i*1.3+n.id*40,.1+t()*.9),r++)}return s.build()}function Ih(){let s=new Zi,t=bt(2207),e=new Oe(1,1),n=e.attributes.position;return gm.forEach(([i,r,o,l,c],a)=>{let h={id:a+11,c:[i,r,o],R:l,depth:c},u=d=>Ge(h,d),f=(d,m,g=0)=>r+l*.2*Math.max(0,Bt(d*2.4/l+a,m*2.4/l,3)+.25)*(1-g)*1.6-1.5*g;bc(s,h,l/6,30,f,()=>[1,0,0,1],u);let p=vc(s,h,30,13,d=>f(i+Math.cos(d)*u(d)*.9995,o+Math.sin(d)*u(d)*.9995,.9995),d=>u(d)*.9995,a+21);for(let d=0;d<4;d++){let m=t()*it,g=p.at(.3+t()*.4,m),x=l*(.08+t()*.07);Mc(s,g.x,g.y+x*1.5,g.z,x,c*(.2+t()*.3),6,5,200+a*9+d)}for(let d=0;d<9;d++){let m=t()*it,g=Math.sqrt(t())*.75,x=i+Math.cos(m)*l*g,v=o+Math.sin(m)*l*g,y=f(x,v,g),_=l*(.05+t()*.05),M=s.n;for(let b=0;b<n.count;b++)s.v(x+n.getX(b)*_*1.5,y+_*(1.5+n.getY(b)*(.8+.3*t())),v+n.getZ(b)*_*1.5,1,0,0,0,.6);for(let b=0;b<n.count;b+=3)s.t(M+b,M+b+1,M+b+2)}}),e.dispose(),s.build()}function Sh(s,t,e,n,i,r,o=3,l=.05){let c=new us(1,1,1,o,Math.max(o,Math.min(7,Math.round(n/Math.max(e,i)*o))),o),a=c.attributes.position,h=s.n,u=c.index,f=.16*Math.min(e,n,i),p=new Map,d=[];for(let m=0;m<a.count;m++){Vt.fromBufferAttribute(a,m);let g=Vt.toArray().map(_=>_.toFixed(3)).join();if(p.has(g)){d.push(p.get(g));continue}Vt.set(Vt.x*e,Vt.y*n,Vt.z*i),dc.set($(Vt.x,-e/2+f,e/2-f),$(Vt.y,-n/2+f,n/2-f),$(Vt.z,-i/2+f,i/2-f));let x=Vt.clone().sub(dc);x.lengthSq()>1e-9&&x.setLength(f),Vt.copy(dc).add(x);let v=_i(Vt.x*2+r,Vt.y*2,Vt.z*2)*l*2;Vt.addScaledVector(x,v*5).applyMatrix4(t);let y=s.v(Vt.x,Vt.y,Vt.z,.25,0,0,1,$(.72+v*3+.2*(a.getY(m)+.5),.4,1));p.set(g,y),d.push(y)}for(let m=0;m<u.count;m+=3)s.t(d[u.getX(m)],d[u.getX(m+1)],d[u.getX(m+2)]);return c.dispose(),h}function Lh(){let s=new Zi,t=bt(4411),e=[],n=new ne,i=new ke,r=new en,o=new ne,l=new H(1,1,1),c=(x,v,y,_,M,b,S,E,T,L,A)=>{n.compose(Vt.set(v,y,_),i.setFromEuler(r.set(M,b,S)),l).premultiply(x),Sh(s,n,E,T,L,t()*90,A)},a=(x,v,y,_,M,b)=>{let S=Vt.set(v,y,_).applyMatrix4(x).clone(),E=Vt.set(0,0,1).transformDirection(x).clone();e.push({v:S,n:E,s:M,id:b})};for(let x of xc){let v=wt(x.x,x.z),y=x.s,_=o.compose(new H(x.x,v,x.z),new ke().setFromEuler(new en(0,x.yaw,0)),l).clone(),M=(b,S)=>(Vt.set(b,0,S).applyMatrix4(_),(wt(Vt.x,Vt.z)??v)-v);if(x.kind==="arch"){let b=2.6*y,S=4.4*y;for(let T of[-1,1]){let L=M(T*b,0)-.5,A=5;for(let P=0;P<A;P++){let I=(S-L)/(A-P);c(_,T*b+(t()-.5)*.08,L+I/2,(t()-.5)*.08,0,(t()-.5)*.12,0,(1.35-P*.05)*y,I*.985,(1.25-P*.04)*y,3),P>0&&P<4&&a(_,T*b,L+I/2,.7*y,.75*y,e.length),L+=I}}let E=9;for(let T=0;T<E;T++){if(T===6||T===7)continue;let L=Math.PI*(1-(T+.5)/E);c(_,Math.cos(L)*b*1.02,S+Math.sin(L)*b*1.02,0,0,0,L-Math.PI/2,1*y,1*y,1.15*y,2)}c(_,b*.55,M(b*.55,1.6)+.25,1.7*y,.5,.4,.3,1*y,1*y,1.1*y,2),c(_,b*1.5,M(b*1.5,2.2)+.2,2.2*y,.2,1.1,1.2,.9*y,.9*y,1.1*y,2)}else if(x.kind==="pillars"){for(let b=0;b<4;b++){let S=(b-1.5)*3.3*y,E=[5.6,3.1,6.4,1.9][b]*y,T=M(S,0)-.4;c(_,S,T+.3,0,0,0,0,1.7*y,.6,1.7*y,2),c(_,S,T+.5+E/2,0,(t()-.5)*.06,t(),(t()-.5)*.06,1*y,E,1*y,3),E>3&&a(_,S,T+E*.55,.62*y,.8*y,e.length),b===2&&c(_,S,T+.6+E,0,.05,.1,.03,1.6*y,.5,1.6*y,2)}c(_,-1.2,M(-1.2,2.4)+.35,2.4,0,.5,1.45,.95*y,3.2,.95*y,3)}else for(let b=0;b<5;b++){let S=b*1.05-.6,E=Math.cos(S)*3.4,T=Math.sin(S)*3.4-1,L=1.5+t()*1.9;c(_,E,M(E,T)+L*.42,T,(t()-.5)*.16,-S+.4,(t()-.5)*.2,.9+t()*.3,L,.5,3)}}for(let x of dt){let v=(_,M,b,S,E)=>{let T=wt(_,M),L=wt(_+.4,M)-wt(_-.4,M),A=wt(_,M+.4)-wt(_,M-.4);n.compose(Vt.set(_,T-.1,M),i.setFromEuler(r.set(A/.8,E,-L/.8,"XZY")),l),Sh(s,n,b,.26,S,t()*99,2,.03)},y=x.station;v(y.x,y.z,1.15,1.15,.3);for(let _=0;_<2;_++){let M=_?11:6,b=_?1.95:1.12;for(let S=0;S<M;S++){if(_&&t()<.2)continue;let E=(S+_*.4)/M*it;v(y.x+Math.cos(E)*b,y.z+Math.sin(E)*b,.72,.92,-E+(t()-.5)*.25)}}for(let _=.09,M=0;_<.94;_+=x.id?.0155:.022,M++){let b=Rh(x,_);v(b[0]+(t()-.5)*.5,b[1]+(t()-.5)*.4,.62+t()*.45,.55+t()*.35,t()*3)}}let h=[],u=[],f=[],p=[],d=new H(0,1,0),m=new H;e.forEach(({v:x,n:v,s:y,id:_},M)=>{m.crossVectors(d,v).normalize();for(let b=0;b<1;b++){let S=h.length/3;for(let[E,T]of[[-1,-1],[1,-1],[1,1],[-1,1]])h.push(x.x+v.x*.13+m.x*E*y*.5,x.y+T*y*.5,x.z+v.z*.13+m.z*E*y*.5),u.push(E,T),f.push(_);p.push(S,S+1,S+2,S,S+2,S+3)}});let g=new Gt;return g.setAttribute("position",new vt(h,3)),g.setAttribute("uv",new vt(u,2)),g.setAttribute("aId",new vt(f,1)),g.setIndex(p),{ruins:s.build(),glyphs:g}}var ve,to,wh,jr,uc,Th,Ah,pc,fc,um,Zi,xc,fm,eo,ro,Qr,pm,Ch,gm,Vt,dc,ws=he(()=>{Ze();hc();yi();oe();ve=(s,t,e)=>{let n=Math.imul(s,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return n=Math.imul(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296};to=(s,t,e)=>.6*_i(s,t,e)+.3*_i(s*2.1,t*2.1,e*2.1)+.15*_i(s*4.3,t*4.3,e*4.3),wh=256;jr=(s,t,e,n,i)=>{let r=.5,o=0,l=0;for(let c=0;c<i;c++)o+=r*Eh(s,t,e,n+c),l+=r,e*=2,r*=.55;return o/l};uc=null;Th={value:0},Ah={value:new Ct(1,0)},pc={value:0};fc=`
uniform sampler2D iNoise, iRock; uniform float iTime, iGust, iScroll, iSway, iNight, iDusk; uniform vec2 iWDir; uniform vec3 iWind, iSunDir, iSunCol, iGlow; uniform vec4 iHit;
// travelling gust fronts, 0..1. Same field drives blades, canopies and the sheen on far ground.
float iGustAt(vec2 p){
  vec2 q = vec2(dot(p, iWDir) - iScroll, dot(p, vec2(-iWDir.y, iWDir.x)));
  float a = textureLod(iNoise, q * vec2(.0125, .0048), 1.).r, b = textureLod(iNoise, q * vec2(.034, .016) + .37, 1.).r;
  return smoothstep(.55, .78, a * .74 + b * .32) * (.45 + .55 * iGust) * iSway;
}
vec3 iGrassTint(vec2 p){
  float n = textureLod(iNoise, p * .0062, 1.).r, m = textureLod(iNoise, p * .023 + .2, 1.).r;
  vec3 c = mix(vec3(.105, .205, .030), vec3(.030, .115, .045), smoothstep(.34, .66, n));
  c = mix(c, vec3(.235, .215, .045), smoothstep(.5, .95, m) * .55);
  return mix(c, vec3(.150, .235, .070), smoothstep(.5, .2, m) * .5);
}
`,um=`
float gWrap = 0., gTrans = 0., gSpec = 0.; vec3 gTransCol = vec3(1.);
void iRE_Direct(const in IncidentLight L, const in vec3 gp, const in vec3 N, const in vec3 V, const in vec3 cn, const in LambertMaterial m, inout ReflectedLight r){
  float nl = dot(N, L.direction), d = saturate((nl + gWrap) / (1. + gWrap));
  r.directDiffuse += d * L.color * BRDF_Lambert(m.diffuseColor);
  if (gTrans > 0.) r.directDiffuse += L.color * gTransCol * BRDF_Lambert(m.diffuseColor) * gTrans * (.22 + 1.9 * pow(saturate(dot(V, -L.direction)), 4.));
  if (gSpec > 0.) r.directDiffuse += L.color * gSpec * pow(saturate(dot(N, normalize(L.direction + V))), 48.) * saturate(nl * 4.);
}
#undef RE_Direct
#define RE_Direct iRE_Direct
`;Zi=class{constructor(){this.p=[],this.m=[],this.a=[],this.i=[]}get n(){return this.p.length/3}v(t,e,n,i,r,o,l,c=1,a=0){return this.p.push(t,e,n),this.m.push(i*255,r*255,o*255,l*255),this.a.push(c*255,a*255),this.p.length/3-1}t(t,e,n){this.i.push(t,e,n)}strip(t,e,n,i){let r=0,o=0;for(;r<e||o<i;){let l=t+r%e,c=n+o%i;o>=i||r<e&&(r+1)/e<=(o+1)/i?(this.t(l,t+(r+1)%e,c),r++):(this.t(l,n+(o+1)%i,c),o++)}}build(){let t=new Gt;return t.setAttribute("position",new vt(this.p,3)),t.setAttribute("aMix",new Pt(new Uint8Array(this.m),4,!0)),t.setAttribute("aAO",new Pt(new Uint8Array(this.a),2,!0)),t.setIndex(this.i),t.computeVertexNormals(),t.computeBoundingSphere(),t}},xc=[{kind:"arch",x:24,z:-20,yaw:-.5,s:1},{kind:"stones",x:-19,z:14,yaw:.5,s:1},{kind:"arch",x:-21,z:-207,yaw:.75,s:1.35},{kind:"pillars",x:45,z:-208,yaw:-.2,s:1.25}],fm=(s,t,e,n,i,r)=>{let o=i-e,l=r-n,c=$(((s-e)*o+(t-n)*l)/(o*o+l*l),0,1);return[Math.hypot(s-e-o*c,t-n-l*c),c]},eo=[];for(let s=0;s<2;s++){let t=dt[s].station,e=t.y+2.2;for(let i of Ie[s])eo.push([t.x,e,t.z,i.x,i.cy,i.z,i.r+.8]);let n=dt[1-s].beacon;eo.push([t.x,e,t.z,n.x,n.cy,n.z,5])}eo.push([0,4,27,rc.x,9,-146,6],[0,4,27,rc.x,-30,-146,4]);ro=(s,t)=>Math.hypot(s-He.x,t-He.z)/He.r;Qr=null;pm=dt.map(s=>Array.from({length:33},(t,e)=>Rh(s,e/32)));Ch=(s,t)=>mm(dt[s],{hi:1,uHi:1.15,lo:2.3,uLo:2.3}[t],t[0]==="u"?"under":"top");gm=[[-205,34,-430,52,78],[236,52,-500,66,96],[-75,92,-680,58,90],[330,6,-300,54,70],[-330,10,-250,60,84],[70,34,-760,70,110],[-170,26,210,46,70],[190,44,300,62,92],[20,78,470,56,88],[-60,14,640,74,110]];Vt=new H,dc=new H});var Pc={};Ti(Pc,{plants:()=>km,props:()=>Lm});function Ji(s,t,e,n,i,r=()=>0,o=.8){let l=[];for(let u=0;u<t.length;u++){let f=Ve([0,1,2].map(g=>t[Math.min(t.length-1,u+1)][g]-t[Math.max(0,u-1)][g])),p=Ve(Rs(Math.abs(f[2])<.9?[0,0,1]:[1,0,0],f)),d=Rs(f,p),m=[];for(let g=0;g<n;g++){let x=g/n*it,v=Se(qt(p,Math.cos(x)),qt(d,Math.sin(x)));m.push({p:Se(t[u],qt(v,e[u])),n:v})}m.d=f,l.push(m)}for(let u=0;u+1<l.length;u++)for(let f=0;f<n;f++){let p=(f+1)%n,d=l[u][f],m=l[u][p],g=l[u+1][f],x=l[u+1][p];s.tri(d.p,m.p,x.p,i(u,f),i(u,p),i(u+1,p),r(u),r(u),r(u+1),d.n,m.n,x.n),s.tri(d.p,x.p,g.p,i(u,f),i(u+1,p),i(u+1,f),r(u),r(u+1),r(u+1),d.n,x.n,g.n)}let c=t.length-1,a=l[c],h=Se(t[c],qt(a.d,e[c]*o));for(let u=0;u<n;u++){let f=(u+1)%n;s.tri(a[u].p,a[f].p,h,i(c,u),i(c,f),i(c,u),r(c),r(c),r(c),a[u].n,a[f].n,a.d)}}function Pm(s){let t=lt(s*1.35+4.2,3.7)+.5*lt(s*3.1,9.1);return t>.5?Am:t>.2?ou:t<-.25?Rm:Tm}function As(s,t,e,n,i,r){let o=e[0]-t[0],l=e[1]-t[1],c=e[2]-t[2],a=n[0]-t[0],h=n[1]-t[1],u=n[2]-t[2],f=l*u-c*h,p=c*a-o*u,d=o*h-l*a,m=Math.hypot(f,p,d)||1,g=p/m,x=i*(.8+.4*Math.abs(lt(t[0]*2.3+n[2],e[1]*3.1+t[2]*1.7))),v=(E,T)=>qt(Im(g>.7?Qn(T,ou,.12):T,g,x*.82),U(.55,1,$((E[1]-r)/1.1,0,1))),y=(E,T)=>{let L=Pm(T);for(let A=1;A+1<E.length;A++)s.tri(E[0],E[A],E[A+1],v(E[0],L),v(E[A],L),v(E[A+1],L))},_=Math.min(t[1],e[1],n[1]),M=Math.max(t[1],e[1],n[1]);if(m<5||M-_<oo*.8||g>.8){y([t,e,n],(t[1]+e[1]+n[1])/3);return}let b=[t,e,n],S=_;for(let E=(Math.floor(_/oo)+1)*oo;E<M-.12;E+=oo){if(E<_+.12)continue;let T=[],L=[];for(let A=0;A<b.length;A++){let P=b[A],I=b[(A+1)%b.length];if((P[1]<=E?T:L).push(P),(P[1]-E)*(I[1]-E)<0){let D=(E-P[1])/(I[1]-P[1]),R=[U(P[0],I[0],D),E,U(P[2],I[2],D)];T.push(R),L.push(R)}}T.length>2&&y(T,(S+E)/2),b=L,S=E}b.length>2&&y(b,(S+M)/2)}function $h(s,t,e,n,i,r,o=1,l=1){let c=au[o],a=r()*50,h=r()*it,u=Math.cos(h),f=Math.sin(h),p=.85+.3*r(),d=m=>{let g=c[m],x=c[m+1],v=c[m+2],y=1+.34*l*lt(g*1.9+a,v*1.9+x*1.3)+.14*l*lt(x*4+a,g*4-v*3),_=$(g*y*1.25,-1,1)*e,M=$(x*y*1.3,-.85,.95)*n,b=$(v*y*1.25,-1,1)*i;return[t[0]+_*u-b*f,t[1]+M,t[2]+_*f+b*u]};for(let m=0;m<c.length;m+=9)As(s,d(m),d(m+3),d(m+6),p,t[1]-n*.7)}function Dn(s,t,e,n,i,r,o,l=0,c=0,a=o()*it){let h=o()*40,u=Math.cos(a),f=Math.sin(a),p=.9+.2*o(),d=i.map(([x,v],y)=>{let _=[];for(let M=0;M<r;M++){let b=M/r*it,S=v*(1+.24*lt(Math.cos(b)*2.2+h,Math.sin(b)*2.2)+.09*lt(M*1.7+y*3.1,h)),E=Math.cos(b)*e*S,T=Math.sin(b)*n*S,L=E*u-T*f,A=E*f+T*u;_.push([t[0]+L,t[1]+x+L*l+A*c,t[2]+A])}return _}),m=x=>[t[0],t[1]+i[x][0]+(x?0:.12),t[2]],g=d.length-1;for(let x=0;x<r;x++){let v=(x+1)%r,y=t[1]+i[g][0];As(s,m(0),d[0][v],d[0][x],p,y);for(let _=0;_<g;_++)As(s,d[_][x],d[_][v],d[_+1][v],p,y),As(s,d[_][x],d[_+1][v],d[_+1][x],p,y);As(s,m(g),d[g][x],d[g][v],p,y)}}function Lm(){let s=new un,t=bt(4021),e=(c,a)=>wt(c*X,a*X),n=[];dt.forEach((c,a)=>{let h=c.station,u=dt[Zr(a)].beacon;for(let f of Ie[a])n.push([h.x,h.z,f.x,f.z,1.8]);n.push([h.x,h.z,u.x,u.z,3],[h.x,h.z,h.x,h.z-Math.cos(h.yaw)*50,4])});let i=(c,a,h)=>{c*=X,a*=X;for(let u of dt)if(Math.hypot(c-u.station.x,a-u.station.z)<5+h||Math.hypot(c-u.beacon.x,a-u.beacon.z)<4+h)return!1;for(let u of Ie)for(let f of u)if(Math.hypot(c-f.x,a-f.z)<2+h)return!1;for(let u of Yi)for(let f of u.marks)if(Math.hypot(c-f[0],a-f[1])<f[2]+h)return!1;for(let[u,f,p,d,m]of n){let g=p-u,x=d-f,v=$(((c-u)*g+(a-f)*x)/(g*g+x*x),0,1);if(Math.hypot(c-u-g*v,a-f-x*v)<m+h)return!1}return!0},r=(c,a,h,u,f,p=1,d=.35)=>{let m=e(c,a);m!==null&&$h(s,[c*X,m+u*(1-d)-u*.2,a*X],h,u,f,t,p)};Gr.forEach(([c,a,h],u)=>{let f=e(c,a);if(f!==null){Dn(s,[c*X,f-.2,a*X],h*.8*X,h*.74*X,[[1.1,.55],[.5,.82],[-.1,.98],[-1.7,.92],[-3.4,.86]],18,t),u%2===0&&Dn(s,[(c+h*.15)*X,f+1.4,(a-h*.1)*X],h*.36*X,h*.3*X,[[1.3,.6],[.7,1],[-.9,.9]],11,t);for(let p=0;p<7;p++){let d=t()*it,m=h*(1.2+.35*t()),g=.8+t()*t()*2.2;i(c+Math.cos(d)*m,a+Math.sin(d)*m,g)&&r(c+Math.cos(d)*m,a+Math.sin(d)*m,g,g*.75,g*.9,g>1.8?1:0)}}});for(let[c,a,h]of Vr){let u=e(c,a);u!==null&&Dn(s,[c*X,u,a*X],h*1.06*X,h*1*X,[[-.08,.86],[-.3,1.06],[-1.1,1],[-1.5,.82],[-2.6,.8]],18,t)}{for(let c=38.4;c<=57.8;){let a=.8+t()*t()*1.9,h=-70+(Wr+.1+(t()-.5)*.9)/X,u=e(48,-70+4.8/X),f=t()*t()*.42-.06;Dn(s,[(c+a*.6)*X,u+f,h*X],a,.55+t()*.55,[[.1,.82],[-.05,1],[-.45,.93],[-.6,1.08],[-1.7,.9],[-3.2,.7]],9,t,(t()-.5)*.16,(t()-.5)*.16,(t()-.5)*.5),c+=a*1.45}for(let c of[-1,1])for(let a=-78;a<=-66;a+=2.6)r(48+c*(9.2+t()*.5),a,.5+t()*.6,.45+t()*.3,.8+t()*.6,0,.3);for(let[c,a,h,u]of[[40,-84,4,3],[55,-84.5,4.5,3]])Dn(s,[c*X,7.6,a*X],h*X,u*X,[[.5,.75],[.15,1],[-.8,.92],[-1.3,.7],[-2.8,.62]],10,t,0,0,0)}for(let[c,a,h,u]of[[22,58,5.5,2.2],[-82,44,7,2.8],[76,-52,6,2.4],[-24,-74,8,3],[38,70,4.2,1.7],[-21,47,2.6,1.1],[92,12,6.5,2.5],[-96,-40,7.5,3]]){let f=e(c,a);if(f===null)continue;let p=c*X,d=a*X,m=f-.4;[[.3,.85],[.18,.56],[.2,.66],[.14,.4],[.18,.32]].forEach(([g,x],v)=>{let y=g*h,_=lt(v*3.1,c)*.28*u,M=lt(v*2.3,a)*.28*u;Dn(s,[p+_,m,d+M],x*u,x*u*.85,[[y*1.04,.8],[y*.7,1.08],[0,.9]],7,t,(t()-.5)*.12,(t()-.5)*.12),m+=y}),Dn(s,[p+.3*u,m,d-.1*u],u*1.15,u*.78,[[u*.95,.5],[u*.72,.95],[u*.22,1.05],[-.1,.45]],8,t,(t()-.5)*.25,(t()-.5)*.25),$h(s,[p-.5*u,m+u*.85,d+.2*u],u*.55,u*.45,u*.55,t,0,1.6);for(let g=0;g<3;g++){let x=t()*it;r(c+Math.cos(x)*u*1.3,a+Math.sin(x)*u*1.3,u*.35,u*.28,u*.3,0)}}for(let c=96;c>-104;c-=6.5)for(let a of[-1,1]){let h=0,u=1e9;for(let g=-24;g<=22;g+=1){let x=An(g,c);x<u&&(u=x,h=g)}let f=c+(t()-.5)*4,p=h;for(;An(p,f)<12.2+t()*.8&&Math.abs(p-h)<30;)p+=a*.5;let d=e(p,f);if(d===null||t()<.2)continue;let m=.8+t()*1.7;i(p,f,m*.7)&&Dn(s,[p*X,d,f*X],m*1.1,m*.85,[[.22+t()*.25,.7],[.08,1],[-.5,.95],[-1.1,.55]],8,t),t()<.55&&r(h+a*(3.5+t()*1.5),f+t()*3,.7+t()*1.3,.6+t(),.7+t(),0)}for(let[c,a]of[[-38,20],[12,18],[-49,-37],[-75,-23],[58,26],[76,10]])for(let h=0;h<5;h++){let u=t()*it,f=3+t()*5,p=c+Math.cos(u)*f,d=a+Math.sin(u)*f,m=.7+t()*1.5;if(!i(p,d,m))continue;let g=e(p,d);g!==null&&(h<2?Dn(s,[p*X,g+.35,d*X],m*1.6,m,[[.3,.85],[.1,1],[-.5,.9]],8,t,(t()-.5)*.45,(t()-.5)*.45):r(p,d,m*.8,m*.6,m*.7,0))}for(let[c,a,h]of[[-22.3,68,.95],[-21.6,65.5,.55],[-22.5,58,.75],[-34.5,68,.45],[-66.5,-48,1.1],[-65.4,-46.6,.5],[-53.6,-47,.65]])r(c,a,h,h*.72,h*.85,1,.25);for(let c=0,a=0;c<700&&a<18&&s.tris<15e3;c++){let h=t()*it,u=Math.sqrt(t())*108,f=Math.cos(h)*u,p=Math.sin(h)*u,d=.3+t()**3*1.6;An(f,p)<14||!i(f,p,d+1)||Bt(f*.05,p*.05,2)<-.05||(r(f,p,d,d*(.55+.3*t()),d*(.7+.4*t()),0),a++)}let o=c=>qt(Cm,c),l=(c,a,h,u,f)=>{let p=[c],d=c,m=a;for(let g=1;g<=3;g++)m=Ve([m[0]+(t()-.5)*.7,m[1]+(t()-.4)*.5,m[2]+(t()-.5)*.7]),d=Se(d,qt(m,h/3)),p.push(d);if(Ji(s,p,[u,u*.75,u*.55,u*.3],f>1?6:4,(g,x)=>o(.72+.12*g+x%2*.1),()=>0,1.6),f>0)for(let g=0;g<2;g++)l(p[1+g],Ve([m[0]+(t()-.5)*1.8,.35+t()*.6,m[2]+(t()-.5)*1.8]),h*.65,u*.5,f-1)};for(let[c,a,h]of[[-23.5,62,2.6],[-69,-44,2.8],[-58,36,3.4],[22,38,3.8],[70,-34,3],[-84,-52,3.6]]){let u=e(c,a);u!==null&&l([c*X,u-.2,a*X],[(t()-.5)*.5,1,(t()-.5)*.5],h,h*.085,2)}for(let[c,a]of[[-22,72],[-70,-50],[30,-50],[-30,30]]){let h=e(c,a);h!==null&&l([c*X,h+.18,a*X],Ve([t()-.5,.04,t()-.5]),2.6,.22,1)}return s.build(!1)}function jh(s){let t=new un,e=s?5:9,n=o=>(l,c)=>Qn(Rc,Cc,(c%2?.75:.05)*(.6+.4*o)),i=o=>$(o/6,0,1)*.5,r=s?[[0,0,0],[0,3,0],[0,5.6,0]]:[[0,-.1,0],[0,.5,0],[0,2.2,0],[0,4,0],[0,5.3,0],[0,5.75,0]];Ji(t,r,s?[.36,.4,.3]:[.3,.38,.4,.37,.32,.2],e,n(1),o=>i(r[o][1]),1.1);for(let[o,l,c,a,h]of[[1,2.1,1.05,2.1,.23],[-1,3,.9,1.5,.2]]){let u=s?[[0,l,0],[o*c,l+.35,.1*o],[o*c,l+a,.1*o]]:[[0,l,0],[o*c*.65,l+.02,.05*o],[o*c,l+.4,.1*o],[o*c*1.03,l+a*.7,.1*o],[o*c*1.03,l+a,.1*o]];Ji(t,u,u.map((f,p)=>h*(p===u.length-1?.75:1)),s?4:7,n(.8),f=>i(u[f][1]),1.1)}return t.build(!0)}function Um(s,t,e,n,i,r,o,l,c){let a=Ve(Rs(e,n)),h=Se(t,qt(e,r*.52)),u=Se(h,qt(a,i*.2)),f=Se(h,qt(a,-i*.2)),p=[];for(let d=0;d<o;d++){let m=d/o*it;p.push(Se(h,Se(qt(n,Math.sin(m)*i*.5),qt(e,-Math.cos(m)*r*.52))))}for(let d=0;d<o;d++){let m=p[d],g=p[(d+1)%o];s.tri(m,g,u,l,l,qt(l,1.35),c),s.tri(g,m,f,qt(l,.75),qt(l,.75),qt(l,1.1),c)}}function Qh(s){let t=new un,e=bt(88);return[[0,0,0,.1,.2],[.3,.02,.15,-.7,2.1],[-.3,0,-.1,.75,1],[.05,.52,.02,-.35,1.4],[-.55,.42,-.15,.55,.4],[.62,.38,.28,-.6,2.6]].slice(0,s?3:6).forEach(([i,r,o,l,c],a)=>{let h=Ve([Math.sin(l)*Math.cos(c),Math.cos(l),Math.sin(l)*Math.sin(c)]),u=Ve(Rs(h,[Math.sin(c),0,-Math.cos(c)]));if(Um(t,[i,r,o],h,u,s?.75:.62,s?.9:.72,s?5:8,Qn(Rc,Cc,e()*.8),r*.3),!s&&a>2){let f=Se([i,r,o],qt(h,.74));for(let p=0;p<3;p++){let d=p*2.1,m=g=>Se(f,[Math.cos(d+g)*.08,0,Math.sin(d+g)*.08]);t.tri(m(0),Se(f,[0,.15,0]),m(2.1),[.55,.035,.12],[.75,.09,.2],[.55,.035,.12],.3)}}}),t.build(!0)}function tu(s){let t=new un;if(Ji(t,s?[[0,-.05,0],[0,.34,0],[0,.66,0]]:[[0,-.05,0],[0,.16,0],[0,.4,0],[0,.62,0],[0,.73,0]],s?[.28,.42,.2]:[.26,.4,.42,.29,.13],s?6:10,(i,r)=>r%2?Qn(Cc,[.45,.33,.1],.35):Rc,()=>0,.4),!s)for(let i=0;i<6;i++){let r=i/6*it,o=(l,c,a)=>[Math.cos(r+l)*c,a,Math.sin(r+l)*c];t.tri(o(0,.05,.75),o(.45,.2,.82),o(.9,.05,.75),[.85,.36,.03],[.95,.66,.08],[.85,.36,.03],.1)}return t.build(!0)}function eu(s){let t=new un,e=bt(19),n=(l,c)=>qt(Dm,.85+c%2*.5+l*.07),i=[[0,-.15,0],[.18,.7,.05],[-.12,1.45,.12],[.1,2.15,-.05],[.28,2.6,-.1]];Ji(t,s?[i[0],i[2],i[4]]:i,s?[.34,.2,.12]:[.4,.25,.2,.17,.11],s?4:7,n,l=>l*.04);let r=s?[[-1.3,3.25,.3,1.5],[1.35,3.45,-.4,1.55],[.1,3.75,.2,1.4]]:[[-1.7,3.15,.35,1.05],[-.8,3.55,-.7,1.1],[.25,3.8,.15,1.2],[1.35,3.5,-.5,1.1],[1.9,3.15,.45,.9],[.55,3.35,1.1,.95],[-.7,3.3,1,.85],[.3,3.3,-1.3,.85]];if(!s)for(let[l,c]of[[2,0],[3,3],[2,5],[3,7],[1,4]]){let[a,h,u]=r[c],f=i[l],p=[U(f[0],a,.55)+(e()-.5)*.4,U(f[1],h,.45),U(f[2],u,.55)+(e()-.5)*.4];Ji(t,[f,p,[a*.92,h-.1,u*.92]],[.13,.085,.04],4,n,d=>d*.2)}let o=s?new ps(1,0).attributes.position.array:au[0];for(let[l,c,a,h]of r){let u=e()*30,f=d=>{let m=1+.4*lt(o[d]*2+u,o[d+2]*2+o[d+1]);return[l+o[d]*h*m,c+o[d+1]*h*.36*m,a+o[d+2]*h*m]},p=d=>Ve([o[d],o[d+1]*1.6+.35,o[d+2]]);for(let d=0;d<o.length;d+=9){let m=g=>Qn(Nm,Fm,$(o[g+1]*.8+.3+(e()-.5)*.3,0,1));t.tri(f(d),f(d+3),f(d+6),m(d),m(d+3),m(d+6),.45,.45,.45,p(d),p(d+3),p(d+6))}}return t.build(!0)}function Bm(s,t,e,n,i,r,o,l,c){let a=-e[2]*r,h=e[0]*r,u=(d,m)=>[t[0]+e[0]*i*d*d+a*m,t[1]+n*(d-.25*d*d),t[2]+e[2]*i*d*d+h*m],f=Ve([e[0]*.3,1,e[2]*.3]);if(c){s.tri(u(0,-1),u(0,1),u(1,0),o,o,l,0,0,1,f,f,f);return}let p=Qn(o,l,.5);s.tri(u(0,-1),u(0,1),u(.55,.6),o,o,p,0,0,.5,f,f,f),s.tri(u(0,-1),u(.55,.6),u(.55,-.6),o,p,p,0,.5,.5,f,f,f),s.tri(u(.55,-.6),u(.55,.6),u(1,0),p,p,l,.5,.5,1,f,f,f)}function nu(s){let t=new un,e=bt(5),n=s?9:13;for(let i=0;i<n;i++){let r=i*2.4+e(),o=Math.sqrt(e())*.2,l=[Math.cos(r),0,Math.sin(r)];Bm(t,[l[0]*o,-.02,l[2]*o],l,.45+e()*.4,.12+e()*.38,s?.04:.024,[.26,.15,.035],Qn([.8,.55,.16],[.95,.76,.36],e()),s||i>10)}return t.build(!0)}function iu(s){let t=new un,e=bt(61),n=s?18:56;for(let i=0;i<n;i++){let r=i*2.39996,o=1-1.75*(i+.5)/n,l=Math.sqrt(1-o*o),c=[Math.cos(r)*l,o,Math.sin(r)*l],a=.45+e()*.22,h=[c[0]*a,.4+c[1]*a*.8,c[2]*a],u=[c[2]*.2*(e()-.5),.25+e()*.25,c[0]*.2*(e()-.5)],f=Ve(Rs(c,Mi)),p=s?.09:.04,d=Qn([.16,.085,.04],[.52,.36,.15],e()),m=Ve([c[0],c[1]+.6,c[2]]);t.tri(Se(u,qt(f,p)),Se(u,qt(f,-p)),h,qt(d,.55),qt(d,.55),d,.2,.2,.7,m,m,m)}return t.build(!0)}function su(s){let t=new un,e=bt(73),n=s?3:7,i=[[.85,.07,.3],[.95,.66,.05],[.9,.85,.75],[.36,.1,.7]];for(let r=0;r<n;r++){let o=r*2.4,l=.07+e()*.3,c=Math.cos(o)*l,a=Math.sin(o)*l,h=.14+e()*.18,u=i[r%5===4?2:r%3===2?1:0],f=s?.085:.065;t.tri([c-.012,0,a],[c+.012,0,a],[c,h,a],[.08,.14,.04],[.08,.14,.04],[.2,.3,.08],0,0,.8,Mi,Mi,Mi);for(let p=0;p<(s?2:4);p++){let d=p/(s?2:4)*it+o,m=(g,x)=>[c+Math.cos(d+g)*x,h+x*.35,a+Math.sin(d+g)*x];t.tri([c,h,a],m(.75,f),m(-.75,f),qt(u,.6),u,u,.8,.85,.85,Mi,Mi,Mi)}}return t.build(!0)}var un,Qn,qt,Se,Ve,Rs,Tm,ou,Am,Rm,Cm,Im,oo,au,Rc,Cc,Dm,Nm,Fm,Mi,vi,ru,km,Ic=he(()=>{Ze();oe();ka();un=class{constructor(){this.p=[],this.n=[],this.c=[],this.b=[]}get tris(){return this.p.length/9}tri(t,e,n,i,r=i,o=i,l=0,c=l,a=l,h,u,f){let p=e[0]-t[0],d=e[1]-t[1],m=e[2]-t[2],g=n[0]-t[0],x=n[1]-t[1],v=n[2]-t[2],y=d*v-m*x,_=m*g-p*v,M=p*x-d*g,b=Math.hypot(y,_,M)||1;y/=b,_/=b,M/=b;let S=[y,_,M];this.p.push(...t,...e,...n),this.n.push(...h||S,...u||S,...f||S),this.c.push(...i,...r,...o),this.b.push(l,c,a)}build(t){let e=new Gt,n=this.p.length/3;e.setAttribute("position",new vt(this.p,3)),e.setAttribute("normal",new vt(this.n,3)),e.setAttribute("color",new vt(this.c,3)),t&&e.setAttribute("aBend",new vt(this.b,1));let i=new(n>65535?Uint32Array:Uint16Array)(n);for(let r=0;r<n;r++)i[r]=r;return e.setIndex(new Pt(i,1)),e.computeBoundingSphere(),e.computeBoundingBox(),e}},Qn=(s,t,e)=>[U(s[0],t[0],e),U(s[1],t[1],e),U(s[2],t[2],e)],qt=(s,t)=>[s[0]*t,s[1]*t,s[2]*t],Se=(s,t)=>[s[0]+t[0],s[1]+t[1],s[2]+t[2]],Ve=s=>{let t=Math.hypot(s[0],s[1],s[2])||1;return[s[0]/t,s[1]/t,s[2]/t]},Rs=(s,t)=>[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]];Tm=[.36,.105,.045],ou=[.55,.23,.085],Am=[.66,.39,.2],Rm=[.15,.048,.042],Cm=[.66,.6,.48];Im=(s,t,e)=>qt(s,(t<0?.62+.24*t:.62+.26*t)*e),oo=1.05;au=[0,1].map(s=>new Oe(1,s).attributes.position.array);Rc=[.055,.135,.06],Cc=[.17,.27,.08],Dm=[.085,.045,.032],Nm=[.075,.115,.03],Fm=[.27,.25,.055];Mi=[0,1,0];vi=(s,t,e,n)=>$(lt(s*e+n,t*e-n)*1.6+.5,0,1),ru=(s,t)=>{let e=An(s,t);return e>13&&e<24?1:0},km=[{name:"column",geo:()=>jh(!1),lite:()=>jh(!0),card:{h:6.2,w:3},count:110,near:45,far:100,sway:.08,shadow:!0,scale:[.6,1.2],r:.45,place:(s,t)=>An(s,t)<15?0:.7*vi(s,t,.035,2)},{name:"tree",geo:()=>eu(!1),lite:()=>eu(!0),card:{h:4.4,w:5.6},count:55,near:50,far:110,sway:.22,shadow:!0,scale:[.7,1.25],r:.4,place:(s,t)=>ru(s,t)?.8:.45*vi(s,t,.028,17)},{name:"pear",geo:()=>Qh(!1),lite:()=>Qh(!0),card:{h:1.4,w:1.7},count:190,near:24,far:70,sway:.06,shadow:!0,scale:[.6,1.3],r:0,place:(s,t)=>.8*vi(s,t,.06,31)},{name:"barrel",geo:()=>tu(!1),lite:()=>tu(!0),card:{h:.9,w:.9},count:170,near:20,far:55,sway:0,shadow:!1,scale:[.6,1.4],r:0,place:(s,t)=>ru(s,t)?.9:.35*vi(s,t,.09,47)},{name:"tuft",geo:()=>nu(!1),lite:()=>nu(!0),card:{h:.85,w:.9},count:2600,near:22,far:60,sway:.9,shadow:!1,scale:[.6,1.25],r:0,place:(s,t)=>vi(s,t,.055,5)},{name:"bush",geo:()=>iu(!1),lite:()=>iu(!0),card:{h:1,w:1.3},count:300,near:24,far:65,sway:.5,shadow:!1,scale:[.6,1.3],r:0,place:(s,t)=>.7*vi(s,t,.04,71)},{name:"flower",geo:()=>su(!1),lite:()=>su(!0),card:{h:.4,w:.8},count:420,near:16,far:38,sway:.6,shadow:!1,scale:[.8,1.4],r:0,place:(s,t)=>vi(s,t,.08,91)>.75?1:.04}]});var Dc={};Ti(Dc,{plants:()=>Xm,props:()=>Wm});function ji(s){let t=[],e=[],n=[],i=[],r={get tris(){return t.length/9},tri(o,l,c,a,h=a,u=a,f=0,p=f,d=f){let m=l[0]-o[0],g=l[1]-o[1],x=l[2]-o[2],v=c[0]-o[0],y=c[1]-o[1],_=c[2]-o[2],M=g*_-x*y,b=x*v-m*_,S=m*y-g*v,E=Math.hypot(M,b,S)||1;M/=E,b/=E,S/=E,t.push(o[0],o[1],o[2],l[0],l[1],l[2],c[0],c[1],c[2]),e.push(M,b,S,M,b,S,M,b,S),n.push(...a,...h,...u),i.push(f,p,d)},leaf(o,l,c,a,h,u,f,p,d){let m=t.length;r.tri(o,l,c,a,h,u,f,p,d);let g=e[m],x=e[m+1],v=e[m+2],y=x<0?-1:1,_=g*y*.5,M=x*y*.5+.7,b=v*y*.5,S=Math.hypot(_,M,b)||1;for(let T=m;T<m+9;T+=3)e[T]=_/S,e[T+1]=M/S,e[T+2]=b/S;let E=e.slice(m,m+3);t.push(o[0],o[1],o[2],c[0],c[1],c[2],l[0],l[1],l[2]),e.push(...E,...E,...E),n.push(...a,...u,...h),i.push(f,d,p)},geo(){let o=new Gt;return o.setAttribute("position",new Pt(new Float32Array(t),3)),o.setAttribute("normal",new Pt(new Float32Array(e),3)),o.setAttribute("color",new Pt(new Float32Array(n),3)),s&&o.setAttribute("aBend",new Pt(new Float32Array(i),1)),o.setIndex(Array.from({length:t.length/3},(l,c)=>c)),o.computeBoundingBox(),o.computeBoundingSphere(),o}};return r}function Hm(s,t,e,n,i,r,o,l,c){let a=t()*it,h=.75+t()*.5,u=t()<.22,f=[],p=[],d=[];for(let y=0;y<6;y++){let _=a+y/6*it,M=Math.cos(_)*i,b=Math.sin(_)*i;f.push([e+M*1.12,r-.5,n+b*1.12]),p.push([e+M+l*.25,r+o*.22,n+b+c*.25]),d.push([e+M*.93+l,r+o+(M*l+b*c)*.3+(t()-.5)*.12,n+b*.93+c])}let m=xt(Om,h),g=u?Ns:xt(Ds,h*.85),x=xt(Ds,h*1.35);for(let y=0;y<6;y++){let _=(y+1)%6,M=y%3===0?2.1:.9+.4*(y*7%3)/2;s.tri(f[y],p[y],p[_],m,xt(g,M),xt(g,M)),s.tri(f[y],p[_],f[_],m,xt(g,M),m),s.tri(p[y],d[y],d[_],xt(g,M),xt(x,M),xt(x,M)),s.tri(p[y],d[_],p[_],xt(g,M),xt(x,M),xt(g,M))}let v=xt(lo,h);for(let y=1;y<5;y++)s.tri(d[0],d[y+1],d[y],v)}function Gm(s,t,e,n,i,r,o){let l=i*2/Math.sqrt(o*1.5),c=l*.56,a=t()*it,h=0;for(let u=-4;u<=4&&h<o;u++)for(let f=-4;f<=4&&h<o;f++){let p=(f+(u&1)*.5)*l,d=u*l*.87,m=Math.hypot(p,d)/i;if(m>.95)continue;let g=e+p,x=n+d,v=(p*Math.cos(a)+d*Math.sin(a))/i,y=r*$((1-m*.75)*(.72+.45*v)+(t()-.5)*.3,.1,1.05);Hm(s,t,g,x,c*(.9+t()*.2),fn(g,x),Math.max(.35,y),Math.cos(a)*y*.05,Math.sin(a)*y*.05),h++}}function Cs(s,t,e,n,i,r,o,l=1){let c=Vm[o].attributes.position,a=t()*90,h=t()*it,u=Math.cos(h),f=Math.sin(h),p=.75+t()*.55,d=.75+t()*.55,m=g=>{let x=c.getX(g),v=c.getY(g),y=c.getZ(g),_=r*(1+.42*lt(x*1.9+y*1.3+a,v*2.1-y+a)),M=x*_*p,b=y*_*d;return[e+M*u-b*f,n+v*_*.78*l,i+M*f+b*u]};for(let g=0;g<c.count;g+=3){let x=m(g),v=m(g+1),y=m(g+2),_=$(((v[2]-x[2])*(y[0]-x[0])-(v[0]-x[0])*(y[2]-x[2]))/(r*r)*2,0,1),M=.7+t()*.7,b=bi(xt(Ls,M),gu,_*_*(t()<.45?.85:.2)),S=E=>xt(b,.35+.65*w(n-r*.5,n+r*.35,E[1]));s.tri(x,v,y,S(x),S(v),S(y))}}function Lc(s,t,e,n,i,r,o,l,c,a=9){let u=[],f=Math.cos(i),p=Math.sin(i),d=fn(e,n),m=fn(e+f*r,n+p*r),g=y=>{let _=y*Math.PI*(.62+c*.45),M=(1-Math.cos(_))/(1-Math.cos(Math.PI*(.62+c*.45))),b=Math.sin(y*Math.PI)*c*r*.22;return[e+f*r*M-p*b,U(d,m,M)-.45+o*Math.sin(_),n+p*r*M+f*b]};for(let y=0;y<=a;y++){let _=y/a,M=g(_),b=g(Math.min(1,_+.04)),S=g(Math.max(0,_-.04)),E=b[0]-S[0],T=b[1]-S[1],L=b[2]-S[2],A=Math.hypot(E,T,L)||1;E/=A,T/=A,L/=A;let P=-p,I=f,D=T*I,R=L*P-E*I,B=-T*P,C=l*(1-.78*_)*(y&1?1.16:.9),k=[];for(let z=0;z<5;z++){let V=z/5*it+y*.23,F=Math.cos(V)*C,N=Math.sin(V)*C;k.push([M[0]+P*F+D*N,M[1]+R*N,M[2]+I*F+B*N])}k.up=z=>Math.sin(z/5*it+y*.23),u.push(k)}for(let y=0;y<a;y++){let _=u[y],M=u[y+1];for(let b=0;b<5;b++){let S=(b+1)%5,E=_.up(b+.5),A=E<-.2&&y<a*.6&&t()<.24?bi(Ns,xu,t()*.5):xt(zm,(y&1?1.9:.8)*(.55+.75*$(E*.5+.5,0,1)));s.tri(_[b],_[S],M[S],A),s.tri(_[b],M[S],M[b],A)}}let x=g(1.04),v=u[a];for(let y=0;y<5;y++)s.tri(v[y],v[(y+1)%5],x,xt(lo,.8))}function cu(s,t,e,n,i,r,o,l){let c=fn(e,n),a=6,h=[],u=[],f=t()*it,p=Math.cos(l)*o,d=Math.sin(l)*o;for(let g=0;g<a;g++){let x=f+g/a*it,v=.7+t()*.6;h.push([e+Math.cos(x)*i*v,c-1.6,n+Math.sin(x)*i*v]),u.push([e+Math.cos(x)*i*v*.5+p*.45,c+r*(.35+t()*.25),n+Math.sin(x)*i*v*.5+d*.45])}let m=[e+p,c+r,n+d];for(let g=0;g<a;g++){let x=(g+1)%a,v=.6+t()*.8,y=xt(Ds,1.1),_=bi(xt(Ds,v*2),lo,v*.4),M=bi(xt(Ds,v*2),lo,1);s.tri(h[g],u[x],h[x],y,_,y),s.tri(h[g],u[g],u[x],y,_,_),s.tri(u[g],m,u[x],_,M,_)}}function Wm(){let s=ji(!1),t=bt(90210);for(let[n,i,r,o,l]of ao.rocks){let c=n*X,a=i*X,h=r*X;if(o===0)Gm(s,t,c,a,h,l,Math.round(8+r*3));else if(o===1){Cs(s,t,c,fn(c,a)+h*.35,a,h*.72,1,1.15);for(let u=0;u<4;u++){let f=t()*it,p=h*(.75+t()*.5),d=h*(.14+t()*.24),m=c+Math.cos(f)*p,g=a+Math.sin(f)*p;Cs(s,t,m,fn(m,g)+d*.25,g,d,0)}}else for(let u=0;u<4;u++){let f=(u-1.5)*h*.62,p=l+(t()-.5)*.35,d=c-Math.sin(l)*f,m=a+Math.cos(l)*f,g=1-Math.abs(u-1.5)*.18;Lc(s,t,d,m,p,h*(1.7+t()*.7)*g,h*(1.1+t()*.7)*g,h*.27*g,t())}}let e=ao.crater;for(let[n,i,r,o]of ao.peaks){let l=r>24;for(let c=0;c<(l?9:6);c++){let a=c/(l?9:6)*it+t()*.6,h=(c%3===0?.12:.22+t()*.25)*o,u=(n+Math.cos(a)*h)*X,f=(i+Math.sin(a)*h)*X;cu(s,t,u,f,(1+t()*1.2)*(l?1.1:.9),(1.8+t()*3)*(l?1.15:.85)*(1-h/o),.4+t(),a)}}for(let n=0;n<46;n++){let i=n/46*it+t()*.09,r=(i*180/Math.PI+360)%360;if(r>130&&r<222||r>248&&r<322)continue;let o=e.crest-.5+t()*3,l=(e.x+Math.cos(i)*o)*X,c=(e.z+Math.sin(i)*o)*X;cu(s,t,l,c,.7+t()*1.1,1+t()*t()*4,.3+t(),i+Math.PI)}for(let n=0;n<28;n++){let i=n/28*it+t()*.15,r=e.lake+.3+t()*2,o=(e.x+Math.cos(i)*r)*X,l=(e.z+Math.sin(i)*r)*X,c=.6+t()*1.3;Cs(s,t,o,Math.max(fn(o,l),e.y-.3)+c*.15,l,c,0,.8)}for(let n of dt){let i=n.station,r=Math.cos(i.yaw)>0?-1:1;for(let o of[-1,1]){let l=i.x+o*(7.5+t()*1.5),c=i.z+r*(9+t()*2);Lc(s,t,l,c,r*Math.PI/2-o*r*(.7+t()*.3),2.8,1.5,.34,.6+t()*.4),Lc(s,t,l+o*1.2,c-r*1.4,r*Math.PI/2-o*r*1.2,2,.9,.24,.8);for(let a=0;a<6;a++){let h=i.x+o*(3.5+t()*9),u=i.z+r*(1+t()*16),f=.1+t()*t()*.42;Cs(s,t,h,fn(h,u)+f*.2,u,f,0)}}}for(let n of dt){let i=n.station,r=Math.cos(i.yaw)>0?-1:1;for(let o=0;o<9;o++){let l=i.x+(o%2?1:-1)*(1+t()*9),c=i.z+r*(3+t()*17),a=t()*it,h=null,u=7,f=.05+t()*.07;for(let p=0;p<=u;p++){let d=f*Math.sin(Math.PI*(.08+.84*p/u)),m=-Math.sin(a)*d,g=Math.cos(a)*d,x=[l+m,fn(l+m,c+g)+.05,c+g],v=[l-m,fn(l-m,c-g)+.05,c-g];if(h){let y=bi(Ns,xu,.25+t()*.6);s.tri(h[0],x,h[1],y),s.tri(h[1],x,v,y)}h=[x,v],a+=(t()-.5)*1.5,l+=Math.cos(a)*.45,c+=Math.sin(a)*.45}}}for(let n=0,i=0;n<900&&i<70;n++){let r=t()*it,o=(40+Math.sqrt(t())*66)*X,l=e.x*X+Math.cos(r)*o,c=e.z*X+Math.sin(r)*o,a=wt(l,c);if(a===null||ft.noGo(l/X,c/X))continue;let h=.25+t()*t()*.8;Cs(s,t,l,a+h*.15,c,h,0),i++}return s.geo()}function co(s,t,e,n,i,r,o,l,c,a,h,u,f){let p=Math.cos(i),d=Math.sin(i),m=-d,g=p,x=v=>[t+p*r*v,e+o*Math.sin(v*Math.PI*.62)-l*v*v,n+d*r*v];for(let v=0;v<a;v++){let y=v/a,_=(v+1)/a,M=x(y),b=x(_),S=c*Math.sin(Math.PI*(.12+.82*y)),E=xt(bi(qm,lu,y),u),T=xt(bi(lu,yu,w(.45,1,_)),u),L=h+(1-h)*y,A=h+(1-h)*_;if(f){let P=x(_+.75/a);for(let I of[-1,1])s.leaf(M,[b[0]+m*S*I,b[1]-S*.3,b[2]+g*S*I],P,E,xt(T,1.15),T,L,A,A)}else{let P=S*.8,I=c*.8*Math.sin(Math.PI*(.12+.82*_))*(v===a-1?0:1),D=[M[0]+m*P,M[1]-P*.2,M[2]+g*P],R=[M[0]-m*P,M[1]-P*.2,M[2]-g*P];s.leaf(D,[b[0]+m*I,b[1]-I*.2,b[2]+g*I],R,E,T,E,L,A,L),I>0&&s.leaf(R,[b[0]+m*I,b[1]-I*.2,b[2]+g*I],[b[0]-m*I,b[1]-I*.2,b[2]-g*I],E,T,T,L,A,A)}}}function dn(s,t,e,n,i,r,o,l,c,a){let h=e[0]-t[0],u=e[1]-t[1],f=e[2]-t[2],p=Math.hypot(h,u,f)||1;h/=p,u/=p,f/=p;let d=-f,m=h,g=Math.hypot(d,m);g<.001?(d=1,m=0):(d/=g,m/=g);let x=u*m,v=f*d-h*m,y=-u*d,_=(M,b,S)=>{let E=S/r*it,T=Math.cos(E)*b,L=Math.sin(E)*b;return[M[0]+d*T+x*L,M[1]+v*L,M[2]+m*T+y*L]};for(let M=0;M<r;M++){let b=_(t,n,M),S=_(t,n,M+1),E=_(e,i,M+1),T=_(e,i,M),L=.75+.5*(M*5%4)/3;s.tri(b,E,S,xt(o,L),xt(l,L),xt(o,L),c,a,c),s.tri(b,T,E,xt(o,L),xt(l,L),xt(l,L),c,a,a)}}function hu(s){let t=ji(!0),e=bt(11),n=[.34,3.1,.1],i=[.02,1.1,0],r=[.12,2.2,.03],o=s?3:5;s?dn(t,[0,-.2,0],n,.26,.15,3,ti,ti,0,.25):(dn(t,[0,-.2,0],i,.3,.21,o,xt(ti,.6),ti,0,.05),dn(t,i,r,.24,.18,o,xt(ti,.7),xt(ti,1.4),.05,.12),dn(t,r,n,.2,.17,o,xt(ti,.8),xt(ti,1.6),.12,.25));let l=s?5:9,c=s?4:7;for(let a=0;a<l;a++){let h=a/l*it+e()*.55;co(t,n[0],n[1]-.12,n[2],h,1.8+e()*.9,.35+e()*.35,1.7+e()*.8,s?.42:.34,s?3:6,.3,.5+e()*.25,!s)}for(let a=0;a<c;a++){let h=(a+.5)/c*it+e()*.5;co(t,n[0],n[1]+.12,n[2],h,1.2+e()*.7,.95+e()*.4,.75+e()*.45,s?.36:.27,s?2:4,.3,.9+e()*.35,!s)}if(!s)for(let a=0;a<3;a++)co(t,n[0],n[1]+.1,n[2],a*2.1+.4,.55,.95,.05,.1,2,.3,1.5,!1);return t.geo()}function uu(s){let t=ji(!0),e=bt(23),n=s?5:8;for(let i=0;i<n;i++){let r=i/n*it+e()*.5;co(t,0,.04,0,r,.6+e()*.35,.55+e()*.3,.45,s?.2:.19,s?2:3,.1,.8+e()*.45,!s)}return t.geo()}function fu(s){let t=ji(!0),e=bt(37),n=s?5:16;for(let i=0;i<n;i++){let r=e()*it,o=e()*.22,l=Math.cos(r)*o,c=Math.sin(r)*o,a=.32+e()*.38,h=.1+e()*.22,u=s?.05:.028,f=r+(e()-.5);t.leaf([l-Math.sin(f)*u,-.03,c+Math.cos(f)*u],[l+Math.cos(f)*h,a,c+Math.sin(f)*h],[l+Math.sin(f)*u,-.03,c-Math.cos(f)*u],[.03,.008,.01],xt(yu,.8+e()*.7),[.03,.008,.01],0,1,0)}return t.geo()}function du(s){let t=ji(!0),e=bt(41),n=s?8:26;for(let i=0;i<n;i++){let r=i*2.4+e(),o=.25+e()*1.2,l=.55+e()*.45,c=Math.cos(o),a=Math.cos(r)*c,h=Math.sin(r)*c,u=Math.sin(o),f=s?.2:.11,p=[a*.1,.1+u*.1,h*.1],d=[a*l,.1+u*l,h*l],m=[a*l*.45,.1+u*l*.45,h*l*.45],g=.7+e()*.8,v=e()<.14?Ns:xt(gu,g*.55);t.leaf(p,[m[0]-Math.sin(r)*f,m[1],m[2]+Math.cos(r)*f],d,xt(Ls,.6),xt(Ls,g),v,.05,.2,.45),s||t.leaf(p,d,[m[0]+Math.sin(r)*f,m[1],m[2]-Math.cos(r)*f],xt(Ls,.6),v,xt(Ls,g*1.5),.05,.45,.2)}return t.geo()}function pu(s){let t=ji(!0),e=bt(53),n=s?3:5,i=[.1,1.4,-.05],r=[-.12,2.7,.08],o=[.18,3.9,0];dn(t,[0,-.2,0],i,.27,.17,n,xt(je,.7),je,0,.05),dn(t,i,r,.17,.12,n,je,xt(je,1.4),.05,.15),dn(t,r,o,.12,.03,n,je,xt(je,2),.15,.35);let l=s?4:8;for(let c=0;c<l;c++){let a=[i,r,r,i,o,r,i,o][c],h=c*2.3+e(),u=.8+e()*.8,f=[a[0]+Math.cos(h)*u*.65,a[1]+u*.25,a[2]+Math.sin(h)*u*.65],p=[f[0]+Math.cos(h+.6)*u*.35,f[1]+u*.55,f[2]+Math.sin(h+.6)*u*.35];if(dn(t,a,f,.085,.05,3,je,xt(je,1.3),.1,.3),dn(t,f,p,.05,.012,3,xt(je,1.3),Ns,.3,.55),!s){let y=[f[0]+Math.cos(h-1.1)*.45,f[1]+.3,f[2]+Math.sin(h-1.1)*.45];dn(t,f,y,.035,.008,3,je,je,.3,.6)}let d=s?.11:.075,m=[p[0],p[1]+d*1.7,p[2]],g=[p[0]+d,p[1],p[2]],x=[p[0]-d*.5,p[1],p[2]+d*.87],v=[p[0]-d*.5,p[1],p[2]-d*.87];t.tri(g,m,x,Nn,Nn,Nn,.55),t.tri(x,m,v,Nn,Nn,Nn,.55),t.tri(v,m,g,Nn,Nn,Nn,.55)}return t.geo()}function Ps(s,t){for(let e of dt){let n=e.station,i=(t-n.z)*(Math.cos(n.yaw)>0?-1:1),r=Math.abs(s-n.x);if(i>-4&&i<46&&r<17)return 1}return 0}var ao,xt,bi,Ds,lo,Om,Ls,gu,zm,xu,Ns,fn,Vm,ti,qm,lu,yu,je,Nn,mu,$i,Is,Xm,Nc=he(()=>{Ze();oe();ao=ft.deco||{crater:{x:0,z:0,crest:38},peaks:[],rocks:[]};xt=(s,t)=>[s[0]*t,s[1]*t,s[2]*t],bi=(s,t,e)=>[U(s[0],t[0],e),U(s[1],t[1],e),U(s[2],t[2],e)],Ds=[.04,.03,.034],lo=[.23,.135,.1],Om=[.012,.01,.013],Ls=[.014,.013,.022],gu=[.12,.085,.14],zm=[.03,.023,.028],xu=[2.6,.55,.05],Ns=[.55,.09,.02],fn=(s,t)=>{let e=wt(s,t);return e===null?0:e};Vm=[new Oe(1,0),new Oe(1,1)];ti=[.05,.026,.02],qm=[.075,.006,.01],lu=[.33,.028,.018],yu=[.85,.2,.025],je=[.016,.012,.014],Nn=[3.2,.85,.08];mu=ao.crater,$i=(s,t)=>Math.hypot(s/X-mu.x,t/X-mu.z);Is=(s,t,e,n)=>lt(s/X*e+n,t/X*e-n*1.7),Xm=[{name:"treefern",geo:()=>hu(!1),lite:()=>hu(!0),card:{h:4.4,w:4.6},count:130,near:34,far:85,sway:.45,shadow:!0,scale:[.75,1.45],r:.4,place:(s,t)=>Ps(s,t)||$i(s,t)<52?0:w(.05,.45,Is(s,t,.045,3))},{name:"redfern",geo:()=>uu(!1),lite:()=>uu(!0),card:{h:.9,w:1.7},count:900,near:22,far:55,sway:.6,shadow:!1,scale:[.6,1.35],r:0,place:(s,t)=>$i(s,t)<42?0:(Ps(s,t)?.25:1)*w(-.05,.4,Is(s,t,.075,9))},{name:"embergrass",geo:()=>fu(!1),lite:()=>fu(!0),card:{h:.65,w:.8},count:2600,near:20,far:48,sway:1,shadow:!1,scale:[.6,1.3],r:0,place:(s,t)=>$i(s,t)<38?0:(Ps(s,t)?.55:1)*(.08+.92*w(-.15,.35,Is(s,t,.06,21)))},{name:"glassbush",geo:()=>du(!1),lite:()=>du(!0),card:{h:1.1,w:1.8},count:280,near:26,far:70,sway:.12,shadow:!0,scale:[.6,1.5],r:0,place:(s,t)=>$i(s,t)<34?0:(Ps(s,t)?.12:1)*($i(s,t)<52?.8:w(0,.45,-Is(s,t,.055,4)))},{name:"chartree",geo:()=>pu(!1),lite:()=>pu(!0),card:{h:4.5,w:3.4},count:60,near:36,far:100,sway:.2,shadow:!0,scale:[.8,1.5],r:.35,place:(s,t)=>{let e=$i(s,t);if(Ps(s,t)||e<34)return 0;let n=w(34,14,Math.hypot(s/X+68,t/X-2));return $(Math.max(n,w(60,45,e))*w(-.1,.4,Is(s,t,.09,31)),0,1)}}]});var Hc={};Ti(Hc,{plants:()=>s1,props:()=>Ym});function es(s){let t=[],e=[],n=[],i=[],r=[],o=at(),l=at(),c=at(),a=(u,f,p,d)=>(t.push(u.x,u.y,u.z),e.push(f.x,f.y,f.z),n.push(p[0],p[1],p[2]),s&&r.push(d||0),t.length/3-1),h={tri(u,f,p,d,m=d,g=d,x=0,v=x,y=x){if(o.subVectors(f,u),l.subVectors(p,u),c.crossVectors(o,l),c.lengthSq()<1e-12)return;c.normalize();let _=a(u,c,d,x);a(f,c,m,v),a(p,c,g,y),i.push(_,_+1,_+2)},quad(u,f,p,d,m,g=m,x=m,v=m){h.tri(u,f,p,m,g,x),h.tri(u,p,d,m,x,v)},vert:a,idx:i,geo(){let u=new Gt;return u.setAttribute("position",new vt(t,3)),u.setAttribute("normal",new vt(e,3)),u.setAttribute("color",new vt(n,3)),s&&u.setAttribute("aBend",new vt(r,1)),u.setIndex(i),u.computeBoundingSphere(),u.computeBoundingBox(),u}};return h}function Si(s,t,e,n,i,r,o,l,c=!0,a=Fc){let h=new Map,u=l*2.3,f=g=>{let x=h.get(g);if(!x){let v=1+.32*Bt(g.x*1.7+l*3.1+g.y,g.z*1.7-l,3)+.14*Math.sin(g.x*9+l)*Math.sin(g.z*7+g.y*5),y=g.x*i*v,_=g.z*o*v;x=at(t+y*Math.cos(u)-_*Math.sin(u),e+g.y*r*v*(g.y<0?.6:1),n+y*Math.sin(u)+_*Math.cos(u)),h.set(g,x)}return x},p=at(),d=at(),m=new Map;for(let g of c?_u.fine:_u.coarse){let[x,v,y]=g.map(S=>{let E=`${S.x.toFixed(3)},${S.y.toFixed(3)},${S.z.toFixed(3)}`,T=m.get(E);return T||m.set(E,T=S),f(T)});p.subVectors(v,x).cross(d.subVectors(y,x)).normalize();let _=w(.35,.72,p.y),M=.75+.25*w(-.6,.6,p.y),b=we(a,Uc,w(e-r,e+r,x.y)).map(S=>S*M);s.tri(x,v,y,we(b,Bs,_))}}function De(s,t,e,n,i,r,o,l,c,a,h=0){let u=bt(a*7919+13),f=e.clone().normalize(),p=Math.abs(f.y)<.9?at(0,1,0).cross(f).normalize():at(1,0,0).cross(f).normalize(),d=f.clone().cross(p),m=(S,E,T)=>Array.from({length:o},(L,A)=>{let P=A/o*it+T,I=.75+.5*u();return t.clone().addScaledVector(f,n*S+(u()-.5)*n*.05).addScaledVector(p,Math.cos(P)*i*E*I).addScaledVector(d,Math.sin(P)*r*E*I)}),g=t.clone().addScaledVector(f,n),x=m(-.08,1.15,0),v=m(.42+.15*u(),.62,.3),y=we(l,c,.45),_=at(),M=at(),b=(S,E,T,L,A,P)=>{_.subVectors(E,S).cross(M.subVectors(T,S)).normalize();let I=h?h*w(.2,.6,_.y):0;s.tri(S,E,T,we(L,Bs,I),we(A,Bs,I),we(P,Bs,I))};for(let S=0;S<o;S++){let E=(S+1)%o;b(x[S],v[E],x[E],l,y,l),b(x[S],v[S],v[E],l,y,y),b(v[S],g,v[E],y,h?we(c,Bs,h):c,y)}}function Bc(s,t,e,n,i){let r=t.map((o,l)=>{let c=t[Math.min(l+1,t.length-1)].clone().sub(t[Math.max(l-1,0)]).normalize(),a=Math.abs(c.y)<.9?at(0,1,0).cross(c).normalize():at(1,0,0).cross(c).normalize(),h=c.clone().cross(a);return Array.from({length:n},(u,f)=>{let p=f/n*it;return o.clone().addScaledVector(a,Math.cos(p)*e[l]).addScaledVector(h,Math.sin(p)*e[l])})});for(let o=1;o<r.length;o++)for(let l=0;l<n;l++){let c=(l+1)%n,a=i((o-1)/(r.length-1)),h=i(o/(r.length-1));s.quad(r[o-1][l],r[o-1][c],r[o][c],r[o][l],a,a,h,h)}}function Tu(){return Fs||(Fs=[],dt.forEach((s,t)=>{let e=s.station,n=[...Ie[t],dt[(t+1)%dt.length].beacon];for(let i of n)Fs.push([e.x,e.z,i.x,i.z])}),Fs)}function Us(s,t,e){for(let n of Tu())if(Au(s,t,n)<e)return!1;for(let n of Yi)for(let i of n.marks)if(Math.hypot(s-i[0],t-i[1])<e+2)return!1;for(let n of dt)for(let i of[n.station,n.beacon])if(Math.hypot(s-i.x,t-i.z)<e+5)return!1;return!0}function Ym(){let s=es(!1),t=bt(4411),e=()=>s.idx.length/3,n=ft.spine,i=0,r=1;for(let a=1;a<n.length;a++){let h=n[a-1],u=n[a],f=(u[0]-h[0])*X,p=(u[1]-h[1])*X,d=Math.hypot(f,p),m=f/d,g=p/d;for(;i<d;i+=4+9*t()*t()+2*t()){let x=i/d,v=h[0]*X+f*x+(t()-.5)*3.5,y=h[1]*X+p*x+(t()-.5)*3.5,_=Qe(v,y);if(r++,_===null)continue;let M=t()<.45,b=(M?5.6:2.9)*(.6+.85*t())*w(5,22,_),S=b*.37;if(!(b<1||!Us(v,y,6))&&(De(s,at(v,_-1.2,y),at(-m*.55+(t()-.5)*.55,1,-g*.55+(t()-.5)*.55),b+1.2,S*1.7,S*.85,5,Fc,Uc,r,1),M))for(let E of[-1,1]){if(t()<.4)continue;let T=4+3*t(),L=v-g*E*T,A=y+m*E*T,P=Qe(L,A);P!==null&&Us(L,A,5)&&De(s,at(L,P-.8,A),at(-g*E*.7,1,m*E*.7),b*(.3+.3*t())+.8,S,S*.65,4,Fc,Uc,r*3+E,.95)}}i-=d}ft.rocks.forEach(([a,h,u,f],p)=>{let d=a*X,m=h*X,g=u*X,x=Qe(d,m);if(x!==null)if(f===0)Si(s,d,x+g*.35,m,g*.85,g*.68,g*.75,p+3),Si(s,d+g*.8,x+.1,m+g*.35,g*.36,g*.3,g*.34,p+40,!1);else if(f===1){for(let v=0;v<8;v++){let y=v*2.4,_=v?g*(.25+.5*t()):0,M=v?g*(.7+1.1*t()):g*2.5,b=d+Math.cos(y)*_,S=m+Math.sin(y)*_;De(s,at(b,x-.3,S),at(Math.cos(y)*_*.17,1,Math.sin(y)*_*.17),M,M*.13,M*.11,6,v%3?ii:ni,pn,p*31+v,.15)}Si(s,d,x-.1,m,g*.75,g*.28,g*.75,p+7,!1,ni)}else Km(s,d,x,m,g,p)});let o=(a,h,u,f,p,d)=>{let m=bt(a*31+h*17+9001|0),g=0;for(let x=0;x<p;x++){g+=x?2.2+5.6*m()*m():0;let v=(m()-.5)*3,y=(a+u*g-f*v)*X,_=(h+f*g+u*v)*X,M=Qe(y,_),b=d*(.5+1.1*m()*m()),S=b*(.45+.7*m()),E=(m()-.5)*1.1,T=d*.13+b*.06,L=2.1+.6*m();if(M===null||!Us(y,_,3))continue;let A=-f*Math.cos(E)-u*Math.sin(E),P=u*Math.cos(E)-f*Math.sin(E),I=[],D=[];for(let R=0;R<=7;R++){let B=R/7;I.push(at(y+A*S*B*B,M-.6+b*Math.sin(B*L),_+P*S*B*B)),D.push(T*(1-B)**1.5+.04)}Bc(s,I,D,5,R=>we(ni,pn,w(.1,1,R)))}};o(76,-12,-.15,1,7,5.5),o(-8,-44,1,-.25,4,3.6),o(-92,30,.5,.85,6,5.5),[[-95,58,13],[-101,6,10],[96,16,14],[70,44,10],[62,88,12],[-16,96,9],[88,-18,9],[-92,-38,11],[6,-52,6],[-30,-55,5]].forEach(([a,h,u],f)=>{let p=a*X,d=h*X,m=Qe(p,d);if(!(m===null||!Us(p,d,6))){for(let g=0;g<6;g++){let x=g*2.4+f,v=g?u*(.12+.16*t()):0,y=g?u*(.3+.4*t()):u;De(s,at(p+Math.cos(x)*v,Qe(p+Math.cos(x)*v,d+Math.sin(x)*v)-.6,d+Math.sin(x)*v),at(Math.cos(x)*v*.05,1,Math.sin(x)*v*.05),y,y*.11,y*.09,6,g%2?ii:ni,pn,f*53+g,.2)}Si(s,p+1.5,m,d-1,u*.22,u*.12,u*.2,f+90,!1)}}),$e.forEach((a,h)=>{for(let u=2;u<a.length-2;u++){let[f,p,d,m]=a[u],g=Qe(f,d);if(!(g===null||p-g<5))for(let x=0;x<3;x++){let v=.4+1.9*t()*t()*(h===0?1:1.6);De(s,at(f+(t()-.5)*m,p-m*.72,d+(t()-.5)*m),at(0,-1,0),v,.13+v*.07,.13+v*.07,3,ii,pn,u*17+x+h)}}for(let u of[a[0],a[a.length-1]])if(Qe(u[0],u[2])!==null)for(let p=0;p<9;p++){let d=p*2.4+h,m=u[3]*(.75+.4*t()),g=u[0]+Math.cos(d)*m,x=u[2]+Math.sin(d)*m,v=1+2.6*t();De(s,at(g,Qe(g,x)-.4,x),at(Math.cos(d)*.45,1,Math.sin(d)*.45),v,v*.2,v*.14,5,ni,pn,h*100+p,.25)}}),[[-44.6,61.5,1.5],[-31,60.5,1.2],[-47.5,56,2.2],[-27.5,55,1.9],[-42.6,65.5,.7],[-33.2,66,.6]].forEach(([a,h,u],f)=>{let p=a*X,d=h*X,m=Qe(p,d);if(m!==null){for(let g=0;g<4;g++){let x=g*2.4+f,v=g?u*.45:0,y=g?u*(.35+.35*t()):u;De(s,at(p+Math.cos(x)*v,m-.25,d+Math.sin(x)*v),at(Math.cos(x)*.3,1,Math.sin(x)*.3),y,y*.2,y*.16,5,g%2?ii:ni,pn,f*71+g,.35)}Si(s,p+(f%2?.9:-.9),m+.05,d+.5,u*.55,u*.3,u*.45,f+300,!1)}});let c=ft.mere;for(let a=0,h=0;a<70&&h<900&&e()<12600;h++){let u,f;if(h%3===0){let m=t()*it,g=c.r*(1.05+.2*t());u=(c.x+Math.cos(m)*g)*X,f=(c.z+Math.sin(m)*g)*X}else u=(t()*220-110)*X,f=(t()*220-110)*X;let p=Qe(u,f),d=.45+1.5*t()*t();if(!(p===null||!Us(u,f,3.5)))if(a++,a%4)Si(s,u,p+d*.2,f,d,d*.65,d*.85,a+200,!1);else for(let m=0;m<3;m++)De(s,at(u+(m-1)*d*.5,p-.2,f+m%2*d*.4),at((m-1)*.4,1,(t()-.5)*.5),d*(1+t()*1.4),d*.28,d*.2,5,ii,pn,a*7+m,.2)}return s.geo()}function Km(s,t,e,n,i,r){let o=r*1.9+.6,l=Math.cos(o),c=Math.sin(o),a=-c,h=l,u=m=>we(ho,ei,w(0,.7,m)),f=(m,g,x)=>at(t+l*m+a*g,e+x,n+c*m+h*g),p=[],d=[];for(let m=0;m<=10;m++){let g=m/10;p.push(f((g-.55)*i*2.3,0,i*(.15+.55*Math.sin(Math.PI*g*.9)))),d.push(i*(.05+.07*g))}Bc(s,p,d,5,()=>ei);for(let m=1;m<10;m++)De(s,p[m],at(-l*.4,1,-c*.4),i*.28,i*.05,i*.035,4,ei,ei,r+m);for(let m=2;m<9;m++)for(let g of[-1,1]){let x=p[m],v=x.y-e,y=i*(.45+.25*Math.sin(m/10*Math.PI)),_=[],M=[];for(let b=0;b<=5;b++){let S=b/5,E=S*2.2;_.push(at(x.x+a*g*y*Math.sin(E)-l*S*i*.12,e-.35+(v+.35)*(.5+.5*Math.cos(E*1.35)),x.z+h*g*y*Math.sin(E)-c*S*i*.12)),M.push(i*.055*(1-.6*S))}Bc(s,_,M,4,b=>u(1-b))}Si(s,...f(i*1.45,0,i*.3).toArray(),i*.34,i*.26,i*.28,r+5,!1,ho);for(let m of[-1,1])De(s,f(i*1.55,m*i*.14,i*.32),at(l,-.12,c),i*.85,i*.14,i*.1,5,ei,ei,r+20+m),De(s,f(i*1.5,m*i*.12,i*.06),at(l,.08,c),i*.68,i*.08,i*.06,4,ho,ei,r+30+m),De(s,f(i*1.35,m*i*.2,i*.46),at(-l*.6+a*m*.5,.9,-c*.6+h*m*.5),i*.75,i*.09,i*.09,5,ho,ei,r+40+m);for(let m=0;m<9;m++){let g=m*2.4,x=i*(.7+.6*(m*.37%1)),v=f(Math.cos(g)*x*1.2,Math.sin(g)*x*.75,-.25);De(s,v,at(Math.cos(g)*.5,1,Math.sin(g)*.5),i*(.2+.25*(m*.61%1)),i*.14,i*.1,5,ni,pn,r*11+m,.2)}}function kc(s,t,e,n,i,r,o,l,c,a,h=1){let u=bt(l*131+7),f=at(t,e+r,n),p=at(t,e+r*.16,n),d=y=>Math.min(1,.1+.75*(y.y/c)+.25*(Math.hypot(y.x-t,y.z-n)/(i||1))),m=u()*it,g=Array.from({length:o},(y,_)=>{let M=m+_/o*it,b=(_%2?.62:1)*(.86+.28*u());return at(t+Math.cos(M)*i*b,e+(_%2?r*.14:-r*.1)+(u()-.5)*r*.1,n+Math.sin(M)*i*b*h)}),x=a?g.map((y,_)=>at(U(t,y.x,.42),e+r*(_%2?.57:.63),U(n,y.z,.42))):null,v=(y,_,M,b,S,E)=>s.tri(y,_,M,b,S,E,d(y),d(_),d(M));for(let y=0;y<o;y++){let _=(y+1)%o,M=y%2?Fn:vu,b=_%2?Fn:vu;if(a){let S=y%2?we(Fn,Qi,.22):Qi,E=_%2?we(Fn,Qi,.22):Qi;v(f,x[_],x[y],Qi,E,S),v(x[y],x[_],g[_],we(S,Fn,.45),we(E,Fn,.45),b),v(x[y],g[_],g[y],we(S,Fn,.45),b,M)}else v(f,g[_],g[y],Qi,b,M);v(p,g[y],g[_],$m,Fn,Fn)}}function Oc(s,t,e,n,i){for(let r=1;r<t.length;r++)for(let o=0;o<n;o++){let l=o/n*it,c=(o+1)/n*it,a=t[r-1],h=t[r],u=(y,_,M)=>at(y.x+Math.cos(_)*M,y.y,y.z+Math.sin(_)*M),f=u(a,l,e[r-1]),p=u(a,c,e[r-1]),d=u(h,c,e[r]),m=u(h,l,e[r]),g=(a.y/i)**2*.5,x=(h.y/i)**2*.5,v=o%2?Zm:Jm;s.tri(f,d,p,v,v,v,g,x,g),s.tri(f,m,d,v,v,v,g,x,x)}}function Mu(s){let t=es(!0),e=8,n=s?7:3,i=s?12:8;Oc(t,[at(0,-.2,0),at(0,e*.82,0)],[.26,.04],s?5:3,e);for(let r=0;r<n;r++){let o=r/(n-1),l=U(1.35,e-1.75,o),c=U(2.25,.72,o)*(s&&r%2?.9:1),a=s?U(1.75,1.75,o):3.2;kc(t,0,s?l:U(1.3,e-3.2,o),0,c,a,i,r+2,e,s)}return t.geo()}function bu(s){let t=es(!0),e=3.2,n=s?4:2,i=s?12:8;Oc(t,[at(0,-.15,0),at(0,1.4,0)],[.16,.08],s?5:3,e);for(let r=0;r<n;r++){let o=r/(n-1);kc(t,0,U(.5,s?2.1:1.6,o),0,[1.25,1.4,1.08,.66][s?r:r*2+1],s?1.05:1.6,i,r+30,e,s)}return t.geo()}function Su(s){let t=es(!0),e=5,n=[at(0,-.2,0),at(.12,1.2,0),at(.55,2.4,.08),at(1.35,3.3,.05),at(2.3,3.85,-.05),at(3.1,4.1,0)];return Oc(t,s?n:[n[0],n[2],n[5]],s?[.3,.24,.19,.13,.08,.03]:[.3,.17,.03],s?5:3,e),[[.95,2.2,.25,1.2],[1.9,3.15,-.3,1.5],[3,3.9,.15,1.55],[2.2,4.35,.2,1.05],[3.9,4.15,-.1,.85],[-.2,1.5,-.2,.7]].slice(0,s?6:3).forEach(([r,o,l,c],a)=>kc(t,r+(s?0:.2),o-.25,l,s?c:c*1.25,c*.55,s?12:8,a+50,e,s,.62)),t.geo()}function wu(s){let t=es(!0),e=bt(77),n=s?14:8,i=[.1,.075,.09],r=[.4,.5,.68];for(let o=0;o<n;o++){let l=o*2.4,c=.25+.55*e(),a=.55+.75*e()*(1-c*.4),h=at(Math.cos(l)*c*.45,a*.62,Math.sin(l)*c*.45),u=at(Math.cos(l)*c,a,Math.sin(l)*c),f=at(-Math.sin(l)*.045,0,Math.cos(l)*.045),p=at(0,-.05,0);if(s){t.tri(p.clone().add(f),p.clone().sub(f),h,i,i,i,0,0,.5),t.tri(h.clone().add(f),h.clone().sub(f),u,i,i,r,.5,.5,1);let d=h.clone().add(at(Math.cos(l+1.3)*.3,.3,Math.sin(l+1.3)*.3));t.tri(h.clone().add(f),h.clone().sub(f),d,i,i,r,.5,.5,.9)}else t.tri(p.clone().add(f).add(f),p.clone().sub(f).sub(f),u,i,i,r,0,0,1);o%2===0&&(s||o<4)&&jm(t,u,.085+.04*e(),s)}return t.geo()}function jm(s,t,e,n){let i=[at(e,0,0),at(0,0,e),at(-e,0,0),at(0,0,-e)].map(l=>l.add(t)),r=at(t.x,t.y+e*1.4,t.z),o=at(t.x,t.y-e*1.4,t.z);for(let l=0;l<(n?4:2);l++){let c=i[l],a=i[(l+1)%4];s.tri(r,a,c,pn,pn,ii,.9,.9,.9),s.tri(o,c,a,ni,ii,ii,.9,.9,.9)}}function Eu(s){let t=es(!0),e=bt(5),n=s?13:6,i=[.07,.12,.22],r=[.42,.56,.76];for(let o=0;o<n;o++){let l=o*2.4,c=.1+.3*e(),a=.4+.45*e(),h=.035*(s?1:2),u=at(Math.cos(l)*c*.35,-.04,Math.sin(l)*c*.35),f=at(Math.cos(l)*c,a,Math.sin(l)*c),p=at(-Math.sin(l)*h,0,Math.cos(l)*h),d=u.clone().add(p),m=u.clone().sub(p),g=at(0,1,0);for(let[x,v]of[[d,m],[m,d]]){let y=t.vert(x,g,i,0);t.vert(v,g,i,0),t.vert(f,g,r,1),t.idx.push(y,y+1,y+2)}}return t.geo()}function zc(s,t){let e=1,n=0;for(let i of dt){let r=i.station,o=r.yaw===0?-1:1,l=(t-r.z)*o,c=Math.abs(s-r.x);if(l<-6||l>75)continue;let a=7+l*.44;c<a&&l>-3?e=Math.min(e,w(48,75,l)):l>8&&l<48&&c<a+12&&(n=1)}return[e,n]}function Qm(s,t){let[e,n]=zc(s,t);if(!e||ts(s,t)<1.12||!uo(s,t,3.5))return 0;let i=ks(s,t);return Math.min(1,w(-.02,.26,fo(s,t,.035,2))+.6*n)*(1-w(14,24,i))*e}function t1(s,t){let[e,n]=zc(s,t),i=ts(s,t);return!e||i<1.08||!uo(s,t,2.5)?0:Math.min(1,w(-.1,.24,fo(s,t,.045,11))+.4*n+.45*(i<1.4))*(1-w(17,27,ks(s,t)))*e}function e1(s,t){let[e]=zc(s,t),n=ks(s,t);return!e||ts(s,t)<1.15||!uo(s,t,4)?0:w(6,13,n)*(1-w(30,36,n))*e}function n1(s,t){return Ru(s,t)||ts(s,t)<1.04||!uo(s,t,1.2)?0:Math.min(1,w(-.05,.25,fo(s,t,.07,23))+.55*(ts(s,t)<1.3))*(1-w(14,26,ks(s,t)))}function i1(s,t){return ts(s,t)<1.02||Ru(s,t)?0:w(-.12,.2,fo(s,t,.09,37))*(1-w(12,24,ks(s,t)))}var Fc,Uc,Bs,ii,pn,ni,ei,ho,we,at,_u,Fs,Au,Qe,Zm,Jm,$m,Fn,vu,Qi,ts,uo,ks,fo,Ru,s1,Gc=he(()=>{Ze();oe();Fc=[.075,.105,.185],Uc=[.13,.16,.26],Bs=[.8,.85,.96],ii=[.2,.47,.76],pn=[.55,.8,.95],ni=[.045,.15,.36],ei=[.46,.4,.3],ho=[.17,.15,.14],we=(s,t,e)=>[s[0]+(t[0]-s[0])*e,s[1]+(t[1]-s[1])*e,s[2]+(t[2]-s[2])*e],at=(s,t,e)=>new H(s,t,e);_u=(()=>{let s=(1+Math.sqrt(5))/2,t=[[-1,s,0],[1,s,0],[-1,-s,0],[1,-s,0],[0,-1,s],[0,1,s],[0,-1,-s],[0,1,-s],[s,0,-1],[s,0,1],[-s,0,-1],[-s,0,1]].map(i=>at(...i).normalize()),e=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]],n=[];for(let[i,r,o]of e){let l=t[i],c=t[r],a=t[o],h=l.clone().add(c).normalize(),u=c.clone().add(a).normalize(),f=a.clone().add(l).normalize();n.push([l,h,f],[c,u,h],[a,f,u],[h,u,f])}return{coarse:e.map(i=>i.map(r=>t[r])),fine:n}})();Fs=null;Au=(s,t,e)=>{let n=e[2]-e[0],i=e[3]-e[1],r=Math.max(0,Math.min(1,((s-e[0])*n+(t-e[1])*i)/(n*n+i*i||1)));return Math.hypot(s-e[0]-n*r,t-e[1]-i*r)};Qe=(s,t)=>wt(s,t);Zm=[.07,.048,.04],Jm=[.12,.09,.075],$m=[.006,.028,.072],Fn=[.016,.095,.23],vu=[.04,.19,.39],Qi=[.72,.8,.94];ts=(s,t)=>{let e=ft.mere;return Math.hypot(s/X-e.x,t/X-e.z)/e.r};uo=(s,t,e)=>{for(let n of Tu())if(Au(s,t,n)<e)return!1;return!0},ks=(s,t)=>ft.height(s/X,t/X),fo=(s,t,e,n)=>Bt(s/X*e+n,t/X*e-n,3);Ru=(s,t)=>{let e=dt[0].station,n=e.z-t;return n>-4&&n<30&&Math.abs(s-e.x)<8+.55*Math.max(0,n)};s1=[{name:"bluepine",geo:()=>Mu(!0),lite:()=>Mu(!1),card:{h:8,w:4.6},count:420,near:34,far:90,sway:.28,shadow:!0,scale:[.7,1.45],r:.4,place:(s,t)=>Qm(s*X,t*X)},{name:"roundpine",geo:()=>bu(!0),lite:()=>bu(!1),card:{h:3.3,w:2.9},count:360,near:28,far:72,sway:.25,shadow:!0,scale:[.7,1.35],r:.6,place:(s,t)=>t1(s*X,t*X)},{name:"bentpine",geo:()=>Su(!0),lite:()=>Su(!1),card:{h:4.8,w:6},count:80,near:36,far:100,sway:.35,shadow:!0,scale:[.75,1.3],r:.4,place:(s,t)=>e1(s*X,t*X)},{name:"frostbush",geo:()=>wu(!0),lite:()=>wu(!1),card:{h:1.3,w:1.7},count:560,near:22,far:55,sway:.4,shadow:!1,scale:[.7,1.4],r:0,place:(s,t)=>n1(s*X,t*X)},{name:"stiffgrass",geo:()=>Eu(!0),lite:()=>Eu(!1),card:{h:.8,w:.9},count:1700,near:22,far:48,sway:.75,shadow:!1,scale:[.7,1.5],r:0,place:(s,t)=>i1(s*X,t*X)}]});var Bu={};Ti(Bu,{LAND_KEYS:()=>y1,createLand:()=>v1,landPart:()=>Uu,stuffMaterial:()=>Lu});function Lu(s,{sway:t=0,glow:e=0,key:n="stuff"}={}){let i={uBendK:{value:t},uOwnGlow:{value:e}};return $n(s,`stuff-${n}-${t>0?1:0}`,{vertexColors:!0},{pars:`uniform float uBendK; ${t>0?"attribute float aBend;":""}`,normal:"vec3 objectNormal = normal;",begin:`vec3 transformed = position;
    ${t>0?`{
      #ifdef USE_INSTANCING
        mat3 im = mat3(instanceMatrix); vec3 io = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
      #else
        mat3 im = mat3(1.); vec3 io = (modelMatrix * vec4(position.x, 0., position.z, 1.)).xyz;
      #endif
      float gu = iGustAt(io.xz), b = aBend * aBend * uBendK, ph = io.x * .7 + io.z * .9;
      float lean = b * (.10 + .55 * gu + .09 * sin(iTime * 1.7 + ph) * (.4 + iSway));
      vec3 push = vec3(iWDir.x * lean, -.25 * lean * lean, iWDir.y * lean);
      push.xz += b * .045 * (.3 + iSway) * vec2(sin(iTime * 4.3 + ph + position.y * 3.), cos(iTime * 3.7 + ph + position.x * 4.));
      transformed += (push * im) / max(dot(im[0], im[0]), 1e-4);
    }`:""}`},{pars:"uniform float uOwnGlow;",map:t>0?"gWrap = .35; gTrans = .35; gTransCol = vec3(1.15, 1.1, .7);":"gWrap = .12;",out:`
    { float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);
      outgoingLight += iGlow * fr * .07 + diffuseColor.rgb * uOwnGlow * (.45 + 1.6 * iNight + .8 * iDusk); }`},i)}function r1(s,t,e,n,i){let r=w(.55,1.05,n),o=w(-.02,.3,Bt(s*.045+3,t*.045-8,3))*(1-r)*(1-w(.9,.98,i)),l=Ne?1-r:w(0,.3,Bt(s*.022+7,t*.022+2,3))*(1-r),c=0;for(let a of dt)for(let h of[a.station,a.beacon])c=Math.max(c,1-w(1.8,3.6,Math.hypot(s-h.x/X,t-h.z/X)+.6*Bt(s*.4,t*.4,2)));return[o*(1-c),l*(1-c),c,r]}function ri(s,t,e){let n=Math.floor(s),i=Math.floor(t),r=Math.floor(e),o=s-n,l=t-i,c=e-r;o=o*o*(3-2*o),l=l*l*(3-2*l),c=c*c*(3-2*c);let a=U(U(Ee(n,i,r),Ee(n+1,i,r),o),U(Ee(n,i+1,r),Ee(n+1,i+1,r),o),l),h=U(U(Ee(n,i,r+1),Ee(n+1,i,r+1),o),U(Ee(n,i+1,r+1),Ee(n+1,i+1,r+1),o),l);return U(a,h,c)*2-1}function l1(s){let e=s.R*1.2,n=Math.ceil(e*2/2.5)+1,i=new Float32Array(n*n).fill(NaN);for(let r=0;r<n;r++)for(let o=0;o<n;o++){let l=wt(s.c[0]-e+o*2.5,s.c[2]-e+r*2.5);l!==null&&(i[r*n+o]=l)}return(r,o,l)=>{let c=$((r-s.c[0]+e)/2.5,0,n-1.001),a=$((o-s.c[2]+e)/2.5,0,n-1.001),h=c|0,u=a|0,f=c-h,p=a-u,d=u*n+h,m=U(U(i[d],i[d+1],f),U(i[d+n],i[d+n+1],f),p);return Number.isNaN(m)?l:m}}function u1(s,t,e,n){let i=0;for(let[o,l,c]of Fu)i+=c*(s(t+o,n+l,e)-e);let r=1-$(i*.17,-.06,.55);for(let o=0;o<$e.length;o++){let l=h1[o];if(!(t<l[0]||t>l[1]||n<l[2]||n>l[3]))for(let c of $e[o]){let a=t-c[0],h=n-c[2],u=a*a+h*h;if(u>=5.76*c[3]*c[3]||c[1]<=e-c[3])continue;let f=Math.sqrt(u);r*=U($(.55+.03*(c[1]-e),.55,.9),1,w(c[3]*.5,c[3]*2.4,f))}}return r}function Cu(s,t,e,n){let i=Math.ceil(s.R*1.18/n)*n,r=s.c[0]-i,o=s.c[2]-i,l=Math.round(i*2/e)+1,c=[],a=new Map,h=(D,R)=>_e(s,D,R),u=(D,R)=>t(D,R,s.c[1]),f=(D,R,B)=>{let C=B*e,k=r+D*e,z=o+R*e;if(B>1){let F=c1(k,z,C),N=F<=0?e:F<16?e*2:n,O=C>N+1e-6;if(!O&&C>e*1.5){let W=u(k,z),K=u(k+C,z),et=u(k,z+C),J=u(k+C,z+C),rt=C/2;O=Math.max(Math.abs(u(k+rt,z+rt)-(W+K+et+J)/4),Math.abs(u(k+rt,z)-(W+K)/2),Math.abs(u(k,z+rt)-(W+et)/2),Math.abs(u(k+C,z+rt)-(K+J)/2),Math.abs(u(k+rt,z+C)-(et+J)/2))>(C>e*2.5?.75:1.5)}if(O){let W=B/2;f(D,R,W),f(D+W,R,W),f(D,R+W,W),f(D+W,R+W,W);return}}let V=C/2;if(!(h(k,z)>1&&h(k+C,z)>1&&h(k,z+C)>1&&h(k+C,z+C)>1&&h(k+V,z+V)>1)){c.push(D,R,B);for(let F of[R*l+D,R*l+D+B,(R+B)*l+D,(R+B)*l+D+B])a.set(F,Math.min(a.get(F)??1e9,C))}},p=Math.round(n/e),d=Math.round(i*2/n);for(let D=0;D<d;D++)for(let R=0;R<d;R++)f(R*p,D*p,p);let m=new Ei,g=new Map,x=[],v=(D,R,B,C)=>{let k=g.get(D);if(k!==void 0)return k;let z=Ee(R|0,B|0,71),V=Ee(R|0,B|0,137),F=r+R*e+(z-.5)*.42*C,N=o+B*e+(V-.5)*.42*C,O=h(F,N);if(O>1-.34*C/s.R){let W=.9995/O;F=s.c[0]+(F-s.c[0])*W,N=s.c[2]+(N-s.c[2])*W}return k=x.length/3,x.push(F,Nu(s,F,N),N),g.set(D,k),k},y=(D,R)=>v(R*l+D,D,R,a.get(R*l+D)),_=[],M=(D,R,B)=>{let C=x[R*3]-x[D*3],k=x[R*3+2]-x[D*3+2],z=x[B*3]-x[D*3],V=x[B*3+2]-x[D*3+2];k*z-C*V>.02&&_.push(D,R,B)},b=[];for(let D=0;D<c.length;D+=3){let R=c[D],B=c[D+1],C=c[D+2];b.length=0;let k=(z,V,F,N)=>{b.push(y(z,V));for(let O=1;O<C;O++){let W=z+F*O,K=V+N*O;a.has(K*l+W)&&b.push(y(W,K))}};if(k(R,B,0,1),k(R,B+C,1,0),k(R+C,B+C,0,-1),k(R+C,B,-1,0),b.length===4){let[z,V,F,N]=b;Math.abs(x[z*3+1]-x[F*3+1])<=Math.abs(x[V*3+1]-x[N*3+1])?(M(z,V,F),M(z,F,N)):(M(z,V,N),M(V,F,N))}else{let z=v(-1-D,R+C/2,B+C/2,C*e*.5);for(let V=0;V<b.length;V++)M(z,b[V],b[(V+1)%b.length])}}let S=x.length/3,E=new Float32Array(S*3);for(let D=0;D<_.length;D+=3){let R=_[D]*3,B=_[D+1]*3,C=_[D+2]*3,k=x[B]-x[R],z=x[B+1]-x[R+1],V=x[B+2]-x[R+2],F=x[C]-x[R],N=x[C+1]-x[R+1],O=x[C+2]-x[R+2],W=z*O-V*N,K=V*F-k*O,et=k*N-z*F;for(let J of[R,B,C])E[J]+=W,E[J+1]+=K,E[J+2]+=et}for(let D=0;D<S;D++){let R=x[D*3],B=x[D*3+1],C=x[D*3+2],k=E[D*3],z=E[D*3+1],V=E[D*3+2],F=Math.hypot(k,V)/Math.max(Math.abs(z),1e-4),N=h(R,C),O=o1(R/X,C/X,B,Math.min(F,8),N);m.v(R,B,C,O[0],O[1],O[2],O[3],u1(t,R,B,C))}m.i=_;let T=new Set;for(let D=0;D<_.length;D+=3)for(let R=0;R<3;R++)T.add(_[D+R]*S+_[D+(R+1)%3]);let L=new Map,A=new Map,P=(D,R,B,C)=>{let k=D.get(R);if(k===void 0){let z=x[R*3],V=x[R*3+2];k=m.v(z+(s.c[0]-z)*C,x[R*3+1]-B,V+(s.c[2]-V)*C,0,0,0,1,B?.55:.8),D.set(R,k)}return k},I=_.length;for(let D=0;D<I;D+=3)for(let R=0;R<3;R++){let B=_[D+R],C=_[D+(R+1)%3];if(T.has(C*S+B)||h(x[B*3],x[B*3+2])<.97||h(x[C*3],x[C*3+2])<.97)continue;let k=P(L,B,0,0),z=P(L,C,0,0),V=P(A,B,2.8,.006),F=P(A,C,2.8,.006);m.t(k,V,F),m.t(k,F,z)}return m.build()}function Wc(s,t,e,n,i,r,o,l){let c=o*13.7,a=d=>d<.08?U(.992,.955,d/.08):.955*Math.pow(1-(d-.08)/.92,1.12),h=[(Ee(o,1,2)-.5)*t.R*.24,(Ee(o,3,4)-.5)*t.R*.24],u=Math.max(2.4,l*.9),f=1/(l*2.2),p=-1;for(let d=0;d<=n;d++){let m=Math.pow(d/n,1.2),g=s.n;for(let x=0;x<e;x++){let v=x/e*it,y=Math.cos(v),_=Math.sin(v),M=i(v),S=r(v)-1.1-t.depth*m,E=M*a(m),T=t.c[0]+y*E,L=t.c[2]+_*E,A=w(0,.09,m),P=$(E/(t.R*.22),.05,1),I=1-Math.abs(mo(y*4.6+c,m*1.3,_*4.6-c))*2.7,D=1-Math.abs(ri(y*13-c,m*2.5,_*13))*2,R=mo(T*f*2.4,S*f*2,L*f*2.4),B=((S/u+.8*ri(y*3+c,0,_*3))%1+1)%1,C=A*P*l*(.78*I-.34+.24*D+.7*R+.36*(w(0,.6,B)-w(.88,1,B)-.4));E=Math.max(.02,E+C),S+=A*R*l*.5*(1-m);let k=$(.64+C/l*.55+.12*D,.25,1)*U(1,.7,w(.05,.55,m));s.v(t.c[0]+y*E+h[0]*m*m,S,t.c[2]+_*E+h[1]*m*m,0,0,0,1,k)}p>=0&&s.ring(p,g,e),p=g}return(d,m)=>{let g=.08+.92*(1-Math.pow($(d/.955,0,1),.8928571428571428));return{y:r(m)-t.depth*g,x:t.c[0]+Math.cos(m)*i(m)*d+h[0]*g*g,z:t.c[2]+Math.sin(m)*i(m)*d+h[1]*g*g}}}function go(s,t,e,n,i,r,o,l,c,a=0){let h=-1,u=(Ee(c*10|0,5,1)-.5)*i*1.2,f=(Ee(c*10|0,9,1)-.5)*i*1.2;for(let p=0;p<=l;p++){let d=p/l,m=s.n,g=e-r*d,x=.24*(((g/(i*.55+1.5)+c)%1+1)%1-.5);for(let v=0;v<o;v++){let y=v/o*it,_=Math.cos(y),M=Math.sin(y),b=mo(_*1.6+c,d*3.4,M*1.6),S=1-Math.abs(ri(_*2.6-c,d*1.2,M*2.6))*1.5,E=p===l?.02:Math.max(.02,i*Math.pow(1-d,.95)*(.62+.75*b+.5*S+x));s.v(t+_*E+u*d*d,g+b*i*.16,n+M*E+f*d*d,0,0,0,1,$(.42+.42*S+.2*d,.28,1),a*d)}h>=0&&s.ring(h,m,o),h=m}}function Pu(s,t){let e=new Ei,n=a=>Ge(s,a)*.9995,r=Wc(e,s,t?230:120,t?24:11,n,a=>{let h=n(a);return Nu(s,s.c[0]+Math.cos(a)*h,s.c[2]+Math.sin(a)*h)},3+s.land,s.R*.095),o=bt(977+s.land*31),l=30,c=Ne?1:0;for(let a=0;a<l;a++){let h=(a*.618034+o()*.04)*it,u=.16+.68*o(),f=r(u,h),p=(.045+o()*o()*.115)*s.R,d=p*1.6+s.depth*(.1+o()*.32);go(e,f.x,f.y+p*1.4,f.z,p,d,t?12:7,t?12:6,a*3.7+.5,c),a%2===0&&go(e,f.x+p*.75,f.y+p*.8,f.z-p*.4,p*.45,d*.55,t?8:5,t?7:4,a*5.1+2.5,c)}return e.build()}function f1(){let s=new Ei,t=bt(1733);Kn.forEach((e,n)=>{let i={c:[e.x,e.y,e.z],R:e.r*1.08,depth:e.r*(1.8+t()*.8),seed:40+n},r=f=>Ge(i,f),o=36,l=5,c=s.n;s.v(e.x,hn(n,e.x,e.z),e.z,.7,Ne?1:0,0,0);for(let f=1;f<=l;f++){let p=f===l?.9995:f/l,d=s.n;for(let m=0;m<o;m++){let g=m/o*it,x=r(g)*p,v=e.x+Math.cos(g)*x,y=e.z+Math.sin(g)*x,_=hn(n,v,y),M=w(.7,1,p);s.v(v,_,y,(1-M)*w(-.3,.3,Bt(v*.3,y*.3,2)),Ne?1-M*.3:w(0,.4,Bt(v*.2+9,y*.2,2)),0,M)}for(let m=0;m<o;m++){let g=(m+1)%o;f===1?s.t(c,d+g,d+m):(s.t(c+m,c+g,d+m),s.t(c+g,d+g,d+m))}c=d}let a=f=>r(f)*.9995,h=f=>hn(n,e.x+Math.cos(f)*a(f),e.z+Math.sin(f)*a(f)),u=Wc(s,i,o,9,a,h,n+9,i.R*.17);for(let f=0;f<o;f++){let p=f/o*it;s.p[(c+o+f)*3+1]=h(p)-.05,s.p[(c+o+f)*3]=e.x+Math.cos(p)*a(p),s.p[(c+o+f)*3+2]=e.z+Math.sin(p)*a(p)}for(let f=0;f<3;f++){let p=t()*it,d=u(.2+t()*.45,p),m=e.r*(.13+t()*.13);go(s,d.x,d.y+m*1.4,d.z,m,e.r*(.7+t()*.9),8,7,90+n*5+f,Ne?1:0)}});for(let e of pe)for(let n=0;n<30;n++){let i=t()*it,r=e.R*(1.2+t()*.5),o=e.c[0]+Math.cos(i)*r,l=e.c[2]+Math.sin(i)*r,c=e.c[1]-8-t()*t()*e.depth*.8,a=.8+t()*t()*4.5,h=.1+t()*.9,u=7,f=5,p=-1;for(let d=0;d<=f;d++){let m=d/f,g=s.n;for(let x=0;x<u;x++){let v=x/u*it,y=Math.cos(v),_=Math.sin(v),M=1+.55*ri(y*1.4+n,m*2.2,_*1.4),b=d===0||d===f?.02:a*Math.pow(Math.sin(Math.PI*m),.7)*(1.1-.7*m)*M;s.v(o+y*b,c+a*(.55-1.9*m)*(.8+.2*M),l+_*b,0,m<.35&&Ne?1:0,0,m<.35?.2:1,1-.45*m,0,0,h)}p>=0&&s.ring(p,g,u),p=g}}return s.build()}function p1(){let s=new Ei,t=bt(3307+wi.length);return d1.forEach(([e,n,i,r,o],l)=>{let c=r*(.85+t()*.3),a={c:[e,n,i],R:c,depth:o,seed:60+l},h=M=>Ge(a,M),u=32,f=7,p=[[0,0,1],[(t()-.5)*c,(t()-.5)*c,.55+t()*.3],[(t()-.5)*c*1.2,(t()-.5)*c*1.2,.4+t()*.3]],d=t(),m=(M,b,S)=>{let E=Bt(M*3/c+l,b*3/c,3),T=M-e,L=b-i,A=1-w(.82,1,S);if(wi==="redrock"){let I=0;for(let[D,R,B]of p){let C=Math.hypot(T-D,L-R)/(c*.48*B)+E*.5;I=Math.max(I,(w(1.12,.92,C)*.62+w(.72,.56,C)*.38)*c*(.28+.3*d)*B)}return I*A+E*2-1.5*S}if(wi==="ember"){let I=Math.hypot(T,L)/c+E*.14;return(Math.pow($(1-I*1.15,0,1),1.5)*c*(.62+.3*d)-w(.17,.02,I)*c*.2)*A+E*3-1.5*S}let P=0;for(let[I,D,R]of p){let B=Math.hypot(T-I,L-D)/(c*.62*R)+E*.45;P=Math.max(P,Math.pow($(1-B,0,1),1.35)*c*(.6+.4*d)*R)}return P*A*(1+.5*Math.abs(E))+E*2-1.5*S},g=(M,b,S)=>{let E=m(M,b,S),T=E/c,L=wi==="ember"?w(.14,.04,Math.hypot(M-e,b-i)/c):0,A=wi==="redrock"?w(.04,.1,T)*.9:Ne?w(.1,.4,Bt(M*9/c,b*9/c,2))*w(.02,.2,T):w(.02,.15,T)*.7;return s.v(M,n+E,b,(1-w(.01,.09,T))*.8,Ne?1-A:.4,0,A,$(.8+T*.7,.5,1),0,L)},x=g(e,i,0);for(let M=1;M<=f;M++){let b=M===f?.9995:Math.pow(M/f,.85),S=s.n;for(let E=0;E<u;E++){let T=E/u*it,L=h(T)*b;g(e+Math.cos(T)*L,i+Math.sin(T)*L,b)}for(let E=0;E<u;E++){let T=(E+1)%u;M===1?s.t(x,S+T,S+E):(s.t(x+E,x+T,S+E),s.t(x+T,S+T,S+E))}x=S}let v=M=>h(M)*.9995,_=Wc(s,a,u,8,v,M=>n+m(e+Math.cos(M)*v(M),i+Math.sin(M)*v(M),.9995)+.9,l+33,c*.12);for(let M=0;M<4;M++){let b=t()*it,S=_(.25+t()*.45,b),E=c*(.09+t()*.09);go(s,S.x,S.y+E*1.5,S.z,E,o*(.25+t()*.35),6,5,200+l*9+M)}}),s.build()}function m1(){if(!$e.length)return null;let s=new Ei,t=14,e=Ne?1:0,n=new H,i=new H,r=new H,o=new H;return $e.forEach((l,c)=>{if(l.length<2)return;let a=(g,x)=>{let v=wt(g[0],g[2]);return v===null||g[1]-g[3]>v+3?null:[g[0]+(g[0]-x[0])*.15,Math.min(g[1]-g[3]*1.2,v-g[3]*.6),g[2]+(g[2]-x[2])*.15,g[3]*1.25]},h=l.slice(),u=a(h[0],h[1]),f=a(h[h.length-1],h[h.length-2]);u&&h.unshift(u),f&&h.push(f);let p=[];for(let g=0;g<h.length-1;g++){let x=h[Math.max(0,g-1)],v=h[g],y=h[g+1],_=h[Math.min(h.length-1,g+2)],M=Math.hypot(y[0]-v[0],y[1]-v[1],y[2]-v[2]),b=Math.max(1,Math.round(M/1.3));for(let S=0;S<b;S++){let E=S/b;p.push([Vc(x[0],v[0],y[0],_[0],E),Vc(x[1],v[1],y[1],_[1],E),Vc(x[2],v[2],y[2],_[2],E),U(v[3],y[3],E)])}}p.push(h[h.length-1]),r.set(1,0,0);let d=-1,m=s.n;for(let g=0;g<p.length;g++){let x=p[g],v=p[Math.max(0,g-1)],y=p[Math.min(p.length-1,g+1)],_=g/(p.length-1),M=s.n;i.set(y[0]-v[0],y[1]-v[1],y[2]-v[2]).normalize(),r.addScaledVector(i,-r.dot(i)),r.lengthSq()<1e-4&&r.set(0,0,1).addScaledVector(i,-i.z),r.normalize(),o.crossVectors(i,r);let b=1+.34*(1-w(0,.24,_))+.34*w(.76,1,_);for(let S=0;S<t;S++){let E=S/t*it;n.copy(r).multiplyScalar(Math.cos(E)).addScaledVector(o,Math.sin(E));let T=x[0]+n.x*x[3],L=x[1]+n.y*x[3],A=x[2]+n.z*x[3],P=mo(T*.3+c,L*.3,A*.3),I=1-Math.abs(ri(T*.75,L*.5,A*.75))*2.2,D=e?0:.11*(w(0,.7,((L*.62+P)%1+1)%1)-.55),R=x[3]*b*(.99+.2*P+.09*I+D),B=wt(T,A),C=$(.8+.3*n.y+.25*I+.1*P,.42,1)*(B===null?1:U(.62,1,w(0,3,x[1]+n.y*R-B)));s.v(x[0]+n.x*R,x[1]+n.y*R,x[2]+n.z*R,0,e&&n.y>.66?1:0,0,e&&n.y>.66?.25:1,C,e)}if(d>=0)for(let S=0;S<t;S++){let E=(S+1)%t;s.t(d+S,d+E,M+S),s.t(d+E,M+E,M+S)}d=M}for(let[g,x,v]of[[m,p[0],1],[d,p[p.length-1],0]]){let y=s.v(x[0],x[1],x[2],0,0,0,1,.6,e);for(let _=0;_<t;_++){let M=(_+1)%t;v?s.t(y,g+M,g+_):s.t(y,g+_,g+M)}}}),s.build()}function x1(s){if(!s?.index)return s;let t=s.attributes.position,e=s.index.array,n=[],i=[];for(let r=0;r<e.length;r+=3){let o=e[r],l=e[r+1],c=e[r+2],a=Math.max(t.getY(o),t.getY(l),t.getY(c)),h=wt(t.getX(o),t.getZ(o));(h===null||a-h>3?n:i).push(o,l,c)}return s.setIndex(n.concat(i)),s.userData.nTall=n.length,s}function Uu(s){switch(s){case"ground":{let t=pe.map(l1);return{hi:po(pe.map((e,n)=>Cu(e,t[n],1,4))),lo:po(pe.map((e,n)=>Cu(e,t[n],2,8)))}}case"under":return{hi:po(pe.map(t=>Pu(t,!0))),lo:po(pe.map(t=>Pu(t,!1)))};case"small":return f1();case"far":return p1();case"props":try{return x1(g1?.props?.()||null)}catch(t){return console.error("[land] props failed",t),null}case"arch":return m1();default:throw new Error("no land part "+s)}}function _1(s){let t=i=>({value:new Nt().setRGB(i[0],i[1],i[2])}),e=Array.isArray(ie.dust)?ie.dust:null,n={uLow:t(ie.low),uHigh:t(ie.high),uSteep:t(ie.steep),uDark:t(ie.dark),uPath:t(ie.pathCol),uBandB:t(ie.bandB),uGrassA:t(ie.grassA),uGrassB:t(ie.grassB),uCrack:t(ie.glow||[0,0,0]),uDustCol:t(e||ie.high.map(i=>Math.min(1,i*1.25+.03))),uLook:{value:new te(ie.band,ie.snow,ie.gloss,e?.4:+ie.dust||0)},uQ:{value:2}};return Ne&&(n.uSpot={value:dt.slice(0,3).map(i=>new te(i.station.x,i.station.z,-Math.sin(i.station.yaw),-Math.cos(i.station.yaw)))}),$n(s,"land-ground"+(ie.glow?"-glow":""),{},{pars:"attribute vec4 aMix, aAO; varying vec4 vMix, vAO; varying vec3 vWP, vWN;",normal:"vec3 objectNormal = normal;",begin:"vec3 transformed = position; if (aAO.w > 0.) transformed.y += sin(iTime * .4 + aAO.w * 40.) * .6; vMix = aMix; vAO = aAO; vWP = transformed; vWN = normal;"},{pars:`varying vec4 vMix, vAO; varying vec3 vWP, vWN; vec3 gN; float gCrack, gSpark;
    uniform vec3 uLow, uHigh, uSteep, uDark, uPath, uBandB, uGrassA, uGrassB, uCrack, uDustCol; uniform vec4 uLook; uniform float uQ;
    float lHash(vec2 p){ vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    ${Ne?`uniform vec4 uSpot[${Math.min(3,dt.length)}];
    float lSeg(vec2 p, vec2 b){ return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
    // prints in the snow round an archer spot. q: along, across. A three-toed track crosses in front, boot prints lead up from behind.
    float lPrints(vec2 q){
      float s = q.x * .42 + q.y * .91, c = q.y * .42 - q.x * .91 + 1.55 + .25 * sin(s * .6), k = floor(s / .85);
      vec2 a = vec2(s - (k + .5) * .85, c - (mod(k, 2.) - .5) * .42);
      float d = min(lSeg(a, vec2(.24, 0.)), min(lSeg(a, vec2(.17, .16)), lSeg(a, vec2(.17, -.16)))) - .06;
      float m = smoothstep(.05, -.02, d) * (1. - smoothstep(7., 10., abs(s)));
      float j = floor(q.x / .55); vec2 b = vec2(q.x - (j + .5) * .55, q.y - .75 - (mod(j, 2.) - .5) * .3 - .2 * q.x);
      float boot = (length(b / vec2(.19, .11)) - 1.) * .11;
      return max(m, smoothstep(.035, -.02, boot) * step(q.x, 2.8) * smoothstep(-9., -6., q.x));
    }`:""}`,map:`
    vec3 N0 = normalize(vWN); vec3 iCam = vWP - cameraPosition; float iD = length(iCam);
    float band = uLook.x, snowK = uLook.y; bool full = uQ > 1.5; // tiers 0 and 1 read the textures about half as often
    vec3 w = pow(abs(N0), vec3(4.)); w /= w.x + w.y + w.z;
    vec4 nz = texture2D(iNoise, vWP.xz * .083), nl = texture2D(iNoise, (vWP.xz + vWP.y * .6) * .013);
    float detail = 1. - smoothstep(50., 230., iD) * .65;
    vec4 rx, rz, ry = texture2D(iRock, vWP.xz * .21);
    if (full) { rx = texture2D(iRock, vWP.zy * vec2(.06, .095)); rz = texture2D(iRock, vWP.xy * vec2(.06, .095)); }
    else { rx = texture2D(iRock, (w.x > w.z ? vWP.zy : vWP.xy) * vec2(.06, .095)); rz = rx; }
    vec4 r = rx * w.x + ry * w.y + rz * w.z;
    vec4 big = full ? texture2D(iRock, (vWP.xy + vWP.zz) * vec2(.021, .012)) : r;
    float sand = smoothstep(.22, .72, vMix.y + (nz.r - .5) * .45);
    // how much this is bare rock: steep ground, or where the world says so (snow holds on a little steeper)
    float steep = smoothstep(.84, .66, N0.y + (nz.r - .5) * .22 + (r.b - .5) * .22 + snowK * sand * .07);
    float rockK = max(steep, smoothstep(.3, .75, vMix.w + (nz.g - .5) * .45));

    // ---- rock: beds by height
    float st = vWP.y + (nl.r - .5) * 5.5 + (nz.r - .5) * .7;
    vec4 beds = texture2D(iNoise, vec2(st * .0165, .31));
    float b1 = beds.r, b2 = beds.g, b3 = beds.a;
    if (full) { b2 = texture2D(iNoise, vec2(st * .058, .77)).g; b3 = texture2D(iNoise, vec2(st * .15, .13)).r; }
    vec3 rock = mix(uSteep, uBandB, smoothstep(.46, .60, b1) * band);
    rock = mix(rock, uDark, smoothstep(.60, .74, b2) * band * .72);
    rock = mix(rock, mix(uHigh, uBandB, .4) * 1.18, smoothstep(.62, .76, b3) * band * .55);
    rock *= 1. - band * .34 * smoothstep(.42, .30, b3) * (1. - w.y);                   // shadow line under a ledge
    rock *= (.52 + .78 * r.b) * mix(1., .72 + .56 * big.b, 1. - w.y);
    rock = mix(uDark, rock, mix(1., .25 + .75 * r.a, detail));
    vec3 dnR = (vec3(0., rx.y - .5, rx.x - .5) * w.x + vec3(rz.x - .5, rz.y - .5, 0.) * w.z + vec3(ry.x - .5, 0., ry.y - .5) * w.y) * 2.1 * detail
             + vec3(big.x - .5, (big.y - .5) * .6, big.x - .5) * 1.1 * (1. - w.y);

    // ---- open ground: soil, then sand or snow, plants, path
    vec3 soil = mix(uLow, uHigh, smoothstep(.28, .72, nl.g * .6 + nl.r * .4 + clamp(vWP.y * .022, -.2, .35)));
    soil *= .88 + .2 * nz.g + .14 * ry.b;
    float pebble = smoothstep(.72, .92, full ? texture2D(iNoise, vWP.xz * .37).g : nz.a) * detail;
    soil = mix(soil, uDark * 1.6 + soil * .25, pebble * .6 * (1. - snowK));
    float wx = dot(vWP.xz, iWDir), wz = dot(vWP.xz, vec2(-iWDir.y, iWDir.x));
    float rip = sin(wx * 3.1 + nl.a * 9. + nz.r * 5. + sin(wz * .33) * 2.);
    float ripK = (1. - smoothstep(14., 70., iD)) * smoothstep(.35, .65, nl.a);
    vec3 cover = mix(uHigh * 1.16 * (.86 + .26 * nz.g + .05 * rip * ripK), mix(uHigh, uLow, smoothstep(.56, .30, nl.r * .7 + nz.r * .3)) * (.94 + .12 * nz.g), snowK);
    ${wi==="ember"?"cover *= .6; soil *= .8; // black sand":""}
    vec3 col = mix(soil, cover, sand);
    vec3 dn = vec3(ry.x - .5, 0., ry.y - .5) * detail * mix(mix(.34, .25, snowK), .14, sand);
    dn.xz += iWDir * cos(wx * 3.1 + nl.a * 9. + nz.r * 5. + sin(wz * .33) * 2.) * .2 * ripK * sand;
    ${Ne?"dn.xz += ((full ? vec2(texture2D(iNoise, vWP.xz * .031).g, texture2D(iNoise, mat2(.8, .6, -.6, .8) * vWP.xz * .0097 + .31).g) : nl.rg) - .5) * .34; // no worley channel (.a) on open snow: it reads as honeycomb from above":"dn.xz += ((full ? texture2D(iNoise, vWP.xz * .031).ga : nl.ga) - .5) * .14;"}            // soft drifts and dunes
    float gW = smoothstep(.42, .80, vMix.x + (nz.r - .5) * .5) * (1. - rockK);
    float gu = full ? iGustAt(vWP.xz) : 0.;
    if (gW > .004) {
      vec3 gc = mix(uGrassA, uGrassB, smoothstep(.35, .65, full ? texture2D(iNoise, vWP.xz * .027).r : nl.r));
      vec2 dd = texture2D(iNoise, vWP.xz * vec2(.23, .19)).ga;
      gc *= .5 + .95 * dd.x;
      gc = mix(gc, gc * 1.5 + uHigh * .18, gu * .8);
      col = mix(col, gc, gW * (.82 - .32 * snowK) * (1. - .4 * smoothstep(45., 190., iD)));
    }
    float pathK = smoothstep(.2, .7, vMix.z + (nz.r - .5) * .5);
    col = mix(col, uPath * (.78 + .36 * nz.g + .2 * ry.b), pathK);
    ${Ne?`{ // wind-packed drifts, and tracks by the archer spots
      float open = sand * (1. - rockK);
      col *= mix(vec3(1.), vec3(.87, .91, .99), smoothstep(.35, 1., rip) * ripK * open);
      for (int i = 0; i < ${Math.min(3,dt.length)}; i++) {
        vec2 o = vWP.xz - uSpot[i].xy;
        if (dot(o, o) < 110.) {
          vec2 q = vec2(dot(o, uSpot[i].zw), dot(o, vec2(-uSpot[i].w, uSpot[i].z)));
          float m = lPrints(q), lip = max(0., lPrints(q + vec2(.07, .04)) - m);
          col = mix(col, col * vec3(.52, .62, .86), m * open * .85) + uHigh * lip * open * .2;
        }
      }
    }`:""}
    dn = mix(dn, dnR, rockK); col = mix(col, rock, rockK);
    // snow lies on every ledge of the rock
    float ledge = snowK * rockK * smoothstep(.52, .72, normalize(N0 + dnR * .8).y + (nz.r - .5) * .3);
    col = mix(col, uHigh * .96, ledge);
    // ice: glassy blue with deep veins (arches, frozen spikes, cliffs of a snow world)
    float ice = max(vAO.y, snowK * rockK * (1. - ledge) * .65);
    if (ice > .01) {
      float vein = smoothstep(.16, .02, texture2D(iNoise, vec2(vWP.x + vWP.z, vWP.y * .45) * .045).b);
      vec3 ic = mix(uSteep * 1.35, uBandB * 1.4, smoothstep(.35, .75, r.b * .6 + b1 * .5));
      ic = mix(ic, uHigh * .95, vein * .55);
      ic *= .8 + .4 * big.b;
      col = mix(col, ic, ice * (1. - .75 * vMix.y)); dn *= 1. - .35 * ice;
    }
    // dust or spindrift streaks running with the wind
    float ds = texture2D(iNoise, vec2((wx - iScroll * 1.7) * .016, wz * .075)).r;
    col = mix(col, uDustCol, smoothstep(.56, .82, ds) * uLook.w * iSway * .75 * (1. - rockK) * (1. - gW * .5));

    gCrack = 0.;
    ${ie.glow?`{ // cracks full of fire: broad fields of them, finer ones near
      vec2 cp = vWP.xz + vec2(vWP.y * .8, -vWP.y * .55) + (nz.rg - .5) * 2.4;
      float field = smoothstep(.50, .70, texture2D(iNoise, vWP.xz * .0105 + vWP.y * .004).r) + rockK * .3;
      vec4 ct = texture2D(iNoise, cp * .019);
      float c1 = ct.b, c2 = full ? texture2D(iNoise, cp * .061 + .4).b : abs(ct.g - .5);
      float line = max(smoothstep(.13, .015, c1), smoothstep(.10, .01, c2) * .65 * smoothstep(.45, .12, c1));
      float open = (1. - .8 * sand) * (1. - pathK) * (1. - gW * .7);
      gCrack = max(line * clamp(field, 0., 1.) * open, vAO.z);
      col = mix(col, uDark, smoothstep(.34, .04, c1) * clamp(field, 0., 1.) * open * .7);
      col = mix(col, uCrack * .08, gCrack);
    }`:""}
    // glitter
    gSpark = 0.;
    if (uLook.z > .3) { vec3 q = floor(vWP * 11.); float h = lHash(q.xz + q.y * 17.);
      float tw = fract(h * 91.7 + dot(iCam / iD, vec3(17., 29., 23.)));
      gSpark = step(.965, h) * smoothstep(.86, 1., 1. - abs(tw - .5) * 2.) * (1. - smoothstep(10., 55., iD)) * (1. - rockK * .7) * (1. - pathK); }
    gN = normalize(N0 + dn);
    gSpec = uLook.z * mix(.16, .42, max(ice, rockK * .3)) * mix(1., .4, pathK);
    gWrap = .22 * snowK * (1. - rockK) + .3 * gW; gTrans = .3 * gW; gTransCol = vec3(1.25, 1.1, .6);
    float iAO = vAO.x * mix(1., .6 + .4 * r.a, .7 * rockK * detail);
    diffuseColor.rgb = col * mix(vec3(.30, .28, .36), vec3(1.), min(iAO, 1.));`,normal:"normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);",out:`
    { vec3 V = -iCam / iD; float fr = pow(1. - saturate(dot(gN, V)), 3.); float toSun = pow(saturate(dot(-V, iSunDir) * .5 + .5), 3.);
      outgoingLight += iGlow * fr * (.04 + .20 * toSun) * iAO * mix(1., .12, smoothstep(.2, .8, N0.y)) * (.35 + .65 * smoothstep(-.8, .4, gN.y));
      outgoingLight += diffuseColor.rgb * iGlow * smoothstep(.1, -.3, N0.y) * .3 * iAO;              // warm bounce from the cloud sea on hanging rock
      outgoingLight += iSunCol * gSpark * .9 + vec3(.5, .7, 1.) * gSpark * iNight * .7;
      ${ie.glow?"outgoingLight += uCrack * gCrack * (.42 + .5 * iDusk + 1.0 * iNight) * (.8 + .2 * sin(iTime * 1.1 + vWP.x * .31 + vWP.z * .23));":""} }`},n)}async function v1(s){let t=()=>new Promise(m=>setTimeout(m,0));mc(await ln("isleTex",Ss));let e=_1(s),n=new nn;n.name="terrain";let i=async m=>{let g=await ln("land:"+m,()=>Uu(m));return await t(),g},r=(m,g,x,v=!0)=>{if(!m)return null;let y=new rn(m,g);return y.receiveShadow=v,y.castShadow=x,y.matrixAutoUpdate=!1,y.renderOrder=3,n.add(y),y},o=await i("ground"),l=await i("under"),c=r(o.hi,e,!1),a=r(o.lo,e,!1),h=r(l.hi,e,!1,!1),u=r(l.lo,e,!1,!1);c.name="ground",a.name="ground-lo",a.visible=!1,h.visible=!1,r(await i("small"),e,!1),r(await i("far"),e,!1,!1),r(await i("arch"),e,!0);let f=await i("props"),p=null;if(f){p=Lu(s,{key:"props"});let m=r(f,p,!0),g=f.userData.nTall;g!==void 0&&(m.onBeforeShadow=()=>f.setDrawRange(0,g),m.onAfterShadow=()=>f.setDrawRange(0,1/0))}s.scene.add(n);let d=2;return{group:n,material:e,trees:[],ruins:[],isletY:hn,groundY:wt,update(m){io(s,m);let g=s.camera.position,x=!1;for(let v=0;v<pe.length;v++)g.y>pe[v].c[1]-6&&_e(pe[v],g.x,g.z)<.96&&(x=!0);h.visible=!x&&d>0,u.visible=!h.visible,c.visible=d>0,a.visible=!c.visible},setTier(m){d=m,e.userData.iUni.uQ.value=m},dispose(){n.traverse(m=>{m.geometry?.dispose()}),e.dispose(),p?.dispose(),s.scene.remove(n)}}}var Du,wi,ie,Ne,o1,Ee,mo,si,Ei,a1,c1,Nu,Fu,h1,d1,Vc,Iu,g1,po,y1,ku=he(async()=>{Ze();yi();ws();oe();Du={redrock:{low:[.3,.115,.048],high:[.5,.255,.095],steep:[.34,.105,.048],dark:[.095,.035,.028],pathCol:[.56,.34,.17],band:.95,bandB:[.62,.34,.17],snow:0,gloss:.04,glow:null,grassA:[.36,.25,.055],grassB:[.2,.17,.05],dust:.45},ember:{low:[.02,.017,.02],high:[.05,.036,.036],steep:[.045,.03,.03],dark:[.007,.005,.007],pathCol:[.095,.066,.052],band:.55,bandB:[.115,.045,.028],snow:0,gloss:.16,glow:[3.2,.72,.07],grassA:[.2,.018,.014],grassB:[.3,.065,.018],dust:.2},frost:{low:[.34,.43,.56],high:[.66,.72,.82],steep:[.075,.125,.22],dark:[.022,.045,.095],pathCol:[.36,.43,.56],band:.55,bandB:[.2,.4,.6],snow:1,gloss:.6,glow:null,grassA:[.03,.085,.115],grassB:[.085,.165,.185],dust:.35}},wi=Du[ft.id]?ft.id:"redrock",ie={...Du[wi],...ft.look?.ground||{}},Ne=ie.snow>.5;o1=ft.look?.mix||r1,Ee=(s,t,e)=>{let n=Math.imul(s,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return n=Math.imul(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296};mo=(s,t,e)=>.6*ri(s,t,e)+.3*ri(s*2.1,t*2.1,e*2.1)+.15*ri(s*4.3,t*4.3,e*4.3),si=s=>s>0?s<1?s*255:255:0,Ei=class{constructor(){this.p=[],this.m=[],this.a=[],this.i=[]}get n(){return this.p.length/3}v(t,e,n,i,r,o,l,c=1,a=0,h=0,u=0){return this.p.push(t,e,n),this.m.push(si(i),si(r),si(o),si(l)),this.a.push(si(c),si(a),si(h),si(u)),this.p.length/3-1}t(t,e,n){this.i.push(t,e,n)}ring(t,e,n){for(let i=0;i<n;i++){let r=(i+1)%n;this.t(t+i,t+r,e+i),this.t(t+r,e+r,e+i)}}build(){let t=new Gt;return t.setAttribute("position",new vt(this.p,3)),t.setAttribute("aMix",new Pt(new Uint8Array(this.m),4,!0)),t.setAttribute("aAO",new Pt(new Uint8Array(this.a),4,!0)),t.setIndex(this.i),t.computeVertexNormals(),t.computeBoundingSphere(),t.computeBoundingBox(),t}},a1=[...dt.map(s=>({x:s.station.x,z:s.station.z+(Math.cos(s.station.yaw)>0?-15:15),r:33})),{x:xi.x,z:xi.z,r:20}],c1=(s,t,e)=>{let n=1e9;for(let i of a1)n=Math.min(n,Math.hypot(Math.max(0,s-i.x,i.x-s-e),Math.max(0,t-i.z,i.z-t-e))-i.r);return n},Nu=(s,t,e)=>{let n=wt(t,e);return n===null?s.c[1]-2.6:n};Fu=[];for(let[s,t]of[[3,.55],[9,.45]])for(let e=0;e<6;e++)Fu.push([Math.cos(e/6*it+s)*s,Math.sin(e/6*it+s)*s,t/6]);h1=$e.map(s=>s.reduce((t,e)=>[Math.min(t[0],e[0]-e[3]*2.4),Math.max(t[1],e[0]+e[3]*2.4),Math.min(t[2],e[2]-e[3]*2.4),Math.max(t[3],e[2]+e[3]*2.4)],[1e9,-1e9,1e9,-1e9]));d1=[[-290,16,-520,66,96],[300,34,-590,82,120],[-70,62,-780,74,110],[520,-4,-220,62,88],[-540,2,-170,70,100],[150,10,-900,96,140],[-430,24,320,58,86],[390,40,430,76,110],[40,14,700,70,104],[-200,-8,560,46,70]];Vc=(s,t,e,n,i)=>.5*(2*t+(e-s)*i+(2*s-5*t+4*e-n)*i*i+(3*t-3*e+n-s)*i*i*i);Iu={redrock:()=>Promise.resolve().then(()=>(Ic(),Pc)),ember:()=>Promise.resolve().then(()=>(Nc(),Dc)),frost:()=>Promise.resolve().then(()=>(Gc(),Hc))},g1=Pe&&Iu[ft.id]?await Iu[ft.id]().catch(s=>(console.warn("[land] no art file",ft.id,s?.message||s),null)):null,po=s=>s.length===1?s[0]:s.reduce((t,e)=>{let n=new Gt,i=t.attributes.position.count;for(let r of Object.keys(t.attributes)){let o=t.attributes[r],l=e.attributes[r],c=new o.array.constructor(o.array.length+l.array.length);c.set(o.array),c.set(l.array,o.array.length),n.setAttribute(r,new Pt(c,o.itemSize,o.normalized))}return n.setIndex([...t.index.array,...Array.from(e.index.array,r=>r+i)]),n.computeBoundingSphere(),n.computeBoundingBox(),n});y1=["ground","under","small","far","props","arch"]});var Zu={};Ti(Zu,{FLORA_KEYS:()=>M1,createBigFlora:()=>B1,floraPart:()=>_o,sightLines:()=>Xu});function zu(s){let t=s.attributes.position,e=t.count;s.attributes.normal||s.computeVertexNormals();let n=s.attributes.normal,i=s.attributes.color,r=s.attributes.aBend,o=.001;for(let f=0;f<e;f++)o=Math.max(o,t.getY(f));let l=new Float32Array(e*3),c=new Float32Array(e*3),a=new Float32Array(e*3),h=new Float32Array(e);for(let f=0;f<e;f++)l[f*3]=t.getX(f),l[f*3+1]=t.getY(f),l[f*3+2]=t.getZ(f),c[f*3]=n.getX(f),c[f*3+1]=n.getY(f),c[f*3+2]=n.getZ(f),a[f*3]=i?i.getX(f):.2,a[f*3+1]=i?i.getY(f):.2,a[f*3+2]=i?i.getZ(f):.2,h[f]=r?r.getX(f):$(t.getY(f)/o,0,1)**2;let u=s.index?Array.from(s.index.array):Array.from({length:e},(f,p)=>p);return{p:l,n:c,c:a,b:h,ix:u,count:e}}function b1(s,t,e){Os||(Os=new Float32Array(xe*xe),yo=new Int32Array(xe*xe),qc=new Float32Array(xe*xe),Xc=new Float32Array(xe*xe)),Os.fill(-1e9),yo.fill(-1);let n=s.p,i=s.ix,r=xe/t,o=xe/e,l=.5*xe;for(let f=0;f<i.length;f+=3){let p=i[f]*3,d=i[f+1]*3,m=i[f+2]*3,g=n[p]*r+l,x=n[p+1]*o,v=n[d]*r+l,y=n[d+1]*o,_=n[m]*r+l,M=n[m+1]*o,b=(v-g)*(M-x)-(y-x)*(_-g);if(b<1e-6&&b>-1e-6)continue;let S=Math.max(0,Math.floor(Math.min(g,v,_))),E=Math.min(xe-1,Math.ceil(Math.max(g,v,_))),T=Math.max(0,Math.floor(Math.min(x,y,M))),L=Math.min(xe-1,Math.ceil(Math.max(x,y,M))),A=1/b,P=(y-M)*A,I=(_-v)*A,D=(M-x)*A,R=(g-_)*A,B=n[p+2],C=n[d+2],k=n[m+2],z=((v-S-.5)*(M-T-.5)-(y-T-.5)*(_-S-.5))*A,V=((_-S-.5)*(x-T-.5)-(M-T-.5)*(g-S-.5))*A;for(let F=T;F<=L;F++,z+=I,V+=R){let N=z,O=V,W=F*xe+S;for(let K=S;K<=E;K++,W++,N+=P,O+=D){if(N<-.002||O<-.002||N+O>1.002)continue;let et=N*B+O*C+(1-N-O)*k;et<=Os[W]||(Os[W]=et,yo[W]=f,qc[W]=N,Xc[W]=O)}}}let c=new Float32Array(le*le*4),a=new Float32Array(le*le*4),h=s.c,u=s.n;for(let f=0;f<le;f++)for(let p=0;p<le;p++){let d=0,m=0,g=0,x=0,v=0,y=0,_=0;for(let M=0;M<4;M++){let b=(f*2+(M>>1))*xe+p*2+(M&1),S=yo[b];if(S<0)continue;let E=i[S]*3,T=i[S+1]*3,L=i[S+2]*3,A=qc[b],P=Xc[b],I=1-A-P;d++,m+=Math.sqrt(Math.max(0,A*h[E]+P*h[T]+I*h[L])),g+=Math.sqrt(Math.max(0,A*h[E+1]+P*h[T+1]+I*h[L+1])),x+=Math.sqrt(Math.max(0,A*h[E+2]+P*h[T+2]+I*h[L+2]));let D=A*u[E]+P*u[T]+I*u[L],R=A*u[E+1]+P*u[T+1]+I*u[L+1],B=A*u[E+2]+P*u[T+2]+I*u[L+2];B<0&&(D=-D,R=-R,B=-B),v+=D,y+=R,_+=B}if(d){let M=(f*le+p)*4,b=1/d;c[M]=m*b,c[M+1]=g*b,c[M+2]=x*b,c[M+3]=d/4,a[M]=v*b,a[M+1]=y*b,a[M+2]=_*b,a[M+3]=1}}return{C:c,Nn:a}}function Hu(s,t){let e=le*We,n=le*Hs,i=new Float32Array(e*n*4);for(let d=0;d<s.length;d++){let m=d%We*le,g=Math.floor(d/We)*le,x=s[d][t];for(let v=0;v<le;v++)i.set(x.subarray(v*le*4,(v+1)*le*4),((g+v)*e+m)*4)}let r=s.length,o=new Float32Array(r),l=new Float32Array(We*Hs*3);for(let d=0;d<r;d++){let m=s[d].C,g=s[d][t],x=0,v=0,y=0,_=0,M=0;for(let b=0;b<m.length;b+=4)m[b+3]>=.5&&x++,g[b+3]>0&&(v++,y+=g[b],_+=g[b+1],M+=g[b+2]);o[d]=x/(le*le),v=v||1,l[d*3]=y/v,l[d*3+1]=_/v,l[d*3+2]=M/v}let c=[],a=new Uint32Array(1024),h=new Float32Array(We*Hs),u=t==="C",f=u?255:127.5,p=u?0:127.5;for(let d=0;;d++){let m=new Uint8ClampedArray(e*n*4),g=Math.max(1,le>>d);if(h.fill(1),u&&d>0&&g>=4)for(let b=0;b<r;b++){let S=b%We*g,E=Math.floor(b/We)*g,T=Math.round(o[b]*g*g);a.fill(0);for(let P=0;P<g;P++)for(let I=0;I<g;I++)a[i[((E+P)*e+S+I)*4+3]*1023|0]++;let L=0,A=1023;for(;A>1&&L+a[A]<=T;)L+=a[A--];h[b]=Math.min(6,Math.max(.3,.45*1023/(A+.5)))}for(let b=0,S=0;b<n;b++){let E=Math.floor(b/g)*We;for(let T=0;T<e;T++,S+=4){let L=E+Math.min(We-1,T/g|0);L>r-1&&(L=r-1);let A=i[S+3];A>0?(m[S]=i[S]*f+p,m[S+1]=i[S+1]*f+p,m[S+2]=i[S+2]*f+p):(m[S]=l[L*3]*f+p,m[S+1]=l[L*3+1]*f+p,m[S+2]=l[L*3+2]*f+p),m[S+3]=A*h[L]*255}}if(c.push({data:new Uint8Array(m.buffer),width:e,height:n}),e===1&&n===1)break;let x=Math.max(1,e>>1),v=Math.max(1,n>>1),y=new Float32Array(x*v*4),_=e>1?4:0,M=n>1?e*4:0;for(let b=0,S=0;b<v;b++)for(let E=0;E<x;E++,S+=4){let T=((n>1?b*2:0)*e+(e>1?E*2:0))*4,L=T+_,A=T+M,P=A+_,I=i[T+3],D=i[L+3],R=i[A+3],B=i[P+3],C=I+D+R+B;if(C>0){let k=1/C;y[S]=(i[T]*I+i[L]*D+i[A]*R+i[P]*B)*k,y[S+1]=(i[T+1]*I+i[L+1]*D+i[A+1]*R+i[P+1]*B)*k,y[S+2]=(i[T+2]*I+i[L+2]*D+i[A+2]*R+i[P+2]*B)*k,y[S+3]=C/4}}i=y,e=x,n=v}return c}function qu(){if(Yc)return Yc;let s=[];return Yc={list:vo.map(e=>{let n=e.geo(),i=e.lite?e.lite():null,r=zu(n),o=i?zu(i):null,l=r.count,c=o?o.count:0;n.dispose(),i?.dispose();let a=(x,v)=>{let y=new Float32Array((l+c)*v);return y.set(r[x]),o&&y.set(o[x],l*v),y},h=.05,u=.05,f=.05;for(let x=0;x<l;x++)h=Math.max(h,r.p[x*3+1]),u=Math.max(u,Math.hypot(r.p[x*3],r.p[x*3+2])),f=Math.max(f,Math.abs(r.p[x*3]));let p=Math.max(e.card?.w||0,f*2.04),d=Math.max(e.card?.h||0,h*1.02);s.push(b1(r,p,d));let m=l+c,g=m>65535?Uint32Array:Uint16Array;return{name:e.name,H:h,rad:u,cw:p,ch:d,pos:a("p",3),nor:a("n",3),col:a("c",3),bend:a("b",1),full:new g(r.ix),lite:o?new g(o.ix.map(x=>x+l)):null}}),C:s.length?Hu(s,"C"):null,N:s.length?Hu(s,"Nn"):null}}function Xu(){let s=[];return dt.forEach((t,e)=>{let n=t.station,i=dt[Zr(e)].beacon,r=-Math.cos(n.yaw);for(let o of Ie[e])s.push([n.x,n.z,o.x,o.z,o.r+1]);s.push([n.x,n.z,i.x,i.z,3.5]),s.push([n.x,n.z,n.x,n.z+r*55,3])}),s}function S1(s,t,e,n,i,r,o,l,c){if(_e(s,e,n)>.965)return!0;for(let a of dt){let h=a.station,u=a.beacon;if(mn(e-h.x,n-h.z,3+Math.min(r,1))||l&&mn(e-h.x,n-h.z,9+r)||mn(e-u.x,n-u.z,5+r))return!0}for(let a of Ie)for(let h of a)if(h.islet<0&&mn(e-h.x,n-h.z,Math.max(1.2,r+.9)))return!0;if(l){for(let a of t)if(Gu(e,n,a[0],a[1],a[2],a[3])<(a[4]+r)**2)return!0}for(let a of Jr){let h=r*.6+.6;if(a.pts)for(let u=1;u<a.pts.length;u++){let f=a.pts[u-1],p=a.pts[u];if(Gu(e,n,f[0],f[1],p[0],p[1])<(Math.max(f[2],p[2])+h)**2&&oc(a,e,n)<1+h/Math.max(1,Math.min(f[2],p[2])))return!0}else if(mn(e-a.x,n-a.z,a.r+h))return!0}for(let a of $e)for(let h of a)if(h[1]-h[3]<i+o&&h[1]+h[3]>i-1&&mn(e-h[0],n-h[2],h[3]+r*.7+.4))return!0;for(let a of uh)if(a.kind!=="dust"&&a.kind!=="snowdrift"&&mn(e-a.x,n-a.z,(a.r||2)+.5))return!0;for(let a of Yi){for(let h of a.ruins)if(mn(e-h[0],n-h[1],h[2]+Math.min(r,2)))return!0;if(l||c){for(let h of a.marks)if(mn(e-h[0],n-h[1],h[2]+r+1))return!0}}return!1}function w1(){let{list:s}=qu(),t=Xu(),e=[],n=s.map(()=>new Float32Array(0)),i=[],r=s.map((o,l)=>l).sort((o,l)=>s[l].H-s[o].H);for(let o of r){let l=vo[o],c=s[o],a=bt(7001+o*131+ft.stations.length),h=l.r>0,u=[],f=Math.round((l.count||0)*X*X*(h?1:Wu)),p=l.scale?.[0]??.8,d=l.scale?.[1]??1.2,m=0;for(let g=0;g<f*60&&m<f;g++){let x=pe[g%pe.length],v=a()*it,y=Math.sqrt(a())*x.R*1.12,_=x.c[0]+Math.cos(v)*y,M=x.c[2]+Math.sin(v)*y,b=a(),S=_e(x,_,M);if(S>.965)continue;let E=l.place?l.place(_/X,M/X,x.R/X):1;if(!(b<E*(.55+.9*w(-.25,.45,lt(_*.075+o*7.3,M*.075)))))continue;let T=wt(_,M);if(T===null)continue;let L=wt(_+1,M),A=wt(_,M+1);if(L===null||A===null)continue;let P=Math.hypot(L-T,A-T);if(P>.8)continue;let I=U(p,d,a()**1.4),D=c.rad*I,R=c.H*I;if(ft.look?.mix){let k=ft.look.mix(_/X,M/X,T,P,S);if(k&&a()<k[2])continue}if(S1(x,t,_,M,T,D,R,R>1,h))continue;if(h){let k=l.r*I,z=!1;for(let V=0;V<i.length;V++){let F=i[V];if(mn(_-F.x,M-F.z,(k+F.r)*1.2+Math.min(D,F.rad)*.7)){z=!0;break}}if(z)continue;i.push({x:_,z:M,r:k,rad:D})}let B=T-.04-P*Math.min(.5,D*.25),C=a();u.push(_,B,M,I,a()*it,a(),C,a()*6.283),m++,h&&e.push({x:_,y:B,z:M,s:R/9,r:l.r*I,kind:c.name,isl:x.land,islet:-1})}n[o]=new Float32Array(u)}return{inst:n,trees:e}}function E1(){let s=pe[0],t=s.R*1.17,e=ns,n=2*t/e,i=s.c[1],r=new Float32Array(e*e),o=new Uint16Array(e*e*4),l=new Float32Array(e*e),c=Wn.toHalfFloat;for(let h=0,u=0;h<e;h++)for(let f=0;f<e;f++,u++)r[u]=wt(s.c[0]-t+(f+.5)*n,s.c[2]-t+(h+.5)*n)??NaN;let a=ft.look||{};for(let h=0,u=0;h<e;h++)for(let f=0;f<e;f++,u++){let p=r[u],d=0,m=0,g=0;if(p===p){let x=s.c[0]-t+(f+.5)*n,v=s.c[2]-t+(h+.5)*n,y=f?r[u-1]:p,_=f<e-1?r[u+1]:p,M=h?r[u-e]:p,b=h<e-1?r[u+e]:p;m=((_===_?_:p)-(y===y?y:p))/(2*n),g=((b===b?b:p)-(M===M?M:p))/(2*n);let S=Math.hypot(m,g),E=_e(s,x,v),T=a.mix?a.mix(x/X,v/X,p,S,E):[1,0,0,0];if(d=$(T[0],0,1)*(1-.9*$(T[2],0,1))*(1-.8*$(T[3],0,1))*(1-w(.6,.95,S))*(1-w(.95,.99,E)),d>.01){for(let A of dt)d*=w(1.5,3,Math.hypot(x-A.station.x,v-A.station.z))*.65+.35*w(.8,1.6,Math.hypot(x-A.station.x,v-A.station.z));for(let A of dt)d*=w(3,5.5,Math.hypot(x-A.beacon.x,v-A.beacon.z));if(fh(x,v))d=0;else for(let A of Jr)A.pts||(d*=w(.2,1.6,Math.hypot(x-A.x,v-A.z)-A.r))}}else p=i-3;l[u]=d,o[u*4]=c(p-i),o[u*4+1]=c(d),o[u*4+2]=c(m),o[u*4+3]=c(g),r[u]!==r[u]&&(r[u]=p)}return{d:o,h:r,den:l,half:t,base:i,cx:s.c[0],cz:s.c[2]}}function _o(s){return s==="plants"?qu():s==="spread"?w1():s==="gmap"?E1():void 0}function T1(s,t){return $n(s,"bigplant",{side:qn},{pars:Ku,normal:"vec3 objectNormal = normal; vec3 iPos = iPlant(position, objectNormal);",begin:"vec3 transformed = iPos; vF = aQ.w; vK = vec4(aC * (.86 + .28 * aQ.y) * vec3(1. + .12 * fract(aQ.y * 7.), 1., 1. - .1 * fract(aQ.y * 3.)), clamp(position.y * aP.w * 1.6, 0., 1.)); vK.a = mix(.55, 1., vK.a) + aBend;"},{pars:"varying vec4 vK; varying float vF;"+Yu,map:"iFadeCut(vF); diffuseColor.rgb = vK.rgb * min(vK.a, 1.); gWrap = .3; gTrans = .5 * clamp(vK.a - .7, 0., 1.); gTransCol = vec3(1.3, 1.05, .65);",normal:"normal = normalize(vNormal);",out:"outgoingLight += diffuseColor.rgb * iGlow * .10;"},{uSway:t})}function A1(s,t){let e=t.userData.iUni,n=new zi({side:qn});return n.onBeforeCompile=i=>{Object.assign(i.uniforms,e),i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
`+t.userData.glsl+Ku).replace("#include <begin_vertex>","vec3 iN = vec3(0., 1., 0.); vec3 transformed = iPlant(position, iN); vF = aQ.w; vK = vec4(0.);")},n.customProgramCacheKey=()=>"isle-bigplant-depth",n}function R1(s,t,e,n){return $n(s,"bigcard",{side:qn},{pars:"attribute vec4 aP, aQ; uniform vec4 uSize[8]; varying vec2 vU; varying vec4 vR; varying float vF;",normal:`
    vec3 objectNormal = vec3(0., 1., 0.), iPos;
    { int k = int(aQ.x + .5); vec4 S = uSize[k]; vec2 d = normalize(cameraPosition.xz - aP.xz + 1e-4), r = vec2(d.y, -d.x);
      float y = position.y, gu = iGustAt(aP.xz);
      iPos = aP.xyz + vec3(r.x, 0., r.y) * position.x * S.x * aP.w; iPos.y += y * S.y * aP.w;
      iPos.xz += iWDir * (.05 * iSway + .26 * gu + .03 * sin(iTime * (1.7 + aQ.y) + aQ.y * 40.)) * S.z * y * y * S.y * aP.w;
      vU = (vec2(mod(aQ.x + .5, ${We}.) - .5, floor((aQ.x + .5) / ${We}.)) + clamp(vec2(position.x * aQ.z + .5, y), .004, .996)) / vec2(${We}., ${Hs}.);
      vR = vec4(r * aQ.z, d); vF = aQ.w;
    }`,begin:"vec3 transformed = iPos;"},{pars:"uniform sampler2D uC, uN; varying vec2 vU; varying vec4 vR; varying float vF; vec3 gCN; float gShade;"+Yu,map:`
    { vec4 c = texture2D(uC, vU); if (c.a < .45) discard; iFadeCut(vF); vec3 n = texture2D(uN, vU).xyz * 2. - 1.;
      gCN = normalize(vec3(vR.x, 0., vR.y) * n.x + vec3(0., 1., 0.) * (n.y + .15) + vec3(vR.z, 0., vR.w) * n.z);
      float h = fract(vU.y * ${Hs}.); diffuseColor.rgb = c.rgb * c.rgb * (.78 + .22 * smoothstep(0., .5, h)); gWrap = .3; gTrans = .15 * h; gTransCol = vec3(1.3, 1.05, .65); }`,normal:"normal = normalize((viewMatrix * vec4(gCN, 0.)).xyz);",out:"outgoingLight += diffuseColor.rgb * iGlow * .10;"},{uC:{value:t},uN:{value:e},uSize:{value:n}})}function I1(s,t,e){return $n(s,t,{side:qn},{pars:P1,normal:`
    vec3 objectNormal = vec3(0., 1., 0.), iPos = vec3(0., -900., 0.); vCol = vec3(0.); vT = 0.;
    {
      float id = aB.z + aI.z * 57.; vec2 r2 = vec2(iH1(id + .13), iH1(id + 7.7)); float r3 = iH1(id + 3.1);
      vec2 p = aI.xy + iL.x * floor((iCen - aI.xy) / iL.x + .5);
      vec4 g = textureLod(iHMap, (p - iMap.xy) * iMap.z + .5, 0.);
      vec2 e = abs(p - iCen) / iL.x; float edge = 1. - smoothstep(.36, .49, max(e.x, e.y));
      float dist = distance(p, cameraPosition.xz); edge *= mix(1., smoothstep(iL.w * .55, iL.w, dist), step(.01, iL.w));
      float patchy = textureLod(iNoise, p * .035, 1.).r, den = g.y * edge * uAmt;
      if (iPatch.y > 0.) den *= smoothstep(iPatch.x, iPatch.y, textureLod(iNoise, p * .021 + .31, 1.).r + (aI.z - .5) * .2);
      float h = iL.y * (.55 + .8 * r3) * mix(.7, 1.35, smoothstep(.35, .8, patchy)) * smoothstep(.02, .45, den) * step(aI.w * .9, den * 1.3);
      if (h > .02) {
        float t = aB.y, gu = iGustAt(p), fl = sin(iTime * (3.6 + r3 * 2.4) + p.x * 1.7 + p.y * 1.3 + r2.x * 6.28) * (.03 + .10 * gu + .04 * iSway);
        float ang = aB.z * 2.39996 + aI.z * 6.283 + r2.y * .8; vec2 dir = vec2(cos(ang), sin(ang));
        float y0 = g.x + iMap.w;
        vec2 d = p - iFocus.xz; float l = length(d) + 1e-3, a = exp(-l * l * .55) * step(abs(iFocus.y - y0), 3.);
        vec2 q = p - iHit.xz; float m = length(q) + 1e-3, b = exp(-(m - iHit.w * 15.) * (m - iHit.w * 15.) * .12) * exp(-iHit.w * 1.1) * smoothstep(60., 20., m) * step(abs(iHit.y - y0), 14.);
        vec2 bend = dir * iS.x * (.5 + r2.x) + iWDir * iS.z * (.14 * iSway + .9 * gu + fl) + d / l * a * .9 + q / m * b * 1.8;
        float bl = length(bend); bend *= min(1., 1.3 / max(bl, 1e-4)); bl = min(bl, 1.3);
        vec2 tv = normalize(p - cameraPosition.xz), flat_ = vec2(-dir.y, dir.x), face = vec2(-tv.y, tv.x);
        vec2 sd = normalize(mix(flat_, face * (dot(face, flat_) < 0. ? -1. : 1.), .55));
        float w = max(iL.z * (.75 + .5 * r2.x), dist * .0009);
        iPos = vec3(p.x, y0 - .03, p.y);
        iPos.xz += bend * h * t * (.35 + .65 * t) + dir * .06 * r2.y + sd * position.x * w; iPos.y += h * t * (1. - .38 * bl * bl * t - iS.y * t * t) * (1. - .45 * a);
        objectNormal = normalize(vec3(-g.z, 1., -g.w) + vec3(sd.x, 0., sd.y) * position.x * .25 - vec3(bend.x, 0., bend.y) * .25 * t);
        float hue = textureLod(iNoise, p * .013 + .7, 1.).r;
        vCol = mix(uA, uB, smoothstep(.32, .68, hue + (r3 - .5) * .35)) * uShade * (.82 + .36 * r2.y) * mix(vec3(.6), uTip, t) * (1. + .5 * gu * t);
        vT = t;
      }
    }`,begin:"vec3 transformed = iPos;"},{pars:"varying vec3 vCol; varying float vT;",map:"diffuseColor.rgb = vCol; gWrap = .5; gTrans = .65 * vT * vT + .05; gTransCol = vec3(1.3, 1.1, .6);",normal:"normal = normalize(vNormal);",out:"outgoingLight += vCol * iGlow * .10 * vT;"},e)}function L1(s,t,e){let n=[],i=[],r=[],o=s.ring;for(let a=0;a<s.blades;a++){let h=n.length/3,u=0,f=[];for(let[p,d]of o)if(d>0){f.push(u,u+1);for(let m of[-1,1])n.push(m*d,p,0),i.push(m,p,a,0),u++}else f.push(u,-1),n.push(0,p,0),i.push(0,p,a,0),u++;for(let p=0;p<o.length-1;p++){let d=h+f[p*2],m=h+f[p*2+1],g=h+f[p*2+2],x=f[p*2+3]<0?-1:h+f[p*2+3];x<0?r.push(d,m,g):r.push(d,m,g,m,x,g)}}let l=new Ce,c=new Float32Array(t*4);for(let a=0;a<t;a++)c[a*4]=e()*s.tile,c[a*4+1]=e()*s.tile,c[a*4+2]=e(),c[a*4+3]=e();return l.setAttribute("position",new vt(n,3)),l.setAttribute("normal",new vt(n.map((a,h)=>h%3===1?1:0),3)),l.setAttribute("aB",new vt(i,4)),l.setIndex(r),l.setAttribute("aI",new mi(c,4).setUsage(xs)),l.instanceCount=0,l}async function B1(s){let t=()=>new Promise(G=>setTimeout(G,0)),e=new nn;e.name="flora";let n=G=>{let tt=s.tw?.(G);return Number.isFinite(tt)?tt:1},i=await ln("flora:plants",()=>_o("plants"));await t();let r=await ln("flora:spread",()=>_o("spread"));await t();let o=await ln("flora:gmap",()=>_o("gmap"));await t();let l=[],c=(G,tt,nt={})=>{let j=new rn(G,tt);return j.frustumCulled=!1,j.matrixAutoUpdate=!1,j.receiveShadow=nt.recv!==!1,j.castShadow=!!nt.cast,e.add(j),l.push(G),j},a=(G,tt)=>new mi(new Float32Array(Math.max(1,G)*tt),tt).setUsage(xs),h=()=>({start:0,count:0}),u=(G,tt,nt)=>{nt&&(tt.count=nt*G.itemSize,G.updateRanges.length=0,G.updateRanges.push(tt),G.needsUpdate=!0)},f=[],p=0,d=Array.from({length:8},()=>new te(1,1,.5,0));i.list.forEach((G,tt)=>{let nt=vo[tt],j=r.inst[tt],st=j.length/xo;if(!st)return;p+=st;let mt=$(nt.sway??.5,0,1);d[tt].set(G.cw,G.ch,mt,0);let Et={};for(let[Xt,Ut,Tt]of[["position",G.pos,3],["normal",G.nor,3],["aC",G.col,3],["aBend",G.bend,1]])Et[Xt]=new Pt(Ut,Tt);let Rt=T1(s,{value:mt}),_t=(Xt,Ut)=>{let Tt=new Ce;for(let ue in Et)Tt.setAttribute(ue,Et[ue]);Tt.setIndex(Xt),Tt.setAttribute("aP",a(st,4)),Tt.setAttribute("aQ",a(st,4)),Tt.instanceCount=0;let Qt=c(Tt,Rt,{cast:Ut});return Qt.visible=!1,{m:Qt,g:Tt,P:Tt.attributes.aP,Q:Tt.attributes.aQ,rp:h(),rq:h(),n:0,tris:Xt.count/3}},Dt=new Pt(G.full,1),se=G.lite&&G.lite.length?new Pt(G.lite,1):null,Lt={k:tt,pl:nt,sh:G,data:j,n:st,solid:nt.r>0,mat:Rt,liteIx:se,cast:!!nt.shadow,near:nt.near??30,far:nt.far??70,tall:G.H*(nt.scale?.[1]??1.2),full:_t(Dt,!!nt.shadow),lite:null,dist:new Float32Array(st),rad:new Float32Array(st)};for(let Xt=0;Xt<st;Xt++){let Ut=j[Xt*xo+3];Lt.rad[Xt]=Math.max(G.H*.6,G.rad)*Ut+.4+(Lt.cast?2:0)}Lt.fullIx=Dt,f.push(Lt)});let m=Vu[ft.id]||Vu.redrock,g=f.slice().sort((G,tt)=>G.tall-tt.tall),x=1+m.length;for(let G of f)G.wantLite=!!G.liteIx&&G.full.tris>44,x+=1+(G.wantLite?1:0)+(G.cast?1:0);for(let G of g)x>18&&G.wantLite&&!G.cast&&(G.wantLite=!1,x--);for(let G of g)x>18&&G.cast&&(G.cast=!1,G.full.m.castShadow=!1,x--);for(let G of g)x>18&&G.wantLite&&(G.wantLite=!1,x--);for(let G of f){if(G.wantLite){let tt=new Ce,nt=G.full.g;for(let st of["position","normal","aC","aBend"])tt.setAttribute(st,nt.attributes[st]);tt.setIndex(G.liteIx),tt.setAttribute("aP",a(G.n,4)),tt.setAttribute("aQ",a(G.n,4)),tt.instanceCount=0;let j=c(tt,G.mat);j.visible=!1,G.lite={m:j,g:tt,P:tt.attributes.aP,Q:tt.attributes.aQ,rp:h(),rq:h(),n:0,tris:G.liteIx.count/3}}if(G.cast){let tt=G.full.m,nt=G.liteIx,j=G.fullIx;tt.customDepthMaterial=A1(s,G.mat),nt&&(tt.onBeforeShadow=(st,mt,Et,Rt,_t)=>{_t.setIndex(nt)},tt.onAfterShadow=(st,mt,Et,Rt,_t)=>{_t.setIndex(j)})}}await t();let v=null,y=null,_=null;if(f.length){let G=j=>{let st=new on(j[0].data,j[0].width,j[0].height,Yn);return st.mipmaps=j,st.generateMipmaps=!1,st.minFilter=Xn,st.magFilter=Tn,st.anisotropy=2,st.needsUpdate=!0,st};y=G(i.C),_=G(i.N);let tt=new Ce;tt.setAttribute("position",new vt([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3)),tt.setAttribute("normal",new vt([0,0,1,0,0,1,0,0,1,0,0,1],3)),tt.setIndex([0,1,2,0,2,3]),tt.setAttribute("aP",a(p,4)),tt.setAttribute("aQ",a(p,4)),tt.instanceCount=0,v={m:c(tt,R1(s,y,_,d),{recv:!1}),g:tt,P:tt.attributes.aP,Q:tt.attributes.aQ,rp:h(),rq:h(),n:0}}let M=new on(o.d,ns,ns,Yn,Or);M.minFilter=M.magFilter=Tn,M.needsUpdate=!0;let b=new te(o.cx,o.cz,1/(2*o.half),o.base),S=new H(0,-999,0),E=ft.look||{},T=(G,tt)=>new H(...G||tt),L={value:1},A=bt(5150),P=m.map((G,tt)=>{let nt=G.counts[3],j=L1(G,nt,A),st=T(E.grassA,[.2,.16,.05]),mt=T(E.grassB,[.35,.26,.09]);G.dark&&(st.lerp(mt,.15),mt.copy(st).multiplyScalar(1.6));let Et={value:new Ct},Rt={iHMap:{value:M},iMap:{value:b},iFocus:{value:S},iCen:Et,iL:{value:new te(G.tile,G.h,G.w,G.hole)},iS:{value:new te(G.splay,G.droop,G.wind,0)},iPatch:{value:new te(G.patch[0],G.patch[1],0,0)},uA:{value:st},uB:{value:mt},uTip:{value:new H(...G.tip)},uShade:{value:G.shade},uAmt:L},_t=c(j,I1(s,"bigcover"+tt,Rt)),Dt=j.attributes.aI,se=Math.ceil((G.h*1.6+.4)*ns/(2*o.half)),Lt=ns,Xt=new Uint8Array(Lt*Lt),Ut=new Uint8Array(Lt*Lt);for(let Tt=0;Tt<Lt;Tt++)for(let Qt=0;Qt<Lt;Qt++)o.den[Tt*Lt+Qt]>.02&&Xt.fill(1,Tt*Lt+Math.max(0,Qt-se),Tt*Lt+Math.min(Lt,Qt+se+1));for(let Tt=0;Tt<Lt;Tt++)for(let Qt=0;Qt<Lt;Qt++)if(Xt[Tt*Lt+Qt])for(let ue=Math.max(0,Tt-se);ue<=Math.min(Lt-1,Tt+se);ue++)Ut[ue*Lt+Qt]=1;return{L:G,m:_t,g:j,a:Dt,src:Dt.array.slice(),cen:Et,grow:Ut,rg:h(),n:0}});s.scene.add(e);let I=new Float32Array(20),D=new ne,R=new H(9e9,0,0),B=new H,C=new H,k=new H,z=new Float32Array(zs),V=0,F=0,N=2,O=-1,W=-1,K=-1,et=!0;function J(G){G.updateMatrixWorld(),G.getWorldDirection(C);let tt=G.projectionMatrix.elements;if(G.position.distanceToSquared(R)<.04&&C.dot(B)>.99996&&Math.abs(tt[0]-V)<.004&&Math.abs(tt[5]-F)<.004)return!1;R.copy(G.position),B.copy(C),V=tt[0],F=tt[5];let nt=D.multiplyMatrices(G.projectionMatrix,G.matrixWorldInverse).elements;for(let j=0;j<5;j++){let st=j>>1,mt=j&1?-1:1,Et=nt[3]+mt*nt[st],Rt=nt[7]+mt*nt[4+st],_t=nt[11]+mt*nt[8+st],Dt=nt[15]+mt*nt[12+st],se=1/Math.hypot(Et,Rt,_t);I[j*4]=Et*se,I[j*4+1]=Rt*se,I[j*4+2]=_t*se,I[j*4+3]=Dt*se}return!0}function rt(G,tt,nt,j){j+=.15+.01*(Math.abs(G-R.x)+Math.abs(nt-R.z));for(let st=0;st<20;st+=4)if(I[st]*G+I[st+1]*tt+I[st+2]*nt+I[st+3]<-j)return!1;return!0}function ct(G){let tt=0;for(let nt=0;nt<zs;nt++)if(tt+=z[nt],tt>G)return Math.max(.25,nt*1.5/zs);return 1}let yt=(G,tt,nt,j,st,mt,Et)=>{let Rt=G.n*4,_t=G.P.array,Dt=G.Q.array;_t[Rt]=tt[nt],_t[Rt+1]=tt[nt+1],_t[Rt+2]=tt[nt+2],_t[Rt+3]=tt[nt+3],Dt[Rt]=j,Dt[Rt+1]=st,Dt[Rt+2]=mt,Dt[Rt+3]=Et,G.n++},ut=G=>{G.g.instanceCount=G.n,G.m.visible=G.n>0,u(G.P,G.rp,G.n),u(G.Q,G.rq,G.n)};function pt(){let G=D1[N]*K;z.fill(0);for(let j of f){let st=j.data,mt=j.dist,Et=j.solid?Math.min(1,O):Math.min(1,O*N1[N]/Wu),Rt=Math.max(4,(j.lite?j.near:(j.near+j.far)*.5)*G);for(let _t=0,Dt=0;_t<j.n;_t++,Dt+=xo){let se=st[Dt],Lt=st[Dt+1]+j.sh.H*st[Dt+3]*.5,Xt=st[Dt+2];if(st[Dt+6]>=Et||!rt(se,Lt,Xt,j.rad[_t])){mt[_t]=-1;continue}let Ut=Math.hypot(se-R.x,Lt-R.y,Xt-R.z);mt[_t]=Ut;let Tt=Ut/Rt;Tt<1.5&&(z[Math.floor(Tt*zs/1.5)]+=j.full.tris)}}let tt=ct(F1[N]);z.fill(0);for(let j of f){if(!j.lite)continue;let st=Math.max(4,j.near*G)*tt,mt=Math.max(st*1.3+3,j.far*G);for(let Et=0;Et<j.n;Et++){let Rt=j.dist[Et];if(Rt<st)continue;let _t=Rt/mt;_t<1.5&&(z[Math.floor(_t*zs/1.5)]+=j.lite.tris)}}let nt=ct(U1[N]);v&&(v.n=0);for(let j of f){let st=j.data,mt=j.full,Et=j.lite;mt.n=0,Et&&(Et.n=0);let Rt=Math.max(4,(Et?j.near:(j.near+j.far)*.5)*G)*tt,_t=Et?Math.max(Rt*1.3+3,j.far*G*nt):Rt,Dt=2,se=3,Lt=Math.max(_t+25,j.tall*150*G);for(let Xt=0,Ut=0;Xt<j.n;Xt++,Ut+=xo){let Tt=j.dist[Xt];if(Tt<0||Tt>Lt)continue;let Qt=st[Ut+4],ue=st[Ut+5],oi=st[Ut+7],ai=Et?$((Tt-Rt+Dt/2)/Dt,0,1):0,gn=$((Tt-_t+se/2)/se,0,1),Zc=$(2*ai-1,0,1),Gs=$(2*gn-1,0,1);if(Et?(Zc<1&&yt(mt,st,Ut,Qt,ue,oi,Zc),ai>0&&Gs<1&&yt(Et,st,Ut,Qt,ue,oi,ai<.5?-2*ai:Gs)):Gs<1&&yt(mt,st,Ut,Qt,ue,oi,Gs),gn>0){let Jc=$((Tt-Lt+12)/12,0,1);Jc<1&&yt(v,st,Ut,j.k,ue,ue<.5?-1:1,gn<.5?-2*gn:Jc)}}ut(mt),Et&&ut(Et)}v&&ut(v)}function Ft(G){let{src:tt,L:nt}=G,j=nt.tile,st=G.a.array,mt=G.cen.value.x,Et=G.cen.value.y,Rt=b.z,_t=ns,Dt=Math.floor(nt.counts[N]*Math.min(1,W)),se=.4+nt.h*2,Lt=0;for(let Xt=0;Xt<Dt;Xt++){let Ut=Xt*4,Tt=tt[Ut]+j*Math.floor((mt-tt[Ut])/j+.5),Qt=tt[Ut+1]+j*Math.floor((Et-tt[Ut+1])/j+.5),ue=Math.floor(((Tt-b.x)*Rt+.5)*_t),oi=Math.floor(((Qt-b.y)*Rt+.5)*_t);if(ue<0||oi<0||ue>=_t||oi>=_t)continue;let ai=oi*_t+ue;if(!G.grow[ai]||!rt(Tt,o.h[ai]+nt.h*.5,Qt,se)||nt.hole&&Math.hypot(Tt-R.x,Qt-R.z)<nt.hole*.55)continue;let gn=Lt++*4;st[gn]=tt[Ut],st[gn+1]=tt[Ut+1],st[gn+2]=tt[Ut+2],st[gn+3]=tt[Ut+3]}G.n=Lt,G.g.instanceCount=Lt,u(G.a,G.rg,Lt)}let Ot=gc(s).iScroll,Zt=NaN;return{group:e,trees:r.trees,stats:()=>({total:p,cards:v?.n||0,kinds:f.map(G=>[G.pl.name,G.n,G.full.n,G.lite?.n??"-"]),cover:P.map(G=>G.n)}),update(G){G>0&&Ot.value===Zt&&io(s,G),Zt=Ot.value;let tt=$(n("plantAmount"),0,1.5),nt=$(n("grass"),0,1.5),j=$(n("drawFar"),.5,1.5);(tt!==O||nt!==W||j!==K)&&(O=tt,W=nt,K=j,L.value=Math.max(1,nt),et=!0),s.focus&&S.copy(s.focus);let st=s.camera;st.getWorldDirection(k);let mt=Math.hypot(k.x,k.z)||1,Et=Math.min(1,mt*1.6);for(let _t of P){let Dt=_t.L.tile*_t.L.lead*Et/mt;_t.cen.value.set(st.position.x+k.x*Dt,st.position.z+k.z*Dt)}if(!J(st)&&!et)return;et=!1,pt();let Rt=wt(R.x,R.z)??o.base;for(let _t of P){let Dt=W>0&&R.y-Rt<_t.L.tile*.9;Dt?Ft(_t):_t.n=0,_t.m.visible=Dt&&_t.n>0}},setTier(G){N=G;for(let tt of f)tt.full.m.castShadow=tt.cast&&G>=1;et=!0},dispose(){for(let G of l)G.dispose();e.traverse(G=>{G.material?.dispose?.(),G.customDepthMaterial?.dispose()}),M.dispose(),y?.dispose(),_?.dispose(),s.scene.remove(e)}}}var Ou,vo,M1,le,We,Hs,Wu,xo,xe,Os,yo,qc,Xc,Yc,Gu,mn,ns,Yu,Ku,C1,Vu,P1,D1,N1,F1,U1,zs,Ju=he(async()=>{Ze();yi();ws();oe();Ou={redrock:()=>Promise.resolve().then(()=>(Ic(),Pc)),ember:()=>Promise.resolve().then(()=>(Nc(),Dc)),frost:()=>Promise.resolve().then(()=>(Gc(),Hc))},vo=[];if(Ou[ft.id])try{vo=((await Ou[ft.id]()).plants||[]).slice(0,8)}catch(s){console.warn("[skyward] no plants for "+ft.id,s)}M1=["plants","spread","gmap"],le=128,We=4,Hs=2,Wu=1.5,xo=8;xe=le*2;Yc=null;Gu=(s,t,e,n,i,r)=>{let o=i-e,l=r-n,c=$(((s-e)*o+(t-n)*l)/(o*o+l*l||1),0,1),a=s-e-o*c,h=t-n-l*c;return a*a+h*h},mn=(s,t,e)=>s*s+t*t<e*e;ns=256;Yu=`
void iFadeCut(float w){ float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (w >= 0. ? d < w : d >= -w) discard; }
`,Ku=`
attribute vec3 aC; attribute float aBend; attribute vec4 aP, aQ; uniform float uSway; varying vec4 vK; varying float vF;
vec3 iPlant(vec3 p, inout vec3 n){
  float c = cos(aQ.x), s = sin(aQ.x); mat2 m = mat2(c, s, -s, c); p.xz = m * p.xz; n.xz = m * n.xz; p *= aP.w;
  float gu = iGustAt(aP.xz), ph = aQ.z + iTime * (1.7 + aQ.y), k = aBend * uSway * max(.35, p.y);
  vec2 q = aP.xz - iHit.xz; float md = length(q) + 1e-3, dm = md - iHit.w * 15., b = exp(-dm * dm * .12) * exp(-iHit.w * 1.5) * smoothstep(60., 20., md);
  vec2 push = iWDir * (.05 * iSway + .26 * gu + .030 * sin(ph)) + vec2(sin(ph * 1.7 + p.y), cos(ph * 1.3)) * .014 + q / md * b * .45;
  p.xz += push * k; p.y -= dot(push, push) * k * .5;
  return p + aP.xyz;
}
`;C1=[[0,1],[.5,.72],[1,0]],Vu={redrock:[{tile:26,h:.5,w:.018,hole:0,ring:C1,blades:7,counts:[1100,2400,4200,7e3],lead:.36,splay:.42,droop:.28,wind:1,patch:[0,0],shade:1,tip:[1.3,1.2,.9]},{tile:84,h:.55,w:.05,hole:7,ring:[[0,1],[1,0]],blades:5,counts:[900,2200,4200,8e3],lead:.36,splay:.5,droop:.3,wind:.9,patch:[0,0],shade:1,tip:[1.25,1.15,.9]}],ember:[{tile:30,h:.55,w:.085,hole:0,ring:[[0,.15],[.3,1],[.45,.45],[.62,.9],[.76,.35],[1,0]],blades:5,counts:[450,950,1700,3e3],lead:.36,splay:.75,droop:.62,wind:.8,patch:[.42,.6],shade:1,tip:[1.35,.95,.8],fern:!0},{tile:44,h:.24,w:.022,hole:0,ring:[[0,1],[1,0]],blades:7,counts:[900,1900,3200,6e3],lead:.36,splay:.65,droop:.18,wind:.6,patch:[0,0],shade:.32,tip:[1.1,1,1],dark:!0}],frost:[{tile:28,h:.46,w:.009,hole:0,ring:[[0,1],[.72,.8],[.86,2.6],[1,0]],blades:5,counts:[350,800,1500,2800],lead:.36,splay:.22,droop:.05,wind:.35,patch:[.3,.55],shade:1,tip:[1.6,1.7,1.9]},{tile:80,h:.5,w:.035,hole:8,ring:[[0,1],[1,0]],blades:4,counts:[500,1200,2400,4500],lead:.36,splay:.25,droop:.06,wind:.35,patch:[.35,.6],shade:1,tip:[1.5,1.6,1.8]}]},P1=`
attribute vec4 aI; attribute vec4 aB; uniform sampler2D iHMap; uniform vec4 iMap, iL, iS, iPatch; uniform vec2 iCen; uniform vec3 iFocus, uA, uB, uTip; uniform float uShade, uAmt;
varying vec3 vCol; varying float vT;
// iL = tile size, blade height, blade width, inner hole. iS = splay, droop, wind, unused. aI = 4 randoms per clump. aB = side, t, blade id
float iH1(float n){ return fract(sin(n * 91.345) * 4375.85); }
`;D1=[.6,.8,1,1.35],N1=[.45,.7,1,1.2],F1=[9e3,16e3,24e3,4e4],U1=[6e3,11e3,16e3,28e3],zs=32});self.name&&(globalThis.__SKY_WORLD=self.name);yi();oe();ws();Ze();yi();oe();ws();var jn=(s,t)=>new vt(s,t);var xm=256;function wc(s){let t=dt[s],e=xm,n=t.R*1.2,i=new Uint16Array(e*e*4),r=new Float32Array(e*e),o=Wn.toHalfFloat,l=2*n/e,c=t.c[1];for(let h=0,u=0;h<e;h++)for(let f=0;f<e;f++,u++)r[u]=wt(t.c[0]-n+(f+.5)*l,t.c[2]-n+(h+.5)*l)??NaN;let a=yc().filter(h=>h.isl===t.id&&h.islet<0);for(let h=0,u=0;h<e;h++)for(let f=0;f<e;f++,u++){let p=r[u],d=0,m=0,g=0;if(p===p){let x=t.c[0]-n+(f+.5)*l,v=t.c[2]-n+(h+.5)*l,y=r[u-1],_=r[u+1],M=r[u-e],b=r[u+e];m=((_===_?_:p)-(y===y?y:p))/(2*l),g=((b===b?b:p)-(M===M?M:p))/(2*l);let S=_e(t,x,v),E=w(.9,.95,S)*1.9;if(d=(1-w(.6+E,1+E,Math.hypot(m,g)))*(1-w(.985,.999,S)),d*=w(1.8,2.8,Math.hypot(x-t.station.x,v-t.station.z))*w(3,5,Math.hypot(x-t.beacon.x,v-t.beacon.z))*w(.55,1.25,_c(t,x,v)),t.id===1&&(d*=w(He.y+.15,He.y+.8,p+(ro(x,v)>1.4?9:0))*w(1.35,1.8,so(x,v))),t.id===0&&(d*=U(.4,1,w(bs.r-1,bs.r+5,Math.hypot(x-bs.x,(v-bs.z)*1.1)))),d>0)for(let T of a){let L=Math.hypot(x-T.x,v-T.z);L<2&&(d*=U(.25,1,w(.5,2,L)))}}else p=c-3;i[u*4]=o(p-c),i[u*4+1]=o(d),i[u*4+2]=o(m),i[u*4+3]=o(g)}return{d:i,half:n,base:c,..._m(i,e,1/(2*n))}}var ym=[.8,1.9,4,.3];function _m(s,t,e){let n=Wn.fromHalfFloat,i=new Float32Array(t*t),r=new Uint8Array(t*t);for(let l=0;l<t*t;l++)i[l]=n(s[l*4]),r[l]=s[l*4+1]>0?1:0;let o=ym.map(l=>{let c=Math.ceil(l*e*t)+1,a=new Uint8Array(t*t),h=new Uint8Array(t*t);for(let u=0;u<t;u++)for(let f=0;f<t;f++)r[u*t+f]&&a.fill(1,u*t+Math.max(0,f-c),u*t+Math.min(t,f+c+1));for(let u=0;u<t;u++)for(let f=0;f<t;f++)if(a[u*t+f])for(let p=Math.max(0,u-c);p<=Math.min(t-1,u+c);p++)h[p*t+f]=1;return h});return{N:t,h:i,grow:o}}function Fh(){let e=new Float32Array(65536),n=bt(8123),i=[];for(let p=0;p<34;p++){let d=n()*it,m=Math.sqrt(n())*.72;i.push([Math.cos(d)*m,Math.sin(d)*m,d+(n()-.5)*1.6,.17+n()*.12,.55+n()*.45])}let r=[];for(let p=0;p<46;p++){let d=n()*it;r.push([Math.cos(d),Math.sin(d),.55+n()*.42,.5+n()*.5,(n()-.5)*.3,(n()-.5)*.3])}let o=i.map(p=>[Math.cos(p[2]),Math.sin(p[2])]);for(let p=0;p<128;p++)for(let d=0;d<128;d++){let m=(d+.5)/128*2-1,g=(p+.5)/128*2-1,x=(p*256+d)*2;for(let v=0;v<34;v++){let y=i[v],_=y[3],M=y[4],b=o[v][0],S=o[v][1],E=m-y[0],T=g-y[1],L=(E*b+T*S)/_,A=(-E*S+T*b)/(_*.52),P=1-L*L;P>0&&Math.abs(A)<P&&(e[x]=M*(.8+.2*Math.min(1,Math.abs(A)*5))*(.75+.25*L),e[x+1]=1)}x=(p*256+d+128)*2;for(let v=0;v<46;v++){let y=r[v],_=y[0],M=y[1],b=y[2],S=y[3],E=y[4],T=y[5],L=m-E,A=g-T,P=$((L*_+A*M)/b,0,1);Math.hypot(L-_*b*P,A-M*b*P)<.05*(1.15-P)&&(e[x]=S*(.6+.4*P),e[x+1]=1)}}let l=[],c=256,a=128,h=e,u=(p,d,m,g)=>{let x=1;if(g>0){let y=.2,_=8;for(let M=0;M<12;M++){x=(y+_)/2;let b=0;for(let S=0;S<d*m;S++)p[S*2+1]*x>.42&&b++;b/(d*m)<g?y=x:_=x}}let v=new Uint8Array(d*m*4);for(let y=0;y<d*m;y++){let _=p[y*2+1],M=_>.001?p[y*2]/_:.6;v[y*4]=v[y*4+1]=v[y*4+2]=255*$(M,0,1),v[y*4+3]=255*$(_*x,0,1)}return v},f=0;for(let p=0;p<256*128;p++)e[p*2+1]>.42&&f++;for(f/=256*128,l.push({data:u(h,c,a,0),width:c,height:a});c>1||a>1;){let p=Math.max(1,c>>1),d=Math.max(1,a>>1),m=new Float32Array(p*d*2);for(let g=0;g<d;g++)for(let x=0;x<p;x++)for(let v=0;v<2;v++){let y=0;for(let _=0;_<2;_++)for(let M=0;M<2;M++)y+=h[(Math.min(a-1,g*2+_)*c+Math.min(c-1,x*2+M))*2+v];m[(g*p+x)*2+v]=y/4}h=m,c=p,a=d,l.push({data:u(h,c,a,Math.min(1,f*1.05)),width:c,height:a})}return l}var gt=(s,t,e)=>new H(s,t,e),Es=class{constructor(t,e=0){this.lite=e,this.p=[],this.n=[],this.l=[],this.c=[],this.i=[],this.R=bt(t)}v(t,e,n,i,r,o,l,c,a,h){return this.p.push(t.x,t.y,t.z),this.n.push(e.x,e.y,e.z),this.l.push(n,i,r,o),this.c.push(l,c,a,h),this.p.length/3-1}tube(t,e,n,i,r,o=0){let l=new ds(t),c=this.lite?2:Math.max(3,t.length*2),a=gt(),h=gt(),u=gt(),f=gt(),p=gt(.13,.2,1).normalize(),d=-1;this.lite&&(i=4);for(let m=0;m<=c;m++){let g=m/c,x=l.getPoint(g);l.getTangent(g,a),h.crossVectors(a,p).normalize(),u.crossVectors(a,h);let v=this.p.length/3;for(let y=0;y<i;y++){let _=y/i*it,M=U(e,n,Math.pow(g,.8))*(1+o*Math.exp(-g*9)*(.8+.7*Math.cos(_*3+1)));f.copy(h).multiplyScalar(Math.cos(_)).addScaledVector(u,Math.sin(_)),this.v(x.clone().addScaledVector(f,M),f,-1,g*6,x.y*.004*x.y*.12,.6+.4*g,r[0],r[1],r[2],0)}if(d>=0)for(let y=0;y<i;y++){let _=(y+1)%i;this.i.push(d+y,d+_,v+y,d+_,v+_,v+y)}d=v}}blob(t,e,n,i,r,o,l,c,a,h=0){let u=this.R;if(this.lite&&(r=Math.round(r*.42),o*=1.42),a){let g=new Oe(this.lite?1.12:1,this.lite?0:1),x=g.attributes.position,v=new Map,y=[];for(let _=0;_<x.count;_++){let M=gt().fromBufferAttribute(x,_),b=M.toArray().map(S=>S.toFixed(2)).join();v.has(b)||v.set(b,this.v(gt(t.x+M.x*e*a,t.y+M.y*n*a,t.z+M.z*i*a),M,-2,0,.35,.62+.25*M.y,c[0],c[1],c[2],.5)),y.push(v.get(b))}this.i.push(...y),g.dispose()}let f=gt(),p=gt(),d=gt(),m=gt();for(let g=0;g<r;g++){let x=1-2*(g+.5)/r,v=h?U(x,Math.abs(x)*.9+.05,h):x,y=g*2.39996+u()*.5,_=Math.sqrt(1-v*v);f.set(Math.cos(y)*_,v,Math.sin(y)*_);let M=.8+u()*.28,b=gt(t.x+f.x*e*M,t.y+f.y*n*M,t.z+f.z*i*M);p.set(f.x/e,f.y/n,f.z/i).normalize();let S=p.clone().add(gt(u()-.5,u()-.5,u()-.5).multiplyScalar(1.1)).normalize();d.set(u()-.5,u()*.4,u()-.5).cross(S).normalize(),m.crossVectors(S,d);let E=o*(.75+u()*.5),T=this.p.length/3,L=$(.52+.4*f.y+.16*u(),.25,1),A=.85+u()*.3,P=.55+.45*u(),I=p.clone().multiplyScalar(.8).add(gt(0,.35,0));for(let[D,R]of[[-1,-1],[1,-1],[1,1],[-1,1]])this.v(b.clone().addScaledVector(d,D*E).addScaledVector(m,R*E),I.clone().addScaledVector(d,D*.25).addScaledVector(m,R*.25).normalize(),l*.5+(D*.5+.5)*.496+.002,R*.5+.5,P+(D+R)*.1,L,c[0]*A,c[1]*A,c[2]*A,1);this.i.push(T,T+1,T+2,T,T+2,T+3)}}geo(t){let e=this.p.length/3,n=t.i.map(o=>o+e),i=this.i.slice();for(let o of["p","n","l","c"])for(let l of t[o])this[o].push(l);this.i=i;let r=this.geo0();return r.userData.lite=new wn(n,1),r}geo0(){let t=0,e=[];for(let i=0;i<this.i.length;)this.c[this.i[i]*4+3]>.75?(t++&1&&e.push(...this.i.slice(i,i+6)),i+=6):(e.push(this.i[i],this.i[i+1],this.i[i+2]),i+=3);let n=new Ce;return n.userData.far=new wn(e,1),n.setAttribute("position",jn(this.p,3)),n.setAttribute("normal",jn(this.n,3)),n.setAttribute("aL",jn(this.l,4)),n.setAttribute("aC",jn(this.c,4)),n.setIndex(this.i),n}};function Uh(){let s=Dh(0),t=Dh(1);return s.map((e,n)=>e.geo(t[n]))}function Dh(s){let t=[.13,.085,.06],e=new Es(11,s),n=new Es(23,s),i=new Es(37,s);{let r=gt(.75,4.6,.1);e.tube([gt(0,-.4,0),gt(.1,1.4,.12),gt(.62,3.1,-.1),r],.36,.2,8,t,.9);let o=[[-1.9,6.1,.6,2.2,.62],[2.9,6.6,-.5,2.3,.62],[.6,7.3,-2,2,.58],[.9,7,2.1,2,.58],[.5,8.2,.1,2.35,.72]];for(let[l,c,a,h,u]of o)e.tube([r.clone(),gt(U(r.x,l,.45),U(r.y,c,.45)+.25,U(r.z,a,.45)),gt(l,c-.1,a)],.17,.05,5,t),e.blob(gt(l,c,a),h,u,h*.95,46,.66,1,[.062,.125,.045],.72,.55)}{let r=gt(-.2,2.6,.15);n.tube([gt(0,-.4,0),gt(.25,1,0),gt(-.05,1.9,.1),r],.34,.22,8,[.12,.075,.07],.8);for(let[o,l,c,a]of[[-1.7,4.5,.5,1.55],[1.5,4.4,.9,1.6],[.2,4.7,-1.6,1.6],[.1,6.3,.2,1.85],[-.4,4.4,1.9,1.35],[1.5,5.8,-.9,1.25]])n.tube([r.clone(),gt(U(r.x,o,.5),U(r.y,l,.4),U(r.z,c,.5)),gt(o,l-.4,c)],.15,.05,5,[.12,.075,.07]),n.blob(gt(o,l,c),a,a*.8,a,44,.6,0,[.78,.3,.34],.74)}{i.tube([gt(0,-.4,0),gt(.06,2,.03),gt(-.05,5,0),gt(0,9,0)],.22,.05,7,t,.6);for(let[r,o,l,c]of[[2.7,.95,1.3,40],[4.6,1.2,1.6,54],[6.8,1.05,1.6,48],[8.9,.72,1.4,34],[10.4,.36,1.1,16]])i.blob(gt(Math.sin(r*1.7)*.14,r,Math.cos(r*2.1)*.14),o,l,o,c,.52,0,[.17,.215,.045],.78)}return[e,n,i]}var Ts=class{constructor(){this.p=[],this.n=[],this.k=[],this.s=[],this.i=[]}v(t,e,n,i,r,o){return this.p.push(t.x,t.y,t.z),this.n.push(e.x,e.y,e.z),this.k.push(n[0],n[1],n[2],i),this.s.push(r,o),this.p.length/3-1}lathe(t,e,n,i,r,o,l,c=0){let a=-1;for(let h=0;h<t.length;h++){let[u,f,p,d]=t[h],m=t[Math.max(0,h-1)],g=t[Math.min(t.length-1,h+1)],x=-(g[0]-m[0]),v=g[1]-m[1],y=this.p.length/3;for(let _=0;_<n;_++){let M=_/n*it,b=Math.cos(M),S=Math.sin(M);this.v(gt(i+b*u+f*c,r+f,o+S*u),gt(b*v,x,S*v).normalize(),e.map(E=>E*d),p,l,.8)}if(a>=0)for(let _=0;_<n;_++){let M=(_+1)%n;this.i.push(a+_,y+_,a+M,a+M,y+_,y+M)}a=y}}geo(){let t=new Ce;return t.setAttribute("position",jn(this.p,3)),t.setAttribute("normal",jn(this.n,3)),t.setAttribute("aK",jn(this.k,4)),t.setAttribute("aS",jn(this.s,2)),t.setIndex(this.i),t}};function Nh(){let s=bt(601),t=new Ts,e=new Ts,n=new Ts;for(let r=0;r<8;r++){let o=r/8*it+s()*.4,l=Math.cos(o),c=Math.sin(o),a=.8+s()*.35,h=f=>gt(l*a*f,.62*Math.sin(f*2.15)*a,c*a*f),u=8;for(let f=0;f<u;f++){let p=f/u,d=(f+.55)/u,m=h(p),g=h((f+1)/u),x=.27*Math.sin(Math.PI*Math.pow(d,.6))*a+.02,v=[.07+.05*d,.17+.1*d,.045];for(let y of[-1,1]){let _=h(Math.min(1,d+.1)).add(gt(-c*y*x,-x*.25,l*y*x)),M=gt(-c*y*.3,1,l*y*.3).normalize(),b=Sc(t,m,M,v,d),S=Sc(t,g,M,v,d),E=Sc(t,_,M,v.map(T=>T*1.35),d);t.i.push(b,S,E)}}}let i=[[0,0,.34,.3],[.3,.12,.2,.2],[-.16,.26,.24,.17],[-.26,-.18,.14,.12]];for(let[r,o,l,c]of i){e.lathe([[c*.24,-.05,0,.7],[c*.16,l,.35,1]],[.62,.56,.46],5,r,0,o,.05);let a=h=>[[h*.15,l,1,1],[h*.95,l-h*.06,.75,1],[h,l+h*.05,.3,.9],[h*.82,l+h*.42,.22,1],[h*.45,l+h*.66,.16,1.1],[.001,l+h*.74,.14,1.15]];e.lathe(a(c),[.16,.42,.5],8,r,0,o,.08)}for(let r=0;r<3;r++){let o=r*2.1+.4,l=1+r*.22,c=Math.cos(o),a=Math.sin(o),h=f=>gt(c*.62*f*f*l,l*(f*1.25-.42*f*f*f),a*.62*f*f*l),u=-1;for(let f=0;f<=7;f++){let p=f/7,d=h(p),m=n.p.length/3;for(let g=0;g<4;g++){let x=g/4*it,v=.022*(1.3-p);n.v(gt(d.x+Math.cos(x)*v,d.y,d.z+Math.sin(x)*v),gt(Math.cos(x),.2,Math.sin(x)),[.09,.17,.08],.03,p*.5,.8)}if(u>=0)for(let g=0;g<4;g++){let x=(g+1)%4;n.i.push(u+g,m+g,u+x,u+x,m+g,m+x)}u=m}for(let f=0;f<4;f++){let p=.52+f*.155,d=h(p),m=.095-f*.011;n.lathe([[.012,.02,.1,.8],[m*.7,-m*.5,.45,1],[m*.86,-m*1.4,.8,1],[m*1.3,-m*2.1,1,1.1],[m*.5,-m*1.3,1,1.2]],[.52,.4,.86],5,d.x,d.y-.03,d.z,p*.6+.1)}for(let f=0;f<2;f++){let p=o+2+f*2,d=gt(0,1,0),m=n.v(gt(0,0,0),d,[.05,.12,.04],0,0,.6),g=n.v(gt(Math.cos(p-.3)*.3,.16,Math.sin(p-.3)*.3),d,[.08,.18,.06],0,.1,.9),x=n.v(gt(Math.cos(p+.3)*.3,.16,Math.sin(p+.3)*.3),d,[.08,.18,.06],0,.1,.9),v=n.v(gt(Math.cos(p)*.62,.1,Math.sin(p)*.62),d,[.11,.24,.08],0,.1,1);n.i.push(m,g,v,m,v,x)}}return[t.geo(),e.geo(),n.geo()]}var Sc=(s,t,e,n,i)=>s.v(t,e,n,.02,.15+i*.6,.55+.45*i);var bM=new Float32Array(20),SM=new ne,wM=new H(9e9,0,0),EM=new H,TM=new H;Nh.cache=Nh();Ze();oe();yi();var vm=s=>s,Mm=null;try{let s=await Promise.resolve().then(()=>(hc(),Mh));s.atmos&&(vm=s.atmos),s.ATMOS_GLSL&&(Mm=s)}catch{}var bm=0,Pn=1;function Sm(s,t){return s.map(e=>{let[n,i,r]=e.a,o=e.k??.1,l=t[e.bone]??0,c=!!e.sub,a={t:bm,ax:n,ay:i,az:r,k:Math.max(o,1e-4),bone:l,sub:c,col:e.color||[.5,.5,.5],mark:e.mark??0,u0:0,u1:0,bx:0,by:0,bz:0,r1:0,r2:0,l2:1,rr:0,a2:1,il2:1,sx:e.sx??1,m:null,R:null,w:1,reach:0,cx:0,cy:0,cz:0,cr:0,cs:1};if(Array.isArray(e.u)?(a.u0=e.u[0],a.u1=e.u[1]):a.u0=a.u1=e.u??.5,e.type==="ellipsoid"){if(a.t=Pn,e.b){let h=e.b[0]-n,u=e.b[1]-i,f=e.b[2]-r,p=Math.hypot(h,u,f)||1e-6;h/=p,u/=p,f/=p;let d=1-h*h,m=-h*u,g=-h*f,x=Math.hypot(d,m,g);x<.05&&(d=0,m=0,g=1,x=1),d/=x,m/=x,g/=x;let v=u*g-f*m,y=f*d-h*g,_=h*m-u*d;a.ax=(n+e.b[0])/2,a.ay=(i+e.b[1])/2,a.az=(r+e.b[2])/2,a.m=[d,m,g,h,u,f,v,y,_],a.R=[e.r1,p/2,e.r2??e.r1]}else a.m=[1,0,0,0,1,0,0,0,1],a.R=e.r||[e.r1,e.r1,e.r1];a.reach=Math.max(...a.R),a.w=e.w??.8*(a.R[0]+a.R[2])/2,a.minR=Math.min(...a.R)}else{let h=e.b||[n,i+.001,r];a.bx=h[0]-n,a.by=h[1]-i,a.bz=h[2]-r,a.r1=e.r1,a.r2=e.r2??(e.type==="cone"?.004:e.r1),a.l2=Math.max(a.bx**2+a.by**2+a.bz**2,1e-9),a.rr=a.r1-a.r2,a.a2=Math.max(a.l2-a.rr*a.rr,1e-9),a.il2=1/a.l2,a.reach=Math.sqrt(a.l2)+Math.max(a.r1,a.r2),a.w=e.w??.8*(a.r1+a.r2)/2}return a.t===Pn?(a.cx=a.ax,a.cy=a.ay,a.cz=a.az,a.cr=a.reach,a.cs=a.minR/a.reach):(a.cx=a.ax+a.bx*a.sx/2,a.cy=a.ay+a.by/2,a.cz=a.az+a.bz/2,a.cr=(Math.sqrt(a.l2)/2+Math.max(a.r1,a.r2))*Math.max(1,a.sx),a.cs=a.sx<1?.5+.5*a.sx:1/a.sx),a})}function Ec(s,t,e,n){let i=t-s.ax,r=e-s.ay,o=n-s.az;if(s.t===Pn){let g=s.m,x=s.R,v=(g[0]*i+g[1]*r+g[2]*o)/x[0],y=(g[3]*i+g[4]*r+g[5]*o)/x[1],_=(g[6]*i+g[7]*r+g[8]*o)/x[2],M=Math.sqrt(v*v+y*y+_*_);if(M<1e-4)return-s.minR;let b=v/x[0],S=y/x[1],E=_/x[2];return M*(M-1)/Math.sqrt(b*b+S*S+E*E)}let l=s.sx;l!==1&&(i/=l);let c=s.l2,a=i*s.bx+r*s.by+o*s.bz,h=a-c,u=c*(c*(i*i+r*r+o*o)-a*a);u<0&&(u=0);let f=a*a*c,p=h*h*c,d=(s.rr<0?-1:1)*s.rr*s.rr*u,m;return(h<0?-1:1)*s.a2*p>d?m=Math.sqrt(u+p)*s.il2-s.r2:(a<0?-1:1)*s.a2*f<d?m=Math.sqrt(u+f)*s.il2-s.r1:m=(Math.sqrt(u*s.a2*s.il2)+a*s.rr)*s.il2-s.r1,l<1?m*(.5+.5*l):m}function wm(s,t,e,n){if(s.t!==Pn)return Ec(s,t,e,n)*(s.sx>1?1/s.sx:1);let i=s.m,r=s.R,o=t-s.ax,l=e-s.ay,c=n-s.az,a=Math.max(0,Math.abs(i[0]*o+i[1]*l+i[2]*c)-r[0]),h=Math.max(0,Math.abs(i[3]*o+i[4]*l+i[5]*c)-r[1]),u=Math.max(0,Math.abs(i[6]*o+i[7]*l+i[8]*c)-r[2]);return Math.sqrt(a*a+h*h+u*u)}function Cn(s,t,e,n,i){let r=1e3;for(let o=0;o<s.length;o++){let l=s[o],c=l.k,a=e-l.cx,h=n-l.cy,u=i-l.cz,f=Math.max(0,(l.sub?c-r:r+c)/l.cs)+l.cr+1e-6;if(a*a+h*h+u*u>f*f)continue;let p=Ec(l,e,n,i);if(l.sub){let d=c-Math.abs(r+p);r=Math.max(r,-p),d>0&&(r+=d*d/(4*c))}else{let d=c-Math.abs(r-p);p<r&&(r=p),d>0&&(r-=d*d/(4*c))}}if(t!==null){let o=t-n,l=.04,c=l-Math.abs(r-o);r=Math.max(r,o),c>0&&(r+=c*c/(4*l))}return r}var jt=8;function Bh(s,t,e,n,i,r){let o=1e9,l=1e9,c=1e9,a=-1e9,h=-1e9,u=-1e9;if(n)[o,l,c]=n.c.map(F=>F-n.r-e),[a,h,u]=n.c.map(F=>F+n.r+e);else for(let F of s)if(!F.sub){let N=F.t===Pn?0:F.bx,O=F.t===Pn?0:F.by,W=F.t===Pn?0:F.bz,K=F.t===Pn?F.reach:Math.max(F.r1,F.r2),et=K*Math.max(1,F.sx);o=Math.min(o,F.ax-et,F.ax+N-et),a=Math.max(a,F.ax+et,F.ax+N+et),l=Math.min(l,F.ay-K,F.ay+O-K),h=Math.max(h,F.ay+K,F.ay+O+K),c=Math.min(c,F.az-K,F.az+W-K),u=Math.max(u,F.az+K,F.az+W+K)}t!==null&&(l=Math.max(l,t));let f=2*e,p=Math.max(-o,a)+f;!n||Math.abs(n.c[0])<1e-6?(o=-Math.ceil(p/e)*e,a=-o):(o-=f,a+=f),l-=f,c-=f,h+=f,u+=f;let d=Math.ceil((a-o)/e/jt)+1,m=Math.ceil((h-l)/e/jt)+1,g=Math.ceil((u-c)/e/jt)+1,x=d*jt,v=m*jt,y=g*jt,_=x,M=x*v,b=new Float32Array(x*v*y),S=new Int32Array(x*v*y).fill(-1),E=e*jt/2,T=E*1.7321,L=T*1.35+e*2.5,A=[],P=(F,N,O,W,K)=>{let et=(K-1)/2,J=Cn(F,t,o+(N+et)*e,l+(O+et)*e,c+(W+et)*e),rt=Math.abs(J)>(et*1.7321+1)*1.6*e;if(!rt&&K===4){for(let ct=0;ct<8;ct++)P(F,N+(ct&1)*2,O+(ct>>1&1)*2,W+(ct>>2)*2,2);return}for(let ct=0;ct<K;ct++)for(let yt=0;yt<K;yt++)for(let ut=0;ut<K;ut++)b[N+ut+(O+yt)*_+(W+ct)*M]=rt?J<0?-1e3:1e3:Cn(F,t,o+(N+ut)*e,l+(O+yt)*e,c+(W+ct)*e)};for(let F=0;F<g;F++)for(let N=0;N<m;N++)for(let O=0;O<d;O++){let W=o+O*jt*e+E,K=l+N*jt*e+E,et=c+F*jt*e+E,J=null,rt=1e3;if(!n||Math.hypot(W-n.c[0],K-n.c[1],et-n.c[2])<n.r+T+e){let Ft=Cn(s,null,W,K,et);rt=Ft,(Math.abs(Ft)<L||t!==null&&Ft<L&&Math.abs(K-t)<L)&&(J=s.filter(Ot=>wm(Ot,W,K,et)<T*1.2+e*2+Math.max(Ot.k,Ot.sub?0:Ot.w)))}let yt=O*jt,ut=N*jt,pt=F*jt;if(!J){let Ft=rt<0?-1e3:1e3;for(let Ot=0;Ot<jt;Ot++)for(let Zt=0;Zt<jt;Zt++)b.fill(Ft,yt+(ut+Zt)*_+(pt+Ot)*M,yt+jt+(ut+Zt)*_+(pt+Ot)*M);continue}A.push({ox:yt,oy:ut,oz:pt,live:J}),P(J,yt,ut,pt,4),P(J,yt+4,ut,pt,4),P(J,yt,ut+4,pt,4),P(J,yt+4,ut+4,pt,4),P(J,yt,ut,pt+4,4),P(J,yt+4,ut,pt+4,4),P(J,yt,ut+4,pt+4,4),P(J,yt+4,ut+4,pt+4,4)}let I=new Int32Array(8),D=new Float64Array(8),R=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],B=e*.35,C=[0,0,0],k=(F,N,O,W)=>{let K=Cn(F,t,N+B,O-B,W-B),et=Cn(F,t,N-B,O-B,W+B),J=Cn(F,t,N-B,O+B,W-B),rt=Cn(F,t,N+B,O+B,W+B);return C[0]=(K-et-J+rt)/(4*B),C[1]=(-K-et+J+rt)/(4*B),C[2]=(-K+et-J+rt)/(4*B),(K+et+J+rt)/4};for(let F of A)for(let N=0;N<jt;N++)for(let O=0;O<jt;O++)for(let W=0;W<jt;W++){let K=F.ox+W,et=F.oy+O,J=F.oz+N;if(K+1>=x||et+1>=v||J+1>=y)continue;let rt=K+et*_+J*M;if(b[rt]===1e3||b[rt]===-1e3)continue;let ct=0;for(let nt=0;nt<8;nt++)I[nt]=rt+(nt&1)+(nt>>1&1)*_+(nt>>2)*M,D[nt]=b[I[nt]],D[nt]<0&&(ct|=1<<nt);if(ct===0||ct===255)continue;let yt=o+(K+.5)*e,ut=l+(et+.5)*e,pt=c+(J+.5)*e;if(n&&Math.hypot(yt-n.c[0],ut-n.c[1],pt-n.c[2])>n.r)continue;let Ft=!1;for(let nt of i)if(Math.hypot(yt-nt.c[0],ut-nt.c[1],pt-nt.c[2])<nt.r-2.6*e){Ft=!0;break}if(Ft)continue;let Ot=0,Zt=0,ye=0,G=0;for(let nt=0;nt<12;nt++){let j=R[nt][0],st=R[nt][1];if(D[j]<0==D[st]<0)continue;let mt=D[j]/(D[j]-D[st]);Ot++,Zt+=(j&1)+mt*((st&1)-(j&1)),ye+=(j>>1&1)+mt*((st>>1&1)-(j>>1&1)),G+=(j>>2)+mt*((st>>2)-(j>>2))}Zt=o+(K+Zt/Ot)*e,ye=l+(et+ye/Ot)*e,G=c+(J+G/Ot)*e;for(let nt=0;nt<2;nt++){let j=nt?Cn(F.live,t,Zt,ye,G):k(F.live,Zt,ye,G),st=C[0]*C[0]+C[1]*C[1]+C[2]*C[2];if(st<.05)break;let mt=$(j/st,-e*.45,e*.45);Zt-=C[0]*mt,ye-=C[1]*mt,G-=C[2]*mt}k(F.live,Zt,ye,G);let tt=Math.hypot(C[0],C[1],C[2])||1;S[rt]=r.vert(Zt,ye,G,C[0]/tt,C[1]/tt,C[2]/tt,F.live,e)}let z=r.pos,V=(F,N,O,W,K)=>{if(F<0||N<0||O<0||W<0)return;if(K){let J=N;N=W,W=J}let et=(J,rt)=>(z[J*3]-z[rt*3])**2+(z[J*3+1]-z[rt*3+1])**2+(z[J*3+2]-z[rt*3+2])**2;et(F,O)<=et(N,W)?r.idx.push(F,N,O,F,O,W):r.idx.push(N,O,W,N,W,F)};for(let F of A)for(let N=0;N<jt;N++)for(let O=0;O<jt;O++)for(let W=0;W<jt;W++){let K=F.ox+W,et=F.oy+O,J=F.oz+N;if(!K||!et||!J||K+1>=x||et+1>=v||J+1>=y)continue;let rt=K+et*_+J*M,ct=b[rt]<0;b[rt]===1e3||b[rt]===-1e3||(ct!==b[rt+1]<0&&V(S[rt-_-M],S[rt-M],S[rt],S[rt-_],!ct),ct!==b[rt+_]<0&&V(S[rt-1-M],S[rt-1],S[rt],S[rt-M],!ct),ct!==b[rt+M]<0&&V(S[rt-1-_],S[rt-_],S[rt],S[rt-1],!ct))}}function kh(s){let t={};s.bones.forEach((y,_)=>{t[y.name]=_});let e=s.bones.length,n=new Float64Array(e),i=[],r=[],o=[],l=[],c=[],a=[],h=[],u=[],f=[],p="main",d={x:0,y:0,z:0,nx:0,ny:0,nz:0,r:0,g:0,b:0,mark:0,u:0,ao:1,bone:"",part:p},m=()=>{let y=[[0,0],[0,0],[0,0],[0,0],[0,0]];for(let b=0;b<e;b++){let S=n[b];if(S<=y[4][1])continue;let E=4;for(;E>0&&y[E-1][1]<S;)y[E]=y[E-1],E--;y[E]=[b,S]}let _=0,M=y[4][1];for(let b=0;b<4;b++)_+=y[b][1]-=M;_<=0&&(y[0][1]=1,_=1);for(let b=0;b<4;b++)h.push(y[b][0]),u.push(y[b][1]/_);return y[0][0]},g={pos:i,idx:f,vert(y,_,M,b,S,E,T,L){n.fill(0);let A=1e9,P=T.map(V=>{if(V.sub)return 1e9;let F=Ec(V,y,_,M);return F<A&&(A=F),F}),I=0,D=0,R=0,B=0,C=0,k=0;for(let V=0;V<T.length;V++){let F=T[V];if(F.sub)continue;let N=1-(P[V]-A)/F.w;if(N<=0)continue;let O=N*N;O>n[F.bone]&&(n[F.bone]=O);let W=F.t===Pn?0:$(((y-F.ax)*F.bx+(_-F.ay)*F.by+(M-F.az)*F.bz)*F.il2,0,1),K=F.col,et=O*O;I+=et,D+=K[0]*et,R+=K[1]*et,B+=K[2]*et,C+=F.mark*et,k+=(F.u0+(F.u1-F.u0)*W)*et}let z=0;for(let V=1;V<=2;V++){let F=(V===1?.4:1.4)*(s.ao??.12);z+=Math.max(0,F-Cn(T,null,y+b*F,_+S*F,M+E*F))/F*.8}return d.x=y,d.y=_,d.z=M,d.nx=b,d.ny=S,d.nz=E,d.r=D/I,d.g=R/I,d.b=B/I,d.mark=C/I,d.u=k/I,d.ao=$(1-z*.55,.25,1),d.part=p,d.bone=s.bones[m()].name,s.paint&&s.paint(d),i.push(y,_,M),r.push(b,S,E),o.push(d.r,d.g,d.b),l.push($(d.mark,0,1)),c.push(d.u),a.push(0,0,0,d.ao),i.length/3-1}},x={};for(let y of s.prims)(x[y.part||"main"]||=[]).push(y);for(let y in x){p=y;let _=Sm(x[y],t),M=y==="main",b=M?s.floor??null:null,S=M?s.lod||[]:[];Bh(_,b,s.parts?.[y]?.res||s.res,null,S,g),S.forEach(E=>Bh(_,b,E.res,E,[],g))}for(let y of s.sheets||[]){let _=i.length/3,M={x:0,y:0,z:0,color:null,mark:0,body:0,skin:null},b=[];for(let S=0;S<=y.nv;S++)for(let E=0;E<=y.nu;E++){let T=E/y.nu,L=S/y.nv,A=.001;y.at(T,L,M);let P=[M.x,M.y,M.z],I=M.color?M.color.slice():[0,0,0],D=M.body,R=M.mark;n.fill(0);for(let[O,W]of M.skin)n[t[O]]+=Math.max(0,W);m();let B=h[h.length-4],C=T>.5?-A:A,k=L>.5?-A:A;y.at(T+C,L,M);let z=[(M.x-P[0])/C,(M.y-P[1])/C,(M.z-P[2])/C];y.at(T,L+k,M);let V=[(M.x-P[0])/k,(M.y-P[1])/k,(M.z-P[2])/k],F=[z[1]*V[2]-z[2]*V[1],z[2]*V[0]-z[0]*V[2],z[0]*V[1]-z[1]*V[0]],N=Math.hypot(...F);F=N>1e-9?F.map(O=>O/N):[0,0,0],b.push(N>1e-9),y.paint&&(d.x=P[0],d.y=P[1],d.z=P[2],d.nx=F[0],d.ny=F[1],d.nz=F[2],d.u=D,d.part="main",d.bone=s.bones[B].name,d.mark=0,s.paint(d),I[0]=d.r,I[1]=d.g,I[2]=d.b,R=$(d.mark,0,1)),i.push(...P),r.push(...F),o.push(...I),l.push(R),c.push(D),a.push(y.kind,T,L,1)}b.forEach((S,E)=>{if(S)return;let T=E%(y.nu+1),L=E/(y.nu+1)|0,A=_+L*(y.nu+1)+$(T+(T?-1:1),0,y.nu);for(let P=0;P<3;P++)r[(_+E)*3+P]=r[A*3+P]||(P===1?1:0)});for(let S=0;S<y.nv;S++)for(let E=0;E<y.nu;E++){let T=_+S*(y.nu+1)+E,L=T+y.nu+1;f.push(T,T+1,L+1,T,L+1,L)}}for(let y of s.bits||[]){let _=y.sides||6,M=y.rings||4,b=i.length/3,S=y.b.map((D,R)=>D-y.a[R]),E=Math.hypot(...S),T=S.map(D=>D/E),L=y.bend||[0,0,0],A=Math.abs(T[1])<.9?[T[2],0,-T[0]]:[1,0,0],P=Math.hypot(...A);A=A.map(D=>D/P);let I=[T[1]*A[2]-T[2]*A[1],T[2]*A[0]-T[0]*A[2],T[0]*A[1]-T[1]*A[0]];for(let D=0;D<=M;D++){let R=D/M,B=y.r*(y.round?Math.sqrt(Math.max(0,1-R*R)):(1-R)**.75),C=R*R;for(let k=0;k<_;k++){let z=k/_*Math.PI*2,V=Math.cos(z),F=Math.sin(z),N=[0,1,2].map(K=>A[K]*V+I[K]*F*(y.flat??1)+T[K]*(y.round?R:.25)),O=Math.hypot(...N),W=.75+.25*R;for(let K=0;K<3;K++)i.push(y.a[K]+S[K]*R+L[K]*C+(A[K]*V+I[K]*F*(y.flat??1))*B),r.push(N[K]/O),o.push(y.color[K]*W);l.push(0),c.push(y.u??.5),a.push(0,0,0,1),h.push(t[y.bone],0,0,0),u.push(1,0,0,0)}}for(let D=0;D<M;D++)for(let R=0;R<_;R++){let B=b+D*_+R,C=b+D*_+(R+1)%_;f.push(B,C,B+_),D<M-1&&f.push(C,C+_,B+_)}}let v=new Gt;return v.setAttribute("position",new vt(i,3)),v.setAttribute("normal",new vt(r,3)),v.setAttribute("color",new vt(o,3)),v.setAttribute("mark",new vt(l,1)),v.setAttribute("body",new vt(c,1)),v.setAttribute("skAux",new vt(a,4)),v.setAttribute("skinIndex",new wn(h,4)),v.setAttribute("skinWeight",new vt(u,4)),v.setIndex(f),v.computeBoundingSphere(),v.computeBoundingBox(),{geometry:v,bones:s.bones}}function Oh(){let e=bt(90125),n=[],i=new Float32Array(256*256),r=new Uint8Array(256*256*4);for(let a=0;a<400;a++)n.push(e()*.8+.1,e()*.8+.1,.75+e()*.5);for(let a=0;a<256;a++)for(let h=0;h<256;h++){let u=h/256*20,f=a/256*20,p=Math.floor(u),d=Math.floor(f),m=9,g=9;for(let x=-1;x<2;x++)for(let v=-1;v<2;v++){let y=((d+x+20)%20*20+(p+v+20)%20)*3,_=Math.hypot(p+v+n[y]-u,d+x+n[y+1]-f)*n[y+2];_<m?(g=m,m=_):_<g&&(g=_)}i[a*256+h]=w(0,.42,g-m)*(.75+.25*(1-m))}let o=8,l=Array.from({length:o*o},e),c=(a,h,u)=>{let f=a*u,p=h*u,d=Math.floor(f),m=Math.floor(p),g=w(0,1,f-d),x=w(0,1,p-m),v=(y,_)=>l[(_%u+u)%u%o*o+(y%u+u)%u%o];return(v(d,m)*(1-g)+v(d+1,m)*g)*(1-x)+(v(d,m+1)*(1-g)+v(d+1,m+1)*g)*x};for(let a=0;a<256;a++)for(let h=0;h<256;h++){let u=(a*256+h)*4,f=p=>(p+256)%256;r[u]=$(128+(i[a*256+f(h+1)]-i[a*256+f(h-1)])*260,0,255),r[u+1]=$(128+(i[f(a+1)*256+h]-i[f(a-1)*256+h])*260,0,255),r[u+2]=i[a*256+h]*255,r[u+3]=(c(h/256,a/256,4)*.6+c(h/256,a/256,8)*.4)*255}return r}var PM={uSunDir:{value:new H(.3,.5,.8).normalize()},uSunCol:{value:new Nt(3,2.6,2)},uSkyHor:{value:new Nt(.5,.6,.8)},uDusk:{value:0},uNight:{value:0},uTime:{value:0}},Em=`
uniform highp float gK; uniform highp vec4 gHeart; uniform highp float gFreq;
highp float gh(highp vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
highp float gn(highp vec3 p){ highp vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }
highp float gField(highp vec3 p){ return .42 * gn(p * gFreq + 7.) + .18 * gn(p * gFreq * 2.7 + 3.) + .4 * min(1., distance(p, gHeart.xyz) * gHeart.w); }
highp float gEdge(){ return mix(.06, .96, gK); }`;var IM=Em+`
varying highp vec3 gP; varying vec4 gM; varying vec3 gR; uniform vec3 gLake;
void main(){ if (gM.z < .12 || (gK < 1. && gField(gP) > gEdge() + .004)) discard; gl_FragColor = vec4(0.); }`;function In(s){let t=kh(s),e=kh({...s,sheets:s.sheets?.map(l=>l.far?{...l,nu:l.far[0],nv:l.far[1]}:l),bits:s.bits?.filter(l=>!l.near),res:s.res*2.1,lod:[],parts:Object.fromEntries(Object.entries(s.parts||{}).map(([l,c])=>[l,{...c,res:(c.res||s.res)*1.8}]))}).geometry,n=t.geometry,i=n.attributes.position.count,r=new Gt,o=new Gt;for(let l in n.attributes){let c=n.attributes[l],a=e.attributes[l],h=new c.array.constructor(c.array.length+a.array.length);h.set(c.array),h.set(a.array,c.array.length);let u=new Pt(h,c.itemSize);r.setAttribute(l,u),o.setAttribute(l,u)}return r.setIndex(n.index),o.setIndex(Array.from(e.index.array,l=>l+i)),r.boundingSphere=o.boundingSphere=n.boundingSphere,r.boundingBox=o.boundingBox=n.boundingBox,{geometry:r,light:o}}oe();oe();var Z=s=>[s>>16&255,s>>8&255,s&255].map(t=>(t/=255,t<=.04045?t/12.92:((t+.055)/1.055)**2.4)),q=(s,t,e)=>[s[0]+(t[0]-s[0])*e,s[1]+(t[1]-s[1])*e,s[2]+(t[2]-s[2])*e],Ac=(s,t,e,n,i)=>s.map((r,o)=>.5*(2*t[o]+(e[o]-s[o])*i+(2*s[o]-5*t[o]+4*e[o]-n[o])*i*i+(3*t[o]-s[o]-3*e[o]+n[o])*i*i*i));function kt(s,t,e={}){let n=[],i=e.n||3,r=o=>s[$(o,0,s.length-1)];for(let o=0;o<s.length-1;o++)for(let l=0;l<i;l++){let c=Ac(r(o-1),r(o),r(o+1),r(o+2),l/i),a=Ac(r(o-1),r(o),r(o+1),r(o+2),(l+1)/i);n.push({type:"capsule",a:c.slice(0,3),b:a.slice(0,3),r1:Math.max(c[3],.003),r2:Math.max(a[3],.003),u:[c[4],a[4]],bone:t[o],k:e.k??.05,sx:e.sx,w:e.w&&e.w(o),part:e.part,mark:e.mark})}return n}var Y=(s,t,e,n,i,r,o,l)=>({type:"capsule",bone:s,a:t,b:e,r1:n,r2:i,k:r,u:o,...l}),ht=(s,t,e,n,i,r,o,l)=>({type:"ellipsoid",bone:s,a:t,b:e,r1:n,r2:i,k:r,u:o,...l}),Q=(s,t,e,n,i,r)=>({type:"ellipsoid",bone:s,a:t,r:e,k:n,u:i,...r}),zh=s=>s.replace(/^(F|B)L/,"$1R").replace(/^wingL/,"wingR"),Tc=s=>s&&[-s[0],s[1],s[2]],It=s=>s.flatMap(t=>[t,{...t,a:Tc(t.a),b:Tc(t.b),bend:Tc(t.bend),bone:zh(t.bone)}]),Ln=s=>s.flatMap(t=>[t,{...t,at(e,n,i){t.at(e,t.kind?n:1-n,i),i.x=-i.x,i.skin=i.skin.map(([r,o])=>[zh(r),o])}}]),Me=s=>s.map(([t,e,...n])=>({name:t,parent:e,pos:n})),be=(s,t)=>{let e=Math.cos(t),n=Math.sin(t);return(i,r,o)=>[i+s[0],s[1]+r*e-o*n,s[2]+r*n+o*e]},Kt=(s,t)=>{let e=s.length-1,n=Math.min(Math.floor(t*e),e-1),i=r=>s[$(r,0,e)];return Ac(i(n-1),i(n),i(n+1),i(n+2),t*e-n)},ae=(s,t,e,n,i,r)=>({kind:0,nu:t,nv:e,at(o,l,c){let a=Kt(s,o),h=Kt(s,Math.max(0,o-.01)),u=Kt(s,Math.min(1,o+.01)),f=[u[0]-h[0],u[1]-h[1],u[2]-h[2]],p=Math.hypot(...f);f=f.map(_=>_/p);let d=Math.hypot(f[0],f[2])||1,m=[f[2]/d,0,-f[0]/d],g=[f[1]*m[2]-f[2]*m[1],f[2]*m[0]-f[0]*m[2],f[0]*m[1]-f[1]*m[0]],x=l*Math.PI*2,v=Math.cos(x)*a[3],y=Math.sin(x)*a[3];c.x=a[0]+m[0]*v-g[0]*y,c.y=a[1]-g[1]*y,c.z=a[2]+m[2]*v-g[2]*y,c.color=i(o),c.mark=0,c.body=r(o),c.skin=n(o)}}),Le=(s,t,e,n,i)=>{let r=Array.from({length:6},(l,c)=>Kt(s,U(t,1,c/5))),o=s.length-1;return{...ae(r,e,n,l=>{let c=U(t,1,l)*o,a=Math.min(Math.floor(c),o-1),h=c-a,u=h<.5?Math.max(0,a-1):Math.min(o-1,a+1),f=.5*(1-w(0,.3,Math.min(h,1-h)));return[[i[a],1-f],[i[u],u===a?0:f]]},()=>null,l=>Kt(r,l)[4]),paint:!0}},Hh=(s,t,e,n,i)=>({kind:0,nu:t,nv:e,paint:!0,at(r,o,l){let c=Kt(s,r),a=Kt(s,Math.max(0,r-.01)),h=Kt(s,Math.min(1,r+.01)),u=Math.hypot(h[1]-a[1],h[2]-a[2]),f=(h[1]-a[1])/u,p=(h[2]-a[2])/u,d=o*Math.PI*2,m=Math.cos(d)*c[3],g=Math.sin(d)*c[4];l.x=c[0]+m,l.y=c[1]-p*g,l.z=c[2]+f*g,l.color=null,l.mark=0,l.body=i(r),l.skin=[[n,1]]}}),ge=(s,t)=>{s.r=t[0],s.g=t[1],s.b=t[2]};var Gh=(()=>{let s=Z(3107448),t=Z(5937810),e=Z(15323039),n=Z(1916752),i=Z(13208156),r=Z(9259596),o={head:[0,10.62,6.1]},l=be(o.head,.2),c=(m,g,x)=>l(m,g,x),a=[[0,5.25,2.75,1,.5],[0,6.35,3.62,.7,.58],[0,7.5,4.18,.54,.66],[0,8.6,4.52,.44,.74],[0,9.55,4.86,.37,.81],[0,10.25,5.36,.32,.87],[0,10.6,6.05,.3,.92]],h=[[0,4.4,-2.9,.98,.32],[0,3.98,-4.6,.68,.26],[0,3.42,-6.4,.46,.2],[0,2.95,-8.3,.3,.13],[0,2.78,-10.2,.185,.07],[0,3.1,-12.7,.05,0]],f=[...kt([[0,4.4,-2.9,.98,.32],[0,4.5,-1.9,1.24,.36],[0,4.5,-.7,1.43,.4],[0,4.6,.6,1.5,.44],[0,4.85,1.75,1.36,.47],[0,5.25,2.75,1,.5]],["hips","spine1","spine2","chest","chest"],{sx:.82,k:.3,n:2,w:()=>1.1}),Q("spine2",[0,3.95,.15],[.98,1.02,1.75],.5,.43),Q("hips",[0,5.1,-1.75],[.6,.72,1],.5,.36),Q("chest",[0,5.55,1.9],[.5,.62,.95],.5,.47),Y("chest",[0,4,2.35],[0,3.7,1.5],.55,.6,.6,.48),...kt(a,["neck1","neck2","neck3","neck4","neck5","neck6"],{sx:.86,k:.12,n:3}),Y("neck1",[0,4.75,3],[0,6.2,3.95],.55,.3,.45,.54),Y("neck2",[0,6.2,3.95],[0,7.7,4.5],.3,.2,.3,.62),...kt(h,["tail1","tail2","tail3","tail4","tail5"],{k:.12,n:3}).slice(0,-5),...It([Y("BLUp",[.72,4.35,-1.95],[1,2.35,-1.5],.8,.44,.5,.36,{w:.75}),ht("BLUp",[.95,4.9,-1.75],[1.08,2.2,-1.2],.42,.62,.35,.36,{w:.6}),ht("BLUp",[.72,4.3,-2.85],[.98,2.2,-1.85],.4,.48,.45,.35,{w:.6}),Y("hips",[.42,4.1,-2.4],[.3,3.9,-4.3],.52,.25,.5,.31),Y("BLLo",[1,2.35,-1.5],[1,.75,-1.85],.43,.3,.18,.35),ht("BLLo",[1.03,2.55,-1.75],[1,.95,-1.98],.32,.3,.25,.35),Q("BLLo",[1.02,2.3,-1.18],[.25,.28,.2],.25,.35),Y("BLFt",[1,.75,-1.85],[1.02,.3,-1.72],.31,.4,.15,.34),Q("BLFt",[1.03,.16,-1.6],[.47,.3,.56],.2,.34),ht("chest",[.8,5.75,1.35],[.98,3.9,2.1],.32,.55,.45,.47),Y("FLUp",[.85,4.5,1.95],[1.05,2.6,1.5],.62,.38,.45,.47,{w:.65}),ht("FLUp",[.98,4.75,2.2],[1.1,2.9,1.8],.34,.42,.35,.47,{w:.55}),ht("FLUp",[.95,4.1,1.2],[1.05,2.4,1.25],.3,.36,.35,.46,{w:.5}),Y("FLLo",[1.05,2.6,1.5],[1.03,.85,1.72],.37,.255,.18,.46),ht("FLLo",[1.09,2.75,1.65],[1.05,1.2,1.78],.28,.27,.2,.46),Y("FLFt",[1.03,.85,1.72],[1.03,.3,1.8],.27,.35,.14,.46),Q("FLFt",[1.04,.15,1.86],[.41,.28,.44],.18,.46)]),Q("head",c(0,.1,.16),[.27,.27,.36],.14,.95),Y("head",c(0,.21,.3),c(0,.05,.86),.15,.12,.14,.97),Y("head",c(0,.06,.42),c(0,-.02,.98),.19,.15,.12,1,{sx:1.22}),Q("head",c(0,-.02,1.02),[.215,.125,.16],.08,1),...It([Q("head",c(.17,.21,.33),[.09,.065,.17],.09,.95),Q("head",c(.17,-.08,.1),[.12,.19,.2],.12,.94),Q("head",c(.235,.115,.36),[.075,.085,.1],.05,.96,{sub:!0}),Q("head",c(.1,.135,.86),[.026,.024,.045],.035,1,{sub:!0})]),Y("jaw",c(0,-.14,.1),c(0,-.17,.55),.13,.115,.08,.96,{part:"jaw",sx:1.3}),Y("jaw",c(0,-.17,.55),c(0,-.155,1),.115,.09,.08,1,{part:"jaw",sx:1.45}),Q("jaw",c(0,-.15,1.04),[.18,.085,.13],.06,1,{part:"jaw"})],p=Z(3881536),d=It([...[[-.26,.42,.11],[.02,.52,.13],[.28,.4,.11]].map(([m,g,x])=>({a:[1.03+m*.9,.16,-1.6+g*.72],b:[1.03+m*1.35,.06,-1.6+g*1.28],r:x,round:1,flat:.8,bone:"BLFt",color:p,u:.34})),...[[-.24,.32,.09],[.02,.4,.11],[.25,.3,.09]].map(([m,g,x])=>({a:[1.04+m*.9,.15,1.86+g*.72],b:[1.04+m*1.35,.06,1.86+g*1.28],r:x,round:1,flat:.8,bone:"FLFt",color:p,u:.46}))]);return{name:"longneck",height:11,floor:0,res:.136,ao:.5,prims:f,bits:d,sheets:[Le(h,.63,20,10,["tail1","tail2","tail3","tail4","tail5"])],lod:[{c:c(0,0,.5),r:.86,res:.05}],parts:{jaw:{res:.05}},bones:Me([["root",null,0,0,0],["hips","root",0,4.4,-2.2],["spine1","hips",0,4.5,-1.2],["spine2","spine1",0,4.55,.1],["chest","spine2",0,4.75,1.3],...a.slice(0,6).map((m,g)=>["neck"+(g+1),g?"neck"+g:"chest",m[0],m[1],m[2]]),["head","neck6",...o.head],["jaw","head",...c(0,-.08,.08)],...h.slice(0,5).map((m,g)=>["tail"+(g+1),g?"tail"+g:"hips",m[0],m[1],m[2]]),...[1,-1].flatMap(m=>{let g=m>0?"L":"R";return[["F"+g+"Up","chest",.85*m,4.5,1.95],["F"+g+"Lo","F"+g+"Up",1.05*m,2.6,1.5],["F"+g+"Ft","F"+g+"Lo",1.03*m,.85,1.72],["B"+g+"Up","hips",.72*m,4.35,-1.95],["B"+g+"Lo","B"+g+"Up",1*m,2.35,-1.5],["B"+g+"Ft","B"+g+"Lo",1*m,.75,-1.85]]})]),eye:{pos:[.2,c(0,.125,.36)[1]-o.head[1],c(0,.125,.36)[2]-o.head[2]],r:.085,dir:[1,.05,.38],iris:Z(15245626),lid:Z(311e4),lidOpen:.78},look:{scale:1.25,bump:.8,stripes:34,width:.3,spots:1,rough:.74,glow:[.12,1.05,.95],ink:Z(1526359),sss:[1,.42,.2],fill:.34},paint(m){let g=/^[FB][LR]/.test(m.bone),x=m.ny,v=w(-.75,.55,x+(g?.15*w(1,4,m.y)-.1:0)),y=v<.5?q(e,t,v*2):q(t,s,v*2-1);if(g&&(y=q(q(t,e,.18),y,w(1.6,4.4,m.y)),y=q(n,y,w(.1,1.5,m.y))),m.part==="jaw"&&(y=q(e,t,.12),x>.55&&(y=r)),/head/.test(m.bone)){let _=w(-.7,-.95,x)*w(.92,.96,m.u);y=q(y,i,.3*w(.95,1,m.u)),y=q(y,r,_)}y=q(y,i,.28*Math.exp(-(((m.u-.56)/.07)**2))*w(.3,-.5,x)),ge(m,y),m.mark=w(-.25,.15,x)*w(.985,.9,x)*(g?w(2.6,4.2,m.y):1)*w(.95,.9,m.u)*(m.part==="jaw"?0:1)}}})(),Vh=(()=>{let s=Z(15885868),t=Z(16757070),e=Z(16774102),n=Z(3810406),i=Z(9071218),r=Z(1620413),o=Z(9319584),l=Z(8008248),c={head:[0,1.6,.72]},a=be(c.head,.12),h=[[0,1.2,.42,.15,.55],[0,1.4,.585,.092,.68],[0,1.61,.7,.07,.82]],u=[[0,1.12,-.3,.135,.32],[0,1.13,-.68,.082,.2],[0,1.18,-1.06,.05,.1],[0,1.25,-1.5,.018,0]],p=[...kt([[0,1.12,-.3,.135,.32],[0,1.11,-.1,.172,.38],[0,1.1,.08,.182,.43],[0,1.12,.25,.185,.48],[0,1.2,.42,.15,.55]],["hips","spine1","spine2","chest"],{sx:.8,k:.05,n:2,w:()=>.13}),Q("chest",[0,1.04,.3],[.115,.13,.2],.07,.5),...kt(h,["neck1","neck2"],{sx:.88,k:.04,n:3}),...kt(u,["tail1","tail2","tail3"],{k:.03,n:3}).slice(0,-4),...It([Y("BLUp",[.1,1.08,-.08],[.155,.73,.13],.13,.062,.07,.38,{w:.1}),ht("BLUp",[.12,1.2,-.06],[.165,.69,.15],.072,.125,.05,.38,{w:.09}),ht("BLUp",[.11,1.1,-.24],[.15,.72,.06],.06,.085,.06,.37,{w:.09}),Y("BLLo",[.155,.73,.13],[.151,.47,-.072],.06,.036,.03,.37),ht("BLLo",[.155,.77,.09],[.151,.46,-.1],.046,.058,.03,.37),Y("BLFt",[.15,.045,-.01],[.15,.02,.15],.027,.017,.02,.36),Y("BLFt",[.155,.045,-.01],[.2,.02,.115],.024,.015,.02,.36),Y("BLFt",[.145,.045,-.01],[.105,.02,.115],.024,.015,.02,.36),Y("chest",[.13,1.14,.4],[.175,.98,.26],.055,.034,.05,.52)]),Q("head",a(0,.035,.035),[.066,.07,.092],.03,.9),Y("head",a(0,.025,.09),a(0,-.004,.28),.046,.023,.03,.97,{sx:.92}),Y("head",a(0,.05,.1),a(0,.008,.25),.034,.02,.03,.97),Y("head",a(0,.045,.07),a(0,.118,-.05),.03,.024,.04,.92,{sx:.6}),...It([Q("head",a(.036,.066,.08),[.03,.018,.055],.03,.92),Q("head",a(.04,-.012,.03),[.028,.045,.05],.025,.9),Q("head",a(.067,.036,.088),[.02,.027,.03],.02,.92,{sub:!0}),Q("head",a(.024,.022,.262),[.008,.007,.012],.008,1,{sub:!0})]),Y("jaw",a(0,-.042,.01),a(0,-.036,.14),.032,.023,.02,.95,{part:"jaw",sx:1.2}),Y("jaw",a(0,-.036,.14),a(0,-.03,.27),.023,.014,.02,1,{part:"jaw",sx:1.15})],d=_=>{let M=Math.hypot(..._)||1;return _.map(b=>b/M)},m=[],g=[],x=(_,M,b,S,E,T,L,A,P,I,D,R=1)=>{S=d(S);let B=E[0]*S[0]+E[1]*S[1]+E[2]*S[2];E=d(E.map((k,z)=>k-S[z]*B));let C=[S[1]*E[2]-S[2]*E[1],S[2]*E[0]-S[0]*E[2],S[0]*E[1]-S[1]*E[0]];_.push({kind:.5,nu:6,nv:2,at(k,z,V){let F=L*Math.sin(Math.PI*(.08+.92*k**.8))**.7*(z-.5)*2,N=-Math.abs(z-.5)*L*.5,O=k*k;V.x=b[0]+S[0]*T*k+E[0]*F+C[0]*N+A[0]*O,V.y=b[1]+S[1]*T*k+E[1]*F+C[1]*N+A[1]*O,V.z=b[2]+S[2]*T*k+E[2]*F+C[2]*N+A[2]*O,V.color=q(P,I,w(.35,.75,k)),V.mark=R,V.body=D,V.skin=Array.isArray(M)?M:[[M,1]]}})};for(let _=0;_<9;_++){let M=_/8,b=U(-.86,-1.46,M),S=U(1.155,1.243,M),E=w(-.95,-1.2,b);x(g,[["tail2",1-E],["tail3",E]],[.03-.02*M,S,b],[U(.55,.2,M),.05,-1],[1,0,.6],U(.2,.4,M),U(.055,.075,M),[0,-.03,0],q(s,o,M),_%2?r:n,U(.14,0,M))}x(m,"tail3",[0,1.25,-1.47],[0,.1,-1],[1,0,0],.42,.045,[0,-.02,0],o,r,0);for(let _=0;_<6;_++){let M=_/5;x(g,"chest",[U(.19,.165,M),U(.99,.925,M),U(.25,.46,M)],[.35,U(-.25,-.55,M),-1],[.25,1,0],U(.13,.2,M),.024,[0,-.02,0],s,_%2?r:n,.52,.5)}for(let _=0;_<6;_++){let M=_/5,b=a(0,U(.115,.055,M),U(.05,-.075,M));x(m,"head",b,[0,U(1.1,.35,M),-1],[0,1,.6],U(.17,.13,M)+.05*Math.sin(M*3.1),.023,[0,-.02-.03*M,0],_%2?r:o,_%2?n:r,.97)}g.push(ae([[.176,1,.235,.03],[.17,.965,.33,.033],[.15,.93,.47,.02],[.14,.88,.515,.021],[.135,.845,.535,.012]],9,7,()=>[["chest",1]],_=>q(t,i,w(.1,.7,_)),()=>.52)),g.push(ae([[.153,.6,.03,.036],[.1505,.45,-.088,.034],[.15,.375,-.147,.034],[.15,.3,-.12,.027],[.15,.17,-.06,.026],[.15,.05,-.005,.034]],14,7,_=>{let M=w(.28,.52,_);return[["BLLo",1-M],["BLFt",M]]},_=>q(q(s,t,.6),i,w(0,.32,_)),()=>.36));let v=Z(1709600),y=[[.15,.15,0],[.2,.115,.35],[.105,.115,-.35]];return{name:"runner",height:1.9,floor:0,res:.043,ao:.08,prims:p,sheets:[...Ln(g),...m,Le(u,.5,12,8,["tail1","tail2","tail3"])],bits:It([...y.map(([_,M,b])=>({a:[_,.024,M-.005],b:[_+b*.04,.012,M+.05],r:.013,bone:"BLFt",color:v,sides:5,rings:3,bend:[0,-.01,0]})),{a:[.128,.07,0],b:[.112,.11,.055],r:.013,bone:"BLFt",color:v,sides:5,rings:3,bend:[0,-.03,.02]},...[-.012,.002,.014].map(_=>({a:[.135+_,.85,.53],b:[.133+_*1.6,.8,.555],r:.008,bone:"chest",color:v,sides:4,rings:2,bend:[0,0,-.012]}))]),lod:[{c:a(0,.02,.12),r:.2,res:.018},{c:[.15,.03,.04],r:.13,res:.025},{c:[-.15,.03,.04],r:.13,res:.025}],parts:{jaw:{res:.0175}},bones:Me([["root",null,0,0,0],["hips","root",0,1.11,-.12],["spine1","hips",0,1.1,.02],["spine2","spine1",0,1.11,.15],["chest","spine2",0,1.14,.3],["neck1","chest",0,1.2,.42],["neck2","neck1",0,1.4,.585],["head","neck2",...c.head],["jaw","head",...a(0,-.03,.01)],["tail1","hips",0,1.12,-.3],["tail2","tail1",0,1.13,-.68],["tail3","tail2",0,1.18,-1.06],...[1,-1].flatMap(_=>{let M=_>0?"BL":"BR";return[[M+"Up","hips",.1*_,1.08,-.08],[M+"Lo",M+"Up",.155*_,.73,.13],[M+"Ft",M+"Lo",.15*_,.37,-.15]]})]),eye:{pos:[.05,a(0,.036,.088)[1]-c.head[1],a(0,.036,.088)[2]-c.head[2]],r:.029,dir:[1,.06,.45],iris:Z(15906092),lid:Z(9058858),lidOpen:.5},look:{scale:5.5,bump:.45,stripes:26,width:.34,spots:0,rough:.7,glow:[1.3,.62,.14],ink:n,sss:[1,.4,.2],sheets:!0,fill:.62},paint(_){let M=/^B[LR]/.test(_.bone),b=w(-.45,.75,_.ny+(M?.25:0)),S=b<.5?q(e,t,b*2):q(t,s,b*2-1);if(M&&(S=q(i,S,w(.42,.62,_.y))),/head|jaw/.test(_.bone)){let E=_.z-c.head[2];S=q(S,e,.7*w(.02,-.02,_.y-(c.head[1]-.005-E*.12))),S=q(S,n,w(.17,.3,E)*.8),S=q(S,r,.85*Math.exp(-(((E-.07)/.05)**2)-((_.y-c.head[1]-.025)/.035)**2)),(_.part==="jaw"&&_.ny>.55||_.part==="main"&&_.ny<-.75&&E>.08)&&(S=l)}_.bone==="chest"&&Math.abs(_.x)>.12&&_.y<.97&&(S=q(S,i,.7)),ge(_,S),_.mark=w(0,.4,_.ny)*(M?w(.7,.9,_.y):1)*w(.88,.84,_.u)}}})(),Wh=(()=>{let s=Z(3814512),t=Z(8018586),e=Z(15981764),n=Z(15764042),i=Z(13124458),r=Z(15774554),o=Z(1972796),l=Z(9056320),c={head:[0,.5,1.62]},a=be(c.head,.1),h=[1.3,.3,.02],u=[2.55,.42,.62],f=[.2,.16,.42],p=[5.5,.12,-1.35],d=[.34,-.04,-1.62],m=[[0,.1,.55,.24,.5],[0,.26,1.02,.165,.64],[0,.48,1.55,.14,.78]],g=[[0,-.02,-.95,.09,.1],[0,0,-.6,.2,.2],[0,.02,-.2,.27,.3],[0,.06,.2,.31,.4],[0,.1,.55,.24,.5]],x=[[...u,.1,.4],[3.55,.43,.3,.068,.3],[4.6,.3,-.42,.045,.2],[...p,.014,.1]],v=[...kt(g,["hips","spine1","spine2","chest"],{sx:.95,k:.08,n:2,w:()=>.25}),Q("chest",[0,-.08,.3],[.25,.2,.45],.12,.42),...kt(m,["neck1","neck2"],{sx:.85,k:.06,n:3}),...It([ht("chest",[.04,.02,.15],[.5,.22,.42],.14,.2,.12,.42),Y("wingL1",f,h,.125,.08,.08,.42,{w:.14}),ht("wingL1",[.2,.2,.4],[1.05,.3,.1],.095,.12,.06,.42,{w:.14}),Y("BLUp",[.13,-.02,-.68],[.27,-.05,-1.15],.11,.058,.08,.2,{w:.1}),ht("BLUp",[.13,0,-.6],[.27,-.04,-1.1],.08,.1,.06,.2,{w:.1}),Y("BLLo",[.25,-.045,-1.1],[.29,-.045,-1.28],.062,.045,.03,.14)]),Q("head",a(0,.03,.1),[.135,.16,.26],.08,.85),Y("head",a(0,.03,.25),a(0,-.02,1.55),.115,.021,.09,1,{sx:.72}),ht("head",a(0,.05,.4),a(0,.3,-.3),.085,.17,.1,.88),...It([Q("head",a(.095,.1,.16),[.035,.028,.1],.04,.86),Q("head",a(.125,.045,.19),[.045,.052,.06],.03,.87,{sub:!0}),Q("head",a(.03,.055,.62),[.014,.014,.07],.02,1,{sub:!0})]),Y("jaw",a(0,-.075,.06),a(0,-.075,.4),.075,.055,.05,.92,{part:"jaw",sx:1.05}),Y("jaw",a(0,-.075,.4),a(0,-.055,1.46),.055,.02,.05,1,{part:"jaw",sx:.8}),Y("jaw",a(0,-.09,.15),a(0,-.13,.5),.05,.02,.06,.95,{part:"jaw",sx:.6})],y=A=>A<.2?[0,1,2].map(P=>U(f[P],h[P],A/.2)):A<.44?[0,1,2].map(P=>U(h[P],u[P],(A-.2)/.24)):Kt(x,(A-.44)/.56).slice(0,3),_=A=>{let P=1-(1-A)**1.25,I=U(d[0],p[0],A**1.02),D=U(d[2],p[2],A)+.95*Math.sin(Math.PI*Math.min(1,A*1.02))**.9*(1-.45*A),R=U(d[1],p[1],P);return[I,R+.05*Math.sin(Math.PI*A),Math.min(D,1)]},M=(A,P,I,D)=>w(I-D-.05*P,I+D+.1*P,A),b=A=>()=>[[A,1]],S=A=>()=>A,E=q(s,o,.5),T=Ln([ae([[.95,.26,.13,.08],[...h,.098],[1.75,.345,.24,.1],[2.2,.385,.45,.078],[...u,.085]],16,8,A=>{let P=w(.14,.36,A);return[["wingL1",1-P],["wingL2",P]]},A=>q(s,o,.3*A),S(.41)),ae([[2.35,.395,.5,.05],[2.5,.425,.64,.1],...x.slice(1).map(A=>A.slice(0,4))],22,8,A=>{let P=w(.12,.3,A);return[["wingL2",1-P],["wingL3",P]]},A=>q(s,o,.3+.6*A),A=>U(.4,.1,A)),...[[-.06,.8],[.02,.83],[.09,.78]].map(([A,P])=>ae([[2.5+A*.4,.4,.6,.035],[2.56+A,.4,.74,.026],[2.6+A*1.3,.36,P+.06,.02]],4,6,b("wingL2"),S(E),S(.4))),ae([[.26,-.05,-1.1,.05],[.3,-.045,-1.36,.05],[...d,.034]],6,7,b("BLLo"),S(E),S(.14)),...[-1,0,1].map(A=>ae([[.335,-.04,-1.6,.034],[.35+A*.02,-.035,-1.75,.024],[.36+A*.05,-.03,-1.92,.015]],4,5,b("BLFt"),S(E),S(.1))),{kind:1,nu:44,nv:10,at(A,P,I){let D=y(A),R=_(A),B=Math.sin(Math.PI*P)*.17*Math.sin(Math.PI*$(A*.9+.08,0,1));I.x=U(D[0],R[0],P)-.1*Math.sin(Math.PI*P)*(1-A)*w(0,.15,A),I.y=U(D[1],R[1],P)+B,I.z=U(D[2],R[2],P);let C=w(.8,1,P),k=w(.16,0,A);I.color=q(q(q(i,n,w(.05,.7,P)),t,k*.7),o,.55*C+.3*w(.75,1,A)),I.mark=1,I.body=U(.42,.08,A);let z=M(A,P,.2,.06),V=M(A,P,.44,.06),F=w(.2,0,A)*w(.05,.35,P),N=F*w(.5,.8,P),O=w(.75,1,P),W=1-F,K=w(.06,0,A)*(1-F);I.skin=[["chest",K*W+F*(1-N)*w(.35,.1,P)],["hips",F*(1-N)*w(.1,.35,P)],["BLUp",N*(1-O)],["BLLo",N*O],["wingL1",W*(1-K)*(1-z)],["wingL2",W*z*(1-V)],["wingL3",W*z*V]]}},{kind:1,nu:12,nv:3,at(A,P,I){let D=y(A*.44),R=[.16,.16,.72],B=(A<.5,0),C=[U(R[0],2.6,A),U(R[1],.4,A)+.02*Math.sin(Math.PI*A),U(R[2],.8,A)-.16*Math.sin(Math.PI*A)+B];I.x=U(D[0],C[0],P),I.y=U(D[1],C[1],P)+.03*Math.sin(Math.PI*P),I.z=U(D[2],C[2],P),I.color=q(i,t,.35+.4*P),I.mark=0,I.body=.42;let k=M(A*.44,0,.2,.07),z=w(.25,0,A);I.skin=[["chest",z],["wingL1",(1-z)*(1-k)],["wingL2",(1-z)*k]]}},{kind:1,nu:3,nv:5,at(A,P,I){let D=U(-.7,-1.5,P),R=U(.13,.335,P);I.x=U(0,R,A),I.y=U(-.02,-.045,P)+.03*Math.sin(A*3.14),I.z=U(U(-.75,-1.12,P),D,A),I.color=q(i,t,.5),I.mark=0,I.body=.12,I.skin=[["hips",1-A],["BLUp",A*(1-w(.4,.8,P))],["BLLo",A*w(.4,.8,P)]]}}]);T.push(Hh([[...a(0,.02,.5),.03,.02],[...a(0,.13,.2),.06,.17],[...a(0,.3,-.2),.052,.215],[...a(0,.46,-.62),.036,.16],[...a(0,.55,-1.02),.012,.012]],16,10,"head",A=>U(.86,.99,A)));let L=Z(1512223);return{name:"flyer",height:1.4,res:.068,ao:.15,prims:v,sheets:T,bits:It([...[[-.06,.8],[.02,.83],[.09,.78]].map(([A,P])=>({a:[2.6+A*1.3,.36,P+.05],b:[2.61+A*1.6,.3,P+.17],r:.026,bone:"wingL2",color:L,sides:5,rings:3,bend:[0,-.05,0]})),...[-.05,0,.05].map(A=>({a:[.36+A,-.03,-1.9],b:[.36+A*1.3,-.05,-2],r:.016,bone:"BLFt",color:L,sides:4,rings:2}))]),lod:[{c:a(0,.05,.12),r:.42,res:.042},{c:a(0,0,1.03),r:.6,res:.028}],parts:{jaw:{res:.03}},bones:Me([["root",null,0,0,0],["hips","root",0,0,-.6],["spine1","hips",0,.02,-.3],["spine2","spine1",0,.05,0],["chest","spine2",0,.08,.3],["neck1","chest",0,.1,.55],["neck2","neck1",0,.26,1.02],["head","neck2",...c.head],["jaw","head",...a(0,-.05,.06)],...[1,-1].flatMap(A=>{let P=A>0?"L":"R",I=D=>[D[0]*A,D[1],D[2]];return[["wing"+P+"1","chest",...I(f)],["wing"+P+"2","wing"+P+"1",...I(h)],["wing"+P+"3","wing"+P+"2",...I(u)],["B"+P+"Up","hips",.13*A,-.02,-.68],["B"+P+"Lo","B"+P+"Up",.27*A,-.05,-1.15],["B"+P+"Ft","B"+P+"Lo",...I(d)]]})]),eye:{pos:[.092,a(0,.045,.19)[1]-c.head[1],a(0,.045,.19)[2]-c.head[2]],r:.05,dir:[1,.04,.42],iris:Z(16106818),lid:Z(3747935),lidOpen:.7},look:{scale:1.6,bump:.6,stripes:16,width:.32,spots:.35,rough:.62,glow:[1,.28,1.1],ink:o,sss:[1,.38,.2],sheets:!0},paint(A){let P=w(-.6,.45,A.ny),I=P<.5?q(e,t,P*2):q(t,s,P*2-1);if(/^wing.3|^B[LR](Lo|Ft)/.test(A.bone)&&(I=q(I,o,.5)),/head|jaw/.test(A.bone)){let D=A.y-c.head[1],R=A.z-c.head[2],B=w(.16,.34,D+Math.max(0,-R)*.15);I=q(I,r,w(.3,.6,R)),I=q(I,i,w(1.1,1.5,R)*.7),I=q(I,q(i,n,w(.1,-.7,R)),B),(A.part==="jaw"&&A.ny>.6||A.part==="main"&&A.ny<-.75&&R>.3)&&(I=l),A.mark=B*.9,ge(A,I);return}ge(A,I),A.mark=w(0,.4,A.ny)*(/^wing|^B/.test(A.bone)?.5:1)}}})();oe();var qh=(()=>{let s=Z(8205136),t=Z(13597288),e=Z(16507832),n=Z(3808316),i=Z(9058888),r=Z(16761418),o=Z(15886670),l=Z(2071200),c=Z(16773327),a=Z(5980216),h=Z(4864582),u={head:[0,1.9,2]},f=be(u.head,.3),p=1.1,d=(R,B,C)=>f(R*p,B*p,C*p),m=[[0,1.82,-1.8,.34,.3],[0,1.88,-1.2,.6,.35],[0,1.82,-.5,.74,.4],[0,1.73,.2,.75,.45],[0,1.72,.85,.62,.5],[0,1.78,1.4,.43,.58],[0,1.86,1.9,.33,.7]],g=[[0,1.82,-1.75,.37,.3],[0,1.6,-2.45,.235,.2],[0,1.27,-3.1,.12,.1],[0,1.12,-3.62,.02,0]],x=[...kt(m,["hips","spine1","spine2","chest","neck1","neck2"],{sx:.93,k:.16,n:2,w:()=>.55}),Q("spine2",[0,1.5,-.1],[.66,.56,1],.3,.43),Q("hips",[0,2.2,-.95],[.34,.4,.62],.3,.36),Q("chest",[0,2.06,.85],[.36,.34,.5],.24,.5),Y("chest",[0,1.5,1.2],[0,1.4,.75],.36,.36,.3,.52),...kt(g,["tail1","tail2","tail3"],{k:.06,n:3,sx:.95}).slice(0,-4),...It([Y("BLUp",[.44,1.85,-1.15],[.62,1.12,-.9],.45,.26,.18,.36,{w:.4}),ht("BLUp",[.55,2.2,-1.1],[.68,1,-.76],.27,.4,.1,.36,{w:.32}),ht("BLUp",[.46,1.85,-1.6],[.62,.95,-1.12],.22,.28,.2,.35,{w:.32}),Y("hips",[.2,1.72,-1.5],[.12,1.56,-2.2],.28,.14,.22,.3),Y("BLLo",[.62,1.12,-.9],[.6,.4,-1.2],.255,.175,.1,.35),ht("BLLo",[.64,1.2,-1.02],[.61,.48,-1.28],.185,.17,.12,.35),Q("BLLo",[.65,1.08,-.72],[.14,.16,.11],.12,.35),Y("BLFt",[.6,.38,-1.22],[.61,.17,-1.14],.185,.22,.08,.34),Q("BLFt",[.62,.09,-1.06],[.27,.16,.32],.1,.34),ht("chest",[.5,2.3,.55],[.64,1.35,1.12],.21,.33,.17,.48),Y("FLUp",[.52,1.65,.95],[.69,1.02,.76],.36,.23,.17,.47,{w:.34}),ht("FLUp",[.6,1.7,.62],[.72,.92,.62],.18,.22,.18,.46,{w:.28}),ht("FLUp",[.6,1.75,1.22],[.7,1,.92],.18,.2,.18,.47,{w:.28}),Y("FLLo",[.69,1,.75],[.66,.34,.92],.22,.155,.1,.46),ht("FLLo",[.73,1.12,.84],[.68,.45,.93],.16,.16,.1,.46),Y("FLFt",[.66,.32,.94],[.66,.15,.99],.16,.195,.08,.46),Q("FLFt",[.665,.085,1.03],[.245,.15,.27],.09,.46)]),Q("head",d(0,.1,.12),[.29,.3,.4],.14,.9),Y("head",d(0,.08,.36),d(0,-.01,.78),.235,.165,.12,.95,{sx:.8}),Y("head",d(0,.2,.3),d(0,.15,.74),.13,.1,.1,.95,{sx:.8}),Y("head",d(0,.15,.74),d(0,.25,.772),.095,.066,.07,.97),Y("head",d(0,-.01,.8),d(0,-.07,.98),.15,.1,.07,1,{sx:.66}),Y("head",d(0,-.07,.98),d(0,-.2,1.04),.1,.05,.06,1,{sx:.6}),Y("head",d(0,.05,-.08),d(0,.24,-.24),.27,.17,.16,.86,{sx:1.35}),...It([Y("head",d(.155,.2,.24),d(.222,.43,.335),.13,.1,.08,.92),Q("head",d(.2,.215,.34),[.08,.06,.14],.06,.93),Q("head",d(.22,-.07,.16),[.14,.17,.25],.07,.9),Y("head",d(.27,-.1,.06),d(.42,-.27,-.04),.105,.05,.09,.88),Q("head",d(.255,.085,.36),[.07,.07,.085],.05,.93,{sub:!0}),Q("head",d(.135,.075,.76),[.03,.045,.06],.035,1,{sub:!0})]),Y("jaw",d(0,-.235,.1),d(0,-.225,.55),.135,.11,.07,.93,{part:"jaw",sx:1.25}),Y("jaw",d(0,-.225,.55),d(0,-.2,.92),.11,.045,.07,1,{part:"jaw",sx:.95})],v=2.25,y=15,_=R=>U(-v,v,R),M=(R,B,C)=>{let k=Math.cos(R),z=Math.sin(R),V=.98*(1-.1*w(1.5,v,Math.abs(R))),F=z*B*V,N=k*B*U(.66,1.02,w(-.5,.4,k))+.02,O=-.62*F*F-.12*B*B+.09*w(.62,1,B)+C;return d(F,.1+N*.74+O*.67,-.04-N*.67+O*.74)},b=[.16,.34,.46,.58,.69,.79,.9,1,.97,.78,.16],S=7,E={kind:0,nu:45,nv:10,at(R,B,C){let k=_(R),z=Math.min(B*10,9.9999),V=Math.floor(z),F=z<=S,N=U(b[V],b[V+1],z-V),O=Math.abs(k),W=Math.abs(Math.sin(R*y*Math.PI)),K=N*(1+.035*W*w(.8,1,N)),et=(F?1:-1)*(.03+.06*(1-N)+.022*Math.exp(-(((N-.86)/.08)**2)))*w(1,.9,N),J=Math.exp(-(((N-.45)/.14)**2)-((O-.78)/.42)**2),rt=M(k,K,et-(F?.05*J:-.02*J));C.x=rt[0],C.y=rt[1],C.z=rt[2];let ct=q(q(t,s,.35),r,w(.3,.62,N));ct=q(ct,o,w(.6,.84,N)),ct=q(ct,l,w(.84,.9,N)),ct=q(ct,l,.9*w(.12,.4,J)),F||(ct=q(q(s,o,.4*w(.4,.9,N)),l,w(.86,.93,N))),ct=q(ct,s,w(1.75,2.2,O)*w(.9,.7,N)),C.color=ct,C.mark=w(.69,.78,N)*w(1,.97,N)*(F?1:.7)+(F?w(.4,.75,J):0),C.body=U((15.5+15*R)/30,(k<0?18:28)/30,w(.68,.6,N)),C.skin=[["head",1]]}},T=Array.from({length:y},(R,B)=>{let C=_((B+0+.5)/y),k=U(1.15,.8,Math.abs(C)/v);return{a:M(C,.97,0),b:M(C,1+.13*k,.015),r:.075*k,round:1,flat:.5,sides:5,rings:2,bone:"head",color:c,u:.95}}),L=(R,B,C,k)=>ae(R,B,C,()=>[["head",1]],z=>q(q(q(q(t,s,.5),a,w(0,.2,z)),c,w(.2,.45,z)),a,w(.62,1,z)*.85),()=>k),A=(R,B,C,k)=>[...d(R,B,C),k],P=[E,...Ln([L([A(.18,.28,.28,.085),A(.235,.47,.36,.096),A(.29,.65,.52,.078),A(.315,.78,.75,.05),A(.295,.87,1,.004)],8,6,.97)]),L([A(0,.15,.74,.06),A(0,.28,.785,.064),A(0,.39,.85,.036),A(0,.45,.92,.004)],4,5,.98),Le(g,.55,6,6,["tail1","tail2","tail3"])],I=Z(4930112),D=[...T,...It([...[[-.17,.21,.07],[-.06,.29,.08],[.07,.29,.08],[.18,.2,.07]].map(([R,B,C])=>({a:[.62+R*.85,.085,-1.06+B*.7],b:[.62+R*1.3,.04,-1.06+B*1.27],r:C,round:1,flat:.8,sides:4,rings:2,bone:"BLFt",color:I,u:.34})),...[[-.14,.17,.065],[0,.23,.075],[.14,.17,.065]].map(([R,B,C])=>({a:[.665+R*.85,.08,1.03+B*.7],b:[.665+R*1.35,.04,1.03+B*1.3],r:C,round:1,flat:.8,sides:4,rings:2,bone:"FLFt",color:I,u:.46})),{a:d(.39,-.24,-.02),b:d(.52,-.38,-.1),r:.062,bone:"head",color:c,sides:5,rings:2,u:.9}])];return{name:"horn",height:2.9,floor:0,res:.107,ao:.24,prims:x,bits:D,sheets:P,lod:[{c:d(0,0,.56),r:.74,res:.046}],parts:{jaw:{res:.055}},bones:Me([["root",null,0,0,0],["hips","root",0,2.05,-1.15],["spine1","hips",0,2.15,-.55],["spine2","spine1",0,2.15,.15],["chest","spine2",0,2,.8],["neck1","chest",0,1.9,1.35],["neck2","neck1",0,1.9,1.7],["head","neck2",...u.head],["jaw","head",...d(0,-.2,.1)],["tail1","hips",0,1.9,-1.75],["tail2","tail1",0,1.6,-2.45],["tail3","tail2",0,1.27,-3.1],...[1,-1].flatMap(R=>{let B=R>0?"L":"R";return[["F"+B+"Up","chest",.55*R,1.7,.95],["F"+B+"Lo","F"+B+"Up",.68*R,1,.75],["F"+B+"Ft","F"+B+"Lo",.66*R,.3,.94],["B"+B+"Up","hips",.5*R,1.95,-1.2],["B"+B+"Lo","B"+B+"Up",.62*R,1.12,-.9],["B"+B+"Ft","B"+B+"Lo",.6*R,.36,-1.22]]})]),eye:{pos:[.205*p,d(0,.09,.36)[1]-u.head[1],d(0,.09,.36)[2]-u.head[2]],r:.076,dir:[1,.05,.42],iris:Z(15906106),lid:Z(9060176),lidOpen:.5},look:{scale:2.1,bump:.8,stripes:30,width:.29,spots:.4,rough:.74,glow:[.85,1.1,.16],ink:n,sss:[1,.4,.22],fill:.36},paint(R){if(R.part==="main"&&!/head/.test(R.bone)){let F=R.z;R.u=F<-3.1?U(0,.1,w(-3.62,-3.1,F)):F<-2.45?U(.1,.2,(F+3.1)/.65):F<-1.75?U(.2,.3,(F+2.45)/.7):.3+(F+1.75+.22*(R.y-1.8)*w(-1.75,-1,F))*.108}let B=/^[FB][LR]/.test(R.bone),C=R.ny,k=/head|jaw/.test(R.bone),z=w(-.7,.6,C+(B?.2*w(.6,1.8,R.y)-.05:0)),V=z<.5?q(e,t,z*2):q(t,s,z*2-1);if(B&&(V=q(q(t,e,.15),V,w(.7,1.7,R.y)),V=q(n,V,w(0,.62,R.y))),R.mark=w(-.2,.2,C)*(B?w(1,1.7,R.y):1)*w(.66,.61,R.u),k){let F=R.y-u.head[1],N=R.z-u.head[2],O=(-F*.2955+N*.9553)/p,W=(F*.9553+N*.2955)/p;V=q(V,e,.55*w(.02,-.16,W)*w(.75,.5,O)),V=q(V,h,w(.72,.82,O-W*.2)),V=q(V,o,.7*Math.exp(-(((O-.36)/.15)**2)-((W-.1)/.12)**2)),R.part==="jaw"?V=q(q(q(e,t,.25),h,w(.66,.78,O)),i,w(.6,.85,C)):V=q(V,i,w(-.6,-.85,C)*w(.15,.25,O)*w(.95,.85,O)),R.mark=R.part==="jaw"?0:w(.15,.55,C)*w(.7,.6,O)*w(-.2,-.05,O)*.8,R.u=$(.83+(O+.25)*.17,.8,1)}ge(R,V)}}})();oe();var Xh=(()=>{let s=Z(3107404),t=Z(10465356),e=Z(16246452),n=Z(2375727),i=Z(14717018),r=Z(11569746),o=Z(9192262),l=Z(4865848),c=Z(15912846),a=Z(5978692),h=Z(14832442),u=Z(16751164),f=Z(16769178),p={head:[0,1.4,2.85]},d=be(p.head,.22),m=[[0,1.66,1.9,.4,.72],[0,1.52,2.4,.27,.83],[0,1.43,2.88,.185,.92]],g=[[0,2.32,-1.6,.5,.36],[0,2.4,-.9,.72,.44],[0,2.37,-.2,.8,.51],[0,2.18,.55,.75,.58],[0,1.9,1.3,.58,.65],[0,1.66,1.9,.4,.72]],x=[[0,2.32,-1.6,.5,.36],[0,2.02,-2.5,.33,.26],[0,1.79,-3.4,.215,.17],[0,1.74,-4.2,.135,.09],[0,1.86,-4.95,.05,.02]],v=[...kt(g,["hips","hips","spine1","spine2","chest"],{sx:.84,k:.18,n:2,w:()=>.55}),Q("spine1",[0,2,.2],[.62,.56,1.05],.3,.54),Q("chest",[0,1.62,1.4],[.36,.4,.55],.25,.66),...kt(m,["neck1","neck2"],{sx:.9,k:.08,n:3}),Y("neck1",[0,1.45,1.85],[0,1.3,2.7],.22,.11,.16,.8),...kt(x,["tail1","tail2","tail3","tail4"],{k:.08,n:3}).slice(0,-4),...It([Y("BLUp",[.46,2.38,-.92],[.6,1.4,-.65],.5,.25,.28,.45,{w:.42}),ht("BLUp",[.56,2.9,-.85],[.72,1.25,-.48],.27,.44,.13,.45,{w:.36}),ht("BLUp",[.42,2.4,-1.45],[.6,1.25,-.8],.22,.3,.25,.44,{w:.36}),Y("hips",[.24,2.2,-1.25],[.16,2,-2.3],.3,.14,.28,.38),Y("BLLo",[.6,1.4,-.65],[.58,.42,-.98],.235,.155,.1,.44),ht("BLLo",[.62,1.52,-.82],[.59,.55,-1.08],.17,.17,.14,.44),Q("BLLo",[.62,1.4,-.46],[.13,.16,.11],.14,.44),Y("BLFt",[.58,.4,-1],[.58,.16,-.88],.16,.19,.08,.43),Q("BLFt",[.59,.1,-.78],[.235,.16,.3],.1,.43),...[[-.14,.2],[.01,.26],[.15,.18]].map(([I,D])=>Q("BLFt",[.59+I,.075,-.78+D],[.085,.085,.11],.045,.43)),ht("chest",[.42,2.35,1],[.6,1.35,1.52],.18,.34,.13,.65),Y("FLUp",[.46,1.68,1.38],[.62,.95,1.15],.32,.18,.2,.65,{w:.3}),ht("FLUp",[.52,1.85,1.52],[.66,.95,1.3],.17,.2,.16,.65,{w:.26}),ht("FLUp",[.5,1.6,1.12],[.65,.85,1],.15,.18,.16,.64,{w:.24}),Y("FLLo",[.62,.95,1.15],[.6,.28,1.33],.175,.125,.08,.64),ht("FLLo",[.65,1.02,1.2],[.61,.4,1.34],.13,.135,.1,.64),Y("FLFt",[.6,.28,1.34],[.6,.14,1.39],.13,.16,.07,.64),Q("FLFt",[.605,.09,1.45],[.2,.14,.24],.09,.64),...[[-.12,.16],[.01,.21],[.13,.14]].map(([I,D])=>Q("FLFt",[.605+I,.07,1.45+D],[.07,.075,.09],.04,.64))]),Q("head",d(0,.045,.12),[.18,.185,.26],.09,.94),Y("head",d(0,.06,.2),d(0,0,.6),.145,.092,.07,.97),Y("head",d(0,.13,.22),d(0,.065,.56),.06,.042,.06,.98),Y("head",d(0,.03,.6),d(0,-.045,.755),.075,.034,.05,1,{sx:1.05}),...It([Q("head",d(.118,.15,.22),[.062,.042,.125],.045,.95),Q("head",d(.115,-.045,.15),[.075,.11,.18],.07,.94),Q("head",d(.17,.075,.265),[.05,.058,.07],.03,.95,{sub:!0}),Q("head",d(.064,.06,.6),[.016,.015,.026],.02,1,{sub:!0})]),Y("jaw",d(0,-.115,.08),d(0,-.115,.4),.075,.066,.05,.95,{part:"jaw",sx:1.3}),Y("jaw",d(0,-.115,.4),d(0,-.1,.67),.064,.045,.04,1,{part:"jaw",sx:1.2})],y=[...m.slice(1).reverse(),...g.slice().reverse(),...x.slice(1)],_=I=>{let D=0;for(;D<y.length-2&&y[D+1][2]>I;)D++;let R=y[D],B=y[D+1],C=(I-R[2])/(B[2]-R[2]),k=Kt(y,(D+C)/(y.length-1));return{y:k[1],r:k[3],u:k[4],ty:(B[1]-R[1])/(B[2]-R[2])}},M=Array.from({length:129},(I,D)=>_(U(-5,2.88,D/128)).u),b=I=>{let D=$((I+5)/7.88,0,1)*127.99,R=D|0;return U(M[R],M[R+1],D-R)},S=[["neck2",2.4],["neck1",1.9],["chest",1.3],["spine2",.55],["spine1",-.2],["hips",-1.6],["tail1",-2.5],["tail2",-3.4],["tail3",-4.2],["tail4",-9]],E=I=>{let D=S.findIndex(k=>I>=k[1]),R=D?S[D-1][1]-I:9,B=I-S[D][1],C=.22;return R<C?[[S[D][0],.5+.5*w(0,C,R)],[S[D-1][0],.5-.5*w(0,C,R)]]:B<C?[[S[D][0],.5+.5*w(0,C,B)],[S[D+1][0],.5-.5*w(0,C,B)]]:[[S[D][0],1]]},T=[[.6],[.84],[1],[.93],[.66],[.33],[0]],L=(I,D,R,B)=>{let C=_(I),k=R>.55,z=U(.06,.15,w(.2,1,R)),V=E(I),F=yt=>{let ut=Math.hypot(...yt);return yt.map(pt=>pt/ut)},N=F([-D*.06,C.ty,1]),O=F([D*U(.2,.3,R),1,-.16-C.ty*.6]),W=O[0]*N[0]+O[1]*N[1]+O[2]*N[2],K=F(O.map((yt,ut)=>yt-N[ut]*W)),et=[N[1]*K[2]-N[2]*K[1],N[2]*K[0]-N[0]*K[2],N[0]*K[1]-N[1]*K[0]],J=.1+.07*R,rt=[D*z,C.y+C.r-J-z*z*.8,I],ct=R+J;return{kind:0,nu:k?7:5,nv:k?8:4,at(yt,ut,pt){let Ft=yt**.92,Ot=ut*Math.PI*2,Zt=Math.cos(Ot),ye=Math.sin(Ot),G=B*Kt(T,Ft)[0],tt=(.03+.05*R)*(1-Ft)**.6*(.35+.65*Math.abs(ye))+.002,nt=-.2*ct*Ft*Ft;for(let mt=0;mt<3;mt++){let Et=rt[mt]+K[mt]*ct*Ft+N[mt]*(G*Zt+nt)+et[mt]*tt*ye;mt===0?pt.x=Et:mt===1?pt.y=Et:pt.z=Et}let j=Math.max(Math.abs(Zt)**3,w(.78,1,Ft)),st=w(.08,.5,Ft);pt.color=q(q(a,q(h,u,w(.3,.95,Ft)),st),f,j*.75*w(.1,.4,Ft)),pt.mark=w(.12,.35,Ft)*(1-.9*w(.86,1,Ft)),pt.body=C.u+.105*(Ft-.38*Math.abs(Zt))*Math.min(1,R*1.1),pt.skin=V}}},A=[];for(let I=2.62,D=0;I>-4.05;D++){let R=I>-.5?U(.2,1.24,w(2.9,-.5,I)):U(1.24,.24,w(-.5,-4,I)**.85);A.push(L(I,D%2?-1:1,R,.05+.41*R)),I-=.18+.34*R}let P=(I,D,R,B,C)=>B.map(([k,z,V])=>({a:[D+k,.075,R+z],b:[D+k*1.25,.03,R+z+V*1.9],r:V,round:1,flat:.8,bone:I,color:l,u:C,sides:5,rings:2}));return{name:"plate",height:4.3,floor:0,res:.12,ao:.24,prims:v,sheets:[...A,Le(x,.62,7,7,["tail1","tail2","tail3","tail4"])],bits:It([...P("BLFt",.59,-.78,[[-.14,.25,.065],[.01,.31,.075],[.15,.23,.062]],.43),...P("FLFt",.605,1.45,[[-.12,.2,.052],[.01,.26,.06],[.13,.18,.05]],.64),{a:[.05,1.78,-4.28],b:[.52,2.18,-4.68],r:.1,bone:"tail4",color:c,sides:6,rings:4,bend:[.02,.12,-.1],u:.08},{a:[.03,1.82,-4.62],b:[.42,2.12,-5.16],r:.085,bone:"tail4",color:c,sides:6,rings:4,bend:[.02,.12,-.08],u:.05}]),lod:[{c:d(0,0,.36),r:.5,res:.043},...[1,-1].flatMap(I=>[{c:[.59*I,.08,-.75],r:.38,res:.065},{c:[.605*I,.08,1.48],r:.32,res:.058}])],parts:{jaw:{res:.043}},bones:Me([["root",null,0,0,0],["hips","root",0,2.6,-.9],["spine1","hips",0,2.7,-.2],["spine2","spine1",0,2.45,.55],["chest","spine2",0,1.95,1.3],["neck1","chest",0,1.65,1.9],["neck2","neck1",0,1.5,2.4],["head","neck2",...p.head],["jaw","head",...d(0,-.09,.08)],["tail1","hips",0,2.4,-1.6],["tail2","tail1",0,2.05,-2.5],["tail3","tail2",0,1.8,-3.4],["tail4","tail3",0,1.75,-4.2],...[1,-1].flatMap(I=>{let D=I>0?"L":"R";return[["F"+D+"Up","chest",.5*I,1.65,1.4],["F"+D+"Lo","F"+D+"Up",.62*I,.95,1.15],["F"+D+"Ft","F"+D+"Lo",.6*I,.26,1.35],["B"+D+"Up","hips",.5*I,2.5,-.95],["B"+D+"Lo","B"+D+"Up",.6*I,1.4,-.65],["B"+D+"Ft","B"+D+"Lo",.58*I,.4,-1]]})]),eye:{pos:[.136,d(0,.08,.265)[1]-p.head[1],d(0,.08,.265)[2]-p.head[2]],r:.062,dir:[1,.06,.4],iris:Z(15769648),lid:Z(6257212),lidOpen:.7},look:{scale:2.1,bump:.75,stripes:27,width:.3,spots:.35,rough:.74,glow:[1,.52,.05],ink:Z(4858928),sss:[1,.42,.18],fill:.36},paint(I){let D=/^[FB][LR]/.test(I.bone),R=/head|jaw/.test(I.bone),B=w(-.7,.6,I.ny+(D?.1:0)),C=B<.5?q(e,t,B*2):q(t,s,B*2-1);if(D&&(C=q(q(t,e,.15),C,w(.7,1.7,I.y)),C=q(n,C,w(.05,.65,I.y))),C=q(C,i,.4*Math.exp(-(((I.u-.73)/.07)**2))*w(.35,-.4,I.ny)),R){let k=I.z-p.head[2],z=I.y-p.head[1]+k*.22;C=q(C,i,.55*Math.exp(-(((k-.16)/.13)**2)-((z+.02)/.08)**2)),C=q(C,q(r,n,.75*w(.62,.78,k)),w(.53,.6,k+z*.4)),(I.part==="jaw"&&I.ny>.55||I.part==="main"&&I.ny<-.75&&k>.12)&&(C=o)}I.u<.1&&!D&&(C=q(C,n,.6*w(.1,.02,I.u))),!R&&I.part==="main"&&(I.u=U(I.u,b(I.z),w(.02,.12,I.u))),ge(I,C),I.mark=w(-.15,.25,I.ny)*(D?w(1.2,2,I.y):1)*(R?0:.85)}}})();oe();var Yh=(()=>{let s=Z(8134458),t=Z(14243642),e=Z(16769712),n=Z(2888240),i=Z(16163132),r=Z(7027272),o=Z(16774364),l=Z(2759208),c=Z(11551826),a=Z(4854310),h=Z(15761286),u={head:[0,4.54,2.94]},f=1.24,p=.1,d=be(u.head,p),m=(N,O,W)=>d(N*f,O*f,W*f),g=Math.cos(p),x=Math.sin(p),v=[[0,3.42,-1.4,.68,.31],[0,3.45,-.6,.86,.37],[0,3.45,.15,.92,.42],[0,3.46,.85,.95,.47],[0,3.62,1.5,.85,.52],[0,3.92,2.1,.66,.58]],y=[[0,3.92,2.1,.66,.58],[0,4.34,2.52,.54,.655],[0,4.62,2.95,.44,.73]],_=[[0,3.42,-1.4,.68,.31],[0,3.4,-2.7,.45,.22],[0,3.46,-3.9,.28,.14],[0,3.6,-5,.15,.06],[0,3.76,-5.95,.03,0]],M=["tail1","tail2","tail3","tail4"],b=[1,0,0],S={color:b},E=N=>N.map(O=>({...O,k:O.k*f,r:O.r?.map(W=>W*f),r1:O.r1*f,r2:O.r2*f})),T=[...kt(v,["hips","hips","spine1","spine2","chest"],{sx:.76,k:.25,n:2,w:()=>.7}),Q("spine2",[0,3.02,.75],[.56,.62,1.15],.35,.45),Q("hips",[0,4.02,-.55],[.4,.4,.95],.3,.36),Q("chest",[0,3.28,1.75],[.46,.55,.6],.3,.53),...kt(y,["neck1","neck2"],{sx:.84,k:.12,n:3}),Y("neck1",[0,3.42,2],[0,4.2,2.75],.5,.3,.25,.65),...kt(_,M,{sx:.88,k:.12,n:3}).slice(0,-4),...It([ht("neck1",[.2,3.9,1.8],[.22,4.78,2.95],.25,.34,.2,.655),ht("chest",[.36,4.15,1.3],[.5,3.1,1.95],.2,.36,.2,.52),Y("hips",[.4,3.2,-.95],[.16,3.3,-2.9],.44,.2,.3,.28),Y("chest",[.36,3.46,1.82],[.57,3.06,1.74],.2,.125,.14,.52,{w:.3}),Y("BLUp",[.55,3.2,-.4],[.74,2.08,.24],.6,.33,.3,.39,{w:.45}),ht("BLUp",[.56,4.05,-.35],[.82,1.8,.42],.36,.66,.25,.39,{w:.45}),ht("BLUp",[.55,3.35,-1.15],[.72,1.85,-.05],.3,.44,.25,.37,{w:.4}),Q("BLLo",[.77,2.08,.4],[.2,.25,.19],.16,.38),Y("BLLo",[.74,2.08,.24],[.72,.98,-.58],.3,.16,.12,.36),ht("BLLo",[.76,2.25,.02],[.72,1.05,-.62],.23,.32,.14,.36),Y("BLFt",[.72,.98,-.6],[.72,.32,-.22],.165,.19,.1,.35),Q("BLFt",[.72,.97,-.67],[.15,.19,.15],.1,.35),Y("BLFt",[.72,.24,-.18],[.73,.13,.42],.2,.125,.09,.35),Y("BLFt",[.8,.22,-.18],[1.06,.11,.22],.17,.11,.08,.35),Y("BLFt",[.64,.22,-.18],[.42,.11,.24],.17,.11,.08,.35)]),...E([Q("head",m(0,.15,.1),[.35,.37,.44],.14,.8),Y("head",m(0,.2,.35),m(0,.165,1.2),.29,.21,.14,.97),Q("head",m(0,.1,1.34),[.215,.225,.23],.1,1),Y("head",m(0,.43,.5),m(0,.335,1.22),.085,.06,.1,.97),Q("head",m(0,.475,.78),[.065,.05,.11],.08,.97),Q("head",m(0,.425,1.04),[.055,.045,.1],.08,.97),...It([Q("head",m(.23,-.06,.12),[.2,.37,.33],.13,.78),Y("head",m(.21,.03,.42),m(.155,.05,1.25),.155,.13,.1,.97),ht("head",m(.2,.36,.02),m(.225,.4,.72),.1,.09,.08,.93),ht("head",m(.23,.4,.5),m(.235,.56,.26),.07,.09,.09,.93),Q("head",m(.385,.235,.43),[.1,.095,.125],.06,.93,{sub:!0}),Q("head",m(.41,.16,.86),[.14,.1,.19],.1,.97,{sub:!0}),Q("head",m(.165,.215,1.44),[.05,.042,.075],.04,1,{sub:!0})]),Q("head",m(0,-.14,.9),[.13,.13,.55],.06,.97,{sub:!0}),...It([Y("jaw",m(.18,-.185,.22),m(.12,-.165,1.16),.125,.095,.08,.95,{part:"jaw"}),Q("jaw",m(.18,-.25,.45),[.11,.18,.34],.1,.95,{part:"jaw"})]),Y("jaw",m(0,-.31,.35),m(0,-.255,1.15),.16,.125,.1,.96,{part:"jaw",sx:1.2}),Q("jaw",m(0,-.21,1.27),[.155,.15,.18],.07,1,{part:"jaw"}),Y("jaw",m(0,-.16,.35),m(0,-.11,.75),.1,.085,.03,.96,{part:"jaw",sx:1.2,...S}),Y("jaw",m(0,-.11,.75),m(0,-.115,1.06),.085,.06,.03,.96,{part:"jaw",sx:1.3,...S})])],L=[],A=[[.305,-.05,.56],[.29,-.05,.84],[.245,-.045,1.14],[.18,-.05,1.38],[.06,-.055,1.485]],P=[[.18,-.1,.58],[.165,-.1,.84],[.135,-.1,1.1],[.09,-.105,1.29],[.03,-.105,1.36]],I=[.08,.14,.2,.15,.22,.14,.17,.1,.1],D=[];for(let N=0;N<9;N++){let O=Kt(A,N/8),W=I[N];D.push({a:m(O[0],O[1],O[2]),b:m(O[0]*.985,O[1]-W-.04,O[2]-.005),bend:[0,0,-.045],r:.046+W*.12,flat:.75,bone:"head",color:o,sides:5,rings:2,u:1})}for(let N=0;N<7;N++){let O=Kt(P,N/6),W=[.07,.12,.08,.13,.09,.13,.08][N];D.push({a:m(O[0],O[1],O[2]),b:m(O[0]*1.02,O[1]+W+.03,O[2]),bend:[0,0,-.025],r:.05,flat:.75,bone:"jaw",color:o,sides:5,rings:2,u:1})}for(let[N,O,W,K]of[[.73,.47,0,.085],[1.09,.27,.55,.075],[.39,.29,-.5,.075]])D.push({a:[N,.13,O],b:[N+W*.24,.03,O+.24],bend:[0,-.02,0],r:K,bone:"BLFt",color:l,sides:5,rings:3,u:.35});D.push({a:[.54,.5,-.36],b:[.46,.33,-.2],r:.06,bone:"BLFt",color:l,sides:4,rings:2,u:.35});for(let[N,O,W]of[[.6,2.52,2.42],[.45,2.5,2.4]])D.push({a:[N,O,W],b:[N-.01,O-.14,W+.04],bend:[0,0,-.04],r:.034,bone:"chest",color:l,sides:4,rings:2,u:.53});L.push(...It(D));let R=[..._.slice(1,4).reverse(),...v,...y.slice(1,2)],B=N=>N>2.1?"neck1":N>1.5?"chest":N>.8?"spine2":N>.15?"spine1":N>-1.4?"hips":N>-2.7?"tail1":N>-3.9?"tail2":"tail3";for(let N=0;N<19;N++){let O=Kt(R,.04+.93*N/18),W=.6+.4*Math.sin(Math.PI*N/18),K=O[1]+O[3]*(O[2]>-1.3&&O[2]<.3?1.05:1);L.push({a:[0,K-.05,O[2]],b:[0,K+.19*W,O[2]-.12],r:.15*W,flat:1,bone:B(O[2]),color:n,sides:4,rings:2,u:O[4]})}let C=()=>[["chest",1]],k=N=>q(t,r,w(.25,.95,N)),z=()=>.53,V=(N,O)=>({kind:0,nu:5,nv:3,at(W,K,et){O&&(K=1-K);let J=U(.12,.72-.3*Math.sin(Math.PI*K),W),rt=m(U(.27,.2,K)-.03*W-N,U(-.06,-.2,K),J);[et.x,et.y,et.z]=rt,et.color=O?c:q(t,c,.55),et.mark=0,et.body=.95,et.skin=[["head",1-K],["jaw",K]]}}),F=[ae([[.52,3.16,1.76,.08],[.585,2.97,1.745,.125],[.615,2.83,1.81,.1],[.59,2.74,2.02,.088],[.54,2.67,2.24,.065]],8,7,C,k,z),ae([[.54,2.69,2.18,.055],[.59,2.63,2.34,.045],[.6,2.5,2.43,.028]],4,5,C,()=>r,z),ae([[.53,2.69,2.18,.05],[.47,2.62,2.32,.042],[.45,2.48,2.41,.026]],4,5,C,()=>r,z),V(0,!1),V(.012,!0)];return{name:"rex",height:5.2,floor:0,res:.13,ao:.28,prims:T,bits:L,sheets:[...Ln(F),Le(_,.62,9,8,M)],lod:[{c:m(0,.1,.72),r:1.22,res:.064},{c:[.74,.1,.08],r:.5,res:.084},{c:[-.74,.1,.08],r:.5,res:.084}],parts:{jaw:{res:.06}},bones:Me([["root",null,0,0,0],["hips","root",0,3.4,-.5],["spine1","hips",0,3.45,.15],["spine2","spine1",0,3.5,.8],["chest","spine2",0,3.6,1.5],["neck1","chest",0,3.85,2.1],["neck2","neck1",0,4.3,2.6],["head","neck2",...u.head],["jaw","head",...m(0,-.16,.12)],..._.slice(0,4).map((N,O)=>["tail"+(O+1),O?"tail"+O:"hips",N[0],N[1],N[2]]),...[1,-1].flatMap(N=>{let O=N>0?"BL":"BR";return[[O+"Up","hips",.55*N,3.2,-.4],[O+"Lo",O+"Up",.74*N,2.08,.24],[O+"Ft",O+"Lo",.72*N,.97,-.6]]})]),eye:{pos:m(.272,.24,.435).map((N,O)=>N-u.head[O]),r:.098,dir:[1,.05,.6],iris:Z(16760878),lid:Z(5904948),lidOpen:.56},look:{scale:1.7,bump:.8,stripes:25,width:.36,spots:.5,rough:.7,glow:[1.5,.42,.08],ink:n,sss:[1,.36,.16],fill:.36},paint(N){let O=/^B[LR]/.test(N.bone),W=Math.max(O?w(2.9,2.3,N.y):0,w(.3,.66,Math.abs(N.x))*w(-2.1,-1.2,N.z)*w(1.15,.5,N.z)),K=w(-.7,.55,N.ny+W*.5*w(1.2,3.4,N.y)),et=q(e,t,.4*W),J=K<.5?q(et,t,K*2):q(t,s,K*2-1);O&&(J=q(q(r,n,w(.7,.1,N.y)*.5),J,w(.7,1.9,N.y)));let rt=w(-.3,.15,N.ny)*U(1,w(1.7,2.7,N.y),W)*w(.88,.8,N.u);if(N.bone==="chest"){let ct=w(.3,.17,Math.hypot(Math.abs(N.x)-.59,N.y-3.02,N.z-1.74));J=q(J,t,ct),rt*=1-ct}if(N.u+=W*(N.y-3.3)*.085*w(3.7,2.9,N.y),/head|jaw/.test(N.bone)||N.part==="jaw"){let ct=N.y-u.head[1],yt=N.z-u.head[2],ut=(ct*g+yt*x)/f,pt=(yt*g-ct*x)/f,Ft=Math.abs(N.x)/f;if(N.part==="jaw"){let Ot=N.r>.6&&N.g<.3?1:0;J=q(e,t,.25+.45*w(-.4,-.18,ut)),N.ny>.35&&ut>-.2&&(J=q(J,Ot?h:c,Ot||w(.35,.7,N.ny))),ut>-.3&&pt<.5&&(J=q(J,a,w(.5,.25,pt)*w(.1,.5,N.ny)))}else{let Ot=w(-.3,.42,ut-.1*w(.1,.5,pt)),Zt=Ot<.5?q(e,t,Ot*2):q(t,s,Ot*2-1);J=q(J,Zt,w(-.15,.25,pt)),J=q(J,n,.9*Math.exp(-(((pt-1.45)/.06)**2)-((ut-.21)/.045)**2)*w(.09,.13,Ft)),J=q(J,i,.75*w(.12,-.06,ut)*w(.1,.5,pt)*w(-.9,-.3,N.ny)),J=q(J,n,.75*Math.exp(-(((pt-.44)/.2)**2)-((ut-.25)/.13)**2)*w(.12,.2,Ft)),J=q(J,i,.6*w(.5,.62,ut)*w(.1,.17,Ft)),J=q(J,s,.6*w(.3,.42,ut)*w(.6,.9,pt)),J=q(J,n,.5*w(1.4,1.6,pt)*w(.05,.2,ut));let ye=w(-.55,-.8,N.ny)*w(.02,-.04,ut)*w(.3,.24,Ft);J=q(J,q(a,c,w(.4,1,pt)),pt>.25?ye:0),pt>.2&&ut<-.06&&Ft<.26&&N.nz>.2&&(J=q(J,a,w(.2,.5,N.nz))),rt=w(.1,.3,ut)*w(1.2,.9,pt)*w(0,.3,N.ny)*.8}}ge(N,J),N.mark=N.part==="jaw"?0:rt}}})();oe();var Kh=(()=>{let s=Z(4018736),t=Z(9214540),e=Z(15916976),n=Z(3028784),i=Z(13215326),r=Z(10241096),o=Z(13134186),l=Z(7217204),c=Z(14242092),a=Z(16760661),h=Z(16774106),u=Z(1841696),f={head:[0,4.62,3.7]},p=be(f.head,.15),d=[[0,2.95,-1.8,.46,.27],[0,3.02,-.8,.64,.33],[0,3.04,-.1,.72,.38],[0,3.05,.7,.79,.43],[0,3.14,1.6,.74,.49],[0,3.42,2.4,.5,.56]],m=[[0,3.42,2.4,.5,.56],[0,3.93,2.95,.35,.66],[0,4.4,3.3,.275,.76],[0,4.64,3.72,.24,.86]],g=[[0,2.95,-1.8,.46,.27],[0,2.8,-3.15,.3,.2],[0,2.66,-4.45,.19,.13],[0,2.62,-5.65,.11,.06],[0,2.72,-6.6,.035,0]],x=["tail1","tail2","tail3","tail4"],v=[...kt(d,["hips","hips","spine1","spine2","chest"],{sx:.8,k:.16,n:2,w:()=>.55}),Q("spine2",[0,2.62,.9],[.5,.52,1.15],.3,.43),Q("chest",[0,2.86,1.95],[.46,.52,.62],.3,.5),Q("hips",[0,3.42,-.7],[.32,.4,.8],.3,.33),Y("spine1",[0,3.6,-.5],[0,3.72,1.7],.24,.24,.3,.4,{w:.5}),Y("chest",[0,3.72,1.6],[0,3.95,2.55],.24,.17,.3,.54),...kt(m,["neck1","neck2","neck3"],{sx:.84,k:.08,n:3}),Y("neck1",[0,3.1,2.55],[0,3.85,3.2],.3,.17,.25,.6),Y("neck2",[0,3.85,3.2],[0,4.32,3.72],.17,.13,.18,.74),...kt(g,x,{k:.08,n:3}).slice(0,-4),...It([Y("BLUp",[.5,2.85,-.7],[.72,1.75,-.1],.48,.25,.24,.33,{w:.38}),ht("BLUp",[.6,3.4,-.55],[.8,1.6,.02],.25,.46,.18,.33,{w:.32}),ht("BLUp",[.5,3,-1.3],[.72,1.6,-.4],.22,.3,.2,.32,{w:.32}),Y("hips",[.27,2.8,-1],[.17,2.75,-2.7],.32,.15,.25,.26),Y("BLLo",[.72,1.75,-.1],[.7,.85,-.85],.25,.15,.1,.32),ht("BLLo",[.74,1.95,-.28],[.7,.95,-.9],.17,.21,.12,.32),Q("BLLo",[.74,1.76,.06],[.15,.19,.13],.12,.32),Q("BLFt",[.7,.85,-.9],[.125,.15,.14],.08,.31),Y("BLFt",[.7,.85,-.85],[.7,.24,-.36],.15,.15,.08,.31),Q("BLFt",[.7,.16,-.24],[.25,.15,.24],.1,.31),Y("BLFt",[.7,.15,-.2],[.71,.08,.42],.115,.07,.05,.31),Y("BLFt",[.8,.14,-.22],[.98,.07,.26],.1,.062,.05,.31),Y("BLFt",[.6,.14,-.22],[.45,.07,.28],.1,.062,.05,.31),Y("BLFt",[.6,.2,-.42],[.47,.1,-.5],.07,.045,.05,.31),ht("chest",[.38,3.66,1.5],[.6,2.66,2],.26,.43,.2,.518),Y("chest",[.5,3.05,1.9],[.74,2.36,1.5],.27,.175,.16,.518),ht("chest",[.6,3.1,1.72],[.77,2.24,1.38],.155,.21,.1,.518),Y("chest",[.74,2.36,1.5],[.62,2.02,2.24],.185,.11,.08,.5),ht("chest",[.75,2.5,1.48],[.67,2.06,2.08],.15,.185,.08,.5),Q("chest",[.61,1.98,2.32],[.135,.1,.17],.06,.5),Y("chest",[.66,1.98,2.36],[.7,1.8,2.6],.062,.052,.03,.5),Y("chest",[.7,1.8,2.6],[.69,1.6,2.65],.053,.044,.02,.5),Y("chest",[.6,1.97,2.38],[.59,1.78,2.64],.064,.054,.03,.5),Y("chest",[.59,1.78,2.64],[.58,1.58,2.68],.055,.045,.02,.5),Y("chest",[.54,1.96,2.3],[.45,1.76,2.44],.07,.056,.03,.5)]),Q("head",p(0,.06,.06),[.225,.25,.34],.12,.88),Y("head",p(0,.1,.25),p(0,.015,1.12),.175,.088,.1,.95,{sx:.92}),Y("head",p(0,-.01,.3),p(0,-.03,1.15),.14,.078,.07,.95,{sx:1.15}),Y("head",p(0,.005,1.05),p(0,.005,1.62),.085,.1,.06,1,{sx:1.05}),Q("head",p(0,-.015,1.56),[.138,.115,.2],.06,1),ht("head",p(0,.12,.76),p(0,.3,0),.05,.125,.06,.93),...It([Y("head",p(.13,.19,.16),p(.1,.155,.56),.06,.035,.06,.92),Q("head",p(.15,-.05,.08),[.105,.17,.19],.08,.88),Q("head",p(.188,.1,.335),[.06,.068,.085],.035,.92,{sub:!0}),Q("head",p(.092,.065,.84),[.03,.02,.06],.03,1,{sub:!0}),Q("head",p(.13,-.03,1.27),[.045,.06,.1],.05,1,{sub:!0})]),Y("head",p(0,-.17,.5),p(0,-.135,1.62),.075,.06,.03,1,{sub:!0}),Y("jaw",p(0,-.155,.1),p(0,-.16,.7),.13,.088,.06,.9,{part:"jaw",sx:1.3}),Y("jaw",p(0,-.16,.7),p(0,-.145,1.3),.088,.068,.06,1,{part:"jaw",sx:1.25}),Y("jaw",p(0,-.145,1.3),p(0,-.135,1.6),.07,.08,.05,1,{part:"jaw",sx:1.3}),...It([Q("jaw",p(.12,-.1,.08),[.09,.13,.15],.06,.88,{part:"jaw"})]),Y("jaw",p(0,-.045,.42),p(0,-.04,1.55),.058,.05,.03,1,{part:"jaw",sub:!0,sx:1.1}),Y("jaw",p(0,-.15,.3),p(0,-.125,1.12),.05,.03,.02,1,{part:"jaw",sx:1.2})],y=(C,k,z,V,F,N,O,W)=>({a:p(k,V,z),b:p(k+O,V+W*F,z+.012),r:N,bone:C,color:h,sides:4,rings:2,u:1,bend:[0,0,-.018]}),_=[[.128,.5,.07],[.122,.63,.09],[.114,.76,.1],[.106,.89,.1],[.098,.1+.92,.08],[.112,1.42,.13],[.12,1.55,.15],[.092,1.68,.13]],M=[[.1,.7,.07],[.092,.83,.08],[.085,.96,.08],[.082,1.09,.08],[.086,1.24,.13],[.09,1.35,.12],[.075,1.62,.1]],b=(C,k,z,V,F)=>({a:k,b:z,r:V,bone:C,color:u,sides:5,rings:3,bend:F,u:.4}),S=It([..._.map(([C,k,z])=>y("head",C,k,-.075,z,.021+z*.07,.012,-1)),...M.map(([C,k,z])=>y("jaw",C,k,-.13,z,.019+z*.06,.012,1)),b("BLFt",[.71,.1,.4],[.715,.03,.64],.068,[0,-.02,0]),b("BLFt",[.975,.09,.24],[1.06,.03,.45],.06,[0,-.02,0]),b("BLFt",[.455,.09,.26],[.39,.03,.47],.06,[0,-.02,0]),b("BLFt",[.48,.11,-.49],[.42,.03,-.6],.042,[0,-.01,0]),b("chest",[.69,1.64,2.635],[.68,1.32,2.67],.054,[0,0,-.12]),b("chest",[.59,1.62,2.665],[.565,1.28,2.7],.056,[0,0,-.13]),b("chest",[.465,1.8,2.43],[.38,1.33,2.56],.07,[0,0,-.16])]),E=12,T=-2.15,L=2.75,A=C=>.1+2.5*(w(-.03,.56,C)*w(1.02,.5,C)/.985)**.54,P=C=>{let k=w(-.55,.35,C),z=w(.25,1.15,C),V=w(1.15,2.05,C);return[["tail1",w(-1.5,-2.15,C)*.6],["hips",(1-k)*(1-w(-1.5,-2.15,C)*.6)],["spine1",k*(1-z)],["spine2",z*(1-V)],["chest",V*(1-.5*w(2.2,2.8,C))],["neck1",.5*V*w(2.2,2.8,C)]].filter(F=>F[1]>0)},I={kind:0,nu:E*4,nv:10,at(C,k,z){let V=k*Math.PI,F=Math.sin(V)**.9,N=.5+.5*Math.cos(C*E*Math.PI*2),O=U(T,L,C),W=A(C)*(1-.045*(1-N)*F),K=3.2+.36*w(-2.15,-1.1,O)+.3*w(-1.2,1.6,O)-.06*w(2.2,2.75,O);z.x=-Math.cos(V)*(.075+.075*N)*(1-.3*F),z.y=K+W*F,z.z=O+(O-.4)*.1*F*F*w(.1,1.6,W)-.3*F*w(.1,1.6,W);let et=F<.5?q(s,l,w(.05,.3,F)*w(.12,.9,W)):q(s,l,w(.12,.9,W));et=q(et,c,w(.3,.72,F)),et=q(et,a,w(.76,1,F)),z.color=q(et,q(s,n,.3),.5*N*N*(1-.75*w(.5,1,F))),z.mark=w(.2,.45,F)*w(1.02,.9,F),z.body=U(.25,.64,C)+.018*F*F,z.skin=P(O)}},D={kind:0,nu:26,nv:8,at(C,k,z){let V=U(.1,1,C),F=Kt(g,V),N=k*Math.PI*2,O=Math.sin(N),W=.5+.5*Math.cos(C*10*Math.PI*2),K=w(0,.55,C)*Math.max(0,1-Math.max(0,(C-.48)/.52)**2)**.8,et=(O>0?.2+.62*K:.05+.42*K)*w(1,.8,C)*(.94+.06*W);z.x=Math.cos(N)*U(.09,.02,C)*(.75+.5*W),z.y=F[1]+O*(F[3]*.8+et),z.z=F[2]-Math.abs(O)**2*.3*K;let J=Math.abs(O)*w(.05,.4,C);z.color=q(q(s,l,w(.2,.6,J)),q(c,a,w(.85,1,J)),w(.55,.95,J)),z.mark=w(.25,.55,J),z.body=F[4];let rt=V*4,ct=Math.min(3,Math.floor(rt)),yt=rt-ct,ut=yt<.5?Math.max(0,ct-1):Math.min(3,ct+1),pt=.5*(1-w(0,.4,Math.min(yt,1-yt)));z.skin=[[x[ct],1-pt],[x[ut],ut===ct?0:pt]]}},R=[1,-1].map(C=>ae([[...p(.1*C,0,.3),.07],[...p(.118*C,-.08,.33),.066],[...p(.118*C,-.14,.33),.062],[...p(.09*C,-.2,.3),.05]],4,6,k=>{let z=w(.15,.85,k);return[["head",1-z],["jaw",z]]},k=>q(q(e,t,.3),o,.35*Math.sin(Math.PI*k)),()=>.9)),B=p(.158,.1,.335);return{name:"spino",height:6.2,floor:0,res:.134,ao:.28,prims:v,bits:S,sheets:[I,D,...R,Le(g,.62,10,6,x)],lod:[{c:p(0,0,.85),r:.97,res:.043},...[1,-1].flatMap(C=>[{c:[.62*C,1.85,2.42],r:.42,res:.046},{c:[.71*C,.14,.02],r:.58,res:.06}])],parts:{jaw:{res:.051}},bones:Me([["root",null,0,0,0],["hips","root",0,3,-.8],["spine1","hips",0,3.05,-.1],["spine2","spine1",0,3.08,.7],["chest","spine2",0,3.15,1.6],...m.slice(0,3).map((C,k)=>["neck"+(k+1),k?"neck"+k:"chest",C[0],C[1],C[2]]),["head","neck3",...f.head],["jaw","head",...p(0,-.1,.1)],...g.slice(0,4).map((C,k)=>["tail"+(k+1),k?"tail"+k:"hips",C[0],C[1],C[2]]),...[1,-1].flatMap(C=>{let k=C>0?"BL":"BR";return[[k+"Up","hips",.55*C,2.8,-.7],[k+"Lo",k+"Up",.72*C,1.75,-.1],[k+"Ft",k+"Lo",.7*C,.85,-.85]]})]),eye:{pos:[B[0],B[1]-f.head[1],B[2]-f.head[2]],r:.062,dir:[1,.08,.42],iris:Z(16758062),lid:Z(5003828),lidOpen:.62},look:{scale:1.5,bump:.8,stripes:26,width:.36,spots:.5,rough:.66,glow:[.04,.36,1.35],ink:Z(2434847),sss:[1,.4,.18],fill:.36},paint(C){let k=/^B[LR]/.test(C.bone),z=C.bone==="chest"&&C.y<2.6&&Math.abs(C.x)>.4,V=C.ny,F=w(-.7,.6,V+(k?.2:0)+(z?.35:0)),N=F<.5?q(e,t,F*2):q(t,s,F*2-1),O=w(-.2,.2,V)*w(.8,.72,C.u);if(C.u+=.085*Math.max(0,2.95-C.y)*w(.3,.55,Math.abs(C.x)),k&&(N=q(n,N,w(.05,1.25,C.y)),O*=w(1.5,2.3,C.y)),z&&(N=q(q(n,s,.5),N,w(1.7,2.35,C.y)),O*=w(2.1,2.5,C.y)),/head|jaw/.test(C.bone)){let W=C.z-f.head[2],K=C.y-f.head[1]+W*.15;N=q(N,i,.55*w(.45,1.1,W)),N=q(N,e,.75*w(.03,-.06,K)*w(.9,.3,Math.abs(V))),N=q(N,n,.75*Math.exp(-(((W-.34)/.17)**2)-((K-.1)/.06)**2)),N=q(N,c,.85*w(.2,.29,K)*w(.12,.25,W)),C.part==="jaw"?(N=q(e,t,.15),V>.45&&Math.abs(C.x)<.1&&W>.15&&(N=q(r,o,w(.03,0,Math.abs(C.x))))):V<-.6&&W>.3&&K<-.04&&(N=r),O=0}ge(C,N),C.mark=O}}})();oe();var Zh=10132726,Jh=(()=>{let s=Z(8879228),t=Z(15327442),e=[1.75,1.6,1.45],n=Z(4866896),i=Z(9273992),r=[1.7,1.62,1.5],o=Z(11556956),l=Z(1841186),c=[1.5,1.45,1.3],a=Z(Zh),h=(T,L=1)=>Z(T).map((A,P)=>A*L/a[P]),u={head:[0,1.36,.92]},f=be(u.head,.1),p=[[0,1.13,.52,.138,.55],[0,1.27,.73,.092,.68],[0,1.36,.91,.072,.82]],d=[[0,1.05,-.38,.128,.32],[0,1.055,-.85,.074,.21],[0,1.08,-1.3,.042,.1],[0,1.13,-1.8,.014,0]],g=[...kt([[0,1.05,-.38,.128,.32],[0,1.055,-.14,.178,.38],[0,1.03,.08,.176,.43],[0,1.04,.31,.184,.49],[0,1.13,.52,.138,.55]],["hips","spine1","spine2","chest"],{sx:.78,k:.05,n:2,w:()=>.13}),Q("chest",[0,.95,.38],[.1,.12,.22],.07,.5),Q("hips",[0,1.14,-.16],[.075,.085,.2],.06,.37),...kt(p,["neck1","neck2"],{sx:.86,k:.04,n:3}),Y("neck1",[0,1.03,.56],[0,1.195,.77],.088,.05,.06,.6),...kt(d,["tail1","tail2","tail3"],{k:.03,n:3}).slice(0,-4),...It([Y("BLUp",[.11,1.03,-.1],[.17,.68,.14],.14,.064,.07,[.36,.47],{w:.1}),ht("BLUp",[.125,1.15,-.06],[.178,.64,.16],.07,.13,.05,.41,{w:.09}),ht("BLUp",[.115,1.06,-.29],[.165,.67,.06],.058,.085,.06,.35,{w:.09}),Y("hips",[.06,1.02,-.24],[.03,1.02,-.62],.075,.035,.06,.3),Y("BLLo",[.17,.68,.14],[.166,.47,-.05],.06,.03,.03,.37),ht("BLLo",[.17,.73,.1],[.166,.455,-.075],.044,.06,.03,.37),Y("BLFt",[.165,.045,-.02],[.165,.02,.19],.029,.017,.02,.36),Y("BLFt",[.17,.045,-.02],[.225,.02,.15],.027,.016,.02,.36),Y("BLFt",[.15,.07,-.02],[.128,.128,.062],.026,.024,.02,.36),ht("chest",[.1,1.19,.36],[.15,.96,.47],.05,.075,.05,.51),Y("chest",[.13,1.05,.44],[.19,.915,.27],.05,.034,.04,.52)]),Q("head",f(0,.03,.02),[.064,.066,.1],.03,.9),Y("head",f(0,.016,.08),f(0,0,.27),.05,.034,.03,.95,{sx:.92}),Y("head",f(0,0,.27),f(0,.004,.4),.034,.027,.02,.99,{sx:.92}),Y("head",f(0,.05,.08),f(0,.016,.26),.03,.018,.03,.96),Q("head",f(0,.021,.385),[.021,.019,.035],.02,1),...It([ht("head",f(.044,.083,0),f(.036,.052,.17),.021,.018,.018,.92),Q("head",f(.04,-.012,.01),[.027,.043,.055],.025,.9),Q("head",f(.066,.038,.085),[.021,.026,.034],.018,.92,{sub:!0}),Q("head",f(.043,.014,.19),[.01,.013,.032],.012,.96,{sub:!0}),Q("head",f(.024,.02,.388),[.008,.007,.013],.008,1,{sub:!0})]),Y("jaw",f(0,-.044,0),f(0,-.04,.18),.032,.023,.02,.95,{part:"jaw",sx:1.15}),Y("jaw",f(0,-.04,.18),f(0,-.028,.385),.023,.015,.02,1,{part:"jaw",sx:1.2})],x=T=>{let L=Math.hypot(...T)||1;return T.map(A=>A/L)},v=[],y=[],_=(T,L,A,P,I,D,R,B,C,k,z,V=1,F=5)=>{P=x(P);let N=I[0]*P[0]+I[1]*P[1]+I[2]*P[2];I=x(I.map((W,K)=>W-P[K]*N));let O=[P[1]*I[2]-P[2]*I[1],P[2]*I[0]-P[0]*I[2],P[0]*I[1]-P[1]*I[0]];T.push({kind:.5,nu:F,nv:2,far:[F>3?2:1,2],at(W,K,et){let J=R*Math.sin(Math.PI*(.08+.92*W**.8))**.7*(K-.5)*2,rt=-Math.abs(K-.5)*R*.5,ct=W*W;et.x=A[0]+P[0]*D*W+I[0]*J+O[0]*rt+B[0]*ct,et.y=A[1]+P[1]*D*W+I[1]*J+O[1]*rt+B[1]*ct,et.z=A[2]+P[2]*D*W+I[2]*J+O[2]*rt+B[2]*ct,et.color=q(C,k,w(.4,.7,W)),et.mark=V,et.body=z,et.skin=Array.isArray(L)?L:[[L,1]]}})};for(let T=0;T<9;T++){let L=T/8,A=U(-.96,-1.76,L),P=U(1.06,1.126,L),I=w(-1.2,-1.5,A);_(y,[["tail2",1-I],["tail3",I]],[.036-.026*L,P,A],[U(.75,.22,L),.04,-1],[1,0,.6],U(.22,.38,Math.sin(L*2)),U(.064,.076,L),[0,-.03,0],t,T%2?r:n,U(.17,0,L))}_(v,"tail3",[0,1.13,-1.76],[0,.06,-1],[1,0,0],.3,.05,[0,-.02,0],t,n,0);let M=[.195,.915,.27],b=[.2,.885,.53];for(let T=0;T<8;T++){let L=T/7;_(y,"chest",[U(M[0],b[0],L)+.012,U(M[1],b[1],L),U(M[2],b[2],L)],[.3,U(.1,-.62,L),-1],[.25,1,0],U(.26,.42,L),.043,[.03,-.03,0],t,T%2?r:n,.5,1)}for(let T=0;T<5;T++){let L=T/4;_(y,"chest",[U(M[0],b[0],L)+.024,U(M[1],b[1],L)+.014,U(M[2],b[2],L)+.01],[.3,U(0,-.5,L),-1],[.2,1,0],.14,.03,[.01,-.01,0],s,t,.52,.2,3)}for(let T=0;T<9;T++){let L=T/8,A=[0,1.425-.03*L,.965-.105*L];_(v,"crest",A,[0,U(1,.12,L),U(-.12,-1,L)],[0,1,.9],.25+.1*Math.sin(.5+L*2),.042,[0,-.01,-.05*(1-L)],h(T%2?16734750:15212602),h(T%2?16765514:16747050),.97,1,6)}y.push({far:[3,4],...ae([[.188,.93,.255,.033],[.2,.898,.36,.036],[.2,.885,.51,.022],[.196,.845,.575,.022],[.19,.8,.6,.012]],7,6,()=>[["chest",1]],T=>q(t,i,w(.3,.8,T)),()=>.52)});let S=[[.169,.57,.04,.03],[.167,.48,-.04,.042],[.1655,.4,-.112,.036],[.165,.34,-.148,.039],[.165,.26,-.122,.032],[.165,.16,-.068,.029],[.165,.05,-.015,.036]];y.push({kind:0,nu:12,nv:7,far:[6,5],paint:!0,at(T,L,A){let P=Kt(S,T),I=Kt(S,Math.max(0,T-.02)),D=Kt(S,Math.min(1,T+.02)),R=Math.hypot(D[1]-I[1],D[2]-I[2]),B=L*Math.PI*2,C=Math.sin(B)*P[3]/R,k=w(.38,.6,T);A.x=P[0]+Math.cos(B)*P[3],A.y=P[1]-(D[2]-I[2])*C,A.z=P[2]+(D[1]-I[1])*C,A.color=null,A.mark=0,A.body=.36,A.skin=[["BLLo",1-k],["BLFt",k]]}});let E=[];for(let T=0;T<7;T++){let L=T/6,A=U(.13,.395,L),P=U(.036,.018,L);E.push({a:f(P,-.022+.01*L,A),b:f(P*.98,-.05+.012*L-.002*Math.sin(L*3.1),A-.008),r:.0085,bone:"head",color:c,sides:4,rings:2,u:1,near:!0}),T<6&&E.push({a:f(P*.84,-.03+.008*L,A+.02),b:f(P*.86,-.004+.004*L,A+.014),r:.007,bone:"jaw",color:c,sides:4,rings:2,u:1,near:!0})}return{name:"raptor",height:1.75,floor:0,res:.0465,ao:.08,prims:g,sheets:[...Ln(y),...v,{...Le(d,.5,12,8,["tail1","tail2","tail3"]),far:[6,5]}],bits:It([...E,{a:[.165,.024,.185],b:[.165,.012,.25],r:.014,bone:"BLFt",color:l,sides:5,rings:3,bend:[0,-.01,0]},{a:[.222,.024,.145],b:[.243,.012,.2],r:.013,bone:"BLFt",color:l,sides:5,rings:3,bend:[0,-.01,0]},{a:[.13,.118,.05],b:[.12,.255,.15],r:.028,bone:"BLFt",color:l,sides:6,rings:7,bend:[0,-.135,.055]},...[-.016,.002,.018].map(T=>({a:[.192+T,.815,.595],b:[.192+T*1.7,.74,.64],r:.011,bone:"chest",color:l,sides:4,rings:3,bend:[0,0,-.03]}))]),lod:[{c:f(0,.01,.16),r:.26,res:.0205},{c:[.17,.05,.07],r:.13,res:.027},{c:[-.17,.05,.07],r:.13,res:.027}],parts:{jaw:{res:.021}},bones:Me([["root",null,0,0,0],["hips","root",0,1.05,-.15],["spine1","hips",0,1.04,.03],["spine2","spine1",0,1.04,.2],["chest","spine2",0,1.07,.38],["neck1","chest",0,1.13,.52],["neck2","neck1",0,1.27,.73],["head","neck2",...u.head],["crest","head",0,1.42,.92],["jaw","head",...f(0,-.03,0)],["tail1","hips",0,1.05,-.38],["tail2","tail1",0,1.055,-.85],["tail3","tail2",0,1.08,-1.3],...[1,-1].flatMap(T=>{let L=T>0?"BL":"BR";return[[L+"Up","hips",.12*T,1.02,-.1],[L+"Lo",L+"Up",.17*T,.68,.14],[L+"Ft",L+"Lo",.165*T,.345,-.165]]})]),eye:{pos:[.05,f(0,.038,.085)[1]-u.head[1],f(0,.038,.085)[2]-u.head[2]],r:.027,dir:[1,.05,.5],iris:Z(16761374),lid:Z(4867158),lidOpen:.72},look:{scale:5,bump:.45,stripes:24,width:.36,spots:0,rough:.7,glow:[1.4,.55,.1],ink:Z(795704),sss:[1,.5,.3],sheets:!0,fill:.55},paint(T){let L=/^B[LR]/.test(T.bone),A=w(-.5,.75,T.ny+(L?.3:0)),P=A<.5?q(e,t,A*2):q(t,s,A*2-1);L&&(P=q(i,P,w(.34,.6,T.y)));let I=w(-.4,.2,T.ny)*(L?w(.62,.85,T.y):1);if(/head|jaw/.test(T.bone)){let D=T.z-u.head[2],R=T.y-u.head[1];P=q(P,e,.85*w(.012,-.012,R+.02+D*.1)),P=q(P,n,.9*w(.028,.012,Math.abs(R-.03+D*.06))*w(-.1,-.02,D)*w(.24,.14,D)),P=q(P,n,.75*w(.32,.4,D)*w(-.05,-.02,R)),(T.part==="jaw"&&T.ny>.55||T.part==="main"&&T.ny<-.75&&D>.08)&&(P=o),I*=w(.05,-.06,D)}ge(T,P),T.mark=I}}})(),e3=[{name:"Striped",tint:7266500,look:{stripes:24,width:.38,spots:0,glow:[1.5,.5,.08],ink:Z(201759)},crest:0},{name:"Spotted",tint:16763984,look:{scale:24,stripes:1.25,width:.4,spots:1,glow:[.25,1.3,.5],ink:Z(3674636)},crest:0},{name:"Crested",tint:Zh,look:{stripes:10,width:.5,spots:0,glow:[1.5,.2,.75],ink:Z(1708112)},crest:1}];var k1={longneck:()=>In(Gh),runner:()=>In(Vh),flyer:()=>In(Wh),pebble:Oh,horn:()=>In(qh),plate:()=>In(Xh),rex:()=>In(Yh),spino:()=>In(Kh),raptor:()=>In(Jh),isleTex:Ss},O1=()=>{let s={trees:Uh,leaf:Fh,map0:()=>wc(0),map1:()=>wc(1),small:Ph,far:Ih,ruins:Lh};for(let t of[0,1])for(let e of["hi","uHi","lo","uLo"])s[`isle${t}${e}`]=()=>Ch(t,e);return s},z1=()=>{let s={};for(let t of["ground","under","small","far","props","arch"])s[`land:${t}`]=()=>ku().then(()=>Bu).then(e=>e.landPart(t));for(let t of["plants","spread","gmap"])s[`flora:${t}`]=()=>Ju().then(()=>Zu).then(e=>e.floraPart(t));return s},$u={...k1,...Pe?z1():O1()};var Kc=Promise.resolve();onmessage=async({data:{key:s,ver:t,done:e}})=>{if(e)return await Kc,postMessage({over:!0});try{let n=$u[s]();n?.then&&(n=await n);let i=Rn(n);postMessage({key:s,data:i}),t&&i!==void 0&&(Kc=Kc.then(()=>ph(t,s,i)).catch(r=>console.warn("[skyward] not saved",s,r)))}catch(n){let i=s+": "+(n?.stack||n);postMessage(s.includes(":")?{key:s,why:i}:{bad:i})}};postMessage({ready:!0});
