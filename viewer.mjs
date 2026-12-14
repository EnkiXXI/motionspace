import {analyze,demo,validate} from './engine.mjs';
import {parseBVH} from './bvh.mjs';
const $=id=>document.getElementById(id), caps={foot_slide:'Pie que resbala',joint_jump:'Salto de rodilla',head_jitter:'Vibración de cabeza'};
const names={leftFoot:'pie izquierdo',rightFoot:'pie derecho',leftKnee:'rodilla izquierda',rightKnee:'rodilla derecha',head:'cabeza'};
let clips=[], play=false,last=0,t=0,period=6,results=[];
function draw(canvas,clip,report,time){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 c.clearRect(0,0,W,H); if(!clip)return;
 const i=Math.min(clip.frames.length-1,Math.floor(time*clip.fps)),f=clip.frames[i],J=f.joints;
 const hits=new Set(report.findings.filter(x=>i>=x.frame&&i<=x.endFrame).map(x=>x.joint));
 const modelHeight=J.head?Math.hypot(...J.head.map((x,k)=>x-J.hips[k]))/.40:1.65;
 const sc=Math.max(.01,Math.min(340,190/Math.max(.1,modelHeight)));
 const from=clip.frames[0].joints.hips,to=clip.frames.at(-1).joints.hips;
 const dx=to[0]-from[0],dz=to[2]-from[2],l=Math.hypot(dx,dz);
 const ux=l>.125?dx/l:1,uz=l>.125?dz/l:0;
 const ground=Math.min(J.leftFoot?.[1]??Infinity,J.rightFoot?.[1]??Infinity,J.hips[1]-modelHeight*.59);
 const project=p=>[W*.50+((p[0]-J.hips[0])*ux+(p[2]-J.hips[2])*uz)*sc,H-44-(p[1]-ground)*sc];
 c.strokeStyle='#373044';c.lineWidth=1;
 const shift=((J.hips[0]*ux+J.hips[2]*uz)*sc)%45;
 for(let x=-(shift+45);x<W;x+=45){c.beginPath();c.moveTo(x,12);c.lineTo(x,H-22);c.stroke();}
 c.beginPath();c.moveTo(0,H-44);c.lineTo(W,H-44);c.stroke();
 const links=[['hips','neck'],['neck','head'],['hips','leftKnee'],['hips','rightKnee'],['leftKnee','leftFoot'],['rightKnee','rightFoot']];
 for(const [a,b] of links){
   if(!J[a]||!J[b])continue;
   c.strokeStyle=hits.has(b)?'#ff947e':b.startsWith('right')?'#a49ae4':'#e8d9fe';c.lineWidth=hits.has(b)?5:3;
   c.beginPath();c.moveTo(...project(J[a]));c.lineTo(...project(J[b]));c.stroke();
 }
 for(const [k,p] of Object.entries(J)){
   const [x,y]=project(p);c.fillStyle=hits.has(k)?'#ff947e':f.contacts?.includes(k)?'#82e7c1':'#e8d9fe';
   c.beginPath();c.arc(x,y,k==='head'?9:4,0,Math.PI*2);c.fill();
   if(k==='head'&&f.headForward){
      const v=f.headForward,q=p.map((n,j)=>n+.27*v[j]),[a,b]=project(q);
      c.strokeStyle=hits.has(k)?'#ff947e':'#a7e9d3';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
   }
 }
 c.fillStyle='#bfb1d0';c.font='14px system-ui';c.fillText('f '+i,14,H-15);
}
function render(){for(let i=0;i<2;i++)draw($(i?'right':'left'),clips[i],results[i],t);$('seek').value=t;$('time').textContent=t.toFixed(2)+' s';}
function setPlay(b){play=b;$('play').textContent=b?'Pausar':'Reproducir';$('play').setAttribute('aria-label',b?'Pausar animación':'Reproducir animación');}
function tick(ms){if(play&&last){t+=Math.min(.1,(ms-last)/1000);if(t>=period){t=period;setPlay(false);}render();}last=ms;requestAnimationFrame(tick);}
function setup(c,custom){
 clips=c;results=c.map(x=>analyze(x));period=Math.max(...c.map(x=>(x.frames.length-1)/x.fps));t=0;
 $('seek').max=period;$('leftTitle').textContent=custom?'A · Demo de referencia':'A · Caminata de referencia';$('rightTitle').textContent=custom?'B · Animación importada':'B · Fallos introducidos';
 $('status').className='';
 const b=results[1],missing=[];
 if(b.availability.feet.length<2)missing.push('pies');if(b.availability.knees.length<2)missing.push('rodillas');if(!b.availability.head)missing.push('cabeza');
 $('status').textContent=(custom?'Archivo leído en este navegador. ':'Demo activa. ')+(b.contactMode.startsWith('annotated')?'Apoyos anotados.':'Apoyos estimados en suelo plano.')+(missing.length?' Cobertura parcial: faltan datos de '+missing.join(', ')+'.':'');
 const events=$('events');events.replaceChildren();
 results.forEach((r,k)=>r.findings.forEach(e=>{
    const b=document.createElement('button');b.type='button';b.textContent=(k?'B':'A')+' · '+e.time.toFixed(2)+' s · '+caps[e.kind]+' ('+names[e.joint]+'): '+(e.unit==='m'?(100*e.value).toFixed(1)+' cm':Math.round(e.value)+' °/s');
    b.addEventListener('click',()=>{setPlay(false);t=e.time;render();});const li=document.createElement('li');li.append(b);events.append(li);
 }));
 if(!events.childElementCount){const li=document.createElement('li');li.textContent='No se detectaron alertas con los datos y umbrales actuales.';events.append(li);}
 render();
}
const reset=()=>{setPlay(false);setup([demo(false),demo(true)],false);};
$('play').addEventListener('click',()=>{if(t>=period)t=0;setPlay(!play);});
$('seek').addEventListener('input',()=>{setPlay(false);t=Number($('seek').value);render();});
$('home').addEventListener('click',()=>{$('file').value='';reset();});
async function importFile(){const file=$('file').files[0];if(!file)return;setPlay(false);
 try{if(file.size>18e6)throw Error('Máximo 18 MB.');const s=await file.text();setup([demo(false),file.name.toLowerCase().endsWith('.bvh')?parseBVH(s,Number($('unit').value)):validate(JSON.parse(s))],true);}
 catch(e){$('status').className='error';$('status').textContent='No se pudo cargar: '+e.message+' Se mantiene la comparación anterior.';}
}
$('file').addEventListener('change',importFile);$('unit').addEventListener('change',importFile);
$('export').addEventListener('click',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({reference:results[0],comparison:results[1]},null,2)],{type:'application/json'}));const a=document.createElement('a');a.download='motioncheck-report.json';a.href=u;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
reset();requestAnimationFrame(tick);
