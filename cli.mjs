#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {analyze,demo} from './engine.mjs';
import {parseBVH} from './bvh.mjs';
const [source,units='cm']=process.argv.slice(2);
try{
 if(!source)throw Error('Usage: node cli.mjs --demo | tracking.json | clip.bvh [m|cm|mm]');
 const scale={m:1,cm:.01,mm:.001}[units];
 if(!scale)throw Error('Units must be m, cm, or mm.');
 const d=source==='--demo'?demo(true):source.toLowerCase().endsWith('.bvh')?parseBVH(await readFile(source,'utf8'),scale):JSON.parse(await readFile(source,'utf8'));
 console.log(JSON.stringify(analyze(d),null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
