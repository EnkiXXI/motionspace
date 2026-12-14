/* MotionCheck: original, dependency-free motion checks. */
const V = {
 sub:(a,b)=>a.map((n,i)=>n-b[i]), add:(a,b)=>a.map((n,i)=>n+b[i]),
 dot:(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0), len:(a)=>Math.hypot(...a),
 cross:([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
};
const angle=(a,b)=>{
 if(V.len(a)<1e-8||V.len(b)<1e-8) return 0;
 return Math.atan2(V.len(V.cross(a,b)),V.dot(a,b))*180/Math.PI;
};
const canonical=['hips','neck','head','leftKnee','leftFoot','rightKnee','rightFoot'];
const aka={hips:['hips','pelvis','root'],neck:['neck','neck1'],head:['head','head1'],leftKnee:['leftleg','leftlowerleg','leftknee','lshin'],rightKnee:['rightleg','rightlowerleg','rightknee','rshin'],leftFoot:['leftfoot','lfoot','leftankle'],rightFoot:['rightfoot','rfoot','rightankle']};
const key=n=>n.toLowerCase().split(':').at(-1).replace(/^mixamorig\d*/,'').replace(/[^a-z0-9]/g,'');
function mapNames(names,override={}){
 const out={};
 for(const j of canonical) out[j]=override[j]??names.find(n=>aka[j].includes(key(n)));
 return out;
}
function validate(data){
 if(data?.schema!==1||!Number.isFinite(data.fps)||data.fps<1||data.fps>500||!Array.isArray(data.frames)||data.frames.length<3||data.frames.length>60000)throw Error('Expected schema 1, fps 1–500, and 3–60,000 frames.');
 const {frames}=data;
 const found=canonical.filter(k=>frames[0]?.joints?.[k]!=null);
 if(!found.includes('hips'))throw Error('Missing hips mapping.');
 const vec=x=>Array.isArray(x)&&x.length===3&&x.every(v=>Number.isFinite(v)&&Math.abs(v)<1e6);
 for(const [i,f] of frames.entries()){
   if(!f?.joints||!found.every(k=>vec(f.joints[k])))throw Error('Invalid joint coordinates in frame '+i);
   if(f.headForward!=null&&(!vec(f.headForward)||V.len(f.headForward)<.001))throw Error('Invalid headForward in frame '+i);
   if(f.contacts!=null&&(!Array.isArray(f.contacts)||!f.contacts.every(k=>k==='leftFoot'||k==='rightFoot')))throw Error('Invalid contacts in frame '+i);
 }
 return data;
}
function analyze(input,options={}){
 const {frames:f,fps}=validate(input);
 const opt={footSpeed:.12,footTravel:.025,minSlide:.12,groundBand:.045,maxVertical:.22,kneeRate:430,headRate:70,minHeadReversals:2,...options};
 const out=[];
 const height=Math.min(...f.flatMap(x=>['leftFoot','rightFoot'].map(k=>x.joints[k]?.[1]??Infinity)));
 const push=(kind,joint,a,b,value,unit)=>out.push({kind,joint,frame:a,endFrame:b,time:a/fps,end:b/fps,value,unit});
 for(const s of ['left','right']){
   const k=s+'Foot', n=s+'Knee';let start=-1,path=0,active=[];
   for(let i=1;i<=f.length;i++){
      const p=f[i-1]?.joints[k],q=f[i]?.joints[k];
      let dist=0,hit=false;
      if(p&&q){
        const planted=it=>it.contacts?it.contacts.includes(k):it.joints[k][1]-height<=opt.groundBand;
        dist=Math.hypot(q[0]-p[0],q[2]-p[2]);
        hit=planted(f[i-1])&&planted(f[i])&&Math.abs(p[1]-q[1])*fps<=opt.maxVertical;
      }
      if(hit){if(start<0)start=i-1;path+=dist;active.push(dist*fps);}
      else if(start>=0){
        if(active.length/fps>=opt.minSlide&&path>=opt.footTravel&&path*fps/active.length>=opt.footSpeed)
          push('foot_slide',k,start,i-1,path,'m');
        start=-1;path=0;active=[];
      }
   }
   const flex=x=>x.joints[n]&&x.joints[k]?angle(V.sub(x.joints.hips,x.joints[n]),V.sub(x.joints[k],x.joints[n])):null;
   let jump=null;
   for(let i=1;i<=f.length;i++){
     const a=i<f.length?flex(f[i-1]):null,b=i<f.length?flex(f[i]):null;
     const speed=a!==null&&b!==null?Math.abs(a-b)*fps:0;
     if(speed>opt.kneeRate){
       if(!jump)jump={a:i-1,b:i,peak:speed};
       else {jump.b=i;jump.peak=Math.max(jump.peak,speed);}
     }else if(jump){
       push('joint_jump',n,jump.a,jump.b,jump.peak,'deg/s');jump=null;
     }
   }
 }
 let cluster=null;
 for(let i=2;i<f.length;i++){
   const [a,b,c]=f.slice(i-2,i+1).map(x=>x.headForward??(x.joints.head&&x.joints.neck?V.sub(x.joints.head,x.joints.neck):null));
   if(!a||!b||!c) continue;
   const m=angle(a,b)*fps,n=angle(b,c)*fps;
   if(m>opt.headRate&&n>opt.headRate&&V.dot(V.sub(b,a),V.sub(c,b))<0){
      if(!cluster||i-cluster.end>Math.ceil(fps*.15)){
        if(cluster&&cluster.count>=opt.minHeadReversals)push('head_jitter','head',cluster.start,cluster.end,cluster.peak,'deg/s');
        cluster={start:i-2,end:i,count:1,peak:Math.max(m,n)};
      }else{cluster.end=i;cluster.count++;cluster.peak=Math.max(cluster.peak,m,n);}
   }
 }
 if(cluster&&cluster.count>=opt.minHeadReversals) push('head_jitter','head',cluster.start,cluster.end,cluster.peak,'deg/s');
 const availability={feet:['leftFoot','rightFoot'].filter(k=>f[0].joints[k]),knees:['leftKnee','rightKnee'].filter(k=>f[0].joints[k]&&f[0].joints[k.replace('Knee','Foot')]),head:f.every(x=>x.headForward||(x.joints.head&&x.joints.neck))};
 return {fps,frames:f.length,availability,contactMode:f.every(x=>x.contacts!=null)?'annotated':'estimated (flat ground)',findings:out.sort((a,b)=>a.time-b.time||a.kind.localeCompare(b.kind))};
}
function demo(faulty=false,fps=30){
 return {schema:1,fps,frames:Array.from({length:fps*6},(_,i)=>{
   const t=i/fps,x=.6*t,joints={hips:[x,1,0],neck:[x,1.49,0],head:[x,1.64,0]},contacts=[];
   for(const [side,offset,z] of [['left',0,-.13],['right',.5,.13]]){
     const phase=(t+offset)%1,base=(Math.floor(t+offset)-offset)*.6;
     const s=Math.max(0,(phase-.59)/.41),ss=s*s*(3-2*s);
     if(phase<=.59)contacts.push(side+'Foot');
     const slip=faulty&&side==='left'&&t>=1&&t<1.92?Math.max(0,Math.min((t-1)*.36,(1.92-t)*.675)):0;
     joints[side+'Foot']=[base+.25+.6*ss+slip,.15*Math.sin(Math.PI*s),z];
     joints[side+'Knee']=[x+.18+.065*Math.sin(2*Math.PI*phase),.51+.08*Math.sin(Math.PI*s),z];
   }
   if(faulty&&Math.abs(t-2.5)<.499/fps)joints.rightKnee[0]+=.42;
   const wobble=faulty&&t>=3.45&&t<=3.72?(i%2?-.15:.15):.035*Math.sin(t*2);
   return {joints,contacts,headForward:[Math.cos(wobble),Math.sin(wobble),0]};
 })};
}
export {validate,analyze,demo,mapNames,canonical};
