// Exercise the real collision layout without requiring WebGL.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('assets/hall.js','utf8').replace(/^import.*$/gm,'').replaceAll('export ','')
function noop(){}
const graphic=new Proxy(noop,{get:(_,key)=>key===Symbol.toPrimitive?()=>1:graphic,construct:()=>graphic,apply:()=>graphic})
const kit={box:noop,ball:noop,round:noop,plant:noop,drum:noop,room:graphic}
const map=new Function('location','buildRoom','document','T',src+'\nbuildHall(T);return {chairs,hallWalk,level,stars}')({search:''},(_,layout)=>layout(kit),graphic,graphic)
const q=[[0,7]],seen=new Set(['0,7'])
for(const [x,z] of q)for(const [a,b] of [[x+.25,z],[x-.25,z],[x,z+.25],[x,z-.25]]){
 const k=a+','+b
 if(!seen.has(k)&&map.hallWalk(a,b)){seen.add(k);q.push([a,b])}
}
for(const point of [[-25,-1],[0,-18],[16,3],[-13,4],[0,18],[25,-19],[-25,-19]])assert(seen.has(point.join()),'unreachable '+point)
for(const x of [-25,25])for(let z=-15;z<=-2;z+=.25)assert(map.hallWalk(x,z),'blocked stairs')
for(let x=8;x<=24;x+=.25)assert(map.hallWalk(x,3),'blocked bridge at '+x)
for(const [a,b] of map.chairs)assert(q.some(([x,z])=>map.level(a,b)===map.level(x,z)&&Math.hypot(x-a,z-b)<=3),'unreachable chair '+[a,b])
console.log('PASS both stairs, bridge, five pickups and',map.chairs.length,'seats')
