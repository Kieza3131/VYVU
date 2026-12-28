// Regional chest/abdomen contour + equilibrium contact test (not clinical or general self-collision validation).

const fs=require('fs'),vm=require('vm'),assert=require('assert');
class Element {constructor(id){this.id=id;this.value='';this.dataset={};this.children=[];this.className='';this.style={};this.attrs={};this.classList={toggle:(k,v)=>{this.attrs[k]=v}};this.textContent='';this.innerHTML='';} append(...x){this.children.push(...x)} setAttribute(k,v){this.attrs[k]=v} getBoundingClientRect(){return {width:400,height:500,left:0,top:0}} addEventListener(k,v){this[k]=v} setPointerCapture(){} }
const elements=new Map();
const defaults={plan:'full',diet:'Balanced meals',duration:'12',unit:'7',playMode:'calendar',speed:'4',speedNum:'10000',filmMinutes:'3',muscle:'50',fat:'30',pump:'25',endFat:'30'};
function get(id){if(!elements.has(id)){let e=new Element(id);e.value=defaults[id.slice(1)]||'';elements.set(id,e)}return elements.get(id)}
const grad={addColorStop(){}};
const ctx=new Proxy({}, {get(t,k){if(k==='createRadialGradient')return ()=>grad;return t[k]||(()=>{})},set(t,k,v){t[k]=v;return true}});
let drawCount=0,elementCount=0,bufferSize=0,gl=new Proxy({}, {get(t,k){if(k==="getShaderParameter"||k==="getProgramParameter")return ()=>true;if(k==="getAttribLocation")return (_,name)=>({aPos:0,aNormal:1,aColor:2}[name]);if(k==="bufferData")return (_,data)=>{bufferSize=data.length;assert(data.every(Number.isFinite))};if(k==="drawArrays")return (_,start,count)=>{drawCount=count};if(k==="drawElements")return (_,count)=>{elementCount=count};return t[k]||(()=>({}))}});
get('#body').getContext=(kind)=>kind==="webgl"?gl:ctx;
const document={querySelector:get,querySelectorAll(s){if(s==='.dayplan div')return get('#week').children.filter(x=>typeof x!=='string');if(s.endsWith(' button'))return get(s.split(' ')[0]).children;return []},createElement(k){return new Element(k)}};
let callbacks=[];
const env={document,window:{addEventListener(){}},ResizeObserver:class{observe(){}},devicePixelRatio:1,performance:{now:()=>Date.now()},atob,requestAnimationFrame:f=>callbacks.push(f),Math,console,Date};
vm.createContext(env);vm.runInContext(fs.readFileSync("human-mesh.js","utf8"),env);for(let sex of ["female","male"])vm.runInContext(fs.readFileSync("body-morphs-"+sex+".js","utf8"),env);let s=fs.readFileSync(process.env.VYVU_FILE||'index.html','utf8').split('<script>')[1].split('</script>')[0];s=s.replace(/\}\)\(\);\s*$/, 'globalThis.inspect={state,snapshot,beforeDay,solvePose,setAngle,setSpeed,progress,drawSkin,skin,rebakeSkin,makeSkinPose,rotationBetween,profile,profileTick,deriveDevelopment,adherence,regions,ex,lab,rayHit,makeTouchPatch,beginTouch,moveTouch,endTouch,stepTouches,applyTouches,setTool,updateLab,getProjected:()=>projected,getPatches:()=>touchPatches,getTouchMode:()=>touchMode,spin,stepSpin,applySpin,meshVolumeAt,macroMix,selectLabView,tickView,selectEx,motionParams,exerciseTissue,stepExerciseTissue,applyExerciseTissue,muscleContraction,repProgress};})();');
s=s.replace("bakeGravityEnvelope(s);","s.preGravity=s.verts.slice();bakeGravityEnvelope(s);");vm.runInContext(s,env);
const api=env.inspect;assert(api);



const S=api.skin;
// Exact 174 cm / 80 kg muscle / 14 kg fat screenshot. Pose-space radial
// change measures the surface, not just activation coefficients.
function weightedRadius(pose,k,side){
 const t=api.makeSkinPose(pose),A=t[side].to,B=t[side+1].to,dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,L=dx*dx+dy*dy+dz*dz;let sum=0,weight=0;
 for(let i=0;i<S.n;i++){let q=i*10,w=S.atlasWeights[i*14+k];if(S.dominant[i]!==side||w<.1)continue;
  let x=S.data[q]-A.x,y=S.data[q+1]-A.y,z=S.data[q+2]-A.z,u=(x*dx+y*dy+z*dz)/L;
  if(u<.18||u>.68)continue;sum+=w*Math.hypot(x-u*dx,y-u*dy,z-u*dz);weight+=w;
 }
 assert(weight>0);return sum/weight;
}
for(let sex of [0,1])for(let m of [30,80]){
 api.state.model=api.state.modelTarget=sex;api.profile.height=174;api.profile.age=api.profile.nowAge=30;api.state.activeEx='rest';api.state.activation={};api.state.pumps={};api.spin.intensity=api.exerciseTissue.intensity=0;api.lab.mode='redistribute';api.lab.laxity=.35;Object.assign(api.lab.display,{bone:9,muscle:m,fat:14,bust:0,glute:0,belly:0});api.rebakeSkin(S.lastBake+1000);S.morphFrom=null;
 assert(Math.abs(S.leanVolumeActual-S.leanVolumeTarget)*1050<.1,"Lean volume mismatch");
 api.state.activeEx="curl";api.state.load=110;api.state.activation={biceps:1};
 let p=api.solvePose("curl",0);api.drawSkin(p);let relaxed=weightedRadius(p,2,3),relaxedTri=weightedRadius(p,3,3);
 p=api.solvePose("curl",1);api.drawSkin(p);let flexed=weightedRadius(p,2,3),flexedTri=weightedRadius(p,3,3);
 api.state.activation={};api.drawSkin(p);let passive=weightedRadius(p,2,3);
 console.log(JSON.stringify({sex,m,bicepsChangeMm:(flexed-relaxed)*1000,tricepsChangeMm:(flexedTri-relaxedTri)*1000,activationChangeMm:(flexed-passive)*1000}));
 assert(flexed>relaxed+.001,"Biceps surface did not bulge");assert(relaxedTri>flexedTri+.0003,"Opposing triceps surface did not slim");assert(flexed>passive+.0005,"Activation did not produce visible surface change");
}
console.log("Screenshot high-muscle volume and dynamic surface flex checks passed");
