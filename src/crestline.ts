import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const crestlineFile = 'Isuzu-NQR81-Crestline-Express-CL-014.glb'
const white = '#f3f3ef', navy = '#112742', green = '#19947b', yellow = '#e2b638'
const yAxis = new T.Vector3(0,1,0)
const hinges = [
  ['LeftCabHinge',-.99,0], ['PassengerHinge',1.42,1],
  ['PassengerFoldHinge',-2.76,1], ['DriverHinge',.99,2],
] as const

export function poseCrestlineDoors(asset: T.Group, progress: readonly number[]) {
  for (const [name, angle, i] of hinges) asset.getObjectByName(name)?.quaternion.setFromAxisAngle(yAxis,angle*progress[i])
}

export function crestlineDoorClips() {
  const times = Array.from({length:41},(_,i)=>i/20)
  return ['Left cab','Passenger entry','Right driver'].map((label,i)=>new T.AnimationClip(`${label} · open and close`,2,
    hinges.filter(([, ,index])=>index===i).map(([name,angle])=>new T.QuaternionKeyframeTrack(`${name}.quaternion`,times,times.flatMap(time=>{
      const t=Math.min(1,time/.75,(2-time)/.75)
      return new T.Quaternion().setFromAxisAngle(yAxis,angle*t*t*(3-2*t)).toArray()
    })))))
}

type XY = [number,number]
type XYZ = [number,number,number]
export const crestlineSeats = [
  ...[-1.66,-.005,.58,1.165,1.75,2.335,2.92].flatMap(x=>[-.79,-.38,.38,.79].map(z=>({x,z}))),
  ...[-.84,-.42,0,.42,.84].map(z=>({x:3.52,z})),
]
const boxOutline = (x:number,y:number,w:number,h:number,r=.03): XY[]=>[
  [x+r,y],[x+w-r,y],[x+w,y+r],[x+w,y+h-r],[x+w-r,y+h],[x+r,y+h],[x,y+h-r],[x,y+r],
]

export function buildCrestline() {
  const bus=new T.Group(); bus.name='Isuzu NQR 81 • Crestline Express CL-014'
  bus.userData.cabinLights=['#f1dfc1','#dae8ff','#edf2ff','#e7e3d5','#e1ebfb']
  bus.userData.rearDesign='Inferred from front and side references'
  const standard=(color:string,metalness=.08,roughness=.5)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
  const paint=new T.MeshPhysicalMaterial({color:white,clearcoat:.68,roughness:.29,side:T.DoubleSide})
  const skirt=new T.MeshPhysicalMaterial({color:navy,clearcoat:.69,metalness:.21,roughness:.27,side:T.DoubleSide})
  const black=standard('#111821'), rubber=standard('#172020',0,.93), floor=standard('#38404a',.13,.83)
  const brushed=standard('#a5afb5',.64,.27), machined=standard('#dbe1e5',.65,.21)
  const teal=standard(green,.22,.35), step=standard(yellow,.08,.6)
  const fabric=standard('#243445',0,.88), insert=standard('#34485d',0,.84), head=standard('#a9b5b6',0,.93)
  const glass=new T.MeshPhysicalMaterial({color:'#253e45',transparent:true,opacity:.46,roughness:.15,metalness:.18,side:T.DoubleSide,depthWrite:false})
  const wind=glass.clone(); wind.opacity=.29
  const lit=(color:string,power=.28)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:power,roughness:.27})
  const tail=lit('#bd172c',.6), amber=lit('#d88931',.48), reverse=lit('#e8edf5')
  const boxes=new Map<string,T.BufferGeometry>()
  const rodGeo=new T.CylinderGeometry(1,1,1,10)
  function mesh(name:string, geometry:T.BufferGeometry, mat:T.Material, at:XYZ=[0,0,0], parent:T.Object3D=bus) {
    const m=new T.Mesh(geometry,mat); m.name=name; m.position.set(...at); parent.add(m); return m
  }
  function box(name:string,at:XYZ,size:XYZ,mat:T.Material,r=.022,parent:T.Object3D=bus) {
    const key=[...size,r].join(',')
    let geo=boxes.get(key)
    if(!geo){geo=r ? new RoundedBoxGeometry(...size,2,r) : new T.BoxGeometry(...size);boxes.set(key,geo)}
    return mesh(name,geo,mat,at,parent)
  }
  function rod(name:string,a:XYZ,b:XYZ,r:number,mat:T.Material,parent:T.Object3D=bus) {
    const p=new T.Vector3(...a), d=new T.Vector3(...b).sub(p)
    const mid=p.addScaledVector(d,.5)
    const m=mesh(name,rodGeo,mat,[mid.x,mid.y,mid.z],parent)
    m.scale.set(r,d.length(),r)
    m.quaternion.setFromUnitVectors(yAxis,d.normalize()); return m
  }
  const coords=(points:XY[])=>points.map(p=>new T.Vector2(...p))
  const edge=(name:string,points:XY[],z:number,r:number,mat:T.Material,parent:T.Object3D=bus,closed=true)=>{
    const loop=closed ? [...points,points[0]] : points
    for(let i=1;i<loop.length;i++)rod(name,[...loop[i-1],z],[...loop[i],z],r,mat,parent)
  }
  function sheet(name:string,points:XY[],z:number,mat:T.Material,holes:XY[][]=[],parent:T.Object3D=bus,uv?:(x:number,y:number)=>XY) {
    const path=new T.Shape(coords(points)); path.holes.push(...holes.map(h=>new T.Path(coords(h))))
    const geo=new T.ShapeGeometry(path)
    if(uv)for(let i=0;i<geo.attributes.position.count;i++)geo.attributes.uv.setXY(i,...uv(geo.attributes.position.getX(i),geo.attributes.position.getY(i)))
    return mesh(name,geo,mat,[0,0,z],parent)
  }
  function skin(name:string,f:(u:number,t:number)=>XYZ,mat:T.Material,columns=24,rows=12) {
    const pos:number[]=[],uv:number[]=[],index:number[]=[]
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      pos.push(...f(i/columns,j/rows));uv.push(i/columns,j/rows)
      if(i<columns&&j<rows){const a=j*(columns+1)+i;index.push(a,a+1,a+columns+1,a+1,a+columns+2,a+columns+1)}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals()
    return mesh(name,geo,mat)
  }
  function graphic(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void) {
    const c=document.createElement('canvas'); c.width=w;c.height=h;draw(c.getContext('2d')!)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    return new T.MeshPhysicalMaterial({map,roughness:.45,clearcoat:.22,side:T.DoubleSide})
  }
  function text(name:string,lines:string[],at:XYZ,size:XY,rotation:XYZ,color=navy,bg=white) {
    const [w,h]=size
    const material=graphic(1024,256,g=>{
      g.fillStyle=bg;g.fillRect(0,0,1024,256);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
      const px=Math.min(256/lines.length*.71, h/w*1024/lines.length*.78)
      g.font=`bold ${px}px sans-serif`;lines.forEach((line,i)=>g.fillText(line,512,256*(i+.5)/lines.length,984))
    })
    const label=mesh(name,new T.PlaneGeometry(w,h),material,at);label.rotation.set(...rotation);return label
  }
  const cutaway=(node:T.Object3D)=>{node.userData.cutawayRoof=true;return node}
  const min=-2.34,max=3.85, zOuter=1.088, axleRear=2.18, axleFront=-3.02
  const aperture:[number,number]=[-1.075,-.185]
  const arc=(center:number,r:number,height:number):XY[]=>Array.from({length:17},(_,i)=>[center-r*Math.cos(i*Math.PI/16),height+r*Math.sin(i*Math.PI/16)])
  const go=(g:CanvasRenderingContext2D,pts:XY[],color:string)=>{
    g.fillStyle=color; g.beginPath();pts.forEach(([x,y],i)=>i===0?g.moveTo(x,y):g.lineTo(x,y));g.closePath();g.fill()
  }
  const wing=(g:CanvasRenderingContext2D,x:number,y:number,s:number)=>{
    g.save();g.translate(x,y);g.scale(s,s)
    go(g,[[0,0],[121,17],[154,29],[159,41],[152,53],[108,89],[123,64],[76,61],[53,48],[121,56],[131,47],[123,37],[28,21]],green)
    go(g,[[43,28],[117,42],[120,49],[58,40]],green);g.restore()
  }
  for(const side of [1,-1]) {
    const left=side===1
    const sideWrap=graphic(2048,896,g=>{
      const px=(x:number)=>(left ? (x-min)/(max-min) : (max-x)/(max-min))*2048
      const py=(y:number)=>(3-y)/2.6*896
      g.fillStyle=white;g.fillRect(0,0,2048,896)
      const band=(bottom:XY[],depth:number,color:string)=>go(g,[...bottom,...bottom.slice().reverse().map(([x,y]):XY=>[x,y+depth])].map(([x,y]):XY=>[px(x),py(y)]),color)
      band([[min,1.77],[max,1.77]],.078,yellow)
      if(left) {
        const stripe:XY[]=[[min,.63],[-.42,.66],[.86,.70],[1.37,.78],[2.06,1.42],[max,1.43]]
        band(stripe,.15,green);band(stripe.map(([x,y])=>[x,y+.205]),.15,navy)
      } else {
        const stripe=Array.from({length:46},(_,i):XY=>{const t=i/45;return [min+(max-min)*t,.52+1.00*Math.pow(t,.62)]})
        band(stripe,.105,green);band(stripe.map(([x,y])=>[x,y+.16]),.16,navy)
      }
      g.textAlign='center';g.textBaseline='middle';g.fillStyle=navy;g.font='bold 113px sans-serif'
      g.fillText('CRESTLINE EXPRESS',px(left?1.92:.81),py(2.724),left?1220:1560)
      if(!left) wing(g,px(-1.66)-90,py(2.83),1.0)
      g.font='600 32px sans-serif';g.fillText(left?'33 PASSENGERS · CL-014':'SAFE  •  PUNCTUAL  •  RELIABLE',px(left?.575:-.16),py(left?1.25:1.075))
      if(left){g.font='bold 38px sans-serif';g.fillText('➜ ENTRY',px(.25),py(1.60))}
      for(const x of [-2.30,3.77]) {g.strokeStyle='#23344953';g.beginPath();g.moveTo(px(x),py(2.61));g.lineTo(px(x),py(.68));g.lineWidth=2;g.stroke()}
    })
    const uv=(x:number,y:number):XY=>[left?(x-min)/(max-min):(max-x)/(max-min),(y-.4)/2.6]
    const windowBounds=left ? [[-2.18,-1.18],[-.06,1.15],[1.27,2.51],[2.63,3.72]] : [[-2.21,-1.14],[-1.02,.10],[.22,1.36],[1.48,2.59],[2.71,3.72]]
    const apertures=windowBounds.map(([a,b],i):XY[]=> i===windowBounds.length-1
      ? [[a,1.935],[b-.23,1.935],[b-.02,2.15],[b,2.543],[a,2.543]] : boxOutline(a,1.935,b-a,.608,.025))
    const opening:XY[]=left ? [[aperture[0],.48],[aperture[0],2.26],[aperture[0]+.038,2.39],[aperture[0]+.12,2.43],[aperture[1]-.10,2.43],[aperture[1],2.34],[aperture[1],.48]] : []
    const profile:XY[]=[[min,.48],...opening,...arc(axleRear,.52,.48),[3.79,.48],[max,.58],[max,2.77],[3.78,2.9],[min,2.9]]
    sheet(left?'Left passenger body – stepped entry':'Right passenger body – sweeping livery',profile,side*zOuter,sideWrap,apertures,bus,uv)
    sheet('Interior side lining',profile,side*(zOuter-.055),standard('#bbc3c3'),apertures)
    if(left) edge('Passenger aperture seal',opening,zOuter+.007,.023,black,bus,false)
    apertures.forEach((points,i)=>{
      sheet(`Tinted passenger window ${left?'left':'right'} ${i+1}`,points,side*(zOuter+.004),glass)
      edge('Bonded black window trim',points,side*(zOuter+.015),.021,black)
      const x=(windowBounds[i][0]+windowBounds[i][1])/2
      rod('Sliding window mullion',[x,1.946,side*(zOuter+.021)],[x,2.533,side*(zOuter+.021)],.012,black)
    })
    edge('Rear wheel arch molding',arc(axleRear,.52,.48),side*(zOuter+.014),.028,skirt,bus,false)
    for(const [a,b] of [[min,axleRear-.53],[axleRear+.53,3.87]]) {
      box('Deep navy rocker fairing',[(a+b)/2,.442,side*1.064],[b-a,.28,.18],skirt,.066)
      for(const y of [.361,.415,.47])box('Molded side skirt rib',[(a+b)/2,y,side*1.153],[b-a-.12,.022,.023],skirt,.009)
    }
    let doorIndex=0
    if(left) {
      const hinge=new T.Group();hinge.name='PassengerHinge';hinge.position.set(aperture[0]+.022,0,zOuter-.008);bus.add(hinge)
      const fold=new T.Group();fold.name='PassengerFoldHinge';fold.position.x=.422;hinge.add(fold)
      for(const leaf of [hinge,fold]) {
        const shape=boxOutline(0,.50,.419,1.858,.024), glazed=boxOutline(.045,1.27,.33,1.025,.03)
        const delta=aperture[0]+.022+doorIndex++*.422
        sheet('Folding entry leaf',shape,0,sideWrap,[glazed],leaf,(x,y)=>uv(x+delta,y))
        sheet('Entry vision glass',glazed,0,glass,[],leaf);edge('Entry glazing rubber',glazed,.008,.015,black,leaf)
        edge('Entry leaf seal',shape,.007,.015,black,leaf)
      }
      for(const x of [aperture[0]+.035,aperture[1]-.04]) {
        rod('Entry grab handle',[x,1.24,1.055],[x,2.31,1.055],.019,black)
        rod('Grab handle upper standoff',[x,2.31,1.055],[x,2.36,1.09],.019,black)
      }
    }
  }
  const crown=(u:number)=>.089*Math.pow(1-Math.pow(Math.abs(u*2-1),12),.55)
  const top=cutaway(skin('White high-roof passenger shell',(u,t)=>[min+(max-min)*t,2.875+crown(u)-.032*Math.pow(t,23),(u*2-1)*1.091],paint,48))
  top.userData.bodyPanel=true
  cutaway(text('Roof fleet lettering',['CRESTLINE  CL-014'],[.49,2.966,0],[3.8,.37],[-Math.PI/2,0,0]))
  box('Ladder frame',[.04,.58,0],[7.5,.21,1.41],black,.055)
  box('Rear floor',[1.825,1.018,0],[4.02,.124,2.11],floor)
  box('Forward cabin deck',[-1.72,1.018,0],[1.20,.124,2.11],floor)
  box('Aisle alongside stairwell',[-.62,1.018,-.258],[1.04,.124,1.59],floor)
  for(let i=0;i<3;i++) {
    const z=1.01-i*.18,y=.51+i*.18
    box('Entry stair tread',[-.62,y,z],[.83,.17,.21],floor)
    box('Yellow anti-slip stair nosing',[-.62,y+.084,z+.091],[.81,.018,.025],step,.005)
  }
  box('Cab floor',[-3.1,.971,0],[1.53,.141,1.99],floor)
  const liner=standard('#d5d9d4',0,.82)
  cutaway(box('Ceiling liner',[.74,2.851,0],[6.16,.05,1.96],liner))
  for(const x of [-1.76,-.52,.72,1.96,3.2])cutaway(box('Soft white ceiling fixture',[x,2.814,0],[.38,.027,.142],lit('#dbe4e5',.65),.01))
  for(const side of [-1,1])cutaway(rod('Passenger overhead handrail',[-1.9,2.69,side*.66],[3.57,2.69,side*.66],.021,brushed))
  function seat(x:number,z:number,name:string,driver=false) {
    const group=new T.Group();group.name=name;group.position.set(x,driver?.97:1.08,z);bus.add(group)
    for(const s of [-1,1])rod('Tubular seat leg',[.04,.036,s*.136],[.055,.302,s*.147],.019,black,group)
    box('Rounded cloth seat base',[-.035,.328,0],[.413,.119,.376],fabric,.058,group)
    box('Textile cushion insert',[-.058,.374,0],[.324,.042,.274],insert,.020,group)
    box('High-back cloth shell',[.158,.622,0],[.125,.59,.37],fabric,.055,group).rotateZ(-.15)
    box('Padded backrest insert',[.097,.597,0],[.036,.436,.273],insert,.018,group).rotateZ(-.15)
    box('Light gray headrest cap',[.196,.884,0],[.133,.143,.273],head,.045,group).rotateZ(-.15)
    box('Seatbelt buckle',[-.01,.398,z>0?-.16:.16],[.047,.034,.031],black,.009,group)
  }
  crestlineSeats.forEach(({x,z},i)=>seat(x,z,`Passenger seat ${String(i+1).padStart(2,'0')}`))
  seat(-3.02,-.64,'Right-hand driver seat',true)
  const cabFront=-3.81
  for(const s of [-1,1]) {
    const cabArch=arc(axleFront,.49,.48)
    const base:XY[]=[[cabFront,.59],...cabArch,[-2.35,.80],[-2.35,1.26],[-3.59,1.22],[cabFront,1.21]]
    sheet('Stamped Isuzu front fender',base,s*.997,paint)
    edge('Front arch fender lip',cabArch,s*1.005,.026,paint,bus,false)
    const hinge=new T.Group();hinge.name=s===1?'LeftCabHinge':'DriverHinge';hinge.position.set(-3.72,1.16,s*1.005);bus.add(hinge)
    const cabDoor:XY[]=[[0,.02],[.20,0],[1.29,.02],[1.29,.97],[1.22,1.18],[1.04,1.28],[.31,1.27],[.11,1.15],[.018,.89]]
    const cabWindow:XY[]=[[.11,.59],[.55,.70],[1.14,.84],[1.18,.94],[1.11,1.11],[1.02,1.17],[.36,1.17],[.21,1.07]]
    const doorPaint=graphic(768,768,g=>{
      g.fillStyle=white;g.fillRect(0,0,768,768);g.fillStyle=navy;g.textAlign='center';g.font='bold 45px sans-serif'
      if(s===1){g.fillText('CRESTLINE',357,611);g.fillStyle=green;g.fillText('EXPRESS',357,660)}
      else g.fillText('CL-014',444,627)
    })
    sheet('White cab door',cabDoor,0,doorPaint,[cabWindow],hinge,(x,y)=>[s===1?x/1.29:1-x/1.29,y/1.28])
    sheet('Cab door glazing',cabWindow,0,glass,[],hinge)
    edge('Cab door perimeter seam',cabDoor,s*.004,.009,black,hinge)
    edge('Cab glazing seal',cabWindow,s*.007,.017,black,hinge)
    box('Recessed black cab door pull',[1.12,.304,s*.019],[.10,.21,.045],black,.024,hinge)
    rod('Bent mirror arm',[-3.741,1.607,s*.942],[-3.73,1.586,s*1.30],.022,black)
    rod('Mirror upright',[-3.73,1.586,s*1.30],[-3.73,1.91,s*1.37],.021,black)
    box('Tall black door mirror',[-3.73,1.933,s*1.37],[.106,.337,.175],black,.026)
    box('Mirror glass',[-3.673,1.939,s*1.37],[.009,.278,.129],machined,.005)
  }
  const windshield=(u:number,t:number):XYZ=>[-3.865+.254*t+.135*Math.pow(Math.abs(u*2-1),3),1.552+.942*t+.065*Math.pow(Math.abs(u*2-1),2),(u*2-1)*(.989-.071*t)]
  cutaway(skin('Smooth sloping Isuzu cab crown',(u,t)=>{
    const [x,y,z]=windshield(u,1)
    return [T.MathUtils.lerp(x,min,t),y+(2.875+crown(u)-y)*Math.sin(t*Math.PI/2),T.MathUtils.lerp(z,(u*2-1)*1.09,t)]
  },paint,36))
  skin('Compound panoramic windshield',windshield,wind,28)
  const banner=graphic(1024,128,g=>{g.fillStyle=navy;g.fillRect(0,0,1024,128);g.fillStyle='white';g.font='bold 81px sans-serif';g.textAlign='center';g.fillText('CRESTLINE EXPRESS',512,92,920)})
  skin('Navy upper windshield destination banner',(u,t)=>{
    const [x,y,z]=windshield(u,.708+t*.278);return [x-.009,y,z]
  },banner,28,2)
  for(const side of [0,1]) {
    const sign=side===1?1:-1
    for(let i=0;i<20;i++)rod('Windscreen perimeter gasket',windshield(i/20,side),windshield((i+1)/20,side),.014,black)
    cutaway(skin('White cab roof side return',(u,t)=>{
      const [x,y,z]=windshield(side,1)
      return [T.MathUtils.lerp(x,min,t),T.MathUtils.lerp(2.29+.14*Math.sin(t*Math.PI),y+(2.875-y)*Math.sin(t*Math.PI/2),u),T.MathUtils.lerp(sign*1.005,T.MathUtils.lerp(z,sign*1.09,t),u)]
    },paint,3,22))
    const pillar=skin('White A-pillar',(u,t)=>{
      const [x,y,z]=windshield(side,t);return [x+.13*u,y,z+(side===1?1:-1)*.043*u]
    },paint,3,12)
    pillar.name='Painted A-pillar'
    rod('Windscreen A-pillar seal',windshield(side,0),windshield(side,1),.018,black)
  }
  box('Two-tone right-hand drive dashboard',[-3.58,1.52,0],[.49,.208,1.94],floor,.08)
  const steering=mesh('Right-hand steering wheel',new T.TorusGeometry(.142,.016,10,32),black,[-3.29,1.612,-.63]);steering.rotation.y=1.1;steering.rotation.x=.20
  rod('Steering column',[-3.66,1.36,-.63],[-3.29,1.612,-.63],.021,black)
  box('Instrument binnacle',[-3.48,1.65,-.66],[.233,.105,.32],black,.033)
  text('Amber route display',['CBD  •  WESTLANDS  •  KIKUYU'],[-3.738,1.695,.45],[.75,.104],[0,-Math.PI/2,0],'#ffc86c','#212220')
  box('Sculpted white chin fascia',[-3.789,1.213,0],[.247,.685,1.985],paint,.098)
  box('White grille carrier',[-3.868,.973,0],[.16,.434,1.61],paint,.059)
  for(const y of [.868,1.026]) {
    box('Recessed black cooling opening',[-3.953,y,0],[.025,.069,1.374],black,.014)
    box('Sculpted white grille bar',[-3.975,y-.037,0],[.036,.040,1.28],paint,.010)
  }
  text('Isuzu front badge',['ISUZU'],[-3.915,1.25,0],[.58,.12],[0,-Math.PI/2,0],'#858d91')
  text('Crestline front fleet mark',['CRESTLINE EXPRESS'],[-3.913,1.398,0],[.52,.083],[0,-Math.PI/2,0],green)
  text('Crestline front brow unit number',['CL-014'],[-3.611,2.568,0],[.79,.109],[0,-Math.PI/2,-.42],'#ffffff',navy)
  box('Navy sculpted front bumper',[-3.903,.493,0],[.398,.438,2.16],skirt,.048)
  box('Deep navy front splitter',[-3.997,.274,0],[.366,.074,2.19],skirt,.022)
  const bumperFace=new T.Group();bumperFace.rotation.y=-Math.PI/2;bumperFace.position.x=-4.110;bus.add(bumperFace)
  const intake:XY[]=[[-.43,.355],[-.275,.545],[.275,.545],[.43,.355]]
  sheet('Trapezoidal central air intake',intake,.005,black,[],bumperFace)
  edge('Jade central intake piping',intake,.011,.012,teal,bumperFace)
  for(const s of [-1,1]) {
    const lamp=box('Stacked Isuzu headlamp housing',[-3.883,1.01,s*.878],[.162,.432,.232],brushed,.038);lamp.rotateY(-s*.12)
    for(const [y,color] of [[.879,reverse],[1.005,reverse],[1.143,amber]] as const) {
      box('Individual front lamp lens',[-3.963,y,s*.886],[.033,.096,.177],color,.019)
      for(let i=0;i<4;i++)box('Lens reflector flutes',[-3.985,y,s*.886-.054+i*.036],[.009,.065,.006],machined,.002)
    }
    rod('Windshield wiper arm',[-3.878,1.567,s*.29],[-3.829,1.715,s*.64],.011,black)
    rod('Windshield wiper blade',[-3.843,1.672,s*.54],[-3.816,1.771,s*.77],.008,black)
    const bezel=box('Jade bumper intake surround',[-4.104,.508,s*.711],[.029,.291,.563],teal,.037);bezel.rotateX(s*.08)
    box('Recessed matte front intake',[-4.122,.508,s*.708],[.014,.243,.513],black,.027).rotateX(s*.08)
  }
  text('Front registration KDX 412L',['KDX 412L'],[-4.131,.459,0],[.454,.108],[0,-Math.PI/2,0],'#10161b','#e8eae6')
  const wheelGeo=new T.LatheGeometry([[.27,-.136],[.374,-.139],[.435,-.103],[.458,-.061],[.458,.061],[.435,.105],[.374,.139],[.27,.139],[.27,-.136]].map(p=>new T.Vector2(...p)),56)
  const rimGeo=new T.LatheGeometry([[0,.079],[.116,.079],[.157,.063],[.213,.074],[.255,.121],[.267,.137],[.284,.134],[.285,.111],[.27,.080],[.237,.054]].map(p=>new T.Vector2(...p)),48)
  for(const x of [axleFront,axleRear]) {
    rod('Solid axle',[x,.464,-.96],[x,.464,.96],.061,black)
    for(const s of [-1,1]) {
      const z=s*.954
      mesh('Road tire',wheelGeo,rubber,[x,.464,z]).rotateX(s*Math.PI/2)
      if(x===axleRear)mesh('Inboard dual tire',wheelGeo,rubber,[x,.464,s*.698]).rotateX(s*Math.PI/2)
      mesh('Stamped steel wheel rim',rimGeo,brushed,[x,.464,z]).rotateX(s*Math.PI/2)
      for(const rr of [.448,.388])for(const dz of [-.064,.064])mesh('Molded tire groove',new T.TorusGeometry(rr,.004,5,52),black,[x,.464,z+dz*s])
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3
        mesh('Wheel ventilation opening',new T.CircleGeometry(.033,14),black,[x+.189*Math.cos(a),.464+.189*Math.sin(a),z+s*.101]).rotateY(s===1?0:Math.PI)
        rod('Hex wheel nut',[x+.102*Math.cos(a),.464+.102*Math.sin(a),z+s*.081],[x+.102*Math.cos(a),.464+.102*Math.sin(a),z+s*.111],.017,machined)
      }
      rod('Wheel center hub',[x,.464,z+s*.070],[x,.464,z+s*.114],.077,brushed)
    }
  }
  // The rear is inferred: practical hatch, centered fleet branding, and upright commercial lamp towers.
  const rearX=3.84
  const rearPanel=graphic(1024,1152,g=>{
    g.fillStyle=white;g.fillRect(0,0,1024,1152)
    go(g,[[0,639],[330,685],[694,685],[1024,639],[1024,669],[694,715],[330,715],[0,669]],yellow)
    go(g,[[0,863],[334,902],[690,902],[1024,863],[1024,922],[690,961],[334,961],[0,922]],navy)
    go(g,[[0,938],[334,982],[690,982],[1024,938],[1024,977],[690,1021],[334,1021],[0,977]],green)
    g.fillStyle=navy;g.textAlign='center';g.font='bold 54px sans-serif';g.fillText('CRESTLINE EXPRESS',512,562,765)
    g.font='bold 34px sans-serif';g.fillText('CL-014',512,617)
    g.font='600 23px sans-serif';g.fillText('SAFE  •  PUNCTUAL  •  RELIABLE',512,778)
  })
  const rearShape=boxOutline(-1.087,.48,2.174,2.393,.106)
  const rearWindow=boxOutline(-.858,1.915,1.716,.640,.105)
  const rearWall=sheet('Inferred rear panel and fleet livery',rearShape,0,rearPanel,[rearWindow],bus,(u,v)=>[(u+1.087)/2.174,(v-.48)/2.393])
  rearWall.rotateY(Math.PI/2);rearWall.position.x=rearX
  const rearAssembly=new T.Group();rearAssembly.position.x=rearX;rearAssembly.rotation.y=Math.PI/2;bus.add(rearAssembly)
  sheet('Tinted rear window',rearWindow,.006,glass,[],rearAssembly);edge('Rear glass rubber seal',rearWindow,.014,.023,black,rearAssembly)
  for(let i=0;i<5;i++)rod('Rear demister line',[-.774,2.016+i*.102,.010],[.774,2.016+i*.102,.010],.0028,brushed,rearAssembly)
  edge('Rear service-hatch panel gap',boxOutline(-.680,.668,1.36,1.16,.068),.011,.005,black,rearAssembly)
  box('Rear service-hatch pull',[rearX+.031,1.168,0],[.046,.049,.244],black,.014)
  box('Rear clearance light above glass',[rearX+.024,2.686,0],[.036,.051,.35],tail,.012)
  box('Wraparound navy rear bumper',[rearX,.43,0],[.319,.357,2.173],skirt,.065)
  box('Rear bumper tread',[rearX+.159,.520,0],[.042,.091,1.07],black,.015)
  text('Rear registration KDX 412L',['KDX 412L'],[rearX+.184,.402,0],[.445,.108],[0,Math.PI/2,0],'#161812','#e6bb42')
  for(const z of [-.915,.915]){
    box('Vertical rear combination lamp surround',[rearX+.025,1.14,z],[.066,.678,.206],black,.028)
    for(const [y,mat] of [[1.340,tail],[1.158,amber],[.971,tail],[.851,reverse]] as const)
      box('Vertical tail lamp lens segment',[rearX+.068,y,z],[.044,y===.851?.079:.142,.155],mat,.018)
    box('Rear bumper reflector',[rearX+.161,.41,z],[.014,.061,.134],tail,.008)
  }
  rod('Rear exhaust tip',[3.45,.269,-.62],[3.969,.269,-.62],.036,brushed)
  return bus
}
