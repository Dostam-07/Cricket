import * as T from 'three'
// Fit the supplied UV atlases to a curved front panel. The classic WebP shirts
// contain the full front. The 2026 PNGs pack it in the upper right.
export function shirtFront(team,mirror){
 const legacy=team.shirt.includes('webp')
 const geometry=new T.PlaneGeometry(1,1,24,12)
 const pos=geometry.attributes.position,uv=geometry.attributes.uv
 for(let i=0;i<pos.count;i++){
   const u=uv.getX(i),v=uv.getY(i)
   const a=(u-.5)*2.88
   const y=.06+.452*v
   const radius=Math.max(.185+(y-.02)*.133,.246*Math.sqrt(Math.max(0,1-((y-.47)/.16)**2)))+.005
   const x=-Math.sin(a)*radius
   let z=-Math.cos(a)*radius
   if(y>.36)z=Math.min(z,-.223*Math.sqrt(Math.max(0,1-(x/.28)**2-((y-.47)/.129)**2)))
   pos.setXYZ(i,x,y,z)
   const tx=mirror?1-u:u
   uv.setXY(i,legacy?1-v:.43+.56*(1-v),legacy?tx:.59+.41*tx)
 }
 pos.needsUpdate=true;uv.needsUpdate=true
 geometry.computeVertexNormals()
 const panel=new T.Mesh(geometry,new T.MeshStandardMaterial({roughness:.86,side:T.DoubleSide}))
 panel.visible=false
 const texture=new T.TextureLoader().load(team.shirt,()=>{panel.visible=true},undefined,()=>{
   console.warn('Kit texture unavailable. Using team colours.',team.code)
 })
 texture.colorSpace=T.SRGBColorSpace
 texture.anisotropy=4
 panel.material.map=texture
 return panel
}
