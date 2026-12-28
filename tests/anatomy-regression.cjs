// Run from the repository root: node tests/anatomy-regression.cjs
// Uses the real app's mesh and animation code with mocked DOM/WebGL.
// This is a geometry regression, not clinical or browser-performance validation.
process.chdir(require('path').resolve(__dirname,'..'));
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
vm.createContext(env);vm.runInContext(fs.readFileSync("human-mesh.js","utf8"),env);for(let sex of ["female","male"])vm.runInContext(fs.readFileSync("body-morphs-"+sex+".js","utf8"),env);let s=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0];s=s.replace(/\}\)\(\);\s*$/, 'globalThis.inspect={state,snapshot,beforeDay,solvePose,setAngle,setSpeed,progress,drawSkin,skin,rebakeSkin,makeSkinPose,rotationBetween,profile,profileTick,deriveDevelopment,adherence,regions,ex,lab,rayHit,makeTouchPatch,beginTouch,moveTouch,endTouch,stepTouches,applyTouches,setTool,updateLab,getProjected:()=>projected,getPatches:()=>touchPatches,getTouchMode:()=>touchMode,spin,stepSpin,applySpin,meshVolumeAt,macroMix,selectLabView,tickView,selectEx,motionParams,exerciseTissue,stepExerciseTissue,applyExerciseTissue,muscleContraction,atlasKeys,atlasFiber,repProgress};})();');
vm.runInContext(s,env);
const api=env.inspect;assert(api);
const results=[],motions=[],keys=Object.keys(api.ex),edgeSet=new Set(),faces=api.skin.faces;
for(let i=0;i<faces.length;i+=3)for(let k=0;k<3;k++){let a=faces[i+k],b=faces[i+(k+1)%3];if(a>b)[a,b]=[b,a];edgeSet.add(a*api.skin.n+b)}
const edges=[...edgeSet].map(v=>[Math.floor(v/api.skin.n),v%api.skin.n]);
const cases=[["slender",174,7,8,18],["average",174,9,18,30],["high_muscle",187,12.8,12.8,80],["high_fat",174,9,55,25],["large_both",174,12,60,65],["short_high_fat",151,18,100,8,3.6,2.1,12],["tall_boundary",220,2,3,8],["short_boundary",120,18,100,80]];
function save(name,raw){}
function pos(){const a=api.skin.data,out=new Float32Array(api.skin.n*3);for(let i=0;i<api.skin.n;i++)for(let j=0;j<3;j++)out[i*3+j]=a[i*10+j];return out}
function length(p,a,b){let i=a*3,j=b*3;return Math.hypot(p[i]-p[j],p[i+1]-p[j+1],p[i+2]-p[j+2])}
function edgeMetrics(rest,posed){let high=0,low=0,shoulderHigh=0,shoulderLow=0,max=0;for(let [a,b] of edges){let l=length(rest,a,b);if(l<.0014)continue;let r=length(posed,a,b)/l;if(r>2)high++;if(r<.35)low++;max=Math.max(max,r);if(api.skin.shoulderCorrect[a]>.15||api.skin.shoulderCorrect[b]>.15){if(r>2)shoulderHigh++;if(r<.35)shoulderLow++}}return {stretched:high,collapsed:low,max,shoulderHigh,shoulderLow}}
let start=Date.now();
for(let sex of [0,1])for(let [name,h,b,f,m,bust=0,glute=0,belly=0] of cases){
 api.state.model=sex;api.state.modelTarget=sex;api.profile.height=h;Object.assign(api.lab.display,{bone:b,fat:f,muscle:m,bust,glute,belly});api.lab.mode="redistribute";api.state.activeEx="rest";api.state.activation={};api.spin.intensity=0;api.exerciseTissue.intensity=0;api.rebakeSkin(api.skin.lastBake+1000);api.skin.morphFrom=null;api.drawSkin(api.solvePose("rest",0));let rest=pos(),tag="s"+sex+"_"+name,restVol=api.meshVolumeAt(rest,null,faces);save(tag+"_rest",rest);if(!results.length){save("anatomical",api.skin.anatomical);save("faces",faces)}
 let row={tag,h,b,f,m,target:api.skin.volumeTarget,actual:api.skin.volumeActual,restVol,limited:api.skin.volumeFitLimited};results.push(row);
 if(name.endsWith("boundary"))continue;
 for(let ex of keys.filter(k=>k!=="rest")){api.state.activeEx=ex;for(let u of (ex==="press"||ex==="extension"?[0,.25,.5,.75,1]:[0,.5,1])){api.state.activation={};for(let [k,v] of Object.entries(api.ex[ex].hits))api.state.activation[k]=v*(.2+.8*u);api.drawSkin(api.solvePose(ex,u));let p=pos(),vol=api.meshVolumeAt(p,null,faces),edge=edgeMetrics(rest,p);motions.push({tag,ex,u,volDrift:(vol/restVol-1)*100,...edge});if((ex==="press"||ex==="extension")&&(u===0||u===1))save(tag+"_"+ex+"_"+u,p);}}
 console.log("POSES",tag,motions.length,"elapsed",Math.round((Date.now()-start)/1000),"max",Math.max(...motions.filter(x=>x.tag===tag).map(x=>x.stretched)));
}
console.log("DONE",results.length,motions.length,"frames");
assert.equal(results.length,16);assert.equal(motions.length,408);
const totals={stretched:motions.reduce((n,x)=>n+x.stretched,0),collapsed:motions.reduce((n,x)=>n+x.collapsed,0),minVolumeDrift:Math.min(...motions.map(x=>x.volDrift)),maxVolumeDrift:Math.max(...motions.map(x=>x.volDrift))};
console.log("Geometry totals",totals);assert(totals.stretched<3240,"v0.11 stretching baseline regressed");
for(let row of results.filter(x=>!x.tag.endsWith("boundary")))assert(Math.abs(row.actual-row.target)/row.target<.04,`Volume fit ${row.tag}`);
const worst=Object.fromEntries(keys.filter(k=>k!=="rest").map(k=>[k,Math.max(...motions.filter(x=>x.ex===k).map(x=>x.stretched))]));console.log("Worst pose by exercise",worst);
assert(worst.press<=107&&worst.extension<=115,"v0.11 overhead pose regression");

const muscleCases=[];let S=api.skin;function pts(){return Array.from({length:S.n},(_,i)=>[S.data[i*10],S.data[i*10+1],S.data[i*10+2]])}function rad(p,A,B){let d=[B.x-A.x,B.y-A.y,B.z-A.z],v=[p[0]-A.x,p[1]-A.y,p[2]-A.z],u=v.reduce((t,x,i)=>t+x*d[i],0)/d.reduce((t,x)=>t+x*x,0);return [u,Math.hypot(...v.map((x,i)=>x-u*d[i]))]}
for(let sex of [0,1])for(let m of [8,20,30,45,60,80]){api.state.model=sex;api.state.modelTarget=sex;api.profile.height=174;api.state.activeEx="rest";api.state.activation={};api.spin.intensity=0;api.exerciseTissue.intensity=0;Object.assign(api.lab.display,{bone:9,fat:12,muscle:m,bust:0,glute:0,belly:0});api.rebakeSkin(S.lastBake+1000);S.morphFrom=null;api.drawSkin(api.solvePose("rest",0));let row={sex,m,actual:S.leanVolumeActual,target:S.leanVolumeTarget,budget:S.muscleAtlasBudget,rad:{}};let v=S.leanSurface||S.verts;for(let [name,b] of [["upperArm",3],["forearm",4],["thigh",6],["calf",7]]){let values=[];for(let i=0;i<S.n;i++){if(S.dominant[i]!==b)continue;let [u,r]=rad([v[i*3],v[i*3+1],v[i*3+2]],S.boundJoints[b],S.boundJoints[b+1]);if(u>.23&&u<.57)values.push(r)}row.rad[name]=values.reduce((a,b)=>a+b,0)/values.length;}
let chest=[], waist=[];for(let i=0;i<S.n;i++){let a=i*3, y=S.anatomical[a+1],b=S.dominant[i];if(b>1)continue;if(y>1.26&&y<1.33)chest.push(Math.abs(v[a]));if(y>1.07&&y<1.14)waist.push(Math.abs(v[a]));}row.rad.chestWidth=2*Math.max(...chest);row.rad.waistWidth=2*Math.max(...waist);muscleCases.push(row);if(m===30||m===80){api.state.activeEx="curl";api.state.load=110;api.state.activation={};let pose=api.solvePose("curl",1);api.drawSkin(pose);let a=pts();api.state.activation={biceps:1};api.drawSkin(pose);let b=pts(),dist=0,weight=0,off=0;for(let i=0;i<S.n;i++){let w=S.atlasWeights[i*14+2],d=Math.hypot(...b[i].map((x,j)=>x-a[i][j]));dist+=d*w;weight+=w;if(w<.001)off=Math.max(off,d)}console.log("BICEPS",sex,m,"weighted active change mm",dist/weight*1000,"max off atlas mm",off*1000);assert(dist/weight>.0003);}
console.log("PROFILE",sex,m,row.rad, "budget",row.budget?.renderedGain,row.budget?.requestedGain);}
for(let sex of [0,1]){let c=muscleCases.filter(x=>x.sex===sex);for(let k of Object.keys(c[0].rad)){let vals=c.map(x=>x.rad[k]);console.log("GROWTH",sex,k,vals.map(x=>(x*100).toFixed(2)),(vals.at(-1)/vals[0]-1)*100);assert(vals.every((x,i)=>i===0||x>vals[i-1]),`Non-monotonic growth: ${sex}/${k}`);}for(let r of c){assert(Math.abs(r.actual-r.target)<.004);assert(Object.values(r.budget.groups).every(g=>g.support>.001));}}console.log("Muscle-atlas growth and localized contraction tests passed.");
