import {attachBoard} from "./lesson.js"
export const indoor = new URLSearchParams(location.search).has('room')
export const seats = Array.from({length:6},(_,i)=>{
  const a=i*Math.PI/3+Math.PI/6
  return [2.95*Math.sin(a),2.16*Math.cos(a)-.55,a]
})
export function walk(x,z){
  return x>-4.25 && x<5.55 && z>-3.46 && z<4.65 &&
    (x/3.02)**2+((z+.55)/2.15)**2>1 &&
    seats.every(([a,b])=>Math.hypot(x-a,z-b)>.94) &&
    !(x>3.6&&z<-.45) && !(x< -3.48&&Math.abs(z)>3.45)
}
export function buildRoom({Group,Box,Ball,Cylinder,Mesh,Instances,Color,Material,Basic,Texture,Object3D},layout){
 const room=new Group(), batches=new Map(), obj=new Object3D()
 const pi=Math.PI, oak='#e79c59', pale='#ffda99', cream='#fff3d6', navy='#233b65',blue='#3263ac',gold='#ffb524',mint='#45b6ae',green='#72bc42',pink='#ff8697'
 const shapes={box:new Box(),ball:new Ball(1,16,10),drum:new Cylinder(1,1,1,36),pot:new Cylinder(1,.76,1,16)}
 function put(type,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
   obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
   if(!batches.has(type)) batches.set(type,[])
   batches.get(type).push([obj.matrix.clone(),c])
 }
 const box=(...v)=>put('box',...v), ball=(...v)=>put('ball',...v), drum=(...v)=>put('drum',...v)
 function round(c,x,y,z,w,h,d,r=.08,a=0,rx=0){
   const key=[w,h,d,r].join()
   if(!shapes[key]){
     const g=new Box(w,h,d,8,8,8),p=g.attributes.position
     for(let i=0;i<p.count;i++){
       const v=[p.getX(i),p.getY(i),p.getZ(i)],q=v.map((n,j)=>Math.sign(n)*Math.min(Math.abs(n),[w,h,d][j]/2-r))
       const delta=v.map((n,j)=>n-q[j]),len=Math.hypot(...delta)||1
       p.setXYZ(i,...q.map((n,j)=>n+r*delta[j]/len))
     }
     g.computeVertexNormals();shapes[key]=g
   }
   put(key,c,x,y,z,1,1,1,a,rx)
 }
 function plant(x,y,z,s){
   put('pot',cream,x,y+.34*s,z,.4*s,.68*s,.4*s)
   drum(oak,x,y+.63*s,z,.42*s,.12*s,.42*s)
   drum('#805339',x,y+.7*s,z,.36*s,.03*s,.36*s)
   for(let j=0;j<10;j++){
     const a=j*2.4,r=(j%3)*.13+.08
     ball([green,'#a4d938','#36954d'][j%3],x+s*r*Math.sin(a),y+s*(1.4-r),z+s*r*Math.cos(a),s*.19,s*.55,s*.13,a,r*2.6)
   }
 }
 if(layout)layout({box,ball,put,drum,round,plant,room})
 else{
 round('#bd7147',0,-.26,0,12.35,.49,10.35,.21)
 box('#c38353',0,-.05,0,12.03,.08,10.03)
 for(let j=0;j<20;j++)for(let i=0;i<4;i++)box(['#ffdaa5','#ffcf97','#ffdbb1','#f9ca93'][(i*7+j*3+j*i)%4],i*3-4.5,-.034,j*.5-4.75,2.99,.068,.488)
 // Walls and window seat
 box(cream,0,2.6,-5,12.28,5.2,.28)
 box('#ffe3bd',-6,2.6,0,.28,5.2,10.15)
 for(const y of [.16,5.17]){
   round(oak,0,y,-5,12.4,.27,.42)
   round(oak,-6,y,0,.42,.27,10.32)
 }
 box(navy,-5.81,3,0,.15,3.8,8.45)
 for(let j=-2;j<=2;j++){
   for(let k=0;k<2;k++)box(k?'#90d6ff':'#c1eeff',-5.71,2.27+1.74*k,j*1.64,.1,k?1.2:2.14,1.54)
   for(let k=0;k<3;k++)ball(k%2?'#a3d94b':'#80c453',-5.64,1.46+.23*Math.sin(j*7+k),j*1.64+k*.4-.4,.06,.55,.4)
   round(j%2?gold:cream,-5.55,4.65,j*1.64,.35,.51,1.63,.15)
 }
 round(oak,-5.22,.35,0,1.34,.7,7.7)
 round(cream,-5.2,.8,0,1.4,.29,7.8,.14)
 for(let j=0;j<5;j++)round([mint,gold,pink,blue,mint][j],-5.42,1.29,-2.9+j*1.44,.42,.85,.97,.19,0,.13*Math.cos(j))
 for(const z of [-4.36,4.36])plant(-5,0,z,1.17)
 // Presentation wall
 for(let j=0;j<30;j++)box(j%2?oak:'#f2b675',.65+(j-14.5)*.247,2.65,-4.79,.225,4.96,.17)
 round("#ffffff",.65,2.91,-4.62,6.86,3.96,.29,.14)
 round("#e3ecf6",.65,2.91,-4.43,6.57,3.71,.19,.09)
 const tex=attachBoard(Texture)
 const screen=new Mesh(new Box(6.26,3.37,.04),new Basic({map:tex}));screen.position.set(.65,2.91,-4.31);room.add(screen)
 round(oak,.65,.48,-4.43,6.7,.88,.8)
 for(let i=0;i<4;i++){round(pale,-1.81+i*1.64,.47,-4,1.59,.7,.12,.05);ball(navy,-1.81+i*1.64,.57,-3.91,.06,.06,.06)}
 round(blue,-4.16,2.39,-4.48,1.93,4.76,.82)
 for(let j=0;j<5;j++){
   box(pale,-4.16,.28+j*.87,-4,1.94,.14,.6)
   for(let i=0;i<8;i++){const h=.43+.25*Math.abs(Math.sin(i+j));box([gold,cream,mint,pink,blue][(i+j)%5],-4.88+i*.2,.35+j*.87+h/2,-3.93,.17,h,.35)}
 }
 plant(5.12,0,-4,1.65)
 for(let j=0;j<3;j++)round([mint,gold,blue][j],4.81+j*.36,3.54,-4.72,.3,1.6-j*.34,.22,.1)
 // Table, chairs and study materials
 drum('#287989',0,.011,-.55,4.31,.02,3.24)
 drum('#68c9bf',0,.024,-.55,4.19,.012,3.11)
 drum('#b4e5ce',0,.034,-.55,3.98,.008,2.91)
 drum('#81bfac',0,.041,-.55,2.74,.006,1.98)
 drum(oak,0,.64,-.55,1,.13+1, .74)
 drum('#b96c39',0,1.16,-.55,2.47,.19,1.69)
 drum(pale,0,1.29,-.55,2.5,.16,1.72)
 for(const [x,z,a] of seats){
   const s=Math.sin(a),c=Math.cos(a)
   drum('#88c4af',x,.045,z,.62,.01,.57)
   for(const u of [-.33,.33])for(const v of [-.31,.31])drum(oak,x+u*c+v*s,.39,z-u*s+v*c,.065,.69,.065)
   round('#237481',x,.72,z,1.12,.28,1.04,.13,a)
   round(mint,x,.84,z,1.13,.23,1.05,.11,a)
   round('#319799',x+.47*s,1.19,z+.47*c,1.14,1.02,.28,.135,a,.15)
   if(x>0&&z>0||x<0&&z<0){
     const X=x*.62,Z=(z+.55)*.54-.55
     round(navy,X,1.414,Z,.89,.08,.59,.035,a)
     box('#a6bfdf',X,1.46,Z,.74,.01,.37,a)
     box(navy,X-.33*s,1.73,Z-.33*c,.89,.59,.06,a,-.19)
     box('#88d9ff',X-.29*s,1.73,Z-.29*c,.8,.5,.01,a,-.19)
   }else{
     const X=x*.65,Z=(z+.55)*.55-.55
     box(blue,X,1.4,Z,.65,.06,.48,a);box(cream,X,1.45,Z,.61,.055,.46,a)
     box(gold,X,1.5,Z,.49,.045,.047,a+.24)
     drum(pink,X+.55*c,1.55,Z-.55*s,.13,.36,.13);drum(cream,X+.55*c,1.74,Z-.55*s,.145,.05,.145)
   }
 }
 plant(0,1.37,-.55,.57)
 for(const [x,z,c] of [[4.73,-2.53,gold],[5,-1.08,mint]]){
   drum(c,x,.36,z,.62,.7,.62);ball(c,x,.69,z,.62,.16,.62)
 }
 }
 for(const [type,items] of batches){
   const m=new Instances(shapes[type],new Material({roughness:.86}),items.length)
   items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new Color(color))})
   room.add(m)
 }
 return room
}
