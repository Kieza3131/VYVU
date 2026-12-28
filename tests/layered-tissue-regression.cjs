// Low-muscle/high-fat screenshot regression: contour and volume proxies, not clinical validation.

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
function inspect(){
 let a=S.anatomical,v=S.verts,pre=S.preGravity,h=api.profile.height/174,body=S.dominant,rows={};
 for(let [key,y0,y1,x0,x1] of [['chest',1.21,1.39,.045,.16],['upperChest',1.32,1.40,.04,.16],['underChest',1.16,1.24,.035,.16],['abdomen',.96,1.16,0,.15]]){
  let ids=[];for(let i=0;i<S.n;i++){let q=i*3;if(body[i]>1||a[q+2]<.035||a[q+1]<y0||a[q+1]>y1||Math.abs(a[q])<x0||Math.abs(a[q])>x1)continue;ids.push(q)}
  let avg=(fn)=>ids.reduce((s,q)=>s+fn(q),0)/ids.length,peak=(arr)=>Math.max(...ids.map(q=>arr[q+2]));rows[key]={zDelta:+(avg(q=>v[q+2]-pre[q+2])*h*100).toFixed(2),yDelta:+(avg(q=>v[q+1]-pre[q+1])*h*100).toFixed(2),peakPre:+(peak(pre)*h*100).toFixed(2),peakPost:+(peak(v)*h*100).toFixed(2)};
 }
 return rows;
}


function measurements(){let a=S.anatomical,v=S.verts,l=S.leanSurface,h=api.profile.height/174,keys=Object.keys(S.adiposeBudget.groups),result={};for(let k=0;k<keys.length;k++){let w=0,t=0;for(let i=0;i<S.n;i++){let z=S.adiposeWeights[i*10+k];w+=z;t+=z*S.fatThickness[i]}result[keys[k]]=+(100*t/w).toFixed(2)}
 function limb(b){let A=S.boundJoints[b],B=S.boundJoints[b+1],dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,L=dx*dx+dy*dy+dz*dz;let rad=(p)=>{let q=p*3,x=v[q]-A.x,y=v[q+1]-A.y,z=v[q+2]-A.z,u=(x*dx+y*dy+z*dz)/L;return [u,Math.hypot(x-u*dx,y-u*dy,z-u*dz)]};let r=[];for(let i=0;i<S.n;i++){if(S.dominant[i]!==b)continue;let [u,d]=rad(i);if(u>.25&&u<.6)r.push(d)}return +(r.reduce((a,b)=>a+b,0)/r.length*h*100).toFixed(2)}
 return {thickness:result,arm:limb(3),thigh:limb(6),leanVolume:S.leanVolumeActual,leanTarget:S.leanVolumeTarget,fatVolume:S.fatVolumeActual,fatTarget:S.fatVolumeTarget,shape:inspect()}}
function underside(){
 const a=S.anatomical,v=S.verts,f=S.faces,p=S.preGravity;
 function count(verts,region){
 let total=0,down=0;
 for(let i=0;i<f.length;i+=3){let q=f[i]*3,r=f[i+1]*3,t=f[i+2]*3;
 let x=Math.abs((a[q]+a[r]+a[t])/3),y=(a[q+1]+a[r+1]+a[t+1])/3,z=(a[q+2]+a[r+2]+a[t+2])/3;
 if(z<.045||x>.17||y<region[0]||y>region[1]||S.dominant[f[i]]>1||S.dominant[f[i+1]]>1||S.dominant[f[i+2]]>1)continue;
 let ux=verts[r]-verts[q],uy=verts[r+1]-verts[q+1],uz=verts[r+2]-verts[q+2],vx=verts[t]-verts[q],vy=verts[t+1]-verts[q+1],vz=verts[t+2]-verts[q+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,area=Math.hypot(nx,ny,nz);
 total+=area;// Include inward-facing undersides: a genuine returning fold can face down AND back.
 if(ny<-.35*area)down+=area;
 }
 return +(down/total).toFixed(4)
 }
 return {chest:[count(p,[1.16,1.31]),count(v,[1.16,1.31])],abdomen:[count(p,[.88,1.08]),count(v,[.88,1.08])]}
}
assert(S.n>S.baseN&&S.n<S.baseN*1.30,"Refinement budget exceeded");
const incidence=new Map();
for(let i=0;i<S.faces.length;i+=3)for(let j=0;j<3;j++){
 let a=S.faces[i+j],b=S.faces[i+(j+1)%3];assert(a!==b&&a<S.n&&b<S.n);
 let key=Math.min(a,b)*S.n+Math.max(a,b),e=incidence.get(key)||[0,0];e[0]++;e[1]+=a<b?1:-1;incidence.set(key,e);
}
assert([...incidence.values()].every(x=>x[0]===2&&x[1]===0),"Nonmanifold or inconsistent winding");
assert.equal(S.n-incidence.size+S.faces.length/3,2,"Unexpected surface topology");
for(let i=0;i<S.n;i++){let sum=0;for(let k=0;k<4;k++)sum+=S.skinWeights[i*4+k];assert(Math.abs(sum-1)<1e-5,"Bone weights not normalized")}
function folds(){
 let count=0,total=0,a=S.anatomical,v=S.verts;
 for(let key of incidence.keys()){
  let i=Math.floor(key/S.n)*3,j=(key%S.n)*3;
  if(a[i+1]<a[j+1])[i,j]=[j,i];
  let x=Math.abs((a[i]+a[j])/2),y=(a[i+1]+a[j+1])/2,z=(a[i+2]+a[j+2])/2;
  if(x<.035||x>.16||y<1.15||y>1.32||z<.045||a[i+1]-a[j+1]<.002)continue;
  total++;if(v[j+1]-v[i+1]>.002&&v[i+2]-v[j+2]>.002)count++;
 }
 return {count,total}
}
for(let sex of [0,1])for(let fat of [14,100]){
 api.state.model=api.state.modelTarget=sex;api.profile.height=174;api.profile.age=api.profile.nowAge=30;api.state.activeEx='rest';api.state.activation={};api.spin.intensity=api.exerciseTissue.intensity=0;api.lab.mode='redistribute';api.lab.laxity=.35;
 Object.assign(api.lab.display,{bone:9,muscle:8,fat,bust:0,glute:0,belly:0});let r=fat===100?1:0;Object.assign(api.lab.distribution,{abdomen:r,chest:r,glutes:r,thighs:r,arms:r*.6,muscle:r});
 api.rebakeSkin(S.lastBake+1000);S.morphFrom=null;api.drawSkin(api.solvePose("rest",0));
 let fold=folds(),under=underside(),g=S.gravityBudget,metrics=S.layeredTissue.metrics;
 assert(S.verts.every(Number.isFinite)&&S.data.every(Number.isFinite));
 assert(Math.abs(g.before-g.after)*900<.001,"Skin fold changed volume");
 if(fat===100){assert(metrics.active>200&&fold.count>30&&under.chest[1]>.12&&under.chest[1]>under.chest[0]+.03,"Missing dependent chest return");}
 else assert(Math.abs(inspect().chest.yDelta)<.5,"False heavy chest sag at lower fat");
 console.log(JSON.stringify({sex,fat,fold,under,metrics,vertices:S.n,triangles:S.faces.length/3}));
 for(let ex of ["press","extension","hinge","row","squat"]){api.state.activeEx=ex;api.drawSkin(api.solvePose(ex,1));assert(S.data.every(Number.isFinite),"Nonfinite pose")}
}
console.log("Refined watertight topology, dependent tissue and extreme pose regression passed");
