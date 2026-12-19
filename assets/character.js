// A gentle breathing cycle, based on the rig's neutral pose.
const cycles=new WeakMap()
export function resting(clip,Vector,Quaternion){
 if(!clip)return clip
 if(cycles.has(clip))return cycles.get(clip)
 const animation=clip.clone()
 animation.name='CampusRest'
 animation.duration=5
 for(const track of animation.tracks){
  const size=track.getValueSize(),base=track.values.slice(0,size)
  track.times=new Float32Array(41)
  track.values=new Float32Array(41*size)
  for(let i=0;i<=40;i++){
   const phase=i*Math.PI/20
   track.times[i]=i/8
   track.values.set(base,i*size)
   if(size!==4)continue
   const q=new Quaternion().fromArray(base)
   if(/Spine\./.test(track.name))q.multiply(new Quaternion().setFromAxisAngle(new Vector(1,0,0),.028*Math.sin(phase)))
   q.toArray(track.values,i*size)
  }
 }
 cycles.set(clip,animation)
 return animation
}

// Capture a single square frame from the active avatar, with the original lights.
export function portrait(gl,scene,camera,root,Vector){
 const img=document.querySelector('#account-face:not([src])')
 if(!img)return
 const cam=camera.clone(),hidden=[],background=scene.background
 const center=root.getWorldPosition(new Vector())
 center.y+=1.92
 cam.position.copy(center).add(new Vector(0,.1,5).applyQuaternion(root.quaternion))
 cam.lookAt(center)
 Object.assign(cam,{left:-.8,right:.8,top:.8,bottom:-.8,zoom:1})
 cam.updateProjectionMatrix()
 const canvas=gl.domElement,n=Math.min(canvas.width,canvas.height,320)
 try{
  scene.traverse(obj=>{
   if(!obj.visible||!(obj.isMesh||obj.isPoints||obj.isLine||obj.isSprite))return
   let parent=obj
   while(parent&&parent!==root)parent=parent.parent
   if(!parent){obj.visible=false;hidden.push(obj)}
  })
  scene.background=null
  gl.setViewport(0,0,n/gl.getPixelRatio(),n/gl.getPixelRatio())
  gl.render(scene,cam)
  const photo=document.createElement('canvas')
  photo.width=photo.height=200
  const ctx=photo.getContext('2d')
  ctx.fillStyle='#dcedff';ctx.fillRect(0,0,200,200)
  ctx.drawImage(canvas,0,canvas.height-n,n,n,0,0,200,200)
  img.src=photo.toDataURL()
 }finally{
  hidden.forEach(obj=>obj.visible=true)
  scene.background=background
  gl.setViewport(0,0,canvas.width/gl.getPixelRatio(),canvas.height/gl.getPixelRatio())
 }
}

// Use a separate camera layer while dressing so nearby scenery never obscures shoes.
const dressed=new WeakMap()
export function fitting(scene,camera,root,active,size){
 const old=dressed.get(camera)
 if(!active){
  if(old){
   for(const [node,mask] of old.nodes)node.layers.mask=mask
   camera.layers.mask=old.mask
   dressed.delete(camera)
  }
  return
 }
 if(!old||old.root!==root){
  if(old)fitting(scene,camera,root,false,size)
  const nodes=[]
  const include=node=>{nodes.push([node,node.layers.mask]);node.layers.enable(27)}
  scene.traverse(node=>{if(node.isLight)include(node)})
  root.traverse(include)
  dressed.set(camera,{root,mask:camera.layers.mask,nodes})
  camera.layers.set(27)
 }
 if(size.width<size.height)camera.projectionMatrix.elements[13]+=.35
 else camera.projectionMatrix.elements[12]-=Math.min(.44,365/size.width)
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
