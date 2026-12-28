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
for(let sex of [0,1])for(let [m,f,age,lax,bust,belly] of [[8,43.8,30,.35,0,0],[8,43.8,65,1,0,0],[8,43.8,30,.35,0,8],[8,14,30,.35,0,0],[8,100,30,.35,0,0]]){
 api.state.model=api.state.modelTarget=sex;api.profile.height=174;api.profile.age=api.profile.nowAge=age;api.state.activeEx='rest';api.state.activation={};api.spin.intensity=api.exerciseTissue.intensity=0;api.lab.mode='redistribute';api.lab.laxity=lax;Object.assign(api.lab.display,{bone:9,muscle:m,fat:f,bust,glute:0,belly});api.rebakeSkin(S.lastBake+1000);S.morphFrom=null;api.drawSkin(api.solvePose('rest',0));const result=measurements(),under=underside(),g=S.gravityBudget;
 assert(S.verts.every(Number.isFinite),"Nonfinite geometry");
 assert(Math.abs(result.fatVolume-result.fatTarget)*900<.03,"Fat volume mismatch");
 assert(Math.abs(g.after-g.before)*900<.001,"Gravity changed volume");
 if(f===14){assert(Math.abs(result.shape.chest.yDelta)<.5&&Math.abs(result.shape.abdomen.yDelta)<.5,"Lean surface should not develop heavy sag");}
 else {
  assert(result.shape.chest.yDelta<-3.5&&result.shape.abdomen.yDelta<-2,"Dependent contours failed to descend");
  assert(under.chest[1]>.04&&under.chest[1]>under.chest[0]+.02,"No new chest underside");
  assert(under.abdomen[1]>.25,"No abdominal underside");
  if(belly===8)assert(under.abdomen[1]>.5&&result.shape.abdomen.yDelta<-6,"Projected abdomen failed to hang");
  assert(result.shape.chest.peakPost>result.shape.chest.peakPre,"Chest recessed");
 }
 console.log(JSON.stringify({sex,m,f,age,belly,shape:result.shape,underside:under}));
}
console.log("Low-muscle contour, underside and volume regression passed");
