// Packed by tools/bundle_game.mjs from src/ and vendor/ (three.js: MIT, see vendor/THREE-LICENSE). Do not edit.
var ra=Object.defineProperty;var An=(a,t,e)=>()=>{if(e)throw e[0];try{return a&&(t=a(a=0)),t}catch(n){throw e=[n],n}};var aa=(a,t)=>{for(var e in t)ra(a,e,{get:t[e],enumerable:!0})};function oa(a){for(let t=a.length-1;t>=0;--t)if(a[t]>=65535)return!0;return!1}function ca(a){return ArrayBuffer.isView(a)&&!(a instanceof DataView)}function $i(a){return document.createElementNS("http://www.w3.org/1999/xhtml",a)}function pr(a){let t=a[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=a[1];e&&e.isStackTrace?a[0]+=" "+e.getLocation():a[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return a}function St(...a){a=pr(a);let t="THREE."+a.shift();if(Vn)Vn("warn",t,...a);else{let e=a[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...a)}}function pt(...a){a=pr(a);let t="THREE."+a.shift();if(Vn)Vn("error",t,...a);else{let e=a[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...a)}}function ve(...a){let t=a.join(" ");t in Hs||(Hs[t]=!0,St(...a))}function yn(){let a=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Lt[a&255]+Lt[a>>8&255]+Lt[a>>16&255]+Lt[a>>24&255]+"-"+Lt[t&255]+Lt[t>>8&255]+"-"+Lt[t>>16&15|64]+Lt[t>>24&255]+"-"+Lt[e&63|128]+Lt[e>>8&255]+"-"+Lt[e>>16&255]+Lt[e>>24&255]+Lt[n&255]+Lt[n>>8&255]+Lt[n>>16&255]+Lt[n>>24&255]).toLowerCase()}function nt(a,t,e){return Math.max(t,Math.min(e,a))}function da(a,t){return(a%t+t)%t}function yi(a,t,e){return(1-e)*a+e*t}function fs(a){switch(a.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function fa(a,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return a;let e=fs(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(a/e,-1)}function pa(a,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return a;let e=fs(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(a*e)}function ma(){let a={enabled:!0,workingColorSpace:Zi,spaces:{},convert:function(i,s,r){return this.enabled===!1||s===r||!s||!r||(this.spaces[s].transfer===kn&&(i.r=le(i.r),i.g=le(i.g),i.b=le(i.b)),this.spaces[s].primaries!==this.spaces[r].primaries&&(i.applyMatrix3(this.spaces[s].toXYZ),i.applyMatrix3(this.spaces[r].fromXYZ)),this.spaces[r].transfer===kn&&(i.r=qe(i.r),i.g=qe(i.g),i.b=qe(i.b))),i},workingToColorSpace:function(i,s){return this.convert(i,this.workingColorSpace,s)},colorSpaceToWorking:function(i,s){return this.convert(i,s,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===ds?Ji:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,s=this.workingColorSpace){return i.fromArray(this.spaces[s].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,s,r){return i.copy(this.spaces[r].fromXYZ).multiply(this.spaces[s].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return a.define({[Zi]:{primaries:t,whitePoint:n,transfer:Ji,toXYZ:Vs,fromXYZ:Ws,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Jt},outputColorSpaceConfig:{drawingBufferColorSpace:Jt}},[Jt]:{primaries:t,whitePoint:n,transfer:kn,toXYZ:Vs,fromXYZ:Ws,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Jt}}}),a}function le(a){return a<.04045?a*.0773993808:Math.pow(a*.9478672986+.0521327014,2.4)}function qe(a){return a<.0031308?a*12.92:1.055*Math.pow(a,.41666)-.055}function Si(a){return typeof HTMLImageElement<"u"&&a instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&a instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&a instanceof ImageBitmap?Wn.getDataURL(a):a.data?{data:Array.from(a.data),width:a.width,height:a.height,type:a.data.constructor.name}:(St("Texture: Unable to serialize Texture."),{})}function Ri(a,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?a+(t-a)*6*e:e<1/2?t:e<2/3?a+(t-a)*6*(2/3-e):a}function Ci(a,t,e,n,i){for(let s=0,r=a.length-3;s<=r;s+=3){Ie.fromArray(a,s);let c=i.x*Math.abs(Ie.x)+i.y*Math.abs(Ie.y)+i.z*Math.abs(Ie.z),l=t.dot(Ie),o=e.dot(Ie),h=n.dot(Ie);if(Math.max(-Math.max(l,o,h),Math.min(l,o,h))>c)return!1}return!0}function ps(){let a=0,t=0,e=0,n=0;function i(s,r,c,l){a=s,t=c,e=-3*s+3*r-2*c-l,n=2*s-2*r+c+l}return{initCatmullRom:function(s,r,c,l,o){i(r,c,o*(c-s),o*(l-r))},initNonuniformCatmullRom:function(s,r,c,l,o,h,d){let u=(r-s)/o-(c-s)/(o+h)+(c-r)/h,p=(c-r)/h-(l-r)/(h+d)+(l-c)/d;u*=h,p*=h,i(r,c,u,p)},calc:function(s){let r=s*s,c=r*s;return a+t*s+e*r+n*c}}}function gr(a){let t={};for(let e in a){t[e]={};for(let n in a[e]){let i=a[e][n];if(tr(i))i.isRenderTargetTexture?(St("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(tr(i[0])){let s=[];for(let r=0,c=i.length;r<c;r++)s[r]=i[r].clone();t[e][n]=s}else t[e][n]=i.slice();else t[e][n]=i}}return t}function Nt(a){let t={};for(let e=0;e<a.length;e++){let n=gr(a[e]);for(let i in n)t[i]=n[i]}return t}function tr(a){return a&&(a.isColor||a.isMatrix3||a.isMatrix4||a.isVector2||a.isVector3||a.isVector4||a.isTexture||a.isQuaternion)}function Xe(a,t){return!a||a.constructor===t?a:typeof t.BYTES_PER_ELEMENT=="number"?new t(a):Array.prototype.slice.call(a)}function Un(a){return a!==void 0&&a.inTangents!==void 0&&a.outTangents!==void 0}function xr(a,t,e,n,i){let s=1-a;return s*s*s*t+3*s*s*a*e+3*s*a*a*n+a*a*a*i}function La(a,t,e,n,i){let s=1-a;return 3*s*s*(e-t)+6*s*a*(n-e)+3*a*a*(i-n)}function Ia(a,t,e,n,i){let s=(a-t)/(i-t);for(let r=0;r<8;r++){let c=xr(s,t,e,n,i)-a;if(Math.abs(c)<1e-10)break;let l=La(s,t,e,n,i);if(Math.abs(l)<1e-10)break;s=Math.max(0,Math.min(1,s-c/l))}return s}function er(a,t){for(let e=0,n=a.length;e!==n;e+=2)a[e]+=t}function nr(a,t){for(let e=0,n=a.length;e!==n;e+=2)a[e]*=t}function Ha(){let a=new ArrayBuffer(4),t=new Float32Array(a),e=new Uint32Array(a),n=new Uint32Array(512),i=new Uint32Array(512);for(let l=0;l<256;++l){let o=l-127;o<-27?(n[l]=0,n[l|256]=32768,i[l]=24,i[l|256]=24):o<-14?(n[l]=1024>>-o-14,n[l|256]=1024>>-o-14|32768,i[l]=-o-1,i[l|256]=-o-1):o<=15?(n[l]=o+15<<10,n[l|256]=o+15<<10|32768,i[l]=13,i[l|256]=13):o<128?(n[l]=31744,n[l|256]=64512,i[l]=24,i[l|256]=24):(n[l]=31744,n[l|256]=64512,i[l]=13,i[l|256]=13)}let s=new Uint32Array(2048),r=new Uint32Array(64),c=new Uint32Array(64);for(let l=1;l<1024;++l){let o=l<<13,h=0;for(;(o&8388608)===0;)o<<=1,h-=8388608;o&=-8388609,h+=947912704,s[l]=o|h}for(let l=1024;l<2048;++l)s[l]=939524096+(l-1024<<13);for(let l=1;l<31;++l)r[l]=l<<23;r[31]=1199570944,r[32]=2147483648;for(let l=33;l<63;++l)r[l]=2147483648+(l-32<<23);r[63]=3347054592;for(let l=1;l<64;++l)l!==32&&(c[l]=1024);return{floatView:t,uint32View:e,baseTable:n,shiftTable:i,mantissaTable:s,exponentTable:r,offsetTable:c}}function Ga(a){Math.abs(a)>65504&&St("DataUtils.toHalfFloat(): Value out of range."),a=nt(a,-65504,65504),oe.floatView[0]=a;let t=oe.uint32View[0],e=t>>23&511;return oe.baseTable[e]+((t&8388607)>>oe.shiftTable[e])}function Va(a){let t=a>>10;return oe.uint32View[0]=oe.mantissaTable[oe.offsetTable[t]+(a&1023)]+oe.exponentTable[t],oe.floatView[0]}var ir,sr,ts,rr,oi,es,ar,ns,Ui,Oi,Bi,Hn,ki,zi,Hi,Gi,or,lr,cr,is,ss,rs,as,os,ls,cs,hs,hr,un,cn,Vi,_n,vn,us,ur,li,dn,Gn,Bn,Wi,Xi,qi,Yi,ds,Jt,Zi,Ji,kn,zn,dr,fr,hn,Ki,la,Hs,Vn,ha,ye,Lt,ah,ua,vt,Kt,W,Mi,Gs,tt,bi,Vs,Ws,Zt,Oe,Wn,ga,Xn,xa,wi,Ye,De,Rt,Be,Qt,_a,va,ge,Rn,Gt,Xs,qs,Me,qn,ya,Ys,ke,re,Cn,rn,Ma,ba,Zs,Js,Ks,$s,Sa,ze,Ei,Ti,Ai,fn,mr,te,Pe,gt,It,ce,ae,ee,Pn,He,Ge,Ve,xe,_e,Le,an,Ln,In,Ie,wa,wt,Dn,Ea,Dt,he,Yn,mt,Ta,on,Pi,pn,Aa,Yt,Li,We,Vt,ln,ie,Nn,Fn,Ut,Ii,Ra,Ca,Zn,Pa,Ze,mn,Jn,Kn,js,Qs,Di,Ni,Fi,gn,Ne,be,$n,jn,Qn,ti,Wt,Se,ei,ni,ii,xn,we,si,ri,_r,ai,Fe,ms,Da,gs,Na,Fa,Ua,Oa,Ba,ka,za,On,ji,ft,oh,Qi,oe,Je,xs=An(()=>{ir=1,sr=3,ts=0,rr=1,oi=2,es=100,ar=204,ns=205,Ui=0,Oi=1,Bi=2,Hn=3,ki=4,zi=5,Hi=6,Gi=7,or=0,lr=1,cr=2,is=1,ss=2,rs=3,as=4,os=5,ls=6,cs=7,hs=300,hr=302,un=1e3,cn=1001,Vi=1002,_n=1006,vn=1008,us=1009,ur=1015,li=1023,dn=2300,Gn=2301,Bn=2302,Wi=2303,Xi=2400,qi=2401,Yi=2402,ds="",Jt="srgb",Zi="srgb-linear",Ji="linear",kn="srgb",zn=7680,dr=519,fr=35044,hn=2e3,Ki=2001;la={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};typeof Float16Array<"u"&&(la.Float16Array=Float16Array);Hs={},Vn=null;ha={[Ui]:Ui,[Bi]:Hi,[ki]:ki,[Hn]:zi,[Oi]:Oi,[Hi]:Bi,[Gi]:Gi,[zi]:Hn},ye=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let s=i.indexOf(e);s!==-1&&i.splice(s,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let s=0,r=i.length;s<r;s++)i[s].call(this,t);t.target=null}}},Lt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],ah=Math.PI/180,ua=180/Math.PI;vt=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=nt(this.x,t.x,e.x),this.y=nt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=nt(this.x,t,e),this.y=nt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(nt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(nt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),s=this.x-t.x,r=this.y-t.y;return this.x=s*n-r*i+t.x,this.y=s*i+r*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Kt=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,s,r,c){let l=n[i+0],o=n[i+1],h=n[i+2],d=n[i+3],u=s[r+0],p=s[r+1],f=s[r+2],m=s[r+3];if(d!==m||l!==u||o!==p||h!==f){let _=l*u+o*p+h*f+d*m;_<0&&(u=-u,p=-p,f=-f,m=-m,_=-_);let v=1-c;if(_<.9995){let M=Math.acos(_),x=Math.sin(M);v=Math.sin(v*M)/x,c=Math.sin(c*M)/x,l=l*v+u*c,o=o*v+p*c,h=h*v+f*c,d=d*v+m*c}else{l=l*v+u*c,o=o*v+p*c,h=h*v+f*c,d=d*v+m*c;let M=1/Math.sqrt(l*l+o*o+h*h+d*d);l*=M,o*=M,h*=M,d*=M}}t[e]=l,t[e+1]=o,t[e+2]=h,t[e+3]=d}static multiplyQuaternionsFlat(t,e,n,i,s,r){let c=n[i],l=n[i+1],o=n[i+2],h=n[i+3],d=s[r],u=s[r+1],p=s[r+2],f=s[r+3];return t[e]=c*f+h*d+l*p-o*u,t[e+1]=l*f+h*u+o*d-c*p,t[e+2]=o*f+h*p+c*u-l*d,t[e+3]=h*f-c*d-l*u-o*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,s=t._z,r=t._order,c=Math.cos,l=Math.sin,o=c(n/2),h=c(i/2),d=c(s/2),u=l(n/2),p=l(i/2),f=l(s/2);switch(r){case"XYZ":this._x=u*h*d+o*p*f,this._y=o*p*d-u*h*f,this._z=o*h*f+u*p*d,this._w=o*h*d-u*p*f;break;case"YXZ":this._x=u*h*d+o*p*f,this._y=o*p*d-u*h*f,this._z=o*h*f-u*p*d,this._w=o*h*d+u*p*f;break;case"ZXY":this._x=u*h*d-o*p*f,this._y=o*p*d+u*h*f,this._z=o*h*f+u*p*d,this._w=o*h*d-u*p*f;break;case"ZYX":this._x=u*h*d-o*p*f,this._y=o*p*d+u*h*f,this._z=o*h*f-u*p*d,this._w=o*h*d+u*p*f;break;case"YZX":this._x=u*h*d+o*p*f,this._y=o*p*d+u*h*f,this._z=o*h*f-u*p*d,this._w=o*h*d-u*p*f;break;case"XZY":this._x=u*h*d-o*p*f,this._y=o*p*d-u*h*f,this._z=o*h*f+u*p*d,this._w=o*h*d+u*p*f;break;default:St("Quaternion: .setFromEuler() encountered an unknown order: "+r)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],s=e[8],r=e[1],c=e[5],l=e[9],o=e[2],h=e[6],d=e[10],u=n+c+d;if(u>0){let p=.5/Math.sqrt(u+1);this._w=.25/p,this._x=(h-l)*p,this._y=(s-o)*p,this._z=(r-i)*p}else if(n>c&&n>d){let p=2*Math.sqrt(1+n-c-d);this._w=(h-l)/p,this._x=.25*p,this._y=(i+r)/p,this._z=(s+o)/p}else if(c>d){let p=2*Math.sqrt(1+c-n-d);this._w=(s-o)/p,this._x=(i+r)/p,this._y=.25*p,this._z=(l+h)/p}else{let p=2*Math.sqrt(1+d-n-c);this._w=(r-i)/p,this._x=(s+o)/p,this._y=(l+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(nt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,s=t._z,r=t._w,c=e._x,l=e._y,o=e._z,h=e._w;return this._x=n*h+r*c+i*o-s*l,this._y=i*h+r*l+s*c-n*o,this._z=s*h+r*o+n*l-i*c,this._w=r*h-n*c-i*l-s*o,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,s=t._z,r=t._w,c=this.dot(t);c<0&&(n=-n,i=-i,s=-s,r=-r,c=-c);let l=1-e;if(c<.9995){let o=Math.acos(c),h=Math.sin(o);l=Math.sin(l*o)/h,e=Math.sin(e*o)/h,this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+s*e,this._w=this._w*l+r*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+s*e,this._w=this._w*l+r*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),s*Math.sin(e),s*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},W=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Gs.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Gs.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6]*i,this.y=s[1]*e+s[4]*n+s[7]*i,this.z=s[2]*e+s[5]*n+s[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=t.elements,r=1/(s[3]*e+s[7]*n+s[11]*i+s[15]);return this.x=(s[0]*e+s[4]*n+s[8]*i+s[12])*r,this.y=(s[1]*e+s[5]*n+s[9]*i+s[13])*r,this.z=(s[2]*e+s[6]*n+s[10]*i+s[14])*r,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,s=t.x,r=t.y,c=t.z,l=t.w,o=2*(r*i-c*n),h=2*(c*e-s*i),d=2*(s*n-r*e);return this.x=e+l*o+r*d-c*h,this.y=n+l*h+c*o-s*d,this.z=i+l*d+s*h-r*o,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[4]*n+s[8]*i,this.y=s[1]*e+s[5]*n+s[9]*i,this.z=s[2]*e+s[6]*n+s[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=nt(this.x,t.x,e.x),this.y=nt(this.y,t.y,e.y),this.z=nt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=nt(this.x,t,e),this.y=nt(this.y,t,e),this.z=nt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(nt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,s=t.z,r=e.x,c=e.y,l=e.z;return this.x=i*l-s*c,this.y=s*r-n*l,this.z=n*c-i*r,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Mi.copy(this).projectOnVector(t),this.sub(Mi)}reflect(t){return this.sub(Mi.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(nt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Mi=new W,Gs=new Kt,tt=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,s,r,c,l,o){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,r,c,l,o)}set(t,e,n,i,s,r,c,l,o){let h=this.elements;return h[0]=t,h[1]=i,h[2]=c,h[3]=e,h[4]=s,h[5]=l,h[6]=n,h[7]=r,h[8]=o,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,r=n[0],c=n[3],l=n[6],o=n[1],h=n[4],d=n[7],u=n[2],p=n[5],f=n[8],m=i[0],_=i[3],v=i[6],M=i[1],x=i[4],g=i[7],b=i[2],E=i[5],T=i[8];return s[0]=r*m+c*M+l*b,s[3]=r*_+c*x+l*E,s[6]=r*v+c*g+l*T,s[1]=o*m+h*M+d*b,s[4]=o*_+h*x+d*E,s[7]=o*v+h*g+d*T,s[2]=u*m+p*M+f*b,s[5]=u*_+p*x+f*E,s[8]=u*v+p*g+f*T,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],r=t[4],c=t[5],l=t[6],o=t[7],h=t[8];return e*r*h-e*c*o-n*s*h+n*c*l+i*s*o-i*r*l}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],r=t[4],c=t[5],l=t[6],o=t[7],h=t[8],d=h*r-c*o,u=c*l-h*s,p=o*s-r*l,f=e*d+n*u+i*p;if(f===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/f;return t[0]=d*m,t[1]=(i*o-h*n)*m,t[2]=(c*n-i*r)*m,t[3]=u*m,t[4]=(h*e-i*l)*m,t[5]=(i*s-c*e)*m,t[6]=p*m,t[7]=(n*l-o*e)*m,t[8]=(r*e-n*s)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,s,r,c){let l=Math.cos(s),o=Math.sin(s);return this.set(n*l,n*o,-n*(l*r+o*c)+r+t,-i*o,i*l,-i*(-o*r+l*c)+c+e,0,0,1),this}scale(t,e){return ve("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(bi.makeScale(t,e)),this}rotate(t){return ve("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(bi.makeRotation(-t)),this}translate(t,e){return ve("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(bi.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},bi=new tt,Vs=new tt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ws=new tt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Zt=ma();Wn=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Oe===void 0&&(Oe=$i("canvas")),Oe.width=t.width,Oe.height=t.height;let i=Oe.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Oe}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=$i("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),s=i.data;for(let r=0;r<s.length;r++)s[r]=le(s[r]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(le(e[n]/255)*255):e[n]=le(e[n]);return{data:e,width:t.width,height:t.height}}else return St("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},ga=0,Xn=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:ga++}),this.uuid=yn(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let s;if(Array.isArray(i)){s=[];for(let r=0,c=i.length;r<c;r++)i[r].isDataTexture?s.push(Si(i[r].image)):s.push(Si(i[r]))}else s=Si(i);n.url=s}return e||(t.images[this.uuid]=n),n}};xa=0,wi=new W,Ye=class a extends ye{constructor(t=a.DEFAULT_IMAGE,e=a.DEFAULT_MAPPING,n=cn,i=cn,s=_n,r=vn,c=li,l=us,o=a.DEFAULT_ANISOTROPY,h=ds){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:xa++}),this.uuid=yn(),this.name="",this.source=new Xn(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=s,this.minFilter=r,this.anisotropy=o,this.format=c,this.internalFormat=null,this.type=l,this.offset=new vt(0,0),this.repeat=new vt(1,1),this.center=new vt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new tt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(wi).x}get height(){return this.source.getSize(wi).y}get depth(){return this.source.getSize(wi).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){St(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){St(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==hs)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case un:t.x=t.x-Math.floor(t.x);break;case cn:t.x=t.x<0?0:1;break;case Vi:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case un:t.y=t.y-Math.floor(t.y);break;case cn:t.y=t.y<0?0:1;break;case Vi:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Ye.DEFAULT_IMAGE=null;Ye.DEFAULT_MAPPING=hs;Ye.DEFAULT_ANISOTROPY=1;De=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=this.w,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i+r[12]*s,this.y=r[1]*e+r[5]*n+r[9]*i+r[13]*s,this.z=r[2]*e+r[6]*n+r[10]*i+r[14]*s,this.w=r[3]*e+r[7]*n+r[11]*i+r[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){let e=nt(t.w,-1,1);this.w=2*Math.acos(e);let n=Math.sqrt(1-e*e);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let e,n,i,s,l=t.elements,o=l[0],h=l[4],d=l[8],u=l[1],p=l[5],f=l[9],m=l[2],_=l[6],v=l[10];if(Math.abs(h-u)<.01&&Math.abs(d-m)<.01&&Math.abs(f-_)<.01){if(Math.abs(h+u)<.1&&Math.abs(d+m)<.1&&Math.abs(f+_)<.1&&Math.abs(o+p+v-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let x=(o+1)/2,g=(p+1)/2,b=(v+1)/2,E=(h+u)/4,T=(d+m)/4,I=(f+_)/4;return x>g&&x>b?x<.01?(n=0,i=.707106781,s=.707106781):(n=Math.sqrt(x),i=E/n,s=T/n):g>b?g<.01?(n=.707106781,i=0,s=.707106781):(i=Math.sqrt(g),n=E/i,s=I/i):b<.01?(n=.707106781,i=.707106781,s=0):(s=Math.sqrt(b),n=T/s,i=I/s),this.set(n,i,s,e),this}let M=Math.sqrt((_-f)*(_-f)+(d-m)*(d-m)+(u-h)*(u-h));return Math.abs(M)<.001&&(M=1),this.x=(_-f)/M,this.y=(d-m)/M,this.z=(u-h)/M,this.w=Math.acos((o+p+v-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=nt(this.x,t.x,e.x),this.y=nt(this.y,t.y,e.y),this.z=nt(this.z,t.z,e.z),this.w=nt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=nt(this.x,t,e),this.y=nt(this.y,t,e),this.z=nt(this.z,t,e),this.w=nt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(nt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Rt=class a{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,s,r,c,l,o,h,d,u,p,f,m,_){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,r,c,l,o,h,d,u,p,f,m,_)}set(t,e,n,i,s,r,c,l,o,h,d,u,p,f,m,_){let v=this.elements;return v[0]=t,v[4]=e,v[8]=n,v[12]=i,v[1]=s,v[5]=r,v[9]=c,v[13]=l,v[2]=o,v[6]=h,v[10]=d,v[14]=u,v[3]=p,v[7]=f,v[11]=m,v[15]=_,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new a().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/Be.setFromMatrixColumn(t,0).length(),s=1/Be.setFromMatrixColumn(t,1).length(),r=1/Be.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*s,e[5]=n[5]*s,e[6]=n[6]*s,e[7]=0,e[8]=n[8]*r,e[9]=n[9]*r,e[10]=n[10]*r,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,s=t.z,r=Math.cos(n),c=Math.sin(n),l=Math.cos(i),o=Math.sin(i),h=Math.cos(s),d=Math.sin(s);if(t.order==="XYZ"){let u=r*h,p=r*d,f=c*h,m=c*d;e[0]=l*h,e[4]=-l*d,e[8]=o,e[1]=p+f*o,e[5]=u-m*o,e[9]=-c*l,e[2]=m-u*o,e[6]=f+p*o,e[10]=r*l}else if(t.order==="YXZ"){let u=l*h,p=l*d,f=o*h,m=o*d;e[0]=u+m*c,e[4]=f*c-p,e[8]=r*o,e[1]=r*d,e[5]=r*h,e[9]=-c,e[2]=p*c-f,e[6]=m+u*c,e[10]=r*l}else if(t.order==="ZXY"){let u=l*h,p=l*d,f=o*h,m=o*d;e[0]=u-m*c,e[4]=-r*d,e[8]=f+p*c,e[1]=p+f*c,e[5]=r*h,e[9]=m-u*c,e[2]=-r*o,e[6]=c,e[10]=r*l}else if(t.order==="ZYX"){let u=r*h,p=r*d,f=c*h,m=c*d;e[0]=l*h,e[4]=f*o-p,e[8]=u*o+m,e[1]=l*d,e[5]=m*o+u,e[9]=p*o-f,e[2]=-o,e[6]=c*l,e[10]=r*l}else if(t.order==="YZX"){let u=r*l,p=r*o,f=c*l,m=c*o;e[0]=l*h,e[4]=m-u*d,e[8]=f*d+p,e[1]=d,e[5]=r*h,e[9]=-c*h,e[2]=-o*h,e[6]=p*d+f,e[10]=u-m*d}else if(t.order==="XZY"){let u=r*l,p=r*o,f=c*l,m=c*o;e[0]=l*h,e[4]=-d,e[8]=o*h,e[1]=u*d+m,e[5]=r*h,e[9]=p*d-f,e[2]=f*d-p,e[6]=c*h,e[10]=m*d+u}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(_a,t,va)}lookAt(t,e,n){let i=this.elements;return Gt.subVectors(t,e),Gt.lengthSq()===0&&(Gt.z=1),Gt.normalize(),ge.crossVectors(n,Gt),ge.lengthSq()===0&&(Math.abs(n.z)===1?Gt.x+=1e-4:Gt.z+=1e-4,Gt.normalize(),ge.crossVectors(n,Gt)),ge.normalize(),Rn.crossVectors(Gt,ge),i[0]=ge.x,i[4]=Rn.x,i[8]=Gt.x,i[1]=ge.y,i[5]=Rn.y,i[9]=Gt.y,i[2]=ge.z,i[6]=Rn.z,i[10]=Gt.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,r=n[0],c=n[4],l=n[8],o=n[12],h=n[1],d=n[5],u=n[9],p=n[13],f=n[2],m=n[6],_=n[10],v=n[14],M=n[3],x=n[7],g=n[11],b=n[15],E=i[0],T=i[4],I=i[8],S=i[12],D=i[1],w=i[5],L=i[9],C=i[13],U=i[2],R=i[6],V=i[10],P=i[14],H=i[3],G=i[7],N=i[11],F=i[15];return s[0]=r*E+c*D+l*U+o*H,s[4]=r*T+c*w+l*R+o*G,s[8]=r*I+c*L+l*V+o*N,s[12]=r*S+c*C+l*P+o*F,s[1]=h*E+d*D+u*U+p*H,s[5]=h*T+d*w+u*R+p*G,s[9]=h*I+d*L+u*V+p*N,s[13]=h*S+d*C+u*P+p*F,s[2]=f*E+m*D+_*U+v*H,s[6]=f*T+m*w+_*R+v*G,s[10]=f*I+m*L+_*V+v*N,s[14]=f*S+m*C+_*P+v*F,s[3]=M*E+x*D+g*U+b*H,s[7]=M*T+x*w+g*R+b*G,s[11]=M*I+x*L+g*V+b*N,s[15]=M*S+x*C+g*P+b*F,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],s=t[12],r=t[1],c=t[5],l=t[9],o=t[13],h=t[2],d=t[6],u=t[10],p=t[14],f=t[3],m=t[7],_=t[11],v=t[15],M=l*p-o*u,x=c*p-o*d,g=c*u-l*d,b=r*p-o*h,E=r*u-l*h,T=r*d-c*h;return e*(m*M-_*x+v*g)-n*(f*M-_*b+v*E)+i*(f*x-m*b+v*T)-s*(f*g-m*E+_*T)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],s=t[1],r=t[5],c=t[9],l=t[2],o=t[6],h=t[10];return e*(r*h-c*o)-n*(s*h-c*l)+i*(s*o-r*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],r=t[4],c=t[5],l=t[6],o=t[7],h=t[8],d=t[9],u=t[10],p=t[11],f=t[12],m=t[13],_=t[14],v=t[15],M=e*c-n*r,x=e*l-i*r,g=e*o-s*r,b=n*l-i*c,E=n*o-s*c,T=i*o-s*l,I=h*m-d*f,S=h*_-u*f,D=h*v-p*f,w=d*_-u*m,L=d*v-p*m,C=u*v-p*_,U=M*C-x*L+g*w+b*D-E*S+T*I;if(U===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let R=1/U;return t[0]=(c*C-l*L+o*w)*R,t[1]=(i*L-n*C-s*w)*R,t[2]=(m*T-_*E+v*b)*R,t[3]=(u*E-d*T-p*b)*R,t[4]=(l*D-r*C-o*S)*R,t[5]=(e*C-i*D+s*S)*R,t[6]=(_*g-f*T-v*x)*R,t[7]=(h*T-u*g+p*x)*R,t[8]=(r*L-c*D+o*I)*R,t[9]=(n*D-e*L-s*I)*R,t[10]=(f*E-m*g+v*M)*R,t[11]=(d*g-h*E-p*M)*R,t[12]=(c*S-r*w-l*I)*R,t[13]=(e*w-n*S+i*I)*R,t[14]=(m*x-f*b-_*M)*R,t[15]=(h*b-d*x+u*M)*R,this}scale(t){let e=this.elements,n=t.x,i=t.y,s=t.z;return e[0]*=n,e[4]*=i,e[8]*=s,e[1]*=n,e[5]*=i,e[9]*=s,e[2]*=n,e[6]*=i,e[10]*=s,e[3]*=n,e[7]*=i,e[11]*=s,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),s=1-n,r=t.x,c=t.y,l=t.z,o=s*r,h=s*c;return this.set(o*r+n,o*c-i*l,o*l+i*c,0,o*c+i*l,h*c+n,h*l-i*r,0,o*l-i*c,h*l+i*r,s*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,s,r){return this.set(1,n,s,0,t,1,r,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,s=e._x,r=e._y,c=e._z,l=e._w,o=s+s,h=r+r,d=c+c,u=s*o,p=s*h,f=s*d,m=r*h,_=r*d,v=c*d,M=l*o,x=l*h,g=l*d,b=n.x,E=n.y,T=n.z;return i[0]=(1-(m+v))*b,i[1]=(p+g)*b,i[2]=(f-x)*b,i[3]=0,i[4]=(p-g)*E,i[5]=(1-(u+v))*E,i[6]=(_+M)*E,i[7]=0,i[8]=(f+x)*T,i[9]=(_-M)*T,i[10]=(1-(u+m))*T,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let s=this.determinantAffine();if(s===0)return n.set(1,1,1),e.identity(),this;let r=Be.set(i[0],i[1],i[2]).length(),c=Be.set(i[4],i[5],i[6]).length(),l=Be.set(i[8],i[9],i[10]).length();s<0&&(r=-r),Qt.copy(this);let o=1/r,h=1/c,d=1/l;return Qt.elements[0]*=o,Qt.elements[1]*=o,Qt.elements[2]*=o,Qt.elements[4]*=h,Qt.elements[5]*=h,Qt.elements[6]*=h,Qt.elements[8]*=d,Qt.elements[9]*=d,Qt.elements[10]*=d,e.setFromRotationMatrix(Qt),n.x=r,n.y=c,n.z=l,this}makePerspective(t,e,n,i,s,r,c=hn,l=!1){let o=this.elements,h=2*s/(e-t),d=2*s/(n-i),u=(e+t)/(e-t),p=(n+i)/(n-i),f,m;if(l)f=s/(r-s),m=r*s/(r-s);else if(c===hn)f=-(r+s)/(r-s),m=-2*r*s/(r-s);else if(c===Ki)f=-r/(r-s),m=-r*s/(r-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+c);return o[0]=h,o[4]=0,o[8]=u,o[12]=0,o[1]=0,o[5]=d,o[9]=p,o[13]=0,o[2]=0,o[6]=0,o[10]=f,o[14]=m,o[3]=0,o[7]=0,o[11]=-1,o[15]=0,this}makeOrthographic(t,e,n,i,s,r,c=hn,l=!1){let o=this.elements,h=2/(e-t),d=2/(n-i),u=-(e+t)/(e-t),p=-(n+i)/(n-i),f,m;if(l)f=1/(r-s),m=r/(r-s);else if(c===hn)f=-2/(r-s),m=-(r+s)/(r-s);else if(c===Ki)f=-1/(r-s),m=-s/(r-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+c);return o[0]=h,o[4]=0,o[8]=0,o[12]=u,o[1]=0,o[5]=d,o[9]=0,o[13]=p,o[2]=0,o[6]=0,o[10]=f,o[14]=m,o[3]=0,o[7]=0,o[11]=0,o[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Be=new W,Qt=new Rt,_a=new W(0,0,0),va=new W(1,1,1),ge=new W,Rn=new W,Gt=new W,Xs=new Rt,qs=new Kt,Me=class a{constructor(t=0,e=0,n=0,i=a.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,s=i[0],r=i[4],c=i[8],l=i[1],o=i[5],h=i[9],d=i[2],u=i[6],p=i[10];switch(e){case"XYZ":this._y=Math.asin(nt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-r,s)):(this._x=Math.atan2(u,o),this._z=0);break;case"YXZ":this._x=Math.asin(-nt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(c,p),this._z=Math.atan2(l,o)):(this._y=Math.atan2(-d,s),this._z=0);break;case"ZXY":this._x=Math.asin(nt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-d,p),this._z=Math.atan2(-r,o)):(this._y=0,this._z=Math.atan2(l,s));break;case"ZYX":this._y=Math.asin(-nt(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(u,p),this._z=Math.atan2(l,s)):(this._x=0,this._z=Math.atan2(-r,o));break;case"YZX":this._z=Math.asin(nt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,o),this._y=Math.atan2(-d,s)):(this._x=0,this._y=Math.atan2(c,p));break;case"XZY":this._z=Math.asin(-nt(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(u,o),this._y=Math.atan2(c,s)):(this._x=Math.atan2(-h,p),this._y=0);break;default:St("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Xs.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Xs,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return qs.setFromEuler(this),this.setFromQuaternion(qs,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Me.DEFAULT_ORDER="XYZ";qn=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},ya=0,Ys=new W,ke=new Kt,re=new Rt,Cn=new W,rn=new W,Ma=new W,ba=new Kt,Zs=new W(1,0,0),Js=new W(0,1,0),Ks=new W(0,0,1),$s={type:"added"},Sa={type:"removed"},ze={type:"childadded",child:null},Ei={type:"childremoved",child:null},Ti=!0,Ai=!0,fn=class a extends ye{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ya++}),this.uuid=yn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=a.DEFAULT_UP.clone();let t=new W,e=new Me,n=new Kt,i=new W(1,1,1);function s(){n.setFromEuler(e,!1)}function r(){e.setFromQuaternion(n,void 0,!1)}e._onChange(s),n._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Rt},normalMatrix:{value:new tt}}),this.matrix=new Rt,this.matrixWorld=new Rt,this.matrixAutoUpdate=Ti,this.matrixWorldAutoUpdate=Ai,this.matrixWorldNeedsUpdate=!1,this.layers=new qn,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return ke.setFromAxisAngle(t,e),this.quaternion.multiply(ke),this}rotateOnWorldAxis(t,e){return ke.setFromAxisAngle(t,e),this.quaternion.premultiply(ke),this}rotateX(t){return this.rotateOnAxis(Zs,t)}rotateY(t){return this.rotateOnAxis(Js,t)}rotateZ(t){return this.rotateOnAxis(Ks,t)}translateOnAxis(t,e){return Ys.copy(t).applyQuaternion(this.quaternion),this.position.add(Ys.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Zs,t)}translateY(t){return this.translateOnAxis(Js,t)}translateZ(t){return this.translateOnAxis(Ks,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(re.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Cn.copy(t):Cn.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),rn.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?re.lookAt(rn,Cn,this.up):re.lookAt(Cn,rn,this.up),this.quaternion.setFromRotationMatrix(re),i&&(re.extractRotation(i.matrixWorld),ke.setFromRotationMatrix(re),this.quaternion.premultiply(ke.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(pt("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent($s),ze.child=t,this.dispatchEvent(ze),ze.child=null):pt("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Sa),Ei.child=t,this.dispatchEvent(Ei),Ei.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),re.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),re.multiply(t.parent.matrixWorld)),t.applyMatrix4(re),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent($s),ze.child=t,this.dispatchEvent(ze),ze.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let r=this.children[n].getObjectByProperty(t,e);if(r!==void 0)return r}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let s=0,r=i.length;s<r;s++)i[s].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(rn,t,Ma),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(rn,ba,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,s=this.matrix.elements;s[12]+=e-s[0]*e-s[4]*n-s[8]*i,s[13]+=n-s[1]*e-s[5]*n-s[9]*i,s[14]+=i-s[2]*e-s[6]*n-s[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let s=this.children;for(let r=0,c=s.length;r<c;r++)s[r].updateWorldMatrix(!1,!0,n)}return n}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,i.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(i.count=this.count),this.isInstancedMesh&&(i.type="InstancedMesh",i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(i.morphTexture=this.morphTexture.toJSON(t))),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(c=>({...c,boundingBox:c.boundingBox?c.boundingBox.toJSON():void 0,boundingSphere:c.boundingSphere?c.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(c=>({...c})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function s(c,l){return c[l.uuid]===void 0&&(c[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=s(t.geometries,this.geometry);let c=this.geometry.parameters;if(c!==void 0&&c.shapes!==void 0){let l=c.shapes;if(Array.isArray(l))for(let o=0,h=l.length;o<h;o++){let d=l[o];s(t.shapes,d)}else s(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let c=[];for(let l=0,o=this.material.length;l<o;l++)c.push(s(t.materials,this.material[l]));i.material=c}else i.material=s(t.materials,this.material);if(this.children.length>0){i.children=[];for(let c=0;c<this.children.length;c++)i.children.push(this.children[c].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let c=0;c<this.animations.length;c++){let l=this.animations[c];i.animations.push(s(t.animations,l))}}if(e){let c=r(t.geometries),l=r(t.materials),o=r(t.textures),h=r(t.images),d=r(t.shapes),u=r(t.skeletons),p=r(t.animations),f=r(t.nodes);c.length>0&&(n.geometries=c),l.length>0&&(n.materials=l),o.length>0&&(n.textures=o),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),u.length>0&&(n.skeletons=u),p.length>0&&(n.animations=p),f.length>0&&(n.nodes=f)}return n.object=i,n;function r(c){let l=[];for(let o in c){let h=c[o];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return ve('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Ti}static set DEFAULT_MATRIX_AUTO_UPDATE(t){ve('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Ti=t}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return ve('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Ai}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(t){ve('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Ai=t}};fn.DEFAULT_UP=new W(0,1,0);mr={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},te={h:0,s:0,l:0},Pe={h:0,s:0,l:0};gt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Jt){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Zt.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=Zt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Zt.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=Zt.workingColorSpace){if(t=da(t,1),e=nt(e,0,1),n=nt(n,0,1),e===0)this.r=this.g=this.b=n;else{let s=n<=.5?n*(1+e):n+e-n*e,r=2*n-s;this.r=Ri(r,s,t+1/3),this.g=Ri(r,s,t),this.b=Ri(r,s,t-1/3)}return Zt.colorSpaceToWorking(this,i),this}setStyle(t,e=Jt){function n(s){s!==void 0&&parseFloat(s)<1&&St("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let s,r=i[1],c=i[2];switch(r){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(c))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,e);if(s=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(c))return n(s[4]),this.setRGB(Math.min(100,parseFloat(s[1]))/100,Math.min(100,parseFloat(s[2]))/100,Math.min(100,parseFloat(s[3]))/100,e);break;case"hsl":case"hsla":if(s=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(c))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,e);break;default:St("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let s=i[1],r=s.length;if(r===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,e);if(r===6)return this.setHex(parseInt(s,16),e);St("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Jt){let n=mr[t.toLowerCase()];return n!==void 0?this.setHex(n,e):St("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=le(t.r),this.g=le(t.g),this.b=le(t.b),this}copyLinearToSRGB(t){return this.r=qe(t.r),this.g=qe(t.g),this.b=qe(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Jt){return Zt.workingToColorSpace(It.copy(this),t),Math.round(nt(It.r*255,0,255))*65536+Math.round(nt(It.g*255,0,255))*256+Math.round(nt(It.b*255,0,255))}getHexString(t=Jt){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Zt.workingColorSpace){Zt.workingToColorSpace(It.copy(this),e);let n=It.r,i=It.g,s=It.b,r=Math.max(n,i,s),c=Math.min(n,i,s),l,o,h=(c+r)/2;if(c===r)l=0,o=0;else{let d=r-c;switch(o=h<=.5?d/(r+c):d/(2-r-c),r){case n:l=(i-s)/d+(i<s?6:0);break;case i:l=(s-n)/d+2;break;case s:l=(n-i)/d+4;break}l/=6}return t.h=l,t.s=o,t.l=h,t}getRGB(t,e=Zt.workingColorSpace){return Zt.workingToColorSpace(It.copy(this),e),t.r=It.r,t.g=It.g,t.b=It.b,t}getStyle(t=Jt){Zt.workingToColorSpace(It.copy(this),t);let e=It.r,n=It.g,i=It.b;return t!==Jt?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(te),this.setHSL(te.h+t,te.s+e,te.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(te),t.getHSL(Pe),te.s===0&&(te.h=Pe.h),Pe.s===0&&(Pe.h=te.h);let n=yi(te.h,Pe.h,e),i=yi(te.s,Pe.s,e),s=yi(te.l,Pe.l,e);return this.setHSL(n,i,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,s=t.elements;return this.r=s[0]*e+s[3]*n+s[6]*i,this.g=s[1]*e+s[4]*n+s[7]*i,this.b=s[2]*e+s[5]*n+s[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},It=new gt;gt.NAMES=mr;ce=class{constructor(t=new W(1/0,1/0,1/0),e=new W(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(ee.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(ee.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=ee.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let s=n.getAttribute("position");if(e===!0&&s!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let r=0,c=s.count;r<c;r++)t.isMesh===!0?t.getVertexPosition(r,ee):ee.fromBufferAttribute(s,r),ee.applyMatrix4(t.matrixWorld),this.expandByPoint(ee);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Pn.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Pn.copy(n.boundingBox)),Pn.applyMatrix4(t.matrixWorld),this.union(Pn)}let i=t.children;for(let s=0,r=i.length;s<r;s++)this.expandByObject(i[s],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return t.isEmpty()?!1:(this.clampPoint(t.center,ee),ee.distanceToSquared(t.center)<=t.radius*t.radius)}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty()||(this.getCenter(an),Ln.subVectors(this.max,an),He.subVectors(t.a,an),Ge.subVectors(t.b,an),Ve.subVectors(t.c,an),!Ci(wa,He,Ge,Ve,Ln)))return!1;xe.subVectors(Ge,He),_e.subVectors(Ve,Ge),Le.subVectors(He,Ve);let e=[0,-xe.z,xe.y,0,-_e.z,_e.y,0,-Le.z,Le.y,xe.z,0,-xe.x,_e.z,0,-_e.x,Le.z,0,-Le.x,-xe.y,xe.x,0,-_e.y,_e.x,0,-Le.y,Le.x,0];return Ci(e,He,Ge,Ve,Ln)?(In.crossVectors(xe,_e),e=[In.x,In.y,In.z],Ci(e,He,Ge,Ve,Ln)):!1}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,ee).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(ee).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(ae[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),ae[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),ae[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),ae[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),ae[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),ae[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),ae[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),ae[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(ae),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},ae=[new W,new W,new W,new W,new W,new W,new W,new W],ee=new W,Pn=new ce,He=new W,Ge=new W,Ve=new W,xe=new W,_e=new W,Le=new W,an=new W,Ln=new W,In=new W,Ie=new W,wa=[1,0,0,0,1,0,0,0,1];wt=new W,Dn=new vt,Ea=0,Dt=class extends ye{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Ea++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=fr,this.updateRanges=[],this.gpuType=ur,this.version=0,this._normalizationScale=t!==void 0?fs(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,s=this.itemSize;i<s;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Dn.fromBufferAttribute(this,e),Dn.applyMatrix3(t),this.setXY(e,Dn.x,Dn.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)wt.fromBufferAttribute(this,e),wt.applyMatrix3(t),this.setXYZ(e,wt.x,wt.y,wt.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)wt.fromBufferAttribute(this,e),wt.applyMatrix4(t),this.setXYZ(e,wt.x,wt.y,wt.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)wt.fromBufferAttribute(this,e),wt.applyNormalMatrix(t),this.setXYZ(e,wt.x,wt.y,wt.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)wt.fromBufferAttribute(this,e),wt.transformDirection(t),this.setXYZ(e,wt.x,wt.y,wt.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):fa(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):pa(t,this.array)}},he=class extends Dt{constructor(t,e,n){super(new Uint16Array(t),e,n)}},Yn=class extends Dt{constructor(t,e,n){super(new Uint32Array(t),e,n)}},mt=class extends Dt{constructor(t,e,n){super(new Float32Array(t),e,n)}},Ta=new ce,on=new W,Pi=new W,pn=class{constructor(t=new W,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Ta.setFromPoints(t).getCenter(n);let i=0;for(let s=0,r=t.length;s<r;s++)i=Math.max(i,n.distanceToSquared(t[s]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return this.radius>=0&&t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){if(this.isEmpty()||t.isEmpty())return!1;let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;on.subVectors(t,this.center);let e=on.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(on,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Pi.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(on.copy(t.center).add(Pi)),this.expandByPoint(on.copy(t.center).sub(Pi))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},Aa=0,Yt=new Rt,Li=new fn,We=new W,Vt=new ce,ln=new ce,ie=new W,Nn=new W,Fn=new W,Ut=class a extends ye{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Aa++}),this.uuid=yn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(oa(t)?Yn:he)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let s=new tt().getNormalMatrix(t);n.applyNormalMatrix(s),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Yt.makeRotationFromQuaternion(t),this.applyMatrix4(Yt),this}rotateX(t){return Yt.makeRotationX(t),this.applyMatrix4(Yt),this}rotateY(t){return Yt.makeRotationY(t),this.applyMatrix4(Yt),this}rotateZ(t){return Yt.makeRotationZ(t),this.applyMatrix4(Yt),this}translate(t,e,n){return Yt.makeTranslation(t,e,n),this.applyMatrix4(Yt),this}scale(t,e,n){return Yt.makeScale(t,e,n),this.applyMatrix4(Yt),this}lookAt(t){return Li.lookAt(t),Li.updateMatrix(),this.applyMatrix4(Li.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(We).negate(),this.translate(We.x,We.y,We.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,s=t.length;i<s;i++){let r=t[i];n.push(r.x,r.y,r.z||0)}this.setAttribute("position",new mt(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let s=t[i];e.setXYZ(i,s.x,s.y,s.z||0)}t.length>e.count&&St("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ce);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){pt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new W(-1/0,-1/0,-1/0),new W(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let s=e[n];Vt.setFromBufferAttribute(s),this.morphTargetsRelative?(Nn.addVectors(this.boundingBox.min,Vt.min),Fn.addVectors(this.boundingBox.max,Vt.max),this.boundingBox.expandByPoint(Nn),this.boundingBox.expandByPoint(Fn)):(this.boundingBox.expandByPoint(Vt.min),this.boundingBox.expandByPoint(Vt.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&pt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new pn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){pt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new W,1/0);return}if(t){let n=this.boundingSphere.center;if(Vt.setFromBufferAttribute(t),e)for(let s=0,r=e.length;s<r;s++){let c=e[s];ln.setFromBufferAttribute(c),this.morphTargetsRelative?(Nn.addVectors(Vt.min,ln.min),Fn.addVectors(Vt.max,ln.max),Vt.expandByPoint(Nn),Vt.expandByPoint(Fn)):(Vt.expandByPoint(ln.min),Vt.expandByPoint(ln.max))}Vt.getCenter(n);let i=0;for(let s=0,r=t.count;s<r;s++)ie.fromBufferAttribute(t,s),i=Math.max(i,n.distanceToSquared(ie));if(e)for(let s=0,r=e.length;s<r;s++){let c=e[s],l=this.morphTargetsRelative;for(let o=0,h=c.count;o<h;o++)ie.fromBufferAttribute(c,o),l&&(We.fromBufferAttribute(t,o),ie.add(We)),i=Math.max(i,n.distanceToSquared(ie))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&pt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){pt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,s=e.uv,r=this.getAttribute("tangent");(r===void 0||r.count!==n.count)&&(r=new Dt(new Float32Array(4*n.count),4),this.setAttribute("tangent",r));let c=[],l=[],o=new Uint8Array(n.count);for(let S=0;S<n.count;S++)c[S]=new W,l[S]=new W;let h=new W,d=new W,u=new W,p=new vt,f=new vt,m=new vt,_=new W,v=new W;function M(S,D,w){o[S]=o[D]=o[w]=1,h.fromBufferAttribute(n,S),d.fromBufferAttribute(n,D),u.fromBufferAttribute(n,w),p.fromBufferAttribute(s,S),f.fromBufferAttribute(s,D),m.fromBufferAttribute(s,w),d.sub(h),u.sub(h),f.sub(p),m.sub(p);let L=1/(f.x*m.y-m.x*f.y);isFinite(L)&&(_.copy(d).multiplyScalar(m.y).addScaledVector(u,-f.y).multiplyScalar(L),v.copy(u).multiplyScalar(f.x).addScaledVector(d,-m.x).multiplyScalar(L),c[S].add(_),c[D].add(_),c[w].add(_),l[S].add(v),l[D].add(v),l[w].add(v))}let x=this.groups;x.length===0&&(x=[{start:0,count:t.count}]);for(let S=0,D=x.length;S<D;++S){let w=x[S],L=w.start,C=w.count;for(let U=L,R=Math.min(t.count,L+C);U<R;U+=3)M(t.getX(U+0),t.getX(U+1),t.getX(U+2))}let g=new W,b=new W,E=new W,T=new W;function I(S){E.fromBufferAttribute(i,S),T.copy(E);let D=c[S];g.copy(D),g.sub(E.multiplyScalar(E.dot(D))).normalize(),g.lengthSq()===0&&(Math.abs(T.x)<.9?g.set(1,0,0):g.set(0,1,0),g.crossVectors(T,g).normalize()),b.crossVectors(T,D);let L=b.dot(l[S])<0?-1:1;r.setXYZW(S,g.x,g.y,g.z,L)}for(let S=0,D=n.count;S<D;++S)o[S]&&I(S);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new Dt(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let u=0,p=n.count;u<p;u++)n.setXYZ(u,0,0,0);let i=new W,s=new W,r=new W,c=new W,l=new W,o=new W,h=new W,d=new W;if(t)for(let u=0,p=t.count;u<p;u+=3){let f=t.getX(u+0),m=t.getX(u+1),_=t.getX(u+2);i.fromBufferAttribute(e,f),s.fromBufferAttribute(e,m),r.fromBufferAttribute(e,_),h.subVectors(r,s),d.subVectors(i,s),h.cross(d),c.fromBufferAttribute(n,f),l.fromBufferAttribute(n,m),o.fromBufferAttribute(n,_),c.add(h),l.add(h),o.add(h),n.setXYZ(f,c.x,c.y,c.z),n.setXYZ(m,l.x,l.y,l.z),n.setXYZ(_,o.x,o.y,o.z)}else for(let u=0,p=e.count;u<p;u+=3)i.fromBufferAttribute(e,u+0),s.fromBufferAttribute(e,u+1),r.fromBufferAttribute(e,u+2),h.subVectors(r,s),d.subVectors(i,s),h.cross(d),n.setXYZ(u+0,h.x,h.y,h.z),n.setXYZ(u+1,h.x,h.y,h.z),n.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)ie.fromBufferAttribute(t,e),ie.normalize(),t.setXYZ(e,ie.x,ie.y,ie.z)}toNonIndexed(){function t(c,l){let o=c.array,h=c.itemSize,d=c.normalized,u=new o.constructor(l.length*h),p=0,f=0;for(let m=0,_=l.length;m<_;m++){c.isInterleavedBufferAttribute?p=l[m]*c.data.stride+c.offset:p=l[m]*h;for(let v=0;v<h;v++)u[f++]=o[p++]}return new Dt(u,h,d)}if(this.index===null)return St("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new a,n=this.index.array,i=this.attributes;for(let c in i){let l=i[c],o=t(l,n);e.setAttribute(c,o)}let s=this.morphAttributes;for(let c in s){let l=[],o=s[c];for(let h=0,d=o.length;h<d;h++){let u=o[h],p=t(u,n);l.push(p)}e.morphAttributes[c]=l}e.morphTargetsRelative=this.morphTargetsRelative;let r=this.groups;for(let c=0,l=r.length;c<l;c++){let o=r[c];e.addGroup(o.start,o.count,o.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let o in l)l[o]!==void 0&&(t[o]=l[o]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let o=n[l];t.data.attributes[l]=o.toJSON(t.data)}let i={},s=!1;for(let l in this.morphAttributes){let o=this.morphAttributes[l],h=[];for(let d=0,u=o.length;d<u;d++){let p=o[d];h.push(p.toJSON(t.data))}h.length>0&&(i[l]=h,s=!0)}s&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let r=this.groups;r.length>0&&(t.data.groups=JSON.parse(JSON.stringify(r)));let c=this.boundingSphere;return c!==null&&(t.data.boundingSphere=c.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let o in i){let h=i[o];this.setAttribute(o,h.clone(e))}let s=t.morphAttributes;for(let o in s){let h=[],d=s[o];for(let u=0,p=d.length;u<p;u++)h.push(d[u].clone(e));this.morphAttributes[o]=h}this.morphTargetsRelative=t.morphTargetsRelative;let r=t.groups;for(let o=0,h=r.length;o<h;o++){let d=r[o];this.addGroup(d.start,d.count,d.materialIndex)}let c=t.boundingBox;c!==null&&(this.boundingBox=c.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},Ii=new W,Ra=new W,Ca=new tt,Zn=class{constructor(t=new W(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let i=Ii.subVectors(n,e).cross(Ra.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let i=t.delta(Ii),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return n===!0&&(r<0||r>1)?null:e.copy(t.start).addScaledVector(i,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||Ca.getNormalMatrix(t),i=this.coplanarPoint(Ii).applyMatrix4(t),s=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(s),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},Pa=0,Ze=class extends ye{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Pa++}),this.uuid=yn(),this.name="",this.type="Material",this.blending=rr,this.side=ts,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=ar,this.blendDst=ns,this.blendEquation=es,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new gt(0,0,0),this.blendAlpha=0,this.depthFunc=Hn,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=dr,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=zn,this.stencilZFail=zn,this.stencilZPass=zn,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){St(`Material: parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){St(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector2&&n&&n.isVector2||i&&i.isEuler&&n&&n.isEuler||i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(s=>s.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(s){let r=[];for(let c in s){let l=s[c];delete l.metadata,r.push(l)}return r}if(e){let s=i(t.textures),r=i(t.images);s.length>0&&(n.textures=s),r.length>0&&(n.images=r)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new gt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance===null?1/0:t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new Zn().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new vt().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new vt().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let i=e.length;n=new Array(i);for(let s=0;s!==i;++s)n[s]=e[s].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},mn=class a extends Ut{constructor(t=1,e=1,n=1,i=1,s=1,r=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:s,depthSegments:r};let c=this;i=Math.floor(i),s=Math.floor(s),r=Math.floor(r);let l=[],o=[],h=[],d=[],u=0,p=0;f("z","y","x",-1,-1,n,e,t,r,s,0),f("z","y","x",1,-1,n,e,-t,r,s,1),f("x","z","y",1,1,t,n,e,i,r,2),f("x","z","y",1,-1,t,n,-e,i,r,3),f("x","y","z",1,-1,t,e,n,i,s,4),f("x","y","z",-1,-1,t,e,-n,i,s,5),this.setIndex(l),this.setAttribute("position",new mt(o,3)),this.setAttribute("normal",new mt(h,3)),this.setAttribute("uv",new mt(d,2));function f(m,_,v,M,x,g,b,E,T,I,S){let D=g/T,w=b/I,L=g/2,C=b/2,U=E/2,R=T+1,V=I+1,P=0,H=0,G=new W;for(let N=0;N<V;N++){let F=N*w-C;for(let A=0;A<R;A++){let O=A*D-L;G[m]=O*M,G[_]=F*x,G[v]=U,o.push(G.x,G.y,G.z),G[m]=0,G[_]=0,G[v]=E>0?1:-1,h.push(G.x,G.y,G.z),d.push(A/T),d.push(1-N/I),P+=1}}for(let N=0;N<I;N++)for(let F=0;F<T;F++){let A=u+F+R*N,O=u+F+R*(N+1),q=u+(F+1)+R*(N+1),Y=u+(F+1)+R*N;l.push(A,O,Y),l.push(O,q,Y),H+=6}c.addGroup(p,H,S),p+=H,u+=P}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new a(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Jn=class a extends Ut{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};let s=[],r=[];c(i),o(n),h(),this.setAttribute("position",new mt(s,3)),this.setAttribute("normal",new mt(s.slice(),3)),this.setAttribute("uv",new mt(r,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function c(M){let x=new W,g=new W,b=new W;for(let E=0;E<e.length;E+=3)p(e[E+0],x),p(e[E+1],g),p(e[E+2],b),l(x,g,b,M)}function l(M,x,g,b){let E=b+1,T=[];for(let I=0;I<=E;I++){T[I]=[];let S=M.clone().lerp(g,I/E),D=x.clone().lerp(g,I/E),w=E-I;for(let L=0;L<=w;L++)L===0&&I===E?T[I][L]=S:T[I][L]=S.clone().lerp(D,L/w)}for(let I=0;I<E;I++)for(let S=0;S<2*(E-I)-1;S++){let D=Math.floor(S/2);S%2===0?(u(T[I][D+1]),u(T[I+1][D]),u(T[I][D])):(u(T[I][D+1]),u(T[I+1][D+1]),u(T[I+1][D]))}}function o(M){let x=new W;for(let g=0;g<s.length;g+=3)x.x=s[g+0],x.y=s[g+1],x.z=s[g+2],x.normalize().multiplyScalar(M),s[g+0]=x.x,s[g+1]=x.y,s[g+2]=x.z}function h(){let M=new W;for(let x=0;x<s.length;x+=3){M.x=s[x+0],M.y=s[x+1],M.z=s[x+2];let g=_(M)/2/Math.PI+.5,b=v(M)/Math.PI+.5;r.push(g,1-b)}f(),d()}function d(){for(let M=0;M<r.length;M+=6){let x=r[M+0],g=r[M+2],b=r[M+4],E=Math.max(x,g,b),T=Math.min(x,g,b);E>.9&&T<.1&&(x<.2&&(r[M+0]+=1),g<.2&&(r[M+2]+=1),b<.2&&(r[M+4]+=1))}}function u(M){s.push(M.x,M.y,M.z)}function p(M,x){let g=M*3;x.x=t[g+0],x.y=t[g+1],x.z=t[g+2]}function f(){let M=new W,x=new W,g=new W,b=new W,E=new vt,T=new vt,I=new vt;for(let S=0,D=0;S<s.length;S+=9,D+=6){M.set(s[S+0],s[S+1],s[S+2]),x.set(s[S+3],s[S+4],s[S+5]),g.set(s[S+6],s[S+7],s[S+8]),E.set(r[D+0],r[D+1]),T.set(r[D+2],r[D+3]),I.set(r[D+4],r[D+5]),b.copy(M).add(x).add(g).divideScalar(3);let w=_(b);m(E,D+0,M,w),m(T,D+2,x,w),m(I,D+4,g,w)}}function m(M,x,g,b){b<0&&M.x===1&&(r[x]=M.x-1),g.x===0&&g.z===0&&(r[x]=b/2/Math.PI+.5)}function _(M){return Math.atan2(M.z,-M.x)}function v(M){return Math.atan2(-M.y,Math.sqrt(M.x*M.x+M.z*M.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new a(t.vertices,t.indices,t.radius,t.detail)}},Kn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){St("Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,i=this.getPoint(0),s=0;e.push(0);for(let r=1;r<=t;r++)n=this.getPoint(r/t),s+=n.distanceTo(i),e.push(s),i=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),i=0,s=n.length,r;e?r=e:r=t*n[s-1];let c=0,l=s-1,o;for(;c<=l;)if(i=Math.floor(c+(l-c)/2),o=n[i]-r,o<0)c=i+1;else if(o>0)l=i-1;else{l=i;break}if(i=l,n[i]===r)return i/(s-1);let h=n[i],u=n[i+1]-h,p=(r-h)/u;return(i+p)/(s-1)}getTangent(t,e){let i=t-1e-4,s=t+1e-4;i<0&&(i=0),s>1&&(s=1);let r=this.getPoint(i),c=this.getPoint(s),l=e||(r.isVector2?new vt:new W);return l.copy(c).sub(r).normalize(),l}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new W,i=[],s=[],r=[],c=new W,l=new Rt;for(let p=0;p<=t;p++){let f=p/t;i[p]=this.getTangentAt(f,new W)}s[0]=new W,r[0]=new W;let o=Number.MAX_VALUE,h=Math.abs(i[0].x),d=Math.abs(i[0].y),u=Math.abs(i[0].z);h<=o&&(o=h,n.set(1,0,0)),d<=o&&(o=d,n.set(0,1,0)),u<=o&&n.set(0,0,1),c.crossVectors(i[0],n).normalize(),s[0].crossVectors(i[0],c),r[0].crossVectors(i[0],s[0]);for(let p=1;p<=t;p++){if(s[p]=s[p-1].clone(),r[p]=r[p-1].clone(),c.crossVectors(i[p-1],i[p]),c.length()>Number.EPSILON){c.normalize();let f=Math.acos(nt(i[p-1].dot(i[p]),-1,1));s[p].applyMatrix4(l.makeRotationAxis(c,f))}r[p].crossVectors(i[p],s[p])}if(e===!0){let p=Math.acos(nt(s[0].dot(s[t]),-1,1));p/=t,i[0].dot(c.crossVectors(s[0],s[t]))>0&&(p=-p);for(let f=1;f<=t;f++)s[f].applyMatrix4(l.makeRotationAxis(i[f],p*f)),r[f].crossVectors(i[f],s[f])}return{tangents:i,normals:s,binormals:r}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};js=new W,Qs=new W,Di=new ps,Ni=new ps,Fi=new ps,gn=class extends Kn{constructor(t=[],e=!1,n="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=i}getPoint(t,e=new W){let n=e,i=this.points,s=i.length,r=(s-(this.closed?0:1))*t,c=Math.floor(r),l=r-c;this.closed?c+=c>0?0:(Math.floor(Math.abs(c)/s)+1)*s:l===0&&c===s-1&&(c=s-2,l=1);let o,h;this.closed||c>0?o=i[(c-1)%s]:(Qs.subVectors(i[0],i[1]).add(i[0]),o=Qs);let d=i[c%s],u=i[(c+1)%s];if(this.closed||c+2<s?h=i[(c+2)%s]:(js.subVectors(i[s-1],i[s-2]).add(i[s-1]),h=js),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,f=Math.pow(o.distanceToSquared(d),p),m=Math.pow(d.distanceToSquared(u),p),_=Math.pow(u.distanceToSquared(h),p);m<1e-4&&(m=1),f<1e-4&&(f=m),_<1e-4&&(_=m),Di.initNonuniformCatmullRom(o.x,d.x,u.x,h.x,f,m,_),Ni.initNonuniformCatmullRom(o.y,d.y,u.y,h.y,f,m,_),Fi.initNonuniformCatmullRom(o.z,d.z,u.z,h.z,f,m,_)}else this.curveType==="catmullrom"&&(Di.initCatmullRom(o.x,d.x,u.x,h.x,this.tension),Ni.initCatmullRom(o.y,d.y,u.y,h.y,this.tension),Fi.initCatmullRom(o.z,d.z,u.z,h.z,this.tension));return n.set(Di.calc(l),Ni.calc(l),Fi.calc(l)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(i.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let i=this.points[e];t.points.push(i.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(new W().fromArray(i))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}},Ne=class a extends Jn{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,s,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new a(t.radius,t.detail)}};be=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],s=e[n-1];n:{t:{let r;e:{i:if(!(t<i)){for(let c=n+2;;){if(i===void 0){if(t<s)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===c)break;if(s=i,i=e[++n],t<i)break t}r=e.length;break e}if(!(t>=s)){let c=e[1];t<c&&(n=2,s=c);for(let l=n-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=s,s=e[--n-1],t>=s)break t}r=n,n=0;break e}break n}for(;n<r;){let c=n+r>>>1;t<e[c]?r=c:n=c+1}if(i=e[n],s=e[n-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,s,i)}return this.interpolate_(n,s,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,s=t*i;for(let r=0;r!==i;++r)e[r]=n[s+r];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},$n=class extends be{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Xi,endingEnd:Xi}}intervalChanged_(t,e,n){let i=this.parameterPositions,s=t-2,r=t+1,c=i[s],l=i[r];if(c===void 0)switch(this.getSettings_().endingStart){case qi:s=t,c=2*e-n;break;case Yi:s=i.length-2,c=e+i[s]-i[s+1];break;default:s=t,c=n}if(l===void 0)switch(this.getSettings_().endingEnd){case qi:r=t,l=2*n-e;break;case Yi:r=1,l=n+i[1]-i[0];break;default:r=t-1,l=e}let o=(n-e)*.5,h=this.valueSize;this._weightPrev=o/(e-c),this._weightNext=o/(l-n),this._offsetPrev=s*h,this._offsetNext=r*h}interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=t*c,o=l-c,h=this._offsetPrev,d=this._offsetNext,u=this._weightPrev,p=this._weightNext,f=(n-e)/(i-e),m=f*f,_=m*f,v=-u*_+2*u*m-u*f,M=(1+u)*_+(-1.5-2*u)*m+(-.5+u)*f+1,x=(-1-p)*_+(1.5+p)*m+.5*f,g=p*_-p*m;for(let b=0;b!==c;++b)s[b]=v*r[h+b]+M*r[o+b]+x*r[l+b]+g*r[d+b];return s}},jn=class extends be{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=t*c,o=l-c,h=(n-e)/(i-e),d=1-h;for(let u=0;u!==c;++u)s[u]=r[o+u]*d+r[l+u]*h;return s}},Qn=class extends be{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},ti=class extends be{interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=t*c,o=l-c,h=this.inTangents,d=this.outTangents;if(!h||!d){let f=(n-e)/(i-e),m=1-f;for(let _=0;_!==c;++_)s[_]=r[o+_]*m+r[l+_]*f;return s}let u=c*2,p=t-1;for(let f=0;f!==c;++f){let m=r[o+f],_=r[l+f],v=p*u+f*2,M=d[v],x=d[v+1],g=t*u+f*2,b=h[g],E=h[g+1],T=Ia(n,e,M,b,i);s[f]=xr(T,m,x,E,_)}return s}};Wt=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Xe(e,this.TimeBufferType),this.values=Xe(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Xe(t.times,Array),values:Xe(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),Un(t.settings)&&(n.settings={inTangents:Xe(t.settings.inTangents,Array),outTangents:Xe(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Qn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new jn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new $n(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new ti(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case dn:e=this.InterpolantFactoryMethodDiscrete;break;case Gn:e=this.InterpolantFactoryMethodLinear;break;case Bn:e=this.InterpolantFactoryMethodSmooth;break;case Wi:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return St("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return dn;case this.InterpolantFactoryMethodLinear:return Gn;case this.InterpolantFactoryMethodSmooth:return Bn;case this.InterpolantFactoryMethodBezier:return Wi}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;Un(this.settings)&&(er(this.settings.inTangents,t),er(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;Un(this.settings)&&(nr(this.settings.inTangents,t),nr(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,s=0,r=i-1;for(;s!==i&&n[s]<t;)++s;for(;r!==-1&&n[r]>e;)--r;if(++r,s!==0||r!==i){s>=r&&(r=Math.max(r,1),s=r-1);let c=this.getValueSize();this.times=n.slice(s,r),this.values=this.values.slice(s*c,r*c)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(pt("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,s=n.length;s===0&&(pt("KeyframeTrack: Track is empty.",this),t=!1);let r=null;for(let c=0;c!==s;c++){let l=n[c];if(typeof l=="number"&&isNaN(l)){pt("KeyframeTrack: Time is not a valid number.",this,c,l),t=!1;break}if(r!==null&&r>l){pt("KeyframeTrack: Out of order keys.",this,c,l,r),t=!1;break}r=l}if(i!==void 0&&ca(i))for(let c=0,l=i.length;c!==l;++c){let o=i[c];if(isNaN(o)){pt("KeyframeTrack: Value is not a valid number.",this,c,o),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===Bn,s=t.length-1,r=1;for(let c=1;c<s;++c){let l=!1,o=t[c],h=t[c+1];if(o!==h&&(c!==1||o!==t[0]))if(i)l=!0;else{let d=c*n,u=d-n,p=d+n;for(let f=0;f!==n;++f){let m=e[d+f];if(m!==e[u+f]||m!==e[p+f]){l=!0;break}}}if(l){if(c!==r){t[r]=t[c];let d=c*n,u=r*n;for(let p=0;p!==n;++p)e[u+p]=e[d+p]}++r}}if(s>0){t[r]=t[s];for(let c=s*n,l=r*n,o=0;o!==n;++o)e[l+o]=e[c+o];++r}return r!==t.length?(this.times=t.slice(0,r),this.values=e.slice(0,r*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,Un(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};Wt.prototype.ValueTypeName="";Wt.prototype.TimeBufferType=Float32Array;Wt.prototype.ValueBufferType=Float32Array;Wt.prototype.DefaultInterpolation=Gn;Se=class extends Wt{constructor(t,e,n){super(t,e,n)}};Se.prototype.ValueTypeName="bool";Se.prototype.ValueBufferType=Array;Se.prototype.DefaultInterpolation=dn;Se.prototype.InterpolantFactoryMethodLinear=void 0;Se.prototype.InterpolantFactoryMethodSmooth=void 0;ei=class extends Wt{constructor(t,e,n,i){super(t,e,n,i)}};ei.prototype.ValueTypeName="color";ni=class extends Wt{constructor(t,e,n,i){super(t,e,n,i)}};ni.prototype.ValueTypeName="number";ii=class extends be{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=(n-e)/(i-e),o=t*c;for(let h=o+c;o!==h;o+=4)Kt.slerpFlat(s,0,r,o-c,r,o,l);return s}},xn=class extends Wt{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new ii(this.times,this.values,this.getValueSize(),t)}};xn.prototype.ValueTypeName="quaternion";xn.prototype.InterpolantFactoryMethodSmooth=void 0;we=class extends Wt{constructor(t,e,n){super(t,e,n)}};we.prototype.ValueTypeName="string";we.prototype.ValueBufferType=Array;we.prototype.DefaultInterpolation=dn;we.prototype.InterpolantFactoryMethodLinear=void 0;we.prototype.InterpolantFactoryMethodSmooth=void 0;si=class extends Wt{constructor(t,e,n,i){super(t,e,n,i)}};si.prototype.ValueTypeName="vector";ri=class{constructor(t,e,n){let i=this,s=!1,r=0,c=0,l,o=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){c++,s===!1&&i.onStart!==void 0&&i.onStart(h,r,c),s=!0},this.itemEnd=function(h){r++,i.onProgress!==void 0&&i.onProgress(h,r,c),r===c&&(s=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,d){return o.push(h,d),this},this.removeHandler=function(h){let d=o.indexOf(h);return d!==-1&&o.splice(d,2),this},this.getHandler=function(h){for(let d=0,u=o.length;d<u;d+=2){let p=o[d],f=o[d+1];if(p.global&&(p.lastIndex=0),p.test(h))return f}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},_r=new ri,ai=class{constructor(t){this.manager=t!==void 0?t:_r,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,s){n.load(t,i,e,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};ai.DEFAULT_MATERIAL_NAME="__DEFAULT";Fe=class extends Ut{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}},ms="\\[\\]\\.:\\/",Da=new RegExp("["+ms+"]","g"),gs="[^"+ms+"]",Na="[^"+ms.replace("\\.","")+"]",Fa=/((?:WC+[\/:])*)/.source.replace("WC",gs),Ua=/(WCOD+)?/.source.replace("WCOD",Na),Oa=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",gs),Ba=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",gs),ka=new RegExp("^"+Fa+Ua+Oa+Ba+"$"),za=["material","materials","bones","map"],On=["__proto__","constructor","prototype"],ji=class{constructor(t,e,n){let i=n||ft.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,s=n.length;i!==s;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},ft=class a{constructor(t,e,n){this.path=e,this.parsedPath=n||a.parseTrackName(e),this.node=a.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new a.Composite(t,e,n):new a(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Da,"")}static parseTrackName(t){let e=ka.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let s=n.nodeName.substring(i+1);za.indexOf(s)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=s)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(s){for(let r=0;r<s.length;r++){let c=s[r];if(c.name===e||c.uuid===e)return c;let l=n(c.children);if(l)return l}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,s=e.propertyIndex;if(t||(t=a.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){St("PropertyBinding: No target node found for track: "+this.path+".");return}if(On.includes(n)||On.includes(e.objectIndex)||On.includes(i)||On.includes(s)){pt("PropertyBinding: Can not bind to unsafe property for track: "+this.path+".");return}if(n){let o=e.objectIndex;switch(n){case"materials":if(!t.material){pt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){pt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){pt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===o){o=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){pt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){pt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){pt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(o!==void 0){if(t[o]===void 0){pt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[o]}}let r=t[i];if(r===void 0){let o=e.nodeName;pt("PropertyBinding: Trying to update property for track: "+o+"."+i+" but it wasn't found.",t);return}let c=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?c=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(c=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(s!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){pt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){pt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[s]!==void 0&&(s=t.morphTargetDictionary[s])}if(r[s]===void 0){pt("PropertyBinding: Trying to update property index for track: "+this.path+" but it wasn't found.",t);return}l=this.BindingType.ArrayElement,this.resolvedProperty=r,this.propertyIndex=s}else r.fromArray!==void 0&&r.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=r):Array.isArray(r)?(l=this.BindingType.EntireArray,this.resolvedProperty=r):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][c]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ft.Composite=ji;ft.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ft.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ft.prototype.GetterByBindingType=[ft.prototype._getValue_direct,ft.prototype._getValue_array,ft.prototype._getValue_arrayElement,ft.prototype._getValue_toArray];ft.prototype.SetterByBindingTypeAndVersioning=[[ft.prototype._setValue_direct,ft.prototype._setValue_direct_setNeedsUpdate,ft.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ft.prototype._setValue_array,ft.prototype._setValue_array_setNeedsUpdate,ft.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ft.prototype._setValue_arrayElement,ft.prototype._setValue_arrayElement_setNeedsUpdate,ft.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ft.prototype._setValue_fromArray,ft.prototype._setValue_fromArray_setNeedsUpdate,ft.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];oh=new Float32Array(1),Qi=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let s=this.elements;return s[0]=t,s[2]=e,s[1]=n,s[3]=i,this}},oe=Ha();Je=class{static toHalfFloat(t){return Ga(t)}static fromHalfFloat(t){return Va(t)}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}}));typeof window<"u"&&(window.__THREE__?St("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="188")});var no,io,so,ro,ao,oo,lo,co,ho,uo,fo,po,mo,go,xo,_o,vo,yo,Mo,bo,So,wo,Eo,To,Ao,Ro,Co,Po,Lo,Io,Do,No,Fo,Uo,Oo,Bo,ko,zo,Ho,Go,Vo,Wo,Xo,qo,Yo,Zo,Jo,Ko,$o,jo,Qo,tl,el,nl,il,sl,rl,al,ol,ll,cl,hl,ul,dl,fl,pl,ml,gl,xl,_l,vl,yl,Ml,bl,Sl,wl,El,Tl,Al,Rl,Cl,Pl,Ll,Il,Dl,Nl,Fl,Ul,Ol,Bl,kl,zl,Hl,Gl,Vl,Wl,Xl,ql,Yl,Zl,Jl,Kl,$l,jl,Ql,tc,ec,nc,ic,sc,rc,ac,oc,lc,cc,hc,uc,dc,fc,pc,mc,gc,xc,_c,vc,yc,Mc,bc,Sc,wc,Ec,Tc,Ac,Rc,Cc,Pc,Lc,Ic,Dc,Nc,Fc,at,K,vr,Uc,rm,am,om,lm,cm,hm,um,dm,Oc,fm,Ke=An(()=>{xs();xs();no=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,io=`#ifdef USE_ALPHAHASH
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
#endif`,so=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,ro=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,ao=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,oo=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,lo=`#ifdef USE_AOMAP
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
#endif`,co=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,ho=`#ifdef USE_BATCHING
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
#endif`,uo=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,fo=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,po=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,mo=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,go=`#ifdef USE_IRIDESCENCE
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
#endif`,xo=`#ifdef USE_BUMPMAP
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
#endif`,_o=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,vo=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,yo=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Mo=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,bo=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,So=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,wo=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Eo=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,To=`#define PI 3.141592653589793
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
} // validated`,Ao=`vec3 transformedNormal = objectNormal;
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
#endif`,Ro=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Co=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Po=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Lo=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Io="gl_FragColor = linearToOutputTexel( gl_FragColor );",Do=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,No=`#ifdef USE_ENVMAP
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
#endif`,Fo=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Uo=`#ifdef USE_ENVMAP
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
#endif`,Oo=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Bo=`#ifdef USE_ENVMAP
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
#endif`,ko=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,zo=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Ho=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Go=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Vo=`#ifdef USE_GRADIENTMAP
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
}`,Wo=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Xo=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,qo=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Yo=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,Zo=`#ifdef USE_ANISOTROPY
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
#endif`,Jo=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Ko=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,$o=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,jo=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Qo=`PhysicalMaterial material;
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
#endif`,tl=`uniform sampler2D dfgLUT;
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
}`,el=`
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
#endif`,nl=`#if defined( RE_IndirectDiffuse )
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
#endif`,il=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,sl=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,rl=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,al=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ol=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ll=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,cl=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,hl=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,ul=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,dl=`#if defined( USE_POINTS_UV )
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
#endif`,fl=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,pl=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,ml=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,gl=`#if defined( USE_MORPHCOLORS )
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
#endif`,xl=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,_l=`#ifdef USE_MORPHTARGETS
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
#endif`,vl=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,yl=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Ml=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,bl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Sl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,wl=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,El=`#ifdef USE_NORMALMAP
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
#endif`,Tl=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Al=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Rl=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Cl=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Pl=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Ll=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Il=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Dl=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Nl=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Fl=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Ul=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Ol=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Bl=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,kl=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,zl=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Hl=`float getShadowMask() {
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
}`,Gl=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Vl=`#ifdef USE_SKINNING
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
#endif`,Wl=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Xl=`#ifdef USE_SKINNING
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
#endif`,ql=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Yl=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Zl=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Jl=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Kl=`#ifdef USE_TRANSMISSION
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
#endif`,$l=`#ifdef USE_TRANSMISSION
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
#endif`,jl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ql=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,tc=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ec=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,nc=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,ic=`uniform sampler2D t2D;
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
}`,sc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,rc=`uniform float backgroundBlurriness;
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
}`,ac=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,oc=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,lc=`#include <common>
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
}`,cc=`#if DEPTH_PACKING == 3200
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
}`,hc=`#define DISTANCE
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
}`,uc=`#define DISTANCE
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
}`,dc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,fc=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,pc=`uniform float scale;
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
}`,mc=`uniform vec3 diffuse;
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
}`,gc=`#include <common>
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
}`,xc=`uniform vec3 diffuse;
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
}`,_c=`#define LAMBERT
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
}`,vc=`#define LAMBERT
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
}`,yc=`#define MATCAP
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
}`,Mc=`#define MATCAP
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
}`,bc=`#define NORMAL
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
}`,Sc=`#define NORMAL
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
}`,wc=`#define PHONG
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
}`,Ec=`#define PHONG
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
}`,Tc=`#define STANDARD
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
}`,Ac=`#define STANDARD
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
}`,Rc=`#define TOON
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
}`,Cc=`#define TOON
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
}`,Pc=`uniform float size;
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
}`,Lc=`uniform vec3 diffuse;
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
}`,Ic=`#include <common>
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
}`,Dc=`uniform vec3 color;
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
}`,Nc=`uniform float rotation;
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
}`,Fc=`uniform vec3 diffuse;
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
}`,at={alphahash_fragment:no,alphahash_pars_fragment:io,alphamap_fragment:so,alphamap_pars_fragment:ro,alphatest_fragment:ao,alphatest_pars_fragment:oo,aomap_fragment:lo,aomap_pars_fragment:co,batching_pars_vertex:ho,batching_vertex:uo,begin_vertex:fo,beginnormal_vertex:po,bsdfs:mo,iridescence_fragment:go,bumpmap_pars_fragment:xo,clipping_planes_fragment:_o,clipping_planes_pars_fragment:vo,clipping_planes_pars_vertex:yo,clipping_planes_vertex:Mo,color_fragment:bo,color_pars_fragment:So,color_pars_vertex:wo,color_vertex:Eo,common:To,defaultnormal_vertex:Ao,displacementmap_pars_vertex:Ro,displacementmap_vertex:Co,emissivemap_fragment:Po,emissivemap_pars_fragment:Lo,colorspace_fragment:Io,colorspace_pars_fragment:Do,envmap_fragment:No,envmap_common_pars_fragment:Fo,envmap_pars_fragment:Uo,envmap_pars_vertex:Oo,envmap_physical_pars_fragment:Zo,envmap_vertex:Bo,fog_vertex:ko,fog_pars_vertex:zo,fog_fragment:Ho,fog_pars_fragment:Go,gradientmap_pars_fragment:Vo,lightmap_pars_fragment:Wo,lights_lambert_fragment:Xo,lights_lambert_pars_fragment:qo,lights_pars_begin:Yo,lights_toon_fragment:Jo,lights_toon_pars_fragment:Ko,lights_phong_fragment:$o,lights_phong_pars_fragment:jo,lights_physical_fragment:Qo,lights_physical_pars_fragment:tl,lights_fragment_begin:el,lights_fragment_maps:nl,lights_fragment_end:il,lightprobes_pars_fragment:sl,logdepthbuf_fragment:rl,logdepthbuf_pars_fragment:al,logdepthbuf_pars_vertex:ol,logdepthbuf_vertex:ll,map_fragment:cl,map_pars_fragment:hl,map_particle_fragment:ul,map_particle_pars_fragment:dl,metalnessmap_fragment:fl,metalnessmap_pars_fragment:pl,morphinstance_vertex:ml,morphcolor_vertex:gl,morphnormal_vertex:xl,morphtarget_pars_vertex:_l,morphtarget_vertex:vl,normal_fragment_begin:yl,normal_fragment_maps:Ml,normal_pars_fragment:bl,normal_pars_vertex:Sl,normal_vertex:wl,normalmap_pars_fragment:El,clearcoat_normal_fragment_begin:Tl,clearcoat_normal_fragment_maps:Al,clearcoat_pars_fragment:Rl,iridescence_pars_fragment:Cl,opaque_fragment:Pl,packing:Ll,premultiplied_alpha_fragment:Il,project_vertex:Dl,dithering_fragment:Nl,dithering_pars_fragment:Fl,roughnessmap_fragment:Ul,roughnessmap_pars_fragment:Ol,shadowmap_pars_fragment:Bl,shadowmap_pars_vertex:kl,shadowmap_vertex:zl,shadowmask_pars_fragment:Hl,skinbase_vertex:Gl,skinning_pars_vertex:Vl,skinning_vertex:Wl,skinnormal_vertex:Xl,specularmap_fragment:ql,specularmap_pars_fragment:Yl,tonemapping_fragment:Zl,tonemapping_pars_fragment:Jl,transmission_fragment:Kl,transmission_pars_fragment:$l,uv_pars_fragment:jl,uv_pars_vertex:Ql,uv_vertex:tc,worldpos_vertex:ec,background_vert:nc,background_frag:ic,backgroundCube_vert:sc,backgroundCube_frag:rc,cube_vert:ac,cube_frag:oc,depth_vert:lc,depth_frag:cc,distance_vert:hc,distance_frag:uc,equirect_vert:dc,equirect_frag:fc,linedashed_vert:pc,linedashed_frag:mc,meshbasic_vert:gc,meshbasic_frag:xc,meshlambert_vert:_c,meshlambert_frag:vc,meshmatcap_vert:yc,meshmatcap_frag:Mc,meshnormal_vert:bc,meshnormal_frag:Sc,meshphong_vert:wc,meshphong_frag:Ec,meshphysical_vert:Tc,meshphysical_frag:Ac,meshtoon_vert:Rc,meshtoon_frag:Cc,points_vert:Pc,points_frag:Lc,shadow_vert:Ic,shadow_frag:Dc,sprite_vert:Nc,sprite_frag:Fc},K={common:{diffuse:{value:new gt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new tt},alphaMap:{value:null},alphaMapTransform:{value:new tt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new tt}},envmap:{envMap:{value:null},envMapRotation:{value:new tt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new tt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new tt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new tt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new tt},normalScale:{value:new vt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new tt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new tt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new tt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new tt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new gt(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new gt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new tt},alphaTest:{value:0},uvTransform:{value:new tt}},sprite:{diffuse:{value:new gt(16777215)},opacity:{value:1},center:{value:new vt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new tt},alphaMap:{value:null},alphaMapTransform:{value:new tt},alphaTest:{value:0}}},vr={basic:{uniforms:Nt([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.fog]),vertexShader:at.meshbasic_vert,fragmentShader:at.meshbasic_frag},lambert:{uniforms:Nt([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.fog,K.lights,{emissive:{value:new gt(0)},envMapIntensity:{value:1}}]),vertexShader:at.meshlambert_vert,fragmentShader:at.meshlambert_frag},phong:{uniforms:Nt([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.fog,K.lights,{emissive:{value:new gt(0)},specular:{value:new gt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:at.meshphong_vert,fragmentShader:at.meshphong_frag},standard:{uniforms:Nt([K.common,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.roughnessmap,K.metalnessmap,K.fog,K.lights,{emissive:{value:new gt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:at.meshphysical_vert,fragmentShader:at.meshphysical_frag},toon:{uniforms:Nt([K.common,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.gradientmap,K.fog,K.lights,{emissive:{value:new gt(0)}}]),vertexShader:at.meshtoon_vert,fragmentShader:at.meshtoon_frag},matcap:{uniforms:Nt([K.common,K.bumpmap,K.normalmap,K.displacementmap,K.fog,{matcap:{value:null}}]),vertexShader:at.meshmatcap_vert,fragmentShader:at.meshmatcap_frag},points:{uniforms:Nt([K.points,K.fog]),vertexShader:at.points_vert,fragmentShader:at.points_frag},dashed:{uniforms:Nt([K.common,K.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:at.linedashed_vert,fragmentShader:at.linedashed_frag},depth:{uniforms:Nt([K.common,K.displacementmap]),vertexShader:at.depth_vert,fragmentShader:at.depth_frag},normal:{uniforms:Nt([K.common,K.bumpmap,K.normalmap,K.displacementmap,{opacity:{value:1}}]),vertexShader:at.meshnormal_vert,fragmentShader:at.meshnormal_frag},sprite:{uniforms:Nt([K.sprite,K.fog]),vertexShader:at.sprite_vert,fragmentShader:at.sprite_frag},background:{uniforms:{uvTransform:{value:new tt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:at.background_vert,fragmentShader:at.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new tt}},vertexShader:at.backgroundCube_vert,fragmentShader:at.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:at.cube_vert,fragmentShader:at.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:at.equirect_vert,fragmentShader:at.equirect_frag},distance:{uniforms:Nt([K.common,K.displacementmap,{referencePosition:{value:new W},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:at.distance_vert,fragmentShader:at.distance_frag},shadow:{uniforms:Nt([K.lights,K.fog,{color:{value:new gt(0)},opacity:{value:1}}]),vertexShader:at.shadow_vert,fragmentShader:at.shadow_frag}};vr.physical={uniforms:Nt([vr.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new tt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new tt},clearcoatNormalScale:{value:new vt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new tt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new tt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new tt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new tt},sheen:{value:0},sheenColor:{value:new gt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new tt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new tt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new tt},transmissionSamplerSize:{value:new vt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new tt},attenuationDistance:{value:0},attenuationColor:{value:new gt(0)},specularColor:{value:new gt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new tt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new tt},anisotropyVector:{value:new vt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new tt}}]),vertexShader:at.meshphysical_vert,fragmentShader:at.meshphysical_frag};Uc=new tt;Uc.set(-1,0,0,0,1,0,0,0,1);rm={[is]:"LINEAR_TONE_MAPPING",[ss]:"REINHARD_TONE_MAPPING",[rs]:"CINEON_TONE_MAPPING",[as]:"ACES_FILMIC_TONE_MAPPING",[ls]:"AGX_TONE_MAPPING",[cs]:"NEUTRAL_TONE_MAPPING",[os]:"CUSTOM_TONE_MAPPING"},am=new Float32Array(16),om=new Float32Array(9),lm=new Float32Array(4),cm={[is]:"Linear",[ss]:"Reinhard",[rs]:"Cineon",[as]:"ACESFilmic",[ls]:"AgX",[cs]:"Neutral",[os]:"Custom"},hm={[ir]:"SHADOWMAP_TYPE_PCF",[sr]:"SHADOWMAP_TYPE_VSM"},um={[hr]:"ENVMAP_MODE_REFRACTION"},dm={[or]:"ENVMAP_BLENDING_MULTIPLY",[lr]:"ENVMAP_BLENDING_MIX",[cr]:"ENVMAP_BLENDING_ADD"},Oc=new tt;Oc.set(-1,0,0,0,1,0,0,0,1);fm=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183])});function $t(a){let t=a>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Xt(a,t){let e=Math.floor(a),n=Math.floor(t),i=a-e,s=t-n,r=i*i*(3-2*i),c=s*s*(3-2*s);return z(z(ci(e,n),ci(e+1,n),r),z(ci(e,n+1),ci(e+1,n+1),r),c)*2-1}function Ee(a,t){let e=a.id*37.7;return a.R*(1+.15*$e(Math.cos(t)*1.7+e,Math.sin(t)*1.7+e,3))}function Qe(a,t,e){let n=t-a.c[0],i=e-a.c[2];return Math.hypot(n,i)/Ee(a,Math.atan2(i,n))}function Hc(a,t){for(let e of Ot)if(Qe(e,a,t)<=1)return e;return null}function At(a,t){let e=Hc(a,t);if(!e)return null;let n=Qe(e,a,t),i=e.c[1],s=i+.9*$e(a*.045+9,t*.045-4,4)+.16*Xt(a*.35,t*.35);for(let r of e.hills){let c=Math.hypot(a-r.x,t-r.z)/r.r;c<1.6&&(s+=r.h*Math.exp(-c*c*2.2)*(1+.25*$e(a*.12,t*.12,3)))}if(e.id===1){let r=Math.hypot(a-Ct.x,t-Ct.z)/Ct.r;if(r<1.25&&(s=z(Ct.y-Ct.depth*(1-Math.min(1,r)**2),s,y(.93,1.25,r))),t>ne.z0-4){let c=Math.abs(a-ne.x-1.2*Math.sin(t*.16)*y(ne.z0,ne.z0+8,t)*(1-y(-160,-150,t)))/ne.half;c<1.8&&(s=z(hi.topY-.9,s,y(.7,1.8,c)))}}for(let r of[e.station,e.beacon])s=z(i+(e.id?1.4:1),s,y(2.2,6.5,Math.hypot(a-r.x,t-r.z)));return s-2.6*y(.93,1,n)**2}var yt,et,z,y,ci,$e,bs,Ot,Ct,ne,hi,ui,bn,je,Tt,Sn,jt=An(()=>{yt=Math.PI*2,et=(a,t,e)=>a<t?t:a>e?e:a,z=(a,t,e)=>a+(t-a)*e,y=(a,t,e)=>{let n=et((e-a)/(t-a),0,1);return n*n*(3-2*n)};ci=(a,t)=>{let e=Math.imul(a|0,374761393)+Math.imul(t|0,668265263);return e=Math.imul(e^e>>>13,1274126177),((e^e>>>16)>>>0)/4294967296};$e=(a,t,e=4)=>{let n=.5,i=0,s=1;for(let r=0;r<e;r++)i+=n*Xt(a*s,t*s),s*=2.03,n*=.5;return i},bs=-46,Ot=[{id:0,name:"Meadow Isle",c:[0,0,0],R:48,depth:44,station:{x:0,z:27,yaw:0},beacon:{x:-34,z:-12},hills:[{x:-32,z:6,r:17,h:9},{x:31,z:16,r:15,h:6},{x:24,z:-26,r:12,h:4}]},{id:1,name:"Falls Isle",c:[10,10,-215],R:66,depth:62,station:{x:6,z:-254,yaw:Math.PI},beacon:{x:-18,z:-170},hills:[{x:-30,z:-222,r:22,h:17},{x:52,z:-232,r:18,h:12},{x:42,z:-182,r:13,h:5}]}],Ct={x:14,z:-205,r:25,y:9,depth:4},ne={x:14,z0:-182,z1:-146,half:3.6},hi={x:14,width:7.2,topY:8.8,bottomY:-58},ui={x:6,z:-6,r:16},bn={x:3.2,z:10.2,r:6},je=[{x:-30,y:6,z:-72,r:7},{x:34,y:14,z:-88,r:8},{x:-8,y:-7,z:-98,r:6},{x:-46,y:19,z:-118,r:9},{x:58,y:3,z:-124,r:7},{x:-62,y:28,z:-172,r:8},{x:88,y:24,z:-196,r:10}];Tt=(a,t,e,n=2.2,i=-1)=>({x:a,z:t,r:e,up:n,islet:i}),Sn=[[Tt(-9,-4,1.1),Tt(12,-14,1.1),Tt(-24,-18,1.2,2.6),Tt(3,-36,1.3),Tt(-30,-72,1.8,2.6,0),Tt(34,-88,1.9,2.6,1),Tt(-8,-98,1.9,2.6,2),Tt(-46,-118,2.3,3,3),Tt(58,-124,2.3,3,4)],[Tt(-14,-232,1.1),Tt(32,-230,1.1),Tt(-10,-196,1.3,2.8),Tt(40,-196,1.4,2.8),Tt(4,-166,1.5,3),Tt(-62,-172,2.1,3,5),Tt(88,-196,2.1,3,6),Tt(58,-124,2.4,3,4),Tt(-46,-118,2.4,3,3)]];for(let a of Sn)for(let t of a)t.y=t.islet>=0?je[t.islet].y:At(t.x,t.z),t.cy=t.y+t.up;for(let a of Ot)a.station.y=At(a.station.x,a.station.z),a.beacon.y=At(a.beacon.x,a.beacon.z),a.beacon.cy=a.beacon.y+6});var Cr={};aa(Cr,{ATMOS_GLSL:()=>Rr,atmos:()=>Es,atmosInternal:()=>ws,atmosUniforms:()=>Vc,initAtmos:()=>Gc});function Gc(a){let t=a.U||(a.U={});for(let e in Te)t[e]?t[e].value==null&&(t[e].value=Te[e].value):t[e]=Te[e];return Te=t,t}function Vc(a){let t=a&&a.U&&a.U.uFogCol?a.U:Te;return Object.assign({},t,Ar(t))}function Es(a,t={}){if(Array.isArray(a)){for(let r of a)Es(r,t);return a}if(!a||Er.has(a))return a;if(Er.add(a),"fog"in a&&(a.fog=!1),a.isShaderMaterial)return console.warn("[atmos] ShaderMaterial: use ATMOS_GLSL and atmosUniforms(ctx)"),a;let e=a.onBeforeCompile,n=a.customProgramCacheKey,i=!!t.additive||a.blending===oi,s=n!==Wc?n.call(a):e===Ze.prototype.onBeforeCompile?"":e.toString();return a.onBeforeCompile=function(r,c){e.call(a,r,c),Object.assign(r.uniforms,Ar(Te));let l=r.vertexShader.includes("<project_vertex>")||r.vertexShader.includes("mvPosition");r.vertexShader=`varying vec3 vAtmosRel;
`+Tr(r.vertexShader,l?`
  vAtmosRel = mvPosition.xyz * mat3( viewMatrix );
`:`
  vAtmosRel = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz - cameraPosition;
`);let o=i?`
  gl_FragColor.rgb *= atmosFade( cameraPosition + vAtmosRel, cameraPosition );
`:`
  gl_FragColor.rgb = applyAtmos( gl_FragColor.rgb, cameraPosition + vAtmosRel, cameraPosition );
`,h=r.fragmentShader;h.includes("#include <opaque_fragment>")?h=h.replace("#include <opaque_fragment>","#include <opaque_fragment>"+o):h.includes("#include <tonemapping_fragment>")?h=h.replace("#include <tonemapping_fragment>",o+"#include <tonemapping_fragment>"):h=Tr(h,o),r.fragmentShader=`varying vec3 vAtmosRel;
`+Rr+h},a.customProgramCacheKey=()=>"atmos"+(i?"+":"")+"|"+s,a.needsUpdate=!0,a}var Sr,tn,Ss,wr,Te,ws,Ar,Rr,Er,Wc,Tr,Ts=An(()=>{Ke();jt();Sr=W,tn=gt,Ss=a=>({value:a}),wr={uTime:()=>0,uWind:()=>new Sr(2,0,-1),uGust:()=>.3,uSunDir:()=>new Sr(.18,.28,-.94).normalize(),uSunCol:()=>new tn(4.6,3.3,2),uSkyTop:()=>new tn(.1,.24,.55),uSkyHor:()=>new tn(.75,.6,.45),uSkyGlow:()=>new tn(1.3,.8,.4),uFogCol:()=>new tn(.5,.5,.55),uFogDen:()=>.0014,uNight:()=>0,uDusk:()=>.2,uHit:()=>new De(0,0,0,99)},Te={};for(let a in wr)Te[a]=Ss(wr[a]());ws={atGlowDir:Ss(Te.uSunDir.value.clone()),atCloudCol:Ss(new tn(.6,.55,.6))};Ar=a=>({atFogCol:a.uFogCol,atFogDen:a.uFogDen,atGlow:a.uSkyGlow,atGlowDir:ws.atGlowDir,atCloudCol:ws.atCloudCol}),Rr=`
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
  float sink = 1.0 - smoothstep(${(bs-7).toFixed(1)}, ${(bs+9).toFixed(1)}, wp.y);
  col = mix(col, atCloudCol, sink * smoothstep(1.0, 14.0, length(d)));
  // near things take the plain haze, far things the sun-tinted one: no red film over the meadow
  vec3 hz = mix(atFogCol, atmosHaze(normalize(d + vec3(0.0, 1e-5, 0.0))), smoothstep(10.0, 170.0, length(d)));
  return mix(hz, col, atmosFade(wp, cam));
}
#endif
`,Er=new WeakSet,Wc=Ze.prototype.customProgramCacheKey,Tr=(a,t)=>{let e=a.lastIndexOf("}");return a.slice(0,e)+t+a.slice(e)}});Ke();var Bc="skyward-world",Ms="parts";function ue(a,t=new Map){if(a===null||typeof a!="object"||ArrayBuffer.isView(a))return a;if(t.has(a))return t.get(a);let e;if(a.isBufferGeometry){t.set(a,e={$:a.isInstancedBufferGeometry?"ig":"g"}),e.at={};for(let n in a.attributes)e.at[n]=ue(a.attributes[n],t);e.ix=ue(a.index,t),e.ud=ue(a.userData,t),e.bs=ue(a.boundingSphere,t),e.bb=ue(a.boundingBox,t)}else if(a.isBufferAttribute)t.set(a,e={$:"a",d:a.array,n:a.itemSize,z:a.normalized});else if(a.isSphere)t.set(a,e={$:"s",c:a.center.toArray(),r:a.radius});else if(a.isBox3)t.set(a,e={$:"b",a:a.min.toArray(),b:a.max.toArray()});else if(Array.isArray(a)){t.set(a,e=[]);for(let n of a)e.push(ue(n,t))}else{t.set(a,e={});for(let n in a)e[n]=ue(a[n],t)}return e}var kc=a=>new Promise((t,e)=>{a.onsuccess=()=>t(a.result),a.onerror=a.onblocked=()=>e(a.error||new Error("store busy"))});function zc(){let a=indexedDB.open(Bc,1);return a.onupgradeneeded=()=>a.result.createObjectStore(Ms),kc(a)}async function br(a,t,e){let n=await zc();try{let i=n.transaction(Ms,"readwrite");i.objectStore(Ms).put(e,a+"/"+t),await new Promise((s,r)=>{i.oncomplete=s,i.onerror=i.onabort=()=>r(i.error)})}finally{n.close()}}Ke();Ts();jt();var Bt=(a,t,e)=>{let n=Math.imul(a,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return n=Math.imul(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296};function Ue(a,t,e){let n=Math.floor(a),i=Math.floor(t),s=Math.floor(e),r=a-n,c=t-i,l=e-s;r=r*r*(3-2*r),c=c*c*(3-2*c),l=l*l*(3-2*l);let o=z(z(Bt(n,i,s),Bt(n+1,i,s),r),z(Bt(n,i+1,s),Bt(n+1,i+1,s),r),c),h=z(z(Bt(n,i,s+1),Bt(n+1,i,s+1),r),z(Bt(n,i+1,s+1),Bt(n+1,i+1,s+1),r),c);return z(o,h,l)*2-1}var pi=(a,t,e)=>.6*Ue(a,t,e)+.3*Ue(a*2.1,t*2.1,e*2.1)+.15*Ue(a*4.3,t*4.3,e*4.3),Xc=256;function Dr(a,t,e,n){let i=a*e,s=t*e,r=Math.floor(i),c=Math.floor(s),l=i-r,o=s-c;l=l*l*(3-2*l),o=o*o*(3-2*o);let h=r%e,d=c%e,u=(r+1)%e,p=(c+1)%e;return z(z(Bt(h,d,n),Bt(u,d,n),l),z(Bt(h,p,n),Bt(u,p,n),l),o)}var di=(a,t,e,n,i)=>{let s=.5,r=0,c=0;for(let l=0;l<i;l++)r+=s*Dr(a,t,e,n+l),c+=s,e*=2,s*=.55;return r/c};function Pr(a,t,e,n){let i=a*e,s=t*e,r=Math.floor(i),c=Math.floor(s),l=9,o=9;for(let h=-1;h<=1;h++)for(let d=-1;d<=1;d++){let u=(r+d+e)%e,p=(c+h+e)%e,f=r+d+Bt(u,p,n)-i,m=c+h+Bt(u,p,n+77)-s,_=Math.sqrt(f*f+m*m);_<l?(o=l,l=_):_<o&&(o=_)}return[l,o]}function Nr(){let a=Xc,t=new Uint8Array(a*a*4),e=new Float32Array(a*a),n=new Float32Array(a*a),i=(c,l,o)=>Math.round(255*et((c-l)/(o-l),0,1));for(let c=0,l=0;c<a;c++)for(let o=0;o<a;o++,l++){let h=o/a,d=c/a,u=di(h,d,8,3,4),p=di(h,d,24,11,3),f=Pr(h,d,22,5);t[l*4]=i(u,.2,.8),t[l*4+1]=i(p,.2,.8),t[l*4+2]=i(f[1]-f[0],0,.6),t[l*4+3]=i(f[0],0,.9);let m=di(h,d,5,41,3),_=(h+.22*(u-.5)+1)%1,v=(d+.22*(m-.5)+1)%1,M=Pr(_,v,6,21),x=1-Math.abs(di(_,v,7,51,4)*2-1)*2.4,g=et((M[1]-M[0])/.09,0,1),b=y(.46,.62,Dr(h,d,9,61)),E=1-(1-g)*b,T=et(x,-.4,1);e[l]=.62*T+.42*M[0]+.55*p+.4*Math.sqrt(E),n[l]=et(.45+.55*y(-.35,.35,T),0,1)*(.35+.65*E)}let s=new Uint8Array(a*a*4),r=(c,l)=>e[(l+a)%a*a+(c+a)%a];for(let c=0,l=0;c<a;c++)for(let o=0;o<a;o++,l++){let h=(r(o-1,c)-r(o+1,c))*2.2,d=(r(o,c-1)-r(o,c+1))*2.2,u=1/Math.hypot(h,d,1);s[l*4]=128+127*h*u,s[l*4+1]=128+127*d*u,s[l*4+2]=i(e[l],.35,1.75),s[l*4+3]=255*n[l]}return{a:t,b:s}}var bm={value:new vt(1,0)};var en=class{constructor(){this.p=[],this.m=[],this.a=[],this.i=[]}get n(){return this.p.length/3}v(t,e,n,i,s,r,c,l=1,o=0){return this.p.push(t,e,n),this.m.push(i*255,s*255,r*255,c*255),this.a.push(l*255,o*255),this.p.length/3-1}t(t,e,n){this.i.push(t,e,n)}strip(t,e,n,i){let s=0,r=0;for(;s<e||r<i;){let c=t+s%e,l=n+r%i;r>=i||s<e&&(s+1)/e<=(r+1)/i?(this.t(c,t+(s+1)%e,l),s++):(this.t(c,n+(r+1)%i,l),r++)}}build(){let t=new Ut;return t.setAttribute("position",new mt(this.p,3)),t.setAttribute("aMix",new Dt(new Uint8Array(this.m),4,!0)),t.setAttribute("aAO",new Dt(new Uint8Array(this.a),2,!0)),t.setIndex(this.i),t.computeVertexNormals(),t.computeBoundingSphere(),t}},Rs=[{kind:"arch",x:24,z:-20,yaw:-.5,s:1},{kind:"stones",x:-19,z:14,yaw:.5,s:1},{kind:"arch",x:-21,z:-207,yaw:.75,s:1.35},{kind:"pillars",x:45,z:-208,yaw:-.2,s:1.25}],Fr=(a,t,e,n,i,s)=>{let r=i-e,c=s-n,l=et(((a-e)*r+(t-n)*c)/(r*r+c*c),0,1);return[Math.hypot(a-e-r*l,t-n-c*l),l]},mi=[];for(let a=0;a<2;a++){let t=Ot[a].station,e=t.y+2.2;for(let i of Sn[a])mi.push([t.x,e,t.z,i.x,i.cy,i.z,i.r+.8]);let n=Ot[1-a].beacon;mi.push([t.x,e,t.z,n.x,n.cy,n.z,5])}mi.push([0,4,27,hi.x,9,-146,6],[0,4,27,hi.x,-30,-146,4]);function gi(a,t,e,n,i){for(let s of mi){let[r,c]=Fr(a,t,s[0],s[2],s[3],s[5]);if(c>=.999&&r>s[6]+e)continue;let l=z(s[1],s[4],c)+3*c*(1-c);if(r<s[6]+.7||r<e+s[6]&&l>n-1.5&&l<i+1.5)return!0}return!1}function xi(a,t){return t>ne.z0-6?Math.abs(a-ne.x-1.2*Math.sin(t*.16)*y(ne.z0,ne.z0+8,t)*(1-y(-160,-150,t)))/ne.half:9}var _i=(a,t)=>Math.hypot(a-Ct.x,t-Ct.z)/Ct.r;function wn(a,t,e){let n=je[a],i=Math.hypot(t-n.x,e-n.z)/n.r;return n.y+.35*Xt(t*.3+5,e*.3)*y(.12,.5,i)-1.6*y(.6,1.1,i)**2}var fi=null;function Cs(){if(fi)return fi;let a=[],t=$t(90417),e=[4.6,3.6,1.7],n=[5.2,3,1.6],i=[9.2,8.2,11.5],s=(o,h,d,u,p,f=-1)=>{let m=f>=0?wn(f,h,d):At(h,d);a.push({x:h,y:m-.15,z:d,kind:u,s:p,rot:t()*yt,tint:t(),isl:o,islet:f,r:e[u]*p})},r=(o,h,d,u,p)=>{if(Qe(o,h,d)>.9)return!1;let f=At(h,d);if(Math.hypot(At(h+1,d)-f,At(h,d+1)-f)>.75)return!1;for(let m of[o.station,o.beacon])if(Math.hypot(h-m.x,d-m.z)<7.5)return!1;for(let m of Sn)for(let _ of m)if(_.islet<0&&Math.hypot(h-_.x,d-_.z)<2.5+e[u]*p)return!1;if(o.id===0&&Math.hypot(h-ui.x,d-ui.z)<ui.r-1||o.id===1&&(_i(h,d)<1.17||xi(h,d)<2.6))return!1;for(let m of Rs)if(Math.hypot(h-m.x,d-m.z)<6.5)return!1;for(let m of a)if(Math.hypot(h-m.x,d-m.z)<(e[u]*p+m.r)*.72)return!1;return!gi(h,d,e[u]*p,f+n[u]*p,f+i[u]*p)},c=[[0,-13.5,3.5,0,1.12],[0,-31,7,0,1.45],[0,31,14,1,1.25],[1,18.5,-233.5,1,1.05],[1,-29,-221,0,1.7],[1,52,-231,0,1.5],[1,-8,-224,0,1]];for(let[o,h,d,u,p]of c)r(Ot[o],h,d,u,p)&&s(o,h,d,u,p);for(let o of Ot){let h=o.id?40:24,d=0;for(let u=0;u<900&&d<h;u++){let p=t()*yt,f=Math.sqrt(t())*.9,m=Ee(o,p)*f,_=o.c[0]+Math.cos(p)*m,v=o.c[2]+Math.sin(p)*m,M=$e(_*.05+40,v*.05,2);if(M<-.12)continue;let x=M>.2?1:t()<.45?0:t()<.6?2:1,g=.7+t()*.55;r(o,_,v,x,g)&&(s(o.id,_,v,x,g),d++)}}je.forEach((o,h)=>{let d=0;for(let u=0;u<40&&d<(o.r>7.5?3:2);u++){let p=t()*yt,f=o.r*(.45+t()*.25),m=o.x+Math.cos(p)*f,_=o.z+Math.sin(p)*f,v=d===0?0:t()<.5?2:1,M=.42+t()*.24,x=wn(h,m,_);Math.hypot(m-o.x,_-o.z)<1.2+e[v]*M*.8||gi(m,_,e[v]*M,x+n[v]*M,x+i[v]*M)||(s(o.z<-108?1:0,m,_,v,M,h),d++)}});let l=Ot[1].station;return fi=a.filter(o=>{if(o.isl!==1||o.islet>=0)return!0;let h=o.z-l.z,d=(o.x-l.x)/Math.max(1,h),u=o.r/Math.max(4,h);return h>0&&h<170&&d+u>-.03&&d-u<.5?!1:!(o.z>-196&&o.x>2-o.r&&o.x<30+o.r)}),fi}function qc(a,t,e,n,i){let s=1,r=0,c=0,l=1;if(a.id===1){let o=_i(t,e),h=xi(t,e);r=Math.max(1-y(1.04,1.13,o),1-y(1.15,1.6,h))*(1-y(Ct.y+.3,Ct.y+1.1,n)),o<1.1&&(l*=z(.65,1,y(Ct.y-3,Ct.y,n)))}c=1-y(1.7,2.6,Math.hypot(t-a.station.x,e-a.station.z)+Xt(t,e)*.35),c=Math.max(c,(1-y(.5,1.5,Ps(a,t,e)+.3*Xt(t*.9,e*.9)))*.9,1-y(2.4,4.4,Math.hypot(t-a.beacon.x,e-a.beacon.z))),s=et(1-r-c,0,1);for(let o of Cs())if(o.islet<0){let h=t-o.x,d=e-o.z;h*h+d*d<36&&(l*=z(o.kind===2?.6:.72,1,y(.2,o.r*1.05,Math.hypot(h,d))))}for(let o of a.hills){let h=Math.hypot(t-o.x,e-o.z)/o.r;l*=z(1,.86,y(.5,.85,h)*(1-y(.85,1.3,h)))}return[s*(1-.35*y(.96,1,i)),r,c,l]}function Ur(a,t){let e=a.station,n=a.beacon,i=1-t,s=a.id?-26:-17,r=a.id?-212:6;return[i*i*e.x+2*i*t*s+t*t*n.x,i*i*e.z+2*i*t*r+t*t*n.z]}var Yc=Ot.map(a=>Array.from({length:33},(t,e)=>Ur(a,e/32)));function Ps(a,t,e){let n=99,i=Yc[a.id];for(let s=0;s<32;s++){let r=Fr(t,e,i[s][0],i[s][1],i[s+1][0],i[s+1][1])[0];r<n&&(n=r)}return n}function Ls(a,t,e,n,i,s,r,c=1){let l=r*13.7,o=m=>m<.09?z(1,.95,m/.09):.95*Math.pow(1-(m-.09)/.91,1.28),h=[Xt(r+.5,3.5)*t.R*.16,Xt(r+.5,9.5)*t.R*.16],d=et(t.R/48,.16,1.4),u=.05/Math.max(.35,Math.min(1,d*1.4)),p=-1,f=6.4*d;for(let m=0;m<=n;m++){let _=Math.pow(m/n,1.18),v=a.n;for(let M=0;M<e;M++){let x=M/e*yt,g=Math.cos(x),b=Math.sin(x),E=s(x),I=i(x)-t.depth*_,S=E*o(_),D=t.c[0]+g*S,w=t.c[2]+b*S,L=1-Math.abs(pi(g*2.6+l,_*1.1,b*2.6-l))*2.6,C=pi(D*u*2.4,I*u*1.3,w*u*2.4),U=(I/(5.2*d)+.7*Ue(g*2+l,0,b*2)+50)%1,R=y(0,.07,_),V=et(S/(9*d),.06,1),P=pi(D*u*7,I*u*4,w*u*7),H=R*V*f*(.8*L-.3+.85*C+.34*P+.42*(y(0,.65,U)-y(.86,1,U)-.4));S=Math.max(.02,S+H)+(m?Math.sin(Math.min(1,_/.035)*Math.PI)*.35*d:0),I+=R*C*3.2*d*(1-_);let G=et(.62+H/f*.6+.25*P,.28,1)*z(1,.72,y(.05,.5,_))*z(.72,1,y(0,.05,_)),N=c*(1-y(.02,.2+.1*Xt(x*6,r),_));a.v(t.c[0]+g*S+h[0]*_*_,I,t.c[2]+b*S+h[1]*_*_,N,0,0,0,m?G:.8)}p>=0&&a.strip(p,e,v,e),p=v}return{at(m,_){let v=.09+.91*(1-Math.pow(et(m/.95,0,1),.78125));return{q:v,y:i(_)-t.depth*v,x:t.c[0]+Math.cos(_)*s(_)*m+h[0]*v*v,z:t.c[2]+Math.sin(_)*s(_)*m+h[1]*v*v}}}}function Is(a,t,e,n,i,s,r,c,l){let o=-1,h=Xt(l,1.5)*i*.8,d=Xt(l,7.5)*i*.8;for(let u=0;u<=c;u++){let p=u/c,f=a.n,m=e-s*p;for(let _=0;_<r;_++){let v=_/r*yt,M=Math.cos(v),x=Math.sin(v),g=pi(M*1.6+l,p*3.2,x*1.6),b=1-Math.abs(Ue(M*2.2-l,p,x*2.2))*1.4,E=Math.max(.02,i*Math.pow(1-p,1.15)*(.7+.85*g+.45*b)+i*.2*((m/3.1+40)%1-.5)*(1-p));a.v(t+M*E+h*p*p,m+g*.8,n+x*E+d*p*p,0,0,0,0,et(.45+.4*b+.25*p,.3,1))}o>=0&&a.strip(o,r,f,r),o=f}}function Ds(a,t,e,n,i,s,r){let c=Math.max(4,Math.round(t.R/e)),l=a.v(t.c[0],i(t.c[0],t.c[2]),t.c[2],1,0,0,0),o=1;for(let h=1;h<=c;h++){let d=h===c?.9995:h/c,u=h===c?n:Math.max(6,Math.round(yt*t.R*d/e)),p=a.n;for(let f=0;f<u;f++){let m=f/u*yt,_=r(m)*d,v=t.c[0]+Math.cos(m)*_,M=t.c[2]+Math.sin(m)*_,x=i(v,M,d),g=s(v,M,x,d);a.v(v,x,M,g[0],g[1],g[2],0,g[3])}if(o===1)for(let f=0;f<u;f++)a.t(l,p+(f+1)%u,p+f);else a.strip(l,o,p,u);l=p,o=u}}function Zc(a,t,e){let n=new en,i=.92*t,s=Math.round(yt*a.R/(1.5*t)),r=Math.round(a.depth/(1.05*t)),c=f=>Ee(a,f)*.9995,l=(f,m)=>{let _=At(f,m);return _===null?a.c[1]-2.6:_};if(e==="top")return Ds(n,a,i,s,l,(f,m,_,v)=>qc(a,f,m,_,v),f=>Ee(a,f)),n.build();let o=new Map,d=Ls(n,a,s,r,f=>{let m=o.get(f);if(m===void 0){let _=c(f);m=l(a.c[0]+Math.cos(f)*_,a.c[2]+Math.sin(f)*_),o.set(f,m)}return m},c,a.id+1),u=$t(511+a.id),p=a.id?17:13;for(let f=0;f<p;f++){let m=(f+u()*.8)/p*yt*2,_=.28+u()*.46,v=d.at(_,m),M=(.085+u()*u()*.13)*a.R;Is(n,v.x,v.y+M*1.3,v.z,M,M*1.3+a.depth*(.1+u()*.3),Math.max(7,Math.round(20/t)),Math.max(6,Math.round(20/t)),f*3.7+a.id*50+.5)}return n.build()}var Or=(a,t)=>Zc(Ot[a],{hi:1,uHi:1.15,lo:2.3,uLo:2.3}[t],t[0]==="u"?"under":"top");function Br(){let a=new en,t=$t(733);je.forEach((n,i)=>{let s={id:i+3,c:[n.x,n.y,n.z],R:n.r*1.08,depth:n.r*(1.7+t()*.7)},r=h=>Ee(s,h),c=40;Ds(a,s,.8,c,(h,d)=>wn(i,h,d),(h,d,u,p)=>{let f=Math.hypot(h-n.x,d-n.z),m=1-y(.7,1.6,f+.3*Xt(h,d));return[1-m,0,m,1]},r);let l=h=>r(h)*.9995,o=Ls(a,s,c,18,h=>wn(i,n.x+Math.cos(h)*l(h),n.z+Math.sin(h)*l(h)),l,i+7);for(let h=0;h<3;h++){let d=t()*yt,u=o.at(.3+t()*.3,d),p=n.r*(.13+t()*.1);Is(a,u.x,u.y+p*1.5,u.z,p,n.r*(.7+t()*.7),9,8,90+i*5+h)}});let e=(n,i,s,r,c,l)=>{let d=-1;for(let u=0;u<=7;u++){let p=u/7,f=a.n;for(let m=0;m<9;m++){let _=m/9*yt,v=Math.cos(_),M=Math.sin(_),x=1+.55*Ue(v*1.4+c,p*2.2,M*1.4),g=r*Math.pow(Math.sin(Math.PI*et(p*.9+.06,0,1)),.7)*(1.1-.75*p)*x;a.v(n+v*g,i+r*(.55-1.9*p)*(.8+.2*x),s+M*g,u<3?.9:0,0,0,0,1-.4*p,l)}if(d>=0)a.strip(d,9,f,9);else{let m=a.v(n,i+r*.6,s,1,0,0,0,1,l);for(let _=0;_<9;_++)a.t(m,f+(_+1)%9,f+_)}d=f}};for(let n of Ot)for(let i=0,s=0;i<160&&s<(n.id?24:18);i++){let r=t()*yt,c=n.R*(1.18+t()*.42),l=n.c[0]+Math.cos(r)*c,o=n.c[2]+Math.sin(r)*c,h=n.c[1]-3-t()*t()*n.depth*.8,d=.5+t()*t()*2.6;gi(l,o,d+2,h-3,h+3)||(e(l,h,o,d,i*1.3+n.id*40,.1+t()*.9),s++)}return a.build()}var Jc=[[-205,34,-430,52,78],[236,52,-500,66,96],[-75,92,-680,58,90],[330,6,-300,54,70],[-330,10,-250,60,84],[70,34,-760,70,110],[-170,26,210,46,70],[190,44,300,62,92],[20,78,470,56,88],[-60,14,640,74,110]];function kr(){let a=new en,t=$t(2207),e=new Ne(1,1),n=e.attributes.position;return Jc.forEach(([i,s,r,c,l],o)=>{let h={id:o+11,c:[i,s,r],R:c,depth:l},d=f=>Ee(h,f),u=(f,m,_=0)=>s+c*.2*Math.max(0,$e(f*2.4/c+o,m*2.4/c,3)+.25)*(1-_)*1.6-1.5*_;Ds(a,h,c/6,30,u,()=>[1,0,0,1],d);let p=Ls(a,h,30,13,f=>u(i+Math.cos(f)*d(f)*.9995,r+Math.sin(f)*d(f)*.9995,.9995),f=>d(f)*.9995,o+21);for(let f=0;f<4;f++){let m=t()*yt,_=p.at(.3+t()*.4,m),v=c*(.08+t()*.07);Is(a,_.x,_.y+v*1.5,_.z,v,l*(.2+t()*.3),6,5,200+o*9+f)}for(let f=0;f<9;f++){let m=t()*yt,_=Math.sqrt(t())*.75,v=i+Math.cos(m)*c*_,M=r+Math.sin(m)*c*_,x=u(v,M,_),g=c*(.05+t()*.05),b=a.n;for(let E=0;E<n.count;E++)a.v(v+n.getX(E)*g*1.5,x+g*(1.5+n.getY(E)*(.8+.3*t())),M+n.getZ(E)*g*1.5,1,0,0,0,.6);for(let E=0;E<n.count;E+=3)a.t(b+E,b+E+1,b+E+2)}}),e.dispose(),a.build()}var xt=new W,As=new W;function Lr(a,t,e,n,i,s,r=3,c=.05){let l=new mn(1,1,1,r,Math.max(r,Math.min(7,Math.round(n/Math.max(e,i)*r))),r),o=l.attributes.position,h=a.n,d=l.index,u=.16*Math.min(e,n,i),p=new Map,f=[];for(let m=0;m<o.count;m++){xt.fromBufferAttribute(o,m);let _=xt.toArray().map(g=>g.toFixed(3)).join();if(p.has(_)){f.push(p.get(_));continue}xt.set(xt.x*e,xt.y*n,xt.z*i),As.set(et(xt.x,-e/2+u,e/2-u),et(xt.y,-n/2+u,n/2-u),et(xt.z,-i/2+u,i/2-u));let v=xt.clone().sub(As);v.lengthSq()>1e-9&&v.setLength(u),xt.copy(As).add(v);let M=Ue(xt.x*2+s,xt.y*2,xt.z*2)*c*2;xt.addScaledVector(v,M*5).applyMatrix4(t);let x=a.v(xt.x,xt.y,xt.z,.25,0,0,1,et(.72+M*3+.2*(o.getY(m)+.5),.4,1));p.set(_,x),f.push(x)}for(let m=0;m<d.count;m+=3)a.t(f[d.getX(m)],f[d.getX(m+1)],f[d.getX(m+2)]);return l.dispose(),h}function zr(){let a=new en,t=$t(4411),e=[],n=new Rt,i=new Kt,s=new Me,r=new Rt,c=new W(1,1,1),l=(v,M,x,g,b,E,T,I,S,D,w)=>{n.compose(xt.set(M,x,g),i.setFromEuler(s.set(b,E,T)),c).premultiply(v),Lr(a,n,I,S,D,t()*90,w)},o=(v,M,x,g,b,E)=>{let T=xt.set(M,x,g).applyMatrix4(v).clone(),I=xt.set(0,0,1).transformDirection(v).clone();e.push({v:T,n:I,s:b,id:E})};for(let v of Rs){let M=At(v.x,v.z),x=v.s,g=r.compose(new W(v.x,M,v.z),new Kt().setFromEuler(new Me(0,v.yaw,0)),c).clone(),b=(E,T)=>(xt.set(E,0,T).applyMatrix4(g),(At(xt.x,xt.z)??M)-M);if(v.kind==="arch"){let E=2.6*x,T=4.4*x;for(let S of[-1,1]){let D=b(S*E,0)-.5,w=5;for(let L=0;L<w;L++){let C=(T-D)/(w-L);l(g,S*E+(t()-.5)*.08,D+C/2,(t()-.5)*.08,0,(t()-.5)*.12,0,(1.35-L*.05)*x,C*.985,(1.25-L*.04)*x,3),L>0&&L<4&&o(g,S*E,D+C/2,.7*x,.75*x,e.length),D+=C}}let I=9;for(let S=0;S<I;S++){if(S===6||S===7)continue;let D=Math.PI*(1-(S+.5)/I);l(g,Math.cos(D)*E*1.02,T+Math.sin(D)*E*1.02,0,0,0,D-Math.PI/2,1*x,1*x,1.15*x,2)}l(g,E*.55,b(E*.55,1.6)+.25,1.7*x,.5,.4,.3,1*x,1*x,1.1*x,2),l(g,E*1.5,b(E*1.5,2.2)+.2,2.2*x,.2,1.1,1.2,.9*x,.9*x,1.1*x,2)}else if(v.kind==="pillars"){for(let E=0;E<4;E++){let T=(E-1.5)*3.3*x,I=[5.6,3.1,6.4,1.9][E]*x,S=b(T,0)-.4;l(g,T,S+.3,0,0,0,0,1.7*x,.6,1.7*x,2),l(g,T,S+.5+I/2,0,(t()-.5)*.06,t(),(t()-.5)*.06,1*x,I,1*x,3),I>3&&o(g,T,S+I*.55,.62*x,.8*x,e.length),E===2&&l(g,T,S+.6+I,0,.05,.1,.03,1.6*x,.5,1.6*x,2)}l(g,-1.2,b(-1.2,2.4)+.35,2.4,0,.5,1.45,.95*x,3.2,.95*x,3)}else for(let E=0;E<5;E++){let T=E*1.05-.6,I=Math.cos(T)*3.4,S=Math.sin(T)*3.4-1,D=1.5+t()*1.9;l(g,I,b(I,S)+D*.42,S,(t()-.5)*.16,-T+.4,(t()-.5)*.2,.9+t()*.3,D,.5,3)}}for(let v of Ot){let M=(g,b,E,T,I)=>{let S=At(g,b),D=At(g+.4,b)-At(g-.4,b),w=At(g,b+.4)-At(g,b-.4);n.compose(xt.set(g,S-.1,b),i.setFromEuler(s.set(w/.8,I,-D/.8,"XZY")),c),Lr(a,n,E,.26,T,t()*99,2,.03)},x=v.station;M(x.x,x.z,1.15,1.15,.3);for(let g=0;g<2;g++){let b=g?11:6,E=g?1.95:1.12;for(let T=0;T<b;T++){if(g&&t()<.2)continue;let I=(T+g*.4)/b*yt;M(x.x+Math.cos(I)*E,x.z+Math.sin(I)*E,.72,.92,-I+(t()-.5)*.25)}}for(let g=.09,b=0;g<.94;g+=v.id?.0155:.022,b++){let E=Ur(v,g);M(E[0]+(t()-.5)*.5,E[1]+(t()-.5)*.4,.62+t()*.45,.55+t()*.35,t()*3)}}let h=[],d=[],u=[],p=[],f=new W(0,1,0),m=new W;e.forEach(({v,n:M,s:x,id:g},b)=>{m.crossVectors(f,M).normalize();for(let E=0;E<1;E++){let T=h.length/3;for(let[I,S]of[[-1,-1],[1,-1],[1,1],[-1,1]])h.push(v.x+M.x*.13+m.x*I*x*.5,v.y+S*x*.5,v.z+M.z*.13+m.z*I*x*.5),d.push(I,S),u.push(g);p.push(T,T+1,T+2,T,T+2,T+3)}});let _=new Ut;return _.setAttribute("position",new mt(h,3)),_.setAttribute("uv",new mt(d,2)),_.setAttribute("aId",new mt(u,1)),_.setIndex(p),{ruins:a.build(),glyphs:_}}Ke();jt();var Ae=(a,t)=>new mt(a,t);var Kc=256;function Fs(a){let t=Ot[a],e=Kc,n=t.R*1.2,i=new Uint16Array(e*e*4),s=new Float32Array(e*e),r=Je.toHalfFloat,c=2*n/e,l=t.c[1];for(let h=0,d=0;h<e;h++)for(let u=0;u<e;u++,d++)s[d]=At(t.c[0]-n+(u+.5)*c,t.c[2]-n+(h+.5)*c)??NaN;let o=Cs().filter(h=>h.isl===t.id&&h.islet<0);for(let h=0,d=0;h<e;h++)for(let u=0;u<e;u++,d++){let p=s[d],f=0,m=0,_=0;if(p===p){let v=t.c[0]-n+(u+.5)*c,M=t.c[2]-n+(h+.5)*c,x=s[d-1],g=s[d+1],b=s[d-e],E=s[d+e];m=((g===g?g:p)-(x===x?x:p))/(2*c),_=((E===E?E:p)-(b===b?b:p))/(2*c);let T=Qe(t,v,M),I=y(.9,.95,T)*1.9;if(f=(1-y(.6+I,1+I,Math.hypot(m,_)))*(1-y(.985,.999,T)),f*=y(1.8,2.8,Math.hypot(v-t.station.x,M-t.station.z))*y(3,5,Math.hypot(v-t.beacon.x,M-t.beacon.z))*y(.55,1.25,Ps(t,v,M)),t.id===1&&(f*=y(Ct.y+.15,Ct.y+.8,p+(_i(v,M)>1.4?9:0))*y(1.35,1.8,xi(v,M))),t.id===0&&(f*=z(.4,1,y(bn.r-1,bn.r+5,Math.hypot(v-bn.x,(M-bn.z)*1.1)))),f>0)for(let S of o){let D=Math.hypot(v-S.x,M-S.z);D<2&&(f*=z(.25,1,y(.5,2,D)))}}else p=l-3;i[d*4]=r(p-l),i[d*4+1]=r(f),i[d*4+2]=r(m),i[d*4+3]=r(_)}return{d:i,half:n,base:l,...jc(i,e,1/(2*n))}}var $c=[.8,1.9,4,.3];function jc(a,t,e){let n=Je.fromHalfFloat,i=new Float32Array(t*t),s=new Uint8Array(t*t);for(let c=0;c<t*t;c++)i[c]=n(a[c*4]),s[c]=a[c*4+1]>0?1:0;let r=$c.map(c=>{let l=Math.ceil(c*e*t)+1,o=new Uint8Array(t*t),h=new Uint8Array(t*t);for(let d=0;d<t;d++)for(let u=0;u<t;u++)s[d*t+u]&&o.fill(1,d*t+Math.max(0,u-l),d*t+Math.min(t,u+l+1));for(let d=0;d<t;d++)for(let u=0;u<t;u++)if(o[d*t+u])for(let p=Math.max(0,d-l);p<=Math.min(t-1,d+l);p++)h[p*t+u]=1;return h});return{N:t,h:i,grow:r}}function Vr(){let e=new Float32Array(65536),n=$t(8123),i=[];for(let u=0;u<34;u++){let p=n()*yt,f=Math.sqrt(n())*.72;i.push([Math.cos(p)*f,Math.sin(p)*f,p+(n()-.5)*1.6,.17+n()*.12,.55+n()*.45])}let s=[];for(let u=0;u<46;u++){let p=n()*yt;s.push([Math.cos(p),Math.sin(p),.55+n()*.42,.5+n()*.5,(n()-.5)*.3,(n()-.5)*.3])}for(let u=0;u<128;u++)for(let p=0;p<128;p++){let f=(p+.5)/128*2-1,m=(u+.5)/128*2-1,_=(u*256+p)*2;for(let[v,M,x,g,b]of i){let E=f-v,T=m-M,I=(E*Math.cos(x)+T*Math.sin(x))/g,S=(-E*Math.sin(x)+T*Math.cos(x))/(g*.52),D=1-I*I;D>0&&Math.abs(S)<D&&(e[_]=b*(.8+.2*Math.min(1,Math.abs(S)*5))*(.75+.25*I),e[_+1]=1)}_=(u*256+p+128)*2;for(let[v,M,x,g,b,E]of s){let T=f-b,I=m-E,S=et((T*v+I*M)/x,0,1);Math.hypot(T-v*x*S,I-M*x*S)<.05*(1.15-S)&&(e[_]=g*(.6+.4*S),e[_+1]=1)}}let r=[],c=256,l=128,o=e,h=(u,p,f,m)=>{let _=1;if(m>0){let M=.2,x=8;for(let g=0;g<12;g++){_=(M+x)/2;let b=0;for(let E=0;E<p*f;E++)u[E*2+1]*_>.42&&b++;b/(p*f)<m?M=_:x=_}}let v=new Uint8Array(p*f*4);for(let M=0;M<p*f;M++){let x=u[M*2+1],g=x>.001?u[M*2]/x:.6;v[M*4]=v[M*4+1]=v[M*4+2]=255*et(g,0,1),v[M*4+3]=255*et(x*_,0,1)}return v},d=0;for(let u=0;u<256*128;u++)e[u*2+1]>.42&&d++;for(d/=256*128,r.push({data:h(o,c,l,0),width:c,height:l});c>1||l>1;){let u=Math.max(1,c>>1),p=Math.max(1,l>>1),f=new Float32Array(u*p*2);for(let m=0;m<p;m++)for(let _=0;_<u;_++)for(let v=0;v<2;v++){let M=0;for(let x=0;x<2;x++)for(let g=0;g<2;g++)M+=o[(Math.min(l-1,m*2+x)*c+Math.min(c-1,_*2+g))*2+v];f[(m*u+_)*2+v]=M/4}o=f,c=u,l=p,r.push({data:h(o,c,l,Math.min(1,d*1.05)),width:c,height:l})}return r}var Q=(a,t,e)=>new W(a,t,e),En=class{constructor(t,e=0){this.lite=e,this.p=[],this.n=[],this.l=[],this.c=[],this.i=[],this.R=$t(t)}v(t,e,n,i,s,r,c,l,o,h){return this.p.push(t.x,t.y,t.z),this.n.push(e.x,e.y,e.z),this.l.push(n,i,s,r),this.c.push(c,l,o,h),this.p.length/3-1}tube(t,e,n,i,s,r=0){let c=new gn(t),l=this.lite?2:Math.max(3,t.length*2),o=Q(),h=Q(),d=Q(),u=Q(),p=Q(.13,.2,1).normalize(),f=-1;this.lite&&(i=4);for(let m=0;m<=l;m++){let _=m/l,v=c.getPoint(_);c.getTangent(_,o),h.crossVectors(o,p).normalize(),d.crossVectors(o,h);let M=this.p.length/3;for(let x=0;x<i;x++){let g=x/i*yt,b=z(e,n,Math.pow(_,.8))*(1+r*Math.exp(-_*9)*(.8+.7*Math.cos(g*3+1)));u.copy(h).multiplyScalar(Math.cos(g)).addScaledVector(d,Math.sin(g)),this.v(v.clone().addScaledVector(u,b),u,-1,_*6,v.y*.004*v.y*.12,.6+.4*_,s[0],s[1],s[2],0)}if(f>=0)for(let x=0;x<i;x++){let g=(x+1)%i;this.i.push(f+x,f+g,M+x,f+g,M+g,M+x)}f=M}}blob(t,e,n,i,s,r,c,l,o,h=0){let d=this.R;if(this.lite&&(s=Math.round(s*.42),r*=1.42),o){let _=new Ne(this.lite?1.12:1,this.lite?0:1),v=_.attributes.position,M=new Map,x=[];for(let g=0;g<v.count;g++){let b=Q().fromBufferAttribute(v,g),E=b.toArray().map(T=>T.toFixed(2)).join();M.has(E)||M.set(E,this.v(Q(t.x+b.x*e*o,t.y+b.y*n*o,t.z+b.z*i*o),b,-2,0,.35,.62+.25*b.y,l[0],l[1],l[2],.5)),x.push(M.get(E))}this.i.push(...x),_.dispose()}let u=Q(),p=Q(),f=Q(),m=Q();for(let _=0;_<s;_++){let v=1-2*(_+.5)/s,M=h?z(v,Math.abs(v)*.9+.05,h):v,x=_*2.39996+d()*.5,g=Math.sqrt(1-M*M);u.set(Math.cos(x)*g,M,Math.sin(x)*g);let b=.8+d()*.28,E=Q(t.x+u.x*e*b,t.y+u.y*n*b,t.z+u.z*i*b);p.set(u.x/e,u.y/n,u.z/i).normalize();let T=p.clone().add(Q(d()-.5,d()-.5,d()-.5).multiplyScalar(1.1)).normalize();f.set(d()-.5,d()*.4,d()-.5).cross(T).normalize(),m.crossVectors(T,f);let I=r*(.75+d()*.5),S=this.p.length/3,D=et(.52+.4*u.y+.16*d(),.25,1),w=.85+d()*.3,L=.55+.45*d(),C=p.clone().multiplyScalar(.8).add(Q(0,.35,0));for(let[U,R]of[[-1,-1],[1,-1],[1,1],[-1,1]])this.v(E.clone().addScaledVector(f,U*I).addScaledVector(m,R*I),C.clone().addScaledVector(f,U*.25).addScaledVector(m,R*.25).normalize(),c*.5+(U*.5+.5)*.496+.002,R*.5+.5,L+(U+R)*.1,D,l[0]*w,l[1]*w,l[2]*w,1);this.i.push(S,S+1,S+2,S,S+2,S+3)}}geo(t){let e=this.p.length/3,n=t.i.map(r=>r+e),i=this.i.slice();for(let r of["p","n","l","c"])for(let c of t[r])this[r].push(c);this.i=i;let s=this.geo0();return s.userData.lite=new he(n,1),s}geo0(){let t=0,e=[];for(let i=0;i<this.i.length;)this.c[this.i[i]*4+3]>.75?(t++&1&&e.push(...this.i.slice(i,i+6)),i+=6):(e.push(this.i[i],this.i[i+1],this.i[i+2]),i+=3);let n=new Fe;return n.userData.far=new he(e,1),n.setAttribute("position",Ae(this.p,3)),n.setAttribute("normal",Ae(this.n,3)),n.setAttribute("aL",Ae(this.l,4)),n.setAttribute("aC",Ae(this.c,4)),n.setIndex(this.i),n}};function Wr(){let a=Hr(0),t=Hr(1);return a.map((e,n)=>e.geo(t[n]))}function Hr(a){let t=[.13,.085,.06],e=new En(11,a),n=new En(23,a),i=new En(37,a);{let s=Q(.75,4.6,.1);e.tube([Q(0,-.4,0),Q(.1,1.4,.12),Q(.62,3.1,-.1),s],.36,.2,8,t,.9);let r=[[-1.9,6.1,.6,2.2,.62],[2.9,6.6,-.5,2.3,.62],[.6,7.3,-2,2,.58],[.9,7,2.1,2,.58],[.5,8.2,.1,2.35,.72]];for(let[c,l,o,h,d]of r)e.tube([s.clone(),Q(z(s.x,c,.45),z(s.y,l,.45)+.25,z(s.z,o,.45)),Q(c,l-.1,o)],.17,.05,5,t),e.blob(Q(c,l,o),h,d,h*.95,46,.66,1,[.062,.125,.045],.72,.55)}{let s=Q(-.2,2.6,.15);n.tube([Q(0,-.4,0),Q(.25,1,0),Q(-.05,1.9,.1),s],.34,.22,8,[.12,.075,.07],.8);for(let[r,c,l,o]of[[-1.7,4.5,.5,1.55],[1.5,4.4,.9,1.6],[.2,4.7,-1.6,1.6],[.1,6.3,.2,1.85],[-.4,4.4,1.9,1.35],[1.5,5.8,-.9,1.25]])n.tube([s.clone(),Q(z(s.x,r,.5),z(s.y,c,.4),z(s.z,l,.5)),Q(r,c-.4,l)],.15,.05,5,[.12,.075,.07]),n.blob(Q(r,c,l),o,o*.8,o,44,.6,0,[.78,.3,.34],.74)}{i.tube([Q(0,-.4,0),Q(.06,2,.03),Q(-.05,5,0),Q(0,9,0)],.22,.05,7,t,.6);for(let[s,r,c,l]of[[2.7,.95,1.3,40],[4.6,1.2,1.6,54],[6.8,1.05,1.6,48],[8.9,.72,1.4,34],[10.4,.36,1.1,16]])i.blob(Q(Math.sin(s*1.7)*.14,s,Math.cos(s*2.1)*.14),r,c,r,l,.52,0,[.17,.215,.045],.78)}return[e,n,i]}var Tn=class{constructor(){this.p=[],this.n=[],this.k=[],this.s=[],this.i=[]}v(t,e,n,i,s,r){return this.p.push(t.x,t.y,t.z),this.n.push(e.x,e.y,e.z),this.k.push(n[0],n[1],n[2],i),this.s.push(s,r),this.p.length/3-1}lathe(t,e,n,i,s,r,c,l=0){let o=-1;for(let h=0;h<t.length;h++){let[d,u,p,f]=t[h],m=t[Math.max(0,h-1)],_=t[Math.min(t.length-1,h+1)],v=-(_[0]-m[0]),M=_[1]-m[1],x=this.p.length/3;for(let g=0;g<n;g++){let b=g/n*yt,E=Math.cos(b),T=Math.sin(b);this.v(Q(i+E*d+u*l,s+u,r+T*d),Q(E*M,v,T*M).normalize(),e.map(I=>I*f),p,c,.8)}if(o>=0)for(let g=0;g<n;g++){let b=(g+1)%n;this.i.push(o+g,x+g,o+b,o+b,x+g,x+b)}o=x}}geo(){let t=new Fe;return t.setAttribute("position",Ae(this.p,3)),t.setAttribute("normal",Ae(this.n,3)),t.setAttribute("aK",Ae(this.k,4)),t.setAttribute("aS",Ae(this.s,2)),t.setIndex(this.i),t}};function Gr(){let a=$t(601),t=new Tn,e=new Tn,n=new Tn;for(let s=0;s<8;s++){let r=s/8*yt+a()*.4,c=Math.cos(r),l=Math.sin(r),o=.8+a()*.35,h=u=>Q(c*o*u,.62*Math.sin(u*2.15)*o,l*o*u),d=8;for(let u=0;u<d;u++){let p=u/d,f=(u+.55)/d,m=h(p),_=h((u+1)/d),v=.27*Math.sin(Math.PI*Math.pow(f,.6))*o+.02,M=[.07+.05*f,.17+.1*f,.045];for(let x of[-1,1]){let g=h(Math.min(1,f+.1)).add(Q(-l*x*v,-v*.25,c*x*v)),b=Q(-l*x*.3,1,c*x*.3).normalize(),E=Ns(t,m,b,M,f),T=Ns(t,_,b,M,f),I=Ns(t,g,b,M.map(S=>S*1.35),f);t.i.push(E,T,I)}}}let i=[[0,0,.34,.3],[.3,.12,.2,.2],[-.16,.26,.24,.17],[-.26,-.18,.14,.12]];for(let[s,r,c,l]of i){e.lathe([[l*.24,-.05,0,.7],[l*.16,c,.35,1]],[.62,.56,.46],5,s,0,r,.05);let o=h=>[[h*.15,c,1,1],[h*.95,c-h*.06,.75,1],[h,c+h*.05,.3,.9],[h*.82,c+h*.42,.22,1],[h*.45,c+h*.66,.16,1.1],[.001,c+h*.74,.14,1.15]];e.lathe(o(l),[.16,.42,.5],8,s,0,r,.08)}for(let s=0;s<3;s++){let r=s*2.1+.4,c=1+s*.22,l=Math.cos(r),o=Math.sin(r),h=u=>Q(l*.62*u*u*c,c*(u*1.25-.42*u*u*u),o*.62*u*u*c),d=-1;for(let u=0;u<=7;u++){let p=u/7,f=h(p),m=n.p.length/3;for(let _=0;_<4;_++){let v=_/4*yt,M=.022*(1.3-p);n.v(Q(f.x+Math.cos(v)*M,f.y,f.z+Math.sin(v)*M),Q(Math.cos(v),.2,Math.sin(v)),[.09,.17,.08],.03,p*.5,.8)}if(d>=0)for(let _=0;_<4;_++){let v=(_+1)%4;n.i.push(d+_,m+_,d+v,d+v,m+_,m+v)}d=m}for(let u=0;u<4;u++){let p=.52+u*.155,f=h(p),m=.095-u*.011;n.lathe([[.012,.02,.1,.8],[m*.7,-m*.5,.45,1],[m*.86,-m*1.4,.8,1],[m*1.3,-m*2.1,1,1.1],[m*.5,-m*1.3,1,1.2]],[.52,.4,.86],5,f.x,f.y-.03,f.z,p*.6+.1)}for(let u=0;u<2;u++){let p=r+2+u*2,f=Q(0,1,0),m=n.v(Q(0,0,0),f,[.05,.12,.04],0,0,.6),_=n.v(Q(Math.cos(p-.3)*.3,.16,Math.sin(p-.3)*.3),f,[.08,.18,.06],0,.1,.9),v=n.v(Q(Math.cos(p+.3)*.3,.16,Math.sin(p+.3)*.3),f,[.08,.18,.06],0,.1,.9),M=n.v(Q(Math.cos(p)*.62,.1,Math.sin(p)*.62),f,[.11,.24,.08],0,.1,1);n.i.push(m,_,M,m,M,v)}}return[t.geo(),e.geo(),n.geo()]}var Ns=(a,t,e,n,i)=>a.v(t,e,n,.02,.15+i*.6,.55+.45*i);var Rm=new Float32Array(20),Cm=new Rt,Pm=new W(9e9,0,0),Lm=new W,Im=new W;Gr.cache=Gr();Ke();jt();var Qc=a=>a,th=null;try{let a=await Promise.resolve().then(()=>(Ts(),Cr));a.atmos&&(Qc=a.atmos),a.ATMOS_GLSL&&(th=a)}catch{}var eh=0,Ce=1;function nh(a,t){return a.map(e=>{let[n,i,s]=e.a,r=e.k??.1,c=t[e.bone]??0,l=!!e.sub,o={t:eh,ax:n,ay:i,az:s,k:Math.max(r,1e-4),bone:c,sub:l,col:e.color||[.5,.5,.5],mark:e.mark??0,u0:0,u1:0,bx:0,by:0,bz:0,r1:0,r2:0,l2:1,rr:0,a2:1,il2:1,sx:e.sx??1,m:null,R:null,w:1,reach:0};if(Array.isArray(e.u)?(o.u0=e.u[0],o.u1=e.u[1]):o.u0=o.u1=e.u??.5,e.type==="ellipsoid"){if(o.t=Ce,e.b){let h=e.b[0]-n,d=e.b[1]-i,u=e.b[2]-s,p=Math.hypot(h,d,u)||1e-6;h/=p,d/=p,u/=p;let f=1-h*h,m=-h*d,_=-h*u,v=Math.hypot(f,m,_);v<.05&&(f=0,m=0,_=1,v=1),f/=v,m/=v,_/=v;let M=d*_-u*m,x=u*f-h*_,g=h*m-d*f;o.ax=(n+e.b[0])/2,o.ay=(i+e.b[1])/2,o.az=(s+e.b[2])/2,o.m=[f,m,_,h,d,u,M,x,g],o.R=[e.r1,p/2,e.r2??e.r1]}else o.m=[1,0,0,0,1,0,0,0,1],o.R=e.r||[e.r1,e.r1,e.r1];o.reach=Math.max(...o.R),o.w=e.w??.8*(o.R[0]+o.R[2])/2,o.minR=Math.min(...o.R)}else{let h=e.b||[n,i+.001,s];o.bx=h[0]-n,o.by=h[1]-i,o.bz=h[2]-s,o.r1=e.r1,o.r2=e.r2??(e.type==="cone"?.004:e.r1),o.l2=Math.max(o.bx**2+o.by**2+o.bz**2,1e-9),o.rr=o.r1-o.r2,o.a2=Math.max(o.l2-o.rr*o.rr,1e-9),o.il2=1/o.l2,o.reach=Math.sqrt(o.l2)+Math.max(o.r1,o.r2),o.w=e.w??.8*(o.r1+o.r2)/2}return o})}function Us(a,t,e,n){let i=t-a.ax,s=e-a.ay,r=n-a.az;if(a.t===Ce){let _=a.m,v=a.R,M=(_[0]*i+_[1]*s+_[2]*r)/v[0],x=(_[3]*i+_[4]*s+_[5]*r)/v[1],g=(_[6]*i+_[7]*s+_[8]*r)/v[2],b=Math.sqrt(M*M+x*x+g*g);if(b<1e-4)return-a.minR;let E=M/v[0],T=x/v[1],I=g/v[2];return b*(b-1)/Math.sqrt(E*E+T*T+I*I)}let c=a.sx;c!==1&&(i/=c);let l=a.l2,o=i*a.bx+s*a.by+r*a.bz,h=o-l,d=l*(l*(i*i+s*s+r*r)-o*o);d<0&&(d=0);let u=o*o*l,p=h*h*l,f=(a.rr<0?-1:1)*a.rr*a.rr*d,m;return(h<0?-1:1)*a.a2*p>f?m=Math.sqrt(d+p)*a.il2-a.r2:(o<0?-1:1)*a.a2*u<f?m=Math.sqrt(d+u)*a.il2-a.r1:m=(Math.sqrt(d*a.a2*a.il2)+o*a.rr)*a.il2-a.r1,c<1?m*(.5+.5*c):m}function ih(a,t,e,n){if(a.t!==Ce)return Us(a,t,e,n)*(a.sx>1?1/a.sx:1);let i=a.m,s=a.R,r=t-a.ax,c=e-a.ay,l=n-a.az;return Math.hypot(Math.max(0,Math.abs(i[0]*r+i[1]*c+i[2]*l)-s[0]),Math.max(0,Math.abs(i[3]*r+i[4]*c+i[5]*l)-s[1]),Math.max(0,Math.abs(i[6]*r+i[7]*c+i[8]*l)-s[2]))}function Re(a,t,e,n,i){let s=1e3;for(let r=0;r<a.length;r++){let c=a[r],l=Us(c,e,n,i),o=c.k;if(c.sub){let h=o-Math.abs(s+l);s=Math.max(s,-l),h>0&&(s+=h*h/(4*o))}else{let h=o-Math.abs(s-l);l<s&&(s=l),h>0&&(s-=h*h/(4*o))}}if(t!==null){let r=t-n,c=.04,l=c-Math.abs(s-r);s=Math.max(s,r),l>0&&(s+=l*l/(4*c))}return s}var _t=8;function Xr(a,t,e,n,i,s){let r=1e9,c=1e9,l=1e9,o=-1e9,h=-1e9,d=-1e9;if(n)[r,c,l]=n.c.map(N=>N-n.r-e),[o,h,d]=n.c.map(N=>N+n.r+e);else for(let N of a)if(!N.sub){let F=N.t===Ce?0:N.bx,A=N.t===Ce?0:N.by,O=N.t===Ce?0:N.bz,q=N.t===Ce?N.reach:Math.max(N.r1,N.r2),Y=q*Math.max(1,N.sx);r=Math.min(r,N.ax-Y,N.ax+F-Y),o=Math.max(o,N.ax+Y,N.ax+F+Y),c=Math.min(c,N.ay-q,N.ay+A-q),h=Math.max(h,N.ay+q,N.ay+A+q),l=Math.min(l,N.az-q,N.az+O-q),d=Math.max(d,N.az+q,N.az+O+q)}t!==null&&(c=Math.max(c,t));let u=2*e,p=Math.max(-r,o)+u;!n||Math.abs(n.c[0])<1e-6?(r=-Math.ceil(p/e)*e,o=-r):(r-=u,o+=u),c-=u,l-=u,h+=u,d+=u;let f=Math.ceil((o-r)/e/_t)+1,m=Math.ceil((h-c)/e/_t)+1,_=Math.ceil((d-l)/e/_t)+1,v=f*_t,M=m*_t,x=_*_t,g=v,b=v*M,E=new Float32Array(v*M*x),T=new Int32Array(v*M*x).fill(-1),I=e*_t/2,S=I*1.7321,D=S*1.35+e*2.5,w=[];for(let N=0;N<_;N++)for(let F=0;F<m;F++)for(let A=0;A<f;A++){let O=r+A*_t*e+I,q=c+F*_t*e+I,Y=l+N*_t*e+I,$=null,J=1e3;if(!n||Math.hypot(O-n.c[0],q-n.c[1],Y-n.c[2])<n.r+S+e){let st=a.map(ot=>ih(ot,O,q,Y)),rt=Re(a,null,O,q,Y);J=rt,(Math.abs(rt)<D||t!==null&&rt<D&&Math.abs(q-t)<D)&&($=a.filter((ot,Pt)=>st[Pt]<S*1.2+e*2+Math.max(ot.k,ot.sub?0:ot.w)))}let it=A*_t,bt=F*_t,ct=N*_t;if(!$){let st=J<0?-1e3:1e3;for(let rt=0;rt<_t;rt++)for(let ot=0;ot<_t;ot++)E.fill(st,it+(bt+ot)*g+(ct+rt)*b,it+_t+(bt+ot)*g+(ct+rt)*b);continue}w.push({ox:it,oy:bt,oz:ct,live:$});for(let st=0;st<_t;st++)for(let rt=0;rt<_t;rt++)for(let ot=0;ot<_t;ot++)E[it+ot+(bt+rt)*g+(ct+st)*b]=Re($,t,r+(it+ot)*e,c+(bt+rt)*e,l+(ct+st)*e)}let L=new Int32Array(8),C=new Float64Array(8),U=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],R=e*.35,V=[0,0,0],P=(N,F,A,O)=>{let q=Re(N,t,F+R,A-R,O-R),Y=Re(N,t,F-R,A-R,O+R),$=Re(N,t,F-R,A+R,O-R),J=Re(N,t,F+R,A+R,O+R);return V[0]=(q-Y-$+J)/(4*R),V[1]=(-q-Y+$+J)/(4*R),V[2]=(-q+Y-$+J)/(4*R),(q+Y+$+J)/4};for(let N of w)for(let F=0;F<_t;F++)for(let A=0;A<_t;A++)for(let O=0;O<_t;O++){let q=N.ox+O,Y=N.oy+A,$=N.oz+F;if(q+1>=v||Y+1>=M||$+1>=x)continue;let J=q+Y*g+$*b,ut=0;for(let ht=0;ht<8;ht++)L[ht]=J+(ht&1)+(ht>>1&1)*g+(ht>>2)*b,C[ht]=E[L[ht]],C[ht]<0&&(ut|=1<<ht);if(ut===0||ut===255)continue;let it=r+(q+.5)*e,bt=c+(Y+.5)*e,ct=l+($+.5)*e;if(n&&Math.hypot(it-n.c[0],bt-n.c[1],ct-n.c[2])>n.r)continue;let st=!1;for(let ht of i)if(Math.hypot(it-ht.c[0],bt-ht.c[1],ct-ht.c[2])<ht.r-2.6*e){st=!0;break}if(st)continue;let rt=0,ot=0,Pt=0,Ht=0;for(let[ht,se]of U)if(C[ht]<0!=C[se]<0){let pe=C[ht]/(C[ht]-C[se]);rt++,ot+=(ht&1)+pe*((se&1)-(ht&1)),Pt+=(ht>>1&1)+pe*((se>>1&1)-(ht>>1&1)),Ht+=(ht>>2)+pe*((se>>2)-(ht>>2))}ot=r+(q+ot/rt)*e,Pt=c+(Y+Pt/rt)*e,Ht=l+($+Ht/rt)*e;for(let ht=0;ht<2;ht++){let se=ht?Re(N.live,t,ot,Pt,Ht):P(N.live,ot,Pt,Ht),pe=V[0]*V[0]+V[1]*V[1]+V[2]*V[2];if(pe<.05)break;let sn=et(se/pe,-e*.45,e*.45);ot-=V[0]*sn,Pt-=V[1]*sn,Ht-=V[2]*sn}P(N.live,ot,Pt,Ht);let nn=Math.hypot(V[0],V[1],V[2])||1;T[J]=s.vert(ot,Pt,Ht,V[0]/nn,V[1]/nn,V[2]/nn,N.live,e)}let H=s.pos,G=(N,F,A,O,q)=>{if(N<0||F<0||A<0||O<0)return;if(q){let $=F;F=O,O=$}let Y=($,J)=>(H[$*3]-H[J*3])**2+(H[$*3+1]-H[J*3+1])**2+(H[$*3+2]-H[J*3+2])**2;Y(N,A)<=Y(F,O)?s.idx.push(N,F,A,N,A,O):s.idx.push(F,A,O,F,O,N)};for(let N of w)for(let F=0;F<_t;F++)for(let A=0;A<_t;A++)for(let O=0;O<_t;O++){let q=N.ox+O,Y=N.oy+A,$=N.oz+F;if(!q||!Y||!$||q+1>=v||Y+1>=M||$+1>=x)continue;let J=q+Y*g+$*b,ut=E[J]<0;ut!==E[J+1]<0&&G(T[J-g-b],T[J-b],T[J],T[J-g],!ut),ut!==E[J+g]<0&&G(T[J-1-b],T[J-1],T[J],T[J-b],!ut),ut!==E[J+b]<0&&G(T[J-1-g],T[J-g],T[J],T[J-1],!ut)}}function qr(a){let t={};a.bones.forEach((x,g)=>{t[x.name]=g});let e=a.bones.length,n=new Float64Array(e),i=[],s=[],r=[],c=[],l=[],o=[],h=[],d=[],u=[],p="main",f={x:0,y:0,z:0,nx:0,ny:0,nz:0,r:0,g:0,b:0,mark:0,u:0,ao:1,bone:"",part:p},m=()=>{let x=[[0,0],[0,0],[0,0],[0,0],[0,0]];for(let E=0;E<e;E++){let T=n[E];if(T<=x[4][1])continue;let I=4;for(;I>0&&x[I-1][1]<T;)x[I]=x[I-1],I--;x[I]=[E,T]}let g=0,b=x[4][1];for(let E=0;E<4;E++)g+=x[E][1]-=b;g<=0&&(x[0][1]=1,g=1);for(let E=0;E<4;E++)h.push(x[E][0]),d.push(x[E][1]/g);return x[0][0]},_={pos:i,idx:u,vert(x,g,b,E,T,I,S,D){n.fill(0);let w=1e9,L=S.map(N=>{if(N.sub)return 1e9;let F=Us(N,x,g,b);return F<w&&(w=F),F}),C=0,U=0,R=0,V=0,P=0,H=0;for(let N=0;N<S.length;N++){let F=S[N];if(F.sub)continue;let A=1-(L[N]-w)/F.w;if(A<=0)continue;let O=A*A;O>n[F.bone]&&(n[F.bone]=O);let q=F.t===Ce?0:et(((x-F.ax)*F.bx+(g-F.ay)*F.by+(b-F.az)*F.bz)*F.il2,0,1),Y=F.col,$=O*O;C+=$,U+=Y[0]*$,R+=Y[1]*$,V+=Y[2]*$,P+=F.mark*$,H+=(F.u0+(F.u1-F.u0)*q)*$}let G=0;for(let N=1;N<=2;N++){let F=(N===1?.4:1.4)*(a.ao??.12);G+=Math.max(0,F-Re(S,null,x+E*F,g+T*F,b+I*F))/F*.8}return f.x=x,f.y=g,f.z=b,f.nx=E,f.ny=T,f.nz=I,f.r=U/C,f.g=R/C,f.b=V/C,f.mark=P/C,f.u=H/C,f.ao=et(1-G*.55,.25,1),f.part=p,f.bone=a.bones[m()].name,a.paint&&a.paint(f),i.push(x,g,b),s.push(E,T,I),r.push(f.r,f.g,f.b),c.push(et(f.mark,0,1)),l.push(f.u),o.push(0,0,0,f.ao),i.length/3-1}},v={};for(let x of a.prims)(v[x.part||"main"]||=[]).push(x);for(let x in v){p=x;let g=nh(v[x],t),b=x==="main",E=b?a.floor??null:null,T=b?a.lod||[]:[];Xr(g,E,a.parts?.[x]?.res||a.res,null,T,_),T.forEach(I=>Xr(g,E,I.res,I,[],_))}for(let x of a.sheets||[]){let g=i.length/3,b={x:0,y:0,z:0,color:null,mark:0,body:0,skin:null},E=[];for(let T=0;T<=x.nv;T++)for(let I=0;I<=x.nu;I++){let S=I/x.nu,D=T/x.nv,w=.001;x.at(S,D,b);let L=[b.x,b.y,b.z],C=b.color?b.color.slice():[0,0,0],U=b.body,R=b.mark;n.fill(0);for(let[O,q]of b.skin)n[t[O]]+=Math.max(0,q);m();let V=h[h.length-4],P=S>.5?-w:w,H=D>.5?-w:w;x.at(S+P,D,b);let G=[(b.x-L[0])/P,(b.y-L[1])/P,(b.z-L[2])/P];x.at(S,D+H,b);let N=[(b.x-L[0])/H,(b.y-L[1])/H,(b.z-L[2])/H],F=[G[1]*N[2]-G[2]*N[1],G[2]*N[0]-G[0]*N[2],G[0]*N[1]-G[1]*N[0]],A=Math.hypot(...F);F=A>1e-9?F.map(O=>O/A):[0,0,0],E.push(A>1e-9),x.paint&&(f.x=L[0],f.y=L[1],f.z=L[2],f.nx=F[0],f.ny=F[1],f.nz=F[2],f.u=U,f.part="main",f.bone=a.bones[V].name,f.mark=0,a.paint(f),C[0]=f.r,C[1]=f.g,C[2]=f.b,R=et(f.mark,0,1)),i.push(...L),s.push(...F),r.push(...C),c.push(R),l.push(U),o.push(x.kind,S,D,1)}E.forEach((T,I)=>{if(T)return;let S=I%(x.nu+1),D=I/(x.nu+1)|0,w=g+D*(x.nu+1)+et(S+(S?-1:1),0,x.nu);for(let L=0;L<3;L++)s[(g+I)*3+L]=s[w*3+L]||(L===1?1:0)});for(let T=0;T<x.nv;T++)for(let I=0;I<x.nu;I++){let S=g+T*(x.nu+1)+I,D=S+x.nu+1;u.push(S,S+1,D+1,S,D+1,D)}}for(let x of a.bits||[]){let g=x.sides||6,b=x.rings||4,E=i.length/3,T=x.b.map((U,R)=>U-x.a[R]),I=Math.hypot(...T),S=T.map(U=>U/I),D=x.bend||[0,0,0],w=Math.abs(S[1])<.9?[S[2],0,-S[0]]:[1,0,0],L=Math.hypot(...w);w=w.map(U=>U/L);let C=[S[1]*w[2]-S[2]*w[1],S[2]*w[0]-S[0]*w[2],S[0]*w[1]-S[1]*w[0]];for(let U=0;U<=b;U++){let R=U/b,V=x.r*(x.round?Math.sqrt(Math.max(0,1-R*R)):(1-R)**.75),P=R*R;for(let H=0;H<g;H++){let G=H/g*Math.PI*2,N=Math.cos(G),F=Math.sin(G),A=[0,1,2].map(Y=>w[Y]*N+C[Y]*F*(x.flat??1)+S[Y]*(x.round?R:.25)),O=Math.hypot(...A),q=.75+.25*R;for(let Y=0;Y<3;Y++)i.push(x.a[Y]+T[Y]*R+D[Y]*P+(w[Y]*N+C[Y]*F*(x.flat??1))*V),s.push(A[Y]/O),r.push(x.color[Y]*q);c.push(0),l.push(x.u??.5),o.push(0,0,0,1),h.push(t[x.bone],0,0,0),d.push(1,0,0,0)}}for(let U=0;U<b;U++)for(let R=0;R<g;R++){let V=E+U*g+R,P=E+U*g+(R+1)%g;u.push(V,P,V+g),U<b-1&&u.push(P,P+g,V+g)}}let M=new Ut;return M.setAttribute("position",new mt(i,3)),M.setAttribute("normal",new mt(s,3)),M.setAttribute("color",new mt(r,3)),M.setAttribute("mark",new mt(c,1)),M.setAttribute("body",new mt(l,1)),M.setAttribute("skAux",new mt(o,4)),M.setAttribute("skinIndex",new he(h,4)),M.setAttribute("skinWeight",new mt(d,4)),M.setIndex(u),M.computeBoundingSphere(),M.computeBoundingBox(),{geometry:M,bones:a.bones}}function Yr(){let e=$t(90125),n=[],i=new Float32Array(256*256),s=new Uint8Array(256*256*4);for(let o=0;o<400;o++)n.push(e()*.8+.1,e()*.8+.1,.75+e()*.5);for(let o=0;o<256;o++)for(let h=0;h<256;h++){let d=h/256*20,u=o/256*20,p=Math.floor(d),f=Math.floor(u),m=9,_=9;for(let v=-1;v<2;v++)for(let M=-1;M<2;M++){let x=((f+v+20)%20*20+(p+M+20)%20)*3,g=Math.hypot(p+M+n[x]-d,f+v+n[x+1]-u)*n[x+2];g<m?(_=m,m=g):g<_&&(_=g)}i[o*256+h]=y(0,.42,_-m)*(.75+.25*(1-m))}let r=8,c=Array.from({length:r*r},e),l=(o,h,d)=>{let u=o*d,p=h*d,f=Math.floor(u),m=Math.floor(p),_=y(0,1,u-f),v=y(0,1,p-m),M=(x,g)=>c[(g%d+d)%d%r*r+(x%d+d)%d%r];return(M(f,m)*(1-_)+M(f+1,m)*_)*(1-v)+(M(f,m+1)*(1-_)+M(f+1,m+1)*_)*v};for(let o=0;o<256;o++)for(let h=0;h<256;h++){let d=(o*256+h)*4,u=p=>(p+256)%256;s[d]=et(128+(i[o*256+u(h+1)]-i[o*256+u(h-1)])*260,0,255),s[d+1]=et(128+(i[u(o+1)*256+h]-i[u(o-1)*256+h])*260,0,255),s[d+2]=i[o*256+h]*255,s[d+3]=(l(h/256,o/256,4)*.6+l(h/256,o/256,8)*.4)*255}return s}var Um={uSunDir:{value:new W(.3,.5,.8).normalize()},uSunCol:{value:new gt(3,2.6,2)},uSkyHor:{value:new gt(.5,.6,.8)},uDusk:{value:0},uNight:{value:0},uTime:{value:0}},sh=`
uniform highp float gK; uniform highp vec4 gHeart; uniform highp float gFreq;
highp float gh(highp vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
highp float gn(highp vec3 p){ highp vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }
highp float gField(highp vec3 p){ return .42 * gn(p * gFreq + 7.) + .18 * gn(p * gFreq * 2.7 + 3.) + .4 * min(1., distance(p, gHeart.xyz) * gHeart.w); }
highp float gEdge(){ return mix(.06, .96, gK); }`;var Om=sh+`
varying highp vec3 gP; varying vec4 gM; varying vec3 gR; uniform vec3 gLake;
void main(){ if (gM.z < .12 || (gK < 1. && gField(gP) > gEdge() + .004)) discard; gl_FragColor = vec4(0.); }`;function de(a){let t=qr(a),e=qr({...a,sheets:a.sheets?.map(c=>c.far?{...c,nu:c.far[0],nv:c.far[1]}:c),bits:a.bits?.filter(c=>!c.near),res:a.res*2.1,lod:[],parts:Object.fromEntries(Object.entries(a.parts||{}).map(([c,l])=>[c,{...l,res:(l.res||a.res)*1.8}]))}).geometry,n=t.geometry,i=n.attributes.position.count,s=new Ut,r=new Ut;for(let c in n.attributes){let l=n.attributes[c],o=e.attributes[c],h=new l.array.constructor(l.array.length+o.array.length);h.set(l.array),h.set(o.array,l.array.length);let d=new Dt(h,l.itemSize);s.setAttribute(c,d),r.setAttribute(c,d)}return s.setIndex(n.index),r.setIndex(Array.from(e.index.array,c=>c+i)),s.boundingSphere=r.boundingSphere=n.boundingSphere,s.boundingBox=r.boundingBox=n.boundingBox,{geometry:s,light:r}}jt();jt();var X=a=>[a>>16&255,a>>8&255,a&255].map(t=>(t/=255,t<=.04045?t/12.92:((t+.055)/1.055)**2.4)),B=(a,t,e)=>[a[0]+(t[0]-a[0])*e,a[1]+(t[1]-a[1])*e,a[2]+(t[2]-a[2])*e],Bs=(a,t,e,n,i)=>a.map((s,r)=>.5*(2*t[r]+(e[r]-a[r])*i+(2*a[r]-5*t[r]+4*e[r]-n[r])*i*i+(3*t[r]-a[r]-3*e[r]+n[r])*i*i*i));function dt(a,t,e={}){let n=[],i=e.n||3,s=r=>a[et(r,0,a.length-1)];for(let r=0;r<a.length-1;r++)for(let c=0;c<i;c++){let l=Bs(s(r-1),s(r),s(r+1),s(r+2),c/i),o=Bs(s(r-1),s(r),s(r+1),s(r+2),(c+1)/i);n.push({type:"capsule",a:l.slice(0,3),b:o.slice(0,3),r1:Math.max(l[3],.003),r2:Math.max(o[3],.003),u:[l[4],o[4]],bone:t[r],k:e.k??.05,sx:e.sx,w:e.w&&e.w(r),part:e.part,mark:e.mark})}return n}var k=(a,t,e,n,i,s,r,c)=>({type:"capsule",bone:a,a:t,b:e,r1:n,r2:i,k:s,u:r,...c}),j=(a,t,e,n,i,s,r,c)=>({type:"ellipsoid",bone:a,a:t,b:e,r1:n,r2:i,k:s,u:r,...c}),Z=(a,t,e,n,i,s)=>({type:"ellipsoid",bone:a,a:t,r:e,k:n,u:i,...s}),Zr=a=>a.replace(/^(F|B)L/,"$1R").replace(/^wingL/,"wingR"),Os=a=>a&&[-a[0],a[1],a[2]],lt=a=>a.flatMap(t=>[t,{...t,a:Os(t.a),b:Os(t.b),bend:Os(t.bend),bone:Zr(t.bone)}]),fe=a=>a.flatMap(t=>[t,{...t,at(e,n,i){t.at(e,t.kind?n:1-n,i),i.x=-i.x,i.skin=i.skin.map(([s,r])=>[Zr(s),r])}}]),kt=a=>a.map(([t,e,...n])=>({name:t,parent:e,pos:n})),zt=(a,t)=>{let e=Math.cos(t),n=Math.sin(t);return(i,s,r)=>[i+a[0],a[1]+s*e-r*n,a[2]+s*n+r*e]},Mt=(a,t)=>{let e=a.length-1,n=Math.min(Math.floor(t*e),e-1),i=s=>a[et(s,0,e)];return Bs(i(n-1),i(n),i(n+1),i(n+2),t*e-n)},Et=(a,t,e,n,i,s)=>({kind:0,nu:t,nv:e,at(r,c,l){let o=Mt(a,r),h=Mt(a,Math.max(0,r-.01)),d=Mt(a,Math.min(1,r+.01)),u=[d[0]-h[0],d[1]-h[1],d[2]-h[2]],p=Math.hypot(...u);u=u.map(g=>g/p);let f=Math.hypot(u[0],u[2])||1,m=[u[2]/f,0,-u[0]/f],_=[u[1]*m[2]-u[2]*m[1],u[2]*m[0]-u[0]*m[2],u[0]*m[1]-u[1]*m[0]],v=c*Math.PI*2,M=Math.cos(v)*o[3],x=Math.sin(v)*o[3];l.x=o[0]+m[0]*M-_[0]*x,l.y=o[1]-_[1]*x,l.z=o[2]+m[2]*M-_[2]*x,l.color=i(r),l.mark=0,l.body=s(r),l.skin=n(r)}}),qt=(a,t,e,n,i)=>{let s=Array.from({length:6},(c,l)=>Mt(a,z(t,1,l/5))),r=a.length-1;return{...Et(s,e,n,c=>{let l=z(t,1,c)*r,o=Math.min(Math.floor(l),r-1),h=l-o,d=h<.5?Math.max(0,o-1):Math.min(r-1,o+1),u=.5*(1-y(0,.3,Math.min(h,1-h)));return[[i[o],1-u],[i[d],d===o?0:u]]},()=>null,c=>Mt(s,c)[4]),paint:!0}},Jr=(a,t,e,n,i)=>({kind:0,nu:t,nv:e,paint:!0,at(s,r,c){let l=Mt(a,s),o=Mt(a,Math.max(0,s-.01)),h=Mt(a,Math.min(1,s+.01)),d=Math.hypot(h[1]-o[1],h[2]-o[2]),u=(h[1]-o[1])/d,p=(h[2]-o[2])/d,f=r*Math.PI*2,m=Math.cos(f)*l[3],_=Math.sin(f)*l[4];c.x=l[0]+m,c.y=l[1]-p*_,c.z=l[2]+u*_,c.color=null,c.mark=0,c.body=i(s),c.skin=[[n,1]]}}),Ft=(a,t)=>{a.r=t[0],a.g=t[1],a.b=t[2]};var Kr=(()=>{let a=X(3107448),t=X(5937810),e=X(15323039),n=X(1916752),i=X(13208156),s=X(9259596),r={head:[0,10.62,6.1]},c=zt(r.head,.2),l=(m,_,v)=>c(m,_,v),o=[[0,5.25,2.75,1,.5],[0,6.35,3.62,.7,.58],[0,7.5,4.18,.54,.66],[0,8.6,4.52,.44,.74],[0,9.55,4.86,.37,.81],[0,10.25,5.36,.32,.87],[0,10.6,6.05,.3,.92]],h=[[0,4.4,-2.9,.98,.32],[0,3.98,-4.6,.68,.26],[0,3.42,-6.4,.46,.2],[0,2.95,-8.3,.3,.13],[0,2.78,-10.2,.185,.07],[0,3.1,-12.7,.05,0]],u=[...dt([[0,4.4,-2.9,.98,.32],[0,4.5,-1.9,1.24,.36],[0,4.5,-.7,1.43,.4],[0,4.6,.6,1.5,.44],[0,4.85,1.75,1.36,.47],[0,5.25,2.75,1,.5]],["hips","spine1","spine2","chest","chest"],{sx:.82,k:.3,n:2,w:()=>1.1}),Z("spine2",[0,3.95,.15],[.98,1.02,1.75],.5,.43),Z("hips",[0,5.1,-1.75],[.6,.72,1],.5,.36),Z("chest",[0,5.55,1.9],[.5,.62,.95],.5,.47),k("chest",[0,4,2.35],[0,3.7,1.5],.55,.6,.6,.48),...dt(o,["neck1","neck2","neck3","neck4","neck5","neck6"],{sx:.86,k:.12,n:3}),k("neck1",[0,4.75,3],[0,6.2,3.95],.55,.3,.45,.54),k("neck2",[0,6.2,3.95],[0,7.7,4.5],.3,.2,.3,.62),...dt(h,["tail1","tail2","tail3","tail4","tail5"],{k:.12,n:3}).slice(0,-5),...lt([k("BLUp",[.72,4.35,-1.95],[1,2.35,-1.5],.8,.44,.5,.36,{w:.75}),j("BLUp",[.95,4.9,-1.75],[1.08,2.2,-1.2],.42,.62,.35,.36,{w:.6}),j("BLUp",[.72,4.3,-2.85],[.98,2.2,-1.85],.4,.48,.45,.35,{w:.6}),k("hips",[.42,4.1,-2.4],[.3,3.9,-4.3],.52,.25,.5,.31),k("BLLo",[1,2.35,-1.5],[1,.75,-1.85],.43,.3,.18,.35),j("BLLo",[1.03,2.55,-1.75],[1,.95,-1.98],.32,.3,.25,.35),Z("BLLo",[1.02,2.3,-1.18],[.25,.28,.2],.25,.35),k("BLFt",[1,.75,-1.85],[1.02,.3,-1.72],.31,.4,.15,.34),Z("BLFt",[1.03,.16,-1.6],[.47,.3,.56],.2,.34),j("chest",[.8,5.75,1.35],[.98,3.9,2.1],.32,.55,.45,.47),k("FLUp",[.85,4.5,1.95],[1.05,2.6,1.5],.62,.38,.45,.47,{w:.65}),j("FLUp",[.98,4.75,2.2],[1.1,2.9,1.8],.34,.42,.35,.47,{w:.55}),j("FLUp",[.95,4.1,1.2],[1.05,2.4,1.25],.3,.36,.35,.46,{w:.5}),k("FLLo",[1.05,2.6,1.5],[1.03,.85,1.72],.37,.255,.18,.46),j("FLLo",[1.09,2.75,1.65],[1.05,1.2,1.78],.28,.27,.2,.46),k("FLFt",[1.03,.85,1.72],[1.03,.3,1.8],.27,.35,.14,.46),Z("FLFt",[1.04,.15,1.86],[.41,.28,.44],.18,.46)]),Z("head",l(0,.1,.16),[.27,.27,.36],.14,.95),k("head",l(0,.21,.3),l(0,.05,.86),.15,.12,.14,.97),k("head",l(0,.06,.42),l(0,-.02,.98),.19,.15,.12,1,{sx:1.22}),Z("head",l(0,-.02,1.02),[.215,.125,.16],.08,1),...lt([Z("head",l(.17,.21,.33),[.09,.065,.17],.09,.95),Z("head",l(.17,-.08,.1),[.12,.19,.2],.12,.94),Z("head",l(.235,.115,.36),[.075,.085,.1],.05,.96,{sub:!0}),Z("head",l(.1,.135,.86),[.026,.024,.045],.035,1,{sub:!0})]),k("jaw",l(0,-.14,.1),l(0,-.17,.55),.13,.115,.08,.96,{part:"jaw",sx:1.3}),k("jaw",l(0,-.17,.55),l(0,-.155,1),.115,.09,.08,1,{part:"jaw",sx:1.45}),Z("jaw",l(0,-.15,1.04),[.18,.085,.13],.06,1,{part:"jaw"})],p=X(3881536),f=lt([...[[-.26,.42,.11],[.02,.52,.13],[.28,.4,.11]].map(([m,_,v])=>({a:[1.03+m*.9,.16,-1.6+_*.72],b:[1.03+m*1.35,.06,-1.6+_*1.28],r:v,round:1,flat:.8,bone:"BLFt",color:p,u:.34})),...[[-.24,.32,.09],[.02,.4,.11],[.25,.3,.09]].map(([m,_,v])=>({a:[1.04+m*.9,.15,1.86+_*.72],b:[1.04+m*1.35,.06,1.86+_*1.28],r:v,round:1,flat:.8,bone:"FLFt",color:p,u:.46}))]);return{name:"longneck",height:11,floor:0,res:.136,ao:.5,prims:u,bits:f,sheets:[qt(h,.63,20,10,["tail1","tail2","tail3","tail4","tail5"])],lod:[{c:l(0,0,.5),r:.86,res:.05}],parts:{jaw:{res:.05}},bones:kt([["root",null,0,0,0],["hips","root",0,4.4,-2.2],["spine1","hips",0,4.5,-1.2],["spine2","spine1",0,4.55,.1],["chest","spine2",0,4.75,1.3],...o.slice(0,6).map((m,_)=>["neck"+(_+1),_?"neck"+_:"chest",m[0],m[1],m[2]]),["head","neck6",...r.head],["jaw","head",...l(0,-.08,.08)],...h.slice(0,5).map((m,_)=>["tail"+(_+1),_?"tail"+_:"hips",m[0],m[1],m[2]]),...[1,-1].flatMap(m=>{let _=m>0?"L":"R";return[["F"+_+"Up","chest",.85*m,4.5,1.95],["F"+_+"Lo","F"+_+"Up",1.05*m,2.6,1.5],["F"+_+"Ft","F"+_+"Lo",1.03*m,.85,1.72],["B"+_+"Up","hips",.72*m,4.35,-1.95],["B"+_+"Lo","B"+_+"Up",1*m,2.35,-1.5],["B"+_+"Ft","B"+_+"Lo",1*m,.75,-1.85]]})]),eye:{pos:[.2,l(0,.125,.36)[1]-r.head[1],l(0,.125,.36)[2]-r.head[2]],r:.085,dir:[1,.05,.38],iris:X(15245626),lid:X(311e4),lidOpen:.78},look:{scale:1.25,bump:.8,stripes:34,width:.3,spots:1,rough:.74,glow:[.12,1.05,.95],ink:X(1526359),sss:[1,.42,.2],fill:.34},paint(m){let _=/^[FB][LR]/.test(m.bone),v=m.ny,M=y(-.75,.55,v+(_?.15*y(1,4,m.y)-.1:0)),x=M<.5?B(e,t,M*2):B(t,a,M*2-1);if(_&&(x=B(B(t,e,.18),x,y(1.6,4.4,m.y)),x=B(n,x,y(.1,1.5,m.y))),m.part==="jaw"&&(x=B(e,t,.12),v>.55&&(x=s)),/head/.test(m.bone)){let g=y(-.7,-.95,v)*y(.92,.96,m.u);x=B(x,i,.3*y(.95,1,m.u)),x=B(x,s,g)}x=B(x,i,.28*Math.exp(-(((m.u-.56)/.07)**2))*y(.3,-.5,v)),Ft(m,x),m.mark=y(-.25,.15,v)*y(.985,.9,v)*(_?y(2.6,4.2,m.y):1)*y(.95,.9,m.u)*(m.part==="jaw"?0:1)}}})(),$r=(()=>{let a=X(15885868),t=X(16757070),e=X(16774102),n=X(3810406),i=X(9071218),s=X(1620413),r=X(9319584),c=X(8008248),l={head:[0,1.6,.72]},o=zt(l.head,.12),h=[[0,1.2,.42,.15,.55],[0,1.4,.585,.092,.68],[0,1.61,.7,.07,.82]],d=[[0,1.12,-.3,.135,.32],[0,1.13,-.68,.082,.2],[0,1.18,-1.06,.05,.1],[0,1.25,-1.5,.018,0]],p=[...dt([[0,1.12,-.3,.135,.32],[0,1.11,-.1,.172,.38],[0,1.1,.08,.182,.43],[0,1.12,.25,.185,.48],[0,1.2,.42,.15,.55]],["hips","spine1","spine2","chest"],{sx:.8,k:.05,n:2,w:()=>.13}),Z("chest",[0,1.04,.3],[.115,.13,.2],.07,.5),...dt(h,["neck1","neck2"],{sx:.88,k:.04,n:3}),...dt(d,["tail1","tail2","tail3"],{k:.03,n:3}).slice(0,-4),...lt([k("BLUp",[.1,1.08,-.08],[.155,.73,.13],.13,.062,.07,.38,{w:.1}),j("BLUp",[.12,1.2,-.06],[.165,.69,.15],.072,.125,.05,.38,{w:.09}),j("BLUp",[.11,1.1,-.24],[.15,.72,.06],.06,.085,.06,.37,{w:.09}),k("BLLo",[.155,.73,.13],[.151,.47,-.072],.06,.036,.03,.37),j("BLLo",[.155,.77,.09],[.151,.46,-.1],.046,.058,.03,.37),k("BLFt",[.15,.045,-.01],[.15,.02,.15],.027,.017,.02,.36),k("BLFt",[.155,.045,-.01],[.2,.02,.115],.024,.015,.02,.36),k("BLFt",[.145,.045,-.01],[.105,.02,.115],.024,.015,.02,.36),k("chest",[.13,1.14,.4],[.175,.98,.26],.055,.034,.05,.52)]),Z("head",o(0,.035,.035),[.066,.07,.092],.03,.9),k("head",o(0,.025,.09),o(0,-.004,.28),.046,.023,.03,.97,{sx:.92}),k("head",o(0,.05,.1),o(0,.008,.25),.034,.02,.03,.97),k("head",o(0,.045,.07),o(0,.118,-.05),.03,.024,.04,.92,{sx:.6}),...lt([Z("head",o(.036,.066,.08),[.03,.018,.055],.03,.92),Z("head",o(.04,-.012,.03),[.028,.045,.05],.025,.9),Z("head",o(.067,.036,.088),[.02,.027,.03],.02,.92,{sub:!0}),Z("head",o(.024,.022,.262),[.008,.007,.012],.008,1,{sub:!0})]),k("jaw",o(0,-.042,.01),o(0,-.036,.14),.032,.023,.02,.95,{part:"jaw",sx:1.2}),k("jaw",o(0,-.036,.14),o(0,-.03,.27),.023,.014,.02,1,{part:"jaw",sx:1.15})],f=g=>{let b=Math.hypot(...g)||1;return g.map(E=>E/b)},m=[],_=[],v=(g,b,E,T,I,S,D,w,L,C,U,R=1)=>{T=f(T);let V=I[0]*T[0]+I[1]*T[1]+I[2]*T[2];I=f(I.map((H,G)=>H-T[G]*V));let P=[T[1]*I[2]-T[2]*I[1],T[2]*I[0]-T[0]*I[2],T[0]*I[1]-T[1]*I[0]];g.push({kind:.5,nu:6,nv:2,at(H,G,N){let F=D*Math.sin(Math.PI*(.08+.92*H**.8))**.7*(G-.5)*2,A=-Math.abs(G-.5)*D*.5,O=H*H;N.x=E[0]+T[0]*S*H+I[0]*F+P[0]*A+w[0]*O,N.y=E[1]+T[1]*S*H+I[1]*F+P[1]*A+w[1]*O,N.z=E[2]+T[2]*S*H+I[2]*F+P[2]*A+w[2]*O,N.color=B(L,C,y(.35,.75,H)),N.mark=R,N.body=U,N.skin=Array.isArray(b)?b:[[b,1]]}})};for(let g=0;g<9;g++){let b=g/8,E=z(-.86,-1.46,b),T=z(1.155,1.243,b),I=y(-.95,-1.2,E);v(_,[["tail2",1-I],["tail3",I]],[.03-.02*b,T,E],[z(.55,.2,b),.05,-1],[1,0,.6],z(.2,.4,b),z(.055,.075,b),[0,-.03,0],B(a,r,b),g%2?s:n,z(.14,0,b))}v(m,"tail3",[0,1.25,-1.47],[0,.1,-1],[1,0,0],.42,.045,[0,-.02,0],r,s,0);for(let g=0;g<6;g++){let b=g/5;v(_,"chest",[z(.19,.165,b),z(.99,.925,b),z(.25,.46,b)],[.35,z(-.25,-.55,b),-1],[.25,1,0],z(.13,.2,b),.024,[0,-.02,0],a,g%2?s:n,.52,.5)}for(let g=0;g<6;g++){let b=g/5,E=o(0,z(.115,.055,b),z(.05,-.075,b));v(m,"head",E,[0,z(1.1,.35,b),-1],[0,1,.6],z(.17,.13,b)+.05*Math.sin(b*3.1),.023,[0,-.02-.03*b,0],g%2?s:r,g%2?n:s,.97)}_.push(Et([[.176,1,.235,.03],[.17,.965,.33,.033],[.15,.93,.47,.02],[.14,.88,.515,.021],[.135,.845,.535,.012]],9,7,()=>[["chest",1]],g=>B(t,i,y(.1,.7,g)),()=>.52)),_.push(Et([[.153,.6,.03,.036],[.1505,.45,-.088,.034],[.15,.375,-.147,.034],[.15,.3,-.12,.027],[.15,.17,-.06,.026],[.15,.05,-.005,.034]],14,7,g=>{let b=y(.28,.52,g);return[["BLLo",1-b],["BLFt",b]]},g=>B(B(a,t,.6),i,y(0,.32,g)),()=>.36));let M=X(1709600),x=[[.15,.15,0],[.2,.115,.35],[.105,.115,-.35]];return{name:"runner",height:1.9,floor:0,res:.043,ao:.08,prims:p,sheets:[...fe(_),...m,qt(d,.5,12,8,["tail1","tail2","tail3"])],bits:lt([...x.map(([g,b,E])=>({a:[g,.024,b-.005],b:[g+E*.04,.012,b+.05],r:.013,bone:"BLFt",color:M,sides:5,rings:3,bend:[0,-.01,0]})),{a:[.128,.07,0],b:[.112,.11,.055],r:.013,bone:"BLFt",color:M,sides:5,rings:3,bend:[0,-.03,.02]},...[-.012,.002,.014].map(g=>({a:[.135+g,.85,.53],b:[.133+g*1.6,.8,.555],r:.008,bone:"chest",color:M,sides:4,rings:2,bend:[0,0,-.012]}))]),lod:[{c:o(0,.02,.12),r:.2,res:.018},{c:[.15,.03,.04],r:.13,res:.025},{c:[-.15,.03,.04],r:.13,res:.025}],parts:{jaw:{res:.0175}},bones:kt([["root",null,0,0,0],["hips","root",0,1.11,-.12],["spine1","hips",0,1.1,.02],["spine2","spine1",0,1.11,.15],["chest","spine2",0,1.14,.3],["neck1","chest",0,1.2,.42],["neck2","neck1",0,1.4,.585],["head","neck2",...l.head],["jaw","head",...o(0,-.03,.01)],["tail1","hips",0,1.12,-.3],["tail2","tail1",0,1.13,-.68],["tail3","tail2",0,1.18,-1.06],...[1,-1].flatMap(g=>{let b=g>0?"BL":"BR";return[[b+"Up","hips",.1*g,1.08,-.08],[b+"Lo",b+"Up",.155*g,.73,.13],[b+"Ft",b+"Lo",.15*g,.37,-.15]]})]),eye:{pos:[.05,o(0,.036,.088)[1]-l.head[1],o(0,.036,.088)[2]-l.head[2]],r:.029,dir:[1,.06,.45],iris:X(15906092),lid:X(9058858),lidOpen:.5},look:{scale:5.5,bump:.45,stripes:26,width:.34,spots:0,rough:.7,glow:[1.3,.62,.14],ink:n,sss:[1,.4,.2],sheets:!0,fill:.62},paint(g){let b=/^B[LR]/.test(g.bone),E=y(-.45,.75,g.ny+(b?.25:0)),T=E<.5?B(e,t,E*2):B(t,a,E*2-1);if(b&&(T=B(i,T,y(.42,.62,g.y))),/head|jaw/.test(g.bone)){let I=g.z-l.head[2];T=B(T,e,.7*y(.02,-.02,g.y-(l.head[1]-.005-I*.12))),T=B(T,n,y(.17,.3,I)*.8),T=B(T,s,.85*Math.exp(-(((I-.07)/.05)**2)-((g.y-l.head[1]-.025)/.035)**2)),(g.part==="jaw"&&g.ny>.55||g.part==="main"&&g.ny<-.75&&I>.08)&&(T=c)}g.bone==="chest"&&Math.abs(g.x)>.12&&g.y<.97&&(T=B(T,i,.7)),Ft(g,T),g.mark=y(0,.4,g.ny)*(b?y(.7,.9,g.y):1)*y(.88,.84,g.u)}}})(),jr=(()=>{let a=X(3814512),t=X(8018586),e=X(15981764),n=X(15764042),i=X(13124458),s=X(15774554),r=X(1972796),c=X(9056320),l={head:[0,.5,1.62]},o=zt(l.head,.1),h=[1.3,.3,.02],d=[2.55,.42,.62],u=[.2,.16,.42],p=[5.5,.12,-1.35],f=[.34,-.04,-1.62],m=[[0,.1,.55,.24,.5],[0,.26,1.02,.165,.64],[0,.48,1.55,.14,.78]],_=[[0,-.02,-.95,.09,.1],[0,0,-.6,.2,.2],[0,.02,-.2,.27,.3],[0,.06,.2,.31,.4],[0,.1,.55,.24,.5]],v=[[...d,.1,.4],[3.55,.43,.3,.068,.3],[4.6,.3,-.42,.045,.2],[...p,.014,.1]],M=[...dt(_,["hips","spine1","spine2","chest"],{sx:.95,k:.08,n:2,w:()=>.25}),Z("chest",[0,-.08,.3],[.25,.2,.45],.12,.42),...dt(m,["neck1","neck2"],{sx:.85,k:.06,n:3}),...lt([j("chest",[.04,.02,.15],[.5,.22,.42],.14,.2,.12,.42),k("wingL1",u,h,.125,.08,.08,.42,{w:.14}),j("wingL1",[.2,.2,.4],[1.05,.3,.1],.095,.12,.06,.42,{w:.14}),k("BLUp",[.13,-.02,-.68],[.27,-.05,-1.15],.11,.058,.08,.2,{w:.1}),j("BLUp",[.13,0,-.6],[.27,-.04,-1.1],.08,.1,.06,.2,{w:.1}),k("BLLo",[.25,-.045,-1.1],[.29,-.045,-1.28],.062,.045,.03,.14)]),Z("head",o(0,.03,.1),[.135,.16,.26],.08,.85),k("head",o(0,.03,.25),o(0,-.02,1.55),.115,.021,.09,1,{sx:.72}),j("head",o(0,.05,.4),o(0,.3,-.3),.085,.17,.1,.88),...lt([Z("head",o(.095,.1,.16),[.035,.028,.1],.04,.86),Z("head",o(.125,.045,.19),[.045,.052,.06],.03,.87,{sub:!0}),Z("head",o(.03,.055,.62),[.014,.014,.07],.02,1,{sub:!0})]),k("jaw",o(0,-.075,.06),o(0,-.075,.4),.075,.055,.05,.92,{part:"jaw",sx:1.05}),k("jaw",o(0,-.075,.4),o(0,-.055,1.46),.055,.02,.05,1,{part:"jaw",sx:.8}),k("jaw",o(0,-.09,.15),o(0,-.13,.5),.05,.02,.06,.95,{part:"jaw",sx:.6})],x=w=>w<.2?[0,1,2].map(L=>z(u[L],h[L],w/.2)):w<.44?[0,1,2].map(L=>z(h[L],d[L],(w-.2)/.24)):Mt(v,(w-.44)/.56).slice(0,3),g=w=>{let L=1-(1-w)**1.25,C=z(f[0],p[0],w**1.02),U=z(f[2],p[2],w)+.95*Math.sin(Math.PI*Math.min(1,w*1.02))**.9*(1-.45*w),R=z(f[1],p[1],L);return[C,R+.05*Math.sin(Math.PI*w),Math.min(U,1)]},b=(w,L,C,U)=>y(C-U-.05*L,C+U+.1*L,w),E=w=>()=>[[w,1]],T=w=>()=>w,I=B(a,r,.5),S=fe([Et([[.95,.26,.13,.08],[...h,.098],[1.75,.345,.24,.1],[2.2,.385,.45,.078],[...d,.085]],16,8,w=>{let L=y(.14,.36,w);return[["wingL1",1-L],["wingL2",L]]},w=>B(a,r,.3*w),T(.41)),Et([[2.35,.395,.5,.05],[2.5,.425,.64,.1],...v.slice(1).map(w=>w.slice(0,4))],22,8,w=>{let L=y(.12,.3,w);return[["wingL2",1-L],["wingL3",L]]},w=>B(a,r,.3+.6*w),w=>z(.4,.1,w)),...[[-.06,.8],[.02,.83],[.09,.78]].map(([w,L])=>Et([[2.5+w*.4,.4,.6,.035],[2.56+w,.4,.74,.026],[2.6+w*1.3,.36,L+.06,.02]],4,6,E("wingL2"),T(I),T(.4))),Et([[.26,-.05,-1.1,.05],[.3,-.045,-1.36,.05],[...f,.034]],6,7,E("BLLo"),T(I),T(.14)),...[-1,0,1].map(w=>Et([[.335,-.04,-1.6,.034],[.35+w*.02,-.035,-1.75,.024],[.36+w*.05,-.03,-1.92,.015]],4,5,E("BLFt"),T(I),T(.1))),{kind:1,nu:44,nv:10,at(w,L,C){let U=x(w),R=g(w),V=Math.sin(Math.PI*L)*.17*Math.sin(Math.PI*et(w*.9+.08,0,1));C.x=z(U[0],R[0],L)-.1*Math.sin(Math.PI*L)*(1-w)*y(0,.15,w),C.y=z(U[1],R[1],L)+V,C.z=z(U[2],R[2],L);let P=y(.8,1,L),H=y(.16,0,w);C.color=B(B(B(i,n,y(.05,.7,L)),t,H*.7),r,.55*P+.3*y(.75,1,w)),C.mark=1,C.body=z(.42,.08,w);let G=b(w,L,.2,.06),N=b(w,L,.44,.06),F=y(.2,0,w)*y(.05,.35,L),A=F*y(.5,.8,L),O=y(.75,1,L),q=1-F,Y=y(.06,0,w)*(1-F);C.skin=[["chest",Y*q+F*(1-A)*y(.35,.1,L)],["hips",F*(1-A)*y(.1,.35,L)],["BLUp",A*(1-O)],["BLLo",A*O],["wingL1",q*(1-Y)*(1-G)],["wingL2",q*G*(1-N)],["wingL3",q*G*N]]}},{kind:1,nu:12,nv:3,at(w,L,C){let U=x(w*.44),R=[.16,.16,.72],V=(w<.5,0),P=[z(R[0],2.6,w),z(R[1],.4,w)+.02*Math.sin(Math.PI*w),z(R[2],.8,w)-.16*Math.sin(Math.PI*w)+V];C.x=z(U[0],P[0],L),C.y=z(U[1],P[1],L)+.03*Math.sin(Math.PI*L),C.z=z(U[2],P[2],L),C.color=B(i,t,.35+.4*L),C.mark=0,C.body=.42;let H=b(w*.44,0,.2,.07),G=y(.25,0,w);C.skin=[["chest",G],["wingL1",(1-G)*(1-H)],["wingL2",(1-G)*H]]}},{kind:1,nu:3,nv:5,at(w,L,C){let U=z(-.7,-1.5,L),R=z(.13,.335,L);C.x=z(0,R,w),C.y=z(-.02,-.045,L)+.03*Math.sin(w*3.14),C.z=z(z(-.75,-1.12,L),U,w),C.color=B(i,t,.5),C.mark=0,C.body=.12,C.skin=[["hips",1-w],["BLUp",w*(1-y(.4,.8,L))],["BLLo",w*y(.4,.8,L)]]}}]);S.push(Jr([[...o(0,.02,.5),.03,.02],[...o(0,.13,.2),.06,.17],[...o(0,.3,-.2),.052,.215],[...o(0,.46,-.62),.036,.16],[...o(0,.55,-1.02),.012,.012]],16,10,"head",w=>z(.86,.99,w)));let D=X(1512223);return{name:"flyer",height:1.4,res:.068,ao:.15,prims:M,sheets:S,bits:lt([...[[-.06,.8],[.02,.83],[.09,.78]].map(([w,L])=>({a:[2.6+w*1.3,.36,L+.05],b:[2.61+w*1.6,.3,L+.17],r:.026,bone:"wingL2",color:D,sides:5,rings:3,bend:[0,-.05,0]})),...[-.05,0,.05].map(w=>({a:[.36+w,-.03,-1.9],b:[.36+w*1.3,-.05,-2],r:.016,bone:"BLFt",color:D,sides:4,rings:2}))]),lod:[{c:o(0,.05,.12),r:.42,res:.042},{c:o(0,0,1.03),r:.6,res:.028}],parts:{jaw:{res:.03}},bones:kt([["root",null,0,0,0],["hips","root",0,0,-.6],["spine1","hips",0,.02,-.3],["spine2","spine1",0,.05,0],["chest","spine2",0,.08,.3],["neck1","chest",0,.1,.55],["neck2","neck1",0,.26,1.02],["head","neck2",...l.head],["jaw","head",...o(0,-.05,.06)],...[1,-1].flatMap(w=>{let L=w>0?"L":"R",C=U=>[U[0]*w,U[1],U[2]];return[["wing"+L+"1","chest",...C(u)],["wing"+L+"2","wing"+L+"1",...C(h)],["wing"+L+"3","wing"+L+"2",...C(d)],["B"+L+"Up","hips",.13*w,-.02,-.68],["B"+L+"Lo","B"+L+"Up",.27*w,-.05,-1.15],["B"+L+"Ft","B"+L+"Lo",...C(f)]]})]),eye:{pos:[.092,o(0,.045,.19)[1]-l.head[1],o(0,.045,.19)[2]-l.head[2]],r:.05,dir:[1,.04,.42],iris:X(16106818),lid:X(3747935),lidOpen:.7},look:{scale:1.6,bump:.6,stripes:16,width:.32,spots:.35,rough:.62,glow:[1,.28,1.1],ink:r,sss:[1,.38,.2],sheets:!0},paint(w){let L=y(-.6,.45,w.ny),C=L<.5?B(e,t,L*2):B(t,a,L*2-1);if(/^wing.3|^B[LR](Lo|Ft)/.test(w.bone)&&(C=B(C,r,.5)),/head|jaw/.test(w.bone)){let U=w.y-l.head[1],R=w.z-l.head[2],V=y(.16,.34,U+Math.max(0,-R)*.15);C=B(C,s,y(.3,.6,R)),C=B(C,i,y(1.1,1.5,R)*.7),C=B(C,B(i,n,y(.1,-.7,R)),V),(w.part==="jaw"&&w.ny>.6||w.part==="main"&&w.ny<-.75&&R>.3)&&(C=c),w.mark=V*.9,Ft(w,C);return}Ft(w,C),w.mark=y(0,.4,w.ny)*(/^wing|^B/.test(w.bone)?.5:1)}}})();jt();var Qr=(()=>{let a=X(8205136),t=X(13597288),e=X(16507832),n=X(3808316),i=X(9058888),s=X(16761418),r=X(15886670),c=X(2071200),l=X(16773327),o=X(5980216),h=X(4864582),d={head:[0,1.9,2]},u=zt(d.head,.3),p=1.1,f=(R,V,P)=>u(R*p,V*p,P*p),m=[[0,1.82,-1.8,.34,.3],[0,1.88,-1.2,.6,.35],[0,1.82,-.5,.74,.4],[0,1.73,.2,.75,.45],[0,1.72,.85,.62,.5],[0,1.78,1.4,.43,.58],[0,1.86,1.9,.33,.7]],_=[[0,1.82,-1.75,.37,.3],[0,1.6,-2.45,.235,.2],[0,1.27,-3.1,.12,.1],[0,1.12,-3.62,.02,0]],v=[...dt(m,["hips","spine1","spine2","chest","neck1","neck2"],{sx:.93,k:.16,n:2,w:()=>.55}),Z("spine2",[0,1.5,-.1],[.66,.56,1],.3,.43),Z("hips",[0,2.2,-.95],[.34,.4,.62],.3,.36),Z("chest",[0,2.06,.85],[.36,.34,.5],.24,.5),k("chest",[0,1.5,1.2],[0,1.4,.75],.36,.36,.3,.52),...dt(_,["tail1","tail2","tail3"],{k:.06,n:3,sx:.95}).slice(0,-4),...lt([k("BLUp",[.44,1.85,-1.15],[.62,1.12,-.9],.45,.26,.18,.36,{w:.4}),j("BLUp",[.55,2.2,-1.1],[.68,1,-.76],.27,.4,.1,.36,{w:.32}),j("BLUp",[.46,1.85,-1.6],[.62,.95,-1.12],.22,.28,.2,.35,{w:.32}),k("hips",[.2,1.72,-1.5],[.12,1.56,-2.2],.28,.14,.22,.3),k("BLLo",[.62,1.12,-.9],[.6,.4,-1.2],.255,.175,.1,.35),j("BLLo",[.64,1.2,-1.02],[.61,.48,-1.28],.185,.17,.12,.35),Z("BLLo",[.65,1.08,-.72],[.14,.16,.11],.12,.35),k("BLFt",[.6,.38,-1.22],[.61,.17,-1.14],.185,.22,.08,.34),Z("BLFt",[.62,.09,-1.06],[.27,.16,.32],.1,.34),j("chest",[.5,2.3,.55],[.64,1.35,1.12],.21,.33,.17,.48),k("FLUp",[.52,1.65,.95],[.69,1.02,.76],.36,.23,.17,.47,{w:.34}),j("FLUp",[.6,1.7,.62],[.72,.92,.62],.18,.22,.18,.46,{w:.28}),j("FLUp",[.6,1.75,1.22],[.7,1,.92],.18,.2,.18,.47,{w:.28}),k("FLLo",[.69,1,.75],[.66,.34,.92],.22,.155,.1,.46),j("FLLo",[.73,1.12,.84],[.68,.45,.93],.16,.16,.1,.46),k("FLFt",[.66,.32,.94],[.66,.15,.99],.16,.195,.08,.46),Z("FLFt",[.665,.085,1.03],[.245,.15,.27],.09,.46)]),Z("head",f(0,.1,.12),[.29,.3,.4],.14,.9),k("head",f(0,.08,.36),f(0,-.01,.78),.235,.165,.12,.95,{sx:.8}),k("head",f(0,.2,.3),f(0,.15,.74),.13,.1,.1,.95,{sx:.8}),k("head",f(0,.15,.74),f(0,.25,.772),.095,.066,.07,.97),k("head",f(0,-.01,.8),f(0,-.07,.98),.15,.1,.07,1,{sx:.66}),k("head",f(0,-.07,.98),f(0,-.2,1.04),.1,.05,.06,1,{sx:.6}),k("head",f(0,.05,-.08),f(0,.24,-.24),.27,.17,.16,.86,{sx:1.35}),...lt([k("head",f(.155,.2,.24),f(.222,.43,.335),.13,.1,.08,.92),Z("head",f(.2,.215,.34),[.08,.06,.14],.06,.93),Z("head",f(.22,-.07,.16),[.14,.17,.25],.07,.9),k("head",f(.27,-.1,.06),f(.42,-.27,-.04),.105,.05,.09,.88),Z("head",f(.255,.085,.36),[.07,.07,.085],.05,.93,{sub:!0}),Z("head",f(.135,.075,.76),[.03,.045,.06],.035,1,{sub:!0})]),k("jaw",f(0,-.235,.1),f(0,-.225,.55),.135,.11,.07,.93,{part:"jaw",sx:1.25}),k("jaw",f(0,-.225,.55),f(0,-.2,.92),.11,.045,.07,1,{part:"jaw",sx:.95})],M=2.25,x=15,g=R=>z(-M,M,R),b=(R,V,P)=>{let H=Math.cos(R),G=Math.sin(R),N=.98*(1-.1*y(1.5,M,Math.abs(R))),F=G*V*N,A=H*V*z(.66,1.02,y(-.5,.4,H))+.02,O=-.62*F*F-.12*V*V+.09*y(.62,1,V)+P;return f(F,.1+A*.74+O*.67,-.04-A*.67+O*.74)},E=[.16,.34,.46,.58,.69,.79,.9,1,.97,.78,.16],T=7,I={kind:0,nu:45,nv:10,at(R,V,P){let H=g(R),G=Math.min(V*10,9.9999),N=Math.floor(G),F=G<=T,A=z(E[N],E[N+1],G-N),O=Math.abs(H),q=Math.abs(Math.sin(R*x*Math.PI)),Y=A*(1+.035*q*y(.8,1,A)),$=(F?1:-1)*(.03+.06*(1-A)+.022*Math.exp(-(((A-.86)/.08)**2)))*y(1,.9,A),J=Math.exp(-(((A-.45)/.14)**2)-((O-.78)/.42)**2),ut=b(H,Y,$-(F?.05*J:-.02*J));P.x=ut[0],P.y=ut[1],P.z=ut[2];let it=B(B(t,a,.35),s,y(.3,.62,A));it=B(it,r,y(.6,.84,A)),it=B(it,c,y(.84,.9,A)),it=B(it,c,.9*y(.12,.4,J)),F||(it=B(B(a,r,.4*y(.4,.9,A)),c,y(.86,.93,A))),it=B(it,a,y(1.75,2.2,O)*y(.9,.7,A)),P.color=it,P.mark=y(.69,.78,A)*y(1,.97,A)*(F?1:.7)+(F?y(.4,.75,J):0),P.body=z((15.5+15*R)/30,(H<0?18:28)/30,y(.68,.6,A)),P.skin=[["head",1]]}},S=Array.from({length:x},(R,V)=>{let P=g((V+0+.5)/x),H=z(1.15,.8,Math.abs(P)/M);return{a:b(P,.97,0),b:b(P,1+.13*H,.015),r:.075*H,round:1,flat:.5,sides:5,rings:2,bone:"head",color:l,u:.95}}),D=(R,V,P,H)=>Et(R,V,P,()=>[["head",1]],G=>B(B(B(B(t,a,.5),o,y(0,.2,G)),l,y(.2,.45,G)),o,y(.62,1,G)*.85),()=>H),w=(R,V,P,H)=>[...f(R,V,P),H],L=[I,...fe([D([w(.18,.28,.28,.085),w(.235,.47,.36,.096),w(.29,.65,.52,.078),w(.315,.78,.75,.05),w(.295,.87,1,.004)],8,6,.97)]),D([w(0,.15,.74,.06),w(0,.28,.785,.064),w(0,.39,.85,.036),w(0,.45,.92,.004)],4,5,.98),qt(_,.55,6,6,["tail1","tail2","tail3"])],C=X(4930112),U=[...S,...lt([...[[-.17,.21,.07],[-.06,.29,.08],[.07,.29,.08],[.18,.2,.07]].map(([R,V,P])=>({a:[.62+R*.85,.085,-1.06+V*.7],b:[.62+R*1.3,.04,-1.06+V*1.27],r:P,round:1,flat:.8,sides:4,rings:2,bone:"BLFt",color:C,u:.34})),...[[-.14,.17,.065],[0,.23,.075],[.14,.17,.065]].map(([R,V,P])=>({a:[.665+R*.85,.08,1.03+V*.7],b:[.665+R*1.35,.04,1.03+V*1.3],r:P,round:1,flat:.8,sides:4,rings:2,bone:"FLFt",color:C,u:.46})),{a:f(.39,-.24,-.02),b:f(.52,-.38,-.1),r:.062,bone:"head",color:l,sides:5,rings:2,u:.9}])];return{name:"horn",height:2.9,floor:0,res:.107,ao:.24,prims:v,bits:U,sheets:L,lod:[{c:f(0,0,.56),r:.74,res:.046}],parts:{jaw:{res:.055}},bones:kt([["root",null,0,0,0],["hips","root",0,2.05,-1.15],["spine1","hips",0,2.15,-.55],["spine2","spine1",0,2.15,.15],["chest","spine2",0,2,.8],["neck1","chest",0,1.9,1.35],["neck2","neck1",0,1.9,1.7],["head","neck2",...d.head],["jaw","head",...f(0,-.2,.1)],["tail1","hips",0,1.9,-1.75],["tail2","tail1",0,1.6,-2.45],["tail3","tail2",0,1.27,-3.1],...[1,-1].flatMap(R=>{let V=R>0?"L":"R";return[["F"+V+"Up","chest",.55*R,1.7,.95],["F"+V+"Lo","F"+V+"Up",.68*R,1,.75],["F"+V+"Ft","F"+V+"Lo",.66*R,.3,.94],["B"+V+"Up","hips",.5*R,1.95,-1.2],["B"+V+"Lo","B"+V+"Up",.62*R,1.12,-.9],["B"+V+"Ft","B"+V+"Lo",.6*R,.36,-1.22]]})]),eye:{pos:[.205*p,f(0,.09,.36)[1]-d.head[1],f(0,.09,.36)[2]-d.head[2]],r:.076,dir:[1,.05,.42],iris:X(15906106),lid:X(9060176),lidOpen:.5},look:{scale:2.1,bump:.8,stripes:30,width:.29,spots:.4,rough:.74,glow:[.85,1.1,.16],ink:n,sss:[1,.4,.22],fill:.36},paint(R){if(R.part==="main"&&!/head/.test(R.bone)){let F=R.z;R.u=F<-3.1?z(0,.1,y(-3.62,-3.1,F)):F<-2.45?z(.1,.2,(F+3.1)/.65):F<-1.75?z(.2,.3,(F+2.45)/.7):.3+(F+1.75+.22*(R.y-1.8)*y(-1.75,-1,F))*.108}let V=/^[FB][LR]/.test(R.bone),P=R.ny,H=/head|jaw/.test(R.bone),G=y(-.7,.6,P+(V?.2*y(.6,1.8,R.y)-.05:0)),N=G<.5?B(e,t,G*2):B(t,a,G*2-1);if(V&&(N=B(B(t,e,.15),N,y(.7,1.7,R.y)),N=B(n,N,y(0,.62,R.y))),R.mark=y(-.2,.2,P)*(V?y(1,1.7,R.y):1)*y(.66,.61,R.u),H){let F=R.y-d.head[1],A=R.z-d.head[2],O=(-F*.2955+A*.9553)/p,q=(F*.9553+A*.2955)/p;N=B(N,e,.55*y(.02,-.16,q)*y(.75,.5,O)),N=B(N,h,y(.72,.82,O-q*.2)),N=B(N,r,.7*Math.exp(-(((O-.36)/.15)**2)-((q-.1)/.12)**2)),R.part==="jaw"?N=B(B(B(e,t,.25),h,y(.66,.78,O)),i,y(.6,.85,P)):N=B(N,i,y(-.6,-.85,P)*y(.15,.25,O)*y(.95,.85,O)),R.mark=R.part==="jaw"?0:y(.15,.55,P)*y(.7,.6,O)*y(-.2,-.05,O)*.8,R.u=et(.83+(O+.25)*.17,.8,1)}Ft(R,N)}}})();jt();var ta=(()=>{let a=X(3107404),t=X(10465356),e=X(16246452),n=X(2375727),i=X(14717018),s=X(11569746),r=X(9192262),c=X(4865848),l=X(15912846),o=X(5978692),h=X(14832442),d=X(16751164),u=X(16769178),p={head:[0,1.4,2.85]},f=zt(p.head,.22),m=[[0,1.66,1.9,.4,.72],[0,1.52,2.4,.27,.83],[0,1.43,2.88,.185,.92]],_=[[0,2.32,-1.6,.5,.36],[0,2.4,-.9,.72,.44],[0,2.37,-.2,.8,.51],[0,2.18,.55,.75,.58],[0,1.9,1.3,.58,.65],[0,1.66,1.9,.4,.72]],v=[[0,2.32,-1.6,.5,.36],[0,2.02,-2.5,.33,.26],[0,1.79,-3.4,.215,.17],[0,1.74,-4.2,.135,.09],[0,1.86,-4.95,.05,.02]],M=[...dt(_,["hips","hips","spine1","spine2","chest"],{sx:.84,k:.18,n:2,w:()=>.55}),Z("spine1",[0,2,.2],[.62,.56,1.05],.3,.54),Z("chest",[0,1.62,1.4],[.36,.4,.55],.25,.66),...dt(m,["neck1","neck2"],{sx:.9,k:.08,n:3}),k("neck1",[0,1.45,1.85],[0,1.3,2.7],.22,.11,.16,.8),...dt(v,["tail1","tail2","tail3","tail4"],{k:.08,n:3}).slice(0,-4),...lt([k("BLUp",[.46,2.38,-.92],[.6,1.4,-.65],.5,.25,.28,.45,{w:.42}),j("BLUp",[.56,2.9,-.85],[.72,1.25,-.48],.27,.44,.13,.45,{w:.36}),j("BLUp",[.42,2.4,-1.45],[.6,1.25,-.8],.22,.3,.25,.44,{w:.36}),k("hips",[.24,2.2,-1.25],[.16,2,-2.3],.3,.14,.28,.38),k("BLLo",[.6,1.4,-.65],[.58,.42,-.98],.235,.155,.1,.44),j("BLLo",[.62,1.52,-.82],[.59,.55,-1.08],.17,.17,.14,.44),Z("BLLo",[.62,1.4,-.46],[.13,.16,.11],.14,.44),k("BLFt",[.58,.4,-1],[.58,.16,-.88],.16,.19,.08,.43),Z("BLFt",[.59,.1,-.78],[.235,.16,.3],.1,.43),...[[-.14,.2],[.01,.26],[.15,.18]].map(([C,U])=>Z("BLFt",[.59+C,.075,-.78+U],[.085,.085,.11],.045,.43)),j("chest",[.42,2.35,1],[.6,1.35,1.52],.18,.34,.13,.65),k("FLUp",[.46,1.68,1.38],[.62,.95,1.15],.32,.18,.2,.65,{w:.3}),j("FLUp",[.52,1.85,1.52],[.66,.95,1.3],.17,.2,.16,.65,{w:.26}),j("FLUp",[.5,1.6,1.12],[.65,.85,1],.15,.18,.16,.64,{w:.24}),k("FLLo",[.62,.95,1.15],[.6,.28,1.33],.175,.125,.08,.64),j("FLLo",[.65,1.02,1.2],[.61,.4,1.34],.13,.135,.1,.64),k("FLFt",[.6,.28,1.34],[.6,.14,1.39],.13,.16,.07,.64),Z("FLFt",[.605,.09,1.45],[.2,.14,.24],.09,.64),...[[-.12,.16],[.01,.21],[.13,.14]].map(([C,U])=>Z("FLFt",[.605+C,.07,1.45+U],[.07,.075,.09],.04,.64))]),Z("head",f(0,.045,.12),[.18,.185,.26],.09,.94),k("head",f(0,.06,.2),f(0,0,.6),.145,.092,.07,.97),k("head",f(0,.13,.22),f(0,.065,.56),.06,.042,.06,.98),k("head",f(0,.03,.6),f(0,-.045,.755),.075,.034,.05,1,{sx:1.05}),...lt([Z("head",f(.118,.15,.22),[.062,.042,.125],.045,.95),Z("head",f(.115,-.045,.15),[.075,.11,.18],.07,.94),Z("head",f(.17,.075,.265),[.05,.058,.07],.03,.95,{sub:!0}),Z("head",f(.064,.06,.6),[.016,.015,.026],.02,1,{sub:!0})]),k("jaw",f(0,-.115,.08),f(0,-.115,.4),.075,.066,.05,.95,{part:"jaw",sx:1.3}),k("jaw",f(0,-.115,.4),f(0,-.1,.67),.064,.045,.04,1,{part:"jaw",sx:1.2})],x=[...m.slice(1).reverse(),..._.slice().reverse(),...v.slice(1)],g=C=>{let U=0;for(;U<x.length-2&&x[U+1][2]>C;)U++;let R=x[U],V=x[U+1],P=(C-R[2])/(V[2]-R[2]),H=Mt(x,(U+P)/(x.length-1));return{y:H[1],r:H[3],u:H[4],ty:(V[1]-R[1])/(V[2]-R[2])}},b=Array.from({length:129},(C,U)=>g(z(-5,2.88,U/128)).u),E=C=>{let U=et((C+5)/7.88,0,1)*127.99,R=U|0;return z(b[R],b[R+1],U-R)},T=[["neck2",2.4],["neck1",1.9],["chest",1.3],["spine2",.55],["spine1",-.2],["hips",-1.6],["tail1",-2.5],["tail2",-3.4],["tail3",-4.2],["tail4",-9]],I=C=>{let U=T.findIndex(H=>C>=H[1]),R=U?T[U-1][1]-C:9,V=C-T[U][1],P=.22;return R<P?[[T[U][0],.5+.5*y(0,P,R)],[T[U-1][0],.5-.5*y(0,P,R)]]:V<P?[[T[U][0],.5+.5*y(0,P,V)],[T[U+1][0],.5-.5*y(0,P,V)]]:[[T[U][0],1]]},S=[[.6],[.84],[1],[.93],[.66],[.33],[0]],D=(C,U,R,V)=>{let P=g(C),H=R>.55,G=z(.06,.15,y(.2,1,R)),N=I(C),F=bt=>{let ct=Math.hypot(...bt);return bt.map(st=>st/ct)},A=F([-U*.06,P.ty,1]),O=F([U*z(.2,.3,R),1,-.16-P.ty*.6]),q=O[0]*A[0]+O[1]*A[1]+O[2]*A[2],Y=F(O.map((bt,ct)=>bt-A[ct]*q)),$=[A[1]*Y[2]-A[2]*Y[1],A[2]*Y[0]-A[0]*Y[2],A[0]*Y[1]-A[1]*Y[0]],J=.1+.07*R,ut=[U*G,P.y+P.r-J-G*G*.8,C],it=R+J;return{kind:0,nu:H?7:5,nv:H?8:4,at(bt,ct,st){let rt=bt**.92,ot=ct*Math.PI*2,Pt=Math.cos(ot),Ht=Math.sin(ot),nn=V*Mt(S,rt)[0],ht=(.03+.05*R)*(1-rt)**.6*(.35+.65*Math.abs(Ht))+.002,se=-.2*it*rt*rt;for(let me=0;me<3;me++){let vi=ut[me]+Y[me]*it*rt+A[me]*(nn*Pt+se)+$[me]*ht*Ht;me===0?st.x=vi:me===1?st.y=vi:st.z=vi}let pe=Math.max(Math.abs(Pt)**3,y(.78,1,rt)),sn=y(.08,.5,rt);st.color=B(B(o,B(h,d,y(.3,.95,rt)),sn),u,pe*.75*y(.1,.4,rt)),st.mark=y(.12,.35,rt)*(1-.9*y(.86,1,rt)),st.body=P.u+.105*(rt-.38*Math.abs(Pt))*Math.min(1,R*1.1),st.skin=N}}},w=[];for(let C=2.62,U=0;C>-4.05;U++){let R=C>-.5?z(.2,1.24,y(2.9,-.5,C)):z(1.24,.24,y(-.5,-4,C)**.85);w.push(D(C,U%2?-1:1,R,.05+.41*R)),C-=.18+.34*R}let L=(C,U,R,V,P)=>V.map(([H,G,N])=>({a:[U+H,.075,R+G],b:[U+H*1.25,.03,R+G+N*1.9],r:N,round:1,flat:.8,bone:C,color:c,u:P,sides:5,rings:2}));return{name:"plate",height:4.3,floor:0,res:.12,ao:.24,prims:M,sheets:[...w,qt(v,.62,7,7,["tail1","tail2","tail3","tail4"])],bits:lt([...L("BLFt",.59,-.78,[[-.14,.25,.065],[.01,.31,.075],[.15,.23,.062]],.43),...L("FLFt",.605,1.45,[[-.12,.2,.052],[.01,.26,.06],[.13,.18,.05]],.64),{a:[.05,1.78,-4.28],b:[.52,2.18,-4.68],r:.1,bone:"tail4",color:l,sides:6,rings:4,bend:[.02,.12,-.1],u:.08},{a:[.03,1.82,-4.62],b:[.42,2.12,-5.16],r:.085,bone:"tail4",color:l,sides:6,rings:4,bend:[.02,.12,-.08],u:.05}]),lod:[{c:f(0,0,.36),r:.5,res:.043},...[1,-1].flatMap(C=>[{c:[.59*C,.08,-.75],r:.38,res:.065},{c:[.605*C,.08,1.48],r:.32,res:.058}])],parts:{jaw:{res:.043}},bones:kt([["root",null,0,0,0],["hips","root",0,2.6,-.9],["spine1","hips",0,2.7,-.2],["spine2","spine1",0,2.45,.55],["chest","spine2",0,1.95,1.3],["neck1","chest",0,1.65,1.9],["neck2","neck1",0,1.5,2.4],["head","neck2",...p.head],["jaw","head",...f(0,-.09,.08)],["tail1","hips",0,2.4,-1.6],["tail2","tail1",0,2.05,-2.5],["tail3","tail2",0,1.8,-3.4],["tail4","tail3",0,1.75,-4.2],...[1,-1].flatMap(C=>{let U=C>0?"L":"R";return[["F"+U+"Up","chest",.5*C,1.65,1.4],["F"+U+"Lo","F"+U+"Up",.62*C,.95,1.15],["F"+U+"Ft","F"+U+"Lo",.6*C,.26,1.35],["B"+U+"Up","hips",.5*C,2.5,-.95],["B"+U+"Lo","B"+U+"Up",.6*C,1.4,-.65],["B"+U+"Ft","B"+U+"Lo",.58*C,.4,-1]]})]),eye:{pos:[.136,f(0,.08,.265)[1]-p.head[1],f(0,.08,.265)[2]-p.head[2]],r:.062,dir:[1,.06,.4],iris:X(15769648),lid:X(6257212),lidOpen:.7},look:{scale:2.1,bump:.75,stripes:27,width:.3,spots:.35,rough:.74,glow:[1,.52,.05],ink:X(4858928),sss:[1,.42,.18],fill:.36},paint(C){let U=/^[FB][LR]/.test(C.bone),R=/head|jaw/.test(C.bone),V=y(-.7,.6,C.ny+(U?.1:0)),P=V<.5?B(e,t,V*2):B(t,a,V*2-1);if(U&&(P=B(B(t,e,.15),P,y(.7,1.7,C.y)),P=B(n,P,y(.05,.65,C.y))),P=B(P,i,.4*Math.exp(-(((C.u-.73)/.07)**2))*y(.35,-.4,C.ny)),R){let H=C.z-p.head[2],G=C.y-p.head[1]+H*.22;P=B(P,i,.55*Math.exp(-(((H-.16)/.13)**2)-((G+.02)/.08)**2)),P=B(P,B(s,n,.75*y(.62,.78,H)),y(.53,.6,H+G*.4)),(C.part==="jaw"&&C.ny>.55||C.part==="main"&&C.ny<-.75&&H>.12)&&(P=r)}C.u<.1&&!U&&(P=B(P,n,.6*y(.1,.02,C.u))),!R&&C.part==="main"&&(C.u=z(C.u,E(C.z),y(.02,.12,C.u))),Ft(C,P),C.mark=y(-.15,.25,C.ny)*(U?y(1.2,2,C.y):1)*(R?0:.85)}}})();jt();var ea=(()=>{let a=X(8134458),t=X(14243642),e=X(16769712),n=X(2888240),i=X(16163132),s=X(7027272),r=X(16774364),c=X(2759208),l=X(11551826),o=X(4854310),h=X(15761286),d={head:[0,4.54,2.94]},u=1.24,p=.1,f=zt(d.head,p),m=(A,O,q)=>f(A*u,O*u,q*u),_=Math.cos(p),v=Math.sin(p),M=[[0,3.42,-1.4,.68,.31],[0,3.45,-.6,.86,.37],[0,3.45,.15,.92,.42],[0,3.46,.85,.95,.47],[0,3.62,1.5,.85,.52],[0,3.92,2.1,.66,.58]],x=[[0,3.92,2.1,.66,.58],[0,4.34,2.52,.54,.655],[0,4.62,2.95,.44,.73]],g=[[0,3.42,-1.4,.68,.31],[0,3.4,-2.7,.45,.22],[0,3.46,-3.9,.28,.14],[0,3.6,-5,.15,.06],[0,3.76,-5.95,.03,0]],b=["tail1","tail2","tail3","tail4"],E=[1,0,0],T={color:E},I=A=>A.map(O=>({...O,k:O.k*u,r:O.r?.map(q=>q*u),r1:O.r1*u,r2:O.r2*u})),S=[...dt(M,["hips","hips","spine1","spine2","chest"],{sx:.76,k:.25,n:2,w:()=>.7}),Z("spine2",[0,3.02,.75],[.56,.62,1.15],.35,.45),Z("hips",[0,4.02,-.55],[.4,.4,.95],.3,.36),Z("chest",[0,3.28,1.75],[.46,.55,.6],.3,.53),...dt(x,["neck1","neck2"],{sx:.84,k:.12,n:3}),k("neck1",[0,3.42,2],[0,4.2,2.75],.5,.3,.25,.65),...dt(g,b,{sx:.88,k:.12,n:3}).slice(0,-4),...lt([j("neck1",[.2,3.9,1.8],[.22,4.78,2.95],.25,.34,.2,.655),j("chest",[.36,4.15,1.3],[.5,3.1,1.95],.2,.36,.2,.52),k("hips",[.4,3.2,-.95],[.16,3.3,-2.9],.44,.2,.3,.28),k("chest",[.36,3.46,1.82],[.57,3.06,1.74],.2,.125,.14,.52,{w:.3}),k("BLUp",[.55,3.2,-.4],[.74,2.08,.24],.6,.33,.3,.39,{w:.45}),j("BLUp",[.56,4.05,-.35],[.82,1.8,.42],.36,.66,.25,.39,{w:.45}),j("BLUp",[.55,3.35,-1.15],[.72,1.85,-.05],.3,.44,.25,.37,{w:.4}),Z("BLLo",[.77,2.08,.4],[.2,.25,.19],.16,.38),k("BLLo",[.74,2.08,.24],[.72,.98,-.58],.3,.16,.12,.36),j("BLLo",[.76,2.25,.02],[.72,1.05,-.62],.23,.32,.14,.36),k("BLFt",[.72,.98,-.6],[.72,.32,-.22],.165,.19,.1,.35),Z("BLFt",[.72,.97,-.67],[.15,.19,.15],.1,.35),k("BLFt",[.72,.24,-.18],[.73,.13,.42],.2,.125,.09,.35),k("BLFt",[.8,.22,-.18],[1.06,.11,.22],.17,.11,.08,.35),k("BLFt",[.64,.22,-.18],[.42,.11,.24],.17,.11,.08,.35)]),...I([Z("head",m(0,.15,.1),[.35,.37,.44],.14,.8),k("head",m(0,.2,.35),m(0,.165,1.2),.29,.21,.14,.97),Z("head",m(0,.1,1.34),[.215,.225,.23],.1,1),k("head",m(0,.43,.5),m(0,.335,1.22),.085,.06,.1,.97),Z("head",m(0,.475,.78),[.065,.05,.11],.08,.97),Z("head",m(0,.425,1.04),[.055,.045,.1],.08,.97),...lt([Z("head",m(.23,-.06,.12),[.2,.37,.33],.13,.78),k("head",m(.21,.03,.42),m(.155,.05,1.25),.155,.13,.1,.97),j("head",m(.2,.36,.02),m(.225,.4,.72),.1,.09,.08,.93),j("head",m(.23,.4,.5),m(.235,.56,.26),.07,.09,.09,.93),Z("head",m(.385,.235,.43),[.1,.095,.125],.06,.93,{sub:!0}),Z("head",m(.41,.16,.86),[.14,.1,.19],.1,.97,{sub:!0}),Z("head",m(.165,.215,1.44),[.05,.042,.075],.04,1,{sub:!0})]),Z("head",m(0,-.14,.9),[.13,.13,.55],.06,.97,{sub:!0}),...lt([k("jaw",m(.18,-.185,.22),m(.12,-.165,1.16),.125,.095,.08,.95,{part:"jaw"}),Z("jaw",m(.18,-.25,.45),[.11,.18,.34],.1,.95,{part:"jaw"})]),k("jaw",m(0,-.31,.35),m(0,-.255,1.15),.16,.125,.1,.96,{part:"jaw",sx:1.2}),Z("jaw",m(0,-.21,1.27),[.155,.15,.18],.07,1,{part:"jaw"}),k("jaw",m(0,-.16,.35),m(0,-.11,.75),.1,.085,.03,.96,{part:"jaw",sx:1.2,...T}),k("jaw",m(0,-.11,.75),m(0,-.115,1.06),.085,.06,.03,.96,{part:"jaw",sx:1.3,...T})])],D=[],w=[[.305,-.05,.56],[.29,-.05,.84],[.245,-.045,1.14],[.18,-.05,1.38],[.06,-.055,1.485]],L=[[.18,-.1,.58],[.165,-.1,.84],[.135,-.1,1.1],[.09,-.105,1.29],[.03,-.105,1.36]],C=[.08,.14,.2,.15,.22,.14,.17,.1,.1],U=[];for(let A=0;A<9;A++){let O=Mt(w,A/8),q=C[A];U.push({a:m(O[0],O[1],O[2]),b:m(O[0]*.985,O[1]-q-.04,O[2]-.005),bend:[0,0,-.045],r:.046+q*.12,flat:.75,bone:"head",color:r,sides:5,rings:2,u:1})}for(let A=0;A<7;A++){let O=Mt(L,A/6),q=[.07,.12,.08,.13,.09,.13,.08][A];U.push({a:m(O[0],O[1],O[2]),b:m(O[0]*1.02,O[1]+q+.03,O[2]),bend:[0,0,-.025],r:.05,flat:.75,bone:"jaw",color:r,sides:5,rings:2,u:1})}for(let[A,O,q,Y]of[[.73,.47,0,.085],[1.09,.27,.55,.075],[.39,.29,-.5,.075]])U.push({a:[A,.13,O],b:[A+q*.24,.03,O+.24],bend:[0,-.02,0],r:Y,bone:"BLFt",color:c,sides:5,rings:3,u:.35});U.push({a:[.54,.5,-.36],b:[.46,.33,-.2],r:.06,bone:"BLFt",color:c,sides:4,rings:2,u:.35});for(let[A,O,q]of[[.6,2.52,2.42],[.45,2.5,2.4]])U.push({a:[A,O,q],b:[A-.01,O-.14,q+.04],bend:[0,0,-.04],r:.034,bone:"chest",color:c,sides:4,rings:2,u:.53});D.push(...lt(U));let R=[...g.slice(1,4).reverse(),...M,...x.slice(1,2)],V=A=>A>2.1?"neck1":A>1.5?"chest":A>.8?"spine2":A>.15?"spine1":A>-1.4?"hips":A>-2.7?"tail1":A>-3.9?"tail2":"tail3";for(let A=0;A<19;A++){let O=Mt(R,.04+.93*A/18),q=.6+.4*Math.sin(Math.PI*A/18),Y=O[1]+O[3]*(O[2]>-1.3&&O[2]<.3?1.05:1);D.push({a:[0,Y-.05,O[2]],b:[0,Y+.19*q,O[2]-.12],r:.15*q,flat:1,bone:V(O[2]),color:n,sides:4,rings:2,u:O[4]})}let P=()=>[["chest",1]],H=A=>B(t,s,y(.25,.95,A)),G=()=>.53,N=(A,O)=>({kind:0,nu:5,nv:3,at(q,Y,$){O&&(Y=1-Y);let J=z(.12,.72-.3*Math.sin(Math.PI*Y),q),ut=m(z(.27,.2,Y)-.03*q-A,z(-.06,-.2,Y),J);[$.x,$.y,$.z]=ut,$.color=O?l:B(t,l,.55),$.mark=0,$.body=.95,$.skin=[["head",1-Y],["jaw",Y]]}}),F=[Et([[.52,3.16,1.76,.08],[.585,2.97,1.745,.125],[.615,2.83,1.81,.1],[.59,2.74,2.02,.088],[.54,2.67,2.24,.065]],8,7,P,H,G),Et([[.54,2.69,2.18,.055],[.59,2.63,2.34,.045],[.6,2.5,2.43,.028]],4,5,P,()=>s,G),Et([[.53,2.69,2.18,.05],[.47,2.62,2.32,.042],[.45,2.48,2.41,.026]],4,5,P,()=>s,G),N(0,!1),N(.012,!0)];return{name:"rex",height:5.2,floor:0,res:.13,ao:.28,prims:S,bits:D,sheets:[...fe(F),qt(g,.62,9,8,b)],lod:[{c:m(0,.1,.72),r:1.22,res:.064},{c:[.74,.1,.08],r:.5,res:.084},{c:[-.74,.1,.08],r:.5,res:.084}],parts:{jaw:{res:.06}},bones:kt([["root",null,0,0,0],["hips","root",0,3.4,-.5],["spine1","hips",0,3.45,.15],["spine2","spine1",0,3.5,.8],["chest","spine2",0,3.6,1.5],["neck1","chest",0,3.85,2.1],["neck2","neck1",0,4.3,2.6],["head","neck2",...d.head],["jaw","head",...m(0,-.16,.12)],...g.slice(0,4).map((A,O)=>["tail"+(O+1),O?"tail"+O:"hips",A[0],A[1],A[2]]),...[1,-1].flatMap(A=>{let O=A>0?"BL":"BR";return[[O+"Up","hips",.55*A,3.2,-.4],[O+"Lo",O+"Up",.74*A,2.08,.24],[O+"Ft",O+"Lo",.72*A,.97,-.6]]})]),eye:{pos:m(.272,.24,.435).map((A,O)=>A-d.head[O]),r:.098,dir:[1,.05,.6],iris:X(16760878),lid:X(5904948),lidOpen:.56},look:{scale:1.7,bump:.8,stripes:25,width:.36,spots:.5,rough:.7,glow:[1.5,.42,.08],ink:n,sss:[1,.36,.16],fill:.36},paint(A){let O=/^B[LR]/.test(A.bone),q=Math.max(O?y(2.9,2.3,A.y):0,y(.3,.66,Math.abs(A.x))*y(-2.1,-1.2,A.z)*y(1.15,.5,A.z)),Y=y(-.7,.55,A.ny+q*.5*y(1.2,3.4,A.y)),$=B(e,t,.4*q),J=Y<.5?B($,t,Y*2):B(t,a,Y*2-1);O&&(J=B(B(s,n,y(.7,.1,A.y)*.5),J,y(.7,1.9,A.y)));let ut=y(-.3,.15,A.ny)*z(1,y(1.7,2.7,A.y),q)*y(.88,.8,A.u);if(A.bone==="chest"){let it=y(.3,.17,Math.hypot(Math.abs(A.x)-.59,A.y-3.02,A.z-1.74));J=B(J,t,it),ut*=1-it}if(A.u+=q*(A.y-3.3)*.085*y(3.7,2.9,A.y),/head|jaw/.test(A.bone)||A.part==="jaw"){let it=A.y-d.head[1],bt=A.z-d.head[2],ct=(it*_+bt*v)/u,st=(bt*_-it*v)/u,rt=Math.abs(A.x)/u;if(A.part==="jaw"){let ot=A.r>.6&&A.g<.3?1:0;J=B(e,t,.25+.45*y(-.4,-.18,ct)),A.ny>.35&&ct>-.2&&(J=B(J,ot?h:l,ot||y(.35,.7,A.ny))),ct>-.3&&st<.5&&(J=B(J,o,y(.5,.25,st)*y(.1,.5,A.ny)))}else{let ot=y(-.3,.42,ct-.1*y(.1,.5,st)),Pt=ot<.5?B(e,t,ot*2):B(t,a,ot*2-1);J=B(J,Pt,y(-.15,.25,st)),J=B(J,n,.9*Math.exp(-(((st-1.45)/.06)**2)-((ct-.21)/.045)**2)*y(.09,.13,rt)),J=B(J,i,.75*y(.12,-.06,ct)*y(.1,.5,st)*y(-.9,-.3,A.ny)),J=B(J,n,.75*Math.exp(-(((st-.44)/.2)**2)-((ct-.25)/.13)**2)*y(.12,.2,rt)),J=B(J,i,.6*y(.5,.62,ct)*y(.1,.17,rt)),J=B(J,a,.6*y(.3,.42,ct)*y(.6,.9,st)),J=B(J,n,.5*y(1.4,1.6,st)*y(.05,.2,ct));let Ht=y(-.55,-.8,A.ny)*y(.02,-.04,ct)*y(.3,.24,rt);J=B(J,B(o,l,y(.4,1,st)),st>.25?Ht:0),st>.2&&ct<-.06&&rt<.26&&A.nz>.2&&(J=B(J,o,y(.2,.5,A.nz))),ut=y(.1,.3,ct)*y(1.2,.9,st)*y(0,.3,A.ny)*.8}}Ft(A,J),A.mark=A.part==="jaw"?0:ut}}})();jt();var na=(()=>{let a=X(4018736),t=X(9214540),e=X(15916976),n=X(3028784),i=X(13215326),s=X(10241096),r=X(13134186),c=X(7217204),l=X(14242092),o=X(16760661),h=X(16774106),d=X(1841696),u={head:[0,4.62,3.7]},p=zt(u.head,.15),f=[[0,2.95,-1.8,.46,.27],[0,3.02,-.8,.64,.33],[0,3.04,-.1,.72,.38],[0,3.05,.7,.79,.43],[0,3.14,1.6,.74,.49],[0,3.42,2.4,.5,.56]],m=[[0,3.42,2.4,.5,.56],[0,3.93,2.95,.35,.66],[0,4.4,3.3,.275,.76],[0,4.64,3.72,.24,.86]],_=[[0,2.95,-1.8,.46,.27],[0,2.8,-3.15,.3,.2],[0,2.66,-4.45,.19,.13],[0,2.62,-5.65,.11,.06],[0,2.72,-6.6,.035,0]],v=["tail1","tail2","tail3","tail4"],M=[...dt(f,["hips","hips","spine1","spine2","chest"],{sx:.8,k:.16,n:2,w:()=>.55}),Z("spine2",[0,2.62,.9],[.5,.52,1.15],.3,.43),Z("chest",[0,2.86,1.95],[.46,.52,.62],.3,.5),Z("hips",[0,3.42,-.7],[.32,.4,.8],.3,.33),k("spine1",[0,3.6,-.5],[0,3.72,1.7],.24,.24,.3,.4,{w:.5}),k("chest",[0,3.72,1.6],[0,3.95,2.55],.24,.17,.3,.54),...dt(m,["neck1","neck2","neck3"],{sx:.84,k:.08,n:3}),k("neck1",[0,3.1,2.55],[0,3.85,3.2],.3,.17,.25,.6),k("neck2",[0,3.85,3.2],[0,4.32,3.72],.17,.13,.18,.74),...dt(_,v,{k:.08,n:3}).slice(0,-4),...lt([k("BLUp",[.5,2.85,-.7],[.72,1.75,-.1],.48,.25,.24,.33,{w:.38}),j("BLUp",[.6,3.4,-.55],[.8,1.6,.02],.25,.46,.18,.33,{w:.32}),j("BLUp",[.5,3,-1.3],[.72,1.6,-.4],.22,.3,.2,.32,{w:.32}),k("hips",[.27,2.8,-1],[.17,2.75,-2.7],.32,.15,.25,.26),k("BLLo",[.72,1.75,-.1],[.7,.85,-.85],.25,.15,.1,.32),j("BLLo",[.74,1.95,-.28],[.7,.95,-.9],.17,.21,.12,.32),Z("BLLo",[.74,1.76,.06],[.15,.19,.13],.12,.32),Z("BLFt",[.7,.85,-.9],[.125,.15,.14],.08,.31),k("BLFt",[.7,.85,-.85],[.7,.24,-.36],.15,.15,.08,.31),Z("BLFt",[.7,.16,-.24],[.25,.15,.24],.1,.31),k("BLFt",[.7,.15,-.2],[.71,.08,.42],.115,.07,.05,.31),k("BLFt",[.8,.14,-.22],[.98,.07,.26],.1,.062,.05,.31),k("BLFt",[.6,.14,-.22],[.45,.07,.28],.1,.062,.05,.31),k("BLFt",[.6,.2,-.42],[.47,.1,-.5],.07,.045,.05,.31),j("chest",[.38,3.66,1.5],[.6,2.66,2],.26,.43,.2,.518),k("chest",[.5,3.05,1.9],[.74,2.36,1.5],.27,.175,.16,.518),j("chest",[.6,3.1,1.72],[.77,2.24,1.38],.155,.21,.1,.518),k("chest",[.74,2.36,1.5],[.62,2.02,2.24],.185,.11,.08,.5),j("chest",[.75,2.5,1.48],[.67,2.06,2.08],.15,.185,.08,.5),Z("chest",[.61,1.98,2.32],[.135,.1,.17],.06,.5),k("chest",[.66,1.98,2.36],[.7,1.8,2.6],.062,.052,.03,.5),k("chest",[.7,1.8,2.6],[.69,1.6,2.65],.053,.044,.02,.5),k("chest",[.6,1.97,2.38],[.59,1.78,2.64],.064,.054,.03,.5),k("chest",[.59,1.78,2.64],[.58,1.58,2.68],.055,.045,.02,.5),k("chest",[.54,1.96,2.3],[.45,1.76,2.44],.07,.056,.03,.5)]),Z("head",p(0,.06,.06),[.225,.25,.34],.12,.88),k("head",p(0,.1,.25),p(0,.015,1.12),.175,.088,.1,.95,{sx:.92}),k("head",p(0,-.01,.3),p(0,-.03,1.15),.14,.078,.07,.95,{sx:1.15}),k("head",p(0,.005,1.05),p(0,.005,1.62),.085,.1,.06,1,{sx:1.05}),Z("head",p(0,-.015,1.56),[.138,.115,.2],.06,1),j("head",p(0,.12,.76),p(0,.3,0),.05,.125,.06,.93),...lt([k("head",p(.13,.19,.16),p(.1,.155,.56),.06,.035,.06,.92),Z("head",p(.15,-.05,.08),[.105,.17,.19],.08,.88),Z("head",p(.188,.1,.335),[.06,.068,.085],.035,.92,{sub:!0}),Z("head",p(.092,.065,.84),[.03,.02,.06],.03,1,{sub:!0}),Z("head",p(.13,-.03,1.27),[.045,.06,.1],.05,1,{sub:!0})]),k("head",p(0,-.17,.5),p(0,-.135,1.62),.075,.06,.03,1,{sub:!0}),k("jaw",p(0,-.155,.1),p(0,-.16,.7),.13,.088,.06,.9,{part:"jaw",sx:1.3}),k("jaw",p(0,-.16,.7),p(0,-.145,1.3),.088,.068,.06,1,{part:"jaw",sx:1.25}),k("jaw",p(0,-.145,1.3),p(0,-.135,1.6),.07,.08,.05,1,{part:"jaw",sx:1.3}),...lt([Z("jaw",p(.12,-.1,.08),[.09,.13,.15],.06,.88,{part:"jaw"})]),k("jaw",p(0,-.045,.42),p(0,-.04,1.55),.058,.05,.03,1,{part:"jaw",sub:!0,sx:1.1}),k("jaw",p(0,-.15,.3),p(0,-.125,1.12),.05,.03,.02,1,{part:"jaw",sx:1.2})],x=(P,H,G,N,F,A,O,q)=>({a:p(H,N,G),b:p(H+O,N+q*F,G+.012),r:A,bone:P,color:h,sides:4,rings:2,u:1,bend:[0,0,-.018]}),g=[[.128,.5,.07],[.122,.63,.09],[.114,.76,.1],[.106,.89,.1],[.098,.1+.92,.08],[.112,1.42,.13],[.12,1.55,.15],[.092,1.68,.13]],b=[[.1,.7,.07],[.092,.83,.08],[.085,.96,.08],[.082,1.09,.08],[.086,1.24,.13],[.09,1.35,.12],[.075,1.62,.1]],E=(P,H,G,N,F)=>({a:H,b:G,r:N,bone:P,color:d,sides:5,rings:3,bend:F,u:.4}),T=lt([...g.map(([P,H,G])=>x("head",P,H,-.075,G,.021+G*.07,.012,-1)),...b.map(([P,H,G])=>x("jaw",P,H,-.13,G,.019+G*.06,.012,1)),E("BLFt",[.71,.1,.4],[.715,.03,.64],.068,[0,-.02,0]),E("BLFt",[.975,.09,.24],[1.06,.03,.45],.06,[0,-.02,0]),E("BLFt",[.455,.09,.26],[.39,.03,.47],.06,[0,-.02,0]),E("BLFt",[.48,.11,-.49],[.42,.03,-.6],.042,[0,-.01,0]),E("chest",[.69,1.64,2.635],[.68,1.32,2.67],.054,[0,0,-.12]),E("chest",[.59,1.62,2.665],[.565,1.28,2.7],.056,[0,0,-.13]),E("chest",[.465,1.8,2.43],[.38,1.33,2.56],.07,[0,0,-.16])]),I=12,S=-2.15,D=2.75,w=P=>.1+2.5*(y(-.03,.56,P)*y(1.02,.5,P)/.985)**.54,L=P=>{let H=y(-.55,.35,P),G=y(.25,1.15,P),N=y(1.15,2.05,P);return[["tail1",y(-1.5,-2.15,P)*.6],["hips",(1-H)*(1-y(-1.5,-2.15,P)*.6)],["spine1",H*(1-G)],["spine2",G*(1-N)],["chest",N*(1-.5*y(2.2,2.8,P))],["neck1",.5*N*y(2.2,2.8,P)]].filter(F=>F[1]>0)},C={kind:0,nu:I*4,nv:10,at(P,H,G){let N=H*Math.PI,F=Math.sin(N)**.9,A=.5+.5*Math.cos(P*I*Math.PI*2),O=z(S,D,P),q=w(P)*(1-.045*(1-A)*F),Y=3.2+.36*y(-2.15,-1.1,O)+.3*y(-1.2,1.6,O)-.06*y(2.2,2.75,O);G.x=-Math.cos(N)*(.075+.075*A)*(1-.3*F),G.y=Y+q*F,G.z=O+(O-.4)*.1*F*F*y(.1,1.6,q)-.3*F*y(.1,1.6,q);let $=F<.5?B(a,c,y(.05,.3,F)*y(.12,.9,q)):B(a,c,y(.12,.9,q));$=B($,l,y(.3,.72,F)),$=B($,o,y(.76,1,F)),G.color=B($,B(a,n,.3),.5*A*A*(1-.75*y(.5,1,F))),G.mark=y(.2,.45,F)*y(1.02,.9,F),G.body=z(.25,.64,P)+.018*F*F,G.skin=L(O)}},U={kind:0,nu:26,nv:8,at(P,H,G){let N=z(.1,1,P),F=Mt(_,N),A=H*Math.PI*2,O=Math.sin(A),q=.5+.5*Math.cos(P*10*Math.PI*2),Y=y(0,.55,P)*Math.max(0,1-Math.max(0,(P-.48)/.52)**2)**.8,$=(O>0?.2+.62*Y:.05+.42*Y)*y(1,.8,P)*(.94+.06*q);G.x=Math.cos(A)*z(.09,.02,P)*(.75+.5*q),G.y=F[1]+O*(F[3]*.8+$),G.z=F[2]-Math.abs(O)**2*.3*Y;let J=Math.abs(O)*y(.05,.4,P);G.color=B(B(a,c,y(.2,.6,J)),B(l,o,y(.85,1,J)),y(.55,.95,J)),G.mark=y(.25,.55,J),G.body=F[4];let ut=N*4,it=Math.min(3,Math.floor(ut)),bt=ut-it,ct=bt<.5?Math.max(0,it-1):Math.min(3,it+1),st=.5*(1-y(0,.4,Math.min(bt,1-bt)));G.skin=[[v[it],1-st],[v[ct],ct===it?0:st]]}},R=[1,-1].map(P=>Et([[...p(.1*P,0,.3),.07],[...p(.118*P,-.08,.33),.066],[...p(.118*P,-.14,.33),.062],[...p(.09*P,-.2,.3),.05]],4,6,H=>{let G=y(.15,.85,H);return[["head",1-G],["jaw",G]]},H=>B(B(e,t,.3),r,.35*Math.sin(Math.PI*H)),()=>.9)),V=p(.158,.1,.335);return{name:"spino",height:6.2,floor:0,res:.134,ao:.28,prims:M,bits:T,sheets:[C,U,...R,qt(_,.62,10,6,v)],lod:[{c:p(0,0,.85),r:.97,res:.043},...[1,-1].flatMap(P=>[{c:[.62*P,1.85,2.42],r:.42,res:.046},{c:[.71*P,.14,.02],r:.58,res:.06}])],parts:{jaw:{res:.051}},bones:kt([["root",null,0,0,0],["hips","root",0,3,-.8],["spine1","hips",0,3.05,-.1],["spine2","spine1",0,3.08,.7],["chest","spine2",0,3.15,1.6],...m.slice(0,3).map((P,H)=>["neck"+(H+1),H?"neck"+H:"chest",P[0],P[1],P[2]]),["head","neck3",...u.head],["jaw","head",...p(0,-.1,.1)],..._.slice(0,4).map((P,H)=>["tail"+(H+1),H?"tail"+H:"hips",P[0],P[1],P[2]]),...[1,-1].flatMap(P=>{let H=P>0?"BL":"BR";return[[H+"Up","hips",.55*P,2.8,-.7],[H+"Lo",H+"Up",.72*P,1.75,-.1],[H+"Ft",H+"Lo",.7*P,.85,-.85]]})]),eye:{pos:[V[0],V[1]-u.head[1],V[2]-u.head[2]],r:.062,dir:[1,.08,.42],iris:X(16758062),lid:X(5003828),lidOpen:.62},look:{scale:1.5,bump:.8,stripes:26,width:.36,spots:.5,rough:.66,glow:[.04,.36,1.35],ink:X(2434847),sss:[1,.4,.18],fill:.36},paint(P){let H=/^B[LR]/.test(P.bone),G=P.bone==="chest"&&P.y<2.6&&Math.abs(P.x)>.4,N=P.ny,F=y(-.7,.6,N+(H?.2:0)+(G?.35:0)),A=F<.5?B(e,t,F*2):B(t,a,F*2-1),O=y(-.2,.2,N)*y(.8,.72,P.u);if(P.u+=.085*Math.max(0,2.95-P.y)*y(.3,.55,Math.abs(P.x)),H&&(A=B(n,A,y(.05,1.25,P.y)),O*=y(1.5,2.3,P.y)),G&&(A=B(B(n,a,.5),A,y(1.7,2.35,P.y)),O*=y(2.1,2.5,P.y)),/head|jaw/.test(P.bone)){let q=P.z-u.head[2],Y=P.y-u.head[1]+q*.15;A=B(A,i,.55*y(.45,1.1,q)),A=B(A,e,.75*y(.03,-.06,Y)*y(.9,.3,Math.abs(N))),A=B(A,n,.75*Math.exp(-(((q-.34)/.17)**2)-((Y-.1)/.06)**2)),A=B(A,l,.85*y(.2,.29,Y)*y(.12,.25,q)),P.part==="jaw"?(A=B(e,t,.15),N>.45&&Math.abs(P.x)<.1&&q>.15&&(A=B(s,r,y(.03,0,Math.abs(P.x))))):N<-.6&&q>.3&&Y<-.04&&(A=s),O=0}Ft(P,A),P.mark=O}}})();jt();var ia=10132726,sa=(()=>{let a=X(8879228),t=X(15327442),e=[1.75,1.6,1.45],n=X(4866896),i=X(9273992),s=[1.7,1.62,1.5],r=X(11556956),c=X(1841186),l=[1.5,1.45,1.3],o=X(ia),h=(S,D=1)=>X(S).map((w,L)=>w*D/o[L]),d={head:[0,1.36,.92]},u=zt(d.head,.1),p=[[0,1.13,.52,.138,.55],[0,1.27,.73,.092,.68],[0,1.36,.91,.072,.82]],f=[[0,1.05,-.38,.128,.32],[0,1.055,-.85,.074,.21],[0,1.08,-1.3,.042,.1],[0,1.13,-1.8,.014,0]],_=[...dt([[0,1.05,-.38,.128,.32],[0,1.055,-.14,.178,.38],[0,1.03,.08,.176,.43],[0,1.04,.31,.184,.49],[0,1.13,.52,.138,.55]],["hips","spine1","spine2","chest"],{sx:.78,k:.05,n:2,w:()=>.13}),Z("chest",[0,.95,.38],[.1,.12,.22],.07,.5),Z("hips",[0,1.14,-.16],[.075,.085,.2],.06,.37),...dt(p,["neck1","neck2"],{sx:.86,k:.04,n:3}),k("neck1",[0,1.03,.56],[0,1.195,.77],.088,.05,.06,.6),...dt(f,["tail1","tail2","tail3"],{k:.03,n:3}).slice(0,-4),...lt([k("BLUp",[.11,1.03,-.1],[.17,.68,.14],.14,.064,.07,[.36,.47],{w:.1}),j("BLUp",[.125,1.15,-.06],[.178,.64,.16],.07,.13,.05,.41,{w:.09}),j("BLUp",[.115,1.06,-.29],[.165,.67,.06],.058,.085,.06,.35,{w:.09}),k("hips",[.06,1.02,-.24],[.03,1.02,-.62],.075,.035,.06,.3),k("BLLo",[.17,.68,.14],[.166,.47,-.05],.06,.03,.03,.37),j("BLLo",[.17,.73,.1],[.166,.455,-.075],.044,.06,.03,.37),k("BLFt",[.165,.045,-.02],[.165,.02,.19],.029,.017,.02,.36),k("BLFt",[.17,.045,-.02],[.225,.02,.15],.027,.016,.02,.36),k("BLFt",[.15,.07,-.02],[.128,.128,.062],.026,.024,.02,.36),j("chest",[.1,1.19,.36],[.15,.96,.47],.05,.075,.05,.51),k("chest",[.13,1.05,.44],[.19,.915,.27],.05,.034,.04,.52)]),Z("head",u(0,.03,.02),[.064,.066,.1],.03,.9),k("head",u(0,.016,.08),u(0,0,.27),.05,.034,.03,.95,{sx:.92}),k("head",u(0,0,.27),u(0,.004,.4),.034,.027,.02,.99,{sx:.92}),k("head",u(0,.05,.08),u(0,.016,.26),.03,.018,.03,.96),Z("head",u(0,.021,.385),[.021,.019,.035],.02,1),...lt([j("head",u(.044,.083,0),u(.036,.052,.17),.021,.018,.018,.92),Z("head",u(.04,-.012,.01),[.027,.043,.055],.025,.9),Z("head",u(.066,.038,.085),[.021,.026,.034],.018,.92,{sub:!0}),Z("head",u(.043,.014,.19),[.01,.013,.032],.012,.96,{sub:!0}),Z("head",u(.024,.02,.388),[.008,.007,.013],.008,1,{sub:!0})]),k("jaw",u(0,-.044,0),u(0,-.04,.18),.032,.023,.02,.95,{part:"jaw",sx:1.15}),k("jaw",u(0,-.04,.18),u(0,-.028,.385),.023,.015,.02,1,{part:"jaw",sx:1.2})],v=S=>{let D=Math.hypot(...S)||1;return S.map(w=>w/D)},M=[],x=[],g=(S,D,w,L,C,U,R,V,P,H,G,N=1,F=5)=>{L=v(L);let A=C[0]*L[0]+C[1]*L[1]+C[2]*L[2];C=v(C.map((q,Y)=>q-L[Y]*A));let O=[L[1]*C[2]-L[2]*C[1],L[2]*C[0]-L[0]*C[2],L[0]*C[1]-L[1]*C[0]];S.push({kind:.5,nu:F,nv:2,far:[F>3?2:1,2],at(q,Y,$){let J=R*Math.sin(Math.PI*(.08+.92*q**.8))**.7*(Y-.5)*2,ut=-Math.abs(Y-.5)*R*.5,it=q*q;$.x=w[0]+L[0]*U*q+C[0]*J+O[0]*ut+V[0]*it,$.y=w[1]+L[1]*U*q+C[1]*J+O[1]*ut+V[1]*it,$.z=w[2]+L[2]*U*q+C[2]*J+O[2]*ut+V[2]*it,$.color=B(P,H,y(.4,.7,q)),$.mark=N,$.body=G,$.skin=Array.isArray(D)?D:[[D,1]]}})};for(let S=0;S<9;S++){let D=S/8,w=z(-.96,-1.76,D),L=z(1.06,1.126,D),C=y(-1.2,-1.5,w);g(x,[["tail2",1-C],["tail3",C]],[.036-.026*D,L,w],[z(.75,.22,D),.04,-1],[1,0,.6],z(.22,.38,Math.sin(D*2)),z(.064,.076,D),[0,-.03,0],t,S%2?s:n,z(.17,0,D))}g(M,"tail3",[0,1.13,-1.76],[0,.06,-1],[1,0,0],.3,.05,[0,-.02,0],t,n,0);let b=[.195,.915,.27],E=[.2,.885,.53];for(let S=0;S<8;S++){let D=S/7;g(x,"chest",[z(b[0],E[0],D)+.012,z(b[1],E[1],D),z(b[2],E[2],D)],[.3,z(.1,-.62,D),-1],[.25,1,0],z(.26,.42,D),.043,[.03,-.03,0],t,S%2?s:n,.5,1)}for(let S=0;S<5;S++){let D=S/4;g(x,"chest",[z(b[0],E[0],D)+.024,z(b[1],E[1],D)+.014,z(b[2],E[2],D)+.01],[.3,z(0,-.5,D),-1],[.2,1,0],.14,.03,[.01,-.01,0],a,t,.52,.2,3)}for(let S=0;S<9;S++){let D=S/8,w=[0,1.425-.03*D,.965-.105*D];g(M,"crest",w,[0,z(1,.12,D),z(-.12,-1,D)],[0,1,.9],.25+.1*Math.sin(.5+D*2),.042,[0,-.01,-.05*(1-D)],h(S%2?16734750:15212602),h(S%2?16765514:16747050),.97,1,6)}x.push({far:[3,4],...Et([[.188,.93,.255,.033],[.2,.898,.36,.036],[.2,.885,.51,.022],[.196,.845,.575,.022],[.19,.8,.6,.012]],7,6,()=>[["chest",1]],S=>B(t,i,y(.3,.8,S)),()=>.52)});let T=[[.169,.57,.04,.03],[.167,.48,-.04,.042],[.1655,.4,-.112,.036],[.165,.34,-.148,.039],[.165,.26,-.122,.032],[.165,.16,-.068,.029],[.165,.05,-.015,.036]];x.push({kind:0,nu:12,nv:7,far:[6,5],paint:!0,at(S,D,w){let L=Mt(T,S),C=Mt(T,Math.max(0,S-.02)),U=Mt(T,Math.min(1,S+.02)),R=Math.hypot(U[1]-C[1],U[2]-C[2]),V=D*Math.PI*2,P=Math.sin(V)*L[3]/R,H=y(.38,.6,S);w.x=L[0]+Math.cos(V)*L[3],w.y=L[1]-(U[2]-C[2])*P,w.z=L[2]+(U[1]-C[1])*P,w.color=null,w.mark=0,w.body=.36,w.skin=[["BLLo",1-H],["BLFt",H]]}});let I=[];for(let S=0;S<7;S++){let D=S/6,w=z(.13,.395,D),L=z(.036,.018,D);I.push({a:u(L,-.022+.01*D,w),b:u(L*.98,-.05+.012*D-.002*Math.sin(D*3.1),w-.008),r:.0085,bone:"head",color:l,sides:4,rings:2,u:1,near:!0}),S<6&&I.push({a:u(L*.84,-.03+.008*D,w+.02),b:u(L*.86,-.004+.004*D,w+.014),r:.007,bone:"jaw",color:l,sides:4,rings:2,u:1,near:!0})}return{name:"raptor",height:1.75,floor:0,res:.0465,ao:.08,prims:_,sheets:[...fe(x),...M,{...qt(f,.5,12,8,["tail1","tail2","tail3"]),far:[6,5]}],bits:lt([...I,{a:[.165,.024,.185],b:[.165,.012,.25],r:.014,bone:"BLFt",color:c,sides:5,rings:3,bend:[0,-.01,0]},{a:[.222,.024,.145],b:[.243,.012,.2],r:.013,bone:"BLFt",color:c,sides:5,rings:3,bend:[0,-.01,0]},{a:[.13,.118,.05],b:[.12,.255,.15],r:.028,bone:"BLFt",color:c,sides:6,rings:7,bend:[0,-.135,.055]},...[-.016,.002,.018].map(S=>({a:[.192+S,.815,.595],b:[.192+S*1.7,.74,.64],r:.011,bone:"chest",color:c,sides:4,rings:3,bend:[0,0,-.03]}))]),lod:[{c:u(0,.01,.16),r:.26,res:.0205},{c:[.17,.05,.07],r:.13,res:.027},{c:[-.17,.05,.07],r:.13,res:.027}],parts:{jaw:{res:.021}},bones:kt([["root",null,0,0,0],["hips","root",0,1.05,-.15],["spine1","hips",0,1.04,.03],["spine2","spine1",0,1.04,.2],["chest","spine2",0,1.07,.38],["neck1","chest",0,1.13,.52],["neck2","neck1",0,1.27,.73],["head","neck2",...d.head],["crest","head",0,1.42,.92],["jaw","head",...u(0,-.03,0)],["tail1","hips",0,1.05,-.38],["tail2","tail1",0,1.055,-.85],["tail3","tail2",0,1.08,-1.3],...[1,-1].flatMap(S=>{let D=S>0?"BL":"BR";return[[D+"Up","hips",.12*S,1.02,-.1],[D+"Lo",D+"Up",.17*S,.68,.14],[D+"Ft",D+"Lo",.165*S,.345,-.165]]})]),eye:{pos:[.05,u(0,.038,.085)[1]-d.head[1],u(0,.038,.085)[2]-d.head[2]],r:.027,dir:[1,.05,.5],iris:X(16761374),lid:X(4867158),lidOpen:.72},look:{scale:5,bump:.45,stripes:24,width:.36,spots:0,rough:.7,glow:[1.4,.55,.1],ink:X(795704),sss:[1,.5,.3],sheets:!0,fill:.55},paint(S){let D=/^B[LR]/.test(S.bone),w=y(-.5,.75,S.ny+(D?.3:0)),L=w<.5?B(e,t,w*2):B(t,a,w*2-1);D&&(L=B(i,L,y(.34,.6,S.y)));let C=y(-.4,.2,S.ny)*(D?y(.62,.85,S.y):1);if(/head|jaw/.test(S.bone)){let U=S.z-d.head[2],R=S.y-d.head[1];L=B(L,e,.85*y(.012,-.012,R+.02+U*.1)),L=B(L,n,.9*y(.028,.012,Math.abs(R-.03+U*.06))*y(-.1,-.02,U)*y(.24,.14,U)),L=B(L,n,.75*y(.32,.4,U)*y(-.05,-.02,R)),(S.part==="jaw"&&S.ny>.55||S.part==="main"&&S.ny<-.75&&U>.08)&&(L=r),C*=y(.05,-.06,U)}Ft(S,L),S.mark=C}}})(),og=[{name:"Striped",tint:7266500,look:{stripes:24,width:.38,spots:0,glow:[1.5,.5,.08],ink:X(201759)},crest:0},{name:"Spotted",tint:16763984,look:{scale:24,stripes:1.25,width:.4,spots:1,glow:[.25,1.3,.5],ink:X(3674636)},crest:0},{name:"Crested",tint:ia,look:{stripes:10,width:.5,spots:0,glow:[1.5,.2,.75],ink:X(1708112)},crest:1}];var ks={longneck:()=>de(Kr),runner:()=>de($r),flyer:()=>de(jr),pebble:Yr,horn:()=>de(Qr),plate:()=>de(ta),rex:()=>de(ea),spino:()=>de(na),raptor:()=>de(sa),trees:Wr,leaf:Vr,map0:()=>Fs(0),map1:()=>Fs(1),isleTex:Nr,small:Br,far:kr,ruins:zr};for(let a of[0,1])for(let t of["hi","uHi","lo","uLo"])ks[`isle${a}${t}`]=()=>Or(a,t);var zs=Promise.resolve();onmessage=async({data:{key:a,ver:t,done:e}})=>{if(e)return await zs,postMessage({over:!0});try{let n=ue(ks[a]());postMessage({key:a,data:n}),t&&(zs=zs.then(()=>br(t,a,n)).catch(i=>console.warn("[skyward] not saved",a,i)))}catch(n){postMessage({bad:a+": "+(n?.stack||n)})}};postMessage({ready:!0});
