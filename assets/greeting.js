import {resting} from './character.js'

export async function greet(panel){
 const {Renderer,Scene,Camera,Sky,Sun,Loader,Bounds,Vector,Mixer,Quaternion}=await import('./index-CeRBcmkp.js')
 if(!panel.isConnected)return
 const {scene:model,animations}=await new Loader().loadAsync('/assets/MaliFit-CoLNH5c4.glb')
 if(!panel.isConnected)return
 const stage=new Scene(),sun=new Sun(0xfff5eb,2)
 sun.position.set(3,5,5)
 stage.add(model,sun,new Sky(0xffffff,0xffdfdb,2))
 const bounds=new Bounds().setFromObject(model),h=bounds.max.y-bounds.min.y
 const center=bounds.getCenter(new Vector())
 center.y+=h*.18
 const camera=new Camera(-1,1,1,-1,.001,h*10)
 camera.position.copy(center)
 camera.position.z+=3*h
 camera.lookAt(center)
 const mixer=new Mixer(model)
 mixer.clipAction(resting(animations.find(a=>a.name==='Idle'),Vector,Quaternion)).play()
 mixer.update(0)
 const bones={}
 model.traverse(n=>{if(n.isBone)bones[n.name.replace(/^mixamorig:?/,'')]=n})
 const {LeftArm:arm,LeftForeArm:elbow,LeftHand:hand,LeftHandMiddle1:finger,Head:head}=bones
 const neutral=head.quaternion.clone()
 const {RightArm:upperR,RightForeArm:lowerR,RightHand:palmR,RightHandMiddle1:indexR}=bones
 const restPose=[upperR,lowerR,palmR,arm,elbow,hand,finger,bones.LeftHandMiddle2,bones.LeftHandMiddle3].map(j=>[j,j.quaternion.clone()])
 // Aim each segment in world space, then return to its parent's local frame.
 const a=new Vector(),b=new Vector(),q=new Quaternion(),parent=new Quaternion()
 function point(joint,end,x,y,z){
  end.getWorldPosition(a).sub(joint.getWorldPosition(b)).normalize()
  q.setFromUnitVectors(a,b.set(x,y,z).normalize())
  joint.parent.getWorldQuaternion(parent)
  joint.quaternion.premultiply(parent).premultiply(q).premultiply(parent.invert())
 }
 const home=model.position.y
 const upper=arm.getWorldPosition(a).distanceTo(elbow.getWorldPosition(b))
 const lower=elbow.getWorldPosition(a).distanceTo(hand.getWorldPosition(b))
 const elbowRest=elbow.position.clone(),handRest=hand.position.clone()
 const reach=upper+lower
 const shoulder=arm.getWorldPosition(new Vector())
 const ledge=document.createElement('div')
 ledge.className='ledge'
 panel.append(ledge)
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 const renderer=new Renderer({alpha:true,antialias:true})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-hidden','true')
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 let start=0,last=0,width,height
 function draw(now){
  if(!panel.isConnected){
   model.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.map?.dispose();n.material.dispose();n.skeleton?.dispose()}})
   renderer.dispose()
   return
  }
  requestAnimationFrame(draw)
  if(width!==panel.clientWidth||height!==panel.clientHeight){
   width=panel.clientWidth;height=panel.clientHeight
   if(!width||!height)return
   renderer.setSize(width,height,false)
   camera.top=h*Math.max(.39,.38*height/width)
   camera.bottom=-camera.top
   camera.right=camera.top*width/height
   camera.left=-camera.right
   if(width>height*1.2){camera.left-=h*.09;camera.right-=h*.09}
   camera.updateProjectionMatrix()
  }else if(still||now-last<33)return
  if(!start)start=now
  const t=still?3:(now-start)/1000
  last=now
  mixer.setTime(t%5)
  for(const [joint,rotation] of restPose)joint.quaternion.copy(rotation)
  const rise=smooth((t-.68)/1.35),release=smooth((t-1.49)/.72)
  const wave=Math.sin((t-2.2)*5)*(.72+.28*Math.cos(t*1.6))
  const edge=center.y+camera.bottom*.9
  const drop=bounds.max.y-edge+.02*h
  model.position.y=home-drop*(1-rise)-h*.34*(1-smooth(t/.52))
  head.quaternion.copy(neutral)
  head.rotation.z+=.07+.04*Math.sin(t*2)
  // Two-bone reach keeps the wrist planted as the shoulder rises.
  const dy=edge+.044*h-h*.28*(1-smooth(t/.45))-(shoulder.y+model.position.y-home)
  const dx=.86*reach
  // Extend the reach below the sill for the oversized chibi head.
  const depth=.21*h*(1-release)
  const stretch=Math.max(1,Math.hypot(dx,dy,depth)/reach)
  elbow.position.copy(elbowRest).multiplyScalar(stretch)
  hand.position.copy(handRest).multiplyScalar(stretch)
  const distance=Math.min(reach-.00001,Math.hypot(dx,dy,depth)/stretch)
  const bend=Math.acos(Math.max(-1,Math.min(1,(upper*upper+distance*distance-lower*lower)/(2*upper*distance))))
  const angle=Math.atan2(dy,dx)-bend
  const ux=Math.cos(angle),uy=Math.sin(angle)
  const lift=smooth((t-1.82)/.65)
  // Rotate from the relaxed pose without carrying a previous frame's wave.
  function poseSegment(joint,end,amount,x,y,z){
   const rest=joint.quaternion.clone()
   point(joint,end,x,y,z)
   joint.quaternion.slerp(rest,1-amount)
  }
  if(lift>0){
   poseSegment(upperR,lowerR,lift,-1,-.26,.26)
   poseSegment(lowerR,palmR,lift,-.33+.26*wave,1,.42)
   poseSegment(palmR,indexR,lift,-.23+.65*wave,1,.04)
  }
  if(release<1){
   const grip=1-release
   poseSegment(arm,elbow,grip,ux,uy,depth/Math.hypot(dx,dy))
   poseSegment(elbow,hand,grip,(dx/stretch-upper*ux)/lower,(dy/stretch-upper*uy)/lower,depth/Math.hypot(dx,dy))
   poseSegment(hand,finger,grip,.03,-.38,1)
   hand.rotateY(-1.45*grip)
   const {LeftHandMiddle2:middle,LeftHandMiddle3:tip}=bones
   poseSegment(finger,middle,grip,.02,-1,.32)
   poseSegment(middle,tip,grip,0,-1,-.36)
  }
  renderer.render(stage,camera)
  if(!canvas.isConnected)panel.append(canvas)
 }
 requestAnimationFrame(draw)
}
