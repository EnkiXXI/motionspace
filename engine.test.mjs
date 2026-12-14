import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,demo,validate,mapNames} from './engine.mjs';
import {parseBVH} from './bvh.mjs';
test('clean walk has no findings at common sampling rates',()=>{
 for(const fps of [24,30,60])assert.deepEqual(analyze(demo(false,fps)).findings,[]);
});
test('injected motion defects are tagged at the correct place and time',()=>{
 const f=analyze(demo(true)).findings;
 assert(f.some(x=>x.kind==='foot_slide'&&x.joint==='leftFoot'&&Math.abs(x.time-1)<.08&&x.value>.1));
 assert(f.some(x=>x.kind==='joint_jump'&&x.joint==='rightKnee'&&Math.abs(x.time-2.5)<.08));
 assert(f.some(x=>x.kind==='head_jitter'&&Math.abs(x.time-3.45)<.12));
});
test('clean steady head rotation is not jitter',()=>{
 const d=demo();
 d.frames.forEach((x,i)=>{const a=i*.13;x.headForward=[Math.cos(a),Math.sin(a),0];});
 assert(!analyze(d).findings.some(x=>x.kind==='head_jitter'));
});
test('missing mapped channels are reported, not treated as passing',()=>{
 const d=demo();
 d.frames.forEach(f=>{delete f.joints.leftFoot;delete f.joints.head;delete f.headForward;});
 assert.deepEqual(analyze(d).availability,{feet:['rightFoot'],knees:['rightKnee'],head:false});
});
test('data validation rejects broken coordinates and frame rates',()=>{
 for(const bad of [{}, {...demo(),fps:0}, {...demo(),fps:Infinity}])assert.throws(()=>validate(bad));
 const d=demo();d.frames[8].joints.leftFoot=[1,2];assert.throws(()=>validate(d));
});
test('common BVH joint naming and overrides',()=>{
 assert.equal(mapNames(['mixamorig:LeftFoot','RFoot']).leftFoot,'mixamorig:LeftFoot');
 assert.equal(mapNames(['Foo'],{head:'Foo'}).head,'Foo');
});
const clip=['HIERARCHY ROOT Hips { OFFSET 0 0 0 CHANNELS 6 Xposition Yposition Zposition Zrotation Xrotation Yrotation',
 'JOINT Head { OFFSET 0 10 0 CHANNELS 3 Xrotation Yrotation Zrotation End Site { OFFSET 0 1 0 } } }',
 'MOTION Frames: 3 Frame Time: 0.04','0 10 0 0 0 0 0 0 0','10 10 0 0 0 90 0 0 0','20 10 0 0 0 0 0 0 0'].join('\n');
test('reads BVH units, time, translation, rotation and child offsets',()=>{
 const d=parseBVH(clip);
 assert.equal(d.fps,25);
 assert.deepEqual(d.frames[1].joints.head,[.1,.2,0]);
 assert(Math.abs(d.frames[1].headForward[0]-1)<1e-8);
 assert.throws(()=>parseBVH(clip+' 9'));
 assert.throws(()=>parseBVH(clip.replace('Frames: 3','Frames: 2')));
});
