// Regional chest/abdomen contour + equilibrium contact test (not clinical or general self-collision validation).
process.chdir(require("path").resolve(__dirname,".."));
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

let contactCount=0;
for(let sex of [0,1]){
 api.state.model=api.state.modelTarget=sex;api.profile.height=sex?162:175;api.profile.age=api.profile.nowAge=80;api.state.activeEx='rest';api.state.activation={};api.spin.intensity=api.exerciseTissue.intensity=0;api.lab.mode='redistribute';api.lab.laxity=1;
 Object.assign(api.lab.distribution,{abdomen:1,chest:-.35});
 let peaks=[];
 for(let bust of [-3,0,3,8]){
  Object.assign(api.lab.display,{bone:sex?7:9,muscle:sex?23:30,fat:100,bust,glute:0,belly:12});api.rebakeSkin(S.lastBake+1000);S.morphFrom=null;
  let g=S.gravityBudget,m=inspect(),h=api.profile.height/174;
  assert(S.verts.every(Number.isFinite));assert(Math.abs(g.before-g.after)*h*h*h*900<.001,'Contact changed mass');assert(m.chest.peakPost>=m.chest.peakPre-.15,'Chest lost forward extent');assert(m.abdomen.yDelta<-3,'Lost abdominal settling');peaks.push(m.upperChest.peakPost);contactCount+=g.contacts;
  console.log(JSON.stringify({sex,bust,contacts:g.contacts,maxContactProximity:g.maxPressure,m}));
 }
 assert(peaks.at(-1)>peaks[0]+1,'Breast projection no longer increases profile depth');
}
assert(contactCount>0,'No active regional contacts in stress cases');
console.log('Chest projection, abdomen gravity and regional contact checks passed',contactCount);
