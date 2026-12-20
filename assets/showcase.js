import {resting} from './character.js'
// Share a single renderer across the two character cards.
export async function showcase(cards) {
 const {Renderer,Scene,Camera,Sky,Sun,Loader,Bounds,Vector,Mixer,Quaternion}=await import('./index-CeRBcmkp.js')
 if(!cards.isConnected)return
 const loader=new Loader()
 const models=await Promise.all(['NueaFit-BInFr7tn','MaliFit-CoLNH5c4'].map(n=>loader.loadAsync('/assets/'+n+'.glb')))
 if(!cards.isConnected)return
 const renderer=new Renderer({alpha:true,antialias:true})
 const canvas=renderer.domElement
 const actors=models.map(({scene,animations},i)=>{
  const stage=new Scene(),sun=new Sun(0xfff3df,2)
  sun.position.set(3,5,5)
  stage.add(scene,sun,new Sky(0xffffff,0xffdfdb,2))
  const box=new Bounds().setFromObject(scene),center=box.getCenter(new Vector()),h=box.max.y-box.min.y
  const camera=new Camera(-1,1,1,-1,.001,h*10)
  camera.position.copy(center);camera.position.z+=h*3;camera.position.y+=h*.26;camera.lookAt(center)
  const mixer=new Mixer(scene)
  const pose=resting(animations.find(a=>a.name==='Idle'),Vector,Quaternion).clone()
  for(const track of pose.tracks){
   if(!/Head\.quaternion$/.test(track.name))continue
   for(let j=0;j<track.times.length;j++){
    const tilt=new Quaternion().setFromAxisAngle(new Vector(0,0,1),.09*Math.sin(j*Math.PI/20))
    new Quaternion().fromArray(track.values,j*4).multiply(tilt).toArray(track.values,j*4)
   }
  }
  mixer.clipAction(pose).play()
  mixer.update(0)
  return {stage,camera,mixer,h,card:cards.children[i],scene}
 })
 cards.append(canvas)
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=0
 function draw(now){
  if(!cards.isConnected){renderer.dispose();return}
  requestAnimationFrame(draw)
  const width=cards.clientWidth,height=cards.querySelector('i').clientHeight
  if(!width||!height)return
  const scale=Math.min(devicePixelRatio,2),w=Math.round(width*scale),y=Math.round(height*scale)
  if(canvas.width!==w||canvas.height!==y){renderer.setSize(w,y,false);last=0}
  if(last&&(still||now-last<33))return
  const dt=Math.min(.06,(now-last)/1000);last=now
  renderer.setScissorTest(true)
  actors.forEach(({stage,camera,mixer,h,card,scene},i)=>{
   const size=card.querySelector('i').clientWidth*scale,x=(card.offsetLeft+10)*scale
   camera.top=h*Math.max(.555,.32*y/size);camera.bottom=-camera.top
   camera.right=camera.top*size/y;camera.left=-camera.right;camera.updateProjectionMatrix()
   if(!still){mixer.update(dt);scene.rotation.y=(i?-1:1)*.18+.15*Math.sin(now*.0016+i)}
   renderer.setViewport(x,0,size,y);renderer.setScissor(x,0,size,y);renderer.render(stage,camera)
  })
  cards.classList.add('live')
 }
 requestAnimationFrame(draw)
}

// Fit the cap to the hair bounding box, then parent it to the animated bone.
export function fitHat(root,style,{Bounds,Vector,Group,Mesh,Sphere,Material}){
 if(!style)return
 let bone
 const box=new Bounds()
 root.updateWorldMatrix(true,true)
 root.traverse(n=>{
  if(n.isBone&&/Head$/.test(n.name))bone=n
  if(n.isMesh&&/^Hair/.test(n.name))box.expandByObject(n,true)
 })
 if(!bone||box.isEmpty())return
 const hat=new Group(),size=box.getSize(new Vector()),pos=box.getCenter(new Vector())
 pos.y=box.max.y-size.x*.19
 hat.position.copy(bone.worldToLocal(pos))
 const scale=bone.getWorldScale(new Vector())
 hat.scale.set(size.x/scale.x,size.x/scale.y,size.z/scale.z)
 const geometry=new Sphere(1,32,20)
 const cloth=new Material({color:['','#264790','#e87559','#169587'][style]})
 const trim=new Material({color:'#fff3d4'})
 function part(mat,x,y,z,a,b,c){
  const piece=new Mesh(geometry,mat)
  piece.position.set(x,y,z);piece.scale.set(a,b,c);piece.layers.enable(27);hat.add(piece)
 }
 part(cloth,0,.045,0,.51,.31,.5)
 part(cloth,0,-.04,.38,.42,.04,.32)
 part(trim,0,.35,0,.055,.035,.055)
 part(trim,0,.1,.482,.077,.075,.025)
 bone.add(hat)
 return ()=>{hat.removeFromParent();geometry.dispose();cloth.dispose();trim.dispose()}
}
