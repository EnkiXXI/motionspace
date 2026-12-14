import {mapNames,validate} from './engine.mjs';
const I=[1,0,0,0,1,0,0,0,1];
const mul=(A,B)=>Array.from({length:9},(_,i)=>[0,1,2].reduce((n,k)=>n+A[3*Math.floor(i/3)+k]*B[3*k+i%3],0));
const rot=(axis,deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return {X:[1,0,0,0,c,-s,0,s,c],Y:[c,0,s,0,1,0,-s,0,c],Z:[c,-s,0,s,c,0,0,0,1]}[axis];};
const use=(A,B)=>[0,1,2].map(i=>A[3*i]*B[0]+A[3*i+1]*B[1]+A[3*i+2]*B[2]);
export function parseBVH(text,scale=.01,override={}){
 if(typeof text!=='string'||text.length>18e6||!Number.isFinite(scale)||scale<=0)throw Error('Invalid BVH size or scale.');
 const tokens=text.trim().match(/[{}:]|[^\s{}:]+/g)??[];
 let pos=0,number=()=>{const s=tokens[pos++],x=Number(s);if(s==null||!Number.isFinite(x))throw Error('Bad number near token '+pos);return x;};
 function expect(w){if(tokens[pos++]?.toLowerCase()!==w.toLowerCase())throw Error('Expected '+w+' near token '+pos);}
 const nodes=[];
 function branch(parent,depth){
   if(depth>100||nodes.length>=300)throw Error('Skeleton exceeds limits.');
   const name=tokens[pos++];if(!name||nodes.some(x=>x.name===name))throw Error('Missing or duplicate joint: '+name);
   expect('{');expect('OFFSET');const offset=[number(),number(),number()].map(v=>v*scale);
   expect('CHANNELS');const k=number();
   if(!Number.isInteger(k)||k<0||k>6)throw Error('Unsupported channel count.');
   const ch=Array.from({length:k},()=>tokens[pos++]);
   if(new Set(ch).size!==ch.length||ch.some(c=>!/^[XYZ](rotation|position)$/.test(c??'')))throw Error('Invalid BVH channels.');
   const id=nodes.push({name,parent,offset,ch})-1;
   while(tokens[pos]==='JOINT'||tokens[pos]==='End'){
     if(tokens[pos++]==='JOINT')branch(id,depth+1);
     else{expect('Site');expect('{');expect('OFFSET');number();number();number();expect('}');}
   }
   expect('}');
 }
 expect('HIERARCHY');expect('ROOT');branch(-1,0);expect('MOTION');expect('Frames');expect(':');const n=number();
 expect('Frame');expect('Time');expect(':');const step=number();
 if(!Number.isInteger(n)||n<3||n>60000||n*nodes.length>3e6||step<.002||step>1)throw Error('Unsupported BVH size or frame time.');
 const names=mapNames(nodes.map(x=>x.name),override);
 if(!names.hips)names.hips=nodes[0].name;
 const indices=Object.entries(names).filter(([,v])=>v).map(([k,v])=>[k,nodes.findIndex(x=>x.name===v)]);
 if(indices.some(([,i])=>i<0))throw Error('A mapped joint does not exist.');
 const frames=Array.from({length:n},()=>{
    const offsets=[], mats=[];
    for(const [i,node] of nodes.entries()){
      let R=I,p=[...node.offset];
      for(const ch of node.ch){
        const v=number();
        if(ch.endsWith('rotation'))R=mul(R,rot(ch[0],v));
        else p['XYZ'.indexOf(ch[0])]+=v*scale;
      }
      const A=mats[node.parent]??I,b=offsets[node.parent]??[0,0,0];
      mats[i]=mul(A,R);offsets[i]=use(A,p).map((v,k)=>v+b[k]);
    }
    const joints=Object.fromEntries(indices.map(([k,i])=>[k,offsets[i]]));
    const head=indices.find(([k])=>k==='head');
    return {joints,...(head?{headForward:use(mats[head[1]],[0,0,1])}:{})};
 });
 if(pos!==tokens.length)throw Error('Unexpected extra frame data.');
 return validate({schema:1,fps:1/step,frames});
}
