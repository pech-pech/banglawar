// Packed by tools/bundle_game.mjs from src/ and vendor/ (three.js: MIT, see vendor/THREE-LICENSE). Do not edit.
var Kr=Object.defineProperty;var _n=(a,t,e)=>()=>{if(e)throw e[0];try{return a&&(t=a(a=0)),t}catch(n){throw e=[n],n}};var $r=(a,t)=>{for(var e in t)Kr(a,e,{get:t[e],enumerable:!0})};function jr(a){for(let t=a.length-1;t>=0;--t)if(a[t]>=65535)return!0;return!1}function ta(a){return ArrayBuffer.isView(a)&&!(a instanceof DataView)}function Xi(a){return document.createElementNS("http://www.w3.org/1999/xhtml",a)}function hr(a){let t=a[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=a[1];e&&e.isStackTrace?a[0]+=" "+e.getLocation():a[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return a}function ft(...a){a=hr(a);let t="THREE."+a.shift();if(Nn)Nn("warn",t,...a);else{let e=a[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...a)}}function st(...a){a=hr(a);let t="THREE."+a.shift();if(Nn)Nn("error",t,...a);else{let e=a[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...a)}}function oe(...a){let t=a.join(" ");t in Os||(Os[t]=!0,ft(...a))}function un(){let a=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(yt[a&255]+yt[a>>8&255]+yt[a>>16&255]+yt[a>>24&255]+"-"+yt[t&255]+yt[t>>8&255]+"-"+yt[t>>16&15|64]+yt[t>>24&255]+"-"+yt[e&63|128]+yt[e>>8&255]+"-"+yt[e>>16&255]+yt[e>>24&255]+yt[n&255]+yt[n>>8&255]+yt[n>>16&255]+yt[n>>24&255]).toLowerCase()}function Y(a,t,e){return Math.max(t,Math.min(e,a))}function ia(a,t){return(a%t+t)%t}function pi(a,t,e){return(1-e)*a+e*t}function os(a){switch(a.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function sa(a,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return a;let e=os(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(a/e,-1)}function ra(a,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return a;let e=os(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(a*e)}function aa(){let a={enabled:!0,workingColorSpace:Gi,spaces:{},convert:function(i,s,r){return this.enabled===!1||s===r||!s||!r||(this.spaces[s].transfer===Pn&&(i.r=Zt(i.r),i.g=Zt(i.g),i.b=Zt(i.b)),this.spaces[s].primaries!==this.spaces[r].primaries&&(i.applyMatrix3(this.spaces[s].toXYZ),i.applyMatrix3(this.spaces[r].fromXYZ)),this.spaces[r].transfer===Pn&&(i.r=Be(i.r),i.g=Be(i.g),i.b=Be(i.b))),i},workingToColorSpace:function(i,s){return this.convert(i,this.workingColorSpace,s)},colorSpaceToWorking:function(i,s){return this.convert(i,s,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===as?Vi:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,s=this.workingColorSpace){return i.fromArray(this.spaces[s].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,s,r){return i.copy(this.spaces[r].fromXYZ).multiply(this.spaces[s].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return a.define({[Gi]:{primaries:t,whitePoint:n,transfer:Vi,toXYZ:ks,fromXYZ:zs,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Nt},outputColorSpaceConfig:{drawingBufferColorSpace:Nt}},[Nt]:{primaries:t,whitePoint:n,transfer:Pn,toXYZ:ks,fromXYZ:zs,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Nt}}}),a}function Zt(a){return a<.04045?a*.0773993808:Math.pow(a*.9478672986+.0521327014,2.4)}function Be(a){return a<.0031308?a*12.92:1.055*Math.pow(a,.41666)-.055}function xi(a){return typeof HTMLImageElement<"u"&&a instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&a instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&a instanceof ImageBitmap?Un.getDataURL(a):a.data?{data:Array.from(a.data),width:a.width,height:a.height,type:a.data.constructor.name}:(ft("Texture: Unable to serialize Texture."),{})}function Si(a,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?a+(t-a)*6*e:e<1/2?t:e<2/3?a+(t-a)*6*(2/3-e):a}function bi(a,t,e,n,i){for(let s=0,r=a.length-3;s<=r;s+=3){be.fromArray(a,s);let c=i.x*Math.abs(be.x)+i.y*Math.abs(be.y)+i.z*Math.abs(be.z),l=t.dot(be),o=e.dot(be),h=n.dot(be);if(Math.max(-Math.max(l,o,h),Math.min(l,o,h))>c)return!1}return!0}function ls(){let a=0,t=0,e=0,n=0;function i(s,r,c,l){a=s,t=c,e=-3*s+3*r-2*c-l,n=2*s-2*r+c+l}return{initCatmullRom:function(s,r,c,l,o){i(r,c,o*(c-s),o*(l-r))},initNonuniformCatmullRom:function(s,r,c,l,o,h,u){let d=(r-s)/o-(c-s)/(o+h)+(c-r)/h,p=(c-r)/h-(l-r)/(h+u)+(l-c)/u;d*=h,p*=h,i(r,c,d,p)},calc:function(s){let r=s*s,c=r*s;return a+t*s+e*r+n*c}}}function dr(a){let t={};for(let e in a){t[e]={};for(let n in a[e]){let i=a[e][n];if(Ks(i))i.isRenderTargetTexture?(ft("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(Ks(i[0])){let s=[];for(let r=0,c=i.length;r<c;r++)s[r]=i[r].clone();t[e][n]=s}else t[e][n]=i.slice();else t[e][n]=i}}return t}function bt(a){let t={};for(let e=0;e<a.length;e++){let n=dr(a[e]);for(let i in n)t[i]=n[i]}return t}function Ks(a){return a&&(a.isColor||a.isMatrix3||a.isMatrix4||a.isVector2||a.isVector3||a.isVector4||a.isTexture||a.isQuaternion)}function Oe(a,t){return!a||a.constructor===t?a:typeof t.BYTES_PER_ELEMENT=="number"?new t(a):Array.prototype.slice.call(a)}function An(a){return a!==void 0&&a.inTangents!==void 0&&a.outTangents!==void 0}function fr(a,t,e,n,i){let s=1-a;return s*s*s*t+3*s*s*a*e+3*s*a*a*n+a*a*a*i}function Sa(a,t,e,n,i){let s=1-a;return 3*s*s*(e-t)+6*s*a*(n-e)+3*a*a*(i-n)}function ba(a,t,e,n,i){let s=(a-t)/(i-t);for(let r=0;r<8;r++){let c=fr(s,t,e,n,i)-a;if(Math.abs(c)<1e-10)break;let l=Sa(s,t,e,n,i);if(Math.abs(l)<1e-10)break;s=Math.max(0,Math.min(1,s-c/l))}return s}function $s(a,t){for(let e=0,n=a.length;e!==n;e+=2)a[e]+=t}function js(a,t){for(let e=0,n=a.length;e!==n;e+=2)a[e]*=t}function La(){let a=new ArrayBuffer(4),t=new Float32Array(a),e=new Uint32Array(a),n=new Uint32Array(512),i=new Uint32Array(512);for(let l=0;l<256;++l){let o=l-127;o<-27?(n[l]=0,n[l|256]=32768,i[l]=24,i[l|256]=24):o<-14?(n[l]=1024>>-o-14,n[l|256]=1024>>-o-14|32768,i[l]=-o-1,i[l|256]=-o-1):o<=15?(n[l]=o+15<<10,n[l|256]=o+15<<10|32768,i[l]=13,i[l|256]=13):o<128?(n[l]=31744,n[l|256]=64512,i[l]=24,i[l|256]=24):(n[l]=31744,n[l|256]=64512,i[l]=13,i[l|256]=13)}let s=new Uint32Array(2048),r=new Uint32Array(64),c=new Uint32Array(64);for(let l=1;l<1024;++l){let o=l<<13,h=0;for(;(o&8388608)===0;)o<<=1,h-=8388608;o&=-8388609,h+=947912704,s[l]=o|h}for(let l=1024;l<2048;++l)s[l]=939524096+(l-1024<<13);for(let l=1;l<31;++l)r[l]=l<<23;r[31]=1199570944,r[32]=2147483648;for(let l=33;l<63;++l)r[l]=2147483648+(l-32<<23);r[63]=3347054592;for(let l=1;l<64;++l)l!==32&&(c[l]=1024);return{floatView:t,uint32View:e,baseTable:n,shiftTable:i,mantissaTable:s,exponentTable:r,offsetTable:c}}function Da(a){Math.abs(a)>65504&&ft("DataUtils.toHalfFloat(): Value out of range."),a=Y(a,-65504,65504),Yt.floatView[0]=a;let t=Yt.uint32View[0],e=t>>23&511;return Yt.baseTable[e]+((t&8388607)>>Yt.shiftTable[e])}function Na(a){let t=a>>10;return Yt.uint32View[0]=Yt.mantissaTable[Yt.offsetTable[t]+(a&1023)]+Yt.exponentTable[t],Yt.floatView[0]}var Qs,tr,Zi,er,jn,Ji,nr,Ki,Pi,Ii,Li,Ln,Di,Ni,Ui,Fi,ir,sr,rr,$i,ji,Qi,ts,es,ns,is,ss,ar,en,Qe,Oi,cn,hn,rs,or,Qn,nn,Dn,Cn,Bi,ki,zi,Hi,as,Nt,Gi,Vi,Pn,In,lr,cr,tn,Wi,Qr,Os,Nn,ea,le,yt,jc,na,ht,Ut,R,mi,Bs,q,gi,ks,zs,Dt,Ce,Un,oa,Fn,la,_i,ke,we,_t,Pe,kt,ca,ha,se,vn,Rt,Hs,Gs,ce,On,ua,Vs,Ie,Xt,yn,Je,da,fa,Ws,Xs,qs,Ys,pa,Le,vi,yi,Mi,sn,ur,zt,Me,at,Mt,Jt,qt,Ht,Mn,De,Ne,Ue,re,ae,Se,Ke,Sn,bn,be,ma,pt,wn,ga,St,Kt,Bn,rt,xa,$e,wi,rn,_a,Lt,Ei,Fe,Ct,je,Wt,En,Tn,wt,Ti,va,ya,kn,Ma,ze,an,zn,Hn,Zs,Js,Ai,Ri,Ci,on,Ee,he,Gn,Vn,Wn,Xn,Pt,ue,qn,Yn,Zn,ln,de,Jn,Kn,pr,$n,Te,cs,wa,hs,Ea,Ta,Aa,Ra,Ca,Pa,Ia,Rn,qi,it,Qc,Yi,Yt,He,us=_n(()=>{Qs=1,tr=3,Zi=0,er=1,jn=2,Ji=100,nr=204,Ki=205,Pi=0,Ii=1,Li=2,Ln=3,Di=4,Ni=5,Ui=6,Fi=7,ir=0,sr=1,rr=2,$i=1,ji=2,Qi=3,ts=4,es=5,ns=6,is=7,ss=300,ar=302,en=1e3,Qe=1001,Oi=1002,cn=1006,hn=1008,rs=1009,or=1015,Qn=1023,nn=2300,Dn=2301,Cn=2302,Bi=2303,ki=2400,zi=2401,Hi=2402,as="",Nt="srgb",Gi="srgb-linear",Vi="linear",Pn="srgb",In=7680,lr=519,cr=35044,tn=2e3,Wi=2001;Qr={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};typeof Float16Array<"u"&&(Qr.Float16Array=Float16Array);Os={},Nn=null;ea={[Pi]:Pi,[Li]:Ui,[Di]:Di,[Ln]:Ni,[Ii]:Ii,[Ui]:Li,[Fi]:Fi,[Ni]:Ln},le=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let s=i.indexOf(e);s!==-1&&i.splice(s,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let s=0,r=i.length;s<r;s++)i[s].call(this,t);t.target=null}}},yt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],jc=Math.PI/180,na=180/Math.PI;ht=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Y(this.x,t.x,e.x),this.y=Y(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Y(this.x,t,e),this.y=Y(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Y(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Y(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),s=this.x-t.x,r=this.y-t.y;return this.x=s*n-r*i+t.x,this.y=s*i+r*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Ut=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,s,r,c){let l=n[i+0],o=n[i+1],h=n[i+2],u=n[i+3],d=s[r+0],p=s[r+1],f=s[r+2],m=s[r+3];if(u!==m||l!==d||o!==p||h!==f){let _=l*d+o*p+h*f+u*m;_<0&&(d=-d,p=-p,f=-f,m=-m,_=-_);let v=1-c;if(_<.9995){let y=Math.acos(_),x=Math.sin(y);v=Math.sin(v*y)/x,c=Math.sin(c*y)/x,l=l*v+d*c,o=o*v+p*c,h=h*v+f*c,u=u*v+m*c}else{l=l*v+d*c,o=o*v+p*c,h=h*v+f*c,u=u*v+m*c;let y=1/Math.sqrt(l*l+o*o+h*h+u*u);l*=y,o*=y,h*=y,u*=y}}t[e]=l,t[e+1]=o,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,i,s,r){let c=n[i],l=n[i+1],o=n[i+2],h=n[i+3],u=s[r],d=s[r+1],p=s[r+2],f=s[r+3];return t[e]=c*f+h*u+l*p-o*d,t[e+1]=l*f+h*d+o*u-c*p,t[e+2]=o*f+h*p+c*d-l*u,t[e+3]=h*f-c*u-l*d-o*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,s=t._z,r=t._order,c=Math.cos,l=Math.sin,o=c(n/2),h=c(i/2),u=c(s/2),d=l(n/2),p=l(i/2),f=l(s/2);switch(r){case"XYZ":this._x=d*h*u+o*p*f,this._y=o*p*u-d*h*f,this._z=o*h*f+d*p*u,this._w=o*h*u-d*p*f;break;case"YXZ":this._x=d*h*u+o*p*f,this._y=o*p*u-d*h*f,this._z=o*h*f-d*p*u,this._w=o*h*u+d*p*f;break;case"ZXY":this._x=d*h*u-o*p*f,this._y=o*p*u+d*h*f,this._z=o*h*f+d*p*u,this._w=o*h*u-d*p*f;break;case"ZYX":this._x=d*h*u-o*p*f,this._y=o*p*u+d*h*f,this._z=o*h*f-d*p*u,this._w=o*h*u+d*p*f;break;case"YZX":this._x=d*h*u+o*p*f,this._y=o*p*u+d*h*f,this._z=o*h*f-d*p*u,this._w=o*h*u-d*p*f;break;case"XZY":this._x=d*h*u-o*p*f,this._y=o*p*u-d*h*f,this._z=o*h*f+d*p*u,this._w=o*h*u+d*p*f;break;default:ft("Quaternion: .setFromEuler() encountered an unknown order: "+r)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],s=e[8],r=e[1],c=e[5],l=e[9],o=e[2],h=e[6],u=e[10],d=n+c+u;if(d>0){let p=.5/Math.sqrt(d+1);this._w=.25/p,this._x=(h-l)*p,this._y=(s-o)*p,this._z=(r-i)*p}else if(n>c&&n>u){let p=2*Math.sqrt(1+n-c-u);this._w=(h-l)/p,this._x=.25*p,this._y=(i+r)/p,this._z=(s+o)/p}else if(c>u){let p=2*Math.sqrt(1+c-n-u);this._w=(s-o)/p,this._x=(i+r)/p,this._y=.25*p,this._z=(l+h)/p}else{let p=2*Math.sqrt(1+u-n-c);this._w=(r-i)/p,this._x=(s+o)/p,this._y=(l+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Y(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,s=t._z,r=t._w,c=e._x,l=e._y,o=e._z,h=e._w;return this._x=n*h+r*c+i*o-s*l,this._y=i*h+r*l+s*c-n*o,this._z=s*h+r*o+n*l-i*c,this._w=r*h-n*c-i*l-s*o,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,s=t._z,r=t._w,c=this.dot(t);c<0&&(n=-n,i=-i,s=-s,r=-r,c=-c);let l=1-e;if(c<.9995){let o=Math.acos(c),h=Math.sin(o);l=Math.sin(l*o)/h,e=Math.sin(e*o)/h,this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+s*e,this._w=this._w*l+r*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+s*e,this._w=this._w*l+r*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),s*Math.sin(e),s*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},R=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Bs.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Bs.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6]*i,this.y=s[1]*e+s[4]*n+s[7]*i,this.z=s[2]*e+s[5]*n+s[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=t.elements,r=1/(s[3]*e+s[7]*n+s[11]*i+s[15]);return this.x=(s[0]*e+s[4]*n+s[8]*i+s[12])*r,this.y=(s[1]*e+s[5]*n+s[9]*i+s[13])*r,this.z=(s[2]*e+s[6]*n+s[10]*i+s[14])*r,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,s=t.x,r=t.y,c=t.z,l=t.w,o=2*(r*i-c*n),h=2*(c*e-s*i),u=2*(s*n-r*e);return this.x=e+l*o+r*u-c*h,this.y=n+l*h+c*o-s*u,this.z=i+l*u+s*h-r*o,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[4]*n+s[8]*i,this.y=s[1]*e+s[5]*n+s[9]*i,this.z=s[2]*e+s[6]*n+s[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Y(this.x,t.x,e.x),this.y=Y(this.y,t.y,e.y),this.z=Y(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Y(this.x,t,e),this.y=Y(this.y,t,e),this.z=Y(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Y(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,s=t.z,r=e.x,c=e.y,l=e.z;return this.x=i*l-s*c,this.y=s*r-n*l,this.z=n*c-i*r,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return mi.copy(this).projectOnVector(t),this.sub(mi)}reflect(t){return this.sub(mi.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Y(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},mi=new R,Bs=new Ut,q=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,s,r,c,l,o){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,r,c,l,o)}set(t,e,n,i,s,r,c,l,o){let h=this.elements;return h[0]=t,h[1]=i,h[2]=c,h[3]=e,h[4]=s,h[5]=l,h[6]=n,h[7]=r,h[8]=o,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,r=n[0],c=n[3],l=n[6],o=n[1],h=n[4],u=n[7],d=n[2],p=n[5],f=n[8],m=i[0],_=i[3],v=i[6],y=i[1],x=i[4],g=i[7],M=i[2],S=i[5],b=i[8];return s[0]=r*m+c*y+l*M,s[3]=r*_+c*x+l*S,s[6]=r*v+c*g+l*b,s[1]=o*m+h*y+u*M,s[4]=o*_+h*x+u*S,s[7]=o*v+h*g+u*b,s[2]=d*m+p*y+f*M,s[5]=d*_+p*x+f*S,s[8]=d*v+p*g+f*b,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],r=t[4],c=t[5],l=t[6],o=t[7],h=t[8];return e*r*h-e*c*o-n*s*h+n*c*l+i*s*o-i*r*l}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],r=t[4],c=t[5],l=t[6],o=t[7],h=t[8],u=h*r-c*o,d=c*l-h*s,p=o*s-r*l,f=e*u+n*d+i*p;if(f===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/f;return t[0]=u*m,t[1]=(i*o-h*n)*m,t[2]=(c*n-i*r)*m,t[3]=d*m,t[4]=(h*e-i*l)*m,t[5]=(i*s-c*e)*m,t[6]=p*m,t[7]=(n*l-o*e)*m,t[8]=(r*e-n*s)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,s,r,c){let l=Math.cos(s),o=Math.sin(s);return this.set(n*l,n*o,-n*(l*r+o*c)+r+t,-i*o,i*l,-i*(-o*r+l*c)+c+e,0,0,1),this}scale(t,e){return oe("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(gi.makeScale(t,e)),this}rotate(t){return oe("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(gi.makeRotation(-t)),this}translate(t,e){return oe("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(gi.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},gi=new q,ks=new q().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),zs=new q().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Dt=aa();Un=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Ce===void 0&&(Ce=Xi("canvas")),Ce.width=t.width,Ce.height=t.height;let i=Ce.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Ce}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Xi("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),s=i.data;for(let r=0;r<s.length;r++)s[r]=Zt(s[r]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Zt(e[n]/255)*255):e[n]=Zt(e[n]);return{data:e,width:t.width,height:t.height}}else return ft("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},oa=0,Fn=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:oa++}),this.uuid=un(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let s;if(Array.isArray(i)){s=[];for(let r=0,c=i.length;r<c;r++)i[r].isDataTexture?s.push(xi(i[r].image)):s.push(xi(i[r]))}else s=xi(i);n.url=s}return e||(t.images[this.uuid]=n),n}};la=0,_i=new R,ke=class a extends le{constructor(t=a.DEFAULT_IMAGE,e=a.DEFAULT_MAPPING,n=Qe,i=Qe,s=cn,r=hn,c=Qn,l=rs,o=a.DEFAULT_ANISOTROPY,h=as){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:la++}),this.uuid=un(),this.name="",this.source=new Fn(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=s,this.minFilter=r,this.anisotropy=o,this.format=c,this.internalFormat=null,this.type=l,this.offset=new ht(0,0),this.repeat=new ht(1,1),this.center=new ht(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new q,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(_i).x}get height(){return this.source.getSize(_i).y}get depth(){return this.source.getSize(_i).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){ft(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){ft(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==ss)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case en:t.x=t.x-Math.floor(t.x);break;case Qe:t.x=t.x<0?0:1;break;case Oi:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case en:t.y=t.y-Math.floor(t.y);break;case Qe:t.y=t.y<0?0:1;break;case Oi:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};ke.DEFAULT_IMAGE=null;ke.DEFAULT_MAPPING=ss;ke.DEFAULT_ANISOTROPY=1;we=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=this.w,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i+r[12]*s,this.y=r[1]*e+r[5]*n+r[9]*i+r[13]*s,this.z=r[2]*e+r[6]*n+r[10]*i+r[14]*s,this.w=r[3]*e+r[7]*n+r[11]*i+r[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){let e=Y(t.w,-1,1);this.w=2*Math.acos(e);let n=Math.sqrt(1-e*e);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let e,n,i,s,l=t.elements,o=l[0],h=l[4],u=l[8],d=l[1],p=l[5],f=l[9],m=l[2],_=l[6],v=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-m)<.01&&Math.abs(f-_)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+m)<.1&&Math.abs(f+_)<.1&&Math.abs(o+p+v-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let x=(o+1)/2,g=(p+1)/2,M=(v+1)/2,S=(h+d)/4,b=(u+m)/4,E=(f+_)/4;return x>g&&x>M?x<.01?(n=0,i=.707106781,s=.707106781):(n=Math.sqrt(x),i=S/n,s=b/n):g>M?g<.01?(n=.707106781,i=0,s=.707106781):(i=Math.sqrt(g),n=S/i,s=E/i):M<.01?(n=.707106781,i=.707106781,s=0):(s=Math.sqrt(M),n=b/s,i=E/s),this.set(n,i,s,e),this}let y=Math.sqrt((_-f)*(_-f)+(u-m)*(u-m)+(d-h)*(d-h));return Math.abs(y)<.001&&(y=1),this.x=(_-f)/y,this.y=(u-m)/y,this.z=(d-h)/y,this.w=Math.acos((o+p+v-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Y(this.x,t.x,e.x),this.y=Y(this.y,t.y,e.y),this.z=Y(this.z,t.z,e.z),this.w=Y(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Y(this.x,t,e),this.y=Y(this.y,t,e),this.z=Y(this.z,t,e),this.w=Y(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Y(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},_t=class a{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,s,r,c,l,o,h,u,d,p,f,m,_){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,r,c,l,o,h,u,d,p,f,m,_)}set(t,e,n,i,s,r,c,l,o,h,u,d,p,f,m,_){let v=this.elements;return v[0]=t,v[4]=e,v[8]=n,v[12]=i,v[1]=s,v[5]=r,v[9]=c,v[13]=l,v[2]=o,v[6]=h,v[10]=u,v[14]=d,v[3]=p,v[7]=f,v[11]=m,v[15]=_,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new a().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/Pe.setFromMatrixColumn(t,0).length(),s=1/Pe.setFromMatrixColumn(t,1).length(),r=1/Pe.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*s,e[5]=n[5]*s,e[6]=n[6]*s,e[7]=0,e[8]=n[8]*r,e[9]=n[9]*r,e[10]=n[10]*r,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,s=t.z,r=Math.cos(n),c=Math.sin(n),l=Math.cos(i),o=Math.sin(i),h=Math.cos(s),u=Math.sin(s);if(t.order==="XYZ"){let d=r*h,p=r*u,f=c*h,m=c*u;e[0]=l*h,e[4]=-l*u,e[8]=o,e[1]=p+f*o,e[5]=d-m*o,e[9]=-c*l,e[2]=m-d*o,e[6]=f+p*o,e[10]=r*l}else if(t.order==="YXZ"){let d=l*h,p=l*u,f=o*h,m=o*u;e[0]=d+m*c,e[4]=f*c-p,e[8]=r*o,e[1]=r*u,e[5]=r*h,e[9]=-c,e[2]=p*c-f,e[6]=m+d*c,e[10]=r*l}else if(t.order==="ZXY"){let d=l*h,p=l*u,f=o*h,m=o*u;e[0]=d-m*c,e[4]=-r*u,e[8]=f+p*c,e[1]=p+f*c,e[5]=r*h,e[9]=m-d*c,e[2]=-r*o,e[6]=c,e[10]=r*l}else if(t.order==="ZYX"){let d=r*h,p=r*u,f=c*h,m=c*u;e[0]=l*h,e[4]=f*o-p,e[8]=d*o+m,e[1]=l*u,e[5]=m*o+d,e[9]=p*o-f,e[2]=-o,e[6]=c*l,e[10]=r*l}else if(t.order==="YZX"){let d=r*l,p=r*o,f=c*l,m=c*o;e[0]=l*h,e[4]=m-d*u,e[8]=f*u+p,e[1]=u,e[5]=r*h,e[9]=-c*h,e[2]=-o*h,e[6]=p*u+f,e[10]=d-m*u}else if(t.order==="XZY"){let d=r*l,p=r*o,f=c*l,m=c*o;e[0]=l*h,e[4]=-u,e[8]=o*h,e[1]=d*u+m,e[5]=r*h,e[9]=p*u-f,e[2]=f*u-p,e[6]=c*h,e[10]=m*u+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(ca,t,ha)}lookAt(t,e,n){let i=this.elements;return Rt.subVectors(t,e),Rt.lengthSq()===0&&(Rt.z=1),Rt.normalize(),se.crossVectors(n,Rt),se.lengthSq()===0&&(Math.abs(n.z)===1?Rt.x+=1e-4:Rt.z+=1e-4,Rt.normalize(),se.crossVectors(n,Rt)),se.normalize(),vn.crossVectors(Rt,se),i[0]=se.x,i[4]=vn.x,i[8]=Rt.x,i[1]=se.y,i[5]=vn.y,i[9]=Rt.y,i[2]=se.z,i[6]=vn.z,i[10]=Rt.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,r=n[0],c=n[4],l=n[8],o=n[12],h=n[1],u=n[5],d=n[9],p=n[13],f=n[2],m=n[6],_=n[10],v=n[14],y=n[3],x=n[7],g=n[11],M=n[15],S=i[0],b=i[4],E=i[8],T=i[12],P=i[1],w=i[5],A=i[9],L=i[13],O=i[2],D=i[6],G=i[10],Z=i[14],W=i[3],z=i[7],C=i[11],N=i[15];return s[0]=r*S+c*P+l*O+o*W,s[4]=r*b+c*w+l*D+o*z,s[8]=r*E+c*A+l*G+o*C,s[12]=r*T+c*L+l*Z+o*N,s[1]=h*S+u*P+d*O+p*W,s[5]=h*b+u*w+d*D+p*z,s[9]=h*E+u*A+d*G+p*C,s[13]=h*T+u*L+d*Z+p*N,s[2]=f*S+m*P+_*O+v*W,s[6]=f*b+m*w+_*D+v*z,s[10]=f*E+m*A+_*G+v*C,s[14]=f*T+m*L+_*Z+v*N,s[3]=y*S+x*P+g*O+M*W,s[7]=y*b+x*w+g*D+M*z,s[11]=y*E+x*A+g*G+M*C,s[15]=y*T+x*L+g*Z+M*N,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],s=t[12],r=t[1],c=t[5],l=t[9],o=t[13],h=t[2],u=t[6],d=t[10],p=t[14],f=t[3],m=t[7],_=t[11],v=t[15],y=l*p-o*d,x=c*p-o*u,g=c*d-l*u,M=r*p-o*h,S=r*d-l*h,b=r*u-c*h;return e*(m*y-_*x+v*g)-n*(f*y-_*M+v*S)+i*(f*x-m*M+v*b)-s*(f*g-m*S+_*b)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],s=t[1],r=t[5],c=t[9],l=t[2],o=t[6],h=t[10];return e*(r*h-c*o)-n*(s*h-c*l)+i*(s*o-r*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],r=t[4],c=t[5],l=t[6],o=t[7],h=t[8],u=t[9],d=t[10],p=t[11],f=t[12],m=t[13],_=t[14],v=t[15],y=e*c-n*r,x=e*l-i*r,g=e*o-s*r,M=n*l-i*c,S=n*o-s*c,b=i*o-s*l,E=h*m-u*f,T=h*_-d*f,P=h*v-p*f,w=u*_-d*m,A=u*v-p*m,L=d*v-p*_,O=y*L-x*A+g*w+M*P-S*T+b*E;if(O===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let D=1/O;return t[0]=(c*L-l*A+o*w)*D,t[1]=(i*A-n*L-s*w)*D,t[2]=(m*b-_*S+v*M)*D,t[3]=(d*S-u*b-p*M)*D,t[4]=(l*P-r*L-o*T)*D,t[5]=(e*L-i*P+s*T)*D,t[6]=(_*g-f*b-v*x)*D,t[7]=(h*b-d*g+p*x)*D,t[8]=(r*A-c*P+o*E)*D,t[9]=(n*P-e*A-s*E)*D,t[10]=(f*S-m*g+v*y)*D,t[11]=(u*g-h*S-p*y)*D,t[12]=(c*T-r*w-l*E)*D,t[13]=(e*w-n*T+i*E)*D,t[14]=(m*x-f*M-_*y)*D,t[15]=(h*M-u*x+d*y)*D,this}scale(t){let e=this.elements,n=t.x,i=t.y,s=t.z;return e[0]*=n,e[4]*=i,e[8]*=s,e[1]*=n,e[5]*=i,e[9]*=s,e[2]*=n,e[6]*=i,e[10]*=s,e[3]*=n,e[7]*=i,e[11]*=s,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),s=1-n,r=t.x,c=t.y,l=t.z,o=s*r,h=s*c;return this.set(o*r+n,o*c-i*l,o*l+i*c,0,o*c+i*l,h*c+n,h*l-i*r,0,o*l-i*c,h*l+i*r,s*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,s,r){return this.set(1,n,s,0,t,1,r,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,s=e._x,r=e._y,c=e._z,l=e._w,o=s+s,h=r+r,u=c+c,d=s*o,p=s*h,f=s*u,m=r*h,_=r*u,v=c*u,y=l*o,x=l*h,g=l*u,M=n.x,S=n.y,b=n.z;return i[0]=(1-(m+v))*M,i[1]=(p+g)*M,i[2]=(f-x)*M,i[3]=0,i[4]=(p-g)*S,i[5]=(1-(d+v))*S,i[6]=(_+y)*S,i[7]=0,i[8]=(f+x)*b,i[9]=(_-y)*b,i[10]=(1-(d+m))*b,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let s=this.determinantAffine();if(s===0)return n.set(1,1,1),e.identity(),this;let r=Pe.set(i[0],i[1],i[2]).length(),c=Pe.set(i[4],i[5],i[6]).length(),l=Pe.set(i[8],i[9],i[10]).length();s<0&&(r=-r),kt.copy(this);let o=1/r,h=1/c,u=1/l;return kt.elements[0]*=o,kt.elements[1]*=o,kt.elements[2]*=o,kt.elements[4]*=h,kt.elements[5]*=h,kt.elements[6]*=h,kt.elements[8]*=u,kt.elements[9]*=u,kt.elements[10]*=u,e.setFromRotationMatrix(kt),n.x=r,n.y=c,n.z=l,this}makePerspective(t,e,n,i,s,r,c=tn,l=!1){let o=this.elements,h=2*s/(e-t),u=2*s/(n-i),d=(e+t)/(e-t),p=(n+i)/(n-i),f,m;if(l)f=s/(r-s),m=r*s/(r-s);else if(c===tn)f=-(r+s)/(r-s),m=-2*r*s/(r-s);else if(c===Wi)f=-r/(r-s),m=-r*s/(r-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+c);return o[0]=h,o[4]=0,o[8]=d,o[12]=0,o[1]=0,o[5]=u,o[9]=p,o[13]=0,o[2]=0,o[6]=0,o[10]=f,o[14]=m,o[3]=0,o[7]=0,o[11]=-1,o[15]=0,this}makeOrthographic(t,e,n,i,s,r,c=tn,l=!1){let o=this.elements,h=2/(e-t),u=2/(n-i),d=-(e+t)/(e-t),p=-(n+i)/(n-i),f,m;if(l)f=1/(r-s),m=r/(r-s);else if(c===tn)f=-2/(r-s),m=-(r+s)/(r-s);else if(c===Wi)f=-1/(r-s),m=-s/(r-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+c);return o[0]=h,o[4]=0,o[8]=0,o[12]=d,o[1]=0,o[5]=u,o[9]=0,o[13]=p,o[2]=0,o[6]=0,o[10]=f,o[14]=m,o[3]=0,o[7]=0,o[11]=0,o[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Pe=new R,kt=new _t,ca=new R(0,0,0),ha=new R(1,1,1),se=new R,vn=new R,Rt=new R,Hs=new _t,Gs=new Ut,ce=class a{constructor(t=0,e=0,n=0,i=a.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,s=i[0],r=i[4],c=i[8],l=i[1],o=i[5],h=i[9],u=i[2],d=i[6],p=i[10];switch(e){case"XYZ":this._y=Math.asin(Y(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-r,s)):(this._x=Math.atan2(d,o),this._z=0);break;case"YXZ":this._x=Math.asin(-Y(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(c,p),this._z=Math.atan2(l,o)):(this._y=Math.atan2(-u,s),this._z=0);break;case"ZXY":this._x=Math.asin(Y(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-r,o)):(this._y=0,this._z=Math.atan2(l,s));break;case"ZYX":this._y=Math.asin(-Y(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,p),this._z=Math.atan2(l,s)):(this._x=0,this._z=Math.atan2(-r,o));break;case"YZX":this._z=Math.asin(Y(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,o),this._y=Math.atan2(-u,s)):(this._x=0,this._y=Math.atan2(c,p));break;case"XZY":this._z=Math.asin(-Y(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(d,o),this._y=Math.atan2(c,s)):(this._x=Math.atan2(-h,p),this._y=0);break;default:ft("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Hs.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Hs,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Gs.setFromEuler(this),this.setFromQuaternion(Gs,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ce.DEFAULT_ORDER="XYZ";On=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},ua=0,Vs=new R,Ie=new Ut,Xt=new _t,yn=new R,Je=new R,da=new R,fa=new Ut,Ws=new R(1,0,0),Xs=new R(0,1,0),qs=new R(0,0,1),Ys={type:"added"},pa={type:"removed"},Le={type:"childadded",child:null},vi={type:"childremoved",child:null},yi=!0,Mi=!0,sn=class a extends le{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ua++}),this.uuid=un(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=a.DEFAULT_UP.clone();let t=new R,e=new ce,n=new Ut,i=new R(1,1,1);function s(){n.setFromEuler(e,!1)}function r(){e.setFromQuaternion(n,void 0,!1)}e._onChange(s),n._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new _t},normalMatrix:{value:new q}}),this.matrix=new _t,this.matrixWorld=new _t,this.matrixAutoUpdate=yi,this.matrixWorldAutoUpdate=Mi,this.matrixWorldNeedsUpdate=!1,this.layers=new On,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Ie.setFromAxisAngle(t,e),this.quaternion.multiply(Ie),this}rotateOnWorldAxis(t,e){return Ie.setFromAxisAngle(t,e),this.quaternion.premultiply(Ie),this}rotateX(t){return this.rotateOnAxis(Ws,t)}rotateY(t){return this.rotateOnAxis(Xs,t)}rotateZ(t){return this.rotateOnAxis(qs,t)}translateOnAxis(t,e){return Vs.copy(t).applyQuaternion(this.quaternion),this.position.add(Vs.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Ws,t)}translateY(t){return this.translateOnAxis(Xs,t)}translateZ(t){return this.translateOnAxis(qs,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Xt.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?yn.copy(t):yn.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),Je.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Xt.lookAt(Je,yn,this.up):Xt.lookAt(yn,Je,this.up),this.quaternion.setFromRotationMatrix(Xt),i&&(Xt.extractRotation(i.matrixWorld),Ie.setFromRotationMatrix(Xt),this.quaternion.premultiply(Ie.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(st("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Ys),Le.child=t,this.dispatchEvent(Le),Le.child=null):st("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(pa),vi.child=t,this.dispatchEvent(vi),vi.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Xt.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Xt.multiply(t.parent.matrixWorld)),t.applyMatrix4(Xt),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Ys),Le.child=t,this.dispatchEvent(Le),Le.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let r=this.children[n].getObjectByProperty(t,e);if(r!==void 0)return r}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let s=0,r=i.length;s<r;s++)i[s].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Je,t,da),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Je,fa,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,s=this.matrix.elements;s[12]+=e-s[0]*e-s[4]*n-s[8]*i,s[13]+=n-s[1]*e-s[5]*n-s[9]*i,s[14]+=i-s[2]*e-s[6]*n-s[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let s=this.children;for(let r=0,c=s.length;r<c;r++)s[r].updateWorldMatrix(!1,!0,n)}return n}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,i.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(i.count=this.count),this.isInstancedMesh&&(i.type="InstancedMesh",i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(i.morphTexture=this.morphTexture.toJSON(t))),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(c=>({...c,boundingBox:c.boundingBox?c.boundingBox.toJSON():void 0,boundingSphere:c.boundingSphere?c.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(c=>({...c})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function s(c,l){return c[l.uuid]===void 0&&(c[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=s(t.geometries,this.geometry);let c=this.geometry.parameters;if(c!==void 0&&c.shapes!==void 0){let l=c.shapes;if(Array.isArray(l))for(let o=0,h=l.length;o<h;o++){let u=l[o];s(t.shapes,u)}else s(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let c=[];for(let l=0,o=this.material.length;l<o;l++)c.push(s(t.materials,this.material[l]));i.material=c}else i.material=s(t.materials,this.material);if(this.children.length>0){i.children=[];for(let c=0;c<this.children.length;c++)i.children.push(this.children[c].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let c=0;c<this.animations.length;c++){let l=this.animations[c];i.animations.push(s(t.animations,l))}}if(e){let c=r(t.geometries),l=r(t.materials),o=r(t.textures),h=r(t.images),u=r(t.shapes),d=r(t.skeletons),p=r(t.animations),f=r(t.nodes);c.length>0&&(n.geometries=c),l.length>0&&(n.materials=l),o.length>0&&(n.textures=o),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),p.length>0&&(n.animations=p),f.length>0&&(n.nodes=f)}return n.object=i,n;function r(c){let l=[];for(let o in c){let h=c[o];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return oe('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),yi}static set DEFAULT_MATRIX_AUTO_UPDATE(t){oe('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),yi=t}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return oe('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Mi}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(t){oe('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Mi=t}};sn.DEFAULT_UP=new R(0,1,0);ur={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},zt={h:0,s:0,l:0},Me={h:0,s:0,l:0};at=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Nt){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Dt.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=Dt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Dt.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=Dt.workingColorSpace){if(t=ia(t,1),e=Y(e,0,1),n=Y(n,0,1),e===0)this.r=this.g=this.b=n;else{let s=n<=.5?n*(1+e):n+e-n*e,r=2*n-s;this.r=Si(r,s,t+1/3),this.g=Si(r,s,t),this.b=Si(r,s,t-1/3)}return Dt.colorSpaceToWorking(this,i),this}setStyle(t,e=Nt){function n(s){s!==void 0&&parseFloat(s)<1&&ft("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let s,r=i[1],c=i[2];switch(r){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(c))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,e);if(s=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(c))return n(s[4]),this.setRGB(Math.min(100,parseFloat(s[1]))/100,Math.min(100,parseFloat(s[2]))/100,Math.min(100,parseFloat(s[3]))/100,e);break;case"hsl":case"hsla":if(s=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(c))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,e);break;default:ft("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let s=i[1],r=s.length;if(r===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,e);if(r===6)return this.setHex(parseInt(s,16),e);ft("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Nt){let n=ur[t.toLowerCase()];return n!==void 0?this.setHex(n,e):ft("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Zt(t.r),this.g=Zt(t.g),this.b=Zt(t.b),this}copyLinearToSRGB(t){return this.r=Be(t.r),this.g=Be(t.g),this.b=Be(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Nt){return Dt.workingToColorSpace(Mt.copy(this),t),Math.round(Y(Mt.r*255,0,255))*65536+Math.round(Y(Mt.g*255,0,255))*256+Math.round(Y(Mt.b*255,0,255))}getHexString(t=Nt){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Dt.workingColorSpace){Dt.workingToColorSpace(Mt.copy(this),e);let n=Mt.r,i=Mt.g,s=Mt.b,r=Math.max(n,i,s),c=Math.min(n,i,s),l,o,h=(c+r)/2;if(c===r)l=0,o=0;else{let u=r-c;switch(o=h<=.5?u/(r+c):u/(2-r-c),r){case n:l=(i-s)/u+(i<s?6:0);break;case i:l=(s-n)/u+2;break;case s:l=(n-i)/u+4;break}l/=6}return t.h=l,t.s=o,t.l=h,t}getRGB(t,e=Dt.workingColorSpace){return Dt.workingToColorSpace(Mt.copy(this),e),t.r=Mt.r,t.g=Mt.g,t.b=Mt.b,t}getStyle(t=Nt){Dt.workingToColorSpace(Mt.copy(this),t);let e=Mt.r,n=Mt.g,i=Mt.b;return t!==Nt?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(zt),this.setHSL(zt.h+t,zt.s+e,zt.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(zt),t.getHSL(Me),zt.s===0&&(zt.h=Me.h),Me.s===0&&(Me.h=zt.h);let n=pi(zt.h,Me.h,e),i=pi(zt.s,Me.s,e),s=pi(zt.l,Me.l,e);return this.setHSL(n,i,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,s=t.elements;return this.r=s[0]*e+s[3]*n+s[6]*i,this.g=s[1]*e+s[4]*n+s[7]*i,this.b=s[2]*e+s[5]*n+s[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Mt=new at;at.NAMES=ur;Jt=class{constructor(t=new R(1/0,1/0,1/0),e=new R(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Ht.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Ht.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Ht.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let s=n.getAttribute("position");if(e===!0&&s!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let r=0,c=s.count;r<c;r++)t.isMesh===!0?t.getVertexPosition(r,Ht):Ht.fromBufferAttribute(s,r),Ht.applyMatrix4(t.matrixWorld),this.expandByPoint(Ht);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Mn.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Mn.copy(n.boundingBox)),Mn.applyMatrix4(t.matrixWorld),this.union(Mn)}let i=t.children;for(let s=0,r=i.length;s<r;s++)this.expandByObject(i[s],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return t.isEmpty()?!1:(this.clampPoint(t.center,Ht),Ht.distanceToSquared(t.center)<=t.radius*t.radius)}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty()||(this.getCenter(Ke),Sn.subVectors(this.max,Ke),De.subVectors(t.a,Ke),Ne.subVectors(t.b,Ke),Ue.subVectors(t.c,Ke),!bi(ma,De,Ne,Ue,Sn)))return!1;re.subVectors(Ne,De),ae.subVectors(Ue,Ne),Se.subVectors(De,Ue);let e=[0,-re.z,re.y,0,-ae.z,ae.y,0,-Se.z,Se.y,re.z,0,-re.x,ae.z,0,-ae.x,Se.z,0,-Se.x,-re.y,re.x,0,-ae.y,ae.x,0,-Se.y,Se.x,0];return bi(e,De,Ne,Ue,Sn)?(bn.crossVectors(re,ae),e=[bn.x,bn.y,bn.z],bi(e,De,Ne,Ue,Sn)):!1}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Ht).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Ht).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(qt[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),qt[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),qt[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),qt[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),qt[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),qt[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),qt[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),qt[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(qt),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},qt=[new R,new R,new R,new R,new R,new R,new R,new R],Ht=new R,Mn=new Jt,De=new R,Ne=new R,Ue=new R,re=new R,ae=new R,Se=new R,Ke=new R,Sn=new R,bn=new R,be=new R,ma=[1,0,0,0,1,0,0,0,1];pt=new R,wn=new ht,ga=0,St=class extends le{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:ga++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=cr,this.updateRanges=[],this.gpuType=or,this.version=0,this._normalizationScale=t!==void 0?os(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,s=this.itemSize;i<s;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)wn.fromBufferAttribute(this,e),wn.applyMatrix3(t),this.setXY(e,wn.x,wn.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)pt.fromBufferAttribute(this,e),pt.applyMatrix3(t),this.setXYZ(e,pt.x,pt.y,pt.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)pt.fromBufferAttribute(this,e),pt.applyMatrix4(t),this.setXYZ(e,pt.x,pt.y,pt.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)pt.fromBufferAttribute(this,e),pt.applyNormalMatrix(t),this.setXYZ(e,pt.x,pt.y,pt.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)pt.fromBufferAttribute(this,e),pt.transformDirection(t),this.setXYZ(e,pt.x,pt.y,pt.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):sa(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):ra(t,this.array)}},Kt=class extends St{constructor(t,e,n){super(new Uint16Array(t),e,n)}},Bn=class extends St{constructor(t,e,n){super(new Uint32Array(t),e,n)}},rt=class extends St{constructor(t,e,n){super(new Float32Array(t),e,n)}},xa=new Jt,$e=new R,wi=new R,rn=class{constructor(t=new R,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):xa.setFromPoints(t).getCenter(n);let i=0;for(let s=0,r=t.length;s<r;s++)i=Math.max(i,n.distanceToSquared(t[s]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return this.radius>=0&&t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){if(this.isEmpty()||t.isEmpty())return!1;let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;$e.subVectors(t,this.center);let e=$e.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector($e,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(wi.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint($e.copy(t.center).add(wi)),this.expandByPoint($e.copy(t.center).sub(wi))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},_a=0,Lt=new _t,Ei=new sn,Fe=new R,Ct=new Jt,je=new Jt,Wt=new R,En=new R,Tn=new R,wt=class a extends le{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:_a++}),this.uuid=un(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(jr(t)?Bn:Kt)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let s=new q().getNormalMatrix(t);n.applyNormalMatrix(s),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Lt.makeRotationFromQuaternion(t),this.applyMatrix4(Lt),this}rotateX(t){return Lt.makeRotationX(t),this.applyMatrix4(Lt),this}rotateY(t){return Lt.makeRotationY(t),this.applyMatrix4(Lt),this}rotateZ(t){return Lt.makeRotationZ(t),this.applyMatrix4(Lt),this}translate(t,e,n){return Lt.makeTranslation(t,e,n),this.applyMatrix4(Lt),this}scale(t,e,n){return Lt.makeScale(t,e,n),this.applyMatrix4(Lt),this}lookAt(t){return Ei.lookAt(t),Ei.updateMatrix(),this.applyMatrix4(Ei.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Fe).negate(),this.translate(Fe.x,Fe.y,Fe.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,s=t.length;i<s;i++){let r=t[i];n.push(r.x,r.y,r.z||0)}this.setAttribute("position",new rt(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let s=t[i];e.setXYZ(i,s.x,s.y,s.z||0)}t.length>e.count&&ft("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Jt);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){st("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new R(-1/0,-1/0,-1/0),new R(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let s=e[n];Ct.setFromBufferAttribute(s),this.morphTargetsRelative?(En.addVectors(this.boundingBox.min,Ct.min),Tn.addVectors(this.boundingBox.max,Ct.max),this.boundingBox.expandByPoint(En),this.boundingBox.expandByPoint(Tn)):(this.boundingBox.expandByPoint(Ct.min),this.boundingBox.expandByPoint(Ct.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&st('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new rn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){st("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new R,1/0);return}if(t){let n=this.boundingSphere.center;if(Ct.setFromBufferAttribute(t),e)for(let s=0,r=e.length;s<r;s++){let c=e[s];je.setFromBufferAttribute(c),this.morphTargetsRelative?(En.addVectors(Ct.min,je.min),Tn.addVectors(Ct.max,je.max),Ct.expandByPoint(En),Ct.expandByPoint(Tn)):(Ct.expandByPoint(je.min),Ct.expandByPoint(je.max))}Ct.getCenter(n);let i=0;for(let s=0,r=t.count;s<r;s++)Wt.fromBufferAttribute(t,s),i=Math.max(i,n.distanceToSquared(Wt));if(e)for(let s=0,r=e.length;s<r;s++){let c=e[s],l=this.morphTargetsRelative;for(let o=0,h=c.count;o<h;o++)Wt.fromBufferAttribute(c,o),l&&(Fe.fromBufferAttribute(t,o),Wt.add(Fe)),i=Math.max(i,n.distanceToSquared(Wt))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&st('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){st("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,s=e.uv,r=this.getAttribute("tangent");(r===void 0||r.count!==n.count)&&(r=new St(new Float32Array(4*n.count),4),this.setAttribute("tangent",r));let c=[],l=[],o=new Uint8Array(n.count);for(let T=0;T<n.count;T++)c[T]=new R,l[T]=new R;let h=new R,u=new R,d=new R,p=new ht,f=new ht,m=new ht,_=new R,v=new R;function y(T,P,w){o[T]=o[P]=o[w]=1,h.fromBufferAttribute(n,T),u.fromBufferAttribute(n,P),d.fromBufferAttribute(n,w),p.fromBufferAttribute(s,T),f.fromBufferAttribute(s,P),m.fromBufferAttribute(s,w),u.sub(h),d.sub(h),f.sub(p),m.sub(p);let A=1/(f.x*m.y-m.x*f.y);isFinite(A)&&(_.copy(u).multiplyScalar(m.y).addScaledVector(d,-f.y).multiplyScalar(A),v.copy(d).multiplyScalar(f.x).addScaledVector(u,-m.x).multiplyScalar(A),c[T].add(_),c[P].add(_),c[w].add(_),l[T].add(v),l[P].add(v),l[w].add(v))}let x=this.groups;x.length===0&&(x=[{start:0,count:t.count}]);for(let T=0,P=x.length;T<P;++T){let w=x[T],A=w.start,L=w.count;for(let O=A,D=Math.min(t.count,A+L);O<D;O+=3)y(t.getX(O+0),t.getX(O+1),t.getX(O+2))}let g=new R,M=new R,S=new R,b=new R;function E(T){S.fromBufferAttribute(i,T),b.copy(S);let P=c[T];g.copy(P),g.sub(S.multiplyScalar(S.dot(P))).normalize(),g.lengthSq()===0&&(Math.abs(b.x)<.9?g.set(1,0,0):g.set(0,1,0),g.crossVectors(b,g).normalize()),M.crossVectors(b,P);let A=M.dot(l[T])<0?-1:1;r.setXYZW(T,g.x,g.y,g.z,A)}for(let T=0,P=n.count;T<P;++T)o[T]&&E(T);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new St(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let d=0,p=n.count;d<p;d++)n.setXYZ(d,0,0,0);let i=new R,s=new R,r=new R,c=new R,l=new R,o=new R,h=new R,u=new R;if(t)for(let d=0,p=t.count;d<p;d+=3){let f=t.getX(d+0),m=t.getX(d+1),_=t.getX(d+2);i.fromBufferAttribute(e,f),s.fromBufferAttribute(e,m),r.fromBufferAttribute(e,_),h.subVectors(r,s),u.subVectors(i,s),h.cross(u),c.fromBufferAttribute(n,f),l.fromBufferAttribute(n,m),o.fromBufferAttribute(n,_),c.add(h),l.add(h),o.add(h),n.setXYZ(f,c.x,c.y,c.z),n.setXYZ(m,l.x,l.y,l.z),n.setXYZ(_,o.x,o.y,o.z)}else for(let d=0,p=e.count;d<p;d+=3)i.fromBufferAttribute(e,d+0),s.fromBufferAttribute(e,d+1),r.fromBufferAttribute(e,d+2),h.subVectors(r,s),u.subVectors(i,s),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Wt.fromBufferAttribute(t,e),Wt.normalize(),t.setXYZ(e,Wt.x,Wt.y,Wt.z)}toNonIndexed(){function t(c,l){let o=c.array,h=c.itemSize,u=c.normalized,d=new o.constructor(l.length*h),p=0,f=0;for(let m=0,_=l.length;m<_;m++){c.isInterleavedBufferAttribute?p=l[m]*c.data.stride+c.offset:p=l[m]*h;for(let v=0;v<h;v++)d[f++]=o[p++]}return new St(d,h,u)}if(this.index===null)return ft("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new a,n=this.index.array,i=this.attributes;for(let c in i){let l=i[c],o=t(l,n);e.setAttribute(c,o)}let s=this.morphAttributes;for(let c in s){let l=[],o=s[c];for(let h=0,u=o.length;h<u;h++){let d=o[h],p=t(d,n);l.push(p)}e.morphAttributes[c]=l}e.morphTargetsRelative=this.morphTargetsRelative;let r=this.groups;for(let c=0,l=r.length;c<l;c++){let o=r[c];e.addGroup(o.start,o.count,o.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let o in l)l[o]!==void 0&&(t[o]=l[o]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let o=n[l];t.data.attributes[l]=o.toJSON(t.data)}let i={},s=!1;for(let l in this.morphAttributes){let o=this.morphAttributes[l],h=[];for(let u=0,d=o.length;u<d;u++){let p=o[u];h.push(p.toJSON(t.data))}h.length>0&&(i[l]=h,s=!0)}s&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let r=this.groups;r.length>0&&(t.data.groups=JSON.parse(JSON.stringify(r)));let c=this.boundingSphere;return c!==null&&(t.data.boundingSphere=c.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let o in i){let h=i[o];this.setAttribute(o,h.clone(e))}let s=t.morphAttributes;for(let o in s){let h=[],u=s[o];for(let d=0,p=u.length;d<p;d++)h.push(u[d].clone(e));this.morphAttributes[o]=h}this.morphTargetsRelative=t.morphTargetsRelative;let r=t.groups;for(let o=0,h=r.length;o<h;o++){let u=r[o];this.addGroup(u.start,u.count,u.materialIndex)}let c=t.boundingBox;c!==null&&(this.boundingBox=c.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},Ti=new R,va=new R,ya=new q,kn=class{constructor(t=new R(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let i=Ti.subVectors(n,e).cross(va.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let i=t.delta(Ti),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return n===!0&&(r<0||r>1)?null:e.copy(t.start).addScaledVector(i,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||ya.getNormalMatrix(t),i=this.coplanarPoint(Ti).applyMatrix4(t),s=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(s),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},Ma=0,ze=class extends le{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Ma++}),this.uuid=un(),this.name="",this.type="Material",this.blending=er,this.side=Zi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=nr,this.blendDst=Ki,this.blendEquation=Ji,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new at(0,0,0),this.blendAlpha=0,this.depthFunc=Ln,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=lr,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=In,this.stencilZFail=In,this.stencilZPass=In,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){ft(`Material: parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){ft(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector2&&n&&n.isVector2||i&&i.isEuler&&n&&n.isEuler||i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(s=>s.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(s){let r=[];for(let c in s){let l=s[c];delete l.metadata,r.push(l)}return r}if(e){let s=i(t.textures),r=i(t.images);s.length>0&&(n.textures=s),r.length>0&&(n.images=r)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new at().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance===null?1/0:t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new kn().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new ht().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new ht().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let i=e.length;n=new Array(i);for(let s=0;s!==i;++s)n[s]=e[s].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},an=class a extends wt{constructor(t=1,e=1,n=1,i=1,s=1,r=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:s,depthSegments:r};let c=this;i=Math.floor(i),s=Math.floor(s),r=Math.floor(r);let l=[],o=[],h=[],u=[],d=0,p=0;f("z","y","x",-1,-1,n,e,t,r,s,0),f("z","y","x",1,-1,n,e,-t,r,s,1),f("x","z","y",1,1,t,n,e,i,r,2),f("x","z","y",1,-1,t,n,-e,i,r,3),f("x","y","z",1,-1,t,e,n,i,s,4),f("x","y","z",-1,-1,t,e,-n,i,s,5),this.setIndex(l),this.setAttribute("position",new rt(o,3)),this.setAttribute("normal",new rt(h,3)),this.setAttribute("uv",new rt(u,2));function f(m,_,v,y,x,g,M,S,b,E,T){let P=g/b,w=M/E,A=g/2,L=M/2,O=S/2,D=b+1,G=E+1,Z=0,W=0,z=new R;for(let C=0;C<G;C++){let N=C*w-L;for(let B=0;B<D;B++){let k=B*P-A;z[m]=k*y,z[_]=N*x,z[v]=O,o.push(z.x,z.y,z.z),z[m]=0,z[_]=0,z[v]=S>0?1:-1,h.push(z.x,z.y,z.z),u.push(B/b),u.push(1-C/E),Z+=1}}for(let C=0;C<E;C++)for(let N=0;N<b;N++){let B=d+N+D*C,k=d+N+D*(C+1),X=d+(N+1)+D*(C+1),H=d+(N+1)+D*C;l.push(B,k,H),l.push(k,X,H),W+=6}c.addGroup(p,W,T),p+=W,d+=Z}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new a(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},zn=class a extends wt{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};let s=[],r=[];c(i),o(n),h(),this.setAttribute("position",new rt(s,3)),this.setAttribute("normal",new rt(s.slice(),3)),this.setAttribute("uv",new rt(r,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function c(y){let x=new R,g=new R,M=new R;for(let S=0;S<e.length;S+=3)p(e[S+0],x),p(e[S+1],g),p(e[S+2],M),l(x,g,M,y)}function l(y,x,g,M){let S=M+1,b=[];for(let E=0;E<=S;E++){b[E]=[];let T=y.clone().lerp(g,E/S),P=x.clone().lerp(g,E/S),w=S-E;for(let A=0;A<=w;A++)A===0&&E===S?b[E][A]=T:b[E][A]=T.clone().lerp(P,A/w)}for(let E=0;E<S;E++)for(let T=0;T<2*(S-E)-1;T++){let P=Math.floor(T/2);T%2===0?(d(b[E][P+1]),d(b[E+1][P]),d(b[E][P])):(d(b[E][P+1]),d(b[E+1][P+1]),d(b[E+1][P]))}}function o(y){let x=new R;for(let g=0;g<s.length;g+=3)x.x=s[g+0],x.y=s[g+1],x.z=s[g+2],x.normalize().multiplyScalar(y),s[g+0]=x.x,s[g+1]=x.y,s[g+2]=x.z}function h(){let y=new R;for(let x=0;x<s.length;x+=3){y.x=s[x+0],y.y=s[x+1],y.z=s[x+2];let g=_(y)/2/Math.PI+.5,M=v(y)/Math.PI+.5;r.push(g,1-M)}f(),u()}function u(){for(let y=0;y<r.length;y+=6){let x=r[y+0],g=r[y+2],M=r[y+4],S=Math.max(x,g,M),b=Math.min(x,g,M);S>.9&&b<.1&&(x<.2&&(r[y+0]+=1),g<.2&&(r[y+2]+=1),M<.2&&(r[y+4]+=1))}}function d(y){s.push(y.x,y.y,y.z)}function p(y,x){let g=y*3;x.x=t[g+0],x.y=t[g+1],x.z=t[g+2]}function f(){let y=new R,x=new R,g=new R,M=new R,S=new ht,b=new ht,E=new ht;for(let T=0,P=0;T<s.length;T+=9,P+=6){y.set(s[T+0],s[T+1],s[T+2]),x.set(s[T+3],s[T+4],s[T+5]),g.set(s[T+6],s[T+7],s[T+8]),S.set(r[P+0],r[P+1]),b.set(r[P+2],r[P+3]),E.set(r[P+4],r[P+5]),M.copy(y).add(x).add(g).divideScalar(3);let w=_(M);m(S,P+0,y,w),m(b,P+2,x,w),m(E,P+4,g,w)}}function m(y,x,g,M){M<0&&y.x===1&&(r[x]=y.x-1),g.x===0&&g.z===0&&(r[x]=M/2/Math.PI+.5)}function _(y){return Math.atan2(y.z,-y.x)}function v(y){return Math.atan2(-y.y,Math.sqrt(y.x*y.x+y.z*y.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new a(t.vertices,t.indices,t.radius,t.detail)}},Hn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){ft("Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,i=this.getPoint(0),s=0;e.push(0);for(let r=1;r<=t;r++)n=this.getPoint(r/t),s+=n.distanceTo(i),e.push(s),i=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),i=0,s=n.length,r;e?r=e:r=t*n[s-1];let c=0,l=s-1,o;for(;c<=l;)if(i=Math.floor(c+(l-c)/2),o=n[i]-r,o<0)c=i+1;else if(o>0)l=i-1;else{l=i;break}if(i=l,n[i]===r)return i/(s-1);let h=n[i],d=n[i+1]-h,p=(r-h)/d;return(i+p)/(s-1)}getTangent(t,e){let i=t-1e-4,s=t+1e-4;i<0&&(i=0),s>1&&(s=1);let r=this.getPoint(i),c=this.getPoint(s),l=e||(r.isVector2?new ht:new R);return l.copy(c).sub(r).normalize(),l}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new R,i=[],s=[],r=[],c=new R,l=new _t;for(let p=0;p<=t;p++){let f=p/t;i[p]=this.getTangentAt(f,new R)}s[0]=new R,r[0]=new R;let o=Number.MAX_VALUE,h=Math.abs(i[0].x),u=Math.abs(i[0].y),d=Math.abs(i[0].z);h<=o&&(o=h,n.set(1,0,0)),u<=o&&(o=u,n.set(0,1,0)),d<=o&&n.set(0,0,1),c.crossVectors(i[0],n).normalize(),s[0].crossVectors(i[0],c),r[0].crossVectors(i[0],s[0]);for(let p=1;p<=t;p++){if(s[p]=s[p-1].clone(),r[p]=r[p-1].clone(),c.crossVectors(i[p-1],i[p]),c.length()>Number.EPSILON){c.normalize();let f=Math.acos(Y(i[p-1].dot(i[p]),-1,1));s[p].applyMatrix4(l.makeRotationAxis(c,f))}r[p].crossVectors(i[p],s[p])}if(e===!0){let p=Math.acos(Y(s[0].dot(s[t]),-1,1));p/=t,i[0].dot(c.crossVectors(s[0],s[t]))>0&&(p=-p);for(let f=1;f<=t;f++)s[f].applyMatrix4(l.makeRotationAxis(i[f],p*f)),r[f].crossVectors(i[f],s[f])}return{tangents:i,normals:s,binormals:r}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};Zs=new R,Js=new R,Ai=new ls,Ri=new ls,Ci=new ls,on=class extends Hn{constructor(t=[],e=!1,n="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=i}getPoint(t,e=new R){let n=e,i=this.points,s=i.length,r=(s-(this.closed?0:1))*t,c=Math.floor(r),l=r-c;this.closed?c+=c>0?0:(Math.floor(Math.abs(c)/s)+1)*s:l===0&&c===s-1&&(c=s-2,l=1);let o,h;this.closed||c>0?o=i[(c-1)%s]:(Js.subVectors(i[0],i[1]).add(i[0]),o=Js);let u=i[c%s],d=i[(c+1)%s];if(this.closed||c+2<s?h=i[(c+2)%s]:(Zs.subVectors(i[s-1],i[s-2]).add(i[s-1]),h=Zs),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,f=Math.pow(o.distanceToSquared(u),p),m=Math.pow(u.distanceToSquared(d),p),_=Math.pow(d.distanceToSquared(h),p);m<1e-4&&(m=1),f<1e-4&&(f=m),_<1e-4&&(_=m),Ai.initNonuniformCatmullRom(o.x,u.x,d.x,h.x,f,m,_),Ri.initNonuniformCatmullRom(o.y,u.y,d.y,h.y,f,m,_),Ci.initNonuniformCatmullRom(o.z,u.z,d.z,h.z,f,m,_)}else this.curveType==="catmullrom"&&(Ai.initCatmullRom(o.x,u.x,d.x,h.x,this.tension),Ri.initCatmullRom(o.y,u.y,d.y,h.y,this.tension),Ci.initCatmullRom(o.z,u.z,d.z,h.z,this.tension));return n.set(Ai.calc(l),Ri.calc(l),Ci.calc(l)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(i.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let i=this.points[e];t.points.push(i.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(new R().fromArray(i))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}},Ee=class a extends zn{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,s,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new a(t.radius,t.detail)}};he=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],s=e[n-1];n:{t:{let r;e:{i:if(!(t<i)){for(let c=n+2;;){if(i===void 0){if(t<s)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===c)break;if(s=i,i=e[++n],t<i)break t}r=e.length;break e}if(!(t>=s)){let c=e[1];t<c&&(n=2,s=c);for(let l=n-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=s,s=e[--n-1],t>=s)break t}r=n,n=0;break e}break n}for(;n<r;){let c=n+r>>>1;t<e[c]?r=c:n=c+1}if(i=e[n],s=e[n-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,s,i)}return this.interpolate_(n,s,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,s=t*i;for(let r=0;r!==i;++r)e[r]=n[s+r];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Gn=class extends he{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ki,endingEnd:ki}}intervalChanged_(t,e,n){let i=this.parameterPositions,s=t-2,r=t+1,c=i[s],l=i[r];if(c===void 0)switch(this.getSettings_().endingStart){case zi:s=t,c=2*e-n;break;case Hi:s=i.length-2,c=e+i[s]-i[s+1];break;default:s=t,c=n}if(l===void 0)switch(this.getSettings_().endingEnd){case zi:r=t,l=2*n-e;break;case Hi:r=1,l=n+i[1]-i[0];break;default:r=t-1,l=e}let o=(n-e)*.5,h=this.valueSize;this._weightPrev=o/(e-c),this._weightNext=o/(l-n),this._offsetPrev=s*h,this._offsetNext=r*h}interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=t*c,o=l-c,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,p=this._weightNext,f=(n-e)/(i-e),m=f*f,_=m*f,v=-d*_+2*d*m-d*f,y=(1+d)*_+(-1.5-2*d)*m+(-.5+d)*f+1,x=(-1-p)*_+(1.5+p)*m+.5*f,g=p*_-p*m;for(let M=0;M!==c;++M)s[M]=v*r[h+M]+y*r[o+M]+x*r[l+M]+g*r[u+M];return s}},Vn=class extends he{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=t*c,o=l-c,h=(n-e)/(i-e),u=1-h;for(let d=0;d!==c;++d)s[d]=r[o+d]*u+r[l+d]*h;return s}},Wn=class extends he{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},Xn=class extends he{interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=t*c,o=l-c,h=this.inTangents,u=this.outTangents;if(!h||!u){let f=(n-e)/(i-e),m=1-f;for(let _=0;_!==c;++_)s[_]=r[o+_]*m+r[l+_]*f;return s}let d=c*2,p=t-1;for(let f=0;f!==c;++f){let m=r[o+f],_=r[l+f],v=p*d+f*2,y=u[v],x=u[v+1],g=t*d+f*2,M=h[g],S=h[g+1],b=ba(n,e,y,M,i);s[f]=fr(b,m,x,S,_)}return s}};Pt=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Oe(e,this.TimeBufferType),this.values=Oe(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Oe(t.times,Array),values:Oe(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),An(t.settings)&&(n.settings={inTangents:Oe(t.settings.inTangents,Array),outTangents:Oe(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Wn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Vn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Gn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Xn(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case nn:e=this.InterpolantFactoryMethodDiscrete;break;case Dn:e=this.InterpolantFactoryMethodLinear;break;case Cn:e=this.InterpolantFactoryMethodSmooth;break;case Bi:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return ft("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return nn;case this.InterpolantFactoryMethodLinear:return Dn;case this.InterpolantFactoryMethodSmooth:return Cn;case this.InterpolantFactoryMethodBezier:return Bi}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;An(this.settings)&&($s(this.settings.inTangents,t),$s(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;An(this.settings)&&(js(this.settings.inTangents,t),js(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,s=0,r=i-1;for(;s!==i&&n[s]<t;)++s;for(;r!==-1&&n[r]>e;)--r;if(++r,s!==0||r!==i){s>=r&&(r=Math.max(r,1),s=r-1);let c=this.getValueSize();this.times=n.slice(s,r),this.values=this.values.slice(s*c,r*c)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(st("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,s=n.length;s===0&&(st("KeyframeTrack: Track is empty.",this),t=!1);let r=null;for(let c=0;c!==s;c++){let l=n[c];if(typeof l=="number"&&isNaN(l)){st("KeyframeTrack: Time is not a valid number.",this,c,l),t=!1;break}if(r!==null&&r>l){st("KeyframeTrack: Out of order keys.",this,c,l,r),t=!1;break}r=l}if(i!==void 0&&ta(i))for(let c=0,l=i.length;c!==l;++c){let o=i[c];if(isNaN(o)){st("KeyframeTrack: Value is not a valid number.",this,c,o),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===Cn,s=t.length-1,r=1;for(let c=1;c<s;++c){let l=!1,o=t[c],h=t[c+1];if(o!==h&&(c!==1||o!==t[0]))if(i)l=!0;else{let u=c*n,d=u-n,p=u+n;for(let f=0;f!==n;++f){let m=e[u+f];if(m!==e[d+f]||m!==e[p+f]){l=!0;break}}}if(l){if(c!==r){t[r]=t[c];let u=c*n,d=r*n;for(let p=0;p!==n;++p)e[d+p]=e[u+p]}++r}}if(s>0){t[r]=t[s];for(let c=s*n,l=r*n,o=0;o!==n;++o)e[l+o]=e[c+o];++r}return r!==t.length?(this.times=t.slice(0,r),this.values=e.slice(0,r*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,An(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};Pt.prototype.ValueTypeName="";Pt.prototype.TimeBufferType=Float32Array;Pt.prototype.ValueBufferType=Float32Array;Pt.prototype.DefaultInterpolation=Dn;ue=class extends Pt{constructor(t,e,n){super(t,e,n)}};ue.prototype.ValueTypeName="bool";ue.prototype.ValueBufferType=Array;ue.prototype.DefaultInterpolation=nn;ue.prototype.InterpolantFactoryMethodLinear=void 0;ue.prototype.InterpolantFactoryMethodSmooth=void 0;qn=class extends Pt{constructor(t,e,n,i){super(t,e,n,i)}};qn.prototype.ValueTypeName="color";Yn=class extends Pt{constructor(t,e,n,i){super(t,e,n,i)}};Yn.prototype.ValueTypeName="number";Zn=class extends he{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=(n-e)/(i-e),o=t*c;for(let h=o+c;o!==h;o+=4)Ut.slerpFlat(s,0,r,o-c,r,o,l);return s}},ln=class extends Pt{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new Zn(this.times,this.values,this.getValueSize(),t)}};ln.prototype.ValueTypeName="quaternion";ln.prototype.InterpolantFactoryMethodSmooth=void 0;de=class extends Pt{constructor(t,e,n){super(t,e,n)}};de.prototype.ValueTypeName="string";de.prototype.ValueBufferType=Array;de.prototype.DefaultInterpolation=nn;de.prototype.InterpolantFactoryMethodLinear=void 0;de.prototype.InterpolantFactoryMethodSmooth=void 0;Jn=class extends Pt{constructor(t,e,n,i){super(t,e,n,i)}};Jn.prototype.ValueTypeName="vector";Kn=class{constructor(t,e,n){let i=this,s=!1,r=0,c=0,l,o=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){c++,s===!1&&i.onStart!==void 0&&i.onStart(h,r,c),s=!0},this.itemEnd=function(h){r++,i.onProgress!==void 0&&i.onProgress(h,r,c),r===c&&(s=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return o.push(h,u),this},this.removeHandler=function(h){let u=o.indexOf(h);return u!==-1&&o.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=o.length;u<d;u+=2){let p=o[u],f=o[u+1];if(p.global&&(p.lastIndex=0),p.test(h))return f}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},pr=new Kn,$n=class{constructor(t){this.manager=t!==void 0?t:pr,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,s){n.load(t,i,e,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};$n.DEFAULT_MATERIAL_NAME="__DEFAULT";Te=class extends wt{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}},cs="\\[\\]\\.:\\/",wa=new RegExp("["+cs+"]","g"),hs="[^"+cs+"]",Ea="[^"+cs.replace("\\.","")+"]",Ta=/((?:WC+[\/:])*)/.source.replace("WC",hs),Aa=/(WCOD+)?/.source.replace("WCOD",Ea),Ra=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",hs),Ca=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",hs),Pa=new RegExp("^"+Ta+Aa+Ra+Ca+"$"),Ia=["material","materials","bones","map"],Rn=["__proto__","constructor","prototype"],qi=class{constructor(t,e,n){let i=n||it.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,s=n.length;i!==s;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},it=class a{constructor(t,e,n){this.path=e,this.parsedPath=n||a.parseTrackName(e),this.node=a.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new a.Composite(t,e,n):new a(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(wa,"")}static parseTrackName(t){let e=Pa.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let s=n.nodeName.substring(i+1);Ia.indexOf(s)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=s)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(s){for(let r=0;r<s.length;r++){let c=s[r];if(c.name===e||c.uuid===e)return c;let l=n(c.children);if(l)return l}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,s=e.propertyIndex;if(t||(t=a.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){ft("PropertyBinding: No target node found for track: "+this.path+".");return}if(Rn.includes(n)||Rn.includes(e.objectIndex)||Rn.includes(i)||Rn.includes(s)){st("PropertyBinding: Can not bind to unsafe property for track: "+this.path+".");return}if(n){let o=e.objectIndex;switch(n){case"materials":if(!t.material){st("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){st("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){st("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===o){o=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){st("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){st("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){st("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(o!==void 0){if(t[o]===void 0){st("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[o]}}let r=t[i];if(r===void 0){let o=e.nodeName;st("PropertyBinding: Trying to update property for track: "+o+"."+i+" but it wasn't found.",t);return}let c=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?c=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(c=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(s!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){st("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){st("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[s]!==void 0&&(s=t.morphTargetDictionary[s])}if(r[s]===void 0){st("PropertyBinding: Trying to update property index for track: "+this.path+" but it wasn't found.",t);return}l=this.BindingType.ArrayElement,this.resolvedProperty=r,this.propertyIndex=s}else r.fromArray!==void 0&&r.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=r):Array.isArray(r)?(l=this.BindingType.EntireArray,this.resolvedProperty=r):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][c]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};it.Composite=qi;it.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};it.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};it.prototype.GetterByBindingType=[it.prototype._getValue_direct,it.prototype._getValue_array,it.prototype._getValue_arrayElement,it.prototype._getValue_toArray];it.prototype.SetterByBindingTypeAndVersioning=[[it.prototype._setValue_direct,it.prototype._setValue_direct_setNeedsUpdate,it.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[it.prototype._setValue_array,it.prototype._setValue_array_setNeedsUpdate,it.prototype._setValue_array_setMatrixWorldNeedsUpdate],[it.prototype._setValue_arrayElement,it.prototype._setValue_arrayElement_setNeedsUpdate,it.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[it.prototype._setValue_fromArray,it.prototype._setValue_fromArray_setNeedsUpdate,it.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];Qc=new Float32Array(1),Yi=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let s=this.elements;return s[0]=t,s[2]=e,s[1]=n,s[3]=i,this}},Yt=La();He=class{static toHalfFloat(t){return Da(t)}static fromHalfFloat(t){return Na(t)}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}}));typeof window<"u"&&(window.__THREE__?ft("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="188")});var Ya,Za,Ja,Ka,$a,ja,Qa,to,eo,no,io,so,ro,ao,oo,lo,co,ho,uo,fo,po,mo,go,xo,_o,vo,yo,Mo,So,bo,wo,Eo,To,Ao,Ro,Co,Po,Io,Lo,Do,No,Uo,Fo,Oo,Bo,ko,zo,Ho,Go,Vo,Wo,Xo,qo,Yo,Zo,Jo,Ko,$o,jo,Qo,tl,el,nl,il,sl,rl,al,ol,ll,cl,hl,ul,dl,fl,pl,ml,gl,xl,_l,vl,yl,Ml,Sl,bl,wl,El,Tl,Al,Rl,Cl,Pl,Il,Ll,Dl,Nl,Ul,Fl,Ol,Bl,kl,zl,Hl,Gl,Vl,Wl,Xl,ql,Yl,Zl,Jl,Kl,$l,jl,Ql,tc,ec,nc,ic,sc,rc,ac,oc,lc,cc,hc,uc,dc,fc,pc,mc,gc,xc,_c,vc,yc,Mc,Sc,bc,wc,Ec,Tc,J,F,mr,Ac,$m,jm,Qm,t0,e0,n0,i0,s0,Rc,r0,Ge=_n(()=>{us();us();Ya=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Za=`#ifdef USE_ALPHAHASH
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
#endif`,Ja=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Ka=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,$a=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,ja=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Qa=`#ifdef USE_AOMAP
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
#endif`,to=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,eo=`#ifdef USE_BATCHING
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
#endif`,no=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,io=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,so=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,ro=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,ao=`#ifdef USE_IRIDESCENCE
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
#endif`,oo=`#ifdef USE_BUMPMAP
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
#endif`,lo=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,co=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,ho=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,uo=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,fo=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,po=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,mo=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,go=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,xo=`#define PI 3.141592653589793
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
} // validated`,_o=`vec3 transformedNormal = objectNormal;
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
#endif`,vo=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,yo=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Mo=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,So=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,bo="gl_FragColor = linearToOutputTexel( gl_FragColor );",wo=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Eo=`#ifdef USE_ENVMAP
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
#endif`,To=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Ao=`#ifdef USE_ENVMAP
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
#endif`,Ro=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Co=`#ifdef USE_ENVMAP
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
#endif`,Po=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Io=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Lo=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Do=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,No=`#ifdef USE_GRADIENTMAP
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
}`,Uo=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Fo=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Oo=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Bo=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,ko=`#ifdef USE_ANISOTROPY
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
#endif`,zo=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Ho=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Go=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Vo=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Wo=`PhysicalMaterial material;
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
#endif`,Xo=`uniform sampler2D dfgLUT;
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
}`,qo=`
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
#endif`,Yo=`#if defined( RE_IndirectDiffuse )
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
#endif`,Zo=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Jo=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Ko=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,$o=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,jo=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Qo=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,tl=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,el=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,nl=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,il=`#if defined( USE_POINTS_UV )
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
#endif`,sl=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,rl=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,al=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,ol=`#if defined( USE_MORPHCOLORS )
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
#endif`,ll=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,cl=`#ifdef USE_MORPHTARGETS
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
#endif`,hl=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ul=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,dl=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,fl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,pl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ml=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,gl=`#ifdef USE_NORMALMAP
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
#endif`,xl=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,_l=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,vl=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,yl=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Ml=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Sl=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,bl=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,wl=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,El=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Tl=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Al=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Rl=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Cl=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Pl=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Il=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Ll=`float getShadowMask() {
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
}`,Dl=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Nl=`#ifdef USE_SKINNING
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
#endif`,Ul=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Fl=`#ifdef USE_SKINNING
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
#endif`,Ol=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Bl=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,kl=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,zl=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Hl=`#ifdef USE_TRANSMISSION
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
#endif`,Gl=`#ifdef USE_TRANSMISSION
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
#endif`,Vl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Wl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Xl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ql=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Yl=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Zl=`uniform sampler2D t2D;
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
}`,Jl=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Kl=`uniform float backgroundBlurriness;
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
}`,$l=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,jl=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ql=`#include <common>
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
}`,tc=`#if DEPTH_PACKING == 3200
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
}`,ec=`#define DISTANCE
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
}`,nc=`#define DISTANCE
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
}`,ic=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,sc=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,rc=`uniform float scale;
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
}`,ac=`uniform vec3 diffuse;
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
}`,oc=`#include <common>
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
}`,lc=`uniform vec3 diffuse;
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
}`,cc=`#define LAMBERT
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
}`,hc=`#define LAMBERT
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
}`,uc=`#define MATCAP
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
}`,dc=`#define MATCAP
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
}`,fc=`#define NORMAL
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
}`,pc=`#define NORMAL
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
}`,mc=`#define PHONG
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
}`,gc=`#define PHONG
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
}`,xc=`#define STANDARD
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
}`,_c=`#define STANDARD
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
}`,vc=`#define TOON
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
}`,yc=`#define TOON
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
}`,Mc=`uniform float size;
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
}`,Sc=`uniform vec3 diffuse;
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
}`,bc=`#include <common>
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
}`,wc=`uniform vec3 color;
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
}`,Ec=`uniform float rotation;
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
}`,Tc=`uniform vec3 diffuse;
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
}`,J={alphahash_fragment:Ya,alphahash_pars_fragment:Za,alphamap_fragment:Ja,alphamap_pars_fragment:Ka,alphatest_fragment:$a,alphatest_pars_fragment:ja,aomap_fragment:Qa,aomap_pars_fragment:to,batching_pars_vertex:eo,batching_vertex:no,begin_vertex:io,beginnormal_vertex:so,bsdfs:ro,iridescence_fragment:ao,bumpmap_pars_fragment:oo,clipping_planes_fragment:lo,clipping_planes_pars_fragment:co,clipping_planes_pars_vertex:ho,clipping_planes_vertex:uo,color_fragment:fo,color_pars_fragment:po,color_pars_vertex:mo,color_vertex:go,common:xo,defaultnormal_vertex:_o,displacementmap_pars_vertex:vo,displacementmap_vertex:yo,emissivemap_fragment:Mo,emissivemap_pars_fragment:So,colorspace_fragment:bo,colorspace_pars_fragment:wo,envmap_fragment:Eo,envmap_common_pars_fragment:To,envmap_pars_fragment:Ao,envmap_pars_vertex:Ro,envmap_physical_pars_fragment:ko,envmap_vertex:Co,fog_vertex:Po,fog_pars_vertex:Io,fog_fragment:Lo,fog_pars_fragment:Do,gradientmap_pars_fragment:No,lightmap_pars_fragment:Uo,lights_lambert_fragment:Fo,lights_lambert_pars_fragment:Oo,lights_pars_begin:Bo,lights_toon_fragment:zo,lights_toon_pars_fragment:Ho,lights_phong_fragment:Go,lights_phong_pars_fragment:Vo,lights_physical_fragment:Wo,lights_physical_pars_fragment:Xo,lights_fragment_begin:qo,lights_fragment_maps:Yo,lights_fragment_end:Zo,lightprobes_pars_fragment:Jo,logdepthbuf_fragment:Ko,logdepthbuf_pars_fragment:$o,logdepthbuf_pars_vertex:jo,logdepthbuf_vertex:Qo,map_fragment:tl,map_pars_fragment:el,map_particle_fragment:nl,map_particle_pars_fragment:il,metalnessmap_fragment:sl,metalnessmap_pars_fragment:rl,morphinstance_vertex:al,morphcolor_vertex:ol,morphnormal_vertex:ll,morphtarget_pars_vertex:cl,morphtarget_vertex:hl,normal_fragment_begin:ul,normal_fragment_maps:dl,normal_pars_fragment:fl,normal_pars_vertex:pl,normal_vertex:ml,normalmap_pars_fragment:gl,clearcoat_normal_fragment_begin:xl,clearcoat_normal_fragment_maps:_l,clearcoat_pars_fragment:vl,iridescence_pars_fragment:yl,opaque_fragment:Ml,packing:Sl,premultiplied_alpha_fragment:bl,project_vertex:wl,dithering_fragment:El,dithering_pars_fragment:Tl,roughnessmap_fragment:Al,roughnessmap_pars_fragment:Rl,shadowmap_pars_fragment:Cl,shadowmap_pars_vertex:Pl,shadowmap_vertex:Il,shadowmask_pars_fragment:Ll,skinbase_vertex:Dl,skinning_pars_vertex:Nl,skinning_vertex:Ul,skinnormal_vertex:Fl,specularmap_fragment:Ol,specularmap_pars_fragment:Bl,tonemapping_fragment:kl,tonemapping_pars_fragment:zl,transmission_fragment:Hl,transmission_pars_fragment:Gl,uv_pars_fragment:Vl,uv_pars_vertex:Wl,uv_vertex:Xl,worldpos_vertex:ql,background_vert:Yl,background_frag:Zl,backgroundCube_vert:Jl,backgroundCube_frag:Kl,cube_vert:$l,cube_frag:jl,depth_vert:Ql,depth_frag:tc,distance_vert:ec,distance_frag:nc,equirect_vert:ic,equirect_frag:sc,linedashed_vert:rc,linedashed_frag:ac,meshbasic_vert:oc,meshbasic_frag:lc,meshlambert_vert:cc,meshlambert_frag:hc,meshmatcap_vert:uc,meshmatcap_frag:dc,meshnormal_vert:fc,meshnormal_frag:pc,meshphong_vert:mc,meshphong_frag:gc,meshphysical_vert:xc,meshphysical_frag:_c,meshtoon_vert:vc,meshtoon_frag:yc,points_vert:Mc,points_frag:Sc,shadow_vert:bc,shadow_frag:wc,sprite_vert:Ec,sprite_frag:Tc},F={common:{diffuse:{value:new at(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new q},alphaMap:{value:null},alphaMapTransform:{value:new q},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new q}},envmap:{envMap:{value:null},envMapRotation:{value:new q},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new q}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new q}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new q},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new q},normalScale:{value:new ht(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new q},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new q}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new q}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new q}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new at(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new at(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new q},alphaTest:{value:0},uvTransform:{value:new q}},sprite:{diffuse:{value:new at(16777215)},opacity:{value:1},center:{value:new ht(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new q},alphaMap:{value:null},alphaMapTransform:{value:new q},alphaTest:{value:0}}},mr={basic:{uniforms:bt([F.common,F.specularmap,F.envmap,F.aomap,F.lightmap,F.fog]),vertexShader:J.meshbasic_vert,fragmentShader:J.meshbasic_frag},lambert:{uniforms:bt([F.common,F.specularmap,F.envmap,F.aomap,F.lightmap,F.emissivemap,F.bumpmap,F.normalmap,F.displacementmap,F.fog,F.lights,{emissive:{value:new at(0)},envMapIntensity:{value:1}}]),vertexShader:J.meshlambert_vert,fragmentShader:J.meshlambert_frag},phong:{uniforms:bt([F.common,F.specularmap,F.envmap,F.aomap,F.lightmap,F.emissivemap,F.bumpmap,F.normalmap,F.displacementmap,F.fog,F.lights,{emissive:{value:new at(0)},specular:{value:new at(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:J.meshphong_vert,fragmentShader:J.meshphong_frag},standard:{uniforms:bt([F.common,F.envmap,F.aomap,F.lightmap,F.emissivemap,F.bumpmap,F.normalmap,F.displacementmap,F.roughnessmap,F.metalnessmap,F.fog,F.lights,{emissive:{value:new at(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag},toon:{uniforms:bt([F.common,F.aomap,F.lightmap,F.emissivemap,F.bumpmap,F.normalmap,F.displacementmap,F.gradientmap,F.fog,F.lights,{emissive:{value:new at(0)}}]),vertexShader:J.meshtoon_vert,fragmentShader:J.meshtoon_frag},matcap:{uniforms:bt([F.common,F.bumpmap,F.normalmap,F.displacementmap,F.fog,{matcap:{value:null}}]),vertexShader:J.meshmatcap_vert,fragmentShader:J.meshmatcap_frag},points:{uniforms:bt([F.points,F.fog]),vertexShader:J.points_vert,fragmentShader:J.points_frag},dashed:{uniforms:bt([F.common,F.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:J.linedashed_vert,fragmentShader:J.linedashed_frag},depth:{uniforms:bt([F.common,F.displacementmap]),vertexShader:J.depth_vert,fragmentShader:J.depth_frag},normal:{uniforms:bt([F.common,F.bumpmap,F.normalmap,F.displacementmap,{opacity:{value:1}}]),vertexShader:J.meshnormal_vert,fragmentShader:J.meshnormal_frag},sprite:{uniforms:bt([F.sprite,F.fog]),vertexShader:J.sprite_vert,fragmentShader:J.sprite_frag},background:{uniforms:{uvTransform:{value:new q},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:J.background_vert,fragmentShader:J.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new q}},vertexShader:J.backgroundCube_vert,fragmentShader:J.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:J.cube_vert,fragmentShader:J.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:J.equirect_vert,fragmentShader:J.equirect_frag},distance:{uniforms:bt([F.common,F.displacementmap,{referencePosition:{value:new R},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:J.distance_vert,fragmentShader:J.distance_frag},shadow:{uniforms:bt([F.lights,F.fog,{color:{value:new at(0)},opacity:{value:1}}]),vertexShader:J.shadow_vert,fragmentShader:J.shadow_frag}};mr.physical={uniforms:bt([mr.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new q},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new q},clearcoatNormalScale:{value:new ht(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new q},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new q},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new q},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new q},sheen:{value:0},sheenColor:{value:new at(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new q},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new q},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new q},transmissionSamplerSize:{value:new ht},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new q},attenuationDistance:{value:0},attenuationColor:{value:new at(0)},specularColor:{value:new at(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new q},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new q},anisotropyVector:{value:new ht},anisotropyMap:{value:null},anisotropyMapTransform:{value:new q}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag};Ac=new q;Ac.set(-1,0,0,0,1,0,0,0,1);$m={[$i]:"LINEAR_TONE_MAPPING",[ji]:"REINHARD_TONE_MAPPING",[Qi]:"CINEON_TONE_MAPPING",[ts]:"ACES_FILMIC_TONE_MAPPING",[ns]:"AGX_TONE_MAPPING",[is]:"NEUTRAL_TONE_MAPPING",[es]:"CUSTOM_TONE_MAPPING"},jm=new Float32Array(16),Qm=new Float32Array(9),t0=new Float32Array(4),e0={[$i]:"Linear",[ji]:"Reinhard",[Qi]:"Cineon",[ts]:"ACESFilmic",[ns]:"AgX",[is]:"Neutral",[es]:"Custom"},n0={[Qs]:"SHADOWMAP_TYPE_PCF",[tr]:"SHADOWMAP_TYPE_VSM"},i0={[ar]:"ENVMAP_MODE_REFRACTION"},s0={[ir]:"ENVMAP_BLENDING_MULTIPLY",[sr]:"ENVMAP_BLENDING_MIX",[rr]:"ENVMAP_BLENDING_ADD"},Rc=new q;Rc.set(-1,0,0,0,1,0,0,0,1);r0=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183])});function Ft(a){let t=a>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function It(a,t){let e=Math.floor(a),n=Math.floor(t),i=a-e,s=t-n,r=i*i*(3-2*i),c=s*s*(3-2*s);return U(U(ti(e,n),ti(e+1,n),r),U(ti(e,n+1),ti(e+1,n+1),r),c)*2-1}function fe(a,t){let e=a.id*37.7;return a.R*(1+.15*Ve(Math.cos(t)*1.7+e,Math.sin(t)*1.7+e,3))}function Xe(a,t,e){let n=t-a.c[0],i=e-a.c[2];return Math.hypot(n,i)/fe(a,Math.atan2(i,n))}function Lc(a,t){for(let e of Et)if(Xe(e,a,t)<=1)return e;return null}function xt(a,t){let e=Lc(a,t);if(!e)return null;let n=Xe(e,a,t),i=e.c[1],s=i+.9*Ve(a*.045+9,t*.045-4,4)+.16*It(a*.35,t*.35);for(let r of e.hills){let c=Math.hypot(a-r.x,t-r.z)/r.r;c<1.6&&(s+=r.h*Math.exp(-c*c*2.2)*(1+.25*Ve(a*.12,t*.12,3)))}if(e.id===1){let r=Math.hypot(a-vt.x,t-vt.z)/vt.r;if(r<1.25&&(s=U(vt.y-vt.depth*(1-Math.min(1,r)**2),s,I(.93,1.25,r))),t>Gt.z0-4){let c=Math.abs(a-Gt.x-1.2*Math.sin(t*.16)*I(Gt.z0,Gt.z0+8,t)*(1-I(-160,-150,t)))/Gt.half;c<1.8&&(s=U(ei.topY-.9,s,I(.7,1.8,c)))}}for(let r of[e.station,e.beacon])s=U(i+(e.id?1.4:1),s,I(2.2,6.5,Math.hypot(a-r.x,t-r.z)));return s-2.6*I(.93,1,n)**2}var dt,K,U,I,ti,Ve,gs,Et,vt,Gt,ei,ni,fn,We,gt,pn,qe=_n(()=>{dt=Math.PI*2,K=(a,t,e)=>a<t?t:a>e?e:a,U=(a,t,e)=>a+(t-a)*e,I=(a,t,e)=>{let n=K((e-a)/(t-a),0,1);return n*n*(3-2*n)};ti=(a,t)=>{let e=Math.imul(a|0,374761393)+Math.imul(t|0,668265263);return e=Math.imul(e^e>>>13,1274126177),((e^e>>>16)>>>0)/4294967296};Ve=(a,t,e=4)=>{let n=.5,i=0,s=1;for(let r=0;r<e;r++)i+=n*It(a*s,t*s),s*=2.03,n*=.5;return i},gs=-46,Et=[{id:0,name:"Meadow Isle",c:[0,0,0],R:48,depth:44,station:{x:0,z:27,yaw:0},beacon:{x:-34,z:-12},hills:[{x:-32,z:6,r:17,h:9},{x:31,z:16,r:15,h:6},{x:24,z:-26,r:12,h:4}]},{id:1,name:"Falls Isle",c:[10,10,-215],R:66,depth:62,station:{x:6,z:-254,yaw:Math.PI},beacon:{x:-18,z:-170},hills:[{x:-30,z:-222,r:22,h:17},{x:52,z:-232,r:18,h:12},{x:42,z:-182,r:13,h:5}]}],vt={x:14,z:-205,r:25,y:9,depth:4},Gt={x:14,z0:-182,z1:-146,half:3.6},ei={x:14,width:7.2,topY:8.8,bottomY:-58},ni={x:6,z:-6,r:16},fn={x:3.2,z:10.2,r:6},We=[{x:-30,y:6,z:-72,r:7},{x:34,y:14,z:-88,r:8},{x:-8,y:-7,z:-98,r:6},{x:-46,y:19,z:-118,r:9},{x:58,y:3,z:-124,r:7},{x:-62,y:28,z:-172,r:8},{x:88,y:24,z:-196,r:10}];gt=(a,t,e,n=2.2,i=-1)=>({x:a,z:t,r:e,up:n,islet:i}),pn=[[gt(-9,-4,1.1),gt(12,-14,1.1),gt(-24,-18,1.2,2.6),gt(3,-36,1.3),gt(-30,-72,1.8,2.6,0),gt(34,-88,1.9,2.6,1),gt(-8,-98,1.9,2.6,2),gt(-46,-118,2.3,3,3),gt(58,-124,2.3,3,4)],[gt(-14,-232,1.1),gt(32,-230,1.1),gt(-10,-196,1.3,2.8),gt(40,-196,1.4,2.8),gt(4,-166,1.5,3),gt(-62,-172,2.1,3,5),gt(88,-196,2.1,3,6),gt(58,-124,2.4,3,4),gt(-46,-118,2.4,3,3)]];for(let a of pn)for(let t of a)t.y=t.islet>=0?We[t.islet].y:xt(t.x,t.z),t.cy=t.y+t.up;for(let a of Et)a.station.y=xt(a.station.x,a.station.z),a.beacon.y=xt(a.beacon.x,a.beacon.z),a.beacon.cy=a.beacon.y+6});var Er={};$r(Er,{ATMOS_GLSL:()=>wr,atmos:()=>vs,atmosInternal:()=>_s,atmosUniforms:()=>Nc,initAtmos:()=>Dc});function Dc(a){let t=a.U||(a.U={});for(let e in pe)t[e]?t[e].value==null&&(t[e].value=pe[e].value):t[e]=pe[e];return pe=t,t}function Nc(a){let t=a&&a.U&&a.U.uFogCol?a.U:pe;return Object.assign({},t,br(t))}function vs(a,t={}){if(Array.isArray(a)){for(let r of a)vs(r,t);return a}if(!a||Mr.has(a))return a;if(Mr.add(a),"fog"in a&&(a.fog=!1),a.isShaderMaterial)return console.warn("[atmos] ShaderMaterial: use ATMOS_GLSL and atmosUniforms(ctx)"),a;let e=a.onBeforeCompile,n=a.customProgramCacheKey,i=!!t.additive||a.blending===jn,s=n!==Uc?n.call(a):e===ze.prototype.onBeforeCompile?"":e.toString();return a.onBeforeCompile=function(r,c){e.call(a,r,c),Object.assign(r.uniforms,br(pe));let l=r.vertexShader.includes("<project_vertex>")||r.vertexShader.includes("mvPosition");r.vertexShader=`varying vec3 vAtmosRel;
`+Sr(r.vertexShader,l?`
  vAtmosRel = mvPosition.xyz * mat3( viewMatrix );
`:`
  vAtmosRel = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz - cameraPosition;
`);let o=i?`
  gl_FragColor.rgb *= atmosFade( cameraPosition + vAtmosRel, cameraPosition );
`:`
  gl_FragColor.rgb = applyAtmos( gl_FragColor.rgb, cameraPosition + vAtmosRel, cameraPosition );
`,h=r.fragmentShader;h.includes("#include <opaque_fragment>")?h=h.replace("#include <opaque_fragment>","#include <opaque_fragment>"+o):h.includes("#include <tonemapping_fragment>")?h=h.replace("#include <tonemapping_fragment>",o+"#include <tonemapping_fragment>"):h=Sr(h,o),r.fragmentShader=`varying vec3 vAtmosRel;
`+wr+h},a.customProgramCacheKey=()=>"atmos"+(i?"+":"")+"|"+s,a.needsUpdate=!0,a}var vr,Ye,xs,yr,pe,_s,br,wr,Mr,Uc,Sr,ys=_n(()=>{Ge();qe();vr=R,Ye=at,xs=a=>({value:a}),yr={uTime:()=>0,uWind:()=>new vr(2,0,-1),uGust:()=>.3,uSunDir:()=>new vr(.18,.28,-.94).normalize(),uSunCol:()=>new Ye(4.6,3.3,2),uSkyTop:()=>new Ye(.1,.24,.55),uSkyHor:()=>new Ye(.75,.6,.45),uSkyGlow:()=>new Ye(1.3,.8,.4),uFogCol:()=>new Ye(.5,.5,.55),uFogDen:()=>.0014,uNight:()=>0,uDusk:()=>.2,uHit:()=>new we(0,0,0,99)},pe={};for(let a in yr)pe[a]=xs(yr[a]());_s={atGlowDir:xs(pe.uSunDir.value.clone()),atCloudCol:xs(new Ye(.6,.55,.6))};br=a=>({atFogCol:a.uFogCol,atFogDen:a.uFogDen,atGlow:a.uSkyGlow,atGlowDir:_s.atGlowDir,atCloudCol:_s.atCloudCol}),wr=`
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
  float sink = 1.0 - smoothstep(${(gs-7).toFixed(1)}, ${(gs+9).toFixed(1)}, wp.y);
  col = mix(col, atCloudCol, sink * smoothstep(1.0, 14.0, length(d)));
  // near things take the plain haze, far things the sun-tinted one: no red film over the meadow
  vec3 hz = mix(atFogCol, atmosHaze(normalize(d + vec3(0.0, 1e-5, 0.0))), smoothstep(10.0, 170.0, length(d)));
  return mix(hz, col, atmosFade(wp, cam));
}
#endif
`,Mr=new WeakSet,Uc=ze.prototype.customProgramCacheKey,Sr=(a,t)=>{let e=a.lastIndexOf("}");return a.slice(0,e)+t+a.slice(e)}});Ge();var Cc="skyward-world",ms="parts";function $t(a,t=new Map){if(a===null||typeof a!="object"||ArrayBuffer.isView(a))return a;if(t.has(a))return t.get(a);let e;if(a.isBufferGeometry){t.set(a,e={$:a.isInstancedBufferGeometry?"ig":"g"}),e.at={};for(let n in a.attributes)e.at[n]=$t(a.attributes[n],t);e.ix=$t(a.index,t),e.ud=$t(a.userData,t),e.bs=$t(a.boundingSphere,t),e.bb=$t(a.boundingBox,t)}else if(a.isBufferAttribute)t.set(a,e={$:"a",d:a.array,n:a.itemSize,z:a.normalized});else if(a.isSphere)t.set(a,e={$:"s",c:a.center.toArray(),r:a.radius});else if(a.isBox3)t.set(a,e={$:"b",a:a.min.toArray(),b:a.max.toArray()});else if(Array.isArray(a)){t.set(a,e=[]);for(let n of a)e.push($t(n,t))}else{t.set(a,e={});for(let n in a)e[n]=$t(a[n],t)}return e}var Pc=a=>new Promise((t,e)=>{a.onsuccess=()=>t(a.result),a.onerror=a.onblocked=()=>e(a.error||new Error("store busy"))});function Ic(){let a=indexedDB.open(Cc,1);return a.onupgradeneeded=()=>a.result.createObjectStore(ms),Pc(a)}async function _r(a,t,e){let n=await Ic();try{let i=n.transaction(ms,"readwrite");i.objectStore(ms).put(e,a+"/"+t),await new Promise((s,r)=>{i.oncomplete=s,i.onerror=i.onabort=()=>r(i.error)})}finally{n.close()}}Ge();ys();qe();var Tt=(a,t,e)=>{let n=Math.imul(a,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return n=Math.imul(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296};function Ae(a,t,e){let n=Math.floor(a),i=Math.floor(t),s=Math.floor(e),r=a-n,c=t-i,l=e-s;r=r*r*(3-2*r),c=c*c*(3-2*c),l=l*l*(3-2*l);let o=U(U(Tt(n,i,s),Tt(n+1,i,s),r),U(Tt(n,i+1,s),Tt(n+1,i+1,s),r),c),h=U(U(Tt(n,i,s+1),Tt(n+1,i,s+1),r),U(Tt(n,i+1,s+1),Tt(n+1,i+1,s+1),r),c);return U(o,h,l)*2-1}var ri=(a,t,e)=>.6*Ae(a,t,e)+.3*Ae(a*2.1,t*2.1,e*2.1)+.15*Ae(a*4.3,t*4.3,e*4.3),Fc=256;function Cr(a,t,e,n){let i=a*e,s=t*e,r=Math.floor(i),c=Math.floor(s),l=i-r,o=s-c;l=l*l*(3-2*l),o=o*o*(3-2*o);let h=r%e,u=c%e,d=(r+1)%e,p=(c+1)%e;return U(U(Tt(h,u,n),Tt(d,u,n),l),U(Tt(h,p,n),Tt(d,p,n),l),o)}var ii=(a,t,e,n,i)=>{let s=.5,r=0,c=0;for(let l=0;l<i;l++)r+=s*Cr(a,t,e,n+l),c+=s,e*=2,s*=.55;return r/c};function Tr(a,t,e,n){let i=a*e,s=t*e,r=Math.floor(i),c=Math.floor(s),l=9,o=9;for(let h=-1;h<=1;h++)for(let u=-1;u<=1;u++){let d=(r+u+e)%e,p=(c+h+e)%e,f=r+u+Tt(d,p,n)-i,m=c+h+Tt(d,p,n+77)-s,_=Math.sqrt(f*f+m*m);_<l?(o=l,l=_):_<o&&(o=_)}return[l,o]}function Pr(){let a=Fc,t=new Uint8Array(a*a*4),e=new Float32Array(a*a),n=new Float32Array(a*a),i=(c,l,o)=>Math.round(255*K((c-l)/(o-l),0,1));for(let c=0,l=0;c<a;c++)for(let o=0;o<a;o++,l++){let h=o/a,u=c/a,d=ii(h,u,8,3,4),p=ii(h,u,24,11,3),f=Tr(h,u,22,5);t[l*4]=i(d,.2,.8),t[l*4+1]=i(p,.2,.8),t[l*4+2]=i(f[1]-f[0],0,.6),t[l*4+3]=i(f[0],0,.9);let m=ii(h,u,5,41,3),_=(h+.22*(d-.5)+1)%1,v=(u+.22*(m-.5)+1)%1,y=Tr(_,v,6,21),x=1-Math.abs(ii(_,v,7,51,4)*2-1)*2.4,g=K((y[1]-y[0])/.09,0,1),M=I(.46,.62,Cr(h,u,9,61)),S=1-(1-g)*M,b=K(x,-.4,1);e[l]=.62*b+.42*y[0]+.55*p+.4*Math.sqrt(S),n[l]=K(.45+.55*I(-.35,.35,b),0,1)*(.35+.65*S)}let s=new Uint8Array(a*a*4),r=(c,l)=>e[(l+a)%a*a+(c+a)%a];for(let c=0,l=0;c<a;c++)for(let o=0;o<a;o++,l++){let h=(r(o-1,c)-r(o+1,c))*2.2,u=(r(o,c-1)-r(o,c+1))*2.2,d=1/Math.hypot(h,u,1);s[l*4]=128+127*h*d,s[l*4+1]=128+127*u*d,s[l*4+2]=i(e[l],.35,1.75),s[l*4+3]=255*n[l]}return{a:t,b:s}}var p0={value:new ht(1,0)};var Ze=class{constructor(){this.p=[],this.m=[],this.a=[],this.i=[]}get n(){return this.p.length/3}v(t,e,n,i,s,r,c,l=1,o=0){return this.p.push(t,e,n),this.m.push(i*255,s*255,r*255,c*255),this.a.push(l*255,o*255),this.p.length/3-1}t(t,e,n){this.i.push(t,e,n)}strip(t,e,n,i){let s=0,r=0;for(;s<e||r<i;){let c=t+s%e,l=n+r%i;r>=i||s<e&&(s+1)/e<=(r+1)/i?(this.t(c,t+(s+1)%e,l),s++):(this.t(c,n+(r+1)%i,l),r++)}}build(){let t=new wt;return t.setAttribute("position",new rt(this.p,3)),t.setAttribute("aMix",new St(new Uint8Array(this.m),4,!0)),t.setAttribute("aAO",new St(new Uint8Array(this.a),2,!0)),t.setIndex(this.i),t.computeVertexNormals(),t.computeBoundingSphere(),t}},Ss=[{kind:"arch",x:24,z:-20,yaw:-.5,s:1},{kind:"stones",x:-19,z:14,yaw:.5,s:1},{kind:"arch",x:-21,z:-207,yaw:.75,s:1.35},{kind:"pillars",x:45,z:-208,yaw:-.2,s:1.25}],Ir=(a,t,e,n,i,s)=>{let r=i-e,c=s-n,l=K(((a-e)*r+(t-n)*c)/(r*r+c*c),0,1);return[Math.hypot(a-e-r*l,t-n-c*l),l]},ai=[];for(let a=0;a<2;a++){let t=Et[a].station,e=t.y+2.2;for(let i of pn[a])ai.push([t.x,e,t.z,i.x,i.cy,i.z,i.r+.8]);let n=Et[1-a].beacon;ai.push([t.x,e,t.z,n.x,n.cy,n.z,5])}ai.push([0,4,27,ei.x,9,-146,6],[0,4,27,ei.x,-30,-146,4]);function oi(a,t,e,n,i){for(let s of ai){let[r,c]=Ir(a,t,s[0],s[2],s[3],s[5]);if(c>=.999&&r>s[6]+e)continue;let l=U(s[1],s[4],c)+3*c*(1-c);if(r<s[6]+.7||r<e+s[6]&&l>n-1.5&&l<i+1.5)return!0}return!1}function li(a,t){return t>Gt.z0-6?Math.abs(a-Gt.x-1.2*Math.sin(t*.16)*I(Gt.z0,Gt.z0+8,t)*(1-I(-160,-150,t)))/Gt.half:9}var ci=(a,t)=>Math.hypot(a-vt.x,t-vt.z)/vt.r;function mn(a,t,e){let n=We[a],i=Math.hypot(t-n.x,e-n.z)/n.r;return n.y+.35*It(t*.3+5,e*.3)*I(.12,.5,i)-1.6*I(.6,1.1,i)**2}var si=null;function bs(){if(si)return si;let a=[],t=Ft(90417),e=[4.6,3.6,1.7],n=[5.2,3,1.6],i=[9.2,8.2,11.5],s=(o,h,u,d,p,f=-1)=>{let m=f>=0?mn(f,h,u):xt(h,u);a.push({x:h,y:m-.15,z:u,kind:d,s:p,rot:t()*dt,tint:t(),isl:o,islet:f,r:e[d]*p})},r=(o,h,u,d,p)=>{if(Xe(o,h,u)>.9)return!1;let f=xt(h,u);if(Math.hypot(xt(h+1,u)-f,xt(h,u+1)-f)>.75)return!1;for(let m of[o.station,o.beacon])if(Math.hypot(h-m.x,u-m.z)<7.5)return!1;for(let m of pn)for(let _ of m)if(_.islet<0&&Math.hypot(h-_.x,u-_.z)<2.5+e[d]*p)return!1;if(o.id===0&&Math.hypot(h-ni.x,u-ni.z)<ni.r-1||o.id===1&&(ci(h,u)<1.17||li(h,u)<2.6))return!1;for(let m of Ss)if(Math.hypot(h-m.x,u-m.z)<6.5)return!1;for(let m of a)if(Math.hypot(h-m.x,u-m.z)<(e[d]*p+m.r)*.72)return!1;return!oi(h,u,e[d]*p,f+n[d]*p,f+i[d]*p)},c=[[0,-13.5,3.5,0,1.12],[0,-31,7,0,1.45],[0,31,14,1,1.25],[1,18.5,-233.5,1,1.05],[1,-29,-221,0,1.7],[1,52,-231,0,1.5],[1,-8,-224,0,1]];for(let[o,h,u,d,p]of c)r(Et[o],h,u,d,p)&&s(o,h,u,d,p);for(let o of Et){let h=o.id?40:24,u=0;for(let d=0;d<900&&u<h;d++){let p=t()*dt,f=Math.sqrt(t())*.9,m=fe(o,p)*f,_=o.c[0]+Math.cos(p)*m,v=o.c[2]+Math.sin(p)*m,y=Ve(_*.05+40,v*.05,2);if(y<-.12)continue;let x=y>.2?1:t()<.45?0:t()<.6?2:1,g=.7+t()*.55;r(o,_,v,x,g)&&(s(o.id,_,v,x,g),u++)}}We.forEach((o,h)=>{let u=0;for(let d=0;d<40&&u<(o.r>7.5?3:2);d++){let p=t()*dt,f=o.r*(.45+t()*.25),m=o.x+Math.cos(p)*f,_=o.z+Math.sin(p)*f,v=u===0?0:t()<.5?2:1,y=.42+t()*.24,x=mn(h,m,_);Math.hypot(m-o.x,_-o.z)<1.2+e[v]*y*.8||oi(m,_,e[v]*y,x+n[v]*y,x+i[v]*y)||(s(o.z<-108?1:0,m,_,v,y,h),u++)}});let l=Et[1].station;return si=a.filter(o=>{if(o.isl!==1||o.islet>=0)return!0;let h=o.z-l.z,u=(o.x-l.x)/Math.max(1,h),d=o.r/Math.max(4,h);return h>0&&h<170&&u+d>-.03&&u-d<.5?!1:!(o.z>-196&&o.x>2-o.r&&o.x<30+o.r)}),si}function Oc(a,t,e,n,i){let s=1,r=0,c=0,l=1;if(a.id===1){let o=ci(t,e),h=li(t,e);r=Math.max(1-I(1.04,1.13,o),1-I(1.15,1.6,h))*(1-I(vt.y+.3,vt.y+1.1,n)),o<1.1&&(l*=U(.65,1,I(vt.y-3,vt.y,n)))}c=1-I(1.7,2.6,Math.hypot(t-a.station.x,e-a.station.z)+It(t,e)*.35),c=Math.max(c,(1-I(.5,1.5,ws(a,t,e)+.3*It(t*.9,e*.9)))*.9,1-I(2.4,4.4,Math.hypot(t-a.beacon.x,e-a.beacon.z))),s=K(1-r-c,0,1);for(let o of bs())if(o.islet<0){let h=t-o.x,u=e-o.z;h*h+u*u<36&&(l*=U(o.kind===2?.6:.72,1,I(.2,o.r*1.05,Math.hypot(h,u))))}for(let o of a.hills){let h=Math.hypot(t-o.x,e-o.z)/o.r;l*=U(1,.86,I(.5,.85,h)*(1-I(.85,1.3,h)))}return[s*(1-.35*I(.96,1,i)),r,c,l]}function Lr(a,t){let e=a.station,n=a.beacon,i=1-t,s=a.id?-26:-17,r=a.id?-212:6;return[i*i*e.x+2*i*t*s+t*t*n.x,i*i*e.z+2*i*t*r+t*t*n.z]}var Bc=Et.map(a=>Array.from({length:33},(t,e)=>Lr(a,e/32)));function ws(a,t,e){let n=99,i=Bc[a.id];for(let s=0;s<32;s++){let r=Ir(t,e,i[s][0],i[s][1],i[s+1][0],i[s+1][1])[0];r<n&&(n=r)}return n}function Es(a,t,e,n,i,s,r,c=1){let l=r*13.7,o=m=>m<.09?U(1,.95,m/.09):.95*Math.pow(1-(m-.09)/.91,1.28),h=[It(r+.5,3.5)*t.R*.16,It(r+.5,9.5)*t.R*.16],u=K(t.R/48,.16,1.4),d=.05/Math.max(.35,Math.min(1,u*1.4)),p=-1,f=6.4*u;for(let m=0;m<=n;m++){let _=Math.pow(m/n,1.18),v=a.n;for(let y=0;y<e;y++){let x=y/e*dt,g=Math.cos(x),M=Math.sin(x),S=s(x),E=i(x)-t.depth*_,T=S*o(_),P=t.c[0]+g*T,w=t.c[2]+M*T,A=1-Math.abs(ri(g*2.6+l,_*1.1,M*2.6-l))*2.6,L=ri(P*d*2.4,E*d*1.3,w*d*2.4),O=(E/(5.2*u)+.7*Ae(g*2+l,0,M*2)+50)%1,D=I(0,.07,_),G=K(T/(9*u),.06,1),Z=ri(P*d*7,E*d*4,w*d*7),W=D*G*f*(.8*A-.3+.85*L+.34*Z+.42*(I(0,.65,O)-I(.86,1,O)-.4));T=Math.max(.02,T+W)+(m?Math.sin(Math.min(1,_/.035)*Math.PI)*.35*u:0),E+=D*L*3.2*u*(1-_);let z=K(.62+W/f*.6+.25*Z,.28,1)*U(1,.72,I(.05,.5,_))*U(.72,1,I(0,.05,_)),C=c*(1-I(.02,.2+.1*It(x*6,r),_));a.v(t.c[0]+g*T+h[0]*_*_,E,t.c[2]+M*T+h[1]*_*_,C,0,0,0,m?z:.8)}p>=0&&a.strip(p,e,v,e),p=v}return{at(m,_){let v=.09+.91*(1-Math.pow(K(m/.95,0,1),.78125));return{q:v,y:i(_)-t.depth*v,x:t.c[0]+Math.cos(_)*s(_)*m+h[0]*v*v,z:t.c[2]+Math.sin(_)*s(_)*m+h[1]*v*v}}}}function Ts(a,t,e,n,i,s,r,c,l){let o=-1,h=It(l,1.5)*i*.8,u=It(l,7.5)*i*.8;for(let d=0;d<=c;d++){let p=d/c,f=a.n,m=e-s*p;for(let _=0;_<r;_++){let v=_/r*dt,y=Math.cos(v),x=Math.sin(v),g=ri(y*1.6+l,p*3.2,x*1.6),M=1-Math.abs(Ae(y*2.2-l,p,x*2.2))*1.4,S=Math.max(.02,i*Math.pow(1-p,1.15)*(.7+.85*g+.45*M)+i*.2*((m/3.1+40)%1-.5)*(1-p));a.v(t+y*S+h*p*p,m+g*.8,n+x*S+u*p*p,0,0,0,0,K(.45+.4*M+.25*p,.3,1))}o>=0&&a.strip(o,r,f,r),o=f}}function As(a,t,e,n,i,s,r){let c=Math.max(4,Math.round(t.R/e)),l=a.v(t.c[0],i(t.c[0],t.c[2]),t.c[2],1,0,0,0),o=1;for(let h=1;h<=c;h++){let u=h===c?.9995:h/c,d=h===c?n:Math.max(6,Math.round(dt*t.R*u/e)),p=a.n;for(let f=0;f<d;f++){let m=f/d*dt,_=r(m)*u,v=t.c[0]+Math.cos(m)*_,y=t.c[2]+Math.sin(m)*_,x=i(v,y,u),g=s(v,y,x,u);a.v(v,x,y,g[0],g[1],g[2],0,g[3])}if(o===1)for(let f=0;f<d;f++)a.t(l,p+(f+1)%d,p+f);else a.strip(l,o,p,d);l=p,o=d}}function kc(a,t,e){let n=new Ze,i=.92*t,s=Math.round(dt*a.R/(1.5*t)),r=Math.round(a.depth/(1.05*t)),c=f=>fe(a,f)*.9995,l=(f,m)=>{let _=xt(f,m);return _===null?a.c[1]-2.6:_};if(e==="top")return As(n,a,i,s,l,(f,m,_,v)=>Oc(a,f,m,_,v),f=>fe(a,f)),n.build();let o=new Map,u=Es(n,a,s,r,f=>{let m=o.get(f);if(m===void 0){let _=c(f);m=l(a.c[0]+Math.cos(f)*_,a.c[2]+Math.sin(f)*_),o.set(f,m)}return m},c,a.id+1),d=Ft(511+a.id),p=a.id?17:13;for(let f=0;f<p;f++){let m=(f+d()*.8)/p*dt*2,_=.28+d()*.46,v=u.at(_,m),y=(.085+d()*d()*.13)*a.R;Ts(n,v.x,v.y+y*1.3,v.z,y,y*1.3+a.depth*(.1+d()*.3),Math.max(7,Math.round(20/t)),Math.max(6,Math.round(20/t)),f*3.7+a.id*50+.5)}return n.build()}var Dr=(a,t)=>kc(Et[a],{hi:1,uHi:1.15,lo:2.3,uLo:2.3}[t],t[0]==="u"?"under":"top");function Nr(){let a=new Ze,t=Ft(733);We.forEach((n,i)=>{let s={id:i+3,c:[n.x,n.y,n.z],R:n.r*1.08,depth:n.r*(1.7+t()*.7)},r=h=>fe(s,h),c=40;As(a,s,.8,c,(h,u)=>mn(i,h,u),(h,u,d,p)=>{let f=Math.hypot(h-n.x,u-n.z),m=1-I(.7,1.6,f+.3*It(h,u));return[1-m,0,m,1]},r);let l=h=>r(h)*.9995,o=Es(a,s,c,18,h=>mn(i,n.x+Math.cos(h)*l(h),n.z+Math.sin(h)*l(h)),l,i+7);for(let h=0;h<3;h++){let u=t()*dt,d=o.at(.3+t()*.3,u),p=n.r*(.13+t()*.1);Ts(a,d.x,d.y+p*1.5,d.z,p,n.r*(.7+t()*.7),9,8,90+i*5+h)}});let e=(n,i,s,r,c,l)=>{let u=-1;for(let d=0;d<=7;d++){let p=d/7,f=a.n;for(let m=0;m<9;m++){let _=m/9*dt,v=Math.cos(_),y=Math.sin(_),x=1+.55*Ae(v*1.4+c,p*2.2,y*1.4),g=r*Math.pow(Math.sin(Math.PI*K(p*.9+.06,0,1)),.7)*(1.1-.75*p)*x;a.v(n+v*g,i+r*(.55-1.9*p)*(.8+.2*x),s+y*g,d<3?.9:0,0,0,0,1-.4*p,l)}if(u>=0)a.strip(u,9,f,9);else{let m=a.v(n,i+r*.6,s,1,0,0,0,1,l);for(let _=0;_<9;_++)a.t(m,f+(_+1)%9,f+_)}u=f}};for(let n of Et)for(let i=0,s=0;i<160&&s<(n.id?24:18);i++){let r=t()*dt,c=n.R*(1.18+t()*.42),l=n.c[0]+Math.cos(r)*c,o=n.c[2]+Math.sin(r)*c,h=n.c[1]-3-t()*t()*n.depth*.8,u=.5+t()*t()*2.6;oi(l,o,u+2,h-3,h+3)||(e(l,h,o,u,i*1.3+n.id*40,.1+t()*.9),s++)}return a.build()}var zc=[[-205,34,-430,52,78],[236,52,-500,66,96],[-75,92,-680,58,90],[330,6,-300,54,70],[-330,10,-250,60,84],[70,34,-760,70,110],[-170,26,210,46,70],[190,44,300,62,92],[20,78,470,56,88],[-60,14,640,74,110]];function Ur(){let a=new Ze,t=Ft(2207),e=new Ee(1,1),n=e.attributes.position;return zc.forEach(([i,s,r,c,l],o)=>{let h={id:o+11,c:[i,s,r],R:c,depth:l},u=f=>fe(h,f),d=(f,m,_=0)=>s+c*.2*Math.max(0,Ve(f*2.4/c+o,m*2.4/c,3)+.25)*(1-_)*1.6-1.5*_;As(a,h,c/6,30,d,()=>[1,0,0,1],u);let p=Es(a,h,30,13,f=>d(i+Math.cos(f)*u(f)*.9995,r+Math.sin(f)*u(f)*.9995,.9995),f=>u(f)*.9995,o+21);for(let f=0;f<4;f++){let m=t()*dt,_=p.at(.3+t()*.4,m),v=c*(.08+t()*.07);Ts(a,_.x,_.y+v*1.5,_.z,v,l*(.2+t()*.3),6,5,200+o*9+f)}for(let f=0;f<9;f++){let m=t()*dt,_=Math.sqrt(t())*.75,v=i+Math.cos(m)*c*_,y=r+Math.sin(m)*c*_,x=d(v,y,_),g=c*(.05+t()*.05),M=a.n;for(let S=0;S<n.count;S++)a.v(v+n.getX(S)*g*1.5,x+g*(1.5+n.getY(S)*(.8+.3*t())),y+n.getZ(S)*g*1.5,1,0,0,0,.6);for(let S=0;S<n.count;S+=3)a.t(M+S,M+S+1,M+S+2)}}),e.dispose(),a.build()}var ot=new R,Ms=new R;function Ar(a,t,e,n,i,s,r=3,c=.05){let l=new an(1,1,1,r,Math.max(r,Math.min(7,Math.round(n/Math.max(e,i)*r))),r),o=l.attributes.position,h=a.n,u=l.index,d=.16*Math.min(e,n,i),p=new Map,f=[];for(let m=0;m<o.count;m++){ot.fromBufferAttribute(o,m);let _=ot.toArray().map(g=>g.toFixed(3)).join();if(p.has(_)){f.push(p.get(_));continue}ot.set(ot.x*e,ot.y*n,ot.z*i),Ms.set(K(ot.x,-e/2+d,e/2-d),K(ot.y,-n/2+d,n/2-d),K(ot.z,-i/2+d,i/2-d));let v=ot.clone().sub(Ms);v.lengthSq()>1e-9&&v.setLength(d),ot.copy(Ms).add(v);let y=Ae(ot.x*2+s,ot.y*2,ot.z*2)*c*2;ot.addScaledVector(v,y*5).applyMatrix4(t);let x=a.v(ot.x,ot.y,ot.z,.25,0,0,1,K(.72+y*3+.2*(o.getY(m)+.5),.4,1));p.set(_,x),f.push(x)}for(let m=0;m<u.count;m+=3)a.t(f[u.getX(m)],f[u.getX(m+1)],f[u.getX(m+2)]);return l.dispose(),h}function Fr(){let a=new Ze,t=Ft(4411),e=[],n=new _t,i=new Ut,s=new ce,r=new _t,c=new R(1,1,1),l=(v,y,x,g,M,S,b,E,T,P,w)=>{n.compose(ot.set(y,x,g),i.setFromEuler(s.set(M,S,b)),c).premultiply(v),Ar(a,n,E,T,P,t()*90,w)},o=(v,y,x,g,M,S)=>{let b=ot.set(y,x,g).applyMatrix4(v).clone(),E=ot.set(0,0,1).transformDirection(v).clone();e.push({v:b,n:E,s:M,id:S})};for(let v of Ss){let y=xt(v.x,v.z),x=v.s,g=r.compose(new R(v.x,y,v.z),new Ut().setFromEuler(new ce(0,v.yaw,0)),c).clone(),M=(S,b)=>(ot.set(S,0,b).applyMatrix4(g),(xt(ot.x,ot.z)??y)-y);if(v.kind==="arch"){let S=2.6*x,b=4.4*x;for(let T of[-1,1]){let P=M(T*S,0)-.5,w=5;for(let A=0;A<w;A++){let L=(b-P)/(w-A);l(g,T*S+(t()-.5)*.08,P+L/2,(t()-.5)*.08,0,(t()-.5)*.12,0,(1.35-A*.05)*x,L*.985,(1.25-A*.04)*x,3),A>0&&A<4&&o(g,T*S,P+L/2,.7*x,.75*x,e.length),P+=L}}let E=9;for(let T=0;T<E;T++){if(T===6||T===7)continue;let P=Math.PI*(1-(T+.5)/E);l(g,Math.cos(P)*S*1.02,b+Math.sin(P)*S*1.02,0,0,0,P-Math.PI/2,1*x,1*x,1.15*x,2)}l(g,S*.55,M(S*.55,1.6)+.25,1.7*x,.5,.4,.3,1*x,1*x,1.1*x,2),l(g,S*1.5,M(S*1.5,2.2)+.2,2.2*x,.2,1.1,1.2,.9*x,.9*x,1.1*x,2)}else if(v.kind==="pillars"){for(let S=0;S<4;S++){let b=(S-1.5)*3.3*x,E=[5.6,3.1,6.4,1.9][S]*x,T=M(b,0)-.4;l(g,b,T+.3,0,0,0,0,1.7*x,.6,1.7*x,2),l(g,b,T+.5+E/2,0,(t()-.5)*.06,t(),(t()-.5)*.06,1*x,E,1*x,3),E>3&&o(g,b,T+E*.55,.62*x,.8*x,e.length),S===2&&l(g,b,T+.6+E,0,.05,.1,.03,1.6*x,.5,1.6*x,2)}l(g,-1.2,M(-1.2,2.4)+.35,2.4,0,.5,1.45,.95*x,3.2,.95*x,3)}else for(let S=0;S<5;S++){let b=S*1.05-.6,E=Math.cos(b)*3.4,T=Math.sin(b)*3.4-1,P=1.5+t()*1.9;l(g,E,M(E,T)+P*.42,T,(t()-.5)*.16,-b+.4,(t()-.5)*.2,.9+t()*.3,P,.5,3)}}for(let v of Et){let y=(g,M,S,b,E)=>{let T=xt(g,M),P=xt(g+.4,M)-xt(g-.4,M),w=xt(g,M+.4)-xt(g,M-.4);n.compose(ot.set(g,T-.1,M),i.setFromEuler(s.set(w/.8,E,-P/.8,"XZY")),c),Ar(a,n,S,.26,b,t()*99,2,.03)},x=v.station;y(x.x,x.z,1.15,1.15,.3);for(let g=0;g<2;g++){let M=g?11:6,S=g?1.95:1.12;for(let b=0;b<M;b++){if(g&&t()<.2)continue;let E=(b+g*.4)/M*dt;y(x.x+Math.cos(E)*S,x.z+Math.sin(E)*S,.72,.92,-E+(t()-.5)*.25)}}for(let g=.09,M=0;g<.94;g+=v.id?.0155:.022,M++){let S=Lr(v,g);y(S[0]+(t()-.5)*.5,S[1]+(t()-.5)*.4,.62+t()*.45,.55+t()*.35,t()*3)}}let h=[],u=[],d=[],p=[],f=new R(0,1,0),m=new R;e.forEach(({v,n:y,s:x,id:g},M)=>{m.crossVectors(f,y).normalize();for(let S=0;S<1;S++){let b=h.length/3;for(let[E,T]of[[-1,-1],[1,-1],[1,1],[-1,1]])h.push(v.x+y.x*.13+m.x*E*x*.5,v.y+T*x*.5,v.z+y.z*.13+m.z*E*x*.5),u.push(E,T),d.push(g);p.push(b,b+1,b+2,b,b+2,b+3)}});let _=new wt;return _.setAttribute("position",new rt(h,3)),_.setAttribute("uv",new rt(u,2)),_.setAttribute("aId",new rt(d,1)),_.setIndex(p),{ruins:a.build(),glyphs:_}}Ge();qe();var me=(a,t)=>new rt(a,t);var Hc=256;function Cs(a){let t=Et[a],e=Hc,n=t.R*1.2,i=new Uint16Array(e*e*4),s=new Float32Array(e*e),r=He.toHalfFloat,c=2*n/e,l=t.c[1];for(let h=0,u=0;h<e;h++)for(let d=0;d<e;d++,u++)s[u]=xt(t.c[0]-n+(d+.5)*c,t.c[2]-n+(h+.5)*c)??NaN;let o=bs().filter(h=>h.isl===t.id&&h.islet<0);for(let h=0,u=0;h<e;h++)for(let d=0;d<e;d++,u++){let p=s[u],f=0,m=0,_=0;if(p===p){let v=t.c[0]-n+(d+.5)*c,y=t.c[2]-n+(h+.5)*c,x=s[u-1],g=s[u+1],M=s[u-e],S=s[u+e];m=((g===g?g:p)-(x===x?x:p))/(2*c),_=((S===S?S:p)-(M===M?M:p))/(2*c);let b=Xe(t,v,y),E=I(.9,.95,b)*1.9;if(f=(1-I(.6+E,1+E,Math.hypot(m,_)))*(1-I(.985,.999,b)),f*=I(1.8,2.8,Math.hypot(v-t.station.x,y-t.station.z))*I(3,5,Math.hypot(v-t.beacon.x,y-t.beacon.z))*I(.55,1.25,ws(t,v,y)),t.id===1&&(f*=I(vt.y+.15,vt.y+.8,p+(ci(v,y)>1.4?9:0))*I(1.35,1.8,li(v,y))),t.id===0&&(f*=U(.4,1,I(fn.r-1,fn.r+5,Math.hypot(v-fn.x,(y-fn.z)*1.1)))),f>0)for(let T of o){let P=Math.hypot(v-T.x,y-T.z);P<2&&(f*=U(.25,1,I(.5,2,P)))}}else p=l-3;i[u*4]=r(p-l),i[u*4+1]=r(f),i[u*4+2]=r(m),i[u*4+3]=r(_)}return{d:i,half:n,base:l,...Vc(i,e,1/(2*n))}}var Gc=[.8,1.9,4,.3];function Vc(a,t,e){let n=He.fromHalfFloat,i=new Float32Array(t*t),s=new Uint8Array(t*t);for(let c=0;c<t*t;c++)i[c]=n(a[c*4]),s[c]=a[c*4+1]>0?1:0;let r=Gc.map(c=>{let l=Math.ceil(c*e*t)+1,o=new Uint8Array(t*t),h=new Uint8Array(t*t);for(let u=0;u<t;u++)for(let d=0;d<t;d++)s[u*t+d]&&o.fill(1,u*t+Math.max(0,d-l),u*t+Math.min(t,d+l+1));for(let u=0;u<t;u++)for(let d=0;d<t;d++)if(o[u*t+d])for(let p=Math.max(0,u-l);p<=Math.min(t-1,u+l);p++)h[p*t+d]=1;return h});return{N:t,h:i,grow:r}}function kr(){let e=new Float32Array(65536),n=Ft(8123),i=[];for(let d=0;d<34;d++){let p=n()*dt,f=Math.sqrt(n())*.72;i.push([Math.cos(p)*f,Math.sin(p)*f,p+(n()-.5)*1.6,.17+n()*.12,.55+n()*.45])}let s=[];for(let d=0;d<46;d++){let p=n()*dt;s.push([Math.cos(p),Math.sin(p),.55+n()*.42,.5+n()*.5,(n()-.5)*.3,(n()-.5)*.3])}for(let d=0;d<128;d++)for(let p=0;p<128;p++){let f=(p+.5)/128*2-1,m=(d+.5)/128*2-1,_=(d*256+p)*2;for(let[v,y,x,g,M]of i){let S=f-v,b=m-y,E=(S*Math.cos(x)+b*Math.sin(x))/g,T=(-S*Math.sin(x)+b*Math.cos(x))/(g*.52),P=1-E*E;P>0&&Math.abs(T)<P&&(e[_]=M*(.8+.2*Math.min(1,Math.abs(T)*5))*(.75+.25*E),e[_+1]=1)}_=(d*256+p+128)*2;for(let[v,y,x,g,M,S]of s){let b=f-M,E=m-S,T=K((b*v+E*y)/x,0,1);Math.hypot(b-v*x*T,E-y*x*T)<.05*(1.15-T)&&(e[_]=g*(.6+.4*T),e[_+1]=1)}}let r=[],c=256,l=128,o=e,h=(d,p,f,m)=>{let _=1;if(m>0){let y=.2,x=8;for(let g=0;g<12;g++){_=(y+x)/2;let M=0;for(let S=0;S<p*f;S++)d[S*2+1]*_>.42&&M++;M/(p*f)<m?y=_:x=_}}let v=new Uint8Array(p*f*4);for(let y=0;y<p*f;y++){let x=d[y*2+1],g=x>.001?d[y*2]/x:.6;v[y*4]=v[y*4+1]=v[y*4+2]=255*K(g,0,1),v[y*4+3]=255*K(x*_,0,1)}return v},u=0;for(let d=0;d<256*128;d++)e[d*2+1]>.42&&u++;for(u/=256*128,r.push({data:h(o,c,l,0),width:c,height:l});c>1||l>1;){let d=Math.max(1,c>>1),p=Math.max(1,l>>1),f=new Float32Array(d*p*2);for(let m=0;m<p;m++)for(let _=0;_<d;_++)for(let v=0;v<2;v++){let y=0;for(let x=0;x<2;x++)for(let g=0;g<2;g++)y+=o[(Math.min(l-1,m*2+x)*c+Math.min(c-1,_*2+g))*2+v];f[(m*d+_)*2+v]=y/4}o=f,c=d,l=p,r.push({data:h(o,c,l,Math.min(1,u*1.05)),width:c,height:l})}return r}var V=(a,t,e)=>new R(a,t,e),gn=class{constructor(t,e=0){this.lite=e,this.p=[],this.n=[],this.l=[],this.c=[],this.i=[],this.R=Ft(t)}v(t,e,n,i,s,r,c,l,o,h){return this.p.push(t.x,t.y,t.z),this.n.push(e.x,e.y,e.z),this.l.push(n,i,s,r),this.c.push(c,l,o,h),this.p.length/3-1}tube(t,e,n,i,s,r=0){let c=new on(t),l=this.lite?2:Math.max(3,t.length*2),o=V(),h=V(),u=V(),d=V(),p=V(.13,.2,1).normalize(),f=-1;this.lite&&(i=4);for(let m=0;m<=l;m++){let _=m/l,v=c.getPoint(_);c.getTangent(_,o),h.crossVectors(o,p).normalize(),u.crossVectors(o,h);let y=this.p.length/3;for(let x=0;x<i;x++){let g=x/i*dt,M=U(e,n,Math.pow(_,.8))*(1+r*Math.exp(-_*9)*(.8+.7*Math.cos(g*3+1)));d.copy(h).multiplyScalar(Math.cos(g)).addScaledVector(u,Math.sin(g)),this.v(v.clone().addScaledVector(d,M),d,-1,_*6,v.y*.004*v.y*.12,.6+.4*_,s[0],s[1],s[2],0)}if(f>=0)for(let x=0;x<i;x++){let g=(x+1)%i;this.i.push(f+x,f+g,y+x,f+g,y+g,y+x)}f=y}}blob(t,e,n,i,s,r,c,l,o,h=0){let u=this.R;if(this.lite&&(s=Math.round(s*.42),r*=1.42),o){let _=new Ee(this.lite?1.12:1,this.lite?0:1),v=_.attributes.position,y=new Map,x=[];for(let g=0;g<v.count;g++){let M=V().fromBufferAttribute(v,g),S=M.toArray().map(b=>b.toFixed(2)).join();y.has(S)||y.set(S,this.v(V(t.x+M.x*e*o,t.y+M.y*n*o,t.z+M.z*i*o),M,-2,0,.35,.62+.25*M.y,l[0],l[1],l[2],.5)),x.push(y.get(S))}this.i.push(...x),_.dispose()}let d=V(),p=V(),f=V(),m=V();for(let _=0;_<s;_++){let v=1-2*(_+.5)/s,y=h?U(v,Math.abs(v)*.9+.05,h):v,x=_*2.39996+u()*.5,g=Math.sqrt(1-y*y);d.set(Math.cos(x)*g,y,Math.sin(x)*g);let M=.8+u()*.28,S=V(t.x+d.x*e*M,t.y+d.y*n*M,t.z+d.z*i*M);p.set(d.x/e,d.y/n,d.z/i).normalize();let b=p.clone().add(V(u()-.5,u()-.5,u()-.5).multiplyScalar(1.1)).normalize();f.set(u()-.5,u()*.4,u()-.5).cross(b).normalize(),m.crossVectors(b,f);let E=r*(.75+u()*.5),T=this.p.length/3,P=K(.52+.4*d.y+.16*u(),.25,1),w=.85+u()*.3,A=.55+.45*u(),L=p.clone().multiplyScalar(.8).add(V(0,.35,0));for(let[O,D]of[[-1,-1],[1,-1],[1,1],[-1,1]])this.v(S.clone().addScaledVector(f,O*E).addScaledVector(m,D*E),L.clone().addScaledVector(f,O*.25).addScaledVector(m,D*.25).normalize(),c*.5+(O*.5+.5)*.496+.002,D*.5+.5,A+(O+D)*.1,P,l[0]*w,l[1]*w,l[2]*w,1);this.i.push(T,T+1,T+2,T,T+2,T+3)}}geo(t){let e=this.p.length/3,n=t.i.map(r=>r+e),i=this.i.slice();for(let r of["p","n","l","c"])for(let c of t[r])this[r].push(c);this.i=i;let s=this.geo0();return s.userData.lite=new Kt(n,1),s}geo0(){let t=0,e=[];for(let i=0;i<this.i.length;)this.c[this.i[i]*4+3]>.75?(t++&1&&e.push(...this.i.slice(i,i+6)),i+=6):(e.push(this.i[i],this.i[i+1],this.i[i+2]),i+=3);let n=new Te;return n.userData.far=new Kt(e,1),n.setAttribute("position",me(this.p,3)),n.setAttribute("normal",me(this.n,3)),n.setAttribute("aL",me(this.l,4)),n.setAttribute("aC",me(this.c,4)),n.setIndex(this.i),n}};function zr(){let a=Or(0),t=Or(1);return a.map((e,n)=>e.geo(t[n]))}function Or(a){let t=[.13,.085,.06],e=new gn(11,a),n=new gn(23,a),i=new gn(37,a);{let s=V(.75,4.6,.1);e.tube([V(0,-.4,0),V(.1,1.4,.12),V(.62,3.1,-.1),s],.36,.2,8,t,.9);let r=[[-1.9,6.1,.6,2.2,.62],[2.9,6.6,-.5,2.3,.62],[.6,7.3,-2,2,.58],[.9,7,2.1,2,.58],[.5,8.2,.1,2.35,.72]];for(let[c,l,o,h,u]of r)e.tube([s.clone(),V(U(s.x,c,.45),U(s.y,l,.45)+.25,U(s.z,o,.45)),V(c,l-.1,o)],.17,.05,5,t),e.blob(V(c,l,o),h,u,h*.95,46,.66,1,[.062,.125,.045],.72,.55)}{let s=V(-.2,2.6,.15);n.tube([V(0,-.4,0),V(.25,1,0),V(-.05,1.9,.1),s],.34,.22,8,[.12,.075,.07],.8);for(let[r,c,l,o]of[[-1.7,4.5,.5,1.55],[1.5,4.4,.9,1.6],[.2,4.7,-1.6,1.6],[.1,6.3,.2,1.85],[-.4,4.4,1.9,1.35],[1.5,5.8,-.9,1.25]])n.tube([s.clone(),V(U(s.x,r,.5),U(s.y,c,.4),U(s.z,l,.5)),V(r,c-.4,l)],.15,.05,5,[.12,.075,.07]),n.blob(V(r,c,l),o,o*.8,o,44,.6,0,[.78,.3,.34],.74)}{i.tube([V(0,-.4,0),V(.06,2,.03),V(-.05,5,0),V(0,9,0)],.22,.05,7,t,.6);for(let[s,r,c,l]of[[2.7,.95,1.3,40],[4.6,1.2,1.6,54],[6.8,1.05,1.6,48],[8.9,.72,1.4,34],[10.4,.36,1.1,16]])i.blob(V(Math.sin(s*1.7)*.14,s,Math.cos(s*2.1)*.14),r,c,r,l,.52,0,[.17,.215,.045],.78)}return[e,n,i]}var xn=class{constructor(){this.p=[],this.n=[],this.k=[],this.s=[],this.i=[]}v(t,e,n,i,s,r){return this.p.push(t.x,t.y,t.z),this.n.push(e.x,e.y,e.z),this.k.push(n[0],n[1],n[2],i),this.s.push(s,r),this.p.length/3-1}lathe(t,e,n,i,s,r,c,l=0){let o=-1;for(let h=0;h<t.length;h++){let[u,d,p,f]=t[h],m=t[Math.max(0,h-1)],_=t[Math.min(t.length-1,h+1)],v=-(_[0]-m[0]),y=_[1]-m[1],x=this.p.length/3;for(let g=0;g<n;g++){let M=g/n*dt,S=Math.cos(M),b=Math.sin(M);this.v(V(i+S*u+d*l,s+d,r+b*u),V(S*y,v,b*y).normalize(),e.map(E=>E*f),p,c,.8)}if(o>=0)for(let g=0;g<n;g++){let M=(g+1)%n;this.i.push(o+g,x+g,o+M,o+M,x+g,x+M)}o=x}}geo(){let t=new Te;return t.setAttribute("position",me(this.p,3)),t.setAttribute("normal",me(this.n,3)),t.setAttribute("aK",me(this.k,4)),t.setAttribute("aS",me(this.s,2)),t.setIndex(this.i),t}};function Br(){let a=Ft(601),t=new xn,e=new xn,n=new xn;for(let s=0;s<8;s++){let r=s/8*dt+a()*.4,c=Math.cos(r),l=Math.sin(r),o=.8+a()*.35,h=d=>V(c*o*d,.62*Math.sin(d*2.15)*o,l*o*d),u=8;for(let d=0;d<u;d++){let p=d/u,f=(d+.55)/u,m=h(p),_=h((d+1)/u),v=.27*Math.sin(Math.PI*Math.pow(f,.6))*o+.02,y=[.07+.05*f,.17+.1*f,.045];for(let x of[-1,1]){let g=h(Math.min(1,f+.1)).add(V(-l*x*v,-v*.25,c*x*v)),M=V(-l*x*.3,1,c*x*.3).normalize(),S=Rs(t,m,M,y,f),b=Rs(t,_,M,y,f),E=Rs(t,g,M,y.map(T=>T*1.35),f);t.i.push(S,b,E)}}}let i=[[0,0,.34,.3],[.3,.12,.2,.2],[-.16,.26,.24,.17],[-.26,-.18,.14,.12]];for(let[s,r,c,l]of i){e.lathe([[l*.24,-.05,0,.7],[l*.16,c,.35,1]],[.62,.56,.46],5,s,0,r,.05);let o=h=>[[h*.15,c,1,1],[h*.95,c-h*.06,.75,1],[h,c+h*.05,.3,.9],[h*.82,c+h*.42,.22,1],[h*.45,c+h*.66,.16,1.1],[.001,c+h*.74,.14,1.15]];e.lathe(o(l),[.16,.42,.5],8,s,0,r,.08)}for(let s=0;s<3;s++){let r=s*2.1+.4,c=1+s*.22,l=Math.cos(r),o=Math.sin(r),h=d=>V(l*.62*d*d*c,c*(d*1.25-.42*d*d*d),o*.62*d*d*c),u=-1;for(let d=0;d<=7;d++){let p=d/7,f=h(p),m=n.p.length/3;for(let _=0;_<4;_++){let v=_/4*dt,y=.022*(1.3-p);n.v(V(f.x+Math.cos(v)*y,f.y,f.z+Math.sin(v)*y),V(Math.cos(v),.2,Math.sin(v)),[.09,.17,.08],.03,p*.5,.8)}if(u>=0)for(let _=0;_<4;_++){let v=(_+1)%4;n.i.push(u+_,m+_,u+v,u+v,m+_,m+v)}u=m}for(let d=0;d<4;d++){let p=.52+d*.155,f=h(p),m=.095-d*.011;n.lathe([[.012,.02,.1,.8],[m*.7,-m*.5,.45,1],[m*.86,-m*1.4,.8,1],[m*1.3,-m*2.1,1,1.1],[m*.5,-m*1.3,1,1.2]],[.52,.4,.86],5,f.x,f.y-.03,f.z,p*.6+.1)}for(let d=0;d<2;d++){let p=r+2+d*2,f=V(0,1,0),m=n.v(V(0,0,0),f,[.05,.12,.04],0,0,.6),_=n.v(V(Math.cos(p-.3)*.3,.16,Math.sin(p-.3)*.3),f,[.08,.18,.06],0,.1,.9),v=n.v(V(Math.cos(p+.3)*.3,.16,Math.sin(p+.3)*.3),f,[.08,.18,.06],0,.1,.9),y=n.v(V(Math.cos(p)*.62,.1,Math.sin(p)*.62),f,[.11,.24,.08],0,.1,1);n.i.push(m,_,y,m,y,v)}}return[t.geo(),e.geo(),n.geo()]}var Rs=(a,t,e,n,i)=>a.v(t,e,n,.02,.15+i*.6,.55+.45*i);var y0=new Float32Array(20),M0=new _t,S0=new R(9e9,0,0),b0=new R,w0=new R;Br.cache=Br();Ge();qe();var Wc=a=>a,Xc=null;try{let a=await Promise.resolve().then(()=>(ys(),Er));a.atmos&&(Wc=a.atmos),a.ATMOS_GLSL&&(Xc=a)}catch{}var qc=0,xe=1;function Yc(a,t){return a.map(e=>{let[n,i,s]=e.a,r=e.k??.1,c=t[e.bone]??0,l=!!e.sub,o={t:qc,ax:n,ay:i,az:s,k:Math.max(r,1e-4),bone:c,sub:l,col:e.color||[.5,.5,.5],mark:e.mark??0,u0:0,u1:0,bx:0,by:0,bz:0,r1:0,r2:0,l2:1,rr:0,a2:1,il2:1,sx:e.sx??1,m:null,R:null,w:1,reach:0};if(Array.isArray(e.u)?(o.u0=e.u[0],o.u1=e.u[1]):o.u0=o.u1=e.u??.5,e.type==="ellipsoid"){if(o.t=xe,e.b){let h=e.b[0]-n,u=e.b[1]-i,d=e.b[2]-s,p=Math.hypot(h,u,d)||1e-6;h/=p,u/=p,d/=p;let f=1-h*h,m=-h*u,_=-h*d,v=Math.hypot(f,m,_);v<.05&&(f=0,m=0,_=1,v=1),f/=v,m/=v,_/=v;let y=u*_-d*m,x=d*f-h*_,g=h*m-u*f;o.ax=(n+e.b[0])/2,o.ay=(i+e.b[1])/2,o.az=(s+e.b[2])/2,o.m=[f,m,_,h,u,d,y,x,g],o.R=[e.r1,p/2,e.r2??e.r1]}else o.m=[1,0,0,0,1,0,0,0,1],o.R=e.r||[e.r1,e.r1,e.r1];o.reach=Math.max(...o.R),o.w=e.w??.8*(o.R[0]+o.R[2])/2,o.minR=Math.min(...o.R)}else{let h=e.b||[n,i+.001,s];o.bx=h[0]-n,o.by=h[1]-i,o.bz=h[2]-s,o.r1=e.r1,o.r2=e.r2??(e.type==="cone"?.004:e.r1),o.l2=Math.max(o.bx**2+o.by**2+o.bz**2,1e-9),o.rr=o.r1-o.r2,o.a2=Math.max(o.l2-o.rr*o.rr,1e-9),o.il2=1/o.l2,o.reach=Math.sqrt(o.l2)+Math.max(o.r1,o.r2),o.w=e.w??.8*(o.r1+o.r2)/2}return o})}function Ps(a,t,e,n){let i=t-a.ax,s=e-a.ay,r=n-a.az;if(a.t===xe){let _=a.m,v=a.R,y=(_[0]*i+_[1]*s+_[2]*r)/v[0],x=(_[3]*i+_[4]*s+_[5]*r)/v[1],g=(_[6]*i+_[7]*s+_[8]*r)/v[2],M=Math.sqrt(y*y+x*x+g*g);if(M<1e-4)return-a.minR;let S=y/v[0],b=x/v[1],E=g/v[2];return M*(M-1)/Math.sqrt(S*S+b*b+E*E)}let c=a.sx;c!==1&&(i/=c);let l=a.l2,o=i*a.bx+s*a.by+r*a.bz,h=o-l,u=l*(l*(i*i+s*s+r*r)-o*o);u<0&&(u=0);let d=o*o*l,p=h*h*l,f=(a.rr<0?-1:1)*a.rr*a.rr*u,m;return(h<0?-1:1)*a.a2*p>f?m=Math.sqrt(u+p)*a.il2-a.r2:(o<0?-1:1)*a.a2*d<f?m=Math.sqrt(u+d)*a.il2-a.r1:m=(Math.sqrt(u*a.a2*a.il2)+o*a.rr)*a.il2-a.r1,c<1?m*(.5+.5*c):m}function Zc(a,t,e,n){if(a.t!==xe)return Ps(a,t,e,n)*(a.sx>1?1/a.sx:1);let i=a.m,s=a.R,r=t-a.ax,c=e-a.ay,l=n-a.az;return Math.hypot(Math.max(0,Math.abs(i[0]*r+i[1]*c+i[2]*l)-s[0]),Math.max(0,Math.abs(i[3]*r+i[4]*c+i[5]*l)-s[1]),Math.max(0,Math.abs(i[6]*r+i[7]*c+i[8]*l)-s[2]))}function ge(a,t,e,n,i){let s=1e3;for(let r=0;r<a.length;r++){let c=a[r],l=Ps(c,e,n,i),o=c.k;if(c.sub){let h=o-Math.abs(s+l);s=Math.max(s,-l),h>0&&(s+=h*h/(4*o))}else{let h=o-Math.abs(s-l);l<s&&(s=l),h>0&&(s-=h*h/(4*o))}}if(t!==null){let r=t-n,c=.04,l=c-Math.abs(s-r);s=Math.max(s,r),l>0&&(s+=l*l/(4*c))}return s}var lt=8;function Hr(a,t,e,n,i,s){let r=1e9,c=1e9,l=1e9,o=-1e9,h=-1e9,u=-1e9;if(n)[r,c,l]=n.c.map(C=>C-n.r-e),[o,h,u]=n.c.map(C=>C+n.r+e);else for(let C of a)if(!C.sub){let N=C.t===xe?0:C.bx,B=C.t===xe?0:C.by,k=C.t===xe?0:C.bz,X=C.t===xe?C.reach:Math.max(C.r1,C.r2),H=X*Math.max(1,C.sx);r=Math.min(r,C.ax-H,C.ax+N-H),o=Math.max(o,C.ax+H,C.ax+N+H),c=Math.min(c,C.ay-X,C.ay+B-X),h=Math.max(h,C.ay+X,C.ay+B+X),l=Math.min(l,C.az-X,C.az+k-X),u=Math.max(u,C.az+X,C.az+k+X)}t!==null&&(c=Math.max(c,t));let d=2*e,p=Math.max(-r,o)+d;!n||Math.abs(n.c[0])<1e-6?(r=-Math.ceil(p/e)*e,o=-r):(r-=d,o+=d),c-=d,l-=d,h+=d,u+=d;let f=Math.ceil((o-r)/e/lt)+1,m=Math.ceil((h-c)/e/lt)+1,_=Math.ceil((u-l)/e/lt)+1,v=f*lt,y=m*lt,x=_*lt,g=v,M=v*y,S=new Float32Array(v*y*x),b=new Int32Array(v*y*x).fill(-1),E=e*lt/2,T=E*1.7321,P=T*1.35+e*2.5,w=[];for(let C=0;C<_;C++)for(let N=0;N<m;N++)for(let B=0;B<f;B++){let k=r+B*lt*e+E,X=c+N*lt*e+E,H=l+C*lt*e+E,tt=null,et=1e3;if(!n||Math.hypot(k-n.c[0],X-n.c[1],H-n.c[2])<n.r+T+e){let Bt=a.map(ct=>Zc(ct,k,X,H)),mt=ge(a,null,k,X,H);et=mt,(Math.abs(mt)<P||t!==null&&mt<P&&Math.abs(X-t)<P)&&(tt=a.filter((ct,Vt)=>Bt[Vt]<T*1.2+e*2+Math.max(ct.k,ct.sub?0:ct.w)))}let te=B*lt,ee=N*lt,ne=C*lt;if(!tt){let Bt=et<0?-1e3:1e3;for(let mt=0;mt<lt;mt++)for(let ct=0;ct<lt;ct++)S.fill(Bt,te+(ee+ct)*g+(ne+mt)*M,te+lt+(ee+ct)*g+(ne+mt)*M);continue}w.push({ox:te,oy:ee,oz:ne,live:tt});for(let Bt=0;Bt<lt;Bt++)for(let mt=0;mt<lt;mt++)for(let ct=0;ct<lt;ct++)S[te+ct+(ee+mt)*g+(ne+Bt)*M]=ge(tt,t,r+(te+ct)*e,c+(ee+mt)*e,l+(ne+Bt)*e)}let A=new Int32Array(8),L=new Float64Array(8),O=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],D=e*.35,G=[0,0,0],Z=(C,N,B,k)=>{let X=ge(C,t,N+D,B-D,k-D),H=ge(C,t,N-D,B-D,k+D),tt=ge(C,t,N-D,B+D,k-D),et=ge(C,t,N+D,B+D,k+D);return G[0]=(X-H-tt+et)/(4*D),G[1]=(-X-H+tt+et)/(4*D),G[2]=(-X+H-tt+et)/(4*D),(X+H+tt+et)/4};for(let C of w)for(let N=0;N<lt;N++)for(let B=0;B<lt;B++)for(let k=0;k<lt;k++){let X=C.ox+k,H=C.oy+B,tt=C.oz+N;if(X+1>=v||H+1>=y||tt+1>=x)continue;let et=X+H*g+tt*M,Ot=0;for(let nt=0;nt<8;nt++)A[nt]=et+(nt&1)+(nt>>1&1)*g+(nt>>2)*M,L[nt]=S[A[nt]],L[nt]<0&&(Ot|=1<<nt);if(Ot===0||Ot===255)continue;let te=r+(X+.5)*e,ee=c+(H+.5)*e,ne=l+(tt+.5)*e;if(n&&Math.hypot(te-n.c[0],ee-n.c[1],ne-n.c[2])>n.r)continue;let Bt=!1;for(let nt of i)if(Math.hypot(te-nt.c[0],ee-nt.c[1],ne-nt.c[2])<nt.r-2.6*e){Bt=!0;break}if(Bt)continue;let mt=0,ct=0,Vt=0,ie=0;for(let[nt,ye]of O)if(L[nt]<0!=L[ye]<0){let Re=L[nt]/(L[nt]-L[ye]);mt++,ct+=(nt&1)+Re*((ye&1)-(nt&1)),Vt+=(nt>>1&1)+Re*((ye>>1&1)-(nt>>1&1)),ie+=(nt>>2)+Re*((ye>>2)-(nt>>2))}ct=r+(X+ct/mt)*e,Vt=c+(H+Vt/mt)*e,ie=l+(tt+ie/mt)*e;for(let nt=0;nt<2;nt++){let ye=nt?ge(C.live,t,ct,Vt,ie):Z(C.live,ct,Vt,ie),Re=G[0]*G[0]+G[1]*G[1]+G[2]*G[2];if(Re<.05)break;let fi=K(ye/Re,-e*.45,e*.45);ct-=G[0]*fi,Vt-=G[1]*fi,ie-=G[2]*fi}Z(C.live,ct,Vt,ie);let di=Math.hypot(G[0],G[1],G[2])||1;b[et]=s.vert(ct,Vt,ie,G[0]/di,G[1]/di,G[2]/di,C.live,e)}let W=s.pos,z=(C,N,B,k,X)=>{if(C<0||N<0||B<0||k<0)return;if(X){let tt=N;N=k,k=tt}let H=(tt,et)=>(W[tt*3]-W[et*3])**2+(W[tt*3+1]-W[et*3+1])**2+(W[tt*3+2]-W[et*3+2])**2;H(C,B)<=H(N,k)?s.idx.push(C,N,B,C,B,k):s.idx.push(N,B,k,N,k,C)};for(let C of w)for(let N=0;N<lt;N++)for(let B=0;B<lt;B++)for(let k=0;k<lt;k++){let X=C.ox+k,H=C.oy+B,tt=C.oz+N;if(!X||!H||!tt||X+1>=v||H+1>=y||tt+1>=x)continue;let et=X+H*g+tt*M,Ot=S[et]<0;Ot!==S[et+1]<0&&z(b[et-g-M],b[et-M],b[et],b[et-g],!Ot),Ot!==S[et+g]<0&&z(b[et-1-M],b[et-1],b[et],b[et-M],!Ot),Ot!==S[et+M]<0&&z(b[et-1-g],b[et-g],b[et],b[et-1],!Ot)}}function Gr(a){let t={};a.bones.forEach((x,g)=>{t[x.name]=g});let e=a.bones.length,n=new Float64Array(e),i=[],s=[],r=[],c=[],l=[],o=[],h=[],u=[],d=[],p="main",f={x:0,y:0,z:0,nx:0,ny:0,nz:0,r:0,g:0,b:0,mark:0,u:0,ao:1,bone:"",part:p},m=()=>{let x=[[0,0],[0,0],[0,0],[0,0],[0,0]];for(let S=0;S<e;S++){let b=n[S];if(b<=x[4][1])continue;let E=4;for(;E>0&&x[E-1][1]<b;)x[E]=x[E-1],E--;x[E]=[S,b]}let g=0,M=x[4][1];for(let S=0;S<4;S++)g+=x[S][1]-=M;g<=0&&(x[0][1]=1,g=1);for(let S=0;S<4;S++)h.push(x[S][0]),u.push(x[S][1]/g);return x[0][0]},_={pos:i,idx:d,vert(x,g,M,S,b,E,T,P){n.fill(0);let w=1e9,A=T.map(C=>{if(C.sub)return 1e9;let N=Ps(C,x,g,M);return N<w&&(w=N),N}),L=0,O=0,D=0,G=0,Z=0,W=0;for(let C=0;C<T.length;C++){let N=T[C];if(N.sub)continue;let B=1-(A[C]-w)/N.w;if(B<=0)continue;let k=B*B;k>n[N.bone]&&(n[N.bone]=k);let X=N.t===xe?0:K(((x-N.ax)*N.bx+(g-N.ay)*N.by+(M-N.az)*N.bz)*N.il2,0,1),H=N.col,tt=k*k;L+=tt,O+=H[0]*tt,D+=H[1]*tt,G+=H[2]*tt,Z+=N.mark*tt,W+=(N.u0+(N.u1-N.u0)*X)*tt}let z=0;for(let C=1;C<=2;C++){let N=(C===1?.4:1.4)*(a.ao??.12);z+=Math.max(0,N-ge(T,null,x+S*N,g+b*N,M+E*N))/N*.8}return f.x=x,f.y=g,f.z=M,f.nx=S,f.ny=b,f.nz=E,f.r=O/L,f.g=D/L,f.b=G/L,f.mark=Z/L,f.u=W/L,f.ao=K(1-z*.55,.25,1),f.part=p,f.bone=a.bones[m()].name,a.paint&&a.paint(f),i.push(x,g,M),s.push(S,b,E),r.push(f.r,f.g,f.b),c.push(K(f.mark,0,1)),l.push(f.u),o.push(0,0,0,f.ao),i.length/3-1}},v={};for(let x of a.prims)(v[x.part||"main"]||=[]).push(x);for(let x in v){p=x;let g=Yc(v[x],t),M=x==="main",S=M?a.floor??null:null,b=M?a.lod||[]:[];Hr(g,S,a.parts?.[x]?.res||a.res,null,b,_),b.forEach(E=>Hr(g,S,E.res,E,[],_))}for(let x of a.sheets||[]){let g=i.length/3,M={x:0,y:0,z:0,color:null,mark:0,body:0,skin:null},S=[];for(let b=0;b<=x.nv;b++)for(let E=0;E<=x.nu;E++){let T=E/x.nu,P=b/x.nv,w=.001;x.at(T,P,M);let A=[M.x,M.y,M.z],L=M.color?M.color.slice():[0,0,0],O=M.body,D=M.mark;n.fill(0);for(let[k,X]of M.skin)n[t[k]]+=Math.max(0,X);m();let G=h[h.length-4],Z=T>.5?-w:w,W=P>.5?-w:w;x.at(T+Z,P,M);let z=[(M.x-A[0])/Z,(M.y-A[1])/Z,(M.z-A[2])/Z];x.at(T,P+W,M);let C=[(M.x-A[0])/W,(M.y-A[1])/W,(M.z-A[2])/W],N=[z[1]*C[2]-z[2]*C[1],z[2]*C[0]-z[0]*C[2],z[0]*C[1]-z[1]*C[0]],B=Math.hypot(...N);N=B>1e-9?N.map(k=>k/B):[0,0,0],S.push(B>1e-9),x.paint&&(f.x=A[0],f.y=A[1],f.z=A[2],f.nx=N[0],f.ny=N[1],f.nz=N[2],f.u=O,f.part="main",f.bone=a.bones[G].name,f.mark=0,a.paint(f),L[0]=f.r,L[1]=f.g,L[2]=f.b,D=K(f.mark,0,1)),i.push(...A),s.push(...N),r.push(...L),c.push(D),l.push(O),o.push(x.kind,T,P,1)}S.forEach((b,E)=>{if(b)return;let T=E%(x.nu+1),P=E/(x.nu+1)|0,w=g+P*(x.nu+1)+K(T+(T?-1:1),0,x.nu);for(let A=0;A<3;A++)s[(g+E)*3+A]=s[w*3+A]||(A===1?1:0)});for(let b=0;b<x.nv;b++)for(let E=0;E<x.nu;E++){let T=g+b*(x.nu+1)+E,P=T+x.nu+1;d.push(T,T+1,P+1,T,P+1,P)}}for(let x of a.bits||[]){let g=x.sides||6,M=x.rings||4,S=i.length/3,b=x.b.map((O,D)=>O-x.a[D]),E=Math.hypot(...b),T=b.map(O=>O/E),P=x.bend||[0,0,0],w=Math.abs(T[1])<.9?[T[2],0,-T[0]]:[1,0,0],A=Math.hypot(...w);w=w.map(O=>O/A);let L=[T[1]*w[2]-T[2]*w[1],T[2]*w[0]-T[0]*w[2],T[0]*w[1]-T[1]*w[0]];for(let O=0;O<=M;O++){let D=O/M,G=x.r*(x.round?Math.sqrt(Math.max(0,1-D*D)):(1-D)**.75),Z=D*D;for(let W=0;W<g;W++){let z=W/g*Math.PI*2,C=Math.cos(z),N=Math.sin(z),B=[0,1,2].map(H=>w[H]*C+L[H]*N*(x.flat??1)+T[H]*(x.round?D:.25)),k=Math.hypot(...B),X=.75+.25*D;for(let H=0;H<3;H++)i.push(x.a[H]+b[H]*D+P[H]*Z+(w[H]*C+L[H]*N*(x.flat??1))*G),s.push(B[H]/k),r.push(x.color[H]*X);c.push(0),l.push(x.u??.5),o.push(0,0,0,1),h.push(t[x.bone],0,0,0),u.push(1,0,0,0)}}for(let O=0;O<M;O++)for(let D=0;D<g;D++){let G=S+O*g+D,Z=S+O*g+(D+1)%g;d.push(G,Z,G+g),O<M-1&&d.push(Z,Z+g,G+g)}}let y=new wt;return y.setAttribute("position",new rt(i,3)),y.setAttribute("normal",new rt(s,3)),y.setAttribute("color",new rt(r,3)),y.setAttribute("mark",new rt(c,1)),y.setAttribute("body",new rt(l,1)),y.setAttribute("skAux",new rt(o,4)),y.setAttribute("skinIndex",new Kt(h,4)),y.setAttribute("skinWeight",new rt(u,4)),y.setIndex(d),y.computeBoundingSphere(),y.computeBoundingBox(),{geometry:y,bones:a.bones}}function Vr(){let e=Ft(90125),n=[],i=new Float32Array(256*256),s=new Uint8Array(256*256*4);for(let o=0;o<400;o++)n.push(e()*.8+.1,e()*.8+.1,.75+e()*.5);for(let o=0;o<256;o++)for(let h=0;h<256;h++){let u=h/256*20,d=o/256*20,p=Math.floor(u),f=Math.floor(d),m=9,_=9;for(let v=-1;v<2;v++)for(let y=-1;y<2;y++){let x=((f+v+20)%20*20+(p+y+20)%20)*3,g=Math.hypot(p+y+n[x]-u,f+v+n[x+1]-d)*n[x+2];g<m?(_=m,m=g):g<_&&(_=g)}i[o*256+h]=I(0,.42,_-m)*(.75+.25*(1-m))}let r=8,c=Array.from({length:r*r},e),l=(o,h,u)=>{let d=o*u,p=h*u,f=Math.floor(d),m=Math.floor(p),_=I(0,1,d-f),v=I(0,1,p-m),y=(x,g)=>c[(g%u+u)%u%r*r+(x%u+u)%u%r];return(y(f,m)*(1-_)+y(f+1,m)*_)*(1-v)+(y(f,m+1)*(1-_)+y(f+1,m+1)*_)*v};for(let o=0;o<256;o++)for(let h=0;h<256;h++){let u=(o*256+h)*4,d=p=>(p+256)%256;s[u]=K(128+(i[o*256+d(h+1)]-i[o*256+d(h-1)])*260,0,255),s[u+1]=K(128+(i[d(o+1)*256+h]-i[d(o-1)*256+h])*260,0,255),s[u+2]=i[o*256+h]*255,s[u+3]=(l(h/256,o/256,4)*.6+l(h/256,o/256,8)*.4)*255}return s}var R0={uSunDir:{value:new R(.3,.5,.8).normalize()},uSunCol:{value:new at(3,2.6,2)},uSkyHor:{value:new at(.5,.6,.8)},uDusk:{value:0},uNight:{value:0},uTime:{value:0}},Jc=`
uniform highp float gK; uniform highp vec4 gHeart; uniform highp float gFreq;
highp float gh(highp vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
highp float gn(highp vec3 p){ highp vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }
highp float gField(highp vec3 p){ return .42 * gn(p * gFreq + 7.) + .18 * gn(p * gFreq * 2.7 + 3.) + .4 * min(1., distance(p, gHeart.xyz) * gHeart.w); }
highp float gEdge(){ return mix(.06, .96, gK); }`;var C0=Jc+`
varying highp vec3 gP; varying vec4 gM; varying vec3 gR; uniform vec3 gLake;
void main(){ if (gM.z < .12 || (gK < 1. && gField(gP) > gEdge() + .004)) discard; gl_FragColor = vec4(0.); }`;function hi(a){let t=Gr(a),e=Gr({...a,res:a.res*2.1,lod:[],parts:Object.fromEntries(Object.entries(a.parts||{}).map(([c,l])=>[c,{...l,res:(l.res||a.res)*1.8}]))}).geometry,n=t.geometry,i=n.attributes.position.count,s=new wt,r=new wt;for(let c in n.attributes){let l=n.attributes[c],o=e.attributes[c],h=new l.array.constructor(l.array.length+o.array.length);h.set(l.array),h.set(o.array,l.array.length);let u=new St(h,l.itemSize);s.setAttribute(c,u),r.setAttribute(c,u)}return s.setIndex(n.index),r.setIndex(Array.from(e.index.array,c=>c+i)),s.boundingSphere=r.boundingSphere=n.boundingSphere,s.boundingBox=r.boundingBox=n.boundingBox,{geometry:s,light:r}}qe();var Q=a=>[a>>16&255,a>>8&255,a&255].map(t=>(t/=255,t<=.04045?t/12.92:((t+.055)/1.055)**2.4)),$=(a,t,e)=>[a[0]+(t[0]-a[0])*e,a[1]+(t[1]-a[1])*e,a[2]+(t[2]-a[2])*e],Ls=(a,t,e,n,i)=>a.map((s,r)=>.5*(2*t[r]+(e[r]-a[r])*i+(2*a[r]-5*t[r]+4*e[r]-n[r])*i*i+(3*t[r]-a[r]-3*e[r]+n[r])*i*i*i));function ve(a,t,e={}){let n=[],i=e.n||3,s=r=>a[K(r,0,a.length-1)];for(let r=0;r<a.length-1;r++)for(let c=0;c<i;c++){let l=Ls(s(r-1),s(r),s(r+1),s(r+2),c/i),o=Ls(s(r-1),s(r),s(r+1),s(r+2),(c+1)/i);n.push({type:"capsule",a:l.slice(0,3),b:o.slice(0,3),r1:Math.max(l[3],.003),r2:Math.max(o[3],.003),u:[l[4],o[4]],bone:t[r],k:e.k??.05,sx:e.sx,w:e.w&&e.w(r),part:e.part,mark:e.mark})}return n}var j=(a,t,e,n,i,s,r,c)=>({type:"capsule",bone:a,a:t,b:e,r1:n,r2:i,k:s,u:r,...c}),At=(a,t,e,n,i,s,r,c)=>({type:"ellipsoid",bone:a,a:t,b:e,r1:n,r2:i,k:s,u:r,...c}),ut=(a,t,e,n,i,s)=>({type:"ellipsoid",bone:a,a:t,r:e,k:n,u:i,...s}),Wr=a=>a.replace(/^(F|B)L/,"$1R").replace(/^wingL/,"wingR"),Is=a=>a&&[-a[0],a[1],a[2]],jt=a=>a.flatMap(t=>[t,{...t,a:Is(t.a),b:Is(t.b),bend:Is(t.bend),bone:Wr(t.bone)}]),Xr=a=>a.flatMap(t=>[t,{...t,at(e,n,i){t.at(e,t.kind?n:1-n,i),i.x=-i.x,i.skin=i.skin.map(([s,r])=>[Wr(s),r])}}]),Ds=a=>a.map(([t,e,...n])=>({name:t,parent:e,pos:n})),Ns=(a,t)=>{let e=Math.cos(t),n=Math.sin(t);return(i,s,r)=>[i+a[0],a[1]+s*e-r*n,a[2]+s*n+r*e]},Qt=(a,t)=>{let e=a.length-1,n=Math.min(Math.floor(t*e),e-1),i=s=>a[K(s,0,e)];return Ls(i(n-1),i(n),i(n+1),i(n+2),t*e-n)},_e=(a,t,e,n,i,s)=>({kind:0,nu:t,nv:e,at(r,c,l){let o=Qt(a,r),h=Qt(a,Math.max(0,r-.01)),u=Qt(a,Math.min(1,r+.01)),d=[u[0]-h[0],u[1]-h[1],u[2]-h[2]],p=Math.hypot(...d);d=d.map(g=>g/p);let f=Math.hypot(d[0],d[2])||1,m=[d[2]/f,0,-d[0]/f],_=[d[1]*m[2]-d[2]*m[1],d[2]*m[0]-d[0]*m[2],d[0]*m[1]-d[1]*m[0]],v=c*Math.PI*2,y=Math.cos(v)*o[3],x=Math.sin(v)*o[3];l.x=o[0]+m[0]*y-_[0]*x,l.y=o[1]-_[1]*x,l.z=o[2]+m[2]*y-_[2]*x,l.color=i(r),l.mark=0,l.body=s(r),l.skin=n(r)}}),qr=(a,t,e,n,i)=>{let s=Array.from({length:6},(c,l)=>Qt(a,U(t,1,l/5))),r=a.length-1;return{..._e(s,e,n,c=>{let l=U(t,1,c)*r,o=Math.min(Math.floor(l),r-1),h=l-o,u=h<.5?Math.max(0,o-1):Math.min(r-1,o+1),d=.5*(1-I(0,.3,Math.min(h,1-h)));return[[i[o],1-d],[i[u],u===o?0:d]]},()=>null,c=>Qt(s,c)[4]),paint:!0}},Kc=(a,t,e,n,i)=>({kind:0,nu:t,nv:e,paint:!0,at(s,r,c){let l=Qt(a,s),o=Qt(a,Math.max(0,s-.01)),h=Qt(a,Math.min(1,s+.01)),u=Math.hypot(h[1]-o[1],h[2]-o[2]),d=(h[1]-o[1])/u,p=(h[2]-o[2])/u,f=r*Math.PI*2,m=Math.cos(f)*l[3],_=Math.sin(f)*l[4];c.x=l[0]+m,c.y=l[1]-p*_,c.z=l[2]+d*_,c.color=null,c.mark=0,c.body=i(s),c.skin=[[n,1]]}}),ui=(a,t)=>{a.r=t[0],a.g=t[1],a.b=t[2]},Yr=(()=>{let a=Q(3107448),t=Q(5937810),e=Q(15323039),n=Q(1916752),i=Q(13208156),s=Q(9259596),r={head:[0,10.62,6.1]},c=Ns(r.head,.2),l=(m,_,v)=>c(m,_,v),o=[[0,5.25,2.75,1,.5],[0,6.35,3.62,.7,.58],[0,7.5,4.18,.54,.66],[0,8.6,4.52,.44,.74],[0,9.55,4.86,.37,.81],[0,10.25,5.36,.32,.87],[0,10.6,6.05,.3,.92]],h=[[0,4.4,-2.9,.98,.32],[0,3.98,-4.6,.68,.26],[0,3.42,-6.4,.46,.2],[0,2.95,-8.3,.3,.13],[0,2.78,-10.2,.185,.07],[0,3.1,-12.7,.05,0]],d=[...ve([[0,4.4,-2.9,.98,.32],[0,4.5,-1.9,1.24,.36],[0,4.5,-.7,1.43,.4],[0,4.6,.6,1.5,.44],[0,4.85,1.75,1.36,.47],[0,5.25,2.75,1,.5]],["hips","spine1","spine2","chest","chest"],{sx:.82,k:.3,n:2,w:()=>1.1}),ut("spine2",[0,3.95,.15],[.98,1.02,1.75],.5,.43),ut("hips",[0,5.1,-1.75],[.6,.72,1],.5,.36),ut("chest",[0,5.55,1.9],[.5,.62,.95],.5,.47),j("chest",[0,4,2.35],[0,3.7,1.5],.55,.6,.6,.48),...ve(o,["neck1","neck2","neck3","neck4","neck5","neck6"],{sx:.86,k:.12,n:3}),j("neck1",[0,4.75,3],[0,6.2,3.95],.55,.3,.45,.54),j("neck2",[0,6.2,3.95],[0,7.7,4.5],.3,.2,.3,.62),...ve(h,["tail1","tail2","tail3","tail4","tail5"],{k:.12,n:3}).slice(0,-5),...jt([j("BLUp",[.72,4.35,-1.95],[1,2.35,-1.5],.8,.44,.5,.36,{w:.75}),At("BLUp",[.95,4.9,-1.75],[1.08,2.2,-1.2],.42,.62,.35,.36,{w:.6}),At("BLUp",[.72,4.3,-2.85],[.98,2.2,-1.85],.4,.48,.45,.35,{w:.6}),j("hips",[.42,4.1,-2.4],[.3,3.9,-4.3],.52,.25,.5,.31),j("BLLo",[1,2.35,-1.5],[1,.75,-1.85],.43,.3,.18,.35),At("BLLo",[1.03,2.55,-1.75],[1,.95,-1.98],.32,.3,.25,.35),ut("BLLo",[1.02,2.3,-1.18],[.25,.28,.2],.25,.35),j("BLFt",[1,.75,-1.85],[1.02,.3,-1.72],.31,.4,.15,.34),ut("BLFt",[1.03,.16,-1.6],[.47,.3,.56],.2,.34),At("chest",[.8,5.75,1.35],[.98,3.9,2.1],.32,.55,.45,.47),j("FLUp",[.85,4.5,1.95],[1.05,2.6,1.5],.62,.38,.45,.47,{w:.65}),At("FLUp",[.98,4.75,2.2],[1.1,2.9,1.8],.34,.42,.35,.47,{w:.55}),At("FLUp",[.95,4.1,1.2],[1.05,2.4,1.25],.3,.36,.35,.46,{w:.5}),j("FLLo",[1.05,2.6,1.5],[1.03,.85,1.72],.37,.255,.18,.46),At("FLLo",[1.09,2.75,1.65],[1.05,1.2,1.78],.28,.27,.2,.46),j("FLFt",[1.03,.85,1.72],[1.03,.3,1.8],.27,.35,.14,.46),ut("FLFt",[1.04,.15,1.86],[.41,.28,.44],.18,.46)]),ut("head",l(0,.1,.16),[.27,.27,.36],.14,.95),j("head",l(0,.21,.3),l(0,.05,.86),.15,.12,.14,.97),j("head",l(0,.06,.42),l(0,-.02,.98),.19,.15,.12,1,{sx:1.22}),ut("head",l(0,-.02,1.02),[.215,.125,.16],.08,1),...jt([ut("head",l(.17,.21,.33),[.09,.065,.17],.09,.95),ut("head",l(.17,-.08,.1),[.12,.19,.2],.12,.94),ut("head",l(.235,.115,.36),[.075,.085,.1],.05,.96,{sub:!0}),ut("head",l(.1,.135,.86),[.026,.024,.045],.035,1,{sub:!0})]),j("jaw",l(0,-.14,.1),l(0,-.17,.55),.13,.115,.08,.96,{part:"jaw",sx:1.3}),j("jaw",l(0,-.17,.55),l(0,-.155,1),.115,.09,.08,1,{part:"jaw",sx:1.45}),ut("jaw",l(0,-.15,1.04),[.18,.085,.13],.06,1,{part:"jaw"})],p=Q(3881536),f=jt([...[[-.26,.42,.11],[.02,.52,.13],[.28,.4,.11]].map(([m,_,v])=>({a:[1.03+m*.9,.16,-1.6+_*.72],b:[1.03+m*1.35,.06,-1.6+_*1.28],r:v,round:1,flat:.8,bone:"BLFt",color:p,u:.34})),...[[-.24,.32,.09],[.02,.4,.11],[.25,.3,.09]].map(([m,_,v])=>({a:[1.04+m*.9,.15,1.86+_*.72],b:[1.04+m*1.35,.06,1.86+_*1.28],r:v,round:1,flat:.8,bone:"FLFt",color:p,u:.46}))]);return{name:"longneck",height:11,floor:0,res:.136,ao:.5,prims:d,bits:f,sheets:[qr(h,.63,20,10,["tail1","tail2","tail3","tail4","tail5"])],lod:[{c:l(0,0,.5),r:.86,res:.05}],parts:{jaw:{res:.05}},bones:Ds([["root",null,0,0,0],["hips","root",0,4.4,-2.2],["spine1","hips",0,4.5,-1.2],["spine2","spine1",0,4.55,.1],["chest","spine2",0,4.75,1.3],...o.slice(0,6).map((m,_)=>["neck"+(_+1),_?"neck"+_:"chest",m[0],m[1],m[2]]),["head","neck6",...r.head],["jaw","head",...l(0,-.08,.08)],...h.slice(0,5).map((m,_)=>["tail"+(_+1),_?"tail"+_:"hips",m[0],m[1],m[2]]),...[1,-1].flatMap(m=>{let _=m>0?"L":"R";return[["F"+_+"Up","chest",.85*m,4.5,1.95],["F"+_+"Lo","F"+_+"Up",1.05*m,2.6,1.5],["F"+_+"Ft","F"+_+"Lo",1.03*m,.85,1.72],["B"+_+"Up","hips",.72*m,4.35,-1.95],["B"+_+"Lo","B"+_+"Up",1*m,2.35,-1.5],["B"+_+"Ft","B"+_+"Lo",1*m,.75,-1.85]]})]),eye:{pos:[.2,l(0,.125,.36)[1]-r.head[1],l(0,.125,.36)[2]-r.head[2]],r:.085,dir:[1,.05,.38],iris:Q(15245626),lid:Q(311e4),lidOpen:.78},look:{scale:1.25,bump:.8,stripes:34,width:.3,spots:1,rough:.74,glow:[.12,1.05,.95],ink:Q(1526359),sss:[1,.42,.2],fill:.34},paint(m){let _=/^[FB][LR]/.test(m.bone),v=m.ny,y=I(-.75,.55,v+(_?.15*I(1,4,m.y)-.1:0)),x=y<.5?$(e,t,y*2):$(t,a,y*2-1);if(_&&(x=$($(t,e,.18),x,I(1.6,4.4,m.y)),x=$(n,x,I(.1,1.5,m.y))),m.part==="jaw"&&(x=$(e,t,.12),v>.55&&(x=s)),/head/.test(m.bone)){let g=I(-.7,-.95,v)*I(.92,.96,m.u);x=$(x,i,.3*I(.95,1,m.u)),x=$(x,s,g)}x=$(x,i,.28*Math.exp(-(((m.u-.56)/.07)**2))*I(.3,-.5,v)),ui(m,x),m.mark=I(-.25,.15,v)*I(.985,.9,v)*(_?I(2.6,4.2,m.y):1)*I(.95,.9,m.u)*(m.part==="jaw"?0:1)}}})(),Zr=(()=>{let a=Q(15885868),t=Q(16757070),e=Q(16774102),n=Q(3810406),i=Q(9071218),s=Q(1620413),r=Q(9319584),c=Q(8008248),l={head:[0,1.6,.72]},o=Ns(l.head,.12),h=[[0,1.2,.42,.15,.55],[0,1.4,.585,.092,.68],[0,1.61,.7,.07,.82]],u=[[0,1.12,-.3,.135,.32],[0,1.13,-.68,.082,.2],[0,1.18,-1.06,.05,.1],[0,1.25,-1.5,.018,0]],p=[...ve([[0,1.12,-.3,.135,.32],[0,1.11,-.1,.172,.38],[0,1.1,.08,.182,.43],[0,1.12,.25,.185,.48],[0,1.2,.42,.15,.55]],["hips","spine1","spine2","chest"],{sx:.8,k:.05,n:2,w:()=>.13}),ut("chest",[0,1.04,.3],[.115,.13,.2],.07,.5),...ve(h,["neck1","neck2"],{sx:.88,k:.04,n:3}),...ve(u,["tail1","tail2","tail3"],{k:.03,n:3}).slice(0,-4),...jt([j("BLUp",[.1,1.08,-.08],[.155,.73,.13],.13,.062,.07,.38,{w:.1}),At("BLUp",[.12,1.2,-.06],[.165,.69,.15],.072,.125,.05,.38,{w:.09}),At("BLUp",[.11,1.1,-.24],[.15,.72,.06],.06,.085,.06,.37,{w:.09}),j("BLLo",[.155,.73,.13],[.151,.47,-.072],.06,.036,.03,.37),At("BLLo",[.155,.77,.09],[.151,.46,-.1],.046,.058,.03,.37),j("BLFt",[.15,.045,-.01],[.15,.02,.15],.027,.017,.02,.36),j("BLFt",[.155,.045,-.01],[.2,.02,.115],.024,.015,.02,.36),j("BLFt",[.145,.045,-.01],[.105,.02,.115],.024,.015,.02,.36),j("chest",[.13,1.14,.4],[.175,.98,.26],.055,.034,.05,.52)]),ut("head",o(0,.035,.035),[.066,.07,.092],.03,.9),j("head",o(0,.025,.09),o(0,-.004,.28),.046,.023,.03,.97,{sx:.92}),j("head",o(0,.05,.1),o(0,.008,.25),.034,.02,.03,.97),j("head",o(0,.045,.07),o(0,.118,-.05),.03,.024,.04,.92,{sx:.6}),...jt([ut("head",o(.036,.066,.08),[.03,.018,.055],.03,.92),ut("head",o(.04,-.012,.03),[.028,.045,.05],.025,.9),ut("head",o(.067,.036,.088),[.02,.027,.03],.02,.92,{sub:!0}),ut("head",o(.024,.022,.262),[.008,.007,.012],.008,1,{sub:!0})]),j("jaw",o(0,-.042,.01),o(0,-.036,.14),.032,.023,.02,.95,{part:"jaw",sx:1.2}),j("jaw",o(0,-.036,.14),o(0,-.03,.27),.023,.014,.02,1,{part:"jaw",sx:1.15})],f=g=>{let M=Math.hypot(...g)||1;return g.map(S=>S/M)},m=[],_=[],v=(g,M,S,b,E,T,P,w,A,L,O,D=1)=>{b=f(b);let G=E[0]*b[0]+E[1]*b[1]+E[2]*b[2];E=f(E.map((W,z)=>W-b[z]*G));let Z=[b[1]*E[2]-b[2]*E[1],b[2]*E[0]-b[0]*E[2],b[0]*E[1]-b[1]*E[0]];g.push({kind:.5,nu:6,nv:2,at(W,z,C){let N=P*Math.sin(Math.PI*(.08+.92*W**.8))**.7*(z-.5)*2,B=-Math.abs(z-.5)*P*.5,k=W*W;C.x=S[0]+b[0]*T*W+E[0]*N+Z[0]*B+w[0]*k,C.y=S[1]+b[1]*T*W+E[1]*N+Z[1]*B+w[1]*k,C.z=S[2]+b[2]*T*W+E[2]*N+Z[2]*B+w[2]*k,C.color=$(A,L,I(.35,.75,W)),C.mark=D,C.body=O,C.skin=Array.isArray(M)?M:[[M,1]]}})};for(let g=0;g<9;g++){let M=g/8,S=U(-.86,-1.46,M),b=U(1.155,1.243,M),E=I(-.95,-1.2,S);v(_,[["tail2",1-E],["tail3",E]],[.03-.02*M,b,S],[U(.55,.2,M),.05,-1],[1,0,.6],U(.2,.4,M),U(.055,.075,M),[0,-.03,0],$(a,r,M),g%2?s:n,U(.14,0,M))}v(m,"tail3",[0,1.25,-1.47],[0,.1,-1],[1,0,0],.42,.045,[0,-.02,0],r,s,0);for(let g=0;g<6;g++){let M=g/5;v(_,"chest",[U(.19,.165,M),U(.99,.925,M),U(.25,.46,M)],[.35,U(-.25,-.55,M),-1],[.25,1,0],U(.13,.2,M),.024,[0,-.02,0],a,g%2?s:n,.52,.5)}for(let g=0;g<6;g++){let M=g/5,S=o(0,U(.115,.055,M),U(.05,-.075,M));v(m,"head",S,[0,U(1.1,.35,M),-1],[0,1,.6],U(.17,.13,M)+.05*Math.sin(M*3.1),.023,[0,-.02-.03*M,0],g%2?s:r,g%2?n:s,.97)}_.push(_e([[.176,1,.235,.03],[.17,.965,.33,.033],[.15,.93,.47,.02],[.14,.88,.515,.021],[.135,.845,.535,.012]],9,7,()=>[["chest",1]],g=>$(t,i,I(.1,.7,g)),()=>.52)),_.push(_e([[.153,.6,.03,.036],[.1505,.45,-.088,.034],[.15,.375,-.147,.034],[.15,.3,-.12,.027],[.15,.17,-.06,.026],[.15,.05,-.005,.034]],14,7,g=>{let M=I(.28,.52,g);return[["BLLo",1-M],["BLFt",M]]},g=>$($(a,t,.6),i,I(0,.32,g)),()=>.36));let y=Q(1709600),x=[[.15,.15,0],[.2,.115,.35],[.105,.115,-.35]];return{name:"runner",height:1.9,floor:0,res:.043,ao:.08,prims:p,sheets:[...Xr(_),...m,qr(u,.5,12,8,["tail1","tail2","tail3"])],bits:jt([...x.map(([g,M,S])=>({a:[g,.024,M-.005],b:[g+S*.04,.012,M+.05],r:.013,bone:"BLFt",color:y,sides:5,rings:3,bend:[0,-.01,0]})),{a:[.128,.07,0],b:[.112,.11,.055],r:.013,bone:"BLFt",color:y,sides:5,rings:3,bend:[0,-.03,.02]},...[-.012,.002,.014].map(g=>({a:[.135+g,.85,.53],b:[.133+g*1.6,.8,.555],r:.008,bone:"chest",color:y,sides:4,rings:2,bend:[0,0,-.012]}))]),lod:[{c:o(0,.02,.12),r:.2,res:.018},{c:[.15,.03,.04],r:.13,res:.025},{c:[-.15,.03,.04],r:.13,res:.025}],parts:{jaw:{res:.0175}},bones:Ds([["root",null,0,0,0],["hips","root",0,1.11,-.12],["spine1","hips",0,1.1,.02],["spine2","spine1",0,1.11,.15],["chest","spine2",0,1.14,.3],["neck1","chest",0,1.2,.42],["neck2","neck1",0,1.4,.585],["head","neck2",...l.head],["jaw","head",...o(0,-.03,.01)],["tail1","hips",0,1.12,-.3],["tail2","tail1",0,1.13,-.68],["tail3","tail2",0,1.18,-1.06],...[1,-1].flatMap(g=>{let M=g>0?"BL":"BR";return[[M+"Up","hips",.1*g,1.08,-.08],[M+"Lo",M+"Up",.155*g,.73,.13],[M+"Ft",M+"Lo",.15*g,.37,-.15]]})]),eye:{pos:[.05,o(0,.036,.088)[1]-l.head[1],o(0,.036,.088)[2]-l.head[2]],r:.029,dir:[1,.06,.45],iris:Q(15906092),lid:Q(9058858),lidOpen:.5},look:{scale:5.5,bump:.45,stripes:26,width:.34,spots:0,rough:.7,glow:[1.3,.62,.14],ink:n,sss:[1,.4,.2],sheets:!0,fill:.62},paint(g){let M=/^B[LR]/.test(g.bone),S=I(-.45,.75,g.ny+(M?.25:0)),b=S<.5?$(e,t,S*2):$(t,a,S*2-1);if(M&&(b=$(i,b,I(.42,.62,g.y))),/head|jaw/.test(g.bone)){let E=g.z-l.head[2];b=$(b,e,.7*I(.02,-.02,g.y-(l.head[1]-.005-E*.12))),b=$(b,n,I(.17,.3,E)*.8),b=$(b,s,.85*Math.exp(-(((E-.07)/.05)**2)-((g.y-l.head[1]-.025)/.035)**2)),(g.part==="jaw"&&g.ny>.55||g.part==="main"&&g.ny<-.75&&E>.08)&&(b=c)}g.bone==="chest"&&Math.abs(g.x)>.12&&g.y<.97&&(b=$(b,i,.7)),ui(g,b),g.mark=I(0,.4,g.ny)*(M?I(.7,.9,g.y):1)*I(.88,.84,g.u)}}})(),Jr=(()=>{let a=Q(3814512),t=Q(8018586),e=Q(15981764),n=Q(15764042),i=Q(13124458),s=Q(15774554),r=Q(1972796),c=Q(9056320),l={head:[0,.5,1.62]},o=Ns(l.head,.1),h=[1.3,.3,.02],u=[2.55,.42,.62],d=[.2,.16,.42],p=[5.5,.12,-1.35],f=[.34,-.04,-1.62],m=[[0,.1,.55,.24,.5],[0,.26,1.02,.165,.64],[0,.48,1.55,.14,.78]],_=[[0,-.02,-.95,.09,.1],[0,0,-.6,.2,.2],[0,.02,-.2,.27,.3],[0,.06,.2,.31,.4],[0,.1,.55,.24,.5]],v=[[...u,.1,.4],[3.55,.43,.3,.068,.3],[4.6,.3,-.42,.045,.2],[...p,.014,.1]],y=[...ve(_,["hips","spine1","spine2","chest"],{sx:.95,k:.08,n:2,w:()=>.25}),ut("chest",[0,-.08,.3],[.25,.2,.45],.12,.42),...ve(m,["neck1","neck2"],{sx:.85,k:.06,n:3}),...jt([At("chest",[.04,.02,.15],[.5,.22,.42],.14,.2,.12,.42),j("wingL1",d,h,.125,.08,.08,.42,{w:.14}),At("wingL1",[.2,.2,.4],[1.05,.3,.1],.095,.12,.06,.42,{w:.14}),j("BLUp",[.13,-.02,-.68],[.27,-.05,-1.15],.11,.058,.08,.2,{w:.1}),At("BLUp",[.13,0,-.6],[.27,-.04,-1.1],.08,.1,.06,.2,{w:.1}),j("BLLo",[.25,-.045,-1.1],[.29,-.045,-1.28],.062,.045,.03,.14)]),ut("head",o(0,.03,.1),[.135,.16,.26],.08,.85),j("head",o(0,.03,.25),o(0,-.02,1.55),.115,.021,.09,1,{sx:.72}),At("head",o(0,.05,.4),o(0,.3,-.3),.085,.17,.1,.88),...jt([ut("head",o(.095,.1,.16),[.035,.028,.1],.04,.86),ut("head",o(.125,.045,.19),[.045,.052,.06],.03,.87,{sub:!0}),ut("head",o(.03,.055,.62),[.014,.014,.07],.02,1,{sub:!0})]),j("jaw",o(0,-.075,.06),o(0,-.075,.4),.075,.055,.05,.92,{part:"jaw",sx:1.05}),j("jaw",o(0,-.075,.4),o(0,-.055,1.46),.055,.02,.05,1,{part:"jaw",sx:.8}),j("jaw",o(0,-.09,.15),o(0,-.13,.5),.05,.02,.06,.95,{part:"jaw",sx:.6})],x=w=>w<.2?[0,1,2].map(A=>U(d[A],h[A],w/.2)):w<.44?[0,1,2].map(A=>U(h[A],u[A],(w-.2)/.24)):Qt(v,(w-.44)/.56).slice(0,3),g=w=>{let A=1-(1-w)**1.25,L=U(f[0],p[0],w**1.02),O=U(f[2],p[2],w)+.95*Math.sin(Math.PI*Math.min(1,w*1.02))**.9*(1-.45*w),D=U(f[1],p[1],A);return[L,D+.05*Math.sin(Math.PI*w),Math.min(O,1)]},M=(w,A,L,O)=>I(L-O-.05*A,L+O+.1*A,w),S=w=>()=>[[w,1]],b=w=>()=>w,E=$(a,r,.5),T=Xr([_e([[.95,.26,.13,.08],[...h,.098],[1.75,.345,.24,.1],[2.2,.385,.45,.078],[...u,.085]],16,8,w=>{let A=I(.14,.36,w);return[["wingL1",1-A],["wingL2",A]]},w=>$(a,r,.3*w),b(.41)),_e([[2.35,.395,.5,.05],[2.5,.425,.64,.1],...v.slice(1).map(w=>w.slice(0,4))],22,8,w=>{let A=I(.12,.3,w);return[["wingL2",1-A],["wingL3",A]]},w=>$(a,r,.3+.6*w),w=>U(.4,.1,w)),...[[-.06,.8],[.02,.83],[.09,.78]].map(([w,A])=>_e([[2.5+w*.4,.4,.6,.035],[2.56+w,.4,.74,.026],[2.6+w*1.3,.36,A+.06,.02]],4,6,S("wingL2"),b(E),b(.4))),_e([[.26,-.05,-1.1,.05],[.3,-.045,-1.36,.05],[...f,.034]],6,7,S("BLLo"),b(E),b(.14)),...[-1,0,1].map(w=>_e([[.335,-.04,-1.6,.034],[.35+w*.02,-.035,-1.75,.024],[.36+w*.05,-.03,-1.92,.015]],4,5,S("BLFt"),b(E),b(.1))),{kind:1,nu:44,nv:10,at(w,A,L){let O=x(w),D=g(w),G=Math.sin(Math.PI*A)*.17*Math.sin(Math.PI*K(w*.9+.08,0,1));L.x=U(O[0],D[0],A)-.1*Math.sin(Math.PI*A)*(1-w)*I(0,.15,w),L.y=U(O[1],D[1],A)+G,L.z=U(O[2],D[2],A);let Z=I(.8,1,A),W=I(.16,0,w);L.color=$($($(i,n,I(.05,.7,A)),t,W*.7),r,.55*Z+.3*I(.75,1,w)),L.mark=1,L.body=U(.42,.08,w);let z=M(w,A,.2,.06),C=M(w,A,.44,.06),N=I(.2,0,w)*I(.05,.35,A),B=N*I(.5,.8,A),k=I(.75,1,A),X=1-N,H=I(.06,0,w)*(1-N);L.skin=[["chest",H*X+N*(1-B)*I(.35,.1,A)],["hips",N*(1-B)*I(.1,.35,A)],["BLUp",B*(1-k)],["BLLo",B*k],["wingL1",X*(1-H)*(1-z)],["wingL2",X*z*(1-C)],["wingL3",X*z*C]]}},{kind:1,nu:12,nv:3,at(w,A,L){let O=x(w*.44),D=[.16,.16,.72],G=(w<.5,0),Z=[U(D[0],2.6,w),U(D[1],.4,w)+.02*Math.sin(Math.PI*w),U(D[2],.8,w)-.16*Math.sin(Math.PI*w)+G];L.x=U(O[0],Z[0],A),L.y=U(O[1],Z[1],A)+.03*Math.sin(Math.PI*A),L.z=U(O[2],Z[2],A),L.color=$(i,t,.35+.4*A),L.mark=0,L.body=.42;let W=M(w*.44,0,.2,.07),z=I(.25,0,w);L.skin=[["chest",z],["wingL1",(1-z)*(1-W)],["wingL2",(1-z)*W]]}},{kind:1,nu:3,nv:5,at(w,A,L){let O=U(-.7,-1.5,A),D=U(.13,.335,A);L.x=U(0,D,w),L.y=U(-.02,-.045,A)+.03*Math.sin(w*3.14),L.z=U(U(-.75,-1.12,A),O,w),L.color=$(i,t,.5),L.mark=0,L.body=.12,L.skin=[["hips",1-w],["BLUp",w*(1-I(.4,.8,A))],["BLLo",w*I(.4,.8,A)]]}}]);T.push(Kc([[...o(0,.02,.5),.03,.02],[...o(0,.13,.2),.06,.17],[...o(0,.3,-.2),.052,.215],[...o(0,.46,-.62),.036,.16],[...o(0,.55,-1.02),.012,.012]],16,10,"head",w=>U(.86,.99,w)));let P=Q(1512223);return{name:"flyer",height:1.4,res:.068,ao:.15,prims:y,sheets:T,bits:jt([...[[-.06,.8],[.02,.83],[.09,.78]].map(([w,A])=>({a:[2.6+w*1.3,.36,A+.05],b:[2.61+w*1.6,.3,A+.17],r:.026,bone:"wingL2",color:P,sides:5,rings:3,bend:[0,-.05,0]})),...[-.05,0,.05].map(w=>({a:[.36+w,-.03,-1.9],b:[.36+w*1.3,-.05,-2],r:.016,bone:"BLFt",color:P,sides:4,rings:2}))]),lod:[{c:o(0,.05,.12),r:.42,res:.042},{c:o(0,0,1.03),r:.6,res:.028}],parts:{jaw:{res:.03}},bones:Ds([["root",null,0,0,0],["hips","root",0,0,-.6],["spine1","hips",0,.02,-.3],["spine2","spine1",0,.05,0],["chest","spine2",0,.08,.3],["neck1","chest",0,.1,.55],["neck2","neck1",0,.26,1.02],["head","neck2",...l.head],["jaw","head",...o(0,-.05,.06)],...[1,-1].flatMap(w=>{let A=w>0?"L":"R",L=O=>[O[0]*w,O[1],O[2]];return[["wing"+A+"1","chest",...L(d)],["wing"+A+"2","wing"+A+"1",...L(h)],["wing"+A+"3","wing"+A+"2",...L(u)],["B"+A+"Up","hips",.13*w,-.02,-.68],["B"+A+"Lo","B"+A+"Up",.27*w,-.05,-1.15],["B"+A+"Ft","B"+A+"Lo",...L(f)]]})]),eye:{pos:[.092,o(0,.045,.19)[1]-l.head[1],o(0,.045,.19)[2]-l.head[2]],r:.05,dir:[1,.04,.42],iris:Q(16106818),lid:Q(3747935),lidOpen:.7},look:{scale:1.6,bump:.6,stripes:16,width:.32,spots:.35,rough:.62,glow:[1,.28,1.1],ink:r,sss:[1,.38,.2],sheets:!0},paint(w){let A=I(-.6,.45,w.ny),L=A<.5?$(e,t,A*2):$(t,a,A*2-1);if(/^wing.3|^B[LR](Lo|Ft)/.test(w.bone)&&(L=$(L,r,.5)),/head|jaw/.test(w.bone)){let O=w.y-l.head[1],D=w.z-l.head[2],G=I(.16,.34,O+Math.max(0,-D)*.15);L=$(L,s,I(.3,.6,D)),L=$(L,i,I(1.1,1.5,D)*.7),L=$(L,$(i,n,I(.1,-.7,D)),G),(w.part==="jaw"&&w.ny>.6||w.part==="main"&&w.ny<-.75&&D>.3)&&(L=c),w.mark=G*.9,ui(w,L);return}ui(w,L),w.mark=I(0,.4,w.ny)*(/^wing|^B/.test(w.bone)?.5:1)}}})();var Us={longneck:()=>hi(Yr),runner:()=>hi(Zr),flyer:()=>hi(Jr),pebble:Vr,trees:zr,leaf:kr,map0:()=>Cs(0),map1:()=>Cs(1),isleTex:Pr,small:Nr,far:Ur,ruins:Fr};for(let a of[0,1])for(let t of["hi","uHi","lo","uLo"])Us[`isle${a}${t}`]=()=>Dr(a,t);var Fs=Promise.resolve();onmessage=async({data:{key:a,ver:t,done:e}})=>{if(e)return await Fs,postMessage({over:!0});try{let n=$t(Us[a]());postMessage({key:a,data:n}),t&&(Fs=Fs.then(()=>_r(t,a,n)).catch(i=>console.warn("[skyward] not saved",a,i)))}catch(n){postMessage({bad:a+": "+(n?.stack||n)})}};postMessage({ready:!0});
