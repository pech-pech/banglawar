// Packed by tools/bundle_game.mjs from src/ and vendor/ (three.js: MIT, see vendor/THREE-LICENSE). Do not edit.
var la=Object.defineProperty;var An=(o,t,e)=>()=>{if(e)throw e[0];try{return o&&(t=o(o=0)),t}catch(n){throw e=[n],n}};var ca=(o,t)=>{for(var e in t)la(o,e,{get:t[e],enumerable:!0})};function ha(o){for(let t=o.length-1;t>=0;--t)if(o[t]>=65535)return!0;return!1}function da(o){return ArrayBuffer.isView(o)&&!(o instanceof DataView)}function $i(o){return document.createElementNS("http://www.w3.org/1999/xhtml",o)}function mr(o){let t=o[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=o[1];e&&e.isStackTrace?o[0]+=" "+e.getLocation():o[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return o}function bt(...o){o=mr(o);let t="THREE."+o.shift();if(Vn)Vn("warn",t,...o);else{let e=o[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...o)}}function pt(...o){o=mr(o);let t="THREE."+o.shift();if(Vn)Vn("error",t,...o);else{let e=o[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...o)}}function be(...o){let t=o.join(" ");t in Gs||(Gs[t]=!0,bt(...o))}function yn(){let o=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Dt[o&255]+Dt[o>>8&255]+Dt[o>>16&255]+Dt[o>>24&255]+"-"+Dt[t&255]+Dt[t>>8&255]+"-"+Dt[t>>16&15|64]+Dt[t>>24&255]+"-"+Dt[e&63|128]+Dt[e>>8&255]+"-"+Dt[e>>16&255]+Dt[e>>24&255]+Dt[n&255]+Dt[n>>8&255]+Dt[n>>16&255]+Dt[n>>24&255]).toLowerCase()}function at(o,t,e){return Math.max(t,Math.min(e,o))}function ma(o,t){return(o%t+t)%t}function yi(o,t,e){return(1-e)*o+e*t}function fs(o){switch(o.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function ga(o,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return o;let e=fs(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(o/e,-1)}function xa(o,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return o;let e=fs(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(o*e)}function _a(){let o={enabled:!0,workingColorSpace:Zi,spaces:{},convert:function(i,s,r){return this.enabled===!1||s===r||!s||!r||(this.spaces[s].transfer===kn&&(i.r=ue(i.r),i.g=ue(i.g),i.b=ue(i.b)),this.spaces[s].primaries!==this.spaces[r].primaries&&(i.applyMatrix3(this.spaces[s].toXYZ),i.applyMatrix3(this.spaces[r].fromXYZ)),this.spaces[r].transfer===kn&&(i.r=Ye(i.r),i.g=Ye(i.g),i.b=Ye(i.b))),i},workingToColorSpace:function(i,s){return this.convert(i,this.workingColorSpace,s)},colorSpaceToWorking:function(i,s){return this.convert(i,s,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===ds?Ji:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,s=this.workingColorSpace){return i.fromArray(this.spaces[s].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,s,r){return i.copy(this.spaces[r].fromXYZ).multiply(this.spaces[s].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return o.define({[Zi]:{primaries:t,whitePoint:n,transfer:Ji,toXYZ:Ws,fromXYZ:Xs,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:$t},outputColorSpaceConfig:{drawingBufferColorSpace:$t}},[$t]:{primaries:t,whitePoint:n,transfer:kn,toXYZ:Ws,fromXYZ:Xs,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:$t}}}),o}function ue(o){return o<.04045?o*.0773993808:Math.pow(o*.9478672986+.0521327014,2.4)}function Ye(o){return o<.0031308?o*12.92:1.055*Math.pow(o,.41666)-.055}function Si(o){return typeof HTMLImageElement<"u"&&o instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&o instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&o instanceof ImageBitmap?Wn.getDataURL(o):o.data?{data:Array.from(o.data),width:o.width,height:o.height,type:o.data.constructor.name}:(bt("Texture: Unable to serialize Texture."),{})}function Ri(o,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?o+(t-o)*6*e:e<1/2?t:e<2/3?o+(t-o)*6*(2/3-e):o}function Ci(o,t,e,n,i){for(let s=0,r=o.length-3;s<=r;s+=3){De.fromArray(o,s);let c=i.x*Math.abs(De.x)+i.y*Math.abs(De.y)+i.z*Math.abs(De.z),l=t.dot(De),a=e.dot(De),h=n.dot(De);if(Math.max(-Math.max(l,a,h),Math.min(l,a,h))>c)return!1}return!0}function ps(){let o=0,t=0,e=0,n=0;function i(s,r,c,l){o=s,t=c,e=-3*s+3*r-2*c-l,n=2*s-2*r+c+l}return{initCatmullRom:function(s,r,c,l,a){i(r,c,a*(c-s),a*(l-r))},initNonuniformCatmullRom:function(s,r,c,l,a,h,f){let d=(r-s)/a-(c-s)/(a+h)+(c-r)/h,p=(c-r)/h-(l-r)/(h+f)+(l-c)/f;d*=h,p*=h,i(r,c,d,p)},calc:function(s){let r=s*s,c=r*s;return o+t*s+e*r+n*c}}}function xr(o){let t={};for(let e in o){t[e]={};for(let n in o[e]){let i=o[e][n];if(er(i))i.isRenderTargetTexture?(bt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(er(i[0])){let s=[];for(let r=0,c=i.length;r<c;r++)s[r]=i[r].clone();t[e][n]=s}else t[e][n]=i.slice();else t[e][n]=i}}return t}function Ut(o){let t={};for(let e=0;e<o.length;e++){let n=xr(o[e]);for(let i in n)t[i]=n[i]}return t}function er(o){return o&&(o.isColor||o.isMatrix3||o.isMatrix4||o.isVector2||o.isVector3||o.isVector4||o.isTexture||o.isQuaternion)}function qe(o,t){return!o||o.constructor===t?o:typeof t.BYTES_PER_ELEMENT=="number"?new t(o):Array.prototype.slice.call(o)}function Un(o){return o!==void 0&&o.inTangents!==void 0&&o.outTangents!==void 0}function _r(o,t,e,n,i){let s=1-o;return s*s*s*t+3*s*s*o*e+3*s*o*o*n+o*o*o*i}function Na(o,t,e,n,i){let s=1-o;return 3*s*s*(e-t)+6*s*o*(n-e)+3*o*o*(i-n)}function Fa(o,t,e,n,i){let s=(o-t)/(i-t);for(let r=0;r<8;r++){let c=_r(s,t,e,n,i)-o;if(Math.abs(c)<1e-10)break;let l=Na(s,t,e,n,i);if(Math.abs(l)<1e-10)break;s=Math.max(0,Math.min(1,s-c/l))}return s}function nr(o,t){for(let e=0,n=o.length;e!==n;e+=2)o[e]+=t}function ir(o,t){for(let e=0,n=o.length;e!==n;e+=2)o[e]*=t}function Wa(){let o=new ArrayBuffer(4),t=new Float32Array(o),e=new Uint32Array(o),n=new Uint32Array(512),i=new Uint32Array(512);for(let l=0;l<256;++l){let a=l-127;a<-27?(n[l]=0,n[l|256]=32768,i[l]=24,i[l|256]=24):a<-14?(n[l]=1024>>-a-14,n[l|256]=1024>>-a-14|32768,i[l]=-a-1,i[l|256]=-a-1):a<=15?(n[l]=a+15<<10,n[l|256]=a+15<<10|32768,i[l]=13,i[l|256]=13):a<128?(n[l]=31744,n[l|256]=64512,i[l]=24,i[l|256]=24):(n[l]=31744,n[l|256]=64512,i[l]=13,i[l|256]=13)}let s=new Uint32Array(2048),r=new Uint32Array(64),c=new Uint32Array(64);for(let l=1;l<1024;++l){let a=l<<13,h=0;for(;(a&8388608)===0;)a<<=1,h-=8388608;a&=-8388609,h+=947912704,s[l]=a|h}for(let l=1024;l<2048;++l)s[l]=939524096+(l-1024<<13);for(let l=1;l<31;++l)r[l]=l<<23;r[31]=1199570944,r[32]=2147483648;for(let l=33;l<63;++l)r[l]=2147483648+(l-32<<23);r[63]=3347054592;for(let l=1;l<64;++l)l!==32&&(c[l]=1024);return{floatView:t,uint32View:e,baseTable:n,shiftTable:i,mantissaTable:s,exponentTable:r,offsetTable:c}}function Xa(o){Math.abs(o)>65504&&bt("DataUtils.toHalfFloat(): Value out of range."),o=at(o,-65504,65504),he.floatView[0]=o;let t=he.uint32View[0],e=t>>23&511;return he.baseTable[e]+((t&8388607)>>he.shiftTable[e])}function qa(o){let t=o>>10;return he.uint32View[0]=he.mantissaTable[he.offsetTable[t]+(o&1023)]+he.exponentTable[t],he.floatView[0]}var sr,rr,ts,ar,oi,es,or,ns,Ui,Oi,Bi,Hn,ki,zi,Hi,Gi,lr,cr,hr,is,ss,rs,as,os,ls,cs,hs,ur,un,cn,Vi,_n,vn,us,dr,li,dn,Gn,Bn,Wi,Xi,qi,Yi,ds,$t,Zi,Ji,kn,zn,fr,pr,hn,Ki,ua,Gs,Vn,fa,Se,Dt,uh,pa,vt,jt,G,Mi,Vs,nt,bi,Ws,Xs,Kt,Be,Wn,va,Xn,ya,wi,Ze,Ne,Pt,ke,ee,Ma,ba,ve,Rn,Wt,qs,Ys,we,qn,Sa,Zs,ze,le,Cn,rn,wa,Ea,Js,Ks,$s,js,Ta,He,Ei,Ti,Ai,fn,gr,ne,Le,gt,Nt,de,ce,ie,Pn,Ge,Ve,We,ye,Me,Ie,an,Ln,In,De,Aa,wt,Dn,Ra,Ft,fe,Yn,mt,Ca,on,Pi,pn,Pa,Jt,Li,Xe,Xt,ln,oe,Nn,Fn,Bt,Ii,La,Ia,Zn,Da,Je,mn,Jn,Kn,Qs,tr,Di,Ni,Fi,gn,Fe,Ee,$n,jn,Qn,ti,qt,Te,ei,ni,ii,xn,Ae,si,ri,vr,ai,Ue,ms,Ua,gs,Oa,Ba,ka,za,Ha,Ga,Va,On,ji,ft,dh,Qi,he,Ke,xs=An(()=>{sr=1,rr=3,ts=0,ar=1,oi=2,es=100,or=204,ns=205,Ui=0,Oi=1,Bi=2,Hn=3,ki=4,zi=5,Hi=6,Gi=7,lr=0,cr=1,hr=2,is=1,ss=2,rs=3,as=4,os=5,ls=6,cs=7,hs=300,ur=302,un=1e3,cn=1001,Vi=1002,_n=1006,vn=1008,us=1009,dr=1015,li=1023,dn=2300,Gn=2301,Bn=2302,Wi=2303,Xi=2400,qi=2401,Yi=2402,ds="",$t="srgb",Zi="srgb-linear",Ji="linear",kn="srgb",zn=7680,fr=519,pr=35044,hn=2e3,Ki=2001;ua={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};typeof Float16Array<"u"&&(ua.Float16Array=Float16Array);Gs={},Vn=null;fa={[Ui]:Ui,[Bi]:Hi,[ki]:ki,[Hn]:zi,[Oi]:Oi,[Hi]:Bi,[Gi]:Gi,[zi]:Hn},Se=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let s=i.indexOf(e);s!==-1&&i.splice(s,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let s=0,r=i.length;s<r;s++)i[s].call(this,t);t.target=null}}},Dt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],uh=Math.PI/180,pa=180/Math.PI;vt=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=at(this.x,t.x,e.x),this.y=at(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=at(this.x,t,e),this.y=at(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(at(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(at(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),s=this.x-t.x,r=this.y-t.y;return this.x=s*n-r*i+t.x,this.y=s*i+r*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},jt=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,s,r,c){let l=n[i+0],a=n[i+1],h=n[i+2],f=n[i+3],d=s[r+0],p=s[r+1],u=s[r+2],m=s[r+3];if(f!==m||l!==d||a!==p||h!==u){let _=l*d+a*p+h*u+f*m;_<0&&(d=-d,p=-p,u=-u,m=-m,_=-_);let v=1-c;if(_<.9995){let M=Math.acos(_),g=Math.sin(M);v=Math.sin(v*M)/g,c=Math.sin(c*M)/g,l=l*v+d*c,a=a*v+p*c,h=h*v+u*c,f=f*v+m*c}else{l=l*v+d*c,a=a*v+p*c,h=h*v+u*c,f=f*v+m*c;let M=1/Math.sqrt(l*l+a*a+h*h+f*f);l*=M,a*=M,h*=M,f*=M}}t[e]=l,t[e+1]=a,t[e+2]=h,t[e+3]=f}static multiplyQuaternionsFlat(t,e,n,i,s,r){let c=n[i],l=n[i+1],a=n[i+2],h=n[i+3],f=s[r],d=s[r+1],p=s[r+2],u=s[r+3];return t[e]=c*u+h*f+l*p-a*d,t[e+1]=l*u+h*d+a*f-c*p,t[e+2]=a*u+h*p+c*d-l*f,t[e+3]=h*u-c*f-l*d-a*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,s=t._z,r=t._order,c=Math.cos,l=Math.sin,a=c(n/2),h=c(i/2),f=c(s/2),d=l(n/2),p=l(i/2),u=l(s/2);switch(r){case"XYZ":this._x=d*h*f+a*p*u,this._y=a*p*f-d*h*u,this._z=a*h*u+d*p*f,this._w=a*h*f-d*p*u;break;case"YXZ":this._x=d*h*f+a*p*u,this._y=a*p*f-d*h*u,this._z=a*h*u-d*p*f,this._w=a*h*f+d*p*u;break;case"ZXY":this._x=d*h*f-a*p*u,this._y=a*p*f+d*h*u,this._z=a*h*u+d*p*f,this._w=a*h*f-d*p*u;break;case"ZYX":this._x=d*h*f-a*p*u,this._y=a*p*f+d*h*u,this._z=a*h*u-d*p*f,this._w=a*h*f+d*p*u;break;case"YZX":this._x=d*h*f+a*p*u,this._y=a*p*f+d*h*u,this._z=a*h*u-d*p*f,this._w=a*h*f-d*p*u;break;case"XZY":this._x=d*h*f-a*p*u,this._y=a*p*f-d*h*u,this._z=a*h*u+d*p*f,this._w=a*h*f+d*p*u;break;default:bt("Quaternion: .setFromEuler() encountered an unknown order: "+r)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],s=e[8],r=e[1],c=e[5],l=e[9],a=e[2],h=e[6],f=e[10],d=n+c+f;if(d>0){let p=.5/Math.sqrt(d+1);this._w=.25/p,this._x=(h-l)*p,this._y=(s-a)*p,this._z=(r-i)*p}else if(n>c&&n>f){let p=2*Math.sqrt(1+n-c-f);this._w=(h-l)/p,this._x=.25*p,this._y=(i+r)/p,this._z=(s+a)/p}else if(c>f){let p=2*Math.sqrt(1+c-n-f);this._w=(s-a)/p,this._x=(i+r)/p,this._y=.25*p,this._z=(l+h)/p}else{let p=2*Math.sqrt(1+f-n-c);this._w=(r-i)/p,this._x=(s+a)/p,this._y=(l+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(at(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,s=t._z,r=t._w,c=e._x,l=e._y,a=e._z,h=e._w;return this._x=n*h+r*c+i*a-s*l,this._y=i*h+r*l+s*c-n*a,this._z=s*h+r*a+n*l-i*c,this._w=r*h-n*c-i*l-s*a,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,s=t._z,r=t._w,c=this.dot(t);c<0&&(n=-n,i=-i,s=-s,r=-r,c=-c);let l=1-e;if(c<.9995){let a=Math.acos(c),h=Math.sin(a);l=Math.sin(l*a)/h,e=Math.sin(e*a)/h,this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+s*e,this._w=this._w*l+r*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+s*e,this._w=this._w*l+r*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),s*Math.sin(e),s*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},G=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Vs.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Vs.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6]*i,this.y=s[1]*e+s[4]*n+s[7]*i,this.z=s[2]*e+s[5]*n+s[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=t.elements,r=1/(s[3]*e+s[7]*n+s[11]*i+s[15]);return this.x=(s[0]*e+s[4]*n+s[8]*i+s[12])*r,this.y=(s[1]*e+s[5]*n+s[9]*i+s[13])*r,this.z=(s[2]*e+s[6]*n+s[10]*i+s[14])*r,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,s=t.x,r=t.y,c=t.z,l=t.w,a=2*(r*i-c*n),h=2*(c*e-s*i),f=2*(s*n-r*e);return this.x=e+l*a+r*f-c*h,this.y=n+l*h+c*a-s*f,this.z=i+l*f+s*h-r*a,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[4]*n+s[8]*i,this.y=s[1]*e+s[5]*n+s[9]*i,this.z=s[2]*e+s[6]*n+s[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=at(this.x,t.x,e.x),this.y=at(this.y,t.y,e.y),this.z=at(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=at(this.x,t,e),this.y=at(this.y,t,e),this.z=at(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(at(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,s=t.z,r=e.x,c=e.y,l=e.z;return this.x=i*l-s*c,this.y=s*r-n*l,this.z=n*c-i*r,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Mi.copy(this).projectOnVector(t),this.sub(Mi)}reflect(t){return this.sub(Mi.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(at(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Mi=new G,Vs=new jt,nt=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,s,r,c,l,a){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,r,c,l,a)}set(t,e,n,i,s,r,c,l,a){let h=this.elements;return h[0]=t,h[1]=i,h[2]=c,h[3]=e,h[4]=s,h[5]=l,h[6]=n,h[7]=r,h[8]=a,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,r=n[0],c=n[3],l=n[6],a=n[1],h=n[4],f=n[7],d=n[2],p=n[5],u=n[8],m=i[0],_=i[3],v=i[6],M=i[1],g=i[4],x=i[7],b=i[2],w=i[5],T=i[8];return s[0]=r*m+c*M+l*b,s[3]=r*_+c*g+l*w,s[6]=r*v+c*x+l*T,s[1]=a*m+h*M+f*b,s[4]=a*_+h*g+f*w,s[7]=a*v+h*x+f*T,s[2]=d*m+p*M+u*b,s[5]=d*_+p*g+u*w,s[8]=d*v+p*x+u*T,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],r=t[4],c=t[5],l=t[6],a=t[7],h=t[8];return e*r*h-e*c*a-n*s*h+n*c*l+i*s*a-i*r*l}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],r=t[4],c=t[5],l=t[6],a=t[7],h=t[8],f=h*r-c*a,d=c*l-h*s,p=a*s-r*l,u=e*f+n*d+i*p;if(u===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/u;return t[0]=f*m,t[1]=(i*a-h*n)*m,t[2]=(c*n-i*r)*m,t[3]=d*m,t[4]=(h*e-i*l)*m,t[5]=(i*s-c*e)*m,t[6]=p*m,t[7]=(n*l-a*e)*m,t[8]=(r*e-n*s)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,s,r,c){let l=Math.cos(s),a=Math.sin(s);return this.set(n*l,n*a,-n*(l*r+a*c)+r+t,-i*a,i*l,-i*(-a*r+l*c)+c+e,0,0,1),this}scale(t,e){return be("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(bi.makeScale(t,e)),this}rotate(t){return be("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(bi.makeRotation(-t)),this}translate(t,e){return be("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(bi.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},bi=new nt,Ws=new nt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Xs=new nt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Kt=_a();Wn=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Be===void 0&&(Be=$i("canvas")),Be.width=t.width,Be.height=t.height;let i=Be.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Be}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=$i("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),s=i.data;for(let r=0;r<s.length;r++)s[r]=ue(s[r]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(ue(e[n]/255)*255):e[n]=ue(e[n]);return{data:e,width:t.width,height:t.height}}else return bt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},va=0,Xn=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:va++}),this.uuid=yn(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let s;if(Array.isArray(i)){s=[];for(let r=0,c=i.length;r<c;r++)i[r].isDataTexture?s.push(Si(i[r].image)):s.push(Si(i[r]))}else s=Si(i);n.url=s}return e||(t.images[this.uuid]=n),n}};ya=0,wi=new G,Ze=class o extends Se{constructor(t=o.DEFAULT_IMAGE,e=o.DEFAULT_MAPPING,n=cn,i=cn,s=_n,r=vn,c=li,l=us,a=o.DEFAULT_ANISOTROPY,h=ds){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:ya++}),this.uuid=yn(),this.name="",this.source=new Xn(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=s,this.minFilter=r,this.anisotropy=a,this.format=c,this.internalFormat=null,this.type=l,this.offset=new vt(0,0),this.repeat=new vt(1,1),this.center=new vt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new nt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(wi).x}get height(){return this.source.getSize(wi).y}get depth(){return this.source.getSize(wi).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){bt(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){bt(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==hs)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case un:t.x=t.x-Math.floor(t.x);break;case cn:t.x=t.x<0?0:1;break;case Vi:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case un:t.y=t.y-Math.floor(t.y);break;case cn:t.y=t.y<0?0:1;break;case Vi:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Ze.DEFAULT_IMAGE=null;Ze.DEFAULT_MAPPING=hs;Ze.DEFAULT_ANISOTROPY=1;Ne=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=this.w,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i+r[12]*s,this.y=r[1]*e+r[5]*n+r[9]*i+r[13]*s,this.z=r[2]*e+r[6]*n+r[10]*i+r[14]*s,this.w=r[3]*e+r[7]*n+r[11]*i+r[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){let e=at(t.w,-1,1);this.w=2*Math.acos(e);let n=Math.sqrt(1-e*e);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let e,n,i,s,l=t.elements,a=l[0],h=l[4],f=l[8],d=l[1],p=l[5],u=l[9],m=l[2],_=l[6],v=l[10];if(Math.abs(h-d)<.01&&Math.abs(f-m)<.01&&Math.abs(u-_)<.01){if(Math.abs(h+d)<.1&&Math.abs(f+m)<.1&&Math.abs(u+_)<.1&&Math.abs(a+p+v-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let g=(a+1)/2,x=(p+1)/2,b=(v+1)/2,w=(h+d)/4,T=(f+m)/4,N=(u+_)/4;return g>x&&g>b?g<.01?(n=0,i=.707106781,s=.707106781):(n=Math.sqrt(g),i=w/n,s=T/n):x>b?x<.01?(n=.707106781,i=0,s=.707106781):(i=Math.sqrt(x),n=w/i,s=N/i):b<.01?(n=.707106781,i=.707106781,s=0):(s=Math.sqrt(b),n=T/s,i=N/s),this.set(n,i,s,e),this}let M=Math.sqrt((_-u)*(_-u)+(f-m)*(f-m)+(d-h)*(d-h));return Math.abs(M)<.001&&(M=1),this.x=(_-u)/M,this.y=(f-m)/M,this.z=(d-h)/M,this.w=Math.acos((a+p+v-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=at(this.x,t.x,e.x),this.y=at(this.y,t.y,e.y),this.z=at(this.z,t.z,e.z),this.w=at(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=at(this.x,t,e),this.y=at(this.y,t,e),this.z=at(this.z,t,e),this.w=at(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(at(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Pt=class o{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,s,r,c,l,a,h,f,d,p,u,m,_){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,r,c,l,a,h,f,d,p,u,m,_)}set(t,e,n,i,s,r,c,l,a,h,f,d,p,u,m,_){let v=this.elements;return v[0]=t,v[4]=e,v[8]=n,v[12]=i,v[1]=s,v[5]=r,v[9]=c,v[13]=l,v[2]=a,v[6]=h,v[10]=f,v[14]=d,v[3]=p,v[7]=u,v[11]=m,v[15]=_,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new o().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/ke.setFromMatrixColumn(t,0).length(),s=1/ke.setFromMatrixColumn(t,1).length(),r=1/ke.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*s,e[5]=n[5]*s,e[6]=n[6]*s,e[7]=0,e[8]=n[8]*r,e[9]=n[9]*r,e[10]=n[10]*r,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,s=t.z,r=Math.cos(n),c=Math.sin(n),l=Math.cos(i),a=Math.sin(i),h=Math.cos(s),f=Math.sin(s);if(t.order==="XYZ"){let d=r*h,p=r*f,u=c*h,m=c*f;e[0]=l*h,e[4]=-l*f,e[8]=a,e[1]=p+u*a,e[5]=d-m*a,e[9]=-c*l,e[2]=m-d*a,e[6]=u+p*a,e[10]=r*l}else if(t.order==="YXZ"){let d=l*h,p=l*f,u=a*h,m=a*f;e[0]=d+m*c,e[4]=u*c-p,e[8]=r*a,e[1]=r*f,e[5]=r*h,e[9]=-c,e[2]=p*c-u,e[6]=m+d*c,e[10]=r*l}else if(t.order==="ZXY"){let d=l*h,p=l*f,u=a*h,m=a*f;e[0]=d-m*c,e[4]=-r*f,e[8]=u+p*c,e[1]=p+u*c,e[5]=r*h,e[9]=m-d*c,e[2]=-r*a,e[6]=c,e[10]=r*l}else if(t.order==="ZYX"){let d=r*h,p=r*f,u=c*h,m=c*f;e[0]=l*h,e[4]=u*a-p,e[8]=d*a+m,e[1]=l*f,e[5]=m*a+d,e[9]=p*a-u,e[2]=-a,e[6]=c*l,e[10]=r*l}else if(t.order==="YZX"){let d=r*l,p=r*a,u=c*l,m=c*a;e[0]=l*h,e[4]=m-d*f,e[8]=u*f+p,e[1]=f,e[5]=r*h,e[9]=-c*h,e[2]=-a*h,e[6]=p*f+u,e[10]=d-m*f}else if(t.order==="XZY"){let d=r*l,p=r*a,u=c*l,m=c*a;e[0]=l*h,e[4]=-f,e[8]=a*h,e[1]=d*f+m,e[5]=r*h,e[9]=p*f-u,e[2]=u*f-p,e[6]=c*h,e[10]=m*f+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Ma,t,ba)}lookAt(t,e,n){let i=this.elements;return Wt.subVectors(t,e),Wt.lengthSq()===0&&(Wt.z=1),Wt.normalize(),ve.crossVectors(n,Wt),ve.lengthSq()===0&&(Math.abs(n.z)===1?Wt.x+=1e-4:Wt.z+=1e-4,Wt.normalize(),ve.crossVectors(n,Wt)),ve.normalize(),Rn.crossVectors(Wt,ve),i[0]=ve.x,i[4]=Rn.x,i[8]=Wt.x,i[1]=ve.y,i[5]=Rn.y,i[9]=Wt.y,i[2]=ve.z,i[6]=Rn.z,i[10]=Wt.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,r=n[0],c=n[4],l=n[8],a=n[12],h=n[1],f=n[5],d=n[9],p=n[13],u=n[2],m=n[6],_=n[10],v=n[14],M=n[3],g=n[7],x=n[11],b=n[15],w=i[0],T=i[4],N=i[8],E=i[12],D=i[1],S=i[5],C=i[9],P=i[13],F=i[2],I=i[6],V=i[10],R=i[14],z=i[3],H=i[7],X=i[11],L=i[15];return s[0]=r*w+c*D+l*F+a*z,s[4]=r*T+c*S+l*I+a*H,s[8]=r*N+c*C+l*V+a*X,s[12]=r*E+c*P+l*R+a*L,s[1]=h*w+f*D+d*F+p*z,s[5]=h*T+f*S+d*I+p*H,s[9]=h*N+f*C+d*V+p*X,s[13]=h*E+f*P+d*R+p*L,s[2]=u*w+m*D+_*F+v*z,s[6]=u*T+m*S+_*I+v*H,s[10]=u*N+m*C+_*V+v*X,s[14]=u*E+m*P+_*R+v*L,s[3]=M*w+g*D+x*F+b*z,s[7]=M*T+g*S+x*I+b*H,s[11]=M*N+g*C+x*V+b*X,s[15]=M*E+g*P+x*R+b*L,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],s=t[12],r=t[1],c=t[5],l=t[9],a=t[13],h=t[2],f=t[6],d=t[10],p=t[14],u=t[3],m=t[7],_=t[11],v=t[15],M=l*p-a*d,g=c*p-a*f,x=c*d-l*f,b=r*p-a*h,w=r*d-l*h,T=r*f-c*h;return e*(m*M-_*g+v*x)-n*(u*M-_*b+v*w)+i*(u*g-m*b+v*T)-s*(u*x-m*w+_*T)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],s=t[1],r=t[5],c=t[9],l=t[2],a=t[6],h=t[10];return e*(r*h-c*a)-n*(s*h-c*l)+i*(s*a-r*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],r=t[4],c=t[5],l=t[6],a=t[7],h=t[8],f=t[9],d=t[10],p=t[11],u=t[12],m=t[13],_=t[14],v=t[15],M=e*c-n*r,g=e*l-i*r,x=e*a-s*r,b=n*l-i*c,w=n*a-s*c,T=i*a-s*l,N=h*m-f*u,E=h*_-d*u,D=h*v-p*u,S=f*_-d*m,C=f*v-p*m,P=d*v-p*_,F=M*P-g*C+x*S+b*D-w*E+T*N;if(F===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let I=1/F;return t[0]=(c*P-l*C+a*S)*I,t[1]=(i*C-n*P-s*S)*I,t[2]=(m*T-_*w+v*b)*I,t[3]=(d*w-f*T-p*b)*I,t[4]=(l*D-r*P-a*E)*I,t[5]=(e*P-i*D+s*E)*I,t[6]=(_*x-u*T-v*g)*I,t[7]=(h*T-d*x+p*g)*I,t[8]=(r*C-c*D+a*N)*I,t[9]=(n*D-e*C-s*N)*I,t[10]=(u*w-m*x+v*M)*I,t[11]=(f*x-h*w-p*M)*I,t[12]=(c*E-r*S-l*N)*I,t[13]=(e*S-n*E+i*N)*I,t[14]=(m*g-u*b-_*M)*I,t[15]=(h*b-f*g+d*M)*I,this}scale(t){let e=this.elements,n=t.x,i=t.y,s=t.z;return e[0]*=n,e[4]*=i,e[8]*=s,e[1]*=n,e[5]*=i,e[9]*=s,e[2]*=n,e[6]*=i,e[10]*=s,e[3]*=n,e[7]*=i,e[11]*=s,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),s=1-n,r=t.x,c=t.y,l=t.z,a=s*r,h=s*c;return this.set(a*r+n,a*c-i*l,a*l+i*c,0,a*c+i*l,h*c+n,h*l-i*r,0,a*l-i*c,h*l+i*r,s*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,s,r){return this.set(1,n,s,0,t,1,r,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,s=e._x,r=e._y,c=e._z,l=e._w,a=s+s,h=r+r,f=c+c,d=s*a,p=s*h,u=s*f,m=r*h,_=r*f,v=c*f,M=l*a,g=l*h,x=l*f,b=n.x,w=n.y,T=n.z;return i[0]=(1-(m+v))*b,i[1]=(p+x)*b,i[2]=(u-g)*b,i[3]=0,i[4]=(p-x)*w,i[5]=(1-(d+v))*w,i[6]=(_+M)*w,i[7]=0,i[8]=(u+g)*T,i[9]=(_-M)*T,i[10]=(1-(d+m))*T,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let s=this.determinantAffine();if(s===0)return n.set(1,1,1),e.identity(),this;let r=ke.set(i[0],i[1],i[2]).length(),c=ke.set(i[4],i[5],i[6]).length(),l=ke.set(i[8],i[9],i[10]).length();s<0&&(r=-r),ee.copy(this);let a=1/r,h=1/c,f=1/l;return ee.elements[0]*=a,ee.elements[1]*=a,ee.elements[2]*=a,ee.elements[4]*=h,ee.elements[5]*=h,ee.elements[6]*=h,ee.elements[8]*=f,ee.elements[9]*=f,ee.elements[10]*=f,e.setFromRotationMatrix(ee),n.x=r,n.y=c,n.z=l,this}makePerspective(t,e,n,i,s,r,c=hn,l=!1){let a=this.elements,h=2*s/(e-t),f=2*s/(n-i),d=(e+t)/(e-t),p=(n+i)/(n-i),u,m;if(l)u=s/(r-s),m=r*s/(r-s);else if(c===hn)u=-(r+s)/(r-s),m=-2*r*s/(r-s);else if(c===Ki)u=-r/(r-s),m=-r*s/(r-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+c);return a[0]=h,a[4]=0,a[8]=d,a[12]=0,a[1]=0,a[5]=f,a[9]=p,a[13]=0,a[2]=0,a[6]=0,a[10]=u,a[14]=m,a[3]=0,a[7]=0,a[11]=-1,a[15]=0,this}makeOrthographic(t,e,n,i,s,r,c=hn,l=!1){let a=this.elements,h=2/(e-t),f=2/(n-i),d=-(e+t)/(e-t),p=-(n+i)/(n-i),u,m;if(l)u=1/(r-s),m=r/(r-s);else if(c===hn)u=-2/(r-s),m=-(r+s)/(r-s);else if(c===Ki)u=-1/(r-s),m=-s/(r-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+c);return a[0]=h,a[4]=0,a[8]=0,a[12]=d,a[1]=0,a[5]=f,a[9]=0,a[13]=p,a[2]=0,a[6]=0,a[10]=u,a[14]=m,a[3]=0,a[7]=0,a[11]=0,a[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},ke=new G,ee=new Pt,Ma=new G(0,0,0),ba=new G(1,1,1),ve=new G,Rn=new G,Wt=new G,qs=new Pt,Ys=new jt,we=class o{constructor(t=0,e=0,n=0,i=o.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,s=i[0],r=i[4],c=i[8],l=i[1],a=i[5],h=i[9],f=i[2],d=i[6],p=i[10];switch(e){case"XYZ":this._y=Math.asin(at(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-r,s)):(this._x=Math.atan2(d,a),this._z=0);break;case"YXZ":this._x=Math.asin(-at(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(c,p),this._z=Math.atan2(l,a)):(this._y=Math.atan2(-f,s),this._z=0);break;case"ZXY":this._x=Math.asin(at(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-f,p),this._z=Math.atan2(-r,a)):(this._y=0,this._z=Math.atan2(l,s));break;case"ZYX":this._y=Math.asin(-at(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(d,p),this._z=Math.atan2(l,s)):(this._x=0,this._z=Math.atan2(-r,a));break;case"YZX":this._z=Math.asin(at(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,a),this._y=Math.atan2(-f,s)):(this._x=0,this._y=Math.atan2(c,p));break;case"XZY":this._z=Math.asin(-at(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(d,a),this._y=Math.atan2(c,s)):(this._x=Math.atan2(-h,p),this._y=0);break;default:bt("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return qs.makeRotationFromQuaternion(t),this.setFromRotationMatrix(qs,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Ys.setFromEuler(this),this.setFromQuaternion(Ys,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};we.DEFAULT_ORDER="XYZ";qn=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Sa=0,Zs=new G,ze=new jt,le=new Pt,Cn=new G,rn=new G,wa=new G,Ea=new jt,Js=new G(1,0,0),Ks=new G(0,1,0),$s=new G(0,0,1),js={type:"added"},Ta={type:"removed"},He={type:"childadded",child:null},Ei={type:"childremoved",child:null},Ti=!0,Ai=!0,fn=class o extends Se{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Sa++}),this.uuid=yn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=o.DEFAULT_UP.clone();let t=new G,e=new we,n=new jt,i=new G(1,1,1);function s(){n.setFromEuler(e,!1)}function r(){e.setFromQuaternion(n,void 0,!1)}e._onChange(s),n._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Pt},normalMatrix:{value:new nt}}),this.matrix=new Pt,this.matrixWorld=new Pt,this.matrixAutoUpdate=Ti,this.matrixWorldAutoUpdate=Ai,this.matrixWorldNeedsUpdate=!1,this.layers=new qn,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return ze.setFromAxisAngle(t,e),this.quaternion.multiply(ze),this}rotateOnWorldAxis(t,e){return ze.setFromAxisAngle(t,e),this.quaternion.premultiply(ze),this}rotateX(t){return this.rotateOnAxis(Js,t)}rotateY(t){return this.rotateOnAxis(Ks,t)}rotateZ(t){return this.rotateOnAxis($s,t)}translateOnAxis(t,e){return Zs.copy(t).applyQuaternion(this.quaternion),this.position.add(Zs.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Js,t)}translateY(t){return this.translateOnAxis(Ks,t)}translateZ(t){return this.translateOnAxis($s,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(le.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Cn.copy(t):Cn.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),rn.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?le.lookAt(rn,Cn,this.up):le.lookAt(Cn,rn,this.up),this.quaternion.setFromRotationMatrix(le),i&&(le.extractRotation(i.matrixWorld),ze.setFromRotationMatrix(le),this.quaternion.premultiply(ze.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(pt("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(js),He.child=t,this.dispatchEvent(He),He.child=null):pt("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Ta),Ei.child=t,this.dispatchEvent(Ei),Ei.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),le.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),le.multiply(t.parent.matrixWorld)),t.applyMatrix4(le),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(js),He.child=t,this.dispatchEvent(He),He.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let r=this.children[n].getObjectByProperty(t,e);if(r!==void 0)return r}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let s=0,r=i.length;s<r;s++)i[s].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(rn,t,wa),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(rn,Ea,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,s=this.matrix.elements;s[12]+=e-s[0]*e-s[4]*n-s[8]*i,s[13]+=n-s[1]*e-s[5]*n-s[9]*i,s[14]+=i-s[2]*e-s[6]*n-s[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let s=this.children;for(let r=0,c=s.length;r<c;r++)s[r].updateWorldMatrix(!1,!0,n)}return n}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,i.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(i.count=this.count),this.isInstancedMesh&&(i.type="InstancedMesh",i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(i.morphTexture=this.morphTexture.toJSON(t))),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(c=>({...c,boundingBox:c.boundingBox?c.boundingBox.toJSON():void 0,boundingSphere:c.boundingSphere?c.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(c=>({...c})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function s(c,l){return c[l.uuid]===void 0&&(c[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=s(t.geometries,this.geometry);let c=this.geometry.parameters;if(c!==void 0&&c.shapes!==void 0){let l=c.shapes;if(Array.isArray(l))for(let a=0,h=l.length;a<h;a++){let f=l[a];s(t.shapes,f)}else s(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let c=[];for(let l=0,a=this.material.length;l<a;l++)c.push(s(t.materials,this.material[l]));i.material=c}else i.material=s(t.materials,this.material);if(this.children.length>0){i.children=[];for(let c=0;c<this.children.length;c++)i.children.push(this.children[c].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let c=0;c<this.animations.length;c++){let l=this.animations[c];i.animations.push(s(t.animations,l))}}if(e){let c=r(t.geometries),l=r(t.materials),a=r(t.textures),h=r(t.images),f=r(t.shapes),d=r(t.skeletons),p=r(t.animations),u=r(t.nodes);c.length>0&&(n.geometries=c),l.length>0&&(n.materials=l),a.length>0&&(n.textures=a),h.length>0&&(n.images=h),f.length>0&&(n.shapes=f),d.length>0&&(n.skeletons=d),p.length>0&&(n.animations=p),u.length>0&&(n.nodes=u)}return n.object=i,n;function r(c){let l=[];for(let a in c){let h=c[a];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return be('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Ti}static set DEFAULT_MATRIX_AUTO_UPDATE(t){be('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Ti=t}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return be('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Ai}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(t){be('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Ai=t}};fn.DEFAULT_UP=new G(0,1,0);gr={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ne={h:0,s:0,l:0},Le={h:0,s:0,l:0};gt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=$t){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Kt.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=Kt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Kt.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=Kt.workingColorSpace){if(t=ma(t,1),e=at(e,0,1),n=at(n,0,1),e===0)this.r=this.g=this.b=n;else{let s=n<=.5?n*(1+e):n+e-n*e,r=2*n-s;this.r=Ri(r,s,t+1/3),this.g=Ri(r,s,t),this.b=Ri(r,s,t-1/3)}return Kt.colorSpaceToWorking(this,i),this}setStyle(t,e=$t){function n(s){s!==void 0&&parseFloat(s)<1&&bt("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let s,r=i[1],c=i[2];switch(r){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(c))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,e);if(s=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(c))return n(s[4]),this.setRGB(Math.min(100,parseFloat(s[1]))/100,Math.min(100,parseFloat(s[2]))/100,Math.min(100,parseFloat(s[3]))/100,e);break;case"hsl":case"hsla":if(s=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(c))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,e);break;default:bt("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let s=i[1],r=s.length;if(r===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,e);if(r===6)return this.setHex(parseInt(s,16),e);bt("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=$t){let n=gr[t.toLowerCase()];return n!==void 0?this.setHex(n,e):bt("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=ue(t.r),this.g=ue(t.g),this.b=ue(t.b),this}copyLinearToSRGB(t){return this.r=Ye(t.r),this.g=Ye(t.g),this.b=Ye(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=$t){return Kt.workingToColorSpace(Nt.copy(this),t),Math.round(at(Nt.r*255,0,255))*65536+Math.round(at(Nt.g*255,0,255))*256+Math.round(at(Nt.b*255,0,255))}getHexString(t=$t){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Kt.workingColorSpace){Kt.workingToColorSpace(Nt.copy(this),e);let n=Nt.r,i=Nt.g,s=Nt.b,r=Math.max(n,i,s),c=Math.min(n,i,s),l,a,h=(c+r)/2;if(c===r)l=0,a=0;else{let f=r-c;switch(a=h<=.5?f/(r+c):f/(2-r-c),r){case n:l=(i-s)/f+(i<s?6:0);break;case i:l=(s-n)/f+2;break;case s:l=(n-i)/f+4;break}l/=6}return t.h=l,t.s=a,t.l=h,t}getRGB(t,e=Kt.workingColorSpace){return Kt.workingToColorSpace(Nt.copy(this),e),t.r=Nt.r,t.g=Nt.g,t.b=Nt.b,t}getStyle(t=$t){Kt.workingToColorSpace(Nt.copy(this),t);let e=Nt.r,n=Nt.g,i=Nt.b;return t!==$t?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(ne),this.setHSL(ne.h+t,ne.s+e,ne.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(ne),t.getHSL(Le),ne.s===0&&(ne.h=Le.h),Le.s===0&&(Le.h=ne.h);let n=yi(ne.h,Le.h,e),i=yi(ne.s,Le.s,e),s=yi(ne.l,Le.l,e);return this.setHSL(n,i,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,s=t.elements;return this.r=s[0]*e+s[3]*n+s[6]*i,this.g=s[1]*e+s[4]*n+s[7]*i,this.b=s[2]*e+s[5]*n+s[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Nt=new gt;gt.NAMES=gr;de=class{constructor(t=new G(1/0,1/0,1/0),e=new G(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(ie.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(ie.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=ie.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let s=n.getAttribute("position");if(e===!0&&s!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let r=0,c=s.count;r<c;r++)t.isMesh===!0?t.getVertexPosition(r,ie):ie.fromBufferAttribute(s,r),ie.applyMatrix4(t.matrixWorld),this.expandByPoint(ie);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Pn.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Pn.copy(n.boundingBox)),Pn.applyMatrix4(t.matrixWorld),this.union(Pn)}let i=t.children;for(let s=0,r=i.length;s<r;s++)this.expandByObject(i[s],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return t.isEmpty()?!1:(this.clampPoint(t.center,ie),ie.distanceToSquared(t.center)<=t.radius*t.radius)}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty()||(this.getCenter(an),Ln.subVectors(this.max,an),Ge.subVectors(t.a,an),Ve.subVectors(t.b,an),We.subVectors(t.c,an),!Ci(Aa,Ge,Ve,We,Ln)))return!1;ye.subVectors(Ve,Ge),Me.subVectors(We,Ve),Ie.subVectors(Ge,We);let e=[0,-ye.z,ye.y,0,-Me.z,Me.y,0,-Ie.z,Ie.y,ye.z,0,-ye.x,Me.z,0,-Me.x,Ie.z,0,-Ie.x,-ye.y,ye.x,0,-Me.y,Me.x,0,-Ie.y,Ie.x,0];return Ci(e,Ge,Ve,We,Ln)?(In.crossVectors(ye,Me),e=[In.x,In.y,In.z],Ci(e,Ge,Ve,We,Ln)):!1}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,ie).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(ie).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(ce[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),ce[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),ce[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),ce[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),ce[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),ce[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),ce[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),ce[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(ce),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},ce=[new G,new G,new G,new G,new G,new G,new G,new G],ie=new G,Pn=new de,Ge=new G,Ve=new G,We=new G,ye=new G,Me=new G,Ie=new G,an=new G,Ln=new G,In=new G,De=new G,Aa=[1,0,0,0,1,0,0,0,1];wt=new G,Dn=new vt,Ra=0,Ft=class extends Se{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Ra++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=pr,this.updateRanges=[],this.gpuType=dr,this.version=0,this._normalizationScale=t!==void 0?fs(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,s=this.itemSize;i<s;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Dn.fromBufferAttribute(this,e),Dn.applyMatrix3(t),this.setXY(e,Dn.x,Dn.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)wt.fromBufferAttribute(this,e),wt.applyMatrix3(t),this.setXYZ(e,wt.x,wt.y,wt.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)wt.fromBufferAttribute(this,e),wt.applyMatrix4(t),this.setXYZ(e,wt.x,wt.y,wt.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)wt.fromBufferAttribute(this,e),wt.applyNormalMatrix(t),this.setXYZ(e,wt.x,wt.y,wt.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)wt.fromBufferAttribute(this,e),wt.transformDirection(t),this.setXYZ(e,wt.x,wt.y,wt.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):ga(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):xa(t,this.array)}},fe=class extends Ft{constructor(t,e,n){super(new Uint16Array(t),e,n)}},Yn=class extends Ft{constructor(t,e,n){super(new Uint32Array(t),e,n)}},mt=class extends Ft{constructor(t,e,n){super(new Float32Array(t),e,n)}},Ca=new de,on=new G,Pi=new G,pn=class{constructor(t=new G,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Ca.setFromPoints(t).getCenter(n);let i=0;for(let s=0,r=t.length;s<r;s++)i=Math.max(i,n.distanceToSquared(t[s]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return this.radius>=0&&t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){if(this.isEmpty()||t.isEmpty())return!1;let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;on.subVectors(t,this.center);let e=on.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(on,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Pi.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(on.copy(t.center).add(Pi)),this.expandByPoint(on.copy(t.center).sub(Pi))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},Pa=0,Jt=new Pt,Li=new fn,Xe=new G,Xt=new de,ln=new de,oe=new G,Nn=new G,Fn=new G,Bt=class o extends Se{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Pa++}),this.uuid=yn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(ha(t)?Yn:fe)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let s=new nt().getNormalMatrix(t);n.applyNormalMatrix(s),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Jt.makeRotationFromQuaternion(t),this.applyMatrix4(Jt),this}rotateX(t){return Jt.makeRotationX(t),this.applyMatrix4(Jt),this}rotateY(t){return Jt.makeRotationY(t),this.applyMatrix4(Jt),this}rotateZ(t){return Jt.makeRotationZ(t),this.applyMatrix4(Jt),this}translate(t,e,n){return Jt.makeTranslation(t,e,n),this.applyMatrix4(Jt),this}scale(t,e,n){return Jt.makeScale(t,e,n),this.applyMatrix4(Jt),this}lookAt(t){return Li.lookAt(t),Li.updateMatrix(),this.applyMatrix4(Li.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Xe).negate(),this.translate(Xe.x,Xe.y,Xe.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,s=t.length;i<s;i++){let r=t[i];n.push(r.x,r.y,r.z||0)}this.setAttribute("position",new mt(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let s=t[i];e.setXYZ(i,s.x,s.y,s.z||0)}t.length>e.count&&bt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new de);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){pt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new G(-1/0,-1/0,-1/0),new G(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let s=e[n];Xt.setFromBufferAttribute(s),this.morphTargetsRelative?(Nn.addVectors(this.boundingBox.min,Xt.min),Fn.addVectors(this.boundingBox.max,Xt.max),this.boundingBox.expandByPoint(Nn),this.boundingBox.expandByPoint(Fn)):(this.boundingBox.expandByPoint(Xt.min),this.boundingBox.expandByPoint(Xt.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&pt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new pn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){pt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new G,1/0);return}if(t){let n=this.boundingSphere.center;if(Xt.setFromBufferAttribute(t),e)for(let s=0,r=e.length;s<r;s++){let c=e[s];ln.setFromBufferAttribute(c),this.morphTargetsRelative?(Nn.addVectors(Xt.min,ln.min),Fn.addVectors(Xt.max,ln.max),Xt.expandByPoint(Nn),Xt.expandByPoint(Fn)):(Xt.expandByPoint(ln.min),Xt.expandByPoint(ln.max))}Xt.getCenter(n);let i=0;for(let s=0,r=t.count;s<r;s++)oe.fromBufferAttribute(t,s),i=Math.max(i,n.distanceToSquared(oe));if(e)for(let s=0,r=e.length;s<r;s++){let c=e[s],l=this.morphTargetsRelative;for(let a=0,h=c.count;a<h;a++)oe.fromBufferAttribute(c,a),l&&(Xe.fromBufferAttribute(t,a),oe.add(Xe)),i=Math.max(i,n.distanceToSquared(oe))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&pt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){pt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,s=e.uv,r=this.getAttribute("tangent");(r===void 0||r.count!==n.count)&&(r=new Ft(new Float32Array(4*n.count),4),this.setAttribute("tangent",r));let c=[],l=[],a=new Uint8Array(n.count);for(let E=0;E<n.count;E++)c[E]=new G,l[E]=new G;let h=new G,f=new G,d=new G,p=new vt,u=new vt,m=new vt,_=new G,v=new G;function M(E,D,S){a[E]=a[D]=a[S]=1,h.fromBufferAttribute(n,E),f.fromBufferAttribute(n,D),d.fromBufferAttribute(n,S),p.fromBufferAttribute(s,E),u.fromBufferAttribute(s,D),m.fromBufferAttribute(s,S),f.sub(h),d.sub(h),u.sub(p),m.sub(p);let C=1/(u.x*m.y-m.x*u.y);isFinite(C)&&(_.copy(f).multiplyScalar(m.y).addScaledVector(d,-u.y).multiplyScalar(C),v.copy(d).multiplyScalar(u.x).addScaledVector(f,-m.x).multiplyScalar(C),c[E].add(_),c[D].add(_),c[S].add(_),l[E].add(v),l[D].add(v),l[S].add(v))}let g=this.groups;g.length===0&&(g=[{start:0,count:t.count}]);for(let E=0,D=g.length;E<D;++E){let S=g[E],C=S.start,P=S.count;for(let F=C,I=Math.min(t.count,C+P);F<I;F+=3)M(t.getX(F+0),t.getX(F+1),t.getX(F+2))}let x=new G,b=new G,w=new G,T=new G;function N(E){w.fromBufferAttribute(i,E),T.copy(w);let D=c[E];x.copy(D),x.sub(w.multiplyScalar(w.dot(D))).normalize(),x.lengthSq()===0&&(Math.abs(T.x)<.9?x.set(1,0,0):x.set(0,1,0),x.crossVectors(T,x).normalize()),b.crossVectors(T,D);let C=b.dot(l[E])<0?-1:1;r.setXYZW(E,x.x,x.y,x.z,C)}for(let E=0,D=n.count;E<D;++E)a[E]&&N(E);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new Ft(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let d=0,p=n.count;d<p;d++)n.setXYZ(d,0,0,0);let i=new G,s=new G,r=new G,c=new G,l=new G,a=new G,h=new G,f=new G;if(t)for(let d=0,p=t.count;d<p;d+=3){let u=t.getX(d+0),m=t.getX(d+1),_=t.getX(d+2);i.fromBufferAttribute(e,u),s.fromBufferAttribute(e,m),r.fromBufferAttribute(e,_),h.subVectors(r,s),f.subVectors(i,s),h.cross(f),c.fromBufferAttribute(n,u),l.fromBufferAttribute(n,m),a.fromBufferAttribute(n,_),c.add(h),l.add(h),a.add(h),n.setXYZ(u,c.x,c.y,c.z),n.setXYZ(m,l.x,l.y,l.z),n.setXYZ(_,a.x,a.y,a.z)}else for(let d=0,p=e.count;d<p;d+=3)i.fromBufferAttribute(e,d+0),s.fromBufferAttribute(e,d+1),r.fromBufferAttribute(e,d+2),h.subVectors(r,s),f.subVectors(i,s),h.cross(f),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)oe.fromBufferAttribute(t,e),oe.normalize(),t.setXYZ(e,oe.x,oe.y,oe.z)}toNonIndexed(){function t(c,l){let a=c.array,h=c.itemSize,f=c.normalized,d=new a.constructor(l.length*h),p=0,u=0;for(let m=0,_=l.length;m<_;m++){c.isInterleavedBufferAttribute?p=l[m]*c.data.stride+c.offset:p=l[m]*h;for(let v=0;v<h;v++)d[u++]=a[p++]}return new Ft(d,h,f)}if(this.index===null)return bt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new o,n=this.index.array,i=this.attributes;for(let c in i){let l=i[c],a=t(l,n);e.setAttribute(c,a)}let s=this.morphAttributes;for(let c in s){let l=[],a=s[c];for(let h=0,f=a.length;h<f;h++){let d=a[h],p=t(d,n);l.push(p)}e.morphAttributes[c]=l}e.morphTargetsRelative=this.morphTargetsRelative;let r=this.groups;for(let c=0,l=r.length;c<l;c++){let a=r[c];e.addGroup(a.start,a.count,a.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let a in l)l[a]!==void 0&&(t[a]=l[a]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let a=n[l];t.data.attributes[l]=a.toJSON(t.data)}let i={},s=!1;for(let l in this.morphAttributes){let a=this.morphAttributes[l],h=[];for(let f=0,d=a.length;f<d;f++){let p=a[f];h.push(p.toJSON(t.data))}h.length>0&&(i[l]=h,s=!0)}s&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let r=this.groups;r.length>0&&(t.data.groups=JSON.parse(JSON.stringify(r)));let c=this.boundingSphere;return c!==null&&(t.data.boundingSphere=c.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let a in i){let h=i[a];this.setAttribute(a,h.clone(e))}let s=t.morphAttributes;for(let a in s){let h=[],f=s[a];for(let d=0,p=f.length;d<p;d++)h.push(f[d].clone(e));this.morphAttributes[a]=h}this.morphTargetsRelative=t.morphTargetsRelative;let r=t.groups;for(let a=0,h=r.length;a<h;a++){let f=r[a];this.addGroup(f.start,f.count,f.materialIndex)}let c=t.boundingBox;c!==null&&(this.boundingBox=c.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},Ii=new G,La=new G,Ia=new nt,Zn=class{constructor(t=new G(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,i){return this.normal.set(t,e,n),this.constant=i,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let i=Ii.subVectors(n,e).cross(La.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(i,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let i=t.delta(Ii),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return n===!0&&(r<0||r>1)?null:e.copy(t.start).addScaledVector(i,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||Ia.getNormalMatrix(t),i=this.coplanarPoint(Ii).applyMatrix4(t),s=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(s),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},Da=0,Je=class extends Se{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Da++}),this.uuid=yn(),this.name="",this.type="Material",this.blending=ar,this.side=ts,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=or,this.blendDst=ns,this.blendEquation=es,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new gt(0,0,0),this.blendAlpha=0,this.depthFunc=Hn,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=fr,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=zn,this.stencilZFail=zn,this.stencilZPass=zn,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){bt(`Material: parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){bt(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector2&&n&&n.isVector2||i&&i.isEuler&&n&&n.isEuler||i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(s=>s.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(s){let r=[];for(let c in s){let l=s[c];delete l.metadata,r.push(l)}return r}if(e){let s=i(t.textures),r=i(t.images);s.length>0&&(n.textures=s),r.length>0&&(n.images=r)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new gt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance===null?1/0:t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new Zn().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new vt().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new vt().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let i=e.length;n=new Array(i);for(let s=0;s!==i;++s)n[s]=e[s].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},mn=class o extends Bt{constructor(t=1,e=1,n=1,i=1,s=1,r=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:s,depthSegments:r};let c=this;i=Math.floor(i),s=Math.floor(s),r=Math.floor(r);let l=[],a=[],h=[],f=[],d=0,p=0;u("z","y","x",-1,-1,n,e,t,r,s,0),u("z","y","x",1,-1,n,e,-t,r,s,1),u("x","z","y",1,1,t,n,e,i,r,2),u("x","z","y",1,-1,t,n,-e,i,r,3),u("x","y","z",1,-1,t,e,n,i,s,4),u("x","y","z",-1,-1,t,e,-n,i,s,5),this.setIndex(l),this.setAttribute("position",new mt(a,3)),this.setAttribute("normal",new mt(h,3)),this.setAttribute("uv",new mt(f,2));function u(m,_,v,M,g,x,b,w,T,N,E){let D=x/T,S=b/N,C=x/2,P=b/2,F=w/2,I=T+1,V=N+1,R=0,z=0,H=new G;for(let X=0;X<V;X++){let L=X*S-P;for(let A=0;A<I;A++){let U=A*D-C;H[m]=U*M,H[_]=L*g,H[v]=F,a.push(H.x,H.y,H.z),H[m]=0,H[_]=0,H[v]=w>0?1:-1,h.push(H.x,H.y,H.z),f.push(A/T),f.push(1-X/N),R+=1}}for(let X=0;X<N;X++)for(let L=0;L<T;L++){let A=d+L+I*X,U=d+L+I*(X+1),q=d+(L+1)+I*(X+1),Y=d+(L+1)+I*X;l.push(A,U,Y),l.push(U,q,Y),z+=6}c.addGroup(p,z,E),p+=z,d+=R}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new o(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Jn=class o extends Bt{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};let s=[],r=[];c(i),a(n),h(),this.setAttribute("position",new mt(s,3)),this.setAttribute("normal",new mt(s.slice(),3)),this.setAttribute("uv",new mt(r,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function c(M){let g=new G,x=new G,b=new G;for(let w=0;w<e.length;w+=3)p(e[w+0],g),p(e[w+1],x),p(e[w+2],b),l(g,x,b,M)}function l(M,g,x,b){let w=b+1,T=[];for(let N=0;N<=w;N++){T[N]=[];let E=M.clone().lerp(x,N/w),D=g.clone().lerp(x,N/w),S=w-N;for(let C=0;C<=S;C++)C===0&&N===w?T[N][C]=E:T[N][C]=E.clone().lerp(D,C/S)}for(let N=0;N<w;N++)for(let E=0;E<2*(w-N)-1;E++){let D=Math.floor(E/2);E%2===0?(d(T[N][D+1]),d(T[N+1][D]),d(T[N][D])):(d(T[N][D+1]),d(T[N+1][D+1]),d(T[N+1][D]))}}function a(M){let g=new G;for(let x=0;x<s.length;x+=3)g.x=s[x+0],g.y=s[x+1],g.z=s[x+2],g.normalize().multiplyScalar(M),s[x+0]=g.x,s[x+1]=g.y,s[x+2]=g.z}function h(){let M=new G;for(let g=0;g<s.length;g+=3){M.x=s[g+0],M.y=s[g+1],M.z=s[g+2];let x=_(M)/2/Math.PI+.5,b=v(M)/Math.PI+.5;r.push(x,1-b)}u(),f()}function f(){for(let M=0;M<r.length;M+=6){let g=r[M+0],x=r[M+2],b=r[M+4],w=Math.max(g,x,b),T=Math.min(g,x,b);w>.9&&T<.1&&(g<.2&&(r[M+0]+=1),x<.2&&(r[M+2]+=1),b<.2&&(r[M+4]+=1))}}function d(M){s.push(M.x,M.y,M.z)}function p(M,g){let x=M*3;g.x=t[x+0],g.y=t[x+1],g.z=t[x+2]}function u(){let M=new G,g=new G,x=new G,b=new G,w=new vt,T=new vt,N=new vt;for(let E=0,D=0;E<s.length;E+=9,D+=6){M.set(s[E+0],s[E+1],s[E+2]),g.set(s[E+3],s[E+4],s[E+5]),x.set(s[E+6],s[E+7],s[E+8]),w.set(r[D+0],r[D+1]),T.set(r[D+2],r[D+3]),N.set(r[D+4],r[D+5]),b.copy(M).add(g).add(x).divideScalar(3);let S=_(b);m(w,D+0,M,S),m(T,D+2,g,S),m(N,D+4,x,S)}}function m(M,g,x,b){b<0&&M.x===1&&(r[g]=M.x-1),x.x===0&&x.z===0&&(r[g]=b/2/Math.PI+.5)}function _(M){return Math.atan2(M.z,-M.x)}function v(M){return Math.atan2(-M.y,Math.sqrt(M.x*M.x+M.z*M.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new o(t.vertices,t.indices,t.radius,t.detail)}},Kn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){bt("Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,i=this.getPoint(0),s=0;e.push(0);for(let r=1;r<=t;r++)n=this.getPoint(r/t),s+=n.distanceTo(i),e.push(s),i=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),i=0,s=n.length,r;e?r=e:r=t*n[s-1];let c=0,l=s-1,a;for(;c<=l;)if(i=Math.floor(c+(l-c)/2),a=n[i]-r,a<0)c=i+1;else if(a>0)l=i-1;else{l=i;break}if(i=l,n[i]===r)return i/(s-1);let h=n[i],d=n[i+1]-h,p=(r-h)/d;return(i+p)/(s-1)}getTangent(t,e){let i=t-1e-4,s=t+1e-4;i<0&&(i=0),s>1&&(s=1);let r=this.getPoint(i),c=this.getPoint(s),l=e||(r.isVector2?new vt:new G);return l.copy(c).sub(r).normalize(),l}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new G,i=[],s=[],r=[],c=new G,l=new Pt;for(let p=0;p<=t;p++){let u=p/t;i[p]=this.getTangentAt(u,new G)}s[0]=new G,r[0]=new G;let a=Number.MAX_VALUE,h=Math.abs(i[0].x),f=Math.abs(i[0].y),d=Math.abs(i[0].z);h<=a&&(a=h,n.set(1,0,0)),f<=a&&(a=f,n.set(0,1,0)),d<=a&&n.set(0,0,1),c.crossVectors(i[0],n).normalize(),s[0].crossVectors(i[0],c),r[0].crossVectors(i[0],s[0]);for(let p=1;p<=t;p++){if(s[p]=s[p-1].clone(),r[p]=r[p-1].clone(),c.crossVectors(i[p-1],i[p]),c.length()>Number.EPSILON){c.normalize();let u=Math.acos(at(i[p-1].dot(i[p]),-1,1));s[p].applyMatrix4(l.makeRotationAxis(c,u))}r[p].crossVectors(i[p],s[p])}if(e===!0){let p=Math.acos(at(s[0].dot(s[t]),-1,1));p/=t,i[0].dot(c.crossVectors(s[0],s[t]))>0&&(p=-p);for(let u=1;u<=t;u++)s[u].applyMatrix4(l.makeRotationAxis(i[u],p*u)),r[u].crossVectors(i[u],s[u])}return{tangents:i,normals:s,binormals:r}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};Qs=new G,tr=new G,Di=new ps,Ni=new ps,Fi=new ps,gn=class extends Kn{constructor(t=[],e=!1,n="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=i}getPoint(t,e=new G){let n=e,i=this.points,s=i.length,r=(s-(this.closed?0:1))*t,c=Math.floor(r),l=r-c;this.closed?c+=c>0?0:(Math.floor(Math.abs(c)/s)+1)*s:l===0&&c===s-1&&(c=s-2,l=1);let a,h;this.closed||c>0?a=i[(c-1)%s]:(tr.subVectors(i[0],i[1]).add(i[0]),a=tr);let f=i[c%s],d=i[(c+1)%s];if(this.closed||c+2<s?h=i[(c+2)%s]:(Qs.subVectors(i[s-1],i[s-2]).add(i[s-1]),h=Qs),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,u=Math.pow(a.distanceToSquared(f),p),m=Math.pow(f.distanceToSquared(d),p),_=Math.pow(d.distanceToSquared(h),p);m<1e-4&&(m=1),u<1e-4&&(u=m),_<1e-4&&(_=m),Di.initNonuniformCatmullRom(a.x,f.x,d.x,h.x,u,m,_),Ni.initNonuniformCatmullRom(a.y,f.y,d.y,h.y,u,m,_),Fi.initNonuniformCatmullRom(a.z,f.z,d.z,h.z,u,m,_)}else this.curveType==="catmullrom"&&(Di.initCatmullRom(a.x,f.x,d.x,h.x,this.tension),Ni.initCatmullRom(a.y,f.y,d.y,h.y,this.tension),Fi.initCatmullRom(a.z,f.z,d.z,h.z,this.tension));return n.set(Di.calc(l),Ni.calc(l),Fi.calc(l)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(i.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let i=this.points[e];t.points.push(i.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let i=t.points[e];this.points.push(new G().fromArray(i))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}},Fe=class o extends Jn{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,s,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new o(t.radius,t.detail)}};Ee=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],s=e[n-1];n:{t:{let r;e:{i:if(!(t<i)){for(let c=n+2;;){if(i===void 0){if(t<s)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===c)break;if(s=i,i=e[++n],t<i)break t}r=e.length;break e}if(!(t>=s)){let c=e[1];t<c&&(n=2,s=c);for(let l=n-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=s,s=e[--n-1],t>=s)break t}r=n,n=0;break e}break n}for(;n<r;){let c=n+r>>>1;t<e[c]?r=c:n=c+1}if(i=e[n],s=e[n-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,s,i)}return this.interpolate_(n,s,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,s=t*i;for(let r=0;r!==i;++r)e[r]=n[s+r];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},$n=class extends Ee{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Xi,endingEnd:Xi}}intervalChanged_(t,e,n){let i=this.parameterPositions,s=t-2,r=t+1,c=i[s],l=i[r];if(c===void 0)switch(this.getSettings_().endingStart){case qi:s=t,c=2*e-n;break;case Yi:s=i.length-2,c=e+i[s]-i[s+1];break;default:s=t,c=n}if(l===void 0)switch(this.getSettings_().endingEnd){case qi:r=t,l=2*n-e;break;case Yi:r=1,l=n+i[1]-i[0];break;default:r=t-1,l=e}let a=(n-e)*.5,h=this.valueSize;this._weightPrev=a/(e-c),this._weightNext=a/(l-n),this._offsetPrev=s*h,this._offsetNext=r*h}interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=t*c,a=l-c,h=this._offsetPrev,f=this._offsetNext,d=this._weightPrev,p=this._weightNext,u=(n-e)/(i-e),m=u*u,_=m*u,v=-d*_+2*d*m-d*u,M=(1+d)*_+(-1.5-2*d)*m+(-.5+d)*u+1,g=(-1-p)*_+(1.5+p)*m+.5*u,x=p*_-p*m;for(let b=0;b!==c;++b)s[b]=v*r[h+b]+M*r[a+b]+g*r[l+b]+x*r[f+b];return s}},jn=class extends Ee{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=t*c,a=l-c,h=(n-e)/(i-e),f=1-h;for(let d=0;d!==c;++d)s[d]=r[a+d]*f+r[l+d]*h;return s}},Qn=class extends Ee{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},ti=class extends Ee{interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=t*c,a=l-c,h=this.inTangents,f=this.outTangents;if(!h||!f){let u=(n-e)/(i-e),m=1-u;for(let _=0;_!==c;++_)s[_]=r[a+_]*m+r[l+_]*u;return s}let d=c*2,p=t-1;for(let u=0;u!==c;++u){let m=r[a+u],_=r[l+u],v=p*d+u*2,M=f[v],g=f[v+1],x=t*d+u*2,b=h[x],w=h[x+1],T=Fa(n,e,M,b,i);s[u]=_r(T,m,g,w,_)}return s}};qt=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=qe(e,this.TimeBufferType),this.values=qe(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:qe(t.times,Array),values:qe(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),Un(t.settings)&&(n.settings={inTangents:qe(t.settings.inTangents,Array),outTangents:qe(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Qn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new jn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new $n(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new ti(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case dn:e=this.InterpolantFactoryMethodDiscrete;break;case Gn:e=this.InterpolantFactoryMethodLinear;break;case Bn:e=this.InterpolantFactoryMethodSmooth;break;case Wi:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return bt("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return dn;case this.InterpolantFactoryMethodLinear:return Gn;case this.InterpolantFactoryMethodSmooth:return Bn;case this.InterpolantFactoryMethodBezier:return Wi}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;Un(this.settings)&&(nr(this.settings.inTangents,t),nr(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;Un(this.settings)&&(ir(this.settings.inTangents,t),ir(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,s=0,r=i-1;for(;s!==i&&n[s]<t;)++s;for(;r!==-1&&n[r]>e;)--r;if(++r,s!==0||r!==i){s>=r&&(r=Math.max(r,1),s=r-1);let c=this.getValueSize();this.times=n.slice(s,r),this.values=this.values.slice(s*c,r*c)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(pt("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,s=n.length;s===0&&(pt("KeyframeTrack: Track is empty.",this),t=!1);let r=null;for(let c=0;c!==s;c++){let l=n[c];if(typeof l=="number"&&isNaN(l)){pt("KeyframeTrack: Time is not a valid number.",this,c,l),t=!1;break}if(r!==null&&r>l){pt("KeyframeTrack: Out of order keys.",this,c,l,r),t=!1;break}r=l}if(i!==void 0&&da(i))for(let c=0,l=i.length;c!==l;++c){let a=i[c];if(isNaN(a)){pt("KeyframeTrack: Value is not a valid number.",this,c,a),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===Bn,s=t.length-1,r=1;for(let c=1;c<s;++c){let l=!1,a=t[c],h=t[c+1];if(a!==h&&(c!==1||a!==t[0]))if(i)l=!0;else{let f=c*n,d=f-n,p=f+n;for(let u=0;u!==n;++u){let m=e[f+u];if(m!==e[d+u]||m!==e[p+u]){l=!0;break}}}if(l){if(c!==r){t[r]=t[c];let f=c*n,d=r*n;for(let p=0;p!==n;++p)e[d+p]=e[f+p]}++r}}if(s>0){t[r]=t[s];for(let c=s*n,l=r*n,a=0;a!==n;++a)e[l+a]=e[c+a];++r}return r!==t.length?(this.times=t.slice(0,r),this.values=e.slice(0,r*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,Un(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};qt.prototype.ValueTypeName="";qt.prototype.TimeBufferType=Float32Array;qt.prototype.ValueBufferType=Float32Array;qt.prototype.DefaultInterpolation=Gn;Te=class extends qt{constructor(t,e,n){super(t,e,n)}};Te.prototype.ValueTypeName="bool";Te.prototype.ValueBufferType=Array;Te.prototype.DefaultInterpolation=dn;Te.prototype.InterpolantFactoryMethodLinear=void 0;Te.prototype.InterpolantFactoryMethodSmooth=void 0;ei=class extends qt{constructor(t,e,n,i){super(t,e,n,i)}};ei.prototype.ValueTypeName="color";ni=class extends qt{constructor(t,e,n,i){super(t,e,n,i)}};ni.prototype.ValueTypeName="number";ii=class extends Ee{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,r=this.sampleValues,c=this.valueSize,l=(n-e)/(i-e),a=t*c;for(let h=a+c;a!==h;a+=4)jt.slerpFlat(s,0,r,a-c,r,a,l);return s}},xn=class extends qt{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new ii(this.times,this.values,this.getValueSize(),t)}};xn.prototype.ValueTypeName="quaternion";xn.prototype.InterpolantFactoryMethodSmooth=void 0;Ae=class extends qt{constructor(t,e,n){super(t,e,n)}};Ae.prototype.ValueTypeName="string";Ae.prototype.ValueBufferType=Array;Ae.prototype.DefaultInterpolation=dn;Ae.prototype.InterpolantFactoryMethodLinear=void 0;Ae.prototype.InterpolantFactoryMethodSmooth=void 0;si=class extends qt{constructor(t,e,n,i){super(t,e,n,i)}};si.prototype.ValueTypeName="vector";ri=class{constructor(t,e,n){let i=this,s=!1,r=0,c=0,l,a=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){c++,s===!1&&i.onStart!==void 0&&i.onStart(h,r,c),s=!0},this.itemEnd=function(h){r++,i.onProgress!==void 0&&i.onProgress(h,r,c),r===c&&(s=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,f){return a.push(h,f),this},this.removeHandler=function(h){let f=a.indexOf(h);return f!==-1&&a.splice(f,2),this},this.getHandler=function(h){for(let f=0,d=a.length;f<d;f+=2){let p=a[f],u=a[f+1];if(p.global&&(p.lastIndex=0),p.test(h))return u}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},vr=new ri,ai=class{constructor(t){this.manager=t!==void 0?t:vr,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,s){n.load(t,i,e,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};ai.DEFAULT_MATERIAL_NAME="__DEFAULT";Ue=class extends Bt{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}},ms="\\[\\]\\.:\\/",Ua=new RegExp("["+ms+"]","g"),gs="[^"+ms+"]",Oa="[^"+ms.replace("\\.","")+"]",Ba=/((?:WC+[\/:])*)/.source.replace("WC",gs),ka=/(WCOD+)?/.source.replace("WCOD",Oa),za=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",gs),Ha=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",gs),Ga=new RegExp("^"+Ba+ka+za+Ha+"$"),Va=["material","materials","bones","map"],On=["__proto__","constructor","prototype"],ji=class{constructor(t,e,n){let i=n||ft.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,s=n.length;i!==s;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},ft=class o{constructor(t,e,n){this.path=e,this.parsedPath=n||o.parseTrackName(e),this.node=o.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new o.Composite(t,e,n):new o(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Ua,"")}static parseTrackName(t){let e=Ga.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let s=n.nodeName.substring(i+1);Va.indexOf(s)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=s)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(s){for(let r=0;r<s.length;r++){let c=s[r];if(c.name===e||c.uuid===e)return c;let l=n(c.children);if(l)return l}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,s=e.propertyIndex;if(t||(t=o.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){bt("PropertyBinding: No target node found for track: "+this.path+".");return}if(On.includes(n)||On.includes(e.objectIndex)||On.includes(i)||On.includes(s)){pt("PropertyBinding: Can not bind to unsafe property for track: "+this.path+".");return}if(n){let a=e.objectIndex;switch(n){case"materials":if(!t.material){pt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){pt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){pt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===a){a=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){pt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){pt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){pt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(a!==void 0){if(t[a]===void 0){pt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[a]}}let r=t[i];if(r===void 0){let a=e.nodeName;pt("PropertyBinding: Trying to update property for track: "+a+"."+i+" but it wasn't found.",t);return}let c=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?c=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(c=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(s!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){pt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){pt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[s]!==void 0&&(s=t.morphTargetDictionary[s])}if(r[s]===void 0){pt("PropertyBinding: Trying to update property index for track: "+this.path+" but it wasn't found.",t);return}l=this.BindingType.ArrayElement,this.resolvedProperty=r,this.propertyIndex=s}else r.fromArray!==void 0&&r.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=r):Array.isArray(r)?(l=this.BindingType.EntireArray,this.resolvedProperty=r):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][c]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ft.Composite=ji;ft.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ft.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ft.prototype.GetterByBindingType=[ft.prototype._getValue_direct,ft.prototype._getValue_array,ft.prototype._getValue_arrayElement,ft.prototype._getValue_toArray];ft.prototype.SetterByBindingTypeAndVersioning=[[ft.prototype._setValue_direct,ft.prototype._setValue_direct_setNeedsUpdate,ft.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ft.prototype._setValue_array,ft.prototype._setValue_array_setNeedsUpdate,ft.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ft.prototype._setValue_arrayElement,ft.prototype._setValue_arrayElement_setNeedsUpdate,ft.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ft.prototype._setValue_fromArray,ft.prototype._setValue_fromArray_setNeedsUpdate,ft.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];dh=new Float32Array(1),Qi=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let s=this.elements;return s[0]=t,s[2]=e,s[1]=n,s[3]=i,this}},he=Wa();Ke=class{static toHalfFloat(t){return Xa(t)}static fromHalfFloat(t){return qa(t)}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}}));typeof window<"u"&&(window.__THREE__?bt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="188")});var ro,ao,oo,lo,co,ho,uo,fo,po,mo,go,xo,_o,vo,yo,Mo,bo,So,wo,Eo,To,Ao,Ro,Co,Po,Lo,Io,Do,No,Fo,Uo,Oo,Bo,ko,zo,Ho,Go,Vo,Wo,Xo,qo,Yo,Zo,Jo,Ko,$o,jo,Qo,tl,el,nl,il,sl,rl,al,ol,ll,cl,hl,ul,dl,fl,pl,ml,gl,xl,_l,vl,yl,Ml,bl,Sl,wl,El,Tl,Al,Rl,Cl,Pl,Ll,Il,Dl,Nl,Fl,Ul,Ol,Bl,kl,zl,Hl,Gl,Vl,Wl,Xl,ql,Yl,Zl,Jl,Kl,$l,jl,Ql,tc,ec,nc,ic,sc,rc,ac,oc,lc,cc,hc,uc,dc,fc,pc,mc,gc,xc,_c,vc,yc,Mc,bc,Sc,wc,Ec,Tc,Ac,Rc,Cc,Pc,Lc,Ic,Dc,Nc,Fc,Uc,Oc,Bc,ot,K,yr,kc,hm,um,dm,fm,pm,mm,gm,xm,zc,_m,$e=An(()=>{xs();xs();ro=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,ao=`#ifdef USE_ALPHAHASH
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
#endif`,oo=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,lo=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,co=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,ho=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,uo=`#ifdef USE_AOMAP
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
#endif`,fo=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,po=`#ifdef USE_BATCHING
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
#endif`,mo=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,go=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,xo=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,_o=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,vo=`#ifdef USE_IRIDESCENCE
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
#endif`,yo=`#ifdef USE_BUMPMAP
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
#endif`,Mo=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,bo=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,So=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,wo=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Eo=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,To=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Ao=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Ro=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Co=`#define PI 3.141592653589793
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
} // validated`,Po=`vec3 transformedNormal = objectNormal;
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
#endif`,Lo=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Io=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Do=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,No=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Fo="gl_FragColor = linearToOutputTexel( gl_FragColor );",Uo=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Oo=`#ifdef USE_ENVMAP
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
#endif`,Bo=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,ko=`#ifdef USE_ENVMAP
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
#endif`,zo=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Ho=`#ifdef USE_ENVMAP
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
#endif`,Go=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Vo=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Wo=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Xo=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,qo=`#ifdef USE_GRADIENTMAP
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
}`,Yo=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Zo=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Jo=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Ko=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,$o=`#ifdef USE_ANISOTROPY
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
#endif`,jo=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Qo=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,tl=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,el=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,nl=`PhysicalMaterial material;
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
#endif`,il=`uniform sampler2D dfgLUT;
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
}`,sl=`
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
#endif`,rl=`#if defined( RE_IndirectDiffuse )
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
#endif`,al=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,ol=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,ll=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,cl=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,hl=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ul=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,dl=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,fl=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,pl=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,ml=`#if defined( USE_POINTS_UV )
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
#endif`,gl=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,xl=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,_l=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,vl=`#if defined( USE_MORPHCOLORS )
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
#endif`,yl=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ml=`#ifdef USE_MORPHTARGETS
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
#endif`,bl=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Sl=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,wl=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,El=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Tl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Al=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Rl=`#ifdef USE_NORMALMAP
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
#endif`,Cl=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Pl=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Ll=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Il=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Dl=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Nl=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Fl=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Ul=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Ol=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Bl=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,kl=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,zl=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Hl=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Gl=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Vl=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Wl=`float getShadowMask() {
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
}`,Xl=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,ql=`#ifdef USE_SKINNING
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
#endif`,Yl=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Zl=`#ifdef USE_SKINNING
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
#endif`,Jl=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Kl=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,$l=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,jl=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Ql=`#ifdef USE_TRANSMISSION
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
#endif`,tc=`#ifdef USE_TRANSMISSION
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
#endif`,ec=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,nc=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ic=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,sc=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,rc=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,ac=`uniform sampler2D t2D;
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
}`,oc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,lc=`uniform float backgroundBlurriness;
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
}`,cc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,hc=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,uc=`#include <common>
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
}`,dc=`#if DEPTH_PACKING == 3200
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
}`,fc=`#define DISTANCE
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
}`,pc=`#define DISTANCE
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
}`,mc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,gc=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,xc=`uniform float scale;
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
}`,_c=`uniform vec3 diffuse;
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
}`,vc=`#include <common>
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
}`,yc=`uniform vec3 diffuse;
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
}`,Mc=`#define LAMBERT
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
}`,bc=`#define LAMBERT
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
}`,Sc=`#define MATCAP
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
}`,wc=`#define MATCAP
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
}`,Ec=`#define NORMAL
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
}`,Tc=`#define NORMAL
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
}`,Ac=`#define PHONG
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
}`,Rc=`#define PHONG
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
}`,Cc=`#define STANDARD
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
}`,Pc=`#define STANDARD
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
}`,Lc=`#define TOON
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
}`,Ic=`#define TOON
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
}`,Dc=`uniform float size;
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
}`,Nc=`uniform vec3 diffuse;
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
}`,Fc=`#include <common>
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
}`,Uc=`uniform vec3 color;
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
}`,Oc=`uniform float rotation;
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
}`,Bc=`uniform vec3 diffuse;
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
}`,ot={alphahash_fragment:ro,alphahash_pars_fragment:ao,alphamap_fragment:oo,alphamap_pars_fragment:lo,alphatest_fragment:co,alphatest_pars_fragment:ho,aomap_fragment:uo,aomap_pars_fragment:fo,batching_pars_vertex:po,batching_vertex:mo,begin_vertex:go,beginnormal_vertex:xo,bsdfs:_o,iridescence_fragment:vo,bumpmap_pars_fragment:yo,clipping_planes_fragment:Mo,clipping_planes_pars_fragment:bo,clipping_planes_pars_vertex:So,clipping_planes_vertex:wo,color_fragment:Eo,color_pars_fragment:To,color_pars_vertex:Ao,color_vertex:Ro,common:Co,defaultnormal_vertex:Po,displacementmap_pars_vertex:Lo,displacementmap_vertex:Io,emissivemap_fragment:Do,emissivemap_pars_fragment:No,colorspace_fragment:Fo,colorspace_pars_fragment:Uo,envmap_fragment:Oo,envmap_common_pars_fragment:Bo,envmap_pars_fragment:ko,envmap_pars_vertex:zo,envmap_physical_pars_fragment:$o,envmap_vertex:Ho,fog_vertex:Go,fog_pars_vertex:Vo,fog_fragment:Wo,fog_pars_fragment:Xo,gradientmap_pars_fragment:qo,lightmap_pars_fragment:Yo,lights_lambert_fragment:Zo,lights_lambert_pars_fragment:Jo,lights_pars_begin:Ko,lights_toon_fragment:jo,lights_toon_pars_fragment:Qo,lights_phong_fragment:tl,lights_phong_pars_fragment:el,lights_physical_fragment:nl,lights_physical_pars_fragment:il,lights_fragment_begin:sl,lights_fragment_maps:rl,lights_fragment_end:al,lightprobes_pars_fragment:ol,logdepthbuf_fragment:ll,logdepthbuf_pars_fragment:cl,logdepthbuf_pars_vertex:hl,logdepthbuf_vertex:ul,map_fragment:dl,map_pars_fragment:fl,map_particle_fragment:pl,map_particle_pars_fragment:ml,metalnessmap_fragment:gl,metalnessmap_pars_fragment:xl,morphinstance_vertex:_l,morphcolor_vertex:vl,morphnormal_vertex:yl,morphtarget_pars_vertex:Ml,morphtarget_vertex:bl,normal_fragment_begin:Sl,normal_fragment_maps:wl,normal_pars_fragment:El,normal_pars_vertex:Tl,normal_vertex:Al,normalmap_pars_fragment:Rl,clearcoat_normal_fragment_begin:Cl,clearcoat_normal_fragment_maps:Pl,clearcoat_pars_fragment:Ll,iridescence_pars_fragment:Il,opaque_fragment:Dl,packing:Nl,premultiplied_alpha_fragment:Fl,project_vertex:Ul,dithering_fragment:Ol,dithering_pars_fragment:Bl,roughnessmap_fragment:kl,roughnessmap_pars_fragment:zl,shadowmap_pars_fragment:Hl,shadowmap_pars_vertex:Gl,shadowmap_vertex:Vl,shadowmask_pars_fragment:Wl,skinbase_vertex:Xl,skinning_pars_vertex:ql,skinning_vertex:Yl,skinnormal_vertex:Zl,specularmap_fragment:Jl,specularmap_pars_fragment:Kl,tonemapping_fragment:$l,tonemapping_pars_fragment:jl,transmission_fragment:Ql,transmission_pars_fragment:tc,uv_pars_fragment:ec,uv_pars_vertex:nc,uv_vertex:ic,worldpos_vertex:sc,background_vert:rc,background_frag:ac,backgroundCube_vert:oc,backgroundCube_frag:lc,cube_vert:cc,cube_frag:hc,depth_vert:uc,depth_frag:dc,distance_vert:fc,distance_frag:pc,equirect_vert:mc,equirect_frag:gc,linedashed_vert:xc,linedashed_frag:_c,meshbasic_vert:vc,meshbasic_frag:yc,meshlambert_vert:Mc,meshlambert_frag:bc,meshmatcap_vert:Sc,meshmatcap_frag:wc,meshnormal_vert:Ec,meshnormal_frag:Tc,meshphong_vert:Ac,meshphong_frag:Rc,meshphysical_vert:Cc,meshphysical_frag:Pc,meshtoon_vert:Lc,meshtoon_frag:Ic,points_vert:Dc,points_frag:Nc,shadow_vert:Fc,shadow_frag:Uc,sprite_vert:Oc,sprite_frag:Bc},K={common:{diffuse:{value:new gt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new nt},alphaMap:{value:null},alphaMapTransform:{value:new nt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new nt}},envmap:{envMap:{value:null},envMapRotation:{value:new nt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new nt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new nt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new nt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new nt},normalScale:{value:new vt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new nt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new nt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new nt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new nt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new gt(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new gt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new nt},alphaTest:{value:0},uvTransform:{value:new nt}},sprite:{diffuse:{value:new gt(16777215)},opacity:{value:1},center:{value:new vt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new nt},alphaMap:{value:null},alphaMapTransform:{value:new nt},alphaTest:{value:0}}},yr={basic:{uniforms:Ut([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.fog]),vertexShader:ot.meshbasic_vert,fragmentShader:ot.meshbasic_frag},lambert:{uniforms:Ut([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.fog,K.lights,{emissive:{value:new gt(0)},envMapIntensity:{value:1}}]),vertexShader:ot.meshlambert_vert,fragmentShader:ot.meshlambert_frag},phong:{uniforms:Ut([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.fog,K.lights,{emissive:{value:new gt(0)},specular:{value:new gt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:ot.meshphong_vert,fragmentShader:ot.meshphong_frag},standard:{uniforms:Ut([K.common,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.roughnessmap,K.metalnessmap,K.fog,K.lights,{emissive:{value:new gt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ot.meshphysical_vert,fragmentShader:ot.meshphysical_frag},toon:{uniforms:Ut([K.common,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.gradientmap,K.fog,K.lights,{emissive:{value:new gt(0)}}]),vertexShader:ot.meshtoon_vert,fragmentShader:ot.meshtoon_frag},matcap:{uniforms:Ut([K.common,K.bumpmap,K.normalmap,K.displacementmap,K.fog,{matcap:{value:null}}]),vertexShader:ot.meshmatcap_vert,fragmentShader:ot.meshmatcap_frag},points:{uniforms:Ut([K.points,K.fog]),vertexShader:ot.points_vert,fragmentShader:ot.points_frag},dashed:{uniforms:Ut([K.common,K.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ot.linedashed_vert,fragmentShader:ot.linedashed_frag},depth:{uniforms:Ut([K.common,K.displacementmap]),vertexShader:ot.depth_vert,fragmentShader:ot.depth_frag},normal:{uniforms:Ut([K.common,K.bumpmap,K.normalmap,K.displacementmap,{opacity:{value:1}}]),vertexShader:ot.meshnormal_vert,fragmentShader:ot.meshnormal_frag},sprite:{uniforms:Ut([K.sprite,K.fog]),vertexShader:ot.sprite_vert,fragmentShader:ot.sprite_frag},background:{uniforms:{uvTransform:{value:new nt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ot.background_vert,fragmentShader:ot.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new nt}},vertexShader:ot.backgroundCube_vert,fragmentShader:ot.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ot.cube_vert,fragmentShader:ot.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ot.equirect_vert,fragmentShader:ot.equirect_frag},distance:{uniforms:Ut([K.common,K.displacementmap,{referencePosition:{value:new G},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ot.distance_vert,fragmentShader:ot.distance_frag},shadow:{uniforms:Ut([K.lights,K.fog,{color:{value:new gt(0)},opacity:{value:1}}]),vertexShader:ot.shadow_vert,fragmentShader:ot.shadow_frag}};yr.physical={uniforms:Ut([yr.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new nt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new nt},clearcoatNormalScale:{value:new vt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new nt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new nt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new nt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new nt},sheen:{value:0},sheenColor:{value:new gt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new nt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new nt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new nt},transmissionSamplerSize:{value:new vt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new nt},attenuationDistance:{value:0},attenuationColor:{value:new gt(0)},specularColor:{value:new gt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new nt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new nt},anisotropyVector:{value:new vt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new nt}}]),vertexShader:ot.meshphysical_vert,fragmentShader:ot.meshphysical_frag};kc=new nt;kc.set(-1,0,0,0,1,0,0,0,1);hm={[is]:"LINEAR_TONE_MAPPING",[ss]:"REINHARD_TONE_MAPPING",[rs]:"CINEON_TONE_MAPPING",[as]:"ACES_FILMIC_TONE_MAPPING",[ls]:"AGX_TONE_MAPPING",[cs]:"NEUTRAL_TONE_MAPPING",[os]:"CUSTOM_TONE_MAPPING"},um=new Float32Array(16),dm=new Float32Array(9),fm=new Float32Array(4),pm={[is]:"Linear",[ss]:"Reinhard",[rs]:"Cineon",[as]:"ACESFilmic",[ls]:"AgX",[cs]:"Neutral",[os]:"Custom"},mm={[sr]:"SHADOWMAP_TYPE_PCF",[rr]:"SHADOWMAP_TYPE_VSM"},gm={[ur]:"ENVMAP_MODE_REFRACTION"},xm={[lr]:"ENVMAP_BLENDING_MULTIPLY",[cr]:"ENVMAP_BLENDING_MIX",[hr]:"ENVMAP_BLENDING_ADD"},zc=new nt;zc.set(-1,0,0,0,1,0,0,0,1);_m=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183])});function Qt(o){let t=o>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Yt(o,t){let e=Math.floor(o),n=Math.floor(t),i=o-e,s=t-n,r=i*i*(3-2*i),c=s*s*(3-2*s);return k(k(ci(e,n),ci(e+1,n),r),k(ci(e,n+1),ci(e+1,n+1),r),c)*2-1}function Re(o,t){let e=o.id*37.7;return o.R*(1+.15*je(Math.cos(t)*1.7+e,Math.sin(t)*1.7+e,3))}function tn(o,t,e){if(o===wr&&t===Er&&e===Tr)return bs;let n=t-o.c[0],i=e-o.c[2];return bs=Math.hypot(n,i)/Re(o,Math.atan2(i,n)),wr=o,Er=t,Tr=e,bs}function Xc(o,t){for(let e of Wc){let n=o-e.c[0],i=t-e.c[2];if(n*n+i*i<1.44*e.R*e.R&&tn(e,o,t)<=1)return e}return null}function Ct(o,t){let e=Xc(o,t);if(!e)return null;let n=tn(e,o,t),i=e.c[1],s=i+.9*je(o*.045+9,t*.045-4,4)+.16*Yt(o*.35,t*.35);for(let r of e.hills){let c=Math.hypot(o-r.x,t-r.z)/r.r;c<1.6&&(s+=r.h*Math.exp(-c*c*2.2)*(1+.25*je(o*.12,t*.12,3)))}if(e.id===1){let r=Math.hypot(o-Lt.x,t-Lt.z)/Lt.r;if(r<1.25&&(s=k(Lt.y-Lt.depth*(1-Math.min(1,r)**2),s,y(.93,1.25,r))),t>se.z0-4){let c=Math.abs(o-se.x-1.2*Math.sin(t*.16)*y(se.z0,se.z0+8,t)*(1-y(-160,-150,t)))/se.half;c<1.8&&(s=k(hi.topY-.9,s,y(.7,1.8,c)))}}for(let r of[e.station,e.beacon])s=k(i+(e.id?1.4:1),s,y(2.2,6.5,Math.hypot(o-r.x,t-r.z)));return s-2.6*y(.93,1,n)**2}var yt,st,k,y,ci,je,Ss,Rt,Lt,se,hi,ui,bn,Qe,Wc,wr,Er,Tr,bs,At,Sn,te=An(()=>{yt=Math.PI*2,st=(o,t,e)=>o<t?t:o>e?e:o,k=(o,t,e)=>o+(t-o)*e,y=(o,t,e)=>{let n=st((e-o)/(t-o),0,1);return n*n*(3-2*n)};ci=(o,t)=>{let e=Math.imul(o|0,374761393)+Math.imul(t|0,668265263);return e=Math.imul(e^e>>>13,1274126177),((e^e>>>16)>>>0)/4294967296};je=(o,t,e=4)=>{let n=.5,i=0,s=1;for(let r=0;r<e;r++)i+=n*Yt(o*s,t*s),s*=2.03,n*=.5;return i},Ss=-46,Rt=[{id:0,name:"Meadow Isle",c:[0,0,0],R:48,depth:44,station:{x:0,z:27,yaw:0},beacon:{x:-34,z:-12},hills:[{x:-32,z:6,r:17,h:9},{x:31,z:16,r:15,h:6},{x:24,z:-26,r:12,h:4}]},{id:1,name:"Falls Isle",c:[10,10,-215],R:66,depth:62,station:{x:6,z:-254,yaw:Math.PI},beacon:{x:-18,z:-170},hills:[{x:-30,z:-222,r:22,h:17},{x:52,z:-232,r:18,h:12},{x:42,z:-182,r:13,h:5}]}],Lt={x:14,z:-205,r:25,y:9,depth:4},se={x:14,z0:-182,z1:-146,half:3.6},hi={x:14,width:7.2,topY:8.8,bottomY:-58},ui={x:6,z:-6,r:16},bn={x:3.2,z:10.2,r:6},Qe=[{x:-30,y:6,z:-72,r:7},{x:34,y:14,z:-88,r:8},{x:-8,y:-7,z:-98,r:6},{x:-46,y:19,z:-118,r:9},{x:58,y:3,z:-124,r:7},{x:-62,y:28,z:-172,r:8},{x:88,y:24,z:-196,r:10}],Wc=Rt.filter((o,t)=>{let e=Rt.findIndex(n=>n.c===o.c);return o.land=e===t?Rt.slice(0,t).filter((n,i)=>Rt.findIndex(s=>s.c===n.c)===i).length:Rt[e].land,e===t});wr=null,Er=0,Tr=0,bs=0;At=(o,t,e,n=2.2,i=-1)=>({x:o,z:t,r:e,up:n,islet:i}),Sn=[[At(-9,-4,1.1),At(12,-14,1.1),At(-24,-18,1.2,2.6),At(3,-36,1.3),At(-30,-72,1.8,2.6,0),At(34,-88,1.9,2.6,1),At(-8,-98,1.9,2.6,2),At(-46,-118,2.3,3,3),At(58,-124,2.3,3,4)],[At(-14,-232,1.1),At(32,-230,1.1),At(-10,-196,1.3,2.8),At(40,-196,1.4,2.8),At(4,-166,1.5,3),At(-62,-172,2.1,3,5),At(88,-196,2.1,3,6),At(58,-124,2.4,3,4),At(-46,-118,2.4,3,3)]];for(let o of Sn)for(let t of o)t.y=t.islet>=0?Qe[t.islet].y:Ct(t.x,t.z),t.cy=t.y+t.up;for(let o of Rt)o.station.y=Ct(o.station.x,o.station.z),o.beacon.y=Ct(o.beacon.x,o.beacon.z),o.beacon.cy=o.beacon.y+6});var Dr={};ca(Dr,{ATMOS_GLSL:()=>Ir,atmos:()=>Ts,atmosInternal:()=>Es,atmosUniforms:()=>Yc,initAtmos:()=>qc});function qc(o){let t=o.U||(o.U={});for(let e in Ce)t[e]?t[e].value==null&&(t[e].value=Ce[e].value):t[e]=Ce[e];return Ce=t,t}function Yc(o){let t=o&&o.U&&o.U.uFogCol?o.U:Ce;return Object.assign({},t,Lr(t))}function Ts(o,t={}){if(Array.isArray(o)){for(let r of o)Ts(r,t);return o}if(!o||Cr.has(o))return o;if(Cr.add(o),"fog"in o&&(o.fog=!1),o.isShaderMaterial)return console.warn("[atmos] ShaderMaterial: use ATMOS_GLSL and atmosUniforms(ctx)"),o;let e=o.onBeforeCompile,n=o.customProgramCacheKey,i=!!t.additive||o.blending===oi,s=n!==Zc?n.call(o):e===Je.prototype.onBeforeCompile?"":e.toString();return o.onBeforeCompile=function(r,c){e.call(o,r,c),Object.assign(r.uniforms,Lr(Ce));let l=r.vertexShader.includes("<project_vertex>")||r.vertexShader.includes("mvPosition");r.vertexShader=`varying vec3 vAtmosRel;
`+Pr(r.vertexShader,l?`
  vAtmosRel = mvPosition.xyz * mat3( viewMatrix );
`:`
  vAtmosRel = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz - cameraPosition;
`);let a=i?`
  gl_FragColor.rgb *= atmosFade( cameraPosition + vAtmosRel, cameraPosition );
`:`
  gl_FragColor.rgb = applyAtmos( gl_FragColor.rgb, cameraPosition + vAtmosRel, cameraPosition );
`,h=r.fragmentShader;h.includes("#include <opaque_fragment>")?h=h.replace("#include <opaque_fragment>","#include <opaque_fragment>"+a):h.includes("#include <tonemapping_fragment>")?h=h.replace("#include <tonemapping_fragment>",a+"#include <tonemapping_fragment>"):h=Pr(h,a),r.fragmentShader=`varying vec3 vAtmosRel;
`+Ir+h},o.customProgramCacheKey=()=>"atmos"+(i?"+":"")+"|"+s,o.needsUpdate=!0,o}var Ar,en,ws,Rr,Ce,Es,Lr,Ir,Cr,Zc,Pr,As=An(()=>{$e();te();Ar=G,en=gt,ws=o=>({value:o}),Rr={uTime:()=>0,uWind:()=>new Ar(2,0,-1),uGust:()=>.3,uSunDir:()=>new Ar(.18,.28,-.94).normalize(),uSunCol:()=>new en(4.6,3.3,2),uSkyTop:()=>new en(.1,.24,.55),uSkyHor:()=>new en(.75,.6,.45),uSkyGlow:()=>new en(1.3,.8,.4),uFogCol:()=>new en(.5,.5,.55),uFogDen:()=>.0014,uNight:()=>0,uDusk:()=>.2,uHit:()=>new Ne(0,0,0,99)},Ce={};for(let o in Rr)Ce[o]=ws(Rr[o]());Es={atGlowDir:ws(Ce.uSunDir.value.clone()),atCloudCol:ws(new en(.6,.55,.6))};Lr=o=>({atFogCol:o.uFogCol,atFogDen:o.uFogDen,atGlow:o.uSkyGlow,atGlowDir:Es.atGlowDir,atCloudCol:Es.atCloudCol}),Ir=`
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
  float sink = 1.0 - smoothstep(${(Ss-7).toFixed(1)}, ${(Ss+9).toFixed(1)}, wp.y);
  col = mix(col, atCloudCol, sink * smoothstep(1.0, 14.0, length(d)));
  // near things take the plain haze, far things the sun-tinted one: no red film over the meadow
  vec3 hz = mix(atFogCol, atmosHaze(normalize(d + vec3(0.0, 1e-5, 0.0))), smoothstep(10.0, 170.0, length(d)));
  return mix(hz, col, atmosFade(wp, cam));
}
#endif
`,Cr=new WeakSet,Zc=Je.prototype.customProgramCacheKey,Pr=(o,t)=>{let e=o.lastIndexOf("}");return o.slice(0,e)+t+o.slice(e)}});$e();var Hc="skyward-world",Ms="parts";function pe(o,t=new Map){if(o===null||typeof o!="object"||ArrayBuffer.isView(o))return o;if(t.has(o))return t.get(o);let e;if(o.isBufferGeometry){t.set(o,e={$:o.isInstancedBufferGeometry?"ig":"g"}),e.at={};for(let n in o.attributes)e.at[n]=pe(o.attributes[n],t);e.ix=pe(o.index,t),e.ud=pe(o.userData,t),e.bs=pe(o.boundingSphere,t),e.bb=pe(o.boundingBox,t)}else if(o.isBufferAttribute)t.set(o,e={$:"a",d:o.array,n:o.itemSize,z:o.normalized});else if(o.isSphere)t.set(o,e={$:"s",c:o.center.toArray(),r:o.radius});else if(o.isBox3)t.set(o,e={$:"b",a:o.min.toArray(),b:o.max.toArray()});else if(Array.isArray(o)){t.set(o,e=[]);for(let n of o)e.push(pe(n,t))}else{t.set(o,e={});for(let n in o)e[n]=pe(o[n],t)}return e}var Gc=o=>new Promise((t,e)=>{o.onsuccess=()=>t(o.result),o.onerror=o.onblocked=()=>e(o.error||new Error("store busy"))});function Vc(){let o=indexedDB.open(Hc,1);return o.onupgradeneeded=()=>o.result.createObjectStore(Ms),Gc(o)}async function Sr(o,t,e){let n=await Vc();try{let i=n.transaction(Ms,"readwrite");i.objectStore(Ms).put(e,o+"/"+t),await new Promise((s,r)=>{i.oncomplete=s,i.onerror=i.onabort=()=>r(i.error)})}finally{n.close()}}$e();As();te();var kt=(o,t,e)=>{let n=Math.imul(o,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return n=Math.imul(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296};function Oe(o,t,e){let n=Math.floor(o),i=Math.floor(t),s=Math.floor(e),r=o-n,c=t-i,l=e-s;r=r*r*(3-2*r),c=c*c*(3-2*c),l=l*l*(3-2*l);let a=k(k(kt(n,i,s),kt(n+1,i,s),r),k(kt(n,i+1,s),kt(n+1,i+1,s),r),c),h=k(k(kt(n,i,s+1),kt(n+1,i,s+1),r),k(kt(n,i+1,s+1),kt(n+1,i+1,s+1),r),c);return k(a,h,l)*2-1}var pi=(o,t,e)=>.6*Oe(o,t,e)+.3*Oe(o*2.1,t*2.1,e*2.1)+.15*Oe(o*4.3,t*4.3,e*4.3),Jc=256;function Or(o,t,e,n){let i=o*e,s=t*e,r=Math.floor(i),c=Math.floor(s),l=i-r,a=s-c;l=l*l*(3-2*l),a=a*a*(3-2*a);let h=r%e,f=c%e,d=(r+1)%e,p=(c+1)%e;return k(k(kt(h,f,n),kt(d,f,n),l),k(kt(h,p,n),kt(d,p,n),l),a)}var di=(o,t,e,n,i)=>{let s=.5,r=0,c=0;for(let l=0;l<i;l++)r+=s*Or(o,t,e,n+l),c+=s,e*=2,s*=.55;return r/c};function Nr(o,t,e,n){let i=o*e,s=t*e,r=Math.floor(i),c=Math.floor(s),l=9,a=9;for(let h=-1;h<=1;h++)for(let f=-1;f<=1;f++){let d=(r+f+e)%e,p=(c+h+e)%e,u=r+f+kt(d,p,n)-i,m=c+h+kt(d,p,n+77)-s,_=Math.sqrt(u*u+m*m);_<l?(a=l,l=_):_<a&&(a=_)}return[l,a]}function Br(){let o=Jc,t=new Uint8Array(o*o*4),e=new Float32Array(o*o),n=new Float32Array(o*o),i=(c,l,a)=>Math.round(255*st((c-l)/(a-l),0,1));for(let c=0,l=0;c<o;c++)for(let a=0;a<o;a++,l++){let h=a/o,f=c/o,d=di(h,f,8,3,4),p=di(h,f,24,11,3),u=Nr(h,f,22,5);t[l*4]=i(d,.2,.8),t[l*4+1]=i(p,.2,.8),t[l*4+2]=i(u[1]-u[0],0,.6),t[l*4+3]=i(u[0],0,.9);let m=di(h,f,5,41,3),_=(h+.22*(d-.5)+1)%1,v=(f+.22*(m-.5)+1)%1,M=Nr(_,v,6,21),g=1-Math.abs(di(_,v,7,51,4)*2-1)*2.4,x=st((M[1]-M[0])/.09,0,1),b=y(.46,.62,Or(h,f,9,61)),w=1-(1-x)*b,T=st(g,-.4,1);e[l]=.62*T+.42*M[0]+.55*p+.4*Math.sqrt(w),n[l]=st(.45+.55*y(-.35,.35,T),0,1)*(.35+.65*w)}let s=new Uint8Array(o*o*4),r=(c,l)=>e[(l+o)%o*o+(c+o)%o];for(let c=0,l=0;c<o;c++)for(let a=0;a<o;a++,l++){let h=(r(a-1,c)-r(a+1,c))*2.2,f=(r(a,c-1)-r(a,c+1))*2.2,d=1/Math.hypot(h,f,1);s[l*4]=128+127*h*d,s[l*4+1]=128+127*f*d,s[l*4+2]=i(e[l],.35,1.75),s[l*4+3]=255*n[l]}return{a:t,b:s}}var Am={value:new vt(1,0)};var nn=class{constructor(){this.p=[],this.m=[],this.a=[],this.i=[]}get n(){return this.p.length/3}v(t,e,n,i,s,r,c,l=1,a=0){return this.p.push(t,e,n),this.m.push(i*255,s*255,r*255,c*255),this.a.push(l*255,a*255),this.p.length/3-1}t(t,e,n){this.i.push(t,e,n)}strip(t,e,n,i){let s=0,r=0;for(;s<e||r<i;){let c=t+s%e,l=n+r%i;r>=i||s<e&&(s+1)/e<=(r+1)/i?(this.t(c,t+(s+1)%e,l),s++):(this.t(c,n+(r+1)%i,l),r++)}}build(){let t=new Bt;return t.setAttribute("position",new mt(this.p,3)),t.setAttribute("aMix",new Ft(new Uint8Array(this.m),4,!0)),t.setAttribute("aAO",new Ft(new Uint8Array(this.a),2,!0)),t.setIndex(this.i),t.computeVertexNormals(),t.computeBoundingSphere(),t}},Cs=[{kind:"arch",x:24,z:-20,yaw:-.5,s:1},{kind:"stones",x:-19,z:14,yaw:.5,s:1},{kind:"arch",x:-21,z:-207,yaw:.75,s:1.35},{kind:"pillars",x:45,z:-208,yaw:-.2,s:1.25}],Kc=(o,t,e,n,i,s)=>{let r=i-e,c=s-n,l=st(((o-e)*r+(t-n)*c)/(r*r+c*c),0,1);return[Math.hypot(o-e-r*l,t-n-c*l),l]},mi=[];for(let o=0;o<2;o++){let t=Rt[o].station,e=t.y+2.2;for(let i of Sn[o])mi.push([t.x,e,t.z,i.x,i.cy,i.z,i.r+.8]);let n=Rt[1-o].beacon;mi.push([t.x,e,t.z,n.x,n.cy,n.z,5])}mi.push([0,4,27,hi.x,9,-146,6],[0,4,27,hi.x,-30,-146,4]);function gi(o,t,e,n,i){for(let s of mi){let[r,c]=Kc(o,t,s[0],s[2],s[3],s[5]);if(c>=.999&&r>s[6]+e)continue;let l=k(s[1],s[4],c)+3*c*(1-c);if(r<s[6]+.7||r<e+s[6]&&l>n-1.5&&l<i+1.5)return!0}return!1}function xi(o,t){return t>se.z0-6?Math.abs(o-se.x-1.2*Math.sin(t*.16)*y(se.z0,se.z0+8,t)*(1-y(-160,-150,t)))/se.half:9}var _i=(o,t)=>Math.hypot(o-Lt.x,t-Lt.z)/Lt.r;function wn(o,t,e){let n=Qe[o],i=Math.hypot(t-n.x,e-n.z)/n.r;return n.y+.35*Yt(t*.3+5,e*.3)*y(.12,.5,i)-1.6*y(.6,1.1,i)**2}var fi=null;function Ps(){if(fi)return fi;let o=[],t=Qt(90417),e=[4.6,3.6,1.7],n=[5.2,3,1.6],i=[9.2,8.2,11.5],s=(a,h,f,d,p,u=-1)=>{let m=u>=0?wn(u,h,f):Ct(h,f);o.push({x:h,y:m-.15,z:f,kind:d,s:p,rot:t()*yt,tint:t(),isl:a,islet:u,r:e[d]*p})},r=(a,h,f,d,p)=>{if(tn(a,h,f)>.9)return!1;let u=Ct(h,f);if(Math.hypot(Ct(h+1,f)-u,Ct(h,f+1)-u)>.75)return!1;for(let m of[a.station,a.beacon])if(Math.hypot(h-m.x,f-m.z)<7.5)return!1;for(let m of Sn)for(let _ of m)if(_.islet<0&&Math.hypot(h-_.x,f-_.z)<2.5+e[d]*p)return!1;if(a.id===0&&Math.hypot(h-ui.x,f-ui.z)<ui.r-1||a.id===1&&(_i(h,f)<1.17||xi(h,f)<2.6))return!1;for(let m of Cs)if(Math.hypot(h-m.x,f-m.z)<6.5)return!1;for(let m of o)if(Math.hypot(h-m.x,f-m.z)<(e[d]*p+m.r)*.72)return!1;return!gi(h,f,e[d]*p,u+n[d]*p,u+i[d]*p)},c=[[0,-13.5,3.5,0,1.12],[0,-31,7,0,1.45],[0,31,14,1,1.25],[1,18.5,-233.5,1,1.05],[1,-29,-221,0,1.7],[1,52,-231,0,1.5],[1,-8,-224,0,1]];for(let[a,h,f,d,p]of c)r(Rt[a],h,f,d,p)&&s(a,h,f,d,p);for(let a of Rt){let h=a.id?40:24,f=0;for(let d=0;d<900&&f<h;d++){let p=t()*yt,u=Math.sqrt(t())*.9,m=Re(a,p)*u,_=a.c[0]+Math.cos(p)*m,v=a.c[2]+Math.sin(p)*m,M=je(_*.05+40,v*.05,2);if(M<-.12)continue;let g=M>.2?1:t()<.45?0:t()<.6?2:1,x=.7+t()*.55;r(a,_,v,g,x)&&(s(a.id,_,v,g,x),f++)}}Qe.forEach((a,h)=>{let f=0;for(let d=0;d<40&&f<(a.r>7.5?3:2);d++){let p=t()*yt,u=a.r*(.45+t()*.25),m=a.x+Math.cos(p)*u,_=a.z+Math.sin(p)*u,v=f===0?0:t()<.5?2:1,M=.42+t()*.24,g=wn(h,m,_);Math.hypot(m-a.x,_-a.z)<1.2+e[v]*M*.8||gi(m,_,e[v]*M,g+n[v]*M,g+i[v]*M)||(s(a.z<-108?1:0,m,_,v,M,h),f++)}});let l=Rt[1].station;return fi=o.filter(a=>{if(a.isl!==1||a.islet>=0)return!0;let h=a.z-l.z,f=(a.x-l.x)/Math.max(1,h),d=a.r/Math.max(4,h);return h>0&&h<170&&f+d>-.03&&f-d<.5?!1:!(a.z>-196&&a.x>2-a.r&&a.x<30+a.r)}),fi}function $c(o,t,e,n,i){let s=1,r=0,c=0,l=1;if(o.id===1){let a=_i(t,e),h=xi(t,e);r=Math.max(1-y(1.04,1.13,a),1-y(1.15,1.6,h))*(1-y(Lt.y+.3,Lt.y+1.1,n)),a<1.1&&(l*=k(.65,1,y(Lt.y-3,Lt.y,n)))}c=1-y(1.7,2.6,Math.hypot(t-o.station.x,e-o.station.z)+Yt(t,e)*.35),c=Math.max(c,(1-y(.5,1.5,Ls(o,t,e)+.3*Yt(t*.9,e*.9)))*.9,1-y(2.4,4.4,Math.hypot(t-o.beacon.x,e-o.beacon.z))),s=st(1-r-c,0,1);for(let a of Ps())if(a.islet<0){let h=t-a.x,f=e-a.z;h*h+f*f<36&&(l*=k(a.kind===2?.6:.72,1,y(.2,a.r*1.05,Math.hypot(h,f))))}for(let a of o.hills){let h=Math.hypot(t-a.x,e-a.z)/a.r;l*=k(1,.86,y(.5,.85,h)*(1-y(.85,1.3,h)))}return[s*(1-.35*y(.96,1,i)),r,c,l]}function kr(o,t){let e=o.station,n=o.beacon,i=1-t,s=o.id?-26:-17,r=o.id?-212:6;return[i*i*e.x+2*i*t*s+t*t*n.x,i*i*e.z+2*i*t*r+t*t*n.z]}var jc=Rt.map(o=>Array.from({length:33},(t,e)=>kr(o,e/32)));function Ls(o,t,e){let n=99,i=jc[o.id];for(let s=0;s<32;s++){let r=i[s][0],c=i[s][1],l=i[s+1][0]-r,a=i[s+1][1]-c,h=st(((t-r)*l+(e-c)*a)/(l*l+a*a),0,1),f=t-r-l*h,d=e-c-a*h;if(f*f+d*d>n*n*1.000001)continue;let p=Math.hypot(f,d);p<n&&(n=p)}return n}function Is(o,t,e,n,i,s,r,c=1){let l=r*13.7,a=m=>m<.09?k(1,.95,m/.09):.95*Math.pow(1-(m-.09)/.91,1.28),h=[Yt(r+.5,3.5)*t.R*.16,Yt(r+.5,9.5)*t.R*.16],f=st(t.R/48,.16,1.4),d=.05/Math.max(.35,Math.min(1,f*1.4)),p=-1,u=6.4*f;for(let m=0;m<=n;m++){let _=Math.pow(m/n,1.18),v=o.n;for(let M=0;M<e;M++){let g=M/e*yt,x=Math.cos(g),b=Math.sin(g),w=s(g),N=i(g)-t.depth*_,E=w*a(_),D=t.c[0]+x*E,S=t.c[2]+b*E,C=1-Math.abs(pi(x*2.6+l,_*1.1,b*2.6-l))*2.6,P=pi(D*d*2.4,N*d*1.3,S*d*2.4),F=(N/(5.2*f)+.7*Oe(x*2+l,0,b*2)+50)%1,I=y(0,.07,_),V=st(E/(9*f),.06,1),R=pi(D*d*7,N*d*4,S*d*7),z=I*V*u*(.8*C-.3+.85*P+.34*R+.42*(y(0,.65,F)-y(.86,1,F)-.4));E=Math.max(.02,E+z)+(m?Math.sin(Math.min(1,_/.035)*Math.PI)*.35*f:0),N+=I*P*3.2*f*(1-_);let H=st(.62+z/u*.6+.25*R,.28,1)*k(1,.72,y(.05,.5,_))*k(.72,1,y(0,.05,_)),X=c*(1-y(.02,.2+.1*Yt(g*6,r),_));o.v(t.c[0]+x*E+h[0]*_*_,N,t.c[2]+b*E+h[1]*_*_,X,0,0,0,m?H:.8)}p>=0&&o.strip(p,e,v,e),p=v}return{at(m,_){let v=.09+.91*(1-Math.pow(st(m/.95,0,1),.78125));return{q:v,y:i(_)-t.depth*v,x:t.c[0]+Math.cos(_)*s(_)*m+h[0]*v*v,z:t.c[2]+Math.sin(_)*s(_)*m+h[1]*v*v}}}}function Ds(o,t,e,n,i,s,r,c,l){let a=-1,h=Yt(l,1.5)*i*.8,f=Yt(l,7.5)*i*.8;for(let d=0;d<=c;d++){let p=d/c,u=o.n,m=e-s*p;for(let _=0;_<r;_++){let v=_/r*yt,M=Math.cos(v),g=Math.sin(v),x=pi(M*1.6+l,p*3.2,g*1.6),b=1-Math.abs(Oe(M*2.2-l,p,g*2.2))*1.4,w=Math.max(.02,i*Math.pow(1-p,1.15)*(.7+.85*x+.45*b)+i*.2*((m/3.1+40)%1-.5)*(1-p));o.v(t+M*w+h*p*p,m+x*.8,n+g*w+f*p*p,0,0,0,0,st(.45+.4*b+.25*p,.3,1))}a>=0&&o.strip(a,r,u,r),a=u}}function Ns(o,t,e,n,i,s,r){let c=Math.max(4,Math.round(t.R/e)),l=o.v(t.c[0],i(t.c[0],t.c[2]),t.c[2],1,0,0,0),a=1;for(let h=1;h<=c;h++){let f=h===c?.9995:h/c,d=h===c?n:Math.max(6,Math.round(yt*t.R*f/e)),p=o.n;for(let u=0;u<d;u++){let m=u/d*yt,_=r(m)*f,v=t.c[0]+Math.cos(m)*_,M=t.c[2]+Math.sin(m)*_,g=i(v,M,f),x=s(v,M,g,f);o.v(v,g,M,x[0],x[1],x[2],0,x[3])}if(a===1)for(let u=0;u<d;u++)o.t(l,p+(u+1)%d,p+u);else o.strip(l,a,p,d);l=p,a=d}}function Qc(o,t,e){let n=new nn,i=.92*t,s=Math.round(yt*o.R/(1.5*t)),r=Math.round(o.depth/(1.05*t)),c=u=>Re(o,u)*.9995,l=(u,m)=>{let _=Ct(u,m);return _===null?o.c[1]-2.6:_};if(e==="top")return Ns(n,o,i,s,l,(u,m,_,v)=>$c(o,u,m,_,v),u=>Re(o,u)),n.build();let a=new Map,f=Is(n,o,s,r,u=>{let m=a.get(u);if(m===void 0){let _=c(u);m=l(o.c[0]+Math.cos(u)*_,o.c[2]+Math.sin(u)*_),a.set(u,m)}return m},c,o.id+1),d=Qt(511+o.id),p=o.id?17:13;for(let u=0;u<p;u++){let m=(u+d()*.8)/p*yt*2,_=.28+d()*.46,v=f.at(_,m),M=(.085+d()*d()*.13)*o.R;Ds(n,v.x,v.y+M*1.3,v.z,M,M*1.3+o.depth*(.1+d()*.3),Math.max(7,Math.round(20/t)),Math.max(6,Math.round(20/t)),u*3.7+o.id*50+.5)}return n.build()}var zr=(o,t)=>Qc(Rt[o],{hi:1,uHi:1.15,lo:2.3,uLo:2.3}[t],t[0]==="u"?"under":"top");function Hr(){let o=new nn,t=Qt(733);Qe.forEach((n,i)=>{let s={id:i+3,c:[n.x,n.y,n.z],R:n.r*1.08,depth:n.r*(1.7+t()*.7)},r=h=>Re(s,h),c=40;Ns(o,s,.8,c,(h,f)=>wn(i,h,f),(h,f,d,p)=>{let u=Math.hypot(h-n.x,f-n.z),m=1-y(.7,1.6,u+.3*Yt(h,f));return[1-m,0,m,1]},r);let l=h=>r(h)*.9995,a=Is(o,s,c,18,h=>wn(i,n.x+Math.cos(h)*l(h),n.z+Math.sin(h)*l(h)),l,i+7);for(let h=0;h<3;h++){let f=t()*yt,d=a.at(.3+t()*.3,f),p=n.r*(.13+t()*.1);Ds(o,d.x,d.y+p*1.5,d.z,p,n.r*(.7+t()*.7),9,8,90+i*5+h)}});let e=(n,i,s,r,c,l)=>{let f=-1;for(let d=0;d<=7;d++){let p=d/7,u=o.n;for(let m=0;m<9;m++){let _=m/9*yt,v=Math.cos(_),M=Math.sin(_),g=1+.55*Oe(v*1.4+c,p*2.2,M*1.4),x=r*Math.pow(Math.sin(Math.PI*st(p*.9+.06,0,1)),.7)*(1.1-.75*p)*g;o.v(n+v*x,i+r*(.55-1.9*p)*(.8+.2*g),s+M*x,d<3?.9:0,0,0,0,1-.4*p,l)}if(f>=0)o.strip(f,9,u,9);else{let m=o.v(n,i+r*.6,s,1,0,0,0,1,l);for(let _=0;_<9;_++)o.t(m,u+(_+1)%9,u+_)}f=u}};for(let n of Rt)for(let i=0,s=0;i<160&&s<(n.id?24:18);i++){let r=t()*yt,c=n.R*(1.18+t()*.42),l=n.c[0]+Math.cos(r)*c,a=n.c[2]+Math.sin(r)*c,h=n.c[1]-3-t()*t()*n.depth*.8,f=.5+t()*t()*2.6;gi(l,a,f+2,h-3,h+3)||(e(l,h,a,f,i*1.3+n.id*40,.1+t()*.9),s++)}return o.build()}var th=[[-205,34,-430,52,78],[236,52,-500,66,96],[-75,92,-680,58,90],[330,6,-300,54,70],[-330,10,-250,60,84],[70,34,-760,70,110],[-170,26,210,46,70],[190,44,300,62,92],[20,78,470,56,88],[-60,14,640,74,110]];function Gr(){let o=new nn,t=Qt(2207),e=new Fe(1,1),n=e.attributes.position;return th.forEach(([i,s,r,c,l],a)=>{let h={id:a+11,c:[i,s,r],R:c,depth:l},f=u=>Re(h,u),d=(u,m,_=0)=>s+c*.2*Math.max(0,je(u*2.4/c+a,m*2.4/c,3)+.25)*(1-_)*1.6-1.5*_;Ns(o,h,c/6,30,d,()=>[1,0,0,1],f);let p=Is(o,h,30,13,u=>d(i+Math.cos(u)*f(u)*.9995,r+Math.sin(u)*f(u)*.9995,.9995),u=>f(u)*.9995,a+21);for(let u=0;u<4;u++){let m=t()*yt,_=p.at(.3+t()*.4,m),v=c*(.08+t()*.07);Ds(o,_.x,_.y+v*1.5,_.z,v,l*(.2+t()*.3),6,5,200+a*9+u)}for(let u=0;u<9;u++){let m=t()*yt,_=Math.sqrt(t())*.75,v=i+Math.cos(m)*c*_,M=r+Math.sin(m)*c*_,g=d(v,M,_),x=c*(.05+t()*.05),b=o.n;for(let w=0;w<n.count;w++)o.v(v+n.getX(w)*x*1.5,g+x*(1.5+n.getY(w)*(.8+.3*t())),M+n.getZ(w)*x*1.5,1,0,0,0,.6);for(let w=0;w<n.count;w+=3)o.t(b+w,b+w+1,b+w+2)}}),e.dispose(),o.build()}var xt=new G,Rs=new G;function Fr(o,t,e,n,i,s,r=3,c=.05){let l=new mn(1,1,1,r,Math.max(r,Math.min(7,Math.round(n/Math.max(e,i)*r))),r),a=l.attributes.position,h=o.n,f=l.index,d=.16*Math.min(e,n,i),p=new Map,u=[];for(let m=0;m<a.count;m++){xt.fromBufferAttribute(a,m);let _=xt.toArray().map(x=>x.toFixed(3)).join();if(p.has(_)){u.push(p.get(_));continue}xt.set(xt.x*e,xt.y*n,xt.z*i),Rs.set(st(xt.x,-e/2+d,e/2-d),st(xt.y,-n/2+d,n/2-d),st(xt.z,-i/2+d,i/2-d));let v=xt.clone().sub(Rs);v.lengthSq()>1e-9&&v.setLength(d),xt.copy(Rs).add(v);let M=Oe(xt.x*2+s,xt.y*2,xt.z*2)*c*2;xt.addScaledVector(v,M*5).applyMatrix4(t);let g=o.v(xt.x,xt.y,xt.z,.25,0,0,1,st(.72+M*3+.2*(a.getY(m)+.5),.4,1));p.set(_,g),u.push(g)}for(let m=0;m<f.count;m+=3)o.t(u[f.getX(m)],u[f.getX(m+1)],u[f.getX(m+2)]);return l.dispose(),h}function Vr(){let o=new nn,t=Qt(4411),e=[],n=new Pt,i=new jt,s=new we,r=new Pt,c=new G(1,1,1),l=(v,M,g,x,b,w,T,N,E,D,S)=>{n.compose(xt.set(M,g,x),i.setFromEuler(s.set(b,w,T)),c).premultiply(v),Fr(o,n,N,E,D,t()*90,S)},a=(v,M,g,x,b,w)=>{let T=xt.set(M,g,x).applyMatrix4(v).clone(),N=xt.set(0,0,1).transformDirection(v).clone();e.push({v:T,n:N,s:b,id:w})};for(let v of Cs){let M=Ct(v.x,v.z),g=v.s,x=r.compose(new G(v.x,M,v.z),new jt().setFromEuler(new we(0,v.yaw,0)),c).clone(),b=(w,T)=>(xt.set(w,0,T).applyMatrix4(x),(Ct(xt.x,xt.z)??M)-M);if(v.kind==="arch"){let w=2.6*g,T=4.4*g;for(let E of[-1,1]){let D=b(E*w,0)-.5,S=5;for(let C=0;C<S;C++){let P=(T-D)/(S-C);l(x,E*w+(t()-.5)*.08,D+P/2,(t()-.5)*.08,0,(t()-.5)*.12,0,(1.35-C*.05)*g,P*.985,(1.25-C*.04)*g,3),C>0&&C<4&&a(x,E*w,D+P/2,.7*g,.75*g,e.length),D+=P}}let N=9;for(let E=0;E<N;E++){if(E===6||E===7)continue;let D=Math.PI*(1-(E+.5)/N);l(x,Math.cos(D)*w*1.02,T+Math.sin(D)*w*1.02,0,0,0,D-Math.PI/2,1*g,1*g,1.15*g,2)}l(x,w*.55,b(w*.55,1.6)+.25,1.7*g,.5,.4,.3,1*g,1*g,1.1*g,2),l(x,w*1.5,b(w*1.5,2.2)+.2,2.2*g,.2,1.1,1.2,.9*g,.9*g,1.1*g,2)}else if(v.kind==="pillars"){for(let w=0;w<4;w++){let T=(w-1.5)*3.3*g,N=[5.6,3.1,6.4,1.9][w]*g,E=b(T,0)-.4;l(x,T,E+.3,0,0,0,0,1.7*g,.6,1.7*g,2),l(x,T,E+.5+N/2,0,(t()-.5)*.06,t(),(t()-.5)*.06,1*g,N,1*g,3),N>3&&a(x,T,E+N*.55,.62*g,.8*g,e.length),w===2&&l(x,T,E+.6+N,0,.05,.1,.03,1.6*g,.5,1.6*g,2)}l(x,-1.2,b(-1.2,2.4)+.35,2.4,0,.5,1.45,.95*g,3.2,.95*g,3)}else for(let w=0;w<5;w++){let T=w*1.05-.6,N=Math.cos(T)*3.4,E=Math.sin(T)*3.4-1,D=1.5+t()*1.9;l(x,N,b(N,E)+D*.42,E,(t()-.5)*.16,-T+.4,(t()-.5)*.2,.9+t()*.3,D,.5,3)}}for(let v of Rt){let M=(x,b,w,T,N)=>{let E=Ct(x,b),D=Ct(x+.4,b)-Ct(x-.4,b),S=Ct(x,b+.4)-Ct(x,b-.4);n.compose(xt.set(x,E-.1,b),i.setFromEuler(s.set(S/.8,N,-D/.8,"XZY")),c),Fr(o,n,w,.26,T,t()*99,2,.03)},g=v.station;M(g.x,g.z,1.15,1.15,.3);for(let x=0;x<2;x++){let b=x?11:6,w=x?1.95:1.12;for(let T=0;T<b;T++){if(x&&t()<.2)continue;let N=(T+x*.4)/b*yt;M(g.x+Math.cos(N)*w,g.z+Math.sin(N)*w,.72,.92,-N+(t()-.5)*.25)}}for(let x=.09,b=0;x<.94;x+=v.id?.0155:.022,b++){let w=kr(v,x);M(w[0]+(t()-.5)*.5,w[1]+(t()-.5)*.4,.62+t()*.45,.55+t()*.35,t()*3)}}let h=[],f=[],d=[],p=[],u=new G(0,1,0),m=new G;e.forEach(({v,n:M,s:g,id:x},b)=>{m.crossVectors(u,M).normalize();for(let w=0;w<1;w++){let T=h.length/3;for(let[N,E]of[[-1,-1],[1,-1],[1,1],[-1,1]])h.push(v.x+M.x*.13+m.x*N*g*.5,v.y+E*g*.5,v.z+M.z*.13+m.z*N*g*.5),f.push(N,E),d.push(x);p.push(T,T+1,T+2,T,T+2,T+3)}});let _=new Bt;return _.setAttribute("position",new mt(h,3)),_.setAttribute("uv",new mt(f,2)),_.setAttribute("aId",new mt(d,1)),_.setIndex(p),{ruins:o.build(),glyphs:_}}$e();te();var Pe=(o,t)=>new mt(o,t);var eh=256;function Us(o){let t=Rt[o],e=eh,n=t.R*1.2,i=new Uint16Array(e*e*4),s=new Float32Array(e*e),r=Ke.toHalfFloat,c=2*n/e,l=t.c[1];for(let h=0,f=0;h<e;h++)for(let d=0;d<e;d++,f++)s[f]=Ct(t.c[0]-n+(d+.5)*c,t.c[2]-n+(h+.5)*c)??NaN;let a=Ps().filter(h=>h.isl===t.id&&h.islet<0);for(let h=0,f=0;h<e;h++)for(let d=0;d<e;d++,f++){let p=s[f],u=0,m=0,_=0;if(p===p){let v=t.c[0]-n+(d+.5)*c,M=t.c[2]-n+(h+.5)*c,g=s[f-1],x=s[f+1],b=s[f-e],w=s[f+e];m=((x===x?x:p)-(g===g?g:p))/(2*c),_=((w===w?w:p)-(b===b?b:p))/(2*c);let T=tn(t,v,M),N=y(.9,.95,T)*1.9;if(u=(1-y(.6+N,1+N,Math.hypot(m,_)))*(1-y(.985,.999,T)),u*=y(1.8,2.8,Math.hypot(v-t.station.x,M-t.station.z))*y(3,5,Math.hypot(v-t.beacon.x,M-t.beacon.z))*y(.55,1.25,Ls(t,v,M)),t.id===1&&(u*=y(Lt.y+.15,Lt.y+.8,p+(_i(v,M)>1.4?9:0))*y(1.35,1.8,xi(v,M))),t.id===0&&(u*=k(.4,1,y(bn.r-1,bn.r+5,Math.hypot(v-bn.x,(M-bn.z)*1.1)))),u>0)for(let E of a){let D=Math.hypot(v-E.x,M-E.z);D<2&&(u*=k(.25,1,y(.5,2,D)))}}else p=l-3;i[f*4]=r(p-l),i[f*4+1]=r(u),i[f*4+2]=r(m),i[f*4+3]=r(_)}return{d:i,half:n,base:l,...ih(i,e,1/(2*n))}}var nh=[.8,1.9,4,.3];function ih(o,t,e){let n=Ke.fromHalfFloat,i=new Float32Array(t*t),s=new Uint8Array(t*t);for(let c=0;c<t*t;c++)i[c]=n(o[c*4]),s[c]=o[c*4+1]>0?1:0;let r=nh.map(c=>{let l=Math.ceil(c*e*t)+1,a=new Uint8Array(t*t),h=new Uint8Array(t*t);for(let f=0;f<t;f++)for(let d=0;d<t;d++)s[f*t+d]&&a.fill(1,f*t+Math.max(0,d-l),f*t+Math.min(t,d+l+1));for(let f=0;f<t;f++)for(let d=0;d<t;d++)if(a[f*t+d])for(let p=Math.max(0,f-l);p<=Math.min(t-1,f+l);p++)h[p*t+d]=1;return h});return{N:t,h:i,grow:r}}function qr(){let e=new Float32Array(65536),n=Qt(8123),i=[];for(let p=0;p<34;p++){let u=n()*yt,m=Math.sqrt(n())*.72;i.push([Math.cos(u)*m,Math.sin(u)*m,u+(n()-.5)*1.6,.17+n()*.12,.55+n()*.45])}let s=[];for(let p=0;p<46;p++){let u=n()*yt;s.push([Math.cos(u),Math.sin(u),.55+n()*.42,.5+n()*.5,(n()-.5)*.3,(n()-.5)*.3])}let r=i.map(p=>[Math.cos(p[2]),Math.sin(p[2])]);for(let p=0;p<128;p++)for(let u=0;u<128;u++){let m=(u+.5)/128*2-1,_=(p+.5)/128*2-1,v=(p*256+u)*2;for(let M=0;M<34;M++){let g=i[M],x=g[3],b=g[4],w=r[M][0],T=r[M][1],N=m-g[0],E=_-g[1],D=(N*w+E*T)/x,S=(-N*T+E*w)/(x*.52),C=1-D*D;C>0&&Math.abs(S)<C&&(e[v]=b*(.8+.2*Math.min(1,Math.abs(S)*5))*(.75+.25*D),e[v+1]=1)}v=(p*256+u+128)*2;for(let M=0;M<46;M++){let g=s[M],x=g[0],b=g[1],w=g[2],T=g[3],N=g[4],E=g[5],D=m-N,S=_-E,C=st((D*x+S*b)/w,0,1);Math.hypot(D-x*w*C,S-b*w*C)<.05*(1.15-C)&&(e[v]=T*(.6+.4*C),e[v+1]=1)}}let c=[],l=256,a=128,h=e,f=(p,u,m,_)=>{let v=1;if(_>0){let g=.2,x=8;for(let b=0;b<12;b++){v=(g+x)/2;let w=0;for(let T=0;T<u*m;T++)p[T*2+1]*v>.42&&w++;w/(u*m)<_?g=v:x=v}}let M=new Uint8Array(u*m*4);for(let g=0;g<u*m;g++){let x=p[g*2+1],b=x>.001?p[g*2]/x:.6;M[g*4]=M[g*4+1]=M[g*4+2]=255*st(b,0,1),M[g*4+3]=255*st(x*v,0,1)}return M},d=0;for(let p=0;p<256*128;p++)e[p*2+1]>.42&&d++;for(d/=256*128,c.push({data:f(h,l,a,0),width:l,height:a});l>1||a>1;){let p=Math.max(1,l>>1),u=Math.max(1,a>>1),m=new Float32Array(p*u*2);for(let _=0;_<u;_++)for(let v=0;v<p;v++)for(let M=0;M<2;M++){let g=0;for(let x=0;x<2;x++)for(let b=0;b<2;b++)g+=h[(Math.min(a-1,_*2+x)*l+Math.min(l-1,v*2+b))*2+M];m[(_*p+v)*2+M]=g/4}h=m,l=p,a=u,c.push({data:f(h,l,a,Math.min(1,d*1.05)),width:l,height:a})}return c}var et=(o,t,e)=>new G(o,t,e),En=class{constructor(t,e=0){this.lite=e,this.p=[],this.n=[],this.l=[],this.c=[],this.i=[],this.R=Qt(t)}v(t,e,n,i,s,r,c,l,a,h){return this.p.push(t.x,t.y,t.z),this.n.push(e.x,e.y,e.z),this.l.push(n,i,s,r),this.c.push(c,l,a,h),this.p.length/3-1}tube(t,e,n,i,s,r=0){let c=new gn(t),l=this.lite?2:Math.max(3,t.length*2),a=et(),h=et(),f=et(),d=et(),p=et(.13,.2,1).normalize(),u=-1;this.lite&&(i=4);for(let m=0;m<=l;m++){let _=m/l,v=c.getPoint(_);c.getTangent(_,a),h.crossVectors(a,p).normalize(),f.crossVectors(a,h);let M=this.p.length/3;for(let g=0;g<i;g++){let x=g/i*yt,b=k(e,n,Math.pow(_,.8))*(1+r*Math.exp(-_*9)*(.8+.7*Math.cos(x*3+1)));d.copy(h).multiplyScalar(Math.cos(x)).addScaledVector(f,Math.sin(x)),this.v(v.clone().addScaledVector(d,b),d,-1,_*6,v.y*.004*v.y*.12,.6+.4*_,s[0],s[1],s[2],0)}if(u>=0)for(let g=0;g<i;g++){let x=(g+1)%i;this.i.push(u+g,u+x,M+g,u+x,M+x,M+g)}u=M}}blob(t,e,n,i,s,r,c,l,a,h=0){let f=this.R;if(this.lite&&(s=Math.round(s*.42),r*=1.42),a){let _=new Fe(this.lite?1.12:1,this.lite?0:1),v=_.attributes.position,M=new Map,g=[];for(let x=0;x<v.count;x++){let b=et().fromBufferAttribute(v,x),w=b.toArray().map(T=>T.toFixed(2)).join();M.has(w)||M.set(w,this.v(et(t.x+b.x*e*a,t.y+b.y*n*a,t.z+b.z*i*a),b,-2,0,.35,.62+.25*b.y,l[0],l[1],l[2],.5)),g.push(M.get(w))}this.i.push(...g),_.dispose()}let d=et(),p=et(),u=et(),m=et();for(let _=0;_<s;_++){let v=1-2*(_+.5)/s,M=h?k(v,Math.abs(v)*.9+.05,h):v,g=_*2.39996+f()*.5,x=Math.sqrt(1-M*M);d.set(Math.cos(g)*x,M,Math.sin(g)*x);let b=.8+f()*.28,w=et(t.x+d.x*e*b,t.y+d.y*n*b,t.z+d.z*i*b);p.set(d.x/e,d.y/n,d.z/i).normalize();let T=p.clone().add(et(f()-.5,f()-.5,f()-.5).multiplyScalar(1.1)).normalize();u.set(f()-.5,f()*.4,f()-.5).cross(T).normalize(),m.crossVectors(T,u);let N=r*(.75+f()*.5),E=this.p.length/3,D=st(.52+.4*d.y+.16*f(),.25,1),S=.85+f()*.3,C=.55+.45*f(),P=p.clone().multiplyScalar(.8).add(et(0,.35,0));for(let[F,I]of[[-1,-1],[1,-1],[1,1],[-1,1]])this.v(w.clone().addScaledVector(u,F*N).addScaledVector(m,I*N),P.clone().addScaledVector(u,F*.25).addScaledVector(m,I*.25).normalize(),c*.5+(F*.5+.5)*.496+.002,I*.5+.5,C+(F+I)*.1,D,l[0]*S,l[1]*S,l[2]*S,1);this.i.push(E,E+1,E+2,E,E+2,E+3)}}geo(t){let e=this.p.length/3,n=t.i.map(r=>r+e),i=this.i.slice();for(let r of["p","n","l","c"])for(let c of t[r])this[r].push(c);this.i=i;let s=this.geo0();return s.userData.lite=new fe(n,1),s}geo0(){let t=0,e=[];for(let i=0;i<this.i.length;)this.c[this.i[i]*4+3]>.75?(t++&1&&e.push(...this.i.slice(i,i+6)),i+=6):(e.push(this.i[i],this.i[i+1],this.i[i+2]),i+=3);let n=new Ue;return n.userData.far=new fe(e,1),n.setAttribute("position",Pe(this.p,3)),n.setAttribute("normal",Pe(this.n,3)),n.setAttribute("aL",Pe(this.l,4)),n.setAttribute("aC",Pe(this.c,4)),n.setIndex(this.i),n}};function Yr(){let o=Wr(0),t=Wr(1);return o.map((e,n)=>e.geo(t[n]))}function Wr(o){let t=[.13,.085,.06],e=new En(11,o),n=new En(23,o),i=new En(37,o);{let s=et(.75,4.6,.1);e.tube([et(0,-.4,0),et(.1,1.4,.12),et(.62,3.1,-.1),s],.36,.2,8,t,.9);let r=[[-1.9,6.1,.6,2.2,.62],[2.9,6.6,-.5,2.3,.62],[.6,7.3,-2,2,.58],[.9,7,2.1,2,.58],[.5,8.2,.1,2.35,.72]];for(let[c,l,a,h,f]of r)e.tube([s.clone(),et(k(s.x,c,.45),k(s.y,l,.45)+.25,k(s.z,a,.45)),et(c,l-.1,a)],.17,.05,5,t),e.blob(et(c,l,a),h,f,h*.95,46,.66,1,[.062,.125,.045],.72,.55)}{let s=et(-.2,2.6,.15);n.tube([et(0,-.4,0),et(.25,1,0),et(-.05,1.9,.1),s],.34,.22,8,[.12,.075,.07],.8);for(let[r,c,l,a]of[[-1.7,4.5,.5,1.55],[1.5,4.4,.9,1.6],[.2,4.7,-1.6,1.6],[.1,6.3,.2,1.85],[-.4,4.4,1.9,1.35],[1.5,5.8,-.9,1.25]])n.tube([s.clone(),et(k(s.x,r,.5),k(s.y,c,.4),k(s.z,l,.5)),et(r,c-.4,l)],.15,.05,5,[.12,.075,.07]),n.blob(et(r,c,l),a,a*.8,a,44,.6,0,[.78,.3,.34],.74)}{i.tube([et(0,-.4,0),et(.06,2,.03),et(-.05,5,0),et(0,9,0)],.22,.05,7,t,.6);for(let[s,r,c,l]of[[2.7,.95,1.3,40],[4.6,1.2,1.6,54],[6.8,1.05,1.6,48],[8.9,.72,1.4,34],[10.4,.36,1.1,16]])i.blob(et(Math.sin(s*1.7)*.14,s,Math.cos(s*2.1)*.14),r,c,r,l,.52,0,[.17,.215,.045],.78)}return[e,n,i]}var Tn=class{constructor(){this.p=[],this.n=[],this.k=[],this.s=[],this.i=[]}v(t,e,n,i,s,r){return this.p.push(t.x,t.y,t.z),this.n.push(e.x,e.y,e.z),this.k.push(n[0],n[1],n[2],i),this.s.push(s,r),this.p.length/3-1}lathe(t,e,n,i,s,r,c,l=0){let a=-1;for(let h=0;h<t.length;h++){let[f,d,p,u]=t[h],m=t[Math.max(0,h-1)],_=t[Math.min(t.length-1,h+1)],v=-(_[0]-m[0]),M=_[1]-m[1],g=this.p.length/3;for(let x=0;x<n;x++){let b=x/n*yt,w=Math.cos(b),T=Math.sin(b);this.v(et(i+w*f+d*l,s+d,r+T*f),et(w*M,v,T*M).normalize(),e.map(N=>N*u),p,c,.8)}if(a>=0)for(let x=0;x<n;x++){let b=(x+1)%n;this.i.push(a+x,g+x,a+b,a+b,g+x,g+b)}a=g}}geo(){let t=new Ue;return t.setAttribute("position",Pe(this.p,3)),t.setAttribute("normal",Pe(this.n,3)),t.setAttribute("aK",Pe(this.k,4)),t.setAttribute("aS",Pe(this.s,2)),t.setIndex(this.i),t}};function Xr(){let o=Qt(601),t=new Tn,e=new Tn,n=new Tn;for(let s=0;s<8;s++){let r=s/8*yt+o()*.4,c=Math.cos(r),l=Math.sin(r),a=.8+o()*.35,h=d=>et(c*a*d,.62*Math.sin(d*2.15)*a,l*a*d),f=8;for(let d=0;d<f;d++){let p=d/f,u=(d+.55)/f,m=h(p),_=h((d+1)/f),v=.27*Math.sin(Math.PI*Math.pow(u,.6))*a+.02,M=[.07+.05*u,.17+.1*u,.045];for(let g of[-1,1]){let x=h(Math.min(1,u+.1)).add(et(-l*g*v,-v*.25,c*g*v)),b=et(-l*g*.3,1,c*g*.3).normalize(),w=Fs(t,m,b,M,u),T=Fs(t,_,b,M,u),N=Fs(t,x,b,M.map(E=>E*1.35),u);t.i.push(w,T,N)}}}let i=[[0,0,.34,.3],[.3,.12,.2,.2],[-.16,.26,.24,.17],[-.26,-.18,.14,.12]];for(let[s,r,c,l]of i){e.lathe([[l*.24,-.05,0,.7],[l*.16,c,.35,1]],[.62,.56,.46],5,s,0,r,.05);let a=h=>[[h*.15,c,1,1],[h*.95,c-h*.06,.75,1],[h,c+h*.05,.3,.9],[h*.82,c+h*.42,.22,1],[h*.45,c+h*.66,.16,1.1],[.001,c+h*.74,.14,1.15]];e.lathe(a(l),[.16,.42,.5],8,s,0,r,.08)}for(let s=0;s<3;s++){let r=s*2.1+.4,c=1+s*.22,l=Math.cos(r),a=Math.sin(r),h=d=>et(l*.62*d*d*c,c*(d*1.25-.42*d*d*d),a*.62*d*d*c),f=-1;for(let d=0;d<=7;d++){let p=d/7,u=h(p),m=n.p.length/3;for(let _=0;_<4;_++){let v=_/4*yt,M=.022*(1.3-p);n.v(et(u.x+Math.cos(v)*M,u.y,u.z+Math.sin(v)*M),et(Math.cos(v),.2,Math.sin(v)),[.09,.17,.08],.03,p*.5,.8)}if(f>=0)for(let _=0;_<4;_++){let v=(_+1)%4;n.i.push(f+_,m+_,f+v,f+v,m+_,m+v)}f=m}for(let d=0;d<4;d++){let p=.52+d*.155,u=h(p),m=.095-d*.011;n.lathe([[.012,.02,.1,.8],[m*.7,-m*.5,.45,1],[m*.86,-m*1.4,.8,1],[m*1.3,-m*2.1,1,1.1],[m*.5,-m*1.3,1,1.2]],[.52,.4,.86],5,u.x,u.y-.03,u.z,p*.6+.1)}for(let d=0;d<2;d++){let p=r+2+d*2,u=et(0,1,0),m=n.v(et(0,0,0),u,[.05,.12,.04],0,0,.6),_=n.v(et(Math.cos(p-.3)*.3,.16,Math.sin(p-.3)*.3),u,[.08,.18,.06],0,.1,.9),v=n.v(et(Math.cos(p+.3)*.3,.16,Math.sin(p+.3)*.3),u,[.08,.18,.06],0,.1,.9),M=n.v(et(Math.cos(p)*.62,.1,Math.sin(p)*.62),u,[.11,.24,.08],0,.1,1);n.i.push(m,_,M,m,M,v)}}return[t.geo(),e.geo(),n.geo()]}var Fs=(o,t,e,n,i)=>o.v(t,e,n,.02,.15+i*.6,.55+.45*i);var Dm=new Float32Array(20),Nm=new Pt,Fm=new G(9e9,0,0),Um=new G,Om=new G;Xr.cache=Xr();$e();te();var sh=o=>o,rh=null;try{let o=await Promise.resolve().then(()=>(As(),Dr));o.atmos&&(sh=o.atmos),o.ATMOS_GLSL&&(rh=o)}catch{}var ah=0,ge=1;function oh(o,t){return o.map(e=>{let[n,i,s]=e.a,r=e.k??.1,c=t[e.bone]??0,l=!!e.sub,a={t:ah,ax:n,ay:i,az:s,k:Math.max(r,1e-4),bone:c,sub:l,col:e.color||[.5,.5,.5],mark:e.mark??0,u0:0,u1:0,bx:0,by:0,bz:0,r1:0,r2:0,l2:1,rr:0,a2:1,il2:1,sx:e.sx??1,m:null,R:null,w:1,reach:0,cx:0,cy:0,cz:0,cr:0,cs:1};if(Array.isArray(e.u)?(a.u0=e.u[0],a.u1=e.u[1]):a.u0=a.u1=e.u??.5,e.type==="ellipsoid"){if(a.t=ge,e.b){let h=e.b[0]-n,f=e.b[1]-i,d=e.b[2]-s,p=Math.hypot(h,f,d)||1e-6;h/=p,f/=p,d/=p;let u=1-h*h,m=-h*f,_=-h*d,v=Math.hypot(u,m,_);v<.05&&(u=0,m=0,_=1,v=1),u/=v,m/=v,_/=v;let M=f*_-d*m,g=d*u-h*_,x=h*m-f*u;a.ax=(n+e.b[0])/2,a.ay=(i+e.b[1])/2,a.az=(s+e.b[2])/2,a.m=[u,m,_,h,f,d,M,g,x],a.R=[e.r1,p/2,e.r2??e.r1]}else a.m=[1,0,0,0,1,0,0,0,1],a.R=e.r||[e.r1,e.r1,e.r1];a.reach=Math.max(...a.R),a.w=e.w??.8*(a.R[0]+a.R[2])/2,a.minR=Math.min(...a.R)}else{let h=e.b||[n,i+.001,s];a.bx=h[0]-n,a.by=h[1]-i,a.bz=h[2]-s,a.r1=e.r1,a.r2=e.r2??(e.type==="cone"?.004:e.r1),a.l2=Math.max(a.bx**2+a.by**2+a.bz**2,1e-9),a.rr=a.r1-a.r2,a.a2=Math.max(a.l2-a.rr*a.rr,1e-9),a.il2=1/a.l2,a.reach=Math.sqrt(a.l2)+Math.max(a.r1,a.r2),a.w=e.w??.8*(a.r1+a.r2)/2}return a.t===ge?(a.cx=a.ax,a.cy=a.ay,a.cz=a.az,a.cr=a.reach,a.cs=a.minR/a.reach):(a.cx=a.ax+a.bx*a.sx/2,a.cy=a.ay+a.by/2,a.cz=a.az+a.bz/2,a.cr=(Math.sqrt(a.l2)/2+Math.max(a.r1,a.r2))*Math.max(1,a.sx),a.cs=a.sx<1?.5+.5*a.sx:1/a.sx),a})}function Os(o,t,e,n){let i=t-o.ax,s=e-o.ay,r=n-o.az;if(o.t===ge){let _=o.m,v=o.R,M=(_[0]*i+_[1]*s+_[2]*r)/v[0],g=(_[3]*i+_[4]*s+_[5]*r)/v[1],x=(_[6]*i+_[7]*s+_[8]*r)/v[2],b=Math.sqrt(M*M+g*g+x*x);if(b<1e-4)return-o.minR;let w=M/v[0],T=g/v[1],N=x/v[2];return b*(b-1)/Math.sqrt(w*w+T*T+N*N)}let c=o.sx;c!==1&&(i/=c);let l=o.l2,a=i*o.bx+s*o.by+r*o.bz,h=a-l,f=l*(l*(i*i+s*s+r*r)-a*a);f<0&&(f=0);let d=a*a*l,p=h*h*l,u=(o.rr<0?-1:1)*o.rr*o.rr*f,m;return(h<0?-1:1)*o.a2*p>u?m=Math.sqrt(f+p)*o.il2-o.r2:(a<0?-1:1)*o.a2*d<u?m=Math.sqrt(f+d)*o.il2-o.r1:m=(Math.sqrt(f*o.a2*o.il2)+a*o.rr)*o.il2-o.r1,c<1?m*(.5+.5*c):m}function lh(o,t,e,n){if(o.t!==ge)return Os(o,t,e,n)*(o.sx>1?1/o.sx:1);let i=o.m,s=o.R,r=t-o.ax,c=e-o.ay,l=n-o.az,a=Math.max(0,Math.abs(i[0]*r+i[1]*c+i[2]*l)-s[0]),h=Math.max(0,Math.abs(i[3]*r+i[4]*c+i[5]*l)-s[1]),f=Math.max(0,Math.abs(i[6]*r+i[7]*c+i[8]*l)-s[2]);return Math.sqrt(a*a+h*h+f*f)}function me(o,t,e,n,i){let s=1e3;for(let r=0;r<o.length;r++){let c=o[r],l=c.k,a=e-c.cx,h=n-c.cy,f=i-c.cz,d=Math.max(0,(c.sub?l-s:s+l)/c.cs)+c.cr+1e-6;if(a*a+h*h+f*f>d*d)continue;let p=Os(c,e,n,i);if(c.sub){let u=l-Math.abs(s+p);s=Math.max(s,-p),u>0&&(s+=u*u/(4*l))}else{let u=l-Math.abs(s-p);p<s&&(s=p),u>0&&(s-=u*u/(4*l))}}if(t!==null){let r=t-n,c=.04,l=c-Math.abs(s-r);s=Math.max(s,r),l>0&&(s+=l*l/(4*c))}return s}var St=8;function Zr(o,t,e,n,i,s){let r=1e9,c=1e9,l=1e9,a=-1e9,h=-1e9,f=-1e9;if(n)[r,c,l]=n.c.map(L=>L-n.r-e),[a,h,f]=n.c.map(L=>L+n.r+e);else for(let L of o)if(!L.sub){let A=L.t===ge?0:L.bx,U=L.t===ge?0:L.by,q=L.t===ge?0:L.bz,Y=L.t===ge?L.reach:Math.max(L.r1,L.r2),$=Y*Math.max(1,L.sx);r=Math.min(r,L.ax-$,L.ax+A-$),a=Math.max(a,L.ax+$,L.ax+A+$),c=Math.min(c,L.ay-Y,L.ay+U-Y),h=Math.max(h,L.ay+Y,L.ay+U+Y),l=Math.min(l,L.az-Y,L.az+q-Y),f=Math.max(f,L.az+Y,L.az+q+Y)}t!==null&&(c=Math.max(c,t));let d=2*e,p=Math.max(-r,a)+d;!n||Math.abs(n.c[0])<1e-6?(r=-Math.ceil(p/e)*e,a=-r):(r-=d,a+=d),c-=d,l-=d,h+=d,f+=d;let u=Math.ceil((a-r)/e/St)+1,m=Math.ceil((h-c)/e/St)+1,_=Math.ceil((f-l)/e/St)+1,v=u*St,M=m*St,g=_*St,x=v,b=v*M,w=new Float32Array(v*M*g),T=new Int32Array(v*M*g).fill(-1),N=e*St/2,E=N*1.7321,D=E*1.35+e*2.5,S=[],C=(L,A,U,q,Y)=>{let $=(Y-1)/2,J=me(L,t,r+(A+$)*e,c+(U+$)*e,l+(q+$)*e),j=Math.abs(J)>($*1.7321+1)*1.6*e;if(!j&&Y===4){for(let tt=0;tt<8;tt++)C(L,A+(tt&1)*2,U+(tt>>1&1)*2,q+(tt>>2)*2,2);return}for(let tt=0;tt<Y;tt++)for(let lt=0;lt<Y;lt++)for(let it=0;it<Y;it++)w[A+it+(U+lt)*x+(q+tt)*b]=j?J<0?-1e3:1e3:me(L,t,r+(A+it)*e,c+(U+lt)*e,l+(q+tt)*e)};for(let L=0;L<_;L++)for(let A=0;A<m;A++)for(let U=0;U<u;U++){let q=r+U*St*e+N,Y=c+A*St*e+N,$=l+L*St*e+N,J=null,j=1e3;if(!n||Math.hypot(q-n.c[0],Y-n.c[1],$-n.c[2])<n.r+E+e){let ut=me(o,null,q,Y,$);j=ut,(Math.abs(ut)<D||t!==null&&ut<D&&Math.abs(Y-t)<D)&&(J=o.filter(_t=>lh(_t,q,Y,$)<E*1.2+e*2+Math.max(_t.k,_t.sub?0:_t.w)))}let lt=U*St,it=A*St,rt=L*St;if(!J){let ut=j<0?-1e3:1e3;for(let _t=0;_t<St;_t++)for(let Et=0;Et<St;Et++)w.fill(ut,lt+(it+Et)*x+(rt+_t)*b,lt+St+(it+Et)*x+(rt+_t)*b);continue}S.push({ox:lt,oy:it,oz:rt,live:J}),C(J,lt,it,rt,4),C(J,lt+4,it,rt,4),C(J,lt,it+4,rt,4),C(J,lt+4,it+4,rt,4),C(J,lt,it,rt+4,4),C(J,lt+4,it,rt+4,4),C(J,lt,it+4,rt+4,4),C(J,lt+4,it+4,rt+4,4)}let P=new Int32Array(8),F=new Float64Array(8),I=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],V=e*.35,R=[0,0,0],z=(L,A,U,q)=>{let Y=me(L,t,A+V,U-V,q-V),$=me(L,t,A-V,U-V,q+V),J=me(L,t,A-V,U+V,q-V),j=me(L,t,A+V,U+V,q+V);return R[0]=(Y-$-J+j)/(4*V),R[1]=(-Y-$+J+j)/(4*V),R[2]=(-Y+$-J+j)/(4*V),(Y+$+J+j)/4};for(let L of S)for(let A=0;A<St;A++)for(let U=0;U<St;U++)for(let q=0;q<St;q++){let Y=L.ox+q,$=L.oy+U,J=L.oz+A;if(Y+1>=v||$+1>=M||J+1>=g)continue;let j=Y+$*x+J*b;if(w[j]===1e3||w[j]===-1e3)continue;let tt=0;for(let dt=0;dt<8;dt++)P[dt]=j+(dt&1)+(dt>>1&1)*x+(dt>>2)*b,F[dt]=w[P[dt]],F[dt]<0&&(tt|=1<<dt);if(tt===0||tt===255)continue;let lt=r+(Y+.5)*e,it=c+($+.5)*e,rt=l+(J+.5)*e;if(n&&Math.hypot(lt-n.c[0],it-n.c[1],rt-n.c[2])>n.r)continue;let ut=!1;for(let dt of i)if(Math.hypot(lt-dt.c[0],it-dt.c[1],rt-dt.c[2])<dt.r-2.6*e){ut=!0;break}if(ut)continue;let _t=0,Et=0,Gt=0,re=0;for(let dt=0;dt<12;dt++){let Vt=I[dt][0],ae=I[dt][1];if(F[Vt]<0==F[ae]<0)continue;let It=F[Vt]/(F[Vt]-F[ae]);_t++,Et+=(Vt&1)+It*((ae&1)-(Vt&1)),Gt+=(Vt>>1&1)+It*((ae>>1&1)-(Vt>>1&1)),re+=(Vt>>2)+It*((ae>>2)-(Vt>>2))}Et=r+(Y+Et/_t)*e,Gt=c+($+Gt/_t)*e,re=l+(J+re/_t)*e;for(let dt=0;dt<2;dt++){let Vt=dt?me(L.live,t,Et,Gt,re):z(L.live,Et,Gt,re),ae=R[0]*R[0]+R[1]*R[1]+R[2]*R[2];if(ae<.05)break;let It=st(Vt/ae,-e*.45,e*.45);Et-=R[0]*It,Gt-=R[1]*It,re-=R[2]*It}z(L.live,Et,Gt,re);let sn=Math.hypot(R[0],R[1],R[2])||1;T[j]=s.vert(Et,Gt,re,R[0]/sn,R[1]/sn,R[2]/sn,L.live,e)}let H=s.pos,X=(L,A,U,q,Y)=>{if(L<0||A<0||U<0||q<0)return;if(Y){let J=A;A=q,q=J}let $=(J,j)=>(H[J*3]-H[j*3])**2+(H[J*3+1]-H[j*3+1])**2+(H[J*3+2]-H[j*3+2])**2;$(L,U)<=$(A,q)?s.idx.push(L,A,U,L,U,q):s.idx.push(A,U,q,A,q,L)};for(let L of S)for(let A=0;A<St;A++)for(let U=0;U<St;U++)for(let q=0;q<St;q++){let Y=L.ox+q,$=L.oy+U,J=L.oz+A;if(!Y||!$||!J||Y+1>=v||$+1>=M||J+1>=g)continue;let j=Y+$*x+J*b,tt=w[j]<0;w[j]===1e3||w[j]===-1e3||(tt!==w[j+1]<0&&X(T[j-x-b],T[j-b],T[j],T[j-x],!tt),tt!==w[j+x]<0&&X(T[j-1-b],T[j-1],T[j],T[j-b],!tt),tt!==w[j+b]<0&&X(T[j-1-x],T[j-x],T[j],T[j-1],!tt))}}function Jr(o){let t={};o.bones.forEach((g,x)=>{t[g.name]=x});let e=o.bones.length,n=new Float64Array(e),i=[],s=[],r=[],c=[],l=[],a=[],h=[],f=[],d=[],p="main",u={x:0,y:0,z:0,nx:0,ny:0,nz:0,r:0,g:0,b:0,mark:0,u:0,ao:1,bone:"",part:p},m=()=>{let g=[[0,0],[0,0],[0,0],[0,0],[0,0]];for(let w=0;w<e;w++){let T=n[w];if(T<=g[4][1])continue;let N=4;for(;N>0&&g[N-1][1]<T;)g[N]=g[N-1],N--;g[N]=[w,T]}let x=0,b=g[4][1];for(let w=0;w<4;w++)x+=g[w][1]-=b;x<=0&&(g[0][1]=1,x=1);for(let w=0;w<4;w++)h.push(g[w][0]),f.push(g[w][1]/x);return g[0][0]},_={pos:i,idx:d,vert(g,x,b,w,T,N,E,D){n.fill(0);let S=1e9,C=E.map(X=>{if(X.sub)return 1e9;let L=Os(X,g,x,b);return L<S&&(S=L),L}),P=0,F=0,I=0,V=0,R=0,z=0;for(let X=0;X<E.length;X++){let L=E[X];if(L.sub)continue;let A=1-(C[X]-S)/L.w;if(A<=0)continue;let U=A*A;U>n[L.bone]&&(n[L.bone]=U);let q=L.t===ge?0:st(((g-L.ax)*L.bx+(x-L.ay)*L.by+(b-L.az)*L.bz)*L.il2,0,1),Y=L.col,$=U*U;P+=$,F+=Y[0]*$,I+=Y[1]*$,V+=Y[2]*$,R+=L.mark*$,z+=(L.u0+(L.u1-L.u0)*q)*$}let H=0;for(let X=1;X<=2;X++){let L=(X===1?.4:1.4)*(o.ao??.12);H+=Math.max(0,L-me(E,null,g+w*L,x+T*L,b+N*L))/L*.8}return u.x=g,u.y=x,u.z=b,u.nx=w,u.ny=T,u.nz=N,u.r=F/P,u.g=I/P,u.b=V/P,u.mark=R/P,u.u=z/P,u.ao=st(1-H*.55,.25,1),u.part=p,u.bone=o.bones[m()].name,o.paint&&o.paint(u),i.push(g,x,b),s.push(w,T,N),r.push(u.r,u.g,u.b),c.push(st(u.mark,0,1)),l.push(u.u),a.push(0,0,0,u.ao),i.length/3-1}},v={};for(let g of o.prims)(v[g.part||"main"]||=[]).push(g);for(let g in v){p=g;let x=oh(v[g],t),b=g==="main",w=b?o.floor??null:null,T=b?o.lod||[]:[];Zr(x,w,o.parts?.[g]?.res||o.res,null,T,_),T.forEach(N=>Zr(x,w,N.res,N,[],_))}for(let g of o.sheets||[]){let x=i.length/3,b={x:0,y:0,z:0,color:null,mark:0,body:0,skin:null},w=[];for(let T=0;T<=g.nv;T++)for(let N=0;N<=g.nu;N++){let E=N/g.nu,D=T/g.nv,S=.001;g.at(E,D,b);let C=[b.x,b.y,b.z],P=b.color?b.color.slice():[0,0,0],F=b.body,I=b.mark;n.fill(0);for(let[U,q]of b.skin)n[t[U]]+=Math.max(0,q);m();let V=h[h.length-4],R=E>.5?-S:S,z=D>.5?-S:S;g.at(E+R,D,b);let H=[(b.x-C[0])/R,(b.y-C[1])/R,(b.z-C[2])/R];g.at(E,D+z,b);let X=[(b.x-C[0])/z,(b.y-C[1])/z,(b.z-C[2])/z],L=[H[1]*X[2]-H[2]*X[1],H[2]*X[0]-H[0]*X[2],H[0]*X[1]-H[1]*X[0]],A=Math.hypot(...L);L=A>1e-9?L.map(U=>U/A):[0,0,0],w.push(A>1e-9),g.paint&&(u.x=C[0],u.y=C[1],u.z=C[2],u.nx=L[0],u.ny=L[1],u.nz=L[2],u.u=F,u.part="main",u.bone=o.bones[V].name,u.mark=0,o.paint(u),P[0]=u.r,P[1]=u.g,P[2]=u.b,I=st(u.mark,0,1)),i.push(...C),s.push(...L),r.push(...P),c.push(I),l.push(F),a.push(g.kind,E,D,1)}w.forEach((T,N)=>{if(T)return;let E=N%(g.nu+1),D=N/(g.nu+1)|0,S=x+D*(g.nu+1)+st(E+(E?-1:1),0,g.nu);for(let C=0;C<3;C++)s[(x+N)*3+C]=s[S*3+C]||(C===1?1:0)});for(let T=0;T<g.nv;T++)for(let N=0;N<g.nu;N++){let E=x+T*(g.nu+1)+N,D=E+g.nu+1;d.push(E,E+1,D+1,E,D+1,D)}}for(let g of o.bits||[]){let x=g.sides||6,b=g.rings||4,w=i.length/3,T=g.b.map((F,I)=>F-g.a[I]),N=Math.hypot(...T),E=T.map(F=>F/N),D=g.bend||[0,0,0],S=Math.abs(E[1])<.9?[E[2],0,-E[0]]:[1,0,0],C=Math.hypot(...S);S=S.map(F=>F/C);let P=[E[1]*S[2]-E[2]*S[1],E[2]*S[0]-E[0]*S[2],E[0]*S[1]-E[1]*S[0]];for(let F=0;F<=b;F++){let I=F/b,V=g.r*(g.round?Math.sqrt(Math.max(0,1-I*I)):(1-I)**.75),R=I*I;for(let z=0;z<x;z++){let H=z/x*Math.PI*2,X=Math.cos(H),L=Math.sin(H),A=[0,1,2].map(Y=>S[Y]*X+P[Y]*L*(g.flat??1)+E[Y]*(g.round?I:.25)),U=Math.hypot(...A),q=.75+.25*I;for(let Y=0;Y<3;Y++)i.push(g.a[Y]+T[Y]*I+D[Y]*R+(S[Y]*X+P[Y]*L*(g.flat??1))*V),s.push(A[Y]/U),r.push(g.color[Y]*q);c.push(0),l.push(g.u??.5),a.push(0,0,0,1),h.push(t[g.bone],0,0,0),f.push(1,0,0,0)}}for(let F=0;F<b;F++)for(let I=0;I<x;I++){let V=w+F*x+I,R=w+F*x+(I+1)%x;d.push(V,R,V+x),F<b-1&&d.push(R,R+x,V+x)}}let M=new Bt;return M.setAttribute("position",new mt(i,3)),M.setAttribute("normal",new mt(s,3)),M.setAttribute("color",new mt(r,3)),M.setAttribute("mark",new mt(c,1)),M.setAttribute("body",new mt(l,1)),M.setAttribute("skAux",new mt(a,4)),M.setAttribute("skinIndex",new fe(h,4)),M.setAttribute("skinWeight",new mt(f,4)),M.setIndex(d),M.computeBoundingSphere(),M.computeBoundingBox(),{geometry:M,bones:o.bones}}function Kr(){let e=Qt(90125),n=[],i=new Float32Array(256*256),s=new Uint8Array(256*256*4);for(let a=0;a<400;a++)n.push(e()*.8+.1,e()*.8+.1,.75+e()*.5);for(let a=0;a<256;a++)for(let h=0;h<256;h++){let f=h/256*20,d=a/256*20,p=Math.floor(f),u=Math.floor(d),m=9,_=9;for(let v=-1;v<2;v++)for(let M=-1;M<2;M++){let g=((u+v+20)%20*20+(p+M+20)%20)*3,x=Math.hypot(p+M+n[g]-f,u+v+n[g+1]-d)*n[g+2];x<m?(_=m,m=x):x<_&&(_=x)}i[a*256+h]=y(0,.42,_-m)*(.75+.25*(1-m))}let r=8,c=Array.from({length:r*r},e),l=(a,h,f)=>{let d=a*f,p=h*f,u=Math.floor(d),m=Math.floor(p),_=y(0,1,d-u),v=y(0,1,p-m),M=(g,x)=>c[(x%f+f)%f%r*r+(g%f+f)%f%r];return(M(u,m)*(1-_)+M(u+1,m)*_)*(1-v)+(M(u,m+1)*(1-_)+M(u+1,m+1)*_)*v};for(let a=0;a<256;a++)for(let h=0;h<256;h++){let f=(a*256+h)*4,d=p=>(p+256)%256;s[f]=st(128+(i[a*256+d(h+1)]-i[a*256+d(h-1)])*260,0,255),s[f+1]=st(128+(i[d(a+1)*256+h]-i[d(a-1)*256+h])*260,0,255),s[f+2]=i[a*256+h]*255,s[f+3]=(l(h/256,a/256,4)*.6+l(h/256,a/256,8)*.4)*255}return s}var Hm={uSunDir:{value:new G(.3,.5,.8).normalize()},uSunCol:{value:new gt(3,2.6,2)},uSkyHor:{value:new gt(.5,.6,.8)},uDusk:{value:0},uNight:{value:0},uTime:{value:0}},ch=`
uniform highp float gK; uniform highp vec4 gHeart; uniform highp float gFreq;
highp float gh(highp vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
highp float gn(highp vec3 p){ highp vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }
highp float gField(highp vec3 p){ return .42 * gn(p * gFreq + 7.) + .18 * gn(p * gFreq * 2.7 + 3.) + .4 * min(1., distance(p, gHeart.xyz) * gHeart.w); }
highp float gEdge(){ return mix(.06, .96, gK); }`;var Gm=ch+`
varying highp vec3 gP; varying vec4 gM; varying vec3 gR; uniform vec3 gLake;
void main(){ if (gM.z < .12 || (gK < 1. && gField(gP) > gEdge() + .004)) discard; gl_FragColor = vec4(0.); }`;function xe(o){let t=Jr(o),e=Jr({...o,sheets:o.sheets?.map(c=>c.far?{...c,nu:c.far[0],nv:c.far[1]}:c),bits:o.bits?.filter(c=>!c.near),res:o.res*2.1,lod:[],parts:Object.fromEntries(Object.entries(o.parts||{}).map(([c,l])=>[c,{...l,res:(l.res||o.res)*1.8}]))}).geometry,n=t.geometry,i=n.attributes.position.count,s=new Bt,r=new Bt;for(let c in n.attributes){let l=n.attributes[c],a=e.attributes[c],h=new l.array.constructor(l.array.length+a.array.length);h.set(l.array),h.set(a.array,l.array.length);let f=new Ft(h,l.itemSize);s.setAttribute(c,f),r.setAttribute(c,f)}return s.setIndex(n.index),r.setIndex(Array.from(e.index.array,c=>c+i)),s.boundingSphere=r.boundingSphere=n.boundingSphere,s.boundingBox=r.boundingBox=n.boundingBox,{geometry:s,light:r}}te();te();var W=o=>[o>>16&255,o>>8&255,o&255].map(t=>(t/=255,t<=.04045?t/12.92:((t+.055)/1.055)**2.4)),O=(o,t,e)=>[o[0]+(t[0]-o[0])*e,o[1]+(t[1]-o[1])*e,o[2]+(t[2]-o[2])*e],ks=(o,t,e,n,i)=>o.map((s,r)=>.5*(2*t[r]+(e[r]-o[r])*i+(2*o[r]-5*t[r]+4*e[r]-n[r])*i*i+(3*t[r]-o[r]-3*e[r]+n[r])*i*i*i));function ht(o,t,e={}){let n=[],i=e.n||3,s=r=>o[st(r,0,o.length-1)];for(let r=0;r<o.length-1;r++)for(let c=0;c<i;c++){let l=ks(s(r-1),s(r),s(r+1),s(r+2),c/i),a=ks(s(r-1),s(r),s(r+1),s(r+2),(c+1)/i);n.push({type:"capsule",a:l.slice(0,3),b:a.slice(0,3),r1:Math.max(l[3],.003),r2:Math.max(a[3],.003),u:[l[4],a[4]],bone:t[r],k:e.k??.05,sx:e.sx,w:e.w&&e.w(r),part:e.part,mark:e.mark})}return n}var B=(o,t,e,n,i,s,r,c)=>({type:"capsule",bone:o,a:t,b:e,r1:n,r2:i,k:s,u:r,...c}),Q=(o,t,e,n,i,s,r,c)=>({type:"ellipsoid",bone:o,a:t,b:e,r1:n,r2:i,k:s,u:r,...c}),Z=(o,t,e,n,i,s)=>({type:"ellipsoid",bone:o,a:t,r:e,k:n,u:i,...s}),$r=o=>o.replace(/^(F|B)L/,"$1R").replace(/^wingL/,"wingR"),Bs=o=>o&&[-o[0],o[1],o[2]],ct=o=>o.flatMap(t=>[t,{...t,a:Bs(t.a),b:Bs(t.b),bend:Bs(t.bend),bone:$r(t.bone)}]),_e=o=>o.flatMap(t=>[t,{...t,at(e,n,i){t.at(e,t.kind?n:1-n,i),i.x=-i.x,i.skin=i.skin.map(([s,r])=>[$r(s),r])}}]),zt=o=>o.map(([t,e,...n])=>({name:t,parent:e,pos:n})),Ht=(o,t)=>{let e=Math.cos(t),n=Math.sin(t);return(i,s,r)=>[i+o[0],o[1]+s*e-r*n,o[2]+s*n+r*e]},Mt=(o,t)=>{let e=o.length-1,n=Math.min(Math.floor(t*e),e-1),i=s=>o[st(s,0,e)];return ks(i(n-1),i(n),i(n+1),i(n+2),t*e-n)},Tt=(o,t,e,n,i,s)=>({kind:0,nu:t,nv:e,at(r,c,l){let a=Mt(o,r),h=Mt(o,Math.max(0,r-.01)),f=Mt(o,Math.min(1,r+.01)),d=[f[0]-h[0],f[1]-h[1],f[2]-h[2]],p=Math.hypot(...d);d=d.map(x=>x/p);let u=Math.hypot(d[0],d[2])||1,m=[d[2]/u,0,-d[0]/u],_=[d[1]*m[2]-d[2]*m[1],d[2]*m[0]-d[0]*m[2],d[0]*m[1]-d[1]*m[0]],v=c*Math.PI*2,M=Math.cos(v)*a[3],g=Math.sin(v)*a[3];l.x=a[0]+m[0]*M-_[0]*g,l.y=a[1]-_[1]*g,l.z=a[2]+m[2]*M-_[2]*g,l.color=i(r),l.mark=0,l.body=s(r),l.skin=n(r)}}),Zt=(o,t,e,n,i)=>{let s=Array.from({length:6},(c,l)=>Mt(o,k(t,1,l/5))),r=o.length-1;return{...Tt(s,e,n,c=>{let l=k(t,1,c)*r,a=Math.min(Math.floor(l),r-1),h=l-a,f=h<.5?Math.max(0,a-1):Math.min(r-1,a+1),d=.5*(1-y(0,.3,Math.min(h,1-h)));return[[i[a],1-d],[i[f],f===a?0:d]]},()=>null,c=>Mt(s,c)[4]),paint:!0}},jr=(o,t,e,n,i)=>({kind:0,nu:t,nv:e,paint:!0,at(s,r,c){let l=Mt(o,s),a=Mt(o,Math.max(0,s-.01)),h=Mt(o,Math.min(1,s+.01)),f=Math.hypot(h[1]-a[1],h[2]-a[2]),d=(h[1]-a[1])/f,p=(h[2]-a[2])/f,u=r*Math.PI*2,m=Math.cos(u)*l[3],_=Math.sin(u)*l[4];c.x=l[0]+m,c.y=l[1]-p*_,c.z=l[2]+d*_,c.color=null,c.mark=0,c.body=i(s),c.skin=[[n,1]]}}),Ot=(o,t)=>{o.r=t[0],o.g=t[1],o.b=t[2]};var Qr=(()=>{let o=W(3107448),t=W(5937810),e=W(15323039),n=W(1916752),i=W(13208156),s=W(9259596),r={head:[0,10.62,6.1]},c=Ht(r.head,.2),l=(m,_,v)=>c(m,_,v),a=[[0,5.25,2.75,1,.5],[0,6.35,3.62,.7,.58],[0,7.5,4.18,.54,.66],[0,8.6,4.52,.44,.74],[0,9.55,4.86,.37,.81],[0,10.25,5.36,.32,.87],[0,10.6,6.05,.3,.92]],h=[[0,4.4,-2.9,.98,.32],[0,3.98,-4.6,.68,.26],[0,3.42,-6.4,.46,.2],[0,2.95,-8.3,.3,.13],[0,2.78,-10.2,.185,.07],[0,3.1,-12.7,.05,0]],d=[...ht([[0,4.4,-2.9,.98,.32],[0,4.5,-1.9,1.24,.36],[0,4.5,-.7,1.43,.4],[0,4.6,.6,1.5,.44],[0,4.85,1.75,1.36,.47],[0,5.25,2.75,1,.5]],["hips","spine1","spine2","chest","chest"],{sx:.82,k:.3,n:2,w:()=>1.1}),Z("spine2",[0,3.95,.15],[.98,1.02,1.75],.5,.43),Z("hips",[0,5.1,-1.75],[.6,.72,1],.5,.36),Z("chest",[0,5.55,1.9],[.5,.62,.95],.5,.47),B("chest",[0,4,2.35],[0,3.7,1.5],.55,.6,.6,.48),...ht(a,["neck1","neck2","neck3","neck4","neck5","neck6"],{sx:.86,k:.12,n:3}),B("neck1",[0,4.75,3],[0,6.2,3.95],.55,.3,.45,.54),B("neck2",[0,6.2,3.95],[0,7.7,4.5],.3,.2,.3,.62),...ht(h,["tail1","tail2","tail3","tail4","tail5"],{k:.12,n:3}).slice(0,-5),...ct([B("BLUp",[.72,4.35,-1.95],[1,2.35,-1.5],.8,.44,.5,.36,{w:.75}),Q("BLUp",[.95,4.9,-1.75],[1.08,2.2,-1.2],.42,.62,.35,.36,{w:.6}),Q("BLUp",[.72,4.3,-2.85],[.98,2.2,-1.85],.4,.48,.45,.35,{w:.6}),B("hips",[.42,4.1,-2.4],[.3,3.9,-4.3],.52,.25,.5,.31),B("BLLo",[1,2.35,-1.5],[1,.75,-1.85],.43,.3,.18,.35),Q("BLLo",[1.03,2.55,-1.75],[1,.95,-1.98],.32,.3,.25,.35),Z("BLLo",[1.02,2.3,-1.18],[.25,.28,.2],.25,.35),B("BLFt",[1,.75,-1.85],[1.02,.3,-1.72],.31,.4,.15,.34),Z("BLFt",[1.03,.16,-1.6],[.47,.3,.56],.2,.34),Q("chest",[.8,5.75,1.35],[.98,3.9,2.1],.32,.55,.45,.47),B("FLUp",[.85,4.5,1.95],[1.05,2.6,1.5],.62,.38,.45,.47,{w:.65}),Q("FLUp",[.98,4.75,2.2],[1.1,2.9,1.8],.34,.42,.35,.47,{w:.55}),Q("FLUp",[.95,4.1,1.2],[1.05,2.4,1.25],.3,.36,.35,.46,{w:.5}),B("FLLo",[1.05,2.6,1.5],[1.03,.85,1.72],.37,.255,.18,.46),Q("FLLo",[1.09,2.75,1.65],[1.05,1.2,1.78],.28,.27,.2,.46),B("FLFt",[1.03,.85,1.72],[1.03,.3,1.8],.27,.35,.14,.46),Z("FLFt",[1.04,.15,1.86],[.41,.28,.44],.18,.46)]),Z("head",l(0,.1,.16),[.27,.27,.36],.14,.95),B("head",l(0,.21,.3),l(0,.05,.86),.15,.12,.14,.97),B("head",l(0,.06,.42),l(0,-.02,.98),.19,.15,.12,1,{sx:1.22}),Z("head",l(0,-.02,1.02),[.215,.125,.16],.08,1),...ct([Z("head",l(.17,.21,.33),[.09,.065,.17],.09,.95),Z("head",l(.17,-.08,.1),[.12,.19,.2],.12,.94),Z("head",l(.235,.115,.36),[.075,.085,.1],.05,.96,{sub:!0}),Z("head",l(.1,.135,.86),[.026,.024,.045],.035,1,{sub:!0})]),B("jaw",l(0,-.14,.1),l(0,-.17,.55),.13,.115,.08,.96,{part:"jaw",sx:1.3}),B("jaw",l(0,-.17,.55),l(0,-.155,1),.115,.09,.08,1,{part:"jaw",sx:1.45}),Z("jaw",l(0,-.15,1.04),[.18,.085,.13],.06,1,{part:"jaw"})],p=W(3881536),u=ct([...[[-.26,.42,.11],[.02,.52,.13],[.28,.4,.11]].map(([m,_,v])=>({a:[1.03+m*.9,.16,-1.6+_*.72],b:[1.03+m*1.35,.06,-1.6+_*1.28],r:v,round:1,flat:.8,bone:"BLFt",color:p,u:.34})),...[[-.24,.32,.09],[.02,.4,.11],[.25,.3,.09]].map(([m,_,v])=>({a:[1.04+m*.9,.15,1.86+_*.72],b:[1.04+m*1.35,.06,1.86+_*1.28],r:v,round:1,flat:.8,bone:"FLFt",color:p,u:.46}))]);return{name:"longneck",height:11,floor:0,res:.136,ao:.5,prims:d,bits:u,sheets:[Zt(h,.63,20,10,["tail1","tail2","tail3","tail4","tail5"])],lod:[{c:l(0,0,.5),r:.86,res:.05}],parts:{jaw:{res:.05}},bones:zt([["root",null,0,0,0],["hips","root",0,4.4,-2.2],["spine1","hips",0,4.5,-1.2],["spine2","spine1",0,4.55,.1],["chest","spine2",0,4.75,1.3],...a.slice(0,6).map((m,_)=>["neck"+(_+1),_?"neck"+_:"chest",m[0],m[1],m[2]]),["head","neck6",...r.head],["jaw","head",...l(0,-.08,.08)],...h.slice(0,5).map((m,_)=>["tail"+(_+1),_?"tail"+_:"hips",m[0],m[1],m[2]]),...[1,-1].flatMap(m=>{let _=m>0?"L":"R";return[["F"+_+"Up","chest",.85*m,4.5,1.95],["F"+_+"Lo","F"+_+"Up",1.05*m,2.6,1.5],["F"+_+"Ft","F"+_+"Lo",1.03*m,.85,1.72],["B"+_+"Up","hips",.72*m,4.35,-1.95],["B"+_+"Lo","B"+_+"Up",1*m,2.35,-1.5],["B"+_+"Ft","B"+_+"Lo",1*m,.75,-1.85]]})]),eye:{pos:[.2,l(0,.125,.36)[1]-r.head[1],l(0,.125,.36)[2]-r.head[2]],r:.085,dir:[1,.05,.38],iris:W(15245626),lid:W(311e4),lidOpen:.78},look:{scale:1.25,bump:.8,stripes:34,width:.3,spots:1,rough:.74,glow:[.12,1.05,.95],ink:W(1526359),sss:[1,.42,.2],fill:.34},paint(m){let _=/^[FB][LR]/.test(m.bone),v=m.ny,M=y(-.75,.55,v+(_?.15*y(1,4,m.y)-.1:0)),g=M<.5?O(e,t,M*2):O(t,o,M*2-1);if(_&&(g=O(O(t,e,.18),g,y(1.6,4.4,m.y)),g=O(n,g,y(.1,1.5,m.y))),m.part==="jaw"&&(g=O(e,t,.12),v>.55&&(g=s)),/head/.test(m.bone)){let x=y(-.7,-.95,v)*y(.92,.96,m.u);g=O(g,i,.3*y(.95,1,m.u)),g=O(g,s,x)}g=O(g,i,.28*Math.exp(-(((m.u-.56)/.07)**2))*y(.3,-.5,v)),Ot(m,g),m.mark=y(-.25,.15,v)*y(.985,.9,v)*(_?y(2.6,4.2,m.y):1)*y(.95,.9,m.u)*(m.part==="jaw"?0:1)}}})(),ta=(()=>{let o=W(15885868),t=W(16757070),e=W(16774102),n=W(3810406),i=W(9071218),s=W(1620413),r=W(9319584),c=W(8008248),l={head:[0,1.6,.72]},a=Ht(l.head,.12),h=[[0,1.2,.42,.15,.55],[0,1.4,.585,.092,.68],[0,1.61,.7,.07,.82]],f=[[0,1.12,-.3,.135,.32],[0,1.13,-.68,.082,.2],[0,1.18,-1.06,.05,.1],[0,1.25,-1.5,.018,0]],p=[...ht([[0,1.12,-.3,.135,.32],[0,1.11,-.1,.172,.38],[0,1.1,.08,.182,.43],[0,1.12,.25,.185,.48],[0,1.2,.42,.15,.55]],["hips","spine1","spine2","chest"],{sx:.8,k:.05,n:2,w:()=>.13}),Z("chest",[0,1.04,.3],[.115,.13,.2],.07,.5),...ht(h,["neck1","neck2"],{sx:.88,k:.04,n:3}),...ht(f,["tail1","tail2","tail3"],{k:.03,n:3}).slice(0,-4),...ct([B("BLUp",[.1,1.08,-.08],[.155,.73,.13],.13,.062,.07,.38,{w:.1}),Q("BLUp",[.12,1.2,-.06],[.165,.69,.15],.072,.125,.05,.38,{w:.09}),Q("BLUp",[.11,1.1,-.24],[.15,.72,.06],.06,.085,.06,.37,{w:.09}),B("BLLo",[.155,.73,.13],[.151,.47,-.072],.06,.036,.03,.37),Q("BLLo",[.155,.77,.09],[.151,.46,-.1],.046,.058,.03,.37),B("BLFt",[.15,.045,-.01],[.15,.02,.15],.027,.017,.02,.36),B("BLFt",[.155,.045,-.01],[.2,.02,.115],.024,.015,.02,.36),B("BLFt",[.145,.045,-.01],[.105,.02,.115],.024,.015,.02,.36),B("chest",[.13,1.14,.4],[.175,.98,.26],.055,.034,.05,.52)]),Z("head",a(0,.035,.035),[.066,.07,.092],.03,.9),B("head",a(0,.025,.09),a(0,-.004,.28),.046,.023,.03,.97,{sx:.92}),B("head",a(0,.05,.1),a(0,.008,.25),.034,.02,.03,.97),B("head",a(0,.045,.07),a(0,.118,-.05),.03,.024,.04,.92,{sx:.6}),...ct([Z("head",a(.036,.066,.08),[.03,.018,.055],.03,.92),Z("head",a(.04,-.012,.03),[.028,.045,.05],.025,.9),Z("head",a(.067,.036,.088),[.02,.027,.03],.02,.92,{sub:!0}),Z("head",a(.024,.022,.262),[.008,.007,.012],.008,1,{sub:!0})]),B("jaw",a(0,-.042,.01),a(0,-.036,.14),.032,.023,.02,.95,{part:"jaw",sx:1.2}),B("jaw",a(0,-.036,.14),a(0,-.03,.27),.023,.014,.02,1,{part:"jaw",sx:1.15})],u=x=>{let b=Math.hypot(...x)||1;return x.map(w=>w/b)},m=[],_=[],v=(x,b,w,T,N,E,D,S,C,P,F,I=1)=>{T=u(T);let V=N[0]*T[0]+N[1]*T[1]+N[2]*T[2];N=u(N.map((z,H)=>z-T[H]*V));let R=[T[1]*N[2]-T[2]*N[1],T[2]*N[0]-T[0]*N[2],T[0]*N[1]-T[1]*N[0]];x.push({kind:.5,nu:6,nv:2,at(z,H,X){let L=D*Math.sin(Math.PI*(.08+.92*z**.8))**.7*(H-.5)*2,A=-Math.abs(H-.5)*D*.5,U=z*z;X.x=w[0]+T[0]*E*z+N[0]*L+R[0]*A+S[0]*U,X.y=w[1]+T[1]*E*z+N[1]*L+R[1]*A+S[1]*U,X.z=w[2]+T[2]*E*z+N[2]*L+R[2]*A+S[2]*U,X.color=O(C,P,y(.35,.75,z)),X.mark=I,X.body=F,X.skin=Array.isArray(b)?b:[[b,1]]}})};for(let x=0;x<9;x++){let b=x/8,w=k(-.86,-1.46,b),T=k(1.155,1.243,b),N=y(-.95,-1.2,w);v(_,[["tail2",1-N],["tail3",N]],[.03-.02*b,T,w],[k(.55,.2,b),.05,-1],[1,0,.6],k(.2,.4,b),k(.055,.075,b),[0,-.03,0],O(o,r,b),x%2?s:n,k(.14,0,b))}v(m,"tail3",[0,1.25,-1.47],[0,.1,-1],[1,0,0],.42,.045,[0,-.02,0],r,s,0);for(let x=0;x<6;x++){let b=x/5;v(_,"chest",[k(.19,.165,b),k(.99,.925,b),k(.25,.46,b)],[.35,k(-.25,-.55,b),-1],[.25,1,0],k(.13,.2,b),.024,[0,-.02,0],o,x%2?s:n,.52,.5)}for(let x=0;x<6;x++){let b=x/5,w=a(0,k(.115,.055,b),k(.05,-.075,b));v(m,"head",w,[0,k(1.1,.35,b),-1],[0,1,.6],k(.17,.13,b)+.05*Math.sin(b*3.1),.023,[0,-.02-.03*b,0],x%2?s:r,x%2?n:s,.97)}_.push(Tt([[.176,1,.235,.03],[.17,.965,.33,.033],[.15,.93,.47,.02],[.14,.88,.515,.021],[.135,.845,.535,.012]],9,7,()=>[["chest",1]],x=>O(t,i,y(.1,.7,x)),()=>.52)),_.push(Tt([[.153,.6,.03,.036],[.1505,.45,-.088,.034],[.15,.375,-.147,.034],[.15,.3,-.12,.027],[.15,.17,-.06,.026],[.15,.05,-.005,.034]],14,7,x=>{let b=y(.28,.52,x);return[["BLLo",1-b],["BLFt",b]]},x=>O(O(o,t,.6),i,y(0,.32,x)),()=>.36));let M=W(1709600),g=[[.15,.15,0],[.2,.115,.35],[.105,.115,-.35]];return{name:"runner",height:1.9,floor:0,res:.043,ao:.08,prims:p,sheets:[..._e(_),...m,Zt(f,.5,12,8,["tail1","tail2","tail3"])],bits:ct([...g.map(([x,b,w])=>({a:[x,.024,b-.005],b:[x+w*.04,.012,b+.05],r:.013,bone:"BLFt",color:M,sides:5,rings:3,bend:[0,-.01,0]})),{a:[.128,.07,0],b:[.112,.11,.055],r:.013,bone:"BLFt",color:M,sides:5,rings:3,bend:[0,-.03,.02]},...[-.012,.002,.014].map(x=>({a:[.135+x,.85,.53],b:[.133+x*1.6,.8,.555],r:.008,bone:"chest",color:M,sides:4,rings:2,bend:[0,0,-.012]}))]),lod:[{c:a(0,.02,.12),r:.2,res:.018},{c:[.15,.03,.04],r:.13,res:.025},{c:[-.15,.03,.04],r:.13,res:.025}],parts:{jaw:{res:.0175}},bones:zt([["root",null,0,0,0],["hips","root",0,1.11,-.12],["spine1","hips",0,1.1,.02],["spine2","spine1",0,1.11,.15],["chest","spine2",0,1.14,.3],["neck1","chest",0,1.2,.42],["neck2","neck1",0,1.4,.585],["head","neck2",...l.head],["jaw","head",...a(0,-.03,.01)],["tail1","hips",0,1.12,-.3],["tail2","tail1",0,1.13,-.68],["tail3","tail2",0,1.18,-1.06],...[1,-1].flatMap(x=>{let b=x>0?"BL":"BR";return[[b+"Up","hips",.1*x,1.08,-.08],[b+"Lo",b+"Up",.155*x,.73,.13],[b+"Ft",b+"Lo",.15*x,.37,-.15]]})]),eye:{pos:[.05,a(0,.036,.088)[1]-l.head[1],a(0,.036,.088)[2]-l.head[2]],r:.029,dir:[1,.06,.45],iris:W(15906092),lid:W(9058858),lidOpen:.5},look:{scale:5.5,bump:.45,stripes:26,width:.34,spots:0,rough:.7,glow:[1.3,.62,.14],ink:n,sss:[1,.4,.2],sheets:!0,fill:.62},paint(x){let b=/^B[LR]/.test(x.bone),w=y(-.45,.75,x.ny+(b?.25:0)),T=w<.5?O(e,t,w*2):O(t,o,w*2-1);if(b&&(T=O(i,T,y(.42,.62,x.y))),/head|jaw/.test(x.bone)){let N=x.z-l.head[2];T=O(T,e,.7*y(.02,-.02,x.y-(l.head[1]-.005-N*.12))),T=O(T,n,y(.17,.3,N)*.8),T=O(T,s,.85*Math.exp(-(((N-.07)/.05)**2)-((x.y-l.head[1]-.025)/.035)**2)),(x.part==="jaw"&&x.ny>.55||x.part==="main"&&x.ny<-.75&&N>.08)&&(T=c)}x.bone==="chest"&&Math.abs(x.x)>.12&&x.y<.97&&(T=O(T,i,.7)),Ot(x,T),x.mark=y(0,.4,x.ny)*(b?y(.7,.9,x.y):1)*y(.88,.84,x.u)}}})(),ea=(()=>{let o=W(3814512),t=W(8018586),e=W(15981764),n=W(15764042),i=W(13124458),s=W(15774554),r=W(1972796),c=W(9056320),l={head:[0,.5,1.62]},a=Ht(l.head,.1),h=[1.3,.3,.02],f=[2.55,.42,.62],d=[.2,.16,.42],p=[5.5,.12,-1.35],u=[.34,-.04,-1.62],m=[[0,.1,.55,.24,.5],[0,.26,1.02,.165,.64],[0,.48,1.55,.14,.78]],_=[[0,-.02,-.95,.09,.1],[0,0,-.6,.2,.2],[0,.02,-.2,.27,.3],[0,.06,.2,.31,.4],[0,.1,.55,.24,.5]],v=[[...f,.1,.4],[3.55,.43,.3,.068,.3],[4.6,.3,-.42,.045,.2],[...p,.014,.1]],M=[...ht(_,["hips","spine1","spine2","chest"],{sx:.95,k:.08,n:2,w:()=>.25}),Z("chest",[0,-.08,.3],[.25,.2,.45],.12,.42),...ht(m,["neck1","neck2"],{sx:.85,k:.06,n:3}),...ct([Q("chest",[.04,.02,.15],[.5,.22,.42],.14,.2,.12,.42),B("wingL1",d,h,.125,.08,.08,.42,{w:.14}),Q("wingL1",[.2,.2,.4],[1.05,.3,.1],.095,.12,.06,.42,{w:.14}),B("BLUp",[.13,-.02,-.68],[.27,-.05,-1.15],.11,.058,.08,.2,{w:.1}),Q("BLUp",[.13,0,-.6],[.27,-.04,-1.1],.08,.1,.06,.2,{w:.1}),B("BLLo",[.25,-.045,-1.1],[.29,-.045,-1.28],.062,.045,.03,.14)]),Z("head",a(0,.03,.1),[.135,.16,.26],.08,.85),B("head",a(0,.03,.25),a(0,-.02,1.55),.115,.021,.09,1,{sx:.72}),Q("head",a(0,.05,.4),a(0,.3,-.3),.085,.17,.1,.88),...ct([Z("head",a(.095,.1,.16),[.035,.028,.1],.04,.86),Z("head",a(.125,.045,.19),[.045,.052,.06],.03,.87,{sub:!0}),Z("head",a(.03,.055,.62),[.014,.014,.07],.02,1,{sub:!0})]),B("jaw",a(0,-.075,.06),a(0,-.075,.4),.075,.055,.05,.92,{part:"jaw",sx:1.05}),B("jaw",a(0,-.075,.4),a(0,-.055,1.46),.055,.02,.05,1,{part:"jaw",sx:.8}),B("jaw",a(0,-.09,.15),a(0,-.13,.5),.05,.02,.06,.95,{part:"jaw",sx:.6})],g=S=>S<.2?[0,1,2].map(C=>k(d[C],h[C],S/.2)):S<.44?[0,1,2].map(C=>k(h[C],f[C],(S-.2)/.24)):Mt(v,(S-.44)/.56).slice(0,3),x=S=>{let C=1-(1-S)**1.25,P=k(u[0],p[0],S**1.02),F=k(u[2],p[2],S)+.95*Math.sin(Math.PI*Math.min(1,S*1.02))**.9*(1-.45*S),I=k(u[1],p[1],C);return[P,I+.05*Math.sin(Math.PI*S),Math.min(F,1)]},b=(S,C,P,F)=>y(P-F-.05*C,P+F+.1*C,S),w=S=>()=>[[S,1]],T=S=>()=>S,N=O(o,r,.5),E=_e([Tt([[.95,.26,.13,.08],[...h,.098],[1.75,.345,.24,.1],[2.2,.385,.45,.078],[...f,.085]],16,8,S=>{let C=y(.14,.36,S);return[["wingL1",1-C],["wingL2",C]]},S=>O(o,r,.3*S),T(.41)),Tt([[2.35,.395,.5,.05],[2.5,.425,.64,.1],...v.slice(1).map(S=>S.slice(0,4))],22,8,S=>{let C=y(.12,.3,S);return[["wingL2",1-C],["wingL3",C]]},S=>O(o,r,.3+.6*S),S=>k(.4,.1,S)),...[[-.06,.8],[.02,.83],[.09,.78]].map(([S,C])=>Tt([[2.5+S*.4,.4,.6,.035],[2.56+S,.4,.74,.026],[2.6+S*1.3,.36,C+.06,.02]],4,6,w("wingL2"),T(N),T(.4))),Tt([[.26,-.05,-1.1,.05],[.3,-.045,-1.36,.05],[...u,.034]],6,7,w("BLLo"),T(N),T(.14)),...[-1,0,1].map(S=>Tt([[.335,-.04,-1.6,.034],[.35+S*.02,-.035,-1.75,.024],[.36+S*.05,-.03,-1.92,.015]],4,5,w("BLFt"),T(N),T(.1))),{kind:1,nu:44,nv:10,at(S,C,P){let F=g(S),I=x(S),V=Math.sin(Math.PI*C)*.17*Math.sin(Math.PI*st(S*.9+.08,0,1));P.x=k(F[0],I[0],C)-.1*Math.sin(Math.PI*C)*(1-S)*y(0,.15,S),P.y=k(F[1],I[1],C)+V,P.z=k(F[2],I[2],C);let R=y(.8,1,C),z=y(.16,0,S);P.color=O(O(O(i,n,y(.05,.7,C)),t,z*.7),r,.55*R+.3*y(.75,1,S)),P.mark=1,P.body=k(.42,.08,S);let H=b(S,C,.2,.06),X=b(S,C,.44,.06),L=y(.2,0,S)*y(.05,.35,C),A=L*y(.5,.8,C),U=y(.75,1,C),q=1-L,Y=y(.06,0,S)*(1-L);P.skin=[["chest",Y*q+L*(1-A)*y(.35,.1,C)],["hips",L*(1-A)*y(.1,.35,C)],["BLUp",A*(1-U)],["BLLo",A*U],["wingL1",q*(1-Y)*(1-H)],["wingL2",q*H*(1-X)],["wingL3",q*H*X]]}},{kind:1,nu:12,nv:3,at(S,C,P){let F=g(S*.44),I=[.16,.16,.72],V=(S<.5,0),R=[k(I[0],2.6,S),k(I[1],.4,S)+.02*Math.sin(Math.PI*S),k(I[2],.8,S)-.16*Math.sin(Math.PI*S)+V];P.x=k(F[0],R[0],C),P.y=k(F[1],R[1],C)+.03*Math.sin(Math.PI*C),P.z=k(F[2],R[2],C),P.color=O(i,t,.35+.4*C),P.mark=0,P.body=.42;let z=b(S*.44,0,.2,.07),H=y(.25,0,S);P.skin=[["chest",H],["wingL1",(1-H)*(1-z)],["wingL2",(1-H)*z]]}},{kind:1,nu:3,nv:5,at(S,C,P){let F=k(-.7,-1.5,C),I=k(.13,.335,C);P.x=k(0,I,S),P.y=k(-.02,-.045,C)+.03*Math.sin(S*3.14),P.z=k(k(-.75,-1.12,C),F,S),P.color=O(i,t,.5),P.mark=0,P.body=.12,P.skin=[["hips",1-S],["BLUp",S*(1-y(.4,.8,C))],["BLLo",S*y(.4,.8,C)]]}}]);E.push(jr([[...a(0,.02,.5),.03,.02],[...a(0,.13,.2),.06,.17],[...a(0,.3,-.2),.052,.215],[...a(0,.46,-.62),.036,.16],[...a(0,.55,-1.02),.012,.012]],16,10,"head",S=>k(.86,.99,S)));let D=W(1512223);return{name:"flyer",height:1.4,res:.068,ao:.15,prims:M,sheets:E,bits:ct([...[[-.06,.8],[.02,.83],[.09,.78]].map(([S,C])=>({a:[2.6+S*1.3,.36,C+.05],b:[2.61+S*1.6,.3,C+.17],r:.026,bone:"wingL2",color:D,sides:5,rings:3,bend:[0,-.05,0]})),...[-.05,0,.05].map(S=>({a:[.36+S,-.03,-1.9],b:[.36+S*1.3,-.05,-2],r:.016,bone:"BLFt",color:D,sides:4,rings:2}))]),lod:[{c:a(0,.05,.12),r:.42,res:.042},{c:a(0,0,1.03),r:.6,res:.028}],parts:{jaw:{res:.03}},bones:zt([["root",null,0,0,0],["hips","root",0,0,-.6],["spine1","hips",0,.02,-.3],["spine2","spine1",0,.05,0],["chest","spine2",0,.08,.3],["neck1","chest",0,.1,.55],["neck2","neck1",0,.26,1.02],["head","neck2",...l.head],["jaw","head",...a(0,-.05,.06)],...[1,-1].flatMap(S=>{let C=S>0?"L":"R",P=F=>[F[0]*S,F[1],F[2]];return[["wing"+C+"1","chest",...P(d)],["wing"+C+"2","wing"+C+"1",...P(h)],["wing"+C+"3","wing"+C+"2",...P(f)],["B"+C+"Up","hips",.13*S,-.02,-.68],["B"+C+"Lo","B"+C+"Up",.27*S,-.05,-1.15],["B"+C+"Ft","B"+C+"Lo",...P(u)]]})]),eye:{pos:[.092,a(0,.045,.19)[1]-l.head[1],a(0,.045,.19)[2]-l.head[2]],r:.05,dir:[1,.04,.42],iris:W(16106818),lid:W(3747935),lidOpen:.7},look:{scale:1.6,bump:.6,stripes:16,width:.32,spots:.35,rough:.62,glow:[1,.28,1.1],ink:r,sss:[1,.38,.2],sheets:!0},paint(S){let C=y(-.6,.45,S.ny),P=C<.5?O(e,t,C*2):O(t,o,C*2-1);if(/^wing.3|^B[LR](Lo|Ft)/.test(S.bone)&&(P=O(P,r,.5)),/head|jaw/.test(S.bone)){let F=S.y-l.head[1],I=S.z-l.head[2],V=y(.16,.34,F+Math.max(0,-I)*.15);P=O(P,s,y(.3,.6,I)),P=O(P,i,y(1.1,1.5,I)*.7),P=O(P,O(i,n,y(.1,-.7,I)),V),(S.part==="jaw"&&S.ny>.6||S.part==="main"&&S.ny<-.75&&I>.3)&&(P=c),S.mark=V*.9,Ot(S,P);return}Ot(S,P),S.mark=y(0,.4,S.ny)*(/^wing|^B/.test(S.bone)?.5:1)}}})();te();var na=(()=>{let o=W(8205136),t=W(13597288),e=W(16507832),n=W(3808316),i=W(9058888),s=W(16761418),r=W(15886670),c=W(2071200),l=W(16773327),a=W(5980216),h=W(4864582),f={head:[0,1.9,2]},d=Ht(f.head,.3),p=1.1,u=(I,V,R)=>d(I*p,V*p,R*p),m=[[0,1.82,-1.8,.34,.3],[0,1.88,-1.2,.6,.35],[0,1.82,-.5,.74,.4],[0,1.73,.2,.75,.45],[0,1.72,.85,.62,.5],[0,1.78,1.4,.43,.58],[0,1.86,1.9,.33,.7]],_=[[0,1.82,-1.75,.37,.3],[0,1.6,-2.45,.235,.2],[0,1.27,-3.1,.12,.1],[0,1.12,-3.62,.02,0]],v=[...ht(m,["hips","spine1","spine2","chest","neck1","neck2"],{sx:.93,k:.16,n:2,w:()=>.55}),Z("spine2",[0,1.5,-.1],[.66,.56,1],.3,.43),Z("hips",[0,2.2,-.95],[.34,.4,.62],.3,.36),Z("chest",[0,2.06,.85],[.36,.34,.5],.24,.5),B("chest",[0,1.5,1.2],[0,1.4,.75],.36,.36,.3,.52),...ht(_,["tail1","tail2","tail3"],{k:.06,n:3,sx:.95}).slice(0,-4),...ct([B("BLUp",[.44,1.85,-1.15],[.62,1.12,-.9],.45,.26,.18,.36,{w:.4}),Q("BLUp",[.55,2.2,-1.1],[.68,1,-.76],.27,.4,.1,.36,{w:.32}),Q("BLUp",[.46,1.85,-1.6],[.62,.95,-1.12],.22,.28,.2,.35,{w:.32}),B("hips",[.2,1.72,-1.5],[.12,1.56,-2.2],.28,.14,.22,.3),B("BLLo",[.62,1.12,-.9],[.6,.4,-1.2],.255,.175,.1,.35),Q("BLLo",[.64,1.2,-1.02],[.61,.48,-1.28],.185,.17,.12,.35),Z("BLLo",[.65,1.08,-.72],[.14,.16,.11],.12,.35),B("BLFt",[.6,.38,-1.22],[.61,.17,-1.14],.185,.22,.08,.34),Z("BLFt",[.62,.09,-1.06],[.27,.16,.32],.1,.34),Q("chest",[.5,2.3,.55],[.64,1.35,1.12],.21,.33,.17,.48),B("FLUp",[.52,1.65,.95],[.69,1.02,.76],.36,.23,.17,.47,{w:.34}),Q("FLUp",[.6,1.7,.62],[.72,.92,.62],.18,.22,.18,.46,{w:.28}),Q("FLUp",[.6,1.75,1.22],[.7,1,.92],.18,.2,.18,.47,{w:.28}),B("FLLo",[.69,1,.75],[.66,.34,.92],.22,.155,.1,.46),Q("FLLo",[.73,1.12,.84],[.68,.45,.93],.16,.16,.1,.46),B("FLFt",[.66,.32,.94],[.66,.15,.99],.16,.195,.08,.46),Z("FLFt",[.665,.085,1.03],[.245,.15,.27],.09,.46)]),Z("head",u(0,.1,.12),[.29,.3,.4],.14,.9),B("head",u(0,.08,.36),u(0,-.01,.78),.235,.165,.12,.95,{sx:.8}),B("head",u(0,.2,.3),u(0,.15,.74),.13,.1,.1,.95,{sx:.8}),B("head",u(0,.15,.74),u(0,.25,.772),.095,.066,.07,.97),B("head",u(0,-.01,.8),u(0,-.07,.98),.15,.1,.07,1,{sx:.66}),B("head",u(0,-.07,.98),u(0,-.2,1.04),.1,.05,.06,1,{sx:.6}),B("head",u(0,.05,-.08),u(0,.24,-.24),.27,.17,.16,.86,{sx:1.35}),...ct([B("head",u(.155,.2,.24),u(.222,.43,.335),.13,.1,.08,.92),Z("head",u(.2,.215,.34),[.08,.06,.14],.06,.93),Z("head",u(.22,-.07,.16),[.14,.17,.25],.07,.9),B("head",u(.27,-.1,.06),u(.42,-.27,-.04),.105,.05,.09,.88),Z("head",u(.255,.085,.36),[.07,.07,.085],.05,.93,{sub:!0}),Z("head",u(.135,.075,.76),[.03,.045,.06],.035,1,{sub:!0})]),B("jaw",u(0,-.235,.1),u(0,-.225,.55),.135,.11,.07,.93,{part:"jaw",sx:1.25}),B("jaw",u(0,-.225,.55),u(0,-.2,.92),.11,.045,.07,1,{part:"jaw",sx:.95})],M=2.25,g=15,x=I=>k(-M,M,I),b=(I,V,R)=>{let z=Math.cos(I),H=Math.sin(I),X=.98*(1-.1*y(1.5,M,Math.abs(I))),L=H*V*X,A=z*V*k(.66,1.02,y(-.5,.4,z))+.02,U=-.62*L*L-.12*V*V+.09*y(.62,1,V)+R;return u(L,.1+A*.74+U*.67,-.04-A*.67+U*.74)},w=[.16,.34,.46,.58,.69,.79,.9,1,.97,.78,.16],T=7,N={kind:0,nu:45,nv:10,at(I,V,R){let z=x(I),H=Math.min(V*10,9.9999),X=Math.floor(H),L=H<=T,A=k(w[X],w[X+1],H-X),U=Math.abs(z),q=Math.abs(Math.sin(I*g*Math.PI)),Y=A*(1+.035*q*y(.8,1,A)),$=(L?1:-1)*(.03+.06*(1-A)+.022*Math.exp(-(((A-.86)/.08)**2)))*y(1,.9,A),J=Math.exp(-(((A-.45)/.14)**2)-((U-.78)/.42)**2),j=b(z,Y,$-(L?.05*J:-.02*J));R.x=j[0],R.y=j[1],R.z=j[2];let tt=O(O(t,o,.35),s,y(.3,.62,A));tt=O(tt,r,y(.6,.84,A)),tt=O(tt,c,y(.84,.9,A)),tt=O(tt,c,.9*y(.12,.4,J)),L||(tt=O(O(o,r,.4*y(.4,.9,A)),c,y(.86,.93,A))),tt=O(tt,o,y(1.75,2.2,U)*y(.9,.7,A)),R.color=tt,R.mark=y(.69,.78,A)*y(1,.97,A)*(L?1:.7)+(L?y(.4,.75,J):0),R.body=k((15.5+15*I)/30,(z<0?18:28)/30,y(.68,.6,A)),R.skin=[["head",1]]}},E=Array.from({length:g},(I,V)=>{let R=x((V+0+.5)/g),z=k(1.15,.8,Math.abs(R)/M);return{a:b(R,.97,0),b:b(R,1+.13*z,.015),r:.075*z,round:1,flat:.5,sides:5,rings:2,bone:"head",color:l,u:.95}}),D=(I,V,R,z)=>Tt(I,V,R,()=>[["head",1]],H=>O(O(O(O(t,o,.5),a,y(0,.2,H)),l,y(.2,.45,H)),a,y(.62,1,H)*.85),()=>z),S=(I,V,R,z)=>[...u(I,V,R),z],C=[N,..._e([D([S(.18,.28,.28,.085),S(.235,.47,.36,.096),S(.29,.65,.52,.078),S(.315,.78,.75,.05),S(.295,.87,1,.004)],8,6,.97)]),D([S(0,.15,.74,.06),S(0,.28,.785,.064),S(0,.39,.85,.036),S(0,.45,.92,.004)],4,5,.98),Zt(_,.55,6,6,["tail1","tail2","tail3"])],P=W(4930112),F=[...E,...ct([...[[-.17,.21,.07],[-.06,.29,.08],[.07,.29,.08],[.18,.2,.07]].map(([I,V,R])=>({a:[.62+I*.85,.085,-1.06+V*.7],b:[.62+I*1.3,.04,-1.06+V*1.27],r:R,round:1,flat:.8,sides:4,rings:2,bone:"BLFt",color:P,u:.34})),...[[-.14,.17,.065],[0,.23,.075],[.14,.17,.065]].map(([I,V,R])=>({a:[.665+I*.85,.08,1.03+V*.7],b:[.665+I*1.35,.04,1.03+V*1.3],r:R,round:1,flat:.8,sides:4,rings:2,bone:"FLFt",color:P,u:.46})),{a:u(.39,-.24,-.02),b:u(.52,-.38,-.1),r:.062,bone:"head",color:l,sides:5,rings:2,u:.9}])];return{name:"horn",height:2.9,floor:0,res:.107,ao:.24,prims:v,bits:F,sheets:C,lod:[{c:u(0,0,.56),r:.74,res:.046}],parts:{jaw:{res:.055}},bones:zt([["root",null,0,0,0],["hips","root",0,2.05,-1.15],["spine1","hips",0,2.15,-.55],["spine2","spine1",0,2.15,.15],["chest","spine2",0,2,.8],["neck1","chest",0,1.9,1.35],["neck2","neck1",0,1.9,1.7],["head","neck2",...f.head],["jaw","head",...u(0,-.2,.1)],["tail1","hips",0,1.9,-1.75],["tail2","tail1",0,1.6,-2.45],["tail3","tail2",0,1.27,-3.1],...[1,-1].flatMap(I=>{let V=I>0?"L":"R";return[["F"+V+"Up","chest",.55*I,1.7,.95],["F"+V+"Lo","F"+V+"Up",.68*I,1,.75],["F"+V+"Ft","F"+V+"Lo",.66*I,.3,.94],["B"+V+"Up","hips",.5*I,1.95,-1.2],["B"+V+"Lo","B"+V+"Up",.62*I,1.12,-.9],["B"+V+"Ft","B"+V+"Lo",.6*I,.36,-1.22]]})]),eye:{pos:[.205*p,u(0,.09,.36)[1]-f.head[1],u(0,.09,.36)[2]-f.head[2]],r:.076,dir:[1,.05,.42],iris:W(15906106),lid:W(9060176),lidOpen:.5},look:{scale:2.1,bump:.8,stripes:30,width:.29,spots:.4,rough:.74,glow:[.85,1.1,.16],ink:n,sss:[1,.4,.22],fill:.36},paint(I){if(I.part==="main"&&!/head/.test(I.bone)){let L=I.z;I.u=L<-3.1?k(0,.1,y(-3.62,-3.1,L)):L<-2.45?k(.1,.2,(L+3.1)/.65):L<-1.75?k(.2,.3,(L+2.45)/.7):.3+(L+1.75+.22*(I.y-1.8)*y(-1.75,-1,L))*.108}let V=/^[FB][LR]/.test(I.bone),R=I.ny,z=/head|jaw/.test(I.bone),H=y(-.7,.6,R+(V?.2*y(.6,1.8,I.y)-.05:0)),X=H<.5?O(e,t,H*2):O(t,o,H*2-1);if(V&&(X=O(O(t,e,.15),X,y(.7,1.7,I.y)),X=O(n,X,y(0,.62,I.y))),I.mark=y(-.2,.2,R)*(V?y(1,1.7,I.y):1)*y(.66,.61,I.u),z){let L=I.y-f.head[1],A=I.z-f.head[2],U=(-L*.2955+A*.9553)/p,q=(L*.9553+A*.2955)/p;X=O(X,e,.55*y(.02,-.16,q)*y(.75,.5,U)),X=O(X,h,y(.72,.82,U-q*.2)),X=O(X,r,.7*Math.exp(-(((U-.36)/.15)**2)-((q-.1)/.12)**2)),I.part==="jaw"?X=O(O(O(e,t,.25),h,y(.66,.78,U)),i,y(.6,.85,R)):X=O(X,i,y(-.6,-.85,R)*y(.15,.25,U)*y(.95,.85,U)),I.mark=I.part==="jaw"?0:y(.15,.55,R)*y(.7,.6,U)*y(-.2,-.05,U)*.8,I.u=st(.83+(U+.25)*.17,.8,1)}Ot(I,X)}}})();te();var ia=(()=>{let o=W(3107404),t=W(10465356),e=W(16246452),n=W(2375727),i=W(14717018),s=W(11569746),r=W(9192262),c=W(4865848),l=W(15912846),a=W(5978692),h=W(14832442),f=W(16751164),d=W(16769178),p={head:[0,1.4,2.85]},u=Ht(p.head,.22),m=[[0,1.66,1.9,.4,.72],[0,1.52,2.4,.27,.83],[0,1.43,2.88,.185,.92]],_=[[0,2.32,-1.6,.5,.36],[0,2.4,-.9,.72,.44],[0,2.37,-.2,.8,.51],[0,2.18,.55,.75,.58],[0,1.9,1.3,.58,.65],[0,1.66,1.9,.4,.72]],v=[[0,2.32,-1.6,.5,.36],[0,2.02,-2.5,.33,.26],[0,1.79,-3.4,.215,.17],[0,1.74,-4.2,.135,.09],[0,1.86,-4.95,.05,.02]],M=[...ht(_,["hips","hips","spine1","spine2","chest"],{sx:.84,k:.18,n:2,w:()=>.55}),Z("spine1",[0,2,.2],[.62,.56,1.05],.3,.54),Z("chest",[0,1.62,1.4],[.36,.4,.55],.25,.66),...ht(m,["neck1","neck2"],{sx:.9,k:.08,n:3}),B("neck1",[0,1.45,1.85],[0,1.3,2.7],.22,.11,.16,.8),...ht(v,["tail1","tail2","tail3","tail4"],{k:.08,n:3}).slice(0,-4),...ct([B("BLUp",[.46,2.38,-.92],[.6,1.4,-.65],.5,.25,.28,.45,{w:.42}),Q("BLUp",[.56,2.9,-.85],[.72,1.25,-.48],.27,.44,.13,.45,{w:.36}),Q("BLUp",[.42,2.4,-1.45],[.6,1.25,-.8],.22,.3,.25,.44,{w:.36}),B("hips",[.24,2.2,-1.25],[.16,2,-2.3],.3,.14,.28,.38),B("BLLo",[.6,1.4,-.65],[.58,.42,-.98],.235,.155,.1,.44),Q("BLLo",[.62,1.52,-.82],[.59,.55,-1.08],.17,.17,.14,.44),Z("BLLo",[.62,1.4,-.46],[.13,.16,.11],.14,.44),B("BLFt",[.58,.4,-1],[.58,.16,-.88],.16,.19,.08,.43),Z("BLFt",[.59,.1,-.78],[.235,.16,.3],.1,.43),...[[-.14,.2],[.01,.26],[.15,.18]].map(([P,F])=>Z("BLFt",[.59+P,.075,-.78+F],[.085,.085,.11],.045,.43)),Q("chest",[.42,2.35,1],[.6,1.35,1.52],.18,.34,.13,.65),B("FLUp",[.46,1.68,1.38],[.62,.95,1.15],.32,.18,.2,.65,{w:.3}),Q("FLUp",[.52,1.85,1.52],[.66,.95,1.3],.17,.2,.16,.65,{w:.26}),Q("FLUp",[.5,1.6,1.12],[.65,.85,1],.15,.18,.16,.64,{w:.24}),B("FLLo",[.62,.95,1.15],[.6,.28,1.33],.175,.125,.08,.64),Q("FLLo",[.65,1.02,1.2],[.61,.4,1.34],.13,.135,.1,.64),B("FLFt",[.6,.28,1.34],[.6,.14,1.39],.13,.16,.07,.64),Z("FLFt",[.605,.09,1.45],[.2,.14,.24],.09,.64),...[[-.12,.16],[.01,.21],[.13,.14]].map(([P,F])=>Z("FLFt",[.605+P,.07,1.45+F],[.07,.075,.09],.04,.64))]),Z("head",u(0,.045,.12),[.18,.185,.26],.09,.94),B("head",u(0,.06,.2),u(0,0,.6),.145,.092,.07,.97),B("head",u(0,.13,.22),u(0,.065,.56),.06,.042,.06,.98),B("head",u(0,.03,.6),u(0,-.045,.755),.075,.034,.05,1,{sx:1.05}),...ct([Z("head",u(.118,.15,.22),[.062,.042,.125],.045,.95),Z("head",u(.115,-.045,.15),[.075,.11,.18],.07,.94),Z("head",u(.17,.075,.265),[.05,.058,.07],.03,.95,{sub:!0}),Z("head",u(.064,.06,.6),[.016,.015,.026],.02,1,{sub:!0})]),B("jaw",u(0,-.115,.08),u(0,-.115,.4),.075,.066,.05,.95,{part:"jaw",sx:1.3}),B("jaw",u(0,-.115,.4),u(0,-.1,.67),.064,.045,.04,1,{part:"jaw",sx:1.2})],g=[...m.slice(1).reverse(),..._.slice().reverse(),...v.slice(1)],x=P=>{let F=0;for(;F<g.length-2&&g[F+1][2]>P;)F++;let I=g[F],V=g[F+1],R=(P-I[2])/(V[2]-I[2]),z=Mt(g,(F+R)/(g.length-1));return{y:z[1],r:z[3],u:z[4],ty:(V[1]-I[1])/(V[2]-I[2])}},b=Array.from({length:129},(P,F)=>x(k(-5,2.88,F/128)).u),w=P=>{let F=st((P+5)/7.88,0,1)*127.99,I=F|0;return k(b[I],b[I+1],F-I)},T=[["neck2",2.4],["neck1",1.9],["chest",1.3],["spine2",.55],["spine1",-.2],["hips",-1.6],["tail1",-2.5],["tail2",-3.4],["tail3",-4.2],["tail4",-9]],N=P=>{let F=T.findIndex(z=>P>=z[1]),I=F?T[F-1][1]-P:9,V=P-T[F][1],R=.22;return I<R?[[T[F][0],.5+.5*y(0,R,I)],[T[F-1][0],.5-.5*y(0,R,I)]]:V<R?[[T[F][0],.5+.5*y(0,R,V)],[T[F+1][0],.5-.5*y(0,R,V)]]:[[T[F][0],1]]},E=[[.6],[.84],[1],[.93],[.66],[.33],[0]],D=(P,F,I,V)=>{let R=x(P),z=I>.55,H=k(.06,.15,y(.2,1,I)),X=N(P),L=lt=>{let it=Math.hypot(...lt);return lt.map(rt=>rt/it)},A=L([-F*.06,R.ty,1]),U=L([F*k(.2,.3,I),1,-.16-R.ty*.6]),q=U[0]*A[0]+U[1]*A[1]+U[2]*A[2],Y=L(U.map((lt,it)=>lt-A[it]*q)),$=[A[1]*Y[2]-A[2]*Y[1],A[2]*Y[0]-A[0]*Y[2],A[0]*Y[1]-A[1]*Y[0]],J=.1+.07*I,j=[F*H,R.y+R.r-J-H*H*.8,P],tt=I+J;return{kind:0,nu:z?7:5,nv:z?8:4,at(lt,it,rt){let ut=lt**.92,_t=it*Math.PI*2,Et=Math.cos(_t),Gt=Math.sin(_t),re=V*Mt(E,ut)[0],sn=(.03+.05*I)*(1-ut)**.6*(.35+.65*Math.abs(Gt))+.002,dt=-.2*tt*ut*ut;for(let It=0;It<3;It++){let vi=j[It]+Y[It]*tt*ut+A[It]*(re*Et+dt)+$[It]*sn*Gt;It===0?rt.x=vi:It===1?rt.y=vi:rt.z=vi}let Vt=Math.max(Math.abs(Et)**3,y(.78,1,ut)),ae=y(.08,.5,ut);rt.color=O(O(a,O(h,f,y(.3,.95,ut)),ae),d,Vt*.75*y(.1,.4,ut)),rt.mark=y(.12,.35,ut)*(1-.9*y(.86,1,ut)),rt.body=R.u+.105*(ut-.38*Math.abs(Et))*Math.min(1,I*1.1),rt.skin=X}}},S=[];for(let P=2.62,F=0;P>-4.05;F++){let I=P>-.5?k(.2,1.24,y(2.9,-.5,P)):k(1.24,.24,y(-.5,-4,P)**.85);S.push(D(P,F%2?-1:1,I,.05+.41*I)),P-=.18+.34*I}let C=(P,F,I,V,R)=>V.map(([z,H,X])=>({a:[F+z,.075,I+H],b:[F+z*1.25,.03,I+H+X*1.9],r:X,round:1,flat:.8,bone:P,color:c,u:R,sides:5,rings:2}));return{name:"plate",height:4.3,floor:0,res:.12,ao:.24,prims:M,sheets:[...S,Zt(v,.62,7,7,["tail1","tail2","tail3","tail4"])],bits:ct([...C("BLFt",.59,-.78,[[-.14,.25,.065],[.01,.31,.075],[.15,.23,.062]],.43),...C("FLFt",.605,1.45,[[-.12,.2,.052],[.01,.26,.06],[.13,.18,.05]],.64),{a:[.05,1.78,-4.28],b:[.52,2.18,-4.68],r:.1,bone:"tail4",color:l,sides:6,rings:4,bend:[.02,.12,-.1],u:.08},{a:[.03,1.82,-4.62],b:[.42,2.12,-5.16],r:.085,bone:"tail4",color:l,sides:6,rings:4,bend:[.02,.12,-.08],u:.05}]),lod:[{c:u(0,0,.36),r:.5,res:.043},...[1,-1].flatMap(P=>[{c:[.59*P,.08,-.75],r:.38,res:.065},{c:[.605*P,.08,1.48],r:.32,res:.058}])],parts:{jaw:{res:.043}},bones:zt([["root",null,0,0,0],["hips","root",0,2.6,-.9],["spine1","hips",0,2.7,-.2],["spine2","spine1",0,2.45,.55],["chest","spine2",0,1.95,1.3],["neck1","chest",0,1.65,1.9],["neck2","neck1",0,1.5,2.4],["head","neck2",...p.head],["jaw","head",...u(0,-.09,.08)],["tail1","hips",0,2.4,-1.6],["tail2","tail1",0,2.05,-2.5],["tail3","tail2",0,1.8,-3.4],["tail4","tail3",0,1.75,-4.2],...[1,-1].flatMap(P=>{let F=P>0?"L":"R";return[["F"+F+"Up","chest",.5*P,1.65,1.4],["F"+F+"Lo","F"+F+"Up",.62*P,.95,1.15],["F"+F+"Ft","F"+F+"Lo",.6*P,.26,1.35],["B"+F+"Up","hips",.5*P,2.5,-.95],["B"+F+"Lo","B"+F+"Up",.6*P,1.4,-.65],["B"+F+"Ft","B"+F+"Lo",.58*P,.4,-1]]})]),eye:{pos:[.136,u(0,.08,.265)[1]-p.head[1],u(0,.08,.265)[2]-p.head[2]],r:.062,dir:[1,.06,.4],iris:W(15769648),lid:W(6257212),lidOpen:.7},look:{scale:2.1,bump:.75,stripes:27,width:.3,spots:.35,rough:.74,glow:[1,.52,.05],ink:W(4858928),sss:[1,.42,.18],fill:.36},paint(P){let F=/^[FB][LR]/.test(P.bone),I=/head|jaw/.test(P.bone),V=y(-.7,.6,P.ny+(F?.1:0)),R=V<.5?O(e,t,V*2):O(t,o,V*2-1);if(F&&(R=O(O(t,e,.15),R,y(.7,1.7,P.y)),R=O(n,R,y(.05,.65,P.y))),R=O(R,i,.4*Math.exp(-(((P.u-.73)/.07)**2))*y(.35,-.4,P.ny)),I){let z=P.z-p.head[2],H=P.y-p.head[1]+z*.22;R=O(R,i,.55*Math.exp(-(((z-.16)/.13)**2)-((H+.02)/.08)**2)),R=O(R,O(s,n,.75*y(.62,.78,z)),y(.53,.6,z+H*.4)),(P.part==="jaw"&&P.ny>.55||P.part==="main"&&P.ny<-.75&&z>.12)&&(R=r)}P.u<.1&&!F&&(R=O(R,n,.6*y(.1,.02,P.u))),!I&&P.part==="main"&&(P.u=k(P.u,w(P.z),y(.02,.12,P.u))),Ot(P,R),P.mark=y(-.15,.25,P.ny)*(F?y(1.2,2,P.y):1)*(I?0:.85)}}})();te();var sa=(()=>{let o=W(8134458),t=W(14243642),e=W(16769712),n=W(2888240),i=W(16163132),s=W(7027272),r=W(16774364),c=W(2759208),l=W(11551826),a=W(4854310),h=W(15761286),f={head:[0,4.54,2.94]},d=1.24,p=.1,u=Ht(f.head,p),m=(A,U,q)=>u(A*d,U*d,q*d),_=Math.cos(p),v=Math.sin(p),M=[[0,3.42,-1.4,.68,.31],[0,3.45,-.6,.86,.37],[0,3.45,.15,.92,.42],[0,3.46,.85,.95,.47],[0,3.62,1.5,.85,.52],[0,3.92,2.1,.66,.58]],g=[[0,3.92,2.1,.66,.58],[0,4.34,2.52,.54,.655],[0,4.62,2.95,.44,.73]],x=[[0,3.42,-1.4,.68,.31],[0,3.4,-2.7,.45,.22],[0,3.46,-3.9,.28,.14],[0,3.6,-5,.15,.06],[0,3.76,-5.95,.03,0]],b=["tail1","tail2","tail3","tail4"],w=[1,0,0],T={color:w},N=A=>A.map(U=>({...U,k:U.k*d,r:U.r?.map(q=>q*d),r1:U.r1*d,r2:U.r2*d})),E=[...ht(M,["hips","hips","spine1","spine2","chest"],{sx:.76,k:.25,n:2,w:()=>.7}),Z("spine2",[0,3.02,.75],[.56,.62,1.15],.35,.45),Z("hips",[0,4.02,-.55],[.4,.4,.95],.3,.36),Z("chest",[0,3.28,1.75],[.46,.55,.6],.3,.53),...ht(g,["neck1","neck2"],{sx:.84,k:.12,n:3}),B("neck1",[0,3.42,2],[0,4.2,2.75],.5,.3,.25,.65),...ht(x,b,{sx:.88,k:.12,n:3}).slice(0,-4),...ct([Q("neck1",[.2,3.9,1.8],[.22,4.78,2.95],.25,.34,.2,.655),Q("chest",[.36,4.15,1.3],[.5,3.1,1.95],.2,.36,.2,.52),B("hips",[.4,3.2,-.95],[.16,3.3,-2.9],.44,.2,.3,.28),B("chest",[.36,3.46,1.82],[.57,3.06,1.74],.2,.125,.14,.52,{w:.3}),B("BLUp",[.55,3.2,-.4],[.74,2.08,.24],.6,.33,.3,.39,{w:.45}),Q("BLUp",[.56,4.05,-.35],[.82,1.8,.42],.36,.66,.25,.39,{w:.45}),Q("BLUp",[.55,3.35,-1.15],[.72,1.85,-.05],.3,.44,.25,.37,{w:.4}),Z("BLLo",[.77,2.08,.4],[.2,.25,.19],.16,.38),B("BLLo",[.74,2.08,.24],[.72,.98,-.58],.3,.16,.12,.36),Q("BLLo",[.76,2.25,.02],[.72,1.05,-.62],.23,.32,.14,.36),B("BLFt",[.72,.98,-.6],[.72,.32,-.22],.165,.19,.1,.35),Z("BLFt",[.72,.97,-.67],[.15,.19,.15],.1,.35),B("BLFt",[.72,.24,-.18],[.73,.13,.42],.2,.125,.09,.35),B("BLFt",[.8,.22,-.18],[1.06,.11,.22],.17,.11,.08,.35),B("BLFt",[.64,.22,-.18],[.42,.11,.24],.17,.11,.08,.35)]),...N([Z("head",m(0,.15,.1),[.35,.37,.44],.14,.8),B("head",m(0,.2,.35),m(0,.165,1.2),.29,.21,.14,.97),Z("head",m(0,.1,1.34),[.215,.225,.23],.1,1),B("head",m(0,.43,.5),m(0,.335,1.22),.085,.06,.1,.97),Z("head",m(0,.475,.78),[.065,.05,.11],.08,.97),Z("head",m(0,.425,1.04),[.055,.045,.1],.08,.97),...ct([Z("head",m(.23,-.06,.12),[.2,.37,.33],.13,.78),B("head",m(.21,.03,.42),m(.155,.05,1.25),.155,.13,.1,.97),Q("head",m(.2,.36,.02),m(.225,.4,.72),.1,.09,.08,.93),Q("head",m(.23,.4,.5),m(.235,.56,.26),.07,.09,.09,.93),Z("head",m(.385,.235,.43),[.1,.095,.125],.06,.93,{sub:!0}),Z("head",m(.41,.16,.86),[.14,.1,.19],.1,.97,{sub:!0}),Z("head",m(.165,.215,1.44),[.05,.042,.075],.04,1,{sub:!0})]),Z("head",m(0,-.14,.9),[.13,.13,.55],.06,.97,{sub:!0}),...ct([B("jaw",m(.18,-.185,.22),m(.12,-.165,1.16),.125,.095,.08,.95,{part:"jaw"}),Z("jaw",m(.18,-.25,.45),[.11,.18,.34],.1,.95,{part:"jaw"})]),B("jaw",m(0,-.31,.35),m(0,-.255,1.15),.16,.125,.1,.96,{part:"jaw",sx:1.2}),Z("jaw",m(0,-.21,1.27),[.155,.15,.18],.07,1,{part:"jaw"}),B("jaw",m(0,-.16,.35),m(0,-.11,.75),.1,.085,.03,.96,{part:"jaw",sx:1.2,...T}),B("jaw",m(0,-.11,.75),m(0,-.115,1.06),.085,.06,.03,.96,{part:"jaw",sx:1.3,...T})])],D=[],S=[[.305,-.05,.56],[.29,-.05,.84],[.245,-.045,1.14],[.18,-.05,1.38],[.06,-.055,1.485]],C=[[.18,-.1,.58],[.165,-.1,.84],[.135,-.1,1.1],[.09,-.105,1.29],[.03,-.105,1.36]],P=[.08,.14,.2,.15,.22,.14,.17,.1,.1],F=[];for(let A=0;A<9;A++){let U=Mt(S,A/8),q=P[A];F.push({a:m(U[0],U[1],U[2]),b:m(U[0]*.985,U[1]-q-.04,U[2]-.005),bend:[0,0,-.045],r:.046+q*.12,flat:.75,bone:"head",color:r,sides:5,rings:2,u:1})}for(let A=0;A<7;A++){let U=Mt(C,A/6),q=[.07,.12,.08,.13,.09,.13,.08][A];F.push({a:m(U[0],U[1],U[2]),b:m(U[0]*1.02,U[1]+q+.03,U[2]),bend:[0,0,-.025],r:.05,flat:.75,bone:"jaw",color:r,sides:5,rings:2,u:1})}for(let[A,U,q,Y]of[[.73,.47,0,.085],[1.09,.27,.55,.075],[.39,.29,-.5,.075]])F.push({a:[A,.13,U],b:[A+q*.24,.03,U+.24],bend:[0,-.02,0],r:Y,bone:"BLFt",color:c,sides:5,rings:3,u:.35});F.push({a:[.54,.5,-.36],b:[.46,.33,-.2],r:.06,bone:"BLFt",color:c,sides:4,rings:2,u:.35});for(let[A,U,q]of[[.6,2.52,2.42],[.45,2.5,2.4]])F.push({a:[A,U,q],b:[A-.01,U-.14,q+.04],bend:[0,0,-.04],r:.034,bone:"chest",color:c,sides:4,rings:2,u:.53});D.push(...ct(F));let I=[...x.slice(1,4).reverse(),...M,...g.slice(1,2)],V=A=>A>2.1?"neck1":A>1.5?"chest":A>.8?"spine2":A>.15?"spine1":A>-1.4?"hips":A>-2.7?"tail1":A>-3.9?"tail2":"tail3";for(let A=0;A<19;A++){let U=Mt(I,.04+.93*A/18),q=.6+.4*Math.sin(Math.PI*A/18),Y=U[1]+U[3]*(U[2]>-1.3&&U[2]<.3?1.05:1);D.push({a:[0,Y-.05,U[2]],b:[0,Y+.19*q,U[2]-.12],r:.15*q,flat:1,bone:V(U[2]),color:n,sides:4,rings:2,u:U[4]})}let R=()=>[["chest",1]],z=A=>O(t,s,y(.25,.95,A)),H=()=>.53,X=(A,U)=>({kind:0,nu:5,nv:3,at(q,Y,$){U&&(Y=1-Y);let J=k(.12,.72-.3*Math.sin(Math.PI*Y),q),j=m(k(.27,.2,Y)-.03*q-A,k(-.06,-.2,Y),J);[$.x,$.y,$.z]=j,$.color=U?l:O(t,l,.55),$.mark=0,$.body=.95,$.skin=[["head",1-Y],["jaw",Y]]}}),L=[Tt([[.52,3.16,1.76,.08],[.585,2.97,1.745,.125],[.615,2.83,1.81,.1],[.59,2.74,2.02,.088],[.54,2.67,2.24,.065]],8,7,R,z,H),Tt([[.54,2.69,2.18,.055],[.59,2.63,2.34,.045],[.6,2.5,2.43,.028]],4,5,R,()=>s,H),Tt([[.53,2.69,2.18,.05],[.47,2.62,2.32,.042],[.45,2.48,2.41,.026]],4,5,R,()=>s,H),X(0,!1),X(.012,!0)];return{name:"rex",height:5.2,floor:0,res:.13,ao:.28,prims:E,bits:D,sheets:[..._e(L),Zt(x,.62,9,8,b)],lod:[{c:m(0,.1,.72),r:1.22,res:.064},{c:[.74,.1,.08],r:.5,res:.084},{c:[-.74,.1,.08],r:.5,res:.084}],parts:{jaw:{res:.06}},bones:zt([["root",null,0,0,0],["hips","root",0,3.4,-.5],["spine1","hips",0,3.45,.15],["spine2","spine1",0,3.5,.8],["chest","spine2",0,3.6,1.5],["neck1","chest",0,3.85,2.1],["neck2","neck1",0,4.3,2.6],["head","neck2",...f.head],["jaw","head",...m(0,-.16,.12)],...x.slice(0,4).map((A,U)=>["tail"+(U+1),U?"tail"+U:"hips",A[0],A[1],A[2]]),...[1,-1].flatMap(A=>{let U=A>0?"BL":"BR";return[[U+"Up","hips",.55*A,3.2,-.4],[U+"Lo",U+"Up",.74*A,2.08,.24],[U+"Ft",U+"Lo",.72*A,.97,-.6]]})]),eye:{pos:m(.272,.24,.435).map((A,U)=>A-f.head[U]),r:.098,dir:[1,.05,.6],iris:W(16760878),lid:W(5904948),lidOpen:.56},look:{scale:1.7,bump:.8,stripes:25,width:.36,spots:.5,rough:.7,glow:[1.5,.42,.08],ink:n,sss:[1,.36,.16],fill:.36},paint(A){let U=/^B[LR]/.test(A.bone),q=Math.max(U?y(2.9,2.3,A.y):0,y(.3,.66,Math.abs(A.x))*y(-2.1,-1.2,A.z)*y(1.15,.5,A.z)),Y=y(-.7,.55,A.ny+q*.5*y(1.2,3.4,A.y)),$=O(e,t,.4*q),J=Y<.5?O($,t,Y*2):O(t,o,Y*2-1);U&&(J=O(O(s,n,y(.7,.1,A.y)*.5),J,y(.7,1.9,A.y)));let j=y(-.3,.15,A.ny)*k(1,y(1.7,2.7,A.y),q)*y(.88,.8,A.u);if(A.bone==="chest"){let tt=y(.3,.17,Math.hypot(Math.abs(A.x)-.59,A.y-3.02,A.z-1.74));J=O(J,t,tt),j*=1-tt}if(A.u+=q*(A.y-3.3)*.085*y(3.7,2.9,A.y),/head|jaw/.test(A.bone)||A.part==="jaw"){let tt=A.y-f.head[1],lt=A.z-f.head[2],it=(tt*_+lt*v)/d,rt=(lt*_-tt*v)/d,ut=Math.abs(A.x)/d;if(A.part==="jaw"){let _t=A.r>.6&&A.g<.3?1:0;J=O(e,t,.25+.45*y(-.4,-.18,it)),A.ny>.35&&it>-.2&&(J=O(J,_t?h:l,_t||y(.35,.7,A.ny))),it>-.3&&rt<.5&&(J=O(J,a,y(.5,.25,rt)*y(.1,.5,A.ny)))}else{let _t=y(-.3,.42,it-.1*y(.1,.5,rt)),Et=_t<.5?O(e,t,_t*2):O(t,o,_t*2-1);J=O(J,Et,y(-.15,.25,rt)),J=O(J,n,.9*Math.exp(-(((rt-1.45)/.06)**2)-((it-.21)/.045)**2)*y(.09,.13,ut)),J=O(J,i,.75*y(.12,-.06,it)*y(.1,.5,rt)*y(-.9,-.3,A.ny)),J=O(J,n,.75*Math.exp(-(((rt-.44)/.2)**2)-((it-.25)/.13)**2)*y(.12,.2,ut)),J=O(J,i,.6*y(.5,.62,it)*y(.1,.17,ut)),J=O(J,o,.6*y(.3,.42,it)*y(.6,.9,rt)),J=O(J,n,.5*y(1.4,1.6,rt)*y(.05,.2,it));let Gt=y(-.55,-.8,A.ny)*y(.02,-.04,it)*y(.3,.24,ut);J=O(J,O(a,l,y(.4,1,rt)),rt>.25?Gt:0),rt>.2&&it<-.06&&ut<.26&&A.nz>.2&&(J=O(J,a,y(.2,.5,A.nz))),j=y(.1,.3,it)*y(1.2,.9,rt)*y(0,.3,A.ny)*.8}}Ot(A,J),A.mark=A.part==="jaw"?0:j}}})();te();var ra=(()=>{let o=W(4018736),t=W(9214540),e=W(15916976),n=W(3028784),i=W(13215326),s=W(10241096),r=W(13134186),c=W(7217204),l=W(14242092),a=W(16760661),h=W(16774106),f=W(1841696),d={head:[0,4.62,3.7]},p=Ht(d.head,.15),u=[[0,2.95,-1.8,.46,.27],[0,3.02,-.8,.64,.33],[0,3.04,-.1,.72,.38],[0,3.05,.7,.79,.43],[0,3.14,1.6,.74,.49],[0,3.42,2.4,.5,.56]],m=[[0,3.42,2.4,.5,.56],[0,3.93,2.95,.35,.66],[0,4.4,3.3,.275,.76],[0,4.64,3.72,.24,.86]],_=[[0,2.95,-1.8,.46,.27],[0,2.8,-3.15,.3,.2],[0,2.66,-4.45,.19,.13],[0,2.62,-5.65,.11,.06],[0,2.72,-6.6,.035,0]],v=["tail1","tail2","tail3","tail4"],M=[...ht(u,["hips","hips","spine1","spine2","chest"],{sx:.8,k:.16,n:2,w:()=>.55}),Z("spine2",[0,2.62,.9],[.5,.52,1.15],.3,.43),Z("chest",[0,2.86,1.95],[.46,.52,.62],.3,.5),Z("hips",[0,3.42,-.7],[.32,.4,.8],.3,.33),B("spine1",[0,3.6,-.5],[0,3.72,1.7],.24,.24,.3,.4,{w:.5}),B("chest",[0,3.72,1.6],[0,3.95,2.55],.24,.17,.3,.54),...ht(m,["neck1","neck2","neck3"],{sx:.84,k:.08,n:3}),B("neck1",[0,3.1,2.55],[0,3.85,3.2],.3,.17,.25,.6),B("neck2",[0,3.85,3.2],[0,4.32,3.72],.17,.13,.18,.74),...ht(_,v,{k:.08,n:3}).slice(0,-4),...ct([B("BLUp",[.5,2.85,-.7],[.72,1.75,-.1],.48,.25,.24,.33,{w:.38}),Q("BLUp",[.6,3.4,-.55],[.8,1.6,.02],.25,.46,.18,.33,{w:.32}),Q("BLUp",[.5,3,-1.3],[.72,1.6,-.4],.22,.3,.2,.32,{w:.32}),B("hips",[.27,2.8,-1],[.17,2.75,-2.7],.32,.15,.25,.26),B("BLLo",[.72,1.75,-.1],[.7,.85,-.85],.25,.15,.1,.32),Q("BLLo",[.74,1.95,-.28],[.7,.95,-.9],.17,.21,.12,.32),Z("BLLo",[.74,1.76,.06],[.15,.19,.13],.12,.32),Z("BLFt",[.7,.85,-.9],[.125,.15,.14],.08,.31),B("BLFt",[.7,.85,-.85],[.7,.24,-.36],.15,.15,.08,.31),Z("BLFt",[.7,.16,-.24],[.25,.15,.24],.1,.31),B("BLFt",[.7,.15,-.2],[.71,.08,.42],.115,.07,.05,.31),B("BLFt",[.8,.14,-.22],[.98,.07,.26],.1,.062,.05,.31),B("BLFt",[.6,.14,-.22],[.45,.07,.28],.1,.062,.05,.31),B("BLFt",[.6,.2,-.42],[.47,.1,-.5],.07,.045,.05,.31),Q("chest",[.38,3.66,1.5],[.6,2.66,2],.26,.43,.2,.518),B("chest",[.5,3.05,1.9],[.74,2.36,1.5],.27,.175,.16,.518),Q("chest",[.6,3.1,1.72],[.77,2.24,1.38],.155,.21,.1,.518),B("chest",[.74,2.36,1.5],[.62,2.02,2.24],.185,.11,.08,.5),Q("chest",[.75,2.5,1.48],[.67,2.06,2.08],.15,.185,.08,.5),Z("chest",[.61,1.98,2.32],[.135,.1,.17],.06,.5),B("chest",[.66,1.98,2.36],[.7,1.8,2.6],.062,.052,.03,.5),B("chest",[.7,1.8,2.6],[.69,1.6,2.65],.053,.044,.02,.5),B("chest",[.6,1.97,2.38],[.59,1.78,2.64],.064,.054,.03,.5),B("chest",[.59,1.78,2.64],[.58,1.58,2.68],.055,.045,.02,.5),B("chest",[.54,1.96,2.3],[.45,1.76,2.44],.07,.056,.03,.5)]),Z("head",p(0,.06,.06),[.225,.25,.34],.12,.88),B("head",p(0,.1,.25),p(0,.015,1.12),.175,.088,.1,.95,{sx:.92}),B("head",p(0,-.01,.3),p(0,-.03,1.15),.14,.078,.07,.95,{sx:1.15}),B("head",p(0,.005,1.05),p(0,.005,1.62),.085,.1,.06,1,{sx:1.05}),Z("head",p(0,-.015,1.56),[.138,.115,.2],.06,1),Q("head",p(0,.12,.76),p(0,.3,0),.05,.125,.06,.93),...ct([B("head",p(.13,.19,.16),p(.1,.155,.56),.06,.035,.06,.92),Z("head",p(.15,-.05,.08),[.105,.17,.19],.08,.88),Z("head",p(.188,.1,.335),[.06,.068,.085],.035,.92,{sub:!0}),Z("head",p(.092,.065,.84),[.03,.02,.06],.03,1,{sub:!0}),Z("head",p(.13,-.03,1.27),[.045,.06,.1],.05,1,{sub:!0})]),B("head",p(0,-.17,.5),p(0,-.135,1.62),.075,.06,.03,1,{sub:!0}),B("jaw",p(0,-.155,.1),p(0,-.16,.7),.13,.088,.06,.9,{part:"jaw",sx:1.3}),B("jaw",p(0,-.16,.7),p(0,-.145,1.3),.088,.068,.06,1,{part:"jaw",sx:1.25}),B("jaw",p(0,-.145,1.3),p(0,-.135,1.6),.07,.08,.05,1,{part:"jaw",sx:1.3}),...ct([Z("jaw",p(.12,-.1,.08),[.09,.13,.15],.06,.88,{part:"jaw"})]),B("jaw",p(0,-.045,.42),p(0,-.04,1.55),.058,.05,.03,1,{part:"jaw",sub:!0,sx:1.1}),B("jaw",p(0,-.15,.3),p(0,-.125,1.12),.05,.03,.02,1,{part:"jaw",sx:1.2})],g=(R,z,H,X,L,A,U,q)=>({a:p(z,X,H),b:p(z+U,X+q*L,H+.012),r:A,bone:R,color:h,sides:4,rings:2,u:1,bend:[0,0,-.018]}),x=[[.128,.5,.07],[.122,.63,.09],[.114,.76,.1],[.106,.89,.1],[.098,.1+.92,.08],[.112,1.42,.13],[.12,1.55,.15],[.092,1.68,.13]],b=[[.1,.7,.07],[.092,.83,.08],[.085,.96,.08],[.082,1.09,.08],[.086,1.24,.13],[.09,1.35,.12],[.075,1.62,.1]],w=(R,z,H,X,L)=>({a:z,b:H,r:X,bone:R,color:f,sides:5,rings:3,bend:L,u:.4}),T=ct([...x.map(([R,z,H])=>g("head",R,z,-.075,H,.021+H*.07,.012,-1)),...b.map(([R,z,H])=>g("jaw",R,z,-.13,H,.019+H*.06,.012,1)),w("BLFt",[.71,.1,.4],[.715,.03,.64],.068,[0,-.02,0]),w("BLFt",[.975,.09,.24],[1.06,.03,.45],.06,[0,-.02,0]),w("BLFt",[.455,.09,.26],[.39,.03,.47],.06,[0,-.02,0]),w("BLFt",[.48,.11,-.49],[.42,.03,-.6],.042,[0,-.01,0]),w("chest",[.69,1.64,2.635],[.68,1.32,2.67],.054,[0,0,-.12]),w("chest",[.59,1.62,2.665],[.565,1.28,2.7],.056,[0,0,-.13]),w("chest",[.465,1.8,2.43],[.38,1.33,2.56],.07,[0,0,-.16])]),N=12,E=-2.15,D=2.75,S=R=>.1+2.5*(y(-.03,.56,R)*y(1.02,.5,R)/.985)**.54,C=R=>{let z=y(-.55,.35,R),H=y(.25,1.15,R),X=y(1.15,2.05,R);return[["tail1",y(-1.5,-2.15,R)*.6],["hips",(1-z)*(1-y(-1.5,-2.15,R)*.6)],["spine1",z*(1-H)],["spine2",H*(1-X)],["chest",X*(1-.5*y(2.2,2.8,R))],["neck1",.5*X*y(2.2,2.8,R)]].filter(L=>L[1]>0)},P={kind:0,nu:N*4,nv:10,at(R,z,H){let X=z*Math.PI,L=Math.sin(X)**.9,A=.5+.5*Math.cos(R*N*Math.PI*2),U=k(E,D,R),q=S(R)*(1-.045*(1-A)*L),Y=3.2+.36*y(-2.15,-1.1,U)+.3*y(-1.2,1.6,U)-.06*y(2.2,2.75,U);H.x=-Math.cos(X)*(.075+.075*A)*(1-.3*L),H.y=Y+q*L,H.z=U+(U-.4)*.1*L*L*y(.1,1.6,q)-.3*L*y(.1,1.6,q);let $=L<.5?O(o,c,y(.05,.3,L)*y(.12,.9,q)):O(o,c,y(.12,.9,q));$=O($,l,y(.3,.72,L)),$=O($,a,y(.76,1,L)),H.color=O($,O(o,n,.3),.5*A*A*(1-.75*y(.5,1,L))),H.mark=y(.2,.45,L)*y(1.02,.9,L),H.body=k(.25,.64,R)+.018*L*L,H.skin=C(U)}},F={kind:0,nu:26,nv:8,at(R,z,H){let X=k(.1,1,R),L=Mt(_,X),A=z*Math.PI*2,U=Math.sin(A),q=.5+.5*Math.cos(R*10*Math.PI*2),Y=y(0,.55,R)*Math.max(0,1-Math.max(0,(R-.48)/.52)**2)**.8,$=(U>0?.2+.62*Y:.05+.42*Y)*y(1,.8,R)*(.94+.06*q);H.x=Math.cos(A)*k(.09,.02,R)*(.75+.5*q),H.y=L[1]+U*(L[3]*.8+$),H.z=L[2]-Math.abs(U)**2*.3*Y;let J=Math.abs(U)*y(.05,.4,R);H.color=O(O(o,c,y(.2,.6,J)),O(l,a,y(.85,1,J)),y(.55,.95,J)),H.mark=y(.25,.55,J),H.body=L[4];let j=X*4,tt=Math.min(3,Math.floor(j)),lt=j-tt,it=lt<.5?Math.max(0,tt-1):Math.min(3,tt+1),rt=.5*(1-y(0,.4,Math.min(lt,1-lt)));H.skin=[[v[tt],1-rt],[v[it],it===tt?0:rt]]}},I=[1,-1].map(R=>Tt([[...p(.1*R,0,.3),.07],[...p(.118*R,-.08,.33),.066],[...p(.118*R,-.14,.33),.062],[...p(.09*R,-.2,.3),.05]],4,6,z=>{let H=y(.15,.85,z);return[["head",1-H],["jaw",H]]},z=>O(O(e,t,.3),r,.35*Math.sin(Math.PI*z)),()=>.9)),V=p(.158,.1,.335);return{name:"spino",height:6.2,floor:0,res:.134,ao:.28,prims:M,bits:T,sheets:[P,F,...I,Zt(_,.62,10,6,v)],lod:[{c:p(0,0,.85),r:.97,res:.043},...[1,-1].flatMap(R=>[{c:[.62*R,1.85,2.42],r:.42,res:.046},{c:[.71*R,.14,.02],r:.58,res:.06}])],parts:{jaw:{res:.051}},bones:zt([["root",null,0,0,0],["hips","root",0,3,-.8],["spine1","hips",0,3.05,-.1],["spine2","spine1",0,3.08,.7],["chest","spine2",0,3.15,1.6],...m.slice(0,3).map((R,z)=>["neck"+(z+1),z?"neck"+z:"chest",R[0],R[1],R[2]]),["head","neck3",...d.head],["jaw","head",...p(0,-.1,.1)],..._.slice(0,4).map((R,z)=>["tail"+(z+1),z?"tail"+z:"hips",R[0],R[1],R[2]]),...[1,-1].flatMap(R=>{let z=R>0?"BL":"BR";return[[z+"Up","hips",.55*R,2.8,-.7],[z+"Lo",z+"Up",.72*R,1.75,-.1],[z+"Ft",z+"Lo",.7*R,.85,-.85]]})]),eye:{pos:[V[0],V[1]-d.head[1],V[2]-d.head[2]],r:.062,dir:[1,.08,.42],iris:W(16758062),lid:W(5003828),lidOpen:.62},look:{scale:1.5,bump:.8,stripes:26,width:.36,spots:.5,rough:.66,glow:[.04,.36,1.35],ink:W(2434847),sss:[1,.4,.18],fill:.36},paint(R){let z=/^B[LR]/.test(R.bone),H=R.bone==="chest"&&R.y<2.6&&Math.abs(R.x)>.4,X=R.ny,L=y(-.7,.6,X+(z?.2:0)+(H?.35:0)),A=L<.5?O(e,t,L*2):O(t,o,L*2-1),U=y(-.2,.2,X)*y(.8,.72,R.u);if(R.u+=.085*Math.max(0,2.95-R.y)*y(.3,.55,Math.abs(R.x)),z&&(A=O(n,A,y(.05,1.25,R.y)),U*=y(1.5,2.3,R.y)),H&&(A=O(O(n,o,.5),A,y(1.7,2.35,R.y)),U*=y(2.1,2.5,R.y)),/head|jaw/.test(R.bone)){let q=R.z-d.head[2],Y=R.y-d.head[1]+q*.15;A=O(A,i,.55*y(.45,1.1,q)),A=O(A,e,.75*y(.03,-.06,Y)*y(.9,.3,Math.abs(X))),A=O(A,n,.75*Math.exp(-(((q-.34)/.17)**2)-((Y-.1)/.06)**2)),A=O(A,l,.85*y(.2,.29,Y)*y(.12,.25,q)),R.part==="jaw"?(A=O(e,t,.15),X>.45&&Math.abs(R.x)<.1&&q>.15&&(A=O(s,r,y(.03,0,Math.abs(R.x))))):X<-.6&&q>.3&&Y<-.04&&(A=s),U=0}Ot(R,A),R.mark=U}}})();te();var aa=10132726,oa=(()=>{let o=W(8879228),t=W(15327442),e=[1.75,1.6,1.45],n=W(4866896),i=W(9273992),s=[1.7,1.62,1.5],r=W(11556956),c=W(1841186),l=[1.5,1.45,1.3],a=W(aa),h=(E,D=1)=>W(E).map((S,C)=>S*D/a[C]),f={head:[0,1.36,.92]},d=Ht(f.head,.1),p=[[0,1.13,.52,.138,.55],[0,1.27,.73,.092,.68],[0,1.36,.91,.072,.82]],u=[[0,1.05,-.38,.128,.32],[0,1.055,-.85,.074,.21],[0,1.08,-1.3,.042,.1],[0,1.13,-1.8,.014,0]],_=[...ht([[0,1.05,-.38,.128,.32],[0,1.055,-.14,.178,.38],[0,1.03,.08,.176,.43],[0,1.04,.31,.184,.49],[0,1.13,.52,.138,.55]],["hips","spine1","spine2","chest"],{sx:.78,k:.05,n:2,w:()=>.13}),Z("chest",[0,.95,.38],[.1,.12,.22],.07,.5),Z("hips",[0,1.14,-.16],[.075,.085,.2],.06,.37),...ht(p,["neck1","neck2"],{sx:.86,k:.04,n:3}),B("neck1",[0,1.03,.56],[0,1.195,.77],.088,.05,.06,.6),...ht(u,["tail1","tail2","tail3"],{k:.03,n:3}).slice(0,-4),...ct([B("BLUp",[.11,1.03,-.1],[.17,.68,.14],.14,.064,.07,[.36,.47],{w:.1}),Q("BLUp",[.125,1.15,-.06],[.178,.64,.16],.07,.13,.05,.41,{w:.09}),Q("BLUp",[.115,1.06,-.29],[.165,.67,.06],.058,.085,.06,.35,{w:.09}),B("hips",[.06,1.02,-.24],[.03,1.02,-.62],.075,.035,.06,.3),B("BLLo",[.17,.68,.14],[.166,.47,-.05],.06,.03,.03,.37),Q("BLLo",[.17,.73,.1],[.166,.455,-.075],.044,.06,.03,.37),B("BLFt",[.165,.045,-.02],[.165,.02,.19],.029,.017,.02,.36),B("BLFt",[.17,.045,-.02],[.225,.02,.15],.027,.016,.02,.36),B("BLFt",[.15,.07,-.02],[.128,.128,.062],.026,.024,.02,.36),Q("chest",[.1,1.19,.36],[.15,.96,.47],.05,.075,.05,.51),B("chest",[.13,1.05,.44],[.19,.915,.27],.05,.034,.04,.52)]),Z("head",d(0,.03,.02),[.064,.066,.1],.03,.9),B("head",d(0,.016,.08),d(0,0,.27),.05,.034,.03,.95,{sx:.92}),B("head",d(0,0,.27),d(0,.004,.4),.034,.027,.02,.99,{sx:.92}),B("head",d(0,.05,.08),d(0,.016,.26),.03,.018,.03,.96),Z("head",d(0,.021,.385),[.021,.019,.035],.02,1),...ct([Q("head",d(.044,.083,0),d(.036,.052,.17),.021,.018,.018,.92),Z("head",d(.04,-.012,.01),[.027,.043,.055],.025,.9),Z("head",d(.066,.038,.085),[.021,.026,.034],.018,.92,{sub:!0}),Z("head",d(.043,.014,.19),[.01,.013,.032],.012,.96,{sub:!0}),Z("head",d(.024,.02,.388),[.008,.007,.013],.008,1,{sub:!0})]),B("jaw",d(0,-.044,0),d(0,-.04,.18),.032,.023,.02,.95,{part:"jaw",sx:1.15}),B("jaw",d(0,-.04,.18),d(0,-.028,.385),.023,.015,.02,1,{part:"jaw",sx:1.2})],v=E=>{let D=Math.hypot(...E)||1;return E.map(S=>S/D)},M=[],g=[],x=(E,D,S,C,P,F,I,V,R,z,H,X=1,L=5)=>{C=v(C);let A=P[0]*C[0]+P[1]*C[1]+P[2]*C[2];P=v(P.map((q,Y)=>q-C[Y]*A));let U=[C[1]*P[2]-C[2]*P[1],C[2]*P[0]-C[0]*P[2],C[0]*P[1]-C[1]*P[0]];E.push({kind:.5,nu:L,nv:2,far:[L>3?2:1,2],at(q,Y,$){let J=I*Math.sin(Math.PI*(.08+.92*q**.8))**.7*(Y-.5)*2,j=-Math.abs(Y-.5)*I*.5,tt=q*q;$.x=S[0]+C[0]*F*q+P[0]*J+U[0]*j+V[0]*tt,$.y=S[1]+C[1]*F*q+P[1]*J+U[1]*j+V[1]*tt,$.z=S[2]+C[2]*F*q+P[2]*J+U[2]*j+V[2]*tt,$.color=O(R,z,y(.4,.7,q)),$.mark=X,$.body=H,$.skin=Array.isArray(D)?D:[[D,1]]}})};for(let E=0;E<9;E++){let D=E/8,S=k(-.96,-1.76,D),C=k(1.06,1.126,D),P=y(-1.2,-1.5,S);x(g,[["tail2",1-P],["tail3",P]],[.036-.026*D,C,S],[k(.75,.22,D),.04,-1],[1,0,.6],k(.22,.38,Math.sin(D*2)),k(.064,.076,D),[0,-.03,0],t,E%2?s:n,k(.17,0,D))}x(M,"tail3",[0,1.13,-1.76],[0,.06,-1],[1,0,0],.3,.05,[0,-.02,0],t,n,0);let b=[.195,.915,.27],w=[.2,.885,.53];for(let E=0;E<8;E++){let D=E/7;x(g,"chest",[k(b[0],w[0],D)+.012,k(b[1],w[1],D),k(b[2],w[2],D)],[.3,k(.1,-.62,D),-1],[.25,1,0],k(.26,.42,D),.043,[.03,-.03,0],t,E%2?s:n,.5,1)}for(let E=0;E<5;E++){let D=E/4;x(g,"chest",[k(b[0],w[0],D)+.024,k(b[1],w[1],D)+.014,k(b[2],w[2],D)+.01],[.3,k(0,-.5,D),-1],[.2,1,0],.14,.03,[.01,-.01,0],o,t,.52,.2,3)}for(let E=0;E<9;E++){let D=E/8,S=[0,1.425-.03*D,.965-.105*D];x(M,"crest",S,[0,k(1,.12,D),k(-.12,-1,D)],[0,1,.9],.25+.1*Math.sin(.5+D*2),.042,[0,-.01,-.05*(1-D)],h(E%2?16734750:15212602),h(E%2?16765514:16747050),.97,1,6)}g.push({far:[3,4],...Tt([[.188,.93,.255,.033],[.2,.898,.36,.036],[.2,.885,.51,.022],[.196,.845,.575,.022],[.19,.8,.6,.012]],7,6,()=>[["chest",1]],E=>O(t,i,y(.3,.8,E)),()=>.52)});let T=[[.169,.57,.04,.03],[.167,.48,-.04,.042],[.1655,.4,-.112,.036],[.165,.34,-.148,.039],[.165,.26,-.122,.032],[.165,.16,-.068,.029],[.165,.05,-.015,.036]];g.push({kind:0,nu:12,nv:7,far:[6,5],paint:!0,at(E,D,S){let C=Mt(T,E),P=Mt(T,Math.max(0,E-.02)),F=Mt(T,Math.min(1,E+.02)),I=Math.hypot(F[1]-P[1],F[2]-P[2]),V=D*Math.PI*2,R=Math.sin(V)*C[3]/I,z=y(.38,.6,E);S.x=C[0]+Math.cos(V)*C[3],S.y=C[1]-(F[2]-P[2])*R,S.z=C[2]+(F[1]-P[1])*R,S.color=null,S.mark=0,S.body=.36,S.skin=[["BLLo",1-z],["BLFt",z]]}});let N=[];for(let E=0;E<7;E++){let D=E/6,S=k(.13,.395,D),C=k(.036,.018,D);N.push({a:d(C,-.022+.01*D,S),b:d(C*.98,-.05+.012*D-.002*Math.sin(D*3.1),S-.008),r:.0085,bone:"head",color:l,sides:4,rings:2,u:1,near:!0}),E<6&&N.push({a:d(C*.84,-.03+.008*D,S+.02),b:d(C*.86,-.004+.004*D,S+.014),r:.007,bone:"jaw",color:l,sides:4,rings:2,u:1,near:!0})}return{name:"raptor",height:1.75,floor:0,res:.0465,ao:.08,prims:_,sheets:[..._e(g),...M,{...Zt(u,.5,12,8,["tail1","tail2","tail3"]),far:[6,5]}],bits:ct([...N,{a:[.165,.024,.185],b:[.165,.012,.25],r:.014,bone:"BLFt",color:c,sides:5,rings:3,bend:[0,-.01,0]},{a:[.222,.024,.145],b:[.243,.012,.2],r:.013,bone:"BLFt",color:c,sides:5,rings:3,bend:[0,-.01,0]},{a:[.13,.118,.05],b:[.12,.255,.15],r:.028,bone:"BLFt",color:c,sides:6,rings:7,bend:[0,-.135,.055]},...[-.016,.002,.018].map(E=>({a:[.192+E,.815,.595],b:[.192+E*1.7,.74,.64],r:.011,bone:"chest",color:c,sides:4,rings:3,bend:[0,0,-.03]}))]),lod:[{c:d(0,.01,.16),r:.26,res:.0205},{c:[.17,.05,.07],r:.13,res:.027},{c:[-.17,.05,.07],r:.13,res:.027}],parts:{jaw:{res:.021}},bones:zt([["root",null,0,0,0],["hips","root",0,1.05,-.15],["spine1","hips",0,1.04,.03],["spine2","spine1",0,1.04,.2],["chest","spine2",0,1.07,.38],["neck1","chest",0,1.13,.52],["neck2","neck1",0,1.27,.73],["head","neck2",...f.head],["crest","head",0,1.42,.92],["jaw","head",...d(0,-.03,0)],["tail1","hips",0,1.05,-.38],["tail2","tail1",0,1.055,-.85],["tail3","tail2",0,1.08,-1.3],...[1,-1].flatMap(E=>{let D=E>0?"BL":"BR";return[[D+"Up","hips",.12*E,1.02,-.1],[D+"Lo",D+"Up",.17*E,.68,.14],[D+"Ft",D+"Lo",.165*E,.345,-.165]]})]),eye:{pos:[.05,d(0,.038,.085)[1]-f.head[1],d(0,.038,.085)[2]-f.head[2]],r:.027,dir:[1,.05,.5],iris:W(16761374),lid:W(4867158),lidOpen:.72},look:{scale:5,bump:.45,stripes:24,width:.36,spots:0,rough:.7,glow:[1.4,.55,.1],ink:W(795704),sss:[1,.5,.3],sheets:!0,fill:.55},paint(E){let D=/^B[LR]/.test(E.bone),S=y(-.5,.75,E.ny+(D?.3:0)),C=S<.5?O(e,t,S*2):O(t,o,S*2-1);D&&(C=O(i,C,y(.34,.6,E.y)));let P=y(-.4,.2,E.ny)*(D?y(.62,.85,E.y):1);if(/head|jaw/.test(E.bone)){let F=E.z-f.head[2],I=E.y-f.head[1];C=O(C,e,.85*y(.012,-.012,I+.02+F*.1)),C=O(C,n,.9*y(.028,.012,Math.abs(I-.03+F*.06))*y(-.1,-.02,F)*y(.24,.14,F)),C=O(C,n,.75*y(.32,.4,F)*y(-.05,-.02,I)),(E.part==="jaw"&&E.ny>.55||E.part==="main"&&E.ny<-.75&&F>.08)&&(C=r),P*=y(.05,-.06,F)}Ot(E,C),E.mark=P}}})(),dg=[{name:"Striped",tint:7266500,look:{stripes:24,width:.38,spots:0,glow:[1.5,.5,.08],ink:W(201759)},crest:0},{name:"Spotted",tint:16763984,look:{scale:24,stripes:1.25,width:.4,spots:1,glow:[.25,1.3,.5],ink:W(3674636)},crest:0},{name:"Crested",tint:aa,look:{stripes:10,width:.5,spots:0,glow:[1.5,.2,.75],ink:W(1708112)},crest:1}];var zs={longneck:()=>xe(Qr),runner:()=>xe(ta),flyer:()=>xe(ea),pebble:Kr,horn:()=>xe(na),plate:()=>xe(ia),rex:()=>xe(sa),spino:()=>xe(ra),raptor:()=>xe(oa),trees:Yr,leaf:qr,map0:()=>Us(0),map1:()=>Us(1),isleTex:Br,small:Hr,far:Gr,ruins:Vr};for(let o of[0,1])for(let t of["hi","uHi","lo","uLo"])zs[`isle${o}${t}`]=()=>zr(o,t);var Hs=Promise.resolve();onmessage=async({data:{key:o,ver:t,done:e}})=>{if(e)return await Hs,postMessage({over:!0});try{let n=pe(zs[o]());postMessage({key:o,data:n}),t&&(Hs=Hs.then(()=>Sr(t,o,n)).catch(i=>console.warn("[skyward] not saved",o,i)))}catch(n){postMessage({bad:o+": "+(n?.stack||n)})}};postMessage({ready:!0});
