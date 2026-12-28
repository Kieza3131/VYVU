// VYVU v0.15 gravity regression; geometry test, not clinical validation.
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
vm.runInContext(s,env);
const api=env.inspect;assert(api);


const S=api.skin, regions=['abdomen','chest','glutes','back','upperArms'], ri=[0,2,4,3,7];
function stats(){
 let h=api.profile.height/174, n=S.n, a=S.anatomical, v=S.verts, l=S.leanSurface, t=S.fatThickness,w=S.adiposeWeights;
 const res={};
 for(let k=0;k<ri.length;k++){
  let total=0,down=0,net=0,thick=0,max=0,maxDown=0,large=0;let idx=ri[k];
  for(let i=0;i<n;i++){let r=i*3, weight=w[i*10+idx]; if(weight<.1)continue;
    let d=(l[r+1]-v[r+1])*h*100;
    total+=weight;net+=weight*d;down+=weight*Math.max(0,d);thick+=weight*t[i]*100;max=Math.max(max,t[i]*100);maxDown=Math.max(maxDown,d);if(d>=2)large+=weight;
  }
  res[regions[k]]=[net/total,down/total,thick/total,maxDown,100*large/total].map(v=>+v.toFixed(2));
 }
 return res;
}

const rows=[];
for(let sex of [0,1])for(let [age,f,laxity] of [[35,3,.35],[35,3,1],[35,30,.35],[35,60,.35],[35,100,.35],[80,100,.35],[80,100,0],[80,100,1]]){
 api.state.model=api.state.modelTarget=sex;api.profile.height=sex?162:175;api.profile.age=api.profile.nowAge=age;api.state.activeEx='rest';api.state.activation={};api.spin.intensity=api.exerciseTissue.intensity=0;api.lab.mode='redistribute';api.lab.laxity=laxity;
 Object.assign(api.lab.display,{bone:sex?7:9,muscle:sex?23:30,fat:f,bust:0,glute:0,belly:0});api.rebakeSkin(S.lastBake+1000);S.morphFrom=null;api.drawSkin(api.solvePose('rest',0));
 const g=S.gravityBudget,h=api.profile.height/174,err=Math.abs(g.after-g.before)*h*h*h*900,m=stats();
 const fold={abdomen:0,chest:0,glutes:0,back:0}; for(let i=0;i<S.faces.length;i+=3){let ids=[S.faces[i],S.faces[i+1],S.faces[i+2]];for(let k=0;k<3;k++){let a=ids[k],b=ids[(k+1)%3];let ay=S.anatomical[a*3+1]-S.anatomical[b*3+1],vy=S.verts[a*3+1]-S.verts[b*3+1];if(ay*vy>=0||Math.abs(ay)<.003||Math.abs(vy)<.002)continue;for(let [name,k] of [['abdomen',0],['chest',2],['glutes',4],['back',3]])if(S.adiposeWeights[a*10+k]>.25&&S.adiposeWeights[b*10+k]>.25)fold[name]++;}}
 assert(err<.001,'Gravity changed mass '+err);assert(S.verts.every(Number.isFinite));assert(S.armGravity.every(x=>Number.isFinite(x)&&x>=0));
 rows.push({sex,age,f,laxity,m,fold,maxDrop:g.maxDrop,massErrorKg:err,scale:g.scale});console.log(JSON.stringify(rows.at(-1)));
 if(age===80&&f===100&&laxity===1){
   let pose=api.solvePose('frontRaise',1);api.drawSkin(pose);let withGravity=S.data.slice(),saved=S.armGravity.slice();S.armGravity.fill(0);api.drawSkin(pose);let sum=0,total=0,peak=0;for(let i=0;i<S.n;i++){if(saved[i]>.002){let dy=(S.data[i*10+1]-withGravity[i*10+1])*h*100;sum+=dy*saved[i];total+=saved[i];peak=Math.max(peak,dy)}}S.armGravity.set(saved);console.log('Held arm world-gravity correction',sex,sum/total,peak);assert(sum/total>.1,'No persistent downwards correction on raised arms');
 }
}
for(let sex of [0,1]){const r=rows.filter(x=>x.sex===sex),lookup=(age,f,l)=>r.find(x=>x.age===age&&x.f===f&&x.laxity===l);let lean=lookup(35,3,.35),large=lookup(80,100,.35),tight=lookup(80,100,0),slack=lookup(80,100,1);assert(lookup(35,3,1).m.abdomen[0]>lean.m.abdomen[0]+.3);assert(large.m.abdomen[0]>5);assert(large.m.chest[0]>3);assert(large.m.glutes[0]>1);assert(large.fold.abdomen>lean.fold.abdomen);assert(slack.m.abdomen[0]+slack.m.chest[0]>tight.m.abdomen[0]+tight.m.chest[0]);assert(lookup(35,100,.35).maxDrop>lookup(35,30,.35).maxDrop);assert(large.m.abdomen[0]+large.m.chest[0]>lookup(35,100,.35).m.abdomen[0]+lookup(35,100,.35).m.chest[0])}
console.log('Gravity, skin laxity, held-arm and mass accounting regression passed');
